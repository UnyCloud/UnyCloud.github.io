(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const qSel = $("p01-q");
  if (!qSel) return;

  // 实验 A：资料分诊器（全部为通用方法，条目内容为教学归纳）
  const Q = [
    { k: "器件有没有某个资源", lv: "L1 器件事实", first: "数据手册的功能表、实例表、引脚表（按封装列读，不读系列最大值）",
      no: "板上有没有接；软件有没有启用", cross: "手册修订号与实际料号；勘误", go: "m02、m05、c01#package" },
    { k: "寄存器位怎么工作", lv: "L1 器件事实", first: "寄存器手册的对应寄存器页（基址、偏移、访问属性、复位值）；必要时看架构手册的功能章节",
      no: "软件实际写了什么值", cross: "实例号换算；保留位与访问宽度", go: "m03、m04" },
    { k: "引脚实际接到哪里", lv: "L2 板级事实", first: "原理图网名 → 封装脚号；BOM 与装配选项",
      no: "引脚被配成什么复用/方向", cross: "板卡修订号；丝印；0 Ω 装配选项", go: "m05、b00" },
    { k: "软件打算启用什么", lv: "L4 配置输入", first: "配置工程的变体选择、模块与通道参数",
      no: "生成器是否按它生成；是否被编译", cross: "配置的修改时间 vs 生成物时间", go: "a01#four" },
    { k: "这次构建实际含什么", lv: "L5 生成与构建产物", first: "生成报告、映射文件、编译输出（同一次构建）",
      no: "目标存储器里的字节", cross: "时间戳顺序；符号地址 vs 镜像向量表", go: "p01#identity、p03" },
    { k: "板上现在运行的是哪一份", lv: "L6 运行观测", first: "经授权的只读观测：读目标存储器头部字节、运行状态；对照构建指纹",
      no: "别的条件下是否相同", cross: "调试器是否改变启动路径；观测条件记录", go: "s01#stops、p04" },
    { k: "标准接口怎样规定", lv: "L3 标准与源码", first: "对应版本的 AUTOSAR SWS（接口、参数、状态机、错误处理）",
      no: "供应商是否实现了可选项；本项目是否启用", cross: "供应商版本说明；配置输入", go: "a02–a15" },
    { k: "某个行为是谁决定的", lv: "L3/L4", first: "先判三种来源：标准规定、供应商扩展、集成者选择；再分别查规范、供应商文档、项目配置与代码",
      no: "用一种来源的结论代替另一种", cross: "三种来源是否冲突", go: "a00、a01#boundary" },
    { k: "现象的最早失效点在哪里", lv: "六级逐级", first: "沿 L1→L6 找“最早没有证据的一级”，再决定补哪种证据",
      no: "跳级猜测原因", cross: "每一级的版本接缝", go: "s00#debug、p02" }
  ];
  Q.forEach((q, i) => { const o = document.createElement("option"); o.value = i; o.textContent = q.k; qSel.appendChild(o); });
  const qOut = $("p01-qout");
  function showQ() {
    const q = Q[+qSel.value];
    qOut.textContent = "首选证据级别：" + q.lv + "\n首选资料：" + q.first + "\n不能证明：" + q.no + "\n需交叉核对：" + q.cross + "\n本书去处：" + q.go;
  }
  qSel.addEventListener("change", showQ); showQ();

  // 实验 B：结论分级器
  const LV = ["L1 器件", "L2 板级", "L3 标准/源码", "L4 配置", "L5 构建", "L6 运行"];
  const ST = ["已证实", "推断", "未证实", "不适用"];
  const RANK = { "已证实": 3, "推断": 2, "未证实": 1 };
  const CLAIMS = [
    { name: "芯片（封装）具备所需 CAN 通道", need: [1, 0, 0, 0, 0, 0] },
    { name: "板上该通道接了收发器", need: [1, 1, 0, 0, 0, 0] },
    { name: "软件配置了该通道", need: [0, 0, 1, 1, 0, 0] },
    { name: "本次构建包含该配置", need: [0, 0, 1, 1, 1, 0] },
    { name: "副核能启动", need: [1, 1, 1, 1, 1, 1] },
    { name: "总线上能看到该节点发送的帧", need: [1, 1, 1, 1, 1, 1] }
  ];
  const cSel = $("p01-claim"), cells = $("p01-cells"), cOut = $("p01-cout");
  CLAIMS.forEach((c, i) => { const o = document.createElement("option"); o.value = i; o.textContent = c.name; cSel.appendChild(o); });
  const sels = LV.map((name, i) => {
    const w = document.createElement("label"); w.textContent = name + " ";
    const s = document.createElement("select"); s.setAttribute("aria-label", name + " 证据状态");
    ST.forEach((t) => { const o = document.createElement("option"); o.textContent = t; s.appendChild(o); });
    s.value = "未证实"; s.addEventListener("change", calc); w.appendChild(s); cells.appendChild(w); return s;
  });
  function calc() {
    const c = CLAIMS[+cSel.value];
    let min = 3; const miss = []; let used = 0;
    c.need.forEach((n, i) => {
      if (!n) return; used++;
      const v = sels[i].value;
      if (v === "不适用") { miss.push(LV[i] + " 被标为“不适用”，但本断言依赖它"); min = Math.min(min, 1); return; }
      min = Math.min(min, RANK[v]);
      if (RANK[v] < 3) miss.push(LV[i] + "：" + v);
    });
    const word = min === 3 ? "已证实" : min === 2 ? "推断" : "未证实";
    let t = "断言：" + c.name + "\n依赖级别：" + c.need.map((n, i) => n ? LV[i] : null).filter(Boolean).join("、") + "\n当前可宣布：" + word;
    if (miss.length) t += "\n拉低结论的项：\n  - " + miss.join("\n  - ");
    else t += "\n所有依赖级别均为“已证实”（仍需确认版本接缝已核对）。";
    cOut.textContent = t; cOut.className = "lab-out " + (word === "已证实" ? "ok" : word === "未证实" ? "bad" : "");
  }
  cSel.addEventListener("change", calc);
  $("p01-reset").addEventListener("click", () => { sels.forEach((s) => (s.value = "未证实")); calc(); });
  $("p01-fill").addEventListener("click", () => { sels.forEach((s) => (s.value = "已证实")); calc(); });
  calc();
})();
