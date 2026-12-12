/* a13 计数去抖步进器：按 Dem R22-11 §7.7.3.1 与状态位图 7.16–7.22 的简化模型，位 7 未建模。 */
(function () {
  "use strict";
  function $(id) { return document.getElementById(id); }
  function int(id) { var v = parseInt($(id).value, 10); return isFinite(v) ? v : 0; }
  var BITS = [["TF", 0x01], ["TFTOC", 0x02], ["PDTC", 0x04], ["CDTC", 0x08], ["TNCSLC", 0x10], ["TFSLC", 0x20], ["TNCTOC", 0x40]];
  var st, log;

  function params() {
    return { inc: Math.max(1, int("db-inc")), dec: Math.max(1, int("db-dec")), F: Math.max(1, int("db-f")), P: Math.min(-1, int("db-p")),
      ju: $("db-ju").checked, juv: int("db-juv"), jd: $("db-jd").checked, jdv: int("db-jdv"), conf: Math.max(1, int("db-conf")) };
  }
  function cleared() { return { c: 0, dir: null, fc: 0, b: { TF: 0, TFTOC: 0, PDTC: 0, CDTC: 0, TNCSLC: 1, TFSLC: 0, TNCTOC: 1 } }; }
  function fdc(c, p) { if (c >= 0) { return Math.round(c * 127 / p.F); } return Math.round(c * 128 / -p.P); }
  function byte() { var v = 0; BITS.forEach(function (x) { if (st.b[x[0]]) { v |= x[1]; } }); return v; }
  function hex(v) { return "0x" + (v < 16 ? "0" : "") + v.toString(16).toUpperCase(); }

  function qualifyFailed(p) {
    var b = st.b;
    b.TF = 1; b.TFTOC = 1; b.PDTC = 1; b.TFSLC = 1; b.TNCTOC = 0; b.TNCSLC = 0;
    if (st.fc + 1 >= p.conf) { b.CDTC = 1; st.fc = 0; }
    return "判失败";
  }
  function qualifyPassed() {
    st.b.TF = 0; st.b.TNCTOC = 0; st.b.TNCSLC = 0;
    return "判通过";
  }

  function step(ev) {
    var p = params(), note = "";
    if (ev === "PREFAILED") {
      if (p.ju && st.dir === "down" && st.c < p.juv) { st.c = p.juv; note = "跳升到 " + p.juv + "，"; }
      st.c += p.inc; if (st.c >= p.F) { st.c = p.F; note += qualifyFailed(p); }
      st.dir = "up";
    } else if (ev === "PREPASSED") {
      if (p.jd && st.dir === "up" && st.c > p.jdv) { st.c = p.jdv; note = "跳降到 " + p.jdv + "，"; }
      st.c -= p.dec; if (st.c <= p.P) { st.c = p.P; note += qualifyPassed(); }
      st.dir = "down";
    } else if (ev === "FAILED") {
      st.c = p.F; st.dir = "up"; note = qualifyFailed(p);
    } else if (ev === "PASSED") {
      st.c = p.P; st.dir = "down"; note = qualifyPassed();
    } else if (ev === "CYCLE") {
      var b = st.b;
      if (b.TFTOC === 1 && st.fc + 1 < p.conf) { st.fc += 1; }
      if (b.TFTOC === 0 && b.TNCTOC === 0) { b.PDTC = 0; st.fc = 0; }
      b.TFTOC = 0; b.TNCTOC = 1; st.c = 0; st.dir = null;
      note = "新循环：去抖复位";
    } else if (ev === "CLEAR") {
      st = cleared(); note = "清除";
    }
    note = note.replace(/，$/, "");
    log.push(ev + " → 计数 " + st.c + "，FDC " + fdc(st.c, p) + "，状态 " + hex(byte()) + (note ? "（" + note + "）" : ""));
    if (log.length > 12) { log.shift(); }
    render(p);
  }

  function render(p) {
    var v = byte();
    var bits = BITS.map(function (x) { return x[0] + "=" + (st.b[x[0]] ? "1" : "0"); }).join("  ");
    var html = "内部计数 " + st.c + "（F = " + p.F + "，P = " + p.P + "）  FDC " + fdc(st.c, p) + "  失败循环计数 " + st.fc + "\n";
    html += "UDS 状态字节 " + hex(v) + "：" + bits + "\n";
    html += (st.b.CDTC ? '<span class="bad">已确认（CDTC = 1）</span>' : (st.b.PDTC ? '<span class="bad">待定（PDTC = 1）</span>' : '<span class="ok">未待定、未确认</span>')) + "\n";
    html += "——最近操作——\n" + log.map(function (s) { return s.replace(/&/g, "&amp;").replace(/</g, "&lt;"); }).join("\n");
    $("db-out").innerHTML = html;
  }

  function reset() { st = cleared(); log = []; render(params()); }

  function init() {
    if (!$("db-out")) { return; }
    reset();
    $("db-reset").addEventListener("click", reset);
    var btns = document.querySelectorAll("#db-lab button[data-ev]");
    Array.prototype.forEach.call(btns, function (b) { b.addEventListener("click", function () { step(b.getAttribute("data-ev")); }); });
  }
  if (document.readyState === "loading") { document.addEventListener("DOMContentLoaded", init); } else { init(); }
})();
