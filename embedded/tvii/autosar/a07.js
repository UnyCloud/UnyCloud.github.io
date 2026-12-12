// a07 交互实验：按 Crypto Driver / Csm R22-11 的作业状态机与排队规则，推演一个驱动对象上的调用序列。
// 规则简化自 SWS_Crypto_00017–00034、00117–00121 与 SWS_Csm_01044、01045；作业名、优先级均为假想示例。
(function () {
  var lab = document.getElementById('job-lab');
  if (!lab) return;
  lab.hidden = false;
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };

  var PRESETS = [
    { q: 2, text: 'J_MacGen SYNC SINGLECALL 30\nJ_MacVer SYNC SINGLECALL 30' },
    { q: 2, text: 'J_SigVer ASYNC START 10\nMAIN\nJ_SigVer ASYNC UPDATE\nJ_MacGen SYNC SINGLECALL 30\nMAIN\nJ_SigVer ASYNC FINISH\nMAIN\nJ_MacGen SYNC SINGLECALL 30' },
    { q: 2, text: 'J_A ASYNC SINGLECALL 5\nJ_B ASYNC SINGLECALL 8\nJ_C ASYNC SINGLECALL 12\nJ_D ASYNC SINGLECALL 3\nMAIN\nMAIN\nMAIN\nMAIN' },
    { q: 2, text: 'J_X SYNC START+FINISH\nJ_X SYNC UPDATE\nJ_X SYNC START\nJ_X SYNC UPDATE\nJ_X SYNC FINISH' },
    { q: 2, text: 'J_S SYNC START\nJ_S SYNC UPDATE\nJ_S SYNC START\nJ_S SYNC UPDATE+FINISH' }
  ];
  var BITS = { START: 1, UPDATE: 2, FINISH: 4, STREAMSTART: 3, SINGLECALL: 7 };

  function parseMode(tok) {
    if (/^0x[0-9a-f]+$/i.test(tok)) return parseInt(tok, 16) & 7;
    var m = 0, parts = tok.toUpperCase().split('+');
    for (var i = 0; i < parts.length; i++) {
      if (!(parts[i] in BITS)) return -1;
      m |= BITS[parts[i]];
    }
    return m;
  }
  function modeName(m) {
    if (m === 7) return 'SINGLECALL';
    var n = [];
    if (m & 1) n.push('START');
    if (m & 2) n.push('UPDATE');
    if (m & 4) n.push('FINISH');
    return n.join('+') || '0';
  }

  function run() {
    var qsize = Math.max(0, Math.min(8, Math.round(parseFloat($('j-q').value))));
    if (!isFinite(qsize)) qsize = 0;
    var lines = $('j-seq').value.split(/\r?\n/);
    var jobs = {}, obj = { owner: null, computing: null }, queue = [];
    var out = [], step = 0;

    function job(name) {
      if (!jobs[name]) jobs[name] = { state: 'IDLE', proc: 'SYNC', prio: 0, mode: 0 };
      return jobs[name];
    }
    function status() {
      var q = queue.map(function (e) { return e.name + '(' + e.prio + ')'; }).join(', ');
      return '    对象：' + (obj.computing ? '正在计算 ' + obj.computing : (obj.owner ? '被 ' + obj.owner + ' 占用，等待输入' : '空闲')) +
        '；队列[' + queue.length + '/' + qsize + ']：' + (q || '空');
    }
    function line(n, call, ret, ok, note) {
      out.push('#' + n + ' ' + esc(call) + ' → <span class="' + (ok ? 'ok' : 'bad') + '">' + esc(ret) + '</span>' + (note ? '\n    ' + esc(note) : ''));
    }
    // 受理一次调用：对象此时空闲，或正被本作业占用
    function accept(name, j, mode) {
      var note = [], wasActive = j.state === 'ACTIVE';
      if ((mode & 1) && wasActive) note.push('START 丢弃此前的输入与中间结果（SWS_Crypto_00020）');
      j.state = 'ACTIVE';
      obj.owner = name;
      j.mode = mode;
      if (j.proc === 'SYNC') {
        if (mode & 4) {
          j.state = 'IDLE'; obj.owner = null;
          note.push('在调用者上下文中算完，结果已写入输出缓冲；作业回到 Idle');
        } else {
          note.push((wasActive && !(mode & 1) ? '继续喂数据，作业保持 Active' : '作业转为 Active') + '，驱动对象被它独占直到 FINISH（Crypto Driver 第 22 页）');
        }
      } else {
        obj.computing = name;
        note.push('异步受理：只交出信息，等下一次 MAIN 完成（SWS_Crypto_00027）');
      }
      return note.join('；');
    }
    function finishAsync() {
      var name = obj.computing, j = jobs[name];
      obj.computing = null;
      if (j.mode & 4) {
        j.state = 'IDLE'; obj.owner = null;
        return name + ' 计算完成 → CryIf_CallbackNotification → Csm 调用应用回调（FINISH 已置位，SWS_Csm_01044）';
      }
      return name + ' 本步完成，作业保持 Active 并继续占用对象；驱动回调通知上层可发下一步，应用回调要到 FINISH 才调用';
    }

    for (var i = 0; i < lines.length; i++) {
      var raw = lines[i].trim();
      if (!raw || raw.charAt(0) === '#') continue;
      step++;
      var tk = raw.split(/\s+/);
      if (tk[0].toUpperCase() === 'MAIN') {
        var msg = [];
        if (obj.computing) msg.push(finishAsync());
        if (!obj.computing && !obj.owner && queue.length) {
          var best = 0;
          for (var k = 1; k < queue.length; k++) if (queue[k].prio > queue[best].prio) best = k;
          var e = queue.splice(best, 1)[0];
          msg.push('从队列取出优先级最高的 ' + e.name + '（' + e.prio + '）开始计算（SWS_Crypto_00030）');
          var je = jobs[e.name];
          je.state = 'ACTIVE'; je.mode = e.mode; obj.owner = e.name; obj.computing = e.name;
        }
        if (!msg.length) msg.push('无事可做');
        out.push('#' + step + ' MAIN\n    ' + esc(msg.join('；')));
        out.push(esc(status()));
        continue;
      }
      if (tk.length < 3) { out.push('#' + step + ' <span class="bad">无法解析：' + esc(raw) + '</span>'); continue; }
      var name = tk[0], proc = tk[1].toUpperCase(), mode = parseMode(tk[2]);
      if ((proc !== 'SYNC' && proc !== 'ASYNC') || mode < 0) { out.push('#' + step + ' <span class="bad">无法解析：' + esc(raw) + '</span>'); continue; }
      var j = job(name);
      j.proc = proc;
      if (tk[3] !== undefined && isFinite(parseFloat(tk[3]))) j.prio = parseFloat(tk[3]);
      var call = name + '(' + proc + ', ' + modeName(mode) + ')';

      if ((mode & 1) && (mode & 4) && !(mode & 2)) {
        line(step, call, 'E_NOT_OK', false, 'START 与 FINISH 同时置位却没有 UPDATE（SWS_Csm_01045），应使用 SINGLECALL');
      } else if (j.state === 'IDLE' && !(mode & 1)) {
        line(step, call, 'E_NOT_OK', false, '作业处于 Idle，调用不含 START（SWS_Crypto_00118）');
      } else if (obj.computing === name) {
        line(step, call, 'CRYPTO_E_BUSY', false, '本作业的上一步仍在计算，不能在处理中途再次提交或用 START 复位');
      } else if (obj.owner === null || obj.owner === name) {
        if (obj.owner === name && j.state === 'ACTIVE' && !(mode & 1)) {
          line(step, call, 'E_OK', true, '与对象当前作业相同，绕过队列直接处理（SWS_Crypto_00121）；' + accept(name, j, mode));
        } else {
          line(step, call, 'E_OK', true, accept(name, j, mode));
        }
      } else if (proc === 'SYNC') {
        line(step, call, 'CRYPTO_E_BUSY', false, '对象被 ' + obj.owner + ' 占用；同步作业不排队（SWS_Crypto_00034）');
      } else if (!(mode & 1)) {
        line(step, call, 'E_NOT_OK', false, '只有带 START 的作业才能入队（SWS_Crypto_00121 的推论）');
      } else if (queue.length < qsize) {
        queue.push({ name: name, prio: j.prio, mode: mode });
        line(step, call, 'E_OK', true, '对象忙，作业入队等待（SWS_Crypto_00033）');
      } else {
        line(step, call, 'CRYPTO_E_BUSY', false, qsize === 0 ? '队列深度为 0，排队已关闭（SWS_Crypto_00179）' : '队列已满（SWS_Crypto_00032）');
      }
      out.push(esc(status()));
    }
    $('j-out').innerHTML = out.length ? out.join('\n') : '（没有可推演的行）';
  }

  function load() {
    var p = PRESETS[+$('j-preset').value] || PRESETS[0];
    $('j-q').value = p.q;
    $('j-seq').value = p.text;
    run();
  }
  $('j-load').addEventListener('click', load);
  $('j-go').addEventListener('click', run);
  load();
})();
