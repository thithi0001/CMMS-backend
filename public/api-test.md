# Danh sách kiểm thử API CMMS

## Phạm vi và quy ước

- Các route hiện có được lấy từ controller đang hoạt động trong `api-gateway`; tiền tố `/api` được thêm theo cấu hình Gateway. Route đang comment không tính.
- Không đọc mã `audit-service` và `report-service`. Hai route này chưa được Gateway expose; sáu dòng cuối là mục kiểm thử dự kiến, path cần cập nhật khi API được thiết kế.
- `Mã test` có dạng `RRR-M-xxx`: `RRR` là mã resource; `R` đọc, `C` tạo, `U` cập nhật, `D` xóa, `S` thao tác đặc biệt, `L` đăng nhập, `T` refresh token. Số tăng riêng theo resource và loại thao tác.
- `Số lượng trường hợp` là số test tối thiểu cho endpoint: GET = 5 (1 hợp lệ + 4 không hợp lệ); POST = 6 (1 + 5), ngoại trừ login/refresh = 5 (1 + 4); PATCH/DELETE = 6 (1 + 5). Các trường hợp không hợp lệ đại diện cho lỗi xác thực/phân quyền, dữ liệu sai contract, tài nguyên không tồn tại và xung đột nghiệp vụ khi áp dụng. Khi viết test chi tiết, chỉ áp dụng trường hợp phù hợp với từng route.
- Với POST/PATCH/DELETE bị giới hạn role, test không có quyền được tính trong nhóm không hợp lệ. Không giả định tất cả route đều có thể phát sinh mọi mã lỗi trong bảng tổng hợp.
- Kết quả thành công mặc định theo NestJS: GET/PATCH/DELETE `200`, POST `201`; ngoại lệ `@HttpCode` được nêu riêng ở bảng mã HTTP.

## Bảng danh sách kiểm thử

`Hợp lệ/Không hợp lệ` là số lượng test case dự kiến, không phải tỷ lệ.

### Xác thực và AI

| Mã test | Tiêu đề | API | Số lượng trường hợp | Hợp lệ/Không hợp lệ |
|---|---|---|---:|---:|
| AUTH-L-001 | Đăng nhập | POST /api/auth/login | 5 | 1/4 |
| AUTH-R-001 | Lấy thông tin người dùng hiện tại | GET /api/auth/me | 5 | 1/4 |
| AUTH-S-001 | Đổi mật khẩu | PATCH /api/auth/change-password | 6 | 1/5 |
| AUTH-T-001 | Làm mới access token | POST /api/auth/refresh-token | 5 | 1/4 |
| AIA-C-001 | Yêu cầu URL tải tài liệu | POST /api/ai/documents/upload-url | 6 | 1/5 |
| AIA-S-001 | Xác nhận tải tài liệu | POST /api/ai/documents/:id/confirm | 6 | 1/5 |
| AIA-S-002 | Reindex toàn bộ tài liệu | POST /api/ai/documents/reindex | 6 | 1/5 |
| AIA-S-003 | Reindex một tài liệu | POST /api/ai/documents/:id/reindex | 6 | 1/5 |
| AIA-R-001 | Liệt kê tài liệu AI | GET /api/ai/documents | 5 | 1/4 |
| AIA-R-002 | Lấy tài liệu AI | GET /api/ai/documents/:id | 5 | 1/4 |
| AIA-R-003 | Lấy URL tải tài liệu AI | GET /api/ai/documents/:id/download-url | 5 | 1/4 |
| AIA-D-001 | Xóa tài liệu AI | DELETE /api/ai/documents/:id | 6 | 1/5 |
| AIA-S-004 | Gửi câu hỏi cho AI | POST /api/ai/ask | 6 | 1/5 |
| AIA-S-005 | Chẩn đoán bằng AI | POST /api/ai/diagnose | 6 | 1/5 |
| AIA-R-004 | Liệt kê hội thoại AI | GET /api/ai/conversations | 5 | 1/4 |
| AIA-R-005 | Lấy chi tiết hội thoại AI | GET /api/ai/conversations/:id | 5 | 1/4 |

### Thiết bị

| Mã test | Tiêu đề | API | Số lượng trường hợp | Hợp lệ/Không hợp lệ |
|---|---|---|---:|---:|
| ASGN-R-001 | Liệt kê yêu cầu cấp phát thiết bị | GET /api/devices/assign | 5 | 1/4 |
| ASGN-R-002 | Lấy yêu cầu cấp phát thiết bị | GET /api/devices/assign/:id | 5 | 1/4 |
| ASGN-C-001 | Tạo yêu cầu cấp phát thiết bị | POST /api/devices/assign | 6 | 1/5 |
| ASGN-U-001 | Cập nhật yêu cầu cấp phát thiết bị | PATCH /api/devices/assign/:id | 6 | 1/5 |
| ASGN-S-001 | Xác nhận yêu cầu cấp phát thiết bị | PATCH /api/devices/assign/:id/confirm | 6 | 1/5 |
| ASGN-D-001 | Xóa yêu cầu cấp phát thiết bị | DELETE /api/devices/assign/:id | 6 | 1/5 |
| CAT-R-001 | Liệt kê danh mục thiết bị | GET /api/categories | 5 | 1/4 |
| CAT-R-002 | Lấy danh mục thiết bị | GET /api/categories/:id | 5 | 1/4 |
| CAT-C-001 | Tạo danh mục thiết bị | POST /api/categories | 6 | 1/5 |
| CAT-U-001 | Cập nhật danh mục thiết bị | PATCH /api/categories/:id | 6 | 1/5 |
| CAT-D-001 | Xóa danh mục thiết bị | DELETE /api/categories/:id | 6 | 1/5 |
| DEMP-R-001 | Liệt kê thiết bị nhân viên | GET /api/devices/employees | 5 | 1/4 |
| DEMP-R-002 | Lấy thiết bị nhân viên | GET /api/devices/employees/:id | 5 | 1/4 |
| DEMP-C-001 | Ghi nhận thiết bị cho nhân viên | POST /api/devices/employees | 6 | 1/5 |
| DEMP-S-001 | Ghi nhận trả thiết bị | PATCH /api/devices/employees/:id/return | 6 | 1/5 |
| DEVC-R-001 | Liệt kê thiết bị | GET /api/devices | 5 | 1/4 |
| DEVC-R-002 | Lấy thông tin thiết bị | GET /api/devices/:id | 5 | 1/4 |
| DEVC-R-003 | Lấy lịch sử trạng thái thiết bị | GET /api/devices/:id/state-history | 5 | 1/4 |
| DEVC-C-001 | Tạo thiết bị | POST /api/devices | 6 | 1/5 |
| DEVC-U-001 | Cập nhật thiết bị | PATCH /api/devices/:id | 6 | 1/5 |
| DEVC-S-001 | Cập nhật trạng thái thiết bị | PATCH /api/devices/:id/state | 6 | 1/5 |
| DEVC-S-002 | Yêu cầu URL tải ảnh thiết bị | POST /api/devices/:id/images/upload-url | 6 | 1/5 |
| DEVC-S-003 | Xác nhận tải ảnh thiết bị | POST /api/devices/:id/images/:imageId/confirm | 6 | 1/5 |
| DEVC-S-004 | Xóa ảnh thiết bị | DELETE /api/devices/:id/images/:imageId | 6 | 1/5 |
| DISP-R-001 | Liệt kê đề xuất thanh lý thiết bị | GET /api/devices/dispose | 5 | 1/4 |
| DISP-R-002 | Lấy đề xuất thanh lý thiết bị | GET /api/devices/dispose/:id | 5 | 1/4 |
| DISP-C-001 | Tạo đề xuất thanh lý thiết bị | POST /api/devices/dispose | 6 | 1/5 |
| HAND-R-001 | Liệt kê yêu cầu bàn giao thiết bị | GET /api/devices/handover | 5 | 1/4 |
| HAND-R-002 | Lấy yêu cầu bàn giao thiết bị | GET /api/devices/handover/:id | 5 | 1/4 |
| HAND-C-001 | Tạo yêu cầu bàn giao thiết bị | POST /api/devices/handover | 6 | 1/5 |
| HAND-U-001 | Cập nhật yêu cầu bàn giao thiết bị | PATCH /api/devices/handover/:id | 6 | 1/5 |
| HAND-S-001 | Xác nhận bàn giao thiết bị | PATCH /api/devices/handover/:id/confirm | 6 | 1/5 |
| HAND-D-001 | Xóa yêu cầu bàn giao thiết bị | DELETE /api/devices/handover/:id | 6 | 1/5 |
| RETR-R-001 | Liệt kê yêu cầu thu hồi thiết bị | GET /api/devices/retrieve | 5 | 1/4 |
| RETR-R-002 | Lấy yêu cầu thu hồi thiết bị | GET /api/devices/retrieve/:id | 5 | 1/4 |
| RETR-C-001 | Tạo yêu cầu thu hồi thiết bị | POST /api/devices/retrieve | 6 | 1/5 |
| RETR-U-001 | Cập nhật yêu cầu thu hồi thiết bị | PATCH /api/devices/retrieve/:id | 6 | 1/5 |
| RETR-S-001 | Xác nhận thu hồi thiết bị | PATCH /api/devices/retrieve/:id/confirm | 6 | 1/5 |
| RETR-D-001 | Xóa yêu cầu thu hồi thiết bị | DELETE /api/devices/retrieve/:id | 6 | 1/5 |
| DSRC-R-001 | Liệt kê nguồn thiết bị | GET /api/devices/sources | 5 | 1/4 |
| DSRC-R-002 | Lấy nguồn thiết bị | GET /api/devices/sources/:id | 5 | 1/4 |
| DSRC-C-001 | Tạo nguồn thiết bị | POST /api/devices/sources | 6 | 1/5 |
| DSRC-U-001 | Cập nhật nguồn thiết bị | PATCH /api/devices/sources/:id | 6 | 1/5 |
| DSRC-D-001 | Xóa nguồn thiết bị | DELETE /api/devices/sources/:id | 6 | 1/5 |

### Kho vật tư

| Mã test | Tiêu đề | API | Số lượng trường hợp | Hợp lệ/Không hợp lệ |
|---|---|---|---:|---:|
| BATS-R-001 | Liệt kê lô vật tư | GET /api/inventory/batches | 5 | 1/4 |
| BATS-R-002 | Lấy lô vật tư | GET /api/inventory/batches/:id | 5 | 1/4 |
| BATS-C-001 | Tạo lô vật tư | POST /api/inventory/batches | 6 | 1/5 |
| ITEM-R-001 | Liệt kê vật tư | GET /api/items | 5 | 1/4 |
| ITEM-R-002 | Lấy vật tư | GET /api/items/:id | 5 | 1/4 |
| ITEM-C-001 | Tạo vật tư | POST /api/items | 6 | 1/5 |
| ITEM-U-001 | Cập nhật vật tư | PATCH /api/items/:id | 6 | 1/5 |
| ITEM-S-001 | Yêu cầu URL tải ảnh vật tư | POST /api/items/:id/images/upload-url | 6 | 1/5 |
| ITEM-S-002 | Xác nhận tải ảnh vật tư | POST /api/items/:id/images/:imageId/confirm | 6 | 1/5 |
| ITEM-S-003 | Xóa ảnh vật tư | DELETE /api/items/:id/images/:imageId | 6 | 1/5 |
| RQIT-R-001 | Liệt kê yêu cầu vật tư | GET /api/inventory/require | 5 | 1/4 |
| RQIT-R-002 | Lấy yêu cầu vật tư | GET /api/inventory/require/:id | 5 | 1/4 |
| RQIT-C-001 | Tạo yêu cầu vật tư | POST /api/inventory/require | 6 | 1/5 |
| RQIT-U-001 | Cập nhật yêu cầu vật tư | PATCH /api/inventory/require/:id | 6 | 1/5 |
| RQIT-D-001 | Xóa yêu cầu vật tư | DELETE /api/inventory/require/:id | 6 | 1/5 |
| RQIT-S-001 | Xác nhận yêu cầu vật tư | POST /api/inventory/require/:id/confirm | 6 | 1/5 |
| RQIT-S-002 | Cấp phát yêu cầu vật tư | POST /api/inventory/require/:id/fulfill | 6 | 1/5 |
| ISRC-R-001 | Liệt kê nguồn vật tư | GET /api/inventory/sources | 5 | 1/4 |
| ISRC-R-002 | Lấy nguồn vật tư | GET /api/inventory/sources/:id | 5 | 1/4 |
| ISRC-C-001 | Tạo nguồn vật tư | POST /api/inventory/sources | 6 | 1/5 |
| ISRC-U-001 | Cập nhật nguồn vật tư | PATCH /api/inventory/sources/:id | 6 | 1/5 |
| ISRC-D-001 | Xóa nguồn vật tư | DELETE /api/inventory/sources/:id | 6 | 1/5 |
| USAG-R-001 | Liệt kê danh sách sử dụng vật tư | GET /api/inventory/usage | 5 | 1/4 |
| USAG-R-002 | Lấy danh sách sử dụng vật tư | GET /api/inventory/usage/:id | 5 | 1/4 |
| USAG-C-001 | Tạo danh sách sử dụng vật tư | POST /api/inventory/usage | 6 | 1/5 |
| USAG-U-001 | Cập nhật danh sách sử dụng vật tư | PATCH /api/inventory/usage/:id | 6 | 1/5 |
| USAG-S-001 | Khóa danh sách sử dụng vật tư | POST /api/inventory/usage/:id/block | 6 | 1/5 |

### Bảo trì

| Mã test | Tiêu đề | API | Số lượng trường hợp | Hợp lệ/Không hợp lệ |
|---|---|---|---:|---:|
| ACPT-R-001 | Liệt kê biên bản nghiệm thu | GET /api/acceptances | 5 | 1/4 |
| ACPT-R-002 | Lấy biên bản nghiệm thu | GET /api/acceptances/:id | 5 | 1/4 |
| ACPT-C-001 | Tạo biên bản nghiệm thu | POST /api/acceptances | 6 | 1/5 |
| ACPT-U-001 | Cập nhật biên bản nghiệm thu | PATCH /api/acceptances/:id | 6 | 1/5 |
| ACPT-S-001 | Xác nhận biên bản nghiệm thu | PATCH /api/acceptances/:id/confirm | 6 | 1/5 |
| ACPT-D-001 | Xóa biên bản nghiệm thu | DELETE /api/acceptances/:id | 6 | 1/5 |
| ASGM-R-001 | Liệt kê người được phân công | GET /api/assignees | 5 | 1/4 |
| ASGM-R-002 | Lấy người được phân công | GET /api/assignees/:id | 5 | 1/4 |
| ASGM-C-001 | Phân công nhân sự | POST /api/assignees | 6 | 1/5 |
| ASGM-D-001 | Hủy phân công nhân sự | DELETE /api/assignees/:id | 6 | 1/5 |
| DMGR-R-001 | Liệt kê báo cáo hư hỏng | GET /api/damage-reports | 5 | 1/4 |
| DMGR-R-002 | Lấy báo cáo hư hỏng | GET /api/damage-reports/:id | 5 | 1/4 |
| DMGR-C-001 | Tạo báo cáo hư hỏng | POST /api/damage-reports | 6 | 1/5 |
| DMGR-U-001 | Cập nhật báo cáo hư hỏng | PATCH /api/damage-reports/:id | 6 | 1/5 |
| DMGR-S-001 | Xác nhận báo cáo hư hỏng | PATCH /api/damage-reports/:id/confirm | 6 | 1/5 |
| DMGR-D-001 | Xóa báo cáo hư hỏng | DELETE /api/damage-reports/:id | 6 | 1/5 |
| DSPR-R-001 | Liệt kê đề xuất thanh lý | GET /api/dispose-proposals | 5 | 1/4 |
| DSPR-R-002 | Lấy đề xuất thanh lý | GET /api/dispose-proposals/:id | 5 | 1/4 |
| DSPR-C-001 | Tạo đề xuất thanh lý | POST /api/dispose-proposals | 6 | 1/5 |
| DSPR-U-001 | Cập nhật đề xuất thanh lý | PATCH /api/dispose-proposals/:id | 6 | 1/5 |
| DSPR-S-001 | Xác nhận đề xuất thanh lý | PATCH /api/dispose-proposals/:id/confirm | 6 | 1/5 |
| DSPR-D-001 | Xóa đề xuất thanh lý | DELETE /api/dispose-proposals/:id | 6 | 1/5 |
| TPRP-R-001 | Liệt kê đề xuất công việc | GET /api/task-proposals | 5 | 1/4 |
| TPRP-R-002 | Lấy đề xuất công việc | GET /api/task-proposals/:id | 5 | 1/4 |
| TPRP-C-001 | Tạo đề xuất công việc | POST /api/task-proposals | 6 | 1/5 |
| TPRP-U-001 | Cập nhật đề xuất công việc | PATCH /api/task-proposals/:id | 6 | 1/5 |
| TPRP-S-001 | Xác nhận đề xuất công việc | PATCH /api/task-proposals/:id/confirm | 6 | 1/5 |
| TPRP-D-001 | Xóa đề xuất công việc | DELETE /api/task-proposals/:id | 6 | 1/5 |
| TASK-R-001 | Liệt kê công việc bảo trì | GET /api/tasks | 5 | 1/4 |
| TASK-R-002 | Lấy công việc bảo trì | GET /api/tasks/:id | 5 | 1/4 |
| TASK-C-001 | Tạo công việc bảo trì | POST /api/tasks | 6 | 1/5 |
| TASK-U-001 | Cập nhật công việc bảo trì | PATCH /api/tasks/:id | 6 | 1/5 |
| TASK-D-001 | Xóa công việc bảo trì | DELETE /api/tasks/:id | 6 | 1/5 |
| TASK-S-001 | Bắt đầu công việc | POST /api/tasks/:id/start | 6 | 1/5 |
| TASK-S-002 | Kết thúc công việc | POST /api/tasks/:id/end | 6 | 1/5 |
| TASK-S-003 | Hủy công việc | POST /api/tasks/:id/cancel | 6 | 1/5 |
| TASK-S-004 | Mở lại công việc | POST /api/tasks/:id/reopen | 6 | 1/5 |
| TASK-S-005 | Đánh giá công việc | POST /api/tasks/:id/evaluate | 6 | 1/5 |
| TASK-S-006 | Gắn yêu cầu sửa chữa vào công việc | POST /api/tasks/:id/attach/tickets | 6 | 1/5 |
| TASK-S-007 | Gắn thiết bị vào công việc | POST /api/tasks/:id/attach/devices | 6 | 1/5 |
| TICK-R-001 | Liệt kê yêu cầu sửa chữa | GET /api/tickets | 5 | 1/4 |
| TICK-R-002 | Lấy yêu cầu sửa chữa | GET /api/tickets/:id | 5 | 1/4 |
| TICK-C-001 | Tạo yêu cầu sửa chữa | POST /api/tickets | 6 | 1/5 |
| TICK-U-001 | Cập nhật yêu cầu sửa chữa | PATCH /api/tickets/:id | 6 | 1/5 |
| TICK-S-001 | Xác nhận yêu cầu sửa chữa | PATCH /api/tickets/:id/confirm | 6 | 1/5 |
| TICK-S-002 | Đánh dấu yêu cầu sửa chữa đã xử lý | PATCH /api/tickets/:id/resolve | 6 | 1/5 |
| TICK-D-001 | Xóa yêu cầu sửa chữa | DELETE /api/tickets/:id | 6 | 1/5 |

### Thông báo và người dùng

| Mã test | Tiêu đề | API | Số lượng trường hợp | Hợp lệ/Không hợp lệ |
|---|---|---|---:|---:|
| NOTI-R-001 | Liệt kê thông báo | GET /api/notifications | 5 | 1/4 |
| NOTI-R-002 | Lấy số thông báo chưa đọc | GET /api/notifications/unread-count | 5 | 1/4 |
| NOTI-S-001 | Đánh dấu tất cả thông báo đã đọc | PATCH /api/notifications/read-all | 6 | 1/5 |
| NOTI-S-002 | Đánh dấu thông báo đã đọc | PATCH /api/notifications/:id/read | 6 | 1/5 |
| DEPT-R-001 | Liệt kê phòng ban | GET /api/departments | 5 | 1/4 |
| DEPT-C-001 | Tạo phòng ban | POST /api/departments | 6 | 1/5 |
| EMPL-R-001 | Liệt kê nhân viên | GET /api/employees | 5 | 1/4 |
| EMPL-R-002 | Lấy nhân viên hiện tại theo user | GET /api/employees/current/:userId | 5 | 1/4 |
| EMPL-R-003 | Lấy lịch sử nhân viên | GET /api/employees/history | 5 | 1/4 |
| EMPL-R-004 | Lấy nhân viên | GET /api/employees/:id | 5 | 1/4 |
| EMPL-C-001 | Tạo hồ sơ nhân viên | POST /api/employees | 6 | 1/5 |
| EMPL-D-001 | Xóa hồ sơ nhân viên | DELETE /api/employees/:id | 6 | 1/5 |
| EXPT-R-001 | Liệt kê chuyên môn | GET /api/expertises | 5 | 1/4 |
| EXPT-R-002 | Liệt kê chuyên môn theo người dùng | GET /api/expertises/assigned/:userId | 5 | 1/4 |
| EXPT-R-003 | Lấy chuyên môn | GET /api/expertises/:id | 5 | 1/4 |
| EXPT-C-001 | Tạo chuyên môn | POST /api/expertises | 6 | 1/5 |
| EXPT-S-001 | Gán chuyên môn | POST /api/expertises/assign | 6 | 1/5 |
| EXPT-S-002 | Gỡ gán chuyên môn | DELETE /api/expertises | 6 | 1/5 |
| USER-R-001 | Liệt kê người dùng | GET /api/users | 5 | 1/4 |
| USER-R-002 | Lấy người dùng | GET /api/users/:id | 5 | 1/4 |
| USER-C-001 | Tạo người dùng | POST /api/users | 6 | 1/5 |
| USER-U-001 | Cập nhật người dùng | PATCH /api/users/:id | 6 | 1/5 |
| USER-S-001 | Cập nhật vai trò người dùng | PATCH /api/users/:id/role | 6 | 1/5 |
| USER-D-001 | Vô hiệu hóa người dùng | PATCH /api/users/:id/deactivate | 6 | 1/5 |
| USER-A-001 | Kích hoạt người dùng | PATCH /api/users/:id/activate | 6 | 1/5 |

### Audit và Report — kiểm thử dự kiến, chưa có route Gateway

| Mã test | Tiêu đề | API | Số lượng trường hợp | Hợp lệ/Không hợp lệ |
|---|---|---|---:|---:|
| AUDT-R-001 | Lấy danh sách audit | GET `<path API audit - TBD>` (các bộ lọc truyền qua query) | 5 | 1/4 |
| RPRT-R-001 | Lấy báo cáo 1 | GET `<path report 1 - TBD>` (tham số query) | 5 | 1/4 |
| RPRT-R-002 | Lấy báo cáo 2 | GET `<path report 2 - TBD>` (tham số query) | 5 | 1/4 |
| RPRT-R-003 | Lấy báo cáo 3 | GET `<path report 3 - TBD>` (tham số query) | 5 | 1/4 |
| RPRT-R-004 | Lấy báo cáo 4 | GET `<path report 4 - TBD>` (tham số query) | 5 | 1/4 |
| RPRT-R-005 | Lấy báo cáo 5 | GET `<path report 5 - TBD>` (tham số query) | 5 | 1/4 |

## Bảng rút gọn theo loại thao tác

Các mã rút gọn `RRR-M-xxx` dưới đây đại diện cho toàn bộ các mã chi tiết cùng loại trong bảng trên. Tổng hiện có gồm 158 route đang hoạt động ở Gateway và 6 route Audit/Report dự kiến.

| Loại thao tác | Mã test | Tổng số lượng test | Kết quả mong đợi |
|---|---|---:|---|
| Đọc dữ liệu (GET) | `RRR-R-xxx` — AIA, AUTH, ASGN, CAT, DEMP, DEVC, DISP, HAND, RETR, DSRC, BATS, ITEM, RQIT, ISRC, USAG, ACPT, ASGM, DMGR, DSPR, TPRP, TASK, TICK, NOTI, DEPT, EMPL, EXPT, USER, AUDT, RPRT | 325 | `200 OK` hợp lệ; `400 Bad Request` query/ID sai; `401 Unauthorized` token thiếu/sai; `403 Forbidden` nếu role bị giới hạn; `404 Not Found` nếu tài nguyên không tồn tại; `500 Internal Server Error`, `504 Gateway Timeout` khi lỗi service/timeout. |
| Tạo mới / POST nghiệp vụ (trừ auth) | `RRR-C-xxx` và `RRR-S-xxx` — AIA, ASGN, CAT, DEMP, DEVC, DISP, HAND, RETR, DSRC, BATS, ITEM, RQIT, USAG, ACPT, ASGM, DMGR, DSPR, TPRP, TASK, TICK, DEPT, EMPL, EXPT, USER | 270 | `201 Created` với POST tạo mới thông thường; một số thao tác đặc biệt trả `200 OK` hoặc `202 Accepted` theo controller. Lỗi có thể gồm `400`, `401`, `403`, `404`, `409 Conflict`, `500`, `504`. |
| Cập nhật (PATCH) | `RRR-U-xxx` và `RRR-S-xxx` — AUTH, ASGN, CAT, DEMP, DEVC, HAND, RETR, DSRC, ITEM, RQIT, ISRC, USAG, ACPT, DMGR, DSPR, TPRP, TASK, TICK, NOTI, USER | 192 | `200 OK` hợp lệ; `400`, `401`, `403`, `404`, `409`, `500`, `504` tùy route và nghiệp vụ. |
| Xóa / thu hồi (DELETE) | `RRR-D-xxx` và `RRR-S-xxx` — AIA, ASGN, CAT, DEVC, HAND, RETR, DSRC, ITEM, RQIT, ISRC, ACPT, ASGM, DMGR, DSPR, TPRP, TASK, TICK, EMPL, EXPT, USER | 120 | `200 OK` hợp lệ; `400`, `401`, `403`, `404`, `409`, `500`, `504` tùy route và nghiệp vụ. |
| Đăng nhập | `AUTH-L-001` | 5 | `200 OK` hợp lệ; `400 Bad Request` dữ liệu sai contract; `401 Unauthorized` thông tin đăng nhập sai; `500`, `504` khi service lỗi/timeout. |
| Làm mới token | `AUTH-T-001` | 5 | `200 OK` hợp lệ; `400 Bad Request` dữ liệu sai contract; `401 Unauthorized` refresh token thiếu/sai/hết hạn; `500`, `504` khi service lỗi/timeout. |
| **Tổng cộng** | **164 API dự kiến** | **917** | **164 hợp lệ / 753 không hợp lệ** |

> Tổng hợp được tính theo số route và quy ước số case ở phần đầu. Trước khi triển khai test tự động, cần chốt path/query của Audit và Report, rồi tinh chỉnh các ca theo DTO, quyền truy cập và ngoại lệ nghiệp vụ thực tế.
