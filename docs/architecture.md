# Kiến trúc (architecture)

**Trạng thái:** đã chốt ngày 19/12/2026. Thay bản đề xuất ngày 18/12 (Python, FastAPI, PostgreSQL).

## Mục tiêu

Bảng điều khiển web theo dõi quảng cáo Facebook theo ngưỡng của từng người:

- Báo quảng cáo **cần tắt**.
- Theo dõi tiếp quảng cáo đã tắt và báo **nên bật lại** khi đơn về muộn.

**Giai đoạn hiện tại (20/12):** chỉ hiện dữ liệu, chưa cảnh báo hay gợi ý gì. Cảnh báo làm sau, dùng quy tắc (rule), chưa dùng AI. Người dùng tự quyết định tắt hay bật.

## Tech stack (bộ công nghệ)

| Phần | Chọn | Vì sao |
|---|---|---|
| Máy chủ (backend) | Node.js, TypeScript | Một ngôn ngữ cho cả máy chủ và giao diện |
| Giao diện (frontend) | React, Vite, TypeScript, Ant Design | Có sẵn bảng và bộ lọc |
| Database (cơ sở dữ liệu) | SQLite | Một file, không cần máy chủ database; đủ cho ít người dùng |
| Lấy số liệu định kỳ | Cron (bộ hẹn giờ của máy chủ), mỗi giờ một lần | Vẫn chạy khi không ai mở web |
| Chạy | Tuần đầu trên máy cá nhân, sau đó lên hosting hỗ trợ Node.js | Không cần Docker |

## Data flow (luồng dữ liệu)

```
cron → connectors/facebook → lưu bản chụp số liệu → áp quy tắc → dashboard → người dùng tự tắt/bật
```

**Bản chụp (snapshot)** là số liệu của một quảng cáo tại một thời điểm. So các bản chụp với nhau mới biết đơn nào về muộn.

**Connector** (bộ kết nối) chỉ lấy dữ liệu và đổi về dạng chung. Thêm Pancake hay Odoo sau này không phải sửa phần quy tắc.

## Database

- Số liệu lưu theo từng ngày, chỉ ở cấp quảng cáo (ad). Nhóm quảng cáo và chiến dịch cộng lên từ đó.

- Cấu trúc bảng: [database.md](database.md). Trên máy cá nhân, file nằm ở `data/` (git bỏ qua). Trên hosting, đặt **ngoài thư mục app** để triển khai lại không mất lịch sử. Phải thử triển khai lại để kiểm chứng trước khi dùng thật.

## Quy tắc gọi Facebook API

- Chỉ gọi lệnh đọc. Code không được có hàm tạo, sửa, tắt hay bật quảng cáo.
- Chỉ lấy các tài khoản đã cấu hình.
- Ghim phiên bản Graph API và tự giảm tốc theo mức hạn ngạch đã dùng.

## Bảo mật

- Token (mã truy cập) để trong `.env`, không đưa lên git.
- Mỗi người đăng nhập riêng và chỉ thấy quảng cáo của mình.
- Dữ liệu thật và file database không đưa lên git.
- Thiếu dữ liệu thì báo "chưa đủ dữ liệu", không ghi là 0.
