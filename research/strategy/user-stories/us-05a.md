<!-- md-style -->

[← Mục lục](README.md)

# US-05a. Marketer tự đặt ngưỡng cho các chỉ số

- **Vai trò:** marketer
- **Tôi muốn:** tự đặt ngưỡng cảnh báo cho chỉ số tôi quan tâm (trước hết %CPQC), cùng mốc "đủ dữ liệu" của US-04, và đưa về mặc định khi cần
- **Để:** cảnh báo đúng với sản phẩm và cách làm của tôi
- **Xong khi:** đổi ngưỡng %CPQC từ 50% thành 40% thì quảng cáo 45% chuyển sang "Cần tắt"; đặt ngưỡng cho một chỉ số khác (ví dụ giá mess) thì cũng cảnh báo được. Đổi mốc "đủ dữ liệu" từ 3 ngày thành 5 ngày thì quảng cáo mới chạy 4 ngày vẫn là "Đang test". Bấm "về mặc định" thì ngưỡng quay về giá trị của nhóm
- **Khi nào dùng:** lúc mới dùng, và khi đổi sản phẩm
- **Hiện đang làm thế nào:** tự nhớ ngưỡng trong đầu
- **Ai nói cần:** U1, U3, U4, U5, U6 (mỗi người một mốc khác nhau), M1 (cả đội theo một quy trình chung)
- **Mức cần:** phải có
- **Giai đoạn:** 1
- **Nền chung:** nơi lưu và màn hình nhập giá trị là [US-36](us-36.md) (xong code nền 22/12); story này chỉ còn phần dùng các giá trị đó
- **Ghi chú:** các mốc phỏng vấn đã nghe: U4 tắt trên 50%, theo dõi 40–50%, tăng ngân sách dưới 40%; U5 trên 50% tắt, 45–50% xem thêm giá mes; U3 tắt khi tiêu trên 1 triệu; U1 chỉ tính khi chi tiêu đạt 2 lần trung bình đơn. Mốc khác nhau giữa các người, nên cần tự đặt được. Mở rộng từ "đổi ngưỡng %CPQC" sang mọi chỉ số, cho cả hai vai trò (Hùng, 21/12). Việc chọn chỉ số nào hiện trên bảng đã nằm ở US-03. Đã chốt (21/12): quản lý đặt ngưỡng mặc định cho cả nhóm, mỗi marketer đổi lại được cho riêng mình. Giai đoạn 1 có nhiều người dùng, nên cần US-20. Ngưỡng tự đặt gồm cả mốc "đủ dữ liệu" (số ngày tối thiểu, số tiền tối thiểu hoặc bội số của trung bình đơn) của US-04 (chốt 21/12). Ba lớp ngưỡng (chốt 21/12): hệ thống (có sẵn khi mới dùng) → nhóm (quản lý đặt) → cá nhân (marketer đặt); lấy lớp cụ thể nhất đang có giá trị, có nút về mặc định. Mặc định hệ thống: %CPQC 50%; chỉ số khác so với trung bình 30 ngày của chính tài khoản, chưa đủ dữ liệu thì không tô màu. Điểm cắt marketing và sale (bắt đầu nhắn tin hoặc trả lời lần 2, mặc định lần 2) cũng đặt theo ba lớp này
- **Thiết lập kèm theo:** cấp tính là "đã tắt" (quảng cáo, nhóm quảng cáo, chiến dịch; mặc định nhóm quảng cáo) cho US-16 và US-22, chọn được theo ba lớp như ngưỡng (Hùng, 21/12)
- **Trạng thái:** **xong một phần (22/12).** Ba ngưỡng (%CPQC, số ngày tối thiểu, bội số đơn trung bình) đã dùng thật trong báo cáo cấp quảng cáo: cột "Verdict" (Turn off / Testing / Missing data / OK), rê chuột thấy lý do, "Turn off" xếp đầu bảng. Cạnh nhãn có 4 cột "all time" (chi tiêu, doanh thu, %CPQC, số ngày chạy) là số nhãn dựa vào, vì các cột còn lại theo khoảng ngày đang lọc (mặc định "Hôm nay" thường chưa có doanh thu) nên không đối chiếu được (Hùng phản hồi 22/12). Mỗi người thấy theo ngưỡng của mình (cá nhân, rồi nhóm, rồi mặc định); đổi ở Settings, xoá ô thì về giá trị nhóm. Nhãn xét trên toàn bộ số đã lấy từ lúc quảng cáo chạy, không đổi theo khoảng ngày đang xem; "đã chạy N ngày" là số ngày có chi tiêu, đơn trung bình theo cả tài khoản. Kiểm thử: ngưỡng 50% sang 40% thì quảng cáo 45% thành "Cần tắt"; mốc 3 ngày sang 5 thì quảng cáo chạy 4 ngày vẫn "Đang test". Đối chiếu với database thật (220 quảng cáo): 31 Cần tắt, 115 Đang test, 47 Thiếu dữ liệu, 27 Đạt, khớp phép tính độc lập từ bảng `daily`; đặt ngưỡng cá nhân 30% thì Đạt giảm còn 18. Chưa làm: ngưỡng cho chỉ số khác (ví dụ giá mess); nhãn ở cấp chiến dịch, nhóm quảng cáo, TKQC; cấp tính là "đã tắt"; "Nên bật lại" (US-22); chưa thử bằng tài khoản marketer trên trình duyệt
- **Mã nguồn:** `src/report.ts` (`verdictsByAd`, `life`), `src/rules.ts` (`judge`), `src/app.ts` (ngưỡng của người xem), `web/src/columns.tsx` (`flagColumn`). Kiểm thử: `tests/verdict.test.ts`
