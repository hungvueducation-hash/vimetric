# Vimetric

Biết quảng cáo nào cần tắt, và quảng cáo đã tắt nào nên bật lại.

Vimetric là bảng điều khiển web cho người chạy quảng cáo Facebook. App theo dõi số liệu theo ngưỡng của từng người, báo quảng cáo **cần tắt**, rồi theo dõi tiếp để báo **nên bật lại** khi đơn về muộn. Người dùng tự quyết định tắt hay bật; app chỉ đọc dữ liệu.

**Trạng thái:** đang lập kế hoạch, chưa có code. Bản đầu chỉ dùng dữ liệu Facebook và dùng quy tắc (rule); phân loại tin nhắn Pancake bằng AI làm sau.

## Tài liệu

- [Kiến trúc](docs/architecture.md): bộ công nghệ, luồng dữ liệu, quy tắc gọi API và bảo mật.

## Cấu trúc thư mục

- `docs/` - tài liệu đã chốt
- `src/` - code
- `tests/` - kiểm thử, gồm đối chiếu số liệu
