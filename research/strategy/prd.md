<!-- md-style -->
# PRD Vimetric: dashboard báo cáo và canh quảng cáo Facebook

> Bản nháp ngày 19/12, cập nhật 21/12: mở rộng thành dashboard báo cáo. Các user story mới còn nằm ở [bản điền](user-stories-draft.md), chưa chốt. MVP đến 31/12. Trang đề tài: [topic-brief.md](topic-brief.md).

## 1. Vấn đề và mục tiêu

Người chạy quảng cáo phải xem từng chiến dịch nhiều lần mỗi ngày để tắt kịp, và quảng cáo đã tắt có thể vẫn được ghi thêm đơn muộn.

**Mục tiêu:** mở một trang là thấy tiến độ kinh doanh (chỉ số theo ngày, tuần, tháng, so cùng kỳ), biết quảng cáo nào cần tắt và quảng cáo đã tắt nào nên bật lại, trong dưới 5 phút.

## 2. Người dùng

| Vai trò | Cần gì | Trong MVP |
|---|---|---|
| Người chạy quảng cáo | Biết việc phải làm ngay, kèm lý do | Người dùng chính |
| Quản lý | Xem số cả đội theo từng người, chiến dịch (hỏi 2 người 20/12) | Chưa chốt |

## 3. Quy tắc tính

> Mọi trạng thái do luật cố định quyết định.

- **%CPQC** = chi phí quảng cáo / doanh thu Facebook ghi nhận, tính từ lúc quảng cáo bắt đầu chạy.
- **Đơn trung bình** = tổng doanh thu / tổng đơn của tài khoản trong 30 ngày, chỉ tính quảng cáo có ghi doanh thu.
- Ngưỡng mặc định chỉnh được: %CPQC 50%, 3 ngày, 2 lần đơn trung bình.

Xét theo thứ tự, gặp dòng đầu tiên đúng thì dừng:

| Điều kiện | Trạng thái |
|---|---|
| Có đơn nhưng không có doanh thu | Thiếu dữ liệu |
| Có doanh thu và %CPQC dưới 50% | Đạt |
| Đã chạy đủ 3 ngày và tiêu đủ 2 lần đơn trung bình | Cần tắt |
| Còn lại | Đang test |

- Tài khoản không tính được đơn trung bình: quảng cáo chưa đạt ghi "Thiếu dữ liệu".
- Quảng cáo mục tiêu tương tác hoặc tiếp cận: hiện số, không xét.
- **Nên bật lại:** quảng cáo đã tắt, lúc tắt chưa đạt, nay %CPQC xuống dưới 50%.

**?Chưa xác nhận:** kỳ tính đơn trung bình là mình đề xuất. %CPQC đúng bằng 50% được xếp vào chưa đạt.

## 4. Phạm vi

| Bắt buộc | Nếu còn giờ | Ngoài MVP |
|---|---|---|
| 3 use case ở mục 5 | Thông báo qua tin nhắn | Phân loại tin nhắn bằng AI |
| Báo cáo theo ngày, tuần, tháng; biểu đồ; so cùng kỳ; creative (UC-04) | | Mục tiêu doanh số, nhắc việc, trợ lý hỏi đáp, kiểm tra chính sách |
| | | Hội thoại Pancake, kiểm tra sale, đơn thật Odoo |
| Danh sách tài khoản cấu hình sẵn, đăng nhập riêng từng người | Gợi ý tăng ngân sách dưới 40% | Pancake, Odoo |
| Ngưỡng chỉnh được | | Phân quyền cho quản lý |
| | | Tự tắt, bật quảng cáo |

## 5. Use case và tiêu chí nghiệm thu

| Mã | User story | Use case |
|---|---|---|
| US-01 | Là người chạy quảng cáo, tôi muốn xem mọi quảng cáo trên một trang để khỏi mở từng chiến dịch | UC-01 |
| US-02 | Là người chạy quảng cáo, tôi muốn biết cái nào cần tắt kèm lý do để tắt kịp | UC-02 |
| US-03 | Là người chạy quảng cáo, tôi muốn được báo khi quảng cáo đã tắt có đơn muộn để bật lại | UC-03 |
| US-05 | Là marketer, tôi muốn xem chỉ số theo ngày, tuần, tháng để biết tiến độ hiện tại | UC-04 |
| US-06 | Là marketer, tôi muốn xem mọi tài khoản, chiến dịch, nhóm, quảng cáo trên một màn hình, lọc, sắp xếp, ẩn hiện cột | UC-01 |
| US-11 | Là marketer, tôi muốn xem creative kèm chỉ số để biết nội dung nào hiệu quả | UC-04 |
| US-21 | Là marketer, tôi muốn xem biểu đồ kinh doanh để thấy xu hướng | UC-04 |
| US-22 | Là marketer, tôi muốn so với kỳ trước và cùng kỳ để biết đang tốt lên hay xấu đi | UC-04 |
| US-04 | Là quản lý, tôi muốn xem chi phí và doanh thu của cả đội theo từng người, từng chiến dịch để biết cần nhắc ai | Chưa viết |

### UC-01: Xem quảng cáo đang chạy

Mở trang, thấy một bảng gộp các tài khoản: tên, tài khoản, chi tiêu, đơn, doanh thu, %CPQC, tin nhắn, số ngày, trạng thái.

- Khớp Ads Manager ở cùng thời điểm, trên các ngày cũ hơn 3 ngày.
- Thiếu doanh thu hiện "chưa có", không hiện 0.
- Tiền VND và USD không cộng chung.
- Luôn hiện giờ lấy số gần nhất; lấy lỗi thì báo, không lặng lẽ dùng số cũ.

### UC-04: Báo cáo theo kỳ và so cùng kỳ

Chọn ngày, tuần hoặc tháng, thấy chi tiêu, đơn, doanh thu, %CPQC, mess, giá mess, trung bình đơn, giá mỗi đơn; biểu đồ doanh thu luỹ kế, %CPQC theo ngày, phễu, chi phí theo chiến dịch; cấp xem gồm creative.

- Mỗi chỉ số khớp Ads Manager ở cùng khoảng ngày, trên các ngày cũ hơn 3 ngày.
- So kỳ trước và cùng kỳ: tăng giảm hiện theo phần trăm, chỉ số càng thấp càng tốt (%CPQC, giá) tô ngược màu.
- Kỳ trước chưa có số thì hiện "chưa có", không hiện 0.
- **?Chưa xác nhận:** "cùng kỳ" là cùng ngày của tháng trước hay năm trước.
- Lấy được nội dung creative qua API: chưa thử.

### UC-02: Cần tắt

Lọc quảng cáo "Cần tắt", mỗi dòng có lý do bằng số. Người dùng tự tắt trên Facebook và đánh dấu làm hay bỏ qua, kèm lý do.

Tình huống kiểm thử, đơn trung bình 1 triệu (số giả):

| Số ngày | Tiêu | Đơn | Doanh thu | Kết quả đúng |
|---|---|---|---|---|
| 5 | 2,5 triệu | 1 | 1 triệu | Cần tắt |
| 2 | 2,5 triệu | 0 | 0 | Đang test |
| 5 | 1,5 triệu | 0 | 0 | Đang test |
| 5 | 2,5 triệu | 6 | 6 triệu | Đạt |
| 5 | 2,5 triệu | 3 | không có | Thiếu dữ liệu |

### UC-03: Nên bật lại

Hệ thống theo dõi quảng cáo đã tắt trong 7 ngày và báo khi đạt ngưỡng.

- Lưu số tại thời điểm thấy quảng cáo bị tắt.
- Hiện số lúc tắt và số hiện tại cạnh nhau.
- **Ví dụ kiểm thử:** lúc tắt tiêu 2 triệu, doanh thu 3 triệu (67%); sau đó doanh thu 5 triệu (40%) thì báo "Nên bật lại".
- Doanh thu không đổi thì không báo.

US-04 chưa nằm trong MVP: cần chốt phạm vi và cần biết tài khoản quảng cáo nào của ai.

## 6. Dữ liệu

- Nguồn: Facebook Marketing API, chỉ đọc.
- Cron lấy số mỗi giờ, mỗi lần lưu một bản, không ghi đè.
- Tuần đầu chạy trên máy cá nhân, sau đó lên hosting. Chi tiết công nghệ nằm ở `docs/architecture.md` trong repo `vimetric`.
- Lần lấy đầu không biết số lúc tắt của quảng cáo đã tắt trước đó, nên không xét bật lại cho chúng.
- Chỉ lấy tài khoản đã cấu hình, vì BM có hơn 5.000 tài khoản.

## 7. An toàn và giới hạn

- Không gọi lệnh sửa quảng cáo. Token hiện tại có quyền sửa nên code chỉ được dùng lệnh đọc.
- Token nằm trong `.env`, không đưa vào git.
- Không đưa số liệu thật vào repo public hoặc bản demo công khai.
- Khi còn chạy trên máy cá nhân, máy tắt thì không lấy số.
- Mỗi người chỉ thấy quảng cáo của mình. Chỉ đưa số liệu lên hosting khi anh Đạo đồng ý.

## 8. Câu hỏi còn mở

1. Quy tắc tự động của Facebook làm được đến đâu?
2. Anh Đạo mong phần AI đến mức nào?
3. Theo dõi quảng cáo đã tắt 7 ngày có đủ không?
4. Người dùng không tắt theo giờ làm việc (từ 0 giờ đến 8 giờ) thì cần gì?
