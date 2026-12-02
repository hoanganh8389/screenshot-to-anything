// Page shell of the quotation app: menu from core.meta.menu, every screen drawn by the core's web-shell from
// core.meta.screens, every read / write through the action client (permission, idempotency, evidence on the server).
// The location lives in the URL: #/<screen>/<view>/<id>?<list query>.
import { createElement as h, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { createHttpCall } from '@bizcity/web-shell/action-client.js';
import { ScreenRenderer } from '@bizcity/web-shell/components.js';
import { ScreenStyles } from '@bizcity/web-shell/screen-css.js';
import { registerSlotWidget } from '@bizcity/web-shell/slots.js';
import { LinesPanel } from '/lines.mjs';

const users = JSON.parse(document.getElementById('dev-users').textContent);
const who = Math.min(Number(sessionStorage.getItem('qa.user') ?? 0), users.length - 1);
const routes = await fetch('/app/routes').then((r) => r.json());
const call = createHttpCall(routes, { headers: () => ({ 'x-api-key': users[who].key }) });

// lines of a quotation: a widget in the public slot of the core's detail screen (no core code changed)
registerSlotWidget({ id: 'quote.lines', slot: 'detail:quote.quotation:after-info', render: ({ record, call }) => h(LinesPanel, { record, call }) });

function parseHash() {
  const raw = location.hash.replace(/^#\/?/, ''); const at = raw.indexOf('?');
  const p = at < 0 ? raw : raw.slice(0, at); const search = at < 0 ? '' : raw.slice(at + 1);
  const [screen = '', view = 'list', id] = p.split('/').map(decodeURIComponent);
  return { screen, route: { view: ['list', 'form', 'detail'].includes(view) ? view : 'list', ...(id ? { id } : {}), search } };
}
const hashOf = (screen, r) => `#/${encodeURIComponent(screen)}/${r.view}${r.id ? `/${encodeURIComponent(r.id)}` : ''}${r.search ? `?${r.search}` : ''}`;

function App() {
  const [menu, setMenu] = useState(null);
  const [err, setErr] = useState(null);
  const [loc, setLoc] = useState(parseHash());
  const [screens, setScreens] = useState({});
  const [version, setVersion] = useState(0);
  useEffect(() => { const on = () => setLoc(parseHash()); addEventListener('hashchange', on); return () => removeEventListener('hashchange', on); }, []);
  useEffect(() => { const on = () => setVersion((v) => v + 1); addEventListener('quote:changed', on); return () => removeEventListener('quote:changed', on); }, []);
  useEffect(() => { call('core.meta.menu', {}).then((m) => setMenu(m.groups), setErr); }, []);
  const screen = loc.screen || menu?.[0]?.items?.[0]?.screen || '';
  useEffect(() => {
    if (!screen || screens[screen] !== undefined) return;
    call('core.meta.screens', { key: screen }).then((r) => setScreens((s) => ({ ...s, [screen]: r.screens[0] ?? null })), setErr);
  }, [screen]);
  const meta = screen ? screens[screen] : undefined;
  const go = (r) => {
    const next = hashOf(screen, r);
    if (r.view === 'list' && loc.route.view === 'list' && loc.screen === screen) history.replaceState(null, '', next); else history.pushState(null, '', next);
    setLoc(parseHash());
  };
  return h('div', { className: 'qa' }, h(ScreenStyles),
    h('header', { className: 'qa-top' }, h('b', null, 'Báo giá'), h('span', { className: 'qa-sub' }, 'dựng lại từ ảnh chụp · chạy trên OpenSilk · dữ liệu mẫu'),
      h('label', null, 'Đăng nhập thử: ', h('select', { 'aria-label': 'Người dùng thử', value: who, onChange: (e) => { sessionStorage.setItem('qa.user', e.target.value); location.reload(); } },
        users.map((u, i) => h('option', { key: u.key, value: i }, `${u.name} (${u.role})`))))),
    h('nav', { className: 'qa-nav', 'aria-label': 'Menu' },
      menu === null ? h('span', null, 'Đang tải…') : menu.flatMap((g) => g.items.map((it) => h('a', { key: it.screen, href: hashOf(it.screen, { view: 'list' }), className: it.screen === screen ? 'on' : undefined }, it.label)))),
    h('main', { className: 'qa-main' },
      err ? h('div', { className: 'bz-state bz-error', role: 'alert' }, err.message)
        : meta === undefined ? h('div', { className: 'bz-state bz-loading', role: 'status' }, 'Đang tải màn…')
        : meta === null ? h('div', { className: 'bz-state bz-forbidden', role: 'alert' }, 'Bạn chưa có quyền xem màn này.')
        : h(ScreenRenderer, { key: `${screen}:${version}`, meta, call, route: loc.screen ? loc.route : { view: 'list' }, onRoute: go })));
}

createRoot(document.getElementById('app')).render(h(App));
