# Job tái xếp hạng priority ticket

Tài liệu này mô tả job `ReRankingTicketJob` (`re-ranking-ticket`) trong `maintenance-service` và làm checklist tham khảo cho các tác vụ chạy nền định kỳ khác.

Policy được định nghĩa trong `apps/maintenance-service/src/modules/tickets/re-ranking-ticket.policy.ts`. Job chạy sau khi ứng dụng khởi tạo xong, chạy lần đầu ngay lập tức, sau đó lặp mỗi 6 giờ; thời gian chờ được tính từ `ticket.re_priority_at`.

## 1. Phương án đề xuất

Job được đăng ký như provider riêng trong `TicketsModule`, tách khỏi `TicketsService`.

- Job chịu trách nhiệm chạy ngay khi khởi tạo và theo chu kỳ 6 giờ, gọi logic cập nhật, ghi log kết quả và xử lý lỗi.
- Policy chịu trách nhiệm xác định ticket nào đủ điều kiện và mức ưu tiên kế tiếp.
- Tầng truy cập dữ liệu thực hiện cập nhật có điều kiện, an toàn khi job chạy lặp hoặc đua với thao tác xác nhận ticket.
- Job hiện dùng timer theo vòng đời module để không thêm dependency scheduler. Nếu chuyển sang `@nestjs/schedule`, cần thêm dependency và khởi tạo `ScheduleModule` tại root module.
- Chưa cần tách thành một service/container triển khai độc lập. Nếu `maintenance-service` được chạy nhiều replica, cần đánh giá cơ chế điều phối; các cập nhật hiện tại có điều kiện theo priority, trạng thái và `re_priority_at`.

Trong repository hiện tại, `priority` đã được dùng để sắp xếp danh sách ticket trong `TicketsService.findAll`. Vì vậy, khi cập nhật giá trị được dùng làm priority, thứ tự truy vấn hiện tại sẽ phản ánh giá trị mới mà không cần thêm một tác vụ sắp xếp riêng.

### Rule hiện tại

| Priority hiện tại | Điều kiện | Priority kế tiếp |
|---|---|---|
| `low` | Chưa confirm từ `re_priority_at` ít nhất 72 giờ; hoặc đã confirm, chưa resolve và đã 48 giờ | `medium` |
| `medium` | Chưa confirm từ `re_priority_at` ít nhất 48 giờ; hoặc đã confirm, chưa resolve và đã 24 giờ | `high` |

Khi chuyển mức, job đặt `re_priority_at` thành thời điểm chạy hiện tại. Vì vậy, một ticket chỉ chuyển tối đa một mức trong một lượt chạy.

## 2. Các quyết định cần chốt

Trước khi triển khai rule, xác định rõ:

1. **Mốc thời gian của từng rule**
   - Rule hiện tại tính từ `re_priority_at`, và job cập nhật mốc này mỗi khi priority thay đổi.
   - Khi thêm rule, giữ nhất quán mốc tính thời gian hoặc ghi rõ ngoại lệ trong policy.

2. **Priority đầu vào và priority hiệu dụng**
   - `priority` hiện được nhận từ lúc tạo/cập nhật ticket.
   - Quyết định có cho phép job ghi đè trường này không. Nếu cần giữ lại mức ban đầu do người dùng chọn, cân nhắc tách `reported_priority` và `effective_priority` (hoặc tên phù hợp với domain).

3. **Điều kiện ticket còn đủ tiêu chuẩn**
   - Rule hiện tại áp dụng khi chưa confirm; hoặc đã confirm nhưng chưa resolve.
   - Khi thêm rule, xác định các trạng thái khác cần loại trừ, như đã xóa, đã đóng hoặc đã được gắn vào quy trình xử lý.

4. **Tần suất chạy và độ trễ chấp nhận được**
   - Job định kỳ chỉ đảm bảo ticket được nâng ở lần chạy đầu tiên sau khi đạt ngưỡng.
   - Chọn lịch chạy theo độ trễ nghiệp vụ chấp nhận được; không cần chạy liên tục nếu cập nhật theo phút/giờ là đủ.

5. **Có cần phát sự kiện khi priority thay đổi không**
   - Nếu cần thông báo, audit hoặc đồng bộ sang service khác, xác định payload và cơ chế phát sự kiện đáng tin cậy.
   - Không phát lại sự kiện nếu lần chạy không làm thay đổi dữ liệu.

## 3. Khung file và đầu việc

### Các file dự kiến

| File | Đầu việc |
|---|---|
| `package.json` | Thêm `@nestjs/schedule` nếu chọn Nest scheduler. |
| `package-lock.json` | Cập nhật lockfile sau khi thêm dependency. |
| `apps/maintenance-service/src/modules/tickets/tickets.module.ts` | Đăng ký provider job. |
| `apps/maintenance-service/src/modules/tickets/re-ranking-ticket.job.ts` | Chạy ngay sau bootstrap và mỗi 6 giờ; tránh overlap trong cùng instance; ghi log và dừng timer khi module bị destroy. |
| `apps/maintenance-service/src/modules/tickets/re-ranking-ticket.policy.ts` | Định nghĩa các mức chuyển và điều kiện truy vấn đủ hạn; mở rộng rule tại đây. |
| Test tương ứng (nếu được yêu cầu) | Bao phủ điều kiện, biên thời gian, chạy lặp và race với confirm. |

Tên file trong bảng phản ánh triển khai hiện tại. Không tạo file test trong lần triển khai này.

### Chỉ thêm nếu thiết kế yêu cầu

| File / thành phần | Khi nào cần |
|---|---|
| `apps/maintenance-service/prisma/schema.prisma` | Cần lưu thời điểm đổi priority, priority gốc/hiệu dụng, trạng thái job hoặc metadata khác. |
| Prisma migration và generated client | Mỗi khi thay đổi schema dữ liệu; tạo migration theo quy trình của dự án rồi regenerate client. |
| `apps/maintenance-service/src/messaging/publishers/tickets-events.publisher.ts` và event/outbox liên quan | Cần thông báo cho consumer khi priority đổi; dùng pattern sự kiện hiện có thay vì gửi thông báo không đáng tin cậy sau một cập nhật DB. |
| Index trong schema/migration | EXPLAIN hoặc đo tải cho thấy truy vấn tìm ticket đến hạn cần index; chọn index theo điều kiện truy vấn thực tế. |
| Cấu hình triển khai | Cần bảo đảm chỉ một scheduler chạy, bật/tắt job theo môi trường, hoặc triển khai worker riêng. |

`TicketsService` không cần nhận timer hoặc scheduler. Chỉ sửa file này nếu sau khi thiết kế rõ ràng cần thay đổi API/nghiệp vụ đồng bộ của ticket; job có thể dùng riêng `PrismaService` và policy/service của nó.

## 4. Trình tự triển khai

1. **Chốt policy**
   - Viết bảng rule: priority hiện tại, thời gian chờ, điều kiện trạng thái và priority kế tiếp.
   - Chốt mốc tính thời gian, cách xử lý null của timestamp, và việc một lượt chạy có thể nâng một hay nhiều mức.

2. **Xác định dữ liệu cần lưu**
   - Dùng các trường hiện có nếu đủ.
   - Nếu cần thêm trường, cập nhật schema, migration, generated client và kiểm tra dữ liệu cũ.

3. **Tách policy khỏi job**
   - Policy nhận các dữ liệu cần thiết và trả kết quả/rule áp dụng; không phụ thuộc vào timer.
   - Viết unit test cho policy trước khi nối database.

4. **Triển khai cập nhật dữ liệu an toàn**
   - Chỉ cập nhật ticket còn thỏa điều kiện tại thời điểm ghi, bao gồm `is_confirmed = false` và priority hiện tại đúng như rule kỳ vọng.
   - Tránh cách đọc danh sách rồi cập nhật không điều kiện; ticket có thể được confirm giữa hai bước.
   - Thiết kế thao tác idempotent: chạy lại không làm ticket bị nâng hoặc phát sự kiện lặp ngoài ý muốn.
   - Xử lý theo batch nếu số lượng ticket có thể lớn.

5. **Thêm scheduler**
   - Đăng ký provider job trong feature module ticket.
   - Gọi lần chạy sau bootstrap, sau đó theo chu kỳ; tránh để một lượt chạy chồng lấn với chính nó.
   - Nếu chuyển sang `@nestjs/schedule`, khởi tạo scheduler ở root module và đăng ký job trong feature module.

6. **Xử lý nhiều replica và lỗi**
   - Nếu chỉ một process chạy job, ghi rõ giả định vận hành và theo dõi khi triển khai.
   - Nếu có nhiều replica, dùng một trong các cách: worker singleton, distributed lock/DB lock, hoặc cơ chế job queue có claim/lock. Không dựa vào scheduler cục bộ để tự bảo đảm chạy một lần.
   - Ghi log lỗi và số lượng bản ghi xử lý; không nuốt lỗi một cách im lặng. Có thể retry có kiểm soát nếu thao tác phù hợp.

7. **Kiểm thử và rollout**
   - Kiểm thử ở ngay dưới, đúng tại và ngay trên ngưỡng thời gian.
   - Kiểm thử ticket đã confirm trước khi job cập nhật, job chạy lặp, job chạy đồng thời và số lượng lớn.
   - Theo dõi số ticket được xét/cập nhật và lỗi sau khi bật job.

## 5. Gợi ý mở rộng rule

Với một số lượng rule nhỏ và chỉ developer thay đổi, bắt đầu bằng danh sách rule có kiểu dữ liệu rõ ràng trong policy là đủ. Không cần tạo hệ thống cấu hình động hoặc bảng rule trong database ngay từ đầu.

Khi thêm rule, đảm bảo:

- Rule có điều kiện rõ ràng, có thứ tự/ưu tiên giải quyết khi nhiều rule cùng khớp.
- Không có vòng lặp hoặc chuyển mức ngược ngoài chủ ý.
- Các rule được kiểm thử độc lập, bao gồm thời điểm biên.
- Thay đổi policy không làm mất priority gốc nếu nghiệp vụ cần lưu giá trị đó.

Chỉ chuyển rule thành cấu hình database/admin UI khi cần thay đổi rule mà không deploy code, hoặc cần quản lý rule theo tenant/nhóm tài sản.

## 6. Khi nào nên dùng từng loại tác vụ nền?

| Nhu cầu | Cách phù hợp |
|---|---|
| Tác vụ định kỳ, có thể chạy trễ trong một khoảng chấp nhận được | Scheduled job trong service phù hợp, như job re-ranking này. |
| Tác vụ nhẹ, chỉ chạy trong một process dùng thử hoặc nội bộ | Timer cục bộ có thể đủ, nhưng phải quản lý vòng đời và lỗi; không xem nó là cơ chế phân tán. |
| Tác vụ cần retry, phân phối tải, xử lý song song hoặc theo dõi từng message | Queue/worker; dùng scheduler chỉ để tạo/đưa công việc vào queue nếu cần. |
| Công việc phải phát sinh đúng theo một thay đổi DB và không được mất khi process chết | Transactional outbox hoặc cơ chế bền vững tương đương; không chỉ gọi publisher sau khi commit rồi bỏ qua lỗi. |
| Công việc dài, nặng tài nguyên hoặc cần scale độc lập | Worker/service riêng; tách khỏi service nhận request. |
| Tác vụ cần đúng giờ tuyệt đối hoặc có lịch phức tạp | Dùng scheduler hạ tầng/bên ngoài phù hợp; cron trong process không bảo đảm thời điểm thực thi tuyệt đối. |

## 7. Checklist dùng lại cho background job

- [ ] Đã xác định trigger, điều kiện áp dụng và độ trễ tối đa chấp nhận được.
- [ ] Job có thể chạy lại an toàn; các thao tác cập nhật có điều kiện.
- [ ] Đã quyết định cách phối hợp khi có nhiều instance.
- [ ] Batch size, timeout và giới hạn tài nguyên phù hợp với dữ liệu dự kiến.
- [ ] Lỗi được log/monitor; retry không gây tác dụng phụ lặp.
- [ ] Có cơ chế dừng/gỡ job an toàn khi module tắt hoặc triển khai lại.
- [ ] Có test cho trường hợp biên, chạy lặp, concurrency và lỗi.
- [ ] Đã xác định có cần event/audit và cách đảm bảo độ tin cậy của event.
- [ ] Tần suất chạy và bật/tắt theo môi trường được cấu hình, không hard-code tùy tiện.
