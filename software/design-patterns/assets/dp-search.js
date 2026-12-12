/* 设计模式全书 · 站内全文搜索
 * 顶栏搜索框 + 「/」或 Ctrl+K 唤起 + 结果面板 + 落地页高亮
 * 索引由 tools/design-patterns/build_search.py 生成到 assets/dp-search-index.js（首次使用时才加载）
 */
(function () {
  'use strict';

  var me = document.currentScript && document.currentScript.src || '';
  var BASE = me ? me.replace(/dp-search\.js.*$/, '') : (/\/p[1-4]\//.test(location.pathname) ? '../assets/' : 'assets/');
  var ROOT = BASE.replace(/assets\/$/, '');
  var MAX = 40;
  var index = null, loading = null;
  var input, panel, items = [], active = -1;

  function loadIndex(cb) {
    if (window.DP_INDEX) { index = window.DP_INDEX; cb(); return; }
    if (loading) { loading.push(cb); return; }
    loading = [cb];
    var sc = document.createElement('script');
    sc.src = BASE + 'dp-search-index.js';
    sc.onload = function () {
      index = window.DP_INDEX || [];
      var q = loading; loading = null;
      q.forEach(function (f) { f(); });
    };
    sc.onerror = function () { loading = null; };
    document.head.appendChild(sc);
  }

  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  function terms(q) { return String(q).toLowerCase().split(/\s+/).filter(Boolean); }

  function search(q) {
    var ts = terms(q);
    if (!index || !ts.length) return [];
    var out = [];
    for (var i = 0; i < index.length; i++) {
      var e = index[i];
      var hay = (e.t + ' \n ' + e.s + ' \n ' + e.x).toLowerCase();
      var ok = true;
      for (var j = 0; j < ts.length; j++) { if (hay.indexOf(ts[j]) < 0) { ok = false; break; } }
      if (!ok) continue;
      var score = ts.length;
      if (e.t.toLowerCase().indexOf(ts[0]) > -1) score += 40;
      if (e.s.toLowerCase().indexOf(ts[0]) > -1) score += 25;
      var occ = 0, from = 0, x = e.x.toLowerCase();
      while (occ < 4 && (from = x.indexOf(ts[0], from)) > -1) { occ++; from += ts[0].length; }
      score += occ * 2;
      out.push({ e: e, score: score });
    }
    out.sort(function (a, b) { return b.score - a.score; });
    return out.slice(0, MAX);
  }

  function highlight(frag, ts) {
    var out = '', i = 0, low = frag.toLowerCase();
    while (i < frag.length) {
      var hit = -1, len = 0;
      for (var j = 0; j < ts.length; j++) {
        var k = low.indexOf(ts[j], i);
        if (k > -1 && (hit < 0 || k < hit)) { hit = k; len = ts[j].length; }
      }
      if (hit < 0) { out += esc(frag.slice(i)); break; }
      out += esc(frag.slice(i, hit)) + '<mark>' + esc(frag.slice(hit, hit + len)) + '</mark>';
      i = hit + len;
    }
    return out;
  }

  function snippet(e, ts) {
    var x = e.x, low = x.toLowerCase(), p = -1;
    for (var j = 0; j < ts.length; j++) { var k = low.indexOf(ts[j]); if (k > -1 && (p < 0 || k < p)) p = k; }
    if (p < 0) p = 0;
    var s = Math.max(0, p - 42), t = Math.min(x.length, p + 78);
    var frag = (s > 0 ? '…' : '') + x.slice(s, t) + (t < x.length ? '…' : '');
    return highlight(frag, ts);
  }

  function curRel() {
    var seg = location.pathname.split('/').filter(Boolean);
    return seg.length > 1 ? seg[seg.length - 2] + '/' + seg[seg.length - 1] : seg[0] || 'index.html';
  }

  function place() {
    var r = input.getBoundingClientRect();
    var w = Math.min(560, window.innerWidth - 20);
    panel.style.width = w + 'px';
    panel.style.top = (r.bottom + 6) + 'px';
    panel.style.left = Math.max(10, Math.min(r.right - w, window.innerWidth - w - 10)) + 'px';
  }

  function close() { panel.hidden = true; active = -1; }

  function render(q) {
    var ts = terms(q);
    if (!ts.length) {
      panel.innerHTML = '<div class="dp-s-head">试试这些关键词</div>' +
        ['幂等', '虚表', 'container_of', '观察者', '单例', '状态机'].map(function (k) {
          return '<span class="dp-s-chip" data-k="' + esc(k) + '">' + esc(k) + '</span>';
        }).join('');
      panel.hidden = false; place(); items = []; active = -1;
      return;
    }
    var res = search(q);
    if (!res.length) {
      panel.innerHTML = '<div class="dp-s-empty">没有找到「' + esc(q) + '」</div>';
      panel.hidden = false; place(); items = []; active = -1;
      return;
    }
    var h = '<div class="dp-s-head">' + res.length + ' 条结果' + (res.length === MAX ? '（只显示前 ' + MAX + ' 条）' : '') + ' · ↑↓ 选择 · 回车打开</div>';
    res.forEach(function (r, i) {
      var e = r.e;
      h += '<a class="dp-s-item" data-i="' + i + '" data-u="' + esc(e.u) + '" href="' + esc(ROOT + e.u + (e.a ? '#' + e.a : '')) + '">' +
        '<span class="dp-s-t">' + esc(e.t) + '</span>' +
        (e.s ? '<span class="dp-s-s">' + esc(e.s) + '</span>' : '') +
        '<span class="dp-s-x">' + snippet(e, ts) + '</span></a>';
    });
    panel.innerHTML = h;
    panel.hidden = false; place();
    items = [].slice.call(panel.querySelectorAll('.dp-s-item'));
    active = 0; mark();
  }

  function mark() {
    items.forEach(function (el, i) { el.classList.toggle('on', i === active); });
    if (items[active]) items[active].scrollIntoView({ block: 'nearest' });
  }

  function open(q) { loadIndex(function () { render(q); }); }

  function go(el) {
    if (!el) return;
    var q = input.value.trim();
    try { sessionStorage.setItem('dp_q', q); } catch (e) {}
    var href = el.getAttribute('href');
    var u = el.getAttribute('data-u') || '';
    close();
    if (u && u === curRel()) {
      var a = href.split('#')[1] || '';
      if (a) location.hash = a; else location.hash = '';
      applyHighlight(q, a);
    } else {
      location.href = href;
    }
  }

  function clearMarks() {
    [].slice.call(document.querySelectorAll('mark.dp-hl')).forEach(function (m) {
      var p = m.parentNode;
      p.replaceChild(document.createTextNode(m.textContent), m);
      p.normalize();
    });
  }

  function markIn(scope, ts) {
    var walker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT, {
      acceptNode: function (n) {
        var p = n.parentNode;
        if (!p) return NodeFilter.FILTER_REJECT;
        var tag = p.nodeName;
        if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'MARK') return NodeFilter.FILTER_REJECT;
        if (p.closest && p.closest('.dp-s-panel,.topbar,#sidebar')) return NodeFilter.FILTER_REJECT;
        return n.nodeValue.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
      }
    });
    var nodes = [], n, count = 0, first = null;
    while ((n = walker.nextNode())) nodes.push(n);
    nodes.forEach(function (node) {
      if (count >= 30) return;
      var text = node.nodeValue, low = text.toLowerCase(), hit = -1, len = 0;
      for (var j = 0; j < ts.length; j++) { var k = low.indexOf(ts[j]); if (k > -1 && (hit < 0 || k < hit)) { hit = k; len = ts[j].length; } }
      if (hit < 0) return;
      var mark = document.createElement('mark');
      mark.className = 'dp-hl';
      mark.textContent = text.slice(hit, hit + len);
      var frag = document.createDocumentFragment();
      if (hit > 0) frag.appendChild(document.createTextNode(text.slice(0, hit)));
      frag.appendChild(mark);
      if (hit + len < text.length) frag.appendChild(document.createTextNode(text.slice(hit + len)));
      node.parentNode.replaceChild(frag, node);
      if (!first) first = mark;
      count++;
    });
    return first;
  }

  function applyHighlight(q, anchor) {
    var ts = terms(q);
    if (!ts.length) return;
    clearMarks();
    var scope = (anchor && document.getElementById(anchor)) || document.querySelector('.main') || document.body;
    if (!scope) return;
    var first = markIn(scope, ts);
    if (!first && scope !== document.body) first = markIn(document.body, ts);
    if (first) first.scrollIntoView({ block: 'center' });
  }

  function mount() {
    var host = document.querySelector('.topbar-in');
    if (!host || document.getElementById('dpS')) return;
    var box = document.createElement('div');
    box.className = 'dp-s';
    box.innerHTML = '<input id="dpS" type="search" placeholder="搜索全书…" autocomplete="off" spellcheck="false" aria-label="搜索全书"><kbd>/</kbd>';
    var sp = host.querySelector('.tb-sp');
    if (sp) host.insertBefore(box, sp); else host.appendChild(box);
    input = box.querySelector('input');

    panel = document.createElement('div');
    panel.className = 'dp-s-panel';
    panel.hidden = true;
    document.body.appendChild(panel);

    input.addEventListener('focus', function () { open(input.value); });
    input.addEventListener('input', function () { open(input.value); });
    input.addEventListener('keydown', function (ev) {
      if (ev.key === 'ArrowDown') { ev.preventDefault(); if (items.length) { active = (active + 1) % items.length; mark(); } }
      else if (ev.key === 'ArrowUp') { ev.preventDefault(); if (items.length) { active = (active - 1 + items.length) % items.length; mark(); } }
      else if (ev.key === 'Enter') { ev.preventDefault(); go(items[active] || items[0]); }
      else if (ev.key === 'Escape') { close(); input.blur(); }
    });
    panel.addEventListener('click', function (ev) {
      var chip = ev.target.closest('.dp-s-chip');
      if (chip) { input.value = chip.getAttribute('data-k'); open(input.value); return; }
      var it = ev.target.closest('.dp-s-item');
      if (it) { ev.preventDefault(); go(it); }
    });
    document.addEventListener('keydown', function (ev) {
      var tag = (ev.target && ev.target.nodeName) || '';
      var typing = tag === 'INPUT' || tag === 'TEXTAREA' || (ev.target && ev.target.isContentEditable);
      if (ev.key === '/' && !typing) { ev.preventDefault(); input.focus(); input.select(); }
      else if ((ev.ctrlKey || ev.metaKey) && (ev.key === 'k' || ev.key === 'K')) { ev.preventDefault(); input.focus(); input.select(); }
      else if (ev.key === 'Escape') close();
    });
    document.addEventListener('click', function (ev) {
      if (panel.hidden) return;
      if (ev.target === input || panel.contains(ev.target) || (ev.target.closest && ev.target.closest('.dp-s'))) return;
      close();
    });
    window.addEventListener('resize', function () { if (!panel.hidden) place(); });
    window.addEventListener('scroll', function () { if (!panel.hidden) place(); }, true);
  }

  function boot() {
    mount();
    var q = '';
    try { q = sessionStorage.getItem('dp_q') || ''; sessionStorage.removeItem('dp_q'); } catch (e) {}
    if (q) applyHighlight(q, location.hash.replace('#', ''));
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  window.dpSearch = function (q) { loadIndex(function () { return search(q); }); };
})();
