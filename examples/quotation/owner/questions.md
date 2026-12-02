# Questions

<!-- Answers of the (fictional) owner of the synthetic example. Confirmation is SIMULATED. -->

| Id | Impact | Question | Evidence | Answer |
| --- | --- | --- | --- | --- |
| Q1 | workflow | Báo giá: how does a record become "Thắng", and from which status? | EV-214 EV-182 | Từ Đã gửi, bấm Đánh dấu thắng (BR-11). |
| Q2 | workflow | BR-1: is "Hiệu lực đến = Ngày báo giá + 15 days" a default people can change, or always computed? | EV-201 EV-012 EV-013 | Mặc định, người lập được đổi nhưng không trước Ngày báo giá (BR-1). |
| Q3 | money | BR-2: is the total exactly the sum of the lines, or are tax, shipping or discounts added? | EV-206 | Đúng bằng tổng các dòng, chưa thuế; thuế ngoài phạm vi (BR-2). |
| Q4 | money | BR-3: is "Thành tiền = Số lượng × Đơn giá × (1 − Chiết khấu %)" the rule? How is it rounded (whole units, 2 decimals), and is tax included? | EV-207 EV-085 EV-086 | Đúng, làm tròn tới đồng, nửa đồng lên, chưa thuế (BR-3). |
| Q5 | money | BR-4: the screenshot shows "Chiết khấu không được vượt quá 30%.". What exactly is checked, and is the limit itself allowed? | EV-122 | Chiết khấu % của từng dòng, 0 đến 30, được bằng 30 (BR-4). |
| Q6 | data-loss | BR-5: after this action, what is locked? Can anyone still change or cancel it? | EV-146 | Khoá cả thông tin và dòng; chỉ còn Đánh dấu thắng / thua (BR-5, BR-11). |
| Q7 | identity | Báo giá · Số báo giá: is it unique? Typed by people or generated, and in which format? | EV-012 EV-018 | Duy nhất, người lập gõ, dạng BG-0001 (BR-7). |
| Q8 | identity | Báo giá · Khách hàng: is it the shared customer list, or free text? | EV-013 EV-019 | Chữ ở bản này; nối danh mục dùng chung sau (Out of scope). |
| Q9 | money | Báo giá · Tổng tiền: typed by people, or computed from other records (which ones)? | EV-016 EV-022 | Tính từ các dòng (BR-2). |
| Q10 | identity | Báo giá · Người lập: is it the shared employee list, or free text? | EV-081 EV-082 | Người đang đăng nhập. |
| Q11 | money | Báo giá · Đơn giá is shown on the form but not typed there: where does it come from (a price list, another record), and can people change it? | EV-056 EV-062 EV-126 | Từ Bảng giá lúc thêm dòng; người lập không sửa được (BR-9). |
| Q12 | money | Which currency, and how many decimals are kept for Tổng tiền, Đơn giá, Thành tiền? | EV-016 EV-056 EV-058 EV-088 EV-090 | VND, không số lẻ (BR-3). |
| Q13 | security | Báo giá: who can see and change which records (their own, their branch, everything)? Who can Tạo báo giá, Thêm dòng, Hủy, Lưu nháp? | EV-011 EV-065 EV-066 EV-067 EV-111 EV-112 | Cả công ty thấy và sửa mọi báo giá; Bảng giá chỉ quản lý sửa (Users and roles, BR-12). |
| Q14 | data-loss | Báo giá: what does "Xóa" do: delete for good, or archive? In which statuses is it allowed? | EV-112 | Lưu trữ, chỉ báo giá Nháp (BR-10). |
| Q15 | workflow | Báo giá: what happens when "Sửa" is pressed? It was not captured. | EV-111 | Mở form sửa báo giá Nháp (BR-5 khoá các trạng thái khác). |
| Q16 | workflow | Báo giá: what happens when "Đánh dấu thua" is pressed? It was not captured. | EV-181 | Đã gửi chuyển sang Thua (BR-11). |
| Q17 | ui | "Tổng quan" is in the menu but was not captured: in scope or not? | EV-003 EV-039 EV-070 EV-116 EV-139 EV-185 | Ngoài phạm vi. |
| Q18 | ui | "Bảng giá" is in the menu but was not captured: in scope or not? | EV-005 EV-041 EV-072 EV-118 EV-141 EV-187 | Trong phạm vi, tối giản: mã, tên, đơn giá (BR-9, BR-12). |
| Q19 | ui | "Khách hàng" is in the menu but was not captured: in scope or not? | EV-006 EV-042 EV-073 EV-119 EV-142 EV-188 | Ngoài phạm vi ở bản này. |
| Q20 | ui | "Báo cáo" is in the menu but was not captured: in scope or not? | EV-007 EV-043 EV-074 EV-120 EV-143 EV-189 | Ngoài phạm vi. |
