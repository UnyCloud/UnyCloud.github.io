/* a06 多帧传输时间计算器：经典 CAN、正常寻址的保守估算，纯纸面模型。 */
(function () {
  "use strict";
  function $(id) { return document.getElementById(id); }
  function num(id) { var v = parseFloat($(id).value); return isFinite(v) ? v : 0; }
  function f2(x) { return (Math.round(x * 100) / 100).toFixed(2); }

  function run() {
    var out = $("tp-out");
    var L = Math.round(num("tp-len"));
    var rate = num("tp-rate");
    var bits = $("tp-worst").checked ? 135 : 111;
    var bs = Math.max(0, Math.round(num("tp-bs")));
    var stmin = Math.max(0, num("tp-stmin"));
    var react = Math.max(0, num("tp-react"));
    var main = Math.max(0, num("tp-main"));
    var nbs = num("tp-nbs"), ncr = num("tp-ncr");
    if (L < 1 || L > 4095 || rate <= 0) {
      out.innerHTML = '<span class="bad">长度应在 1–4095 字节之间，速率应大于 0。</span>';
      return;
    }
    var tf = bits / rate; // ms：位数 ÷ kbit/s
    var lines = [];
    lines.push("每帧 " + bits + " 位 ÷ " + rate + " kbit/s = " + f2(tf) + " ms");
    if (L <= 7) {
      lines.push("L ≤ 7：单帧即可，传输时间 ≈ " + f2(tf) + " ms；不涉及流控。");
      out.textContent = lines.join("\n");
      return;
    }
    var nCF = Math.ceil((L - 6) / 7);
    var nFC = bs === 0 ? 1 : 1 + Math.floor((nCF - 1) / bs);
    var w;
    if (main > 0) { w = Math.max(main, Math.ceil(stmin / main) * main); }
    else { w = stmin; }
    var total = tf + nFC * (react + tf) + nCF * (w + tf);
    lines.push("首帧 1 个 + 连续帧 n_CF = ⌈(" + L + " − 6)/7⌉ = " + nCF + " 个");
    lines.push("流控帧 n_FC = " + (bs === 0 ? "1（BS = 0）" : "1 + ⌊(" + nCF + " − 1)/" + bs + "⌋ = " + nFC));
    lines.push("每个连续帧前等待 w = " + f2(w) + " ms" + (main > 0 ? "（按主函数周期 " + main + " ms 取整）" : "（立即发送，仅受 STmin 约束）"));
    lines.push("总时间 ≈ " + f2(tf) + " + " + nFC + " × (" + f2(react) + " + " + f2(tf) + ") + " + nCF + " × (" + f2(w) + " + " + f2(tf) + ") = " + f2(total) + " ms");
    var okBs = react + tf < nbs, okCr = w + tf < ncr;
    var html = lines.map(function (s) { return s.replace(/&/g, "&amp;").replace(/</g, "&lt;"); }).join("\n");
    html += "\n" + (okBs ? '<span class="ok">✓ 流控等待 ' + f2(react + tf) + " ms &lt; 发送方 N_Bs " + nbs + " ms</span>"
                          : '<span class="bad">✗ 流控等待 ' + f2(react + tf) + " ms ≥ 发送方 N_Bs " + nbs + " ms：发送方会中止</span>");
    html += "\n" + (okCr ? '<span class="ok">✓ 连续帧间隔 ' + f2(w + tf) + " ms &lt; 接收方 N_Cr " + ncr + " ms</span>"
                          : '<span class="bad">✗ 连续帧间隔 ' + f2(w + tf) + " ms ≥ 接收方 N_Cr " + ncr + " ms：接收方会中止</span>");
    out.innerHTML = html;
  }

  function init() {
    if (!$("tp-run")) { return; }
    $("tp-run").addEventListener("click", run);
    ["tp-len", "tp-rate", "tp-worst", "tp-bs", "tp-stmin", "tp-react", "tp-main", "tp-nbs", "tp-ncr"].forEach(function (id) {
      $(id).addEventListener("change", run);
    });
    run();
  }
  if (document.readyState === "loading") { document.addEventListener("DOMContentLoaded", init); } else { init(); }
})();
