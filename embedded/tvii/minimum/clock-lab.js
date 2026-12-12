(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  var FONT = 'system-ui,"Microsoft YaHei",sans-serif';
  var C = { txt: '#dbe6f0', dim: '#93a1bd', line: '#2a3a52', cy: '#70d5d0', ok: '#8fe3c5', warn: '#f2c18b', bad: '#ff9f9f', blue: '#b9c8ff', off: '#4a5a73', panel: '#0f1d2f', bg: '#0d1726' };
  var reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  function $(id) { return document.getElementById(id); }
  function S(tag, attrs, parent, text) {
    var e = document.createElementNS(NS, tag);
    if (attrs) for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (text != null) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  }
  function T(parent, x, y, text, size, fill, anchor, weight) {
    return S('text', { x: x, y: y, 'font-size': size || 13, fill: fill || C.txt, 'text-anchor': anchor || 'start', 'font-weight': weight || 400, 'font-family': FONT }, parent, text);
  }
  function clear(svg) { while (svg.firstChild) svg.removeChild(svg.firstChild); }
  function num(id) { return parseFloat($(id).value); }
  function r2(x) { return Math.round(x * 100) / 100; }
  function fm(f) {
    if (!isFinite(f)) return '—';
    if (f === 0) return '0 Hz';
    if (f >= 1) return r2(f) + ' MHz';
    if (f >= 0.001) return r2(f * 1000) + ' kHz';
    return r2(f * 1e6) + ' Hz';
  }
  function loop(tick) {
    var id = 0, last = 0, on = false;
    function f(ts) {
      if (!on) return;
      var dt = last ? (ts - last) / 1000 : 0;
      last = ts;
      if (dt > 0.25) dt = 0.25;
      if (tick(dt) === false) { on = false; id = 0; last = 0; return; }
      id = requestAnimationFrame(f);
    }
    return {
      start: function () { if (on) return; on = true; last = 0; id = requestAnimationFrame(f); },
      stop: function () { on = false; if (id) cancelAnimationFrame(id); id = 0; last = 0; },
      isOn: function () { return on; }
    };
  }
  function setPlayBtn(btn, running, onText, offText) {
    btn.setAttribute('aria-pressed', String(running));
    btn.textContent = running ? onText : offText;
  }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  /* ---------- PLL 约束（与 c05 一致） ---------- */
  function pllChecks(fref, q, p, o) {
    var out = [];
    var pfd = fref / q, vco = pfd * p, pll = vco / o;
    function ok(cond, text) { out.push({ ok: cond, text: text }); return cond; }
    ok(fref >= 3.988 && fref <= 33.3, 'PLL 输入 ' + fm(fref) + '，要求 3.988–33.3 MHz（SID346）');
    ok(q >= 1 && q <= 20 && q === Math.floor(q), 'REFERENCE_DIV Q = ' + q + '，要求整数 1–20');
    ok(p >= 22 && p <= 112 && p === Math.floor(p), 'FEEDBACK_DIV P = ' + p + '，要求整数 22–112');
    ok(o >= 2 && o <= 16 && o === Math.floor(o), 'OUTPUT_DIV OUT = ' + o + '，要求整数 2–16');
    ok(pfd >= 3.988 && pfd <= 8, '鉴相频率 = ' + fm(pfd) + '，要求 3.988–8 MHz（SID349C）');
    if (ok(vco >= 170 && vco <= 400, 'VCO = ' + fm(vco) + '，要求 170–400 MHz（SID348C）')) {
      out.push({ ok: true, info: true, text: 'PLL_LF_MODE 应为 ' + (vco >= 200 ? '0（VCO 200–400 MHz）' : '1（VCO 170–200 MHz）') });
    }
    ok(pll >= 11 && pll <= 160, 'PLL 输出 = ' + fm(pll) + '，要求 11–160 MHz（SID341）');
    return { list: out, pll: pll, pfd: pfd, vco: vco, allOk: out.every(function (x) { return x.ok; }) };
  }
  function renderChecks(ul, list) {
    ul.textContent = '';
    list.forEach(function (x) {
      var li = el('li', x.info ? 'info' : x.ok ? (x.warn ? 'warn' : 'ok') : (x.warn ? 'warn' : 'bad'));
      var tag = x.info ? '提示' : x.warn ? '注意' : x.ok ? '通过' : '越界';
      li.appendChild(el('b', null, tag));
      li.appendChild(document.createTextNode(' ' + x.text));
      ul.appendChild(li);
    });
  }

  /* ================= 动画 1：分频器 ================= */
  function initDiv() {
    var svg = $('div-svg');
    if (!svg) return;
    var N = 36, cur = N, acc = 0;
    var dx = 820 / N;
    function xOf(i) { return 40 + (i - 0.5) * dx; }
    function ratio() { return parseInt($('div-int').value, 10) + parseFloat($('div-frac').value); }
    function edgesOf(r) {
      var e = [], j = 1, t;
      while ((t = Math.floor(j * r + 1e-9)) <= N) { e.push(t); j++; }
      return e;
    }
    function draw() {
      clear(svg);
      var r = ratio(), fin = parseFloat($('div-fin').value), edges = edgesOf(r);
      T(svg, 40, 34, '输入时钟  ' + fin + ' MHz（每根竖线 = 一拍）', 14, C.dim);
      var last = 0, nextE = null, i;
      edges.forEach(function (e) { if (e <= cur) last = e; else if (nextE === null) nextE = e; });
      edges.forEach(function (e) {
        if (e <= cur) S('line', { x1: xOf(e), y1: 112, x2: xOf(e), y2: 218, stroke: C.warn, 'stroke-width': 1.5, 'stroke-dasharray': '2 4', opacity: 0.55 }, svg);
      });
      for (i = 1; i <= N; i++) {
        S('line', { x1: xOf(i), y1: 108, x2: xOf(i), y2: 62, stroke: i <= cur ? C.cy : C.off, 'stroke-width': 3, 'stroke-linecap': 'round' }, svg);
      }
      if (cur >= 1 && cur <= N) S('path', { d: 'M' + (xOf(cur) - 6) + ',52 L' + (xOf(cur) + 6) + ',52 L' + xOf(cur) + ',62 Z', fill: C.warn }, svg);
      var c = cur - last, k = nextE === null ? Math.ceil(r) : nextE - last;
      S('rect', { x: 40, y: 128, width: 330, height: 38, rx: 8, fill: '#13243a', stroke: C.line }, svg);
      T(svg, 52, 152, '报数员：已数 ' + c + ' 拍，数满 ' + k + ' 拍才举手', 14, C.txt);
      T(svg, 40, 200, '输出时钟  ' + r2(fin / r) + ' MHz（÷' + r2(r) + '）', 14, C.dim);
      var prev = 0;
      edges.forEach(function (e) {
        var lit = e <= cur;
        S('rect', { x: xOf(e) - 7, y: 218, width: 14, height: 38, rx: 3, fill: lit ? C.warn : 'none', stroke: lit ? C.warn : C.off, 'stroke-dasharray': lit ? '' : '3 3' }, svg);
        if (lit) T(svg, (xOf(e) + xOf(prev || 0.5)) / 2 + (prev ? 0 : 0), 276, String(e - prev), 12, C.ok, 'middle');
        prev = e;
      });
      T(svg, 40, 262, '间隔(拍)', 11, C.dim);
      var shown = edges.filter(function (e) { return e <= cur; });
      var ints = shown.map(function (e, idx) { return e - (idx ? shown[idx - 1] : 0); });
      var uniq = ints.filter(function (v, idx) { return ints.indexOf(v) === idx; });
      var jit = (r % 1 === 0) ? '间隔恒定，没有抖动。' : '间隔在 ' + Math.floor(r) + ' 拍和 ' + Math.ceil(r) + ' 拍之间交替，平均 ' + r2(r) + ' 拍；相邻沿抖动约 ' + r2(1000 / fin) + ' ns（1 个输入周期）。';
      $('div-out').textContent = '已走 ' + cur + ' / ' + N + ' 拍输入，产生 ' + shown.length + ' 个输出沿。\n输出沿间隔（输入拍数）：' + (ints.slice(0, 12).join(', ') || '—') + (ints.length > 12 ? ' …' : '') + '\n平均输出 = ' + fin + ' ÷ ' + r2(r) + ' = ' + r2(fin / r) + ' MHz。' + jit;
      return uniq;
    }
    var lp = loop(function (dt) {
      acc += dt;
      if (acc < 0.22) return true;
      acc = 0;
      cur++;
      draw();
      if (cur >= N) { setPlayBtn($('div-play'), false, '暂停', '播放'); return false; }
      return true;
    });
    function stopPlay() { lp.stop(); setPlayBtn($('div-play'), false, '暂停', '播放'); }
    $('div-play').addEventListener('click', function () {
      if (lp.isOn()) { stopPlay(); return; }
      if (cur >= N) cur = 0;
      setPlayBtn(this, true, '暂停', '播放');
      draw();
      lp.start();
    });
    $('div-step').addEventListener('click', function () { stopPlay(); cur = cur >= N ? 1 : cur + 1; draw(); });
    $('div-reset').addEventListener('click', function () { stopPlay(); cur = 0; draw(); });
    ['div-int', 'div-frac', 'div-fin'].forEach(function (id) { $(id).addEventListener('change', function () { stopPlay(); cur = N; draw(); }); });
    draw();
  }

  /* ================= 动画 2：PLL 锁定 ================= */
  function initPll() {
    var svg = $('pa-svg');
    if (!svg) return;
    var tcur = 0, TMAX = 45;
    function params() {
      var fref = parseFloat($('pa-ref').value), q = num('pa-q'), p = num('pa-p'), o = num('pa-o');
      var chk = pllChecks(fref, q, p, o);
      var F = isFinite(chk.pll) ? chk.pll : 0;
      return { fref: fref, q: q, p: p, o: o, chk: chk, F: F, mode: $('pa-mode').value, lock: num('pa-lock'), sw: num('pa-sw') };
    }
    function path1(P, t) { return t >= P.lock ? P.F : (P.mode === 'auto' ? P.fref : 0); }
    function cpu(P, t) { return t < P.sw ? 8 : path1(P, t); }
    function draw() {
      var P = params();
      $('pa-lock-v').textContent = P.lock + ' µs';
      $('pa-sw-v').textContent = P.sw + ' µs';
      clear(svg);
      var tau = P.lock / Math.log(200);
      var err = Math.exp(-tcur / tau);
      var locked = tcur >= P.lock;
      function box(x, y, w, h, l1, l2, col) {
        S('rect', { x: x, y: y, width: w, height: h, rx: 8, fill: '#13243a', stroke: col || C.line, 'stroke-width': 1.5 }, svg);
        T(svg, x + w / 2, y + (l2 ? 21 : 29), l1, 13.5, C.txt, 'middle', 600);
        if (l2) T(svg, x + w / 2, y + 39, l2, 12, C.dim, 'middle');
      }
      function arrow(x1, y1, x2, y2) { S('line', { x1: x1, y1: y1, x2: x2, y2: y2, stroke: C.dim, 'stroke-width': 1.6 }, svg); S('path', { d: 'M' + x2 + ',' + y2 + ' l-7,-4 l0,8 z', fill: C.dim }, svg); }
      var vcoNow = P.F * (1 - err) * P.o;
      T(svg, 10, 28, 'PLL 内部结构（点击图可放大）', 14, C.dim);
      box(10, 50, 100, 48, '参考时钟', fm(P.fref));
      box(135, 50, 80, 48, '÷Q', '÷' + P.q);
      box(245, 50, 100, 48, '鉴相器 PFD', '对比早晚');
      box(370, 50, 90, 48, '环路滤波', '校正电压');
      box(485, 50, 100, 48, 'VCO', fm(vcoNow));
      box(610, 50, 80, 48, '÷OUT', '÷' + P.o);
      box(715, 50, 100, 48, 'PLL 输出', fm(P.F * (1 - err)), locked ? C.ok : C.warn);
      arrow(110, 74, 135, 74); arrow(215, 74, 245, 74); arrow(345, 74, 370, 74); arrow(460, 74, 485, 74); arrow(585, 74, 610, 74); arrow(690, 74, 715, 74);
      S('polyline', { points: '560,98 560,148 480,148', fill: 'none', stroke: C.dim, 'stroke-width': 1.6 }, svg);
      S('polyline', { points: '370,148 295,148 295,100', fill: 'none', stroke: C.dim, 'stroke-width': 1.6 }, svg);
      S('path', { d: 'M295,98 l-4,8 l8,0 z', fill: C.dim }, svg);
      box(370, 128, 110, 40, '÷P 反馈', '÷' + P.p);
      T(svg, 175, 116, '鉴相 ' + fm(P.chk.pfd), 12, C.blue, 'middle');
      T(svg, 700, 116, locked ? '已锁定' : '对拍中…', 13, locked ? C.ok : C.warn, 'middle', 600);
      T(svg, 10, 192, '参考拍', 12, C.dim);
      T(svg, 10, 218, '反馈拍', 12, C.dim);
      var offs = 13 * err, i;
      for (i = 0; i < 20; i++) {
        S('rect', { x: 80 + 36 * i, y: 180, width: 8, height: 15, fill: C.cy }, svg);
        S('rect', { x: 80 + 36 * i + offs, y: 206, width: 8, height: 15, fill: locked ? C.ok : C.warn }, svg);
      }
      T(svg, 810, 205, '错位 ' + r2(err * 100) + '%', 12, locked ? C.ok : C.warn, 'middle');
      var x0 = 70, x1 = 870, yb = 455, yt = 285;
      var ymax = Math.max(P.F, P.fref, 8) * 1.1 || 10, ystep = ymax > 120 ? 40 : ymax > 60 ? 20 : 10;
      ymax = Math.ceil(ymax / (ystep * 4)) * ystep * 4;
      function X(t) { return x0 + (t / TMAX) * (x1 - x0); }
      function Y(f) { return yb - (Math.min(f, ymax) / ymax) * (yb - yt); }
      var g, ticks = 4;
      for (g = 0; g <= ticks; g++) {
        var fv = ymax * g / ticks, yy = Y(fv);
        S('line', { x1: x0, y1: yy, x2: x1, y2: yy, stroke: C.line, 'stroke-width': 1 }, svg);
        T(svg, x0 - 6, yy + 4, String(Math.round(fv)), 11, C.dim, 'end');
      }
      for (g = 0; g <= TMAX; g += 5) { T(svg, X(g), yb + 17, String(g), 11, C.dim, 'middle'); }
      T(svg, x1, yb + 33, '时间 / µs', 11, C.dim, 'end');
      T(svg, x0 - 6, yt - 10, '频率 / MHz', 11, C.dim, 'end');
      function times() {
        var a = [], t;
        for (t = 0; t <= TMAX + 1e-9; t += 0.25) a.push(t);
        [P.lock, P.sw].forEach(function (e) { a.push(e - 0.0005); a.push(e); });
        return a.sort(function (u, v) { return u - v; }).filter(function (v) { return v >= 0 && v <= TMAX; });
      }
      function line(fn, col, w, dash, upto) {
        var pts = times().filter(function (t) { return t <= upto + 1e-9; }).map(function (t) { return r2(X(t)) + ',' + r2(Y(fn(t))); });
        if (pts.length > 1) S('polyline', { points: pts.join(' '), fill: 'none', stroke: col, 'stroke-width': w, 'stroke-dasharray': dash || '', 'stroke-linejoin': 'round' }, svg);
      }
      var pllFn = function (t) { return P.F * (1 - Math.exp(-t / tau)); };
      line(pllFn, C.off, 1.6, '5 4', TMAX);
      line(pllFn, C.dim, 2, '', tcur);
      line(function (t) { return path1(P, t); }, C.blue, 2.4, '', tcur);
      line(function (t) { return cpu(P, t); }, C.warn, 4, '', tcur);
      S('line', { x1: X(P.lock), y1: yt - 4, x2: X(P.lock), y2: yb, stroke: C.ok, 'stroke-dasharray': '4 4', 'stroke-width': 1.5 }, svg);
      T(svg, X(P.lock) + 4, yt + 8, '锁定 ' + P.lock + ' µs', 11, C.ok);
      S('line', { x1: X(P.sw), y1: yt - 4, x2: X(P.sw), y2: yb, stroke: C.warn, 'stroke-dasharray': '4 4', 'stroke-width': 1.5 }, svg);
      T(svg, X(P.sw) - 4, yt + 22, 'CPU 切换 ' + P.sw + ' µs', 11, C.warn, 'end');
      S('line', { x1: X(tcur), y1: yt - 4, x2: X(tcur), y2: yb, stroke: '#fff', 'stroke-width': 1, opacity: 0.6 }, svg);
      var ly = 262, lx = 80;
      [[C.dim, 'PLL 内部输出（锁定前不可用）', 2], [C.blue, 'PATH1 实际输出', 2.4], [C.warn, 'CPU 实际看到的频率', 4]].forEach(function (L) {
        S('line', { x1: lx, y1: ly, x2: lx + 24, y2: ly, stroke: L[0], 'stroke-width': L[2] }, svg);
        T(svg, lx + 30, ly + 4, L[1], 12, C.txt);
        lx += 30 + L[1].length * 13 + 22;
      });
      renderChecks($('pa-checks'), P.chk.list);
      var cpuNow = cpu(P, tcur), msg;
      msg = 't = ' + r2(tcur) + ' µs：' + (locked ? 'PLL 已锁定，输出 ' + fm(P.F) + '。' : 'PLL 还在对拍，参考/反馈错位 ' + r2(err * 100) + '%。') +
        '\nCPU 此刻看到 ' + (cpuNow === 0 ? '没有时钟（停住）' : fm(cpuNow)) + '。';
      if (P.sw >= P.lock) msg += '\n结论：先等锁定、再切换——CPU 从 8 MHz 一次切到 ' + fm(P.F) + '，没有风险。';
      else if (P.mode === 'auto') msg += '\n结论：切换（' + P.sw + ' µs）早于锁定（' + P.lock + ' µs）。AUTO 模式下 CPU 先跑 ' + fm(P.fref) + '，到 ' + P.lock + ' µs 突然跳到 ' + fm(P.F) + '（突变约 ×' + r2(P.F / P.fref) + '），已启动的外设会经历一次频率突变。';
      else msg += '\n结论：切换（' + P.sw + ' µs）早于锁定（' + P.lock + ' µs）。LOCKED_OR_NOTHING 下 PATH1 没输出，CPU 从 ' + P.sw + ' µs 到 ' + P.lock + ' µs 停住共 ' + (P.lock - P.sw) + ' µs，锁定后才继续。';
      $('pa-out').textContent = msg;
    }
    var lp = loop(function (dt) {
      tcur += dt * 6;
      if (tcur >= TMAX) { tcur = TMAX; draw(); setPlayBtn($('pa-play'), false, '暂停', '播放'); return false; }
      draw();
      return true;
    });
    function stopPlay() { lp.stop(); setPlayBtn($('pa-play'), false, '暂停', '播放'); }
    $('pa-play').addEventListener('click', function () {
      if (lp.isOn()) { stopPlay(); return; }
      if (tcur >= TMAX) tcur = 0;
      setPlayBtn(this, true, '暂停', '播放');
      lp.start();
    });
    $('pa-step').addEventListener('click', function () { stopPlay(); tcur = Math.min(TMAX, tcur + 2); draw(); });
    $('pa-reset').addEventListener('click', function () { stopPlay(); tcur = 0; draw(); });
    $('pa-early').addEventListener('click', function () {
      stopPlay();
      $('pa-sw').value = 8;
      if (num('pa-lock') <= 8) $('pa-lock').value = 25;
      tcur = 0; draw();
      setPlayBtn($('pa-play'), true, '暂停', '播放');
      lp.start();
    });
    ['pa-ref', 'pa-q', 'pa-p', 'pa-o', 'pa-mode', 'pa-lock', 'pa-sw'].forEach(function (id) {
      $(id).addEventListener('input', draw);
      $(id).addEventListener('change', draw);
    });
    tcur = TMAX;
    draw();
  }

  /* ================= 动画 3：时钟树 ================= */
  function initTree() {
    var svg = $('tree-svg');
    if (!svg) return;
    var ID = ['tree-ref', 'tree-eco', 'tree-q', 'tree-p', 'tree-o', 'tree-root', 'tree-rdiv', 'tree-fdiv', 'tree-pdiv', 'tree-sdiv', 'tree-cdiv'];
    var NODES = {
      imo: { x: 20, y: 40, w: 170, h: 64, name: 'IMO' },
      eco: { x: 20, y: 150, w: 170, h: 64, name: 'ECO（晶体）' },
      pll: { x: 260, y: 95, w: 190, h: 84, name: 'PLL（PATH1）' },
      path0: { x: 260, y: 270, w: 190, h: 64, name: 'PATH0' },
      hf0: { x: 520, y: 150, w: 150, h: 80, name: 'CLK_HF0 根时钟' },
      fast: { x: 740, y: 20, w: 140, h: 70, name: 'CLK_FAST → CM4' },
      peri: { x: 740, y: 140, w: 140, h: 70, name: 'CLK_PERI' },
      slow: { x: 740, y: 260, w: 140, h: 70, name: 'CLK_SLOW → CM0+' },
      can: { x: 740, y: 370, w: 140, h: 70, name: 'CAN 时钟' }
    };
    var EXPL = {
      imo: 'IMO 是芯片自带的 8 MHz 小钟，上电就响，不用任何外部元件，但误差 ±4%。好比一位不用请、永远在场的鼓手，手艺糙，CPU 够用，CAN 不够。',
      eco: 'ECO 是接外部晶体的鼓手，频率准（偏差只有几十 ppm），但需要先“起振”才能用。HB-1 接 16 MHz。这里只当 PLL 的参考；如果你让根时钟直接走 PATH0，它就没用上。',
      pll: 'PLL 是“加速助理”：把参考时钟除以 Q，乘以 P，再除以 OUT。锁定之前输出不能用。红色说明某一条约束（输入/鉴相/VCO/输出范围）越界了。',
      path0: 'PATH0 是一条岔路，复位默认选 IMO（上面还挂着 FLL，复位时被旁路）。根时钟选它，就等于直接听 IMO 的 8 MHz。',
      hf0: 'CLK_HF0 是整棵树的主干，CPU 子系统和所有外设的拍子都从这里分出去。根时钟的预分频只能是 1、2、4、8；上限 160 MHz（IMO 作 PLL 参考时按 155 MHz 检查）。超过 100 MHz 要先加存储器等待周期。',
      fast: 'CLK_FAST 是主干分给 Cortex-M4 的一枝，上限同主干。这一枝一变，M4 的执行速度、SysTick 的节拍立刻跟着变。',
      peri: 'CLK_PERI 是所有外设分频器的“总源”，上限 100 MHz（IMO 作 PLL 参考时按 98 MHz）。外设再各自用自己的分频器从它取拍子。',
      slow: 'CLK_SLOW 从 CLK_PERI 再分一次，给 Cortex-M0+、Crypto 和 DMA。它和 CLK_FAST 的组合必须落在 D1 表 48 列出的 CM4/CM0+ 组合里。',
      can: 'CAN 时钟 = CLK_PERI 经某个外设分频器后的结果。分频器算对了，不代表 CAN 控制器选中了它；CAN 要精度，所以 CLK_PERI 必须来自 ECO 而不是 IMO。'
    };
    var EDGES = [
      { id: 'imo-pll', d: 'M190,72 L240,72 L240,130 L260,130' },
      { id: 'eco-pll', d: 'M190,182 L240,182 L240,160 L260,160' },
      { id: 'imo-path0', d: 'M190,90 L210,90 L210,285 L260,285' },
      { id: 'pll-hf0', d: 'M450,137 L485,137 L485,175 L520,175' },
      { id: 'path0-hf0', d: 'M450,302 L485,302 L485,210 L520,210' },
      { id: 'hf0-fast', d: 'M670,190 L705,190 L705,55 L740,55', lx: 706, ly: 48, label: 'fdiv' },
      { id: 'hf0-peri', d: 'M670,190 L705,190 L705,175 L740,175', lx: 706, ly: 168, label: 'pdiv' },
      { id: 'peri-slow', d: 'M810,210 L810,260', lx: 816, ly: 240, label: 'sdiv' },
      { id: 'peri-can', d: 'M880,175 L893,175 L893,405 L880,405', lx: 836, ly: 398, label: 'cdiv' }
    ];
    var els = { nodes: {}, edges: {}, labels: {} };
    var model = null, sel = null, offset = 0, visible = true;
    function build() {
      clear(svg);
      EDGES.forEach(function (e) {
        var g = S('g', null, svg);
        S('path', { d: e.d, fill: 'none', stroke: C.line, 'stroke-width': 2 }, g);
        var flow = S('path', { d: e.d, fill: 'none', stroke: C.cy, 'stroke-width': 4, 'stroke-linecap': 'round', 'stroke-dasharray': '0.1 20' }, g);
        els.edges[e.id] = flow;
        if (e.label) els.labels[e.id] = T(svg, e.lx, e.ly, '', 12, C.blue, e.id === 'peri-can' ? 'end' : 'start', 600);
      });
      Object.keys(NODES).forEach(function (k) {
        var n = NODES[k];
        var g = S('g', { tabindex: 0, role: 'button', 'aria-label': n.name, style: 'cursor:pointer' }, svg);
        var rect = S('rect', { x: n.x, y: n.y, width: n.w, height: n.h, rx: 10, fill: '#13243a', stroke: C.cy, 'stroke-width': 2 }, g);
        T(g, n.x + 10, n.y + 20, n.name, 13, C.dim, 'start', 600);
        var f = T(g, n.x + 10, n.y + 41, '', 18, C.txt, 'start', 700);
        var sub = T(g, n.x + 10, n.y + 58, '', 12, C.dim);
        els.nodes[k] = { g: g, rect: rect, f: f, sub: sub };
        var pick = function (ev) { if (ev) ev.stopPropagation(); select(k); };
        g.addEventListener('click', pick);
        g.addEventListener('keydown', function (ev) {
          if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); ev.stopPropagation(); select(k); }
        });
      });
      T(svg, 20, 462, '光点越密，频率越高（示意）；红色 = 越界；灰色 = 当前没用到；橙色 = 需留意', 12, C.dim);
      var cards = $('tree-cards');
      cards.textContent = '';
      Object.keys(NODES).forEach(function (k) {
        var b = el('button', 'tcard');
        b.type = 'button';
        b.setAttribute('data-k', k);
        b.appendChild(el('span', 'tn', NODES[k].name));
        b.appendChild(el('span', 'tf', ''));
        b.addEventListener('click', function () { select(k); });
        cards.appendChild(b);
      });
    }
    function compute() {
      var st = {
        ref: $('tree-ref').value, eco: num('tree-eco'), q: num('tree-q'), p: num('tree-p'), o: num('tree-o'),
        root: $('tree-root').value, rdiv: num('tree-rdiv'), fdiv: num('tree-fdiv'), pdiv: num('tree-pdiv'), sdiv: num('tree-sdiv'), cdiv: num('tree-cdiv')
      };
      var m = { st: st }, usePll = st.root === 'path1';
      m.fref = st.ref === 'imo' ? 8 : st.eco;
      m.chk = pllChecks(m.fref, st.q, st.p, st.o);
      m.pllOut = isFinite(m.chk.pll) ? m.chk.pll : 0;
      m.src = usePll ? m.pllOut : 8;
      m.hf0 = m.src / st.rdiv;
      m.fast = m.hf0 / st.fdiv;
      m.peri = m.hf0 / st.pdiv;
      m.slow = m.peri / st.sdiv;
      m.can = m.peri / st.cdiv;
      var imoRef = usePll && st.ref === 'imo';
      m.hfMax = imoRef ? 155 : 160;
      m.periMax = imoRef ? 98 : 100;
      var list = [];
      function add(ok, text, warn) { list.push({ ok: ok, text: text, warn: warn }); }
      if (usePll) m.chk.list.forEach(function (x) { list.push(x); });
      else list.push({ ok: true, info: true, text: '根时钟走 PATH0：PLL 没有被用到，约束检查只针对后面的分频与上限。' });
      [['fdiv', 'CLK_FAST'], ['pdiv', 'CLK_PERI'], ['sdiv', 'CLK_SLOW'], ['cdiv', 'CAN 分频器']].forEach(function (a) {
        var v = st[a[0]];
        add(v >= 1 && v <= 256 && v === Math.floor(v), a[1] + ' 除数 ' + v + '，要求整数 1–256（字段写 值−1）');
      });
      var hfOk = m.hf0 <= m.hfMax, fastOk = m.fast <= m.hfMax, periOk = m.peri <= m.periMax, slowOk = m.slow <= m.periMax, canOk = m.can <= m.periMax;
      add(hfOk, 'CLK_HF0 = ' + fm(m.hf0) + '，上限 ' + m.hfMax + ' MHz' + (imoRef ? '（IMO 作 PLL 参考）' : ''));
      add(fastOk, 'CLK_FAST（CM4）= ' + fm(m.fast) + '，上限 ' + m.hfMax + ' MHz');
      add(periOk, 'CLK_PERI = ' + fm(m.peri) + '，上限 ' + m.periMax + ' MHz');
      add(slowOk, 'CLK_SLOW（CM0+）= ' + fm(m.slow) + '，上限 ' + m.periMax + ' MHz');
      add(canOk, 'CAN 分频器输出 = ' + fm(m.can) + '，不超过 CLK_PERI 上限');
      var cm4 = Math.round(m.fast), cm0 = Math.round(m.slow);
      var pairs = [[160, 80], [120, 60], [100, 100], [80, 80]];
      var listed = usePll ? pairs.some(function (x) { return x[0] === cm4 && x[1] === cm0; }) : true;
      if (usePll) add(true, 'CM4/CM0+ = ' + cm4 + '/' + cm0 + ' MHz ' + (listed ? '在 D1 表 48 列出的组合中' : '不在 D1 表 48 列出的组合中，需向原厂资料确认'), !listed);
      m.listed = listed;
      if (m.hf0 > 100) list.push({ ok: true, info: true, text: 'CLK_HF0 > 100 MHz：必须先把 Flash/ROM/SRAM 等待周期加上，再升频（D3 第 128/159/164 页）' });
      m.list = list;
      m.status = {
        imo: 'ok', eco: usePll && st.ref === 'eco' ? 'ok' : 'unused',
        pll: usePll ? (m.chk.allOk ? 'ok' : 'bad') : 'unused',
        path0: usePll ? 'unused' : 'ok',
        hf0: hfOk ? 'ok' : 'bad', fast: fastOk ? (listed ? 'ok' : 'warn') : 'bad', peri: periOk ? 'ok' : 'bad',
        slow: slowOk ? (listed ? 'ok' : 'warn') : 'bad', can: canOk ? 'ok' : 'bad'
      };
      m.ef = {
        'imo-pll': usePll && st.ref === 'imo' ? 8 : 0, 'eco-pll': usePll && st.ref === 'eco' ? st.eco : 0, 'imo-path0': usePll ? 0 : 8,
        'pll-hf0': usePll ? m.pllOut : 0, 'path0-hf0': usePll ? 0 : 8 / 1,
        'hf0-fast': m.fast, 'hf0-peri': m.peri, 'peri-slow': m.slow, 'peri-can': m.can
      };
      m.lab = { fdiv: '÷' + st.fdiv, pdiv: '÷' + st.pdiv, sdiv: '÷' + st.sdiv, cdiv: '÷' + st.cdiv };
      return m;
    }
    function gapOf(f) { return Math.max(6, Math.min(80, 8 + 52 * Math.pow(8 / f, 0.6))); }
    function update() {
      var m = model = compute();
      var colors = { ok: C.cy, bad: C.bad, warn: C.warn, unused: C.off };
      var vals = {
        imo: [fm(8), '±4%，上电即有'], eco: [m.st.ref === 'eco' || m.st.root === 'path1' ? fm(m.st.eco) : fm(m.st.eco), m.status.eco === 'unused' ? '当前没用到' : '作 PLL 参考'],
        pll: [fm(m.pllOut), 'Q' + m.st.q + ' P' + m.st.p + ' OUT' + m.st.o + ' · VCO ' + fm(m.chk.vco)],
        path0: [m.status.path0 === 'ok' ? fm(8) : '—', m.status.path0 === 'ok' ? 'IMO 直通' : '当前没用到'],
        hf0: [fm(m.hf0), '来自 ' + (m.st.root === 'path1' ? 'PATH1' : 'PATH0') + ' ÷' + m.st.rdiv],
        fast: [fm(m.fast), '÷' + m.st.fdiv], peri: [fm(m.peri), '÷' + m.st.pdiv], slow: [fm(m.slow), '÷' + m.st.sdiv], can: [fm(m.can), '÷' + m.st.cdiv]
      };
      Object.keys(NODES).forEach(function (k) {
        var s = m.status[k], e = els.nodes[k];
        e.rect.setAttribute('stroke', colors[s]);
        e.rect.setAttribute('stroke-width', sel === k ? 4 : 2);
        e.rect.setAttribute('fill', s === 'bad' ? 'rgba(255,159,159,.14)' : s === 'warn' ? 'rgba(242,193,139,.12)' : s === 'unused' ? '#101b2b' : '#13243a');
        e.f.textContent = vals[k][0];
        e.f.setAttribute('fill', s === 'unused' ? C.off : s === 'bad' ? C.bad : C.txt);
        e.sub.textContent = vals[k][1];
        e.g.setAttribute('aria-label', NODES[k].name + '，' + vals[k][0] + (s === 'bad' ? '，越界' : s === 'unused' ? '，当前没用到' : ''));
      });
      EDGES.forEach(function (e) {
        var f = m.ef[e.id], p = els.edges[e.id];
        if (!(f > 0)) { p.setAttribute('stroke-dasharray', '0.1 2000'); p.setAttribute('opacity', 0); }
        else { p.setAttribute('stroke-dasharray', '0.1 ' + r2(gapOf(f))); p.setAttribute('opacity', 1); }
        p.setAttribute('stroke', (e.id === 'hf0-fast' && m.status.fast === 'bad') || (e.id === 'hf0-peri' && m.status.peri === 'bad') || (e.id === 'peri-can' && m.status.can === 'bad') || (e.id === 'peri-slow' && m.status.slow === 'bad') || (e.id === 'pll-hf0' && m.status.pll === 'bad') ? C.bad : C.cy);
        if (els.labels[e.id]) els.labels[e.id].textContent = m.lab[e.label];
      });
      var cards = $('tree-cards').querySelectorAll('.tcard');
      [].forEach.call(cards, function (b) {
        var k = b.getAttribute('data-k'), s = m.status[k];
        b.querySelector('.tf').textContent = vals[k][0];
        b.className = 'tcard ' + s + (sel === k ? ' sel' : '');
      });
      renderChecks($('tree-checks'), m.list);
    }
    function select(k) {
      sel = k;
      $('tree-explain').textContent = NODES[k].name + '：' + EXPL[k];
      update();
    }
    var PRESETS = {
      reset: { 'tree-ref': 'imo', 'tree-eco': 16, 'tree-q': 1, 'tree-p': 22, 'tree-o': 2, 'tree-root': 'path0', 'tree-rdiv': 1, 'tree-fdiv': 1, 'tree-pdiv': 1, 'tree-sdiv': 1, 'tree-cdiv': 1 },
      hb1: { 'tree-ref': 'eco', 'tree-eco': 16, 'tree-q': 2, 'tree-p': 30, 'tree-o': 2, 'tree-root': 'path1', 'tree-rdiv': 1, 'tree-fdiv': 1, 'tree-pdiv': 2, 'tree-sdiv': 1, 'tree-cdiv': 3 },
      bad: { 'tree-ref': 'eco', 'tree-eco': 24, 'tree-q': 1, 'tree-p': 30, 'tree-o': 2, 'tree-root': 'path1', 'tree-rdiv': 1, 'tree-fdiv': 1, 'tree-pdiv': 1, 'tree-sdiv': 1, 'tree-cdiv': 1 }
    };
    function preset(name) {
      var P = PRESETS[name];
      ID.forEach(function (id) { $(id).value = P[id]; });
      update();
    }
    build();
    $('tree-p-reset').addEventListener('click', function () { preset('reset'); });
    $('tree-p-hb1').addEventListener('click', function () { preset('hb1'); });
    $('tree-p-bad').addEventListener('click', function () { preset('bad'); });
    ID.forEach(function (id) { $(id).addEventListener('input', update); $(id).addEventListener('change', update); });
    var lp = loop(function (dt) {
      if (!visible) return true;
      offset -= dt * 46;
      EDGES.forEach(function (e) { els.edges[e.id].setAttribute('stroke-dashoffset', r2(offset)); });
      return true;
    });
    $('tree-play').addEventListener('click', function () {
      if (lp.isOn()) { lp.stop(); setPlayBtn(this, false, '暂停光点', '播放光点'); }
      else { lp.start(); setPlayBtn(this, true, '暂停光点', '播放光点'); }
    });
    $('tree-step').addEventListener('click', function () {
      if (lp.isOn()) { lp.stop(); setPlayBtn($('tree-play'), false, '暂停光点', '播放光点'); }
      offset -= 14;
      EDGES.forEach(function (e) { els.edges[e.id].setAttribute('stroke-dashoffset', r2(offset)); });
    });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) { visible = en[0].isIntersecting; }, { threshold: 0.01 }).observe(svg);
    }
    preset('hb1');
    setPlayBtn($('tree-play'), false, '暂停光点', '播放光点');
    if (!reduce) { lp.start(); setPlayBtn($('tree-play'), true, '暂停光点', '播放光点'); }
  }

  /* ================= 动画 4：六阶段播放器 ================= */
  function initStage() {
    var svg = $('stage-svg');
    if (!svg) return;
    var NODE = {
      imo: { x: 30, y: 30, w: 140, h: 54, n: 'IMO' }, eco: { x: 30, y: 130, w: 140, h: 54, n: 'ECO 晶体' },
      fll: { x: 250, y: 30, w: 130, h: 54, n: 'FLL' }, pll: { x: 250, y: 130, w: 130, h: 54, n: 'PLL' },
      hf0: { x: 470, y: 80, w: 140, h: 64, n: 'CLK_HF0' },
      cm4: { x: 700, y: 20, w: 170, h: 54, n: 'CM4（CLK_FAST）' }, peri: { x: 700, y: 100, w: 170, h: 54, n: 'CLK_PERI' }, can: { x: 700, y: 180, w: 170, h: 54, n: 'CAN 时钟' }
    };
    var EDG = {
      'imo-fll': 'M170,57 L250,57', 'imo-hf0': 'M100,30 L100,8 L540,8 L540,80', 'fll-hf0': 'M380,57 L425,57 L425,100 L470,100',
      'imo-pll': 'M170,70 L210,70 L210,145 L250,145', 'eco-pll': 'M170,165 L250,165', 'pll-hf0': 'M380,157 L425,157 L425,125 L470,125',
      'hf0-cm4': 'M610,100 L655,100 L655,47 L700,47', 'hf0-peri': 'M610,112 L655,112 L655,127 L700,127', 'peri-can': 'M785,154 L785,180'
    };
    var PH = ['阶段0', '阶段1', '阶段2', '阶段3', '阶段3', '阶段3', '阶段3', '阶段3', '阶段3', '阶段4', '阶段5', '阶段5', '阶段5', '阶段5'];
    var OFF = ['off', '关'];
    function cc() { return parseInt($('stage-cc').value, 10); }
    function handoff() {
      var c = cc();
      if (c === 0) return { f: '8 MHz', fll: ['off', '未使能'], e: ['imo-hf0'], tx: 'CLOCK_CONFIG = 0：交接时钟仍是 8 MHz，IMO 经 PATH0 直通。' };
      if (c === 1) return { f: '25 MHz', fll: ['on', '→ 25 MHz'], e: ['imo-fll', 'fll-hf0'], tx: 'CLOCK_CONFIG = 1：原厂引导已把 FLL 打开，CLK_HF0 = 25 MHz（IMO + FLL）。' };
      if (c === 2) return { f: '50 MHz', fll: ['on', '→ 50 MHz'], e: ['imo-fll', 'fll-hf0'], tx: 'CLOCK_CONFIG = 2：FLL 已打开，CLK_HF0 = 50 MHz。' };
      return { f: '随 ROM 配置', fll: ['on', 'ROM 配置'], e: ['imo-fll', 'fll-hf0'], tx: 'CLOCK_CONFIG = 3：沿用 ROM 引导配置，频率以器件专用手册为准（约 100 MHz 量级，待核实）。' };
    }
    function steps() {
      var H = handoff();
      function st(o) { return o; }
      var base = { imo: ['on', '8 MHz'], eco: OFF, fll: H.fll, pll: OFF, hf0: ['on', H.f], cm4: ['on', H.f], peri: ['on', H.f], can: ['off', '未使能'] };
      function mk(over, edges) { var o = {}, k; for (k in base) o[k] = base[k]; for (k in over) o[k] = over[k]; return { s: o, e: edges }; }
      var run = { imo: ['on', '8 MHz'], eco: ['on', '16 MHz'], fll: H.fll, pll: ['on', '120 MHz'], hf0: ['on', '120 MHz'], cm4: ['on', '120 MHz'], peri: ['on', '60 MHz'], can: ['on', '20 MHz'] };
      var arr = [];
      arr.push({
        t: '复位释放：硬件默认值', who: '硬件', cpu: 'CPU 取到复位向量，执行 ROM 引导代码，时钟 8 MHz。',
        tx: '电源稳定、复位释放。IMO 自己就响；CLK_PATH_SELECT0 默认选 IMO，FLL 未使能并被旁路，CLK_ROOT_SELECT0 默认选 PATH0、预分频 ÷1。所以 CLK_HF0 = 8 MHz，CM4、CLK_PERI、CLK_SLOW 全部 ÷1 = 8 MHz。',
        code: '// 没有任何软件参与\nIMO(8 MHz) → PATH0 → CLK_HF0 ÷1 = 8 MHz',
        m: { imo: ['on', '8 MHz'], eco: OFF, fll: ['off', '未使能'], pll: OFF, hf0: ['on', '8 MHz'], cm4: ['on', '8 MHz'], peri: ['on', '8 MHz'], can: ['off', '未使能'] }, e: ['imo-hf0']
      });
      var h = mk({}, H.e);
      arr.push({ t: '原厂引导交接时钟', who: '原厂固件', cpu: 'CPU 带着交接时钟（' + H.f + '）进入用户启动代码。', tx: H.tx + '引导结束后时钟保持不变，用户代码拿到的就是这个。', code: '// TOC2_FLAGS.CLOCK_CONFIG 决定\n// 引导结束后保持，不会自动回 8 MHz', m: h.s, e: h.e });
      arr.push({ t: '启动代码：建 C 运行环境', who: '启动代码', cpu: '设栈、拷贝 .data、清零 .bss；时钟没变。', tx: '启动代码只搭 C 运行环境，不碰时钟。让它再多改一次时钟，等于多了一个“时钟所有者”，会让后面 Mcu 看到的初始状态与假设不符。', code: 'Reset_Handler:\n  set SP; copy .data; zero .bss\n  call main()   // 时钟保持交接值', m: h.s, e: h.e });
      var s3 = mk({ eco: ['wait', '起振中…'] }, h.e);
      arr.push({ t: 'Mcu_InitClock：使能 ECO 起振', who: 'Mcu 驱动', cpu: 'CPU 仍在交接时钟上执行；晶体需要一段时间才稳定。', tx: '设置 ECO 的 TRIM 并使能。晶体起振需要时间，起振完成前它不能被用作参考。', code: 'Mcu_InitClock(settingId):\n  ECO_CONFIG = trim | enable\n  // 此时晶体在起振，CPU 不受影响', m: s3.s, e: s3.e });
      var s4 = mk({ eco: ['on', '16 MHz'] }, h.e);
      arr.push({ t: 'ECO 起振完成', who: 'Mcu 驱动', cpu: '仍在交接时钟上。', tx: '读到 ECO_READY 与 ECO_OK 之后，晶体才算可用。PATH1 现在可以把它选作 PLL 参考。', code: 'wait ( ECO_STATUS.ECO_READY && ECO_OK )   // 设超时\nCLK_PATH_SELECT1.PATH_MUX = ECO', m: s4.s, e: h.e });
      arr.push({ t: '先加存储器等待周期', who: 'Mcu 驱动', cpu: 'CPU 仍在交接时钟上；等待周期要在升频之前加好。', tx: '目标 CLK_HF0 = 120 MHz 超过 100 MHz，必须先把 Flash、ROM、SRAM 的等待周期加上，否则一升频，取指和读数就可能出错（D3 第 128/159/164 页）。', code: 'FLASHC.MAIN_WS = 1\nROM.SLOW_WS  = 1\nSRAM.SLOW_WS = 1\n// 然后才能升频', m: s4.s, e: h.e });
      var s6 = mk({ eco: ['on', '16 MHz'], pll: ['wait', '锁定中 ≤35 µs'] }, h.e);
      arr.push({ t: '配置 PLL 并使能（只是“开始”）', who: 'Mcu 驱动', cpu: 'Mcu_InitClock 立刻返回 E_OK，PLL 还没锁定。', tx: '先写 Q、P、OUT 再使能 PLL。Mcu_InitClock 启动锁定后马上返回 E_OK，这只表示“已开始”，不表示 PLL 能用。', code: 'PLL.REFERENCE_DIV = 2;  FEEDBACK_DIV = 30;  OUTPUT_DIV = 2\nPLL.ENABLE = 1\nreturn E_OK;   // 只表示已开始', m: s6.s, e: ['eco-pll'] });
      var s7 = mk({ eco: ['on', '16 MHz'], pll: ['on', '120 MHz'] }, h.e);
      arr.push({ t: 'PLL 锁定', who: 'Mcu 驱动', cpu: 'CPU 还在交接时钟上，没有被切换。', tx: '用 Mcu_GetPllStatus 轮询到 MCU_PLL_LOCKED（最长 35 µs，设超时）。锁定之前不能分发。', code: 'while (Mcu_GetPllStatus() != MCU_PLL_LOCKED) { if (timeout) goto error; }', m: s7.s, e: ['eco-pll', 'pll-hf0'] });
      arr.push({ t: '分发：CLK_HF0 切到 PATH1', who: 'Mcu 驱动', cpu: 'CPU 从交接时钟一次跳到 120 MHz；SysTick 节拍同比变化。', tx: 'Mcu_DistributePllClock：先设好 CLK_PERI、CLK_SLOW 的分频让切换后不超限，再把根时钟切到 PATH1。CM4 = 120 MHz，CLK_PERI = 60 MHz。', code: 'CLK_PERI ÷2;  CLK_SLOW ÷1\nCLK_ROOT_SELECT0 = PATH1\nMcu_DistributePllClock();', m: { imo: ['on', '8 MHz'], eco: ['on', '16 MHz'], fll: H.fll[0] === 'on' ? ['off', '不再使用'] : H.fll, pll: ['on', '120 MHz'], hf0: ['on', '120 MHz'], cm4: ['on', '120 MHz'], peri: ['on', '60 MHz'], can: ['off', '未初始化'] }, e: ['eco-pll', 'pll-hf0', 'hf0-cm4', 'hf0-peri'] });
      arr.push({ t: '外设驱动按参考点初始化', who: 'Can / Spi / Gpt 驱动', cpu: '外设按 Mcu 申报的参考点（Hz）计算位时序。', tx: 'CAN 分频器 ÷3 把 60 MHz 变成 20 MHz，CAN 驱动按申报的 20 MHz 算位时序。驱动不会回读硬件核对：申报值若与实际不符，波特率就全错。', code: 'Can_Init(cfg)   // 用 McuClockReferencePointFrequency 算位时序', m: { imo: ['on', '8 MHz'], eco: ['on', '16 MHz'], fll: run.fll[0] === 'on' ? ['off', '不再使用'] : H.fll, pll: ['on', '120 MHz'], hf0: ['on', '120 MHz'], cm4: ['on', '120 MHz'], peri: ['on', '60 MHz'], can: ['on', '20 MHz'] }, e: ['eco-pll', 'pll-hf0', 'hf0-cm4', 'hf0-peri', 'peri-can'] });
      arr.push({ t: '睡前：CLK_HF0 回到 IMO', who: '电源管理软件', cpu: 'CPU 降到 8 MHz；PLL 改接并关闭。', tx: '以 ECO 为参考的 PLL 必须在进入 DeepSleep 之前改接（D3 表 17-3），所以先把 CLK_HF0 切回 IMO，再关 PLL 与 ECO。CAN 先停用。', code: 'CLK_ROOT_SELECT0 = PATH0 (IMO)\nPLL.ENABLE = 0;  ECO.ENABLE = 0\n// 然后才发起 DeepSleep', m: { imo: ['on', '8 MHz'], eco: OFF, fll: ['off', '未使能'], pll: OFF, hf0: ['on', '8 MHz'], cm4: ['on', '8 MHz'], peri: ['on', '8 MHz'], can: ['off', '已停用'] }, e: ['imo-hf0'] });
      arr.push({ t: 'DeepSleep：时钟全部停止', who: '硬件', cpu: 'CPU 停止；时钟寄存器配置保持，但分频计数器清零。', tx: 'DeepSleep 关掉 IMO、ECO 和 PLL。寄存器设置保留，但不会有任何拍子。调试器连接时 DeepSleep 会变成 Sleep（D3 第 225 页），实验时要断开。', code: 'WFI   // 进入 DeepSleep', m: { imo: OFF, eco: OFF, fll: OFF, pll: OFF, hf0: OFF, cm4: ['off', '停'], peri: OFF, can: OFF }, e: [] });
      arr.push({ t: '唤醒：先在 IMO 8 MHz 上恢复', who: '硬件', cpu: 'CPU 在 8 MHz 恢复执行，晶体和 PLL 还没起来。', tx: '唤醒源到来，IMO 先起来，CPU 在 8 MHz 上继续。此刻的时钟树等同于复位默认——设计时钟还没有。', code: '// 唤醒后第一段代码跑在 8 MHz\n// 需要重新执行 ECO → PLL → 分发', m: { imo: ['on', '8 MHz'], eco: OFF, fll: OFF, pll: OFF, hf0: ['on', '8 MHz'], cm4: ['on', '8 MHz'], peri: ['on', '8 MHz'], can: OFF }, e: ['imo-hf0'] });
      arr.push({ t: '重新起振、锁定、分发', who: 'Mcu 驱动', cpu: '回到 120 MHz，CAN 重新使能。', tx: '唤醒后的时钟恢复是第 4 到第 9 步的“缩小重演”：ECO 起振 → 等 READY → PLL 锁定 → 分发 → 外设恢复。同样要等锁定，同样要分发。', code: 'Mcu_InitClock(); wait locked; Mcu_DistributePllClock();', m: { imo: ['on', '8 MHz'], eco: ['on', '16 MHz'], fll: OFF, pll: ['on', '120 MHz'], hf0: ['on', '120 MHz'], cm4: ['on', '120 MHz'], peri: ['on', '60 MHz'], can: ['on', '20 MHz'] }, e: ['eco-pll', 'pll-hf0', 'hf0-cm4', 'hf0-peri', 'peri-can'] });
      return arr;
    }
    var cur = 0, acc = 0, STEPS = steps();
    var els = { n: {}, e: {} };
    var COL = { on: C.ok, wait: C.warn, off: C.off };
    function build() {
      clear(svg);
      var g = S('g', { transform: 'translate(0,18)' }, svg);
      Object.keys(EDG).forEach(function (k) { els.e[k] = S('path', { d: EDG[k], fill: 'none', stroke: C.line, 'stroke-width': 2.5, 'stroke-linejoin': 'round' }, g); });
      T(g, 300, 3, 'IMO 经 PATH0 直通（FLL 旁路）', 11, C.dim);
      Object.keys(NODE).forEach(function (k) {
        var n = NODE[k], rect = S('rect', { x: n.x, y: n.y, width: n.w, height: n.h, rx: 9, fill: '#13243a', stroke: C.off, 'stroke-width': 2 }, g);
        T(g, n.x + 10, n.y + 21, n.n, 13, C.dim, 'start', 600);
        els.n[k] = { rect: rect, v: T(g, n.x + 10, n.y + (n.h > 60 ? 48 : 43), '', 16, C.txt, 'start', 700) };
      });
      els.banner = S('rect', { x: 30, y: 270, width: 840, height: 52, rx: 10, fill: '#13243a', stroke: C.line }, svg);
      els.cpu = T(svg, 46, 303, '', 15, C.txt, 'start', 600);
      els.dots = [];
      PH.forEach(function (p, i) {
        var x = 60 + i * 60;
        var c = S('circle', { cx: x, cy: 355, r: 9, fill: C.bg, stroke: C.off, 'stroke-width': 2 }, svg);
        T(svg, x, 359, String(i + 1), 10, C.dim, 'middle');
        T(svg, x, 381, p, 10, C.dim, 'middle');
        els.dots.push(c);
      });
    }
    function render() {
      var s = STEPS[cur];
      Object.keys(NODE).forEach(function (k) {
        var v = s.m[k], col = COL[v[0]];
        els.n[k].rect.setAttribute('stroke', col);
        els.n[k].rect.setAttribute('fill', v[0] === 'on' ? 'rgba(143,227,197,.10)' : v[0] === 'wait' ? 'rgba(242,193,139,.14)' : '#101b2b');
        els.n[k].v.textContent = v[1];
        els.n[k].v.setAttribute('fill', v[0] === 'off' ? C.off : C.txt);
      });
      Object.keys(EDG).forEach(function (k) {
        var on = s.e.indexOf(k) >= 0;
        els.e[k].setAttribute('stroke', on ? C.ok : C.line);
        els.e[k].setAttribute('stroke-width', on ? 4 : 2.5);
      });
      els.cpu.textContent = 'CPU：' + s.cpu;
      els.dots.forEach(function (d, i) { d.setAttribute('fill', i === cur ? C.warn : (i < cur ? C.ok : C.bg)); d.setAttribute('stroke', i === cur ? C.warn : (i < cur ? C.ok : C.off)); });
      var list = $('stage-list');
      [].forEach.call(list.children, function (li, i) { li.className = i === cur ? 'cur' : (i < cur ? 'done' : ''); });
      var card = $('stage-card');
      card.textContent = '';
      card.appendChild(el('h4', null, '第 ' + (cur + 1) + ' / ' + STEPS.length + ' 步 · ' + PH[cur] + ' · ' + s.t));
      card.appendChild(el('p', 'who', '谁在控制时钟：' + s.who));
      card.appendChild(el('p', null, s.tx));
      card.appendChild(el('pre', null, s.code));
      card.appendChild(el('p', 'cpu', 'CPU：' + s.cpu));
      $('stage-prev').disabled = cur === 0;
      $('stage-next').disabled = cur === STEPS.length - 1;
    }
    function go(i) { cur = Math.max(0, Math.min(STEPS.length - 1, i)); render(); }
    var lp = loop(function (dt) {
      acc += dt;
      if (acc < 2.4) return true;
      acc = 0;
      if (cur >= STEPS.length - 1) { setPlayBtn($('stage-play'), false, '暂停', '自动播放'); return false; }
      go(cur + 1);
      return true;
    });
    function stopPlay() { lp.stop(); setPlayBtn($('stage-play'), false, '暂停', '自动播放'); }
    build();
    var list = $('stage-list');
    STEPS.forEach(function (s, i) {
      var li = el('li');
      var b = el('button', null, (i + 1) + '. ' + s.t);
      b.type = 'button';
      b.addEventListener('click', function () { stopPlay(); go(i); });
      li.appendChild(b);
      list.appendChild(li);
    });
    $('stage-prev').addEventListener('click', function () { stopPlay(); go(cur - 1); });
    $('stage-next').addEventListener('click', function () { stopPlay(); go(cur + 1); });
    $('stage-reset').addEventListener('click', function () { stopPlay(); go(0); });
    $('stage-play').addEventListener('click', function () {
      if (lp.isOn()) { stopPlay(); return; }
      if (cur >= STEPS.length - 1) go(0);
      acc = 0;
      setPlayBtn(this, true, '暂停', '自动播放');
      lp.start();
    });
    $('stage-cc').addEventListener('change', function () { STEPS = steps(); render(); });
    render();
  }

  /* ================= 动画 5：采样点漂移 ================= */
  function initDrift() {
    var svg = $('drift-svg');
    if (!svg) return;
    var NB = 13, shown = NB, acc = 0, W = 60, X0 = 60, TQ = W / 16;
    function draw() {
      var x = num('drift-x'), df = x / 100;
      $('drift-x-v').textContent = r2(x) + ' %';
      clear(svg);
      T(svg, 60, 28, '一帧里连续 13 位没有重新同步：每位采样点（菱形）相对理想位置（绿线）的漂移', 14, C.dim);
      var k, first = -1, last = 0;
      for (k = 0; k < NB; k++) {
        S('rect', { x: X0 + k * W, y: 50, width: W, height: 100, fill: k % 2 ? '#13243a' : '#101b2b', stroke: C.line }, svg);
        T(svg, X0 + k * W + W / 2, 66, '位' + k, 11, C.dim, 'middle');
        var d = 2 * df * (16 * k + 13);
        var show = k < shown;
        var xi = X0 + (16 * k + 13) * TQ;
        S('line', { x1: xi, y1: 72, x2: xi, y2: 146, stroke: C.ok, 'stroke-width': 2, opacity: 0.85 }, svg);
        if (show) {
          var col = d > 3 ? C.bad : d > 1.5 ? C.warn : C.cy;
          var xa = X0 + (16 * k + 13 + d) * TQ;
          xa = Math.min(xa, X0 + NB * W + 30);
          S('path', { d: 'M' + xa + ',96 l8,12 l-8,12 l-8,-12 z', fill: col, stroke: '#fff', 'stroke-width': 0.8 }, svg);
          if (d > 3 && first < 0) first = k;
          last = d;
          var h = Math.min(d, 12) * 8;
          S('rect', { x: X0 + k * W + 14, y: 392 - h - 40, width: W - 28, height: Math.max(h, 1), fill: col, opacity: 0.9 }, svg);
          T(svg, X0 + k * W + W / 2, 392 - h - 46, r2(d) + '', 11, col, 'middle');
        }
      }
      S('line', { x1: X0, y1: 392 - 24 - 40, x2: X0 + NB * W, y2: 392 - 24 - 40, stroke: C.bad, 'stroke-dasharray': '5 4' }, svg);
      T(svg, X0 + NB * W - 4, 392 - 24 - 46, '余量 3 tq（PS2 / SJW）', 11, C.bad, 'end');
      T(svg, 60, 190, '每位漂移量（时间份额 tq）：2 × 偏差 × （16 × 位号 + 13）', 13, C.dim);
      T(svg, 60, 388, '16 tq = 1 位；采样点在第 13 tq；超过 3 tq 就漂出这一位', 11, C.dim);
      var lim = 100 * 3 / (2 * (13 * 16 - 3));
      var out = '每端偏差 ' + r2(x) + '%（两端相加 ' + r2(2 * x) + '%）。已显示 ' + shown + ' 位，最后一位漂移 ' + r2(last) + ' tq。';
      if (shown >= NB) {
        out += first >= 0 ? '\n从第 ' + (first + 1) + ' 位（位' + first + '）起采样点漂出位边界，会读到邻位——帧错误。' : '\n13 位内采样点都留在本位以内，通过。';
        out += '\n本例位时序（NBT=16，PS2=3，SJW=3）每端容限约 ' + r2(lim) + '%；当前 ' + r2(x) + '%' + (x <= lim + 1e-9 ? ' ≤ 容限。' : ' 超出容限 ' + r2(x / lim) + ' 倍。');
      }
      $('drift-out').textContent = out;
    }
    var lp = loop(function (dt) {
      acc += dt;
      if (acc < 0.35) return true;
      acc = 0; shown++; draw();
      if (shown >= NB) { setPlayBtn($('drift-play'), false, '暂停', '逐位播放'); return false; }
      return true;
    });
    function stopPlay() { lp.stop(); setPlayBtn($('drift-play'), false, '暂停', '逐位播放'); }
    $('drift-x').addEventListener('input', draw);
    [['drift-imo', 4], ['drift-ilo', 5], ['drift-eco', 0.015], ['drift-edge', 0.73]].forEach(function (a) {
      $(a[0]).addEventListener('click', function () { $('drift-x').value = a[1]; draw(); });
    });
    $('drift-play').addEventListener('click', function () {
      if (lp.isOn()) { stopPlay(); return; }
      if (shown >= NB) shown = 0;
      setPlayBtn(this, true, '暂停', '逐位播放');
      draw(); lp.start();
    });
    $('drift-step').addEventListener('click', function () { stopPlay(); shown = shown >= NB ? 1 : shown + 1; draw(); });
    $('drift-reset').addEventListener('click', function () { stopPlay(); shown = NB; draw(); });
    draw();
  }

  /* ================= 动画 6：HB-1 逐步演练 ================= */
  function initHb1() {
    var svg = $('hb1-svg');
    if (!svg) return;
    var STEPS = [
      { t: '先找出时钟相关的引脚', hl: ['p50', 'p51', 'p52', 'p53'], tx: '在 64-LQFP 上，时钟相关的是第 50–53 脚：P21.0/P21.1 属于 WCO（32.768 kHz 晶体），P21.2/P21.3 属于 ECO（高频晶体）。先看原理图上这四个脚各自连了什么。', res: '待判断：四个脚各接了什么？' },
      { t: '第 52/53 脚接了 16 MHz 晶体', hl: ['p52', 'p53', 'xtal', 'caps'], tx: '这两个脚之间跨接一个 16 MHz 晶体，每个脚各有一只 10 pF 电容接 VSSQ（单点接地）。这就是标准的 ECO 外接方式。', res: '结论：ECO 可用，频率 16 MHz。' },
      { t: '第 50/51 脚悬空', hl: ['p50', 'p51', 'nc'], tx: '这两个脚没有接任何元件（NC）。WCO 需要外接 32.768 kHz 晶体，没焊，就没有 WCO。', res: '结论：没有 WCO；低频时钟只剩片内 ILO（约 32.8 kHz，±5%）。RTC 若要走时准，需要另想办法。' },
      { t: 'EXT_CLK 复用在第 52 脚', hl: ['p52'], tx: '64-LQFP 上，EXT_CLK（外部有源时钟输入）复用在 P21.2，也就是第 52 脚，已经被晶体占了。', res: '结论：这块板不可能再给芯片送一个现成的外部时钟，也没有时钟输出脚。' },
      { t: '问：IMO 能不能满足 CAN？', hl: ['xtal'], tx: 'HB-1 有三路 CAN。按第十一节动画，经典 CAN 在 250 kbit/s、16 tq 的位时序下，每端只容许约 0.73% 偏差；IMO 是 ±4%，差五倍以上。晶体 ±150 ppm（0.015%）远在容限内。', res: '结论：CAN 的时钟必须来自 ECO，不能来自 IMO。' },
      { t: '算 PLL：16 → 120 MHz', hl: ['xtal', 'pll'], tx: '16 MHz ÷ Q(2) = 8 MHz（鉴相，在 3.988–8 之内）；× P(30) = 240 MHz（VCO，在 170–400 之内）；÷ OUT(2) = 120 MHz（在 11–160 之内）。', res: '结论：PLL 参数 Q=2、P=30、OUT=2，输出 120 MHz，五条约束全部通过。' },
      { t: '分发，并预留睡前回 IMO', hl: ['pll', 'dist'], tx: 'CLK_HF0 = 120，CLK_FAST ÷1 = 120，CLK_PERI ÷2 = 60，CLK_SLOW ÷1 = 60，CAN 分频器 ÷3 = 20 MHz；CM4/CM0+ = 120/60，在 D1 表 48 列出的组合里。因为 PLL 参考是 ECO，睡前要先把 CLK_HF0 切回 IMO，醒后重新起振、锁定、分发。', res: '结论：HB-1 方案 = ECO 16 MHz + PLL 120 MHz；睡前回 IMO。' }
    ];
    var cur = 0, els = {};
    function build() {
      clear(svg);
      S('rect', { x: 40, y: 20, width: 190, height: 290, rx: 10, fill: '#13243a', stroke: C.line, 'stroke-width': 2 }, svg);
      T(svg, 135, 60, 'CYT2BL3CAS', 15, C.txt, 'middle', 700);
      T(svg, 135, 82, '64-LQFP', 12, C.dim, 'middle');
      var pins = [['p50', 50, 120, 'P21.0 / WCO_IN'], ['p51', 51, 160, 'P21.1 / WCO_OUT'], ['p52', 52, 220, 'P21.2 / ECO_IN / EXT_CLK'], ['p53', 53, 260, 'P21.3 / ECO_OUT']];
      pins.forEach(function (p) {
        var g = S('g', null, svg);
        var line = S('line', { x1: 230, y1: p[2], x2: 262, y2: p[2], stroke: C.off, 'stroke-width': 3 }, g);
        T(g, 224, p[2] + 4, '第 ' + p[1] + ' 脚', 11, C.dim, 'end');
        var lab = T(g, 268, p[2] - 6, p[3], 11, C.dim);
        els[p[0]] = { line: line, lab: lab };
      });
      els.nc = [];
      [120, 160].forEach(function (y) {
        var g = S('g', null, svg);
        S('line', { x1: 262, y1: y, x2: 400, y2: y, stroke: C.off, 'stroke-width': 2, 'stroke-dasharray': '4 3' }, g);
        S('path', { d: 'M404,' + (y - 6) + ' l12,12 m0,-12 l-12,12', stroke: C.off, 'stroke-width': 2, fill: 'none' }, g);
        T(g, 426, y + 4, '悬空（NC）', 12, C.dim);
        els.nc.push(g);
      });
      var wires = S('g', null, svg);
      S('polyline', { points: '262,220 520,220', fill: 'none', stroke: C.dim, 'stroke-width': 2 }, wires);
      S('polyline', { points: '262,260 520,260', fill: 'none', stroke: C.dim, 'stroke-width': 2 }, wires);
      els.xtal = S('g', null, svg);
      S('line', { x1: 520, y1: 220, x2: 520, y2: 232, stroke: C.dim, 'stroke-width': 2 }, els.xtal);
      S('line', { x1: 508, y1: 232, x2: 532, y2: 232, stroke: C.dim, 'stroke-width': 3 }, els.xtal);
      S('rect', { x: 512, y: 238, width: 16, height: 14, fill: 'none', stroke: C.dim, 'stroke-width': 2 }, els.xtal);
      S('line', { x1: 508, y1: 258, x2: 532, y2: 258, stroke: C.dim, 'stroke-width': 3 }, els.xtal);
      S('line', { x1: 520, y1: 258, x2: 520, y2: 260, stroke: C.dim, 'stroke-width': 2 }, els.xtal);
      T(els.xtal, 546, 244, '16 MHz 晶体', 13, C.dim, 'start', 600);
      els.caps = S('g', null, svg);
      S('line', { x1: 400, y1: 220, x2: 400, y2: 196, stroke: C.dim, 'stroke-width': 2 }, els.caps);
      S('line', { x1: 388, y1: 196, x2: 412, y2: 196, stroke: C.dim, 'stroke-width': 3 }, els.caps);
      S('line', { x1: 388, y1: 188, x2: 412, y2: 188, stroke: C.dim, 'stroke-width': 3 }, els.caps);
      S('line', { x1: 400, y1: 188, x2: 400, y2: 176, stroke: C.dim, 'stroke-width': 2 }, els.caps);
      T(els.caps, 420, 190, '10 pF', 12, C.dim);
      T(els.caps, 400, 168, 'VSSQ', 11, C.dim, 'middle');
      S('line', { x1: 400, y1: 260, x2: 400, y2: 284, stroke: C.dim, 'stroke-width': 2 }, els.caps);
      S('line', { x1: 388, y1: 284, x2: 412, y2: 284, stroke: C.dim, 'stroke-width': 3 }, els.caps);
      S('line', { x1: 388, y1: 292, x2: 412, y2: 292, stroke: C.dim, 'stroke-width': 3 }, els.caps);
      S('line', { x1: 400, y1: 292, x2: 400, y2: 304, stroke: C.dim, 'stroke-width': 2 }, els.caps);
      T(els.caps, 420, 292, '10 pF', 12, C.dim);
      T(els.caps, 400, 320, 'VSSQ', 11, C.dim, 'middle');
      els.pll = S('g', null, svg);
      S('rect', { x: 640, y: 90, width: 220, height: 60, rx: 10, fill: '#13243a', stroke: C.dim, 'stroke-width': 2 }, els.pll);
      T(els.pll, 750, 116, 'PLL：16÷2×30÷2', 14, C.txt, 'middle', 700);
      T(els.pll, 750, 138, '= 120 MHz', 13, C.dim, 'middle');
      els.dist = S('g', null, svg);
      S('rect', { x: 640, y: 170, width: 220, height: 80, rx: 10, fill: '#13243a', stroke: C.dim, 'stroke-width': 2 }, els.dist);
      T(els.dist, 750, 195, 'CLK_HF0 120 · FAST 120', 12.5, C.txt, 'middle', 600);
      T(els.dist, 750, 215, 'PERI 60 · SLOW 60', 12.5, C.txt, 'middle', 600);
      T(els.dist, 750, 235, 'CAN 分频 ÷3 = 20 MHz', 12.5, C.txt, 'middle', 600);
    }
    function paint(g, on, col) {
      [].forEach.call(g.children, function (c) {
        if (c.tagName === 'text') c.setAttribute('fill', on ? col : C.dim);
        else if (c.tagName === 'rect' || c.tagName === 'path' || c.tagName === 'line' || c.tagName === 'polyline') {
          if (c.getAttribute('stroke')) c.setAttribute('stroke', on ? col : C.dim);
        }
      });
    }
    function render() {
      var s = STEPS[cur], h = s.hl;
      ['p50', 'p51', 'p52', 'p53'].forEach(function (k) {
        var on = h.indexOf(k) >= 0;
        els[k].line.setAttribute('stroke', on ? C.warn : C.off);
        els[k].lab.setAttribute('fill', on ? C.warn : C.dim);
      });
      els.nc.forEach(function (g) { paint(g, h.indexOf('nc') >= 0, C.bad); });
      paint(els.xtal, h.indexOf('xtal') >= 0, C.ok);
      paint(els.caps, h.indexOf('caps') >= 0, C.ok);
      paint(els.pll, h.indexOf('pll') >= 0, C.ok);
      paint(els.dist, h.indexOf('dist') >= 0, C.ok);
      var card = $('hb1-card');
      card.textContent = '';
      card.appendChild(el('h4', null, '第 ' + (cur + 1) + ' / ' + STEPS.length + ' 步 · ' + s.t));
      card.appendChild(el('p', null, s.tx));
      card.appendChild(el('p', 'cpu', s.res));
      $('hb1-prev').disabled = cur === 0;
      $('hb1-next').disabled = cur === STEPS.length - 1;
    }
    build();
    $('hb1-prev').addEventListener('click', function () { cur = Math.max(0, cur - 1); render(); });
    $('hb1-next').addEventListener('click', function () { cur = Math.min(STEPS.length - 1, cur + 1); render(); });
    $('hb1-reset').addEventListener('click', function () { cur = 0; render(); });
    render();
  }

  /* ================= PLL 软件状态机（第十五节） ================= */
  function initPllSoft() {
    var pll = $('pll-lab');
    if (!pll) return;
    function setPllState(state) {
      var states = {
        idle: '未开始：此演示假设 Mcu 接管初始化且需要软件检查 PLL。',
        waiting: '等待锁定：InitClock 已接受不代表 PLL 已锁定。',
        locked: '已锁定：可以按适用的供应商集成条件继续。',
        distributed: '已分发：这是模拟状态，仍需验证实际时钟与下游模块。',
        timeout: '超时：不要分发未锁定时钟，进入系统定义的错误处理。'
      };
      $('pll-status').textContent = states[state];
      $('pll-locked').disabled = state !== 'waiting';
      $('pll-timeout').disabled = state !== 'waiting';
      $('pll-distribute').disabled = state !== 'locked';
      pll.querySelectorAll('[data-pll-step]').forEach(function (item) {
        item.classList.toggle('is-current', item.dataset.pllStep === state);
      });
    }
    $('pll-start').addEventListener('click', function () { setPllState('waiting'); });
    $('pll-locked').addEventListener('click', function () { setPllState('locked'); });
    $('pll-distribute').addEventListener('click', function () { setPllState('distributed'); });
    $('pll-timeout').addEventListener('click', function () { setPllState('timeout'); });
    setPllState('idle');
  }

  /* ================= 容限实验（第十一节） ================= */
  function initTol() {
    var tol = $('tol-lab');
    if (!tol) return;
    function pct(x) { return (Math.round(x * 1000) / 1000) + ' %'; }
    function intOf(id) { return parseInt($(id).value, 10); }
    function line(cls, text) { var s = document.createElement('span'); s.className = cls; s.textContent = text; return s; }
    function syncRows() {
      var can = $('tol-if').value === 'can';
      $('tol-can-row').hidden = !can;
      $('tol-uart-row').hidden = can;
      $('tol-can-row').style.display = can ? '' : 'none';
      $('tol-uart-row').style.display = can ? 'none' : '';
    }
    function runTol() {
      var src = num('tol-src'), out = $('tol-out');
      out.textContent = '';
      if ($('tol-if').value === 'can') {
        var nbt = intOf('tol-nbt'), ps1 = intOf('tol-ps1'), ps2 = intOf('tol-ps2'), sjw = intOf('tol-sjw');
        if (!(nbt > 0 && ps1 > 0 && ps2 > 0 && sjw > 0) || ps1 + ps2 + 1 > nbt) { out.textContent = '参数不合法：需要 1 + PS1 + PS2 ≤ NBT，且各值为正整数。'; return; }
        if (sjw > Math.min(ps1, ps2)) { out.textContent = '提示：SJW 一般不应大于 min(PS1, PS2)。当前 SJW = ' + sjw + '。'; return; }
        var d1 = Math.min(ps1, ps2) / (2 * (13 * nbt - ps2)) * 100, d2 = sjw / (20 * nbt) * 100, lim = Math.min(d1, d2), ok = src <= lim;
        out.textContent = '约束一 min(PS1,PS2)/(2×(13×NBT−PS2)) = ' + pct(d1) + '\n约束二 SJW/(20×NBT) = ' + pct(d2) + '\n每端容限 = ' + pct(lim) + '，时钟源容差 ±' + pct(src) + '\n';
        out.appendChild(line(ok ? 'ok' : 'bad', ok ? '通过：余量 ' + pct(lim - src) : '不通过：超出 ' + (Math.round(src / lim * 10) / 10) + ' 倍'));
      } else {
        var osr = intOf('tol-osr'), peer = num('tol-peer'), div = num('tol-div');
        if (!(peer >= 0 && div >= 0)) { out.textContent = '请输入非负的百分比。'; return; }
        var lim2 = (0.5 - 1 / (2 * osr)) / 9.5 * 100, sum = src + peer + div, ok2 = sum <= lim2;
        out.textContent = '两端总容限 (0.5 − 1/(2×' + osr + '))/9.5 = ' + pct(lim2) + '\n本端 ' + pct(src) + ' + 对端 ' + pct(peer) + ' + 分频取整 ' + pct(div) + ' = ' + pct(sum) + '\n';
        out.appendChild(line(ok2 ? 'ok' : 'bad', ok2 ? '理论通过：余量 ' + pct(lim2 - sum) + (lim2 - sum < 1 ? '（不足 1 %，量产不建议）' : '') : '不通过：超出 ' + pct(sum - lim2)));
      }
    }
    $('tol-if').addEventListener('change', function () { syncRows(); runTol(); });
    $('tol-run').addEventListener('click', runTol);
    syncRows();
  }

  function init() {
    [initDiv, initPll, initTree, initStage, initDrift, initHb1, initPllSoft, initTol].forEach(function (f) {
      try { f(); } catch (e) { if (window.console) console.error(f.name, e); }
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
}());
