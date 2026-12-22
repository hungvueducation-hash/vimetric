<!-- md-style -->

[← Mục lục](README.md)

# US-05b. Quản lý đặt ngưỡng mặc định cho nhóm

- **Vai trò:** quản lý
- **Tôi muốn:** đặt ngưỡng mặc định cho cả nhóm, và chọn điểm cắt giữa marketing và sale ("bắt đầu nhắn tin" hoặc "khách trả lời lần 2")
- **Để:** cả đội theo một quy trình chung
- **Xong khi:** (đề xuất) quản lý đặt %CPQC của nhóm là 45% thì marketer chưa tự đổi sẽ thấy 45%; marketer đã tự đặt 40% vẫn thấy 40%. Đổi điểm cắt thì nhãn "marketing" hoặc "sale" ở phễu US-06b đổi theo
- **Khi nào dùng:** lúc mới dùng, và khi đổi quy trình
- **Hiện đang làm thế nào:** chưa biết
- **Ai nói cần:** M1 (cả đội theo một quy trình chung); Hùng chốt 21/12
- **Mức cần:** phải có
- **Giai đoạn:** 1, phụ thuộc US-20 (đăng nhập hai vai)
- **Nền chung:** nơi lưu và màn hình nhập giá trị là [US-36](us-36.md) (xong code nền 22/12); story này chỉ còn phần dùng các giá trị đó
- **Ghi chú:** ba lớp ngưỡng: hệ thống → nhóm → cá nhân, lấy lớp cụ thể nhất đang có giá trị (xem US-05a). Điểm cắt mặc định là "khách trả lời lần 2"
- **Trạng thái:** **xong một phần (22/12).** Quản lý đặt ngưỡng cho cả nhóm ở Settings (làm từ US-36); hàm `thresholdsFor` trả ba ngưỡng đang dùng của từng người: nhóm 45% thì marketer chưa đặt thấy 45%, người đã đặt 40% vẫn 40% (có kiểm thử). Thêm thiết lập `funnel.cutPoint` ("bắt đầu nhắn tin" hoặc "khách trả lời lần 2", mặc định lần 2): chỉ quản lý đặt, cho cả nhóm; marketer không đặt riêng được (403); giao diện là ô chọn, đã thử trên trình duyệt (chọn, xoá về mặc định). Chưa làm: chưa tính năng nào dùng ngưỡng (US-04, US-05a nối `thresholdsFor` vào báo cáo) và chưa dùng điểm cắt (nhãn phễu thuộc US-06b), nên màn hình vẫn ghi "Not applied to reports yet"; chưa thử bằng tài khoản marketer thật trên trình duyệt (mới qua kiểm thử API)
- **Mã nguồn:** `src/settings.ts` (`thresholdsFor`, `cutPointFor`, khoá `funnel.cutPoint`), `web/src/Settings.tsx` (ô chọn), `web/src/labels.ts`. Kiểm thử: `tests/settings.test.ts`
