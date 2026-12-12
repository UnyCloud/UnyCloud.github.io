/* XCP 导航增强：侧栏大纲、进度条、搜索(/)、章节跳转([ / ])、图示缩放、回到顶部 */
(function () {
  'use strict';

  var CHAPTERS = [
    ['index.html', '目录', '全书总目录与学习路线'],
    ['x00.html', 'x00', 'XCP 是什么：3 分钟直觉入门'],
    ['x01.html', 'x01', '汽车标定与测量全景'],
    ['x02.html', 'x02', 'XCP 协议基石与报文帧解剖'],
    ['x03.html', 'x03', '主从握手、连接与保护解锁'],
    ['x04.html', 'x04', '在线测量：Polling vs DAQ vs STIM'],
    ['x05.html', 'x05', '在线标定与页切换 CAL / PAG'],
    ['x06.html', 'x06', '硬件 Overlay 原理与实战'],
    ['x07.html', 'x07', 'ECU 刷写 PGM 与内存布局'],
    ['x08.html', 'x08', 'A2L 描述文件深度解析'],
    ['x09.html', 'x09', '传输层详解：CAN/CAN-FD 与以太网'],
    ['x10.html', 'x10', 'AUTOSAR BSW 中的 XCP 栈'],
    ['x11.html', 'x11', '上位机实战：CANape 与自建客户端'],
    ['x12.html', 'x12', '高频踩坑、故障诊断与量产边界'],
    ['x13.html', 'x13', '参考资料与官网索引'],
    ['x14.html', 'x14', 'XCP 命令大字典（全 62 条）']
  ];

  var STORE_KEY = 'xcp_progress_v1';
  var parts = location.pathname.replace(/\\/g, '/').split('/');
  var file = parts.pop() || 'index.html';
  var doc = document.querySelector('main.doc');
  var sb = document.getElementById('sidebar');

  function loadProg() {
    try { return JSON.parse(localStorage.getItem(STORE_KEY) || '{}') || {}; } catch (e) { return {}; }
  }
  function saveProg(m) {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(m)); } catch (e) {}
  }

  // 1) 更新侧栏进度与当前章节小节目录
  var prog = loadProg();
  if (/^x\d\d\.html$/.test(file)) {
    prog[file] = true;
    saveProg(prog);
  }

  if (sb) {
    var doneCount = CHAPTERS.slice(1).filter(function (c) { return !!prog[c[0]]; }).length;
    var progBox = document.createElement('div');
    progBox.className = 'sb-progress';
    progBox.innerHTML = '学习进度：<strong>' + doneCount + ' / ' + (CHAPTERS.length - 1) + '</strong> 章<div class="sb-bar"><i style="width:' + Math.round(doneCount * 100 / (CHAPTERS.length - 1)) + '%"></i></div>';
    var volH = sb.querySelector('.vol-h');
    if (volH && volH.nextSibling) sb.insertBefore(progBox, volH.nextSibling);

    sb.querySelectorAll('a').forEach(function (a) {
      var href = a.getAttribute('href') || '';
      if (prog[href]) a.classList.add('done');
      if (href === file && doc) {
        var h2s = doc.querySelectorAll('h2[id]');
        if (h2s.length) {
          var sub = document.createElement('div');
          sub.className = 'toc-sub';
          h2s.forEach(function (h) {
            var sa = document.createElement('a');
            sa.href = '#' + h.id;
            sa.textContent = h.textContent;
            sub.appendChild(sa);
          });
          a.parentNode.appendChild(sub);

          // 滚动高亮当前小节
          var subLinks = Array.prototype.slice.call(sub.querySelectorAll('a'));
          var onScroll = function () {
            var cur = null;
            h2s.forEach(function (h) {
              if (h.getBoundingClientRect().top <= 120) cur = h.id;
            });
            subLinks.forEach(function (l) {
              l.classList.toggle('cur', l.getAttribute('href') === '#' + cur);
            });
          };
          window.addEventListener('scroll', onScroll, { passive: true });
          onScroll();
        }
      }
    });
  }

  // 2) 字数与预计阅读时间
  if (doc) {
    var meta = doc.querySelector('.doc-meta');
    if (meta && !meta.querySelector('[data-wc]')) {
      var textLen = (doc.textContent || '').replace(/\s+/g, '').length;
      var mins = Math.max(3, Math.round(textLen / 380));
      var pill = document.createElement('span');
      pill.className = 'meta-pill';
      pill.setAttribute('data-wc', '1');
      pill.textContent = '约 ' + (textLen / 1000).toFixed(1) + ' 千字 · 预计 ' + mins + ' 分钟';
      meta.appendChild(pill);
    }
  }

  // 3) PlantUML / SVG 缩放弹窗
  var zoomModal = document.createElement('div');
  zoomModal.className = 'xcp-modal';
  zoomModal.innerHTML = '<div class="xcp-zoom-box"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;gap:12px;"><span style="color:#a6b7ca;font-size:13px;">图示放大查看（Esc 或点击空白处关闭）</span><button type="button" class="v3-btn" data-zoom-close>关闭</button></div><div data-zoom-body></div></div>';
  document.body.appendChild(zoomModal);
  var zoomBody = zoomModal.querySelector('[data-zoom-body]');
  zoomModal.addEventListener('click', function (e) {
    if (e.target === zoomModal || e.target.hasAttribute('data-zoom-close')) zoomModal.classList.remove('open');
  });
  function openZoom(el) {
    zoomBody.innerHTML = '';
    if (el.tagName.toLowerCase() === 'img') {
      var img = document.createElement('img');
      img.src = el.src;
      img.alt = el.alt || '';
      img.style.maxWidth = 'none';   // 原始分辨率显示，滚动查看，保证字清晰
      img.style.width = 'auto';
      zoomBody.appendChild(img);
    } else {
      var clone = el.cloneNode(true);
      clone.style.maxWidth = 'none';
      zoomBody.appendChild(clone);
    }
    zoomModal.classList.add('open');
  }
  document.querySelectorAll('.puml-fig').forEach(function (fig) {
    var el = fig.querySelector('img, svg');
    if (!el) return;
    el.title = '点击放大到原始分辨率';
    el.addEventListener('click', function () { openZoom(el); });
    var head = fig.querySelector('.fig-head');
    if (head && !head.querySelector('.fig-tools')) {
      var tools = document.createElement('span');
      tools.className = 'fig-tools';
      var b = document.createElement('button');
      b.type = 'button'; b.textContent = '🔍 放大';
      b.addEventListener('click', function () { openZoom(el); });
      tools.appendChild(b);
      if (el.tagName.toLowerCase() === 'img' && el.getAttribute('src')) {
        var a = document.createElement('a');
        a.href = el.getAttribute('src'); a.target = '_blank'; a.rel = 'noopener';
        a.textContent = '↗ 原图';
        tools.appendChild(a);
      }
      head.appendChild(tools);
    }
  });

  // 4) 搜索弹窗 (快捷键 /)
  var searchModal = document.createElement('div');
  searchModal.className = 'xcp-modal';
  searchModal.innerHTML = '<div class="xcp-modal-box"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;"><strong style="color:#fff;font-size:14px;">搜索 XCP 教程章节与 62 条协议命令</strong><span style="color:#8397ad;font-size:12px;">Esc 关闭</span></div><input type="text" class="xcp-search-input" placeholder="输入关键字，例如：DAQ / 0xF6 / Overlay / SHORT_UPLOAD / CANape..."><div class="xcp-search-res"></div></div>';
  document.body.appendChild(searchModal);
  var searchInput = searchModal.querySelector('input');
  var searchRes = searchModal.querySelector('.xcp-search-res');
  var searchIndex = null;

  function loadSearchIndex(cb) {
    if (searchIndex) return cb(searchIndex);
    var baseItems = CHAPTERS.map(function (c) {
      return { title: c[1] + ' · ' + c[2], url: c[0], tags: c[1] + ' ' + c[2] };
    });
    if (window.XCP_CMD_INDEX) {
      searchIndex = baseItems.concat(window.XCP_CMD_INDEX);
      return cb(searchIndex);
    }
    var s = document.createElement('script');
    s.src = 'assets/search-index.js';
    s.onload = function () {
      searchIndex = baseItems.concat(window.XCP_CMD_INDEX || []);
      cb(searchIndex);
    };
    s.onerror = function () {
      searchIndex = baseItems;
      cb(searchIndex);
    };
    document.head.appendChild(s);
  }

  function renderSearch(q) {
    loadSearchIndex(function (items) {
      var kw = (q || '').trim().toLowerCase();
      var matched = items.filter(function (it) {
        if (!kw) return true;
        return (it.title + ' ' + (it.tags || '')).toLowerCase().indexOf(kw) >= 0;
      }).slice(0, 24);
      searchRes.innerHTML = '';
      if (!matched.length) {
        searchRes.innerHTML = '<div style="color:#8397ad;padding:10px;">未找到匹配条目。</div>';
        return;
      }
      matched.forEach(function (it) {
        var a = document.createElement('a');
        a.className = 'xcp-search-item';
        a.href = it.url;
        a.innerHTML = '<span>' + it.title + '</span><small style="color:#8397ad;font-family:monospace;">' + (it.badge || it.url) + '</small>';
        a.addEventListener('click', function () { searchModal.classList.remove('open'); });
        searchRes.appendChild(a);
      });
    });
  }

  function openSearch() {
    searchModal.classList.add('open');
    searchInput.value = '';
    renderSearch('');
    setTimeout(function () { searchInput.focus(); }, 30);
  }

  searchInput.addEventListener('input', function () { renderSearch(searchInput.value); });
  searchModal.addEventListener('click', function (e) { if (e.target === searchModal) searchModal.classList.remove('open'); });
  document.querySelectorAll('[data-open-search]').forEach(function (b) { b.addEventListener('click', openSearch); });

  // 5) 快捷键与回到顶部
  var idx = CHAPTERS.findIndex(function (c) { return c[0] === file; });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      searchModal.classList.remove('open');
      zoomModal.classList.remove('open');
      return;
    }
    if (e.target && /^(input|textarea|select)$/i.test(e.target.tagName)) return;
    if (e.key === '/') { e.preventDefault(); openSearch(); }
    else if (e.key === '[' && idx > 0) location.href = CHAPTERS[idx - 1][0];
    else if (e.key === ']' && idx >= 0 && idx < CHAPTERS.length - 1) location.href = CHAPTERS[idx + 1][0];
  });

  var topBtn = document.createElement('button');
  topBtn.type = 'button';
  topBtn.className = 'back-top';
  topBtn.textContent = '↑ 顶部';
  topBtn.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });
  document.body.appendChild(topBtn);
  window.addEventListener('scroll', function () {
    topBtn.classList.toggle('show', window.scrollY > 420);
  }, { passive: true });
})();
