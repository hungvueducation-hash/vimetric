# Vimetric

Dashboard báo cáo kinh doanh cho người chạy quảng cáo Facebook: gom số liệu của nhiều tài khoản về một màn hình, xem theo ngày, tuần, tháng và so với kỳ trước. App báo quảng cáo **cần tắt** theo ngưỡng của từng người, rồi theo dõi tiếp để báo **nên bật lại** khi đơn về muộn. Người dùng tự quyết định tắt hay bật; app chỉ đọc dữ liệu.

**Trạng thái (22/12):** đang dựng bản đầu. Đã có đăng nhập 2 vai, bảng số liệu 4 cấp quy đổi VND, nhãn Verdict, phễu có ngưỡng và đề xuất ngưỡng, Settings (ngưỡng, tỷ giá). Chưa có cảnh báo chủ động. Chạy trên máy cá nhân, sẽ đưa lên Hostinger. Bản đầu chỉ dùng dữ liệu Facebook; Odoo, Pancake và AI làm sau.

## Tài liệu

- [Database](docs/database.md): sơ đồ bảng và quy ước lưu số.
- [Kiến trúc](docs/architecture.md): bộ công nghệ, luồng dữ liệu, quy tắc gọi API và bảo mật.
- [Cài trên máy mới](docs/setup-new-machine.md)

## Chạy

Cần Node.js 22.18 trở lên (đã thử 22 và 24). Chép `.env.example` thành `.env` rồi điền.

```
npm install
npm run sync -- <id>   # thêm tài khoản quảng cáo và lấy số
npm run sync           # lấy số mọi tài khoản đang theo dõi
npm run user -- create-manager <email>   # tạo quản lý đầu tiên (hỏi mật khẩu trong terminal)
npm run build          # dựng giao diện
npm start              # mở http://localhost:3132, đăng nhập bằng tài khoản vừa tạo
npm test
npm run typecheck
# Windows: lấy số tự động mỗi giờ và mỗi đêm (thêm -Remove để gỡ)
powershell -ExecutionPolicy Bypass -File scripts\schedule-windows.ps1
```

## Cấu trúc thư mục

- `research/` - nghiên cứu: đề tài, PRD, khảo sát, đối thủ ([mục lục](research/README.md))
- `docs/` - tài liệu đã chốt
- `src/` - máy chủ, lấy số, quy tắc
- `web/` - giao diện
- `tests/` - kiểm thử, gồm đối chiếu số liệu
