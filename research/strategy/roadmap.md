# Lộ trình (roadmap) 2 tuần: 18/12 – 31/12/2026

**Đích ngày 31/12:** người dùng thật mở một trang web, xem được báo cáo kinh doanh (theo ngày, tuần, tháng, so kỳ trước), thấy quảng cáo nào cần tắt và quảng cáo đã tắt nào nên bật lại.

> Cập nhật 21/12: thêm phần báo cáo vào đích. Thứ tự sau Facebook không đổi: Odoo, rồi Pancake.
>
> Cập nhật 21/12 (sau khi chốt user story): thêm đăng nhập 2 vai, ngưỡng đặt riêng theo nhóm, báo nên bật lại và xem bài quảng cáo vào phạm vi; so "kỳ trước" thay cho "cùng kỳ".
>
> Cập nhật 21/12 (sau khi bàn xong user story): thêm phễu và bước nghẽn (US-06a, 06b), ngưỡng ba lớp; bỏ biểu đồ riêng; sắp lại thứ tự làm và thứ tự cắt theo mức cần và phụ thuộc. Chờ Hùng duyệt.
>
> Cập nhật 21/12 (thêm US-24 đến US-33, Hùng duyệt phương án chia nhỏ US-26, US-27): US-25 làm trước 23/12; US-26 và US-27 chia hai phần, phần nhỏ trước 23/12, phần còn lại 24–26/12; xếp lại thứ tự làm và thứ tự cắt.

> Cập nhật 22/12: thêm US-36 (màn hình thiết lập, nền cho ngưỡng và tỷ giá), làm trước US-26 phần 2, US-05b, US-05a và US-04, để các story đó chỉ còn phần dùng giá trị (Hùng đề xuất).

**Giả định:** một người làm, có AI hỗ trợ code, làm cả cuối tuần, khoảng 6 giờ mỗi ngày. Ít giờ hơn thì cắt tiếp phạm vi.

## Các mốc

| Ngày | Việc | Cổng qua mốc |
|---|---|---|
| 18/12 – 20/12 | Trang đề tài, lấy được dữ liệu, phỏng vấn | Đã đạt: dữ liệu qua API, 6 người trả lời |
| 21/12 – 23/12 | Khung dự án, lấy số về database, lưu số định kỳ, đăng nhập 2 vai, **thử đưa lên Hostinger** (trang đăng nhập, một bảng số, cron lấy số); giờ lấy số gần nhất và báo TKQC lỗi (US-25); cột người phụ trách trong database (US-27, phần 1; thêm TKQC vẫn bằng lệnh); mỗi số tiền ghi loại tiền, tổng không cộng chéo (US-26, phần 1) | Số khớp Ads Manager trên các ngày cũ hơn 3 ngày; chạy được trên Hostinger, cron lấy số hoạt động |
| 24/12 – 26/12 | Bảng nhiều TKQC (US-02), tổng quan ngày, tuần, tháng (US-01a), cần tắt, đang test, thiếu dữ liệu (US-04), ngưỡng ba lớp (US-05a, 05b); màn hình quản lý thêm TKQC và gán người phụ trách (US-27, phần 2); quy đổi về VND, tỷ giá quản lý nhập tay, nhãn "quy đổi" (US-26, phần 2) | Số khớp Ads Manager; đúng các tình huống viết trước |
| 27/12 – 29/12 | Theo dõi quảng cáo đã tắt, báo nên bật lại (US-22), phễu và bước nghẽn (US-06a, 06b; các bước phụ thuộc API). Việc "nên có" làm xen vào nếu còn giờ, theo thứ tự bên dưới | Phát hiện được trường hợp đơn đến muộn cài sẵn |
| 30/12 | Người dùng dùng thử, sửa lỗi | Không còn lỗi số liệu |
| 31/12 | Demo và báo cáo | |

Số phải được lưu định kỳ từ 23/12, muộn hơn thì không còn thời gian để thấy đơn đến muộn.

**Thứ tự làm việc "nên có"** (nếu còn giờ, đề xuất): US-30 vì sao khác Ads Manager, US-24 từ điển chỉ số (hai việc này chủ yếu là chữ, giúp tin số), US-28 chỉ của tôi (sau US-27), US-14 nên tăng ngân sách, US-12 bị từ chối, US-16 kết quả sau khi tắt, US-01b so kỳ trước, US-29 số theo từng người (sau US-27), US-31 xuất file, US-32 diễn biến theo ngày, US-10a xem bài, US-03 lọc và thêm bớt cột, US-06c hook và hold, US-10b tương tác bài, US-33 breakdown (cần lấy thêm dữ liệu, chưa chọn cách), US-11 kiểm tra bài vi phạm (cần US-10a và danh sách loại vi phạm).

**Thứ tự cắt khi thiếu giờ** (cắt từ trên xuống, đề xuất): US-11, US-33, US-10b, US-06c, US-10a, US-03, US-32, US-31, US-29, US-01b, US-16, US-12, US-14, US-28, US-30, US-24; sau đó phần quy đổi tiền của US-26 (chỉ hiện theo loại tiền gốc); sau đó bước tô đỏ nghẽn (US-06b, giữ số tỷ lệ chuyển); sau đó ngưỡng cá nhân (US-05a, chỉ còn ngưỡng cho cả nhóm). Không cắt: số khớp Ads Manager, bảng nhiều TKQC, cần tắt, nên bật lại, đăng nhập, không cộng chéo các loại tiền, giờ lấy số gần nhất (US-25).

**Lưu ý về US-16 (đề xuất, chưa chốt):** tiêu chí hoàn thành 31/12 có "ít nhất 1 đề xuất được làm theo và đo lại", mà "đo lại" chính là US-16 (kết quả sau khi tắt hoặc bật lại). Vì vậy US-16 nên được giữ lại khi thiếu giờ: chuyển nó xuống cuối danh sách cắt, cắt các việc "nên có" khác trước. Bản tối thiểu của US-16 chỉ cần ghi mốc "đã tắt" cùng số lúc đó và so với số hiện tại cho một quảng cáo, chưa cần theo dõi đủ 7 ngày. Thứ tự cắt ở trên chưa đổi; chờ Hùng quyết.

**Cách làm:** Hùng làm cùng Claude, nên 6 giờ mỗi ngày là giả định, chưa có số đo tốc độ thật. Đo lại sau 23/12 và chỉnh phạm vi 24–29/12. Mốc 24–26/12 đang đầy (thêm phần 2 của US-26, US-27), nên đây là chỗ cắt trước nếu chậm.

## Làm và không làm

| Làm | Không làm trong 2 tuần |
|---|---|
| Dashboard báo cáo, phễu và bước nghẽn, đánh dấu cần tắt, báo nên bật lại | Phân loại tin nhắn bằng AI, phân tích nguyên nhân |
| Số Facebook: quảng cáo, tin nhắn, đơn, doanh thu | Pancake, Odoo |
| Luật cố định, ngưỡng ba lớp (hệ thống, nhóm, cá nhân) | Agent, mục tiêu doanh số, nhắc việc |
| Đưa lên Hostinger của Hùng; đăng nhập 2 vai, ai cũng thấy mọi TKQC; vài người dùng thử | Phân quyền theo TKQC, tự sửa quảng cáo |
| Xem 2 đối thủ và quy tắc tự động của Facebook | Nghiên cứu thị trường |

## Sau 31/12 (nếu được làm tiếp)

Odoo (đơn thật, phễu mua lại), Pancake (hội thoại, kiểm tra sale), mục tiêu và nhắc việc, trợ lý hỏi đáp, kiểm tra chính sách bài viết, phân loại tin nhắn bằng AI, thông báo, bảo mật và triển khai.

**Gợi ý kỹ thuật khi bắt đầu Odoo, Pancake (đề xuất, chưa chốt, có thể đổi):** hiện `sync.ts` gọi thẳng `FacebookClient`. Trước khi viết connector đầu tiên của nguồn mới, nên tách một giao diện chung (kiểu Adapter): mỗi nguồn là một connector trả về cùng dạng dữ liệu (`Metrics`, `AccountData`), phần còn lại của app không cần biết số đến từ đâu. Chưa làm bây giờ; xem lại khi tới giai đoạn này.

**Gợi ý khi lấy số từ Shopee (giai đoạn sau, đề xuất, chưa chốt, có thể đổi):** Shopee có Open Platform (API v2) cho người bán và đơn vị làm phần mềm (đọc tài liệu chính thức ngày 21/12/2026). Điều kiện chính, cần kiểm lại trước khi làm vì Shopee có thể đổi:
- Việt Nam chỉ cho người bán là Preferred Seller hoặc Mall Seller dùng. Shop thường chưa đủ. Chưa biết shop cần dùng có đạt không.
- Người bán tự làm (Individual Seller hoặc Registered Business Seller, app loại Seller In-house System) chỉ lấy được dữ liệu của **shop mình**. Phục vụ nhiều shop khác phải là doanh nghiệp có đăng ký (Third-party Partner Platform), có sản phẩm chạy thật qua HTTPS, và với Việt Nam phải nộp báo cáo kiểm thử xâm nhập.
- Quy trình: đăng ký tài khoản, tạo app (có khoá thử trong môi trường sandbox), nộp Go Live (duyệt khoảng 24 giờ), từng shop ủy quyền cho app, rồi gọi API ký bằng HMAC-SHA256.
- Tên, số điện thoại, địa chỉ người mua bị che mặc định; chỉ cần số đơn và doanh thu thì có thể không phải xin quyền xem.
- Việc làm mới khoá truy cập (access token) dùng POST; các lệnh lấy dữ liệu vẫn chỉ đọc. Cần ghi rõ ngoại lệ này khi làm.
- Nếu shop không đạt điều kiện: phương án dự phòng là nhập tay hoặc xuất file đơn hàng từ Seller Centre.
