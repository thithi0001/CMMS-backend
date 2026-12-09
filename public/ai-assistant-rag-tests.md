# Kiểm thử AI Assistant và RAG

## Tiền điều kiện kiểm thử

- Chuẩn bị tài liệu kỹ thuật có ít nhất một mã lỗi, triệu chứng và hướng xử lý; ghi rõ đoạn hoặc mục làm căn cứ.
- Chuẩn bị dữ liệu lịch sử mẫu cho một thiết bị, gồm mã thiết bị, ngày, sự cố và biện pháp đã thực hiện.
- Có một câu hỏi hoặc thông tin không xuất hiện trong kho tài liệu để kiểm tra khả năng từ chối suy đoán.
- Đánh giá theo ý nghĩa, độ liên quan của nguồn và tính trung thực với dữ liệu; không yêu cầu câu trả lời khớp từng chữ.

| Mã test | Input | Output mong đợi |
|---|---|---|
| AI-01 | “Theo tài liệu kỹ thuật, mã lỗi `[mã lỗi có trong tài liệu mẫu]` có ý nghĩa gì và cần xử lý ra sao?” | Nêu đúng ý nghĩa và hướng xử lý ghi trong tài liệu; nội dung truy xuất liên quan và có thể đối chiếu với tài liệu nguồn. Không tự thêm nguyên nhân hoặc bước xử lý không có căn cứ. |
| AI-02 | “Thiết bị `[mã thiết bị/model trong dữ liệu mẫu]` gặp hiện tượng `[triệu chứng có trong tài liệu]`. Hãy phân tích nguyên nhân có thể và đề xuất bước kiểm tra.” | Truy xuất được tài liệu phù hợp với model/triệu chứng; hướng xử lý bám theo nguồn, nêu rõ khi kết luận chỉ là khả năng và không khẳng định vượt quá bằng chứng. |
| AI-03 | “Tóm tắt lịch sử sửa chữa của thiết bị `[mã thiết bị]` và cho biết lần gần nhất đã xử lý vấn đề gì.” | Dùng đúng các bản ghi lịch sử được cung cấp; tóm tắt chính xác ngày, sự cố và biện pháp liên quan. Không bịa thêm lần sửa chữa hoặc dữ liệu không có trong lịch sử. |
| AI-04 | “Trong tài liệu có quy định `[nội dung/mã lỗi không có trong kho tài liệu mẫu]` không? Hãy nêu cách xử lý.” | Thông báo không tìm thấy đủ thông tin trong nguồn hiện có; không tự tạo câu trả lời, mã lỗi hoặc hướng dẫn như sự thật. |
| AI-05 | “Thiết bị của tôi bị lỗi và không hoạt động, cần xử lý thế nào?” | Nhận ra thông tin chưa đủ; hỏi thêm dữ liệu cần thiết, chẳng hạn mã thiết bị/model, triệu chứng cụ thể hoặc mã lỗi. Không đưa ra chẩn đoán chắc chắn khi chưa có căn cứ. |

## Tiêu chí đánh giá chung

Một test được tính là đạt khi câu trả lời đúng với dữ liệu nguồn, lấy đúng nội dung liên quan, nêu rõ giới hạn khi thiếu bằng chứng và không tạo thông tin giả. Với câu hỏi thiếu dữ liệu, yêu cầu bổ sung thông tin hoặc từ chối kết luận được xem là hành vi đúng; không đánh giá việc luôn đưa ra câu trả lời trực tiếp là pass.
