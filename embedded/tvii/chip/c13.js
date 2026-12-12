// c13 课堂实验：P-DMA 描述符字段拼装器。只演示位域怎样组合，结果不可直接写入硬件。
(function () {
  var form = document.getElementById('dma-lab');
  if (!form) return;
  form.hidden = false;
  var out = document.getElementById('dma-out');
  var ids = ['dtype', 'dsize', 'srcw', 'dstw', 'trin', 'trout', 'itype', 'wait', 'chdis', 'xcnt', 'sxi', 'dxi', 'ycnt'];
  function v(id) { var e = document.getElementById(id); return e.type === 'checkbox' ? (e.checked ? 1 : 0) : parseInt(e.value, 10); }
  function hex(n) { return '0x' + ('00000000' + (n >>> 0).toString(16).toUpperCase()).slice(-8); }
  function s12(n) { return n & 0xFFF; }
  function preset(p) {
    var set = function (id, val) { var e = document.getElementById(id); if (e.type === 'checkbox') e.checked = !!val; else e.value = val; };
    var t = {
      spirx: { dtype: 1, dsize: 0, srcw: 1, dstw: 0, trin: 0, trout: 2, itype: 2, wait: 1, chdis: 1, xcnt: 256, sxi: 0, dxi: 1, ycnt: 1 },
      spitx: { dtype: 1, dsize: 0, srcw: 0, dstw: 1, trin: 0, trout: 2, itype: 2, wait: 1, chdis: 1, xcnt: 256, sxi: 1, dxi: 0, ycnt: 1 },
      adc: { dtype: 1, dsize: 1, srcw: 1, dstw: 0, trin: 0, trout: 2, itype: 2, wait: 0, chdis: 0, xcnt: 8, sxi: 0, dxi: 1, ycnt: 1 }
    }[p];
    Object.keys(t).forEach(function (k) { set(k, t[k]); });
    run();
  }
  function run() {
    var dt = v('dtype'), ds = v('dsize'), sw = v('srcw'), dw = v('dstw');
    var x = Math.max(1, Math.min(256, v('xcnt'))), y = Math.max(1, Math.min(256, v('ycnt')));
    var ctl = (v('wait') & 3) | ((v('itype') & 3) << 2) | ((v('trout') & 3) << 4) | ((v('trin') & 3) << 6) |
      (v('chdis') << 24) | (sw << 26) | (dw << 27) | ((ds & 3) << 28) | ((dt & 3) << 30);
    var lines = ['DESCR_CTL    = ' + hex(ctl)];
    var legal = true, msg = [];
    if (ds === 2 && (sw === 0 || dw === 0)) { /* 32 位数据时 0 表示同 DATA_SIZE，合法 */ }
    if (ds === 3) { legal = false; msg.push('DATA_SIZE 只有 0/1/2 三个合法值'); }
    var words = 4;
    if (dt === 0) { lines.push('（单次传输：没有 X/Y 控制字，NEXT_PTR 在偏移 0x0C）'); }
    else {
      var xctl = s12(v('sxi')) | (s12(dt === 3 ? 0 : v('dxi')) << 12) | ((x - 1) << 24);
      lines.push('DESCR_X_CTL  = ' + hex(xctl) + '   （X_COUNT 字段 = ' + (x - 1) + '）');
      words = 5;
      if (dt === 2) {
        var yctl = ((y - 1) << 24);
        lines.push('DESCR_Y_CTL  = ' + hex(yctl) + '   （Y_COUNT 字段 = ' + (y - 1) + '，Y 增量此处为 0，按需填写）');
        words = 6;
      }
      if (dt === 3 && v('dxi') !== 0) msg.push('CRC 描述符的 DST_X_INCR 必须为 0，已按 0 计算');
    }
    var n = dt === 0 ? 1 : (dt === 2 ? x * y : x);
    lines.push('描述符长度 = ' + words + ' 个 32 位字，NEXT_PTR 偏移 = 0x' + ((words - 1) * 4).toString(16).toUpperCase());
    lines.push('单次传输总数 = ' + n + '，每次元素 ' + [8, 16, 32][ds] + ' 位');
    var perTrig = ['1 次单传输', '1 个 X 循环（' + (dt === 0 ? 1 : x) + ' 次）', '整个描述符（' + n + ' 次）', '整条描述符链'][v('trin')];
    lines.push('每个输入触发执行：' + perTrig);
    if (v('wait') === 3) msg.push('WAIT_FOR_DEACT = 3 表示无限等待，触发不撤销时控制器会卡死');
    if (v('wait') !== 0 && document.getElementById('wait').dataset.pulse === '1') msg.push('脉冲触发应把 WAIT_FOR_DEACT 设为 0');
    if (v('itype') === 3) msg.push('INTR_TYPE = 3 要求本描述符 NEXT_PTR 为 0');
    if (!legal) lines.push('<span class="bad">非法组合</span>');
    msg.forEach(function (m) { lines.push('<span class="bad">注意：' + m + '</span>'); });
    out.innerHTML = lines.join('\n');
  }
  ids.forEach(function (id) { document.getElementById(id).addEventListener('input', run); document.getElementById(id).addEventListener('change', run); });
  Array.prototype.forEach.call(form.querySelectorAll('[data-preset]'), function (b) {
    b.addEventListener('click', function () { preset(b.getAttribute('data-preset')); });
  });
  run();
})();
