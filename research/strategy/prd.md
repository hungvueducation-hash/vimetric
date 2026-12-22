<!-- md-style -->
# PRD Vimetric: dashboard báo cáo và canh quảng cáo Facebook

> Bản nháp ngày 19/12, cập nhật 21/12: mở rộng thành dashboard báo cáo. Mã user story theo [mục lục user story](user-stories/README.md) (mức cần đã chốt 21/12; US-06 đã tách 06a đến 06d). Phạm vi và thứ tự làm cập nhật 21/12 sau khi bàn xong user story, chờ Hùng duyệt (chỗ "đề xuất"). MVP đến 31/12. Trang đề tài: [topic-brief.md](topic-brief.md).

## 1. Vấn đề và mục tiêu

Người chạy quảng cáo phải xem từng chiến dịch nhiều lần mỗi ngày để tắt kịp, và quảng cáo đã tắt có thể vẫn được ghi thêm đơn muộn.

**Mục tiêu:** mở một trang là thấy tiến độ kinh doanh (chỉ số theo ngày, tuần, tháng, so kỳ trước), biết quảng cáo nào cần tắt, quảng cáo đã tắt nào nên bật lại, và khách rơi nhiều nhất ở bước nào của phễu, trong dưới 5 phút.

## 2. Người dùng

| Vai trò | Cần gì | Trong MVP |
|---|---|---|
| Người chạy quảng cáo (marketer) | Biết việc phải làm ngay, kèm lý do; đổi ngưỡng riêng; chỉ thấy mục tiêu của mình | Người dùng chính |
| Quản lý | Xem số cả đội theo từng người, chiến dịch (hỏi 2 người 20/12); đặt ngưỡng mặc định cho nhóm; thêm TKQC và gán người phụ trách; đặt mục tiêu doanh số (sau MVP) | Có (chốt 21/12) |

Sale và Resale chưa dùng Vimetric; có đăng nhập hay không, quyết khi làm giai đoạn Odoo.

## 3. Quy tắc tính

> Mọi trạng thái do luật cố định quyết định.

- **%CPQC** = chi phí quảng cáo / doanh thu Facebook ghi nhận, tính từ lúc quảng cáo bắt đầu chạy.
- **Đơn trung bình** = tổng doanh thu / tổng đơn của tài khoản trong 30 ngày, chỉ tính quảng cáo có ghi doanh thu.
- Ngưỡng mặc định: %CPQC 50%, 3 ngày, tiêu từ 1.000.000 VND (ngưỡng chi tiêu, người dùng tự đặt; quảng cáo tiền khác VND quy đổi theo tỷ giá, thiếu tỷ giá thì "Thiếu dữ liệu"). Đặt được cho nhiều chỉ số, kể cả mốc "đủ dữ liệu" (US-05a). Ba lớp: hệ thống, rồi nhóm (quản lý đặt, US-05b), rồi cá nhân (marketer đổi lại cho riêng mình); lấy lớp cụ thể nhất đang có giá trị. Chỉ số ngoài %CPQC mặc định so với trung bình 30 ngày của chính tài khoản, chưa đủ dữ liệu thì không tô màu.
- Doanh thu, đơn là số ước tính từ Facebook, hiện nhãn "ước tính". 6 trên 8 người phỏng vấn nói số này không lệch nhiều so với đơn thật.

Xét theo thứ tự, gặp dòng đầu tiên đúng thì dừng:

| Điều kiện | Trạng thái |
|---|---|
| Có đơn nhưng không có doanh thu | Thiếu dữ liệu |
| Có doanh thu và %CPQC dưới 50% | Đạt |
| Đã chạy đủ 3 ngày và tiêu đủ ngưỡng chi tiêu (mặc định 1.000.000 VND) | Cần tắt |
| Còn lại | Đang test |

- Quảng cáo tiền khác VND mà chưa có tỷ giá: chưa đạt thì ghi "Thiếu dữ liệu", không đoán. (Hùng đổi 22/12: bỏ "đơn trung bình" vì dễ hiểu sai; thay bằng ngưỡng chi tiêu do người dùng đặt, mặc định 1.000.000 VND, quyết định quảng cáo đã qua giai đoạn test chưa)
- Quảng cáo mục tiêu tương tác hoặc tiếp cận: hiện số, không xét.
- **Nên bật lại:** quảng cáo đã tắt, lúc tắt chưa đạt, nay %CPQC xuống dưới 50%.
- **Nên tăng ngân sách (US-14):** %CPQC dưới 40%, đã đủ dữ liệu, có đơn. Chỉ báo, không gợi ý mức tăng.

**?Chưa xác nhận:** %CPQC đúng bằng 50% được xếp vào chưa đạt.

## 4. Phạm vi

Cập nhật 21/12 theo mức cần ở [mục lục user story](user-stories/README.md). Thứ tự làm và thứ tự cắt nằm ở [lộ trình](roadmap.md). Thêm US-24 đến US-33 ngày 21/12 (Hùng duyệt chia nhỏ US-26, US-27). Chỗ "(đề xuất)" chờ Hùng duyệt.

| Bắt buộc (phải có) | Nếu còn giờ (nên có, theo thứ tự làm) | Ngoài MVP |
|---|---|---|
| Tổng quan theo ngày, tuần, tháng (US-01a, UC-04) | Gợi ý nên tăng ngân sách (US-14) | Đặt mục tiêu, tỷ lệ hoàn thành, nhắc và cảnh báo bất thường (US-07, 08, 09) |
| Một bảng nhiều TKQC (US-02, UC-01) | Báo bị từ chối, sắp ngừng chạy (US-12) | Báo nội dung nhàm (US-13), nhật ký tắt bật (US-15) |
| Biết quảng cáo lỗ, cần tắt, đang test (US-04, UC-02) | Xem kết quả sau khi tắt, bật (US-16) | Trợ lý hỏi đáp (US-17), phân loại tin nhắn bằng AI |
| Ngưỡng ba lớp: hệ thống, nhóm, cá nhân (US-05a, 05b) | So kỳ trước (US-01b) | Hội thoại Pancake, kiểm tra sale (US-18, 19) |
| Báo nên bật lại (US-22, UC-03) | Xem bài quảng cáo, nếu API cho (US-10a) | Odoo, phễu mua lại (US-23) |
| Phễu và bước nghẽn (US-06a, 06b, UC-06) | Lọc, thêm bớt cột (US-03) | Phân quyền theo TKQC (US-21) |
| Đăng nhập 2 vai, ai cũng thấy mọi TKQC (US-20, UC-05) | Hook, hold của video (US-06c); tương tác bài (US-10b); kiểm tra bài vi phạm (US-11) | Tự tắt, bật quảng cáo |
| Biết số lấy lúc nào, lấy lỗi thì báo (US-25, UC-01) | Vì sao số khác Ads Manager (US-30); từ điển chỉ số (US-24) | |
| Nhiều loại tiền: ghi loại tiền, không cộng chéo, quy đổi về VND theo tỷ giá nhập tay (US-26, UC-01) | Chỉ xem phần của tôi (US-28); số theo từng người (US-29) | |
| Quản lý thêm TKQC, gán người phụ trách (US-27, UC-05) | Xuất file (US-31); diễn biến theo ngày (US-32); breakdown giờ, tuổi, giới tính, thiết bị (US-33) | |

## 5. Use case và tiêu chí nghiệm thu

| Mã | User story (rút gọn) | Mức cần | Use case |
|---|---|---|---|
| US-01a | Xem tổng quan theo ngày, tuần, tháng (số ước tính, có nhãn) | phải có | UC-04 |
| US-02 | Một bảng nhiều TKQC, đủ chiến dịch, nhóm, quảng cáo, creative | phải có | UC-01 |
| US-04 | Biết quảng cáo nào lỗ (%CPQC trên 50%) và cần tắt; chưa đủ dữ liệu thì "Đang test" | phải có | UC-02 |
| US-05a, 05b | Ngưỡng và mốc đủ dữ liệu tự đặt; quản lý đặt mặc định cho nhóm | phải có | UC-02, UC-05 |
| US-22 | Được báo khi quảng cáo đã tắt nên bật lại | phải có | UC-03 |
| US-06a, 06b | Xem phễu từng bước kèm tỷ lệ chuyển; biết bước nào nghẽn | phải có (Hùng duyệt 21/12) | UC-06 |
| US-20 | Đăng nhập tài khoản riêng, 2 vai; chỉ quản lý thêm TKQC | phải có | UC-05 |
| US-25 | Luôn thấy giờ lấy số gần nhất; lấy lỗi thì báo TKQC nào, từ lúc nào | phải có (đề xuất) | UC-01 |
| US-26 | Mỗi số tiền ghi loại tiền; không cộng chéo; TKQC khác VND quy đổi về VND theo tỷ giá quản lý nhập, nhãn "quy đổi" | phải có (đề xuất) | UC-01 |
| US-27 | Quản lý thêm TKQC, gán người phụ trách, ngừng theo dõi (số cũ vẫn giữ) | phải có | UC-05 |

Các story còn lại nằm ở [mục lục user story](user-stories/README.md), không nằm trong các use case này: "nên có" làm nếu còn giờ (US-01b, 03, 06c, 10, 11, 12, 14, 16, 24, 28 đến 33); ngoài MVP (US-07 đến 09, 13, 15, 17 đến 19, 21, 23).

### UC-01: Xem quảng cáo đang chạy

Mở trang, thấy một bảng gộp các tài khoản: tên, tài khoản, chi tiêu, đơn, doanh thu, %CPQC, tin nhắn, số ngày, trạng thái.

- Khớp Ads Manager ở cùng thời điểm, trên các ngày cũ hơn 3 ngày.
- Thiếu doanh thu hiện "chưa có", không hiện 0.
- Tiền VND, USD, baht không cộng chung (US-26). Trước 23/12: mỗi số ghi loại tiền, tổng chỉ cộng cùng loại (**đã làm 21/12:** cột "Tiền" ở mỗi dòng, dòng tổng tách theo từng loại tiền, tính lại theo các dòng đang lọc). Từ 24–26/12: quy đổi về VND theo tỷ giá quản lý nhập tay cho từng loại tiền (kèm ngày nhập), ghi nhãn "quy đổi", xem được số gốc. %CPQC không bị ảnh hưởng vì tính trong cùng một TKQC.
- Luôn hiện giờ lấy số gần nhất; lấy lỗi thì báo TKQC nào lỗi, từ lúc nào, không lặng lẽ dùng số cũ (US-25). **Đã làm 21/12:**
  - Giờ hiện ra là lần lấy cũ nhất trong các TKQC đang xem, tô màu cảnh báo khi có vấn đề.
  - Lấy lỗi: báo tên TKQC, nội dung lỗi, lỗi từ lúc nào (tính từ lần lỗi đầu của chuỗi lỗi liên tiếp), và số đang hiện là của lúc nào.
  - Không có lỗi ghi lại nhưng quá 3 giờ chưa lấy được số (bộ hẹn giờ không chạy, máy tắt), hoặc chưa lấy lần nào: báo "số chưa được cập nhật" (mốc 3 giờ là đề xuất, vì lấy số mỗi giờ).
  - TKQC đã ngừng theo dõi thì không báo.
- Mở ở cấp chiến dịch; bấm vào mới mở nhóm quảng cáo, quảng cáo, creative. Quy mô: marketer xem khoảng 5 TKQC, quản lý khoảng 20, mỗi TKQC vài trăm quảng cáo (Hùng, 21/12). Mốc tải (đề xuất): cấp chiến dịch dưới 5 giây.

### UC-04: Báo cáo theo kỳ và so kỳ trước

Chọn ngày, tuần hoặc tháng, thấy chi tiêu, đơn, doanh thu, %CPQC, mess, giá mess, trung bình đơn, giá mỗi đơn (US-01a). Doanh thu và đơn là số ước tính, có nhãn. Biểu đồ không còn là yêu cầu riêng (là cách làm, không phải nhu cầu); phễu nằm ở UC-06.

- Mỗi chỉ số khớp Ads Manager ở cùng khoảng ngày, trên các ngày cũ hơn 3 ngày.
- So kỳ trước (US-01b, nên có): ngày so hôm qua, tuần so tuần liền trước, tháng so tháng liền trước; tháng chưa hết thì so cùng số ngày đầu tháng trước (ví dụ ngày 10 so 10 ngày đầu tháng trước). Không làm cùng kỳ năm trước ở giai đoạn 1. Tăng giảm hiện theo phần trăm, chỉ số càng thấp càng tốt (%CPQC, giá) tô ngược màu.
- Kỳ trước chưa có số thì hiện "chưa có", không hiện 0.
- Lấy được nội dung creative qua API: đã thử 21/12, được (tiêu đề, nội dung, ảnh đại diện); đường dẫn đích chỉ có ở một phần quảng cáo.

### UC-02: Cần tắt

Lọc quảng cáo "Cần tắt", mỗi dòng có lý do bằng số. Người dùng tự tắt trên Facebook; app tự nhận ra quảng cáo đã tắt từ trạng thái Facebook (US-16), chưa có chỗ ghi lý do (US-15, để sau). Quảng cáo chưa đủ dữ liệu hiện "Đang test", không hiện "Cần tắt". Ngưỡng và mốc đủ dữ liệu đổi được (US-05a).

Tình huống kiểm thử, ngưỡng chi tiêu 1 triệu (số giả):

| Số ngày | Tiêu | Đơn | Doanh thu | Kết quả đúng |
|---|---|---|---|---|
| 5 | 2,5 triệu | 1 | 1 triệu | Cần tắt |
| 2 | 2,5 triệu | 0 | 0 | Đang test |
| 5 | 0,8 triệu | 0 | 0 | Đang test |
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
- Chỉ quản lý thêm TKQC, gán người phụ trách và ngừng theo dõi (US-27). Ngừng theo dõi thì không lấy số nữa, số đã lưu vẫn giữ. Trước 23/12 mới có cột người phụ trách, thêm TKQC vẫn bằng lệnh; màn hình cho quản lý làm 24–26/12. **Đã làm 21/12:** cột người phụ trách trong database, lệnh `npm run user -- assign-account`, cột "Người phụ trách" ở cấp Tài khoản.
- Quản lý đặt ngưỡng mặc định cho nhóm; marketer đổi lại cho riêng mình, không ảnh hưởng người khác.
- Đăng nhập sai thì không xem được số liệu. **Đã làm 21/12:**
  - Chưa đăng nhập thì mọi đường dẫn dữ liệu (`/api`) bị chặn; chỉ trang đăng nhập tải được.
  - Sai email hay sai mật khẩu đều cho cùng một thông báo, không lộ cái nào sai.
  - Sai 10 lần cho cùng một email thì khoá 15 phút, kể cả khi sau đó nhập đúng.
  - Phiên đăng nhập hết hạn sau 7 ngày không dùng; mỗi lần dùng thì gia hạn. Đăng xuất thì phiên huỷ ngay.
  - Mật khẩu tối thiểu 8 ký tự, lưu dạng băm, không lưu mật khẩu thô.
- Quản lý đầu tiên là Hùng, tạo khi cài đặt bằng lệnh `npm run user -- create-manager <email>` (**đã làm 21/12**). Không có tự đăng ký. Quên mật khẩu: quản lý đặt lại; quản lý duy nhất quên thì dùng lệnh `npm run user -- reset-password <email>`, và mọi phiên đăng nhập cũ của người đó bị huỷ (**đã làm 21/12**).
- **Chưa làm:** màn hình để quản lý tạo tài khoản marketer và đặt lại mật khẩu cho họ (đi cùng US-27, 24–26/12). Hiện mọi tài khoản tạo bằng dòng lệnh.
- Marketer không vào được chức năng của quản lý (thêm TKQC, gán người phụ trách, đặt ngưỡng nhóm). **Chưa kiểm tra được:** các chức năng đó chưa có trong app, nên khi làm chúng phải chặn theo vai và có test.
- Chưa mở ra ngoài máy: server vẫn chỉ nghe localhost cho đến khi có HTTPS (xem `docs/architecture.md`, mục Đăng nhập).

### UC-06: Phễu và bước nghẽn

Chọn một chiến dịch, thấy phễu: hiển thị, bấm, xem tin nhắn đầu tiên của page, bắt đầu nhắn tin, khách trả lời lần 2, đơn. Mỗi bước có số và tỷ lệ chuyển từ bước trước (US-06a).

- Bước chưa có số hiện "chưa có dữ liệu", không hiện 0.
- Bước có tỷ lệ kém hơn ngưỡng thì tô đỏ, ghi thuộc marketing hay sale theo điểm cắt (US-06b). Điểm cắt mặc định là "khách trả lời lần 2"; công ty đổi được thành "bắt đầu nhắn tin" (đặt theo ba lớp của US-05b).
- Đã thử API (21/12): có số xem tin nhắn đầu tiên, bắt đầu nhắn tin, trả lời lần 2 và lần 3; không thấy lần 5.
- Phần sale chính xác (đơn thật, thời gian phản hồi, chất lượng tin nhắn) cần Odoo, Pancake: giai đoạn sau.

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
5. Đã thử API 21/12: có số xem tin nhắn đầu tiên, trả lời lần 2, trạng thái và lý do bị từ chối, creative của bài ẩn. Không đọc được nội dung bình luận và nguồn video (thiếu quyền đọc trang, mã lỗi 10). Còn mở: có xin thêm quyền đọc trang không?
