/* XCP 通用实验组件：测验批改、逐行配置审计器、十六进制工具 */
(function (global) {
  'use strict';

  function fmtHex(v, bytes) {
    var n = (Number(v) >>> 0);
    var w = (bytes || 1) * 2;
    return '0x' + n.toString(16).toUpperCase().padStart(w, '0');
  }

  function toLEBytes(val, count) {
    var n = Number(val) >>> 0;
    var out = [];
    for (var i = 0; i < count; i++) {
      out.push(((n >>> (i * 8)) & 0xFF).toString(16).toUpperCase().padStart(2, '0'));
    }
    return out;
  }

  function toBEBytes(val, count) {
    return toLEBytes(val, count).reverse();
  }

  function mountQuiz(root) {
    if (!root) return;
    var qs = root.querySelectorAll('.quiz-q');
    var btn = root.querySelector('[data-quiz-submit]');
    var res = root.querySelector('[data-quiz-result]');
    if (!btn) return;
    btn.addEventListener('click', function () {
      var rightCount = 0;
      qs.forEach(function (q) {
        var ans = q.getAttribute('data-answer');
        var checked = q.querySelector('input[type="radio"]:checked');
        var opts = q.querySelectorAll('.quiz-opt');
        opts.forEach(function (opt) {
          opt.classList.remove('right', 'wrong');
          var inp = opt.querySelector('input');
          if (!inp) return;
          if (inp.value === ans) opt.classList.add('right');
          else if (inp.checked) opt.classList.add('wrong');
        });
        if (checked && checked.value === ans) rightCount++;
        var exp = q.querySelector('.quiz-exp');
        if (exp) exp.classList.add('show');
      });
      if (res) {
        res.className = 'v3-verdict ' + (rightCount === qs.length ? '' : 'warn');
        res.innerHTML = '得分：<strong>' + rightCount + ' / ' + qs.length + '</strong>。' +
          (rightCount === qs.length ? '全部答对，可进入下一章！' : '可对照上方高亮解析复核出错题目的依据。');
      }
    });
  }

  function mountAuditor(listEl, verdictEl, lines) {
    if (!listEl || !verdictEl) return;
    listEl.innerHTML = '';
    lines.forEach(function (item, i) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'v3-audit-line is-' + item.level;
      var code = document.createElement('span');
      code.textContent = item.code;
      var tag = document.createElement('span');
      tag.className = 'v3-audit-tag';
      tag.textContent = item.tag;
      btn.appendChild(code);
      btn.appendChild(tag);
      btn.addEventListener('click', function () {
        listEl.querySelectorAll('.v3-audit-line').forEach(function (b) { b.classList.remove('selected'); });
        btn.classList.add('selected');
        verdictEl.className = 'v3-verdict' + (item.level === 'bad' ? ' danger' : item.level === 'warn' ? ' warn' : '');
        verdictEl.innerHTML = item.explain;
      });
      listEl.appendChild(btn);
      if (i === 0) btn.click();
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    document.querySelectorAll('.quiz-box').forEach(mountQuiz);
  });

  global.XcpLabs = {
    fmtHex: fmtHex,
    toLEBytes: toLEBytes,
    toBEBytes: toBEBytes,
    mountQuiz: mountQuiz,
    mountAuditor: mountAuditor
  };
})(window);
