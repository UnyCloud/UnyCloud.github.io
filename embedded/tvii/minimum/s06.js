/* s06 启动与休眠唤醒：三个逐步演示。原生 JS，无依赖。
   所有地址、数值、名称均为教学用假想值；伪代码不可直接执行。 */
(function () {
  'use strict';
  var RM = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }

  /* ---------- 芯片框图（两个执行器共用） ---------- */
  var BLOCKS = [
    ['pwr', 8, 8, 120, 34, 'Active 稳压器'], ['dsreg', 136, 8, 132, 34, 'DeepSleep 稳压器'], ['sbc', 392, 8, 120, 34, 'SBC（片外）'],
    ['imo', 8, 54, 92, 34, 'IMO 8 MHz'], ['eco', 106, 54, 92, 34, 'ECO 16 MHz'], ['pll', 204, 54, 92, 34, 'PLL'], ['ilo', 302, 54, 92, 34, 'ILO0 32 kHz'], ['hf', 400, 54, 112, 34, 'CLK_HF0'],
    ['rom', 8, 104, 92, 44, 'ROM 引导'], ['cm0', 106, 104, 120, 44, 'CM0+'], ['cm4', 232, 104, 120, 44, 'CM4F'], ['wic', 358, 104, 154, 44, 'WIC 唤醒控制'],
    ['flash', 8, 160, 120, 40, 'Flash'], ['sram', 134, 160, 120, 40, 'SRAM'], ['nvic', 260, 160, 120, 40, 'NVIC'], ['ostick', 386, 160, 126, 40, 'OS 时基'],
    ['gpio', 8, 212, 120, 40, 'GPIO P2.1/P14.1'], ['mcwdt', 134, 212, 90, 40, 'MCWDT'], ['wdt', 230, 212, 70, 40, 'WDT'], ['can', 306, 212, 96, 40, 'CAN FD'], ['scb', 408, 212, 104, 40, 'SCB SPI/UART']
  ];
  function buildChip(host) {
    var ns = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 520 260'); svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', '芯片简化框图：稳压器、时钟源、CPU、存储、中断与外设，按当前步骤着色');
    var map = {};
    BLOCKS.forEach(function (b) {
      var g = document.createElementNS(ns, 'g'); g.setAttribute('class', 'blk off');
      var r = document.createElementNS(ns, 'rect'); r.setAttribute('x', b[1]); r.setAttribute('y', b[2]); r.setAttribute('width', b[3]); r.setAttribute('height', b[4]); r.setAttribute('rx', 6);
      var t = document.createElementNS(ns, 'text'); t.setAttribute('x', b[1] + b[3] / 2); t.setAttribute('y', b[2] + b[4] / 2 + 4); t.setAttribute('text-anchor', 'middle'); t.textContent = b[5];
      g.appendChild(r); g.appendChild(t); svg.appendChild(g); map[b[0]] = g;
    });
    host.appendChild(svg);
    var leg = el('div', 'st-legend');
    [['l-run', '正在执行'], ['l-on', '工作中'], ['l-keep', '断钟但保持内容'], ['l-off', '关闭/未用'], ['l-evt', '事件发生']].forEach(function (p) {
      var s = el('span'); s.appendChild(el('i', p[0])); s.appendChild(document.createTextNode(p[1])); leg.appendChild(s);
    });
    host.appendChild(leg);
    return map;
  }

  /* ---------- 通用逐步执行器 ---------- */
  function Stepper(root, opt) {
    this.root = root; this.opt = opt; this.i = 0; this.timer = null;
    var self = this;
    this.btnPrev = root.querySelector('[data-act=prev]'); this.btnNext = root.querySelector('[data-act=next]');
    this.btnPlay = root.querySelector('[data-act=play]'); this.btnReset = root.querySelector('[data-act=reset]');
    this.pos = root.querySelector('.st-pos');
    this.codeBox = root.querySelector('.st-code'); this.chip = buildChip(root.querySelector('.st-chip'));
    this.regBox = root.querySelector('.st-regs'); this.note = root.querySelector('.st-note'); this.tl = root.querySelector('.st-tl');
    this.btnPrev.addEventListener('click', function () { self.stop(); self.go(self.i - 1); });
    this.btnNext.addEventListener('click', function () { self.stop(); self.go(self.i + 1); });
    this.btnReset.addEventListener('click', function () { self.stop(); self.go(0); });
    this.btnPlay.addEventListener('click', function () { self.timer ? self.stop() : self.play(); });
    root.addEventListener('keydown', function (e) {
      if (e.target.tagName === 'SELECT') return;
      if (e.key === 'ArrowRight') { self.stop(); self.go(self.i + 1); e.preventDefault(); }
      else if (e.key === 'ArrowLeft') { self.stop(); self.go(self.i - 1); e.preventDefault(); }
    });
    this.load(opt.build());
  }
  Stepper.prototype.load = function (data) {
    this.data = data; this.lines = [];
    this.codeBox.textContent = '';
    var self = this;
    data.code.forEach(function (ln, k) {
      var cls = 'ln' + (/^\s*;/.test(ln) ? (/=====|-----/.test(ln) ? ' hd' : ' cmt') : '');
      var s = el('span', cls, (k < 10 ? ' ' : '') + k + '  ' + ln); self.codeBox.appendChild(s); self.lines.push(s);
    });
    this.tl.textContent = '';
    data.phases.forEach(function (p) {
      var s = el('div', 'seg ' + p.c, p.n); s.style.left = p.x + '%'; s.style.width = p.w + '%'; s.title = p.n; self.tl.appendChild(s);
    });
    this.cur = el('div', 'cursor'); this.tl.appendChild(this.cur);
    // 预先计算每一步累积的框图和寄存器状态
    var chip = {}, regs = {};
    this.states = data.steps.map(function (st) {
      if (st.chipReset) chip = {};
      Object.keys(st.chip || {}).forEach(function (k) { chip[k] = st.chip[k]; });
      var changed = {};
      Object.keys(st.regs || {}).forEach(function (k) { if (regs[k] !== st.regs[k]) changed[k] = 1; regs[k] = st.regs[k]; });
      return { chip: JSON.parse(JSON.stringify(chip)), regs: JSON.parse(JSON.stringify(regs)), changed: changed };
    });
    this.go(0);
  };
  Stepper.prototype.go = function (n) {
    var d = this.data, N = d.steps.length;
    if (n < 0) n = 0; if (n > N - 1) n = N - 1; this.i = n;
    var st = d.steps[n], S = this.states[n], self = this;
    // 代码高亮
    var doneSet = {};
    for (var k = 0; k < n; k++) (Array.isArray(d.steps[k].c) ? d.steps[k].c : [d.steps[k].c]).forEach(function (c) { doneSet[c] = 1; });
    var curSet = {}; (Array.isArray(st.c) ? st.c : [st.c]).forEach(function (c) { curSet[c] = 1; });
    this.lines.forEach(function (s, idx) { s.classList.toggle('cur', !!curSet[idx]); s.classList.toggle('done', !curSet[idx] && !!doneSet[idx]); });
    var first = this.lines[Array.isArray(st.c) ? st.c[0] : st.c];
    if (first) { var top = first.offsetTop - this.codeBox.offsetTop - 60; this.codeBox.scrollTop = top < 0 ? 0 : top; }
    // 框图
    Object.keys(this.chip).forEach(function (k) { self.chip[k].setAttribute('class', 'blk ' + (S.chip[k] || 'off')); });
    // 寄存器
    this.regBox.textContent = '';
    d.regOrder.forEach(function (k) {
      var box = el('div', S.changed[k] ? 'chg' : ''); box.appendChild(el('b', null, k)); box.appendChild(document.createTextNode(S.regs[k] == null ? '—' : S.regs[k])); self.regBox.appendChild(box);
    });
    // 说明
    this.note.textContent = '';
    this.note.appendChild(el('span', 'who', st.who)); if (st.t) this.note.appendChild(el('span', 't', st.t));
    this.note.appendChild(document.createTextNode(st.note));
    this.cur.style.left = 'calc(' + st.x + '% - 1px)';
    this.pos.textContent = '第 ' + (n + 1) + ' / ' + N + ' 步';
    this.btnPrev.disabled = n === 0; this.btnNext.disabled = n === N - 1;
  };
  Stepper.prototype.play = function () {
    var self = this; if (this.i >= this.data.steps.length - 1) this.go(0);
    this.btnPlay.textContent = '⏸ 暂停';
    this.timer = setInterval(function () { if (self.i >= self.data.steps.length - 1) { self.stop(); return; } self.go(self.i + 1); }, RM ? 3200 : 2400);
  };
  Stepper.prototype.stop = function () { if (this.timer) { clearInterval(this.timer); this.timer = null; } this.btnPlay.textContent = '▶ 自动播放'; };

  /* ---------- (a) 启动执行器数据 ---------- */
  function bootData() {
    var code = [
      '; ===== 硬件：上电与复位释放（还没有指令在执行） =====',
      '; 3.3 V 上升 → 内部稳压器起来 → XRES_L 释放 → IMO 起振',
      '; ===== CM0+：原厂 ROM 引导（芯片自带，用户不能改） =====',
      'rom_boot:   应用出厂校准与保护设置',
      '            → 跳到 SFlash 中的原厂 Flash 引导',
      'flash_boot: 读取应用目录，配置调试口',
      '            VTOR ← CM0+ 向量表; SP ← 表[0]; PC ← 表[1]',
      '; ===== CM0+：用户启动代码 =====',
      'Reset_Handler_CM0:',
      '    cpsid i                    ; 先关中断',
      '    看门狗：按设计喂一次或重新配置',
      '    copy .data  Flash → SRAM   ; 有初值的全局变量',
      '    zero .bss                  ; 没有初值的全局变量清 0',
      '    bl   SystemInit_CM0',
      '    bl   main_cm0',
      'main_cm0:',
      '    CPUSS_CM4_VECTOR_TABLE_BASE = &cm4_vectors',
      '    CPUSS_CM4_PWR_CTL = 0x05FA_0003   ; 键值 + ENABLED',
      '    for (;;) { 本核工作；空闲时 WFI }',
      '; ===== CM4：用户启动代码 =====',
      'Reset_Handler_CM4:              ; 硬件已装 SP ← 表[0]、PC ← 表[1]',
      '    VTOR = CPUSS_CM4_VECTOR_TABLE_BASE',
      '    CPACR |= 浮点单元访问权限',
      '    copy .data / zero .bss（CM4 自己的段）',
      '    bl   main',
      'main:',
      '    EcuM_Init();                ; 永不返回',
      'EcuM_Init:',
      '    EcuM_AL_DriverInitZero();   ; Det_Init 等最早的初始化',
      '    选择配置集; EcuM_AL_DriverInitOne();',
      '        Mcu_Init(cfg); Mcu_InitClock(CLK_120M);',
      '        while (Mcu_GetPllStatus() != MCU_PLL_LOCKED) {}',
      '        Mcu_DistributePllClock(); Port_Init(cfg); …',
      '    StartOS(OSDEFAULTAPPMODE);  ; 不返回',
      '; ===== OS 接管 =====',
      'StartupHook();  自启动任务进入就绪队列，开始调度',
      'TASK(Init)   { EcuM_StartupTwo(); }   ; SchM_Init、BswM_Init …',
      'TASK(Cyc10)  { 各模块主函数 / 应用 }     ; 第一个周期任务'
    ];
    var A = 'on', R = 'run', K = 'keep';
    var steps = [
      { c: 1, x: 2, who: '硬件', t: 't = 0', chipReset: true, chip: { sbc: A },
        regs: { '核': '都在复位', PC: '—', SP: '—', VTOR: '—', CLK_HF0: '无', CM4_PWR_CTL: '复位值' },
        note: 'SBC 把 3.3 V 送到 VDDD 等电源脚，同时把 XRES_L 拉低。此时芯片里没有任何一条指令在执行：CPU 处在复位状态，寄存器里的值没有意义。' },
      { c: 1, x: 8, who: '硬件', t: '+≈265 µs', chip: { pwr: A, imo: A, hf: A },
        regs: { CLK_HF0: 'IMO 8 MHz' },
        note: 'SBC 松开 XRES_L。片内 Active 稳压器给内核供电，IMO 起振，CLK_HF0 默认就由 IMO 提供（这是硬件复位默认值；原厂 Flash 引导交给用户代码的时钟由 TOC2_FLAGS.CLOCK_CONFIG 决定，本器件出厂默认值待核实，见 s02）。数据手册 SID70 给出从释放到进入 Active 约 265 µs（不含启动代码）。注意：晶体（ECO）此时还没被打开。' },
      { c: [2, 3], x: 16, who: 'CM0+（原厂 ROM）', t: 'ROM 引导', chip: { rom: R, cm0: R },
        regs: { '核': 'CM0+ 运行，CM4 复位', PC: 'ROM 区', SP: 'ROM 自用' },
        note: '复位一结束，CM0+ 就从 ROM 取第一条指令。这段代码由芯片厂写好，负责装入出厂校准值、检查保护状态。CM4 一直被按在复位里，没有执行任何指令。' },
      { c: [4, 5], x: 26, who: 'CM0+（原厂 Flash 引导）', t: '≤≈1.8 ms', chip: { rom: A, flash: A },
        regs: { PC: 'SFlash 区' },
        note: 'ROM 跳到 Supervisory Flash 里的原厂 Flash 引导：读取应用目录、配置调试引脚。数据手册给出 ROM 引导和 Flash 引导各自的最长时间（SID80A、SID81A，条件见文末）。' },
      { c: 6, x: 32, who: 'CM0+（硬件动作）', chip: { rom: 'off', flash: A },
        regs: { VTOR: '0x1000_0000', SP: '0x0801_0000', PC: 'Reset_Handler_CM0' },
        note: '原厂引导把 CM0+ 的 VTOR 指向用户向量表（假想地址 0x1000_0000），然后像一次复位那样从表里取两个字：第 0 个字装进 SP，第 1 个字装进 PC。从这一刻起执行的就是“你的”代码了。' },
      { c: [8, 9], x: 36, who: 'CM0+（用户代码）', chip: { sram: A },
        regs: { PC: 'Reset_Handler_CM0+0x02', PRIMASK: '1' },
        note: '第一件事通常是关中断：此时 C 运行环境还没准备好，任何中断都可能读到未初始化的变量。' },
      { c: 10, x: 39, who: 'CM0+（用户代码）', chip: { wdt: A },
        note: 'WDT 在复位后就在计数。启动代码要么按设计喂一次，要么重新配置它，否则拷贝大段数据时可能被看门狗复位。（c15 讲 WDT 的窗口。）' },
      { c: [11, 12], x: 44, who: 'CM0+（用户代码）', t: '数据量决定耗时',
        note: '.data 里是“有初值的全局变量”，初值保存在 Flash，要逐字拷到 SRAM；.bss 是“没写初值的全局变量”，C 语言规定它们开始时为 0，所以要整段清零。没做这两步就进 main，全局变量全是随机值。' },
      { c: [13, 14, 15], x: 48, who: 'CM0+（用户代码）',
        regs: { PC: 'main_cm0' },
        note: '最基本的系统设置后进入 CM0+ 的 main。在“CM4 跑 AUTOSAR”的方案里，CM0+ 的主要任务之一就是把 CM4 放出来。' },
      { c: 16, x: 51, who: 'CM0+（用户代码）',
        note: '先告诉硬件“CM4 的向量表在哪里”：写 CPUSS_CM4_VECTOR_TABLE_BASE（要求 1 KB 对齐）。CM4 醒来时就会从这个地址取 SP 和 PC。' },
      { c: 17, x: 54, who: 'CM0+（用户代码）', chip: { cm4: A },
        regs: { CM4_PWR_CTL: '0x05FA_0003 → ENABLED', '核': 'CM0+ 运行，CM4 释放' },
        note: '写 CPUSS_CM4_PWR_CTL：高 16 位必须是键值 0x05FA，低 2 位 3 = ENABLED。CM4 上电、开钟、离开复位。从这里开始两个核各走各的路。' },
      { c: 18, x: 56, who: 'CM0+', chip: { cm0: A },
        note: 'CM0+ 进入自己的循环，空闲时执行 WFI 睡在原地（这只是“核睡眠”，不是整颗芯片的 DeepSleep）。' },
      { c: 20, x: 58, who: 'CM4（硬件动作）', chip: { cm4: R },
        regs: { '核': 'CM4 运行', VTOR: '0x1008_0000（CM4）', SP: '0x0807_8000', PC: 'Reset_Handler_CM4' },
        note: 'CM4 的硬件从 CPUSS_CM4_VECTOR_TABLE_BASE 指的表（假想地址 0x1008_0000）取初始 SP 和复位入口。CM4 也是“先有栈、再有代码”。' },
      { c: [21, 22, 23], x: 62, who: 'CM4（启动代码）',
        note: '把自己的 VTOR 设成同一个表（之后中断才能找到处理函数）；打开浮点单元的访问权限（否则第一条浮点指令就会触发 UsageFault）；再做一遍 CM4 自己的 .data 拷贝和 .bss 清零。' },
      { c: [24, 25, 26], x: 66, who: 'CM4',
        regs: { PC: 'main → EcuM_Init' },
        note: '进入 main。AUTOSAR 系统里 main 往往只有一句 EcuM_Init()，并且这个调用不会返回：后面所有事情都由 EcuM 和 OS 接手。' },
      { c: [27, 28, 29], x: 70, who: 'CM4（EcuM：StartPreOS）',
        note: 'EcuM_Init 先执行最早的驱动初始化（例如 Det），再选配置集，然后执行第二批驱动初始化。此时 OS 还没启动，不能用任务、事件和 OS 资源。' },
      { c: 30, x: 74, who: 'CM4（Mcu 驱动）', chip: { eco: A, pll: A },
        regs: { CLK_HF0: 'IMO 8 MHz（PLL 锁定中）' },
        note: 'Mcu_InitClock 打开晶体、配置 PLL，并且按规范“启动锁定过程后立即返回，不等锁定”（SWS_Mcu_00138）。所以下一行必须自己等。' },
      { c: [31, 32], x: 79, who: 'CM4（Mcu 驱动）', t: '+数十 µs～数 ms',
        regs: { CLK_HF0: 'PLL 120 MHz' },
        note: '轮询 Mcu_GetPllStatus 直到 MCU_PLL_LOCKED，再调用 Mcu_DistributePllClock 把 PLL 接到时钟分发上（锁定前调用会返回 E_NOT_OK，SWS_Mcu_00142）。随后 Port_Init 等把引脚配好。等待时间取决于晶体起振和 PLL 锁定。' },
      { c: 33, x: 84, who: 'CM4（OS）', chip: { ostick: A, nvic: A },
        regs: { PC: 'StartOS', PRIMASK: '0' },
        note: 'StartOS 初始化内核数据、启动 OS 时基（假想：1 ms 一拍）、开放中断。这个函数不会返回：它最后一步是“切换到第一个就绪任务”。' },
      { c: [35, 36], x: 90, who: 'CM4（OS 调度器）', regs: { PC: 'TASK(Init)', SP: '任务栈（PSP）' },
        note: 'StartupHook 之后，自启动的初始化任务开始运行，在任务里调用 EcuM_StartupTwo：初始化 SchM、BswM 等需要 OS 的模块。从这一刻起，CPU 在“任务”里执行，栈换成了每个任务自己的栈。' },
      { c: 37, x: 97, who: 'CM4（任务）', chip: { can: A, scb: A },
        note: '第一个周期任务按时间被激活，各模块主函数开始运转，系统进入 RUN。回头看：从上电到这里，CPU 一共“认真地”从向量表取过三次 SP/PC——CM0+ 一次（经原厂引导）、CM4 一次，之后就再也不靠向量表找入口了，只靠函数调用和中断。' }
    ];
    var phases = [
      { n: '上电', c: 'p0', x: 0, w: 12 }, { n: '原厂引导', c: 'p1', x: 12, w: 20 }, { n: 'CM0+ 启动', c: 'p2', x: 32, w: 25 },
      { n: 'CM4 启动', c: 'p3', x: 57, w: 26 }, { n: 'OS 运行', c: 'p4', x: 83, w: 17 }
    ];
    return { code: code, steps: steps, phases: phases, regOrder: ['核', 'PC', 'SP', 'VTOR', 'PRIMASK', 'CLK_HF0', 'CM4_PWR_CTL'] };
  }

  /* ---------- (b) 休眠—唤醒执行器数据 ---------- */
  var SRC = {
    gpio: { evt: { sbc: 'evt', gpio: 'evt' }, name: 'SBC_INT_N 下降沿（P2.1，GPIO 端口 2，系统中断 #23）', wk: 'WK_SBC', isr: 'Gpio_Port2',
      wakeNote: 'SBC 检测到总线唤醒或本地唤醒，把 SBC_INT_N 拉低。GPIO 端口 2 的引脚中断在 DeepSleep 下仍然有效（D1 Table 18、§22.9）。',
      valNote: '验证：在 SBC 驱动里经 SPI 读 SBC 状态，确认真有唤醒事件，再 EcuM_ValidateWakeupEvent。' },
    mcwdt: { evt: { mcwdt: 'evt' }, name: 'MCWDT 计数到匹配值（由 ILO0 计时）', wk: 'WK_TIMER', isr: 'Mcwdt0',
      wakeNote: 'MCWDT 在 DeepSleep 下由 ILO0 计数，到了预设的匹配值就发中断。这是“定时醒来看一眼”的典型做法。',
      valNote: '定时唤醒是片内事件，通常配置为不需要验证，直接成为 VALIDATED；应用测完电池电压后若无事，BswM 会让系统再睡。' },
    can: { evt: { gpio: 'evt' }, name: 'CANB 总线唤醒：收发器拉低 RXD（P14.1，GPIO 端口 14，系统中断 #35）', wk: 'WK_CANB', isr: 'Gpio_Port14',
      wakeNote: 'CAN 控制器在 DeepSleep 下没有时钟，听不到报文。是待机中的收发器识别到唤醒图样后拉低 RXD，经 P14.1 的引脚中断把芯片叫醒（c08 第十节）。',
      valNote: '验证：引脚切回 CAN 功能、CanTrcv 切到正常模式后，要在验证超时（假想 100 ms）内真的收到一帧，才算有效唤醒；总线上的一个毛刺不算。' }
  };
  function sleepCode(src, primask) {
    return [
      '; ===== ① BswM：规则满足，执行动作列表 =====',
      'EcuM_SelectShutdownTarget(ECUM_STATE_SLEEP, SLEEP_DS);',
      'EcuM_GoDownHaltPoll(USER_0);    ; 调用它的任务在这里“停住”',
      '; ===== ② EcuM：GoSleep =====',
      'BswM_EcuM_CurrentWakeup(WK_ALL, ECUM_WKSTATUS_NONE);',
      'EcuM_EnableWakeupSources(WK_SBC | WK_TIMER | WK_CANB);',
      'GetResource(RES_AUTOSAR_ECUM_0); ; 本核其他任务暂停调度',
      '; ===== ③ EcuM：Halt =====',
      'EcuM_GenerateRamHash();',
      (primask ? 'DisableAllInterrupts();          ; PRIMASK = 1（方案 A）' : '; 方案 B：这里不关中断，PRIMASK 保持 0'),
      'Mcu_SetMode(MCU_MODE_DEEPSLEEP);',
      '; ----- ④ Mcu_SetMode 内部（供应商实现，示意） -----',
      '    CLK_HF0 切回 IMO，关 PLL      ; PLL 以 ECO 为参考时必须',
      '    外设停在帧边界，关 CLK_SCB',
      '    while (PWR_CTL.LPM_READY == 0) {}',
      '    SCR.SLEEPDEEP = 1; 读回最后一次写的地址',
      '    __DSB();',
      '    __WFI();                     ; ← CPU 停在这条指令上',
      '    ;   …… 睡眠中：没有任何指令执行 ……',
      '    SCR.SLEEPDEEP = 0;           ; ← 醒来从这里继续',
      '    return;',
      '; ===== ⑤ 回到 EcuM：Halt 收尾 =====',
      'if (EcuM_CheckRamHash() == 0) { 按设计处理 }',
      '; ===== ⑥ EcuM：WakeupRestart =====',
      'Mcu_SetMode(MCU_MODE_RUN);       ; EcuMNormalMcuModeRef',
      'EnableAllInterrupts();           ; PRIMASK = 0',
      'pend = EcuM_GetPendingWakeupEvents();',
      'EcuM_DisableWakeupSources(pend);',
      'EcuM_AL_DriverRestart();',
      '    Mcu_InitClock(CLK_120M); 等 MCU_PLL_LOCKED;',
      '    Mcu_DistributePllClock(); 重新初始化 Spi/Can/CanTrcv/Icu …',
      'ReleaseResource(RES_AUTOSAR_ECUM_0); ; 调度恢复',
      'return E_OK;                     ; EcuM_GoDownHaltPoll 返回',
      '; ===== ⑦ 唤醒中断 =====',
      'ISR(' + SRC[src].isr + ') {',
      '    清外设中断标志（写 1 清 0）',
      '    EcuM_CheckWakeup(' + SRC[src].wk + ');  → … → EcuM_SetWakeupEvent(' + SRC[src].wk + ')',
      '}   ; BX LR（EXC_RETURN）→ 硬件出栈 → 回到被打断处',
      '; ===== ⑧ EcuM_MainFunction：唤醒验证 =====',
      'PENDING → EcuM_StartWakeupSources → EcuM_CheckValidation …',
      '验证通过：EcuM_ValidateWakeupEvent → ComM_EcuM_WakeUpIndication → BswM → RUN',
      '超时：EXPIRED → EcuM_StopWakeupSources → BswM 再走 ① 去睡'
    ];
  }
  function sleepData(src, primask) {
    var S = SRC[src], A = 'on', R = 'run', K = 'keep', O = 'off';
    var steps = [
      { c: [1, 2], x: 3, who: 'CM4 任务（BswM 动作）', t: 'RUN 末尾', chipReset: true,
        chip: { pwr: A, imo: A, eco: A, pll: A, hf: A, ilo: A, cm0: K, cm4: R, flash: A, sram: A, nvic: A, ostick: A, wdt: A, mcwdt: A, can: A, scb: A, sbc: A, gpio: A, dsreg: O },
        regs: { PC: 'BswM 动作 → EcuM_GoDownHaltPoll', SP: '任务栈 PSP 0x0804_2F80', PRIMASK: '0', 'SCR.SLEEPDEEP': '0', CLK_HF0: 'PLL 120 MHz', POWER_MODE: 'Active', 'OS 计数器': '52 310' },
        note: 'ComM 的所有通道都已无通信请求、也没有人请求 RUN，BswM 的规则判定“可以睡”，在某个任务里执行动作列表：选关机目标 SLEEP，然后调用 EcuM_GoDownHaltPoll。这个任务接下来会在这一行里“停”很久。' },
      { c: [4, 5, 6], x: 8, who: 'CM4 任务（EcuM：GoSleep）',
        note: '告诉 BswM 唤醒源目前都是 NONE；为本次睡眠打开需要的唤醒源（这里会把 P2.1、P14.1 的引脚中断和 MCWDT 设好）；再占用资源 RES_AUTOSAR_ECUM_0。占用资源会把本任务提到资源的天花板优先级，同核的其他任务因此不再被调度（SWS_EcuM_03010）。' },
      { c: [8, 9, 10], x: 13, who: 'CM4 任务（EcuM：Halt）',
        regs: primask ? { PRIMASK: '1' } : { PRIMASK: '0（方案 B）' },
        note: primask ? '可选地算一次 RAM 校验值（睡很久可能出错）。然后关全部中断：MCU 规范假定调用 Mcu_SetMode 前中断已关，并要求实现“不能丢唤醒中断”。关中断不影响唤醒：WFI 仍然会被挂起的中断叫醒，只是暂时不进入处理函数。' :
          '方案 B：不关中断就进入 Mcu_SetMode（与规范图 7.12 的画法一致）。这样醒来时 CPU 会先进入唤醒中断，再回到 WFI 下一行。缺点是：要自己保证“设好 SLEEPDEEP 到执行 WFI”之间来的中断不会被处理掉后又睡下去。' },
      { c: [12, 13], x: 18, who: 'CM4（Mcu 驱动内部）', chip: { pll: O, eco: O, scb: K, can: K },
        regs: { CLK_HF0: 'IMO 8 MHz' },
        note: 'TRM 要求：如果 PLL 以 ECO 为参考，进入 DeepSleep 之前要把时钟切到 ECO 直通、IMO 直通或“IMO + PLL”（D3 表 17-3）。课堂板的 PLL 参考是 16 MHz 晶体，所以这里先把 CLK_HF0 切回 IMO，再关 PLL。外设停在帧边界，SCB 的时钟关掉，避免醒来时在错误频率下收发。' },
      { c: [14, 15, 16], x: 22, who: 'CM4（Mcu 驱动内部）',
        regs: { 'SCR.SLEEPDEEP': '1' },
        note: '等 PWR_CTL.LPM_READY = 1（否则只会进 Sleep，等就绪后才自动转 DeepSleep）。置 SCR.SLEEPDEEP，把最后一次写操作读回一次，确保写已生效（D3 表 17-3 注）。DSB 保证之前的存储器访问都完成。' },
      { c: 17, x: 27, who: 'CM4 执行 WFI', chip: { cm4: K },
        regs: { PC: 'Mcu_SetMode+0x4C（WFI 的下一条）', POWER_MODE: '等 CM0+ 也睡' },
        note: 'WFI 执行完，CM4 的时钟被门控，停在原地。PC 已经指向 WFI 的下一条指令，所有寄存器（R0–R12、SP、LR、PC、xPSR、PRIMASK、浮点寄存器）都原样留在内核里。注意：只有两个核都进入深睡，整颗芯片才进入 DeepSleep。' },
      { c: 17, x: 31, who: '硬件（SRSS）', t: '≈2.5 µs', chip: { cm0: K, pwr: O, dsreg: A, imo: O, hf: O, flash: O, nvic: K, ostick: K, scb: K, can: K, sram: K, wic: A },
        regs: { POWER_MODE: 'DeepSleep' },
        note: 'CM0+ 也已执行 WFI 且设了 SLEEPDEEP，设备进入 DeepSleep（SID65：Active→DeepSleep 约 2.5 µs）。Active 稳压器关闭，DeepSleep 稳压器接管；所有高速时钟（IMO、ECO、PLL）关闭；SRAM 按配置保持；外设的非保持部分将被复位；I/O 状态被冻结。WIC（唤醒中断控制器）替 NVIC 守着唤醒线。' },
      { c: 18, x: 46, who: '没有指令在执行', t: '睡了 1 小时（假想）',
        regs: { 'OS 计数器': '52 310（停走）' },
        note: '这段时间 CPU 一条指令也不执行。还在跑的只有：ILO0、由它计数的 WDT 和 MCWDT、GPIO 的引脚中断检测、SBC（片外）。OS 时基靠高速时钟或 CPU 时钟，所以 OS 计数器停在 52 310——对 OS 来说，这一小时“不存在”。WDT 仍在计数，睡眠时长必须照顾它（c15）。' },
      { c: 18, x: 58, who: '外部世界 / 硬件', chip: S.evt, t: 'T0',
        note: S.wakeNote + ' 事件被记为系统中断挂起，WIC 识别到它属于“允许唤醒”的中断。' },
      { c: 18, x: 62, who: '硬件（SRSS 唤醒序列）', t: 'T0 + 约 10～20 µs', chip: { pwr: A, dsreg: O, imo: A, hf: A, flash: A, sram: A, nvic: A, wic: O, scb: K, can: K },
        regs: { POWER_MODE: 'Active', CLK_HF0: 'IMO 8 MHz' },
        note: 'D3 表 17-4 的四步：① 打开 IMO 和时钟；② 复位非保持的状态；③ 解冻 GPIO；④ CPU 退出低功耗。数据手册 SID63：从唤醒中断到在 SRAM 中执行约 10 µs，从 Flash 执行约 20 µs（8 MHz IMO，低温可再加 20 µs）。注意：PLL 和晶体不会被自动拉回到睡前的 120 MHz 工作点（课堂板睡前已把 PLL 切走）。' }
    ];
    var afterWfi = { c: 19, who: 'CM4：从 WFI 的下一条继续', chip: { cm4: R, cm0: K },
      regs: { PC: 'Mcu_SetMode+0x4C', 'SCR.SLEEPDEEP': '0' },
      note: '这不是复位！PC 本来就指向 WFI 的下一条，寄存器和栈都没动过，CPU 时钟一恢复，就接着执行下一条指令：清 SLEEPDEEP。整个 OS、调用链、局部变量都还在 SRAM 和寄存器里，原封不动。' };
    var isr = { c: [34, 35, 36, 37], who: 'CM4：唤醒中断处理函数', chip: { cm4: R },
      regs: { PC: 'ISR(' + S.isr + ')', SP: 'MSP（中断用主栈）', 'OS 计数器': '52 310' },
      note: '硬件把 8 个寄存器压到被打断代码所用的栈上，取向量表里的入口，LR 装入 EXC_RETURN。ISR 清掉外设中断标志，调用 EcuM_CheckWakeup，经集成代码的钩子最终调用 EcuM_SetWakeupEvent(' + S.wk + ')。注意此时 CLK_HF0 还是 8 MHz 的 IMO：ISR 里不要做依赖 PLL 频率的事（例如按 120 MHz 算的 SPI 传输）。' };
    var ret = { c: [37], who: 'CM4：中断返回', regs: { SP: '任务栈 PSP 0x0804_2F80' },
      note: 'BX LR 把 EXC_RETURN 交给硬件，硬件从栈里弹出 8 个寄存器，PC 回到被打断的位置。' };
    if (primask) {
      steps.push(Object.assign({ x: 66 }, afterWfi));
      steps.push({ c: [20, 22], x: 69, who: 'CM4（EcuM）', regs: { PC: 'EcuM Halt 收尾' },
        note: 'Mcu_SetMode 返回到 EcuM 的 Halt 序列：检查 RAM 校验值（SWS_EcuM_02863）。在方案 A 下，唤醒中断现在仍是“挂起”状态，还没有被处理，因为 PRIMASK = 1。' });
      steps.push({ c: [24, 25], x: 72, who: 'CM4（EcuM：WakeupRestart）', regs: { PRIMASK: '0' },
        note: '先恢复 Mcu 的正常模式，再开中断。PRIMASK 一清零，挂起的唤醒中断立刻被处理——下一步就是 ISR。' });
      steps.push(Object.assign({ x: 75 }, isr));
      steps.push(Object.assign({}, ret, { x: 77, regs: { SP: '任务栈 PSP 0x0804_2F80', PC: 'EnableAllInterrupts 之后' } }));
      steps.push({ c: 26, x: 79, who: 'CM4（EcuM：WakeupRestart）', note: '读挂起的唤醒事件：现在能读到刚才 ISR 设下的 ' + S.wk + '。' });
    } else {
      steps.push(Object.assign({ x: 65 }, isr, { note: '方案 B：PRIMASK = 0，CPU 一醒来先不执行 WFI 的下一条，而是直接进入唤醒中断。' + isr.note }));
      steps.push(Object.assign({}, ret, { x: 68, regs: { SP: '任务栈 PSP 0x0804_2F80', PC: 'Mcu_SetMode+0x4C' }, note: ret.note + '被打断的位置正是 WFI 的下一条。' }));
      steps.push(Object.assign({ x: 70 }, afterWfi, { note: '回到 WFI 的下一条继续执行，清 SLEEPDEEP，Mcu_SetMode 返回。' }));
      steps.push({ c: [22, 24, 25, 26], x: 76, who: 'CM4（EcuM）', regs: { PC: 'EcuM WakeupRestart' },
        note: 'Halt 收尾检查 RAM 校验值，进入 WakeupRestart：恢复 Mcu 正常模式，读挂起的唤醒事件，读到 ' + S.wk + '。' });
    }
    steps.push({ c: 27, x: 81, who: 'CM4（EcuM）', note: '关掉已经触发的唤醒源，其余的保持开着，以便之后仍能被叫醒（表 7.6）。' });
    steps.push({ c: [28, 29, 30], x: 85, who: 'CM4（EcuM 集成代码 → Mcu 等驱动）', t: 'ECO 起振 + PLL 锁定', chip: { eco: A, pll: A, scb: A, can: A },
      regs: { CLK_HF0: 'PLL 120 MHz' },
      note: 'EcuM_AL_DriverRestart：重新打开晶体、启动 PLL 锁定并等待（SWS_Mcu_00138 不等锁定，所以要自己轮询），再 Mcu_DistributePllClock；然后重新初始化睡前关掉或失去状态的驱动。晶体起振可能是毫秒级（D1 表 52），这是整个唤醒里最慢的一段。' });
    steps.push({ c: [31, 32], x: 89, who: 'CM4（EcuM → OS）', regs: { PC: 'BswM 动作之后的下一行', 'OS 计数器': '52 311' },
      note: '释放 RES_AUTOSAR_ECUM_0，其他任务又能被调度；EcuM_GoDownHaltPoll 返回 E_OK。对调用它的那个任务来说，这只是“一次很长的函数调用”终于返回了。OS 计数器从 52 310 接着往上数到 52 311——睡掉的那一小时没被计入。' });
    steps.push({ c: [39, 40, 41], x: 95, who: 'CM4（EcuM_MainFunction）', chip: { ostick: A },
      note: '唤醒事件处于 PENDING。' + S.valNote + ' 验证通过后 ComM 得到唤醒指示，BswM 把系统带回 RUN；如果超时都没验证通过，就变成 EXPIRED，BswM 会重新走第 ① 步去睡。' });
    var phases = [
      { n: '运行', c: 'p4', x: 0, w: 6 }, { n: '准备睡', c: 'p1', x: 6, w: 24 }, { n: 'DeepSleep', c: 'p0', x: 30, w: 26 },
      { n: '硬件唤醒', c: 'p3', x: 56, w: 9 }, { n: '软件恢复', c: 'p2', x: 65, w: 27 }, { n: '验证→运行', c: 'p4', x: 92, w: 8 }
    ];
    return { code: sleepCode(src, primask), steps: steps, phases: phases, regOrder: ['PC', 'SP', 'PRIMASK', 'SCR.SLEEPDEEP', 'CLK_HF0', 'POWER_MODE', 'OS 计数器'] };
  }

  /* ---------- (c) 异常压栈动画 ---------- */
  function stackLab(root) {
    var memBox = root.querySelector('.stk-mem'), regBox = root.querySelector('.st-regs'), note = root.querySelector('.st-note');
    var pos = root.querySelector('.st-pos');
    var base = 0x08042F80, names = ['R0', 'R1', 'R2', 'R3', 'R12', 'LR', 'PC（返回地址）', 'xPSR'];
    var vals = ['0x0000_0003', '0x0804_1A20', '0x0000_0001', '0x0000_0040', '0x0000_0000', '0x1008_2C45', '0x1008_3A10', '0x6100_0000'];
    function hex(n) { var s = n.toString(16).toUpperCase(); while (s.length < 8) s = '0' + s; return '0x' + s.slice(0, 4) + '_' + s.slice(4); }
    var rows = [];
    for (var k = 0; k < 10; k++) {
      var addr = base - 4 * (k - 1); // k=0: base+4 (已有内容), k=1: base, ... 从高到低
      var r = el('div', 'row'); r.appendChild(el('span', 'a', hex(addr))); r.appendChild(el('span', 'v', '')); r.appendChild(el('span', 'n', ''));
      rows.push({ el: r, addr: addr }); memBox.appendChild(r);
    }
    // 栈从高地址向低地址长：xPSR 在最高处，R0 在最低处
    var frame = {}; for (var j = 0; j < 8; j++) frame[base - 32 + 4 * j] = j;
    var S = [
      { sp: base, filled: false, regs: { '模式': '线程（任务）', 'SP 在用': 'PSP', PSP: hex(base), MSP: '0x0807_7FE0', PC: '0x1008_3A10', LR: '0x1008_2C45', IPSR: '0' },
        note: '任务正在执行。线程模式使用进程栈 PSP（每个任务一块）。栈顶以上（高地址）是任务自己早先压的内容。' },
      { sp: base, filled: false, regs: { IPSR: '0（中断挂起）' },
        note: 'GPIO 端口 2 的中断到达 NVIC，优先级比当前高，NVIC 决定抢占。下面的动作全部由硬件完成，软件一条指令都没写。' },
      { sp: base - 32, filled: true, newer: true, regs: { PSP: hex(base - 32) },
        note: '硬件压栈：把 R0、R1、R2、R3、R12、LR、PC、xPSR 共 8 个字（32 字节）压进 PSP 指向的栈，PSP 减 32。压进去的 PC 就是“回来之后要接着执行的地址”。如果任务用过浮点，CM4F 还会多压 S0–S15 和 FPSCR，共 26 个字。' },
      { sp: base - 32, filled: true, regs: { '模式': '处理（中断）', 'SP 在用': 'MSP', PC: 'ISR 入口（向量表[16+n]）', LR: '0xFFFF_FFFD（EXC_RETURN）', IPSR: '16+n' },
        note: '取向量：PC 换成向量表里对应的入口；LR 不是普通返回地址，而是特殊值 EXC_RETURN。0xFFFF_FFFD 的意思是“返回线程模式、用 PSP、没有浮点帧”。进入处理模式后一律用 MSP。' },
      { sp: base - 32, filled: true, regs: { PC: 'ISR 正文' },
        note: 'ISR 正常执行。它自己若需要更多寄存器（R4–R11），由编译器生成的代码另外压到 MSP 上，用完再恢复。' },
      { sp: base - 32, filled: true, regs: { PC: 'BX LR' },
        note: 'ISR 末尾执行 BX LR。因为 LR 是 0xFFFF_FFFD 这样的特殊值，硬件知道“这是异常返回”，而不是跳到一个地址去。' },
      { sp: base, filled: false, regs: { '模式': '线程（任务）', 'SP 在用': 'PSP', PSP: hex(base), PC: '0x1008_3A10', LR: '0x1008_2C45', IPSR: '0' },
        note: '硬件出栈：8 个字弹回寄存器，PSP 加 32，PC = 0x1008_3A10，任务从被打断的那条指令继续，就像什么都没发生过。' }
    ];
    var i = 0, prevRegs = {};
    function show(n) {
      i = Math.max(0, Math.min(S.length - 1, n)); var st = S[i];
      rows.forEach(function (r) {
        var idx = frame[r.addr]; var cls = 'row';
        if (r.addr >= base) { cls += ' fill'; r.el.children[1].textContent = '（任务早先的内容）'; r.el.children[2].textContent = ''; }
        else if (idx != null && st.filled) { cls += st.newer ? ' new' : ' fill'; r.el.children[1].textContent = vals[idx]; r.el.children[2].textContent = names[idx]; }
        else if (idx != null && i === S.length - 1) { r.el.children[1].textContent = vals[idx]; r.el.children[2].textContent = '（已弹出，内容作废）'; }
        else { r.el.children[1].textContent = ''; r.el.children[2].textContent = ''; }
        if (r.addr === st.sp) cls += ' sp';
        r.el.className = cls;
      });
      var cur = {}; for (var k = 0; k <= i; k++) Object.keys(S[k].regs).forEach(function (q) { cur[q] = S[k].regs[q]; });
      regBox.textContent = '';
      ['模式', 'SP 在用', 'PSP', 'MSP', 'PC', 'LR', 'IPSR'].forEach(function (q) {
        var d = el('div', prevRegs[q] !== undefined && prevRegs[q] !== cur[q] ? 'chg' : ''); d.appendChild(el('b', null, q)); d.appendChild(document.createTextNode(cur[q] || '—')); regBox.appendChild(d);
      });
      prevRegs = cur;
      note.textContent = st.note; pos.textContent = '第 ' + (i + 1) + ' / ' + S.length + ' 步（红线 = 当前 SP）';
      root.querySelector('[data-act=prev]').disabled = i === 0; root.querySelector('[data-act=next]').disabled = i === S.length - 1;
    }
    root.querySelector('[data-act=prev]').addEventListener('click', function () { show(i - 1); });
    root.querySelector('[data-act=next]').addEventListener('click', function () { show(i + 1); });
    root.querySelector('[data-act=reset]').addEventListener('click', function () { prevRegs = {}; show(0); });
    root.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') { show(i + 1); e.preventDefault(); } else if (e.key === 'ArrowLeft') { show(i - 1); e.preventDefault(); } });
    show(0);
  }

  function init() {
    var b = document.getElementById('lab-boot');
    if (b) new Stepper(b, { build: bootData });
    var s = document.getElementById('lab-sleep');
    if (s) {
      var selSrc = s.querySelector('#sl-src'), selPm = s.querySelector('#sl-pm');
      var st = new Stepper(s, { build: function () { return sleepData(selSrc.value, selPm.value === '1'); } });
      function reb() { st.stop(); st.load(sleepData(selSrc.value, selPm.value === '1')); }
      selSrc.addEventListener('change', reb); selPm.addEventListener('change', reb);
    }
    var k = document.getElementById('lab-stack'); if (k) stackLab(k);
    document.querySelectorAll('.js-only').forEach(function (e) { e.hidden = false; });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  if (typeof module !== 'undefined') module.exports = { bootData: bootData, sleepData: sleepData };
})();
