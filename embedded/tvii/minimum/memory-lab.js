(function () {
  "use strict";
  const lab = document.getElementById("memory-lab");
  if (!lab) return;
  const byId = function (id) { return document.getElementById(id); };
  const mode = byId("memory-mode");
  const next = byId("memory-next");
  const play = byId("memory-play");
  const status = byId("memory-status");
  let step = 0;
  let timer = null;

  // 依据 D3 表 19-1（第 254 页）与第 255 页注释整理的教学模型
  const causes = {
    por:    { hv: true,  name: "POR 冷上电", note: "上电时 SRAM 内容与 ECC 都随机。" },
    xres:   { hv: true,  name: "XRES 外部复位", note: "SBC 拉低复位脚也属于这一类。" },
    wdt:    { hv: true,  name: "基本 WDT", note: "片内基本看门狗复位属于 HV 类。" },
    soft:   { hv: false, wb: true,  name: "软件复位", note: "写缓冲已排空，属于有序关闭。" },
    softwb: { hv: false, wb: false, name: "软件复位（写缓冲未排空）", note: "最后一次字节写可能还在写缓冲里。" },
    mcwdt:  { hv: false, wb: true,  name: "MCWDT", note: "多计数器看门狗复位属于 LV 类。" }
  };

  function stop() {
    if (timer !== null) window.clearInterval(timer);
    timer = null;
    play.setAttribute("aria-pressed", "false");
    play.textContent = "自动播放";
  }

  function retainedText(c) {
    if (step < 1) return "待判断";
    if (c.hv) return step >= 3 ? "0（HV 类：不保持，已清零）" : "不可信（HV 类：SRAM 不保持）";
    if (!c.wb) return "42 或旧字节（写缓冲未排空，候选需校验）";
    return "候选 42（LV 类，交应用校验）";
  }

  function render() {
    const c = causes[mode.value] || causes.por;
    const messages = [
      "复位后：还没有读复位原因，SRAM 中任何值都不可信。",
      "读 RES_CAUSE：" + c.name + "，属于 " + (c.hv ? "HV" : "LV") + " 类。" + c.note +
        (c.hv ? "启动代码用 32 位写初始化本核 SRAM，建立 ECC。" : "SRAM 内容保留，ECC 有效，不需要重新初始化保持段。"),
      "复制 .data：把 Flash 镜像中的 7 复制到运行地址。任何复位都要做。",
      "清零 .bss；保持段" + (c.hv ? "按 HV 类复位清零。" : "保留，交给应用做版本与校验检查。"),
      "进入 main：后续由 EcuM 初始化驱动。最后 6 KB 中的变量无论哪种复位都不能当作保留数据使用。"
    ];
    byId("memory-data").textContent = step >= 2 ? "7" : "待初始化";
    byId("memory-bss").textContent = step >= 3 ? "0" : "待初始化";
    byId("memory-retained").textContent = retainedText(c);
    const last6 = byId("memory-last6");
    if (last6) last6.textContent = step === 0 ? "待判断" : "不保证（原厂引导可能改写）";
    status.textContent = messages[step];
    status.dataset.step = String(step);
    lab.querySelectorAll("[data-memory-step]").forEach(function (item) {
      item.classList.toggle("is-active", Number(item.dataset.memoryStep) === step);
    });
    next.disabled = step >= 4;
    play.disabled = step >= 4;
  }

  function advance() {
    if (step < 4) step += 1;
    if (step >= 4) stop();
    render();
  }

  function restart() {
    stop();
    step = 0;
    render();
  }

  next.addEventListener("click", function () { stop(); advance(); });
  byId("memory-restart").addEventListener("click", restart);
  mode.addEventListener("change", restart);
  play.addEventListener("click", function () {
    if (timer !== null) { stop(); return; }
    if (step >= 4) return;
    play.setAttribute("aria-pressed", "true");
    play.textContent = "暂停播放";
    timer = window.setInterval(advance, 1500);
  });
  render();
}());
