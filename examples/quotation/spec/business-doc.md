# App: Báo giá

<!-- Owner's version of the draft written by screenshot-to-anything (synthetic example: the owner is fictional
     and the confirmation is SIMULATED). Rules that cite EV-n come from the screenshots; rules marked
     "(new requirement)" are the owner's answers to questions.md. -->

## Purpose

Nhóm kinh doanh 3 đến 5 người lập báo giá cho khách, gửi đi và theo dõi thắng / thua. App thay phần mềm báo giá đang thuê (ảnh chụp trong screenshots/) bằng một app công ty tự làm chủ, chạy trên OpenSilk.

## Users and roles

- Nhân viên kinh doanh: tạo, sửa, gửi và đánh dấu thắng / thua mọi báo giá của công ty (công ty nhỏ, ai cũng thấy hết); xem Bảng giá
- Quản lý kinh doanh: mọi việc của nhân viên kinh doanh, thêm sửa Bảng giá

## Master data

- employee (Người lập là người đang đăng nhập)
- item (Bảng giá giữ định danh mặt hàng không đổi; nối danh mục mặt hàng dùng chung ở bản sau)

## Records

- Báo giá: Số báo giá, Khách hàng, Ngày báo giá, Hiệu lực đến, Tổng tiền, Trạng thái, Người lập (employee)
- Dòng báo giá: Mặt hàng (item), Số lượng, Đơn giá, Chiết khấu %, Thành tiền, belongs to Báo giá
- Bảng giá: Mã hàng, Tên hàng, Đơn giá

## Workflow

- Báo giá: new -> Nháp [action: Lưu nháp]
- Báo giá: Nháp -> Đã gửi [guard: BR-8] [action: Gửi khách hàng]
- Báo giá: Đã gửi -> Thắng [guard: BR-11] [action: Đánh dấu thắng]
- Báo giá: Đã gửi -> Thua [guard: BR-11] [action: Đánh dấu thua]

## Business rules

- BR-1: Hiệu lực đến mặc định bằng Ngày báo giá + 15 ngày; người lập được đổi, nhưng không được trước Ngày báo giá (EV-201)
- BR-2: Tổng tiền của báo giá bằng tổng Thành tiền các dòng, chưa gồm thuế; tính lại mỗi khi thêm hoặc bỏ dòng, không ai gõ tay (EV-206)
- BR-3: Thành tiền = Số lượng × Đơn giá × (1 − Chiết khấu % / 100), làm tròn tới đồng (nửa đồng làm tròn lên); tiền là VND, không số lẻ (EV-207)
- BR-4: Chiết khấu % từ 0 đến 30, được bằng 30; trên 30 thì không lưu và báo "Chiết khấu không được vượt quá 30%." (EV-122)
- BR-5: Báo giá Đã gửi, Thắng hoặc Thua bị khoá: không sửa thông tin, không thêm hoặc bỏ dòng; app báo "Báo giá đã gửi khách hàng. Không sửa được nội dung." (EV-146)
- BR-6: Số báo giá, Ngày báo giá và Khách hàng bắt buộc (EV-045, EV-047, EV-049)
- BR-7: Số báo giá duy nhất trong công ty, do người lập gõ, dạng BG- và 4 đến 8 chữ số (new requirement)
- BR-8: Chỉ gửi được báo giá có ít nhất một dòng (new requirement)
- BR-9: Đơn giá lấy từ Bảng giá lúc thêm dòng; mặt hàng không có trong Bảng giá hoặc giá bằng 0 thì không thêm được (new requirement)
- BR-10: Xóa là lưu trữ (ẩn khỏi danh sách, không mất dữ liệu) và chỉ làm được với báo giá Nháp (EV-112)
- BR-11: Đánh dấu thắng hoặc thua chỉ làm được với báo giá Đã gửi (EV-181, EV-182)
- BR-12: Chỉ Quản lý kinh doanh thêm hoặc sửa Bảng giá (new requirement)

## Reports

- Danh sách báo giá: lọc theo Trạng thái, tìm theo Số báo giá và Khách hàng

## Integrations

- publishes quote.quotation.sent: khi báo giá được gửi
- publishes quote.quotation.won: khi báo giá thắng

## Acceptance tests

- AT-1: Given Ngày báo giá 2026-12-01 và Hiệu lực đến để trống, when lưu nháp, then Hiệu lực đến là 2026-12-16; Given Hiệu lực đến 2026-11-30, when lưu, then app từ chối (BR-1).
- AT-2: Given các dòng có Thành tiền 2.700.000, 3.400.000 và 2.090.000, when thêm đủ ba dòng, then Tổng tiền là 8.190.000; when bỏ dòng 3.400.000, then Tổng tiền là 4.790.000 (BR-2).
- AT-3: Given Số lượng 2, Đơn giá 1.500.000, Chiết khấu % 10, when thêm dòng, then Thành tiền là 2.700.000; Given Số lượng 3, Đơn giá 333.333, Chiết khấu % 5, then Thành tiền là 949.999; Given Số lượng 0,5, Đơn giá 3, Chiết khấu % 0, then Thành tiền là 2 (BR-3).
- AT-4: Given một báo giá nháp, when thêm dòng Chiết khấu % 30, then được nhận; when thêm dòng Chiết khấu % 35, then app từ chối với "Chiết khấu không được vượt quá 30%." (BR-4).
- AT-5: Given một báo giá Đã gửi, when thêm dòng hoặc sửa Khách hàng, then app từ chối với "Báo giá đã gửi khách hàng. Không sửa được nội dung." (BR-5).
- AT-6: Given một báo giá mới không có Khách hàng, when lưu, then app từ chối và chỉ ra Khách hàng (BR-6).
- AT-7: Given đã có BG-0001, when tạo một BG-0001 khác, then app từ chối vì trùng; when tạo BG-1, then app từ chối vì sai dạng (BR-7).
- AT-8: Given một báo giá nháp chưa có dòng, when Gửi khách hàng, then app từ chối (BR-8).
- AT-9: Given mặt hàng 00999 không có trong Bảng giá, when thêm dòng 00999, then app từ chối (BR-9).
- AT-10: Given một báo giá Nháp, when Xóa, then nó biến khỏi danh sách nhưng vẫn còn khi xem cả lưu trữ; Given một báo giá Đã gửi, when Xóa, then app từ chối (BR-10).
- AT-11: Given một báo giá Nháp, when Đánh dấu thắng, then app từ chối; Given một báo giá Đã gửi, when Đánh dấu thắng, then Trạng thái là Thắng (BR-11).
- AT-12: Given Nhân viên kinh doanh, when sửa Bảng giá, then app từ chối vì thiếu quyền; Given Quản lý kinh doanh, when thêm mặt hàng 00123 giá 1.500.000, then được nhận (BR-12).

## Out of scope

- Tổng quan, Báo cáo: bản sau
- Danh mục Khách hàng: Khách hàng là chữ ở bản này, nối danh mục đối tác dùng chung ở bản sau
- Thuế GTGT, gửi email cho khách
- Copying the look, logo or name of the software in the screenshots
