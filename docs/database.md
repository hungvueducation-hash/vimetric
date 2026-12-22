# Database

SQLite, một file. Trên máy cá nhân đặt ở `data/vimetric.db` (khai trong `.env`, git bỏ qua). File chứa số thật nên **không đưa lên git**. Cấu trúc đầy đủ nằm trong [`src/db.ts`](../src/db.ts).

## Sơ đồ

```mermaid
erDiagram
    accounts ||--o{ campaigns : "có"
    campaigns ||--o{ adsets : "có"
    adsets ||--o{ ads : "có"
    ads ||--o{ daily : "số theo ngày"
    accounts ||--o{ runs : "mỗi lần lấy"
    runs ||--o{ snapshots : "ảnh chụp"
    ads ||--o{ snapshots : "ảnh chụp"
    users ||--o{ sessions : "phiên đăng nhập"
    users ||--o{ tracked_accounts : "phụ trách"
    users ||--o{ settings : "đặt"
    users ||--o{ fx_rates : "đặt"

    tracked_accounts { text id PK
                       integer enabled
                       text last_success_date
                       text last_success_at
                       text last_error
                       text last_error_at
                       integer owner_user_id FK }
    accounts { text id PK
               text name
               text currency
               text timezone }
    campaigns { text id PK
                text account_id FK
                text name
                text objective
                text effective_status }
    adsets { text id PK
             text campaign_id FK
             text name
             text optimization_goal
             text effective_status }
    ads { text id PK
          text adset_id FK
          text name
          text created_time
          text effective_status }
    daily { text ad_id PK
            text date PK
            real spend
            real impressions
            real clicks
            real link_clicks
            real mess
            real mess_tt
            real orders
            real video_3s
            real thruplay
            real revenue
            text extra }
    runs { integer id PK
           text account_id FK
           text fetched_at }
    snapshots { integer run_id PK
                text ad_id PK
                text effective_status
                real spend
                real orders
                real revenue }
    users { integer id PK
            text email
            text password_hash
            text role
            text created_at }
    settings { text key PK
               text layer PK
               integer user_id PK
               real value
               integer updated_by FK }
    fx_rates { text currency PK
               text valid_from PK
               real rate
               integer set_by FK }
    sessions { text token_hash PK
               integer user_id FK
               text created_at
               text last_seen_at }
```

## Quy ước

- **Số liệu chỉ lưu ở cấp quảng cáo.** Nhóm quảng cáo và chiến dịch cộng lên khi xem.
- `daily` là nguồn số chính. Lấy lại một khoảng ngày thì thay số cũ của khoảng đó.
- `snapshots` là số cộng dồn, không ghi đè. Chỉ thêm dòng khi số hoặc trạng thái khác lần trước; số ở một thời điểm là dòng gần nhất trước thời điểm đó.
- `tracked_accounts` là danh sách tài khoản cần lấy. Khoảng ngày cần lấy tính lùi từ lần thành công gần nhất, nên gián đoạn không để lại lỗ hổng.
- `daily.extra`: JSON các số cộng được khác của Facebook, khoá theo đúng tên trường Facebook (`actions.<loại>`, `action_values.<loại>`, `outbound_clicks`, `video_*`...). Thiếu khoá nghĩa là Facebook không trả trường đó (khác 0). Không lưu số không cộng được (reach, frequency, unique_*, xếp hạng).
- `settings`: ngưỡng và cấu hình theo ba lớp (hệ thống trong code, nhóm với `user_id` 0, cá nhân). Chỉ lưu lớp nhóm và cá nhân. `fx_rates`: tỷ giá về VND có ngày hiệu lực, mỗi ngày quy đổi theo tỷ giá đang hiệu lực hôm đó.
- `revenue` để trống (NULL) khi Facebook không ghi doanh thu, khác với 0.
- Ngày tính theo múi giờ của tài khoản quảng cáo.
- `users`: email lưu chữ thường, không trùng. `role` chỉ là `manager` (quản lý) hoặc `marketer`. Mật khẩu lưu dạng băm scrypt (`scrypt:N:r:p:muối:băm`), không bao giờ lưu mật khẩu thô.
- `tracked_accounts.owner_user_id`: người phụ trách (US-27), có thể trống. Xoá người dùng thì cột này về trống, số liệu không mất. Database cũ tự được thêm cột khi mở.
- `sessions`: chỉ lưu **bản băm** của mã phiên, nên lộ file database cũng không lộ mã đang dùng được. Phiên hết hạn sau 7 ngày không dùng; mỗi lần dùng thì gia hạn. Xoá người dùng hoặc đặt lại mật khẩu thì phiên của người đó bị xoá.
