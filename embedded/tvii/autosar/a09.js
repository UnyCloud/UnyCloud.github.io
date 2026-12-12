/* a09 中断优先级编码检查与临界区选择：纸面工具，规则见正文（SWS OS R22-11、D3 §12、Armv6-M/Armv7-M）。无依赖。 */
(function () {
  'use strict';
  function $(id) { return document.getElementById(id); }
  // 假想初始表，故意含三处问题：CM0+ 用了 IRQ1；同一线两个级别；一类中断低于二类
  var ROWS = [
    ['心跳捕获', 'CM4', '1', 1, 1],
    ['OS 计数器', 'CM4', '2', 2, 2],
    ['CAN0 通道 0', 'CM4', '2', 3, 3],
    ['SCB4 SPI', 'CM4', '2', 4, 4],
    ['GPIO 端口 2', 'CM4', '2', 5, 5],
    ['IPC 回执', 'CM4', '2', 6, 5],
    ['CM0+ 监控定时', 'CM0+', '2', 2, 1],
    ['CM0+ 快速采样', 'CM0+', '1', 3, 3]
  ];
  var CORES = ['CM4', 'CM0+'], CATS = ['1', '2'];
  function sel(id, opts, v, label) {
    var s = document.createElement('select'); s.id = id; s.setAttribute('aria-label', label);
    opts.forEach(function (o) { var e = document.createElement('option'); e.value = String(o); e.textContent = String(o); if (String(o) === String(v)) e.selected = true; s.appendChild(e); });
    return s;
  }
  function build() {
    var tb = document.querySelector('#pr-table tbody'); if (!tb) return; tb.innerHTML = '';
    ROWS.forEach(function (r, i) {
      var tr = document.createElement('tr'); var th = document.createElement('th'); th.scope = 'row'; th.textContent = r[0]; tr.appendChild(th);
      [[CORES, r[1], '核'], [CATS, r[2], '类别'], [[0, 1, 2, 3, 4, 5, 6, 7], r[3], '逻辑级'], [[0, 1, 2, 3, 4, 5, 6, 7], r[4], 'CPU 中断线']].forEach(function (c, k) {
        var td = document.createElement('td'); td.appendChild(sel('pr-' + i + '-' + k, c[0], c[1], r[0] + ' ' + c[2])); tr.appendChild(td);
      });
      tb.appendChild(tr);
    });
  }
  function hx(v) { return '0x' + ('0' + v.toString(16).toUpperCase()).slice(-2); }
  function check() {
    var out = [], bad = 0;
    var rows = ROWS.map(function (r, i) {
      return { n: r[0], core: $('pr-' + i + '-0').value, cat: $('pr-' + i + '-1').value, lv: +$('pr-' + i + '-2').value, irq: +$('pr-' + i + '-3').value };
    });
    ['CM4', 'CM0+'].forEach(function (core) {
      var rs = rows.filter(function (r) { return r.core === core; }); if (!rs.length) return;
      var bits = core === 'CM4' ? 3 : 2, shift = 8 - bits, maxLv = (1 << bits) - 1;
      out.push('【' + core + '】NVIC 实现 [7:' + shift + ']，可用逻辑级 0–' + maxLv);
      var lines = {};
      rs.forEach(function (r) {
        var hw = r.lv;
        if (r.lv > maxLv) { hw = maxLv; out.push('<span class="bad">✗ ' + r.n + '：逻辑级 ' + r.lv + ' 超出 ' + core + ' 的范围；若按 CM4 的编码写入会被截位，须按 4 级重新规划</span>'); bad++; }
        var byte = hw << shift;
        out.push('  ' + r.n + '：类别 ' + r.cat + '，IRQ' + r.irq + '，IPR 字节 ' + hx(byte));
        if (core === 'CM0+' && r.irq < 2) { out.push('<span class="bad">✗ ' + r.n + '：CM0+ 的 IRQ0、IRQ1 留给系统调用，应用不可用（D1 表 19 脚注）</span>'); bad++; }
        if (lines[r.irq] !== undefined && lines[r.irq] !== hw) { out.push('<span class="bad">✗ IRQ' + r.irq + '：同一根 CPU 中断线上出现不同逻辑级；NVIC 按线设置优先级，实际只能有一个</span>'); bad++; }
        lines[r.irq] = hw;
      });
      var c1 = rs.filter(function (r) { return r.cat === '1'; }), c2 = rs.filter(function (r) { return r.cat === '2'; });
      if (c1.length && c2.length) {
        var worst1 = Math.max.apply(null, c1.map(function (r) { return Math.min(r.lv, maxLv); }));
        var best2 = Math.min.apply(null, c2.map(function (r) { return Math.min(r.lv, maxLv); }));
        if (worst1 >= best2) { out.push('<span class="bad">✗ 有一类中断的优先级不高于某个二类中断：无法用单一阈值“只挡二类”（常见 OS 约束，待核实）</span>'); bad++; }
      }
      if (c2.length) {
        var top2 = Math.min.apply(null, c2.map(function (r) { return Math.min(r.lv, maxLv); }));
        if (core === 'CM4') out.push('  SuspendOSInterrupts 可写 BASEPRI = ' + hx(top2 << shift) + '（挡住级 ' + top2 + '–' + maxLv + '）');
        else out.push('  CM0+ 无 BASEPRI：只挡二类须逐个清 NVIC 使能，或退化为 PRIMASK（连一类一起挡）');
      }
    });
    out.unshift(bad ? '发现 ' + bad + ' 处问题。' : '<span class="ok">未发现问题。</span>');
    $('pr-out').innerHTML = out.join('\n');
  }
  function choose() {
    var t = $('cs-task').checked, i2 = $('cs-isr2').checked, i1 = $('cs-isr1').checked, oc = $('cs-other').checked, svc = $('cs-svc').checked;
    var o = [];
    if (!t && !i2 && !i1 && !oc) { $('cs-out').textContent = '至少选择一个访问者。'; return; }
    if (oc) {
      o.push('有另一颗核的访问者：中断屏蔽和资源都只作用于本核（SWS_Os_00590–00594、00662），必须用自旋锁 → SchM 机制 OS_SPINLOCK');
      if (i1) o.push('<span class="bad">✗ 一类中断里调用自旋锁行为未定义（第 107 页）：改为一类中断只写单向缓冲，或改成二类中断</span>');
      if (t && i2) o.push('同核还有任务与二类中断竞争：配置 OsSpinlockLockMethod = LOCK_CAT2_INTERRUPTS，避免持锁任务被同核二类中断抢占造成干扰死锁');
      o.push('在 CYT2BL 上，跨核锁通常要借助 IPC 通道实现（待核实）；先确认 OS 是否同时管理两颗核');
    } else if (i1) {
      o.push('有一类中断访问：SuspendOSInterrupts 挡不住一类中断 → 用 SuspendAllInterrupts / ResumeAllInterrupts → SchM 机制 ALL_INTERRUPT_BLOCKING');
      o.push('更好的做法：让一类中断只做单向写入（单生产者单消费者环形缓冲 + 内存屏障），消除共享写');
    } else if (i2) {
      o.push('访问者为任务与二类中断：可用资源（在 OsIsrResourceRef 中声明该中断）→ OS_RESOURCE；或短区段用 SuspendOSInterrupts → OS_INTERRUPT_BLOCKING');
      o.push('资源的好处是只屏蔽到天花板级，更高优先级中断不受影响；前提是所有使用者都在配置里声明');
    } else {
      o.push('只有同核任务之间竞争：用资源（OS_RESOURCE），或者若所有使用者是同一个任务，可证明后设为 NONE');
    }
    if (svc) o.push('<span class="bad">△ 区段内需要调用 OS 服务：中断屏蔽区段内不允许（E_OS_DISABLEDINT）；资源和自旋锁区段内允许部分服务，按 SWS 表 7.3 与 OS 手册核对</span>');
    $('cs-out').innerHTML = o.join('\n');
  }
  function init() {
    if (!$('os-lab')) return;
    build();
    $('pr-run').addEventListener('click', check);
    $('pr-reset').addEventListener('click', function () { build(); $('pr-out').textContent = '已恢复初始表。'; });
    $('cs-run').addEventListener('click', choose);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
