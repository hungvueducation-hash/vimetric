<!-- md-style -->

# User story

> Mỗi việc một khối. Bắt buộc 4 dòng đầu, các dòng sau bỏ trống được. Viết theo lời thường.

## 1. Cách viết

- **Một story một việc.** Có chữ "và" nối hai việc thì tách ra.
- **Viết cái cần làm được, không viết cách làm.** "Biết quảng cáo nào đang lỗ", không phải "có nút lọc màu đỏ".
- **"Để làm gì" là lợi ích thật.** Không ghi được thì story đó có thể chưa cần.
- **"Xong khi" phải kiểm tra được.** "Dễ dùng" không kiểm tra được; "tìm ra trong dưới 5 phút" thì được.
- **Không biết thì ghi "chưa biết".** Đừng đoán cho đủ.

## 2. Ví dụ đã điền

- **Vai trò:** người chạy quảng cáo
- **Tôi muốn:** tự đổi ngưỡng %CPQC
- **Để:** cảnh báo đúng với sản phẩm tôi bán
- **Xong khi:** đổi 50% thành 40% thì quảng cáo 45% chuyển sang "Cần tắt"
- **Khi nào dùng:** lúc mới dùng, và khi đổi sản phẩm
- **Hiện đang làm thế nào:** tự nhớ ngưỡng trong đầu
- **Ai nói cần:** tự nghĩ
- **Mức cần:** phải có

## 3. Mục lục

`Ai nói cần`: mã người phỏng vấn (U1–U6, M1–M2) hoặc "tự nghĩ".
`Mức cần`: phải có / nên có / để sau.
Chỗ ghi "(đề xuất)" là Claude viết thay, chờ Hùng xác nhận. Chỗ ghi "chưa biết" là cần Hùng điền.
Cột `Trạng thái`: chưa làm / một phần / xong. **Mỗi lần code xong (hoặc xong một phần) một story phải cập nhật ngay, cùng buổi làm:** (1) dòng `Trạng thái` và `Mã nguồn` cuối file story; (2) cột `Trạng thái` ở bảng dưới; (3) một dòng ở `build-log.md` nếu có quyết định mới. Chi tiết trạng thái và file code nằm ở dòng `Trạng thái` và `Mã nguồn` cuối mỗi file story. Mỗi story một file trong thư mục này. Việc cần sửa một story thì mở đúng file, không đọc cả thư mục. US-01 gồm US-01a, US-01b (US-34 là mở rộng của US-01b); US-05 gồm US-05a, US-05b.

| Mã | Tên | Mức cần | Giai đoạn | Trạng thái |
| --- | --- | --- | --- | --- |
| [US-01a](us-01a.md) | Xem tổng quan theo ngày, tuần, tháng | phải có | 1 | xong |
| [US-01b](us-01b.md) | So với kỳ liền trước | nên có | 1 | chưa làm |
| [US-02](us-02.md) | Xem nhiều TKQC trên một bảng | phải có | 1 | một phần |
| [US-03](us-03.md) | Tuỳ biến bảng | nên có | 1 | một phần |
| [US-04](us-04.md) | Biết quảng cáo nào đang lỗ, cần tắt | phải có | 1 | một phần |
| [US-05a](us-05a.md) | Marketer tự đặt ngưỡng cho các chỉ số | phải có | 1 | một phần |
| [US-05b](us-05b.md) | Quản lý đặt ngưỡng mặc định cho nhóm | phải có | 1 | một phần |
| [US-06](us-06.md) | Biết nghẽn ở marketing hay sale (06a phễu, 06b bước nghẽn, 06c video, 06d sale) | 06a, 06b phải có; 06c nên có; 06d để sau | 1 | một phần (06a xong phần chính; 06b có tô đỏ và nhãn marketing/sale ở phễu, 22/12) |
| [US-07](us-07.md) | Đặt mục tiêu doanh số | nên có | 1 | chưa làm |
| [US-08](us-08.md) | Xem tỷ lệ hoàn thành mục tiêu | nên có | 1 | chưa làm |
| [US-09](us-09.md) | Được nhắc và cảnh báo khi bất thường | nên có | sau US-07, 08 | chưa làm |
| [US-10](us-10.md) | Bấm vào quảng cáo để xem bài (10a thông tin bài, 10b tương tác) | nên có | 1 | chưa làm |
| [US-12](us-12.md) | Được báo quảng cáo bị từ chối, tài khoản sắp ngừng chạy | nên có | 1 | chưa làm |
| [US-14](us-14.md) | Được gợi ý quảng cáo nên tăng ngân sách | nên có | 1 | chưa làm |
| [US-16](us-16.md) | Xem kết quả sau khi tắt hoặc bật lại quảng cáo | nên có | 1 | chưa làm |
| [US-20](us-20.md) | Đăng nhập bằng tài khoản riêng, có 2 vai | phải có | 1 | một phần |
| [US-22](us-22.md) | Được báo khi quảng cáo đã tắt nên bật lại | phải có | 1 | xong code |
| [US-24](us-24.md) | Tra cứu định nghĩa chỉ số | nên có | 1 | chưa làm |
| [US-25](us-25.md) | Biết số cập nhật lúc nào, lấy lỗi thì báo | phải có (đề xuất) | 1 | xong |
| [US-26](us-26.md) | Xử lý nhiều loại tiền tệ | phải có (đề xuất) | 1 | xong code |
| [US-27](us-27.md) | Quản lý thêm TKQC và gán người phụ trách | phải có | 1 | một phần |
| [US-28](us-28.md) | Xem phần của tôi | nên có (đề xuất) | 1 | một phần |
| [US-29](us-29.md) | Quản lý xem số theo từng người phụ trách | nên có (đề xuất) | 1 | một phần |
| [US-30](us-30.md) | Hiểu vì sao số khác Ads Manager | nên có (đề xuất) | 1 | một phần |
| [US-31](us-31.md) | Xuất bảng ra file | nên có (đề xuất) | 1 | một phần |
| [US-32](us-32.md) | Xem diễn biến theo ngày | nên có (đề xuất) | 1 | một phần |
| [US-33](us-33.md) | Xem breakdown theo giờ, tuổi, giới tính, thiết bị | nên có (đề xuất) | 1 | một phần |
| [US-34](us-34.md) | Chọn kỳ hiện tại và kỳ so sánh | nên có (đề xuất) | 1 | một phần |
| [US-35](us-35.md) | Chọn dòng ở thẻ trên để lọc các thẻ dưới (sau này thêm thẻ Creative) | phải có (đề xuất) | 1 | xong code |
| [US-36](us-36.md) | Màn hình thiết lập: nhập ngưỡng và các giá trị cấu hình (nền cho US-04, 05, 26) | phải có (đề xuất) | 1 | xong code nền |
| [US-37](us-37.md) | Ô tìm kiếm và lọc giống Facebook Ads Manager (chip, toán tử, dùng chung khi đổi tab) | nên có (đề xuất) | 1 | một phần |
| [US-38](us-38.md) | Hệ thống đề xuất ngưỡng từ dữ liệu của nhóm (nút "Dùng đề xuất" ở Settings) | phải có (đề xuất) | 1 | một phần |

## 4. Các story còn lại (chưa tách file) (đã chốt mức cần 21/12)

> Hùng đã chốt bảng này ngày 21/12. Nguồn: Hùng, Claude đề xuất, và mã người phỏng vấn nếu có người nói (Claude đề xuất mà không có mã thì chưa ai được hỏi). Cột "Cũ" là mã trước khi đánh số lại.

| Mã    | Cũ        | Tôi muốn                                                  | Để                                        | Lưu ý khi làm thật                                                          | Giai đoạn | Mức cần     | Nguồn  |
| ----- | --------- | --------------------------------------------------------- | ----------------------------------------- | --------------------------------------------------------------------------- | --------- | ----------- | ------ |
| US-11 | US-14 | Kiểm tra bài viết có vi phạm chính sách không | Tránh bị từ chối, khóa tài khoản | Chỉ cảnh báo rủi ro. Phụ thuộc US-10 | 1 | nên có | Hùng; M1 (gặp bài vi phạm) |
| US-13 | US-16 | Được báo nội dung đang nhàm (tần suất cao, hiệu quả giảm) | Thay bài kịp | Phải lấy thêm tiếp cận, tần suất | 1 | để sau | Claude |
| US-15 | US-18 (a) | Ghi lại việc đã tắt, bật và lý do | Nhớ vì sao mình quyết định | Nếu app chỉ đọc thì người dùng tự bấm ghi. Cần hỏi người dùng | 1 | để sau | Claude |
| US-17 | US-12 | Hỏi trợ lý bằng câu tự do | Lấy đúng thông tin mà không phải lục bảng | Số lấy từ database, AI chỉ hiểu câu hỏi và diễn đạt | sau | để sau | Hùng |
| US-18 | US-19 | Xem hội thoại tin nhắn của từng khách trên Pancake | Biết khách từ quảng cáo nào nói gì | Che số điện thoại, địa chỉ; cần được phép xem | Pancake | giai đoạn sau | Hùng; U2, M1 |
| US-19 | US-20 | Kiểm tra vi phạm của sale trong hội thoại | Chấn chỉnh kịp, giữ khách | Cần danh sách lỗi cụ thể; người xem lại trước khi kết luận. Phụ thuộc US-18 | Pancake | giai đoạn sau | Hùng |
| US-21 | mới | Mỗi marketer chỉ thấy TKQC được giao | Giữ số liệu đúng người, đúng phần | Làm sau khi giai đoạn 1 chạy tốt (Hùng, 21/12) | sau | để sau | Hùng |
| US-23 | mới | Xem phễu mua lại sau đơn | Biết bộ phận chăm sóc khách (Resale) làm tốt không | Cần Odoo. Resale chưa dùng Vimetric; có đăng nhập hay không, quyết khi làm giai đoạn Odoo (Hùng, 21/12) | Odoo | để sau | Hùng |

Bỏ: US-21 cũ (xem biểu đồ) vì là cách làm, nhu cầu thật đã nằm trong US-01 và US-06. US-22 cũ (so kỳ trước) đã gộp vào US-01.
