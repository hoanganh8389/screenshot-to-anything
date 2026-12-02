// Synthetic "source software" screens for the two vertical slices and the PoC.
// Both products are fictional and drawn here from scratch (no vendor UI, logo or data is copied).
// Every element a person would read carries data-g="<component>" so the generator can write gold labels
// (text + pixel bbox) straight from the DOM: the benchmark compares extracted observations with them.

const css = `
*{box-sizing:border-box} body{margin:0;font:14px/1.4 "Segoe UI",Arial,sans-serif;color:#1f2937;background:#f3f4f6}
.top{height:48px;background:#334155;color:#fff;display:flex;align-items:center;padding:0 16px;gap:16px}
.top b{font-size:16px} .demo{margin-left:auto;font-size:12px;background:#f59e0b;color:#111;padding:2px 8px;border-radius:4px}
.wrap{display:flex;min-height:752px} nav{width:200px;background:#fff;border-right:1px solid #e5e7eb;padding:12px 0}
nav a{display:block;padding:8px 16px;color:#374151;text-decoration:none} nav a.on{background:#e0e7ff;color:#1e3a8a;font-weight:600}
main{flex:1;padding:20px 24px} h1{font-size:20px;margin:0 0 16px}
.bar{display:flex;gap:8px;align-items:center;margin-bottom:12px} .bar .sp{flex:1}
input,select{font:inherit;padding:6px 8px;border:1px solid #cbd5e1;border-radius:4px;background:#fff}
button{font:inherit;padding:6px 14px;border-radius:4px;border:1px solid #94a3b8;background:#fff;cursor:pointer}
button.pri{background:#1d4ed8;border-color:#1d4ed8;color:#fff} button.dng{color:#b91c1c;border-color:#fca5a5}
table{width:100%;border-collapse:collapse;background:#fff;border:1px solid #e5e7eb} th,td{padding:8px 10px;border-bottom:1px solid #e5e7eb;text-align:left}
th{background:#f8fafc;font-weight:600;font-size:13px} td.n,th.n{text-align:right}
.badge{display:inline-block;padding:1px 8px;border-radius:10px;font-size:12px;background:#e5e7eb}
.badge.sent{background:#dbeafe;color:#1e40af} .badge.won{background:#dcfce7;color:#166534} .badge.posted{background:#dcfce7;color:#166534}
.card{background:#fff;border:1px solid #e5e7eb;border-radius:6px;padding:16px;margin-bottom:16px}
.grid{display:grid;grid-template-columns:160px 1fr 160px 1fr;gap:10px 12px;align-items:center}
.lbl{color:#4b5563;font-size:13px} .val{font-weight:600}
.alert{padding:10px 12px;border-radius:4px;margin-bottom:12px} .alert.err{background:#fee2e2;color:#991b1b;border:1px solid #fecaca}
.alert.info{background:#e0f2fe;color:#075985;border:1px solid #bae6fd}
.tot{display:flex;justify-content:flex-end;gap:24px;padding:10px 0;font-size:15px} .empty{padding:40px;text-align:center;color:#6b7280}
.pager{display:flex;justify-content:flex-end;gap:8px;margin-top:8px;color:#6b7280;font-size:13px}
.req::after{content:" *";color:#b91c1c}
`;

const g = (component, html, attrs = '') => `<span data-g="${component}"${attrs}>${html}</span>`;
const page = ({ lang, app, menu, active, body }) => `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><style>${css}</style></head><body>
<div class="top"><b data-g="app-title">${app}</b><span class="demo" data-g="banner">${lang === 'vi' ? 'DỮ LIỆU MẪU' : 'SAMPLE DATA'}</span></div>
<div class="wrap"><nav>${menu.map((m) => `<a data-g="nav" class="${m === active ? 'on' : ''}">${m}</a>`).join('')}</nav><main>${body}</main></div></body></html>`;

const th = (t, n = false) => `<th data-g="column"${n ? ' class="n"' : ''}>${t}</th>`;
const td = (t, n = false, comp = 'cell') => `<td data-g="${comp}"${n ? ' class="n"' : ''}>${t}</td>`;
const btn = (t, cls = '') => `<button data-g="button" class="${cls}">${t}</button>`;
const lbl = (t, req = false) => `<div class="lbl${req ? ' req' : ''}" data-g="field-label">${t}</div>`;
const inp = (v, w = 220) => `<input data-g="input" value="${v}" style="width:${w}px">`;
const val = (v) => `<div class="val" data-g="value">${v}</div>`;
const badge = (t, c) => `<span class="badge ${c}" data-g="badge">${t}</span>`;

// ---------- Slice A: quotations (Vietnamese) ----------
const A = { lang: 'vi', app: 'Bán Hàng Mẫu', menu: ['Tổng quan', 'Báo giá', 'Bảng giá', 'Khách hàng', 'Báo cáo'] };
const lineHead = `<tr>${th('STT')}${th('Mặt hàng')}${th('Số lượng', true)}${th('Đơn giá', true)}${th('Chiết khấu %', true)}${th('Thành tiền', true)}</tr>`;
const lines = [
  ['1', '00123 · Bàn làm việc', '2', '1.500.000', '10', '2.700.000'],
  ['2', '00456 · Ghế xoay', '4', '850.000', '0', '3.400.000'],
  ['3', '00789 · Tủ hồ sơ', '1', '2.200.000', '5', '2.090.000'],
];
const lineRows = lines.map((l) => `<tr>${td(l[0])}${td(l[1])}${td(l[2], true)}${td(l[3], true)}${td(l[4], true)}${td(l[5], true)}</tr>`).join('');

export const quotation = {
  slice: 'quotation', lang: 'vi',
  screens: [
    { id: 'S01', file: '01-danh-sach-bao-gia.png', title: 'Danh sách báo giá', state: 'list', body: `
      <h1 data-g="heading">Báo giá</h1>
      <div class="bar"><input data-g="search" placeholder="Tìm số báo giá, khách hàng" style="width:280px">
        <select data-g="filter"><option>Trạng thái: Tất cả</option></select><span class="sp"></span>${btn('+ Tạo báo giá', 'pri')}</div>
      <table><tr>${th('Số báo giá')}${th('Khách hàng')}${th('Ngày báo giá')}${th('Hiệu lực đến')}${th('Tổng tiền', true)}${th('Trạng thái')}</tr>
      <tr>${td('BG-0001')}${td('Công ty Mẫu An Bình')}${td('01/12/2026')}${td('16/12/2026')}${td('8.190.000', true)}<td>${badge('Nháp', '')}</td></tr>
      <tr>${td('BG-0002')}${td('Cửa hàng Thử Nghiệm')}${td('28/11/2026')}${td('13/12/2026')}${td('5.100.000', true)}<td>${badge('Đã gửi', 'sent')}</td></tr>
      <tr>${td('BG-0003')}${td('Công ty Mẫu An Bình')}${td('20/11/2026')}${td('05/12/2026')}${td('12.400.000', true)}<td>${badge('Thắng', 'won')}</td></tr></table>
      <div class="pager" data-g="pager">1–3 / 3</div>` },
    { id: 'S02', file: '02-tao-bao-gia.png', title: 'Tạo báo giá', state: 'create', body: `
      <h1 data-g="heading">Tạo báo giá</h1>
      <div class="card"><div class="grid">${lbl('Số báo giá', true)}${inp('BG-0004')}${lbl('Khách hàng', true)}${inp('Công ty Mẫu An Bình')}
        ${lbl('Ngày báo giá', true)}${inp('02/12/2026')}${lbl('Hiệu lực đến')}${inp('17/12/2026')}</div></div>
      <table>${lineHead}<tr>${td('1')}<td>${inp('00123 · Bàn làm việc', 200)}</td><td class="n">${inp('2', 60)}</td>${td('1.500.000', true)}<td class="n">${inp('10', 60)}</td>${td('2.700.000', true)}</tr></table>
      <div class="bar" style="margin-top:8px">${btn('+ Thêm dòng')}<span class="sp"></span>${btn('Hủy')}${btn('Lưu nháp', 'pri')}</div>` },
    { id: 'S03', file: '03-chi-tiet-bao-gia-nhap.png', title: 'Chi tiết báo giá BG-0001', state: 'detail', body: `
      <h1 data-g="heading">Báo giá BG-0001 ${badge('Nháp', '')}</h1>
      <div class="card"><div class="grid">${lbl('Khách hàng')}${val('Công ty Mẫu An Bình')}${lbl('Người lập')}${val('Nhân viên A')}
        ${lbl('Ngày báo giá')}${val('01/12/2026')}${lbl('Hiệu lực đến')}${val('16/12/2026')}</div></div>
      <table>${lineHead}${lineRows}</table>
      <div class="tot"><span data-g="total-label">Tổng cộng</span><b data-g="total-value">8.190.000</b></div>
      <div class="bar">${btn('Sửa')}${btn('Xóa', 'dng')}<span class="sp"></span>${btn('Gửi khách hàng', 'pri')}</div>` },
    { id: 'S04', file: '04-loi-chiet-khau.png', title: 'Lỗi chiết khấu', state: 'error', body: `
      <h1 data-g="heading">Sửa báo giá BG-0001</h1>
      <div class="alert err" data-g="alert">Chiết khấu không được vượt quá 30%.</div>
      <table>${lineHead}<tr>${td('1')}${td('00123 · Bàn làm việc')}<td class="n">${inp('2', 60)}</td>${td('1.500.000', true)}<td class="n">${inp('35', 60)}</td>${td('—', true)}</tr></table>
      <div class="bar" style="margin-top:8px"><span class="sp"></span>${btn('Hủy')}${btn('Lưu nháp', 'pri')}</div>` },
    { id: 'S05', file: '05-bao-gia-da-gui.png', title: 'Báo giá đã gửi', state: 'after-action', body: `
      <h1 data-g="heading">Báo giá BG-0001 ${badge('Đã gửi', 'sent')}</h1>
      <div class="alert info" data-g="alert">Báo giá đã gửi khách hàng. Không sửa được nội dung.</div>
      <div class="card"><div class="grid">${lbl('Khách hàng')}${val('Công ty Mẫu An Bình')}${lbl('Người lập')}${val('Nhân viên A')}
        ${lbl('Ngày báo giá')}${val('01/12/2026')}${lbl('Hiệu lực đến')}${val('16/12/2026')}</div></div>
      <table>${lineHead}${lineRows}</table>
      <div class="tot"><span data-g="total-label">Tổng cộng</span><b data-g="total-value">8.190.000</b></div>
      <div class="bar"><span class="sp"></span>${btn('Đánh dấu thua', 'dng')}${btn('Đánh dấu thắng', 'pri')}</div>` },
    { id: 'S06', file: '06-danh-sach-trong.png', title: 'Danh sách báo giá trống', state: 'empty', body: `
      <h1 data-g="heading">Báo giá</h1>
      <div class="bar"><input data-g="search" placeholder="Tìm số báo giá, khách hàng" style="width:280px"><select data-g="filter"><option>Trạng thái: Thắng</option></select><span class="sp"></span>${btn('+ Tạo báo giá', 'pri')}</div>
      <table><tr>${th('Số báo giá')}${th('Khách hàng')}${th('Ngày báo giá')}${th('Hiệu lực đến')}${th('Tổng tiền', true)}${th('Trạng thái')}</tr></table>
      <div class="empty" data-g="empty-state">Không có báo giá nào khớp bộ lọc.</div>` },
  ].map((s) => ({ ...s, html: page({ ...A, active: 'Báo giá', body: s.body }) })),
};

// ---------- Slice B: stock (English) ----------
const B = { lang: 'en', app: 'Demo Stock', menu: ['Dashboard', 'Items', 'Receipts', 'Issues', 'Stock card'] };
export const inventory = {
  slice: 'inventory', lang: 'en',
  screens: [
    { id: 'S01', file: '01-items.png', title: 'Items', state: 'list', active: 'Items', body: `
      <h1 data-g="heading">Items</h1>
      <div class="bar"><input data-g="search" placeholder="Search code or name" style="width:260px"><span class="sp"></span>${btn('+ New item', 'pri')}</div>
      <table><tr>${th('Item code')}${th('Name')}${th('Unit')}${th('Warehouse')}${th('On hand', true)}</tr>
      <tr>${td('P-100')}${td('Printer paper A4')}${td('box')}${td('Main')}${td('12', true)}</tr>
      <tr>${td('P-200')}${td('Toner cartridge')}${td('pcs')}${td('Main')}${td('5', true)}</tr>
      <tr>${td('P-300')}${td('Stapler')}${td('pcs')}${td('Main')}${td('0', true)}</tr></table>
      <div class="pager" data-g="pager">1–3 of 3</div>` },
    { id: 'S02', file: '02-new-receipt.png', title: 'New goods receipt', state: 'create', active: 'Receipts', body: `
      <h1 data-g="heading">New goods receipt</h1>
      <div class="card"><div class="grid">${lbl('Receipt no.', true)}${inp('GR-0007')}${lbl('Date', true)}${inp('2026-12-02')}
        ${lbl('Warehouse', true)}${inp('Main')}${lbl('Supplier')}${inp('Sample Supplies Ltd')}</div></div>
      <table><tr>${th('Item code')}${th('Name')}${th('Quantity', true)}</tr>
      <tr><td>${inp('P-100', 120)}</td>${td('Printer paper A4')}<td class="n">${inp('20', 70)}</td></tr></table>
      <div class="bar" style="margin-top:8px">${btn('+ Add line')}<span class="sp"></span>${btn('Cancel')}${btn('Post receipt', 'pri')}</div>` },
    { id: 'S03', file: '03-receipt-posted.png', title: 'Goods receipt GR-0007', state: 'after-action', active: 'Receipts', body: `
      <h1 data-g="heading">Goods receipt GR-0007 ${badge('Posted', 'posted')}</h1>
      <div class="alert info" data-g="alert">Receipt posted. Stock on hand updated. Posted receipts cannot be edited.</div>
      <div class="card"><div class="grid">${lbl('Date')}${val('2026-12-02')}${lbl('Warehouse')}${val('Main')}${lbl('Supplier')}${val('Sample Supplies Ltd')}${lbl('Posted by')}${val('Clerk B')}</div></div>
      <table><tr>${th('Item code')}${th('Name')}${th('Quantity', true)}</tr><tr>${td('P-100')}${td('Printer paper A4')}${td('20', true)}</tr></table>` },
    { id: 'S04', file: '04-issue-error.png', title: 'New goods issue', state: 'error', active: 'Issues', body: `
      <h1 data-g="heading">New goods issue</h1>
      <div class="alert err" data-g="alert">Quantity exceeds stock on hand (5) for P-200.</div>
      <div class="card"><div class="grid">${lbl('Issue no.', true)}${inp('GI-0003')}${lbl('Date', true)}${inp('2026-12-02')}
        ${lbl('Warehouse', true)}${inp('Main')}${lbl('Reason')}${inp('Office use')}</div></div>
      <table><tr>${th('Item code')}${th('Name')}${th('Quantity', true)}</tr><tr><td>${inp('P-200', 120)}</td>${td('Toner cartridge')}<td class="n">${inp('8', 70)}</td></tr></table>
      <div class="bar" style="margin-top:8px"><span class="sp"></span>${btn('Cancel')}${btn('Post issue', 'pri')}</div>` },
    { id: 'S05', file: '05-stock-card.png', title: 'Stock card P-100', state: 'report', active: 'Stock card', body: `
      <h1 data-g="heading">Stock card · P-100 Printer paper A4</h1>
      <table><tr>${th('Date')}${th('Document')}${th('In', true)}${th('Out', true)}${th('Balance', true)}</tr>
      <tr>${td('2026-11-20')}${td('GR-0005')}${td('10', true)}${td('', true)}${td('10', true)}</tr>
      <tr>${td('2026-11-25')}${td('GI-0002')}${td('', true)}${td('8', true)}${td('2', true)}</tr>
      <tr>${td('2026-11-28')}${td('GR-0006')}${td('10', true)}${td('', true)}${td('12', true)}</tr>
      <tr>${td('2026-12-02')}${td('GR-0007')}${td('20', true)}${td('', true)}${td('32', true)}</tr></table>` },
  ].map((s) => ({ ...s, html: page({ ...B, active: s.active, body: s.body }) })),
};

export const SLICES = [quotation, inventory];
