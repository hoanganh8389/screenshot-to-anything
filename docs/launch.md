# Launch kit

Every claim below is backed by [BENCHMARKS.md](../BENCHMARKS.md) or a test. The 90% figure always carries "target". No install counts, no stars, no "production-ready".

## Demo script (30 to 60 seconds, synthetic data only)

1. (5 s) A folder of 6 screenshots of a quotation tool (the fictional "Bán Hàng Mẫu"). Caption: "The software I rent."
2. (10 s) In Claude Code: "Rebuild the software in ./screenshots as my own app with the screenshot-to-anything skill." The agent reads the images and runs `s2a extract`: "3 screens · formula Thành tiền = Số lượng × Đơn giá × (1 − Chiết khấu %) holds on 3 / 3 rows".
3. (10 s) `questions.md` on screen; the person answers 3 of them ("Discount limit 30 allowed?" "Yes, 30 included").
4. (5 s) `s2a confirm` typed by the person; `s2a check`: READY.
5. (15 s) The rebuilt app in the browser: add three lines, total 8.190.000, discount 35 refused with the same message, "Gửi khách hàng" locks it.
6. (5 s) `s2a verify`: VERIFIED · 12 / 12 acceptance tests · then `git log` of the new repo. End card: "Screenshot it. Rebuild it. Own it. · Powered by OpenSilk".

Record from the examples in this repo; never show a real vendor's screens or real data.

## Copy

**GitHub description:** Screenshot to app: rebuild the business software you rent from screenshots of it, with evidence and your confirmation, on OpenSilk with Claude Code, Cursor or Codex. Start with 90% done (target). Just add your screenshots.

**X / Threads (en):**
SaaS is done? Maybe renting software forever is done.
Screenshot the software you rent → your coding agent reads it → you confirm the rules it found → your own app on OpenSilk, with a real database and tests.
Not a UI copy. Formulas checked on every row, questions for what screens can't show, nothing built until you confirm.
Open source: github.com/hoanganh8389/screenshot-to-anything

**Facebook (vi):**
Đang thuê phần mềm mỗi tháng? Chụp màn hình nó lại.
Screenshot to Anything đọc ảnh như bằng chứng, tìm ra công thức (thử trên từng dòng), hỏi bạn những gì ảnh không thể hiện, chờ bạn xác nhận, rồi dựng app của riêng bạn trên OpenSilk: CSDL thật, luật thật, test thật.
Không chép giao diện, không chép logo, không đoán thay bạn. Bắt đầu với 90% đã hoàn tất (mục tiêu), chỉ cần thêm ảnh chụp.
Mã nguồn mở: github.com/hoanganh8389/screenshot-to-anything

## Measure

Completed builds that reach VERIFIED, synthetic workflows contributed (issue template "Synthetic workflow"), upstream gaps closed, organic skill installs as skills.sh reports them. Not stars.

## Attribution in generated repos

Optional, never forced: a line "Rebuilt from screenshots with Screenshot to Anything · Clone Everything · OpenSilk". Share the sanitized business document and tests, never the source screenshots or private data.
