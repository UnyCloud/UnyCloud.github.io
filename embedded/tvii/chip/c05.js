// c05 时钟合法性计算器：只做纸面推算，约束取自 D1 表 48/49/53 与 D2 CLK_PLL_CONFIG 字段范围。
(function () {
  var $ = function (id) { return document.getElementById(id); };
  if (!$('clk-lab')) return;

  var num = function (id) { return parseFloat($(id).value); };
  var int = function (id) { return parseInt($(id).value, 10); };
  var mhz = function (v) { return (v / 1e6).toFixed(4).replace(/\.?0+$/, '') + ' MHz'; };

  // D1 表 48：允许的 CM4 / CM0+ 组合（MHz）
  var PAIRS = [[160, 80], [120, 60], [100, 100], [80, 80]];

  function pllChecks(fref, q, p, o) {
    var out = [];
    var pfd = fref / q, vco = pfd * p, pll = vco / o;
    var ok = function (cond, text) { out.push({ ok: cond, text: text }); return cond; };
    ok(fref >= 3.988e6 && fref <= 33.3e6, 'PLL 输入 ' + mhz(fref) + '，要求 3.988–33.3 MHz（SID346）');
    ok(q >= 1 && q <= 20 && q === Math.floor(q), 'REFERENCE_DIV = ' + q + '，要求整数 1–20');
    ok(p >= 22 && p <= 112 && p === Math.floor(p), 'FEEDBACK_DIV = ' + p + '，要求整数 22–112');
    ok(o >= 2 && o <= 16 && o === Math.floor(o), 'OUTPUT_DIV = ' + o + '，要求整数 2–16');
    ok(pfd >= 3.988e6 && pfd <= 8e6, 'PFD = ' + mhz(pfd) + '，要求 3.988–8 MHz（SID349C）');
    if (ok(vco >= 170e6 && vco <= 400e6, 'VCO = ' + mhz(vco) + '，要求 170–400 MHz（SID348C）')) {
      out.push({ ok: true, info: true, text: 'PLL_LF_MODE 应为 ' + (vco >= 200e6 ? '0（200–400 MHz）' : '1（170–200 MHz）') });
    }
    ok(pll >= 11e6 && pll <= 160e6, 'PLL 输出 = ' + mhz(pll) + '，要求 11–160 MHz（SID341）');
    return { list: out, pll: pll, pfd: pfd, vco: vco };
  }

  function run() {
    var isImo = $('c5-src').value === '8';
    var fref = num('c5-fref') * 1e6;
    var q = num('c5-q'), p = num('c5-p'), o = num('c5-o');
    var r = pllChecks(fref, q, p, o);
    var lines = r.list.slice();
    var hf0 = r.pll / int('c5-root');
    var fast = hf0 / num('c5-fast'), peri = hf0 / num('c5-peri'), slow = peri / num('c5-slow');
    var hfMax = isImo ? 155e6 : 160e6, periMax = isImo ? 98e6 : 100e6;
    var add = function (cond, text) { lines.push({ ok: cond, text: text }); };
    ['c5-fast', 'c5-peri', 'c5-slow'].forEach(function (id) {
      var v = num(id);
      add(v >= 1 && v <= 256 && v === Math.floor(v), id.slice(3).toUpperCase() + ' 分频 ' + v + '，要求整数 1–256（字段写 值−1）');
    });
    add(hf0 <= hfMax, 'CLK_HF0 = ' + mhz(hf0) + '，上限 ' + mhz(hfMax) + (isImo ? '（IMO 作参考，表 49）' : '（ECO 作参考，表 49）'));
    add(fast <= hfMax, 'CLK_FAST(CM4) = ' + mhz(fast) + '，上限 ' + mhz(hfMax));
    add(peri <= periMax, 'CLK_PERI = ' + mhz(peri) + '，上限 ' + mhz(periMax));
    add(slow <= periMax, 'CLK_SLOW(CM0+) = ' + mhz(slow) + '，上限 ' + mhz(periMax));
    var cm4 = Math.round(fast / 1e6), cm0 = Math.round(slow / 1e6);
    var listed = PAIRS.some(function (x) { return x[0] === cm4 && x[1] === cm0; });
    lines.push({ ok: listed, warn: !listed, text: 'CM4/CM0+ = ' + cm4 + '/' + cm0 + ' MHz ' + (listed ? '在表 48 列出的组合中' : '不在表 48 列出的组合中，需向原厂资料确认') });
    if (hf0 > 100e6) {
      lines.push({ ok: true, info: true, text: 'CLK_HF0 > 100 MHz：升频前需 FLASHC MAIN_WS=1、ROM SLOW_WS=1、SRAM SLOW_WS=1（D3 第 128/159/164 页）' });
    }
    // 外设分频器
    var t = $('c5-dtype').value, di = num('c5-dint'), df = t === '24' ? num('c5-dfrac') : 0;
    var maxInt = t === '8' ? 256 : t === '16' ? 65536 : 16777216;
    add(di >= 1 && di <= maxInt && di === Math.floor(di), '外设分频整数部分 ' + di + '，范围 1–' + maxInt);
    if (t === '24') add(df >= 0 && df <= 31 && df === Math.floor(df), '小数部分 ' + df + '/32，范围 0–31');
    var div = di + df / 32, pclk = peri / div;
    var baud = num('c5-baud'), ovs = num('c5-ovs');
    var real = pclk / ovs, err = (real - baud) / baud * 100;
    var ideal = peri / (baud * ovs);
    var txt = lines.map(function (l) {
      var tag = l.info ? '提示' : l.ok ? '通过' : l.warn ? '注意' : '越界';
      var cls = l.info ? '' : l.ok ? 'ok' : 'bad';
      return '<span class="' + cls + '">[' + tag + ']</span> ' + l.text;
    });
    txt.push('');
    txt.push('外设时钟 = ' + mhz(peri) + ' ÷ ' + div.toFixed(5).replace(/\.?0+$/, '') + ' = ' + mhz(pclk));
    txt.push('串口：' + Math.round(real) + ' 波特，相对 ' + baud + ' 的误差 ' + err.toFixed(3) + '%（理想除数 ' + ideal.toFixed(4) + '）');
    if (t !== '24' && Math.abs(ideal - Math.round(ideal)) > 0.05) {
      txt.push('<span class="bad">[注意]</span> 理想除数不是整数，整数分频器会留下较大误差，可考虑 div_24_5。');
    }
    $('c5-out').innerHTML = txt.join('\n');
  }

  function search() {
    var fref = num('c5-fref') * 1e6, target = num('c5-target') * 1e6, res = [];
    for (var q = 1; q <= 20; q++) for (var p = 22; p <= 112; p++) for (var o = 2; o <= 16; o++) {
      var r = pllChecks(fref, q, p, o);
      if (r.list.every(function (x) { return x.ok; }) && Math.abs(r.pll - target) < 1) {
        res.push('Q=' + q + '  P=' + p + '  OUT=' + o + '  → PFD ' + mhz(r.pfd) + '，VCO ' + mhz(r.vco));
      }
    }
    $('c5-out').innerHTML = res.length
      ? '参考 ' + mhz(fref) + '，目标 ' + mhz(target) + '，共 ' + res.length + ' 组满足 D1/D2 约束：\n' + res.slice(0, 40).join('\n') + (res.length > 40 ? '\n……（只显示前 40 组）' : '') + '\n\n一般优先选 PFD 较高、VCO 落在中段的组合；抖动指标只在 D1 列出的条件下有保证。'
      : '<span class="bad">没有找到</span>满足全部约束、且输出恰好等于目标的组合。';
  }

  $('c5-src').addEventListener('change', function () {
    if (this.value !== 'custom') $('c5-fref').value = this.value;
  });
  $('c5-run').addEventListener('click', run);
  $('c5-search').addEventListener('click', search);
})();
