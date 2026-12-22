# Hướng dẫn thiết lập rate limit và cache

Tài liệu này bổ sung hai cơ chế nhỏ, đúng chỗ cần, không thêm hạ tầng mới (chưa dùng Redis):

| Hạng mục | Nơi làm | Mục đích |
|---|---|---|
| Rate limit `login` / `refresh-token` | `api-gateway` | Chặn brute-force |
| Rate limit `ai/ask`, `ai/diagnose` | `api-gateway` | Bảo vệ quota/chi phí Gemini |
| Rate limit `upload-url` | `api-gateway` | Tránh spam bản ghi `uploading` và object rác |
| Cache role lookup | `user-service` | Bỏ query lặp lại vào bảng `roles` |

> Điều kiện: `api-gateway` và `user-service` đã chạy được (xem `api-gateway_instruction.md`, `user-service_instruction.md`).
> Tài liệu chỉ có **code mẫu đại diện**; áp dụng cùng mẫu cho các route còn lại trong cùng nhóm.

---

## 0. Nguyên tắc và phạm vi

- **Rate limit chỉ đặt ở gateway.** Các microservice không mở ra ngoài, chỉ nhận lệnh qua RabbitMQ nên không cần.
- **Dùng bộ nhớ trong tiến trình** (`@nestjs/throttler` mặc định). Đủ cho một instance gateway. Chạy nhiều replica thì mỗi replica đếm riêng (giới hạn thực tế = limit × số replica); khi đó mới cần store dùng chung (mục 6).
- **Cache chỉ cho dữ liệu gần như không đổi** (role). Không cache: presigned URL, thông báo/đếm chưa đọc, tồn kho, trạng thái phiếu.
- **Không cấu hình động**: giá trị limit đặt trong một file hằng số, đổi bằng sửa code.

---

## 1. Cài đặt

```bash
npm i @nestjs/throttler
```

Không cần package cho cache (dùng `Map` có TTL, mục 4).

---

## 2. Rate limit ở `api-gateway`

### 2.1 Hằng số giới hạn

`apps/api-gateway/src/common/rate-limit/rate-limit.constants.ts`

```ts
const MINUTE = 60_000;

/** ttl tính bằng mili giây. Chỉnh số ở đây, không rải khắp controller. */
export const RATE_LIMITS = {
  default: { limit: 120, ttl: MINUTE }, // áp cho mọi route (rộng rãi)
  auth:    { limit: 5,   ttl: MINUTE }, // login, refresh-token (theo IP)
  ai:      { limit: 10,  ttl: MINUTE }, // ask, diagnose (theo user)
  upload:  { limit: 20,  ttl: MINUTE }, // upload-url (theo user)
} as const;
```

### 2.2 Guard: đếm theo user nếu đã đăng nhập, ngược lại theo IP

`apps/api-gateway/src/common/rate-limit/app-throttler.guard.ts`

```ts
import { ExecutionContext, Injectable } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';

@Injectable()
export class AppThrottlerGuard extends ThrottlerGuard {
  /** Route public (login) chưa có req.user nên rơi về IP. */
  protected async getTracker(req: Record<string, any>): Promise<string> {
    return req.user?.sub ? `u:${req.user.sub}` : `ip:${req.ip}`;
  }

  /** Bỏ qua context không phải HTTP (handler RMQ của hybrid app, nếu gateway có thêm SSE). */
  protected async shouldSkip(ctx: ExecutionContext): Promise<boolean> {
    return ctx.getType() !== 'http';
  }
}
```

### 2.3 Đăng ký trong `app.module.ts`

```ts
import { ThrottlerModule } from '@nestjs/throttler';
import { AppThrottlerGuard } from './common/rate-limit/app-throttler.guard';
import { RATE_LIMITS } from './common/rate-limit/rate-limit.constants';

@Module({
  imports: [
    // ...các import hiện có
    ThrottlerModule.forRoot([RATE_LIMITS.default]),
  ],
  providers: [
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
    // PHẢI đứng sau JwtAuthGuard để req.user đã có khi tính tracker
    { provide: APP_GUARD, useClass: AppThrottlerGuard },
  ],
})
export class AppModule {}
```

### 2.4 Lấy IP thật khi chạy sau proxy/Docker

Nếu có reverse proxy phía trước, `req.ip` sẽ là IP của proxy và mọi người dùng bị gộp chung một bộ đếm. Trong `main.ts`:

```ts
import { NestExpressApplication } from '@nestjs/platform-express';

const app = await NestFactory.create<NestExpressApplication>(AppModule);
app.set('trust proxy', 1); // số proxy tin cậy phía trước; bỏ dòng này nếu gateway nhận request trực tiếp
```

### 2.5 Gắn limit riêng cho từng nhóm route (mẫu đại diện)

**Login / refresh-token** (`modules/auth/auth.controller.ts`):

```ts
import { Throttle } from '@nestjs/throttler';
import { RATE_LIMITS } from '../../common/rate-limit/rate-limit.constants';

@Public()
@Throttle({ default: RATE_LIMITS.auth })
@HttpCode(200)
@Post('login')
login(@Body() dto: LoginDto) { /* như cũ */ }
```

Áp dụng tương tự cho `refresh-token`.

**AI** (`modules/ai-assistant/ai-assistant.controller.ts`):

```ts
@Throttle({ default: RATE_LIMITS.ai })
@Roles(Role.ADMIN, Role.MANAGER, Role.TECHNICIAN)
@HttpCode(200)
@Post('ask')
ask(/* như cũ */) { /* ... */ }
```

Áp dụng tương tự cho `diagnose`. Các route đọc (`GET /ai/documents`, `GET /ai/conversations`...) giữ limit mặc định.

**Upload-url** (ví dụ `ai/documents/upload-url`; làm tương tự cho `devices/:id/images/upload-url` và `items/:id/images/upload-url`):

```ts
@Throttle({ default: RATE_LIMITS.upload })
@Roles(Role.ADMIN, Role.MANAGER)
@Post('documents/upload-url')
requestDocumentUpload(/* như cũ */) { /* ... */ }
```

Chỉ gắn cho route **xin URL**. Route `confirm` giữ mặc định vì phụ thuộc bản ghi đã tạo.

**Route cần bỏ qua** (chỉ khi thực sự có), ví dụ SSE `GET /notifications/stream`, đã có giới hạn kết nối theo user:

```ts
import { SkipThrottle } from '@nestjs/throttler';

@SkipThrottle()
@Sse('stream')
stream(/* ... */) { /* ... */ }
```

### 2.6 Phản hồi khi vượt giới hạn

Throttler ném `ThrottlerException` (HTTP 429) và gửi header `Retry-After`. `RpcToHttpFilter` hiện có xử lý như mọi `HttpException`, nên response vẫn có envelope `{ success: false, data: { statusCode: 429, message }, meta }`. **Không cần sửa filter.**

### 2.7 Giới hạn của cách này

- Login chỉ đếm theo **IP**. Kẻ tấn công đổi IP để thử một tài khoản sẽ không bị chặn. Nếu cần, thêm khóa tạm theo `username` sau khi thất bại nhiều lần (có thể dựa vào `evt.user.login_failed` hiện có); chưa làm ở giai đoạn này.
- Bộ đếm mất khi gateway khởi động lại.

---

## 3. Vì sao không rate limit ở service

Service chỉ nhận message từ RabbitMQ, nên mọi lưu lượng ngoài đều đã qua gateway. Muốn chống quá tải nội bộ (ví dụ Gemini quá quota) thì dùng `prefetchCount` của RMQ và retry/backoff sẵn có trong `GeminiService`, không thêm throttler.

---

## 4. Cache role lookup ở `user-service`

`UsersService.resolveRole(roleCode)` được gọi ở `createUser`, `updateRole`, `findAll` (khi lọc theo role). Bảng `roles` gần như không đổi (4 giá trị: ADMIN, MANAGER, TECHNICIAN, EMPLOYEE), nên cache trong bộ nhớ là đủ.

### 4.1 Cache có TTL tối giản

`apps/user-service/src/common/ttl-cache.ts`

> Đặt trong `user-service`, **không** đưa vào `libs/shared` (chỉ một app dùng, xem quy tắc ở `folder_structure.md` mục 4).

```ts
export class TtlCache<V> {
  private readonly store = new Map<string, { value: V; expiresAt: number }>();

  constructor(private readonly ttlMs: number) {}

  get(key: string): V | undefined {
    const hit = this.store.get(key);
    if (!hit) return undefined;
    if (hit.expiresAt < Date.now()) {
      this.store.delete(key);
      return undefined;
    }
    return hit.value;
  }

  set(key: string, value: V): void {
    this.store.set(key, { value, expiresAt: Date.now() + this.ttlMs });
  }

  clear(): void {
    this.store.clear();
  }
}
```

### 4.2 Dùng trong `UsersService.resolveRole`

```ts
import { TtlCache } from '../../common/ttl-cache';

const ROLE_CACHE_TTL_MS = 5 * 60_000; // 5 phút

@Injectable()
export class UsersService {
  private readonly roleCache = new TtlCache<roles>(ROLE_CACHE_TTL_MS);
  // ...constructor như cũ

  async resolveRole(roleCode: Role) {
    const cached = this.roleCache.get(roleCode);
    if (cached) return cached;

    const role = await this.prisma.roles.findUnique({ where: { code: roleCode } });
    if (!role) throw new NotFoundException('Role not found'); // không cache kết quả "không tìm thấy"

    this.roleCache.set(roleCode, role);
    return role;
  }
}
```

(`roles` là kiểu import từ `../../prisma/generated/client`.)

### 4.3 Lưu ý

- **Chỉ cache kết quả tìm thấy.** Không cache lỗi/null để role mới thêm có hiệu lực ngay.
- **Không cache** `findUserById` hay `users`: dữ liệu đổi theo thao tác của người dùng (đổi role, vô hiệu hóa) và `AuthService` cần dữ liệu mới nhất.
- Nếu sau này sửa bảng `roles` trực tiếp trên Neon, role cũ có thể tồn tại tối đa 5 phút (hoặc khởi động lại service).
- Mỗi replica có cache riêng; với dữ liệu gần như bất biến này không gây vấn đề.

### 4.4 Cache chưa làm (chỉ làm khi đo thấy chậm)

| Ứng viên | Ghi chú |
|---|---|
| Kết quả `cmd.*.stats` cho `report-service` | TTL ngắn (30–60 giây), đặt trong `report-service` |
| Ngữ cảnh device/ticket trong `ai-assistant` | Chỉ hữu ích khi hỏi nối tiếp nhiều lần theo cùng thiết bị |

---

## 5. Kiểm thử

**Login bị chặn sau 5 lần/phút:**

```bash
for i in $(seq 1 7); do
  curl -s -o /dev/null -w "%{http_code}\n" -X POST http://localhost:3000/api/auth/login \
    -H 'Content-Type: application/json' -d '{"username":"admin","password":"sai"}'
done
# kỳ vọng: 401 ×5 rồi 429 ×2
```

| Thao tác | Kết quả mong đợi |
|---|---|
| Gọi `login` vượt 5 lần/phút từ cùng IP | 429, có header `Retry-After` |
| Chờ hết `ttl` rồi gọi lại | Hoạt động bình thường |
| `POST /ai/ask` > 10 lần/phút bằng cùng token | 429 |
| Hai user khác nhau cùng gọi `/ai/ask` | Mỗi người có bộ đếm riêng (tracker `u:<sub>`) |
| `POST .../upload-url` > 20 lần/phút | 429; `confirm` không bị ảnh hưởng |
| Route không gắn `@Throttle` | Áp limit mặc định 120/phút |
| Tạo user hoặc đổi role hai lần liên tiếp | Lần hai không query `roles` (kiểm tra bằng log Prisma nếu bật query log) |
| Các route HTTP hiện có | Envelope `{success, data, meta}` không đổi |

---

## 6. Khi nào mở rộng

| Tình huống | Hướng đi |
|---|---|
| Chạy nhiều replica gateway, cần đếm chung | Dùng store dùng chung cho throttler (ví dụ Redis). Thêm `src/redis/` trong gateway và `REDIS_URL` theo `folder_structure.md` mục 11; không đặt trong `libs/shared`. |
| Cần khóa tài khoản sau nhiều lần đăng nhập sai | Xử lý ở `user-service` (đếm `login_failed` theo username), không làm ở gateway. |
| Cache cần nhất quán giữa các replica hoặc cần xóa chủ động | Chuyển cache sang store dùng chung; chỉ làm khi có nhu cầu thực. |

---

## 7. Danh sách file

| File | Việc |
|---|---|
| `package.json` | Thêm `@nestjs/throttler` |
| `apps/api-gateway/src/common/rate-limit/rate-limit.constants.ts` | Tạo |
| `apps/api-gateway/src/common/rate-limit/app-throttler.guard.ts` | Tạo |
| `apps/api-gateway/src/app.module.ts` | Import `ThrottlerModule`, thêm `APP_GUARD` (sau Jwt và Roles) |
| `apps/api-gateway/src/main.ts` | `trust proxy` nếu chạy sau proxy |
| `modules/auth/auth.controller.ts` | `@Throttle` cho `login`, `refresh-token` |
| `modules/ai-assistant/ai-assistant.controller.ts` | `@Throttle` cho `ask`, `diagnose`, `documents/upload-url` |
| `modules/devices`, `modules/inventory` controllers | `@Throttle` cho `.../images/upload-url` |
| `apps/user-service/src/common/ttl-cache.ts` | Tạo |
| `apps/user-service/src/modules/users/users.service.ts` | Cache trong `resolveRole` |

## 8. Checklist

- [ ] `AppThrottlerGuard` đăng ký **sau** `JwtAuthGuard` và `RolesGuard`.
- [ ] `trust proxy` đã cấu hình nếu có proxy phía trước.
- [ ] Login, refresh-token, ask, diagnose và mọi `upload-url` đã có `@Throttle`.
- [ ] Route SSE (nếu có) dùng `@SkipThrottle()`.
- [ ] Cache role không lưu kết quả "không tìm thấy".
- [ ] Đã chạy kịch bản ở mục 5.
