/* 劳巴 TRACE32 学习手册：学习进度、勾选清单、复制按钮、总目录搜索。原生 JS，无依赖，不发网络请求。 */
(function () {
  'use strict';
  var KEY = 'lb_progress_v1', CKEY = 'lb_check_v1';
  function load(k) { try { return JSON.parse(localStorage.getItem(k) || '{}'); } catch (e) { return {}; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* 隐私模式忽略 */ } }

  function ready(fn) { if (document.readyState !== 'loading') fn(); else document.addEventListener('DOMContentLoaded', fn); }

  ready(function () {
    var prog = load(KEY);

    // 侧栏已学标记
    document.querySelectorAll('#sidebar a[data-cid]').forEach(function (a) {
      if (prog[a.getAttribute('data-cid')]) a.classList.add('done');
    });

    // 标为已学
    var btn = document.querySelector('.mark-learned');
    if (btn) {
      var cid = btn.getAttribute('data-cid');
      var paint = function () {
        var on = !!prog[cid];
        btn.classList.toggle('on', on);
        btn.textContent = on ? '✓ 已学（点击取消）' : '标为已学';
        var a = document.querySelector('#sidebar a[data-cid="' + cid + '"]');
        if (a) a.classList.toggle('done', on);
      };
      btn.addEventListener('click', function () { prog[cid] = !prog[cid]; if (!prog[cid]) delete prog[cid]; save(KEY, prog); paint(); });
      paint();
    }

    // 勾选清单
    var checks = load(CKEY);
    document.querySelectorAll('.bench-check').forEach(function (box) {
      var key = box.getAttribute('data-check-key');
      var inputs = box.querySelectorAll('input[type=checkbox]');
      var stat = box.querySelector('.check-stat');
      var upd = function () {
        var n = 0; inputs.forEach(function (i) { if (i.checked) n++; });
        if (stat) stat.textContent = '已完成：' + n + ' / ' + inputs.length;
      };
      inputs.forEach(function (i) {
        i.checked = !!(checks[key] && checks[key][i.id]);
        i.addEventListener('change', function () {
          checks[key] = checks[key] || {};
          if (i.checked) checks[key][i.id] = 1; else delete checks[key][i.id];
          save(CKEY, checks); upd();
        });
      });
      var rs = box.querySelector('.check-reset');
      if (rs) rs.addEventListener('click', function () { inputs.forEach(function (i) { i.checked = false; }); delete checks[key]; save(CKEY, checks); upd(); });
      upd();
    });

    // 复制按钮
    document.querySelectorAll('.code .copy').forEach(function (b) {
      b.addEventListener('click', function () {
        var pre = b.parentNode.querySelector('pre');
        var text = pre ? pre.textContent : '';
        var done = function () { var o = b.textContent; b.textContent = '已复制'; setTimeout(function () { b.textContent = o; }, 1200); };
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, function () { });
        else { var ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); done(); } catch (e) { } document.body.removeChild(ta); }
      });
    });

    // 点侧栏链接后收起抽屉
    document.querySelectorAll('#sidebar a').forEach(function (a) { a.addEventListener('click', function () { var c = document.getElementById('navChk'); if (c) c.checked = false; }); });

    // 总目录：进度面板 + 搜索
    var dash = document.getElementById('lb-dashboard'), host = document.getElementById('lb-search');
    if (dash) {
      var total = document.querySelectorAll('#sidebar a[data-cid]').length, n = Object.keys(prog).length;
      dash.textContent = '学习进度：已学 ' + n + ' / ' + total + ' 章（保存在本浏览器，不上传）。';
    }
    if (host) {
      host.innerHTML = '<input type="search" placeholder="搜索章节或小节，例如：断点、SYStem.Up、Flash、PRACTICE…" aria-label="搜索"><ul></ul>';
      var input = host.querySelector('input'), ul = host.querySelector('ul'), loaded = false;
      var run = function () {
        var q = input.value.trim().toLowerCase(); ul.innerHTML = '';
        if (!q || !window.LB_INDEX) return;
        var out = [];
        window.LB_INDEX.forEach(function (c) {
          if ((c.id + ' ' + c.t + ' ' + c.b).toLowerCase().indexOf(q) >= 0) out.push('<li><a href="' + c.u + '">' + c.id + ' ' + c.t + '</a></li>');
          c.s.forEach(function (s) { if (s[1].toLowerCase().indexOf(q) >= 0) out.push('<li><a href="' + c.u + '#' + s[0] + '">' + c.id + ' › ' + s[1] + '</a></li>'); });
        });
        ul.innerHTML = out.slice(0, 30).join('') || '<li>没有匹配</li>';
      };
      input.addEventListener('focus', function () {
        if (loaded) return; loaded = true;
        var s = document.createElement('script'); s.src = 'assets/search-index.js'; s.onload = run; document.head.appendChild(s);
      });
      input.addEventListener('input', run);
    }
  });
})();

/* 本机原图：只在 file:// 或 localhost 下探测一次 assets/official/ok.png；存在才显示相关元素。 */
(function () {
  var h = location.hostname, local = location.protocol === 'file:' || h === 'localhost' || h === '127.0.0.1';
  if (!local) return;
  var any = document.querySelector('[data-src*="assets/official/"]');
  if (!any) return;
  var probe = new Image();
  probe.onload = function () {
    document.querySelectorAll('a.official[data-src]').forEach(function (a) { a.href = a.getAttribute('data-src'); a.hidden = false; });
    document.querySelectorAll('img.official-img[data-src]').forEach(function (i) { i.src = i.getAttribute('data-src'); i.hidden = false; });
  };
  probe.src = any.getAttribute('data-src').replace(/assets\/official\/.*$/, 'assets/official/ok.png');
})();

/* 命令索引页：按输入过滤表格行 */
(function () {
  var inp = document.getElementById('lb-filter');
  if (!inp) return;
  inp.addEventListener('input', function () {
    var q = inp.value.trim().toLowerCase();
    document.querySelectorAll('.lb-ftbl tbody tr').forEach(function (tr) {
      tr.style.display = !q || tr.textContent.toLowerCase().indexOf(q) >= 0 ? '' : 'none';
    });
  });
})();
