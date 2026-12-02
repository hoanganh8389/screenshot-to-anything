// "Dòng báo giá": the lines of one quotation, under the core's detail screen (slot detail:quote.quotation:after-info).
// Columns and the total row use the labels seen on the screenshots; amounts come from the server (BR-2, BR-3),
// never computed here. A locked quotation (BR-5) shows the lines without the add / remove controls.
import { createElement as h, useEffect, useState } from 'react';

const money = (v) => new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 0 }).format(Number(v));
const num = (v) => new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 4 }).format(Number(v));

export function LinesPanel({ record, call }) {
  const id = String(record?.id ?? '');
  const [data, setData] = useState(null);
  const [items, setItems] = useState([]);
  const [err, setErr] = useState(null);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ itemCode: '', qty: '1', discount: '0' });
  const load = () => call('quote.line.list', { quotation: id }).then(setData, setErr);
  // reload when the header changes status (Gửi khách hàng, Đánh dấu thắng / thua run on the core's detail screen)
  useEffect(() => { if (id) load(); }, [id, record?.status]);
  useEffect(() => { call('quote.price-item.list', { limit: 200 }).then((r) => setItems(r.data ?? r.items ?? []), () => setItems([])); }, []);
  const changed = (r) => { setData(r); setErr(null); dispatchEvent(new Event('quote:changed')); };
  const add = (e) => {
    e.preventDefault(); setBusy(true); setErr(null);
    call('quote.line.add', { quotation: id, itemCode: form.itemCode, qty: form.qty, discount: form.discount || '0' })
      .then((r) => { setForm({ itemCode: '', qty: '1', discount: '0' }); changed(r); }, setErr).finally(() => setBusy(false));
  };
  const remove = (lineNo) => { setBusy(true); call('quote.line.remove', { quotation: id, lineNo }).then(changed, setErr).finally(() => setBusy(false)); };
  if (!data) return h('section', { className: 'ql', 'aria-label': 'Dòng báo giá' }, err ? h('p', { className: 'err', role: 'alert' }, err.message) : h('p', { className: 'hint' }, 'Đang tải dòng…'));
  const draft = data.status === 'nhap';
  return h('section', { className: 'ql', 'aria-label': 'Dòng báo giá' },
    h('h2', null, 'Dòng báo giá'),
    h('table', null,
      h('thead', null, h('tr', null, ['STT', 'Mặt hàng'].map((c) => h('th', { key: c }, c)), ['Số lượng', 'Đơn giá', 'Chiết khấu %', 'Thành tiền'].map((c) => h('th', { key: c, className: 'n' }, c)), draft && h('th', { key: 'x' }))),
      h('tbody', null, data.lines.length ? data.lines.map((l) => h('tr', { key: l.lineNo },
        h('td', null, l.lineNo), h('td', null, `${l.itemCode} · ${l.itemName}`), h('td', { className: 'n' }, num(l.qty)), h('td', { className: 'n' }, money(l.unitPrice)),
        h('td', { className: 'n' }, num(l.discount)), h('td', { className: 'n' }, money(l.amount)),
        draft && h('td', null, h('button', { type: 'button', disabled: busy, onClick: () => remove(l.lineNo), 'aria-label': `Bỏ dòng ${l.lineNo}` }, 'Bỏ'))))
        : h('tr', null, h('td', { colSpan: draft ? 7 : 6, className: 'hint' }, 'Chưa có dòng nào.'))),
      h('tfoot', null, h('tr', null, h('td', { colSpan: 5, className: 'n' }, 'Tổng cộng'), h('td', { className: 'n', 'data-testid': 'quote-total' }, money(data.total)), draft && h('td')))),
    draft ? h('form', { onSubmit: add, 'aria-label': 'Thêm dòng' },
      h('label', null, 'Mặt hàng', h('select', { required: true, value: form.itemCode, onChange: (e) => setForm({ ...form, itemCode: e.target.value }) },
        h('option', { value: '' }, 'Chọn…'), items.map((it) => h('option', { key: it.code, value: it.code }, `${it.code} · ${it.name}`)))),
      h('label', null, 'Số lượng', h('input', { inputMode: 'decimal', required: true, size: 6, value: form.qty, onChange: (e) => setForm({ ...form, qty: e.target.value }) })),
      h('label', null, 'Chiết khấu %', h('input', { inputMode: 'decimal', size: 5, value: form.discount, onChange: (e) => setForm({ ...form, discount: e.target.value }) })),
      h('button', { type: 'submit', className: 'pri', disabled: busy }, '+ Thêm dòng'))
      : h('p', { className: 'hint' }, 'Báo giá đã gửi khách hàng. Không sửa được nội dung.'),
    err && h('p', { className: 'err', role: 'alert' }, err.message));
}
