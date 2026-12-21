# Lộ trình (roadmap) 2 tuần: 18/12 – 31/12/2026

**Đích ngày 31/12:** người dùng thật mở một trang web, xem được báo cáo kinh doanh (theo ngày, tuần, tháng, so kỳ trước), thấy quảng cáo nào cần tắt và quảng cáo đã tắt nào nên bật lại.

> Cập nhật 21/12: thêm phần báo cáo vào đích. Thứ tự sau Facebook không đổi: Odoo, rồi Pancake.
>
> Cập nhật 21/12 (sau khi chốt user story): thêm đăng nhập 2 vai, ngưỡng đặt riêng theo nhóm, báo nên bật lại và xem bài quảng cáo vào phạm vi; so "kỳ trước" thay cho "cùng kỳ".

**Giả định:** một người làm, có AI hỗ trợ code, làm cả cuối tuần, khoảng 6 giờ mỗi ngày. Ít giờ hơn thì cắt tiếp phạm vi.

## Các mốc

| Ngày | Việc | Cổng qua mốc |
|---|---|---|
| 18/12 – 20/12 | Trang đề tài, lấy được dữ liệu, phỏng vấn | Đã đạt: dữ liệu qua API, 6 người trả lời |
| 21/12 – 23/12 | Khung dự án, lấy số về database, lưu số định kỳ, đăng nhập 2 vai, **thử đưa lên Hostinger** (trang đăng nhập, một bảng số, cron lấy số) | Số khớp Ads Manager trên các ngày cũ hơn 3 ngày; chạy được trên Hostinger, cron lấy số hoạt động |
| 24/12 – 26/12 | Dashboard báo cáo (chỉ số, biểu đồ, so kỳ trước, creative), đánh dấu cần tắt, đang test, thiếu dữ liệu, ngưỡng đặt được (quản lý mặc định, marketer riêng) | Số khớp Ads Manager; đúng các tình huống viết trước |
| 27/12 – 29/12 | Theo dõi quảng cáo đã tắt, báo nên bật lại, xem bài quảng cáo (nếu API cho) | Phát hiện được trường hợp đơn đến muộn cài sẵn |
| 30/12 | Người dùng dùng thử, sửa lỗi | Không còn lỗi số liệu |
| 31/12 | Demo và báo cáo | |

Số phải được lưu định kỳ từ 23/12, muộn hơn thì không còn thời gian để thấy đơn đến muộn.

**Thứ tự cắt khi thiếu giờ** (cắt từ trên xuống): xem bài quảng cáo (US-10); 2 trong 4 biểu đồ; ngưỡng 2 tầng chỉ còn ngưỡng cho cả nhóm; creative. Không cắt: số khớp Ads Manager, cần tắt, nên bật lại, đăng nhập.

**Cách làm:** Hùng làm cùng Claude, nên 6 giờ mỗi ngày là giả định, chưa có số đo tốc độ thật. Đo lại sau 23/12 và chỉnh phạm vi 24–29/12.

## Làm và không làm

| Làm | Không làm trong 2 tuần |
|---|---|
| Dashboard báo cáo, đánh dấu cần tắt, báo nên bật lại | Phân loại tin nhắn bằng AI, phân tích nguyên nhân |
| Số Facebook: quảng cáo, tin nhắn, đơn, doanh thu | Pancake, Odoo |
| Luật cố định, ngưỡng mặc định theo nhóm, mỗi người đổi riêng | Agent, mục tiêu doanh số, nhắc việc |
| Đưa lên Hostinger của Hùng; đăng nhập 2 vai, ai cũng thấy mọi TKQC; vài người dùng thử | Phân quyền theo TKQC, tự sửa quảng cáo |
| Xem 2 đối thủ và quy tắc tự động của Facebook | Nghiên cứu thị trường |

## Sau 31/12 (nếu được làm tiếp)

Odoo (đơn thật), Pancake (hội thoại, kiểm tra sale), mục tiêu và nhắc việc, trợ lý hỏi đáp, kiểm tra chính sách bài viết, phân loại tin nhắn bằng AI, thông báo, bảo mật và triển khai.
