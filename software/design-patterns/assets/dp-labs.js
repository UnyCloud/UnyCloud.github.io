/* 23 个 GoF 模式专属「动手秒懂」互动沙盘（零依赖，纯原生 JS）
   自动注入在页面顶部大白话卡之后、正文代码之前，让读者先玩 10 秒建立直觉。 */
(function () {
  'use strict';

  function el(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }

  function shell(title, sub) {
    var box = el('section', 'dp-lab');
    box.id = 'dpLab';
    box.innerHTML =
      '<div class="dp-lab-h"><span class="tag">动手实验室</span><b>' + title + '</b><small>' + sub + '</small></div>' +
      '<div class="dp-lab-body"><div class="dp-lab-bar" id="labBar"></div><div class="dp-lab-stage" id="labStage"></div><div class="dp-lab-narr" id="labNarr">点上面任意按钮开始体验！</div></div>';
    return {
      box: box,
      bar: box.querySelector('#labBar'),
      stage: box.querySelector('#labStage'),
      narr: box.querySelector('#labNarr')
    };
  }

  function btn(bar, txt, fn, cls) {
    var b = el('button', 'dp-lab-btn ' + (cls || ''), txt);
    b.type = 'button';
    b.onclick = function () { fn(b); };
    bar.appendChild(b);
    return b;
  }

  var LABS = {
    /* 2.1 工厂方法 */
    'p2/c01': function () {
      var s = shell('物流工厂下单台', '客户端只传类型名，工厂查表造货；试着动态注册新运输工具“飞机”！');
      var reg = { truck: { ico: '🚚', nm: '卡车', cap: '陆运 200 箱' }, ship: { ico: '🚢', nm: '轮船', cap: '海运 800 箱' } };
      var last = null;
      function paint(kind) {
        var p = reg[kind];
        var list = Object.keys(reg).map(function (k) {
          return '<div class="dp-mini-card' + (k === kind ? ' lit' : '') + '"><b>' + reg[k].ico + ' ' + reg[k].nm + '</b><small>key="' + k + '" · ' + reg[k].cap + '</small></div>';
        }).join('');
        s.stage.innerHTML = '<div style="font-size:12px;color:#8fa3c4;margin-bottom:8px">工厂注册表 REG[]（共 ' + Object.keys(reg).length + ' 种产品）：</div><div class="dp-lab-cards">' + list + '</div>';
        if (!kind) return;
        if (p) {
          s.narr.className = 'dp-lab-narr';
          s.narr.innerHTML = '客户端调用 <code>create("' + kind + '")</code> → 工厂命中表项，返回 <b>' + p.ico + ' ' + p.nm + '</b> → 统一调用 <code>deliver()</code>：' + p.cap + '！客户端压根不知道具体类名。';
        } else {
          s.narr.className = 'dp-lab-narr err';
          s.narr.innerHTML = '客户端调用 <code>create("' + kind + '")</code> → 工厂表里没注册，显式返回 <code>NULL</code>！点「+ 动态注册飞机」再试试！';
        }
      }
      btn(s.bar, '🚚 要卡车 ("truck")', function () { paint('truck'); }, 'on');
      btn(s.bar, '🚢 要轮船 ("ship")', function () { paint('ship'); });
      btn(s.bar, '✈️ 要飞机 ("plane")', function () { paint('plane'); });
      btn(s.bar, '+ 向工厂注册飞机', function (b) {
        reg.plane = { ico: '✈️', nm: '货机', cap: '空运 50 箱 · 当日达' };
        b.disabled = true; b.textContent = '✓ 已注册飞机';
        paint('plane');
      }, 'warn');
      paint('truck');
      return s.box;
    },

    /* 2.2 抽象工厂 */
    'p2/c02': function () {
      var s = shell('一整套 UI 皮肤工厂切换器', '选一家风格工厂，按钮/输入框/弹窗整套成族产出，杜绝混搭！');
      var themes = {
        win: { nm: 'Windows 工厂', bg: '#112238', bd: '#4da3ff', r: '4px', tag: '直角蓝框' },
        mac: { nm: 'macOS 工厂', bg: '#1e1b2e', bd: '#a78bfa', r: '14px', tag: '圆润毛玻璃' },
        ind: { nm: '工业终端工厂', bg: '#1d180c', bd: '#ffb85c', r: '0px', tag: '高对比黄黑' }
      };
      function paint(k, mix) {
        var t = themes[k];
        var t2 = mix ? themes.ind : t;
        s.stage.innerHTML =
          '<div class="dp-lab-cards">' +
          '<div class="dp-mini-card" style="background:' + t.bg + ';border-color:' + t.bd + ';border-radius:' + t.r + '"><b>[ 确认按钮 ]</b><small>' + t.nm + ' · ' + t.tag + '</small></div>' +
          '<div class="dp-mini-card" style="background:' + t.bg + ';border-color:' + t.bd + ';border-radius:' + t.r + '"><b>☑ 记住密码</b><small>' + t.nm + ' · 同族复选框</small></div>' +
          '<div class="dp-mini-card' + (mix ? ' err' : '') + '" style="background:' + t2.bg + ';border-color:' + (mix ? '#ff6b7a' : t2.bd) + ';border-radius:' + t2.r + '"><b>💬 提示弹窗</b><small>' + (mix ? '⚠ 混进了别的家族！' : t2.nm + ' · 同族弹窗') + '</small></div>' +
          '</div>';
        s.narr.className = 'dp-lab-narr' + (mix ? ' err' : '');
        s.narr.innerHTML = mix
          ? '<b>💥 跨家族混搭灾难！</b>没有抽象工厂把关时，很容易出现 macOS 按钮配 Windows 弹窗甚至不兼容的底层句柄。用抽象工厂，全套只从一个工厂拿！'
          : '当前使用 <b>' + t.nm + '</b>：业务代码只需换一根工厂指针，全站按钮、复选框、弹窗瞬间整套切换，100% 风格与底层协议兼容！';
      }
      btn(s.bar, '🪟 Windows 套装', function () { paint('win', false); }, 'on');
      btn(s.bar, '🍎 macOS 套装', function () { paint('mac', false); });
      btn(s.bar, '⚙️ 工业终端套装', function () { paint('ind', false); });
      btn(s.bar, '⚠ 演示混搭事故', function () { paint('mac', true); }, 'bad');
      paint('win', false);
      return s.box;
    },

    /* 2.3 建造者 */
    'p2/c03': function () {
      var s = shell('分步盖房子建造器', '勾选施工项看小房子逐步成型，最后点「校验交付」体验 build() 体检！');
      var st = { base: true, wall: true, roof: false, pool: false, garage: false };
      function paint(msg, isErr) {
        s.stage.innerHTML =
          '<svg viewBox="0 0 420 155" style="width:100%;max-width:460px;height:auto;display:block;margin:0 auto">' +
          '<rect x="10" y="132" width="400" height="12" rx="4" fill="' + (st.base ? '#43d6a8' : '#1c2436') + '"/>' +
          '<text x="210" y="142" text-anchor="middle" fill="' + (st.base ? '#051510' : '#586985') + '" font-size="9.5" font-weight="700">' + (st.base ? '✓ 钢筋地基' : '缺地基!') + '</text>' +
          (st.wall ? '<rect x="115" y="68" width="150" height="64" fill="#1b2b4a" stroke="#7c9cff" stroke-width="2"/><rect x="172" y="94" width="34" height="38" fill="#0d1526" stroke="#7c9cff"/>' : '<rect x="115" y="68" width="150" height="64" fill="none" stroke="#2c3a56" stroke-dasharray="5 5"/>') +
          (st.roof ? '<polygon points="100,70 190,22 280,70" fill="rgba(255,184,92,.28)" stroke="#ffb85c" stroke-width="2"/>' : '') +
          (st.pool ? '<rect x="18" y="106" width="84" height="24" rx="6" fill="rgba(61,219,217,.3)" stroke="#3ddbd9" stroke-width="1.5"/><text x="60" y="122" text-anchor="middle" fill="#a8fffb" font-size="10">🏊 泳池</text>' : '') +
          (st.garage ? '<rect x="275" y="84" width="115" height="48" rx="4" fill="#182238" stroke="#a78bfa" stroke-width="1.5"/><text x="332" y="112" text-anchor="middle" fill="#d8c8ff" font-size="11">🚗 车库</text>' : '') +
          '</svg>';
        if (msg) { s.narr.className = 'dp-lab-narr' + (isErr ? ' err' : ''); s.narr.innerHTML = msg; }
      }
      var items = [['base', '① 铺地基 (必填)'], ['wall', '② 砌墙体 (必填)'], ['roof', '③ 盖屋顶'], ['pool', '④ 挖泳池 (可选)'], ['garage', '⑤ 建车库 (可选)']];
      items.forEach(function (it) {
        var b = btn(s.bar, it[1], function (x) {
          st[it[0]] = !st[it[0]];
          x.classList.toggle('on', st[it[0]]);
          paint('当前链式调用：<code>HouseBuilder()' + Object.keys(st).filter(function (k) { return st[k]; }).map(function (k) { return '.with_' + k + '()'; }).join('') + '.build()</code>', false);
        }, st[it[0]] ? 'on' : '');
      });
      btn(s.bar, '✓ build() 校验交付', function () {
        if (!st.base || !st.wall) paint('<b>💥 build() 拦截退货！</b>缺少必填项（' + (!st.base ? '地基' : '墙体') + '），建造者拒绝交出半成品，防止空中楼阁！', true);
        else paint('<b>🎉 build() 体检通过，交付成品！</b>所有必填项齐备，可选配置按需装配，可读性甩 10 参数构造函数十条街！', false);
      }, 'warn');
      paint('点上面按钮开关各个建造步骤，试试取消「铺地基」再点「build() 校验交付」！', false);
      return s.box;
    },

    /* 2.4 原型 */
    'p2/c04': function () {
      var s = shell('原型克隆实验室：深拷贝 vs 浅拷贝现场', '从满配母体怪物克隆副本，再修改副本属性，亲眼看深浅拷贝的生死差别！');
      var proto = { name: '精英兽人', hp: 500, weapon: '烈焰斧' };
      var clones = [];
      var shallow = false;
      function paint(msg, err) {
        var cards = '<div class="dp-mini-card lit"><b>🧬 母体原型 (0x1000)</b><small>HP=' + proto.hp + ' · 武器=' + proto.weapon + '</small></div>' +
          clones.map(function (c, i) {
            return '<div class="dp-mini-card' + (c.dirty ? ' err' : '') + '"><b>🐑 克隆体 #' + (i + 1) + ' (' + c.addr + ')</b><small>HP=' + c.hp + ' · 武器=' + c.weapon + (c.shared ? ' (共用指针!)' : ' (独立副本)') + '</small></div>';
          }).join('');
        s.stage.innerHTML = '<div class="dp-lab-cards">' + cards + '</div>';
        if (msg) { s.narr.className = 'dp-lab-narr' + (err ? ' err' : ''); s.narr.innerHTML = msg; }
      }
      btn(s.bar, '🧬 clone() 深拷贝一只', function () {
        shallow = false;
        clones.push({ addr: '0x20' + (clones.length + 1) + '0', hp: proto.hp, weapon: proto.weapon, shared: false });
        paint('深拷贝克隆成功：新对象拿到了独立内存，改克隆体绝不会影响母体！');
      }, 'on');
      btn(s.bar, '⚠ 演示浅拷贝克隆', function () {
        shallow = true;
        clones.push({ addr: '0x30' + (clones.length + 1) + '0', hp: proto.hp, weapon: proto.weapon, shared: true });
        paint('⚠ 浅拷贝克隆了一只：它的武器指针偷偷指向了母体的同一块内存！现在点「把克隆体武器改成木棒」看看！', true);
      }, 'bad');
      btn(s.bar, '🔨 把最新克隆体武器改成“木棒”', function () {
        if (!clones.length) return paint('先点前面按钮克隆一只吧！');
        var last = clones[clones.length - 1];
        last.weapon = '破木棒';
        if (last.shared) {
          proto.weapon = '破木棒';
          last.dirty = true;
          paint('<b>💥 串味灾难！</b>因为浅拷贝共享了指针，改克隆体把母体的烈焰斧也改成破木棒了！这就是 C/C++ 写 clone() 必须深拷贝的原因！', true);
        } else {
          paint('<b>✓ 完美隔离！</b>克隆体换成了破木棒，母体依然拿着烈焰斧，互不干扰！');
        }
      });
      btn(s.bar, '↺ 重置', function () { proto.weapon = '烈焰斧'; clones = []; paint('已重置母体。'); });
      paint('先点「深拷贝」或「浅拷贝」，再点「修改克隆体武器」，立刻看懂原型模式最大深坑！');
      return s.box;
    },

    /* 2.5 单例 */
    'p2/c05': function () {
      var s = shell('全局唯一配置中心：多线程争抢验证', '三个模块同时调 Config::instance()，看它们拿到的地址是不是同一个！');
      var cfg = { created: false, level: 'INFO', callers: [] };
      function paint(msg) {
        s.stage.innerHTML =
          '<div class="dp-lab-cards">' +
          '<div class="dp-mini-card' + (cfg.created ? ' lit' : '') + '"><b>👑 唯一实例 @ 0x7F001000</b><small>' + (cfg.created ? ('log_level = ' + cfg.level + ' · 引用方 ' + cfg.callers.length + ' 个') : '尚未创建（懒加载等待首次调用）') + '</small></div>' +
          cfg.callers.map(function (c) {
            return '<div class="dp-mini-card"><b>' + c + '</b><small>ptr = 0x7F001000 · 读到 ' + cfg.level + '</small></div>';
          }).join('') + '</div>';
        s.narr.innerHTML = msg;
      }
      ['模块 A (网络)', '模块 B (存储)', '模块 C (UI)'].forEach(function (nm) {
        btn(s.bar, nm + ' 获取实例', function () {
          var first = !cfg.created;
          cfg.created = true;
          if (cfg.callers.indexOf(nm) === -1) cfg.callers.push(nm);
          paint(first
            ? '<b>首次调用！</b>' + nm + ' 触发构造唯一实例 @ <code>0x7F001000</code>（C++11 局部 static 天然加锁保护）。'
            : '<b>复用同一份！</b>' + nm + ' 直接拿到已存在的 <code>0x7F001000</code>，零重复构造！');
        });
      });
      btn(s.bar, '⚙ 把日志级别改为 DEBUG', function () {
        cfg.created = true;
        cfg.level = cfg.level === 'INFO' ? 'DEBUG' : 'INFO';
        paint('因为全系统共享同一份地址 <code>0x7F001000</code>，一处改成 <b>' + cfg.level + '</b>，所有模块瞬间同步感知！');
      }, 'warn');
      paint('依次点 3 个模块获取实例，再改日志级别，体验唯一入口。');
      return s.box;
    },

    /* 3.1 适配器 */
    'p3/c01': function () {
      var s = shell('方钉塞圆孔 · 适配器几何实验室', '拖动方钉边长，看适配器如何实时套用公式 r = w × √2 / 2 翻译给圆孔判断！');
      var w = 6;
      var range = el('input'); range.type = 'range'; range.min = '2'; range.max = '10'; range.step = '0.5'; range.value = '6'; range.style.accentColor = '#43d6a8';
      var lbl = el('span', '', '方钉边长 w = 6.0');
      s.bar.appendChild(lbl); s.bar.appendChild(range);
      function paint() {
        var holeR = 5;
        var eqR = w * Math.SQRT2 / 2;
        var ok = eqR <= holeR;
        var scale = 11, cx = 190, cy = 74;
        var sq = w * scale;
        lbl.textContent = '方钉边长 w = ' + w.toFixed(1) + '（圆孔半径 = 5.0）';
        s.stage.innerHTML =
          '<svg viewBox="0 0 380 148" style="width:100%;max-width:420px;height:auto;display:block;margin:0 auto">' +
          '<circle cx="' + cx + '" cy="' + cy + '" r="' + (holeR * scale) + '" fill="rgba(124,156,255,.12)" stroke="#7c9cff" stroke-width="2.5"/>' +
          '<rect x="' + (cx - sq / 2) + '" y="' + (cy - sq / 2) + '" width="' + sq + '" height="' + sq + '" fill="' + (ok ? 'rgba(67,214,168,.25)' : 'rgba(255,107,122,.28)') + '" stroke="' + (ok ? '#43d6a8' : '#ff6b7a') + '" stroke-width="2"/>' +
          '<text x="' + cx + '" y="' + (cy + 4) + '" text-anchor="middle" fill="#fff" font-size="11" font-family="monospace">r_eq=' + eqR.toFixed(2) + '</text>' +
          '</svg>';
        s.narr.className = 'dp-lab-narr' + (ok ? '' : ' err');
        s.narr.innerHTML = '适配器对外伪装成 <code>RoundPeg</code>，内部把方钉边长 <code>' + w.toFixed(1) + '</code> 换算成等效半径 <b>' + eqR.toFixed(2) + '</b> → 圆孔（R=5.0）判定：<b>' + (ok ? '✓ 塞得进！' : '✗ 四个角卡住了，塞不进！') + '</b>';
      }
      range.oninput = function () { w = +this.value; paint(); };
      paint();
      return s.box;
    },

    /* 3.2 桥接 */
    'p3/c02': function () {
      var s = shell('桥接画布：3 种形状 × 3 种渲染器（只要 6 个类！）', '左边换形状、右边换渲染器，两根维度完全解耦自由组合！');
      var shape = 'circle', rend = 'vec';
      function paint() {
        var fill = rend === 'vec' ? 'rgba(67,214,168,.28)' : (rend === 'wire' ? 'none' : 'url(#pxPat)');
        var stroke = rend === 'vec' ? '#43d6a8' : (rend === 'wire' ? '#7c9cff' : '#ffb85c');
        var dash = rend === 'wire' ? 'stroke-dasharray="5 4"' : '';
        var prim = shape === 'circle'
          ? '<circle cx="190" cy="68" r="46" fill="' + fill + '" stroke="' + stroke + '" stroke-width="3" ' + dash + '/>'
          : (shape === 'rect'
            ? '<rect x="135" y="24" width="110" height="88" rx="6" fill="' + fill + '" stroke="' + stroke + '" stroke-width="3" ' + dash + '/>'
            : '<polygon points="190,18 248,112 132,112" fill="' + fill + '" stroke="' + stroke + '" stroke-width="3" ' + dash + '/>');
        s.stage.innerHTML = '<svg viewBox="0 0 380 136" style="width:100%;max-width:420px;height:auto;display:block;margin:0 auto">' +
          '<defs><pattern id="pxPat" width="8" height="8" patternUnits="userSpaceOnUse"><rect width="6" height="6" fill="rgba(255,184,92,.45)"/></pattern></defs>' + prim + '</svg>';
        s.narr.innerHTML = '当前桥接组合：<b>' + { circle: '圆形', rect: '矩形', tri: '三角形' }[shape] + '</b> → 持有渲染器指针 → <b>' + { vec: '矢量平滑渲染', px: '像素点阵渲染', wire: 'CAD 线框渲染' }[rend] + '</b>。如果再加一种“五角星”，只需新写 1 个类，立刻自动兼容全部 3 种渲染器！';
      }
      [['circle', '⭕ 圆形'], ['rect', '⬜ 矩形'], ['tri', '🔺 三角']].forEach(function (x, i) {
        btn(s.bar, x[1], function (b) { shape = x[0]; paint(); }, i === 0 ? 'on' : '');
      });
      [['vec', '✨ 矢量引擎'], ['px', '🟩 像素引擎'], ['wire', '📐 线框引擎']].forEach(function (x) {
        btn(s.bar, x[1], function () { rend = x[0]; paint(); }, 'warn');
      });
      paint();
      return s.box;
    },

    /* 3.3 组合 */
    'p3/c03': function () {
      var s = shell('目录树递归汇总：枝与叶统一 size() 接口', '往任意文件夹塞文件，看总大小如何沿树形结构一路递归冒泡计算！');
      var tree = {
        nm: '/root', ch: [
          { nm: 'readme.md', sz: 12 },
          { nm: 'drivers/', ch: [{ nm: 'led.ko', sz: 48 }, { nm: 'spi.ko', sz: 64 }] }
        ]
      };
      function calc(node) { return node.ch ? node.ch.reduce(function (a, c) { return a + calc(c); }, 0) : node.sz; }
      function renderNode(n, dep) {
        var sz = calc(n);
        var isDir = !!n.ch;
        var out = '<div style="margin-left:' + (dep * 22) + 'px;padding:5px 10px;margin-bottom:4px;border-radius:8px;border:1px solid ' + (isDir ? 'rgba(124,156,255,.35)' : 'rgba(67,214,168,.28)') + ';background:' + (isDir ? 'rgba(124,156,255,.08)' : 'rgba(67,214,168,.06)') + ';display:flex;justify-content:space-between;font:600 12.5px/1.3 var(--mono)">' +
          '<span>' + (isDir ? '📂 ' : '📄 ') + n.nm + '</span><span style="color:#8ff5d6">' + sz + ' KB</span></div>';
        if (isDir) n.ch.forEach(function (c) { out += renderNode(c, dep + 1); });
        return out;
      }
      function paint(msg) {
        s.stage.innerHTML = renderNode(tree, 0);
        s.narr.innerHTML = msg || '调用方只对根节点调了一句 <code>root->size()</code>，得到 <b>' + calc(tree) + ' KB</b>——完全不用写 <code>if (is_folder)</code>！';
      }
      btn(s.bar, '+ 根目录加 30KB 文件', function () { tree.ch.push({ nm: 'app_' + tree.ch.length + '.bin', sz: 30 }); paint('新增叶子节点：根节点自动递归算出最新总大小 <b>' + calc(tree) + ' KB</b>！'); }, 'on');
      btn(s.bar, '+ drivers/ 加 80KB 驱动', function () { tree.ch[1].ch.push({ nm: 'i2c_' + tree.ch[1].ch.length + '.ko', sz: 80 }); paint('往子文件夹塞文件：<code>drivers/</code> 和 <code>/root</code> 逐级自动汇总！'); });
      btn(s.bar, '+ 嵌套三级子目录', function () { tree.ch[1].ch.push({ nm: 'sub/', ch: [{ nm: 'sensor.ko', sz: 25 }] }); paint('嵌套再深，调用代码依然是一句 <code>root->size()</code>！'); }, 'warn');
      paint();
      return s.box;
    },

    /* 3.4 装饰器 */
    'p3/c04': function () {
      var s = shell('洋葱装饰器叠加器：一层只加一件事', '点按钮一层层给核心文本套外壳（顺带对比调换顺序后的不同结果）！');
      var layers = [];
      var META = {
        bold: { nm: '加粗', col: '#7c9cff', fn: function (x) { return '<b>' + x + '</b>'; } },
        enc:  { nm: 'AES加密', col: '#ffb85c', fn: function (x) { return 'ENC(' + x + ')'; } },
        zip:  { nm: 'GZIP压缩', col: '#43d6a8', fn: function (x) { return 'ZIP[' + x + ']'; } },
        log:  { nm: '打日志', col: '#c084fc', fn: function (x) { return 'LOG{' + x + '}'; } }
      };
      function paint() {
        var val = 'hello';
        layers.forEach(function (k) { val = META[k].fn(val); });
        var html = '<div class="dp-onion" style="border-color:#5876a4;background:#0f1728"><span class="olb" style="color:#9fb6d8">核心对象 Core</span><code style="color:#fff">"hello"</code></div>';
        layers.forEach(function (k) {
          var m = META[k];
          html = '<div class="dp-onion" style="border-color:' + m.col + ';background:rgba(255,255,255,.02)"><span class="olb" style="color:' + m.col + '">+ ' + m.nm + ' 装饰器</span>' + html + '</div>';
        });
        s.stage.innerHTML = '<div style="text-align:center;overflow-x:auto">' + html + '</div>';
        s.narr.innerHTML = '当前叠加 <b>' + layers.length + '</b> 层 → 最终流式输出：<code>' + val.replace(/</g, '&lt;').replace(/>/g, '&gt;') + '</code>。注意先压缩再加密和先加密再压缩完全不同！';
      }
      Object.keys(META).forEach(function (k) {
        btn(s.bar, '+ 套一层 ' + META[k].nm, function () { if (layers.length < 5) { layers.push(k); paint(); } });
      });
      btn(s.bar, '脱掉最外层', function () { layers.pop(); paint(); }, 'warn');
      btn(s.bar, '清空外壳', function () { layers = []; paint(); });
      paint();
      return s.box;
    },

    /* 3.5 外观 */
    'p3/c05': function () {
      var s = shell('家庭影院总控台：手动 5 步 vs 外观一键观影', '点「一键看电影」看外观模式自动按顺序编排全部子系统！');
      var devs = [
        { k: 'light', nm: '💡 客厅吊灯', on: '调暗至 10%', off: '全亮', st: false },
        { k: 'screen', nm: '🎞️ 电动幕布', on: '已降下', off: '已收起', st: false },
        { k: 'proj', nm: '📽️ 投影仪', on: 'HDMI1 4K', off: '待机', st: false },
        { k: 'amp', nm: '🔊 环绕功放', on: '杜比 5.1', off: '静音', st: false },
        { k: 'play', nm: '▶️ 蓝光机', on: '正在播放', off: '停止', st: false }
      ];
      function paint(msg) {
        s.stage.innerHTML = '<div class="dp-lab-cards">' + devs.map(function (d) {
          return '<div class="dp-mini-card' + (d.st ? ' lit' : '') + '"><b>' + d.nm + '</b><small>' + (d.st ? d.on : d.off) + '</small></div>';
        }).join('') + '</div>';
        if (msg) s.narr.innerHTML = msg;
      }
      btn(s.bar, '🎬 外观一键观影 watch_movie()', function () {
        devs.forEach(function (d) { d.st = false; });
        paint('外观门面开始按顺序编排 5 个子系统…');
        devs.forEach(function (d, i) {
          setTimeout(function () {
            d.st = true;
            paint(i === devs.length - 1 ? '<b>🎉 观影就绪！</b>调用方只按了 1 个按钮，完全不用记 5 台设备的启动顺序！' : '外观自动执行第 ' + (i + 1) + ' 步：开启 ' + d.nm + '…');
          }, (i + 1) * 280);
        });
      }, 'on');
      btn(s.bar, '⏹ 一键散场 end_movie()', function () {
        devs.forEach(function (d) { d.st = false; });
        paint('外观按逆序安全关闭了全部 5 个子系统。');
      }, 'warn');
      paint('点「外观一键观影」，看 1 个入口如何把 5 台复杂设备的启停全部收口！');
      return s.box;
    },

    /* 3.6 享元 */
    'p3/c06': function () {
      var s = shell('享元省内存计算器：10,000 棵树的奇迹', '拖动森林里的树木数量，对比「每棵自存贴图」vs「享元共享 2 份树型」！');
      var n = 5000;
      var range = el('input'); range.type = 'range'; range.min = '100'; range.max = '20000'; range.step = '100'; range.value = '5000'; range.style.accentColor = '#43d6a8';
      var lbl = el('span', '', '森林树木数量：5000 棵');
      s.bar.appendChild(lbl); s.bar.appendChild(range);
      function paint() {
        lbl.textContent = '森林树木数量：' + n + ' 棵';
        var noFlyMB = (n * 4 / 1024).toFixed(2);
        var flyMB = ((2 * 4 + n * 0.016) / 1024).toFixed(3);
        var saved = (100 - (flyMB / noFlyMB) * 100).toFixed(1);
        s.stage.innerHTML =
          '<div class="dp-lab-cards">' +
          '<div class="dp-mini-card err"><b>✗ 不用享元（每棵存 4KB 贴图）</b><small style="font-size:18px;color:#ff8080;margin:4px 0">' + noFlyMB + ' MB</small><small>嵌入式 RAM 直接 OOM 爆炸！</small></div>' +
          '<div class="dp-mini-card lit"><b>✓ 用享元（共享 2 份树型 + 每棵只存 16B 坐标）</b><small style="font-size:18px;color:#43d6a8;margin:4px 0">' + flyMB + ' MB</small><small>立省 ' + saved + '% 内存！</small></div>' +
          '</div>';
        s.narr.innerHTML = '森林里有 <b>' + n + '</b> 棵树，但树皮贴图其实只有「松树 / 橡树」2 份！把不变的贴图放进只读共享池，每棵树只记 <code>(x, y, type_ptr)</code>，瞬间省下 <b>' + saved + '%</b> 内存！';
      }
      range.oninput = function () { n = +this.value; paint(); };
      paint();
      return s.box;
    },

    /* 3.7 代理 */
    'p3/c07': function () {
      var s = shell('缓存与鉴权代理：首次穿透慢加载 → 二次秒回！', '点同一部视频两次感受缓存代理加速，再打开「无权限模式」看保护代理如何拦截！');
      var cache = {}, auth = true;
      function req(vid) {
        if (!auth) {
          s.stage.innerHTML = '<div class="dp-mini-card err"><b>🚫 保护代理拦截！</b><small>未登录用户试图访问 ' + vid + ' → 真实磁盘/服务器根本未被惊动！</small></div>';
          s.narr.className = 'dp-lab-narr err';
          s.narr.innerHTML = '代理挡在前面检查 Token 失败，直接 403 拒绝，保护了背后昂贵的真实服务！';
          return;
        }
        s.narr.className = 'dp-lab-narr';
        if (cache[vid]) {
          s.stage.innerHTML = '<div class="dp-mini-card lit"><b>⚡ 代理缓存命中！（耗时 1 ms）</b><small>视频：' + vid + ' · 直接从内存返回，零磁盘 I/O！</small></div>';
          s.narr.innerHTML = '<b>二次访问瞬间起飞！</b>代理发现缓存里已有 <code>' + vid + '</code>，直接秒回，调用方完全感知不到背后有没有穿透。';
        } else {
          s.stage.innerHTML = '<div class="dp-mini-card warn"><b>⏳ 代理缓存未命中 → 穿透读取慢速磁盘中…</b><small>视频：' + vid + '（模拟耗时 700 ms）</small></div>';
          s.narr.innerHTML = '首次请求 <code>' + vid + '</code>，代理放行给真实对象加载，并在返回前顺手存进缓存…';
          setTimeout(function () {
            cache[vid] = true;
            s.stage.innerHTML = '<div class="dp-mini-card lit"><b>✓ 加载完成并已写入代理缓存！（耗时 700 ms）</b><small>现在再点一次 ' + vid + ' 感受 1 ms 秒回！</small></div>';
            s.narr.innerHTML = '已缓存 <code>' + vid + '</code>！马上再点一次同一按钮看看！';
          }, 700);
        }
      }
      btn(s.bar, '🎬 播放视频 A', function () { req('movie_A.mp4'); }, 'on');
      btn(s.bar, '🎬 播放视频 B', function () { req('movie_B.mp4'); });
      btn(s.bar, '🔒 切换：当前有权限 ✓', function (b) { auth = !auth; b.textContent = auth ? '🔒 切换：当前有权限 ✓' : '🚫 切换：无权限（拦截）'; b.classList.toggle('bad', !auth); }, 'warn');
      btn(s.bar, '清空缓存', function () { cache = {}; s.stage.innerHTML = '缓存已清空。'; });
      s.stage.innerHTML = '<div style="color:#8fa3c4;font-size:13px">点击上方「播放视频 A」两次，对比首次穿透与二次命中缓存的耗时！</div>';
      return s.box;
    },

    /* 4.1 职责链 */
    'p4/c01': function () {
      var s = shell('报销审批职责链：调金额看单子流向哪一关', '拖动报销金额点提交，看每一关“能批就批，不能批顺手推给 next”！');
      var amt = 3500;
      var range = el('input'); range.type = 'range'; range.min = '200'; range.max = '60000'; range.step = '200'; range.value = '3500'; range.style.accentColor = '#43d6a8';
      var lbl = el('span', '', '报销金额：¥3500');
      s.bar.appendChild(lbl); s.bar.appendChild(range);
      var chain = [
        { nm: '组长', max: 1000 },
        { nm: '部门经理', max: 10000 },
        { nm: '财务总监', max: 50000 }
      ];
      function paint(hiIdx, doneIdx, fail) {
        s.stage.innerHTML = '<div class="dp-lab-cards">' + chain.map(function (c, i) {
          var cls = 'dp-mini-card' + (i === doneIdx ? ' lit' : (i === hiIdx ? ' warn' : ''));
          return '<div class="' + cls + '"><b>' + (i + 1) + '. ' + c.nm + '</b><small>权限 ≤ ¥' + c.max + '</small></div>';
        }).join('') + '<div class="dp-mini-card' + (fail ? ' err' : '') + '"><b>链尾兜底</b><small>超 ¥50000 驳回</small></div></div>';
      }
      range.oninput = function () { amt = +this.value; lbl.textContent = '报销金额：¥' + amt; paint(-1, -1, false); };
      btn(s.bar, '▶ 提交审批', function () {
        var i = 0;
        function tick() {
          if (i >= chain.length) {
            paint(-1, -1, true);
            s.narr.className = 'dp-lab-narr err';
            s.narr.innerHTML = '<b>链尾兜底驳回！</b>¥' + amt + ' 超过全部审批人权限，明确拒绝（绝不能静默丢弃请求）！';
            return;
          }
          if (amt <= chain[i].max) {
            paint(-1, i, false);
            s.narr.className = 'dp-lab-narr';
            s.narr.innerHTML = '<b>✓ ' + chain[i].nm + ' 批准了 ¥' + amt + '！</b>处理完毕立刻终止传递，后面的节点压根不用打扰。';
          } else {
            paint(i, -1, false);
            s.narr.className = 'dp-lab-narr';
            s.narr.innerHTML = chain[i].nm + ' 权限不够（≤¥' + chain[i].max + '），顺手递给 <code>next</code>…';
            i++;
            setTimeout(tick, 450);
          }
        }
        tick();
      }, 'on');
      paint(-1, -1, false);
      return s.box;
    },

    /* 4.2 命令 */
    'p4/c02': function () {
      var s = shell('可无限撤销/重做的命令历史栈', '每次编辑都打包成一个命令对象压入栈中，随时点 Undo / Redo 时光穿梭！');
      var doc = 'Hello', undoSt = [], redoSt = [];
      function exec(cmd) {
        cmd.do();
        undoSt.push(cmd);
        redoSt = [];
        paint('执行命令 <b>' + cmd.nm + '</b> 并压入撤销栈！');
      }
      function paint(msg) {
        s.stage.innerHTML =
          '<div style="font:800 20px/1.4 var(--mono);color:#8ff5d6;padding:8px 12px;background:#0d1526;border-radius:9px;margin-bottom:8px">文档内容："' + doc + '"</div>' +
          '<div style="font:500 12px/1.6 var(--mono);color:#98a8c7">撤销栈 (' + undoSt.length + ')：' + (undoSt.map(function (c) { return '[' + c.nm + ']'; }).join(' → ') || '空') + '</div>';
        s.narr.innerHTML = msg;
      }
      btn(s.bar, '+ 追加 "!"', function () { exec({ nm: '追加!', do: function () { doc += '!'; }, undo: function () { doc = doc.slice(0, -1); } }); }, 'on');
      btn(s.bar, '+ 追加 " C++"', function () { exec({ nm: '追加 C++', do: function () { doc += ' C++'; }, undo: function () { doc = doc.slice(0, -4); } }); });
      btn(s.bar, '大写化', function () { var old = doc; exec({ nm: '转大写', do: function () { doc = doc.toUpperCase(); }, undo: function () { doc = old; } }); });
      btn(s.bar, '↶ Undo 撤销', function () {
        var c = undoSt.pop(); if (!c) return paint('撤销栈已经空啦！');
        c.undo(); redoSt.push(c); paint('弹出命令 <b>' + c.nm + '</b> 并调用 <code>undo()</code>！');
      }, 'warn');
      btn(s.bar, '↷ Redo 重做', function () {
        var c = redoSt.pop(); if (!c) return paint('没有可重做的命令。');
        c.do(); undoSt.push(c); paint('重新执行命令 <b>' + c.nm + '</b>！');
      });
      paint('点上面几个编辑按钮，再连续点「↶ Undo 撤销」感受命令对象化的威力！');
      return s.box;
    },

    /* 4.3 解释器 */
    'p4/c03': function () {
      var s = shell('表达式语法树（AST）逐层求值台', '选一条算术表达式，亲眼看运算符作为分支节点、数字作为叶子节点如何从下往上算！');
      var EX = [
        { str: '(3 + 5) * 2', op: '*', l: { op: '+', l: 3, r: 5, v: 8 }, r: 2, v: 16 },
        { str: '(10 - 4) * 3', op: '*', l: { op: '-', l: 10, r: 4, v: 6 }, r: 3, v: 18 },
        { str: '(7 + 9) / 4', op: '/', l: { op: '+', l: 7, r: 9, v: 16 }, r: 4, v: 4 }
      ];
      var cur = 0, step = 0;
      function paint() {
        var e = EX[cur];
        s.stage.innerHTML =
          '<svg viewBox="0 0 420 155" style="width:100%;max-width:440px;height:auto;display:block;margin:0 auto">' +
          '<line x1="210" y1="30" x2="125" y2="75" stroke="#5876a4" stroke-width="2"/>' +
          '<line x1="210" y1="30" x2="295" y2="75" stroke="#5876a4" stroke-width="2"/>' +
          '<line x1="125" y1="75" x2="75" y2="122" stroke="#5876a4" stroke-width="2"/>' +
          '<line x1="125" y1="75" x2="175" y2="122" stroke="#5876a4" stroke-width="2"/>' +
          '<g><circle cx="210" cy="30" r="22" fill="' + (step >= 2 ? 'rgba(67,214,168,.28)' : '#121b2d') + '" stroke="' + (step >= 2 ? '#43d6a8' : '#7c9cff') + '" stroke-width="2"/><text x="210" y="35" text-anchor="middle" fill="#fff" font-size="14" font-weight="700">' + (step >= 2 ? e.v : e.op) + '</text></g>' +
          '<g><circle cx="125" cy="75" r="21" fill="' + (step >= 1 ? 'rgba(255,184,92,.28)' : '#121b2d') + '" stroke="' + (step >= 1 ? '#ffb85c' : '#7c9cff') + '" stroke-width="2"/><text x="125" y="80" text-anchor="middle" fill="#fff" font-size="13" font-weight="700">' + (step >= 1 ? e.l.v : e.l.op) + '</text></g>' +
          '<g><circle cx="295" cy="75" r="19" fill="#121b2d" stroke="#43d6a8" stroke-width="1.8"/><text x="295" y="80" text-anchor="middle" fill="#a8fffb" font-size="13">' + e.r + '</text></g>' +
          '<g><circle cx="75" cy="122" r="19" fill="#121b2d" stroke="#43d6a8" stroke-width="1.8"/><text x="75" y="127" text-anchor="middle" fill="#a8fffb" font-size="13">' + e.l.l + '</text></g>' +
          '<g><circle cx="175" cy="122" r="19" fill="#121b2d" stroke="#43d6a8" stroke-width="1.8"/><text x="175" y="127" text-anchor="middle" fill="#a8fffb" font-size="13">' + e.l.r + '</text></g>' +
          '</svg>';
        s.narr.innerHTML = step === 0 ? '表达式 <code>' + e.str + '</code> 已解析为语法树。点「下一步求值」看子树如何先算！' :
          (step === 1 ? '先算左子树：<code>' + e.l.l + ' ' + e.l.op + ' ' + e.l.r + ' = <b>' + e.l.v + '</b></code>！' :
            '<b>✓ 根节点收官：</b><code>' + e.l.v + ' ' + e.op + ' ' + e.r + ' = <b>' + e.v + '</b></code>！括号优先级由树形天然保证！');
      }
      EX.forEach(function (e, i) { btn(s.bar, e.str, function () { cur = i; step = 0; paint(); }, i === 0 ? 'on' : ''); });
      btn(s.bar, '▶ 逐步求值', function () { step = (step + 1) % 3; paint(); }, 'warn');
      paint();
      return s.box;
    },

    /* 4.4 迭代器 */
    'p4/c04': function () {
      var s = shell('换容器不改遍历代码：统一 next() 游标', '底层在数组/链表/树间随便换，外部只管点 it.next()！');
      var mode = 'arr', pos = -1;
      var items = ['A', 'B', 'C', 'D', 'E'];
      function paint() {
        var sep = mode === 'arr' ? '' : (mode === 'list' ? ' → ' : ' 🌿 ');
        s.stage.innerHTML =
          '<div style="font-size:12px;color:#8fa3c4;margin-bottom:8px">底层存储：<b>' + { arr: '连续数组 [0..4]', list: '单向链表 node->next', tree: '二叉树中序遍历' }[mode] + '</b>（调用方完全无感知！）</div>' +
          '<div class="dp-lab-cards">' + items.map(function (v, i) {
            return '<div class="dp-mini-card' + (i === pos ? ' lit' : '') + '" style="min-width:60px;text-align:center"><b>' + v + '</b><small>' + (i === pos ? '▲ 游标' : (mode === 'arr' ? '[' + i + ']' : 'node')) + '</small></div>';
          }).join(sep ? '<span style="align-self:center;color:#5876a4">' + sep + '</span>' : '') + '</div>';
        s.narr.innerHTML = pos < 0 ? '点「it.next()」推进游标；随时切换底层容器，你的遍历循环代码一行不用改！' :
          '<code>it.next()</code> 吐出元素 <b>"' + items[pos] + '"</b>，<code>has_next() = ' + (pos < items.length - 1 ? 'true' : 'false (到达终点)') + '</code>。';
      }
      btn(s.bar, '数组底层', function () { mode = 'arr'; pos = -1; paint(); }, 'on');
      btn(s.bar, '链表底层', function () { mode = 'list'; pos = -1; paint(); });
      btn(s.bar, '二叉树底层', function () { mode = 'tree'; pos = -1; paint(); });
      btn(s.bar, '▶ it.next()', function () { pos = (pos + 1 >= items.length) ? 0 : pos + 1; paint(); }, 'warn');
      paint();
      return s.box;
    },

    /* 4.5 中介者 */
    'p4/c05': function () {
      var s = shell('聊天室塔台：消灭网状蜘蛛网依赖', '点任意用户发消息，消息只交给中央聊天室，由聊天室统一转发给其他人！');
      var users = ['Alice', 'Bob', 'Carol', 'Dave'];
      function send(from) {
        s.stage.innerHTML =
          '<div class="dp-lab-cards">' + users.map(function (u) {
            var isMe = u === from;
            return '<div class="dp-mini-card' + (isMe ? ' warn' : ' lit') + '"><b>' + u + '</b><small>' + (isMe ? '📤 发给聊天室' : '📥 收到来自 ' + from + ' 的消息') + '</small></div>';
          }).join('') + '</div>';
        s.narr.innerHTML = '<b>' + from + '</b> 只认识「聊天室中介者」1 个对象，压根不持有另外 3 个人的指针！如果两两直连，10 个人要维护 45 条关系；用中介者永远只需 10 条！';
      }
      users.forEach(function (u) { btn(s.bar, '💬 ' + u + ' 发言', function () { send(u); }); });
      send('Alice');
      return s.box;
    },

    /* 4.6 备忘录 */
    'p4/c06': function () {
      var s = shell('游戏/配置时光机：拍快照随时读档', '改参数、拍快照，故意改乱后点任意历史存档一键回滚！');
      var hp = 100, lv = 1, snaps = [];
      function paint(msg) {
        s.stage.innerHTML =
          '<div class="dp-mini-card lit" style="margin-bottom:10px"><b>当前角色状态</b><small>等级 Lv.' + lv + ' · 血量 HP = ' + hp + '</small></div>' +
          '<div class="dp-lab-cards">' + (snaps.length ? snaps.map(function (sn, i) {
            return '<button type="button" class="dp-lab-btn" data-si="' + i + '">💾 读档 #' + (i + 1) + ' (Lv.' + sn.lv + ' / HP ' + sn.hp + ')</button>';
          }).join('') : '<span style="color:#7c8da8;font-size:12.5px">还没有存档——先点「📸 拍快照」吧！</span>') + '</div>';
        s.stage.querySelectorAll('[data-si]').forEach(function (b) {
          b.onclick = function () {
            var sn = snaps[+b.dataset.si];
            hp = sn.hp; lv = sn.lv;
            paint('<b>⏪ 时光倒流成功！</b>已从密封备忘录恢复到存档 #' + (+b.dataset.si + 1) + '（Lv.' + lv + ', HP=' + hp + '）！');
          };
        });
        if (msg) s.narr.innerHTML = msg;
      }
      btn(s.bar, '📸 拍快照 (save)', function () { snaps.push({ hp: hp, lv: lv }); paint('已生成只读快照 #' + snaps.length + '！现在去打 Boss 掉血再读档试试！'); }, 'on');
      btn(s.bar, '⬆️ 升级 (+1 Lv)', function () { lv++; hp = 100; paint('升级到 Lv.' + lv + '！'); });
      btn(s.bar, '💥 被 Boss 打残 (-80 HP)', function () { hp = Math.max(5, hp - 80); paint('残血警告（HP=' + hp + '）！点下方任意存档瞬间恢复！'); }, 'bad');
      paint('先点「📸 拍快照」存一个安全点，再去打 Boss 掉血，然后点存档体验读档！');
      return s.box;
    },

    /* 4.7 观察者 */
    'p4/c07': function () {
      var s = shell('温度广播站：动态订阅 / 退订 + 实时推送', '勾选订阅者再拖动温度滑块，看已订阅者瞬间同步更新、退订者完全静默！');
      var temp = 26;
      var subs = [
        { k: 'app', nm: '📱 手机 App', on: true },
        { k: 'lcd', nm: '🖥️ 现场大屏', on: true },
        { k: 'alarm', nm: '🚨 超温报警 (>35°C)', on: true },
        { k: 'mail', nm: '📧 邮件记录', on: false }
      ];
      var range = el('input'); range.type = 'range'; range.min = '10'; range.max = '45'; range.value = '26'; range.style.accentColor = '#43d6a8';
      var lbl = el('span', '', '温度：26°C');
      s.bar.appendChild(lbl); s.bar.appendChild(range);
      subs.forEach(function (sub) {
        btn(s.bar, sub.nm, function (b) {
          sub.on = !sub.on; b.classList.toggle('on', sub.on); paint();
        }, sub.on ? 'on' : '');
      });
      function paint() {
        lbl.textContent = '温度：' + temp + '°C';
        var hot = temp > 35;
        s.stage.innerHTML = '<div class="dp-lab-cards">' + subs.map(function (sub) {
          if (!sub.on) return '<div class="dp-mini-card" style="opacity:.42"><b>' + sub.nm + '</b><small>已退订（收不到通知）</small></div>';
          var isAl = sub.k === 'alarm' && hot;
          return '<div class="dp-mini-card ' + (isAl ? 'err' : 'lit') + '"><b>' + sub.nm + '</b><small>' + (isAl ? '🔥 哔哔报警！' + temp + '°C 超限!' : '收到推送：' + temp + '°C') + '</small></div>';
        }).join('') + '</div>';
        var nOn = subs.filter(function (x) { return x.on; }).length;
        s.narr.innerHTML = '温度计只广播了一句 <code>notify(' + temp + ')</code> → <b>' + nOn + '</b> 个已订阅者自动响应，温度计本身完全不知道外面挂着几个屏幕或报警器！';
      }
      range.oninput = function () { temp = +this.value; paint(); };
      paint();
      return s.box;
    },

    /* 4.8 状态 */
    'p4/c08': function () {
      var s = shell('订单状态机：试试故意点非法操作！', '每个状态自己决定允许什么动作——待支付时点“发货”立刻被红灯拦下！');
      var cur = 'UNPAID';
      var ZH = { UNPAID: '待支付', PAID: '已支付', SHIPPED: '已发货', DONE: '已完成', CANCEL: '已取消' };
      function act(ev) {
        var next = null, err = '';
        if (ev === 'pay') { if (cur === 'UNPAID') next = 'PAID'; else err = '只有「待支付」订单才能支付！'; }
        if (ev === 'ship') { if (cur === 'PAID') next = 'SHIPPED'; else err = '没付钱（或已发过货）绝不能发货！'; }
        if (ev === 'recv') { if (cur === 'SHIPPED') next = 'DONE'; else err = '还没发货怎么签收？'; }
        if (ev === 'cancel') { if (cur === 'UNPAID' || cur === 'PAID') next = 'CANCEL'; else err = '已发货/已完成订单不能直接取消，请走退货流程！'; }
        if (next) { cur = next; paint('✓ 状态平滑转移到 <b>' + ZH[cur] + '</b>！', false); }
        else { paint('<b>🚫 状态对象拒绝了非法转移：</b>' + err, true); }
      }
      function paint(msg, isErr) {
        s.stage.innerHTML = '<div class="dp-lab-cards">' + Object.keys(ZH).map(function (k) {
          return '<div class="dp-mini-card' + (k === cur ? (k === 'CANCEL' ? ' err' : ' lit') : '') + '"><b>' + ZH[k] + '</b><small>' + (k === cur ? '◀ 当前状态' : k) + '</small></div>';
        }).join('') + '</div>';
        s.narr.className = 'dp-lab-narr' + (isErr ? ' err' : '');
        s.narr.innerHTML = msg;
      }
      btn(s.bar, '💳 支付', function () { act('pay'); }, 'on');
      btn(s.bar, '📦 发货', function () { act('ship'); });
      btn(s.bar, '✅ 确认签收', function () { act('recv'); });
      btn(s.bar, '❌ 取消订单', function () { act('cancel'); }, 'bad');
      btn(s.bar, '↺ 新订单', function () { cur = 'UNPAID'; paint('已重置为「待支付」。试试直接点「📦 发货」看看！', false); });
      paint('当前状态「待支付」：试着直接点「📦 发货」看状态模式如何拦截非法流转！', false);
      return s.box;
    },

    /* 4.9 策略 */
    'p4/c09': function () {
      var s = shell('结账策略热替换：零 if/else 切换计价算法', '同一笔 ¥500 订单，一键换插不同计价策略函数！');
      var total = 500;
      var ST = {
        raw: { nm: '原价策略', f: function (x) { return x; }, expr: 'price' },
        off8: { nm: '8 折大促', f: function (x) { return x * 0.8; }, expr: 'price × 0.8' },
        cut: { nm: '满 300 减 80', f: function (x) { return x >= 300 ? x - 80 : x; }, expr: 'price >= 300 ? price - 80 : price' },
        vip: { nm: 'VIP 折上减 50', f: function (x) { return x * 0.85 - 50; }, expr: 'price × 0.85 - 50' }
      };
      function pick(k) {
        var st = ST[k], res = st.f(total);
        s.stage.innerHTML = '<div class="dp-lab-cards">' +
          '<div class="dp-mini-card"><b>输入原价</b><small style="font-size:18px;color:#fff">¥' + total + '</small></div>' +
          '<div class="dp-mini-card warn"><b>当前注入策略</b><small>' + st.nm + '：' + st.expr + '</small></div>' +
          '<div class="dp-mini-card lit"><b>实付金额</b><small style="font-size:18px;color:#43d6a8">¥' + res.toFixed(0) + '</small></div></div>';
        s.narr.innerHTML = '收银台只调了一句 <code>checkout(500, current_strategy)</code>！想加双十一“满 500 减 150”只要新增一个策略函数，收银台核心代码零改动！';
      }
      Object.keys(ST).forEach(function (k, i) { btn(s.bar, ST[k].nm, function () { pick(k); }, i === 0 ? 'on' : ''); });
      pick('raw');
      return s.box;
    },

    /* 4.10 模板方法 */
    'p4/c10': function () {
      var s = shell('饮品制作 SOP 模板骨架：固定步锁死，差异步子类填空', '切换饮品，看 4 步骨架中哪些步骤永远不变、哪些步骤由子类替换！');
      var REC = {
        tea:    { nm: '冲泡绿茶', s2: '85°C 浸泡龙井茶叶 3 分钟', s4: '加一片新鲜柠檬' },
        coffee: { nm: '手冲咖啡', s2: '92°C 滤纸慢冲深烘咖啡粉', s4: '加燕麦奶与少量焦糖' },
        cocoa:  { nm: '热可可',   s2: '热牛奶融化 70% 黑巧可可粉', s4: '顶部撒棉花糖' }
      };
      function run(k) {
        var r = REC[k];
        var steps = [
          { n: '1. 烧水 (父类固定)', d: '统一烧热基础液体', fix: true },
          { n: '2. 冲泡 (子类填空!)', d: r.s2, fix: false },
          { n: '3. 倒入杯中 (父类固定)', d: '统一过滤装杯', fix: true },
          { n: '4. 加配料 (子类填空!)', d: r.s4, fix: false }
        ];
        s.stage.innerHTML = '<div class="dp-lab-cards">' + steps.map(function (st) {
          return '<div class="dp-mini-card ' + (st.fix ? '' : 'lit') + '"><b>' + st.n + '</b><small>' + st.d + '</small></div>';
        }).join('') + '</div>';
        s.narr.innerHTML = '当前执行 <b>' + r.nm + '</b>：第 1、3 步锁死在基类模板里（防止漏步/乱序），子类只需覆写亮绿色的第 2、4 步！';
      }
      btn(s.bar, '🍵 泡绿茶', function () { run('tea'); }, 'on');
      btn(s.bar, '☕ 冲咖啡', function () { run('coffee'); });
      btn(s.bar, '🍫 热可可', function () { run('cocoa'); });
      run('tea');
      return s.box;
    },

    /* 4.11 访问者 */
    'p4/c11': function () {
      var s = shell('不改图形类，随时派新“外援专家”上门统计', '3 个图形节点雷打不动，切换不同访问者产出截然不同的统计报告！');
      var shapes = [
        { nm: '圆 (r=3)', area: 28.27, peri: 18.85, json: '{"type":"circle","r":3}' },
        { nm: '矩形 (4×5)', area: 20.00, peri: 18.00, json: '{"type":"rect","w":4,"h":5}' },
        { nm: '等边三角 (a=6)', area: 15.59, peri: 18.00, json: '{"type":"tri","a":6}' }
      ];
      function visit(kind) {
        var out = shapes.map(function (sh) {
          var v = kind === 'area' ? ('面积 = ' + sh.area) : (kind === 'peri' ? ('周长 = ' + sh.peri) : sh.json);
          return '<div class="dp-mini-card lit"><b>' + sh.nm + '</b><small>' + v + '</small></div>';
        }).join('');
        s.stage.innerHTML = '<div class="dp-lab-cards">' + out + '</div>';
        var sum = kind === 'area' ? '总面积 = 63.86' : (kind === 'peri' ? '总周长 = 54.85' : '已导出 3 条 JSON 记录');
        s.narr.innerHTML = '派出 <b>' + { area: '📐 面积访问者', peri: '📏 周长访问者', json: '🧾 JSON 导出访问者' }[kind] + '</b> 依次敲门 <code>shape.accept(visitor)</code> → <b>' + sum + '</b>！所有图形类一行没改！';
      }
      btn(s.bar, '📐 派「算面积访问者」', function () { visit('area'); }, 'on');
      btn(s.bar, '📏 派「算周长访问者」', function () { visit('peri'); });
      btn(s.bar, '🧾 派「导出 JSON 访问者」', function () { visit('json'); }, 'warn');
      visit('area');
      return s.box;
    }
  };

  function getKey() {
    var seg = location.pathname.replace(/\\/g, '/').split('/');
    var f = (seg.pop() || '').replace(/\.html$/i, '');
    var p = seg.pop() || '';
    return p + '/' + f;
  }

  function mount() {
    var fn = LABS[getKey()];
    if (!fn || document.getElementById('dpLab')) return;
    var anchor = document.getElementById('s1');
    if (anchor) anchor.parentNode.insertBefore(fn(), anchor);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
  else mount();
})();
