/* صفحة الألعاب المنطقية (v18): ألعاب تفاعلية مستوحاة من Caribou و Bebras مع 5 مستويات وتقييم عالمي */
(() => {
"use strict";

const LOGIC_GAMES = [
  { id: "logic-hanoi", title: "أبراج هانوي", fr: "Tours de Hanoi", mark: "🗼",
    desc: "انقل جميع الأقراص إلى العمود الأيسر دون وضع قرص كبير فوق صغير.",
    rule: "الهدف: نقل البرج كاملاً إلى العمود الثالث بأقل عدد ممكن من الحركات. العدد المثالي لـ n قرصاً هو 2ⁿ − 1." },
  { id: "logic-2048", title: "لعبة 2048", fr: "Jeu 2048", mark: "2048",
    desc: "ادمج المربعات المتشابهة بالأسهم أو السحب للوصول إلى العدد المستهدف.",
    rule: "حرّك البلاطات في الاتجاهات الأربعة؛ كل بلاطتين متساويتين تندمجان في مجموعهما. صِل إلى البلاطة المستهدفة في كل مستوى!" },
  { id: "logic-lights", title: "لعبة الأضواء", fr: "Jeu de Lumières", mark: "💡",
    desc: "أطفئ جميع الأضواء؛ كل نقرة تقلب حالة المربع والمربعات الأربعة المجاورة له.",
    rule: "الهدف: إطفاء جميع المصابيح الصفراء. النقر على أي مربع يبدّل حالته وحالة جيرانه (فوق، تحت، يمين، يسار)." },
  { id: "logic-magic", title: "المربع السحري", fr: "Carré Magique", mark: "⊞",
    desc: "أكمل الأعداد الناقصة بحيث يكون مجموع كل صف وعمود وقطر متساوياً.",
    rule: "في المربع السحري، مجموع الأعداد في كل صف أفقي وكل عمود رأسي وكل قطر يساوي نفس «الثابت السحري»." },
  { id: "logic-nim", title: "لعبة نيم (ضد الحاسوب)", fr: "Jeu de Nim", mark: "🥢",
    desc: "اسحب عوداً أو أكثر من صف واحد في كل دور؛ من يسحب آخر عود يفوز!",
    rule: "اختر صفاً واضغط على الأعواد التي تريد سحبها (عود واحد على الأقل من صف واحد). الفائز هو من يسحب آخر عود." },
  { id: "logic-bebras", title: "مسار القندس (ببراس)", fr: "Défi Bebras · Robot", mark: "🦫",
    desc: "برمج حركة القندس لجمع الزهور والوصول إلى البيت متجنباً العوائق.",
    rule: "أضف أوامر الحركة (تقدّم، انعطف يميناً، انعطف يساراً) ثم اضغط «تشغيل» ليجمع القندس كل الزهور ويصل إلى الهدف." },
  { id: "logic-blocks", title: "الكتل المنزلقة", fr: "Blocs Coulissants", mark: "🟨",
    desc: "أخرج الكتلة الصفراء من الفتحة اليمنى بتحريك الكتل المعترضة.",
    rule: "اضغط على أي كتلة لتحديدها ثم حرّكها بالأسهم (الكتل الأفقية تتحرك يميناً ويساراً، والعمودية أعلى وأسفل) حتى تصل الكتلة الصفراء إلى المخرج." },
  { id: "logic-chomp", title: "لعبة تشومب (ضد الحاسوب)", fr: "Chomp", mark: "🍬",
    desc: "اختر حلوى فتختفي مع كل ما تحتها وعلى يمينها؛ من يأخذ الحلوى السامة يفقد الجولة!",
    rule: "تتناوب مع الحاسوب: عند اختيار حلوى تختفي هي وكل ما على يمينها وتحتها. من يُجبر على أخذ الحلوى الحارّة (🌶️) في الزاوية العليا اليسرى يخسر!" },
  { id: "logic-dots", title: "النقاط والمربعات", fr: "La Pipopipette", mark: "◫",
    desc: "ارسم خطاً بين نقطتين؛ من يُغلق مربعاً يربح نقطة ويلعب دوراً إضافياً.",
    rule: "اضغط على أي خط فارغ بين نقطتين. إذا أغلقتَ الضلع الرابع لمربع تحصل على نقطة وتلعب مجدداً! الفائز من يجمع أكبر عدد من المربعات." },
  { id: "logic-flood", title: "تلوين الفيضان", fr: "Remplissage d'Inondation", mark: "🎨",
    desc: "وحّد لون اللوحة كلها بلون واحد انطلاقاً من الزاوية العليا اليسرى خلال عدد محدد من الخطوات.",
    rule: "اختر لوناً من الأزرار بالأسفل لتغيير لون المنطقة المتصلة بالزاوية العليا اليسرى وضم المربعات المجاورة لها حتى تتلون اللوحة كلها بلون واحد." },
  { id: "logic-bebras-align", title: "محاذاة النقاط (ببراس)", fr: "Bebras · Align the Dots", mark: "⚪",
    desc: "أزِح الصفوف والأعمدة دائرياً لوضع كل النقاط السوداء داخل الدوائر المستهدفة.",
    rule: "استعمل أزرار إزاحة الصفوف (◀ ▶) والأعمدة (▲ ▼) لتحريك النقاط السوداء (⚫) حتى تستقر جميعها داخل الدوائر المستهدفة (⭕)." }
];

window.LOGIC_GAMES = LOGIC_GAMES;

const LV_NAMES = ["", "سهل", "متوسط", "صعب", "محترف", "عالمي"];
const MEDAL_NAMES = ["", "برونزية", "فضية", "ذهبية"];

function api() { return window.__appApi; }

window.renderLogicHub = function() {
  const { h, me, tr, num, bar, topMedal } = api();
  const p = me();
  const tiles = LOGIC_GAMES.map(g => {
    const st = p.skills[g.id];
    const [m, lv] = topMedal(st);
    const doneLv = st && st.by ? Object.values(st.by).filter(x => x && x.medal).length : 0;
    return h("a", { class: "tile", href: "#lg-" + g.id },
      h("span", { class: "mark", dir: "ltr" }, g.mark),
      h("b", {}, g.title),
      h("small", { dir: "ltr", lang: "fr" }, g.fr),
      h("small", {}, g.desc),
      h("small", {}, "مستويات منجزة: " + num(doneLv) + " من " + num(5) + (m ? " · " + MEDAL_NAMES[m] + " (" + LV_NAMES[lv] + ")" : "")),
      bar(doneLv, 5)
    );
  });
  return [
    h("section", { class: "panel hero" },
      h("h1", {}, "الألعاب المنطقية"),
      h("p", {}, "ألعاب تفكير واستراتيجية مستوحاة من مسابقات Caribou و Bebras العالمية، متدرّجة في 5 مستويات مع ميداليات وأوقية ذهبية.")
    ),
    h("div", { class: "grid" }, tiles)
  ];
};

function recordLogicWin(gameObj, L, medal, detailText) {
  const { me, save, statOf, isLevelCapped, masteredMsg, applause, num, h } = api();
  const p = me();
  const capped = isLevelCapped(p, gameObj.id, L);
  const st = statOf(p, gameObj.id);
  const best = st.by[L] || (st.by[L] = { medal: 0, bestAvg: 0, bestAcc: 1, coins: 0, right: 0, total: 0, postGold: 0 });
  const wasGold = best.medal === 3;
  let coins = capped ? 0 : (L * 15 + medal * 10);
  if (!capped) {
    p.coins += coins;
    p.xp += L * 12;
    best.coins = (best.coins || 0) + coins;
    if (wasGold && L < 5) best.postGold = (best.postGold || 0) + 1;
  }
  st.right += 1; st.total += 1;
  best.right = (best.right || 0) + 1; best.total = (best.total || 0) + 1;
  if (medal > best.medal) best.medal = medal;
  st.medal = Math.max(st.medal || 0, medal);
  p.totals.right += 1; p.totals.total += 1; p.totals.rounds += 1;
  const today = new Date().toLocaleDateString("en-CA");
  if (!p.days.includes(today)) p.days.push(today);
  p.sessions.unshift({ t: Date.now(), s: gameObj.id, lv: L, n: 1, right: 1, avg: 0, medal, coins, timed: false });
  p.sessions.length = Math.min(p.sessions.length, 100);
  save();
  if (medal >= 2) applause(p);
  const who = document.getElementById("who");
  if (who) who.textContent = p.name + " · " + num(p.coins);
  return h("div", { class: "award lg-win" },
    h("b", {}, "🎉 أحسنت يا " + p.name + "! نلت ميدالية " + MEDAL_NAMES[medal] + " في مستوى " + LV_NAMES[L]),
    detailText ? h("p", { class: "small" }, detailText) : null,
    h("p", { class: "small" }, capped ? masteredMsg(p) : ("المكافأة: +" + num(coins) + " أوقية ذهبية"))
  );
}

/* ==================== 1. أبراج هانوي ==================== */
function mountHanoi(stage, statusEl, L, gameObj) {
  const { h, num } = api();
  const nDisks = L + 2; // L1=3 .. L5=7
  const optimal = (1 << nDisks) - 1;
  let pegs = [Array.from({ length: nDisks }, (_, i) => nDisks - i), [], []];
  let sel = -1, moves = 0, won = false;

  const paint = () => {
    statusEl.textContent = "الحركات: " + num(moves) + " · المثالي: " + num(optimal) + (sel >= 0 ? " · اختر العمود الهدف" : " · اضغط على عمود لرفع القرص العلوي");
    const cols = pegs.map((peg, idx) => {
      const disks = [...peg].reverse().map(sz => {
        const w = 28 + Math.round((sz / nDisks) * 68);
        return h("div", { class: "hanoi-disk", style: `width:${w}%;background:hsl(${(sz * 46) % 360},65%,48%)` }, num(sz));
      });
      return h("button", {
        type: "button",
        class: "hanoi-peg" + (sel === idx ? " sel" : ""),
        onclick: () => {
          if (won) return;
          if (sel === -1) {
            if (pegs[idx].length) { sel = idx; paint(); }
          } else if (sel === idx) {
            sel = -1; paint();
          } else {
            const topFrom = pegs[sel][pegs[sel].length - 1];
            const topTo = pegs[idx][pegs[idx].length - 1];
            if (!topTo || topFrom < topTo) {
              pegs[idx].push(pegs[sel].pop());
              moves++;
              sel = -1;
              if (pegs[2].length === nDisks) {
                won = true;
                const medal = moves <= optimal ? 3 : moves <= Math.ceil(optimal * 1.35) ? 2 : 1;
                paint();
                stage.append(recordLogicWin(gameObj, L, medal, "أنهيت البرج في " + num(moves) + " حركة (الحد المثالي: " + num(optimal) + ")."));
                return;
              }
              paint();
            } else {
              statusEl.textContent = "لا يمكن وضع قرص كبير فوق قرص أصغر!";
              sel = -1;
              setTimeout(paint, 900);
            }
          }
        }
      }, h("div", { class: "hanoi-pole" }), h("div", { class: "hanoi-stack" }, disks), h("small", {}, idx === 2 ? "الهدف" : "عمود " + num(idx + 1)));
    });
    stage.replaceChildren(h("div", { class: "hanoi-board" }, cols));
  };
  paint();
}

/* ==================== 2. لعبة 2048 ==================== */
function mount2048(stage, statusEl, L, gameObj) {
  const { h, num } = api();
  const size = L === 1 ? 3 : 4;
  const target = [0, 64, 128, 256, 512, 2048][L];
  let grid = Array.from({ length: size }, () => Array(size).fill(0));
  let score = 0, won = false, over = false;

  const spawn = () => {
    const emp = [];
    for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) if (!grid[r][c]) emp.push([r, c]);
    if (!emp.length) return;
    const [r, c] = emp[Math.floor(Math.random() * emp.length)];
    grid[r][c] = Math.random() < 0.9 ? 2 : 4;
  };
  spawn(); spawn();

  const slideLine = line => {
    const arr = line.filter(Boolean);
    let gained = 0;
    for (let i = 0; i < arr.length - 1; i++) {
      if (arr[i] === arr[i + 1]) { arr[i] *= 2; gained += arr[i]; arr.splice(i + 1, 1); }
    }
    while (arr.length < size) arr.push(0);
    return { arr, gained };
  };

  const canMove = () => {
    for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) {
      if (!grid[r][c]) return true;
      if (c + 1 < size && grid[r][c] === grid[r][c + 1]) return true;
      if (r + 1 < size && grid[r][c] === grid[r + 1][c]) return true;
    }
    return false;
  };

  const move = dir => {
    if (won || over) return;
    const before = JSON.stringify(grid);
    for (let i = 0; i < size; i++) {
      let line = [];
      if (dir === "L" || dir === "R") line = grid[i].slice();
      else line = grid.map(row => row[i]);
      if (dir === "R" || dir === "D") line.reverse();
      const { arr, gained } = slideLine(line);
      score += gained;
      if (dir === "R" || dir === "D") arr.reverse();
      if (dir === "L" || dir === "R") grid[i] = arr;
      else arr.forEach((v, r) => { grid[r][i] = v; });
    }
    if (JSON.stringify(grid) !== before) {
      spawn();
      const mx = Math.max(...grid.flat());
      if (mx >= target && !won) {
        won = true;
        paint();
        stage.append(recordLogicWin(gameObj, L, 3, "وصلت إلى البلاطة " + num(target) + " بمجموع نقاط " + num(score) + "!"));
        return;
      }
      if (!canMove()) {
        over = true;
        paint();
        const mx2 = Math.max(...grid.flat());
        if (mx2 >= target / 2) {
          stage.append(recordLogicWin(gameObj, L, 1, "انتهت الحركات عند البلاطة " + num(mx2) + " (ميدالية برونزية)."));
        } else {
          stage.append(h("p", { class: "error" }, "لا توجد حركات متبقية! اضغط «لعبة جديدة» وحاول مجدداً."));
        }
        return;
      }
      paint();
    }
  };

  const colors = { 0: "#2b3a4a", 2: "#e8d5f2", 4: "#d4b2eb", 8: "#f3b06b", 16: "#f08a4b", 32: "#eb6548", 64: "#e04136", 128: "#edd073", 256: "#edcc61", 512: "#edc850", 1024: "#edc53f", 2048: "#f2c14e" };
  let sx = 0, sy = 0;

  const paint = () => {
    statusEl.textContent = "الهدف: " + num(target) + " · النقاط: " + num(score);
    const board = h("div", {
      class: "g2048-grid",
      style: `grid-template-columns:repeat(${size},1fr)`,
      ontouchstart: e => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; },
      ontouchend: e => {
        const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 25) return;
        if (Math.abs(dx) > Math.abs(dy)) move(dx > 0 ? "R" : "L");
        else move(dy > 0 ? "D" : "U");
      }
    }, grid.flat().map(v => h("div", {
      class: "g2048-cell",
      style: `background:${colors[v] || "#0b6e75"};color:${v <= 4 ? "#132a3a" : "#fff"}`
    }, v ? num(v) : "")));

    const ctrl = h("div", { class: "g2048-ctrl" },
      h("button", { type: "button", onclick: () => move("U") }, "⬆️"),
      h("div", { class: "g2048-row" },
        h("button", { type: "button", onclick: () => move("R") }, "➡️"),
        h("button", { type: "button", onclick: () => move("D") }, "⬇️"),
        h("button", { type: "button", onclick: () => move("L") }, "⬅️")
      )
    );
    stage.replaceChildren(board, ctrl);
  };

  const onKey = e => {
    if (!stage.isConnected) { document.removeEventListener("keydown", onKey); return; }
    const map = { ArrowUp: "U", ArrowDown: "D", ArrowLeft: "L", ArrowRight: "R" };
    if (map[e.key]) { e.preventDefault(); move(map[e.key]); }
  };
  document.addEventListener("keydown", onKey);
  paint();
}

/* ==================== 3. لعبة الأضواء (Lights Out) ==================== */
function mountLights(stage, statusEl, L, gameObj) {
  const { h, num } = api();
  const size = L <= 2 ? 3 : L <= 4 ? 4 : 5;
  const par = [0, 3, 5, 5, 7, 8][L];
  let grid = Array.from({ length: size }, () => Array(size).fill(0));
  const toggle = (r, c) => {
    [[r, c], [r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]].forEach(([x, y]) => {
      if (x >= 0 && x < size && y >= 0 && y < size) grid[x][y] ^= 1;
    });
  };
  // توليد لغز مضمون الحل
  const used = new Set();
  while (used.size < par) {
    const r = Math.floor(Math.random() * size), c = Math.floor(Math.random() * size);
    const k = r + "," + c;
    if (!used.has(k)) { used.add(k); toggle(r, c); }
  }
  if (grid.flat().every(v => v === 0)) toggle(0, 0);

  let moves = 0, won = false;
  const paint = () => {
    const lit = grid.flat().filter(Boolean).length;
    statusEl.textContent = "المصابيح المضيئة: " + num(lit) + " · النقرات: " + num(moves) + " · المثالي: ≤ " + num(par);
    const board = h("div", { class: "lights-grid", style: `grid-template-columns:repeat(${size},1fr)` },
      grid.flatMap((row, r) => row.map((v, c) => h("button", {
        type: "button",
        class: "light-cell" + (v ? " on" : ""),
        onclick: () => {
          if (won) return;
          toggle(r, c);
          moves++;
          if (grid.flat().every(x => x === 0)) {
            won = true;
            const medal = moves <= par + 1 ? 3 : moves <= par + 4 ? 2 : 1;
            paint();
            stage.append(recordLogicWin(gameObj, L, medal, "أطفأت جميع الأضواء في " + num(moves) + " نقرة!"));
            return;
          }
          paint();
        }
      }, v ? "☀️" : "")))
    );
    stage.replaceChildren(board);
  };
  paint();
}

/* ==================== 4. المربع السحري ==================== */
function mountMagic(stage, statusEl, L, gameObj) {
  const { h, num, westDigits } = api();
  const base = [[8, 1, 6], [3, 5, 7], [4, 9, 2]];
  const mult = L <= 2 ? 1 : L === 3 ? (1 + Math.floor(Math.random() * 3)) : (2 + Math.floor(Math.random() * 4));
  const shift = L === 1 ? 0 : L === 2 ? Math.floor(Math.random() * 5) : L === 3 ? (5 + Math.floor(Math.random() * 15)) : L === 4 ? (-10 + Math.floor(Math.random() * 40)) : (20 + Math.floor(Math.random() * 80));
  const sol = base.map(row => row.map(v => v * mult + shift));
  const magicSum = sol[0][0] + sol[0][1] + sol[0][2];
  const blanksCount = [0, 3, 4, 5, 5, 6][L];
  const idxs = Array.from({ length: 9 }, (_, i) => i).sort(() => Math.random() - 0.5).slice(0, blanksCount);
  const blankSet = new Set(idxs);
  const inputs = {};
  let tries = 0, won = false;

  statusEl.textContent = "المجموع السحري المطلوب لكل صف وعمود وقطر: " + num(magicSum);
  const gridEl = h("div", { class: "magic-grid" },
    sol.flat().map((val, i) => {
      if (!blankSet.has(i)) return h("div", { class: "magic-cell fixed" }, num(val));
      const inp = h("input", { type: "text", inputmode: "numeric", class: "magic-inp", "aria-label": "خانة " + (i + 1) });
      inputs[i] = inp;
      return h("div", { class: "magic-cell" }, inp);
    })
  );
  const msg = h("p", { class: "error" });
  const checkBtn = h("button", { type: "button", class: "primary", onclick: () => {
    if (won) return;
    tries++;
    const cur = sol.flat().map((v, i) => blankSet.has(i) ? Number(westDigits(inputs[i].value.trim()).replace(",", ".")) : v);
    if (cur.some(x => isNaN(x))) { msg.textContent = "أكمل جميع الخانات الفارغة بأعداد صحيحة."; return; }
    const g = [cur.slice(0, 3), cur.slice(3, 6), cur.slice(6, 9)];
    const lines = [
      g[0][0] + g[0][1] + g[0][2], g[1][0] + g[1][1] + g[1][2], g[2][0] + g[2][1] + g[2][2],
      g[0][0] + g[1][0] + g[2][0], g[0][1] + g[1][1] + g[2][1], g[0][2] + g[1][2] + g[2][2],
      g[0][0] + g[1][1] + g[2][2], g[0][2] + g[1][1] + g[2][0]
    ];
    if (lines.every(s => s === magicSum)) {
      won = true; msg.textContent = "";
      const medal = tries === 1 ? 3 : tries === 2 ? 2 : 1;
      stage.append(recordLogicWin(gameObj, L, medal, "أكملت المربع السحري بنجاح من المحاولة رقم " + num(tries) + "!"));
    } else {
      msg.textContent = "المجموع غير متطابق في بعض الصفوف أو الأعمدة أو الأقطار؛ راجع حساباتك.";
    }
  } }, "تحقق من الحل");

  stage.replaceChildren(gridEl, msg, checkBtn);
}

/* ==================== 5. لعبة نيم (Nim) ==================== */
function mountNim(stage, statusEl, L, gameObj) {
  const { h, num } = api();
  const presets = [[], [1, 3, 5], [1, 3, 5, 7], [2, 4, 5, 7], [1, 3, 5, 7, 9], [3, 4, 5, 7, 9]];
  let piles = presets[L].slice();
  let turn = "human", won = false;

  const aiMove = () => {
    const nonEmpty = piles.map((v, i) => [i, v]).filter(([, v]) => v > 0);
    if (!nonEmpty.length) return;
    let chosenIdx = nonEmpty[0][0], take = 1;
    const smartChance = [0, 0.25, 0.5, 0.75, 0.9, 1.0][L];
    if (Math.random() < smartChance) {
      const xor = piles.reduce((a, b) => a ^ b, 0);
      if (xor !== 0) {
        for (const [i, v] of nonEmpty) {
          const target = v ^ xor;
          if (target < v) { chosenIdx = i; take = v - target; break; }
        }
      } else {
        const [i, v] = nonEmpty[Math.floor(Math.random() * nonEmpty.length)];
        chosenIdx = i; take = 1 + Math.floor(Math.random() * Math.min(2, v));
      }
    } else {
      const [i, v] = nonEmpty[Math.floor(Math.random() * nonEmpty.length)];
      chosenIdx = i; take = 1 + Math.floor(Math.random() * v);
    }
    piles[chosenIdx] -= take;
    if (piles.every(v => v === 0)) {
      won = true;
      paint();
      stage.append(h("p", { class: "error" }, "سحب الحاسوب آخر عود وفاز هذه المرة! اضغط «لعبة جديدة» وحاول مجدداً."));
      return;
    }
    turn = "human";
    statusEl.textContent = "سحب الحاسوب " + num(take) + " من الصف " + num(chosenIdx + 1) + ". دورك الآن!";
    paint();
  };

  const paint = () => {
    if (!won && turn === "human" && !statusEl.textContent) statusEl.textContent = "دورك: اضغط على أي عود لسحبه مع كل ما على يساره في نفس الصف.";
    const rows = piles.map((cnt, r) =>
      h("div", { class: "nim-row" },
        h("span", { class: "nim-lbl" }, "صف " + num(r + 1) + " (" + num(cnt) + ")"),
        h("div", { class: "nim-sticks" },
          Array.from({ length: cnt }, (_, idx) => h("button", {
            type: "button",
            class: "nim-stick",
            title: "اسحب " + (cnt - idx),
            onclick: () => {
              if (won || turn !== "human") return;
              piles[r] = idx; // يسحب من idx إلى النهاية
              if (piles.every(v => v === 0)) {
                won = true;
                paint();
                const medal = L >= 4 ? 3 : L >= 2 ? 2 : 3;
                stage.append(recordLogicWin(gameObj, L, medal, "سحبت آخر عود وهزمت الحاسوب في مستوى " + LV_NAMES[L] + "!"));
                return;
              }
              turn = "ai";
              statusEl.textContent = "الحاسوب يفكر...";
              paint();
              setTimeout(aiMove, 650);
            }
          }, "🥢"))
        )
      )
    );
    stage.replaceChildren(h("div", { class: "nim-board" }, rows));
  };
  statusEl.textContent = "";
  paint();
}

/* ==================== 6. تحدي ببراس: مسار القندس ==================== */
function mountBebras(stage, statusEl, L, gameObj) {
  const { h, num } = api();
  // خرائط متدرجة (S: بداية متجه يميناً، G: هدف، F: زهرة، #: عائق)
  const MAPS = [
    null,
    { n: 4, start: [0, 0, 1], goal: [0, 3], flowers: [[0, 2]], walls: [[1, 1], [2, 2]], par: 3 },
    { n: 4, start: [0, 0, 1], goal: [3, 3], flowers: [[0, 3], [2, 3]], walls: [[1, 0], [1, 1], [1, 2]], par: 7 },
    { n: 5, start: [0, 0, 1], goal: [4, 4], flowers: [[0, 2], [2, 2], [2, 4]], walls: [[1, 0], [1, 1], [0, 3], [3, 2], [3, 3]], par: 10 },
    { n: 5, start: [4, 0, 0], goal: [0, 4], flowers: [[2, 0], [2, 2], [0, 2]], walls: [[3, 1], [2, 1], [1, 2], [1, 3], [3, 3]], par: 10 },
    { n: 6, start: [0, 0, 1], goal: [5, 5], flowers: [[0, 4], [2, 4], [2, 1], [5, 1]], walls: [[1, 0], [1, 1], [1, 2], [1, 3], [3, 2], [3, 3], [3, 4], [4, 0]], par: 16 }
  ];
  const cfg = MAPS[L];
  // الاتجاهات: 0=فوق، 1=يمين، 2=تحت، 3=يسار
  const DIRS = [[-1, 0], [0, 1], [1, 0], [0, -1]];
  const ARROWS = ["⬆️", "➡️", "⬇️", "⬅️"];
  let prog = [], running = false, won = false;
  let pos = cfg.start.slice(), collected = new Set();

  const isWall = (r, c) => cfg.walls.some(([wr, wc]) => wr === r && wc === c);
  const hasFlower = (r, c) => cfg.flowers.some(([fr, fc]) => fr === r && fc === c) && !collected.has(r + "," + c);

  const paint = () => {
    statusEl.textContent = "الأوامر: " + num(prog.length) + " · الزهور المجموعة: " + num(collected.size) + " / " + num(cfg.flowers.length);
    const cells = [];
    for (let r = 0; r < cfg.n; r++) {
      for (let c = 0; c < cfg.n; c++) {
        let txt = "", cls = "beb-cell";
        if (isWall(r, c)) { txt = "🪨"; cls += " wall"; }
        else if (pos[0] === r && pos[1] === c) { txt = "🦫" + ARROWS[pos[2]]; cls += " bot"; }
        else if (cfg.goal[0] === r && cfg.goal[1] === c) { txt = "🏠"; cls += " goal"; }
        else if (hasFlower(r, c)) { txt = "🌸"; }
        cells.push(h("div", { class: cls }, txt));
      }
    }
    const gridEl = h("div", { class: "beb-grid", style: `grid-template-columns:repeat(${cfg.n},1fr)` }, cells);
    const cmdNames = { F: "تقدّم ⬆️", R: "يمين ↪️", L: "يسار ↩️" };
    const progBar = h("div", { class: "beb-prog" }, prog.length ? prog.map((c, i) => h("span", { class: "beb-chip" }, num(i + 1) + ". " + cmdNames[c])) : h("span", { class: "muted small" }, "أضف أوامر الحركة بالأسفل ثم اضغط «تشغيل»."));
    const btns = h("div", { class: "actions" },
      h("button", { type: "button", disabled: running || won, onclick: () => { prog.push("F"); paint(); } }, "تقدّم ⬆️"),
      h("button", { type: "button", disabled: running || won, onclick: () => { prog.push("R"); paint(); } }, "يمين ↪️"),
      h("button", { type: "button", disabled: running || won, onclick: () => { prog.push("L"); paint(); } }, "يسار ↩️"),
      h("button", { type: "button", disabled: running || won || !prog.length, onclick: () => { prog.pop(); paint(); } }, "تراجع ⌫")
    );
    const runRow = h("div", { class: "actions" },
      h("button", { type: "button", class: "primary", disabled: running || won || !prog.length, onclick: run }, "▶ تشغيل البرنامج"),
      h("button", { type: "button", disabled: running, onclick: () => { prog = []; pos = cfg.start.slice(); collected = new Set(); won = false; paint(); } }, "مسح الأوامر")
    );
    stage.replaceChildren(gridEl, progBar, btns, runRow);
  };

  const run = () => {
    running = true;
    pos = cfg.start.slice();
    collected = new Set();
    paint();
    let step = 0;
    const tick = () => {
      if (!stage.isConnected) return;
      if (step >= prog.length) {
        running = false;
        if (pos[0] === cfg.goal[0] && pos[1] === cfg.goal[1] && collected.size === cfg.flowers.length) {
          won = true;
          const medal = prog.length <= cfg.par + 1 ? 3 : prog.length <= cfg.par + 4 ? 2 : 1;
          paint();
          stage.append(recordLogicWin(gameObj, L, medal, "وصل القندس وجمع كل الزهور في " + num(prog.length) + " أمراً!"));
        } else {
          paint();
          stage.append(h("p", { class: "error" }, "لم يصل القندس للبيت أو لم يجمع كل الزهور بعد؛ عدّل الأوامر وجرّب مجدداً."));
        }
        return;
      }
      const cmd = prog[step++];
      if (cmd === "R") pos[2] = (pos[2] + 1) % 4;
      else if (cmd === "L") pos[2] = (pos[2] + 3) % 4;
      else if (cmd === "F") {
        const nr = pos[0] + DIRS[pos[2]][0], nc = pos[1] + DIRS[pos[2]][1];
        if (nr < 0 || nr >= cfg.n || nc < 0 || nc >= cfg.n || isWall(nr, nc)) {
          running = false;
          paint();
          stage.append(h("p", { class: "error" }, "اصطدم القندس بعائق أو حافة اللوحة! عدّل الأوامر."));
          return;
        }
        pos[0] = nr; pos[1] = nc;
        if (hasFlower(nr, nc)) collected.add(nr + "," + nc);
      }
      paint();
      setTimeout(tick, 320);
    };
    setTimeout(tick, 250);
  };
  paint();
}


/* ==================== 7. الكتل المنزلقة (Blocs Coulissants) ==================== */
function mountBlocks(stage, statusEl, L, gameObj) {
  const { h, num } = api();
  const PUZZLES = [
    null,
    { R: 5, C: 5, par: 4, blocks: [[2,0,2,"h"],[1,2,2,"v"],[3,1,2,"h"],[0,3,2,"v"]] },
    { R: 5, C: 5, par: 9, blocks: [[2,0,2,"h"],[0,2,3,"h"],[3,4,2,"v"],[4,2,2,"h"],[2,2,2,"v"],[3,0,2,"v"]] },
    { R: 6, C: 6, par: 16, blocks: [[2,1,2,"h"],[0,0,2,"h"],[1,0,3,"v"],[4,0,2,"v"],[0,5,3,"v"],[1,3,3,"v"],[4,4,2,"h"],[5,2,3,"h"]] },
    { R: 6, C: 6, par: 22, blocks: [[2,0,2,"h"],[5,1,3,"h"],[1,5,2,"v"],[4,4,2,"v"],[2,2,3,"v"],[3,3,2,"h"],[3,5,2,"v"],[3,0,2,"h"],[1,3,2,"v"],[0,4,2,"h"]] },
    { R: 6, C: 6, par: 28, blocks: [[2,0,2,"h"],[4,1,2,"h"],[3,0,2,"v"],[0,3,2,"v"],[0,0,3,"h"],[3,1,3,"h"],[1,2,2,"v"],[5,2,2,"h"],[2,4,2,"v"],[4,4,2,"h"],[1,5,2,"v"]] }
  ];
  const cfg = PUZZLES[L];
  let blocks = cfg.blocks.map(b => b.slice());
  let sel = 0, moves = 0, won = false;

  const makeGrid = () => {
    const g = Array.from({ length: cfg.R }, () => Array(cfg.C).fill(-1));
    blocks.forEach(([r, c, ln, o], idx) => {
      for (let k = 0; k < ln; k++) {
        if (o === "h") g[r][c + k] = idx;
        else g[r + k][c] = idx;
      }
    });
    return g;
  };

  const tryMove = (idx, delta) => {
    if (won || idx < 0) return;
    const [r, c, ln, o] = blocks[idx];
    const g = makeGrid();
    const nr = o === "h" ? r : r + delta;
    const nc = o === "h" ? c + delta : c;
    const cr = o === "h" ? nr : (delta < 0 ? nr : nr + ln - 1);
    const cc = o === "h" ? (delta < 0 ? nc : nc + ln - 1) : nc;
    if (cr < 0 || cr >= cfg.R || cc < 0 || cc >= cfg.C || g[cr][cc] !== -1) return;
    blocks[idx][0] = nr; blocks[idx][1] = nc;
    moves++;
    if (blocks[0][1] + blocks[0][2] === cfg.C) {
      won = true;
      const medal = moves <= cfg.par + 2 ? 3 : moves <= Math.ceil(cfg.par * 1.45) ? 2 : 1;
      paint();
      stage.append(recordLogicWin(gameObj, L, medal, "أخرجت الكتلة الصفراء في " + num(moves) + " حركة (الحد المثالي: " + num(cfg.par) + ")!"));
      return;
    }
    paint();
  };

  const paint = () => {
    statusEl.textContent = "الحركات: " + num(moves) + " · المثالي: " + num(cfg.par) + " · المخرج في الصف " + num(3) + " يميناً 🚪";
    const g = makeGrid();
    const cells = [];
    for (let r = 0; r < cfg.R; r++) {
      for (let c = 0; c < cfg.C; c++) {
        const id = g[r][c];
        const isExit = (r === 2 && c === cfg.C - 1);
        const cls = "blk-cell" + (id === 0 ? " target" : id > 0 ? " piece" : "") + (id === sel ? " sel" : "") + (isExit ? " exit" : "");
        const bg = id === 0 ? "#ffd84d" : id > 0 ? `hsl(${(id * 47 + 195) % 360}, 62%, 45%)` : "";
        cells.push(h("button", {
          type: "button",
          class: cls,
          style: bg ? `background:${bg}` : "",
          onclick: () => {
            if (won) return;
            if (id >= 0) { sel = id; paint(); }
            else if (sel >= 0) {
              const [br, bc, bln, bo] = blocks[sel];
              if (bo === "h" && r === br) {
                if (c === bc - 1) tryMove(sel, -1);
                else if (c === bc + bln) tryMove(sel, 1);
              } else if (bo === "v" && c === bc) {
                if (r === br - 1) tryMove(sel, -1);
                else if (r === br + bln) tryMove(sel, 1);
              }
            }
          }
        }, id === 0 ? "★" : (isExit && id === -1 ? "🚪" : "")));
      }
    }
    const o = blocks[sel][3];
    const ctrl = h("div", { class: "actions", style: "width:100%;max-width:300px" },
      o === "h"
        ? [h("button", { type: "button", onclick: () => tryMove(sel, -1) }, "⬅️ يسار"), h("button", { type: "button", onclick: () => tryMove(sel, 1) }, "يمين ➡️")]
        : [h("button", { type: "button", onclick: () => tryMove(sel, -1) }, "⬆️ أعلى"), h("button", { type: "button", onclick: () => tryMove(sel, 1) }, "أسفل ⬇️")]
    );
    stage.replaceChildren(h("div", { class: "blk-grid", style: `grid-template-columns:repeat(${cfg.C},1fr)` }, cells), ctrl);
  };
  paint();
}

/* ==================== 8. لعبة تشومب (Chomp) ==================== */
function mountChomp(stage, statusEl, L, gameObj) {
  const { h, num } = api();
  const dims = [null, [3, 4], [4, 5], [4, 6], [5, 6], [5, 7]][L];
  const [R, C] = dims;
  let alive = Array.from({ length: R }, () => Array(C).fill(true));
  let turn = "human", over = false;

  const chompAt = (r, c) => {
    for (let i = r; i < R; i++) for (let j = c; j < C; j++) alive[i][j] = false;
  };

  const aiMove = () => {
    const moves = [];
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) if (alive[r][c]) moves.push([r, c]);
    if (!moves.length) return;
    const safe = moves.filter(([r, c]) => !(r === 0 && c === 0));
    let pick = safe.length ? safe[Math.floor(Math.random() * safe.length)] : [0, 0];
    // ذكاء متدرج: في المستويات العليا يتجنب الحاسوب ترك صف واحد أو عمود واحد متماثل
    const smart = [0, 0.2, 0.45, 0.7, 0.88, 1.0][L];
    if (safe.length > 1 && Math.random() < smart) {
      // محاولة الوصول لحالة متماثلة (مربعة أو L متساوية)
      const row0 = alive[0].filter(Boolean).length;
      const col0 = alive.map(row => row[0]).filter(Boolean).length;
      if (alive[1] && alive[1][1]) {
        if (row0 === col0) pick = [1, 1];
        else if (row0 > col0 && alive[0][col0]) pick = [0, col0];
        else if (col0 > row0 && alive[row0][0]) pick = [row0, 0];
      } else {
        if (row0 > col0 && alive[0][col0]) pick = [0, col0];
        else if (col0 > row0 && alive[row0][0]) pick = [row0, 0];
      }
    }
    const [mr, mc] = pick;
    chompAt(mr, mc);
    if (mr === 0 && mc === 0) {
      over = true;
      paint();
      const medal = L >= 3 ? 3 : 2;
      stage.append(recordLogicWin(gameObj, L, medal, "أجبرتَ الحاسوب على أخذ الحلوى الحارّة وفزت في مستوى " + LV_NAMES[L] + "!"));
      return;
    }
    turn = "human";
    statusEl.textContent = "اختار الحاسوب الصف " + num(mr + 1) + " والعمود " + num(mc + 1) + ". دورك الآن!";
    paint();
  };

  const paint = () => {
    const grid = h("div", { class: "chomp-grid", style: `grid-template-columns:repeat(${C},1fr)` },
      alive.flatMap((row, r) => row.map((on, c) => h("button", {
        type: "button",
        class: "chomp-cell" + (on ? "" : " gone") + (r === 0 && c === 0 ? " poison" : ""),
        disabled: !on || over || turn !== "human",
        onclick: () => {
          if (!on || over || turn !== "human") return;
          chompAt(r, c);
          if (r === 0 && c === 0) {
            over = true;
            paint();
            stage.append(h("p", { class: "error" }, "أخذت الحلوى الحارّة 🌶️! اضغط «لعبة جديدة» وحاول مجدداً."));
            return;
          }
          turn = "ai";
          statusEl.textContent = "الحاسوب يفكر...";
          paint();
          setTimeout(aiMove, 600);
        }
      }, !on ? "" : (r === 0 && c === 0 ? "🌶️" : "🍬"))))
    );
    stage.replaceChildren(grid);
  };
  statusEl.textContent = "دورك: اختر أي حلوى (تجنب الحلوى الحارّة 🌶️ في الزاوية العليا اليسرى!).";
  paint();
}

/* ==================== 9. النقاط والمربعات (La Pipopipette) ==================== */
function mountDots(stage, statusEl, L, gameObj) {
  const { h, num } = api();
  const n = [0, 2, 3, 3, 4, 4][L]; // عدد المربعات في كل ضلع (n x n)
  const hEdges = Array.from({ length: n + 1 }, () => Array(n).fill(0));
  const vEdges = Array.from({ length: n }, () => Array(n + 1).fill(0));
  const boxes = Array.from({ length: n }, () => Array(n).fill(0)); // 1=human, 2=ai
  let turn = 1, over = false, s1 = 0, s2 = 0;

  const boxSides = (r, c) => (hEdges[r][c] ? 1 : 0) + (hEdges[r + 1][c] ? 1 : 0) + (vEdges[r][c] ? 1 : 0) + (vEdges[r][c + 1] ? 1 : 0);

  const checkNewBoxes = who => {
    let got = 0;
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
      if (!boxes[r][c] && boxSides(r, c) === 4) {
        boxes[r][c] = who;
        if (who === 1) s1++; else s2++;
        got++;
      }
    }
    return got;
  };

  const playEdge = (type, r, c, who) => {
    if (type === "h") { if (hEdges[r][c]) return false; hEdges[r][c] = who; }
    else { if (vEdges[r][c]) return false; vEdges[r][c] = who; }
    const got = checkNewBoxes(who);
    if (s1 + s2 === n * n) {
      over = true;
      paint();
      if (s1 > s2) {
        const medal = s1 >= s2 + 3 ? 3 : 2;
        stage.append(recordLogicWin(gameObj, L, medal, "فزت على الحاسوب بنتيجة " + num(s1) + " مقابل " + num(s2) + "!"));
      } else if (s1 === s2) {
        stage.append(recordLogicWin(gameObj, L, 1, "تعادل مشرّف " + num(s1) + " مقابل " + num(s2) + " (ميدالية برونزية)."));
      } else {
        stage.append(h("p", { class: "error" }, "فاز الحاسوب بنتيجة " + num(s2) + " مقابل " + num(s1) + ". حاول مجدداً!"));
      }
      return true;
    }
    if (!got) turn = who === 1 ? 2 : 1;
    paint();
    if (turn === 2 && !over) setTimeout(aiTurn, 480);
    return true;
  };

  const aiTurn = () => {
    if (over || turn !== 2) return;
    const all = [];
    for (let r = 0; r <= n; r++) for (let c = 0; c < n; c++) if (!hEdges[r][c]) all.push(["h", r, c]);
    for (let r = 0; r < n; r++) for (let c = 0; c <= n; c++) if (!vEdges[r][c]) all.push(["v", r, c]);
    if (!all.length) return;
    const smart = [0, 0.35, 0.6, 0.85, 0.95, 1.0][L];
    let chosen = null;
    // 1. إغلاق مربع مكتمل (3 أضلاع)
    if (Math.random() < smart) {
      for (const e of all) {
        const [t, r, c] = e;
        if (t === "h") hEdges[r][c] = 2; else vEdges[r][c] = 2;
        let completes = false;
        for (let br = 0; br < n; br++) for (let bc = 0; bc < n; bc++) if (!boxes[br][bc] && boxSides(br, bc) === 4) completes = true;
        if (t === "h") hEdges[r][c] = 0; else vEdges[r][c] = 0;
        if (completes) { chosen = e; break; }
      }
    }
    // 2. تجنب إعطاء مربع من 3 أضلاع للخصم
    if (!chosen && Math.random() < smart) {
      const safe = all.filter(([t, r, c]) => {
        if (t === "h") hEdges[r][c] = 2; else vEdges[r][c] = 2;
        let gives = false;
        for (let br = 0; br < n; br++) for (let bc = 0; bc < n; bc++) if (!boxes[br][bc] && boxSides(br, bc) === 3) gives = true;
        if (t === "h") hEdges[r][c] = 0; else vEdges[r][c] = 0;
        return !gives;
      });
      if (safe.length) chosen = safe[Math.floor(Math.random() * safe.length)];
    }
    if (!chosen) chosen = all[Math.floor(Math.random() * all.length)];
    playEdge(chosen[0], chosen[1], chosen[2], 2);
  };

  const paint = () => {
    statusEl.textContent = "أنت: " + num(s1) + " · الحاسوب: " + num(s2) + (over ? "" : (turn === 1 ? " · دورك" : " · دور الحاسوب..."));
    const rows = [];
    for (let r = 0; r <= n; r++) {
      const hRow = [];
      for (let c = 0; c <= n; c++) {
        hRow.push(h("span", { class: "dot-pt" }));
        if (c < n) {
          const st = hEdges[r][c];
          hRow.push(h("button", {
            type: "button",
            class: "dot-h" + (st === 1 ? " p1" : st === 2 ? " p2" : ""),
            disabled: !!st || over || turn !== 1,
            onclick: () => playEdge("h", r, c, 1)
          }));
        }
      }
      rows.push(h("div", { class: "dot-row" }, hRow));
      if (r < n) {
        const vRow = [];
        for (let c = 0; c <= n; c++) {
          const st = vEdges[r][c];
          vRow.push(h("button", {
            type: "button",
            class: "dot-v" + (st === 1 ? " p1" : st === 2 ? " p2" : ""),
            disabled: !!st || over || turn !== 1,
            onclick: () => playEdge("v", r, c, 1)
          }));
          if (c < n) {
            const b = boxes[r][c];
            vRow.push(h("div", { class: "dot-box" + (b === 1 ? " p1" : b === 2 ? " p2" : "") }, b === 1 ? "أنت" : b === 2 ? "🤖" : ""));
          }
        }
        rows.push(h("div", { class: "dot-row" }, vRow));
      }
    }
    stage.replaceChildren(h("div", { class: "dots-board", dir: "ltr" }, rows));
  };
  paint();
}

/* ==================== 10. تلوين الفيضان (Remplissage d'Inondation) ==================== */
function mountFlood(stage, statusEl, L, gameObj) {
  const { h, num } = api();
  const cfg = [null, { n: 5, k: 4, max: 11 }, { n: 6, k: 4, max: 13 }, { n: 6, k: 5, max: 15 }, { n: 7, k: 5, max: 17 }, { n: 8, k: 6, max: 21 }][L];
  const PAL = ["#e04136", "#2a9d8f", "#f2c14e", "#3a86ff", "#9b5de5", "#f08a4b"];
  let grid = Array.from({ length: cfg.n }, () => Array.from({ length: cfg.n }, () => Math.floor(Math.random() * cfg.k)));
  let moves = 0, over = false;

  const flood = newColor => {
    const oldColor = grid[0][0];
    if (oldColor === newColor || over) return;
    const seen = Array.from({ length: cfg.n }, () => Array(cfg.n).fill(false));
    const q = [[0, 0]];
    seen[0][0] = true;
    while (q.length) {
      const [r, c] = q.shift();
      grid[r][c] = newColor;
      [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]].forEach(([nr, nc]) => {
        if (nr >= 0 && nr < cfg.n && nc >= 0 && nc < cfg.n && !seen[nr][nc] && grid[nr][nc] === oldColor) {
          seen[nr][nc] = true;
          q.push([nr, nc]);
        }
      });
    }
    moves++;
    const allSame = grid.flat().every(v => v === newColor);
    if (allSame) {
      over = true;
      const medal = moves <= cfg.max - 2 ? 3 : moves <= cfg.max ? 2 : 1;
      paint();
      stage.append(recordLogicWin(gameObj, L, medal, "وحّدت ألوان اللوحة في " + num(moves) + " خطوة (الحد الأقصى: " + num(cfg.max) + ")!"));
      return;
    }
    if (moves >= cfg.max) {
      over = true;
      paint();
      stage.append(h("p", { class: "error" }, "انتهت الخطوات المسموحة (" + num(cfg.max) + "). اضغط «لعبة جديدة» وحاول مجدداً!"));
      return;
    }
    paint();
  };

  const paint = () => {
    statusEl.textContent = "الخطوات: " + num(moves) + " / " + num(cfg.max);
    const board = h("div", { class: "flood-grid", style: `grid-template-columns:repeat(${cfg.n},1fr)` },
      grid.flat().map((v, idx) => h("div", { class: "flood-cell" + (idx === 0 ? " origin" : ""), style: `background:${PAL[v]}` }, idx === 0 ? "★" : ""))
    );
    const palette = h("div", { class: "flood-pal" },
      Array.from({ length: cfg.k }, (_, c) => h("button", {
        type: "button",
        class: "flood-btn" + (grid[0][0] === c ? " cur" : ""),
        style: `background:${PAL[c]}`,
        disabled: over || grid[0][0] === c,
        "aria-label": "لون " + (c + 1),
        onclick: () => flood(c)
      }))
    );
    stage.replaceChildren(board, palette);
  };
  paint();
}

/* ==================== 11. لغز ببراس: محاذاة النقاط (Align the Dots) ==================== */
function mountBebrasAlign(stage, statusEl, L, gameObj) {
  const { h, num } = api();
  const cfg = [null, { n: 3, dots: 3, scr: 2 }, { n: 3, dots: 4, scr: 3 }, { n: 4, dots: 4, scr: 4 }, { n: 4, dots: 5, scr: 5 }, { n: 5, dots: 6, scr: 6 }][L];
  const n = cfg.n;
  // اختيار مواقع الأهداف عشوائياً، ثم خلطها بإزاحات عكسية لضمان الحل 100%
  const targets = Array.from({ length: n }, () => Array(n).fill(false));
  const idxs = Array.from({ length: n * n }, (_, i) => i).sort(() => Math.random() - 0.5).slice(0, cfg.dots);
  idxs.forEach(i => { targets[Math.floor(i / n)][i % n] = true; });
  let dots = targets.map(row => row.slice());

  const shiftRow = (r, dir) => {
    if (dir === 1) dots[r].unshift(dots[r].pop());
    else dots[r].push(dots[r].shift());
  };
  const shiftCol = (c, dir) => {
    const col = dots.map(row => row[c]);
    if (dir === 1) col.unshift(col.pop());
    else col.push(col.shift());
    col.forEach((v, r) => { dots[r][c] = v; });
  };

  for (let k = 0; k < cfg.scr; k++) {
    if (Math.random() < 0.5) shiftRow(Math.floor(Math.random() * n), Math.random() < 0.5 ? 1 : -1);
    else shiftCol(Math.floor(Math.random() * n), Math.random() < 0.5 ? 1 : -1);
  }
  const isSolved = () => dots.every((row, r) => row.every((v, c) => v === targets[r][c]));
  if (isSolved()) shiftRow(0, 1);

  let moves = 0, won = false;
  const doMove = fn => {
    if (won) return;
    fn();
    moves++;
    if (isSolved()) {
      won = true;
      const medal = moves <= cfg.scr + 1 ? 3 : moves <= cfg.scr + 4 ? 2 : 1;
      paint();
      stage.append(recordLogicWin(gameObj, L, medal, "حاذيت جميع النقاط في " + num(moves) + " إزاحة!"));
      return;
    }
    paint();
  };

  const paint = () => {
    let matched = 0;
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (dots[r][c] && targets[r][c]) matched++;
    statusEl.textContent = "النقاط المتطابقة: " + num(matched) + " / " + num(cfg.dots) + " · الإزاحات: " + num(moves);

    const topBtns = [h("div"), ...Array.from({ length: n }, (_, c) => h("button", { type: "button", class: "al-arr", onclick: () => doMove(() => shiftCol(c, -1)) }, "▲")), h("div")];
    const botBtns = [h("div"), ...Array.from({ length: n }, (_, c) => h("button", { type: "button", class: "al-arr", onclick: () => doMove(() => shiftCol(c, 1)) }, "▼")), h("div")];
    const mid = [];
    for (let r = 0; r < n; r++) {
      mid.push(h("button", { type: "button", class: "al-arr", onclick: () => doMove(() => shiftRow(r, -1)) }, "◀"));
      for (let c = 0; c < n; c++) {
        const d = dots[r][c], t = targets[r][c];
        const cls = "al-cell" + (t ? " tgt" : "") + (d && t ? " ok" : "");
        mid.push(h("div", { class: cls }, d && t ? "🟢" : d ? "⚫" : t ? "⭕" : ""));
      }
      mid.push(h("button", { type: "button", class: "al-arr", onclick: () => doMove(() => shiftRow(r, 1)) }, "▶"));
    }
    stage.replaceChildren(h("div", { class: "al-grid", dir: "ltr", style: `grid-template-columns:36px repeat(${n},1fr) 36px` }, topBtns, mid, botBtns));
  };
  paint();
}

/* ==================== صفحة اللعبة الواحدة ==================== */
window.renderLogicGame = function(id) {
  const { h, me, save, levelGroup, isLevelCapped, masteredMsg } = api();
  const gameObj = LOGIC_GAMES.find(g => g.id === id);
  if (!gameObj) return window.renderLogicHub();
  const p = me();
  p.cfg = p.cfg || {};
  let L = (p.cfg[id] && p.cfg[id].level) || p.startLevel || 1;

  const statusEl = h("p", { class: "muted", style: "font-weight:700;text-align:center" });
  const stage = h("div", { class: "panel lg-stage" });
  const capBox = h("div");

  const launch = () => {
    capBox.replaceChildren(isLevelCapped(p, id, L) ? h("p", { class: "award" }, masteredMsg(p)) : null);
    if (id === "logic-hanoi") mountHanoi(stage, statusEl, L, gameObj);
    else if (id === "logic-2048") mount2048(stage, statusEl, L, gameObj);
    else if (id === "logic-lights") mountLights(stage, statusEl, L, gameObj);
    else if (id === "logic-magic") mountMagic(stage, statusEl, L, gameObj);
    else if (id === "logic-nim") mountNim(stage, statusEl, L, gameObj);
    else if (id === "logic-bebras") mountBebras(stage, statusEl, L, gameObj);
    else if (id === "logic-blocks") mountBlocks(stage, statusEl, L, gameObj);
    else if (id === "logic-chomp") mountChomp(stage, statusEl, L, gameObj);
    else if (id === "logic-dots") mountDots(stage, statusEl, L, gameObj);
    else if (id === "logic-flood") mountFlood(stage, statusEl, L, gameObj);
    else if (id === "logic-bebras-align") mountBebrasAlign(stage, statusEl, L, gameObj);
  };

  const lvForm = h("form", {
    class: "panel",
    onsubmit: e => e.preventDefault(),
    onchange: e => {
      L = Number(new FormData(lvForm).get("level"));
      p.cfg[id] = { level: L };
      save();
      launch();
    }
  }, levelGroup(L));

  launch();

  return [
    h("h1", {}, gameObj.mark + " " + gameObj.title),
    h("p", { class: "rule" }, gameObj.rule),
    lvForm,
    capBox,
    statusEl,
    stage,
    h("div", { class: "actions" },
      h("button", { type: "button", class: "primary", onclick: launch }, "لعبة جديدة"),
      h("button", { type: "button", onclick: () => { location.hash = "#logic"; } }, "كل الألعاب المنطقية")
    )
  ];
};
})();
