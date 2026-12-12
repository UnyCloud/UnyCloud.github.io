// c17 保护判定器：教学模型，结构表为假想示例，只演示“高编号优先、第一个命中决定、没命中放行”。
(function () {
  var lab = document.getElementById('prot-lab');
  if (!lab) return;
  lab.hidden = false;

  var masters = {
    'cm4-3': { name: 'CM4（PC3，特权）', pc: 3 },
    'cm4-4': { name: 'CM4（PC4，特权）', pc: 4 },
    'cm0-2': { name: 'CM0+（PC2，特权）', pc: 2 },
    'dma-4': { name: 'P-DMA 通道（继承配置者 PC4，特权）', pc: 4 }
  };
  // 按检查顺序排列：SMPU 高编号在前，PPU 在 SMPU 之后
  var smpu = [
    { id: 'S7', lo: 0x08000000, hi: 0x080007FF, pcs: [0, 1], ops: 'rwx', note: 'SRAM 前 2 KB' },
    { id: 'S6', lo: 0x08010000, hi: 0x08013FFF, pcs: [0, 2], ops: 'rw', note: '假想安全侧工作区' },
    { id: 'S5', lo: 0x08010000, hi: 0x0801FFFF, pcs: [0, 1, 2, 3, 4, 5, 6, 7], ops: 'rw', note: '假想共享缓冲大区' }
  ];
  var ppu = [
    { id: 'P1', lo: 0x40640000, hi: 0x40640FFF, pcs: [0, 3], ops: 'rw', note: 'SCB4 寄存器块（假想划分）' }
  ];
  var opName = { r: '读', w: '写', x: '取指' };

  function hex(v) {
    var s = v.toString(16).toUpperCase();
    while (s.length < 8) s = '0' + s;
    return '0x' + s.slice(0, 4) + '_' + s.slice(4);
  }

  function walk(list, unit, addr, m, op, lines) {
    for (var i = 0; i < list.length; i++) {
      var st = list[i];
      if (addr < st.lo || addr > st.hi) {
        lines.push('  ' + st.id + '：地址不在 ' + hex(st.lo) + '–' + hex(st.hi) + '，跳过');
        continue;
      }
      lines.push('  ' + st.id + '：命中（' + st.note + '）→ 由它决定，不再看更低编号');
      var pcOk = st.pcs.indexOf(m.pc) >= 0;
      var opOk = st.ops.indexOf(op) >= 0;
      if (!pcOk) return { ok: false, why: unit + ' ' + st.id + ' 不允许 PC' + m.pc + '（只允许 PC' + st.pcs.join('/PC') + '）' };
      if (!opOk) return { ok: false, why: unit + ' ' + st.id + ' 不允许' + opName[op] };
      return { ok: true, why: unit + ' ' + st.id + ' 允许' };
    }
    lines.push('  ' + unit + ' 没有任何结构命中 → 默认放行');
    return { ok: true, why: unit + ' 无命中，默认放行' };
  }

  function run() {
    var m = masters[document.getElementById('pl-who').value];
    var addr = parseInt(document.getElementById('pl-addr').value, 16);
    var op = document.getElementById('pl-op').value;
    var out = document.getElementById('pl-out');
    var lines = [m.name + ' ' + opName[op] + ' ' + hex(addr), '第一步 SMPU（从高编号往低编号）：'];
    var r = walk(smpu, 'SMPU', addr, m, op, lines);
    var isPeri = addr >= 0x40000000 && addr < 0x44000000;
    if (r.ok && isPeri) {
      lines.push('第二步 PPU（目标是外设寄存器）：');
      if (op === 'x') {
        r = { ok: false, why: 'PPU 结构没有执行属性：外设地址一律不允许取指' };
        lines.push('  外设区不允许取指');
      } else {
        r = walk(ppu, 'PPU', addr, m, op, lines);
      }
    } else if (!r.ok) {
      lines.push('（SMPU 已拦下，访问到不了 PPU）');
    }
    out.textContent = lines.join('\n') + '\n结论：' + (r.ok ? '放行' : '总线错误，记录到故障结构') + ' —— ' + r.why;
    out.className = r.ok ? 'ok' : 'bad';
  }

  document.getElementById('pl-run').addEventListener('click', run);
})();
