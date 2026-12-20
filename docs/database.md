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
            real revenue }
    runs { integer id PK
           text account_id FK
           text fetched_at }
    snapshots { integer run_id PK
                text ad_id PK
                text effective_status
                real spend
                real orders
                real revenue }
```

## Quy ước

- **Số liệu chỉ lưu ở cấp quảng cáo.** Nhóm quảng cáo và chiến dịch cộng lên khi xem.
- `daily` là nguồn số chính. Lấy lại một khoảng ngày thì thay số cũ của khoảng đó.
- `snapshots` là số cộng dồn tại mỗi lần lấy, không ghi đè. Dùng để biết số ở một thời điểm đã qua.
- `revenue` để trống (NULL) khi Facebook không ghi doanh thu, khác với 0.
- Ngày tính theo múi giờ của tài khoản quảng cáo.
