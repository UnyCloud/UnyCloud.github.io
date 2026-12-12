/* XCP 交互动画与波形舞台引擎（自包含，无依赖） */
(function (global) {
  'use strict';

  var reduceMotion = global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function setWire(svg, selector, state) {
    if (!svg) return;
    var els = svg.querySelectorAll(selector);
    els.forEach(function (el) {
      el.classList.remove('hot', 'flow', 'err', 'warn');
      if (state === 'hot') el.classList.add('hot');
      else if (state === 'flow') { el.classList.add('hot'); if (!reduceMotion) el.classList.add('flow'); }
      else if (state === 'err') el.classList.add('err');
      else if (state === 'warn') el.classList.add('warn');
    });
  }

  function moveOrb(orb, x, y, show) {
    if (!orb) return;
    orb.setAttribute('cx', String(x));
    orb.setAttribute('cy', String(y));
    orb.style.opacity = show === false ? '0' : '1';
  }

  function renderPacket(container, bytes) {
    if (!container) return;
    container.innerHTML = '';
    var row = document.createElement('div');
    row.className = 'pkt-row';
    bytes.forEach(function (b) {
      var box = document.createElement('div');
      box.className = 'pkt-byte ' + (b.cls || '');
      var hex = document.createElement('span');
      hex.className = 'hex';
      hex.textContent = b.hex;
      var lbl = document.createElement('span');
      lbl.className = 'lbl';
      lbl.textContent = b.lbl || '';
      box.appendChild(hex);
      box.appendChild(lbl);
      row.appendChild(box);
    });
    container.appendChild(row);
  }

  function Stepper(cfg) {
    this.steps = cfg.steps || [];
    this.idx = 0;
    this.timer = null;
    this.onStep = cfg.onStep || function () {};
    this.intervalMs = cfg.intervalMs || 1500;
    this.btnPrev = cfg.btnPrev || null;
    this.btnNext = cfg.btnNext || null;
    this.btnAuto = cfg.btnAuto || null;
    this.btnReset = cfg.btnReset || null;
    this._bind();
    this.go(0);
  }
  Stepper.prototype._bind = function () {
    var self = this;
    if (this.btnPrev) this.btnPrev.addEventListener('click', function () { self.stop(); self.go(self.idx - 1); });
    if (this.btnNext) this.btnNext.addEventListener('click', function () { self.stop(); self.go(self.idx + 1); });
    if (this.btnReset) this.btnReset.addEventListener('click', function () { self.stop(); self.go(0); });
    if (this.btnAuto) this.btnAuto.addEventListener('click', function () { self.toggle(); });
  };
  Stepper.prototype.go = function (i) {
    if (!this.steps.length) return;
    this.idx = Math.max(0, Math.min(this.steps.length - 1, i));
    if (this.btnPrev) this.btnPrev.disabled = (this.idx === 0);
    if (this.btnNext) this.btnNext.disabled = (this.idx === this.steps.length - 1);
    this.onStep(this.steps[this.idx], this.idx, this.steps.length);
  };
  Stepper.prototype.start = function () {
    var self = this;
    if (this.timer) return;
    if (this.idx >= this.steps.length - 1) this.go(0);
    if (this.btnAuto) this.btnAuto.textContent = '⏸ 暂停';
    this.timer = setInterval(function () {
      if (self.idx >= self.steps.length - 1) { self.stop(); return; }
      self.go(self.idx + 1);
    }, this.intervalMs);
  };
  Stepper.prototype.stop = function () {
    if (this.timer) { clearInterval(this.timer); this.timer = null; }
    if (this.btnAuto) this.btnAuto.textContent = '▶ 自动播放';
  };
  Stepper.prototype.toggle = function () {
    if (this.timer) this.stop(); else this.start();
  };

  global.XcpStage = {
    setWire: setWire,
    moveOrb: moveOrb,
    renderPacket: renderPacket,
    Stepper: Stepper,
    reduceMotion: reduceMotion
  };
})(window);
