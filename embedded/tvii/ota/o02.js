/* o02 交互实验室：流式三级解包切片机 & BSC 回绕沙盒 */
(function () {
  'use strict';

  var stripEl = document.getElementById('o2-strip');
  if (!stripEl) return;

  function el(tag, cls, txt) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt != null) e.textContent = txt;
    return e;
  }
  function hex2(v) { return '0x' + ((v & 0xff) < 16 ? '0' : '') + (v & 0xff).toString(16).toUpperCase(); }

  /* 浓缩版三层升级包（总长 240 B） */
  var SEGMENTS = [
    { id: 'l1h', cls: 'l1', name: 'L1 头+总长', len: 16, kind: 'L1_HDR' },
    { id: 'l2h', cls: 'l2', name: 'L2 目录(2项)', len: 24, kind: 'L2_HDR' },
    { id: 'l3a', cls: 'l3h', name: 'L3#0 主控头', len: 20, kind: 'L3_HDR', target: '主控 MCU' },
    { id: 'd0', cls: 'data', name: '主控段0 数据', len: 54, kind: 'DATA', target: '主控 MCU', addr: '0x1003_0000' },
    { id: 'p0', cls: 'pad', name: '0xFF 填充', len: 10, kind: 'PAD' },
    { id: 'l3b', cls: 'l3h', name: 'L3#1 从节点头', len: 20, kind: 'L3_HDR', target: '从节点 1~4 (扇出)' },
    { id: 'd1', cls: 'data', name: '从节点段0 数据', len: 74, kind: 'DATA', target: '从节点 1~4 (扇出)', addr: '0x0000_8000' },
    { id: 'p1', cls: 'pad', name: '0xFF 填充', len: 6, kind: 'PAD' },
    { id: 'l1t', cls: 'chk', name: 'L1 校验尾', len: 16, kind: 'L1_TAIL' }
  ];
  var TOTAL = 0;
  SEGMENTS.forEach(function (s) { s.start = TOTAL; TOTAL += s.len; s.end = TOTAL; });

  var mode = 'norm'; /* norm | evil | wrap */
  var chunkSize = 80;
  var pos = 0, bsc = 0, lastCommitted = -1, blockCnt = 0;
  var headerBuf = 0, headerName = '空', poisonedPad = false, failed = false, finished = false;
  var logs = [];

  var kvBox = document.getElementById('o2-kv');
  var noteBox = document.getElementById('o2-note');
  var logBox = document.getElementById('o2-log');
  var posEl = document.getElementById('o2-pos');

  function addLog(cls, txt) {
    logs.push({ cls: cls, txt: txt });
    if (logs.length > 26) logs.shift();
  }

  function reset(newMode) {
    if (newMode) mode = newMode;
    chunkSize = mode === 'evil' ? 26 : 80;
    pos = 0; blockCnt = 0;
    bsc = mode === 'wrap' ? 0xFD : 0x00;
    lastCommitted = -1;
    headerBuf = 0; headerName = '空';
    poisonedPad = false; failed = false; finished = false;
    logs = [];
    addLog('l-dim', '[RESET] 模式=' + (mode === 'evil' ? '魔鬼小块 26B' : (mode === 'wrap' ? 'BSC 从 0xFE 起演练回绕' : '常规 80B/块')) + '，总包长 ' + TOTAL + ' B');

    document.getElementById('o2-m-norm').classList.toggle('active', mode === 'norm');
    document.getElementById('o2-m-evil').classList.toggle('active', mode === 'evil');
    document.getElementById('o2-m-wrap').classList.toggle('active', mode === 'wrap');
    render('准备就绪', '', '点击「送入下一块 $36 ▶」，看流式解包器如何一边推进字节偏移，一边剥开 L1/L2/L3 并将有效数据零拷贝送给节点！');
  }

  function render(pill, kind, note, activeIds) {
    activeIds = activeIds || {};
    stripEl.textContent = '';
    SEGMENTS.forEach(function (s) {
      var done = pos >= s.end;
      var cur = !!activeIds[s.id] || (pos > s.start && pos < s.end);
      var d = el('div', 'b-seg ' + s.cls + (done ? ' done' : '') + (cur ? ' cur' : ''), s.name + ' (' + s.len + 'B)');
      stripEl.appendChild(d);
    });

    posEl.textContent = '已消费 ' + pos + ' / ' + TOTAL + ' B';
    kvBox.textContent = '';
    [
      ['当前块 BSC', lastCommitted < 0 ? '未开始 (期望 ' + hex2(bsc + 1) + ')' : hex2(lastCommitted) + ' → 下块 ' + hex2(lastCommitted + 1), mode === 'wrap' && lastCommitted === 0 ? 'ok' : 'chg'],
      ['半截头缓存 headerBuf', headerBuf > 0 ? headerName + ' 暂存 ' + headerBuf + ' B' : '0 B（干净）', headerBuf > 0 ? 'chg' : ''],
      ['解包状态', failed ? 'PARSE_ERROR (NRC 0x31)' : (finished ? 'COMPLETE (可发 $37)' : 'STREAMING'), failed ? 'bad' : (finished ? 'ok' : '')],
      ['0xFF 填充校验', poisonedPad ? '已注入非法字节 0x00!' : '正常（全 0xFF 过滤）', poisonedPad ? 'bad' : '']
    ].forEach(function (it) {
      var d = el('div', 'ota-kv ' + it[2]);
      d.appendChild(el('span', null, it[0]));
      d.appendChild(el('strong', null, it[1]));
      kvBox.appendChild(d);
    });

    noteBox.textContent = '';
    noteBox.appendChild(el('span', 'pill ' + kind, pill));
    noteBox.appendChild(document.createTextNode(note));

    logBox.textContent = '';
    logs.forEach(function (l) { logBox.appendChild(el('div', l.cls, l.txt)); });
    logBox.scrollTop = logBox.scrollHeight;
  }

  document.getElementById('o2-feed').addEventListener('click', function () {
    if (failed) {
      render('已中止', 'err', '之前遇到解析错误已中止，请点「⟲ 重新开始」复位！');
      return;
    }
    if (finished) {
      render('已收齐', 'ok', '整包 240 B 已全部消费且 L1 校验尾通过，返回 COMPLETE！现在可以发 $37 了。');
      return;
    }

    var nextBsc = (bsc + 1) & 0xff;
    var startPos = pos;
    var endPos = Math.min(TOTAL, pos + chunkSize);
    var take = endPos - startPos;
    blockCnt++;

    var wrapped = (bsc === 0xff && nextBsc === 0x00);
    addLog('l-tx', '[TX] 块 #' + blockCnt + ' | $36 ' + hex2(nextBsc) + (wrapped ? ' ★BSC回绕 0xFF→0x00!★' : '') + ' | 字节 [' + startPos + '..' + endPos + ') 共 ' + take + ' B');

    var activeIds = {};
    var events = [];
    var padError = false;

    SEGMENTS.forEach(function (s) {
      var ovStart = Math.max(startPos, s.start);
      var ovEnd = Math.min(endPos, s.end);
      if (ovStart >= ovEnd) return;
      activeIds[s.id] = true;
      var n = ovEnd - ovStart;
      var segDone = ovEnd === s.end;

      if (s.kind === 'L1_HDR' || s.kind === 'L2_HDR' || s.kind === 'L3_HDR') {
        if (!segDone) {
          headerBuf = ovEnd - s.start;
          headerName = s.name;
          events.push('半截包头! ' + s.name + ' 只到 ' + headerBuf + '/' + s.len + ' B → 暂存 headerBuf，返 NEED_MORE_DATA');
          addLog('l-warn', '  ↳ [STAGING] ' + s.name + ' 截断，暂存 ' + headerBuf + '/' + s.len + ' B 等下一块');
        } else {
          headerBuf = 0; headerName = '空';
          if (s.kind === 'L3_HDR') {
            events.push('凑齐 ' + s.name + ' → 产出 START(' + s.target + ')');
            addLog('l-rx', '  ↳ [OUTPUT] START → 目标: ' + s.target);
          } else {
            events.push('解析完 ' + s.name);
            addLog('l-dim', '  ↳ [HDR] 完成 ' + s.name);
          }
        }
      } else if (s.kind === 'DATA') {
        events.push('零拷贝产出 DATA(' + s.target + ', ' + n + ' B)');
        addLog('l-rx', '  ↳ [OUTPUT] DATA → ' + s.target + ' 写入 ' + n + ' B（不拷贝，直接切片）');
      } else if (s.kind === 'PAD') {
        if (poisonedPad) {
          padError = true;
          addLog('l-err', '  ↳ [ERR] 校验填充区发现非 0xFF 字节（0x00）！当场判 PARSE_ERROR → NRC 0x31！');
        } else {
          events.push('核对并丢弃 ' + n + ' B 的 0xFF 填充' + (segDone ? ' → 产出 END' : ''));
          addLog('l-dim', '  ↳ [PAD] 校验 ' + n + ' B 全为 0xFF 后丢弃（绝不写 Flash）');
          if (segDone) addLog('l-rx', '  ↳ [OUTPUT] END（当前子包闭合）');
        }
      } else if (s.kind === 'L1_TAIL') {
        if (!segDone) {
          headerBuf = ovEnd - s.start; headerName = s.name;
          events.push('L1 校验尾半截，暂存 ' + headerBuf + '/' + s.len + ' B');
          addLog('l-warn', '  ↳ [STAGING] L1 校验尾只到 ' + headerBuf + '/' + s.len + ' B');
        } else {
          headerBuf = 0; headerName = '空';
          finished = true;
          events.push('L1 校验尾验证通过 → 返 COMPLETE！');
          addLog('l-rx', '  ↳ [COMPLETE] 整包 240 B 解析闭合，L1 校验通过！');
        }
      }
    });

    if (padError) {
      failed = true;
      render('NRC 0x31 拦截！', 'err', '你注入的篡改字节被抓住了！解包器校验 0xFF 填充区发现非 0xFF，立刻拒绝提交（未推进 BSC），上报 NRC 0x31 并转 ABORTING！', activeIds);
      return;
    }

    pos = endPos;
    bsc = nextBsc;
    lastCommitted = nextBsc;
    addLog('l-rx', '[RX] 76 ' + hex2(nextBsc) + ' (Commit 成功，下块期望 ' + hex2(nextBsc + 1) + ')');

    var pill = finished ? '整包 COMPLETE!' : (wrapped ? '★ BSC 0x00 回绕成功!' : (headerBuf > 0 ? '半截头已暂存' : '本块处理完成'));
    var kind = finished || wrapped ? 'ok' : '';
    render(pill, kind, '本块动作：' + events.join(' ； ') + '。', activeIds);
  });

  document.getElementById('o2-dup').addEventListener('click', function () {
    if (lastCommitted < 0 || failed) {
      render('无可重传块', 'err', '请先正常送入至少 1 块 $36 再点重传！');
      return;
    }
    addLog('l-tx', '[TX] $36 ' + hex2(lastCommitted) + ' (模拟网络丢包后的重复重传)');
    addLog('l-rx', '[RX] 76 ' + hex2(lastCommitted) + ' (TransferGuard 命中缓存！未调解包器、未重复写 Flash)');
    render('重传幂等命中！', 'ok', 'TransferGuard 发现收到的 BSC=' + hex2(lastCommitted) + ' 正好等于刚提交的上一块，直接回复缓存的 76 ' + hex2(lastCommitted) + '，偏移 pos 停在 ' + pos + ' B 纹丝不动！');
  });

  document.getElementById('o2-badpad').addEventListener('click', function () {
    poisonedPad = !poisonedPad;
    addLog('l-warn', poisonedPad ? '[FAULT] 已在 0xFF 填充区暗埋 1 字节 0x00，下一块扫到填充区即爆 NRC 0x31！' : '[FAULT] 已取消填充区篡改注入');
    render(poisonedPad ? '已埋雷：篡改填充' : '已取消埋雷', poisonedPad ? 'err' : '', poisonedPad ? '现在继续点「送入下一块 $36 ▶」，看解包器踩到 0xFF 填充区时怎么当场拦截！' : '填充区恢复正常。');
  });

  document.getElementById('o2-m-norm').addEventListener('click', function () { reset('norm'); });
  document.getElementById('o2-m-evil').addEventListener('click', function () { reset('evil'); });
  document.getElementById('o2-m-wrap').addEventListener('click', function () { reset('wrap'); });
  document.getElementById('o2-reset').addEventListener('click', function () { reset(); });

  reset('norm');
})();
