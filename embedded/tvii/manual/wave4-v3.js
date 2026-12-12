/* Wave 4：手册阅读入门全卷（m00–m05）V3 显微镜剧场与逐行实操审计引擎 */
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

    /* ================= m00：七类资料分诊路由显微镜 ================= */
    mountMicroscope({
      id: "m00-doc-microscope", p: "v3m00",
      playLabel: "▶ 自动慢放查册路由",
      wires: ["w-m0-1", "w-m0-2", "w-m0-3"],
      metrics: ["qtype", "doc", "verify", "trust"],
      shakeId: "b-m0-end",
      scenarios: {
        ok: [
          { x: 96, y: 86, t: "问题定性分诊", tone: "ok", w: [], m: ["引脚/极限/位域?", "先分类再开 PDF", "拒绝盲目 Ctrl+F", "效率 10× ✓"], cap: "第 0 步：先判断问题属性——“有多少引脚/供电范围”归 Datasheet，“原理流程”归 Arch TRM，“每一位定义”归 Reg TRM！", v: "<strong>查手册黄金定律：</strong>先花 10 秒选对书，比在错误 1800 页 PDF 里搜一小时强百倍！" },
          { x: 340, y: 86, t: "三册联动互证", tone: "ok", w: ["w-m0-1", "w-m0-2"], m: ["D1 查承诺 ✓", "D3 懂机制 ✓", "D2 查位域 ✓", "记修订版+页码✓"], cap: "第 1 步：Datasheet 确认该封装真有该外设 → Arch TRM 读清工作流程 → Reg TRM 核对准确基址与 RW1C 属性！", v: "<strong>✓ 缺一不可：</strong>只看 Arch TRM 会把大封装才有、64 脚没有的外设当成可用资源！" },
          { x: 584, y: 86, t: "查 Errata 兜底✓", tone: "ok", w: ["w-m0-1", "w-m0-2", "w-m0-3"], m: ["核对硅片版本✓", "Errata 无坑 ✓", "对齐原理图 ✓", "证据闭环 ✓"], cap: "✓ 第 2 步：对照芯片 Errata（如 IPC [229] / LVD [218]）与板卡原理图二次确认，写下“册名+版本+页码”可追溯记录！", v: "<strong>🎉 专家级查证法：</strong>冲突裁决顺序：硅片 Errata > 对应型号 Datasheet > 家族 Arch/Reg TRM > 第三方经验贴！" }
        ],
        wrong_book: [
          { x: 340, y: 86, t: "在 Arch TRM 找脚号!", tone: "err", w: ["w-m0-1"], m: ["想查 P14.0 脚号", "💥 错翻 743 页 D3!", "白搜 40 分钟", "0 有效结果!"], cap: "💥 惨案 1：Arch TRM 是整个家族通用的架构书，绝不会写 64-LQFP 某引脚在第几脚！封装与脚位必须直奔 Datasheet！", v: "<strong>💥 记死三本书职责：</strong>承诺与脚位找 Datasheet，原理找 Arch TRM，具体地址位找 Reg TRM！", cls: "danger" }
        ],
        skip_errata: [
          { x: 584, y: 86, t: "漏查 Errata 踩雷!", tone: "err", w: ["w-m0-1", "w-m0-2", "w-m0-3"], m: ["代码完全按 TRM", "💥 撞上硅片勘误!", "现象玄学偶发!", "查 3 天才看 Errata"], cap: "💥 惨案 2：代码 100% 严格照 TRM 写却偶发丢中断/复位——结果芯片 Errata 早写明了该步进硅片的硬件缺陷和绕行方案！", v: "<strong>🛡 高手第一习惯：</strong>接手新芯片第一天，先把官方 Silicon Errata 完整通读一遍，把雷区贴在工位上！", cls: "danger" }
        ],
        old_rev: [
          { x: 96, y: 86, t: "拿着 5 年前 Rev.*A!", tone: "warn", w: ["w-m0-1"], m: ["⚠ 错用旧修订版", "寄存器保留位变了", "电气值已收紧", "结论失真!"], cap: "⚠ 惨案 3：从网盘随手拷了一份 2020 年的 Rev.*A 手册，里面早已被原厂在 Rev.*J 修正的时钟限制和地址勘误全不知道！", v: "<strong>🛡 留痕铁律：</strong>引用任何手册参数都必须写明文档号与修订号（如 002-28876 Rev.*J），过期资料立即归档！", cls: "warn" }
        ]
      }
    });
    if (V3.mountLineAuditor) {
      V3.mountLineAuditor(document.getElementById("m00-audit"), {
        good: [
          { code: "/* 查证留痕 */ CYT2BL Datasheet 002-28876 Rev.*J Table 11-1: P14.0 = Pin 38 (64-LQFP)", tag: "可回溯权威证据", status: "ok", msg: "标明文档号、修订版、表号与封装，团队任何人 3 秒即可独立复核。" },
          { code: "/* 查证顺序 */ 原理图网络 → Datasheet 封装与引脚 → Arch TRM 机制 → Reg TRM 位域 → Errata", tag: "五站无死角", status: "ok", msg: "既防“看大封装猜小封装”，又防“漏查硅片勘误”。" },
          { code: "/* 权威优先级 */ Silicon Errata > Device Datasheet > Family TRM > 论坛博客", tag: "冲突裁决铁律", status: "ok", msg: "遇到文档口径打架时按原厂权威级别拍板，绝不轻信二手博客。" }
        ],
        bad: [
          { code: "/* 见 Arch TRM 写有 2 路 LIN 就直接认定 64-LQFP 板卡可接 2 路 LIN */", tag: "💥 家族≠具体封装", status: "bad", msg: "Arch TRM 写的是全家族最大能力，64-LQFP 引出几路以及板卡焊没焊收发器必须查 Datasheet 和原理图！" },
          { code: "/* “百度/群里说 CYT2BL 最大频率 160 MHz 且不用配 Flash 等待周期” */", tag: "💥 听信二手传言", status: "bad", msg: "漏配 MAIN_WS 会导致取指错误直接进 HardFault，所有关键硬限制必须以原厂最新 Datasheet/TRM 为准！" },
          { code: "/* 笔记只写“查过手册，应该可以”，不记文档号与页码 */", tag: "⚠ 无法复盘审计", status: "warn", msg: "评审与量产排障时无法核验当初查的是不是正确版本、正确封装。" }
        ]
      }, "good", 0);
    }

    /* ================= m01：订货码 CYT2BL3CAS 逐位解码与封装剪裁显微镜 ================= */
    mountMicroscope({
      id: "m01-code-microscope", p: "v3m01",
      playLabel: "▶ 自动拆解订货码",
      wires: ["w-m1-1", "w-m1-2", "w-m1-3"],
      metrics: ["fam", "mem", "pkg", "temp"],
      shakeId: "b-m1-pkg",
      scenarios: {
        ok: [
          { x: 96, y: 86, t: "CYT2B · L · 3", tone: "ok", w: [], m: ["T2G Body Entry", "L = 4M Code Flash", "3 = 64-LQFP", "容量封装锁定 ✓"], cap: "第 0 步：拆前半段 CYT2BL3：T2G 车身入门族 + L 档 4160KB Code Flash/512KB SRAM + 3 代表 64-LQFP 封装！", v: "<strong>一码定乾坤：</strong>看清数字 <code>3</code> 就立刻锁定 64-LQFP，后续所有查表只看 64-LQFP 那一列！" },
          { x: 340, y: 86, t: "C · A · S", tone: "ok", w: ["w-m1-1", "w-m1-2"], m: ["主频/特性档 C", "硅片版本 Rev A", "S = -40~105℃ ✓", "车规 AEC-Q100✓"], cap: "第 1 步：拆后半段 CAS：特性档、硅片步进版本（决定对照哪份 Errata）以及温度等级（S = 105℃，E = 125℃）！", v: "<strong>✓ 为什么温度后缀要命：</strong>高温发动机舱误买 S(105℃) 代替 E(125℃)，高温下 Flash 数据保持和时钟直接超规格！" },
          { x: 584, y: 86, t: "查表只看 64 脚✓", tone: "ok", w: ["w-m1-1", "w-m1-2", "w-m1-3"], m: ["160MHz CM4 ✓", "4160KB+128KB✓", "48 可用 GPIO✓", "0 选型错配 ✓"], cap: "✓ 第 2 步：对照 Datasheet Ordering Table，精准锁定 64-LQFP 引出的外设数量与可用 GPIO，绝不把 176 脚功能张冠李戴！", v: "<strong>🎉 选型核对通关：</strong>核对原理图丝印 → BOM 完整料号 → Datasheet Ordering Table 三方完全一致！" }
        ],
        pkg_mix: [
          { x: 584, y: 86, t: "拿 176 脚当 64 脚!", tone: "err", w: ["w-m1-1", "w-m1-2", "w-m1-3"], m: ["硅片有 10 路 SCB", "💥 64-LQFP 仅引部分!", "软件配了没引出的脚!", "💥 物理脚不存在!"], cap: "💥 惨案 1：看首页 Features 写“最多 10 路 CAN/SCB”就直接画进方案——到 64-LQFP 上一半引脚根本没键合出来！", v: "<strong>💥 首页 Features = 最大封装上限：</strong>实际可用外设必须按你的订货码去查 Pinout 与 Ordering Info 表！", cls: "danger" }
        ],
        flash_mix: [
          { x: 96, y: 86, t: "B7 / B9 / BL 搞混!", tone: "err", w: ["w-m1-1"], m: ["B7=1MB, BL=4MB!", "💥 链接脚本写 4MB!", "烧进 B7/B9 芯片!", "💥 越界 HardFault!"], cap: "💥 惨案 2：CYT2B7(1MB)、CYT2B9(2MB)、CYT2BL(4MB) 同属 Body Entry 家族——把 4MB 链接脚本直接烧进 1MB 芯片，一跑就飞！", v: "<strong>🛡 链接脚本与料号强绑定：</strong>切换同族小容量料号时，必须同步缩减 `.ld` 的 Flash/SRAM 起止边界与双 Bank 布局！", cls: "danger" }
        ],
        temp_wrong: [
          { x: 340, y: 86, t: "105℃ 用进 125℃ 舱!", tone: "warn", w: ["w-m1-1", "w-m1-2"], m: ["⚠ 后缀 S=105℃", "环境+自热达 118℃!", "Flash/PLL 超规格!", "⚠ 高温偶发死机!"], cap: "⚠ 惨案 3：实验室 25℃ 测半年都好，一进高温箱 115℃ 随机丢 CAN 或读写出错——因为尾缀 S 只保证到 105℃ 结温/环温规格！", v: "<strong>🛡 尾缀字母必须验：</strong>核对 Datasheet Thermal/Ordering 表，按最恶劣环境温度 + 芯片自热选 S(105℃) 或 E(125℃)！", cls: "warn" }
        ]
      }
    });
    if (V3.mountLineAuditor) {
      V3.mountLineAuditor(document.getElementById("m01-audit"), {
        good: [
          { code: "/* BOM 完整料号 */ CYT2BL3CAS  -> 4160KB Flash | 512KB SRAM | 64-LQFP | -40..105°C", tag: "逐位核实无歧义", status: "ok", msg: "将容量、封装、硅片版本与温区全部显式锁定在硬件/软件接口文档中。" },
          { code: "/* 查表过滤条件 */ Datasheet Pinout Table -> 仅核对 64-LQFP 列，忽略 100/144/176 列", tag: "防封装幻觉", status: "ok", msg: "杜绝把大封装才引出的外设通道配进 64 脚项目。" },
          { code: "/* 硅片步进校验 */ 读出芯片 Revision ID -> 匹配对应硅片版本的 Silicon Errata", tag: "版本精准对齐", status: "ok", msg: "工程样片（ES）与量产片（Rev A/B）的勘误清单可能不同，必须实读核对。" }
        ],
        bad: [
          { code: "/* 需求文档仅写 “MCU: CYT2B 系列，主频 160 MHz” */", tag: "💥 缺失容量/封装/温区", status: "bad", msg: "同系列 Flash 跨度 1MB–4MB、封装 64–176 脚，不写全 10 位料号等于没选型！" },
          { code: "/* 拿 176-LQFP 官方评估板 Demo 工程不改引脚直接烧进 64-LQFP 自研板 */", tag: "💥 悬空/冲突炸脚", status: "bad", msg: "未引出的脚或被外围占用的脚配置错位，轻则不工作重则推挽短路烧 IO！" },
          { code: "/* 忽略后缀 S 与 E 差异，采购按低价随意替代 */", tag: "⚠ 车规高温失效风险", status: "warn", msg: "温度等级不匹配会直接导致高温耐久测试（HTOL）和实车夏季工况失效。" }
        ]
      }, "good", 0);
    }

    /* ================= m02：读 Datasheet 电气安全区与绝对极限显微镜 ================= */
    mountMicroscope({
      id: "m02-ds-microscope", p: "v3m02",
      playLabel: "▶ 自动巡检电气红线",
      wires: ["w-m2-1", "w-m2-2", "w-m2-3"],
      metrics: ["vdd", "io", "clk", "verdict"],
      shakeId: "b-m2-abs",
      scenarios: {
        ok: [
          { x: 96, y: 86, t: "推荐工作区 3.3V", tone: "ok", w: [], m: ["VDD=3.3V ±2%✓", "远在 2.7~5.5V内", "VCCD 内稳 1.1V✓", "全规格承诺 ✓"], cap: "第 0 步：HB-1 由 SBC 稳压输出 3.3V 给 VDD，稳稳落在 Recommended Operating Conditions（2.7V–5.5V）正中央！", v: "<strong>唯一承诺区：</strong>只有芯片工作在推荐工作条件内，Datasheet 上所有时序、ADC 精度和 Flash 寿命指标才算数！" },
          { x: 340, y: 86, t: "IO 电平与电流合规", tone: "ok", w: ["w-m2-1", "w-m2-2"], m: ["VIH/VIL 裕量足✓", "单脚 < 8mA ✓", "总灌电流合规✓", "0 倒灌风险 ✓"], cap: "第 1 步：输入高电平超过 0.7×VDDIO、输出灌电流控制在几毫安，绝不超单引脚与整组端口电流上限！", v: "<strong>✓ 看清测试条件小字：</strong>每个参数右侧的 Conditions 列（温度、VDD、负载电容 pF）决定了这个数字到底适不适用你的板子！" },
          { x: 584, y: 86, t: "远离绝对极限 ✓", tone: "ok", w: ["w-m2-1", "w-m2-2", "w-m2-3"], m: ["VDD < 6.0V ✓", "引脚无过压 ✓", "VCCD 接对电容✓", "车规寿命稳 ✓"], cap: "✓ 第 2 步：供电、上电斜率、VCCD 去耦电容和 ESD 防护全部留足裕量，彻底远离 Absolute Maximum Ratings 死亡线！", v: "<strong>🎉 读懂 Datasheet 精髓：</strong>先看 Operating Conditions，再看 Min/Typ/Max 与 Conditions 小字，永远别踩 Absolute Max！" }
        ],
        abs_max: [
          { x: 584, y: 86, t: "把绝对极限当工作值!", tone: "err", w: ["w-m2-1", "w-m2-2", "w-m2-3"], m: ["💥 给 VDD 喂 5.9V!", "逼近 6.0V 极限!", "💥 永久物理损伤!", "规格全面失效!"], cap: "💥 惨案 1：看 Absolute Maximum Ratings 写着 6.0V 就以为 5.8V 能长期跑——绝对极限是“再高一点就永久烧毁”的红线，绝不是工作范围！", v: "<strong>💥 电气第一铁律：</strong>长期工作绝不能超过 Recommended Operating Conditions（5.5V），Absolute Max 一毫秒都别去碰！", cls: "danger" }
        ],
        backpower: [
          { x: 340, y: 86, t: "未上电引脚倒灌 3.3V!", tone: "err", w: ["w-m2-1", "w-m2-2"], m: ["MCU VDD = 0V!", "💥 外设 UART 给 3.3V", "经 ESD 管倒灌!", "💥 闩锁/烧口!"], cap: "💥 惨案 2：MCU 掉电 VDD=0V，旁边仍带电的串口模块往 RX 脚灌 3.3V——电流经引脚保护二极管倒灌进芯片电源轨，导致半死不活或闩锁！", v: "<strong>💥 违反 V_PIN ≤ VDD + 0.5V：</strong>跨电源域互联必须加串联限流电阻、电平隔离芯片或确保同时上下电！", cls: "danger" }
        ],
        typ_trap: [
          { x: 96, y: 86, t: "只拿 Typ 典型值算预算!", tone: "warn", w: ["w-m2-1"], m: ["⚠ 只看 Typ 15μA!", "忽略 Max 120μA!", "高温下超标 8×!", "⚠ 量产批量不合格!"], cap: "⚠ 惨案 3：算静态功耗或时钟误差时只抄了 Typ(25℃典型值)——装车 105℃ 一测漏电流飙到 Max 值，整批产品静态电流不合格！", v: "<strong>🛡 车规设计只信 Worst-Case：</strong>所有功耗、精度、上电时间预算必须按最坏边界（Min/Max）计算，Typ 只作参考！", cls: "warn" }
        ]
      }
    });
    if (V3.mountLineAuditor) {
      V3.mountLineAuditor(document.getElementById("m02-audit"), {
        good: [
          { code: "/* 预算口径 */ 静态功耗预算 = Datasheet Max(@85/105°C) × 1.15 安全裕量", tag: "最坏边界设计", status: "ok", msg: "覆盖工艺离散与高温漏电增长，确保全生命周期量产一致通过。" },
          { code: "/* 电源条件 */ VDD = 3.3V (在 2.7V..5.5V 推荐区内)，VCCD 旁路电容按手册容值与 ESR 紧贴摆放", tag: "片内稳压稳如磐石", status: "ok", msg: "VCCD 是片内 1.1V 核心稳压器输出，电容不对会引发核心供电振荡复位！" },
          { code: "/* 跨电源域信号 */ 加串联电阻或高阻隔离器，保证断电时 V_pin ≤ VDD + 0.3V", tag: "杜绝倒灌闩锁", status: "ok", msg: "避免引脚保护二极管导通导致“关机却偷电半唤醒”的幽灵现象。" }
        ],
        bad: [
          { code: "/* “Absolute Max 写 6.0V，我们电源浪涌到 5.8V 应该没事” */", tag: "💥 踩进不可靠区", status: "bad", msg: "超出推荐工作上限 5.5V 后原厂不再保证任何时序与寿命，靠近 6.0V 随时击穿芯片！" },
          { code: "/* 直接用 1 个 GPIO 引脚并联驱动 3 颗 20mA 大功率 LED（总计 60mA） */", tag: "💥 烧毁输出 MOS 管", status: "bad", msg: "远超单脚 8mA 驱动能力，拉垮输出电平且永久损坏引脚驱动电路！" },
          { code: "/* 读电气表只看数字不看右侧 Conditions（如 CL=50pF, TA=25°C） */", tag: "⚠ 条件错配失效", status: "warn", msg: "PCB 走线容性负载大一倍，上升沿和 SPI 最高频率都会大幅下降。" }
        ]
      }, "good", 0);
    }

    /* ================= m03：寄存器地址 Base + Offset 与位域掩码显微镜 ================= */
    mountMicroscope({
      id: "m03-reg-microscope", p: "v3m03",
      playLabel: "▶ 自动慢放算地址",
      wires: ["w-m3-1", "w-m3-2", "w-m3-3"],
      metrics: ["base", "off", "bits", "val"],
      shakeId: "b-m3-bits",
      scenarios: {
        ok: [
          { x: 96, y: 86, t: "基址 + 实例步长", tone: "ok", w: [], m: ["GPIO=0x40310000", "PRT14 = +14×0x80", "基址 0x40310700", "实例对齐 ✓"], cap: "第 0 步：先找外设模块基址（GPIO_BASE），再加实例索引步长（Port 14 × 0x80 = 0x700）拿到该端口首地址！", v: "<strong>两级相加公式：</strong><code>实际物理地址 = 外设基址 + 实例号 × 步长 + 寄存器偏移</code>，一步都不会算错！" },
          { x: 340, y: 86, t: "加寄存器偏移量", tone: "ok", w: ["w-m3-1", "w-m3-2"], m: ["+ PRT_OUT_SET", "Offset = +0x04", "0x40310704 ✓", "32 位字对齐 ✓"], cap: "第 1 步：再加具体寄存器偏移（如 OUT_SET = +0x04），得到唯一 32 位物理地址 0x4031_0704，可直接进调试器核验！", v: "<strong>✓ 为什么 32 位寄存器偏移常 +4：</strong>每 1 个地址编号对应 1 字节，32 位字占 4 字节，所以连续寄存器按 0x00/0x04/0x08 递增！" },
          { x: 584, y: 86, t: "精准改 [hi:lo] 位域✓", tone: "ok", w: ["w-m3-1", "w-m3-2", "w-m3-3"], m: ["mask=((1<<w)-1)<<p", "先清旧位再置新值", "保留位原样不动✓", "100% 精准 ✓"], cap: "✓ 第 2 步：对普通 R/W 位域用 <code>(reg & ~mask) | ((val << pos) & mask)</code> 精准修改目标位，绝不误伤隔壁位和保留位！", v: "<strong>🎉 寄存器读法通关：</strong>拿到任何 32 位十六进制值，都能立刻拆出各 [hi:lo] 位域的真实硬件状态！" }
        ],
        off_word: [
          { x: 340, y: 86, t: "把字号当字节偏移!", tone: "err", w: ["w-m3-1", "w-m3-2"], m: ["uint32 *p 指针+", "💥 +0x04 变 +0x10!", "写飞到隔壁寄存器!", "💥 硬件状态错乱!"], cap: "💥 惨案 1：对 <code>uint32_t *base</code> 做 C 语言指针加法 <code>base + 0x04</code>——C 编译器自动乘以 4 变成 +0x10，一脚踩歪 12 字节！", v: "<strong>💥 C 指针算术头号暗坑：</strong>字节偏移必须先转 <code>uintptr_t</code> 相加再强转指针，或直接用原厂结构体成员访问！", cls: "danger" }
        ],
        mask_oops: [
          { x: 584, y: 86, t: "忘清旧位直接 |= !", tone: "err", w: ["w-m3-1", "w-m3-2", "w-m3-3"], m: ["原值 0b110 (6)", "想改 0b001 (1)", "💥 直接 |= 变 0b111!", "💥 错配成模式 7!"], cap: "💥 惨案 2：多比特位域原值是 6(110b)，没先用 <code>& ~mask</code> 清零就直接 <code>|= 1</code>——结果按位或变成 7(111b)，彻底配成错模式！", v: "<strong>💥 多位域修改铁律：</strong>只有 1 变 1 时才能直接 <code>|=</code>；修改多位域必须“先按掩码清零，再或入新值”！", cls: "danger" }
        ],
        resv_write: [
          { x: 584, y: 86, t: "写保留位/未看访问权!", tone: "warn", w: ["w-m3-2", "w-m3-3"], m: ["⚠ 整字覆盖写 0!", "改坏 Reserved 位!", "或写只读 R 位无效", "行为未定义!"], cap: "⚠ 惨案 3：直接把整 32 位寄存器硬写成常量覆盖掉未公开的 Reserved 复位默认值（某些硬件保留位复位是 1），引发隐蔽异常！", v: "<strong>🛡 尊重 Reserved 位：</strong>除非手册明写“写 0”，否则对普通控制寄存器一律读出后仅改目标位域，保持保留位原值！", cls: "warn" }
        ]
      }
    });
    if (V3.mountLineAuditor) {
      V3.mountLineAuditor(document.getElementById("m03-audit"), {
        good: [
          { code: "uint32_t v = reg; v = (v & ~FIELD_MSK) | (((uint32_t)newVal << FIELD_POS) & FIELD_MSK); reg = v;", tag: "标准多位域修改", status: "ok", msg: "先按掩码清旧位再限幅写入新值，不越位也不破坏相邻位与保留位。" },
          { code: "#define REG32(addr) (*(volatile uint32_t *)(uintptr_t)(addr)) /* 必加 volatile */", tag: "volatile 防优化", status: "ok", msg: "阻止编译器把反复轮询硬件状态位优化成死循环或删掉写操作。" },
          { code: "/* 核验地址：对照 SVD 与 Registers TRM 基址+步长+偏移完全一致 */", tag: "双源对账", status: "ok", msg: "调试器里看内存窗口前先手算物理地址，杜绝 SVD 版本不匹配误读。" }
        ],
        bad: [
          { code: "uint32_t *base = (uint32_t *)0x40310700U; *(base + 0x04U) = 1U; /* 实际写了 0x40310710! */", tag: "💥 C 指针步长×4坑", status: "bad", msg: "uint32_t 指针 +4 等于 +16 字节！必须用 uintptr_t 或结构体偏移！" },
          { code: "reg |= (1U << MODE_POS); /* 原先 MODE=6(110b)，直接或运算变成 7(111b)! */", tag: "💥 未先清掩码", status: "bad", msg: "多位域不先清零就直接按位或，旧的 1 比特永远残留！" },
          { code: "uint32_t *stat = (uint32_t *)0x40260000U; while((*stat & 1U) == 0U) {} /* 漏 volatile! */", tag: "💥 开 -O2 变死循环", status: "bad", msg: "编译器把第一次读出的值缓存进寄存器，再也不会重新读硬件状态！" }
        ]
      }, "good", 0);
    }

    /* ================= m04：RW1C 误清事故与寄存器读写安全陷阱显微镜 ================= */
    mountMicroscope({
      id: "m04-trap-microscope", p: "v3m04",
      playLabel: "▶ 自动慢放 RW1C 事故",
      wires: ["w-m4-1", "w-m4-2", "w-m4-3"],
      metrics: ["attr", "op", "side", "sync"],
      shakeId: "b-m4-reg",
      scenarios: {
        ok: [
          { x: 96, y: 86, t: "识别 RW1C 属性", tone: "ok", w: [], m: ["INTR = RW1C!", "写 1 清该位", "写 0 保持不变", "绝禁读改写!"], cap: "第 0 步：在 Reg TRM 看到中断状态寄存器属性标着 RW1C（Read / Write-1-to-Clear），立刻拉响防误清警报！", v: "<strong>RW1C 黄金法则：</strong>只想清 bit 0？直接 <code>INTR = (1U << 0);</code>！绝不读出来再 <code>|=</code> 写回去！" },
          { x: 340, y: 86, t: "只写 1<<bit 清源✓", tone: "ok", w: ["w-m4-1", "w-m4-2"], m: ["写 0x00000001", "bit0 清零 ✓", "隔壁 bit1 保住✓", "0 丢中断 ✓"], cap: "第 1 步：哪怕此时隔壁 bit 1 的中断刚置 1，我们只往 bit 0 写 1、其余写 0，bit 1 纹丝不动安全保留！", v: "<strong>✓ 为什么芯片要设计 RW1C：</strong>正是为了让你用单条无锁写指令原子清除单个事件，而不用关中断做读-改-写！" },
          { x: 584, y: 86, t: "写后回读同步✓", tone: "ok", w: ["w-m4-1", "w-m4-2", "w-m4-3"], m: ["(void)INTR 回读", "冲刷写缓冲 ✓", "退 ISR 无假重入✓", "时序 100% 稳✓"], cap: "✓ 第 2 步：在 ISR 退出前执行一次哑读 <code>(void)INTR;</code> 冲刷 Cortex-M 总线写缓冲，保证清标志已真正到达外设！", v: "<strong>🎉 根治幽灵二次中断：</strong>清 RW1C 标志 + 写后回读同步 = 既不丢隔壁中断，也不重复进同一中断！" }
        ],
        rmw_wipe: [
          { x: 340, y: 86, t: "INTR |= 1 误杀隔壁!", tone: "err", w: ["w-m4-1", "w-m4-2"], m: ["读出 bit0=1,bit1=1", "💥 写回 0b11!", "💥 隔壁 bit1 被清杀!", "💥 永久丢事件!"], cap: "💥 惨案 1：对 RW1C 寄存器写了 <code>INTR |= (1U << 0)</code>！读出时隔壁 bit 1 刚好也是 1，写回时把两个 1 全写进去，直接把隔壁中断杀掉永不触发！", v: "<strong>💥 嵌入式最经典血案：</strong>永远不要对 RW1C 中断标志使用 <code>|=</code>，永远直接整字赋 <code>INTR = (1U << bit);</code>！", cls: "danger" }
        ],
        no_readback: [
          { x: 584, y: 86, t: "没回读假重入!", tone: "err", w: ["w-m4-1", "w-m4-2", "w-m4-3"], m: ["写清除还在缓冲", "CPU 立刻退 ISR!", "中断线仍高 2 拍!", "💥 立刻进空 ISR!"], cap: "💥 惨案 2：CM4 跑在 160MHz 极快，清外设标志的写命令还堵在慢速 AHB-PERI 桥里，CPU 已经退出 ISR——NVIC 见线还高立刻又拉进一次空中断！", v: "<strong>🛡 零成本根治法：</strong>在 ISR 清除外设中断标志后加一行 <code>(void)REG->INTR;</code> 强制读回同步！", cls: "danger" }
        ],
        key_locked: [
          { x: 96, y: 86, t: "写保护锁死被忽略!", tone: "warn", w: ["w-m4-1"], m: ["⚠ WDT / CM4_PWR", "未写 0x05FA / 解锁!", "写操作硬件静默丢弃", "配了像没配!"], cap: "⚠ 惨案 3：改写带密钥保护的寄存器（如 WDT、CM4_PWR_CTL 高 16 位 `0x05FA`）时忘了解锁或漏填密钥——硬件静默忽略你的写入！", v: "<strong>🛡 改完务必回读核验：</strong>凡涉及时钟、看门狗、放核、安全寄存器，先查 Reg TRM 写保护/密钥字段，写完读回确认生效！", cls: "warn" }
        ]
      }
    });
    if (V3.mountLineAuditor) {
      V3.mountLineAuditor(document.getElementById("m04-audit"), {
        good: [
          { code: "SCB4->INTR_M = SCB_INTR_M_SPI_DONE_Msk; (void)SCB4->INTR_M;", tag: "原子清 RW1C + 回读", status: "ok", msg: "只向目标位写 1 不伤隔壁标志，且通过回读冲刷写缓冲杜绝假重入。" },
          { code: "GPIO_PRT14->OUT_SET = (1U << 2U); /* 用硬件原子 SET/CLR 寄存器改单脚 */", tag: "无锁原子操作引脚", status: "ok", msg: "免去读-改-写 OUT 寄存器，即使高低优先级任务/中断同时改同组不同脚也绝不竞态！" },
          { code: "CPUSS->CM4_PWR_CTL = (0x05FAUL << 16) | 3UL; /* 合法密钥解锁放核 */", tag: "带密钥合法写入", status: "ok", msg: "满足 TRAVEO T2G 关键控制寄存器的硬件防误写保护机制。" }
        ],
        bad: [
          { code: "SCB4->INTR_M |= SCB_INTR_M_SPI_DONE_Msk; /* 致命误杀隔壁中断标志! */", tag: "💥 RW1C 用了 |=", status: "bad", msg: "凡是当时为 1 的其他中断位在读出再写回时全被写了 1 而一起清除，导致隐蔽丢中断！" },
          { code: "GPIO_PRT14->OUT |= (1U << 2U); /* 多任务/ISR 并发改同 Port 不同脚 */", tag: "💥 读改写竞态丢失", status: "bad", msg: "高优中断插在读和写之间改了 bit 3，返回后被低优任务的旧值写回覆盖！改用 OUT_SET/OUT_CLR！" },
          { code: "/* 清完中断标志后什么也不读直接退出 ISR，偶发每次中断进 2 次 */", tag: "⚠ 写缓冲假重入", status: "warn", msg: "在高速核+慢速外设桥架构上极常见，必须加一次外设回读同步。" }
        ]
      }, "good", 0);
    }

    /* ================= m05：原理图 → 封装脚 → Pxx.y → HSIOM 三向查找显微镜 ================= */
    mountMicroscope({
      id: "m05-pin-microscope", p: "v3m05",
      playLabel: "▶ 自动演练引脚查表",
      wires: ["w-m5-1", "w-m5-2", "w-m5-3"],
      metrics: ["net", "pin", "hsiom", "check"],
      shakeId: "b-m5-hsiom",
      scenarios: {
        ok: [
          { x: 96, y: 86, t: "原理图锁脚号", tone: "ok", w: [], m: ["CANB_TX 网络", "64-LQFP Pin 38", "对应 P14.0 ✓", "先看电路极性 ✓"], cap: "第 0 步：从 HB-1 原理图查到 CANB_TX 接在 MCU 第 38 脚，对应端口名 P14.0（并确认收发器 STB 接 Pin 8 = P5.1）！", v: "<strong>查脚四步起点：</strong>永远从原理图网络名和物理脚号出发，绝不凭记忆猜引脚！" },
          { x: 340, y: 86, t: "查 D1 复用大表", tone: "ok", w: ["w-m5-1", "w-m5-2"], m: ["查 P14.0 行 ✓", "CAN1_0_TX ✓", "ACT#7 复用列 ✓", "查驱动模式 ✓"], cap: "第 1 步：在 Datasheet Pinout Alternate Functions 表找到 P14.0，确认它支持 CAN1_0_TX 且记下对应 HSIOM 编号！", v: "<strong>✓ 双向复核：</strong>既要查 P14.0 能干什么，也要核对 CAN1_0 的 TX 和 RX 是否配成了同一组同一通道！" },
          { x: 584, y: 86, t: "配 HSIOM + 避冲突✓", tone: "ok", w: ["w-m5-1", "w-m5-2", "w-m5-3"], m: ["Port 选 HSIOM ✓", "方向/驱动正确✓", "0 脚位冲突 ✓", "SWD 安全保留✓"], cap: "✓ 第 2 步：在 Port 配置中写入对应 HSIOM 复用值与输出驱动模式，并核查全板 48 脚账本确认无双重占用！", v: "<strong>🎉 引脚查表闭环：</strong>原理图脚号 ↔ 端口名 Pxx.y ↔ 外设通道 ↔ HSIOM 编号四证合一，绝无悬空误配！" }
        ],
        wrong_hsiom: [
          { x: 584, y: 86, t: "HSIOM 写错 1 号!", tone: "err", w: ["w-m5-1", "w-m5-2", "w-m5-3"], m: ["P14.0 脚对了", "CAN1_0 开了", "💥 配成 ACT#6 错复用!", "💥 引脚纹丝不动!"], cap: "💥 惨案 1：端口和外设全对，唯独 HSIOM 复用号填错了 1 个数——把引脚连到了没启用的定时器上，CAN 引脚永远一条直线！", v: "<strong>💥 调不通外设必看寄存器：</strong>直接在调试器读 <code>HSIOM_PRT14->PORT_SEL0</code> 与 <code>GPIO_PRT14->CFG</code>，3 秒立破案！", cls: "danger" }
        ],
        pin_conflict: [
          { x: 340, y: 86, t: "两外设抢同一脚!", tone: "err", w: ["w-m5-1", "w-m5-2"], m: ["SCB3 占 P13.0", "💥 TCPWM 也配 P13.0", "后初始化覆盖前者!", "💥 通信随机挂掉!"], cap: "💥 惨案 2：两个人分别配置 SPI 和 PWM，没共用一张引脚账本，全挑中了 P13.0——后初始化者把前者的 HSIOM 顶掉了！", v: "<strong>🛡 全板唯一引脚账本：</strong>项目开工第一天建好 64 脚全量分配表（含未用脚安全配置与 SWD 锁定），严禁私改！", cls: "danger" }
        ],
        rx_no_inbuf: [
          { x: 584, y: 86, t: "输入脚漏开输入缓冲!", tone: "err", w: ["w-m5-2", "w-m5-3"], m: ["CAN_RX 引脚对了", "HSIOM 也对了", "💥 驱动模式=高阻无输入!", "💥 永远读不到 RX!"], cap: "💥 惨案 3：CYT2BL 引脚高阻模拟态（Analog High-Z）默认关断数字输入缓冲器！给 CAN_RX/SPI_MISO 选错模式会永远读 0！", v: "<strong>💥 TRAVEO T2G GPIO 关键区分：</strong>数字输入脚（RX/MISO/INT）必须使能数字输入缓冲（High-Z Digital Input + IN_EN=1）！", cls: "danger" }
        ]
      }
    });
    if (V3.mountLineAuditor) {
      V3.mountLineAuditor(document.getElementById("m05-audit"), {
        good: [
          { code: "/* 四元组账本 */ Pin 38 = P14.0 = CAN1_0_TX = HSIOM_ACT_7 (Strong Drive, Output)", tag: "四证合一零歧义", status: "ok", msg: "原理图、Datasheet、Port 配置和硬件寄存器值全部一一对应。" },
          { code: "/* 输入脚配置 */ Pin 39 = P14.1 = CAN1_0_RX = High-Z Digital Input (IN_EN = 1)", tag: "开启数字输入缓冲", status: "ok", msg: "确保外部收发器 RXD 信号能畅通传入 M_TTCAN 接收前端。" },
          { code: "/* 锁定调试脚 */ P23.5 (SWDIO) & P23.6 (SWCLK) 标记为 LOCKED，禁止复用为业务 IO", tag: "防烧板失联", status: "ok", msg: "在开发与产测阶段始终保留稳定调试救援入口。" }
        ],
        bad: [
          { code: "/* 凭旧项目经验把 CAN_RX 设为纯 Analog High-Z（IN_EN=0） */", tag: "💥 永远收不到帧", status: "bad", msg: "示波器在 MCU 引脚上明明看到清晰 RXD 波形，但控制器内部收到的永远是死电平！" },
          { code: "/* 把同一颗 SBC 的 CS、SCK 配在 SCB4，却把 MISO 随手选到 SCB3 的引脚 */", tag: "💥 跨外设拼凑无效", status: "bad", msg: "同一个通信通道的 TX/RX/SCK/CS 必须属于同一个物理外设实例（如全归 SCB4）！" },
          { code: "/* 未用引脚全部留浮空输入（无上下拉），装车后耗电且易受干扰 */", tag: "⚠ 漏电与 EMI 隐患", status: "warn", msg: "未用悬空数字输入端易在阈值附近震荡产生穿透电流，应设为模拟高阻态或确定上下拉。" }
        ]
      }, "good", 0);
    }

    if (V3.bindDiagramModal) V3.bindDiagramModal();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
