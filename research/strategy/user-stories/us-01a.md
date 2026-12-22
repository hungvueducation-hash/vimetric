<!-- md-style -->

[← Mục lục](README.md)

# US-01a. Xem tổng quan theo ngày, tuần, tháng

- **Vai trò:** marketer
- **Tôi muốn:** xem các chỉ số marketing tổng theo ngày, tuần, tháng
- **Để:** biết hôm nay nên chạy tiếp, giảm hay tắt gì
- **Xong khi:** thấy chi phí, %CPQC, số mes, giá mess, và doanh số, số đơn, giá 1 đơn, trung bình đơn (giai đoạn 1: số ước tính từ Facebook, có nhãn "ước tính"). Chọn ngày, tuần hoặc tháng thì số đổi theo
- **Khi nào dùng:** hàng ngày, để luôn được định hướng đúng
- **Hiện đang làm thế nào:** tự xem trên Facebook Ads
- **Ai nói cần:** M1, M2 (xem doanh thu, chi phí, giá mess, tỷ lệ chốt; muốn báo cáo tự động), U5 (xem chi phí, doanh số, giá mes). Chưa ai nói đến xem theo tuần, tháng: phần đó là tự nghĩ
- **Mức cần:** phải có
- **Giai đoạn:** giai đoạn 1 (Facebook), doanh số và đơn là số ước tính. Giai đoạn Odoo/Pancake thay bằng số chính xác
- **Đã kiểm tra (21/12):** Facebook có cột giá trị mua hàng. Chưa đối chiếu độ chính xác với đơn thật
- **Ghi chú:** 6 trên 8 người phỏng vấn nói số đơn trên Facebook "không lệch nhiều" so với đơn thật; U1 ước khoảng 90%; M1 và M2 xem Odoo mới chính xác nhưng quyết định theo chiến dịch thì dùng số Facebook. U2 nói có lệch về tổng giá trị và đôi khi đơn bị ghi nhầm sang chiến dịch khác. Gộp từ 3.1 và US-22 cũ. Đã chốt (21/12): tổng quan chỉ giữ 8 chỉ số trên cho gọn. CTR và các tỷ lệ chuyển nằm ở phễu (US-06a); CPM, CPC là cột có sẵn trong bảng để người dùng tự bật (US-03); hook, hold, giây xem ở US-06c
- **Trạng thái:** **xong code (21/12), sửa 22/12 theo góp ý của Hùng:** bỏ bộ chọn Ngày/Tuần/Tháng riêng của thẻ tổng quan; cả ứng dụng dùng một bộ lọc thời gian chung giống Ads Manager (chọn nhanh: hôm nay, hôm qua, 7/14/28/30 ngày qua, tuần này, tuần trước, tháng này, tháng trước, tuỳ chỉnh; mặc định hôm nay; tuần từ thứ Hai đến Chủ nhật, đề xuất). Trước đó: đủ 8 chỉ số; bốn số về doanh số và đơn có nhãn "ước tính"; mỗi loại tiền một thẻ, không cộng chéo; thêm cột Giá/Đơn và TB đơn vào bảng. Chưa làm: đối chiếu số với Ads Manager ("khớp" là mốc 23/12); chưa xem trên trình duyệt
- **Mã nguồn:** `web/src/Overview.tsx`, `src/metrics.ts` (`cost_per_order`, `aov`), `web/src/columns.tsx`. Kiểm thử: `tests/currency.test.ts`
- **Cập nhật 22/12 (Hùng yêu cầu):** thẻ Overview chỉ còn **một thẻ duy nhất quy đổi VND**, bỏ các thẻ theo từng loại tiền (kể cả khi chỉ có một loại tiền khác VND thì vẫn quy đổi ra VND). Thiếu tỷ giá của loại tiền nào thì không hiện thẻ, hiện cảnh báo nêu loại tiền cần tỷ giá (không cộng một phần). Bảng bên dưới vẫn có dòng tổng theo từng loại tiền. Mã nguồn: `src/report.ts` (`vndTotal`, `missingCurrencies`), `web/src/Overview.tsx`. Kiểm thử: `tests/currency.test.ts`. Đối chiếu số thật 30 ngày: 473.602.737 chi, 614.192.993 doanh thu, khớp phép tính độc lập từ bảng `daily`; chưa chụp được giao diện (kết nối trình duyệt bị ngắt)
