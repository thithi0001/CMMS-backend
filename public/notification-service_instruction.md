# Hướng dẫn dựng `notification-service` (kèm SSE ở `api-gateway`)

Service này **nhận sự kiện `evt.*` từ các service khác**, quyết định **ai cần được báo**, **lưu thông báo vào database**, rồi **đẩy realtime xuống client bằng SSE (Server-Sent Events)**. Người dùng đọc lại danh sách thông báo, đếm chưa đọc và **đánh dấu đã đọc** qua REST.

> Điều kiện: đã làm xong **mục 9 "Khởi tạo nền"** trong `folder_structure.md`; `user-service` và `api-gateway` chạy được; `device-service`, `maintenance-service`, `inventory-service` đã có (hoặc đang có) các sự kiện cần nghe (xem mục 1). `apps/notification-service` hiện chỉ là scaffold (chưa có Prisma, chưa có handler RMQ); ghi đè `app.module.ts`, `main.ts`.
>
> Tài liệu này là **hướng dẫn + convention + đầu việc**, không phải toàn bộ code. Code mẫu chỉ là khung chữ ký/kiểu dữ liệu; hãy bám theo mẫu của `user-service_instruction.md` và `ai-assistant-service_instruction.md` cho phần chung (Prisma, messaging, main.ts).

---

## 0. Phạm vi

### 0.1 Luồng tổng quát

Phạm vi triển khai đầu tiên hiện tại chỉ xử lý `evt.user.role_changed`; các nguồn maintenance/device/inventory, REST và SSE bên dưới là kiến trúc/đầu việc cho các phase tiếp theo.

```text
 device / maintenance / inventory / user  ── emit evt.* ──► RabbitMQ (app.bus)
                                                              │
                                                              ▼
                                                   notification_queue (durable)
                                                              │
                                                    notification-service
   ① Consumer (messaging/consumers/*)  nhận EventEnvelope<payload>
   ② Template      payload → { title, tag, content, refType, refId, creatorId }
   ③ Recipients    userId trực tiếp trong payload + resolve recipient theo từng event (nếu cần)
   ④ Transaction   INSERT notifications + noti_users  (idempotent theo source_event_id)
   ⑤ Publish       evt.notification.sent { notification, receiverIds }
                                                              │
                         ┌────────────────────────────────────┘
                         ▼   (mỗi instance gateway có 1 queue exclusive/auto-delete, bind evt.notification.sent)
                    api-gateway ── registry kết nối SSE theo userId ─────► GET /api/notifications/stream
                         │                                                       (client: fetch-event-source)
                         └── REST: danh sách / đếm chưa đọc / đánh dấu đã đọc ──► cmd.notification.* ──► notification-service
```

### 0.2 Lệnh (RPC) service phục vụ

| Pattern | Payload | Trả về | Gateway route |
|---|---|---|---|
| `cmd.notification.find_mine` | `{userId, query: ListNotificationsQueryDto}` | `CursorPage<NotificationView>` | `GET /notifications` |
| `cmd.notification.unread_count` | `{userId}` | `{unreadCount}` | `GET /notifications/unread-count` |
| `cmd.notification.mark_read` | `{id, userId}` | `MarkReadResult` | `PATCH /notifications/:id/read` |
| `cmd.notification.mark_all_read` | `{userId, tag?}` | `MarkReadResult` | `PATCH /notifications/read-all` |
| `cmd.notification.find_since` | `{userId, afterId, limit}` | `NotificationView[]` (tăng dần theo id) | Không có route; gateway gọi khi SSE reconnect (`Last-Event-ID`) |

`userId` **luôn lấy từ JWT** (`actor.sub`) ở gateway, **không bao giờ** nhận từ body/query của client. Không dùng `actor.employeeId` để truy vấn các hàng notification.

### 0.3 Sự kiện

| Phát (`evt.*`) | Nhận (`evt.*`) |
|---|---|
| `evt.notification.sent` (bắt buộc, gateway nghe để push SSE); `evt.notification.failed` (tùy chọn) | Xem bảng người nhận ở mục 4.5 |

### 0.4 Route ở gateway (tiền tố `/api`)

| Method | Route | Quyền | Ghi chú |
|---|---|---|---|
| GET | `/notifications/stream` | đăng nhập | **SSE** (`text/event-stream`) |
| GET | `/notifications` | đăng nhập | Phân trang cursor, lọc `unreadOnly`, `tag` |
| GET | `/notifications/unread-count` | đăng nhập | |
| PATCH | `/notifications/read-all` | đăng nhập | Khai báo **trước** `:id/read` |
| PATCH | `/notifications/:id/read` | đăng nhập | |

### 0.5 Quyết định thiết kế đã chốt

- **`receiver_id` và `creator_id` đều mang `users.id`** (database `user_db`; không có FK cross-database). `receiver_id` là user nhận notification; `creator_id` là user gây ra. Với `evt.user.role_changed`, lấy lần lượt từ `event.data.userId` và `event.actorId`; không cần kiểm tra employee hay gọi ngược `user-service`.
- **DB là nguồn sự thật, SSE chỉ là kênh đẩy.** Thông báo luôn được ghi DB trước, rồi mới phát `evt.notification.sent`. Client lỡ sự kiện thì lấy bù (mục 5.5, 6).
- **Một sự kiện nguồn = một `notifications` + nhiều `noti_users`.** `source_event_id` (= `EventEnvelope.eventId`, UNIQUE) giúp xử lý idempotent. Nếu một sự kiện cần nội dung khác nhau cho từng nhóm người nhận, **dừng lại và hỏi** thay vì tự sửa ràng buộc UNIQUE.
- **SSE kết thúc ở `api-gateway`** (cổng HTTP duy nhất). Gateway nhận `evt.notification.sent` qua **queue riêng exclusive/auto-delete cho mỗi instance** để chạy được nhiều replica. Đây là **ngoại lệ có chủ đích** so với nguyên tắc "gateway không có queue" (cập nhật tài liệu ở mục 10).
- **Xác thực SSE bằng header `Authorization: Bearer`**: client dùng `fetch` kiểu SSE (`@microsoft/fetch-event-source`), **không** đưa token lên query string. `EventSource` gốc của trình duyệt không gửi được header nên không dùng.
- Với các event tương lai chỉ có `employeeId`, phải thiết kế cách quy đổi sang user ID riêng cho event đó; không ghi employee ID vào `receiver_id`/`creator_id`.
- Nhận sự kiện theo `noAck: true` (cấu hình hiện tại) tức **at-most-once**; log lỗi xử lý rõ ràng (mục 7).

### 0.6 Ngoài phạm vi

Gửi email/SMS/push ngoài trình duyệt, xóa/lưu trữ thông báo, tùy chọn nhận thông báo theo người dùng, đồng bộ trạng thái đã đọc giữa nhiều tab (xem mục 13).

---

## 1. Việc phải đọc/kiểm tra **trước khi code**

Không giả định; mở các file sau và ghi lại kết quả (đưa vào mô tả PR):

| Cần xác nhận | Nơi xem | Hệ quả |
|---|---|---|
| Tên hằng và payload thật của sự kiện (`*_EVT.*`) mà các service **đang phát** | `libs/shared/src/contracts/{maintenance,device,inventory,user}/*.events.ts` và các `*-events.publisher.ts` | Không có event/trường nào mình cần thì **ghi nhận và hỏi**, đừng tự phát minh. Thay đổi publisher của service khác chỉ thêm trường (additive), không đổi trường cũ. |
| Payload sự kiện mang `userId` hay chỉ `employeeId` | Như trên | Chỉ ghi user ID vào notification DB; nếu event chỉ có employee ID, quyết định cách resolve trong phase đó. |
| Các event user-service thực sự phát | `user.patterns.ts`, `user-events.publisher.ts` | Event đầu tiên triển khai là `evt.user.role_changed`; không tự suy diễn các event khác. |
| Cách resolve người nhận cho event tương lai | Contract/publisher của service nguồn và các RPC liên quan | Không mặc định dùng chung một resolver; không đưa employee ID vào notification DB. |
| `ResponseInterceptor` hiện bọc response thế nào; guard dùng `switchToHttp()` | `apps/api-gateway/src/common/interceptors/response.interceptor.ts`, `guards/*` | Cần sửa để không phá SSE (mục 5.3). |
| JWT `sub` và `employeeId` | `libs/shared/src/types/jwt-payload.ts` | Notification ownership dùng `sub` (`users.id`), không `employeeId`. |

---

## 2. Database `notification_db`

Database `notification_db` trên Neon đã có schema được pull bên dưới; **không dùng `prisma migrate`**, không seed. Agent **không** chạy `migrate dev`.

### 2.1 DDL tham chiếu (PostgreSQL)

```sql
CREATE TYPE notification_tag AS ENUM ('ticket', 'task', 'device', 'inventory', 'inform', 'other');

CREATE TABLE notifications (
  id              serial PRIMARY KEY,
  creator_id      int,                                   -- users.id của người gây ra; NULL nếu không biết
  title           varchar(200) NOT NULL,
  tag             notification_tag NOT NULL DEFAULT 'inform',
  content         text,
  event_type      varchar(100),                          -- routing key nguồn, vd 'evt.maintenance.ticket_created'
  ref_type        varchar(50),                           -- 'ticket' | 'task' | 'device' | 'item' | 'user' ...
  ref_id          int,                                   -- id đối tượng để client điều hướng
  source_event_id uuid UNIQUE,                           -- EventEnvelope.eventId, chống tạo trùng
  created_at      timestamptz DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE noti_users (
  noti_id     int NOT NULL REFERENCES notifications(id) ON DELETE CASCADE,
  receiver_id int NOT NULL,                              -- users.id của người nhận
  is_read     boolean NOT NULL DEFAULT false,
  read_at     timestamptz,
  PRIMARY KEY (noti_id, receiver_id)
);

-- danh sách/đếm "của tôi", mới nhất trước, lọc chưa đọc
CREATE INDEX noti_users_receiver_idx ON noti_users (receiver_id, is_read, noti_id DESC);
```

Ghi chú:

- Schema Prisma đã pull thực tế: model `notifications` dùng khóa `id`; model `noti_users` dùng khóa ngoại `noti_id` tham chiếu `notifications.id`. Hai giá trị này bằng nhau cho cùng thông báo nhưng không phải cùng tên field.
- `notifications.id` tăng dần; khi truy vấn qua `noti_users`, dùng `noti_users.noti_id` làm **cursor phân trang**. SSE `id` là `notifications.id`.
- Danh sách "tất cả" (không lọc `is_read`) có thể phải sort thêm trên index trên. Chưa cần xử lý; nếu `EXPLAIN` chậm thì thêm `(receiver_id, noti_id DESC)`.
- `receiver_id`/`creator_id` chứa `users.id` nhưng không có FK (khác database với `user_db`).

### 2.2 Pull schema

`apps/notification-service/prisma/schema.prisma` hiện đã được pull từ database thực tế. File dùng Prisma 7 generator `prisma-client`, output `../src/prisma/generated`, enum `notification_tag` và các field bên dưới; datasource URL được nạp qua `prisma.config.ts`, không đặt trong block datasource.

Các script đã có trong `package.json` gốc:

```json
"prisma:pull:notification": "prisma db pull --config apps/notification-service/prisma.config.ts",
"prisma:generate:notification": "prisma generate --config apps/notification-service/prisma.config.ts",
"prisma:studio:notification": "prisma studio --config apps/notification-service/prisma.config.ts",
"start:notification": "nest start notification-service --watch"
```

Chỉ chạy `prisma db pull` khi chủ dự án thay đổi schema database. Sau khi pull hoặc khi generated client chưa đồng bộ, chạy `npm run prisma:generate:notification`.

**Giữ nguyên tên model/field sau khi pull**: `notifications.id`, `notifications.tag`, `noti_users.noti_id`, `noti_users.receiver_id`... (ID là `Int`; không đổi sang camelCase hay thêm `@map` thừa). Schema thực tế cần có:

| Kiểm tra | Nếu không khớp |
|---|---|
| `notifications.id Int @id @default(autoincrement())`; `noti_users` có `@@id([noti_id, receiver_id])` (unique selector là `noti_id_receiver_id`) | Thiếu khóa → sửa bảng trên Neon rồi pull lại. |
| `noti_users.notifications` relation tham chiếu `notifications.id` | Thiếu/sai relation → kiểm tra khóa ngoại rồi pull lại. |
| `notifications.source_event_id` là `String? @unique @db.Uuid` | Thiếu UNIQUE → idempotency không hoạt động. |
| Enum `notification_tag` có đủ 6 giá trị; `notifications.created_at` là `DateTime? @db.Timestamptz(6)` | Mapper phải chấp nhận `null` (`?.toISOString()`). |
| `notifications.tag` dùng `notification_tag`; generator output là `../src/prisma/generated` | Đồng bộ generator/client với schema đã pull. |

Không chạy lại `db pull` nếu không đổi cấu trúc bảng (sẽ ghi đè chỉnh sửa).

### 2.3 `.env`

`apps/notification-service/.env.example` (commit), copy thành `.env` (không commit); compose bắt buộc file này tồn tại:

```env
DATABASE_URL=postgresql://<user>:<pass>@<host>-pooler.<region>.aws.neon.tech/notification_db?sslmode=require
# Gọi user-service để đổi role → employeeId
RPC_TIMEOUT_MS=5000
RECIPIENT_CACHE_TTL_SECONDS=60
```

---

## 3. Contract trong `libs/shared/src/contracts/notification/`

Hợp đồng notification đã được export từ `libs/shared/src/index.ts`. Bảng dưới mô tả đích đầy đủ; phase đầu chỉ cần các event/type được dùng để nhận `evt.user.role_changed` và phát `evt.notification.sent`.

| File | Nội dung |
|---|---|
| `notification.patterns.ts` | Mục tiêu đầy đủ: `NOTIFICATION_CMD` (5 lệnh ở mục 0.2) và `NOTIFICATION_EVT` (`SENT: 'evt.notification.sent'`, `FAILED: 'evt.notification.failed'`). Phase đầu chỉ dùng `SENT` và chưa bật các RPC còn lại. |
| `notification.enums.ts` | `NotificationTag` (const object + type, **không import Prisma**: `ticket, task, device, inventory, inform, other`) và sau này bổ sung `NotiRefType` (`ticket, task, device, item, user`). Gateway/client dùng để điều hướng. |
| `notification.dto.ts` | Đích REST: `ListNotificationsQueryDto`: `cursor?` (`@Type(() => Number) @IsInt() @Min(1)`), `limit?` (1–50, mặc định 20), `unreadOnly?` (dùng `@Transform` boolean như `DownloadUrlQueryDto`), `tag?` (`@IsIn(Object.values(NotificationTag))`). `MarkAllReadDto`: `tag?`. |
| `notification.messages.ts` | `FindMyNotificationsMsg {userId, query}`, `UnreadCountMsg {userId}`, `MarkReadMsg {id, userId}`, `MarkAllReadMsg {userId, tag?}`, `FindSinceMsg {userId, afterId, limit}`. |
| `notification.types.ts` | `NotificationBase`, `NotificationView`, `CursorPage<T>`, `MarkReadResult`. |
| `notification.events.ts` | `NotificationSentPayload`. **Không** chứa dữ liệu nhạy cảm. |
| `index.ts` | Re-export tất cả. |

Kiểu dữ liệu chính:

```ts
export interface NotificationBase {
  id: number;                    // notifications.id
  title: string;
  tag: NotificationTag;
  content: string | null;
  eventType: string | null;
  refType: string | null;
  refId: number | null;
  creatorId: number | null;      // users.id
  createdAt: string | null;      // ISO; DB column is nullable
}
export interface NotificationView extends NotificationBase { isRead: boolean; readAt: string | null }
export interface CursorPage<T> { items: T[]; nextCursor: number | null }
export interface MarkReadResult { updated: number; unreadCount: number }
export interface NotificationSentPayload { notification: NotificationBase; receiverIds: number[] } // users.id
```

Phân trang dùng **cursor** (`noti_users.noti_id < cursor`, sắp xếp `noti_users.noti_id DESC`) vì dữ liệu chỉ tăng và id đơn điệu; kết quả lấy thông tin từ `notifications.id`. Không dùng `Paginated<T>` (theo offset).

---

## 4. `notification-service`

### 4.1 Cây thư mục

```text
apps/notification-service/
├── prisma/schema.prisma            # sau db pull
├── prisma.config.ts
├── src/
│   ├── main.ts
│   ├── app.module.ts
│   ├── prisma/                     # chép nguyên từ user-service
│   ├── messaging/
│   │   ├── messaging.module.ts     # @Global, consumer controllers, import NotificationsModule
│   │   ├── notification-events.publisher.ts
│   │   └── consumers/
│   │       ├── maintenance-events.consumer.ts
│   │       ├── device-events.consumer.ts
│   │       ├── inventory-events.consumer.ts
│   │       └── user-events.consumer.ts      # phase đầu: evt.user.role_changed
│   └── modules/notifications/
│       ├── notifications.module.ts          # exports: NotificationDispatcher
│       ├── notifications.controller.ts      # phase REST/RPC sau
│       ├── notifications.service.ts         # phase REST/RPC sau
│       ├── notification-dispatcher.service.ts # phase đầu: role_changed, dùng userId trong event
│       ├── recipient-resolver.service.ts    # tách riêng khi thêm nhiều loại người nhận
│       ├── notification-templates.ts        # tách hàm thuần khi thêm nhiều event
│       └── notifications.mapper.ts          # phase truy vấn sau
├── tsconfig.app.json
└── .env.example
```

### 4.2 Wiring module

- `MessagingModule` là `@Global()`, khai báo consumer trong `controllers` và import `NotificationsModule` để inject `NotificationDispatcher`.
- `NotificationsModule` đăng ký `BUS_CLIENT` qua `ClientsModule.registerAsync` để publisher phát `evt.notification.sent`. Phase đầu không cần RPC client tới `user-service`.
- `NotificationsModule` **không** import `MessagingModule` (global, không tạo vòng).
- `main.ts`: chép từ `user-service`, dùng `QUEUES.NOTIFICATION`, `inheritAppConfig: true`, không listen HTTP.
- `app.module.ts`: `envFilePath: ['apps/notification-service/.env', '.env']`, import `PrismaModule` và `MessagingModule`; `MessagingModule` nạp `NotificationsModule`.

### 4.3 Publisher

`messaging/notification-events.publisher.ts` theo đúng mẫu `AiEventsPublisher`: `onApplicationBootstrap` gọi `connect()`, `buildEvent({ type, source: SERVICES.NOTIFICATION, data, actorId? })`, `emit()` fire-and-forget và chỉ log khi lỗi.

- `sent(payload: NotificationSentPayload)`: **bắt buộc**.
- `failed(...)`: tùy chọn, chỉ dùng khi hết retry (mục 7); không nhét nội dung thông báo.

### 4.4 Consumer: mỏng, không ném lỗi

Mỗi consumer là `@Controller()` với `@EventPattern(<HẰNG_SỰ_KIỆN>)` nhận `@Payload() event: EventEnvelope<Payload>`.

- Chỉ làm: kiểm tra tối thiểu payload (thiếu trường bắt buộc → log warn và bỏ), gọi `dispatcher.dispatch(...)`.
- **Bọc `try/catch` toàn bộ**, log kèm `event.eventId` và `event.type`. Không ném lỗi ra ngoài.
- **Không bind `evt.#` hay `evt.notification.*`** (tránh vòng lặp tự nghe chính mình). Chỉ bind đúng các sự kiện ở mục 4.5 (Nest tự bind theo `@EventPattern`).
- Tên hằng sự kiện lấy đúng từ contract (đừng gõ chuỗi tay).

### 4.5 Template và bảng người nhận

`notification-templates.ts` gồm **hàm thuần** (dễ test) nhận `EventEnvelope<payload>` và trả:

```ts
interface NotificationDraft {
  title: string;                 // ≤ 200 ký tự (cắt bớt nếu dài)
  content?: string;
  tag: NotificationTag;
  eventType: string;             // envelope.type
  refType?: NotiRefType; refId?: number;
  creatorId?: number;            // users.id nếu biết
  recipients: { userIds: number[]; roles: Role[] };
}
```

Quy ước nội dung: tiếng Việt, ngắn, có mã/tên đối tượng; cắt mô tả dài (ví dụ ≤ 200 ký tự); **không** đưa mật khẩu, token, dữ liệu cá nhân không cần thiết.

Bảng người nhận **đề xuất** (xác nhận lại theo payload thật ở mục 1; chuẩn hóa mọi recipient thành `userId` trước khi lưu):

| Sự kiện | `tag` | `ref_type` | Người nhận | Ghi chú |
|---|---|---|---|---|
| `maintenance.ticket_created` | `ticket` | `ticket` | Role `MANAGER` | |
| `maintenance.ticket_assigned` | `ticket` | `ticket` | Kỹ thuật viên được giao | Cần xác định cách resolve `employeeId` thành `userId` trong phase đó. |
| `maintenance.ticket_completed` | `ticket` | `ticket` | Người tạo phiếu | Cần xác định cách resolve `employeeId` thành `userId` trong phase đó. |
| `device.broken` | `device` | `device` | Role `ADMIN`, `MANAGER` | Nếu `maintenance-service` tự tạo phiếu khi `device.broken`, MANAGER sẽ nhận 2 thông báo. Giữ mặc định này, ghi vào PR để chủ dự án quyết định bỏ bớt. |
| `inventory.low_stock` | `inventory` | `item` | Role `ADMIN`, `MANAGER` | |
| `evt.user.created` | — | — | Không gửi notification trong phase đầu | Không thay bằng event `user.registered`; event này không có trong contract. |
| `evt.user.role_changed` | `inform` | `user` | **Chỉ user bị đổi role** | Phase đầu: `receiver_id = event.data.userId`, `creator_id = event.actorId`; không gọi RPC và không kiểm tra trạng thái employee. |

Khi biết actor, `creator_id` có thể lưu `actorId` vì đây là `users.id`; đừng dùng actor làm receiver trừ khi chính actor là người nhận theo nghiệp vụ. Với event role change, actor admin chỉ là creator, người nhận là user bị đổi role.

Trong phase đầu chỉ bind `USER_EVT.ROLE_CHANGED`. Các event `created`, `logged_in`, `login_failed`, `updated`, `password_changed` và `deactivated` chưa tạo notification; `activated` có constant nhưng hiện publisher chưa phát event đó.

### 4.6 Tra người nhận theo role (`RecipientResolverService`)

Các event khác chưa có quy tắc recipient trong phase đầu. Khi thêm event theo role, quyết định riêng cách tìm `userId[]` và điều kiện active theo nghiệp vụ; không giả định `employeeId` dùng được làm notification owner.

Nếu event có nhiều kiểu ID, thêm bước mapping riêng theo contract/RPC đã kiểm chứng rồi mới ghi các ID chuẩn `users.id`. Tránh N+1 RPC; chỉ thêm lệnh lookup khi có event cụ thể cần nó.

### 4.7 `NotificationDispatcher`: ghi DB và phát sự kiện

Thứ tự bắt buộc:

1. Dựng draft từ template, resolve người nhận (mục 4.6). Phase đầu xử lý template và lookup trực tiếp trong dispatcher.
2. **Một transaction**: tạo `notifications` (kèm `source_event_id = envelope.eventId`) rồi tạo `noti_users` với `noti_id = notifications.id` và `receiver_id` là user ID.
3. Nếu `create` ném lỗi unique `P2002` trên `source_event_id` → đây là sự kiện đã xử lý: **bỏ qua, không phát lại** `evt.notification.sent`.
4. **Sau khi commit** mới gọi `publisher.sent({ notification, receiverIds })`. Phát lỗi chỉ log (DB đã có dữ liệu; client lấy bù được).
5. Log số người nhận và `eventId`.

Không phát `sent` nếu không có thay đổi dữ liệu.

Trong phase đầu, dispatcher chỉ xử lý `evt.user.role_changed`; lưu `creator_id = envelope.actorId` (nếu có) và đúng một `receiver_id = event.data.userId`. Cả hai là `users.id`.

### 4.8 `NotificationsService`: truy vấn và đánh dấu đã đọc

- **`findMine`**: truy vấn `noti_users` theo `receiver_id = userId`, `orderBy noti_id desc`, `take limit + 1`, `include notifications`, điều kiện `noti_id < cursor`, `is_read = false` nếu `unreadOnly`, lọc `tag` qua relation. Dư 1 bản ghi → có `nextCursor` (= `noti_users.noti_id` của bản ghi cuối trong trang).
- **`unreadCount`**: `count({ receiver_id, is_read: false })`.
- **`markRead({ id, userId })`**: `updateMany({ where: { noti_id: id, receiver_id: userId, is_read: false }, data: { is_read: true, read_at: now } })`. Ở đây `id` là `notifications.id`, cùng giá trị với `noti_users.noti_id`. Nếu `count = 0`, kiểm tra tồn tại `(noti_id, receiver_id)`: không có → `NotFoundException` (trả 404, không dùng 403 để khỏi lộ sự tồn tại); có rồi → trả thành công (**idempotent**, `updated: 0`). Trả kèm `unreadCount` mới.
- **`markAllRead({ userId, tag? })`**: `updateMany` theo `receiver_id` + `is_read = false` (+ lọc `tag` qua relation, kiểm tra Prisma hỗ trợ trong `updateMany`; nếu không, truy `noti_id` trước rồi cập nhật theo danh sách).
- **`findSince({ userId, afterId, limit })`**: `noti_users.noti_id > afterId`, tăng dần, `take limit` (trần 200).
- Mapper `notifications.mapper.ts`: Prisma → `NotificationView` (`notifications.id` → `id`, `created_at?.toISOString() ?? null`...). Không trả field thừa.
- Lỗi nghiệp vụ dùng exception NestJS; `RpcErrorFilter` lo phần còn lại.

### 4.9 Controller RPC

Các RPC truy vấn/đánh dấu đọc sẽ được thêm ở phase REST sau. Phase đầu không bật `notifications.controller.ts`; chỉ có event consumer của `USER_EVT.ROLE_CHANGED`.

---

## 5. `api-gateway`: REST và SSE

### 5.1 Danh sách thay đổi

```text
apps/api-gateway/src/
├── main.ts                                   # SỬA: connectMicroservice (queue exclusive) + startAllMicroservices
├── app.module.ts                             # SỬA: import NotificationsModule
├── common/
│   ├── guards/jwt-auth.guard.ts              # SỬA: bỏ qua context không phải HTTP
│   ├── guards/roles.guard.ts                 # SỬA: như trên
│   ├── filters/rpc-to-http.filter.ts         # SỬA: nếu res.headersSent thì chỉ log, không ghi JSON
│   ├── interceptors/response.interceptor.ts  # SỬA: bỏ qua route SSE
│   └── decorators/raw-response.decorator.ts  # MỚI: @RawResponse() = SetMetadata
└── modules/notifications/
    ├── notifications.module.ts
    ├── notifications.controller.ts           # REST + @Sse('stream')
    ├── notification-stream.service.ts        # registry, replay, heartbeat, fan-out
    └── notification-events.consumer.ts       # @EventPattern(NOTIFICATION_EVT.SENT)
```

### 5.2 Gateway thành hybrid app (nhận `evt.notification.sent`)

- Trong `main.ts`, sau `NestFactory.create`, gọi `app.connectMicroservice({ transport: RMQ, options: {...} })` với:
  - `urls: [RABBITMQ_URL]`, `exchange: BUS_EXCHANGE`, `exchangeType: 'topic'`, `wildcards: true`, `noAck: true`.
  - `queue: 'gateway_sse_' + randomUUID()` (mỗi instance một tên), `queueOptions: { exclusive: true, autoDelete: true, durable: false }`.
  - **Không** dùng `inheritAppConfig` (để filter/pipe HTTP không áp vào handler RPC); thay `app.listen` bằng `await app.startAllMicroservices()` rồi `await app.listen(port)`.
- Dựng options **ngay trong `main.ts` của gateway** (không đưa vào `libs/shared` vì chỉ một app dùng).
- Mỗi replica nhận **mọi** `evt.notification.sent` và chỉ đẩy cho kết nối cục bộ của nó; instance chết thì queue tự xóa.
- Số kết nối CloudAMQP tăng thêm 1 (cập nhật mục 8 của `folder_structure.md`).

### 5.3 Ba chỗ phải sửa để không phá luồng HTTP hiện có

1. **Guards (`APP_GUARD`) chạy cả trên handler microservice** của hybrid app. Ở đầu `canActivate` của `JwtAuthGuard` và `RolesGuard`: `if (ctx.getType() !== 'http') return true;`. Nếu không, consumer sự kiện sẽ lỗi (`req.headers` undefined).
2. **`ResponseInterceptor`** hiện bọc mọi giá trị trả về thành `{success, data, meta}`. Với SSE, mỗi `MessageEvent` bị bọc sẽ sai định dạng. Thêm decorator `@RawResponse()` (metadata) và để interceptor `return next.handle()` khi route có metadata này. **Đọc code hiện tại của interceptor trước khi sửa.**
3. **`RpcToHttpFilter`**: sau khi SSE đã gửi header, `res.status().json()` sẽ ném lỗi. Đầu `catch()`: `if (res.headersSent) { log; return; }`. Lỗi *bên trong* stream xử lý bằng `catchError` trong Observable (mục 5.5), không ném ra filter.

### 5.4 REST controller

Mẫu giống `UsersController`: chỉ validate DTO, lấy `@CurrentUser()`, gọi `bus.send()`; **không** `@Roles` (mọi người dùng đăng nhập). Thứ tự khai báo: `stream`, `unread-count`, `read-all`, rồi mới `:id/read` (`ParseIntPipe`).

```ts
// ví dụ khung
@Get() list(@Query() query: ListNotificationsQueryDto, @CurrentUser() u: JwtPayload) {
  return this.bus.send<CursorPage<NotificationView>, FindMyNotificationsMsg>(
    NOTIFICATION_CMD.FIND_MINE, { userId: u.sub, query });
}
```

### 5.5 SSE: đặc tả hành vi (`NotificationStreamService` + `@Sse('stream')`)

**Giao thức.** `GET /api/notifications/stream`, `Content-Type: text/event-stream`. Dùng `@Sse()` của NestJS (trả `Observable<MessageEvent>`) kèm `@RawResponse()`. Các loại sự kiện:

| `event:` | `id:` | `data` | Khi nào |
|---|---|---|---|
| `ready` | không | `{ unreadCount }` | Ngay khi kết nối (gọi `unread_count`; lỗi thì gửi `{}`) |
| `notification` | `notifications.id` (cũng là `noti_users.noti_id`) | `NotificationView` (`isRead: false`) | Có thông báo mới cho người dùng |
| `ping` | không | rỗng | Heartbeat mỗi `SSE_HEARTBEAT_MS` (mặc định 25000) |
| `resync` | không | `{}` | Số thông báo bị lỡ vượt `SSE_REPLAY_LIMIT` → client tự gọi `GET /notifications` |
| `reauth` | không | `{}` | Sắp đóng vì access token hết hạn |

Chỉ `notification` mang `id` để `Last-Event-ID` của trình duyệt/thư viện luôn là `notifications.id` mới nhất. Đặt `retry: 5000` ở sự kiện đầu.

**Registry.** `Map<userId, Set<Subscriber>>`; `Subscriber` gồm `Subject<MessageEvent>`, thời điểm hết hạn token. Khi có `evt.notification.sent`: với mỗi `receiverId` (user ID) đang có kết nối thì đẩy `notification`. Teardown (client ngắt) dùng `finalize` để gỡ khỏi registry và dọn timer.

**Thuật toán kết nối (theo thứ tự).**

1. Lấy `userId = sub`, `exp` từ JWT (`@CurrentUser()`).
2. Nếu số kết nối của user ≥ `SSE_MAX_CONNECTIONS_PER_USER` (mặc định 5), `complete()` kết nối **cũ nhất**.
3. **Đăng ký vào registry trước** (đệm sự kiện mới), sau đó nếu có header `Last-Event-ID` hợp lệ thì gọi `cmd.notification.find_since` (`limit = SSE_REPLAY_LIMIT`, mặc định 100) và phát lại theo thứ tự tăng dần. Đệm + loại trùng theo `id > lastSentId` để không mất hoặc lặp sự kiện giữa replay và live. Nhiều hơn limit → gửi `resync` thay vì replay.
4. Gửi `ready`.
5. Trộn (`merge`) với heartbeat `interval(...)`.
6. `takeUntil(timer(exp * 1000 - Date.now()))`: trước khi đóng gửi `reauth`.
7. `catchError` trong stream: log và `EMPTY`/complete; không ném lỗi ra filter.

`OnModuleDestroy`: `complete()` mọi subject để shutdown gọn.

**Header/proxy.** Xác nhận bằng `curl -N` rằng response có `Content-Type: text/event-stream`, `Cache-Control: no-cache` và không bị buffer. Nếu Nest chưa tự thêm thì thêm `X-Accel-Buffering: no`. Mọi reverse proxy phía trước (nginx...) phải tắt buffering và dùng HTTP/1.1 trở lên; không bật nén cho route này.

### 5.6 Env của gateway

Thêm vào `apps/api-gateway/.env.example` và `.env`:

```env
SSE_HEARTBEAT_MS=25000
SSE_MAX_CONNECTIONS_PER_USER=5
SSE_REPLAY_LIMIT=100
```

---

## 6. Phía client (tham chiếu cho frontend, không phải đầu việc backend)

```ts
import { fetchEventSource } from '@microsoft/fetch-event-source';

await fetchEventSource(`${API}/notifications/stream`, {
  headers: { Authorization: `Bearer ${accessToken}` },
  openWhenHidden: true,
  onmessage(ev) {
    if (ev.event === 'notification') addIfNew(JSON.parse(ev.data));   // khử trùng theo id
    if (ev.event === 'ready') setUnread(JSON.parse(ev.data).unreadCount);
    if (ev.event === 'resync') refetchList();
    if (ev.event === 'reauth') refreshTokenThenReconnect();
  },
});
```

Quy tắc: thư viện tự gửi `Last-Event-ID` khi reconnect; sau mỗi lần (re)connect nên gọi thêm `GET /notifications` để hợp nhất và khử trùng theo `id`; đánh dấu đọc dùng cập nhật lạc quan rồi gọi `PATCH`, dùng `unreadCount` trả về để chỉnh lại badge; mỗi tab một stream (trình duyệt giới hạn ~6 kết nối HTTP/1.1 mỗi domain, ưu tiên HTTP/2 ở môi trường chạy thật).

---

## 7. Độ tin cậy và vận hành

| Tình huống | Hành vi |
|---|---|
| `notification-service` tắt | Sự kiện nằm trong `notification_queue` (durable) và được xử lý khi bật lại, **nếu queue đã từng được tạo**. |
| Consumer xử lý lỗi sau khi nhận | `noAck: true` nên sự kiện mất; consumer log kèm `eventId`. Phase đầu không có RPC tra người nhận/retry. Nếu cần chặt hơn, chuyển consumer sang `noAck: false` + ack thủ công (xem mục 5 quy tắc 9 của `folder_structure.md`); **không tự đổi** nếu chưa được yêu cầu. |
| RabbitMQ giao trùng | `source_event_id UNIQUE` + bắt `P2002` → bỏ qua. |
| Gateway tắt / client mất kết nối | Không mất dữ liệu (đã ghi DB); client reconnect với `Last-Event-ID` hoặc `GET /notifications`. |
| Hai replica gateway | Mỗi cái có queue riêng nên cùng nhận sự kiện, cùng chỉ đẩy cho kết nối của mình. |
| `evt.notification.sent` bị mất | Chỉ làm trễ realtime; dữ liệu vẫn trong DB. |
| `id` có thể lệch thứ tự rất hiếm khi 2 transaction commit đảo thứ tự | Giảm nhẹ bằng việc client gọi list sau khi reconnect (mục 6). |

Hạn chế đã biết: token của tài khoản vừa bị vô hiệu hóa vẫn giữ stream đến khi `exp` (cùng hạn chế chung của gateway ở `user-service_instruction.md` mục 11).

---

## 8. Docker

Block `notification-service` đã có trong `docker-compose.yml` (`env_file: [.env, apps/notification-service/.env]`); **chỉ cần tạo file `.env`**. Gateway đã có `ports`; không thêm service/container mới. Dockerfile tự chạy `prisma generate` nếu có `apps/notification-service/prisma/schema.prisma`.

```bash
docker compose up --build notification-service api-gateway user-service
```

---

## 9. Kiểm thử và nghiệm thu

**Hạ tầng**

1. Log `notification-service` không lỗi RabbitMQ/Neon/Prisma; trong phase đầu `notification_queue` bind đúng `evt.user.role_changed` (các binding còn lại chỉ thêm ở phase tương ứng).
2. Gateway có queue `gateway_sse_<uuid>` (exclusive, auto-delete) bind `evt.notification.sent`; tắt gateway thì queue biến mất.

**Kịch bản end-to-end** (dùng `curl -N` cho stream):

```bash
BASE=http://localhost:3000/api
curl -N $BASE/notifications/stream -H "Authorization: Bearer $TOKEN"        # terminal A, giữ mở
# terminal B: gây ra sự kiện (tạo phiếu bảo trì, báo hỏng thiết bị...) rồi:
curl -s "$BASE/notifications?limit=20&unreadOnly=true" -H "Authorization: Bearer $TOKEN"
curl -s $BASE/notifications/unread-count -H "Authorization: Bearer $TOKEN"
curl -s -X PATCH $BASE/notifications/<id>/read -H "Authorization: Bearer $TOKEN"
curl -s -X PATCH $BASE/notifications/read-all -H "Authorization: Bearer $TOKEN"
```

Để thử nhanh không cần service nguồn: trong CloudAMQP Manager publish vào exchange `app.bus` với routing key là tên sự kiện, body dạng `{"pattern":"<routing key>","data":<EventEnvelope JSON>}` (đối chiếu định dạng body mà Nest `emit()` thực tế gửi).

| Thao tác | Kết quả mong đợi |
|---|---|
| Admin đổi role của user | Chỉ user bị đổi role nhận một notification; `receiver_id = event.data.userId`, `creator_id = event.actorId` |
| User bị đổi role không có employee record | Vẫn tạo notification cho `userId`; không gọi `user-service` để tra employee |
| Có sự kiện, user đang mở stream (phase SSE sau) | Nhận `event: notification` với `id` = `notifications.id`, `isRead: false` |
| Gửi **cùng `eventId`** hai lần | Chỉ một bản ghi `notifications`, chỉ một lần `sent` |
| Sự kiện không resolve được người nhận | Không tạo thông báo; có log warn |
| Tắt `user-service` rồi gửi `evt.user.role_changed` | Notification vẫn được tạo; flow này không gọi `user-service` |
| Ngắt stream, tạo thêm thông báo, kết nối lại với `Last-Event-ID` | Nhận bù đúng các thông báo bị lỡ, không lặp |
| Bị lỡ nhiều hơn `SSE_REPLAY_LIMIT` | Nhận `resync` |
| Giữ stream hơn thời hạn access token | Nhận `reauth` rồi bị đóng |
| Mở quá `SSE_MAX_CONNECTIONS_PER_USER` kết nối | Kết nối cũ nhất bị đóng |
| `PATCH /notifications/:id/read` của thông báo thuộc người khác hoặc id không có | 404 |
| `PATCH` đánh dấu đã đọc hai lần | Lần hai thành công, `updated: 0`; `read_at` giữ nguyên |
| `GET /notifications` không token | 401; các route HTTP khác của gateway vẫn có envelope `{success,data,meta}` như cũ |
| Hai tab cùng user | Cả hai nhận thông báo |

Test đơn vị nên có cho: hàm template (mỗi sự kiện), gộp/khử trùng người nhận, phân trang cursor, `markRead` idempotent.

---

## 10. Cập nhật các tài liệu khác

- `folder_structure.md`:
  - Mục 2: ghi rõ phase đầu chỉ nghe `evt.user.role_changed`; không ghi gateway SSE/queue như đã triển khai cho tới phase đó thật sự được làm.
  - Mục 3/4: notification DB giữ user IDs; ở gateway thêm `modules/notifications` và `common/interceptors` ở phase SSE.
  - Mục 7: thêm biến `SSE_*` khi triển khai gateway SSE.
- `api-gateway_instruction.md`: bảng mục 0 thêm các route `/notifications/*`; sửa câu "`notifications` chưa có route"; thêm ghi chú guard bỏ qua context không phải HTTP, `@RawResponse()`, hybrid app.
- Khi thêm một sự kiện nguồn mới: cập nhật template, bảng ở mục 4.5 và contract.

---

## 11. Danh sách file

| Đường dẫn | Việc |
|---|---|
| `libs/shared/src/contracts/notification/{notification.patterns,notification.enums,notification.dto,notification.messages,notification.types,notification.events,index}.ts` | Đã có scaffold; mở rộng theo phase |
| `libs/shared/src/index.ts` | Đã export `notification` |
| `apps/notification-service/prisma/schema.prisma`, `prisma.config.ts`, `.env.example` | Đã pull/cấu hình; giữ schema thực tế |
| `apps/notification-service/src/{main,app.module}.ts` | Có sẵn; chỉ sửa theo yêu cầu phase |
| `apps/notification-service/src/messaging/{messaging.module,notification-events.publisher}.ts`, `consumers/user-events.consumer.ts` | Phase đầu: nhận `evt.user.role_changed`, phát `evt.notification.sent` |
| `apps/notification-service/src/modules/notifications/*` | Phase đầu: dispatcher lưu thông báo cho một user |
| `apps/{maintenance,device,inventory}-service/src/messaging/*publisher*.ts` + contract events | Khi triển khai phase tương ứng, xác định/resolve user ID; chỉ bổ sung payload theo hướng additive nếu cần |
| `apps/api-gateway/src/main.ts`, `app.module.ts` | Sửa |
| `apps/api-gateway/src/common/{guards,filters,interceptors,decorators}/*` | Sửa/Tạo như mục 5.1 |
| `apps/api-gateway/src/modules/notifications/*` | Tạo |
| `apps/api-gateway/.env.example`, `.env` | Thêm biến `SSE_*` |
| `package.json` | Đã có 4 script `*:notification` |
| `folder_structure.md`, `api-gateway_instruction.md`, `user-service_instruction.md` | Cập nhật (mục 10) |

Không cần package mới ở backend (`@nestjs/microservices`, `@prisma/*`, `rxjs` đã có). Thêm test cho các hành vi mới khi được yêu cầu/triển khai ở phase tiếp theo.

---

## 12. Trình tự thực hiện và checklist

1. **Khảo sát** (mục 1): ghi lại tên sự kiện, payload, ý nghĩa `userId`/`employeeId`, hành vi `ResponseInterceptor`.
2. **Database**: schema đã pull; chỉ generate lại khi schema database đổi.
3. **Contract** trong `libs/shared`; export đã bật.
4. **Khung `notification-service`**: prisma, messaging, `app.module`, `main.ts`; phase đầu bind `evt.user.role_changed`.
5. **Truy vấn + RPC handler** (`NotificationsService`, controller) ở phase REST sau.
6. **Gateway REST** (list, unread-count, mark read) kèm sửa `ResponseInterceptor`/filter nếu cần (phase sau).
7. **Dispatcher + resolver + consumer**: phase đầu hoàn tất cho `evt.user.role_changed`; event còn lại triển khai từng phase sau.
8. **Gateway SSE**: hybrid app, sửa guard, registry, replay, heartbeat, `reauth` (phase sau).
9. **Kiểm thử** theo mục 9; cập nhật tài liệu (mục 10).

Phạm vi triển khai hiện tại dừng sau event user-service `evt.user.role_changed`; consumer maintenance/device/inventory, REST notification và gateway SSE vẫn là phần việc cho phase tiếp theo.

Checklist bàn giao (tham chiếu checklist background job trong `ticket-priority-reranking-job.md`):

- [x] Ghi DB trước, phát `sent` sau; idempotent theo `source_event_id`.
- [x] Consumer không ném lỗi, log đủ `eventId`; chỉ bind đúng `USER_EVT.ROLE_CHANGED`.
- [x] Với `evt.user.role_changed`, `receiver_id = event.data.userId`, `creator_id = event.actorId`; không phụ thuộc employee record.
- [ ] Với REST ở phase sau, `userId` lấy từ JWT `sub`; mark-read chỉ tác động hàng của chính người dùng.
- [ ] Guard bỏ qua context không phải HTTP; SSE không bị bọc envelope; filter không ghi JSON sau khi gửi header.
- [ ] Giới hạn kết nối/người dùng, heartbeat, đóng khi token hết hạn, dọn registry khi ngắt.
- [x] Không có secret/dữ liệu nhạy cảm trong nội dung notification của `user.role_changed`.
- [ ] Danh sách điểm cần chủ dự án xác nhận (mục 4.5: `device.broken` trùng `ticket_created`; `ticket_completed` thêm mới) được ghi trong mô tả PR.

---

## 13. Hạn chế và mở rộng (chưa làm)

| Muốn thêm | Hướng đi, không đổi cấu trúc |
|---|---|
| Đồng bộ "đã đọc" giữa nhiều tab/thiết bị | Phát `evt.notification.read` sau `mark_read`; gateway đẩy SSE `event: read` cho các kết nối của user. |
| Xóa/lưu trữ thông báo cũ | Job định kỳ theo mẫu `ticket-priority-reranking-job.md` (timer theo vòng đời module, xóa theo batch, `ON DELETE CASCADE` đã có). Biến `NOTI_RETENTION_DAYS`. |
| Email / web push | Kênh gửi bổ sung trong `modules/notifications`, tách khỏi dispatcher; thiết kế riêng về độ tin cậy. |
| Không mất sự kiện khi consumer crash | Chuyển consumer sang `noAck: false` + ack thủ công; cân nhắc outbox ở service phát. |
| Tùy chọn nhận thông báo theo người dùng/tag | Bảng preferences riêng; dispatcher lọc người nhận trước khi ghi. |
| Nhiều replica `notification-service` | Cần xem lại các tác vụ nền; consumer queue dùng chung thì RabbitMQ tự chia tải, idempotency đã có. |
