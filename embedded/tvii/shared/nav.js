/* TVII 导航增强（原生 JS，无依赖）：
   1) 侧栏当前章节下展开「本章小节」，滚动时高亮当前小节；
   2) 正文标题旁显示字数与预计阅读时长；
   3) 侧栏底部「六卷切换」「按主题查」；
   4) 全书搜索（章节、小节标题、关键词），按 / 聚焦，方向键与回车可用；
   5) [ 和 ] 切换上一章/下一章；回到顶部按钮；
   6) 所有图片与图示：点击放大（可缩放、拖动，Esc 关闭）。
   搜索索引 shared/search-index.js 由 tools/build_nav.py 生成，首次聚焦搜索框时才加载。 */
(function () {
  'use strict';

  var script = document.currentScript || document.querySelector('script[src$="shared/nav.js"]');
  var base = script ? script.src.replace(/shared\/nav\.js(\?.*)?$/, '') : '../';
  var parts = location.pathname.replace(/\\/g, '/').split('/');
  var file = parts.pop() || 'index.html';
  var vol = parts.pop() || '';
  var sb = document.getElementById('sidebar');
  var main = document.querySelector('main.doc');
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var isChapter = /^[a-z]\d\d\.html$/.test(file);

  var VOLS = [
    ['manual', '1 入门'], ['chip', '2 芯片'], ['autosar', '3 AUTOSAR'],
    ['minimum', '4 最小系统'], ['bringup', '5 配置教程'], ['practice', '6 实践']
    /* 第 7 卷暂隐藏（不删除文件），需要恢复时取消注释：, ['ota', '7 OTA专题'] */
  ];
  var CORE_PATH = [
    ['m00', 'manual', '资料地图'], ['m03', 'manual', '读寄存器'],
    ['s00', 'minimum', '最小系统'], ['s01', 'minimum', '启动链'],
    ['c02', 'chip', '双核与IPC'], ['c04', 'chip', '复位启动'],
    ['c05', 'chip', '时钟树'], ['c07', 'chip', '中断路由'],
    ['a00', 'autosar', 'AUTOSAR分层'], ['a03', 'autosar', 'CAN栈'],
    ['a06', 'autosar', '诊断Dcm'], ['c16', 'chip', 'Flash/OTA'],
    ['p03', 'practice', '存储与镜像'], ['p06', 'practice', '安全/OTA边界']
  ];
  var CORE_SET = {};
  CORE_PATH.forEach(function (x) { CORE_SET[x[0]] = true; });
  var V3_SET = {
    m00: 1, m01: 1, m02: 1, m03: 1, m04: 1, m05: 1,
    c01: 1, c02: 1, c03: 1, c04: 1, c05: 1, c06: 1, c07: 1, c08: 1, c09: 1,
    c10: 1, c11: 1, c12: 1, c13: 1, c14: 1, c15: 1, c16: 1, c17: 1, c18: 1,
    a00: 1, a01: 1, a02: 1, a03: 1, a04: 1, a05: 1, a06: 1, a07: 1,
    a08: 1, a09: 1, a10: 1, a11: 1, a12: 1, a13: 1, a14: 1, a15: 1,
    s00: 1, s01: 1, s02: 1, s03: 1, s04: 1, s05: 1, s06: 1,
    b00: 1, b01: 1, b02: 1, b03: 1, b04: 1, b05: 1, b06: 1, b07: 1,
    p01: 1, p02: 1, p03: 1, p04: 1, p05: 1, p06: 1,
    o00: 1, o01: 1, o02: 1, o03: 1, o04: 1, o05: 1
  };
  var V2_SET = {
    s06: 1, c02: 1, c03: 1, c04: 1, c05: 1, c07: 1, c16: 1, c17: 1,
    a00: 1, a03: 1, a05: 1, a06: 1, a09: 1, p03: 1, p06: 1,
    o00: 1, o01: 1, o02: 1, o03: 1, o04: 1, o05: 1
  };
  var TOTAL_CH = 67;
  var STORE_KEY = 'tvii_progress_v1';

  function loadProg() {
    try {
      var raw = localStorage.getItem(STORE_KEY);
      return raw ? (JSON.parse(raw) || {}) : {};
    } catch (e) { return {}; }
  }
  function saveProg(map) {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(map)); } catch (e) {}
  }
  function cidOfHref(href) {
    var m = (href || '').match(/(?:^|\/)([a-z]\d\d)\.html(?:[#?]|$)/);
    return m ? m[1] : null;
  }

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; });
  }

  /* ---------- 1) 本章小节 ---------- */
  var outlineLinks = [];
  function buildOutline() {
    if (!sb || !main || !isChapter) return;
    var hs = [].slice.call(main.querySelectorAll('h2[id]'));
    if (hs.length < 3) return;
    var act = sb.querySelector('a.active') || sb.querySelector('a[href="' + file + '"]');
    if (!act || !act.parentNode) return;
    var ol = el('ol', 'tv-outline');
    ol.setAttribute('aria-label', '本章小节');
    hs.forEach(function (h) {
      var li = el('li');
      var full = h.textContent.replace(/^\s*[一二三四五六七八九十]+、\s*/, '').trim();
      var short = full.split(/[：:]/)[0];
      var a = el('a', '', short.length >= 3 ? short : full);
      a.title = full;
      a.href = '#' + h.id;
      a.setAttribute('data-id', h.id);
      li.appendChild(a);
      ol.appendChild(li);
      outlineLinks.push({ a: a, h: h });
    });
    act.parentNode.appendChild(ol);
    var cur = null, ticking = false;
    function keepVisible(a) {
      if (sb.scrollHeight <= sb.clientHeight + 2) return;
      var r = a.getBoundingClientRect(), s = sb.getBoundingClientRect();
      if (r.top < s.top + 40) sb.scrollTop -= (s.top + 40 - r.top);
      else if (r.bottom > s.bottom - 40) sb.scrollTop += (r.bottom - (s.bottom - 40));
    }
    function update() {
      ticking = false;
      var id = outlineLinks[0].h.id;
      for (var i = 0; i < outlineLinks.length; i++) {
        if (outlineLinks[i].h.getBoundingClientRect().top <= 120) id = outlineLinks[i].h.id; else break;
      }
      if (id === cur) return;
      cur = id;
      outlineLinks.forEach(function (o) {
        var on = o.h.id === id;
        o.a.classList.toggle('cur', on);
        if (on) { o.a.setAttribute('aria-current', 'location'); keepVisible(o.a); } else o.a.removeAttribute('aria-current');
      });
    }
    window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    update();
  }

  /* ---------- 2) 阅读时长 ---------- */
  function buildMeta() {
    if (!main || !isChapter) return;
    var kicker = main.querySelector('.doc-kicker');
    if (!kicker) return;
    var c = main.cloneNode(true);
    [].forEach.call(c.querySelectorAll('svg,script,style,noscript'), function (n) { n.parentNode.removeChild(n); });
    var n = (c.textContent.match(/[一-鿿]/g) || []).length;
    var labs = main.querySelectorAll('.lab').length;
    var mins = Math.max(5, Math.round(n / 380 + labs * 3));
    var m = el('span', 'tv-meta', '正文约 ' + (Math.round(n / 100) * 100) + ' 字 · 约 ' + mins + ' 分钟' + (labs ? ' · 含 ' + labs + ' 个交互' : ''));
    kicker.appendChild(m);
  }

  /* ---------- 3) 六卷切换 ---------- */
  function buildVols() {
    if (!sb) return;
    var box = el('div', 'tv-vols');
    box.appendChild(el('span', '', '全书六卷'));
    var row = el('div');
    VOLS.forEach(function (v) {
      var a = el('a', v[0] === vol ? 'on' : '', v[1]);
      a.href = base + v[0] + '/index.html';
      row.appendChild(a);
    });
    var t = el('a', '', '按主题查');
    t.href = base + 'index.html#topics';
    row.appendChild(t);
    box.appendChild(row);
    if (isChapter) {
      var k = el('p', 'tv-keys');
      k.innerHTML = '<kbd>/</kbd> 搜索　<kbd>[</kbd> 上一章　<kbd>]</kbd> 下一章';
      box.appendChild(k);
    }
    sb.appendChild(box);
  }

  /* ---------- 4) 搜索 ---------- */
  var loading = false, waiting = [];
  function withIndex(cb) {
    if (window.TVII_INDEX) { cb(); return; }
    waiting.push(cb);
    if (loading) return;
    loading = true;
    var s = document.createElement('script');
    s.src = base + 'shared/search-index.js';
    s.onload = function () { var w = waiting; waiting = []; w.forEach(function (f) { f(); }); };
    s.onerror = function () { loading = false; };
    document.head.appendChild(s);
  }

  function search(q) {
    var toks = q.toLowerCase().split(/\s+/).filter(Boolean);
    if (!toks.length) return [];
    var out = [];
    window.TVII_INDEX.forEach(function (e) {
      var page = (e.id + ' ' + e.t + ' ' + e.h + ' ' + e.d).toLowerCase();
      var pageHit = toks.every(function (t) { return page.indexOf(t) >= 0; });
      if (pageHit) {
        var bonus = toks.reduce(function (n, t) { return n + (e.t.toLowerCase().indexOf(t) >= 0 ? 4 : 0) + (e.id.indexOf(t) >= 0 ? 6 : 0); }, 0);
        out.push({ score: 20 + bonus, e: e, sec: null });
      }
      e.s.forEach(function (s) {
        var st = s[1].toLowerCase();
        var all = page + ' ' + st;
        if (!toks.every(function (t) { return all.indexOf(t) >= 0; })) return;
        var inSec = toks.reduce(function (n, t) { return n + (st.indexOf(t) >= 0 ? 3 : 0); }, 0);
        if (!inSec) return;
        out.push({ score: inSec + (pageHit ? 0 : 1), e: e, sec: s });
      });
    });
    out.sort(function (a, b) { return b.score - a.score; });
    return out.slice(0, 25);
  }

  function hl(text, toks) {
    var s = esc(text);
    toks.forEach(function (t) {
      if (!t) return;
      var re = new RegExp('(' + t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'ig');
      s = s.replace(re, '<mark>$1</mark>');
    });
    return s;
  }

  var searchBoxes = [];
  function mountSearch(host, big) {
    var box = el('div', 'tv-search');
    var input = el('input');
    input.type = 'search';
    input.placeholder = big ? '搜索章节、模块、术语，例如 CAN、看门狗、HSIOM、唤醒' : '搜索全书（按 / ）';
    input.setAttribute('aria-label', '搜索全书章节与小节');
    input.autocomplete = 'off';
    var list = el('ul', 'tv-results');
    list.setAttribute('role', 'listbox');
    box.appendChild(input);
    box.appendChild(list);
    host.insertBefore(box, big ? null : host.firstChild);
    var items = [], on = -1;

    function render() {
      var q = input.value.trim();
      list.innerHTML = '';
      items = []; on = -1;
      if (!q) return;
      withIndex(function () {
        if (input.value.trim() !== q) return;
        var res = search(q), toks = q.toLowerCase().split(/\s+/).filter(Boolean);
        if (!res.length) { var n = el('li', 'tv-none', '没有找到相关章节'); list.appendChild(n); return; }
        res.forEach(function (r) {
          var li = el('li'), a = el('a');
          a.href = base + r.e.v + '/' + r.e.id + '.html' + (r.sec ? '#' + r.sec[0] : '');
          a.setAttribute('role', 'option');
          a.innerHTML = '<b>' + esc(r.e.id) + '</b>' + hl(r.e.t, toks) + (r.sec ? '<small>' + hl(r.sec[1], toks) + '</small>' : '<small>' + hl(r.e.d, toks) + '</small>');
          li.appendChild(a);
          list.appendChild(li);
          items.push(li);
        });
      });
    }
    function mark(i) {
      if (!items.length) return;
      on = (i + items.length) % items.length;
      items.forEach(function (li, k) { li.classList.toggle('on', k === on); });
      items[on].scrollIntoView({ block: 'nearest' });
    }
    input.addEventListener('focus', function () { withIndex(function () {}); });
    input.addEventListener('input', render);
    input.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') { e.preventDefault(); mark(on + 1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); mark(on - 1); }
      else if (e.key === 'Enter') { var t = items[on >= 0 ? on : 0]; if (t) { e.preventDefault(); location.href = t.firstChild.href; } }
      else if (e.key === 'Escape') { input.value = ''; render(); input.blur(); }
    });
    searchBoxes.push(input);
  }

  /* ---------- 5) 快捷键与回到顶部 ---------- */
  function bindKeys() {
    document.addEventListener('keydown', function (e) {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      var t = e.target;
      if (t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable)) return;
      if (e.key === '/' && searchBoxes.length) { e.preventDefault(); searchBoxes[0].focus(); }
      else if ((e.key === '[' || e.key === ']') && isChapter) {
        var p = document.querySelector('.pager');
        if (!p) return;
        var as = p.querySelectorAll('a');
        var a = e.key === '[' ? as[0] : as[as.length - 1];
        if (a && /^[a-z]\d\d\.html/.test(a.getAttribute('href'))) location.href = a.href;
      }
    });
  }
  function buildTop() {
    if (!main) return;
    var b = el('button', 'tv-top', '↑');
    b.type = 'button';
    b.setAttribute('aria-label', '回到顶部');
    b.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); });
    document.body.appendChild(b);
    var tick = false;
    window.addEventListener('scroll', function () {
      if (tick) return;
      tick = true;
      requestAnimationFrame(function () { tick = false; b.classList.toggle('show', window.scrollY > 900); });
    }, { passive: true });
  }


  /* ---------- 6) 图片放大（所有图：点击放大，Esc 关闭） ---------- */
  function bgOf(node) {
    var n = node.parentNode;
    while (n && n !== document.body) {
      var c = getComputedStyle(n).backgroundColor;
      if (c && c !== 'transparent' && c !== 'rgba(0, 0, 0, 0)') return c;
      n = n.parentNode;
    }
    return '#0d1726';
  }
  function openLightbox(node) {
    var fig = node.closest('figure');
    var capEl = fig && fig.querySelector('figcaption');
    var cap = capEl ? capEl.textContent.trim() : (node.getAttribute('alt') || (fig && fig.getAttribute('aria-label')) || '');
    var opener = document.activeElement;
    var bg = bgOf(node);
    var box = el('div', 'tv-lb');
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-label', '图片放大');
    var bar = el('div', 'tv-lb-bar');
    var capSpan = el('span', 'tv-lb-cap');
    if (capEl) capSpan.innerHTML = capEl.innerHTML; else capSpan.textContent = cap;
    var btns = el('span', 'tv-lb-btns');
    var defs = [['out', '缩小 −'], ['in', '放大 +'], ['fit', '适应窗口'], ['one', '原始大小'], ['close', '关闭 ✕']];
    var bt = {};
    defs.forEach(function (d) {
      var b = el('button', null, d[1]);
      b.type = 'button';
      b.setAttribute('data-a', d[0]);
      btns.appendChild(b);
      bt[d[0]] = b;
    });
    bar.appendChild(capSpan);
    bar.appendChild(btns);
    var stage = el('div', 'tv-lb-stage');
    var wrap = el('div', 'tv-lb-wrap');
    wrap.style.background = bg;
    stage.appendChild(wrap);
    box.appendChild(bar);
    box.appendChild(stage);

    var media, nw = 0, nh = 0;
    if (node.tagName.toLowerCase() === 'svg') {
      media = node.cloneNode(true);
      media.removeAttribute('style');
      media.removeAttribute('tabindex');
      media.removeAttribute('title');
      var vb = (media.getAttribute('viewBox') || '').split(/[\s,]+/).map(Number);
      if (vb.length === 4 && vb[2] > 0) { nw = vb[2]; nh = vb[3]; }
      else {
        nw = parseFloat(media.getAttribute('width')) || node.getBoundingClientRect().width;
        nh = parseFloat(media.getAttribute('height')) || node.getBoundingClientRect().height;
        media.setAttribute('viewBox', '0 0 ' + nw + ' ' + nh);
      }
      media.removeAttribute('width');
      media.removeAttribute('height');
    } else {
      media = new Image();
      media.alt = node.alt || '';
      media.src = node.currentSrc || node.src;
      nw = node.naturalWidth || node.width;
      nh = node.naturalHeight || node.height;
    }
    media.setAttribute('class', 'tv-lb-media');
    wrap.appendChild(media);
    document.body.appendChild(box);
    document.documentElement.classList.add('tv-lb-open');

    var z = 1, dragged = false, down = false, sx = 0, sy = 0, sl = 0, st = 0;
    function fitW() {
      var sw = stage.clientWidth - 48, sh = stage.clientHeight - 48;
      var a = (nw && nh) ? nw / nh : 1.6;
      return Math.max(120, Math.min(sw, sh * a));
    }
    function layout() {
      if (!nw || !nh) { nw = media.naturalWidth || 1000; nh = media.naturalHeight || 600; }
      var w = fitW() * z;
      media.style.width = w + 'px';
      media.style.height = (w * nh / nw) + 'px';
      stage.classList.toggle('zoomed', z > 1.01);
    }
    function setZ(v) { z = Math.max(1, Math.min(8, v)); layout(); }
    if (media.tagName.toLowerCase() === 'img' && !media.complete) media.onload = layout;
    layout();

    function close() {
      document.removeEventListener('keydown', onKey, true);
      window.removeEventListener('resize', layout);
      if (box.parentNode) box.parentNode.removeChild(box);
      document.documentElement.classList.remove('tv-lb-open');
      if (opener && opener.focus) opener.focus();
    }
    function onKey(e) {
      if (e.key === 'Escape') { e.preventDefault(); close(); }
      else if (e.key === '+' || e.key === '=') { e.preventDefault(); setZ(z * 1.25); }
      else if (e.key === '-') { e.preventDefault(); setZ(z / 1.25); }
      else if (e.key === '0') { e.preventDefault(); setZ(1); }
      else if (e.key === 'Tab') {
        var f = box.querySelectorAll('button'), first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    }
    document.addEventListener('keydown', onKey, true);
    window.addEventListener('resize', layout);
    btns.addEventListener('click', function (e) {
      var a = e.target.getAttribute && e.target.getAttribute('data-a');
      if (a === 'close') close();
      else if (a === 'in') setZ(z * 1.25);
      else if (a === 'out') setZ(z / 1.25);
      else if (a === 'fit') setZ(1);
      else if (a === 'one') setZ(nw ? nw / fitW() : 1);
    });
    stage.addEventListener('click', function (e) {
      if (dragged) { dragged = false; return; }
      if (e.target === stage || e.target === wrap) { if (z <= 1.01) close(); else setZ(1); return; }
      setZ(z > 1.01 ? 1 : 2.2);
    });
    stage.addEventListener('wheel', function (e) {
      if (!(e.ctrlKey || e.metaKey)) return;
      e.preventDefault();
      setZ(z * (e.deltaY < 0 ? 1.15 : 1 / 1.15));
    }, { passive: false });
    stage.addEventListener('pointerdown', function (e) {
      if (z <= 1.01 || e.button !== 0) return;
      down = true; dragged = false; sx = e.clientX; sy = e.clientY; sl = stage.scrollLeft; st = stage.scrollTop;
    });
    stage.addEventListener('pointermove', function (e) {
      if (!down) return;
      var dx = e.clientX - sx, dy = e.clientY - sy;
      if (Math.abs(dx) + Math.abs(dy) > 4) dragged = true;
      stage.scrollLeft = sl - dx;
      stage.scrollTop = st - dy;
    });
    function up() { down = false; }
    stage.addEventListener('pointerup', up);
    stage.addEventListener('pointerleave', up);
    bt.close.focus();
  }

  function buildLightbox() {
    if (!main) return;
    var sel = 'figure img, figure svg, .diagram svg, .manual-figure img';
    [].forEach.call(main.querySelectorAll(sel), function (n) {
      if (n.closest('.lab, button, a, .tv-no-zoom, noscript')) return;
      if (n.tagName.toLowerCase() === 'svg' && n.parentNode && n.parentNode.closest && n.parentNode.closest('svg')) return;
      n.classList.add('tv-zoomable');
      if (!n.hasAttribute('tabindex')) n.setAttribute('tabindex', '0');
      n.setAttribute('title', '点击放大（Esc 关闭）');
      var f = n.closest('figure');
      if (f) f.classList.add('tv-has-zoom');
    });
    main.addEventListener('click', function (e) {
      var t = e.target.closest && e.target.closest('.tv-zoomable');
      if (t && !e.target.closest('a')) { e.preventDefault(); openLightbox(t); }
    });
    main.addEventListener('keydown', function (e) {
      if ((e.key === 'Enter' || e.key === ' ') && e.target.classList && e.target.classList.contains('tv-zoomable')) {
        e.preventDefault();
        openLightbox(e.target);
      }
    });
  }

  /* ---------- 7) 本地学习进度打卡 + 首页/卷目录进度仪与筛选 ---------- */
  function syncSidebarMarks(prog) {
    if (!sb) return;
    [].forEach.call(sb.querySelectorAll('a[href]'), function (a) {
      var cid = cidOfHref(a.getAttribute('href'));
      if (cid) a.classList.toggle('tv-learned', !!prog[cid]);
    });
  }

  function buildChapterProgress() {
    if (!main || !isChapter) return;
    var cid = file.replace(/\.html$/, '');
    var prog = loadProg();
    var btns = [];

    function makeBtn(large) {
      var b = el('button', 'tv-check-btn');
      b.type = 'button';
      b.setAttribute('data-tv-check', cid);
      b.addEventListener('click', function () {
        prog = loadProg();
        if (prog[cid]) delete prog[cid]; else prog[cid] = 1;
        saveProg(prog);
        refresh();
      });
      btns.push({ el: b, large: large });
      return b;
    }

    var kicker = main.querySelector('.doc-kicker');
    if (kicker) kicker.appendChild(makeBtn(false));

    var pager = main.querySelector('.pager');
    var infoEl = null;
    if (pager && pager.parentNode) {
      var foot = el('div', 'tv-progress-foot');
      infoEl = el('div', 'tv-pf-info');
      foot.appendChild(infoEl);
      foot.appendChild(makeBtn(true));
      pager.parentNode.insertBefore(foot, pager);
    }

    function refresh() {
      var done = !!prog[cid];
      var totalDone = Object.keys(prog).length;
      var coreDone = CORE_PATH.filter(function (x) { return !!prog[x[0]]; }).length;
      btns.forEach(function (item) {
        item.el.classList.toggle('done', done);
        item.el.setAttribute('aria-pressed', done ? 'true' : 'false');
        item.el.textContent = done
          ? (item.large ? '✓ 本章已掌握（点击可取消）' : '✓ 已学')
          : (item.large ? '○ 标记本章已学' : '○ 标为已学');
      });
      if (infoEl) {
        var tag = CORE_SET[cid] ? '（属于 14 章零基础必修主线）' : '';
        infoEl.innerHTML = '<strong>学习进度打卡</strong>' + tag + '<br>全书已学 <strong>' + totalDone + ' / ' + TOTAL_CH + '</strong> 章 · 零基础必修主线 <strong>' + coreDone + ' / ' + CORE_PATH.length + '</strong> 章（仅保存在本地浏览器）';
      }
      syncSidebarMarks(prog);
    }
    refresh();
  }

  function buildIndexDashboard() {
    if (!main || isChapter) return;
    var dashHost = document.getElementById('tvii-dashboard');
    var isHome = !!dashHost;
    var prog = loadProg();
    syncSidebarMarks(prog);

    /* 在首页或卷目录页渲染进度仪与表格状态（首页只筛选 7 卷章节表，不动 #topics 主题矩阵） */
    var rowSel = isHome ? 'section[id^="part-"] table.regtbl tbody tr' : 'table.vol-table tbody tr, table.regtbl tbody tr';
    var tableRows = [].slice.call(main.querySelectorAll(rowSel));
    var rowInfos = [];
    tableRows.forEach(function (tr) {
      var firstTd = tr.querySelector('td');
      var a = tr.querySelector('a[href]');
      var cid = cidOfHref(a && a.getAttribute('href'));
      if (!cid && firstTd && /^[a-z]\d\d$/.test(firstTd.textContent.trim())) cid = firstTd.textContent.trim();
      if (!cid) return;
      var sec = tr.closest('section[id^="part-"]');
      rowInfos.push({ tr: tr, cid: cid, sec: sec, isCore: !!CORE_SET[cid], isV2: !!V2_SET[cid], isV3: !!V3_SET[cid] });
    });

    /* 卷目录页在 .routes 下方插入轻量进度条 */
    if (!isHome) {
      if (!rowInfos.length) return;
      var volBox = el('div', 'tv-dash');
      var vh = el('div', 'tv-dash-head');
      var vt = el('h3', '', '本卷学习进度');
      var vr = el('button', 'tv-dash-reset', '清空本地进度');
      vr.type = 'button';
      vh.appendChild(vt); vh.appendChild(vr);
      volBox.appendChild(vh);
      var bars = el('div', 'tv-bars');
      var bi = el('div', 'tv-bar-item');
      var bl = el('div', 'tv-bar-lbl');
      var bfill = el('div', 'tv-bar-fill');
      var btr = el('div', 'tv-bar-track'); btr.appendChild(bfill);
      bi.appendChild(bl); bi.appendChild(btr); bars.appendChild(bi);
      volBox.appendChild(bars);
      var routes = main.querySelector('.routes');
      if (routes && routes.parentNode) routes.parentNode.insertBefore(volBox, routes.nextSibling);
      else main.insertBefore(volBox, main.firstChild);

      function renderVol() {
        prog = loadProg();
        var doneCnt = 0;
        rowInfos.forEach(function (r) {
          var d = !!prog[r.cid];
          if (d) doneCnt++;
          var tdLast = r.tr.lastElementChild;
          if (tdLast) {
            var old = tdLast.querySelector('.st-done');
            if (d && !old) {
              var sp = el('span', 'st st-done', '✓ 已学');
              tdLast.appendChild(document.createTextNode(' '));
              tdLast.appendChild(sp);
            } else if (!d && old) old.remove();
          }
        });
        var pct = Math.round(doneCnt * 100 / rowInfos.length);
        bl.innerHTML = '<span>本卷已完成</span><b>' + doneCnt + ' / ' + rowInfos.length + ' 章（' + pct + '%）</b>';
        bfill.style.width = pct + '%';
        syncSidebarMarks(prog);
      }
      vr.addEventListener('click', function () { saveProg({}); renderVol(); });
      renderVol();
      return;
    }

    /* 首页总进度仪 + 14 章零基础必修主线 + 目录筛选 */
    var dash = el('div', 'tv-dash');
    var head = el('div', 'tv-dash-head');
    head.appendChild(el('h3', '', '学习进度仪表盘 & 零基础 14 章必修通关主线'));
    var rstBtn = el('button', 'tv-dash-reset', '清空本地进度');
    rstBtn.type = 'button';
    head.appendChild(rstBtn);
    dash.appendChild(head);

    var bars = el('div', 'tv-bars');
    var bAll = el('div', 'tv-bar-item');
    var lblAll = el('div', 'tv-bar-lbl');
    var fillAll = el('div', 'tv-bar-fill');
    var trAll = el('div', 'tv-bar-track'); trAll.appendChild(fillAll);
    bAll.appendChild(lblAll); bAll.appendChild(trAll);

    var bCore = el('div', 'tv-bar-item');
    var lblCore = el('div', 'tv-bar-lbl');
    var fillCore = el('div', 'tv-bar-fill core');
    var trCore = el('div', 'tv-bar-track'); trCore.appendChild(fillCore);
    bCore.appendChild(lblCore); bCore.appendChild(trCore);

    bars.appendChild(bCore);
    bars.appendChild(bAll);
    dash.appendChild(bars);

    var track = el('div', 'tv-core-track');
    track.setAttribute('aria-label', '零基础 14 章必修主线');
    var corePills = CORE_PATH.map(function (x, idx) {
      var a = el('a', 'tv-core-pill');
      a.href = base + x[1] + '/' + x[0] + '.html';
      a.innerHTML = '<span class="n">' + (idx + 1) + '</span><span>' + esc(x[0]) + ' ' + esc(x[2]) + '</span>';
      track.appendChild(a);
      return { el: a, cid: x[0] };
    });
    dash.appendChild(track);

    var filterBar = el('div', 'tv-filters');
    filterBar.setAttribute('aria-label', '章节目录筛选');
    var curMode = 'all';
    var fBtns = [
      ['all', '全部 61 章'],
      ['v3', '🔬 V3 显微镜标杆'],
      ['core', '★ 14 章零基础必修'],
      ['v2', '⚡ 动画+UML V2/V3'],
      ['todo', '○ 仅看未学']
    ].map(function (def) {
      var b = el('button', def[0] === 'all' ? 'on' : '', def[1]);
      b.type = 'button';
      b.setAttribute('data-tv-filter', def[0]);
      b.addEventListener('click', function () {
        curMode = def[0];
        fBtns.forEach(function (x) { x.classList.toggle('on', x.getAttribute('data-tv-filter') === curMode); });
        applyFilter();
      });
      filterBar.appendChild(b);
      return b;
    });
    var fStat = el('span', 'tv-fstat');
    filterBar.appendChild(fStat);

    dashHost.innerHTML = '';
    dashHost.appendChild(dash);
    dashHost.appendChild(filterBar);

    function applyFilter() {
      prog = loadProg();
      var shown = 0;
      var secCount = {};
      rowInfos.forEach(function (r) {
        var done = !!prog[r.cid];
        var tdLast = r.tr.lastElementChild;
        if (tdLast) {
          var old = tdLast.querySelector('.st-done');
          if (done && !old) {
            var sp = el('span', 'st st-done', '✓ 已学');
            tdLast.appendChild(document.createTextNode(' '));
            tdLast.appendChild(sp);
          } else if (!done && old) old.remove();
        }
        var ok = (curMode === 'all') ||
          (curMode === 'v3' && r.isV3) ||
          (curMode === 'core' && r.isCore) ||
          (curMode === 'v2' && (r.isV2 || r.isV3)) ||
          (curMode === 'todo' && !done);
        r.tr.classList.toggle('tv-hidden-row', !ok);
        if (ok) {
          shown++;
          if (r.sec) secCount[r.sec.id] = (secCount[r.sec.id] || 0) + 1;
        }
      });
      [].forEach.call(main.querySelectorAll('section[id^="part-"]'), function (s) {
        s.classList.toggle('tv-hidden-sec', !secCount[s.id]);
      });
      fStat.textContent = '当前显示 ' + shown + ' / ' + rowInfos.length + ' 章';
    }

    function renderDash() {
      prog = loadProg();
      var totalDone = Object.keys(prog).length;
      var coreDone = CORE_PATH.filter(function (x) { return !!prog[x[0]]; }).length;
      var pAll = Math.round(totalDone * 100 / TOTAL_CH);
      var pCore = Math.round(coreDone * 100 / CORE_PATH.length);
      lblCore.innerHTML = '<span>★ 零基础 14 章必修主线</span><b>' + coreDone + ' / ' + CORE_PATH.length + ' 章（' + pCore + '%）</b>';
      fillCore.style.width = pCore + '%';
      lblAll.innerHTML = '<span>全书总进度</span><b>' + totalDone + ' / ' + TOTAL_CH + ' 章（' + pAll + '%）</b>';
      fillAll.style.width = pAll + '%';
      corePills.forEach(function (p) { p.el.classList.toggle('done', !!prog[p.cid]); });
      syncSidebarMarks(prog);
      applyFilter();
    }
    rstBtn.addEventListener('click', function () { saveProg({}); renderDash(); });
    renderDash();
  }

  /* ---------- 8) 总入口侧栏：按卷折叠（避免 67 章一次铺满） ---------- */
  function buildHomeAccordion() {
    if (!sb || isChapter) return;
    var heads = [].slice.call(sb.querySelectorAll(':scope > .vol-h'));
    var groups = [];
    heads.forEach(function (h) {
      var next = h.nextElementSibling;
      if (next && next.tagName === 'OL') groups.push({ h: h, ol: next });
    });
    if (groups.length < 2) return;

    var hash = (location.hash || '').replace(/^#/, '');
    var openIdx = 0;
    groups.forEach(function (g, idx) {
      var a = g.h.querySelector('a[href^="#"]');
      if (a && a.getAttribute('href') === '#' + hash) openIdx = idx;
    });

    function setOpen(g, open) {
      g.h.classList.toggle('is-open', open);
      g.h.setAttribute('aria-expanded', open ? 'true' : 'false');
      g.ol.classList.toggle('tv-vol-collapsed', !open);
    }

    var titleEl = heads[0] !== groups[0].h ? heads[0] : null;
    var allBtn = null;
    function syncAllBtn() {
      if (!allBtn) return;
      var anyClosed = groups.some(function (g) { return g.ol.classList.contains('tv-vol-collapsed'); });
      allBtn.textContent = anyClosed ? '展开全部' : '收起全部';
    }

    groups.forEach(function (g, idx) {
      var cnt = g.ol.querySelectorAll('li').length;
      g.h.classList.add('tv-vol-toggle');
      g.h.setAttribute('role', 'button');
      g.h.setAttribute('tabindex', '0');
      var badge = el('span', 'tv-vol-cnt', cnt + '章');
      g.h.appendChild(badge);
      setOpen(g, idx === openIdx);
      function toggle(e) {
        if (e && e.target && e.target.closest && e.target.closest('a')) {
          setOpen(g, true);
          syncAllBtn();
          return;
        }
        setOpen(g, g.ol.classList.contains('tv-vol-collapsed'));
        syncAllBtn();
      }
      g.h.addEventListener('click', toggle);
      g.h.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(e); }
      });
    });

    if (titleEl) {
      titleEl.classList.add('tv-vol-top');
      allBtn = el('button', 'tv-vol-all', '展开全部');
      allBtn.type = 'button';
      allBtn.addEventListener('click', function () {
        var openAll = groups.some(function (g) { return g.ol.classList.contains('tv-vol-collapsed'); });
        groups.forEach(function (g) { setOpen(g, openAll); });
        syncAllBtn();
      });
      titleEl.appendChild(allBtn);
      syncAllBtn();
    }
  }

  function init() {
    buildOutline();
    buildHomeAccordion();
    buildMeta();
    buildChapterProgress();
    buildIndexDashboard();
    if (sb) mountSearch(sb, false);
    var home = document.getElementById('tvii-search');
    if (home) { home.className = 'tv-home-search'; mountSearch(home, true); }
    buildVols();
    bindKeys();
    buildTop();
    buildLightbox();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
