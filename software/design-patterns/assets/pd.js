/* 设计模式 · 全节共用脚本：语法着色、复制、C/C++双栏切换、结构图点选、演示日志 */
(function () {
  'use strict';

  function esc(s) {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  var RE = /(\/\/[^\n]*|\/\*[\s\S]*?\*\/|^[ \t]*#[^\n]*)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|(\b(?:alignas|auto|bool|break|case|catch|char|class|const|constexpr|continue|default|delete|do|double|else|enum|explicit|extern|false|final|float|for|friend|goto|if|inline|int|long|mutable|namespace|new|noexcept|nullptr|operator|override|private|protected|public|register|return|short|signed|sizeof|static|struct|switch|template|this|throw|true|try|typedef|typename|union|unsigned|using|virtual|void|volatile|while|size_t|std|string|vector|unique_ptr|shared_ptr|make_shared|make_unique|const_cast|static_cast|dynamic_cast|stdin|stdout)\b)|\b(0x[0-9A-Fa-f]+|\d+(?:\.\d+)?[uUlLfF]?)\b/g;

  function highlight(code) {
    var out = '', last = 0, m;
    RE.lastIndex = 0;
    while ((m = RE.exec(code)) !== null) {
      out += esc(code.slice(last, m.index));
      var cls = m[1] ? 'cmt' : m[2] ? 'str' : m[3] ? 'kw' : 'num';
      out += '<span class="' + cls + '">' + esc(m[0]) + '</span>';
      last = m.index + m[0].length;
    }
    return out + esc(code.slice(last));
  }

  document.querySelectorAll('.codecard').forEach(function (card) {
    var codeEl = card.querySelector('pre code');
    if (!codeEl) return;
    var raw = codeEl.textContent.replace(/\s+$/, '');
    codeEl.innerHTML = highlight(raw);
    var lines = raw.split('\n').length;
    var fn = card.querySelector('.fn');
    if (fn && lines) fn.textContent = fn.textContent.replace(/\s*·.*$/, '') + ' · ' + lines + ' 行';

    var btn = card.querySelector('.copy');
    if (btn) {
      btn.addEventListener('click', function () {
        var done = function () {
          var old = btn.textContent;
          btn.textContent = '✓ 已复制';
          setTimeout(function () { btn.textContent = old; }, 1400);
        };
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(raw).then(done, fallback);
        } else { fallback(); }
        function fallback() {
          var t = document.createElement('textarea');
          t.value = raw;
          document.body.appendChild(t);
          t.select();
          try { document.execCommand('copy'); done(); } catch (e) { }
          t.remove();
        }
      });
    }
  });

  /* 自动把第 03 节的两份代码（C + RUN 与 C++ + RUN）升级为标签切换 / 并排对照 */
  var sec3 = document.getElementById('s3');
  if (sec3) {
    var cards = sec3.querySelectorAll(':scope > .codecard');
    if (cards.length === 2) {
      var cCard = cards[0], cppCard = cards[1];
      var cRun = cCard.nextElementSibling && cCard.nextElementSibling.classList.contains('run') ? cCard.nextElementSibling : null;
      var cppRun = cppCard.nextElementSibling && cppCard.nextElementSibling.classList.contains('run') ? cppCard.nextElementSibling : null;

      var bar = document.createElement('div');
      bar.className = 'dp-codetabs';
      bar.innerHTML =
        '<button type="button" class="dp-ctab on" data-m="split">⚡ 左右并排对照（推荐）</button>' +
        '<button type="button" class="dp-ctab" data-m="c">只看 C 手工虚表版</button>' +
        '<button type="button" class="dp-ctab" data-m="cpp">只看 C++ 现代版</button>';

      var wrap = document.createElement('div');
      wrap.className = 'dp-codewrap mode-split';
      var paneC = document.createElement('div'); paneC.className = 'dp-pane-c';
      var paneCpp = document.createElement('div'); paneCpp.className = 'dp-pane-cpp';

      cCard.parentNode.insertBefore(bar, cCard);
      cCard.parentNode.insertBefore(wrap, cCard);
      paneC.appendChild(cCard); if (cRun) paneC.appendChild(cRun);
      paneCpp.appendChild(cppCard); if (cppRun) paneCpp.appendChild(cppRun);
      wrap.appendChild(paneC);
      wrap.appendChild(paneCpp);

      bar.querySelectorAll('.dp-ctab').forEach(function (b) {
        b.addEventListener('click', function () {
          bar.querySelectorAll('.dp-ctab').forEach(function (x) { x.classList.toggle('on', x === b); });
          wrap.className = 'dp-codewrap mode-' + b.dataset.m;
        });
      });
    }
  }

  /* 结构图：点方框，下方说明栏显示职责 */
  document.querySelectorAll('.diagram').forEach(function (d) {
    d.querySelectorAll('[data-role]').forEach(function (g) {
      g.addEventListener('click', function () {
        d.querySelectorAll('[data-role]').forEach(function (x) { x.classList.remove('is-on'); });
        g.classList.add('is-on');
        var fig = d.closest('.fig');
        var t = fig ? fig.querySelector('.rb-t') : null;
        if (t && g.getAttribute('data-note')) {
          t.textContent = g.getAttribute('data-note');
          t.classList.remove('flash');
          void t.offsetWidth;
          t.classList.add('flash');
        }
      });
    });
  });

  window.PD = {
    esc: esc,
    log: function (el, html, cls) {
      if (!el) return;
      var d = document.createElement('div');
      if (cls) d.className = cls;
      d.innerHTML = html;
      el.appendChild(d);
      el.scrollTop = el.scrollHeight;
    },
    clear: function (el) { if (el) el.innerHTML = ''; },
    setClass: function (el, nameOn, nameOff) {
      if (!el) return;
      el.classList.remove(nameOn, nameOff);
      el.classList.add(nameOff || '');
    }
  };
})();
