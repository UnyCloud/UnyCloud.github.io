function firstLightTrace(scenario) {
  if (scenario === "reset-held") {
    return [{ time: 0, event: "电源已满足课堂条件，复位仍有效", lamp: false }];
  }

  const trace = [
    { time: 0, event: "电源条件已满足；复位解除", lamp: false },
    { time: 2, event: "CM0+ 进入用户代码", lamp: false },
    { time: 3, event: "发出第二核启动请求", lamp: false },
    { time: 4, event: "CM4F 进入用户代码", lamp: false },
    { time: 6, event: "CM4F 的程序变量准备完成", lamp: false },
    { time: 7, event: "OS 已启动；后续初始化正在执行", lamp: false },
    { time: 12, event: "后续初始化成功；标记就绪", lamp: false },
  ];
  const ready = 12;
  const interval = 10;
  const firstDue = scenario === "early-alarm" ? 8 : ready + interval;
  let lamp = false;
  for (let time = firstDue; !lamp; time += interval) {
    lamp = time >= ready;
    trace.push({
      time,
      event: lamp ? "任务执行：首次亮灯" : "周期触发；仍未就绪，本次不动灯",
      lamp,
    });
  }
  return trace.sort((a, b) => a.time - b.time);
}

if (typeof module === "object" && module.exports) module.exports = firstLightTrace;

if (typeof document !== "undefined") {
  const lab = document.getElementById("first-light-lab");
  if (lab) {
    const scenario = lab.querySelector("#startup-scenario");
    const lamp = lab.querySelector("#startup-led");
    const status = lab.querySelector("#startup-status");
    const context = lab.querySelector("#startup-context");
    const timeline = lab.querySelector("#startup-timeline");
    const step = lab.querySelector("#startup-step");
    let trace = firstLightTrace(scenario.value);
    let count = 0;

    function render() {
      const current = trace[count - 1];
      const lit = Boolean(current?.lamp);
      lamp.textContent = lit ? "灯亮" : "灯灭";
      lamp.toggleAttribute("data-lit", lit);
      status.textContent = current ? `${current.time} ms · ${current.event}` : "等待上电";
      context.textContent = !current ? "还没有启动记录。" :
        count < trace.length ? "可以继续到下一事件。" :
        lit ? "回放到首次业务输出为止。" : "停在复位关口，没有用户入口记录。";
      const rows = trace.slice(0, count).map(({ time, event, lamp }) =>
        [`${time} ms`, event, lamp ? "亮" : "灭"]);
      if (!rows.length) rows.push(["—", "还没有启动记录", "灭"]);
      timeline.replaceChildren(...rows.map(values => {
        const row = document.createElement("tr");
        values.forEach(value => { row.insertCell().textContent = value; });
        return row;
      }));
      step.setAttribute("aria-disabled", String(count === trace.length));
    }

    function restart() {
      trace = firstLightTrace(scenario.value);
      count = 0;
      render();
    }
    scenario.addEventListener("change", restart);
    lab.querySelector("#startup-restart").addEventListener("click", restart);
    lab.querySelector("#startup-run").addEventListener("click", () => {
      count = trace.length;
      render();
    });
    step.addEventListener("click", () => {
      if (count === trace.length) return;
      count += 1;
      render();
    });
    restart();
    lab.hidden = false;
  }
}
