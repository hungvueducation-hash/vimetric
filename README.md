# Vimetric

Dashboard báo cáo kinh doanh cho người chạy quảng cáo Facebook, kèm cảnh báo quảng cáo nào cần tắt và cái đã tắt nào nên bật lại.

Vimetric là bảng điều khiển web cho người chạy quảng cáo Facebook: gom số liệu về một màn hình, xem theo ngày, tuần, tháng và so cùng kỳ. App còn theo dõi số liệu theo ngưỡng của từng người, báo quảng cáo **cần tắt**, rồi theo dõi tiếp để báo **nên bật lại** khi đơn về muộn. Người dùng tự quyết định tắt hay bật; app chỉ đọc dữ liệu.

**Trạng thái:** đang dựng bản đầu. Bản hiện tại chỉ hiện dữ liệu, chưa đưa cảnh báo hay gợi ý; chạy trên máy cá nhân, chưa có đăng nhập. Bản đầu chỉ dùng dữ liệu Facebook và dùng quy tắc (rule); phân loại tin nhắn Pancake bằng AI làm sau.

## Tài liệu

- [Database](docs/database.md): sơ đồ bảng và quy ước lưu số.
- [Kiến trúc](docs/architecture.md): bộ công nghệ, luồng dữ liệu, quy tắc gọi API và bảo mật.

## Chạy

Cần Node.js 24. Chép `.env.example` thành `.env` rồi điền.

```
npm install
npm run sync -- <id>   # thêm tài khoản quảng cáo và lấy số
npm run sync           # lấy số mọi tài khoản đang theo dõi
npm run build       # dựng giao diện
npm start           # mở http://localhost:3132
npm test
# Windows: lấy số tự động mỗi giờ và mỗi đêm (thêm -Remove để gỡ)
powershell -ExecutionPolicy Bypass -File scripts\schedule-windows.ps1
npm run typecheck
```

## Cấu trúc thư mục

- `research/` - nghiên cứu: đề tài, PRD, khảo sát, đối thủ ([mục lục](research/README.md))
- `docs/` - tài liệu đã chốt
- `src/` - máy chủ, lấy số, quy tắc
- `web/` - giao diện
- `tests/` - kiểm thử, gồm đối chiếu số liệu
