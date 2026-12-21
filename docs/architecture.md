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
| Chạy | Tuần đầu trên máy cá nhân, sau đó lên Hostinger của Hùng (Node.js và SQLite chạy được; cron chạy được lệnh Node, xem mục "Hostinger" bên dưới) | Không cần Docker. Anh Đạo đã đồng ý Hùng tự triển khai (21/12) |

## Hostinger (kiểm tra ngày 21/12/2026, chỉ đọc trong hPanel)

Gói Business Web Hosting, hạn đến 17/03/2027. Đã có vài app Node.js khác chạy trên cùng gói.

| Mục cần biết | Kết quả |
|---|---|
| Cron job | **Có.** Trang Cron Jobs của app Node có kiểu "Node.js" (lệnh dạng `node --env-file=<.env> <file>`), nên cron chạy được lệnh Node và đọc được `.env` |
| Bản Node của cron và app | **Node 22.x** (chưa biết bản nhỏ). Chưa thấy cách chọn Node 24; không cần, vì Vimetric đã thử chạy được trên Node 22 (xem bên dưới) |
| Cron chạy mỗi giờ được không | Chưa biết (chưa xem hết danh sách chọn giờ) |
| SSH | Có (đang bật) |
| Cài better-sqlite3 | Chưa kiểm tra cho Vimetric. Một app khác trên cùng gói từng chạy `better-sqlite3` trên Node 22 |
| Thư mục ghi được ngoài app để đặt DB | Chưa kiểm tra |
| Tên miền hoặc subdomain có HTTPS | Chưa kiểm tra |
| Triển khai lại có mất DB không | Chưa thử. Ghi chú cũ: mỗi lần deploy Hostinger giữ file theo bản deploy, thư mục `data/` cũ không tự giữ lại |
| Giới hạn tài nguyên | Giới hạn chặt nhất là số tiến trình (120). Đỉnh 24 giờ qua là 120/120 (99%); lúc kiểm tra là 0/120. Ổ đĩa 5%, số file 12%, CPU khoảng 1%, bộ nhớ khoảng 540 MB trên 3 GB |
| Nút tắt app Node | Không có (chỉ có Redeploy). Chỉ xoá được app |

**Hệ quả cho thiết kế (đề xuất):**

- Hostinger chỉ có Node 22, không có Node 24. **Đã thử (21/12) trên Node 22.24.0:** chạy thẳng file `.ts` được, không cần biên dịch trước; `better-sqlite3` 12.11.1 có bản dựng sẵn cho Node 22 và mở được database; 17 trên 17 test đạt. Vì vậy hạ yêu cầu trong `package.json` từ `>=24` xuống `>=22.18` (từ 22.18 chạy file `.ts` là mặc định).
- Bản Node 22 cụ thể trên Hostinger chưa biết. Nếu thấp hơn 22.18 (từ 22.6 đến 22.17) thì thêm cờ `--experimental-strip-types` vào lệnh chạy. Kiểm tra bằng `node -v` qua cron thử hoặc SSH.
- Các cờ `--env-file` và `--env-file-if-exists` trong script đều có từ Node 22.9.
- Theo dõi số tiến trình sau khi cron mỗi giờ chạy. Nếu gói chạm 120 lúc cron chạy thì lấy số có thể thất bại; lỗi này phải hiện ra theo US-25, không được lặng lẽ dùng số cũ.
- Còn lại cần kiểm tra: mục "Chưa biết" và "Chưa kiểm tra" trong bảng trên.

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
