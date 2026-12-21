# Cài Vimetric trên máy mới

Hai thứ không có trên GitHub (đã gitignore), phải chép riêng từ máy cũ:

| File | Chép tới | Là gì |
|---|---|---|
| `.env` | `.env` (cùng cấp `package.json`) | Token Facebook Marketing API và cấu hình. Bí mật, không commit. Mẫu: `.env.example` |
| `data/vimetric.db` | `data/vimetric.db` | CSDL SQLite chứa dữ liệu quảng cáo đã đồng bộ |

## Các bước

1. Clone repo, vào thư mục repo.
2. Chép `.env` và `data/vimetric.db` vào đúng chỗ (tạo thư mục `data/` nếu chưa có). Không chép file `-wal`, `-shm`.
3. Cần Node.js 22.18 trở lên (đã thử 22 và 24). Chạy `npm install`.
4. `npm run build` (thư mục `web/dist/` không có trên GitHub).
5. Database chép từ máy cũ đã có tài khoản thì bỏ qua bước này. Chưa có: `npm run user -- create-manager <email>` (nhập mật khẩu trong terminal).
6. `npm start`, mở http://127.0.0.1:3132 và đăng nhập.

Muốn cập nhật dữ liệu: `npm run sync`. Token chỉ đọc (GET).

## Lưu ý

- Đồng bộ tự động (Task Scheduler: mỗi giờ 7 ngày gần nhất, 02:30 hằng ngày 30 ngày) nằm ngoài git, máy mới phải tự tạo nếu cần.
- Mỗi máy có DB riêng, không tự gộp với nhau.
- Chép `.env` qua kênh riêng tư và xoá bản sao tạm sau khi xong.
