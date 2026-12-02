// "Lines" of a goods receipt or issue, under the core's detail screen (slot detail:stock.<kind>:after-info).
// Columns use the labels seen on the screenshots (Item code, Name, Quantity). A posted document shows its lines read-only (BR-2).
import { createElement as h, useEffect, useState } from 'react';

export function LinesPanel({ kind, record, call }) {
  const doc = String(record?.id ?? '');
  const [data, setData] = useState(null);
  const [items, setItems] = useState([]);
  const [err, setErr] = useState(null);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ itemCode: '', qty: '1' });
  const load = () => call('stock.line.list', { kind, doc }).then(setData, setErr);
  useEffect(() => { if (doc) load(); }, [doc, record?.status]);
  useEffect(() => { call('stock.item.list', { limit: 200 }).then((r) => setItems(r.data ?? []), () => setItems([])); }, []);
  const changed = (r) => { setData(r); setErr(null); dispatchEvent(new Event('stock:changed')); };
  const add = (e) => {
    e.preventDefault(); setBusy(true); setErr(null);
    call('stock.line.add', { kind, doc, itemCode: form.itemCode, qty: form.qty }).then((r) => { setForm({ itemCode: '', qty: '1' }); changed(r); }, setErr).finally(() => setBusy(false));
  };
  const remove = (lineNo) => { setBusy(true); call('stock.line.remove', { kind, doc, lineNo }).then(changed, setErr).finally(() => setBusy(false)); };
  if (!data) return h('section', { className: 'ql', 'aria-label': 'Lines' }, err ? h('p', { className: 'err', role: 'alert' }, err.message) : h('p', { className: 'hint' }, 'Loading lines…'));
  const draft = data.status === 'draft';
  return h('section', { className: 'ql', 'aria-label': 'Lines' },
    h('h2', null, 'Lines'),
    h('table', null,
      h('thead', null, h('tr', null, h('th', null, 'Item code'), h('th', null, 'Name'), h('th', { className: 'n' }, 'Quantity'), draft && h('th'))),
      h('tbody', null, data.lines.length ? data.lines.map((l) => h('tr', { key: l.lineNo },
        h('td', null, l.itemCode), h('td', null, l.itemName), h('td', { className: 'n' }, `${l.qty} ${l.unit}`),
        draft && h('td', null, h('button', { type: 'button', disabled: busy, onClick: () => remove(l.lineNo), 'aria-label': `Remove line ${l.lineNo}` }, 'Remove'))))
        : h('tr', null, h('td', { colSpan: draft ? 4 : 3, className: 'hint' }, 'No lines yet.')))),
    draft ? h('form', { onSubmit: add, 'aria-label': 'Add line' },
      h('label', null, 'Item code', h('select', { required: true, value: form.itemCode, onChange: (e) => setForm({ ...form, itemCode: e.target.value }) },
        h('option', { value: '' }, 'Choose…'), items.map((it) => h('option', { key: it.code, value: it.code }, `${it.code} · ${it.name}`)))),
      h('label', null, 'Quantity', h('input', { inputMode: 'numeric', required: true, size: 6, value: form.qty, onChange: (e) => setForm({ ...form, qty: e.target.value }) })),
      h('button', { type: 'submit', className: 'pri', disabled: busy }, '+ Add line'))
      : h('p', { className: 'hint' }, 'Posted receipts and issues cannot be edited.'),
    err && h('p', { className: 'err', role: 'alert' }, err.message));
}
