/* TVII P1 核心地基必修章（c02/c04/c05/c07/a00/a03）统一交互动画引擎
 * 零外部依赖；支持单步、自动播放、剧本切换、键盘操作与 prefers-reduced-motion */
(function(){
  'use strict';

  function esc(s){
    return String(s == null ? '' : s)
      .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  }

  /* 通用剧本引擎：给定节点定义 + 多套剧本，渲染完整可交互动画实验室 */
  function mountStepperLab(container, cfg){
    if (!container) return;
    var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var scIdx = 0;
    var stepIdx = 0;
    var timer = null;

    function stopAuto(){
      if (timer){ clearInterval(timer); timer = null; }
      var btn = container.querySelector('[data-act="auto"]');
      if (btn) btn.textContent = '▶ 自动播放';
    }

    function render(){
      var sc = cfg.scenarios[scIdx];
      var st = sc.steps[stepIdx];
      var total = sc.steps.length;

      var tabsHtml = cfg.scenarios.map(function(s, i){
        var cls = 'v2-tab' + (i === scIdx ? ' active' : '') + (s.danger ? ' danger' : '');
        return '<button type="button" class="' + cls + '" data-sc="' + i + '">' + esc(s.label) + '</button>';
      }).join('');

      var nodesHtml = cfg.nodes.map(function(n){
        var state = (st.states && st.states[n.id]) || '';
        var sub = (st.nodeNote && st.nodeNote[n.id]) || n.sub;
        return '<div class="v2-node ' + state + '">' +
          '<div class="v2-node-k">' + esc(n.tag) + '</div>' +
          '<div class="v2-node-v">' + esc(n.title) + '</div>' +
          '<div class="v2-node-d">' + esc(sub) + '</div>' +
        '</div>';
      }).join('');

      var metricsHtml = (st.metrics || []).map(function(m){
        return '<div class="v2-metric"><span class="mk">' + esc(m.k) +
          '</span><span class="mv ' + (m.cls || '') + '">' + esc(m.v) + '</span></div>';
      }).join('');

      var exCls = 'v2-explain' + (st.level ? ' ' + st.level : '');
      container.innerHTML =
        '<div class="v2-lab-head">' +
          '<div><h3 class="v2-lab-title">' + esc(cfg.title) + '</h3>' +
          '<p class="v2-lab-sub">' + esc(cfg.subtitle) + '</p></div>' +
        '</div>' +
        '<div class="v2-tabs" role="tablist">' + tabsHtml + '</div>' +
        '<div class="v2-controls">' +
          '<button type="button" class="v2-btn sec" data-act="prev">← 上一步</button>' +
          '<button type="button" class="v2-btn" data-act="next">下一步 →</button>' +
          '<button type="button" class="v2-btn sec" data-act="auto">' + (timer ? '⏸ 暂停' : '▶ 自动播放') + '</button>' +
          '<button type="button" class="v2-btn sec" data-act="reset">↺ 重置</button>' +
          '<span class="v2-step-ind">步骤 ' + (stepIdx + 1) + ' / ' + total + ' · ' + esc(sc.short || sc.label) + '</span>' +
        '</div>' +
        '<div class="v2-stage">' + nodesHtml + '</div>' +
        '<div class="v2-metrics">' + metricsHtml + '</div>' +
        '<div class="' + exCls + '" aria-live="polite">' +
          '<span class="v2-ex-tag">' + esc(st.badge || ('第 ' + (stepIdx + 1) + ' 拍')) + '</span>' +
          '<strong>' + esc(st.headline) + '</strong><br>' +
          '<span>' + esc(st.plain) + '</span>' +
          (st.pro ? '<div class="v2-ex-pro"><strong>专家视角：</strong>' + esc(st.pro) + '</div>' : '') +
        '</div>';

      container.querySelectorAll('[data-sc]').forEach(function(b){
        b.addEventListener('click', function(){
          stopAuto();
          scIdx = parseInt(b.getAttribute('data-sc'), 10);
          stepIdx = 0;
          render();
        });
      });
      container.querySelector('[data-act="prev"]').addEventListener('click', function(){
        stopAuto();
        if (stepIdx > 0){ stepIdx--; render(); }
      });
      container.querySelector('[data-act="next"]').addEventListener('click', function(){
        stopAuto();
        if (stepIdx < total - 1){ stepIdx++; render(); }
      });
      container.querySelector('[data-act="reset"]').addEventListener('click', function(){
        stopAuto();
        stepIdx = 0;
        render();
      });
      container.querySelector('[data-act="auto"]').addEventListener('click', function(){
        if (timer){ stopAuto(); return; }
        if (stepIdx >= total - 1) stepIdx = 0;
        render();
        timer = setInterval(function(){
          if (stepIdx < cfg.scenarios[scIdx].steps.length - 1){
            stepIdx++;
            render();
          } else {
            stopAuto();
          }
        }, reduced ? 1600 : 1250);
        var btn = container.querySelector('[data-act="auto"]');
        if (btn) btn.textContent = '⏸ 暂停';
      });
    }

    render();
  }

  /* =====================================================================
   * 1. c02 · 双核硬件 IPC 锁 & 外设总线上锁/BusFault 交互动画
   * ===================================================================== */
  var CFG_C02 = {
    title: '⚡ 互动动画：双核 IPC 传话筒与总线 BusFault 现场模拟',
    subtitle: '点击“下一步”观察 CM4 如何借硬件锁呼叫 CM0+，或切换到故障剧本看“漏释放死锁 / 访问关时钟外设组超时”',
    nodes: [
      {id:'cm4',  tag:'应用核',   title:'CM4F (160 MHz)', sub:'主控业务/发起请求'},
      {id:'ipc',  tag:'硬件通道', title:'IPC_STRUCT[n]',  sub:'ACQUIRE / DATA0 / NOTIFY'},
      {id:'intr', tag:'门铃中断', title:'IPC_INTR[k]',    sub:'触发对方核 IRQ'},
      {id:'cm0',  tag:'系统核',   title:'CM0+ (80 MHz)',  sub:'SROM / 安全 / 仲裁'},
      {id:'bus',  tag:'总线保护', title:'PERI_GRx / PPU', sub:'外设时钟与访问权限'}
    ],
    scenarios: [
      {
        label: '✓ 正常双核 IPC 握手（CM4 呼叫 CM0+）',
        short: '标准 6 步握手',
        steps: [
          {
            badge:'初始', headline:'通道空闲，双方各自干活',
            plain:'把 IPC_STRUCT 想象成一间带“反锁门把手”的会议室：此时门开着（ACQUIRE=0），里面空无一人。',
            pro:'IPC_STRUCT[n].LOCK_STATUS.ACQUIRED = 0；硬件锁保证原子“测试并上锁”，无需关全局中断即可跨核互斥。',
            states:{cm4:'',ipc:'',intr:'',cm0:'',bus:'done'},
            metrics:[{k:'LOCK_STATUS',v:'0 (空闲)',cls:'ok'},{k:'DATA0',v:'0x0000_0000'},{k:'IPC_INTR',v:'无挂起'},{k:'总线状态',v:'正常',cls:'ok'}]
          },
          {
            badge:'第 1 步', headline:'CM4 读 ACQUIRE 寄存器——原子抢锁成功！',
            plain:'CM4 拧了一下门把手（读一次 ACQUIRE）。芯片硬件瞬间把门反锁并记下“是 CM4 锁的”，返回 SUCCESS=1。',
            pro:'读 IPC_STRUCT[n].ACQUIRE 是硬件原子操作：若锁已被占则 SUCCESS=0，否则原子置位并锁存发起主设备 ID（MS=CM4）与保护上下文 PC。',
            states:{cm4:'active',ipc:'active',intr:'',cm0:'',bus:'done'},
            nodeNote:{ipc:'已上锁 (MS=CM4)'},
            metrics:[{k:'LOCK_STATUS',v:'1 (CM4 持有)',cls:'warn'},{k:'DATA0',v:'待写入'},{k:'IPC_INTR',v:'未按门铃'},{k:'总线状态',v:'正常',cls:'ok'}]
          },
          {
            badge:'第 2 步', headline:'CM4 把参数指针放进 DATA0，按下 NOTIFY 门铃',
            plain:'CM4 把纸条（32 位命令字或 SRAM 参数结构体地址）放在会议室桌上（DATA0），再按墙上“通知 CM0+”的电铃（NOTIFY）。',
            pro:'向 IPC_STRUCT[n].DATA0 写 32 位负载（若指向 SRAM 结构体，须避开 SRAM 末尾 6 KB，见 Errata [229]），再写 NOTIFY 位掩码触发目标 IPC_INTR。',
            states:{cm4:'done',ipc:'active',intr:'active',cm0:'',bus:'done'},
            nodeNote:{ipc:'DATA0 = 0x0800_1200',intr:'NOTIFY 置位!'},
            metrics:[{k:'LOCK_STATUS',v:'1 (CM4 持有)',cls:'warn'},{k:'DATA0',v:'0x0800_1200'},{k:'IPC_INTR',v:'CM0+ IRQ 挂起!',cls:'warn'},{k:'总线状态',v:'正常',cls:'ok'}]
          },
          {
            badge:'第 3 步', headline:'CM0+ 收到中断，读取 DATA0 执行任务',
            plain:'CM0+ 听见门铃立刻进中断，打开门看桌上纸条（DATA0），查完 SRAM 参数后执行对应系统服务（如 SROM 擦写 Flash）。',
            pro:'CM0+ 在 ISR 中清除 IPC_INTR_MASKED 标志，读取 DATA0 并校验调用者保护上下文（PC），再执行受保护的 SROM/系统调用。',
            states:{cm4:'done',ipc:'done',intr:'done',cm0:'active',bus:'done'},
            nodeNote:{cm0:'执行服务并写回结果'},
            metrics:[{k:'LOCK_STATUS',v:'1 (处理中)',cls:'warn'},{k:'DATA0',v:'0xA000_0000 (OK)',cls:'ok'},{k:'IPC_INTR',v:'NOTIFY 已清'},{k:'总线状态',v:'正常',cls:'ok'}]
          },
          {
            badge:'第 4 步', headline:'CM0+ 写 RELEASE 解锁并回按“完成门铃”',
            plain:'事情办完，CM0+ 把结果放回桌上，一脚把会议室锁打开（写 RELEASE），顺手按回铃通知 CM4“干完了”。',
            pro:'写 IPC_STRUCT[n].RELEASE 同步释放硬件锁，并可通过掩码触发 CM4 侧的 RELEASE 中断，让 CM4 零轮询获知完成。',
            states:{cm4:'active',ipc:'done',intr:'active',cm0:'done',bus:'done'},
            nodeNote:{ipc:'已解锁 (ACQUIRED=0)',intr:'RELEASE 回铃!'},
            metrics:[{k:'LOCK_STATUS',v:'0 (已释放)',cls:'ok'},{k:'DATA0',v:'0xA000_0000 (OK)',cls:'ok'},{k:'IPC_INTR',v:'CM4 收到回铃',cls:'ok'},{k:'总线状态',v:'正常',cls:'ok'}]
          }
        ]
      },
      {
        label: '⚠ 踩坑 1：CM0+ 异常分支漏写 RELEASE 致死锁',
        short: '漏解锁死锁',
        danger: true,
        steps: [
          {
            badge:'第 1 步', headline:'CM4 抢锁并发送非法参数',
            plain:'CM4 照常锁门、放纸条、按门铃，但不小心传了一个越界参数。',
            pro:'ACQUIRE=1 后 DATA0 携带非法参数，触发 CM0+ 侧中断服务函数。',
            states:{cm4:'active',ipc:'active',intr:'active',cm0:'',bus:'done'},
            metrics:[{k:'LOCK_STATUS',v:'1 (锁定)',cls:'warn'},{k:'DATA0',v:'0xFFFF_FFFF (非法)',cls:'bad'},{k:'CM4 状态',v:'等待回复'},{k:'风险',v:'潜伏中',cls:'warn'}]
          },
          {
            badge:'第 2 步', headline:'CM0+ 检测到错误直接 return，忘了写 RELEASE！',
            plain:'CM0+ 嫌参数不对，气冲冲直接走人（early return），忘了把会议室反锁打开。',
            pro:'错误返回路径漏掉 IPC_STRUCT[n].RELEASE 写入，导致 LOCK_STATUS 永久保持为 1。',
            states:{cm4:'warn',ipc:'err',intr:'',cm0:'err',bus:'done'},
            nodeNote:{ipc:'永久死锁 (ACQUIRED=1!)',cm0:'漏调 RELEASE!'},
            metrics:[{k:'LOCK_STATUS',v:'1 (永久锁死!)',cls:'bad'},{k:'DATA0',v:'未更新',cls:'bad'},{k:'CM4 状态',v:'死等回铃/超时',cls:'bad'},{k:'风险',v:'通道瘫痪',cls:'bad'}]
          },
          {
            badge:'第 3 步', headline:'后续所有核心再也抢不到这把锁',
            plain:'不管是 CM4 重试还是别的功能要用该通道，拧门把手永远返回“有人占着”，最终看门狗咬死系统！',
            pro:'防坑铁律：CM0+ 服务函数必须单出口释放 RELEASE；CM4 侧轮询 ACQUIRE 或等待回铃必须加有界超时并上报错误。',
            states:{cm4:'err',ipc:'err',intr:'',cm0:'err',bus:'warn'},
            metrics:[{k:'LOCK_STATUS',v:'1 (死锁)',cls:'bad'},{k:'重试 ACQUIRE',v:'SUCCESS = 0',cls:'bad'},{k:'后果',v:'WDT 复位',cls:'bad'},{k:'修复',v:'单出口必写 RELEASE',cls:'ok'}]
          }
        ]
      },
      {
        label: '⚠ 踩坑 2：CM4 访问“未开时钟外设组”触发 BusFault',
        short: 'PERI 超时 BusFault',
        danger: true,
        steps: [
          {
            badge:'第 1 步', headline:'CM4 迫不及待直接去读某个外设寄存器',
            plain:'好比你冲进一间还没通电的办公室，问前台“现在几点”，前台断电根本没人答理你。',
            pro:'CM4 对某外设组（如 CAN/SCB/TCPWM）发起 AHB/APB 访问，但对应的 PERI_GRx_CLOCK_CTL 或外设分频器尚未使能。',
            states:{cm4:'active',ipc:'',intr:'',cm0:'',bus:'warn'},
            nodeNote:{bus:'PERI_GRx 时钟=OFF!'},
            metrics:[{k:'外设组时钟',v:'DISABLED (0)',cls:'bad'},{k:'总线事务',v:'挂起无应答',cls:'warn'},{k:'TIMEOUT 计数',v:'开始倒计时'},{k:'CM4 状态',v:'卡在 LDR/STR'}]
          },
          {
            badge:'第 2 步', headline:'PERI_GRx_TIMEOUT_CTL 到期，硬件强制返回总线错误！',
            plain:'芯片不会让你永远傻等——外设总线桥的“超时闹钟”一响，直接把 CM4 踢进 BusFault / HardFault 异常！',
            pro:'经核实（TRAVEO T2G Architecture TRM）：访问未使能时钟的外设组会由外设组超时计数器（PERI_GRx_TIMEOUT_CTL）触发总线错误响应，直接引发 CM4 BusFault（未单独使能则升级为 HardFault）。',
            states:{cm4:'err',ipc:'',intr:'',cm0:'',bus:'err'},
            nodeNote:{cm4:'跳入 HardFault!',bus:'返回 AHB Error!'},
            metrics:[{k:'外设组时钟',v:'DISABLED (0)',cls:'bad'},{k:'总线响应',v:'AHB ERROR',cls:'bad'},{k:'CM4 异常',v:'BusFault → HardFault',cls:'bad'},{k:'修复',v:'先开时钟/分频再读寄存器',cls:'ok'}]
          }
        ]
      }
    ]
  };

  /* =====================================================================
   * 2. c04 · 上电四棒接力动画（Reset → ROM → Flash Boot → CM0+ → CM4）
   * ===================================================================== */
  var CFG_C04 = {
    title: '⚡ 互动动画：上电启动“四棒接力”与启动失败排障',
    subtitle: '把上电启动看成 4×100 米接力赛：切换不同剧本，亲眼看 TOC2 时钟配置、坏晶振、未清 SRAM 如何改变结局',
    nodes: [
      {id:'rst', tag:'起跑枪', title:'POR / XRES',  sub:'电源达标，释放复位'},
      {id:'rom', tag:'第一棒', title:'ROM Boot',    sub:'CM0+ 查生命周期/校验'},
      {id:'fb',  tag:'第二棒', title:'Flash Boot',  sub:'读 TOC2 / 监听窗口'},
      {id:'c0',  tag:'第三棒', title:'CM0+ 用户代码', sub:'清 SRAM / 读状态 / 放行 CM4'},
      {id:'c4',  tag:'第四棒', title:'CM4F main()',  sub:'AUTOSAR OS 与主业务'}
    ],
    scenarios: [
      {
        label: '✓ 标准启动（出厂默认 TOC2=100 MHz + 20 ms 监听）',
        short: '正常四棒接力',
        steps: [
          {
            badge:'第 0 棒', headline:'电源越过 BOD 阈值，复位松开，CM4 先睡大觉',
            plain:'上电瞬间芯片只叫醒“大管家 CM0+”，主力选手 CM4 还被按在复位线里睡觉，时钟默认内部 8 MHz IMO，压根不看外部晶振。',
            pro:'硬件复位后 CM0+ 从 ROM 0x0000_0000 起跑，CM4 处于 Reset 保持态（CPUSS_CM4_PWR_CTL.PWR_MODE=RESET）。',
            states:{rst:'active',rom:'',fb:'',c0:'',c4:''},
            metrics:[{k:'当前活跃核',v:'CM0+ (CM4 复位中)'},{k:'当前时钟',v:'IMO 8 MHz'},{k:'IPC[2].DATA0',v:'未写入'},{k:'总耗时',v:'0 ms'}]
          },
          {
            badge:'第一棒', headline:'ROM Boot 检查芯片身份与安全状态',
            plain:'第一棒是出厂刻死在芯片里的 ROM 程序：核对芯片修调值、eFuse 生命周期，并把 CM0+ 提速到 100 MHz，同时会清零 SRAM 末尾 2 KB。',
            pro:'ROM Boot 校验 SFlash 关键配置并配置内部时钟至 100 MHz；按官方 Errata [138]，ROM Boot 会无条件清零 SRAM 末尾 2 KB，链接脚本务必避开末尾 6 KB。',
            states:{rst:'done',rom:'active',fb:'',c0:'',c4:''},
            metrics:[{k:'当前活跃核',v:'CM0+ (ROM Boot)'},{k:'当前时钟',v:'100 MHz (IMO+FLL/PLL)'},{k:'IPC[2].DATA0',v:'待写'},{k:'总耗时',v:'~0.5 ms'}]
          },
          {
            badge:'第二棒', headline:'Flash Boot 读 TOC2，等 20 ms 监听窗口，交棒！',
            plain:'第二棒读 SFlash 里的目录表 TOC2：默认停 20 ms 问“有没有调试器要连我？”，没人搭理就把“交棒成功码 0xA100_0100”放进 IPC[2]，跳进用户 CM0+ 代码！',
            pro:'Body Entry 默认 TOC2_FLAGS.CLOCK_CONFIG=3（沿用 100 MHz）、LISTEN_WINDOW=0（20 ms）；交棒前将 CY_FB_STATUS_SUCCESS (0xA100_0100) 写入 IPC_STRUCT[2].DATA0 (0x4022_004C)。',
            states:{rst:'done',rom:'done',fb:'active',c0:'',c4:''},
            nodeNote:{fb:'20 ms 监听 → 写 0xA100_0100'},
            metrics:[{k:'当前活跃核',v:'CM0+ (Flash Boot)'},{k:'当前时钟',v:'100 MHz (沿用)',cls:'ok'},{k:'IPC[2].DATA0',v:'0xA100_0100',cls:'ok'},{k:'总耗时',v:'~21 ms'}]
          },
          {
            badge:'第三棒', headline:'CM0+ 用户入口：先读状态 → 32 位清 SRAM → 叫醒 CM4',
            plain:'CM0+ 刚接棒必须立刻干三件事：① 趁没被覆盖赶紧抄下 IPC[2] 启动码；② 用 32 位写把 SRAM 刷一遍初始化 ECC；③ 写 CM4 向量表并给 CM4 上电放行！',
            pro:'冷上电后 SRAM 的数据与 ECC 位均随机未定义，必须在首次读栈/变量前按 32/64 位写全量初始化，否则立即触发 SRAM ECC 错误。',
            states:{rst:'done',rom:'done',fb:'done',c0:'active',c4:''},
            nodeNote:{c0:'初始化 SRAM ECC → 启动 CM4'},
            metrics:[{k:'当前活跃核',v:'CM0+ 用户代码',cls:'ok'},{k:'SRAM ECC',v:'已全量 32 位清零',cls:'ok'},{k:'IPC[2].DATA0',v:'已备份 0xA100_0100',cls:'ok'},{k:'总耗时',v:'~22 ms'}]
          },
          {
            badge:'第四棒', headline:'CM4F 醒来，切 160 MHz 主频，启动 AUTOSAR OS',
            plain:'主力选手 CM4F 接棒起跑，此时才去打开外部 16 MHz 晶振（ECO）并倍频到 160 MHz，开始跑通信、诊断和应用业务！',
            pro:'CM4 从 CPUSS_CM4_VECTOR_TABLE_BASE 加载 MSP 与 Reset_Handler，经 EcuM_Init → Mcu_InitClock → StartOS 进入常规调度。',
            states:{rst:'done',rom:'done',fb:'done',c0:'done',c4:'active'},
            metrics:[{k:'当前活跃核',v:'CM0+ & CM4F 双核在线',cls:'ok'},{k:'CM4 主频',v:'160 MHz (ECO+PLL)',cls:'ok'},{k:'SBC 喂狗',v:'期限内首次喂狗',cls:'ok'},{k:'状态',v:'启动成功!',cls:'ok'}]
          }
        ]
      },
      {
        label: '✓ 破除迷思：外部 16 MHz 晶振焊坏了也能进 main()！',
        short: '坏晶振照常启动',
        steps: [
          {
            badge:'第 1 拍', headline:'上电时外部 ECO 晶振断路/未起振',
            plain:'很多新手一旦程序跑不起来第一反应就换晶振——其实前 3 棒全程只用芯片肚子里自带的 8 MHz 内部振荡器 IMO！',
            pro:'ROM Boot 与 Flash Boot 完全不依赖外部 ECO，哪怕晶振脚完全悬空，CM0+ 也能 100% 顺利抵达用户代码。',
            states:{rst:'done',rom:'done',fb:'done',c0:'active',c4:''},
            nodeNote:{c0:'已顺利到达 CM0+ 入口!'},
            metrics:[{k:'外部 ECO 晶振',v:'损坏 / 停振',cls:'bad'},{k:'ROM/Flash Boot',v:'正常通过 (用 IMO)',cls:'ok'},{k:'CM0+ 入口',v:'已抵达!',cls:'ok'},{k:'排查结论',v:'启动失败别先怪晶振'}]
          },
          {
            badge:'第 2 拍', headline:'直到 Mcu_InitClock 等 ECO 稳定才卡住',
            plain:'直到用户软件自己去打开 ECO 并死等“起振完成标志”时，程序才真正卡死在这里，或者被迫退回 IMO 导致 CAN 波特率全偏！',
            pro:'排障黄金法则：进不了 Reset_Handler 查供电/复位/TOC2/向量表；进去了却在 Mcu_InitClock 卡死或 CAN 乱码，再拿示波器测 ECO_IN/OUT。',
            states:{rst:'done',rom:'done',fb:'done',c0:'done',c4:'warn'},
            nodeNote:{c4:'卡在等待 ECO_OK!'},
            metrics:[{k:'故障位置',v:'Mcu_InitClock() 等 ECO',cls:'warn'},{k:'CAN 波特率',v:'若退回 IMO 则偏差超限',cls:'bad'},{k:'调试器连接',v:'可正常连上并停在循环里',cls:'ok'},{k:'修复',v:'测负载电容/焊接/驱动强度',cls:'ok'}]
          }
        ]
      },
      {
        label: '⚠ 踩坑：冷上电未清 SRAM 直接用栈 → 瞬间 ECC Fault',
        short: '未清 SRAM 触发 ECC',
        danger: true,
        steps: [
          {
            badge:'第 1 拍', headline:'冷上电后 SRAM 全是随机乱码 + 随机 ECC 校验位',
            plain:'刚通电的 SRAM 就像一张沾满污渍的草稿纸：数据位和旁边的 ECC 校验位对不上号！',
            pro:'CYT2BL SRAM 带 32+7 位 SECDED ECC，上电复位（POR）不会自动擦干净全部用户 SRAM。',
            states:{rst:'done',rom:'done',fb:'done',c0:'warn',c4:''},
            metrics:[{k:'SRAM 内容',v:'随机未知值',cls:'bad'},{k:'ECC 校验位',v:'与数据不匹配!',cls:'bad'},{k:'当前操作',v:'准备进入 C 函数'},{k:'风险',v:'一读就炸',cls:'bad'}]
          },
          {
            badge:'第 2 拍', headline:'启动代码还没刷 SRAM 就调用 C 函数/读全局变量',
            plain:'C 函数一入口就做 8/16 位读改写或从栈弹数据，硬件 ECC 引擎一算：“校验位完全不对！”，立刻拉响双比特错误报警！',
            pro:'字节/半字写会触发读-改-写（RMW），只要该 32 位字此前未做过全字写入，硬件立刻报 2-bit ECC 错误并触发 BusFault/HardFault。',
            states:{rst:'done',rom:'done',fb:'done',c0:'err',c4:''},
            nodeNote:{c0:'触发 SRAM ECC HardFault!'},
            metrics:[{k:'错误类型',v:'SRAM 2-bit ECC Fault',cls:'bad'},{k:'现象',v:'冷上电必死，热复位却正常!',cls:'bad'},{k:'为什么热复位好',v:'热复位保留了上次的 ECC',cls:'warn'},{k:'修复',v:'汇编先 32 位写满整个 SRAM',cls:'ok'}]
          }
        ]
      }
    ]
  };

  /* =====================================================================
   * 3. c05 · 时钟树信号流 + Flash Wait State & 超频踩坑实验室
   * ===================================================================== */
  function mountC05Lab(container){
    if (!container) return;
    var state = {
      src: 'eco',        // imo | eco
      targetMhz: 160,    // 8 | 80 | 100 | 160
      ws: 1,             // 0 | 1
      seq: 'safe'        // safe | wrong_ws | kill_imo
    };

    function render(){
      var isEco = state.src === 'eco';
      var fMhz = state.targetMhz;
      var wsNeed = fMhz > 100 ? 1 : 0;
      var fastMhz = fMhz;
      var slowMhz = fMhz >= 100 ? Math.round(fMhz / 2) : fMhz;
      var periMhz = slowMhz;
      var crash = false, warnMsg = '', proMsg = '', badge = '✓ 时钟树稳定运行', lvl = '';

      if (state.seq === 'kill_imo'){
        crash = true; lvl = 'err'; badge = '💥 芯片立刻死机！';
        warnMsg = '你在 PLL 还没锁定切过去之前，就把当前正在供血的 IMO(8 MHz) 关掉了！CPU 瞬间没了心跳，连下一条指令都执行不了，只能硬件复位救回。';
        proMsg = '铁律：任何时钟切换必须“先开新源 → 等 LOCK/稳定 → 切 MUX → 最后才考虑关旧源”；另外 IMO 是芯片安全回退基石，Active 模式下通常不建议关闭。';
      } else if (state.seq === 'wrong_ws' && fMhz > 100){
        crash = true; lvl = 'err'; badge = '💥 Flash 取指 HardFault！';
        warnMsg = '你先让 CLK_HF0 飙到了 ' + fMhz + ' MHz，却把 Flash 等待周期 MAIN_WS 留在 0！Flash 物理读取跟不上 160 MHz 的节奏，CPU 读出一堆错乱指令，瞬间跑飞进 HardFault！';
        proMsg = '经核实（CYT2BL Datasheet / Architecture TRM）：CLK_HF0 ≤ 100 MHz 时 MAIN_WS 可设为 0；100–160 MHz 必须为 1 WS。升频前必须先写大 MAIN_WS 并读回确认，降频后才能调小！';
      } else if (state.ws < wsNeed){
        crash = true; lvl = 'err'; badge = '💥 等待周期不足（WS=0 < 要求 1）';
        warnMsg = '当前目标频率 ' + fMhz + ' MHz 超过了 100 MHz 红线，但你手动选了 MAIN_WS = 0！实际硬件会在取指时读出乱码触发异常。请把 MAIN_WS 调到 1。';
        proMsg = 'FLASHC_FLASH_CTL.MAIN_WS[3:0]：CYT2B 家族 ≤ 100 MHz 需 0 WS，> 100 MHz 至 160 MHz 需 1 WS。';
      } else if (!isEco && fMhz === 160){
        lvl = 'warn'; badge = '⚠ 频率达标但精度差（CAN 不建议）';
        warnMsg = '仅靠片内 IMO(±2%) 倍频到 160 MHz 虽然能跑，但频率漂移远大于 CAN FD 要求的 ±0.5% 精度，上总线会疯狂报 CRC/位错误！';
        proMsg = '高速 CAN FD / 精准定时器务必选用外部 16 MHz ECO 晶体作为 PLL0 参考源（典型精度 ±30~50 ppm）。';
      } else {
        warnMsg = '完美！' + (isEco ? '16 MHz 外部晶体 ECO' : '8 MHz 内部 IMO') +
          ' 驱动 PLL/FLL 输出 ' + fMhz + ' MHz 给 CLK_HF0，CM4 跑在 ' + fastMhz + ' MHz，CM0+ 与外设总线自动分频到 ' + slowMhz + ' MHz，Flash 等待周期 WS=' + state.ws + ' 完全满足时序！';
        proMsg = 'CYT2BL 关键上限：CM4 (CLK_FAST) ≤ 160 MHz，CM0+ (CLK_SLOW) ≤ 100 MHz（典型 80 MHz），CLK_PERI ≤ 100 MHz（典型 80 MHz）；升频先加 WS，降频后减 WS。';
      }

      container.innerHTML =
        '<div class="v2-lab-head"><div>' +
          '<h3 class="v2-lab-title">⚡ 互动时钟树沙盒：调主频、改 Flash 等待周期、模拟“先升频后改 WS”必炸现场</h3>' +
          '<p class="v2-lab-sub">试着切换上方顺序或把频率拉到 160 MHz 却保持 WS=0，亲眼看芯片何时正常、何时 CAN 乱码、何时立刻 HardFault</p>' +
        '</div></div>' +
        '<div class="v2-tabs">' +
          '<button type="button" class="v2-tab' + (state.seq==='safe'?' active':'') + '" data-seq="safe">✓ 正确顺序：先改 WS → 锁 PLL → 再切换</button>' +
          '<button type="button" class="v2-tab danger' + (state.seq==='wrong_ws'?' active':'') + '" data-seq="wrong_ws">💥 踩坑 1：先飙 160 MHz 再改 WS</button>' +
          '<button type="button" class="v2-tab danger' + (state.seq==='kill_imo'?' active':'') + '" data-seq="kill_imo">💥 踩坑 2：切前先关 IMO</button>' +
        '</div>' +
        '<div class="v2-sliders">' +
          '<label>时钟源：<select data-k="src">' +
            '<option value="eco"' + (isEco?' selected':'') + '>外部晶体 ECO (16 MHz, ±50 ppm)</option>' +
            '<option value="imo"' + (!isEco?' selected':'') + '>内部振荡 IMO (8 MHz, ±2%)</option>' +
          '</select></label>' +
          '<label>目标 CLK_HF0：<select data-k="targetMhz">' +
            '<option value="8"' + (fMhz===8?' selected':'') + '>8 MHz (直通)</option>' +
            '<option value="80"' + (fMhz===80?' selected':'') + '>80 MHz (中速)</option>' +
            '<option value="100"' + (fMhz===100?' selected':'') + '>100 MHz (FLL/临界)</option>' +
            '<option value="160"' + (fMhz===160?' selected':'') + '>160 MHz (满血 PLL0)</option>' +
          '</select></label>' +
          '<label>FLASHC MAIN_WS：<select data-k="ws">' +
            '<option value="0"' + (state.ws===0?' selected':'') + '>0 WS (≤100 MHz)</option>' +
            '<option value="1"' + (state.ws===1?' selected':'') + '>1 WS (100–160 MHz)</option>' +
          '</select></label>' +
        '</div>' +
        '<div class="v2-stage">' +
          '<div class="v2-node ' + (state.seq==='kill_imo'?'err':'done') + '">' +
            '<div class="v2-node-k">1. 参考源</div>' +
            '<div class="v2-node-v">' + (isEco ? 'ECO 16 MHz' : 'IMO 8 MHz') + '</div>' +
            '<div class="v2-node-d">' + (state.seq==='kill_imo' ? '当前时钟被误关!' : (isEco ? '±50 ppm 高精度' : '±2% 仅适合启动')) + '</div>' +
          '</div>' +
          '<div class="v2-node ' + (crash?'err':'active') + '">' +
            '<div class="v2-node-k">2. 倍频器</div>' +
            '<div class="v2-node-v">' + (fMhz===8 ? '直通 (旁路)' : (fMhz===100 ? 'FLL 100 MHz' : 'PLL0 ' + fMhz + ' MHz')) + '</div>' +
            '<div class="v2-node-d">' + (state.seq==='kill_imo' ? 'CPU 已停止响应' : '已锁定 LOCK=1') + '</div>' +
          '</div>' +
          '<div class="v2-node ' + (crash?'err':(!isEco && fMhz===160 ? 'warn' : 'done')) + '">' +
            '<div class="v2-node-k">3. 根时钟</div>' +
            '<div class="v2-node-v">CLK_HF0 = ' + fMhz + ' MHz</div>' +
            '<div class="v2-node-d">Flash MAIN_WS = ' + state.ws + ' (要求 ≥ ' + wsNeed + ')</div>' +
          '</div>' +
          '<div class="v2-node ' + (crash?'err':'done') + '">' +
            '<div class="v2-node-k">4. CM4 快核</div>' +
            '<div class="v2-node-v">CLK_FAST = ' + fastMhz + ' MHz</div>' +
            '<div class="v2-node-d">上限 160 MHz</div>' +
          '</div>' +
          '<div class="v2-node ' + (crash?'err':'done') + '">' +
            '<div class="v2-node-k">5. CM0+ &amp; 外设</div>' +
            '<div class="v2-node-v">SLOW/PERI = ' + slowMhz + ' MHz</div>' +
            '<div class="v2-node-d">上限 100 MHz</div>' +
          '</div>' +
        '</div>' +
        '<div class="v2-metrics">' +
          '<div class="v2-metric"><span class="mk">CAN FD 时钟精度</span><span class="mv ' + (isEco?'ok':'bad') + '">' + (isEco?'±0.005% (合格)':'±2.0% (超标!)') + '</span></div>' +
          '<div class="v2-metric"><span class="mk">Flash 取指安全</span><span class="mv ' + (crash?'bad':'ok') + '">' + (crash?'违例 / 崩塌!':'时序安全') + '</span></div>' +
          '<div class="v2-metric"><span class="mk">16-bit 分频器输入</span><span class="mv">' + periMhz + ' MHz</span></div>' +
          '<div class="v2-metric"><span class="mk">每微秒 CM4 拍数</span><span class="mv">' + fastMhz + ' cycles/µs</span></div>' +
        '</div>' +
        '<div class="v2-explain ' + lvl + '" aria-live="polite">' +
          '<span class="v2-ex-tag">' + badge + '</span><br>' +
          '<span>' + esc(warnMsg) + '</span>' +
          '<div class="v2-ex-pro"><strong>专家视角：</strong>' + esc(proMsg) + '</div>' +
        '</div>';

      container.querySelectorAll('[data-seq]').forEach(function(b){
        b.addEventListener('click', function(){
          state.seq = b.getAttribute('data-seq');
          if (state.seq === 'wrong_ws'){ state.targetMhz = 160; state.ws = 0; }
          if (state.seq === 'safe' && state.targetMhz > 100){ state.ws = 1; }
          render();
        });
      });
      container.querySelectorAll('select[data-k]').forEach(function(sel){
        sel.addEventListener('change', function(){
          var k = sel.getAttribute('data-k');
          var v = sel.value;
          state[k] = (k === 'src') ? v : parseInt(v, 10);
          if (state.seq === 'wrong_ws' && state.ws >= 1) state.seq = 'safe';
          render();
        });
      });
    }
    render();
  }

  /* =====================================================================
   * 4. c07 · NVIC 抢占嵌套 + 硬件 8 寄存器压栈 + CFSR/ACTLR 排障动画
   * ===================================================================== */
  var CFG_C07 = {
    title: '⚡ 互动动画：NVIC 中断抢占、自动压栈与“非精确 BusFault”现形记',
    subtitle: '亲眼看清硬件如何 12 拍自动存 8 个寄存器、高优先级如何插队打断低优先级，以及如何用 ACTLR.DISDEFWBUF 抓获隐身凶手',
    nodes: [
      {id:'src',  tag:'系统源',   title:'240+ 外设中断', sub:'CAN / GPIO / Timer'},
      {id:'mux',  tag:'芯片路由', title:'CPUSS 路由矩阵', sub:'映射到内核 IRQ'},
      {id:'nvic', tag:'内核裁判', title:'CM4 NVIC',       sub:'数字越小优先级越高'},
      {id:'stk',  tag:'硬件栈帧', title:'MSP / PSP 栈',   sub:'自动压 R0-R3,R12,LR,PC,xPSR'},
      {id:'cpu',  tag:'当前执行', title:'CM4F 流水线',    sub:'Thread / Handler'}
    ],
    scenarios: [
      {
        label: '✓ 中断抢占与尾链（低优先被高优先插队）',
        short: '嵌套 + 尾链',
        steps: [
          {
            badge:'第 1 拍', headline:'主程序安静运行（Thread 模式）',
            plain:'CPU 正在客厅悠闲看电视（运行 main 主循环 / 普通任务），手里用着 PSP 栈。',
            pro:'当前处于 Thread Mode，无活跃异常（IPSR = 0）。',
            states:{src:'',mux:'',nvic:'',stk:'done',cpu:'active'},
            nodeNote:{cpu:'Thread: main()'},
            metrics:[{k:'当前模式',v:'Thread Mode'},{k:'活跃 ISR',v:'无 (IPSR=0)'},{k:'栈深度',v:'0 帧'},{k:'关键规则',v:'数值越小越优先'}]
          },
          {
            badge:'第 2 拍', headline:'CAN 接收中断到达（优先级 5）→ 硬件自动压栈！',
            plain:'快递员敲门（CAN RX 优先级 5）：CPU 一边把遥控器/书签（8 个寄存器）自动塞进兜里（压栈），一边直奔门口处理 CAN 报文。',
            pro:'硬件自动将 R0–R3、R12、LR、PC、xPSR 共 8 字压栈，并在 LR 写入 EXC_RETURN（如 0xFFFF_FFF9），耗时仅约 12 拍。',
            states:{src:'active',mux:'active',nvic:'active',stk:'active',cpu:'active'},
            nodeNote:{src:'CAN RX (Prio=5)',stk:'压栈第 1 帧 (8 字)',cpu:'Handler: CAN_ISR'},
            metrics:[{k:'当前模式',v:'Handler (CAN Prio=5)',cls:'warn'},{k:'硬件压栈',v:'8 寄存器入栈'},{k:'栈深度',v:'1 帧 (32 B)'},{k:'LR (EXC_RETURN)',v:'0xFFFF_FFF9'}]
          },
          {
            badge:'第 3 拍', headline:'紧急故障中断（优先级 1）半路杀出 → 抢占嵌套！',
            plain:'CAN 快递还没签完，厨房着火报警响了（故障中断优先级 1 < 5）！CPU 立刻把快递进度再次压栈，转身冲进厨房救火！',
            pro:'高抢占优先级（数值 1 < 5）直接打断低优先级 ISR，硬件二次压栈 8 字，这就是中断嵌套（Nesting）。',
            states:{src:'err',mux:'active',nvic:'err',stk:'warn',cpu:'err'},
            nodeNote:{src:'Fault IRQ (Prio=1!)',nvic:'1 < 5 立即抢占!',stk:'压栈第 2 帧 (64 B)',cpu:'Handler: FAULT_ISR'},
            metrics:[{k:'当前模式',v:'Handler (Fault Prio=1)',cls:'bad'},{k:'抢占判定',v:'1 < 5 → 抢占成功!',cls:'warn'},{k:'栈深度',v:'2 帧 (64 B)',cls:'warn'},{k:'注意',v:'嵌套深小心爆 MSP 栈'}]
          },
          {
            badge:'第 4 拍', headline:'紧急中断完毕，若此时有同级待处理中断则触发“尾链”',
            plain:'火灭了！硬件把第 2 帧弹栈，瞬间无缝回到刚才被打断的 CAN_ISR 继续签收；若当时还有另一个排队中断，硬件甚至不弹栈直接切过去（省一半时间，叫 Tail-Chaining）。',
            pro:'Tail-Chaining 跳过“弹栈→再压栈”，直接从上一个 ISR 跳下一个挂起 ISR（仅约 6 拍），极大降低实时抖动。',
            states:{src:'done',mux:'done',nvic:'done',stk:'active',cpu:'active'},
            nodeNote:{stk:'弹出第 2 帧 → 剩 1 帧',cpu:'恢复执行 CAN_ISR'},
            metrics:[{k:'当前模式',v:'Handler (CAN Prio=5)',cls:'ok'},{k:'尾链优化',v:'省去多余压弹栈',cls:'ok'},{k:'栈深度',v:'1 帧 (32 B)'},{k:'下一步',v:'CAN 完成返回 main'}]
          },
          {
            badge:'第 5 拍', headline:'CAN_ISR 执行 BX LR，自动弹栈，完美回到 main()',
            plain:'快递签完，硬件自动把最初的书签还原，客厅电视从刚才暂停的那一帧继续播放，main() 浑然不知中间发生了两次插队。',
            pro:'写 EXC_RETURN 到 PC 触发硬件出栈，自动恢复 R0–R3、R12、LR、PC 与 xPSR，回到 Thread 模式。',
            states:{src:'done',mux:'done',nvic:'done',stk:'done',cpu:'done'},
            nodeNote:{stk:'栈帧清空 (0 帧)',cpu:'回到 Thread: main()'},
            metrics:[{k:'当前模式',v:'Thread Mode',cls:'ok'},{k:'活跃 ISR',v:'无 (IPSR=0)',cls:'ok'},{k:'栈深度',v:'0 帧',cls:'ok'},{k:'结果',v:'零数据损坏',cls:'ok'}]
          }
        ]
      },
      {
        label: '🔍 专家排障：IMPRECISERR 非精确总线错 → 开 ACTLR 现形！',
        short: 'CFSR + ACTLR 破案',
        danger: true,
        steps: [
          {
            badge:'案发现场', headline:'向非法/未开时钟地址写数据，写缓冲让 CPU 提前跑远了',
            plain:'指令 A 往一个坏地址写了个数，因为 CPU 带“异步写缓冲”，扔进快递柜就继续往下跑了 3 条指令，等总线报错时压栈的 PC 已经指着无辜的指令 D！',
            pro:'此时 CFSR(0xE000_ED28) 中 BFSR.IMPRECISERR(bit10)=1，BFARVALID=0，栈里的 PC 并非真正凶手，这就是“单步调试就消失、全速就偶发 HardFault”的经典元凶。',
            states:{src:'err',mux:'',nvic:'err',stk:'err',cpu:'err'},
            nodeNote:{stk:'压栈 PC = 无辜指令 D!',cpu:'HardFault (IMPRECISERR)'},
            metrics:[{k:'CFSR (0xE000ED28)',v:'0x0000_0400 (IMPRECISERR)',cls:'bad'},{k:'BFARVALID',v:'0 (地址无效!)',cls:'bad'},{k:'栈中 PC',v:'已漂移到后面指令',cls:'warn'},{k:'单步调试',v:'错误神奇消失!',cls:'warn'}]
          },
          {
            badge:'神级抓凶', headline:'临时置位 ACTLR.DISDEFWBUF = 1（关闭默认写缓冲）',
            plain:'调试阶段给系统控制寄存器下一道命令：“送完每件快递必须当场等签收，不许扔快递柜！”',
            pro:'在调试初始化写 *(volatile uint32_t*)0xE000E008 |= (1u << 1);（Armv7-M ACTLR.DISDEFWBUF），强制所有写操作同步完成。',
            states:{src:'warn',mux:'',nvic:'active',stk:'active',cpu:'active'},
            nodeNote:{cpu:'ACTLR.DISDEFWBUF = 1'},
            metrics:[{k:'ACTLR (0xE000E008)',v:'bit1 = 1 (禁写缓冲)',cls:'ok'},{k:'总线行为',v:'同步等待每次写应答'},{k:'性能影响',v:'仅调试期微降'},{k:'准备状态',v:'复现故障中...'}]
          },
          {
            badge:'人赃并获', headline:'再次复现：精准抓获 PRECISERR + 精确 PC + BFAR 地址！',
            plain:'这回指令 A 刚一写坏地址就当场被按住！打开 CFSR 和 BFAR，凶手代码行号（PC）和它试图写的坏寄存器地址（BFAR）一字不差摆在眼前！',
            pro:'此时 BFSR.PRECISERR(bit9)=1 且 BFARVALID(bit15)=1；读取 BFAR(0xE000_ED38) 即得精确出错地址，栈中 PC 精准指向肇事指令！破案后记得恢复 ACTLR。',
            states:{src:'done',mux:'done',nvic:'done',stk:'done',cpu:'done'},
            nodeNote:{stk:'栈 PC = 精准凶手指令 A!',cpu:'BFAR = 精准坏地址!'},
            metrics:[{k:'CFSR',v:'0x0000_8200 (PRECISERR+BFARV)',cls:'ok'},{k:'BFAR (0xE000ED38)',v:'0x4060_0010 (锁定!)',cls:'ok'},{k:'栈中 PC',v:'精准命中肇事行!',cls:'ok'},{k:'结论',v:'10 秒定位根因',cls:'ok'}]
          }
        ]
      }
    ]
  };

  /* =====================================================================
   * 5. a00 · AUTOSAR 四层“写字楼隔离”信号穿越动画
   * ===================================================================== */
  var CFG_A00 = {
    title: '⚡ 互动动画：AUTOSAR “四层写字楼”——一次车速控制如何优雅穿越',
    subtitle: '把 AUTOSAR 想象成一栋四层写字楼：老板(ASW)只提需求、电梯(RTE)传话、物业(BSW)管通信存储、配电房(MCAL)直接扳芯片开关',
    nodes: [
      {id:'asw',  tag:'顶楼 · 老板', title:'ASW 应用软件',    sub:'车灯/车门/控制算法'},
      {id:'rte',  tag:'电梯 · 传话', title:'RTE 运行时环境',  sub:'解耦胶水 / 零硬件依赖'},
      {id:'srv',  tag:'3楼 · 物业',  title:'Services & EcuAb',sub:'Com / Dcm / NvM / CanIf'},
      {id:'mcal', tag:'1楼 · 电工',  title:'MCAL 芯片驱动',   sub:'Can / Dio / Spi / Fls'},
      {id:'hw',   tag:'地下 · 硬件', title:'CYT2BL 硅片引脚', sub:'真实寄存器与铜线'}
    ],
    scenarios: [
      {
        label: '✓ 标准分层：按键点亮告警灯（完全解耦）',
        short: '优雅穿层',
        steps: [
          {
            badge:'第 1 步', headline:'顶楼老板（ASW）发出纯业务指令：“点亮告警灯！”',
            plain:'老板只管业务（车速超限→亮灯），压根不知道灯焊在芯片哪个引脚、高电平亮还是低电平亮，只调一句 Rte_Call_WarnLamp_Set(ON)。',
            pro:'ASW 只通过标准化的 Port / Interface 与 RTE 交互，代码里禁止出现任何芯片头文件或寄存器宏。',
            states:{asw:'active',rte:'',srv:'',mcal:'',hw:''},
            nodeNote:{asw:'Rte_Call_WarnLamp_Set(ON)'},
            metrics:[{k:'当前层级',v:'ASW (应用层)'},{k:'代码依赖芯片?',v:'零依赖!',cls:'ok'},{k:'调用接口',v:'Rte_Call_*()'},{k:'可移植性',v:'换芯片 0 行改动',cls:'ok'}]
          },
          {
            badge:'第 2 步', headline:'传话电梯（RTE）把业务请求精准路由给物业',
            plain:'RTE 是工具自动生成的“接线总机”：查配置表知道 WarnLamp 归 IoHwAb（IO 硬件抽象层）管，直接转交下去。',
            pro:'RTE 根据 ARXML 端口连接关系生成静态函数/宏映射，把应用层的逻辑名转换成 BSW 调用。',
            states:{asw:'done',rte:'active',srv:'',mcal:'',hw:''},
            nodeNote:{rte:'路由至 IoHwAb_SetWarnLamp'},
            metrics:[{k:'当前层级',v:'RTE (自动生成)'},{k:'耗时开销',v:'常优化为内联/直调',cls:'ok'},{k:'隔离价值',v:'屏蔽核内/跨核差异'},{k:'手工修改?',v:'严禁手改生成代码'}]
          },
          {
            badge:'第 3 步', headline:'物业硬件抽象层（EcuAb）翻译“电路板极性”',
            plain:'IoHwAb 知道这块板子是“低电平点亮”且挂在 DIO 通道 12，于是把业务上的 ON 翻译成电气上的 STD_LOW！',
            pro:'EcuAb（如 IoHwAb/CanIf/Fee）负责屏蔽电路板外围连接、极性反相、外部收发器芯片差异。',
            states:{asw:'done',rte:'done',srv:'active',mcal:'',hw:''},
            nodeNote:{srv:'ON → STD_LOW (通道 12)'},
            metrics:[{k:'当前层级',v:'BSW · EcuAb (IoHwAb)'},{k:'逻辑→电平',v:'ON ⇒ STD_LOW (低有效)'},{k:'改板极性时',v:'只改此层配置',cls:'ok'},{k:'下层调用',v:'Dio_WriteChannel()'}]
          },
          {
            badge:'第 4 步', headline:'一楼电工（MCAL）按 CYT2BL 寄存器手册写硬件',
            plain:'MCAL 的 Dio 驱动知道通道 12 对应 CYT2BL 的 P6.3，于是精准操作 GPIO_PRT6_OUT_CLR 寄存器把电压拉低！',
            pro:'MCAL（Microcontroller Abstraction Layer）是唯一直接碰芯片寄存器的标准层，由芯片原厂（如 Infineon）提供。',
            states:{asw:'done',rte:'done',srv:'done',mcal:'active',hw:'active'},
            nodeNote:{mcal:'写 GPIO_PRT6_OUT_CLR',hw:'P6.3 = 0 V → 灯亮!'},
            metrics:[{k:'当前层级',v:'MCAL (Dio) → CYT2BL'},{k:'硬件操作',v:'GPIO_PRT6_OUT_CLR = 1<<3'},{k:'引脚结果',v:'告警灯成功点亮!',cls:'ok'},{k:'架构得分',v:'100% 符合规范',cls:'ok'}]
          }
        ]
      },
      {
        label: '✓ 实战收益：芯片从 CYT2BL 换到另一家 MCU 会怎样？',
        short: '换芯片实战',
        steps: [
          {
            badge:'换芯瞬间', headline:'只换 1 楼电工（MCAL）和地下硅片，上面三层稳如泰山！',
            plain:'假如明年缺芯要换芯片，因为老板(ASW)、电梯(RTE)、物业(Services/CanIf/Com)全没写死 CYT2BL 寄存器地址，你只需要换新芯片原厂的 MCAL 包并重配映射！',
            pro:'这就是车厂甘愿忍受 AUTOSAR 庞大配置工具链的根本原因：跨平台复用百万行应用与通信/诊断资产，大幅压低整车软件维护与认证成本。',
            states:{asw:'done',rte:'done',srv:'done',mcal:'warn',hw:'warn'},
            nodeNote:{asw:'0 行代码改动!',rte:'重新生成',srv:'0 行代码改动!',mcal:'替换为新芯片 MCAL',hw:'新 MCU 硬件'},
            metrics:[{k:'ASW 应用改动',v:'0%',cls:'ok'},{k:'Services/Com/Dcm',v:'0%',cls:'ok'},{k:'MCAL 驱动',v:'替换新芯片包',cls:'warn'},{k:'交付周期',v:'从 1 年缩至数周',cls:'ok'}]
          }
        ]
      },
      {
        label: '⚠ 反面教材：ASW 图省事直接写芯片寄存器',
        short: '越层直写灾难',
        danger: true,
        steps: [
          {
            badge:'一时爽', headline:'开发者在应用函数里直接写 *(uint32*)0x40310308 = 8;',
            plain:'老板直接冲进地下配电房掰电闸：看起来少写了 3 个文件，但物业和电工完全不知情！',
            pro:'违背分层原则直接操作外设寄存器，绕过 MCAL/EcuAb 的锁与状态机。',
            states:{asw:'err',rte:'warn',srv:'warn',mcal:'warn',hw:'err'},
            nodeNote:{asw:'直接硬编码寄存器地址!',hw:'状态冲突 / 不可移植'},
            metrics:[{k:'状态一致性',v:'与 Dio/Port 状态打架',cls:'bad'},{k:'换芯片/改引脚',v:'全工程 grep 改到哭',cls:'bad'},{k:'功能安全审计',v:'MPU 隔离直接拦截触发 Fault',cls:'bad'},{k:'正确做法',v:'老实走 RTE 或规范 CDD',cls:'ok'}]
          }
        ]
      }
    ]
  };

  /* =====================================================================
   * 6. a03 · CAN 通信栈 6 站全链路追踪 + CAN_BUSY 缓冲覆盖动画
   * ===================================================================== */
  var CFG_A03 = {
    title: '⚡ 互动动画：一条 CAN 信号 6 站接力与 CAN_BUSY 缓冲现场',
    subtitle: '追踪一个“车速信号”如何穿过 Com → PduR → CanIf → Can 驱动 → 硬件邮箱上总线，并亲眼看硬件邮箱满时 CanIf 如何救急',
    nodes: [
      {id:'com',  tag:'第 1 站', title:'Com 信号打包',   sub:'把信号塞进 8B PDU'},
      {id:'pdur', tag:'第 2 站', title:'PduR 路由器',    sub:'纯静态转发无缓冲'},
      {id:'cif',  tag:'第 3 站', title:'CanIf 接口层',   sub:'查 CAN ID / HTH / 缓冲'},
      {id:'can',  tag:'第 4 站', title:'Can MCAL 驱动',  sub:'写芯片 Message RAM'},
      {id:'bus',  tag:'第 5 站', title:'CAN 总线与确认', sub:'发完触发 TxConfirmation'}
    ],
    scenarios: [
      {
        label: '✓ 正常发送与确认全链路（6 步闭环）',
        short: '标准发送闭环',
        steps: [
          {
            badge:'第 1 站', headline:'Com 把“车速 = 88 km/h”塞进对应 I-PDU 的指定字节',
            plain:'应用层调用 Com_SendSignal，Com 按位偏移和大小端规则把数字放进 8 字节的快递盒（I-PDU），周期到了就把盒子递给路由器。',
            pro:'Com 负责信号级打包、字节序转换、信号更新位（UB）及发送模式触发（周期/事件），然后调用 PduR_ComTransmit()。',
            states:{com:'active',pdur:'',cif:'',can:'',bus:''},
            nodeNote:{com:'打包 8B I-PDU (0x0058)'},
            metrics:[{k:'当前 API',v:'Com_SendSignal → PduR_ComTransmit'},{k:'载荷',v:'8 Bytes I-PDU'},{k:'CAN ID',v:'Com 压根不知道'},{k:'返回值',v:'传递中'}]
          },
          {
            badge:'第 2 站', headline:'PduR 查路由表，0.1 秒直转 CanIf',
            plain:'PduR 是纯粹的“顺丰分拣台”：不拆箱也不关心里面装啥，看一眼编号就知道该发去 CAN 出口，立刻调 CanIf_Transmit。',
            pro:'PduR 把 Com 的 TxPduId 映射成 CanIf 的 TxPduId，1:1 直转调用 CanIf_Transmit()（服务号 0x49）。',
            states:{com:'done',pdur:'active',cif:'',can:'',bus:''},
            nodeNote:{pdur:'ID 映射 → CanIf_Transmit'},
            metrics:[{k:'当前 API',v:'CanIf_Transmit(TxPduId, info)'},{k:'路由类型',v:'1:1 通信接口路由'},{k:'是否缓存',v:'否 (直通)'},{k:'控制器状态',v:'CAN_CS_STARTED',cls:'ok'}]
          },
          {
            badge:'第 3 站', headline:'CanIf 贴上 CAN ID 运单，选中硬件发件箱 HTH',
            plain:'CanIf 先确认路通着（控制器 STARTED 且通道 ONLINE），再贴上 CAN ID=0x210 和回执单号 swPduHandle，交给底层 Can_Write。',
            pro:'SWS_CANIF_00317/00318：CanIf 查表组装 Can_PduType（含 swPduHandle、CAN ID、length、sdu），调用 Can_Write(Hth, &PduInfo)。',
            states:{com:'done',pdur:'done',cif:'active',can:'',bus:''},
            nodeNote:{cif:'贴 CAN ID=0x210, HTH=3'},
            metrics:[{k:'当前 API',v:'Can_Write(Hth=3, 0x210)'},{k:'swPduHandle',v:'保存用于发完回执'},{k:'通道模式',v:'CANIF_ONLINE',cls:'ok'},{k:'发送缓冲',v:'暂不需要'}]
          },
          {
            badge:'第 4 站', headline:'Can MCAL 驱动检查 HTH 空闲 → 写入 CYT2BL Message RAM',
            plain:'MCAL 驱动看 3 号硬件邮箱空着，把帧数据抄进芯片 CAN FD 模块的 Message RAM，拉动发送请求位（TXBAR），立刻返回 E_OK！',
            pro:'Can_Write 是非阻塞同步调用：只要成功写入硬件邮箱并触发发送即返回 E_OK，绝不原地死等总线发完。',
            states:{com:'done',pdur:'done',cif:'done',can:'active',bus:'active'},
            nodeNote:{can:'写入 TX Buffer → TXBAR=1',bus:'物理波形上总线!'},
            metrics:[{k:'Can_Write 返回',v:'E_OK',cls:'ok'},{k:'硬件动作',v:'仲裁获胜，发送帧'},{k:'耗时',v:'@500 kbps 约 0.25 ms'},{k:'下一步',v:'等待 TX 完成中断'}]
          },
          {
            badge:'第 5 站', headline:'总线发完 → 硬件中断一路回传 TxConfirmation(E_OK)',
            plain:'对端节点回 ACK 后，CAN 硬件触发发送完成中断：Can 驱动喊 CanIf，CanIf 带上 result=E_OK 喊 PduR 和 Com：“0x210 签收成功！”',
            pro:'已按 AUTOSAR R22-11 核实：CanIf_TxConfirmation(swPduHandle) 向上转发给 PduR/Com 时传 result = E_OK（SWS_CANIF_00439）；若期间切入 CAN_CS_STOPPED 清理未发缓冲则传 E_NOT_OK（SWS_CANIF_00739）。',
            states:{com:'done',pdur:'done',cif:'done',can:'done',bus:'done'},
            nodeNote:{bus:'ACK ✓ → TxConfirmation(E_OK)'},
            metrics:[{k:'确认链',v:'Can → CanIf → PduR → Com',cls:'ok'},{k:'result 取值',v:'E_OK (SWS_CANIF_00439)',cls:'ok'},{k:'上下文',v:'TX ISR 或轮询 MainFunction'},{k:'全链路',v:'闭环完成!',cls:'ok'}]
          }
        ]
      },
      {
        label: '⚠ 经典场景：硬件邮箱满返回 CAN_BUSY → CanIf 缓冲覆写与补发',
        short: 'CAN_BUSY 缓冲',
        danger: true,
        steps: [
          {
            badge:'拥堵突发', headline:'同时突发多帧，HTH 硬件邮箱全占满，Can_Write 返回 CAN_BUSY！',
            plain:'上一帧还没抢到总线发出去，新的一帧又挤过来了！Can_Write 严守规矩：绝不取消正在发的老帧，直接回一句 CAN_BUSY！',
            pro:'SWS_Can_00213：硬件对象忙碌时 Can_Write 返回 CAN_BUSY 且不破坏正在发送的帧。',
            states:{com:'done',pdur:'done',cif:'warn',can:'err',bus:'warn'},
            nodeNote:{can:'HTH 忙 → 返回 CAN_BUSY!',bus:'老帧仍在仲裁/发送'},
            metrics:[{k:'Can_Write 返回',v:'CAN_BUSY (0x02)',cls:'warn'},{k:'老帧状态',v:'受保护，不被取消',cls:'ok'},{k:'若关 TxBuffering',v:'直接丢帧返 E_NOT_OK!',cls:'bad'},{k:'若开 TxBuffering',v:'CanIf 暂存兜底',cls:'ok'}]
          },
          {
            badge:'CanIf 兜底', headline:'CanIfPublicTxBuffering=TRUE：暂存缓冲（同 PDU 新值覆盖旧值）',
            plain:'CanIf 把这帧先放进自家“候车室”并回给上层 E_OK；如果车还没开又来了同一条车速信号的新值，直接用最新车速覆盖候车室里的旧值！',
            pro:'SWS_CANIF_00381 / 00068：开启缓冲且 CanIfBufferSize > 0 时存进缓冲返回 E_OK；同一 L-PDU 重复到来时覆盖旧数据，避免车速/温度这类状态信号发出一堆过时旧包。',
            states:{com:'done',pdur:'done',cif:'active',can:'warn',bus:'warn'},
            nodeNote:{cif:'存入 TxBuffer (新覆旧)'},
            metrics:[{k:'CanIf_Transmit 返回',v:'E_OK (已入缓冲)',cls:'ok'},{k:'同 PDU 策略',v:'新数据覆盖旧数据',cls:'ok'},{k:'缓冲深度',v:'按 CanIfBufferSize 决定'},{k:'何时补发',v:'等下一次 TxConfirmation'}]
          },
          {
            badge:'自动疏通', headline:'老帧发完触发 TxConfirmation → CanIf 顺手把缓冲里的帧顶进邮箱！',
            plain:'一旦老帧发完空出邮箱，CanIf 收到确认回调后立刻从候车室取出优先级最高的一帧塞进 Can_Write，全程不需要应用层重发！',
            pro:'若控制器在补发前被切入 CAN_CS_STOPPED，CanIf 会清空软件发送缓冲，并以 result = E_NOT_OK 通知上层（SWS_CANIF_00739）。',
            states:{com:'done',pdur:'done',cif:'done',can:'active',bus:'done'},
            nodeNote:{cif:'取出缓冲 → 补发 Can_Write',can:'成功写入空闲 HTH!'},
            metrics:[{k:'补发时机',v:'TxConfirmation 回调内',cls:'ok'},{k:'应用层感知',v:'无感补发，不丢帧',cls:'ok'},{k:'若遇 CS_STOPPED',v:'清缓冲并回 E_NOT_OK',cls:'warn'},{k:'状态',v:'拥堵已疏通!',cls:'ok'}]
          }
        ]
      }
    ]
  };

  /* 自动按页面中存在的容器 ID 挂载对应交互动画 */
  function boot(){
    mountStepperLab(document.getElementById('lab-c02-ipc'),  CFG_C02);
    mountStepperLab(document.getElementById('lab-c04-boot'), CFG_C04);
    mountC05Lab(document.getElementById('lab-c05-clk'));
    mountStepperLab(document.getElementById('lab-c07-nvic'), CFG_C07);
    mountStepperLab(document.getElementById('lab-a00-stack'),CFG_A00);
    mountStepperLab(document.getElementById('lab-a03-can'),  CFG_A03);
  }

  if (document.readyState === 'loading'){
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
