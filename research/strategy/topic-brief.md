# Đề tài: Vimetric

**Người thực hiện:** Vũ Tiến Hùng · **Ngày:** 21/12/2026 · **Trạng thái:** bản nộp

**Một câu:** Dashboard báo cáo kinh doanh cho người chạy quảng cáo Facebook: gom số liệu về một màn hình, theo dõi tiến độ và so cùng kỳ, đồng thời báo cái nào cần tắt và cái đã tắt nào nên bật lại.

> Cập nhật 21/12: đề tài mở rộng từ "cảnh báo tắt, bật" thành dashboard báo cáo. Cảnh báo vẫn là điểm khác biệt, báo cáo là nền.

## 1. Vấn đề

Người chạy quảng cáo bán qua tin nhắn phải mở từng chiến dịch, xem từng chỉ số, nhiều lần trong ngày để quyết định tắt hay giữ. Xem muộn thì mất tiền. Tắt rồi mà đơn đến muộn thì quảng cáo tốt bị tắt oan. Số liệu nằm rải ở nhiều tài khoản, mỗi tài khoản một tab, và báo cáo tiến độ, so cùng kỳ phải làm tay trên bảng tính.

## 2. Người dùng

Người chạy quảng cáo Facebook ở doanh nghiệp bán qua tin nhắn. Quản lý đội: em đã hỏi 2 người (20/12), cả hai muốn một trang báo cáo tổng hợp theo từng người, từng chiến dịch.

## 3. Bằng chứng ban đầu

Em hỏi 6 người đang chạy quảng cáo (18–19/12/2026):

- 4/6 người tắt quảng cáo khi chi phí quảng cáo trên 50% doanh thu; 2 người còn lại dùng cách khác.
- Nhiều người kể được lần tắt muộn, thường muộn vài giờ.
- Những người nói rõ thời gian mất khoảng 1 đến 4 giờ mỗi ngày để theo dõi.
- Hai người có canh đơn muộn nói cứ 10 lần tắt thì khoảng 1–2 lần phải bật lại.

Em cũng đưa thử một gợi ý làm tay: một quảng cáo đã chạy 26 ngày, chi phí bằng khoảng 3,6 lần doanh thu. Người chạy nói trước đó không để ý và sẽ tắt. Đến 19/12 quảng cáo vẫn đang bật.

Hai quản lý (đội 10 và 15 người) nói mất nhiều thời gian kiểm tra, tổng hợp số; Odoo cho đơn chính xác nhưng họ không biết đơn đến từ quảng cáo nào, nên vẫn quyết định theo số Facebook. Cả hai đồng ý dùng thử.

Trước đó, khảo sát 45 người làm marketing và phỏng vấn 5 người (cho một dự án nhóm về cùng loại vấn đề) cho thấy việc phải gom và xem nhiều nguồn số liệu là khó khăn phổ biến.

**Giới hạn:** mẫu nhỏ, câu trả lời ngắn, con số đều do người trả lời tự ước lượng.

## 4. Giải pháp

Một trang web (dashboard báo cáo) gộp mọi quảng cáo đang chạy của nhiều tài khoản.

1. **Báo cáo:** chi tiêu, đơn, doanh thu, tỷ lệ chi phí quảng cáo trên doanh thu (%CPQC), tin nhắn, giá mỗi đơn. Xem theo ngày, tuần, tháng và theo cấp tài khoản, chiến dịch, nhóm, quảng cáo, creative. Có biểu đồ và so với kỳ trước, cùng kỳ.
2. **Cần tắt:** đánh dấu theo ngưỡng người dùng tự đặt, kèm lý do. Ví dụ mặc định: trên 50%, đã chạy đủ 3 ngày và tiêu đủ 2 lần giá trị đơn trung bình. Chưa đủ thì ghi "đang test".
3. **Nên bật lại:** tiếp tục theo dõi quảng cáo đã tắt, báo khi đơn đến muộn làm nó đạt ngưỡng.

**Điểm khác biệt dự kiến** là bước 2 và 3: báo cáo đã có nhiều công cụ, còn kiểm lại chính quyết định tắt thì chưa thấy. Em chưa kiểm tra hết quy tắc tự động của Facebook và các công cụ khác có làm được việc này chưa.

## 5. AI ở đâu

Quyết định tắt hay bật dùng **luật cố định**, không dùng agent: đây là việc liên quan đến tiền, cần cho cùng kết quả mỗi lần và giải thích được.

AI dành cho phần phải đọc hiểu, ví dụ phân biệt khách thật và khách rác qua tin nhắn. Việc này làm sau, vì cần dữ liệu hội thoại và phải che thông tin khách.

## 6. Phạm vi đến 31/12

| Làm | Để sau |
|---|---|
| Bước 1, 2, 3 ở mục 4, gồm biểu đồ, so cùng kỳ, creative | Phân loại tin nhắn bằng AI, trợ lý hỏi đáp |
| Dữ liệu Facebook (quảng cáo, tin nhắn, đơn và doanh thu Facebook ghi nhận) | Pancake, Odoo (hội thoại khách, kiểm tra sale, đơn thật) |
| Người dùng tự quyết và tự tắt, bật | Hệ thống tự sửa quảng cáo |
| Vài người dùng thử, mỗi người đăng nhập và chỉ thấy quảng cáo của mình | Phân quyền cho quản lý, thu phí |
| | Mục tiêu doanh số và nhắc việc, kiểm tra chính sách bài viết, thông báo qua tin nhắn, phân tích nguyên nhân |

**Cách chạy:** viết bằng Node.js, lấy số mỗi giờ. Tuần đầu chạy trên máy của em, sau đó đưa lên web hosting để người dùng mở được từ máy của họ.

## 7. Thế nào là thành công (ngày 31/12)

| Chỉ số | Mục tiêu | Cách đo |
|---|---|---|
| Số liệu so với Ads Manager | Khớp trên các ngày cũ hơn 3 ngày | Đối chiếu cùng thời điểm |
| Báo cáo đủ chỉ số | Xem được chi tiêu, đơn, doanh thu, %CPQC, mess, giá mess, trung bình đơn, giá mỗi đơn theo ngày, tuần, tháng, có so kỳ trước | Đối chiếu từng chỉ số với Ads Manager |
| Đánh dấu đúng quy tắc | Đúng cả 5 tình huống viết trước | Gồm cần tắt, đang test, nên bật lại, thiếu dữ liệu |
| Thời gian biết quảng cáo nào cần tắt | Dưới 5 phút | Bấm giờ với người dùng thử, so với cách làm hiện tại |
| Người dùng làm theo | Ít nhất 1 gợi ý được thực hiện | Kiểm tra trạng thái quảng cáo trên Facebook |

Chưa đủ thời gian để chứng minh công cụ làm tăng doanh số.

## 8. Mốc thời gian

| Thời gian | Kết quả |
|---|---|
| 21/12 – 23/12 | Lấy số về database, bắt đầu lưu số định kỳ |
| 24/12 – 26/12 | Dashboard báo cáo (chỉ số, biểu đồ, so cùng kỳ, creative) và đánh dấu cần tắt |
| 27/12 – 29/12 | Theo dõi quảng cáo đã tắt, báo bật lại |
| 30/12 – 31/12 | Người dùng thử, sửa lỗi, demo |

**Đã làm đến 20/12:**

- Lấy số Facebook (chỉ đọc) về database, chạy định kỳ mỗi giờ trên máy của em.
- Trang web xem số theo tài khoản, chiến dịch, nhóm quảng cáo, quảng cáo.
- Đã chạy thử với 1 tài khoản. Chi tiêu cộng theo ngày khớp tổng Facebook trả về; đối chiếu tay với Ads Manager thấy đúng.
- **Chưa có** đánh dấu "cần tắt", "nên bật lại", đăng nhập và hosting. Trang hiện chỉ hiện số thô.

## 9. Rủi ro

| Rủi ro | Cách xử lý |
|---|---|
| Quy tắc tự động của Facebook đã đủ cho người dùng | Hỏi người dùng họ còn phải canh gì, kiểm tra trong tuần đầu |
| Doanh thu Facebook ghi thiếu, hoặc sai do quy đổi tiền tệ (em đã gặp ở một số tài khoản) | Coi doanh thu Facebook là tham khảo. Dự kiến chỉ đánh dấu tắt ở tài khoản đã kiểm tra doanh thu đúng, còn lại ghi "chưa đủ dữ liệu". Muốn chính xác thì sau này nối CRM |
| Đơn đến muộn chỉ thấy được nếu lưu số tại lúc tắt | Lưu số định kỳ ngay từ đầu |
| Dữ liệu thật của công ty | Chỉ đọc, không sửa quảng cáo, không đưa lên nơi công khai. Chỉ đưa lên hosting khi được anh đồng ý |

## 10. Em cần anh góp ý

1. Anh mong phần AI trong đề tài đến mức nào?
2. Hướng "báo nên bật lại" đã đủ khác các công cụ sẵn có chưa?
3. Quản lý muốn xem số cả đội. Em có nên đưa việc này vào phạm vi đến 31/12 không?
4. Em có được đặt số liệu quảng cáo lên hosting em tự thuê không, hay công ty có máy chủ cho em dùng?
5. Em mở rộng đề tài thành dashboard báo cáo. Anh thấy phạm vi đến 31/12 có vừa sức không?

## 11. Cập nhật sau khi nộp (21/12)

Phần trên giữ nguyên như bản nộp. Sau khi chốt user story, [PRD](prd.md) và [lộ trình](roadmap.md) đã sửa như sau:

- Đăng nhập 2 vai (quản lý, marketer) nằm trong phạm vi đến 31/12. Giai đoạn đầu ai cũng thấy mọi tài khoản quảng cáo; phân quyền theo tài khoản làm sau. Điều này trả lời câu hỏi 3 ở mục 10 (quản lý xem cả đội: có).
- Ngưỡng đặt được cho nhiều chỉ số: quản lý đặt mặc định cho nhóm, mỗi người đổi lại cho riêng mình.
- "Cùng kỳ" đổi thành so với kỳ liền trước (tháng chưa hết thì so cùng số ngày đầu tháng trước). Không làm cùng kỳ năm trước.
- Xem bài quảng cáo và báo nên bật lại nằm trong phạm vi bắt buộc. Kiểm tra chính sách bài viết, báo bị từ chối, gợi ý tăng ngân sách ở mức "nếu còn giờ".
- Câu hỏi 4 ở mục 10 đã có trả lời: anh Đạo đồng ý Hùng tự triển khai trên Hostinger của mình (dự án cá nhân, dữ liệu là của công ty Hùng).
- Mục "Vài người dùng thử, mỗi người chỉ thấy quảng cáo của mình" ở mục 6 không còn đúng: giai đoạn 1 mọi người thấy mọi tài khoản.
