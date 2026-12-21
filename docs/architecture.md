# Kiến trúc (architecture)

**Trạng thái:** đã chốt ngày 19/12/2026. Thay bản đề xuất ngày 18/12 (Python, FastAPI, PostgreSQL).

## Mục tiêu

Dashboard báo cáo kinh doanh cho quảng cáo Facebook (chỉ số theo kỳ, so cùng kỳ, biểu đồ), kèm theo dõi theo ngưỡng của từng người:

- Báo quảng cáo **cần tắt**.
- Theo dõi tiếp quảng cáo đã tắt và báo **nên bật lại** khi đơn về muộn.

**Giai đoạn hiện tại (20/12):** chỉ hiện dữ liệu, chưa cảnh báo hay gợi ý gì. Cảnh báo làm sau, dùng quy tắc (rule), chưa dùng AI. Người dùng tự quyết định tắt hay bật.

## Tech stack (bộ công nghệ)

| Phần | Chọn | Vì sao |
|---|---|---|
| Máy chủ (backend) | Node.js, TypeScript | Một ngôn ngữ cho cả máy chủ và giao diện |
| Giao diện (frontend) | React, Vite, TypeScript, Ant Design | Có sẵn bảng và bộ lọc |
| Database (cơ sở dữ liệu) | SQLite | Một file, không cần máy chủ database; đủ cho ít người dùng |
| Lấy số liệu định kỳ | Bộ hẹn giờ: Task Scheduler trên máy cá nhân, cron trên hosting | Vẫn chạy khi không ai mở web |
| Chạy | Tuần đầu trên máy cá nhân, sau đó lên Hostinger của Hùng (Node.js và SQLite chạy được; **cron chưa kiểm tra**, xem TODO tối 21/12) | Không cần Docker. Anh Đạo đã đồng ý Hùng tự triển khai (21/12) |

## Sơ đồ tổng thể

```mermaid
flowchart LR
    FB[("Facebook<br/>Marketing API")]
    subgraph may["Máy chạy Vimetric"]
        TIMER["Bộ hẹn giờ<br/>mỗi giờ và mỗi đêm"]
        SYNC["sync.ts<br/>lấy số"]
        CONN["connectors/facebook<br/>chỉ GET"]
        DB[("SQLite")]
        API["server.ts + report.ts<br/>chỉ nghe 127.0.0.1"]
    end
    WEB["Trình duyệt<br/>React + Ant Design"]

    TIMER --> SYNC --> CONN
    CONN <-->|đọc| FB
    SYNC -->|ghi| DB
    API -->|đọc| DB
    WEB <-->|/api| API
```

Trang web chỉ đọc database, nên người xem không làm tốn hạn ngạch Facebook. `rules.ts` (quy tắc cảnh báo) đã viết nhưng chưa được gọi.

## Luồng một lần lấy số

```mermaid
sequenceDiagram
    participant S as sync.ts
    participant D as SQLite
    participant F as Facebook
    S->>D: tài khoản đang theo dõi, lần thành công gần nhất
    loop từng tài khoản
        S->>F: số theo ngày của từng quảng cáo
        S->>F: tên, trạng thái, nhóm, chiến dịch
        S->>F: tổng chi tiêu tài khoản (để đối chiếu)
        alt thành công
            S->>D: ghi trọn một lần: số ngày, trạng thái, ảnh chụp nếu có đổi
        else lỗi
            S->>D: ghi lại lỗi, giữ mốc thành công cũ
        end
    end
```

Khoảng ngày lấy: 7 ngày tính lùi từ lần thành công gần nhất (mỗi đêm là 30 ngày). Tài khoản mới thì lấy 30 ngày, quảng cáo mới thấy thì lấy bù từ ngày tạo.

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
