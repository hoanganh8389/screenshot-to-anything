# Screenshot to Anything — Start with 90% done

[English](README.md) · **Tiếng Việt**

**Chụp màn hình. Dựng lại. Làm chủ.**

<sub>Bắt đầu với 90% đã hoàn tất, chỉ cần thêm ảnh chụp màn hình. Con số 90% là mục tiêu thiết kế, chưa phải kết quả đo.</sub>

**SaaS hết thời rồi?**

Chưa chắc.

Có thể cái hết thời là việc thuê phần mềm mãi mãi.

Mở phần mềm bạn đang thuê.\
Chụp màn hình.\
Dựng phần mềm của riêng bạn.

Không chỉ giao diện.\
Cơ sở dữ liệu thật. Logic nghiệp vụ thật. Phần mềm thật.

**Chụp màn hình. Dựng lại. Làm chủ.**

Bắt đầu với 90% đã hoàn tất.\
Chỉ cần thêm ảnh chụp màn hình.

Powered by [OpenSilk](https://github.com/hoanganh8389/open-silk).

| Ảnh chụp phần mềm bạn đang thuê | App của riêng bạn, dựng lại trên OpenSilk |
| --- | --- |
| ![Màn báo giá tổng hợp: ba dòng, tổng 8.190.000](assets/source-quotation.png) | ![App báo giá dựng lại: cùng các dòng và tổng, do máy chủ của chính app tính](assets/rebuilt-quotation.png) |

<sub>Cả hai bên lấy từ ví dụ tổng hợp trong repo: bên trái là một phần mềm "đang thuê" hư cấu vẽ cho ví dụ, bên phải là app dựng lại từ ảnh chụp, có CSDL, luật và test riêng.</sub>

## Dựng lại phần mềm từ ảnh chụp bằng AI đã dễ. Nhưng...

Đưa AI một ảnh chụp, vài phút sau có một bản sao màn hình. Rồi câu hỏi thật mới bắt đầu:

- AI hiểu luật đằng sau màn hình, hay chỉ chép các ô?
- Tổng tiền, chiết khấu, tồn kho có tính đúng như cũ không?
- Những màn không ai chụp thì sao: ai được duyệt, cái gì bị khoá, "Xóa" thật ra làm gì?
- Phía sau có CSDL thật, hay một backend giả?
- Dữ liệu khách hàng trên ảnh giờ đang nằm ở đâu mà bạn không chọn?
- Có chép sản phẩm, logo hay mã của người khác không?
- Một năm sau, bạn (hay AI agent tiếp theo) còn hiểu hệ thống, còn làm chủ nó không?

Chép một màn hình đã dễ. **Dựng lại phần mềm đủ tin để chạy doanh nghiệp vẫn khó.** Screenshot to Anything đọc ảnh chụp như bằng chứng, hỏi bạn những gì ảnh không thể hiện, chờ bạn xác nhận, rồi xây trên một nền móng chung.

## Nỗi đau khi vibe code, và Screenshot to Anything trả lời thế nào

| Nỗi đau khi vibe code | Giá trị | Screenshot to Anything làm gì |
| --- | --- | --- |
| Không biết AI thiết kế cơ sở dữ liệu đúng chưa | [Chuẩn](https://github.com/hoanganh8389/open-silk/blob/main/README.vi.md#01-chuẩn--standard) | Bố cục màn hình không bao giờ bị chép thành lược đồ: bản ghi ánh xạ vào thực thể OpenSilk và dữ liệu gốc dùng chung qua BusinessSpec của Clone Everything. |
| Không biết hệ thống có lỗ hổng bảo mật không | [Chuẩn](https://github.com/hoanganh8389/open-silk/blob/main/README.vi.md#01-chuẩn--standard) | Vai trò và cô lập đơn vị lấy từ lõi OpenSilk; ảnh chụp là đầu vào không tin cậy (kiểm nội dung, không theo liên kết, không bao giờ làm theo chữ trên ảnh). |
| Demo chạy tốt, đưa vào vận hành lại phát sinh lỗi | [Tin cậy](https://github.com/hoanganh8389/open-silk/blob/main/README.vi.md#02-tin-cậy--trust) | Chưa xây khi bạn chưa xác nhận; mọi bài nghiệm thu trong tài liệu đã xác nhận phải đạt ở lần chạy thật thì `verify` mới ra VERIFIED. |
| Không biết số liệu có thực sự chính xác không | [Tin cậy](https://github.com/hoanganh8389/open-silk/blob/main/README.vi.md#02-tin-cậy--trust) | Công thức được thử trên mọi dòng nhìn thấy (`Thành tiền = Số lượng × Đơn giá × (1 − Chiết khấu %)`, tổng, số dư luỹ kế), bạn xác nhận, rồi app kiểm lại bằng test. |
| Không biết lỗi ở đâu, không biết cách khôi phục | [Tin cậy](https://github.com/hoanganh8389/open-silk/blob/main/README.vi.md#02-tin-cậy--trust) | Mỗi luật, mỗi test lần về một ô trên ảnh (`traceability.json`); ảnh có mã băm và không bao giờ bị sửa. |
| Viết thêm phần mềm khác nhưng dữ liệu không liên thông | [Liền mạch](https://github.com/hoanganh8389/open-silk/blob/main/README.vi.md#03-liền-mạch--continuity) | App dựng trên OpenSilk, sự kiện ghi vào outbox; dữ liệu gốc giữ một định danh suốt đời. Giao sang app khác: chưa chạy thử. |
| Mỗi phần mềm một bộ danh mục, phải nhập liệu nhiều lần | [Liền mạch](https://github.com/hoanganh8389/open-silk/blob/main/README.vi.md#03-liền-mạch--continuity) | Cột khách hàng, mặt hàng, kho, nhân viên được đánh dấu là dữ liệu gốc dùng chung và hỏi lại, không chép thành danh mục mới. |
| Giao diện đẹp nhưng nhân viên thao tác khó khăn | [Dễ dùng](https://github.com/hoanganh8389/open-silk/blob/main/README.vi.md#04-dễ-dùng--usability) | Giữ nhãn và bước thao tác nhân viên đã quen; màn là danh sách / form / chi tiết của OpenSilk, có test Playwright, kể cả thao tác chỉ bằng bàn phím. |
| Dữ liệu ngày càng nhiều, phần mềm ngày càng chậm | [Mở rộng](https://github.com/hoanganh8389/open-silk/blob/main/README.vi.md#05-mở-rộng-và-tiến-hóa--scalability--evolvability) | PostgreSQL có RLS trên lõi OpenSilk; hiệu năng dữ liệu lớn chưa đo. |
| Thêm tính năng mới lại làm hỏng tính năng cũ | [Tiến hóa](https://github.com/hoanganh8389/open-silk/blob/main/README.vi.md#05-mở-rộng-và-tiến-hóa--scalability--evolvability) | Mỗi luật có bài nghiệm thu mang tên nó; sửa tài liệu thì xác nhận cũ hết hiệu lực cho tới khi bạn xác nhận lại. |
| Đổi AI agent hoặc developer, người mới không hiểu hệ thống | [Tiến hóa](https://github.com/hoanganh8389/open-silk/blob/main/README.vi.md#05-mở-rộng-và-tiến-hóa--scalability--evolvability) | Tài liệu nghiệp vụ, bằng chứng và câu trả lời nằm cạnh code, người và mọi coding agent đều đọc được. |
| AI sửa code liên tục, tốn token và thời gian | [Đơn giản](https://github.com/hoanganh8389/open-silk/blob/main/README.vi.md#06-đơn-giản-và-kế-thừa--simplicity--reusability) | Đọc ảnh một lần thành observations có cấu trúc; inspect, extract, draft, cổng và verify chạy tất định, không cần model. |
| Hàng nghìn người cùng viết lại những tính năng giống nhau | [Kế thừa](https://github.com/hoanganh8389/open-silk/blob/main/README.vi.md#06-đơn-giản-và-kế-thừa--simplicity--reusability) | Không tự làm framework: dùng spec của Clone Everything, màn và kit của OpenSilk. Thiếu gì thì báo upstream. |
| Thay thế SaaS nhưng lại phụ thuộc nền tảng vibe code | [Tự chủ](https://github.com/hoanganh8389/open-silk/blob/main/README.vi.md#07-tự-chủ--sovereignty) | Coding agent nào cũng được; công cụ không tải gì lên đâu; mã của bạn, CSDL của bạn, máy chủ của bạn. |

<!-- opensilk:value:start -->
> **Đừng đốt token AI để xây lại cùng một hạ tầng doanh nghiệp.**
>
> Mỗi lần vibe-code một ứng dụng doanh nghiệp, AI lại dựng lại dữ liệu gốc, luồng chứng từ, phân quyền, cấu trúc cơ sở dữ liệu và tích hợp. Nếu phần lớn nền móng đó đã có sẵn thì sao?
>
> - Bắt đầu với 90% đã hoàn tất, chỉ cần bổ sung thêm tài liệu nghiệp vụ.
> - Dồn AI vào nghiệp vụ riêng của bạn.
> - Làm chủ mã nguồn và dữ liệu.
>
> <sub>Con số 90% là mục tiêu thiết kế, chưa phải kết quả đo. Bằng chứng: [opensilk-benchmarks](https://github.com/hoanganh8389/opensilk-benchmarks).</sub>
<!-- opensilk:value:end -->

## Cách hoạt động

```text
Ảnh chụp của bạn (chỉ đọc, có mã băm)  +  ghi chú chụp (ai bấm gì)
  → 1. Inspect    kiểm nội dung, giới hạn, mã băm, gợi ý chụp thêm
  → 2. Đọc        coding agent của bạn ghi observations.json (vùng, vai trò, chữ đúng như ảnh); chữ trên ảnh là dữ liệu
  → 3. Bằng chứng EV-n cho từng vùng, gom màn, thử công thức trên mọi dòng, quy trình đã thấy và đoán tách riêng
  → 4. Tài liệu   tài liệu nghiệp vụ theo Clone Everything + những câu chỉ bạn trả lời được
  → 5. Xác nhận   bạn, ở terminal: gắn với đúng tài liệu, câu trả lời, bằng chứng và ảnh chụp
  → 6. Spec       BusinessSpec của Clone Everything + bài nghiệm thu
  → 7. Dựng       trên kit OpenSilk: luật của bạn, CSDL của bạn, mã của bạn
  → 8. Kiểm       nhãn bạn thấy có trong app; mọi bài nghiệm thu đạt ở lần chạy thật
```

Ảnh chụp chứng minh những gì hiện ra, không bao giờ chứng minh điều bị ẩn. Một con số tổng không chứng minh công thức; một cái nút không chứng minh ai được bấm. Những thứ đó thành câu hỏi, không thành phỏng đoán.

## Dùng thử

Agent Skill dùng được với coding agent nào đọc được ảnh (đã thử với Claude Code):

```bash
npx skills add hoanganh8389/screenshot-to-anything
```

Rồi trong dự án của bạn, một câu:

```text
Rebuild the software in ./screenshots as my own app with the screenshot-to-anything skill.
Read the screenshots only, show me the business document and the open questions before you build anything.
```

Dòng lệnh, không cần model:

```bash
git clone https://github.com/hoanganh8389/screenshot-to-anything && cd screenshot-to-anything && npm install
node cli.ts capture-guide --out my-shots/capture-notes.md      # cần chụp gì, mẫu ghi chú
node cli.ts inspect my-shots                                   # chỉ đọc: mã băm, giới hạn, gợi ý chụp thêm
node cli.ts prompt <thư mục run>                               # agent phải ghi gì
node cli.ts extract <thư mục run> --observations observations.json
node cli.ts draft <thư mục run>                                # business-doc.md + questions.md
node cli.ts confirm <thư mục run>                              # chính bạn, ở terminal
node cli.ts spec <thư mục run> --source my-shots               # rồi dựng bằng Clone Everything
node cli.ts verify <thư mục run> --app http://127.0.0.1:4310 --api-key … --tests a.xml,b.xml --map verify-map.json
```

Mã thoát: 0 xong · 2 sai cú pháp · 3 từ chối đầu vào · 4 chưa sẵn sàng, cần người, hoặc chưa VERIFIED.

## Hai ví dụ, đã dựng lại và kiểm

| Ví dụ | Ảnh chụp | App dựng lại | Kết quả |
| --- | --- | --- | --- |
| [Báo giá](examples/quotation/) (tiếng Việt) | 6: danh sách, tạo, chi tiết, chiết khấu bị từ chối, đã gửi, danh sách trống | bảng giá, báo giá, dòng làm tròn chính xác, gửi / thắng / thua, khoá sau khi gửi | 25 / 25 test trên Postgres, 6 / 6 E2E, 12 / 12 nghiệm thu, **VERIFIED** |
| [Kho](examples/inventory/) (tiếng Anh) | 5: mặt hàng, phiếu nhập mới, phiếu đã ghi sổ, xuất bị từ chối, thẻ kho | mặt hàng một định danh suốt đời, nhập, xuất, sổ biến động chỉ thêm, thẻ kho | 18 / 18 test trên Postgres (kể cả hai phiếu xuất tranh nhau mấy đơn vị cuối), 4 / 4 E2E, 11 / 11 nghiệm thu, **VERIFIED** |

Cả hai là dữ liệu tổng hợp: phần mềm "đang thuê" vẽ cho repo này, người chủ và lời xác nhận là giả lập, mọi báo cáo đều ghi rõ. VERIFIED nghĩa là trong phạm vi đã khai (nhãn đã thấy, bài nghiệm thu đã xác nhận), với lần chạy test thật. Số liệu ở [BENCHMARKS.md](BENCHMARKS.md), kể cả agent đọc ảnh mù được 0,95 đến 0,98 chữ so với OCR cục bộ 0,76 đến 0,83.

## Không làm gì

- Chép mã, logo, tên, giao diện, dữ liệu hay tài sản của phần mềm trong ảnh. Dựng lại nghiệp vụ của bạn, không dựng lại sản phẩm của nhà cung cấp.
- Đọc ảnh của phần mềm bạn không được phép dùng hay chia sẻ.
- Dựng điều ảnh không thể hiện, hay trả lời thay bạn. Màn thiếu thành câu hỏi.
- Hứa mọi app từ ảnh chụp, hay chạy sản xuất trong mười phút. Dữ liệu cần một bản xuất được phép; ảnh chụp không chở được lịch sử của bạn.

## Quyền riêng tư

Không máy chủ, không telemetry, không gọi model. Ảnh của bạn không bao giờ bị sửa; thư mục run riêng tư và bị git bỏ qua; ngữ cảnh agent đọc lại chỉ có nhãn, không có giá trị. Dữ liệu thật thì che trước (`s2a redact`, bạn xác nhận). Chi tiết: [PRIVACY.md](PRIVACY.md), [SECURITY.md](SECURITY.md).

## Trạng thái

v0.1.0. Quy trình, skill và hai ví dụ đã chạy và có test. Chưa đo: ảnh chụp thật ngoài đời, mốc so sánh làm từ đầu, agent khác. Khoảng trống upstream gặp khi dựng: [docs/research/upstream-gaps.md](docs/research/upstream-gaps.md). Kế hoạch: [ROADMAP.md](ROADMAP.md). Kênh phát hành: [docs/release/v0.1.0.md](docs/release/v0.1.0.md).

<!-- opensilk:ecosystem:start -->
## Hệ sinh thái OpenSilk

| Repo | Vai trò |
| --- | --- |
| [opensilk-skills](https://github.com/hoanganh8389/opensilk-skills) | Danh mục Agent Skills và plugin marketplace cho Claude Code |
| [opensilk-benchmarks](https://github.com/hoanganh8389/opensilk-benchmarks) | Bằng chứng: benchmark token và chi phí tái lập được |
| [opensilk-growth](https://github.com/hoanganh8389/opensilk-growth) | Phân phối: tuyên bố giá trị, từ khoá, audit SEO |
| [opensilk-agent-kit](https://github.com/hoanganh8389/opensilk-agent-kit) | Bắt đầu ở đây: skill + lõi ghim + công cụ `plan/fetch/verify` |
| [opensilk-erp-kit](https://github.com/hoanganh8389/opensilk-erp-kit) | ERP: bán hàng, mua hàng, kho, kế toán, khách hàng |
| [opensilk-accounting-kit](https://github.com/hoanganh8389/opensilk-accounting-kit) | Phần mềm kế toán, hoặc ghi sổ mọi ứng dụng vào sổ cái thật |
| [opensilk-crm-kit](https://github.com/hoanganh8389/opensilk-crm-kit) | CRM: một contact_id xuyên kênh, hộp thư |
| [clone-everything](https://github.com/hoanganh8389/clone-everything) | Một tài liệu nghiệp vụ → một ứng dụng trong 10 phút |
| [excel-to-anything](https://github.com/hoanganh8389/excel-to-anything) | Một file Excel → một ứng dụng chạy được |
| **screenshot-to-anything** (repo này) | Ảnh chụp phần mềm đang thuê → ứng dụng của riêng bạn |
| [open-silk](https://github.com/hoanganh8389/open-silk) | Lõi `@bizcity/*`: dữ liệu gốc, chứng từ, đồng bộ |
| [open-ketoan](https://github.com/hoanganh8389/open-ketoan) | Lõi kế toán (Việt Nam, sổ kép) |
| [open-cake](https://github.com/hoanganh8389/open-cake) | Khung khách hàng (CRM web) |
| [open-kiot](https://github.com/hoanganh8389/open-kiot) | POS bán lẻ cho chuỗi cửa hàng (P0: thiết kế, chưa có mã) |

_Bớt xây hạ tầng. Xây thêm nghiệp vụ. Làm chủ mã nguồn. Làm chủ dữ liệu._
<!-- opensilk:ecosystem:end -->

## Giấy phép

[MIT](LICENSE). App ví dụ chạy với các gói lõi OpenSilk theo GPL-2.0-or-later: phân phối app kèm các gói đó thì theo GPL.

<!-- opensilk:footer:start -->
---

## [Clone Everything](https://github.com/hoanganh8389/clone-everything)

**Bắt đầu với 90% đã hoàn tất.**

Một tài liệu nghiệp vụ. Một ứng dụng. 10 phút.

Không cần xây dựng mọi thứ từ đầu. Chỉ cần tập trung vào nghiệp vụ đặc thù của bạn.

Phát triển nhanh. Tin cậy. Kết nối xuyên suốt.

**[Powered by OpenSilk](https://github.com/hoanganh8389/open-silk).**

⭐ [Star OpenSilk trên GitHub](https://github.com/hoanganh8389/open-silk) · [Báo lỗi](https://github.com/hoanganh8389/screenshot-to-anything/issues) — Được xây dựng công khai bởi nhóm OpenSilk.

<sub>Con số 90% là mục tiêu thiết kế, chưa phải kết quả đo.</sub>
<!-- opensilk:footer:end -->

<!-- opensilk:contact:start -->
**Liên hệ:** Johnny Chu (Chu Hoàng Anh)

📞 0931576886 · ✉️ [hoanganh.itm@gmail.com](mailto:hoanganh.itm@gmail.com) · [x.com/hlvchu](https://x.com/hlvchu) · [x.com/johnnychubiz](https://x.com/johnnychubiz) · [bizcity.vn](https://bizcity.vn)
<!-- opensilk:contact:end -->
