// c16 交互实验：按 Datasheet 表 6、7 与表 43 计算受影响扇区和擦除时间。纯纸面推演。
(function () {
  var btn = document.getElementById('sl-run');
  if (!btn) return;
  var out = document.getElementById('sl-out');
  // 区域：基址、扇区大小、扇区数、擦除典型/最大（ms）
  var R = {
    cl: { base: 0x10000000, size: 0x8000, n: 126, typ: 45, max: 90, name: 'Code 32 KB 扇区' },
    cs: { base: 0x103F0000, size: 0x2000, n: 16, typ: 15, max: 30, name: 'Code 8 KB 扇区' },
    wl: { base: 0x14000000, size: 0x800, n: 48, typ: 80, max: 160, name: 'Work 2 KB 扇区' },
    ws: { base: 0x14018000, size: 0x80, n: 256, typ: 5, max: 15, name: 'Work 128 B 扇区' }
  };
  function hex(x) { var h = (x >>> 0).toString(16).toUpperCase().padStart(8, '0'); return '0x' + h.slice(0, 4) + '_' + h.slice(4); }
  function parse(id) { var v = document.getElementById(id).value.trim().replace(/^0x/i, '').replace(/_/g, ''); return /^[0-9a-f]+$/i.test(v) ? parseInt(v, 16) : NaN; }
  btn.addEventListener('click', function () {
    var r = R[document.getElementById('sl-region').value];
    var off = parse('sl-off'), len = parse('sl-len');
    if (isNaN(off) || isNaN(len) || len <= 0) { out.innerHTML = '<span class="bad">请输入十六进制偏移和大于 0 的长度。</span>'; return; }
    var total = r.size * r.n;
    if (off + len > total) { out.innerHTML = '<span class="bad">超出该区域范围（共 0x' + total.toString(16).toUpperCase() + ' 字节）。</span>'; return; }
    var first = Math.floor(off / r.size), last = Math.floor((off + len - 1) / r.size), cnt = last - first + 1;
    var lines = [r.name + '：受影响扇区 #' + first + (cnt > 1 ? ' – #' + last : '') + '，共 ' + cnt + ' 个'];
    lines.push('内容范围  ' + hex(r.base + off) + ' – ' + hex(r.base + off + len - 1));
    lines.push('擦除范围  ' + hex(r.base + first * r.size) + ' – ' + hex(r.base + (last + 1) * r.size - 1));
    var extra = cnt * r.size - len;
    lines.push('被连带擦除的其他字节：' + extra + (extra > 0 ? '  <span class="bad">← 这些内容需另行保存或避开</span>' : '  <span class="ok">刚好对齐</span>'));
    lines.push('擦除时间：典型 ' + cnt * r.typ + ' ms，最大 ' + cnt * r.max + ' ms（含内部预编程，不含系统开销）');
    out.innerHTML = lines.join('\n');
  });
})();
