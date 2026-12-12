/* Wave 3B：AUTOSAR 定时/存储/诊断/密码（a04–a07）V3 显微镜剧场与逐行配置审计引擎 */
(function () {
  "use strict";

  function mountMicroscope(cfg) {
    const V3 = window.TVII_V3 || {};
    const setWire = V3.setWire || function () {};
    const moveOrb = V3.moveOrb || function () {};
    const pulseEl = V3.pulseEl || function () {};
    const lab = document.getElementById(cfg.id);
    if (!lab) return;

    const q = id => lab.querySelector(`#${id}`);
    const scSel = q(`${cfg.p}-sc`);
    const btnAuto = q(`${cfg.p}-auto`);
    const btnNext = q(`${cfg.p}-next`);
    const btnReset = q(`${cfg.p}-reset`);
    const orb = q(`${cfg.p}-orb`), orbTxt = q(`${cfg.p}-orb-txt`);
    const cap = q(`${cfg.p}-svg-cap`), verdict = q(`${cfg.p}-verdict`);
    const mEls = cfg.metrics.map(k => q(`${cfg.p}-m-${k}`));
    let step = 0, timer = null;

    function stop() {
      if (timer) { clearInterval(timer); timer = null; }
      if (btnAuto) btnAuto.textContent = cfg.playLabel || "▶ 自动慢放";
    }
    function setM(el, v, cls) {
      if (!el) return;
      const st = el.querySelector("strong");
      if (st) st.textContent = v;
      el.className = "v3-metric" + (cls ? " " + cls : "");
    }
    function render() {
      const sc = scSel ? scSel.value : Object.keys(cfg.scenarios)[0];
      const list = cfg.scenarios[sc] || cfg.scenarios[Object.keys(cfg.scenarios)[0]];
      if (step >= list.length) step = list.length - 1;
      const f = list[step];
      cfg.wires.forEach(wid => setWire(q(wid), f.w.indexOf(wid) >= 0, { fast: f.tone === "err" }));
      moveOrb(orb, orbTxt, f.x, f.y, f.t, f.tone, true);
      if (cap) cap.textContent = f.cap;
      mEls.forEach((el, idx) => {
        const val = f.m[idx] || "—";
        const cls = val.indexOf("💥") >= 0 || val.indexOf("❌") >= 0 ? "err" : (val.indexOf("✓") >= 0 ? "ok" : (val.indexOf("⚠") >= 0 ? "warn" : ""));
        setM(el, val, cls);
      });
      if (verdict) {
        verdict.className = "v3-verdict" + (f.cls ? " " + f.cls : "");
        verdict.innerHTML = f.v;
      }
      if (f.tone === "err" && cfg.shakeId) pulseEl(q(cfg.shakeId), "v3-shake-now");
    }

    if (btnNext) btnNext.addEventListener("click", () => {
      stop();
      const list = cfg.scenarios[scSel.value];
      if (step < list.length - 1) { step++; render(); }
    });
    if (btnReset) btnReset.addEventListener("click", () => { stop(); step = 0; render(); });
    if (scSel) scSel.addEventListener("change", () => { stop(); step = 0; render(); });
    if (btnAuto) {
      btnAuto.addEventListener("click", () => {
        if (timer) { stop(); return; }
        step = 0; render();
        btnAuto.textContent = "⏸ 暂停演示";
        timer = setInterval(() => {
          const list = cfg.scenarios[scSel.value];
          if (step < list.length - 1) { step++; render(); } else stop();
        }, 1200);
      });
    }
    render();
  }

  function init() {
    const V3 = window.TVII_V3 || {};

    /* ================= a04：Gpt / Pwm / Icu / Adc 与 TCPWM/SAR 资源分配显微镜 ================= */
    mountMicroscope({
      id: "a04-timer-adc-microscope", p: "a04",
      playLabel: "▶ 自动慢放四驱动",
      wires: ["w-a4-1", "w-a4-2", "w-a4-3"],
      metrics: ["mod", "tcpwm", "trig", "res"],
      shakeId: "b-a4-hw",
      scenarios: {
        ok: [
          { x: 96, y: 86, t: "四驱动独占通道", tone: "ok", w: [], m: ["Gpt/Pwm/Icu/Adc", "TCPWM 无重叠 ✓", "PCLK 分频对齐", "缓冲就绪 ✓"], cap: "第 0 步：Gpt、Pwm、Icu 各自认领互不重叠的 TCPWM 硬件通道，Adc 认领 SAR0 通道组并绑定结果缓冲区。", v: "<strong>多模块抢同一块硬件铁律：</strong>CYT2BL 上 Gpt/Pwm/Icu 全落到 TCPWM，资源账本绝不能把同一通道分给俩驱动！" },
          { x: 340, y: 86, t: "硬件触发采样", tone: "ok", w: ["w-a4-1", "w-a4-2"], m: ["PWM→TR_MUX", "硬件零抖动 ✓", "SAR0 自动采 ✓", "CPU 0 参与 ✓"], cap: "第 1 步：PWM 周期边沿经片内 TR_MUX 直接触发 SAR ADC 采样，无需软件中断干预，采样时刻精准同步！", v: "<strong>✓ 车规采样秘诀：</strong>硬件触发 + DMA/双缓冲把 CPU 从高频 ADC 中断里彻底解放出来。" },
          { x: 584, y: 86, t: "安全读值 ✓", tone: "ok", w: ["w-a4-1", "w-a4-2", "w-a4-3"], m: ["四模块齐跑 ✓", "无通道打架 ✓", "Adc_ReadGroup✓", "物理值稳定 ✓"], cap: "✓ 第 2 步：任务期通过 Adc_ReadGroup 读出完整一组结果、Icu 读出脉宽周期、Pwm 平滑改占空比无毛刺！", v: "<strong>🎉 定时与模拟协同闭环：</strong>Gpt 管节拍、Pwm 管输出、Icu 管测脉宽、Adc 管采样，各司其职零冲突。" }
        ],
        tcpwm_clash: [
          { x: 340, y: 86, t: "TCPWM 通道撞车!", tone: "err", w: ["w-a4-1", "w-a4-2"], m: ["Gpt + Pwm 撞车!", "💥 同占 Ch0!", "后者盖掉前者!", "💥 定时全乱!"], cap: "💥 惨案 1：Gpt 和 Pwm 误配了同一个 TCPWM0_GRP0_CNT0——后初始化的模块把前者的计数模式和中断全覆写了！", v: "<strong>💥 必建硬件资源矩阵表：</strong>集成阶段对所有 TCPWM 通道做唯一归属审计，Gpt/Pwm/Icu/OS 滴答绝不共用同一计数器！", cls: "danger" }
        ],
        adc_nobuf: [
          { x: 584, y: 86, t: "漏 SetupResult!", tone: "err", w: ["w-a4-1", "w-a4-2", "w-a4-3"], m: ["Adc_StartGroup", "SAR 触发", "❌ 未设结果缓冲!", "💥 Det 报错/写飞!"], cap: "💥 惨案 2：直接调 Adc_StartGroupConversion 却忘了先调用 Adc_SetupResultBuffer 绑定结果数组——驱动直接报 ADC_E_BUFFER_UNINIT！", v: "<strong>💥 R22-11 ADC 标准前置步骤：</strong>每个 ADC Group 在首次启动转换前必须先调 <code>Adc_SetupResultBuffer()</code>！", cls: "danger" }
        ],
        gpt_16bit: [
          { x: 96, y: 86, t: "16 位超量程!", tone: "err", w: ["w-a4-1"], m: ["Gpt 设 100ms", "💥 Grp0 仅 16位!", "值截断卷绕!", "周期短 10 倍!"], cap: "💥 惨案 3：给 16 位 TCPWM 通道喂了超过 65535 的 tick 数——高位被默默截断，定时周期瞬间缩水变疯跑！", v: "<strong>🛡 宽度校验：</strong>长定时优先选 CYT2BL 32 位 Grp2 通道，或降低 PCLK 分频确保目标 tick ≤ 通道最大位宽！", cls: "danger" }
        ]
      }
    });
    if (V3.mountLineAuditor) {
      V3.mountLineAuditor(document.getElementById("a04-audit"), {
        good: [
          { code: "Adc_SetupResultBuffer(AdcGroup_Supply, &AdcBuf_Supply[0]); Adc_StartGroupConversion(AdcGroup_Supply);", tag: "先绑缓冲再启动", status: "ok", msg: "符合 AUTOSAR ADC SWS 强制顺序，保证转换结果有合法落地内存。" },
          { code: "Pwm_SetDutyCycle(PwmCh_Led, 0x4000U); /* 50% 占空比，影子缓冲下周期生效 */", tag: "无毛刺更新", status: "ok", msg: "利用 TCPWM 影子寄存器 CC0_BUFF，确保不会在周期中途截断出窄毛刺脉冲。" },
          { code: "Icu_EnableNotification(IcuCh_Heartbeat); Icu_StartSignalMeasurement(IcuCh_Heartbeat);", tag: "硬件测脉宽", status: "ok", msg: "边沿捕获交给硬件计数，彻底规避软件轮询抖动。" }
        ],
        bad: [
          { code: "/* GptChannel_0 与 PwmChannel_0 同时映射至 TCPWM0_GRP0_CNT0 */", tag: "💥 硬件资源冲突", status: "bad", msg: "两个 MCAL 驱动争夺同一硬件计数器，行为完全未定义且极难排查！" },
          { code: "/* Gpt_EnableNotification 后忘记在 ISR/配置中挂接回调 */", tag: "⚠ 空指针/无响应", status: "warn", msg: "中断虽已触发但无对应业务推进，甚至跳转野地址导致 UsageFault。" },
          { code: "Adc_ReadGroup() 在转换未完成（ADC_BUSY）且未开启流式覆盖时直接读取", tag: "⚠ 读到旧值或报错", status: "warn", msg: "应检查状态为 ADC_COMPLETED 或在 Group Notification 回调里安全取数。" }
        ]
      }, "good", 0);
    }

    /* ================= a05：NvM → MemIf → Fee → Fls + Flash 锁与 SBC 喂狗显微镜 ================= */
    mountMicroscope({
      id: "a05-nvm-microscope", p: "a05",
      playLabel: "▶ 自动慢放存储链",
      wires: ["w-a5-1", "w-a5-2", "w-a5-3"],
      metrics: ["nvm", "fee", "fls", "wdt"],
      shakeId: "b-a5-fls",
      scenarios: {
        ok: [
          { x: 96, y: 86, t: "NvM_WriteBlock", tone: "ok", w: [], m: ["入队列 PENDING", "RAM 镜像冻结", "立即返回 E_OK", "不阻塞任务 ✓"], cap: "第 0 步：应用调 NvM_WriteBlock 仅把写请求放进队列并立刻返回；真正写入靠 5ms/10ms 周期函数一步步推进！", v: "<strong>第一认知：</strong><code>NvM_WriteBlock</code> 返回 <code>E_OK</code> 只代表“接单了”，绝不代表已经落盘！" },
          { x: 340, y: 86, t: "Fee 磨损均衡", tone: "ok", w: ["w-a5-1", "w-a5-2"], m: ["MemIf 转发 ✓", "Fee 找空闲槽✓", "加块头+CRC ✓", "不反复擦同块✓"], cap: "第 1 步：Fee 在 Work Flash 上模拟 EEPROM，以追加写实现磨损均衡，仅在旧扇区写满时触发后台搬迁与擦除。", v: "<strong>为什么要用 Fee：</strong>Flash 必须整扇区擦且寿命有限，Fee 让逻辑块像小格抽屉一样安全追加并防掉电撕裂！" },
          { x: 584, y: 86, t: "Fls 持短锁写✓", tone: "ok", w: ["w-a5-1", "w-a5-2", "w-a5-3"], m: ["REQ_OK ✓", "Work Flash ✓", "仅写时上锁 ✓", "SBC 喂狗准时✓"], cap: "✓ 第 2 步：Fls 经 IPC 通知 CM0+ 写入 Work Flash 并在写完即刻放锁；周期看门狗全程准时喂狗，OTA 验签绝不抢锁！", v: "<strong>🎉 存储与看门狗共存铁律：</strong>Flash 锁只在真实物理擦写瞬间持有，耗时数秒的 HSM 验签绝不占锁阻塞 NvM/喂狗！" }
        ],
        lock_starve: [
          { x: 584, y: 86, t: "长持 Flash 锁!", tone: "err", w: ["w-a5-1", "w-a5-2", "w-a5-3"], m: ["💥 NvM 队列卡爆", "Fee 死等锁!", "💥 锁持 3 秒!", "💥 SBC 拍复位!"], cap: "💥 惨案 1：OTA 验签全程死抱 Flash 锁不放——NvM 写请求饿死、关机落盘超时，如果喂狗任务也被阻塞直接被 SBC 拍复位！", v: "<strong>💥 锁粒度血泪教训：</strong>把“擦写 Flash”与“纯计算/验签”解耦，锁只包住真实的物理擦写微动作！", cls: "danger" }
        ],
        power_cut: [
          { x: 340, y: 86, t: "写一半断电!", tone: "warn", w: ["w-a5-1", "w-a5-2"], m: ["⚠ 写半截掉电", "旧副本完好 ✓", "新槽标记无效", "下电恢复旧版✓"], cap: "⚠ 场景 3：刚写到新槽一半车子断电——因为 Fee 先写新槽后失效旧槽，下次上电 `NvM_ReadAll` 自动读回完整旧版本！", v: "<strong>🛡 掉电原子性保障：</strong>开启 CRC 校验 + 双副本/Fee 追加策略，绝不在原位直接擦掉唯一有效数据！", cls: "warn" }
        ],
        work_ecc: [
          { x: 584, y: 86, t: "读已擦 WorkFlash!", tone: "err", w: ["w-a5-2", "w-a5-3"], m: ["💥 未 BlankCheck", "直读已擦区!", "32+7 ECC 异常!", "💥 BusFault!"], cap: "💥 惨案 4：绕过 BlankCheck 直接指针解引用读刚擦除的 CYT2BL Work Flash——擦除态无合法 ECC 码，瞬间爆 BusFault！", v: "<strong>💥 CYT2BL 硬件死规矩：</strong>读 Work Flash 前必须使用 SROM/驱动的 BlankCheck（空白检查），严禁裸指针盲读！", cls: "danger" }
        ]
      }
    });
    if (V3.mountLineAuditor) {
      V3.mountLineAuditor(document.getElementById("a05-audit"), {
        good: [
          { code: "NvM_WriteBlock(NvMConf_Block_Calib, NULL_PTR); /* 周期查 NvM_GetErrorStatus */", tag: "标准异步写", status: "ok", msg: "提交即返回，由 SchM 周期驱动 NvM/Fee/Fls_MainFunction 推进直至 NVM_REQ_OK。" },
          { code: "/* 下电流程 */ NvM_WriteAll(); while(status == NVM_REQ_PENDING) { /* 持续推进 MainFunc + 喂狗 */ }", tag: "下电安全落盘", status: "ok", msg: "在等待 WriteAll 期间持续调度存储主函数并喂狗，防下电中途被看门狗拍死。" },
          { code: "/* 仅在物理擦写 Code/Work Flash 期间获取 Flash 锁，验签期间立即释放 */", tag: "短锁不阻塞", status: "ok", msg: "保证 NvM 与 OTA 共享底层 Flash 控制器时互不饿死。" }
        ],
        bad: [
          { code: "NvM_WriteBlock(Blk, buf); buf[0] = 0x99; /* 提交后立刻篡改传入缓冲! */", tag: "💥 写脏数据", status: "bad", msg: "异步写入尚未拷完或算完 CRC，立刻改临时缓冲会导致落盘数据与 CRC 撕裂！" },
          { code: "/* 仅调 NvM_ReadAll() 后立刻使用 RAM Block，未等 NVM_REQ_OK */", tag: "💥 读到全 0/旧值", status: "bad", msg: "ReadAll 是异步操作，在完成前业务读取到的只是未初始化内存或默认值！" },
          { code: "/* 直接用 *(uint32*)0x14000000 扫 Work Flash 判断是否 0xFFFFFFFF */", tag: "💥 触发 ECC Fault", status: "bad", msg: "TRAVEO T2G Work Flash 擦除态读出触发 ECC 错，必须通过驱动空白检查接口！" }
        ]
      }, "good", 0);
    }

    /* ================= a06：CanTp (ISO 15765-2) + Dcm (ISO 14229) + $11 01 显微镜 ================= */
    mountMicroscope({
      id: "a06-uds-microscope", p: "a06",
      playLabel: "▶ 自动慢放诊断流",
      wires: ["w-a6-1", "w-a6-2", "w-a6-3"],
      metrics: ["tp", "dcm", "p2", "act"],
      shakeId: "b-a6-dcm",
      scenarios: {
        ok: [
          { x: 96, y: 86, t: "FF → FC → CF", tone: "ok", w: [], m: ["CanTp 多帧重组", "FC(CTS,BS,STmin)", "SN 1..F..0 连续", "无丢包 ✓"], cap: "第 0 步：4095B 的 $36 刷写块太大装不进单帧 CAN，CanTp 用首帧 FF + 流控 FC + 连续帧 CF 严丝合缝拼回整包！", v: "<strong>CanTp 的价值：</strong>ISO 15765-2 传输层把长诊断报文拆成 CAN 帧并控流防溢出，给 Dcm 呈上完整大块。" },
          { x: 340, y: 86, t: "NRC 0x78 续命", tone: "ok", w: ["w-a6-1", "w-a6-2"], m: ["整包进 Dcm ✓", "验签/擦除耗时", "按 P2* 发 0x78✓", "诊断仪不超时✓"], cap: "第 1 步：Flash 擦除或验签超过 50ms P2，Dcm 自动按 P2*（如 5s）发 NRC 0x78 给诊断仪续命并防上限触发取消！", v: "<strong>✓ NRC 0x78 续命机制：</strong>告诉测试仪“我没死机正在干活”，但注意 0x78 次数上限到达会触发 DCM_CANCEL！" },
          { x: 584, y: 86, t: "$51 01 确认再复位✓", tone: "ok", w: ["w-a6-1", "w-a6-2", "w-a6-3"], m: ["收到 $11 01 ✓", "先回 $51 01 ✓", "TxConfirmation✓", "切 Bank+复位 ✓"], cap: "✓ 第 2 步：收到 $11 01 激活指令，先回 $51 01 等底层确认发出（DCM_CONFIRMED_OK），再执行切 Bank 与硬复位！", v: "<strong>🎉 OTA 完美收官关键：</strong>绝不在 $51 01 还没发上总线前就抢先复位，也不让 Dcm 默认复位抢跑在切 Bank 之前！" }
        ],
        fc_timeout: [
          { x: 96, y: 86, t: "N_Bs / N_Cr 超时!", tone: "err", w: ["w-a6-1"], m: ["💥 CanTp 中止!", "漏发 FC 或丢 CF", "SN 跳号报错", "整块 $36 失败!"], cap: "💥 惨案 1：发送 FF 后 N_Bs(1000ms) 等不到流控帧 FC，或中途丢了一帧 CF 导致序列号 SN 跳号——CanTp 立刻中止本次传输！", v: "<strong>💥 ISO 15765-2 排障重点：</strong>抓 CAN 报文直接看 FF/FC/CF 间距与 STmin，检查 CanTpRxNSdu ID 与流控通道映射！", cls: "danger" }
        ],
        nrc78_max: [
          { x: 340, y: 86, t: "0x78 达上限!", tone: "err", w: ["w-a6-1", "w-a6-2"], m: ["CanTp 正常", "💥 5 次 0x78 耗尽", "触发 DCM_CANCEL!", "状态机转 ABORT!"], cap: "💥 惨案 2：底层操作卡太久耗尽 DcmDspMaxNumRespPend（如 5 次 × 5s），Dcm 强制发 DCM_CANCEL 通知业务中止排空！", v: "<strong>🛡 异步收敛不可省：</strong>收到 DCM_CANCEL 必须转 ABORTING 等底层完全停机再回 IDLE，防止迟到回调污染下一轮升级！", cls: "danger" }
        ],
        reset_race: [
          { x: 584, y: 86, t: "抢跑复位!", tone: "err", w: ["w-a6-1", "w-a6-2", "w-a6-3"], m: ["收到 $11 01", "💥 未切 Bank 就复位!", "旧版本复活!", "诊断仪报错!"], cap: "💥 惨案 3：沿用 Dcm 自带 ECUReset，刚发完 $51 01 就立刻拉软复位——抢在 OTA 切 Bank 计划之前，重启后还是旧版！", v: "<strong>💥 量产 OTA 必踩大坑：</strong>必须接管 $11 01：仅验签 PASS 才回 $51 01，并在确认回调后再按序执行子节点复位→切 Bank→主控复位！", cls: "danger" }
        ]
      }
    });
    if (V3.mountLineAuditor) {
      V3.mountLineAuditor(document.getElementById("a06-audit"), {
        good: [
          { code: "/* $11 01 接管 */ if(verify == PASS) { send_51_01_now(); arm_activation_on_confirm(); }", tag: "确认后切 Bank", status: "ok", msg: "杜绝默认复位抢跑，也杜绝响应未发上总线就断联。" },
          { code: "/* $36 BSC 校验 */ if(bsc == lastBsc) return cached_76(); /* 幂等重传 */", tag: "重复块幂等", status: "ok", msg: "网络丢应答重发同号块时返回缓存 $76，不重复写 Flash 破坏内容。" },
          { code: "CanTpSTmin = 0ms..5ms; CanTpBs = 8; /* 与底盘/诊断仪流控匹配 */", tag: "流控防溢", status: "ok", msg: "根据接收缓冲与 CPU 处理能力合理设 BS 与 STmin，防止连续帧灌爆 FIFO。" }
        ],
        bad: [
          { code: "/* 在 $36 块号 255 之后期望块号 = 256 或 1 */", tag: "💥 BSC 回绕错", status: "bad", msg: "ISO 14229 规定 0xFF 之后必须回绕到 0x00 再到 0x01！漏处理 0x00 会在 1 MiB 大包第 256 块必炸 NRC 0x73！" },
          { code: "/* 收到 DCM_CANCEL 立刻把状态强清为 IDLE，不等 Flash/HSM 停机 */", tag: "💥 幽灵回调污染", status: "bad", msg: "上次未完成的异步写/验签稍后回调回来，会把下一轮新会话的状态机直接撞毁！" },
          { code: "/* 未开 $27 SecurityAccess 就放行 $34/$36 刷写 */", tag: "💥 安全门户洞开", status: "bad", msg: "生产环境必须结合会话状态（$10 02）与安全解锁/签名验签，严禁裸奔刷写。" }
        ]
      }, "good", 0);
    }

    /* ================= a07：Csm → CryIf → Crypto → CM0+ HSM 信任链显微镜 ================= */
    mountMicroscope({
      id: "a07-crypto-microscope", p: "a07",
      playLabel: "▶ 自动慢放安全链",
      wires: ["w-a7-1", "w-a7-2", "w-a7-3"],
      metrics: ["csm", "key", "hsm", "seal"],
      shakeId: "b-a7-hsm",
      scenarios: {
        ok: [
          { x: 96, y: 86, t: "Csm_SignatureVerify", tone: "ok", w: [], m: ["CSM Job 入队✓", "仅传 KeyId 句柄", "私钥永不出库 ✓", "异步回调模式 ✓"], cap: "第 0 步：OTA 模块调用 Csm_SignatureVerify(JobId, 摘要, 64B 签名)，全程只传 KeyId 编号，绝不触碰密钥明文！", v: "<strong>密码分层第一原则：</strong>应用与业务层只拿 KeyId 票据，密钥材料锁死在 HSM 安全区！" },
          { x: 340, y: 86, t: "CryIf→IPC→CM0+", tone: "ok", w: ["w-a7-1", "w-a7-2"], m: ["CryIf 映射通道", "Crypto 写 IPC✓", "不占 Flash 锁✓", "硬件加速器算✓"], cap: "第 1 步：CryIf 把逻辑 KeyId 路由给硬件 Crypto 驱动，经 IPC 通知 CM0+ HSM 引擎执行 ECDSA/SHA-256 校验。", v: "<strong>✓ 双核安全边界：</strong>CM4 主核算业务，CM0+ HSM 专管密钥、硬件 CRYPTO 与安全引导信任根。" },
          { x: 584, y: 86, t: "PASS→写 16B Seal✓", tone: "ok", w: ["w-a7-1", "w-a7-2", "w-a7-3"], m: ["验签 PASS ✓", "Key 状态有效 ✓", "CM0+ 写 Seal ✓", "准许切 Bank ✓"], cap: "✓ 第 2 步：验签通过后回调通知 CM4，再由 HSM 获取短锁将安全启动封印（Seal）写入预留的 16B 空白槽！", v: "<strong>🎉 信任链闭环：</strong>刷写绕 16B 槽 → 验签 PASS → 写 Seal → 切 Bank，任一环节篡改 1 bit 即被安全启动拦截！" }
        ],
        key_invalid: [
          { x: 340, y: 86, t: "Key 未 Valid!", tone: "err", w: ["w-a7-1"], m: ["CSM 提交", "❌ KEY_NOT_VALID!", "漏调 SetValid!", "验签直接失败!"], cap: "💥 惨案 1：用 Csm_KeyElementSet 灌进了公钥，却忘了调 Csm_KeySetValid(KeyId)——每次验签都秒回 CRYPTO_E_KEY_NOT_VALID！", v: "<strong>💥 R22-11 CSM 必踩小坑：</strong>写完密钥元素只是装草稿，必须显式调 <code>Csm_KeySetValid()</code> 盖章生效！", cls: "danger" }
        ],
        seal_overwrite: [
          { x: 584, y: 86, t: "未绕 16B 封印槽!", tone: "err", w: ["w-a7-1", "w-a7-2", "w-a7-3"], m: ["验签 PASS", "Key 有效 ✓", "💥 槽已被写非 FF!", "💥 写 Seal 失败!"], cap: "💥 惨案 2：刷写首页 512B 时把前 16B 封印槽也一起写了数据——Flash 只能 1→0 不能覆盖，验签通过后 HSM 写 Seal 直接报错！", v: "<strong>💥 封印槽黄金规则：</strong>首页编程必须跳过前 16B 保持 0xFF 擦除态，专留给验签 PASS 后的安全启动封印！", cls: "danger" }
        ],
        sync_block: [
          { x: 340, y: 86, t: "同步死等数秒!", tone: "err", w: ["w-a7-1", "w-a7-2"], m: ["⚠ 同步验签 2MB", "CPU 卡死 1.5s!", "未回 NRC 0x78!", "💥 P2/WDT 双爆!"], cap: "💥 惨案 3：在 10ms 任务里用同步模式死等全镜像验签——既卡死 Dcm 发不出 NRC 0x78，又卡死喂狗被直接复位！", v: "<strong>🛡 大数据流式异步处理：</strong>使用 <code>START → UPDATE(分片) → FINISH</code> 异步 Job，每拍只喂小片，完全不阻塞调度！", cls: "danger" }
        ]
      }
    });
    if (V3.mountLineAuditor) {
      V3.mountLineAuditor(document.getElementById("a07-audit"), {
        good: [
          { code: "Csm_KeyElementSet(KeyId, ELEM, buf, len); Csm_KeySetValid(KeyId);", tag: "装钥+盖章生效", status: "ok", msg: "严格遵循两步激活，保证 CryIf/Crypto 状态机认定该密钥合法可用。" },
          { code: "Csm_SignatureVerify(JobId, CRYPTO_OPERATIONMODE_STREAMSTART / UPDATE / FINISH, ...);", tag: "分片流式异步", status: "ok", msg: "不占用超大连续 RAM，也不长时间锁死 OS 任务或看门狗。" },
          { code: "/* 密钥仅存于受 SMPU 隔离的 HSM 安全区，CM4 只通过 IPC JobId 请求服务 */", tag: "硬件物理隔离", status: "ok", msg: "即使主核应用遭漏洞入侵，攻击者也无法读出签名私钥或安全启动密钥。" }
        ],
        bad: [
          { code: "static const uint8 g_PrivateKey[32] = { 0x12, 0x34, ... }; /* 明文硬编码! */", tag: "💥 密钥裸奔", status: "bad", msg: "直接打包在普通 Flash 镜像里，一次 Dump 即可被提取伪造全系合法固件！" },
          { code: "/* 验签返回 CRYPTO_E_VER_NOT_OK 仍继续执行切 Bank（调试后门未删） */", tag: "💥 安全信任链崩塌", status: "bad", msg: "开发调试桩绝不允许流入量产；非 PASS 必须拒绝 $11 01 激活并返回 NRC 0x22。" },
          { code: "/* 同一 Crypto Driver Object 并发提交两个异步 Job 且未开队列 */", tag: "⚠ 返回 CRYPTO_E_BUSY", status: "warn", msg: "需配置 CsmQueueSize 或由上层状态机串行化提交，并妥善处理 BUSY 重试。" }
        ]
      }, "good", 0);
    }

    if (V3.bindDiagramModal) V3.bindDiagramModal();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
