(() => {
  "use strict";
  const lab = document.getElementById("can-timing");
  if (!lab) return;
  const inputs = Object.fromEntries([...lab.querySelectorAll("input")].map(input => [input.name, input]));
  const output = lab.querySelector("output");
  const defaults = { clock: 20, divider: 2, tseg1: 15, tseg2: 4 };
  const text = (number) => number.toLocaleString("zh-CN", { maximumFractionDigits: 2 });
  function update() {
    const clock = inputs.clock.valueAsNumber;
    const divider = inputs.divider.valueAsNumber;
    const tseg1 = inputs.tseg1.valueAsNumber;
    const tseg2 = inputs.tseg2.valueAsNumber;
    const total = 1 + tseg1 + tseg2;
    const rate = clock * 1000 / (divider * total);
    const sample = 100 * (1 + tseg1) / total;
    lab.style.setProperty("--sync-width", `${100 / total}%`);
    lab.style.setProperty("--tseg1-width", `${100 * tseg1 / total}%`);
    lab.style.setProperty("--sample", `${sample}%`);
    const units = { clock: " MHz", divider: "", tseg1: " TQ", tseg2: " TQ" };
    for (const [name, input] of Object.entries(inputs)) {
      const value = `${input.value}${units[name]}`;
      lab.querySelector(`[data-read="${name}"]`).textContent = value;
      input.setAttribute("aria-valuetext", value);
    }
    output.textContent = `${total} TQ/位 · ${text(rate)} kbit/s · ${text(sample)}% 采样点`;
  }
  lab.addEventListener("input", update);
  for (const button of lab.querySelectorAll("[data-preset]")) {
    button.addEventListener("click", () => {
      for (const [name, value] of Object.entries(defaults)) inputs[name].value = value;
      if (button.dataset.preset === "half") inputs.clock.value = 10;
      update();
    });
  }
  update();
  lab.hidden = false;
})();
