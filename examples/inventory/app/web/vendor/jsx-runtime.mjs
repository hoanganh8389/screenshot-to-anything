// react/jsx-runtime for the web-shell modules (compiled with "react-jsx"), on top of the UMD React.
const R = globalThis.React;
export const Fragment = R.Fragment;
const props = (p, key) => { const { children: _c, ...rest } = p ?? {}; return key === undefined ? rest : { ...rest, key }; };
export function jsx(type, p, key) { return p && 'children' in p ? R.createElement(type, props(p, key), p.children) : R.createElement(type, props(p, key)); }
export function jsxs(type, p, key) { return R.createElement(type, props(p, key), ...(Array.isArray(p.children) ? p.children : [p.children])); }
