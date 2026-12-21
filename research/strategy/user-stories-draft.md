<!-- md-style -->

# Bản điền user story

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

## 3. Danh sách story (đã tách, gộp, đánh số lại ngày 21/12)

`Ai nói cần`: mã người phỏng vấn (U1–U6, M1–M2) hoặc "tự nghĩ".
`Mức cần`: phải có / nên có / để sau.
Chỗ ghi "(đề xuất)" là Claude viết thay, chờ Hùng xác nhận. Chỗ ghi "chưa biết" là cần Hùng điền.

### US-01. Xem tổng quan theo ngày, tuần, tháng

- **Vai trò:** marketer
- **Tôi muốn:** xem các chỉ số marketing tổng theo ngày, tuần, tháng, có so với kỳ liền trước
- **Để:** biết hôm nay nên chạy tiếp, giảm hay tắt gì
- **Xong khi:** thấy chi phí, %CPQC, số mes, giá mess, và doanh số, số đơn, giá 1 đơn, trung bình đơn (giai đoạn 1: số ước tính từ Facebook, có nhãn "ước tính"). Chọn tuần này thì thấy kèm số của tuần trước
- **Khi nào dùng:** hàng ngày, để luôn được định hướng đúng
- **Hiện đang làm thế nào:** tự xem trên Facebook Ads
- **Ai nói cần:** M1, M2 (xem doanh thu, chi phí, giá mess, tỷ lệ chốt; muốn báo cáo tự động), U5 (xem chi phí, doanh số, giá mes). Chưa ai nói đến xem theo tuần, tháng hay so với kỳ trước: phần đó là tự nghĩ
- **Mức cần:** phải có
- **Giai đoạn:** giai đoạn 1 (Facebook), doanh số và đơn là số ước tính. Giai đoạn Odoo/Pancake thay bằng số chính xác
- **Đã kiểm tra (21/12):** Facebook có cột giá trị mua hàng. Chưa đối chiếu độ chính xác với đơn thật
- **Ghi chú:** 6 trên 8 người phỏng vấn nói số đơn trên Facebook "không lệch nhiều" so với đơn thật; U1 ước khoảng 90%; M1 và M2 xem Odoo mới chính xác nhưng quyết định theo chiến dịch thì dùng số Facebook. U2 nói có lệch về tổng giá trị và đôi khi đơn bị ghi nhầm sang chiến dịch khác. Gộp từ 3.1 và US-22 cũ. So sánh đã chốt (21/12): ngày so với hôm qua, tuần so với tuần liền trước, tháng so với tháng liền trước; tháng chưa hết thì so với cùng số ngày đầu tháng trước (ví dụ ngày 10 so với 10 ngày đầu tháng trước). Không làm "cùng kỳ năm trước" ở giai đoạn 1. Phần so sánh là "nên có", làm sau các tính năng cốt lõi

### US-02. Xem nhiều TKQC trên một bảng

- **Vai trò:** marketer
- **Tôi muốn:** thấy chiến dịch, adset, ad, creative của nhiều TKQC trong một bảng
- **Để:** so sánh ngang dễ, không phải mở nhiều tab
- **Xong khi:** (đề xuất) chọn 10 TKQC thì thấy đủ 4 cấp trong một bảng, tải dưới 10 giây
- **Khi nào dùng:** hàng ngày
- **Hiện đang làm thế nào:** mở nhiều tab Facebook Ads Manager, mỗi tab một TKQC
- **Ai nói cần:** M1 (xem toàn bộ từ tổng quan đến chi tiết), M2 (xem theo từng người, từng chiến dịch, cả đội), U2, U4 (mất công nhất là mở và xem từng chiến dịch, từng chỉ số một). "Mở nhiều tab" chưa ai nói: tự nghĩ
- **Mức cần:** phải có
- **Giai đoạn:** 1

### US-03. Tuỳ biến bảng

- **Vai trò:** marketer
- **Tôi muốn:** lọc, sắp xếp, thêm hoặc bớt cột trong bảng
- **Để:** chỉ nhìn cái mình cần
- **Xong khi:** (đề xuất) lọc "%CPQC trên 50%" ra đúng các dòng đó; ẩn một cột thì mở lại vẫn nhớ
- **Khi nào dùng:** hàng ngày
- **Hiện đang làm thế nào:** làm trong Facebook Ads Manager
- **Ai nói cần:** M1 (báo cáo Facebook "không tùy chỉnh theo ý tôi được"), U3 (mất công nhất là tìm chỉ số bất thường để tắt). Thêm/bớt cột: tự nghĩ
- **Mức cần:** nên có
- **Giai đoạn:** 1

### US-04. Biết quảng cáo nào đang lỗ, cần tắt

- **Vai trò:** người chạy quảng cáo
- **Tôi muốn:** thấy ngay quảng cáo nào đang lỗ hoặc cần tắt
- **Để:** cắt lỗ sớm
- **Xong khi:** quảng cáo có %CPQC lớn hơn 50% hiện nhãn "Cần tắt" ở đầu bảng. Quảng cáo chưa đủ dữ liệu (chưa đủ số ngày hoặc chưa tiêu đủ tiền) hiện "Đang test", không hiện "Cần tắt" dù %CPQC cao hay chưa có đơn
- **Khi nào dùng:** hàng ngày
- **Hiện đang làm thế nào:** tự nhìn %CPQC trên Ads Manager để biết đang lỗ hay không
- **Ai nói cần:** U1, U4, U5, U6 (đều lấy 50% làm mốc tắt); M1, M2 (quảng cáo đắt vẫn bật là chuyện đã xảy ra); U3, U6 (phát hiện lỗ muộn)
- **Mức cần:** phải có
- **Giai đoạn:** 1
- **Ghi chú:** "lỗ" = %CPQC lớn hơn 50% (Hùng xác nhận 21/12). Ngưỡng 50% là mặc định, đổi được ở US-05. Mốc "đủ dữ liệu" (mặc định 3 ngày và đã tiêu từ 2 lần trung bình đơn) cũng đổi được ở US-05 (Hùng, 21/12). Phỏng vấn mỗi người một kiểu: U3 tiêu trên 1 triệu thì tắt, U1 tiêu đạt 2 lần trung bình đơn

### US-05. Tự đặt ngưỡng cho các chỉ số

- **Vai trò:** marketer và quản lý
- **Tôi muốn:** tự đặt ngưỡng cảnh báo cho chỉ số tôi quan tâm (trước hết %CPQC)
- **Để:** cảnh báo đúng với sản phẩm và cách làm của tôi
- **Xong khi:** đổi ngưỡng %CPQC từ 50% thành 40% thì quảng cáo 45% chuyển sang "Cần tắt"; đặt ngưỡng cho một chỉ số khác (ví dụ giá mess) thì cũng cảnh báo được. Đổi mốc "đủ dữ liệu" từ 3 ngày thành 5 ngày thì quảng cáo mới chạy 4 ngày vẫn là "Đang test"
- **Khi nào dùng:** lúc mới dùng, và khi đổi sản phẩm
- **Hiện đang làm thế nào:** tự nhớ ngưỡng trong đầu
- **Ai nói cần:** U1, U3, U4, U5, U6 (mỗi người một mốc khác nhau), M1 (cả đội theo một quy trình chung)
- **Mức cần:** phải có
- **Giai đoạn:** 1
- **Ghi chú:** các mốc phỏng vấn đã nghe: U4 tắt trên 50%, theo dõi 40–50%, tăng ngân sách dưới 40%; U5 trên 50% tắt, 45–50% xem thêm giá mes; U3 tắt khi tiêu trên 1 triệu; U1 chỉ tính khi chi tiêu đạt 2 lần trung bình đơn. Mốc khác nhau giữa các người, nên cần tự đặt được. Mở rộng từ "đổi ngưỡng %CPQC" sang mọi chỉ số, cho cả hai vai trò (Hùng, 21/12). Việc chọn chỉ số nào hiện trên bảng đã nằm ở US-03. Đã chốt (21/12): quản lý đặt ngưỡng mặc định cho cả nhóm, mỗi marketer đổi lại được cho riêng mình. Giai đoạn 1 có nhiều người dùng, nên cần US-20. Ngưỡng tự đặt gồm cả mốc "đủ dữ liệu" (số ngày tối thiểu, số tiền tối thiểu hoặc bội số của trung bình đơn) của US-04 (chốt 21/12). Ba lớp ngưỡng (chốt 21/12): hệ thống (có sẵn khi mới dùng) → nhóm (quản lý đặt) → cá nhân (marketer đặt); lấy lớp cụ thể nhất đang có giá trị, có nút về mặc định. Mặc định hệ thống: %CPQC 50%; chỉ số khác so với trung bình 30 ngày của chính tài khoản, chưa đủ dữ liệu thì không tô màu. Điểm cắt marketing và sale (bắt đầu nhắn tin hoặc trả lời lần 2, mặc định lần 2) cũng đặt theo ba lớp này

### US-06. Biết nghẽn ở marketing hay ở sale

> Mục đích của cả sản phẩm. Quá rộng để viết một story, nên tách thành 4 story nhỏ (21/12). Hùng sẽ bổ sung dần trong lúc làm. Đã chốt: màn hình hiện **phễu kèm tỷ lệ chuyển giữa các bước**, không chỉ một nhãn kết luận.

**Phễu (Hùng mô tả 21/12):**

| Bước | Phụ trách | Nguồn giai đoạn 1 |
|---|---|---|
| Hiển thị | Marketing | Facebook |
| Bấm | Marketing | Facebook |
| Xem tin nhắn đầu tiên của page | Marketing | Facebook, cần thử API xem có số không |
| Bắt đầu nhắn tin | Marketing | Facebook |
| Khách trả lời lần 2 | Marketing, là điểm cắt mặc định | Facebook (có trường trả lời lần 2, 3, 5) |
| Đơn (gồm giá trị đơn) | Sale | Facebook, số ước tính. Sau: Odoo, Pancake |
| Mua lại | Resale (chăm sóc khách) | Odoo, giai đoạn sau (US-23) |

- **Điểm cắt marketing và sale là một thiết lập:** công ty chọn "bắt đầu nhắn tin" hoặc "khách trả lời lần 2". Mặc định là lần 2. Đặt theo cơ chế ba lớp của US-05.
- **Trả lời lần 3 và 5:** chưa dùng. Nếu dùng thì chỉ đo độ sâu hội thoại ngay trên Facebook, thuộc sale, chưa quan trọng.
- **Resale chưa dùng Vimetric.** Có đăng nhập hay không, quyết khi làm giai đoạn Odoo.

#### US-06a. Xem phễu từng bước kèm tỷ lệ chuyển

- **Vai trò:** cả 2 (nhân viên và quản lý)
- **Tôi muốn:** xem phễu từng bước, mỗi bước có số và tỷ lệ chuyển từ bước liền trước
- **Để:** thấy khách rơi nhiều nhất ở bước nào
- **Xong khi:** (đề xuất) chọn một chiến dịch thì thấy đủ các bước từ hiển thị đến đơn, mỗi bước có số và % so với bước trước. Bước chưa có số hiện "chưa có dữ liệu", không hiện 0
- **Khi nào dùng:** hàng ngày
- **Hiện đang làm thế nào:** chưa biết
- **Ai nói cần:** Hùng; M1, M2 (xem giá mes, tỷ lệ chốt)
- **Mức cần:** (đề xuất) phải có
- **Giai đoạn:** 1, đến bước đơn ước tính

#### US-06b. Biết bước nào đang nghẽn

- **Vai trò:** cả 2
- **Tôi muốn:** thấy bước nào có tỷ lệ kém hơn ngưỡng, và bước đó thuộc marketing hay sale
- **Để:** sửa đúng chỗ
- **Xong khi:** (đề xuất) bước có tỷ lệ kém hơn ngưỡng thì tô đỏ; bên cạnh ghi "marketing" hoặc "sale" theo điểm cắt đang chọn. Đổi điểm cắt từ "trả lời lần 2" sang "bắt đầu nhắn tin" thì nhãn bước "trả lời lần 2" đổi từ marketing sang sale
- **Khi nào dùng:** hàng ngày
- **Hiện đang làm thế nào:** chưa biết
- **Ai nói cần:** Hùng
- **Mức cần:** (đề xuất) phải có
- **Giai đoạn:** 1
- **Ghi chú:** ngưỡng theo US-05. Chỉ %CPQC có mặc định từ phỏng vấn (50%). Các chỉ số khác mặc định so với trung bình 30 ngày của chính tài khoản; chưa đủ dữ liệu thì không tô màu (chốt 21/12, "A kết hợp C")

#### US-06c. Xem chỉ số video của từng bài

- **Vai trò:** marketer
- **Tôi muốn:** xem hook, hold và số giây xem trung bình của từng quảng cáo video
- **Để:** biết bài video hỏng ở phần mở đầu hay phần giữ chân
- **Xong khi:** (đề xuất) mỗi quảng cáo video có 3 cột hook, hold, giây xem trung bình; quảng cáo không phải video để trống
- **Khi nào dùng:** hàng ngày
- **Hiện đang làm thế nào:** chưa biết
- **Ai nói cần:** Hùng
- **Mức cần:** (đề xuất) nên có
- **Giai đoạn:** 1
- **Ghi chú:** định nghĩa đã chốt (21/12): hook = số người xem 3 giây ÷ lượt hiển thị; hold = số người xem tới mốc giữ chân (ThruPlay) ÷ số người xem 3 giây. Facebook không có sẵn hai cột này, phải tự tính. Cùng bộ chỉ số marketing xấu còn có CPM, CPC, CTR, giá mes, tỷ lệ trả lời lần 2 ÷ bắt đầu nhắn tin. CTR chỉ so sánh trong cùng vị trí hiển thị; "bấm" nên dùng link_click, không dùng clicks

#### US-06d. Phần sale: phản hồi, chất lượng tin nhắn, vi phạm

- **Vai trò:** cả 2
- **Tôi muốn:** xem thời gian phản hồi, chất lượng nội dung tin nhắn và vi phạm của sale
- **Để:** biết sale làm tốt hay chưa, tách khỏi lỗi của quảng cáo
- **Xong khi:** chưa biết
- **Mức cần:** để sau
- **Giai đoạn:** Pancake. Nhập vào US-18 và US-19, không làm riêng. Các chỉ số sale còn lại (đơn ÷ mes, đơn ÷ mes có trả lời lần 2, trung bình đơn) đã nằm trong phễu US-06a

### US-07. Đặt mục tiêu doanh số

- **Vai trò:** marketer và quản lý
- **Tôi muốn:** đặt mục tiêu doanh số theo tháng, tuần, ngày
- **Để:** có mốc để theo dõi
- **Xong khi:** (đề xuất) đặt 100 triệu cho tháng thì tuần và ngày tự chia ra
- **Khi nào dùng:** đầu kỳ
- **Hiện đang làm thế nào:** lập Google Sheet riêng, nhập tay
- **Ai nói cần:** chưa biết
- **Mức cần:** nên có
- **Giai đoạn:** 1, so với doanh số ước tính (nhãn "ước tính"); chính xác hơn khi có Odoo

### US-08. Xem tỷ lệ hoàn thành mục tiêu

- **Vai trò:** marketer
- **Tôi muốn:** xem đã đạt bao nhiêu % mục tiêu, so với kế hoạch
- **Để:** biết đang nhanh hay chậm
- **Xong khi:** (đề xuất) ngày 10 hiển thị đã đạt X% so với mốc 33% của kế hoạch
- **Khi nào dùng:** hàng ngày
- **Hiện đang làm thế nào:** Google Sheet nhập tay
- **Ai nói cần:** chưa biết
- **Mức cần:** nên có
- **Giai đoạn:** 1 với doanh số ước tính; chính xác hơn khi có Odoo

### US-09. Được nhắc và cảnh báo khi bất thường

- **Vai trò:** marketer
- **Tôi muốn:** được nhắc hàng ngày và báo khi số liệu lệch bất thường
- **Để:** không bỏ sót
- **Xong khi:** chưa biết. Cần định nghĩa "bất thường" (ví dụ lệch trên 30% so với kế hoạch)
- **Khi nào dùng:** hàng ngày
- **Hiện đang làm thế nào:** tự nhớ
- **Ai nói cần:** chưa biết
- **Mức cần:** nên có
- **Giai đoạn:** sau US-07, US-08

### US-22. Được báo khi quảng cáo đã tắt nên bật lại

- **Vai trò:** người chạy quảng cáo
- **Tôi muốn:** được báo khi một quảng cáo đã tắt có đơn đến muộn, làm nó đạt ngưỡng trở lại
- **Để:** bật lại kịp, không tắt oan quảng cáo tốt
- **Xong khi:** lúc tắt tiêu 2 triệu, doanh thu 3 triệu (%CPQC 67%); sau đó doanh thu lên 5 triệu (40%) thì hiện "Nên bật lại". Doanh thu không đổi thì không báo
- **Khi nào dùng:** hàng ngày, trong 7 ngày sau khi tắt
- **Hiện đang làm thế nào:** tắt rồi tự xem lại xem có ra đơn tiếp không, nếu có thì bật lại
- **Ai nói cần:** U5, U6 (10 lần tắt thì 1–2 lần phải bật lại), U1, U3, U4 (đều xem lại sau khi tắt)
- **Mức cần:** phải có (điểm khác biệt của đề tài)
- **Giai đoạn:** 1
- **Ghi chú:** thêm 21/12 vì đây là UC-03 trong PRD nhưng 21 story trước đó thiếu. Phải lưu số định kỳ từ 23/12 mới thấy được đơn đến muộn. Khác US-16 (xem lại kết quả quyết định đã ghi nhật ký)

## 4. Các story còn lại (đã chốt mức cần 21/12)

> Hùng đã chốt bảng này ngày 21/12. Nguồn: Hùng, Claude đề xuất, và mã người phỏng vấn nếu có người nói (Claude đề xuất mà không có mã thì chưa ai được hỏi). Cột "Cũ" là mã trước khi đánh số lại.

| Mã    | Cũ        | Tôi muốn                                                  | Để                                        | Lưu ý khi làm thật                                                          | Giai đoạn | Mức cần     | Nguồn  |
| ----- | --------- | --------------------------------------------------------- | ----------------------------------------- | --------------------------------------------------------------------------- | --------- | ----------- | ------ |
| US-10 | US-13 | Bấm vào quảng cáo để xem bài viết | Biết nội dung nào đang chạy | Cần thử xem trước bài quảng cáo ẩn qua API | 1 | nên có | Hùng; M1 |
| US-11 | US-14 | Kiểm tra bài viết có vi phạm chính sách không | Tránh bị từ chối, khóa tài khoản | Chỉ cảnh báo rủi ro. Phụ thuộc US-10 | 1 | nên có | Hùng; M1 (gặp bài vi phạm) |
| US-12 | US-15 | Được báo quảng cáo bị từ chối, tài khoản sắp ngừng chạy | Xử lý trước khi mất đơn | Cần thử API cấp được những trạng thái nào | 1 | nên có | Claude; M1 (gặp bài vi phạm) |
| US-13 | US-16 | Được báo nội dung đang nhàm (tần suất cao, hiệu quả giảm) | Thay bài kịp | Phải lấy thêm tiếp cận, tần suất | 1 | để sau | Claude |
| US-14 | US-17 | Được gợi ý quảng cáo nên tăng ngân sách | Không bỏ lỡ quảng cáo tốt | PRD đang để "nếu còn giờ" | 1 | nên có | Claude; M1, U5 (tự nhắc tăng ngân sách) |
| US-15 | US-18 (a) | Ghi lại việc đã tắt, bật và lý do | Nhớ vì sao mình quyết định | Nếu app chỉ đọc thì người dùng tự bấm ghi. Cần hỏi người dùng | 1 | để sau | Claude |
| US-16 | US-18 (b) | Xem kết quả sau mỗi quyết định | Biết quyết định có đúng không | Phụ thuộc US-15 | 1 | nên có | Claude; U1, U3, U4, U5, U6 (xem lại sau khi tắt) |
| US-17 | US-12 | Hỏi trợ lý bằng câu tự do | Lấy đúng thông tin mà không phải lục bảng | Số lấy từ database, AI chỉ hiểu câu hỏi và diễn đạt | sau | để sau | Hùng |
| US-18 | US-19 | Xem hội thoại tin nhắn của từng khách trên Pancake | Biết khách từ quảng cáo nào nói gì | Che số điện thoại, địa chỉ; cần được phép xem | Pancake | giai đoạn sau | Hùng; U2, M1 |
| US-19 | US-20 | Kiểm tra vi phạm của sale trong hội thoại | Chấn chỉnh kịp, giữ khách | Cần danh sách lỗi cụ thể; người xem lại trước khi kết luận. Phụ thuộc US-18 | Pancake | giai đoạn sau | Hùng |
| US-20 | mới | Đăng nhập bằng tài khoản riêng, có 2 vai (quản lý, marketer) | Mỗi người có ngưỡng riêng; quản lý đặt mặc định cho nhóm | Giai đoạn 1: mọi người thấy mọi TKQC (chốt 21/12). Mỗi TKQC có trường "người phụ trách" để sau này phân quyền. Chỉ quản lý thêm TKQC và gán người phụ trách (chốt 21/12) | 1 | phải có | Hùng chốt 21/12 |
| US-21 | mới | Mỗi marketer chỉ thấy TKQC được giao | Giữ số liệu đúng người, đúng phần | Làm sau khi giai đoạn 1 chạy tốt (Hùng, 21/12) | sau | để sau | Hùng |
| US-23 | mới | Xem phễu mua lại sau đơn | Biết bộ phận chăm sóc khách (Resale) làm tốt không | Cần Odoo. Resale chưa dùng Vimetric; có đăng nhập hay không, quyết khi làm giai đoạn Odoo (Hùng, 21/12) | Odoo | để sau | Hùng |

Bỏ: US-21 cũ (xem biểu đồ) vì là cách làm, nhu cầu thật đã nằm trong US-01 và US-06. US-22 cũ (so kỳ trước) đã gộp vào US-01.
