// Camset e79f387. Copyright (c) 2026 Camset contributors. MIT, see LICENSE.
function el(tag, attrs = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === "class") e.className = v;
    else if (k === "style") for (const [p, x] of Object.entries(v)) { if (x) e.style.setProperty(p, x); }
    else if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else if (k === "value") e.value = v;
    else e.setAttribute(k, v === true ? "" : v);
  }
  for (const k of kids.flat()) if (k !== null && k !== undefined && k !== false) e.append(k);
  return e;
}
function cmpFilter() {
  if (cmp.filter === "all" || cmp.filter === "diff" || cmp.filter === "same") return cmp.filter;
  return state && state.compare && state.compare.only_diff_default ? "diff" : "all";
}
function cmpRaw() {
  return cmp.raw ?? !!(state && state.compare && state.compare.show_raw);
}
function cmpReorder(i, delta) {
  cmpMoveCol(i, i + delta);
}
function cmpMoveCol(from, to) {
  if (!cmp.cols || from === to || from < 0 || to < 0 || from >= cmp.cols.length || to >= cmp.cols.length) return;
  const next = cmp.cols.slice();
  const [moved] = next.splice(from, 1);
  next.splice(to, 0, moved);
  cmp.cols = next;
  cmp.cursor = null;
  if (cmp.head) {
    cmp.head = { col: moved[2] ? `${moved[0]}:${moved[1]}:${moved[2]}` : `${moved[0]}:${moved[1]}`, i: to };
  }
  maybeDraw();
}
function cmpDiffRows() {
  const out = [];
  ((cmp.last && cmp.last.rows) || []).forEach((r, i) => { if (r.differs) out.push(i); });
  return out;
}
function cmpStep(d) {
  if (view.mode !== "compare" || cmp.records || !cmp.last) return;
  const rows = cmpDiffRows();
  if (!rows.length) return;
  const c = cmp.cursor;
  let pos;
  if (c === null) pos = d > 0 ? 0 : rows.length - 1;
  else if (d > 0) {
    pos = rows.findIndex((i) => i > c);
    if (pos < 0) pos = 0;
  } else {
    pos = rows.length - 1;
    while (pos >= 0 && rows[pos] >= c) pos -= 1;
    if (pos < 0) pos = rows.length - 1;
  }
  cmpJump(rows[pos]);
}
function hexLine(row, a, b, mark, f = L.f) {
  const line = el("div", {}, el("span", { class: "o" }, (f.size <= 0x1000000 ? row.toString(16).padStart(6, "0") : hexOff(row)) + "  "));
  const asc = [];
  for (let i = 0; i < 16; i++) {
    const p = row + i;
    if (p >= f.size) { line.append("   "); continue; }
    const inside = p >= a && p < b, c = inside ? mark(p) : "bo";
    line.append(el("span", inside ? { class: c, "data-p": String(p) } : { class: c }, hex2(f.u8[p])), i === 7 ? "  " : " ");
    const ch = f.u8[p] >= 32 && f.u8[p] < 127 ? String.fromCharCode(f.u8[p]) : ".";
    asc.push(inside ? el("span", { class: c.split(" ").filter((x) => TEXT_MARKS.includes(x)).join(" ") || undefined, "data-p": String(p) }, ch) : ch);
  }
  line.append(el("span", { class: "a" }, " |", ...asc, "|"));
  return line;
}
