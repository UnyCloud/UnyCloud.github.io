/* a01 启动阶段排序检查器：只做纸面推演，不访问硬件。约束依据 R22-11 EcuM 表 7.1/7.2/7.3、BswM 与 OS 规范。 */
(() => {
  const root = document.getElementById('order-lab');
  if (!root) return;
  const list = document.getElementById('ol-list');
  const out = document.getElementById('ol-out');

  const steps = {
    A: '启动代码：建立栈、初始化 C 变量',
    B: 'EcuM_Init → Init Block 0（Det、Dem 预初始化）',
    C: 'EcuM_DeterminePbConfiguration + 配置一致性检查',
    D: 'Init Block I：Mcu_Init、Mcu_InitClock、等 PLL 锁定、Mcu_DistributePllClock',
    E: 'Init Block I：Port_Init',
    F: 'StartOS（EcuM_Init 不再返回）',
    G: '自启动任务：EcuM_StartupTwo → SchM_Start',
    H: 'BswM_Init',
    I: 'SchM_Init（初始化 BSW 临界区所需的信号量）',
    J: 'SchM_StartTiming（开始周期事件）',
    K: 'BswM 动作：EcuM_AL_DriverInitBswM_<x>（Spi、Can、CanTrcv…）',
    L: 'BswM 动作：启动 RTE（Rte_Start）',
    M: 'CANB 收发器切到正常、请求完全通信，第一帧可以发送'
  };
  const reference = 'ABCDEFGHIJKLM'.split('');
  // [先, 后, 级别, 理由]
  const rules = [
    ['A', 'B', 'bad', 'EcuM 假定调用 EcuM_Init 前栈和 C 变量已就绪（EcuM §7.3.1）。'],
    ['B', 'C', 'bad', '表 7.1：Init Block 0 先于读取后构建配置；Det 应最先初始化以便其他模块上报错误（表 7.3）。'],
    ['C', 'D', 'bad', '表 7.1：一致性检查在 Init Block I 之前；Block I 的模块可能使用后构建配置。'],
    ['D', 'E', 'warn', '表 7.3 推荐 Mcu 在 Port 之前；Port 本身不依赖 PLL，但顺序颠倒时要确认引脚切换期间外设时钟的状态。'],
    ['D', 'F', 'bad', 'StartPreOS 要初始化启动 OS 所需的全部模块（SWS_EcuM_02603），OS 计数器的时基依赖时钟。'],
    ['E', 'F', 'bad', '表 7.1/7.3：Port 属于 Init Block I，在 StartOS 之前。'],
    ['F', 'G', 'bad', 'EcuM_StartupTwo 必须在 StartOS 之后、由自启动或被显式启动的任务调用（SWS_EcuM_02806）。'],
    ['G', 'H', 'bad', '表 7.2：SchM_Start 先于 BswM_Init。'],
    ['H', 'I', 'bad', '表 7.2：BswM_Init 先于 SchM_Init。'],
    ['I', 'J', 'bad', '表 7.2：SchM_Init 先于 SchM_StartTiming。'],
    ['H', 'K', 'bad', '其余 BSW 由 BswM 调用 EcuM_AL_DriverInitBswM_<x> 初始化（EcuM §7.3.6），BswM 必须先初始化。'],
    ['D', 'K', 'bad', 'Spi、Can 需要外设时钟；时钟在 Init Block I 中建立。'],
    ['E', 'K', 'bad', 'SCB4、CAN1_0 的引脚复用要先由 Port 建立。'],
    ['H', 'L', 'bad', 'RTE 由每个分区的 BswM 启动（EcuM §7.9.5 与 BswM 动作 BswMRteStart）。'],
    ['K', 'M', 'bad', 'CanTrcv、Can、CanIf 未初始化，不能切换收发器模式或发送。'],
    ['J', 'M', 'bad', '通信相关的周期函数要在调度时序启动后才会运行，模式请求才能完成。'],
    ['L', 'M', 'warn', '若发送请求来自应用 SWC，RTE 必须已启动；若由 BSW 内部发出则不受此限。']
  ];

  let order = [];
  function shuffled() {
    // 固定的“打乱”顺序，便于课堂上大家看到同一题目
    return 'AEBDCFHGJIKML'.split('');
  }
  function render(focusKey, focusDir) {
    list.textContent = '';
    order.forEach((k, i) => {
      const li = document.createElement('li');
      li.className = 'lab-row';
      const no = document.createElement('span');
      no.textContent = String(i + 1).padStart(2, '0') + ' ';
      const txt = document.createElement('span');
      txt.textContent = steps[k];
      txt.style.flex = '1 1 18em';
      const up = document.createElement('button');
      up.type = 'button'; up.textContent = '↑'; up.disabled = i === 0;
      up.setAttribute('aria-label', '上移：' + steps[k]);
      up.dataset.k = k; up.dataset.dir = 'up';
      const dn = document.createElement('button');
      dn.type = 'button'; dn.textContent = '↓'; dn.disabled = i === order.length - 1;
      dn.setAttribute('aria-label', '下移：' + steps[k]);
      dn.dataset.k = k; dn.dataset.dir = 'down';
      li.append(no, txt, up, dn);
      list.appendChild(li);
    });
    if (focusKey) {
      const btn = list.querySelector(`button[data-k="${focusKey}"][data-dir="${focusDir}"]`);
      const alt = list.querySelector(`button[data-k="${focusKey}"]:not([disabled])`);
      (btn && !btn.disabled ? btn : alt)?.focus();
    }
  }
  function move(k, dir) {
    const i = order.indexOf(k);
    const j = dir === 'up' ? i - 1 : i + 1;
    if (j < 0 || j >= order.length) return;
    [order[i], order[j]] = [order[j], order[i]];
    render(k, dir);
  }
  function check() {
    const pos = Object.fromEntries(order.map((k, i) => [k, i]));
    const lines = [];
    let bad = 0, warn = 0;
    for (const [a, b, lvl, why] of rules) {
      if (pos[a] > pos[b]) {
        if (lvl === 'bad') bad++; else warn++;
        lines.push({ cls: lvl === 'bad' ? 'bad' : '', text: `${lvl === 'bad' ? '✗ 错误' : '△ 提醒'}：第 ${pos[b] + 1} 步「${steps[b]}」排在第 ${pos[a] + 1} 步「${steps[a]}」之前。${why}` });
      }
    }
    out.textContent = '';
    const head = document.createElement('div');
    if (!bad && !warn) { head.className = 'ok'; head.textContent = '✓ 全部约束满足。这与规范推荐的顺序一致（假想系统）。'; }
    else if (!bad) { head.className = 'ok'; head.textContent = `✓ 没有违反规范要求；有 ${warn} 条推荐顺序提醒。`; }
    else { head.className = 'bad'; head.textContent = `发现 ${bad} 处违反规范或硬件前提，${warn} 条提醒。`; }
    out.appendChild(head);
    for (const l of lines) {
      const d = document.createElement('div');
      if (l.cls) d.className = l.cls;
      d.textContent = l.text;
      out.appendChild(d);
    }
  }
  list.addEventListener('click', e => {
    const b = e.target.closest('button[data-k]');
    if (b) move(b.dataset.k, b.dataset.dir);
  });
  document.getElementById('ol-check').addEventListener('click', check);
  document.getElementById('ol-reset').addEventListener('click', () => { order = shuffled(); render(); out.textContent = '已恢复到打乱的初始顺序。'; });
  document.getElementById('ol-ref').addEventListener('click', () => { order = reference.slice(); render(); check(); });
  order = shuffled();
  render();
})();
