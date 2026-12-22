# Ô tìm kiếm và lọc của Facebook Ads Manager

Quan sát ngày 22/12/2026 trên Ads Manager (tab Nhóm quảng cáo, tài khoản của Hùng), chỉ xem, không áp dụng bộ lọc nào. Giao diện tiếng Việt.

## Ô tìm kiếm

Một ô nhập duy nhất, chữ mờ "Tìm kiếm để lọc theo: tên, ID hoặc số liệu". Bấm vào (chưa gõ) hiện danh sách thả xuống có cuộn, chia nhóm:

1. **Phổ biến** (mỗi dòng là bộ lọc làm sẵn, một cú bấm là áp dụng): "Lượt hiển thị (Nhóm quảng cáo) > 0"; "Trạng thái phân phối nhóm quảng cáo là Đang hoạt động"; "Mục tiêu là Doanh số".
2. **Chỉ lọc các hàng đã chọn** (chữ xám, là đầu mục nhóm): Tên, ID, Mục tiêu, Phân phối, Cách thiết lập chiến dịch, Mục tiêu về hiệu quả, rồi "Xem thêm" mở ra: Đã thay đổi mới đây, Vị trí chuyển đổi, Danh mục, Vị trí quảng cáo, Trạng thái giai đoạn máy học, Hạng mục quảng cáo đặc biệt, Tên thử nghiệm, Thẻ chiến dịch, và "Đối tượng" (có mũi tên, mở cấp con). Bấm "Ẩn bớt" để thu lại.
3. **Số liệu**: Hiệu quả, Lượt tương tác, Lượt chuyển đổi (mỗi mục có mũi tên `>` mở danh sách chỉ số con).

## Khi gõ chữ

- Danh sách đổi thành "Tìm kiếm gợi ý": ba dòng cố định "Tên chiến dịch chứa tất cả <chữ>", "Tên nhóm quảng cáo chứa tất cả <chữ>", "Tên quảng cáo chứa tất cả <chữ>". Phần chữ gõ được tô xanh.
- Dưới đó là các mục khớp theo tên thật (vd. gõ "Philippines" ra từng nhóm quảng cáo kèm nhãn cấp "Nhóm quảng cáo"), hoặc nhóm **"Bộ lọc"** gồm các chỉ số khớp tên (gõ "Chi tiêu" ra 16 chỉ số; gõ "Lượt hiển thị" ra "Lượt hiển thị", "Lượt hiển thị tự động làm mới", các tỷ lệ video...). Cuối danh sách có "Đã tìm thấy N kết quả".
- Có nút X ở cuối ô để xoá chữ.

## Khi chọn một chỉ số (vd. Lượt hiển thị)

Mở khung nhỏ (popover) có tiêu đề là tên đầy đủ của chỉ số, một hàng ba ô: **[cấp + tên chỉ số ▾] [toán tử ▾ "lớn hơn"] [ô số, mặc định 0]**, dòng cảnh báo vàng "0 nhóm quảng cáo kết quả" (đếm trước số hàng khớp), nút **Hủy** và **Áp dụng** (xanh). Phím Esc đóng cả khung. Chưa mở được trình chọn giá trị của bộ lọc dạng danh mục (vd. trạng thái phân phối) do thao tác tự động không ổn định ở khung này.

## Bổ sung từ ảnh Hùng gửi (22/12)

- **Chip:** mỗi bộ lọc đã áp dụng là một chip nằm **trong khung của ô tìm kiếm**, xếp từng dòng phía trên chữ mờ; mỗi chip có dấu X để gỡ riêng, và nút chữ **"Xóa"** ở bên phải để gỡ tất cả. Dạng chữ của chip: `<chỉ số> (<cấp>) <toán tử> <giá trị>`, giá trị in đậm, ví dụ "Lượt hiển thị (Nhóm quảng cáo) > **0**" và "Chi phí trên mỗi kết quả (Nhóm quảng cáo) trong khoảng **₫ 10000.00 - ₫ 200000.00**".
- **Toán tử** của chỉ số có ít nhất "lớn hơn" và "trong khoảng" (khoảng thì hai ô giá trị từ-đến). Ô giá trị của chỉ số tiền có ký hiệu **₫** và hậu tố **VND**.
- **Chọn cấp cho chỉ số:** ô đầu của khung là danh sách chọn một (nút tròn) ba cấp: "Chiến dịch <chỉ số>", "Nhóm quảng cáo <chỉ số>", "Quảng cáo <chỉ số>". Nghĩa là một bộ lọc số liệu có thể lọc theo số của cấp khác với tab đang xem.
- Khung có tiêu đề là tên chỉ số (vd. "Số tiền đã chi tiêu"), hai nút Hủy và Áp dụng.
- Chưa biết: danh sách đầy đủ các toán tử khác.

## Nghiên cứu lại ngày 22/12 (AdsPower `k1enadin`, tab Nhóm quảng cáo, chỉ xem)

Mới bổ sung các mục TODO (1) đến (3), (4); mục (5) một phần. Mục (6), (7) **chưa kiểm tra** (xem cuối).

1. **Toán tử của chỉ số** (đã mở thật): **lớn hơn, nhỏ hơn, trong khoảng, ngoài khoảng**. Không có "bằng". Khung chỉ số còn có ô cấp (Chiến dịch / Nhóm quảng cáo / Quảng cáo), ô đơn vị tiền "Đơn vị tiền tệ đã nhập" (₫ / VND) và dòng đếm "N nhóm quảng cáo kết quả".
2. **Bộ lọc dạng danh mục** (thử với "Mục tiêu"): khung gồm **[tên] [toán tử: là | không phải là] [Chọn giá trị...]**, nút Hủy, Áp dụng, có mũi tên quay lại. Bấm ô giá trị thì hiện danh sách thả xuống cuộn được, ví dụ Mục tiêu: Doanh số, Doanh số theo danh mục, Khách hàng tiềm năng, Quảng cáo ứng dụng, Lượt chuyển đổi, Lượt ghé thăm cửa hàng, Lượt nhận ưu đãi, Lượt thích Trang, Lượt tương tác, Lượt tương tác trong ứng dụng di động, Lượt xem video, Lưu lượng truy cập, Mức độ nhận biết (chưa thử chọn nhiều giá trị).
3. **Nhóm "Số liệu"** bấm vào thì danh sách đổi thành danh sách chỉ số của nhóm đó (có nút quay lại), cuộn được:
   - **Hiệu quả** (20 chỉ số): Chi phí trên mỗi 1.000 Tài khoản Meta tiếp cận được, CPC (tất cả), CPM, CTR (tất cả), Giá trị chuyển đổi trung bình từ lượt mua, Giá trị của kết quả, Giá trị kết quả với quy tắc giá trị, Lượt click (tất cả), Lượt hiển thị tự động làm mới, Lượt xem, Người xem, ROAS kết quả, ROAS kết quả với quy tắc giá trị, Tần suất, Tổng số lượt hiển thị (gồm cả không hợp lệ), Tỷ lệ kết quả/lượt click vào liên kết, Tỷ lệ lượt mua/lượt click vào liên kết, Tỷ lệ lượt mua/lượt xem trang đích, Tỷ lệ lượt xem trang đích/lượt click vào liên kết.
   - **Lượt tương tác**: khoảng 60 chỉ số (Bình luận về bài viết, các "Chi phí trên mỗi lượt ..." tin nhắn, thích, ThruPlay, click ra ngoài; tỷ lệ cải thiện khả năng nhớ; Yêu cầu tham gia nhóm...).
   - **Lượt chuyển đổi**: rất nhiều (hàng trăm) chỉ số theo từng sự kiện chuyển đổi (Giá trị chuyển đổi từ lượt mua, thêm vào giỏ hàng, bắt đầu thanh toán, đăng ký hoàn tất... mỗi sự kiện chia tiếp theo kênh: trang web, ứng dụng, offline, Meta). Chưa đếm chính xác.
4. **"Xem thêm"** mở thêm: Đã thay đổi mới đây, Vị trí chuyển đổi, Danh mục, Vị trí quảng cáo, Cài đặt ghi nhận, Trạng thái giai đoạn máy học, Hạng mục quảng cáo đặc biệt, Tên thử nghiệm, Thẻ chiến dịch. **"Đối tượng"** mở cấp con (có mũi tên quay lại) gồm đúng 4 mục: Độ tuổi đối tượng, Các thay đổi về việc phân phối cho đối tượng, Giới tính đối tượng, Vị trí đối tượng.
5. **Chip** (thấy khi vô tình áp dụng một bộ lọc tên, đã gỡ ngay): chip dạng "Tên chiến dịch **chứa tất cả** <chữ>", nút "Xóa" bên phải; bảng rỗng thì hiện "Không tìm thấy nhóm quảng cáo" kèm nút "Xóa bộ lọc". Gõ chữ thì ngoài ba dòng gợi ý tên còn có nhóm "Bộ lọc" (số chỉ số khớp tên). Bấm nhầm dòng gợi ý là áp dụng ngay không qua khung xác nhận.
6. **Nhớ sau khi tải lại: CÓ** (thử 22/12 với "Lượt hiển thị > 0" rồi "Mục tiêu là Doanh số", đã gỡ ngay, không lưu chế độ xem). Bộ lọc nằm **trong URL** (tham số `filter_set`, ví dụ `...OBJECTIVE-STRING_SET%1EIN%1E["OUTCOME_SALES"]`), nên tải lại hay gửi link đều giữ nguyên.
7. **Đi theo khi đổi tab: CÓ.** Chuyển sang tab Quảng cáo (và Chiến dịch) thì chip vẫn còn, tham số lọc vẫn nằm trong URL; bảng tab mới bị lọc theo cùng điều kiện ("Không tìm thấy quảng cáo" khi không khớp).
8. **Nhiều bộ lọc:** bấm thêm một bộ lọc thì chip mới thêm vào, nút "Xóa" gỡ tất cả. Chip danh mục hiển thị "Mục tiêu là **Doanh số**". Bộ lọc "Phổ biến" áp dụng ngay khi bấm, không qua khung xác nhận.

## Các điểm cần quyết khi làm lại

- Bộ lọc áp dụng theo từng tab cấp (chiến dịch, nhóm, quảng cáo), gắn với US-35 (chọn hàng ở tab trên lọc tab dưới).
- Một phần bộ lọc của Facebook dựa trên trường Vimetric chưa lấy (vị trí quảng cáo, đối tượng, thẻ chiến dịch...).
