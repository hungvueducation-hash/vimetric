<!-- md-style -->
# PRD Vimetric: dashboard báo cáo và canh quảng cáo Facebook

> Bản nháp ngày 19/12, cập nhật 21/12: mở rộng thành dashboard báo cáo. Mã user story theo [bản điền](user-stories/README.md) (mức cần đã chốt 21/12; US-06 còn gác để hỏi sâu). MVP đến 31/12. Trang đề tài: [topic-brief.md](topic-brief.md).

## 1. Vấn đề và mục tiêu

Người chạy quảng cáo phải xem từng chiến dịch nhiều lần mỗi ngày để tắt kịp, và quảng cáo đã tắt có thể vẫn được ghi thêm đơn muộn.

**Mục tiêu:** mở một trang là thấy tiến độ kinh doanh (chỉ số theo ngày, tuần, tháng, so kỳ trước), biết quảng cáo nào cần tắt và quảng cáo đã tắt nào nên bật lại, trong dưới 5 phút.

## 2. Người dùng

| Vai trò | Cần gì | Trong MVP |
|---|---|---|
| Người chạy quảng cáo (marketer) | Biết việc phải làm ngay, kèm lý do; đổi ngưỡng riêng | Người dùng chính |
| Quản lý | Xem số cả đội theo từng người, chiến dịch (hỏi 2 người 20/12); đặt ngưỡng mặc định cho nhóm; thêm TKQC và gán người phụ trách | Có (chốt 21/12) |

## 3. Quy tắc tính

> Mọi trạng thái do luật cố định quyết định.

- **%CPQC** = chi phí quảng cáo / doanh thu Facebook ghi nhận, tính từ lúc quảng cáo bắt đầu chạy.
- **Đơn trung bình** = tổng doanh thu / tổng đơn của tài khoản trong 30 ngày, chỉ tính quảng cáo có ghi doanh thu.
- Ngưỡng mặc định: %CPQC 50%, 3 ngày, 2 lần đơn trung bình. Đặt được cho nhiều chỉ số (US-05). Quản lý đặt mặc định cho cả nhóm, mỗi marketer đổi lại cho riêng mình.
- Doanh thu, đơn là số ước tính từ Facebook, hiện nhãn "ước tính". 6 trên 8 người phỏng vấn nói số này không lệch nhiều so với đơn thật.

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

Cập nhật 21/12 theo mức cần đã chốt ở [bản điền](user-stories/README.md).

| Bắt buộc (phải có, và 2 việc nâng lên) | Nếu còn giờ (nên có) | Ngoài MVP |
|---|---|---|
| UC-01, UC-02, UC-03, UC-04 ở mục 5 | Báo quảng cáo bị từ chối, sắp ngừng chạy (US-12) | Phân loại tin nhắn bằng AI, trợ lý hỏi đáp (US-17) |
| Báo cáo theo ngày, tuần, tháng; biểu đồ; so kỳ trước; creative (US-01) | Kiểm tra bài viết có vi phạm (US-11) | Mục tiêu doanh số, nhắc việc, cảnh báo bất thường (US-07, 08, 09) |
| Một bảng gộp nhiều TKQC, lọc, sắp xếp, ẩn hiện cột (US-02, 03) | Gợi ý tăng ngân sách, dưới 40% (US-14) | Báo nội dung nhàm (US-13), nhật ký tắt bật (US-15) |
| Biết quảng cáo lỗ, cần tắt; ngưỡng tự đặt, mặc định theo nhóm (US-04, 05) | Xem kết quả sau mỗi quyết định (US-16) | Nghẽn ở marketing hay sale (US-06, cần hỏi sâu) |
| Báo nên bật lại (US-22) | | Hội thoại Pancake, kiểm tra sale (US-18, 19), Odoo |
| Xem bài quảng cáo (US-10), nếu API cho phép | | Phân quyền theo TKQC (US-21) |
| Đăng nhập 2 vai, ai cũng thấy mọi TKQC (US-20) | | Tự tắt, bật quảng cáo |

## 5. Use case và tiêu chí nghiệm thu

| Mã | User story (rút gọn) | Mức cần | Use case |
|---|---|---|---|
| US-01 | Xem tổng quan theo ngày, tuần, tháng, có so kỳ trước, kèm creative | phải có | UC-04 |
| US-02 | Một bảng gộp nhiều TKQC, đủ chiến dịch, nhóm, quảng cáo, creative | phải có | UC-01 |
| US-03 | Lọc, sắp xếp, thêm bớt cột | nên có | UC-01 |
| US-04 | Biết quảng cáo nào lỗ (%CPQC trên 50%) và cần tắt | phải có | UC-02 |
| US-05 | Tự đặt ngưỡng cho các chỉ số; quản lý đặt mặc định cho nhóm | phải có | UC-02 |
| US-22 | Được báo khi quảng cáo đã tắt nên bật lại | phải có | UC-03 |
| US-10 | Bấm vào quảng cáo xem bài viết | nên có (đưa vào bắt buộc, nếu API cho) | UC-01 |
| US-20 | Đăng nhập tài khoản riêng, 2 vai; chỉ quản lý thêm TKQC | phải có | UC-05 |

Các story khác (US-06 đến US-09, US-11 đến US-19, US-21) nằm ở bản điền, không nằm trong 4 use case này. US-21 cũ (biểu đồ) và US-22 cũ (so cùng kỳ) đã gộp vào US-01.

### UC-01: Xem quảng cáo đang chạy

Mở trang, thấy một bảng gộp các tài khoản: tên, tài khoản, chi tiêu, đơn, doanh thu, %CPQC, tin nhắn, số ngày, trạng thái.

- Khớp Ads Manager ở cùng thời điểm, trên các ngày cũ hơn 3 ngày.
- Thiếu doanh thu hiện "chưa có", không hiện 0.
- Tiền VND và USD không cộng chung.
- Luôn hiện giờ lấy số gần nhất; lấy lỗi thì báo, không lặng lẽ dùng số cũ.

### UC-04: Báo cáo theo kỳ và so kỳ trước

Chọn ngày, tuần hoặc tháng, thấy chi tiêu, đơn, doanh thu, %CPQC, mess, giá mess, trung bình đơn, giá mỗi đơn; biểu đồ doanh thu luỹ kế, %CPQC theo ngày, phễu, chi phí theo chiến dịch; cấp xem gồm creative.

- Mỗi chỉ số khớp Ads Manager ở cùng khoảng ngày, trên các ngày cũ hơn 3 ngày.
- So kỳ trước: ngày so hôm qua, tuần so tuần liền trước, tháng so tháng liền trước; tháng chưa hết thì so cùng số ngày đầu tháng trước (ví dụ ngày 10 so 10 ngày đầu tháng trước). Không làm cùng kỳ năm trước ở giai đoạn 1. Tăng giảm hiện theo phần trăm, chỉ số càng thấp càng tốt (%CPQC, giá) tô ngược màu.
- Kỳ trước chưa có số thì hiện "chưa có", không hiện 0.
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

### UC-05: Đăng nhập và phân vai

Mỗi người có tài khoản riêng, 2 vai: quản lý và marketer.

- Giai đoạn 1: ai đăng nhập cũng thấy mọi TKQC (chốt 21/12). Mỗi TKQC có trường "người phụ trách" để sau này phân quyền (US-21).
- Chỉ quản lý thêm TKQC và gán người phụ trách.
- Quản lý đặt ngưỡng mặc định cho nhóm; marketer đổi lại cho riêng mình, không ảnh hưởng người khác.
- Đăng nhập sai thì không xem được số liệu.

## 6. Dữ liệu

- Nguồn: Facebook Marketing API, chỉ đọc.
- Cron lấy số mỗi giờ, mỗi lần lưu một bản, không ghi đè.
- Tuần đầu chạy trên máy cá nhân, sau đó lên Hostinger của Hùng. Chi tiết công nghệ nằm ở `docs/architecture.md` trong repo `vimetric`.
- Lần lấy đầu không biết số lúc tắt của quảng cáo đã tắt trước đó, nên không xét bật lại cho chúng.
- Chỉ lấy tài khoản đã cấu hình, vì BM có hơn 5.000 tài khoản.

## 7. An toàn và giới hạn

- Không gọi lệnh sửa quảng cáo. Token hiện tại có quyền sửa nên code chỉ được dùng lệnh đọc.
- Token nằm trong `.env`, không đưa vào git.
- Không đưa số liệu thật vào repo public hoặc bản demo công khai.
- Khi còn chạy trên máy cá nhân, máy tắt thì không lấy số.
- Giai đoạn 1 mọi người đăng nhập thấy mọi TKQC; phân quyền theo TKQC làm sau. Anh Đạo đã đồng ý Hùng tự triển khai trên Hostinger của mình (21/12). Đây là dự án cá nhân, dữ liệu là của công ty Hùng.

## 8. Câu hỏi còn mở

1. Quy tắc tự động của Facebook làm được đến đâu?
2. Anh Đạo mong phần AI đến mức nào?
3. Theo dõi quảng cáo đã tắt 7 ngày có đủ không?
4. Người dùng không tắt theo giờ làm việc (từ 0 giờ đến 8 giờ) thì cần gì?
