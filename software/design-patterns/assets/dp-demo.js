/* 升级版动画演示引擎：SVG 动态连线 + 发光信号脉冲 + 真·上一步/调速 + 与结构图双向联动 */
(function () {
  'use strict';

  window.dpDemo = function (cfg) {
    var box = document.getElementById('demo');
    if (!box) return;
    var flow = document.getElementById('dflow');
    var log = document.getElementById('dlog');
    var bar = document.getElementById('dbar');
    var noteEl = document.getElementById('dnote');
    var nodes = cfg.nodes || [];
    var steps = cfg.steps || [];
    var idx = -1;
    var timer = null;
    var speed = 1050;

    /* 收集页面结构图里的角色说明，补全原 cfg 里空着的 note */
    var diagNotes = {};
    document.querySelectorAll('.diagram [data-role]').forEach(function (g) {
      var r = g.getAttribute('data-role');
      var n = g.getAttribute('data-note');
      if (r && n) diagNotes[r] = n;
    });

    /* 插入 SVG 动画连线舞台 & 进度条 */
    var svgWrap = document.createElement('div');
    var W = Math.max(560, nodes.length * 165);
    var H = 112;
    var pad = 28;
    var nw = 128, nh = 58;
    var gap = nodes.length > 1 ? (W - pad * 2 - nw * nodes.length) / (nodes.length - 1) : 0;
    var pos = nodes.map(function (n, i) {
      var x = pad + i * (nw + gap);
      var y = 26;
      return { id: n.id, x: x, y: y, cx: x + nw / 2, cy: y + nh / 2 };
    });
    var posById = {};
    pos.forEach(function (p) { posById[p.id] = p; });

    var svgHtml = '<svg class="dp-stage-svg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="流程动画舞台">' +
      '<defs><marker id="dpAr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">' +
      '<path d="M0 0 L10 5 L0 10 z" fill="#43d6a8"/></marker>' +
      '<filter id="dpGlow"><feGaussianBlur stdDeviation="3" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>';

    /* 底线 */
    for (var i = 0; i < pos.length - 1; i++) {
      svgHtml += '<line x1="' + (pos[i].x + nw) + '" y1="' + pos[i].cy + '" x2="' + pos[i + 1].x + '" y2="' + pos[i + 1].cy + '" stroke="rgba(124,156,255,.22)" stroke-width="2" stroke-dasharray="4 4"/>';
    }
    /* 动态高亮连线层 + 飞行光点 */
    svgHtml += '<g id="dpAnimLinks"></g><circle id="dpPulse" r="6" fill="#43d6a8" filter="url(#dpGlow)" opacity="0"/>';
    /* 节点 */
    nodes.forEach(function (n, i) {
      var p = pos[i];
      svgHtml += '<g class="dp-snode" data-id="' + n.id + '" style="cursor:pointer">' +
        '<rect x="' + p.x + '" y="' + p.y + '" width="' + nw + '" height="' + nh + '" rx="11" fill="#0e1526" stroke="#2b3854" stroke-width="1.6"/>' +
        '<text x="' + p.cx + '" y="' + (p.y + 24) + '" text-anchor="middle" fill="#e6eefc" font-size="13" font-weight="700">' + n.label + '</text>' +
        '<text x="' + p.cx + '" y="' + (p.y + 43) + '" text-anchor="middle" fill="#889bbd" font-size="10.5" font-family="ui-monospace,Consolas,monospace">' + (n.sub || '') + '</text>' +
        '</g>';
    });
    svgHtml += '</svg>';
    svgWrap.innerHTML = svgHtml;
    flow.parentNode.insertBefore(svgWrap, flow);

    /* 进度条 */
    var prog = document.createElement('div');
    prog.className = 'dp-prog';
    steps.forEach(function (_s, si) {
      var dot = document.createElement('i');
      dot.title = '跳到第 ' + (si + 1) + ' 步';
      dot.onclick = function () { stop(); jumpTo(si); };
      prog.appendChild(dot);
    });
    flow.parentNode.insertBefore(prog, bar);

    /* 底部节点芯片（点击看职责） */
    flow.innerHTML = '';
    nodes.forEach(function (n) {
      var realNote = n.note || diagNotes[n.id] || (n.label + '：' + (n.sub || '参与本次协作的核心角色。'));
      var d = document.createElement('button');
      d.type = 'button';
      d.className = 'dchip';
      d.id = 'chip-' + n.id;
      d.innerHTML = '<b>' + n.label + '</b>' + (n.sub ? '<i>' + n.sub + '</i>' : '');
      d.title = realNote;
      d.addEventListener('click', function () {
        if (noteEl) noteEl.innerHTML = '<b>' + n.label + '：</b>' + realNote;
        pulseDiagram([n.id]);
      });
      flow.appendChild(d);
    });

    svgWrap.querySelectorAll('.dp-snode').forEach(function (g) {
      g.addEventListener('click', function () {
        var cid = g.getAttribute('data-id');
        var chip = document.getElementById('chip-' + cid);
        if (chip) chip.click();
      });
    });

    function pulseDiagram(ids) {
      document.querySelectorAll('.diagram [data-role]').forEach(function (g) {
        g.classList.toggle('is-pulse', ids.indexOf(g.getAttribute('data-role')) !== -1);
      });
    }

    function animatePacket(a, b, isBad) {
      var links = svgWrap.querySelector('#dpAnimLinks');
      var dot = svgWrap.querySelector('#dpPulse');
      links.innerHTML = '';
      if (!a || !b || a === b) { dot.setAttribute('opacity', '0'); return; }
      var col = isBad ? '#ff6b7a' : '#43d6a8';
      var dir = b.cx >= a.cx ? 1 : -1;
      var x1 = dir > 0 ? (a.x + nw) : a.x;
      var x2 = dir > 0 ? b.x : (b.x + nw);
      var midX = (x1 + x2) / 2;
      var curveY = Math.abs(b.cx - a.cx) > nw * 1.6 ? (a.y - 16) : a.cy;
      var dStr = 'M ' + x1 + ' ' + a.cy + ' Q ' + midX + ' ' + curveY + ' ' + x2 + ' ' + b.cy;
      links.innerHTML = '<path d="' + dStr + '" fill="none" stroke="' + col + '" stroke-width="2.6" marker-end="url(#dpAr)"/>';
      dot.setAttribute('fill', col);
      dot.setAttribute('opacity', '1');
      var start = performance.now(), dur = 480;
      function frame(now) {
        var t = Math.min(1, (now - start) / dur);
        var mt = 1 - t;
        var px = mt * mt * x1 + 2 * mt * t * midX + t * t * x2;
        var py = mt * mt * a.cy + 2 * mt * t * curveY + t * t * b.cy;
        dot.setAttribute('cx', px.toFixed(1));
        dot.setAttribute('cy', py.toFixed(1));
        if (t < 1) requestAnimationFrame(frame);
        else setTimeout(function () { dot.setAttribute('opacity', '0'); }, 220);
      }
      requestAnimationFrame(frame);
    }

    function paint() {
      var st = idx >= 0 ? steps[idx] : null;
      var hi = st ? (st.hi || []) : [];
      var bad = st && st.bad;

      nodes.forEach(function (n) {
        var on = hi.indexOf(n.id) !== -1;
        var chip = document.getElementById('chip-' + n.id);
        if (chip) {
          chip.classList.toggle('on', on);
          if (on) { chip.classList.remove('pulse'); void chip.offsetWidth; chip.classList.add('pulse'); }
        }
        var sg = svgWrap.querySelector('.dp-snode[data-id="' + n.id + '"] rect');
        if (sg) {
          sg.setAttribute('fill', on ? (bad ? 'rgba(255,107,122,.22)' : 'rgba(67,214,168,.18)') : '#0e1526');
          sg.setAttribute('stroke', on ? (bad ? '#ff6b7a' : '#43d6a8') : '#2b3854');
          sg.setAttribute('stroke-width', on ? '2.4' : '1.6');
        }
      });

      if (hi.length >= 2) animatePacket(posById[hi[0]], posById[hi[hi.length - 1]], bad);
      else {
        svgWrap.querySelector('#dpAnimLinks').innerHTML = '';
        svgWrap.querySelector('#dpPulse').setAttribute('opacity', '0');
      }

      pulseDiagram(hi);

      Array.prototype.forEach.call(prog.children, function (d, i) {
        d.className = i < idx ? 'done' : (i === idx ? 'cur' : '');
      });

      if (bar) {
        if (!st) { bar.textContent = '就绪 · 共 ' + steps.length + ' 步，点「▶ 自动播放」或「下一步 →」开始'; bar.className = 'dbar'; }
        else {
          bar.textContent = '第 ' + (idx + 1) + ' / ' + steps.length + ' 步　' + st.t;
          bar.className = 'dbar' + (bad ? ' bad' : '');
        }
      }
      if (noteEl && st) {
        noteEl.innerHTML = '<b>当前步骤解说：</b>' + st.t;
      }
    }

    function rebuildLog() {
      log.innerHTML = '';
      for (var i = 0; i <= idx; i++) {
        var st = steps[i];
        var d = document.createElement('div');
        if (st.bad) d.className = 'bad';
        d.innerHTML = '<em>' + ('0' + (i + 1)).slice(-2) + '</em>' + st.t;
        log.appendChild(d);
      }
      log.scrollTop = log.scrollHeight;
    }

    function jumpTo(target) {
      idx = Math.max(-1, Math.min(steps.length - 1, target));
      paint();
      rebuildLog();
    }

    function step() {
      if (idx >= steps.length - 1) return false;
      idx++;
      paint();
      var st = steps[idx];
      var d = document.createElement('div');
      if (st.bad) d.className = 'bad';
      d.innerHTML = '<em>' + ('0' + (idx + 1)).slice(-2) + '</em>' + st.t;
      log.appendChild(d);
      log.scrollTop = log.scrollHeight;
      return true;
    }

    function stop() {
      if (timer) { clearInterval(timer); timer = null; }
      if (bPlay) bPlay.textContent = '▶ 自动播放';
    }

    function reset() {
      stop();
      idx = -1;
      log.innerHTML = '';
      paint();
    }

    function play() {
      if (timer) { stop(); return; }
      if (idx >= steps.length - 1) reset();
      if (bPlay) bPlay.textContent = '⏸ 暂停';
      step();
      timer = setInterval(function () { if (!step()) stop(); }, speed);
    }

    var bPrev = document.getElementById('dPrev');
    var bNext = document.getElementById('dNext');
    var bPlay = document.getElementById('dPlay');
    var bReset = document.getElementById('dReset');
    if (bPrev) { bPrev.textContent = '← 上一步'; bPrev.onclick = function () { stop(); jumpTo(idx - 1); }; }
    if (bNext) { bNext.textContent = '下一步 →'; bNext.onclick = function () { stop(); step(); }; }
    if (bPlay) { bPlay.textContent = '▶ 自动播放'; bPlay.onclick = play; }
    if (bReset) { bReset.textContent = '↺ 重置'; bReset.onclick = reset; }

    /* 添加调速按钮 */
    var ctl = box.querySelector('.dctl');
    if (ctl) {
      var bSpd = document.createElement('button');
      bSpd.type = 'button'; bSpd.className = 'btn'; bSpd.textContent = '速度 1×';
      bSpd.onclick = function () {
        if (speed === 1050) { speed = 600; bSpd.textContent = '速度 1.7×'; }
        else if (speed === 600) { speed = 1700; bSpd.textContent = '速度 0.6×'; }
        else { speed = 1050; bSpd.textContent = '速度 1×'; }
        if (timer) { stop(); play(); }
      };
      ctl.appendChild(bSpd);
    }

    reset();
  };
})();
