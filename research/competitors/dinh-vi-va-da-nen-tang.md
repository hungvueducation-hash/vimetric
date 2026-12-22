# Định vị và vận hành đa nền tảng trên một màn hình

Nghiên cứu ngày 22/12/2026, từ trang của chính hãng và các bài so sánh. Chưa dùng thử sản phẩm nào, nên tính năng và giá cần kiểm tra lại trước khi dùng để thuyết phục ai.

## Bối cảnh

Anh Đạo nghe Hùng trình bày ("dashboard báo cáo, trợ lý AI tối ưu phễu chuyển đổi") và nhận xét "CRM, có nhiều bên làm rồi". Anh chưa đọc code. Hai lỗi trong cách trình bày: "dashboard" là nhóm sản phẩm đông nhất; "phễu chuyển đổi" nghe như CRM.

Vimetric không quản lý khách hàng. Nó ghép chi tiêu quảng cáo với kết quả bán hàng đến từng quảng cáo, rồi đưa ra quyết định cần tắt / đang test / thiếu dữ liệu.

## Nhóm 1: tự động hoá quảng cáo trên Meta (nước ngoài)

| Bên | Làm gì | Giới hạn so với Vimetric |
|---|---|---|
| Revealbot (nay là Birch) | Quy tắc tự động: tắt khi CPA vượt ngưỡng, ROAS thấp. Giá theo mức chi tiêu | Chỉ dựa số của Facebook |
| Madgicx | AI Marketer kiểm tra hằng ngày, đề xuất, người duyệt. Khoảng 29–99 USD/tháng tuỳ nguồn | Dữ liệu Facebook và pixel; hướng thương mại điện tử nước ngoài |
| Triple Whale | Phân tích doanh thu, ghép nguồn, trợ lý Moby. Gói Foundation khoảng 219 USD/tháng | Gắn với Shopify |

Các bài phân biệt hai loại: công cụ chỉ báo cáo (Supermetrics, khoảng 100 kết nối, từ 29 USD) và công cụ thực thi thay đổi qua API (Birch, Madgicx).

## Nhóm 2: Việt Nam, bán qua tin nhắn

- **Sapo Chat OmniAI**: trợ lý AI tư vấn và chốt đơn trên Facebook, Zalo, Instagram, TikTok Shop, Shopee. Báo cáo tổng hợp tương tác đa kênh và hiệu suất nhân viên. Có đồng bộ sự kiện đơn thật lên Conversion API (cập nhật 26/01/2026) để Facebook tối ưu theo đơn thật. **Rất có thể đây là bên "Chat..." anh Đạo nhắc; cần xác nhận với anh.** Chưa thấy báo cáo chi phí quảng cáo hay quyết định tắt/giữ theo từng quảng cáo.
- **Pancake** (Pancake Chat, POS, Botcake, Webcake): báo cáo doanh thu, khách mới, tỷ lệ chốt đơn theo giờ. Cần thử xem có tính chi phí trên mỗi đơn theo quảng cáo không.
- **Smax.ai**: chatbot Messenger kèm quảng cáo; ví dụ Yody tăng 15–20% tỷ lệ chốt đơn (số của hãng). Không có tài liệu về báo cáo đơn hàng.
- Khác: Sapo Social, Haravan, KiotViet, Nhanh.vn.

## Hướng đa nền tảng trên một màn hình

Tình hình chung:
- Công cụ gom nhiều nền tảng quảng cáo (Meta, Google, TikTok) về một nơi đã có nhiều: Supermetrics (Shopee Việt Nam dùng, giảm tới 50% thời gian làm báo cáo), Birch (Meta và Google), Synter, Smartly (doanh nghiệp lớn), TikTok có công cụ xem báo cáo riêng cho TikTok.
- Công cụ vận hành đa sàn thương mại điện tử Đông Nam Á: BigSeller (Shopee, Lazada, TikTok Shop; có phân tích lợi nhuận đơn, chưa thấy xác nhận quảng cáo Facebook), Zetpy, Opollo OMS (gom đơn Shopee, Lazada, TikTok, Facebook vào một hàng chờ), Graas (gom dữ liệu bán hàng và quảng cáo của 5–7 nền tảng).
- Khoảng trống chưa thấy ai lấp (chưa kiểm chứng): **chi phí quảng cáo từ nhiều nền tảng + đơn thật từ hệ thống bán hàng nội bộ, ra quyết định tắt/giữ theo từng quảng cáo, theo ngưỡng riêng**. Các bên gom được dữ liệu nhưng dừng ở báo cáo; các bên có quy tắc tắt/giữ chỉ dựa dữ liệu của chính nền tảng quảng cáo.
- Câu hỏi hợp lý đã cho thấy: một ngày nào đó TikTok Shop, Shopee GMV Max, Google làm báo cáo tương tự trong chính nền tảng của họ.

## Việc cần kiểm chứng

1. Hỏi anh Đạo tên bên "Chat...", nhiều khả năng là Sapo Chat OmniAI.
2. Dùng thử Pancake và Sapo Chat OmniAI: có báo cáo chi phí trên mỗi đơn theo quảng cáo không.
3. BigSeller và Graas có nhận dữ liệu chi tiêu quảng cáo Facebook không.
4. Người dùng đầu tiên thật sự chạy quảng cáo ở nền tảng nào ngoài Facebook (TikTok, Google, Shopee), để quyết định giai đoạn 2.

## Nguồn

- https://revealbot.com/facebook-automated-rules
- https://madgicx.com/compare/madgicx-review
- https://triplewhale.com/pricing
- https://www.cometly.com/post/multi-platform-ad-management
- https://bir.ch/blog/best-cross-channel-ad-management-software
- https://supermetrics.com/case-studies/shopee
- https://www.bigseller.pro/blog/articleDetails/4307/what-is-the-best-omnichannel-ecommerce-erp-system-for-shopee-and-tiktok-shop-sellers.htm
- https://www.graas.ai/blog/centralize-ecommerce-sales-marketing-data
- https://www.sapo.vn/cap-nhat-tinh-nang/chat-omniai-tu-van-chot-don-tu-dong
- https://www.sapo.vn/cap-nhat-tinh-nang/dong-bo-capi
- https://www.finhay.com.vn/phan-mem-ban-hang-facebook
