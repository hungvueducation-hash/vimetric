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

## Các điểm cần quyết khi làm lại

- Bộ lọc áp dụng theo từng tab cấp (chiến dịch, nhóm, quảng cáo), gắn với US-35 (chọn hàng ở tab trên lọc tab dưới).
- Một phần bộ lọc của Facebook dựa trên trường Vimetric chưa lấy (vị trí quảng cáo, đối tượng, thẻ chiến dịch...).
