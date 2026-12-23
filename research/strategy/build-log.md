<!-- md-style -->
# Nhật ký xây dựng và vấn đề còn mở

> Hiện có bảng số liệu, nhãn Verdict, phễu và Settings. **Không can thiệp quảng cáo**; chưa có cảnh báo chủ động (US-09, US-22).

## Đã chốt

| Ngày | Quyết định |
|---|---|
| 19/12 | Không phỏng vấn thêm, chốt đề tài |
| 19/12 | Node.js (TypeScript), React, Ant Design, SQLite đặt ngoài thư mục app, cron mỗi giờ, không Docker |
| 19/12 | Chỉ đọc Facebook, không tạo, sửa, tắt hay bật quảng cáo |
| 20/12 | Database đủ 3 cấp (chiến dịch, nhóm, quảng cáo), số liệu chỉ lưu ở cấp quảng cáo, theo ngày |
| 20/12 | Làm bảng Ads Manager chỉ từ Facebook trước; Odoo, Pancake để sau |
| 20/12 | Repo `vimetric` là repo nộp, gồm code và nghiên cứu đã ẩn danh. Mỗi tài liệu chỉ có một bản, ở `research/`; phần riêng tư để ở repo khác |
| 20/12 | **Trước mắt chỉ dữ liệu thô**, cảnh báo làm sau khi Hùng yêu cầu |
| 21/12 | Mở rộng đề tài thành dashboard báo cáo kinh doanh; cảnh báo vẫn là điểm khác biệt. Thứ tự sau Facebook không đổi: Odoo, Pancake |
| 21/12 | Đưa app lên Hostinger của Hùng; anh Đạo đồng ý Hùng tự triển khai. Đã kiểm tra hPanel: có cron kiểu Node.js (Node 22), chọn được mỗi giờ; chưa chạy thử thành công; giới hạn chặt nhất là số tiến trình (đỉnh 120/120 trong 24 giờ, lúc kiểm tra 0/120) |
| 21/12 | Hạ yêu cầu Node từ `>=24` xuống `>=22.18` vì Hostinger chỉ có Node 22. Đã thử Node 22.24.0: chạy thẳng file `.ts`, SQLite mở được, 17/17 test đạt |
| 21/12 | Đăng nhập (US-20): 2 vai, mật khẩu băm scrypt, phiên hết hạn sau 7 ngày không dùng, khoá 15 phút sau 10 lần sai cùng một email. Quản lý đầu tiên tạo bằng dòng lệnh. Server vẫn chỉ nghe localhost cho đến khi có HTTPS |
| 21/12 | Cảnh báo số cũ (US-25): mốc "quá cũ" là 3 giờ (đề xuất); "lỗi từ lúc nào" tính từ lần lỗi đầu của chuỗi lỗi liên tiếp |
| 21/12 | Tiền tệ (US-26 phần 1): dòng tổng tách theo từng loại tiền, tính lại từ các dòng đang lọc. Quy đổi về VND để phần 2 |
| 21/12 | Người phụ trách (US-27 phần 1): cột trong database, gán bằng dòng lệnh; màn hình quản lý để phần 2 |
| 21/12 | Nhiều TKQC (US-02): ô chọn nhiều TKQC, để trống là tất cả; cấp creative chưa có vì chưa lấy dữ liệu |
| 21/12 | Tổng quan (US-01a): tuần tính từ thứ Hai đến Chủ nhật (đề xuất); doanh số, đơn, giá/đơn, TB đơn ghi nhãn "ước tính" |
| 23/12 | US-22 "Nên bật lại": "đã tắt" tính theo trạng thái PAUSED, ADSET_PAUSED, CAMPAIGN_PAUSED (chưa có lựa chọn cấp, chờ US-16); số lúc tắt là lúc app thấy tắt (ảnh chụp đầu tiên của đợt tắt); chỉ báo trong 7 ngày; nhãn xếp ngay sau "Turn off" |

Chưa chốt: bản Node 22 cụ thể trên Hostinger, cron chạy thật chưa, thư mục đặt database, HTTPS, triển khai lại có mất database không. Máy cá nhân đã chạy Task Scheduler (xem "Còn thiếu").

## 20/12/2026: bản Ads Manager đầu tiên

Đã có: lấy số theo ngày, 4 cấp xem, chạy ở `http://localhost:3132`.

Đã đo trên 1 tài khoản (VND):

- Cộng số theo ngày khớp số từ lúc chạy của Facebook trên 71 quảng cáo, chỉ lệch 2 đồng doanh thu.
- Một lần lấy thường ngày: 5 lượt gọi, hạn ngạch cao nhất 9%.

### Sửa sau khi review (20/12)

- Đã sửa lỗ hổng số khi máy tắt: khoảng ngày cần lấy tính lùi từ lần lấy thành công gần nhất.
- Đã sửa việc lấy nhầm tài khoản: danh sách theo dõi nằm trong database (`tracked_accounts`), lỗi của từng tài khoản hiện trên giao diện.
- Ảnh chụp chỉ thêm khi số hoặc trạng thái đổi, để không phình database khi có nhiều tài khoản.
- ⬜ Khi vượt khoảng 20 tài khoản: hàng đợi chạy song song và chia mức tần suất lấy.
- ⬜ Chưa thử: quảng cáo bị xoá trên Facebook có làm lỗi lần lấy không.

### Múi giờ (chốt 20/12)

- Dùng ngày theo múi giờ của tài khoản quảng cáo, khớp Ads Manager. Giao diện ghi rõ khi lệch giờ Việt Nam.
- Xem theo ngày Việt Nam để làm sau, khi cần phân tích. Không tính được từ số theo ngày đã lưu, phải lấy thêm số theo giờ.

### Tiền tệ (chốt hướng 20/12)

- Hùng kiểm tra danh sách: lệch nhiều do nhiều đơn bị quy đổi tiền tệ sai. Vấn đề nằm ở doanh thu (và %CPQC tính từ nó).
- Doanh thu Facebook tạm thời chỉ để tham khảo. Muốn chính xác phải kết nối CRM (ví dụ Odoo), làm sau.
- ⬜ Khi nối CRM: cần kiểm tra đơn trong CRM có gắn được về đúng quảng cáo không.
- ⬜ Khi làm cảnh báo mà chưa có CRM: quyết định xử lý tài khoản có doanh thu sai hoặc thiếu.

## 22/12/2026: bộ lọc thời gian chung

- cả ứng dụng dùng một bộ lọc thời gian chung kiểu Ads Manager (chọn nhanh, mặc định hôm nay); bỏ bộ chọn ngày/tuần/tháng riêng của thẻ tổng quan. "N ngày qua" tính đến hết hôm qua như Facebook. Tuần từ thứ Hai đến Chủ nhật (đề xuất).
- TKQC, chiến dịch, nhóm, quảng cáo không chi tiêu trong kỳ thì không hiện (Hùng chốt).
- Tên cấp và tên cột trên giao diện dùng tiếng Anh (Ad Account, Campaign, Ad Set, Ad, Spend, ...), gom ở `web/src/labels.ts`; dịch sang tiếng Việt sau (Hùng chốt 22/12).
- Bảng kéo giãn được chiều cao (tay kéo góc dưới phải, `web/src/ResizableBox.tsx`); mặc định vừa phần màn hình còn lại, chiều cao đã kéo lưu trong trình duyệt (`localStorage`).
- US-26 phần 2: từ hai loại tiền trở lên mà đủ tỷ giá thì thêm tổng quy đổi VND ở đầu (kèm tổng gốc); thiếu tỷ giá thì không đoán, chỉ cảnh báo. Xếp hạng theo chi phí quy đổi.
- US-36: thiết lập ba lớp (hệ thống → nhóm → cá nhân) làm nền trước ngưỡng và tỷ giá; `PUT /api/settings` là đường ghi đầu tiên của app. Khoá mới chỉ cần khai báo trong `src/settings.ts`.
- US-05b (22/12): thêm khoá `funnel.cutPoint` (chỉ nhóm, ô chọn) và `thresholdsFor`/`cutPointFor` để US-04, US-05a, US-06b dùng.
- US-05a và US-04 (22/12): nhãn cấp quảng cáo dùng ngưỡng của người xem; xét trên toàn bộ số đã lấy (không theo khoảng ngày), nên nhãn không đổi khi đổi bộ lọc ngày.
- Tên cột (22/12, Hùng yêu cầu): tiêu đề cột theo đúng trường Facebook Marketing API (`spend`, `actions.omni_purchase`, `action_values.omni_purchase`, `cost_per_action_type.…`, `ctr`, `cpm`, `effective_status`, `account_currency`); cột tự tính ghi công thức bằng các trường đó; Verdict, Owner, Ads là cột riêng của Vimetric nên giữ tên. Cần dịch sang tiếng Việt sau thì chỉ nhãn hiển thị đổi, không đổi tên trường. Nguồn: `web/src/labels.ts` (`L.metric`).
- Overview (22/12): một thẻ VND duy nhất, bỏ thẻ theo loại tiền; thiếu tỷ giá thì cảnh báo thay vì thẻ.
- Bảng (22/12): dòng tổng cuối bảng chỉ còn một dòng VND; các dòng trong bảng mặc định quy đổi VND (`toVnd`), cột `account_currency` giữ loại tiền gốc. Chưa có công tắc xem số gốc.
- Đủ trường Facebook (22/12, Hùng yêu cầu trước khi làm US-06): lưu thêm `daily.extra` (JSON, tên khoá theo trường Facebook) cho mọi số cộng được; tên cột theo trường Facebook; nút Columns để bật/tắt. Không lưu reach, frequency, unique_*, xếp hạng vì không cộng được qua nhiều ngày. Phải lấy lại dữ liệu (`npm run sync -- --days=90`) để các ngày cũ có số mới; lấy lại xong không còn ngày nào thiếu `extra`. Database cũ tự thêm cột. Bản sao lưu trước khi lấy lại ở thư mục tạm.
- Phễu US-06a (22/12): bước "bắt đầu nhắn tin" lấy `total_messaging_connection` (cùng cột Messages); phễu là panel phía trên bảng, tính ở trình duyệt từ `extra` của các dòng đã tick (không tick thì mọi dòng lọc), không đổi backend. Bước thiếu số hiện "No data"; % so với bước gần nhất phía trên có số.
- Phễu US-06b (22/12, Hùng chốt): ngưỡng từng bước là số cố định lấy từ phân vị 25 của dữ liệu thật (0,5 / 35 / 25 / 35 %), lưu thành thiết lập `funnel.minRate.*` (3 lớp như US-05a); chỉ tô đỏ khi bước liền trước đủ lượng (hằng số `MIN_VOLUME` trong code). Nhãn marketing/sale theo `funnel.cutPoint`. Hệ thống tự đề xuất ngưỡng tách thành US-38.
- Đề xuất ngưỡng US-38 (22/12): tính lúc mở Settings (không lưu), phân vị 25 của tỷ lệ từng quảng cáo trong 30 ngày gần nhất, cả nhóm, tối thiểu 30 quảng cáo đủ lượng; người dùng bấm mới ghi. Chọn các mặc định này khi làm vì Hùng chưa trả lời 4 câu hỏi mở của story.
- Ô tìm kiếm và lọc US-37 (22/12): lọc ở trình duyệt trên số đã tải (không đổi API). Bộ lọc là danh sách AND, lưu trong URL (`?filter=`, JSON) nên tải lại, gửi link và đổi tab cấp đều giữ nguyên, như Facebook. Chỉ số có 4 toán tử (lớn hơn, nhỏ hơn, trong khoảng, ngoài khoảng); trạng thái và Verdict có là / không phải là. Lọc theo giá trị đã quy đổi VND như bảng đang hiện. Chỉ số chọn được cấp (Hùng yêu cầu 22/12, như Facebook): cấp cao hơn tab thì dòng khớp khi tổ tiên khớp, cấp thấp hơn thì khi có ít nhất một dòng con khớp; app tải thêm báo cáo của cấp đó (mỗi cấp một lần gọi API báo cáo). Bấm chip để sửa. Tên cũng chọn được cấp như Facebook (bốn dòng gợi ý: Ad Account, Campaign, Ad Set, Ad), cùng cách khớp tổ tiên / dòng con. Chưa làm: ID theo cấp. Verdict chỉ có ở cấp Ad nên ở tab khác "là X" ra rỗng.
- Tick dòng ở thẻ trên để lọc các thẻ dưới: US-35; sau này thêm thẻ Creative (nhiều–nhiều với Ad).
- ô "So sánh" của bộ lọc tách thành US-34, chưa làm; ảnh mẫu Facebook lưu ở `user-stories/img/`.

## Vấn đề, để giải quyết cùng nhau

| # | Vấn đề | Chi tiết | Khi nào cần |
|---|---|---|---|
| 1 | Nhãn Verdict xét theo toàn bộ số từ lúc chạy, không theo khoảng ngày đang lọc | Thử ngày 20/12: cả 7/7 quảng cáo đang bật vượt 50% nếu tính từ lúc chạy, dù có cái đạt 47% trong tháng 12 | Khi làm cảnh báo (US-09) |
| 2 | Server chỉ nghe ở 127.0.0.1 và chặn mọi Host khác, nên chưa chạy được trên Hostinger (chờ HTTPS) | App chỉ mở được trên máy Hùng | Trước khi đưa người khác dùng |

## Còn thiếu

- ✅ Lấy số định kỳ trên máy cá nhân (20/12): Task Scheduler, mỗi giờ 7 ngày và 02:30 lấy 30 ngày, nhật ký ở `data/sync.log`. Chỉ chạy khi máy bật và đã đăng nhập. Cron trên hosting chưa làm.
- ✅ Đối chiếu tay với Ads Manager (Hùng, 20/12): tài khoản mẫu, số chính xác. Lỗi quy đổi tiền tệ ở một số tài khoản khác vẫn còn.
- ⬜ Ghi "đã tắt hay bỏ qua" cho từng quảng cáo.
- ⬜ Ảnh quảng cáo, tần suất, tiếp cận.
- ⬜ Triển khai thử và kiểm tra file database không bị mất.

## Giới hạn đã biết

- Đã thử TKQC USD (3 tài khoản, 22/12); chưa có tỷ giá thật trong database thật.
- Ngày tính theo múi giờ tài khoản (US/Arizona), lệch 14 giờ so với giờ Việt Nam.
- Trạng thái chiến dịch ghi "Bật" kể cả khi mọi quảng cáo con đã tắt, vì đó là trạng thái riêng của chiến dịch.
- Quảng cáo đã tắt và không chi tiêu trong 30 ngày trước lần lấy đầu thì không được theo dõi.
- Gói JavaScript hơn 1 MB, chấp nhận ở bản đầu.
