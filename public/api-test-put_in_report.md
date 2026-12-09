# Bảng tổng hợp kiểm thử API

Tóm tắt từ [`api-test.md`](./api-test.md). Các ca lỗi được gộp thành ba nhóm: dữ liệu không hợp lệ (thiếu/dư trường, sai kiểu hoặc định dạng), lỗi xác thực/phân quyền, và lỗi logic nghiệp vụ (không tồn tại, trùng lặp hoặc sai trạng thái). Mỗi API CRUD/thao tác nghiệp vụ tính 1 ca hợp lệ và tối đa 1 ca đại diện cho mỗi nhóm lỗi. Các thao tác nghiệp vụ được xếp theo tác động: xác nhận/trạng thái vào Update, khởi tạo/tạo quan hệ vào Create, xóa/thu hồi vào Delete, truy vấn AI vào Read. Mã test gốc được giữ trong danh sách để tra cứu. Đăng nhập và làm mới token được giữ riêng. Không tính lỗi `500`, `502`, `503`, `504`.

| Loại thao tác | Mã test | Tổng số lượng test |
|---|---|---:|
| Đọc dữ liệu (GET/query) | `RRR-R-xxx` — ACPT, AIA, ASGM, ASGN, AUDT, AUTH, BATS, CAT, DEMP, DEPT, DEVC, DISP, DMGR, DSPR, DSRC, EMPL, EXPT, HAND, ISRC, ITEM, NOTI, RETR, RPRT, RQIT, TASK, TICK, TPRP, USAG, USER; `AIA-S-004..005` (hỏi/diagnose AI) | 268 |
| Tạo mới (POST) | `RRR-C-xxx` — ACPT, AIA, ASGM, ASGN, BATS, CAT, DEMP, DEPT, DEVC, DISP, DMGR, DSPR, DSRC, EMPL, EXPT, HAND, ISRC, ITEM, RETR, RQIT, TASK, TICK, TPRP, USAG, USER; `DEVC-S-002`, `ITEM-S-001`, `EXPT-S-001` | 112 |
| Cập nhật / xác nhận / đổi trạng thái | `RRR-U-xxx` — ACPT, ASGN, CAT, DEVC, DMGR, DSPR, DSRC, HAND, ISRC, ITEM, RETR, RQIT, TASK, TICK, TPRP, USAG, USER; `AUTH-S-001`, `AIA-S-001..003`, `ASGN-S-001`, `DEMP-S-001`, `DEVC-S-001`, `DEVC-S-003`, `HAND-S-001`, `RETR-S-001`, `RQIT-S-001..002`, `USAG-S-001`, `ACPT-S-001`, `DMGR-S-001`, `DSPR-S-001`, `TPRP-S-001`, `TASK-S-001..007`, `TICK-S-001..002`, `NOTI-S-001..002`, `USER-S-001` | 188 |
| Xóa / thu hồi (DELETE) | `RRR-D-xxx` — ACPT, AIA, ASGM, ASGN, CAT, DMGR, DSPR, DSRC, EMPL, HAND, ISRC, RETR, RQIT, TASK, TICK, TPRP, USER; `DEVC-S-004`, `ITEM-S-003`, `EXPT-S-002` | 80 |
| Đăng nhập | `AUTH-L-001` | 3 |
| Làm mới token | `AUTH-T-001` | 3 |
| **Tổng cộng** | **164 API trong nguồn** | **654** |

> Việc gom nhóm đổi cách phân loại và tổng theo từng dòng; không loại bỏ ca kiểm thử riêng cho từng API, vì vậy tổng số ca vẫn là 654.
