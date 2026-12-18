# Kiến trúc (architecture)

**Trạng thái:** đề xuất (18/12/2026), chưa chốt hẳn. Gặp vấn đề thì có thể đổi.

## Mục tiêu

Tìm chỗ rò rỉ doanh số, hành động, rồi kiểm chứng kết quả. Giai đoạn 1 chỉ dùng dữ liệu Facebook; Pancake và Odoo làm sau.

## Tech stack (bộ công nghệ)

| Lớp | Chọn | Dùng để làm gì, vì sao |
|---|---|---|
| Backend (phần chạy trên máy chủ) | Python 3.12, FastAPI, Pydantic | Kiểm tra dữ liệu đầu vào chặt, tự sinh tài liệu API |
| Gọi API | `httpx` | Tự kiểm soát giới hạn tốc độ và gọi lại khi lỗi |
| Database (cơ sở dữ liệu) | PostgreSQL, SQLAlchemy, Alembic | Lưu lịch sử chỉ số, đề xuất và kết quả đo lại. SQLAlchemy để đọc ghi bằng Python, Alembic để quản lý thay đổi cấu trúc bảng |
| Chạy định kỳ | APScheduler | Đủ để đồng bộ hằng ngày, chưa cần hàng đợi |
| Phân tích | pandas; SciPy khi kiểm chứng | Số liệu do code tính, AI không tính |
| AI | API của một LLM (mô hình ngôn ngữ lớn), gói trong một lớp riêng | Dễ đổi nhà cung cấp; chưa dùng agent framework |
| Frontend (giao diện) | React, Vite, TypeScript, Ant Design, ECharts | Bảng và bộ lọc mạnh, có sẵn biểu đồ phễu |
| Chất lượng | pytest, ruff, GitHub Actions | Tự động kiểm thử và soát lỗi code từ đầu |
| Chạy | Docker Compose | Máy khác cũng dựng lại được |

Chưa dùng khi chưa có nhu cầu thật: Celery, Redis, microservices, vector database.

## Data flow (luồng dữ liệu)

```
connectors/facebook  ─┐
connectors/pancake   ─┼→  mô hình dữ liệu chung  →  chỉ số  →  chẩn đoán  →  đề xuất
connectors/odoo      ─┘                                                          │
                                                        kiểm chứng  ←  người dùng hành động
```

Mỗi **connector** (bộ kết nối) chỉ lấy dữ liệu từ một nền tảng và đổi về dạng chung. Phần chỉ số và chẩn đoán không phụ thuộc nguồn, nên thêm nền tảng mới không phải sửa phần lõi.

## Quy tắc gọi Facebook API

- Chỉ đọc. Quảng cáo dùng quyền `ads_read`; hội thoại dùng `pages_messaging`. Quyền sau cho phép cả gửi tin, nên code không được có hàm gửi.
- Ghim phiên bản Graph API và tự giảm tốc theo mức hạn ngạch đã dùng.
- Lưu dữ liệu gốc trước rồi mới tính, để tính lại không phải gọi API lần nữa. Dữ liệu gốc không đưa lên git.

## Bảo mật

- Token (mã truy cập) để trong `.env`, không bao giờ đưa lên git.
- Che tên và số điện thoại trước khi gửi nội dung cho AI.
- Thiếu dữ liệu thì báo "chưa đủ dữ liệu", không ghi là 0.
