# Đề xuất kiểm thử toàn vẹn dữ liệu và xử lý đồng thời

Các tình huống dưới đây được đề xuất theo bất biến dữ liệu của hệ thống quản lý bảo trì, không phụ thuộc API hay cách cài đặt cụ thể. Mỗi dòng là một test case độc lập; chạy lặp lại tình huống đồng thời nhiều vòng không làm tăng số case. Các thao tác cùng dạng trên nhiều tài nguyên được gộp chung.

| Tình huống | Mã test | Tổng số lượng test |
|---|---|---:|
| Hai yêu cầu cùng xuất 7 khi tồn kho là 10. Không cho xuất vượt tồn; số tồn và lịch sử phải khớp. | DB-01 | 1 |
| Nhiều yêu cầu cùng lấy vật tư từ các lô. Không lô nào bị xuất vượt tồn; tổng tồn phải khớp. | DB-02 | 1 |
| Cấp phát yêu cầu nhiều mặt hàng nhưng một mặt hàng không đủ tồn. Dữ liệu phải nhất quán theo quy tắc cấp phát toàn phần hoặc một phần. | DB-03 | 1 |
| Hai người cập nhật cùng thiết bị từ dữ liệu cũ. Không được ghi đè mất cập nhật; thao tác xung đột cần bị từ chối hoặc yêu cầu tải lại. | DB-04 | 1 |
| Một yêu cầu bị gửi lại do retry. Không tạo trùng tài nguyên hoặc trừ kho hai lần. | DB-05 | 1 |
| Hai yêu cầu cùng tạo tài nguyên có mã duy nhất. Chỉ một bản ghi được tạo. | DB-06 | 1 |
| Hai người cùng xác nhận/hoàn tất một yêu cầu. Chỉ ghi nhận chuyển trạng thái và tác động kho một lần. | DB-07 | 1 |
| Một giao dịch trả vật tư/thiết bị bị gửi lặp. Số lượng trả và tồn chỉ được cộng một lần. | DB-08 | 1 |
| Hai người cùng cấp một thiết bị cho hai nhân viên. Thiết bị chỉ có tối đa một chủ sở hữu hiệu lực. | DB-09 | 1 |
| Hai thao tác vòng đời mâu thuẫn xảy ra đồng thời trên một thiết bị. Trạng thái cuối phải hợp lệ, không kết hợp các trạng thái xung đột. | DB-10 | 1 |
| Nhiều thao tác nhập/xuất/điều chỉnh cùng cập nhật tồn. Số lượng không được âm; thao tác sai không làm đổi dữ liệu. | DB-11 | 1 |
| Tạo liên kết đồng thời với xóa/vô hiệu hóa tài nguyên được tham chiếu. Không được phát sinh liên kết mồ côi. | DB-12 | 1 |
| Quy trình nhiều bước gặp lỗi giữa chừng. Dữ liệu phải hoàn tất nguyên tử hoặc rollback nhất quán. | DB-13 | 1 |
| Nhiều người cùng gắn/gỡ thiết bị hoặc yêu cầu vào một công việc. Không tạo liên kết trùng hoặc mồ côi. | DB-14 | 1 |
| Ghi dữ liệu đồng thời với lịch sử/audit. Thay đổi thành công có lịch sử tương ứng; retry không ghi trùng. | DB-15 | 1 |
| **Tổng cộng** | **15 tình huống toàn vẹn dữ liệu** | **15** |

> Với các test đồng thời, nên dùng bộ đồng bộ để các thao tác bắt đầu gần như cùng lúc và chạy lặp nhiều vòng trên dữ liệu được khôi phục trước mỗi vòng. Số vòng lặp là cấu hình chạy test, không phải số test case riêng.
