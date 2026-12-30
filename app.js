/* واجهة التطبيق: ملفات التلاميذ، الصفحات، التدريب والمكافآت. كل البيانات تحفظ على الجهاز. */
(() => {
"use strict";
const KEY = "hisab-app-v2";

/* ---------- محرك بنك التمارين ووضع الإدارة ---------- */
const BANK_KEY = "hisab-bank-v1";
const PIN_KEY = "hisab-admin-pin";
const DEFAULT_PIN = "1408";
const RULES_KEY = "hisab-rules-v1";
const DEFAULT_RULES = { postGoldRounds: 3, levelCoinCap: 400 };
let adminUnlocked = false;

function getPin() { try { return localStorage.getItem(PIN_KEY) || DEFAULT_PIN; } catch (e) { return DEFAULT_PIN; } }
function setPin(v) { try { localStorage.setItem(PIN_KEY, v); } catch (e) {} }
function loadRules() {
  try {
    const r = JSON.parse(localStorage.getItem(RULES_KEY));
    if (r && typeof r === "object") {
      return {
        postGoldRounds: Math.max(0, Number(r.postGoldRounds ?? DEFAULT_RULES.postGoldRounds)),
        levelCoinCap: Math.max(0, Number(r.levelCoinCap ?? DEFAULT_RULES.levelCoinCap))
      };
    }
  } catch (e) {}
  return Object.assign({}, DEFAULT_RULES);
}
function saveRules(r) { try { localStorage.setItem(RULES_KEY, JSON.stringify(r)); } catch (e) {} }
function masteredMsg(p) {
  return "لقد أتقنت هذا المستوى يا " + p.name + "! انتقل إلى المستوى الأعلى لتكسب المزيد من الأوقية الذهبية";
}
function levelCoinsOf(p, skillId, L) {
  const st = p && p.skills && p.skills[skillId];
  const at = st && st.by && st.by[L];
  if (at && typeof at.coins === "number") return at.coins;
  return (p && p.sessions || []).filter(x => x.s === skillId && Number(x.lv || 2) === Number(L)).reduce((a, x) => a + (x.coins || 0), 0);
}
function isLevelCapped(p, skillId, L) {
  if (!p || Number(L) >= 5) return false;
  const rules = loadRules();
  const st = p.skills && p.skills[skillId];
  const at = st && st.by && st.by[L];
  const coins = levelCoinsOf(p, skillId, L);
  if (rules.levelCoinCap > 0 && coins >= rules.levelCoinCap) return true;
  if (at && at.medal === 3 && (at.postGold || 0) >= rules.postGoldRounds) return true;
  return false;
}

function loadBank() {
  const off = (typeof window !== "undefined" && window.OFFICIAL_BANK) ? window.OFFICIAL_BANK : { version: 1, topics: [], items: [] };
  try {
    const raw = localStorage.getItem(BANK_KEY);
    if (raw) {
      const local = JSON.parse(raw);
      if (local && Array.isArray(local.items)) {
        if ((off.version || 1) > (local.version || 1)) {
          local.topics = local.topics || [];
          (off.topics || []).forEach(t => {
            if (!local.topics.some(x => x.title === t.title)) local.topics.push(t);
          });
          const seen = new Set(local.items.map(it => it.topic + "|" + String(it.ask || "").trim()));
          (off.items || []).forEach(it => {
            const k = it.topic + "|" + String(it.ask || "").trim();
            if (!seen.has(k)) { local.items.push(it); seen.add(k); }
          });
          local.version = off.version;
          try { localStorage.setItem(BANK_KEY, JSON.stringify(local)); } catch (e) {}
        }
        return local;
      }
    }
  } catch (e) {}
  return JSON.parse(JSON.stringify(off));
}
let bank = loadBank();
function saveBank() {
  try { localStorage.setItem(BANK_KEY, JSON.stringify(bank)); } catch (e) {}
  syncCustomTopics();
}

function evalMathExpr(expr) {
  if (!expr || !String(expr).trim()) return null;
  let clean = String(expr).trim().replace(/[٠-٩]/g, d => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/،|,/g, ".").replace(/×/g, "*").replace(/÷/g, "/").replace(/−/g, "-");
  if (!/^[\d+\-*/().\s]+$/.test(clean)) return NaN;
  try {
    const v = Function('"use strict";return (' + clean + ')')();
    return typeof v === "number" && isFinite(v) ? v : NaN;
  } catch (e) { return NaN; }
}

function parseAnswerNum(ans) {
  const s = String(ans).trim().replace(/[٠-٩]/g, d => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/،|,/g, ".");
  if (/^-?\d+\s*\/\s*-?\d+$/.test(s)) {
    const [n, d] = s.split("/").map(Number);
    return d === 0 ? NaN : n / d;
  }
  const v = Number(s);
  return isNaN(v) ? NaN : v;
}

function bankToQuestion(item) {
  const steps = (item.steps || []).map(t => typeof t === "string" ? { t, m: null } : t);
  const isFrac = item.type === "كسر";
  const isChoice = item.type === "اختيار" && item.choices && item.choices.length >= 2;
  const isText = item.type === "نص";
  const a = item.type === "عدد" ? Number(String(item.a).replace(",", ".")) : String(item.a).trim();
  return {
    q: [],
    ask: item.ask,
    a,
    steps,
    hint: item.hint || "",
    unit: item.unit || "",
    frac: isFrac,
    textMode: isText,
    choices: isChoice ? item.choices : undefined,
    shape: item.shape || "",
    fr: item.fr || ""
  };
}

const bankCursor = {};
window.__pickBankItem = function(topic, level) {
  let pool = bank.items.filter(it => it.topic === topic && Number(it.level) === Number(level));
  if (!pool.length) pool = bank.items.filter(it => it.topic === topic);
  if (!pool.length) return null;
  const key = topic + ":" + level;
  const idx = (bankCursor[key] || 0) % pool.length;
  bankCursor[key] = idx + 1;
  return bankToQuestion(pool[idx]);
};

function syncCustomTopics() {
  const builtInNames = new Set(["العمليات الأساسية", "خصوصيات 9 و11", "المكملات والتعويض", "الضرب والقسمة السريعة", "المربعات والضرب المتقدم", "الأعداد العشرية", "المقاييس والتحويلات", "مقاييس الزمن", "تحديات المسابقات", "الكسور", "مساحات الأشكال الهندسية", "محيطات ومساحات الأشكال الهندسية", "المسافة والسرعة والزمن", "التناسبية"]);
  const removedNames = new Set(["السرعة والزمن والمسافة"]);
  if (Array.isArray(bank.topics)) {
    const cleaned = bank.topics.filter(t => t && t.title && !builtInNames.has(t.title) && !removedNames.has(t.title));
    if (cleaned.length !== bank.topics.length) {
      bank.topics = cleaned;
      try { localStorage.setItem(BANK_KEY, JSON.stringify(bank)); } catch (e) {}
    }
  }
  const names = new Set((bank.topics || []).map(t => t.title));
  bank.items.forEach(it => { if (it.topic && !builtInNames.has(it.topic)) names.add(it.topic); });
  names.forEach(title => {
    const cid = "custom-" + encodeURIComponent(title).replace(/%/g, "").slice(0, 24);
    const meta = (bank.topics || []).find(t => t.title === title) || { title, desc: "تمارين مضافة من صفحة الإدارة", mark: "★" };
    if (!CATS.some(c => c.id === cid)) {
      CATS.push({ id: cid, title: meta.title, desc: meta.desc || "تمارين مضافة من الإدارة", mark: meta.mark || "★", custom: true });
    }
    const sid = "bank-" + cid;
    if (!SKILLS.some(s => s.id === sid)) {
      SKILLS.push({
        id: sid, cat: cid, title: meta.title + " (بنك التمارين)", level: 1, target: 20,
        rule: "تمارين مستوردة ومراجعة من طرف المشرف.",
        gen: L => window.__pickBankItem(title, L) || { q: [], ask: "لا توجد تمارين بعد في هذا المحور.", a: 0, steps: [] }
      });
    }
  });
}
syncCustomTopics();

const ROUND = 10;
const LENGTHS = [["q10", "10 أسئلة"], ["q20", "20 سؤالاً"], ["t60", "دقيقة"], ["t120", "دقيقتان"], ["t300", "5 دقائق"], ["free", "بلا وقت"]];
// عبارات التشجيع: [للولد، للبنت]
const SAY = {
  fast: [["ممتاز وسريع يا {n}!", "ممتاز وسريعة يا {n}!"], ["برافو يا {n}، سرعة رائعة!"], ["مذهل يا {n}!"]],
  ok: [["أحسنت يا {n}!", "أحسنتِ يا {n}!"], ["جيد جداً يا {n}"], ["إجابة موفقة يا {n}"], ["صحيح، واصل يا {n}", "صحيح، واصلي يا {n}"]],
  streak: [["{k} متتالية! أنت رائع يا {n}", "{k} متتالية! أنت رائعة يا {n}"], ["{k} متتالية، تركيز ممتاز يا {n}"]],
  wrong: [["لا تقلق يا {n}، افهم الخطوات", "لا تقلقي يا {n}، افهمي الخطوات"], ["محاولة جيدة يا {n}، التالية لك"], ["لا بأس يا {n}، من الخطأ نتعلم"], ["واصل يا {n}، أنت تتعلم", "واصلي يا {n}، أنت تتعلمين"]],
  great: [["ممتاز يا {n}!"], ["رائع يا {n}!"]],
  good: [["جيد يا {n}، اقتربت من التميز"], ["عمل جيد يا {n}"]],
  keep: [["واصل يا {n}، التدريب يصنع الفرق", "واصلي يا {n}، التدريب يصنع الفرق"]],
  fixed: [["صحيح بعد التصحيح يا {n}"], ["أحسنت التصحيح يا {n}", "أحسنتِ التصحيح يا {n}"]],
  party: [["تصفيق حار لك يا {n}!"], ["أبدعت يا {n}!", "أبدعتِ يا {n}!"], ["نجاح كبير يا {n}!"]],
  calm: [["لا تقلق يا {n}، كل بطل بدأ هكذا", "لا تقلقي يا {n}، كل بطلة بدأت هكذا"], ["لا بأس يا {n}، جرّب مستوى أسهل ثم تقدم", "لا بأس يا {n}، جرّبي مستوى أسهل ثم تقدمي"]]
};
const COIN = "أوقية ذهبية";
const RANKS = [[0, "مبتدئ"], [100, "متعلّم"], [350, "ماهر"], [900, "متقن"], [2000, "بطل"], [4500, "عبقري الحساب"]];
const MEDALS = ["", "برونزية", "فضية", "ذهبية"];
const GIFTS = [["balloon", "🎈", "بالون", 30], ["pen", "✏️", "قلم المتفوق", 60], ["book", "📚", "مكتبة صغيرة", 120], ["ball", "⚽", "كرة", 200],
  ["kite", "🪁", "طائرة ورقية", 300], ["bike", "🚲", "دراجة", 500], ["camel", "🐪", "جمل أصيل", 800], ["scope", "🔭", "منظار فلكي", 1200], ["rocket", "🚀", "رحلة إلى الفضاء", 2500]];
const BADGES = [
  ["first", "الانطلاقة", "أكمل أول جولة", p => p.totals.rounds >= 1],
  ["streak10", "عشرة متتالية", "10 إجابات صحيحة دون خطأ", p => p.totals.bestStreak >= 10],
  ["streak30", "التركيز الحديدي", "30 إجابة صحيحة دون خطأ", p => p.totals.bestStreak >= 30],
  ["c100", "المثابر", "100 إجابة صحيحة", p => p.totals.right >= 100],
  ["c500", "الخبير", "500 إجابة صحيحة", p => p.totals.right >= 500],
  ["perfect", "الدقة التامة", "جولة من 10 أسئلة دون خطأ ولا تلميح", p => p.totals.perfect >= 1],
  ["fast", "البرق", "ميدالية ذهبية في 3 فنيات", p => Object.values(p.skills).filter(s => s.medal === 3).length >= 3],
  ["progress", "التقدم", "تحسّن زمنك في فنية دون أن تقل دقتك", p => p.totals.improved >= 1],
  ["days3", "المواظبة", "تدرّب في 3 أيام مختلفة", p => p.days.length >= 3],
  ...CATS.map(c => ["cat-" + c.id, "فارس " + c.title, "ميدالية في كل فنيات: " + c.title,
    p => SKILLS.filter(s => s.cat === c.id).every(s => p.skills[s.id] && p.skills[s.id].medal)])
];

/* ---------- التخزين ---------- */
let db = { profiles: {}, current: null }, storageOk = true;
try { const x = JSON.parse(localStorage.getItem(KEY)); if (x && x.profiles) db = x; } catch (e) { storageOk = false; }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(db)); storageOk = true; } catch (e) { storageOk = false; } };
const blank = name => ({ name, pass: "", digits: "w", girl: false, startLevel: 1, cfg: {}, coins: 0, xp: 0, skills: {}, badges: {}, gifts: [], sessions: [], ops: [], days: [],
  totals: { right: 0, total: 0, rounds: 0, perfect: 0, bestStreak: 0, streak: 0, improved: 0 } });
const me = () => db.profiles[db.current] || null;
function say(kind, p, k) {
  const list = SAY[kind], x = list[Math.floor(Math.random() * list.length)];
  return (x[p.girl && x[1] ? 1 : 0]).replace("{n}", p.name).replace("{k}", tr(k));
}

/* ---------- أدوات العرض ---------- */
const main = document.getElementById("view"), nav = document.getElementById("nav"), who = document.getElementById("who");
function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else if (v !== false && v != null) el.setAttribute(k, v === true ? "" : v);
  }
  el.append(...kids.flat(Infinity).filter(x => x != null && x !== false));
  return el;
}
const eastern = () => me() && me().digits === "e";
const tr = s => eastern() ? String(s).replace(/(\d),(?=\d)/g, "$1٫").replace(/\d/g, d => "٠١٢٣٤٥٦٧٨٩"[d]) : String(s);
const num = n => tr(String(n).replace(".", eastern() ? "٫" : ","));
function tok(t) {
  if (typeof t === "number") return num(t);
  if (typeof t === "object") return "p" in t ? num(t.p) + "²" : (t.rt != null ? "√" + num(t.rt) : "∛" + num(t.cb));
  if (/^\d+$/.test(t)) return num(t);
  if (eastern()) return t === "(" ? ")" : t === ")" ? "(" : t === "?" ? "؟" : t;
  return t;
}
// مع الأرقام المشرقية تُكتب العملية من اليمين إلى اليسار
const math = (tokens, cls) => h("span", { class: "eq " + (cls || ""), dir: eastern() ? "rtl" : "ltr" }, tokens.map(t => h("bdi", {}, tok(t))));
const questionTokens = q => q.q.includes("?") ? q.q : [...q.q, "=", "?"];

// رسم تلقائي للأشكال الهندسية وأبعادها (SVG) للمولّد البرمجي ولعمود «الشكل» في إكسل
function parseShapeSpec(raw) {
  if (!raw) return null;
  if (typeof raw === "object") return raw;
  const s = westDigits(String(raw).trim()).replace(/،/g, ",");
  const nums = (s.match(/\d+(?:[.,]\d+)?/g) || []).map(x => x.replace(",", "."));
  const uMatch = s.match(/(كلم|ديكام|هكتم|دسم|ملم|سم|م)(?!²)/);
  const u = uMatch ? uMatch[1] : "";
  if (/مربع/.test(s) && nums.length >= 1) return { kind: "square", a: nums[0], u };
  if (/مستطيل/.test(s) && nums.length >= 2) return { kind: "rect", a: nums[0], b: nums[1], u };
  if (/مثلث/.test(s) && nums.length >= 2) return { kind: "tri", b: nums[0], h: nums[1], u };
  if (/متوازي/.test(s) && nums.length >= 2) return { kind: "para", b: nums[0], h: nums[1], u };
  if (/معين/.test(s) && nums.length >= 2) return { kind: "rhombus", d1: nums[0], d2: nums[1], u };
  if (/شبه\s*منحرف/.test(s) && nums.length >= 3) return { kind: "trap", B: nums[0], b: nums[1], h: nums[2], u };
  if (/(دائرة|قرص)/.test(s) && nums.length >= 1) return { kind: "circle", r: nums[0], diam: /قطر/.test(s) && !/نصف/.test(s), u };
  return null;
}

function shapeView(raw) {
  const sh = parseShapeSpec(raw);
  if (!sh) return null;
  const L = (v, u) => num(v) + (u ? " " + u : "");
  const u = sh.u || "";
  const stroke = "var(--field)", fill = "rgba(11,110,117,.12)", dash = "var(--bead)", txt = "var(--ink)";
  let body = "";
  if (sh.kind === "square") {
    body = `<rect x="75" y="18" width="90" height="90" fill="${fill}" stroke="${stroke}" stroke-width="2.5"/>
      <path d="M75,30 H87 V18" fill="none" stroke="${dash}" stroke-width="1.8"/>
      <text x="120" y="126" text-anchor="middle" fill="${txt}" font-size="14" font-weight="700">${L(sh.a, u)}</text>
      <text x="176" y="68" text-anchor="start" fill="${txt}" font-size="14" font-weight="700">${L(sh.a, u)}</text>`;
  } else if (sh.kind === "rect") {
    body = `<rect x="42" y="22" width="156" height="82" fill="${fill}" stroke="${stroke}" stroke-width="2.5"/>
      <path d="M42,34 H54 V22" fill="none" stroke="${dash}" stroke-width="1.8"/>
      <text x="120" y="123" text-anchor="middle" fill="${txt}" font-size="14" font-weight="700">${L(sh.a, sh.u1 || u)}</text>
      <text x="206" y="68" text-anchor="start" fill="${txt}" font-size="14" font-weight="700">${L(sh.b, sh.u2 || u)}</text>`;
  } else if (sh.kind === "tri") {
    body = `<polygon points="40,108 200,108 135,20" fill="${fill}" stroke="${stroke}" stroke-width="2.5" stroke-linejoin="round"/>
      <line x1="135" y1="20" x2="135" y2="108" stroke="${dash}" stroke-width="2" stroke-dasharray="5,4"/>
      <path d="M135,96 H147 V108" fill="none" stroke="${dash}" stroke-width="1.8"/>
      <text x="120" y="128" text-anchor="middle" fill="${txt}" font-size="14" font-weight="700">${L(sh.b, u)}</text>
      <text x="142" y="68" text-anchor="start" fill="${dash}" font-size="13" font-weight="700">${L(sh.h, u)}</text>`;
  } else if (sh.kind === "para") {
    body = `<polygon points="36,106 176,106 206,24 66,24" fill="${fill}" stroke="${stroke}" stroke-width="2.5" stroke-linejoin="round"/>
      <line x1="66" y1="24" x2="66" y2="106" stroke="${dash}" stroke-width="2" stroke-dasharray="5,4"/>
      <path d="M66,94 H78 V106" fill="none" stroke="${dash}" stroke-width="1.8"/>
      <text x="106" y="126" text-anchor="middle" fill="${txt}" font-size="14" font-weight="700">${L(sh.b, u)}</text>
      <text x="73" y="68" text-anchor="start" fill="${dash}" font-size="13" font-weight="700">${L(sh.h, u)}</text>`;
  } else if (sh.kind === "rhombus") {
    body = `<polygon points="120,16 204,66 120,116 36,66" fill="${fill}" stroke="${stroke}" stroke-width="2.5" stroke-linejoin="round"/>
      <line x1="36" y1="66" x2="204" y2="66" stroke="${dash}" stroke-width="1.8" stroke-dasharray="5,4"/>
      <line x1="120" y1="16" x2="120" y2="116" stroke="${dash}" stroke-width="1.8" stroke-dasharray="5,4"/>
      <text x="164" y="60" text-anchor="middle" fill="${txt}" font-size="13" font-weight="700">${L(sh.d1, u)}</text>
      <text x="126" y="42" text-anchor="start" fill="${dash}" font-size="13" font-weight="700">${L(sh.d2, u)}</text>`;
  } else if (sh.kind === "trap") {
    body = `<polygon points="36,108 204,108 174,24 66,24" fill="${fill}" stroke="${stroke}" stroke-width="2.5" stroke-linejoin="round"/>
      <line x1="66" y1="24" x2="66" y2="108" stroke="${dash}" stroke-width="2" stroke-dasharray="5,4"/>
      <path d="M66,96 H78 V108" fill="none" stroke="${dash}" stroke-width="1.8"/>
      <text x="120" y="17" text-anchor="middle" fill="${txt}" font-size="13" font-weight="700">${L(sh.b, u)}</text>
      <text x="120" y="128" text-anchor="middle" fill="${txt}" font-size="14" font-weight="700">${L(sh.B, u)}</text>
      <text x="73" y="70" text-anchor="start" fill="${dash}" font-size="13" font-weight="700">${L(sh.h, u)}</text>`;
  } else if (sh.kind === "circle") {
    const val = sh.diam ? Number(sh.r) * 2 : sh.r;
    const x1 = sh.diam ? 70 : 120;
    const lbl = sh.diam ? "القطر: " + L(val, u) : "نق = " + L(val, u);
    body = `<circle cx="120" cy="66" r="50" fill="${fill}" stroke="${stroke}" stroke-width="2.5"/>
      <circle cx="120" cy="66" r="3" fill="${stroke}"/>
      <line x1="${x1}" y1="66" x2="170" y2="66" stroke="${dash}" stroke-width="2.2"/>
      <text x="120" y="56" text-anchor="middle" fill="${txt}" font-size="13" font-weight="700">${lbl}</text>`;
  } else return null;
  const box = h("div", { class: "shape-box", "aria-hidden": "true" });
  box.innerHTML = `<svg viewBox="0 0 240 136" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
  return box;
}
const showFr = () => !me() || me().showFr !== false;
function questionView(q, small) {
  if (q.ask) return h("div", { class: "ask" }, h("strong", {}, tr(q.ask)), q.fr && showFr() ? h("span", { class: "ask-fr", lang: "fr", dir: "ltr" }, q.fr) : null, q.shape ? shapeView(q.shape) : null, q.q.length ? math(q.q, small ? "" : "big") : null);
  if (q.column && !small) return h("div", { class: "column" }, q.column.map(x => h("bdi", {}, num(x))));
  return math(questionTokens(q), (small ? "" : "big") + (q.q.length > 5 || q.q.join("").length > 11 ? " long" : ""));
}
// جدول التحويلات التفاعلي: يكتب التلميذ العدد في الخانات ويقرؤه بالوحدة التي يختارها
const HD = (s, e, w, sub, blank) => ({ s, e, w: w || 1, sub, blank });
const BOARDS = {
  length: [HD("كلم", 3), HD("هكتم", 2), HD("ديكام", 1), HD("م", 0), HD("دسم", -1), HD("سم", -2), HD("ملم", -3)],
  mass: [HD("طن", 6), HD("قنطار", 5), HD("", 4, 1, "10 كلغ", true), HD("كلغ", 3), HD("هكتوغ", 2), HD("ديكاغ", 1), HD("غ", 0), HD("دسغ", -1), HD("سغ", -2), HD("ملغ", -3)],
  cap: [HD("كل", 3, 1, "م³"), HD("هل", 2), HD("ديكال", 1), HD("ل", 0, 1, "دسم³"), HD("دل", -1), HD("سل", -2), HD("مل", -3, 1, "سم³")],
  area: [HD("كلم²", 6, 2), HD("هكتم²", 4, 2, "هكتار"), HD("ديكام²", 2, 2, "آر"), HD("م²", 0, 2, "سنتيار"), HD("دسم²", -2, 2), HD("سم²", -4, 2), HD("ملم²", -6, 2)]
};
const BOARD_OF = { length: "length", mass: "mass", cap: "cap", area: "area", agr: "area" };
const westDigits = t => t.replace(/[٠-٩]/g, d => "٠١٢٣٤٥٦٧٨٩".indexOf(d));
function board(key) {
  const heads = BOARDS[key], cells = heads.flatMap(x => Array.from({ length: x.w }, (_, i) => x.e + x.w - 1 - i));
  const maxE = cells[0], minE = cells[cells.length - 1], digits = {}, inputs = {}, ths = [];
  let read = heads.find(x => x.e === 0 && !x.blank);
  const label = x => x.s + (x.sub ? " (" + x.sub + ")" : "");
  const out = h("p", { class: "board-out", "aria-live": "polite" }), msg = h("p", { class: "error", role: "alert" });
  function paint() {
    ths.forEach(([th, x]) => { th.classList.toggle("on", x === read); th.firstChild.setAttribute("aria-pressed", String(x === read)); });
    cells.forEach(e => inputs[e].parentNode.classList.toggle("cm", e === read.e));
    const filled = cells.filter(e => digits[e]);
    if (!filled.length) {
      cells.forEach(e => { inputs[e].value = ""; inputs[e].style.color = ""; });
      out.replaceChildren("اكتب عدداً في الجدول، ثم اضغط على اسم الوحدة التي تريد أن تقرأه بها.");
      return;
    }
    const spanHi = Math.max(...filled, read.e), spanLo = Math.min(...filled, read.e);
    cells.forEach(e => {
      if (digits[e]) { inputs[e].value = tr(digits[e]); inputs[e].style.color = ""; }
      else if (e <= spanHi && e >= spanLo) { inputs[e].value = tr("0"); inputs[e].style.color = "var(--accent)"; }
      else { inputs[e].value = ""; inputs[e].style.color = ""; }
    });
    let ip = "", fp = "";
    for (let e = maxE; e >= read.e; e--) ip += digits[e] || "0";
    for (let e = read.e - 1; e >= minE; e--) fp += digits[e] || "0";
    ip = ip.replace(/^0+(?=\d)/, ""); fp = fp.replace(/0+$/, "");
    out.replaceChildren("يُقرأ: ", h("b", { dir: "ltr" }, tr(ip + (fp ? "," + fp : ""))), " " + label(read));
  }
  const cell = e => {
    const inp = h("input", { class: "d", inputmode: "numeric", maxlength: "2", autocomplete: "off", "aria-label": "خانة" });
    inp.addEventListener("input", () => { const c = westDigits(inp.value).replace(/\D/g, "").slice(-1); digits[e] = c; inp.value = tr(c); msg.textContent = ""; paint(); });
    inp.addEventListener("focus", () => inp.select());
    inputs[e] = inp; return h("td", {}, inp);
  };
  const field = h("input", { class: "num", inputmode: "decimal", autocomplete: "off", placeholder: "اكتب عدداً، مثل 3,25", "aria-label": "العدد" });
  const sel = h("select", { "aria-label": "وحدة العدد" }, heads.filter(x => !x.blank).map(x => h("option", { value: x.e, selected: x === read }, label(x))));
  const clear = () => { cells.forEach(e => { digits[e] = ""; inputs[e].value = ""; }); msg.textContent = ""; paint(); };
  const put = () => {
    const raw = westDigits(field.value.trim()).replace(/[٫,،]/g, ".");
    if (!/^(\d+\.?\d*|\.\d+)$/.test(raw)) { msg.textContent = "اكتب عدداً صحيحاً أو عشرياً."; return; }
    const [ip, fp = ""] = raw.split("."), eu = Number(sel.value), next = {};
    let ok = true;
    [...ip].reverse().forEach((c, i) => { const e = eu + i; if (e > maxE) { if (c !== "0") ok = false; } else next[e] = c; });
    [...fp].forEach((c, i) => { const e = eu - 1 - i; if (e < minE) { if (c !== "0") ok = false; } else next[e] = c; });
    if (!ok) { msg.textContent = "لا يتسع الجدول لهذا العدد."; return; }
    cells.forEach(e => { digits[e] = next[e] || ""; inputs[e].value = tr(digits[e]); });
    read = heads.find(x => x.e === eu); msg.textContent = ""; paint();
  };
  field.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); put(); } });
  const head = heads.map(x => {
    const th = h("th", { colspan: x.w }, x.blank ? h("small", {}, tr(x.sub)) : h("button", { type: "button", onclick: () => { read = x; paint(); } }, h("b", {}, tr(x.s)), x.sub ? h("small", {}, tr(x.sub)) : null));
    if (!x.blank) ths.push([th, x]); return th;
  });
  const el = h("div", { class: "board" },
    h("div", { class: "put" }, field, sel, h("button", { type: "button", class: "primary", onclick: put }, "ضعه في الجدول"), h("button", { type: "button", onclick: clear }, "امسح")),
    msg,
    h("div", { class: "scroll" }, h("table", { class: "bgrid", dir: "ltr", style: "min-width:" + cells.length * 40 + "px" }, h("thead", {}, h("tr", {}, head)), h("tbody", {}, h("tr", {}, cells.map(cell))))),
    out);
  paint(); return el;
}
function tableView(id) {
  const t = TABLES[id], b = BOARD_OF[id];
  return h("div", { class: "tbl" }, h("h2", {}, t.title),
    b ? h("p", { class: "muted small" }, "اكتب الرقم في خانته، أو اكتب العدد في الأعلى واختر وحدته. ثم اضغط على الوحدة التي تريد القراءة بها: الفاصلة تنتقل إلى يمين خانتها.") : null,
    b ? board(b) : null,
    h("details", { class: "rel", open: !b }, h("summary", {}, "العلاقات بين الوحدات"),
      h("div", { class: "scroll" }, h("table", {}, h("thead", {}, h("tr", {}, ["الوحدة", "رمزها", "ما تساويه"].map(x => h("th", {}, x)))),
        h("tbody", {}, t.rows.map(r => h("tr", {}, r.map(c => h("td", {}, tr(c)))))))),
      h("ul", { class: "notes" }, t.notes.map(n => h("li", {}, tr(n))))));
}
const stepsView = (steps, n) => h("ol", { class: "steps" }, steps.slice(0, n || steps.length).map(s => h("li", {}, s.t ? h("span", {}, tr(s.t)) : null, s.m ? math(s.m) : null)));
const answerText = a => typeof a === "number" || /^\d+$/.test(a) ? num(a) : a;
const go = hash => { if (location.hash === hash) render(); else location.hash = hash; };
const bar = (value, max) => h("div", { class: "bar", role: "img", "aria-label": Math.round(value / max * 100) + "%" }, h("i", { style: "width:" + Math.min(100, value / max * 100) + "%" }));
const rankOf = xp => { let i = 0; while (i + 1 < RANKS.length && xp >= RANKS[i + 1][0]) i++; return i; };
const medalDot = (m, level) => h("span", { class: "medal m" + m, title: m ? "ميدالية " + MEDALS[m] : "لا ميدالية بعد" }, m ? MEDALS[m] + (level ? " · " + LEVELS[level] : "") : "—");
const stat = (value, label) => h("div", {}, h("b", {}, value), h("small", {}, label));

// أزرار اختيار واحد
const choice = (type, name, value, label, checked, aria) => h("label", {},
  h("input", { type, name, id: name + "-" + value, value, checked, "aria-label": aria || false }), h("span", {}, label));
const group = (title, cls, items) => h("fieldset", { class: "group" }, h("legend", {}, title), h("div", { class: "choices " + cls }, items));
const levelGroup = current => group("المستوى", "five", [1, 2, 3, 4, 5].map(l => choice("radio", "level", l, LEVELS[l], current === l)));
const digitsGroup = (p, after) => h("fieldset", { class: "seg" }, h("legend", {}, "شكل الأرقام"), [["w", "1 2 3"], ["e", "١ ٢ ٣"]].map(([v, l]) =>
  h("button", { type: "button", class: p.digits === v ? "primary" : "", "aria-pressed": String(p.digits === v), onclick: () => { p.digits = v; save(); after(); } }, h("bdi", {}, l))));
const girlGroup = girl => group("صيغة الخطاب", "", [["m", "ولد"], ["f", "بنت"]].map(([v, l]) => choice("radio", "girl", v, l, (v === "f") === !!girl)));
// أعلى مستوى نيلت فيه ميدالية
const topMedal = st => {
  if (!st) return [0, 0];
  for (let l = 5; l; l--) if (st.by && st.by[l] && st.by[l].medal) return [st.by[l].medal, l];
  return [st.medal || 0, 0];
};

/* ---------- الصفحات ---------- */
function openLoginModal(id, p) {
  const inp = h("input", { type: "password", autocomplete: "off", placeholder: "أدخل كلمة مرور " + p.name });
  const msg = h("p", { class: "error", role: "alert" });
  const close = () => box.remove();
  const form = h("form", { class: "party-box light", onsubmit: e => {
    e.preventDefault();
    const entered = westDigits(inp.value.trim());
    if (entered === westDigits(String(p.pass))) {
      db.current = id; save(); close(); go("#home");
    } else {
      msg.textContent = "كلمة المرور غير صحيحة."; inp.value = ""; inp.focus();
    }
  } },
    h("h2", {}, "الدخول إلى حساب " + p.name),
    h("p", { class: "muted small" }, "هذا الحساب محمي بكلمة مرور."),
    inp, msg,
    h("div", { class: "actions" },
      h("button", { type: "submit", class: "primary" }, "دخول"),
      h("button", { type: "button", onclick: close }, "إلغاء")
    )
  );
  const box = h("div", { class: "party sheet", role: "dialog", "aria-modal": "true", "aria-label": "كلمة المرور" }, form);
  main.append(box);
  later(() => inp.focus({ preventScroll: true }), 40);
}
function pageStudents() {
  const input = h("input", { id: "name", maxlength: "24", autocomplete: "off", placeholder: "مثال: أحمد" });
  const passInp = h("input", { id: "new-pass", type: "password", maxlength: "24", autocomplete: "new-password", placeholder: "4 أحرف أو أرقام على الأقل" });
  const err = h("p", { class: "error", role: "alert" });
  const list = Object.entries(db.profiles).map(([id, p]) => h("button", { type: "button", class: "student" + (id === db.current ? " on" : ""), onclick: () => {
    if (p.pass && id !== db.current) openLoginModal(id, p);
    else { db.current = id; save(); go("#home"); }
  } },
    h("b", {}, (p.pass ? "🔒 " : "") + p.name), h("small", {}, RANKS[rankOf(p.xp)][1] + " · " + num(p.coins) + " " + COIN)));
  return [h("h1", {}, "من سيتدرب اليوم؟"),
    list.length ? h("div", { class: "grid" }, list) : h("p", { class: "muted" }, "أنشئ حسابك باسمك وكلمة مرورك ليُحفظ سجل عملياتك وجوائزك."),
    h("form", { class: "panel", onsubmit: e => {
      e.preventDefault(); const name = input.value.trim().replace(/\s+/g, " ");
      const pass = westDigits(passInp.value.trim());
      if (!name) { err.textContent = "اكتب اسمك أولاً."; return; }
      if (Object.values(db.profiles).some(p => p.name === name)) { err.textContent = "هذا الاسم موجود. اضغط عليه أو اختر اسماً آخر."; return; }
      if (pass.length < 4) { err.textContent = "اكتب كلمة مرور من 4 أحرف أو أرقام على الأقل لحماية حسابك."; return; }
      const id = "p" + Date.now().toString(36), f = new FormData(e.currentTarget);
      db.profiles[id] = Object.assign(blank(name), { pass, girl: f.get("girl") === "f", startLevel: Number(f.get("level")) }); db.current = id; save(); go("#home");
    } }, h("label", { for: "name" }, "تلميذ جديد: الاسم أو اللقب"), input,
      h("label", { for: "new-pass" }, "كلمة المرور (لحماية حسابك)"), passInp,
      girlGroup(false), group("مستواك عند الانطلاقة", "five", [1, 2, 3, 4, 5].map(l => choice("radio", "level", l, LEVELS[l], l === 1))), err, h("button", { class: "primary", type: "submit" }, "إنشاء الحساب")),
    h("p", { class: "muted small" }, "تُحفظ الحسابات وكلمات المرور على هذا الجهاز فقط، وتعمل دون إنترنت.")];
}
function pageHome() {
  const p = me(), r = rankOf(p.xp), next = RANKS[r + 1];
  return [h("section", { class: "panel hero" },
      h("h1", {}, "مرحباً " + p.name),
      h("p", {}, "رتبتك: " + RANKS[r][1] + (next ? "، والتالية: " + next[1] : "")),
      next ? bar(p.xp - RANKS[r][0], next[0] - RANKS[r][0]) : null,
      h("div", { class: "stats" }, stat(num(p.coins), COIN), stat(num(Object.values(p.skills).filter(s => s.medal).length), "ميدالية"), stat(num(Object.keys(p.badges).length), "وسام"))),
    h("a", { class: "tile free", href: "#classic" }, h("b", {}, "التحدي الحر"), h("small", {}, "للمبتدئين وكل الأعمار: اختر العمليات والمستوى (سهل، متوسط، صعب) والمدة")),
    h("a", { class: "tile free", href: "#logic" }, h("b", {}, "🧩 الألعاب المنطقية"), h("small", {}, "11 لعبة: الكتل المنزلقة، تشومب، النقاط والمربعات، 2048، هانوي، الأضواء، الفيضان، وألغاز ببراس")),
    h("h2", {}, "صفحات الفنيات"),
    h("div", { class: "grid" }, CATS.map(c => {
      const list = SKILLS.filter(s => s.cat === c.id), done = list.filter(s => p.skills[s.id] && p.skills[s.id].medal).length;
      return h("a", { class: "tile", href: "#cat-" + c.id }, h("span", { class: "mark", dir: "ltr" }, tr(c.mark)), h("b", {}, tr(c.title)), h("small", {}, tr(c.desc)),
        h("small", {}, "ميداليات: " + num(done) + " من " + num(list.length)), bar(done, list.length));
    }))];
}
function pageCat(c) {
  const p = me();
  return [h("h1", {}, tr(c.title)), h("p", { class: "muted" }, tr(c.desc) + ". ابدأ بالأسهل."),
    h("div", { class: "list" }, SKILLS.filter(s => s.cat === c.id).sort((a, b) => a.level - b.level).map(s =>
      h("a", { class: "row-link", href: "#s-" + s.id }, h("span", {}, h("b", {}, tr(s.title)), h("small", {}, "مستواك: " + LEVELS[cfgOf(p, s).level])), medalDot(...topMedal(p.skills[s.id])))))];
}
function cfgOf(p, s) {
  p.cfg = p.cfg || {};
  const c = Object.assign({ level: p.startLevel || 1, len: "q10" }, p.cfg[s.id]);
  if (s.id === "flash") c.flash = Object.assign({}, FLASH[c.level - 1], c.flash);
  return c;
}
function pageSkill(s) {
  const p = me(), box = h("div", { class: "panel" }), info = h("div", { class: "stack" }), settings = h("form", { class: "panel", onsubmit: e => e.preventDefault() });
  let cfg = cfgOf(p, s);
  const example = () => {
    const q = s.gen(cfg.level, cfg.flash);
    box.replaceChildren(h("h2", {}, "مثال محلول: " + LEVELS[cfg.level]), questionView(q, true), stepsView(q.steps),
      h("p", { class: "result" }, "الجواب: ", h("bdi", {}, answerText(q.a))), h("button", { type: "button", onclick: example }, "مثال آخر"));
  };
  const paintInfo = () => {
    const st = p.skills[s.id], at = st && st.by && st.by[cfg.level];
    const capped = isLevelCapped(p, s.id, cfg.level);
    const rules = loadRules();
    const leftPost = (at && at.medal === 3 && !capped && cfg.level < 5) ? Math.max(0, rules.postGoldRounds - (at.postGold || 0)) : 0;
    info.replaceChildren(
      capped ? h("p", { class: "award" }, masteredMsg(p)) : null,
      leftPost ? h("p", { class: "muted small" }, "نلت الذهبية هنا! يتبقى لك " + num(leftPost) + " جولات بمكافأة في هذا المستوى قبل الانتقال للمستوى الأعلى.") : null,
      h("p", { class: "muted" }, "للميدالية الذهبية في هذا المستوى: دقة " + tr("90%") + " ومتوسط " + num(targetOf(s, cfg.level)) + " ثانية للسؤال أو أقل، في " + tr("10") + " أسئلة على الأقل."),
      at ? h("div", { class: "stats panel" }, stat(num(Math.round(at.bestAcc * 100)) + (eastern() ? "٪" : "%"), "أفضل دقة"), stat(num(at.bestAvg), "متوسط أفضل جولة"), stat(medalDot(at.medal), "ميداليتك")) : "");
  };
  const flashSelect = (key, label, text) => h("label", { class: "pick" }, h("span", {}, label),
    h("select", { name: key, id: "flash-" + key }, FLASH_OPTIONS[key].map(v => h("option", { value: v, selected: cfg.flash[key] === v }, text(v)))));
  const paintSettings = () => settings.replaceChildren(h("h2", {}, "إعدادات التدريب"), levelGroup(cfg.level),
    group("المدة", "three", LENGTHS.map(([v, l]) => choice("radio", "len", v, tr(l), cfg.len === v))),
    s.id === "flash" ? h("div", { class: "picks" }, flashSelect("speed", "مدة كل ومضة", v => num(v) + " ث"), flashSelect("count", "عدد الأعداد", v => num(v)), flashSelect("digits", "أرقام كل عدد", v => num(v))) : "",
    digitsGroup(p, () => render()));
  settings.addEventListener("change", e => {
    const f = new FormData(settings), level = Number(f.get("level"));
    const next = { level, len: f.get("len") };
    // تغيير المستوى يعيد إعدادات الومضات المناسبة له
    if (s.id === "flash") next.flash = e.target.name === "level" ? Object.assign({}, FLASH[level - 1]) : { speed: Number(f.get("speed")), count: Number(f.get("count")), digits: Number(f.get("digits")) };
    const redo = level !== cfg.level || e.target.name === "count" || e.target.name === "digits";
    cfg = next; p.cfg[s.id] = next; save();
    if (e.target.name === "level") { paintSettings(); settings.querySelector("#level-" + level).focus({ preventScroll: true }); }
    if (redo) example();
    paintInfo();
  });
  paintSettings(); example(); paintInfo();
  return [h("h1", {}, tr(s.title)), h("p", { class: "rule" }, tr(s.rule)), settings,
    h("button", { type: "button", class: "primary big-start", onclick: () => start(s, cfg) }, "ابدأ التدريب"),
    s.table ? h("details", { class: "panel", open: true }, h("summary", {}, "جدول التحويلات"), tableView(s.table)) : null, info, box];
}

/* ---------- الجولة ---------- */
let game = null;
const timers = new Set();
const later = (fn, ms) => { const t = setTimeout(() => { timers.delete(t); fn(); }, ms); timers.add(t); return t; };
const clearTimers = () => { timers.forEach(clearTimeout); timers.clear(); if (game) clearInterval(game.tick); };

function start(skill, cfg, free) {
  clearTimers();
  const timed = cfg.len[0] === "t", duration = timed ? Number(cfg.len.slice(1)) : 0;
  const reviewOnly = isLevelCapped(me(), skill.id, cfg.level);
  game = { skill, cfg, level: cfg.level, timed, duration, limit: cfg.len[0] === "q" ? Number(cfg.len.slice(1)) : 0, free: free || null, reviewOnly, score: 0, streak: 0, missed: [],
    pid: db.current, n: 0, right: 0, fixed: 0, clean: 0, secs: 0, coins: 0, hints: 0, left: duration * 1000, tick: 0, q: null, last: "", result: null };
  go("#play");
}
function pagePlay() {
  const s = game.skill, g = game;
  const toast = h("p", { class: "toast", "aria-live": "polite" });
  const info = h("p", { class: "muted info", "aria-live": "off" }), card = h("div", { class: "card" }), pad = h("div", { class: "pad" }), extra = h("div", { class: "actions" });
  const rod = g.timed ? h("div", { class: "rod", "aria-hidden": "true" }, Array.from({ length: 30 }, () => h("i"))) : null;
  g.ui = { info, card, pad, extra, rod, toast };
  if (g.timed) g.tick = setInterval(() => {
    if (g.waiting || !g.since) return;
    const now = Date.now(); g.left -= now - g.since; g.since = now; paintClock();
    if (g.left <= 0) finish();
  }, 200);
  later(nextQuestion, 0);
  return [h("div", { class: "play-top" }, h("h1", { class: "small-title" }, tr(s.title) + (g.free ? "" : " · " + LEVELS[g.level])), info, rod, toast, card),
    h("div", { class: "play-keys" }, pad, extra)];
}
// نصغّر خط العملية حتى تظهر كاملة داخل البطاقة دون تمرير
function fit(min) {
  const c = game && game.ui && game.ui.card; if (!c || !c.isConnected) return;
  game.fitMin = min;
  let k = 1; c.style.setProperty("--fs", k);
  while (k > min && (c.scrollHeight > c.clientHeight + 1 || c.scrollWidth > c.clientWidth + 1)) { k -= .04; c.style.setProperty("--fs", k.toFixed(2)); }
  c.scrollTop = 0;
}
window.addEventListener("resize", () => { if (game && !game.result && game.fitMin) fit(game.fitMin); });
// يبقى التشجيع ظاهراً مدة تكفي لقراءته، حتى بعد ظهور السؤال التالي
function showToast(text) {
  const g = game, el = g.ui.toast;
  clearTimeout(g.toastTimer); el.textContent = text; el.classList.toggle("on", !!text);
  if (text) g.toastTimer = later(() => { el.textContent = ""; el.classList.remove("on"); }, 4500);
}
function paintClock() {
  const g = game, sec = Math.max(0, Math.ceil(g.left / 1000));
  if (g.free) g.ui.info.textContent = (g.timed ? "الوقت: " + num(sec) + " ثانية" : "تدريب بلا وقت") + " · النقاط: " + num(g.score) + " · متتالية: " + num(g.streak);
  else g.ui.info.textContent = (g.timed ? "الوقت: " + num(sec) + " ثانية" : g.limit ? "السؤال " + num(Math.min(g.n + 1, g.limit)) + " من " + num(g.limit) : "تدريب بلا وقت · أجبت: " + num(g.n)) + " · صحيحة: " + num(g.right);
  if (g.ui.rod) [...g.ui.rod.children].forEach((b, i) => b.classList.toggle("spent", i >= Math.ceil(g.left / (g.duration * 1000) * 30)));
}
function nextQuestion() {
  const g = game; if (!g) return;
  if (g.limit && g.n >= g.limit) return finish();
  let q, k = 0; do { q = g.skill.gen(g.level, g.cfg.flash); } while (JSON.stringify([q.q, q.ask]) === g.last && ++k < 20);
  g.last = JSON.stringify([q.q, q.ask]); g.q = q; g.typed = ""; g.hint = false; g.retried = false; g.locked = true; g.since = 0; g.waiting = false;
  paintClock(); g.ui.pad.replaceChildren(); g.ui.extra.replaceChildren(); g.ui.card.className = "card";
  if (q.flash) {
    const screen = h("div", { class: "flash" }, "استعد"), step = q.speed * 1000, shown = step - Math.max(70, step * .2);
    g.ui.card.replaceChildren(screen); fit(.4);
    q.flash.forEach((v, i) => { later(() => { screen.textContent = num(v); }, 900 + i * step); later(() => { screen.textContent = ""; }, 900 + i * step + shown); });
    later(() => ready(h("div", { class: "ask" }, h("strong", {}, "ما المجموع؟"))), 900 + q.flash.length * step);
  } else ready(questionView(q));
}
function ready(view) {
  const g = game, q = g.q;
  g.locked = false; g.started = g.since = Date.now();
  g.ui.answer = h("div", { class: "answer", "aria-label": "جوابك", dir: "ltr" });
  g.ui.hint = h("div"); g.ui.feedback = h("p", { class: "feedback", "aria-live": "polite" });
  g.ui.card.replaceChildren(view, q.choices ? "" : g.ui.answer, g.ui.hint, g.ui.feedback);
  if (q.unit && !q.choices) g.ui.answer.dataset.unit = q.unit;
  if (q.choices) { g.ui.pad.className = "pad choices"; g.ui.pad.replaceChildren(...q.choices.map(c => h("button", { type: "button", onclick: () => judge(c) }, c))); }
  else if (q.textMode) {
    g.ui.pad.className = "pad text-pad";
    const inp = h("input", { type: "text", class: "text-ans", placeholder: "اكتب الإجابة هنا...", oninput: e => { g.typed = e.target.value; g.ui.answer.textContent = g.typed; } });
    g.ui.pad.replaceChildren(inp);
    later(() => inp.focus(), 50);
  }
  else {
    g.ui.pad.className = "pad";
    const sepKey = q.frac ? "/" : ",";
    g.ui.pad.replaceChildren(...["1", "2", "3", "4", "5", "6", "7", "8", "9", ...(g.free ? ["del", "0", "ok"] : [sepKey, "0", "del"])].map(k =>
      h("button", { type: "button", class: k === "ok" ? "primary" : "", "aria-label": k === "del" ? "امسح" : k === "," ? "الفاصلة" : k === "/" ? "خط الكسر" : k === "ok" ? "تأكيد" : false, onclick: () => press(k) },
        k === "del" ? "⌫" : k === "ok" ? "✓" : k === "," ? (eastern() ? "٫" : ",") : k === "/" ? "/" : tr(k))));
  }
  main.classList.toggle("tall", !!(q.column && q.column.length > 5));
  if (g.free) g.ui.extra.replaceChildren(h("button", { type: "button", onclick: () => judge(null) }, "تخطَّ السؤال"));
  else g.ui.extra.replaceChildren(...[h("button", { type: "button", onclick: e => { if (g.locked) return; g.hint = true; e.currentTarget.disabled = true;
    g.ui.hint.replaceChildren(q.hint ? h("p", { class: "rule" }, tr(q.hint)) : q.steps.length > 1 ? stepsView(q.steps, 1) : h("p", { class: "rule" }, tr(g.skill.rule))); fit(.55); } }, "تلميح"),
    h("button", { type: "button", onclick: () => judge(null) }, "لا أعرف"),
    g.skill.table ? h("button", { type: "button", onclick: () => openTable(g) }, "الجدول") : null,
    q.choices ? null : h("button", { type: "button", class: "primary confirm", onclick: () => press("ok") }, "تأكيد")].filter(Boolean));
  fit(.4);
}
// نافذة جدول التحويلات: يتوقف الوقت وتُجمَّد الإجابة حتى تُغلق
function openTable(g) {
  if (g.locked || g.sheet) return;
  g.locked = g.waiting = true; g.sheetAt = Date.now();
  const close = () => {
    if (!g.sheet) return;
    g.started += Date.now() - g.sheetAt; g.since = Date.now(); g.waiting = g.locked = false; g.sheet = null; box.remove();
  };
  const box = h("div", { class: "party sheet", role: "dialog", "aria-modal": "true", "aria-label": "جدول التحويلات" },
    h("div", { class: "party-box light" }, tableView(g.skill.table), h("button", { type: "button", class: "primary", onclick: close }, "إغلاق")));
  g.sheet = { close }; main.append(box); box.querySelector("button.primary").focus({ preventScroll: true });
}
document.addEventListener("keydown", e => { if (e.key === "Escape" && game && game.sheet) game.sheet.close(); });
const digitCount = v => String(v).replace(/\D/g, "").length;
const typedValue = g => {
  if (g.q.textMode) return g.typed.trim();
  if (g.q.frac) return g.typed.trim();
  return g.q.big ? g.typed.replace(/^0+(?=\d)/, "") : Number(g.typed.replace(",", "."));
};
const isRight = (q, v) => {
  if (v === null || v === "") return false;
  if (q.textMode) return String(v).trim() === String(q.a).trim();
  if (q.frac) return String(v).replace(/\s+/g, "") === String(q.a).replace(/\s+/g, "");
  return typeof q.a === "number" ? Math.abs(v - q.a) < 1e-9 : v === q.a;
};
function press(k) {
  const g = game; if (!g || g.locked || g.q.choices) return;
  if (g.q.textMode) { if (k === "ok" && g.typed.trim()) judge(typedValue(g)); return; }
  if (k === "ok") { if (/\d/.test(g.typed)) judge(typedValue(g)); return; }
  if (k === "del") {
    // مسح جواب مكتمل وخاطئ يعني محاولة ثانية
    if (digitCount(g.typed) >= digitCount(g.q.a)) g.retried = true;
    g.typed = g.typed.slice(0, -1);
  }
  else if (k === "/") { if (!g.typed.includes("/") && g.typed.length > 0) g.typed += "/"; }
  else if (k === ",") { if (!g.typed.includes(",")) g.typed += g.typed ? "," : "0,"; }
  else if (g.typed.length < 20) g.typed += k;
  g.ui.answer.textContent = g.q.frac ? tr(g.typed) : num(g.typed.replace(",", "."));
  fit(.4);
  // الجواب الصحيح يُقبل فوراً دون تأكيد
  if (k !== "del" && /\d/.test(g.typed) && isRight(g.q, typedValue(g))) judge(typedValue(g));
}
function judge(given) {
  const g = game; if (!g || g.locked) return;
  const p = db.profiles[g.pid], q = g.q, s = g.skill;
  g.locked = true;
  const secs = Math.max(.1, (Date.now() - g.started) / 1000);
  const ok = isRight(q, given), fixed = ok && !g.free && g.retried;
  const L = g.level, quick = secs <= targetOf(s, L);
  g.n++; g.secs += secs; if (g.hint) g.hints++;
  let coins = 0;
  if (ok) {
    g.right++; if (fixed) g.fixed++; if (!g.hint && !fixed) g.clean++;
    p.totals.streak = fixed ? 0 : p.totals.streak + 1; p.totals.bestStreak = Math.max(p.totals.bestStreak, p.totals.streak);
    if (!g.reviewOnly) {
      coins = g.hint || fixed ? 1 : L * 2 + s.level - 1 + (quick ? L : 0);
      p.xp += g.hint || fixed ? 1 : L * 2;
    }
  } else p.totals.streak = 0;
  if (g.free) {
    if (ok) { g.streak++; g.score += L + (g.streak % 5 === 0 ? 5 : 0); }
    else { g.streak = 0; g.missed.push({ q: q.q, a: q.a, g: given }); }
  }
  g.coins += coins; p.coins += coins; p.totals.total++; if (ok) p.totals.right++;
  p.ops.unshift({ t: Date.now(), s: s.id, lv: L, q: q.q, ask: q.ask || "", a: q.a, g: given, ok, fix: fixed || undefined, sec: Math.round(secs * 10) / 10 });
  p.ops.length = Math.min(p.ops.length, 300);
  save();
  g.ui.card.className = "card " + (ok ? "right" : "wrong");
  const run = p.totals.streak, cheer = ok ? say(fixed ? "fixed" : run && run % 5 === 0 ? "streak" : quick && !g.hint ? "fast" : "ok", p, run) : say("wrong", p);
  showToast(ok ? (g.reviewOnly ? cheer + " · وضع المراجعة" : cheer + " +" + num(coins) + " " + COIN) : "");
  paintClock();
  g.ui.extra.replaceChildren();
  const move = () => { if (game === g && g.q === q) nextQuestion(); };
  if (ok) { later(move, 700); return; }
  g.waiting = true; // يتوقف الوقت أثناء قراءة التصحيح
  g.ui.feedback.replaceChildren(h("span", { class: "cheer" }, cheer), "الجواب الصحيح: ", h("bdi", {}, answerText(q.a)));
  g.ui.pad.replaceChildren();
  const b = h("button", { type: "button", class: "primary", onclick: move }, g.free ? "التالي" : "فهمت، التالي");
  g.ui.extra.append(b); b.focus({ preventScroll: true });
  if (g.free) { later(move, 4500); fit(.6); return; }
  if (q.flash) g.ui.card.prepend(math(questionTokens(q), "long"));
  g.ui.hint.replaceChildren(stepsView(q.steps));
  fit(.75);
}
// سجل المهارة، مع نقل السجلات القديمة إلى المستوى المتوسط
function statOf(p, id) {
  const st = p.skills[id] || (p.skills[id] = { right: 0, total: 0, medal: 0, by: {} });
  if (!st.by) { st.by = {}; if (st.bestAvg) st.by[2] = { medal: st.medal, bestAvg: st.bestAvg, bestAcc: st.bestAcc }; }
  return st;
}
// النجاح الكبير: 8 أسئلة على الأقل، و90% منها صحيحة من أول محاولة ودون تلميح
const party = (p, g) => g.n >= 8 && g.clean / g.n >= .9 ? say("party", p) : null;
const AudioCtx = window.AudioContext || window.webkitAudioContext;
let audio = null, clapping = null, claps = 0;
function wake() { if (!AudioCtx) return; try { audio = audio || new AudioCtx(); if (audio.state === "suspended") audio.resume(); } catch (e) {} }
["pointerdown", "keydown"].forEach(t => document.addEventListener(t, wake, true));
// صوت التصفيق يولّده الجهاز نفسه: يعمل دون إنترنت ودون ملفات صوتية
function applauseSamples(rate) {
  const length = Math.floor(rate * 3.5), out = new Float32Array(length), burst = Math.floor(rate * .035);
  for (let hand = 0; hand < 18; hand++) {
    const w = 2 * Math.PI * (700 + Math.random() * 1800) / rate, alpha = Math.sin(w) / 2.4, a0 = 1 + alpha, a1 = -2 * Math.cos(w), a2 = 1 - alpha;
    const period = .2 + Math.random() * .13, loud = .35 + Math.random() * .65;
    for (let t = Math.random() * .3; t < 3.45; t += period * (.85 + Math.random() * .3)) {
      const from = Math.floor(t * rate); let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
      for (let i = 0; i < burst && from + i < length; i++) {
        const x = (Math.random() * 2 - 1) * Math.exp(-i / (rate * .006)), y = (alpha * x - alpha * x2 - a1 * y1 - a2 * y2) / a0;
        x2 = x1; x1 = x; y2 = y1; y1 = y; out[from + i] += y * loud;
      }
    }
  }
  let peak = 0;
  for (let i = 0; i < length; i++) { const t = i / rate; out[i] *= Math.min(1, t / .25) * (t > 2.4 ? Math.max(0, (3.5 - t) / 1.1) : 1); peak = Math.max(peak, Math.abs(out[i])); }
  for (let i = 0; i < length; i++) out[i] *= .9 / (peak || 1);
  return out;
}
function hush() { if (clapping) { try { clapping.stop(); } catch (e) {} clapping = null; } }
function applause(p) {
  hush(); if (!p || p.sound === false) return;
  wake(); if (!audio) return;
  try {
    const data = applauseSamples(audio.sampleRate), buffer = audio.createBuffer(1, data.length, audio.sampleRate);
    buffer.getChannelData(0).set(data);
    clapping = audio.createBufferSource(); clapping.buffer = buffer; clapping.connect(audio.destination); clapping.start(); claps++;
  } catch (e) {}
}
// بطاقة التشجيع تبقى حتى يضغط التلميذ «متابعة»
function celebrate(g) {
  const r = g.result, p = db.profiles[g.pid];
  if (!r.party || r.seen) return null;
  const sound = h("button", { type: "button", class: "quiet", onclick: () => { p.sound = p.sound === false; save(); label(); if (p.sound) applause(p); else hush(); } });
  const label = () => { sound.textContent = p.sound === false ? "شغّل صوت التصفيق" : "أوقف صوت التصفيق"; };
  const done = h("button", { type: "button", class: "primary", onclick: () => { r.seen = true; hush(); box.remove(); } }, "متابعة");
  const box = h("div", { class: "party", role: "dialog", "aria-modal": "true", "aria-labelledby": "party-title" },
    h("div", { class: "party-box" }, h("div", { class: "hands", "aria-hidden": "true" }, "👏👏👏"), h("h2", { id: "party-title" }, r.party),
      h("p", {}, "إجابات صحيحة: " + num(g.right) + " من " + num(g.n)),
      r.medal ? h("p", {}, medalDot(r.medal), " ميدالية هذه الجولة") : null,
      r.note ? h("p", {}, r.note) : null,
      h("p", { class: "coins" }, "+" + num(g.coins) + " " + COIN), done, sound));
  label(); applause(p); later(() => done.focus({ preventScroll: true }), 60);
  return box;
}
const headline = (p, acc) => say(acc >= .9 ? "great" : acc >= .7 ? "good" : acc >= .5 ? "keep" : "calm", p);
// اقتراح الخطوة التالية في التدرج
function advice(s, g, acc, avg, target) {
  const L = g.level, f = g.cfg.flash;
  if (g.n >= ROUND && acc >= .9 && avg <= target) {
    if (L < 5) return { text: "أنت جاهز لمستوى " + LEVELS[L + 1], cfg: { level: L + 1, len: g.cfg.len, flash: f ? Object.assign({}, FLASH[L]) : undefined } };
    const faster = f && FLASH_OPTIONS.speed.find(v => v < f.speed);
    if (faster) return { text: "جرّب ومضة أسرع: " + num(faster) + " ثانية", cfg: { level: L, len: g.cfg.len, flash: Object.assign({}, f, { speed: faster }) } };
    return { text: "أداء بمستوى عالمي!" };
  }
  if (g.n >= 5 && acc < .5 && L > 1) return { text: "تدرّب في مستوى " + LEVELS[L - 1] + " ثم ارجع", cfg: { level: L - 1, len: g.cfg.len, flash: f ? Object.assign({}, FLASH[L - 2]) : undefined } };
  return null;
}
function finish() {
  const g = game; if (!g || g.result) return;
  clearTimers(); g.locked = true;
  const p = db.profiles[g.pid], s = g.skill;
  if (!g.n) { game = null; go(g.free ? "#classic" : "#s-" + s.id); return; }
  if (g.free) return finishFree();
  // الدقة المعتمدة للميداليات: الصحيح من المحاولة الأولى
  const acc = (g.right - g.fixed) / g.n, avg = Math.round(g.secs / g.n * 10) / 10;
  const st = statOf(p, s.id), L = g.level, target = targetOf(s, L);
  const best = st.by[L] || (st.by[L] = { medal: 0, bestAvg: 0, bestAcc: 0, coins: 0, right: 0, total: 0, postGold: 0 });
  const wasGold = best.medal === 3;
  const notes = [];
  let medal = 0, bonus = 0, better = false;
  if (g.n >= ROUND) {
    p.totals.rounds++;
    if (acc >= .9 && avg <= target) medal = 3; else if (acc >= .8 && avg <= target * 1.5) medal = 2; else if (acc >= .7) medal = 1;
    if (g.hints) medal = Math.min(medal, 1);
    if (acc === 1 && !g.hints) { p.totals.perfect++; if (!g.reviewOnly) bonus += 10 * L; notes.push("جولة كاملة دون خطأ"); }
    if (best.bestAvg && ((avg < best.bestAvg && acc >= best.bestAcc) || acc > best.bestAcc)) { better = true; p.totals.improved++; if (!g.reviewOnly) bonus += 5 * L; notes.push("أنت في تحسن يا " + p.name + ": هذه أفضل من أفضل جولة سابقة لك في هذا المستوى"); }
    if (acc > best.bestAcc || (acc === best.bestAcc && (!best.bestAvg || avg < best.bestAvg))) { best.bestAcc = acc; best.bestAvg = avg; }
    if (medal > best.medal) { best.medal = medal; if (!g.reviewOnly) bonus += medal * 5 * L; notes.push("ميدالية " + MEDALS[medal] + " جديدة في مستوى " + LEVELS[L]); }
    st.medal = Math.max(st.medal, medal);
    if (wasGold && !g.reviewOnly && L < 5) best.postGold = (best.postGold || 0) + 1;
  } else notes.push("أكمل 10 أسئلة لتنافس على ميدالية");
  if (g.fixed) notes.push("أجوبة صححتها: " + g.fixed + ". الميدالية تُحسب بالمحاولة الأولى");
  st.right += g.right; st.total += g.n;
  best.right = (best.right || 0) + g.right; best.total = (best.total || 0) + g.n;
  if (g.reviewOnly) { bonus = 0; g.coins = 0; notes.unshift(masteredMsg(p)); }
  else {
    p.coins += bonus; g.coins += bonus;
    best.coins = (best.coins || 0) + g.coins;
    if (isLevelCapped(p, s.id, L) && L < 5) {
      notes.unshift(masteredMsg(p));
      p.cfg = p.cfg || {};
      p.cfg[s.id] = Object.assign({}, g.cfg, { level: L + 1 });
    }
  }
  const fresh = closeSession(p, { t: Date.now(), s: s.id, lv: L, n: g.n, right: g.right, avg, medal, coins: g.coins, timed: g.timed });
  g.result = { acc, avg, medal, notes, fresh, head: headline(p, acc), party: party(p, g), next: advice(s, g, acc, avg, target) };
  go("#result");
}
function pageResult() {
  const g = game, r = g.result, s = g.skill;
  const follow = () => { const p = me(); p.cfg[s.id] = r.next.cfg; save(); start(s, r.next.cfg); };
  return [celebrate(g), h("h1", {}, r.head), h("p", { class: "muted" }, tr(s.title) + " · " + LEVELS[g.level]),
    h("div", { class: "stats panel" }, stat(num(g.right) + " / " + num(g.n), "صحيحة"), stat(num(r.avg), "ثانية للسؤال"), stat("+" + num(g.coins), COIN)),
    r.medal ? h("p", { class: "award" }, medalDot(r.medal), " نلت ميدالية هذه الجولة") : null,
    r.notes.length ? h("ul", { class: "notes" }, r.notes.map(n => h("li", {}, tr(n)))) : null,
    badgeNews(r.fresh),
    r.next ? h("div", { class: "panel" }, h("b", {}, r.next.text), r.next.cfg ? h("button", { type: "button", class: "primary", onclick: follow }, "هيا بنا") : null) : null,
    h("div", { class: "actions" }, h("button", { type: "button", class: r.next && r.next.cfg ? "" : "primary", onclick: () => start(s, g.cfg) }, "جولة أخرى"),
      h("button", { type: "button", onclick: () => go("#s-" + s.id) }, "الإعدادات والشرح"), h("button", { type: "button", onclick: () => go("#me") }, "سجلي"))];
}

/* ---------- التحدي الحر ---------- */
const OPS = [["+", "الجمع"], ["−", "الطرح"], ["×", "الضرب"], ["÷", "القسمة"]];
const FREE = [1, 2, 3, 4, 5].map(l => ({ id: "free-" + l, title: "التحدي الحر", level: 1, target: 0, targets: [6, 8, 14, 25, 45], rule: "", gen: null }));
const freeKey = c => c.ops.join("") + ":" + c.level + ":" + c.time;
function startFree(cfg) {
  const skill = Object.assign({}, FREE[cfg.level - 1], { gen: () => basic(cfg.level, P(cfg.ops)) });
  start(skill, { level: cfg.level, len: cfg.time ? "t" + cfg.time : "free" }, cfg);
}
function pageClassic() {
  const p = me(), cfg = Object.assign({ ops: ["+", "−"], level: p.startLevel || 1, time: 60 }, p.freeCfg);
  const err = h("p", { class: "error", role: "alert" }), best = h("p", { class: "muted" });
  let form;
  const read = () => { const f = new FormData(form); return { ops: f.getAll("op"), level: Number(f.get("level")), time: Number(f.get("time")) }; };
  const showBest = () => { const c = read(), b = c.time && (p.free || {})[freeKey(c)]; best.textContent = b ? "أفضل نتيجة لك بهذه الإعدادات: " + num(b) : ""; };
  form = h("form", { class: "stack", onchange: () => { err.textContent = ""; showBest(); }, onsubmit: e => {
      e.preventDefault(); const c = read();
      if (!c.ops.length) { err.textContent = "اختر عملية واحدة على الأقل."; return; }
      p.freeCfg = c; save(); startFree(c);
    } },
    group("العمليات", "ops", OPS.map(([v, n]) => choice("checkbox", "op", v, v, cfg.ops.includes(v), n))),
    levelGroup(cfg.level),
    group("المدة", "four", [[60, "دقيقة"], [120, "دقيقتان"], [300, tr("5 دقائق")], [0, "بلا وقت"]].map(([v, l]) => choice("radio", "time", v, l, cfg.time === v))),
    digitsGroup(p, () => { p.freeCfg = read(); save(); render(); }),
    err, h("button", { class: "primary", type: "submit" }, "ابدأ التحدي"), best);
  showBest();
  return [h("h1", {}, "التحدي الحر"), h("p", { class: "muted" }, "للمبتدئين ولكل الأعمار: احسب في رأسك، واكتب الجواب بأسرع ما تستطيع."), form];
}
function finishFree() {
  const g = game, p = db.profiles[g.pid], s = g.skill, cfg = g.free;
  const acc = g.right / g.n, avg = Math.round(g.secs / g.n * 10) / 10;
  let note = "";
  p.free = p.free || {};
  if (g.timed) {
    const k = freeKey(cfg), best = p.free[k] || 0;
    if (g.score > best) { p.free[k] = g.score; note = "رقم قياسي جديد!"; } else if (best) note = "أفضل نتيجة لك: " + num(best);
  }
  const fst = statOf(p, s.id), fbest = fst.by[g.level] || (fst.by[g.level] = { medal: 0, bestAvg: 0, bestAcc: 0, coins: 0, right: 0, total: 0, postGold: 0 });
  fst.right += g.right; fst.total += g.n;
  fbest.right = (fbest.right || 0) + g.right; fbest.total = (fbest.total || 0) + g.n;
  if (g.reviewOnly) { g.coins = 0; note = masteredMsg(p); }
  else {
    fbest.coins = (fbest.coins || 0) + g.coins;
    if (isLevelCapped(p, s.id, g.level) && g.level < 5) {
      note = masteredMsg(p);
      if (p.freeCfg) p.freeCfg.level = g.level + 1;
    }
  }
  if (g.n >= ROUND) { p.totals.rounds++; if (acc === 1) p.totals.perfect++; }
  const fresh = closeSession(p, { t: Date.now(), s: s.id, lv: g.level, n: g.n, right: g.right, avg, medal: 0, coins: g.coins, timed: g.timed });
  g.result = { acc, avg, note, fresh, head: headline(p, acc), party: party(p, g) };
  go("#result");
}
function closeSession(p, session) {
  const today = new Date().toLocaleDateString("en-CA"); if (!p.days.includes(today)) p.days.push(today);
  p.sessions.unshift(session); p.sessions.length = Math.min(p.sessions.length, 100);
  const fresh = BADGES.filter(b => !p.badges[b[0]] && b[3](p));
  fresh.forEach(b => { p.badges[b[0]] = Date.now(); });
  save();
  return fresh;
}
const badgeNews = list => list.map(b => h("p", { class: "award" }, h("span", { class: "badge" }, "وسام جديد"), " " + tr(b[1]) + ": " + tr(b[2])));
function pageFreeResult() {
  const g = game, r = g.result;
  return [celebrate(g), h("h1", {}, r.head), h("p", { class: "muted" }, "التحدي الحر · " + LEVELS[g.level]), r.note ? h("p", { class: "muted" }, r.note) : null,
    h("div", { class: "stats panel" }, stat(num(g.score), "النقاط"), stat(num(g.right) + " / " + num(g.n), "صحيحة"), stat(num(Math.round(r.acc * 100)) + (eastern() ? "٪" : "%"), "الدقة")),
    h("p", { class: "award" }, "ربحت " + num(g.coins) + " " + COIN), badgeNews(r.fresh),
    h("p", {}, g.missed.length ? "راجع هذه العمليات:" : "لا أخطاء في هذه الجولة."),
    g.missed.length ? h("div", { class: "list ops" }, g.missed.map(m => h("div", { class: "op ko" }, math([...m.q, "=", m.a]), h("span", {}, m.g === null ? "تخطيته" : "جوابك: " + num(m.g))))) : null,
    h("div", { class: "actions" }, h("button", { type: "button", class: "primary", onclick: () => startFree(g.free) }, "العب مرة أخرى"),
      h("button", { type: "button", onclick: () => go("#classic") }, "غيّر الإعدادات"))];
}

/* ---------- السجل ---------- */
const byId = id => SKILLS.find(s => s.id === id) || FREE.find(s => s.id === id) || (window.LOGIC_GAMES || []).find(g => g.id === id);
const when = t => new Date(t).toLocaleDateString("en-GB", { day: "2-digit", month: "2-digit" }) + " " + new Date(t).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });

/* ---------- كشف الدرجات التفصيلي حسب الصفحة والمستوى (v16) ---------- */
function gradeReportView(p) {
  const pct = eastern() ? "٪" : "%";
  const pageMap = new Map();
  pageMap.set("free", { title: "التحدي الحر", coins: [0, 0, 0, 0, 0], right: 0, total: 0, skills: [] });
  pageMap.set("logic", { title: "الألعاب المنطقية", coins: [0, 0, 0, 0, 0], right: 0, total: 0, skills: [] });
  CATS.forEach(c => pageMap.set(c.id, { title: c.title, coins: [0, 0, 0, 0, 0], right: 0, total: 0, skills: [] }));

  const skillRows = [];
  const allSkills = [...FREE, ...(window.LOGIC_GAMES || []).map(g => ({ id: g.id, cat: "logic", title: g.title })), ...SKILLS];
  allSkills.forEach(s => {
    const catId = s.id.startsWith("free-") ? "free" : s.cat;
    const row = pageMap.get(catId);
    if (!row) return;
    const st = p.skills && p.skills[s.id];
    const sCoins = [0, 0, 0, 0, 0];
    let sRight = 0, sTotal = 0;
    for (let l = 1; l <= 5; l++) {
      const c = levelCoinsOf(p, s.id, l);
      sCoins[l - 1] = c;
      row.coins[l - 1] += c;
      const at = st && st.by && st.by[l];
      if (at && at.total) { sRight += at.right || 0; sTotal += at.total || 0; }
    }
    if (!sTotal && st && st.total) { sRight = st.right || 0; sTotal = st.total || 0; }
    row.right += sRight; row.total += sTotal;
    const sumS = sCoins.reduce((a, b) => a + b, 0);
    if (sumS > 0 || sTotal > 0) {
      skillRows.push({ title: s.id.startsWith("free-") ? "التحدي الحر · " + LEVELS[Number(s.id.slice(5))] : s.title, coins: sCoins, sum: sumS, right: sRight, total: sTotal });
    }
  });

  const lvlTotals = [0, 0, 0, 0, 0];
  let grandCoins = 0, grandRight = 0, grandTotal = 0;
  const trs = [];
  pageMap.forEach(r => {
    const sum = r.coins.reduce((a, b) => a + b, 0);
    for (let i = 0; i < 5; i++) lvlTotals[i] += r.coins[i];
    grandCoins += sum; grandRight += r.right; grandTotal += r.total;
    const accTxt = r.total ? num(Math.round(r.right / r.total * 100)) + pct : "—";
    trs.push(h("tr", {},
      h("td", {}, h("b", {}, tr(r.title)), sum === 0 && r.total === 0 ? h("small", { class: "muted" }, " (لم يتدرب بعد)") : null),
      ...r.coins.map(c => h("td", { style: c ? "font-weight:700" : "color:var(--muted)" }, num(c))),
      h("td", { style: sum ? "font-weight:700;color:var(--good)" : "color:var(--muted)" }, num(sum)),
      h("td", {}, accTxt)
    ));
  });
  trs.push(h("tr", { style: "border-top:2px solid var(--accent);background:var(--bg);font-weight:700" },
    h("td", {}, "المجموع"),
    ...lvlTotals.map(c => h("td", {}, num(c))),
    h("td", { style: "color:var(--good)" }, num(grandCoins)),
    h("td", {}, grandTotal ? num(Math.round(grandRight / grandTotal * 100)) + pct : "—")
  ));

  return h("section", { class: "panel" },
    h("h2", {}, "كشف الدرجات التفصيلي (الأوقية الذهبية حسب الصفحة والمستوى)"),
    h("p", { class: "muted small" }, "يبيّن هذا الكشف مصدر نقاط التلميذ بدقة عبر الصفحات والمستويات الخمسة لتوجيهه نحو الصفحات والمستويات الأعلى."),
    h("div", { class: "scroll" },
      h("table", {},
        h("thead", {}, h("tr", {}, ["الصفحة", "م1", "م2", "م3", "م4", "م5", "المجموع", "الدقة"].map(t => h("th", {}, t)))),
        h("tbody", {}, trs)
      )
    ),
    skillRows.length ? h("details", {},
      h("summary", {}, "تفصيل حسب الفنيات (" + num(skillRows.length) + ")"),
      h("div", { class: "scroll" },
        h("table", {},
          h("thead", {}, h("tr", {}, ["الفنية", "م1", "م2", "م3", "م4", "م5", "المجموع"].map(t => h("th", {}, t)))),
          h("tbody", {}, skillRows.map(sr => h("tr", {},
            h("td", {}, tr(sr.title)),
            ...sr.coins.map(c => h("td", { style: c ? "font-weight:700" : "color:var(--muted)" }, num(c))),
            h("td", { style: "font-weight:700;color:var(--good)" }, num(sr.sum))
          )))
        )
      )
    ) : null
  );
}

function pageMe() {
  const p = me(), t = p.totals, pct = eastern() ? "٪" : "%";
  const medals = Object.entries(p.skills).filter(([id, s]) => s.medal && byId(id));
  const backup = h("textarea", { id: "backup", rows: "4", dir: "ltr", "aria-label": "النسخة الاحتياطية" }), msg = h("p", { class: "muted", "aria-live": "polite" });
  const restore = () => {
    try {
      const x = JSON.parse(backup.value);
      if (!x || typeof x.name !== "string" || !x.totals || !x.skills || !Array.isArray(x.ops)) throw 0;
      const found = Object.entries(db.profiles).find(([, v]) => v.name === x.name);
      const id = found ? found[0] : "p" + Date.now().toString(36);
      db.profiles[id] = Object.assign(blank(x.name), x); db.current = id; save(); render();
    } catch (e) { msg.textContent = "النص غير صالح. الصق النسخة كاملة كما نُسخت."; }
  };
  let confirmDelete = false;
  return [h("h1", {}, "سجل " + p.name),
    h("div", { class: "stats panel" }, stat(num(t.right) + " / " + num(t.total), "إجابات صحيحة"), stat(t.total ? num(Math.round(t.right / t.total * 100)) + pct : "—", "الدقة"), stat(num(t.bestStreak), "أطول سلسلة")),
    h("form", { class: "panel", onsubmit: e => e.preventDefault(), onchange: e => {
        const f = new FormData(e.currentTarget);
        p.girl = f.get("girl") === "f"; p.sound = f.get("sound") !== "off"; p.showFr = f.get("showFr") !== "off";
        // المستوى الجديد يطبَّق على كل الصفحات
        if (e.target.name === "level") { p.startLevel = Number(f.get("level")); Object.values(p.cfg || {}).forEach(c => { c.level = p.startLevel; delete c.flash; }); if (p.freeCfg) p.freeCfg.level = p.startLevel; }
        save();
      } }, h("h2", {}, "إعداداتي"), group("مستواي في كل الصفحات", "five", [1, 2, 3, 4, 5].map(l => choice("radio", "level", l, LEVELS[l], (p.startLevel || 1) === l))), girlGroup(p.girl), group("صوت التصفيق", "", [["on", "مسموع"], ["off", "صامت"]].map(([v, l]) => choice("radio", "sound", v, l, (v === "off") === (p.sound === false)))), group("الترجمة الفرنسية للتمارين اللفظية", "", [["on", "ظاهرة"], ["off", "مخفية"]].map(([v, l]) => choice("radio", "showFr", v, l, (v === "off") === (p.showFr === false)))), digitsGroup(p, () => render())),
    (() => {
      const curP = h("input", { type: "password", autocomplete: "current-password", placeholder: "كلمة المرور الحالية" });
      const newP = h("input", { type: "password", autocomplete: "new-password", placeholder: "كلمة المرور الجديدة (4 أحرف أو أرقام على الأقل)" });
      const cnfP = h("input", { type: "password", autocomplete: "new-password", placeholder: "تأكيد كلمة المرور الجديدة" });
      const pMsg = h("p", { class: "muted", "aria-live": "polite" });
      return h("details", { class: "panel", open: !p.pass },
        h("summary", {}, p.pass ? "تغيير كلمة المرور" : "تعيين كلمة مرور لحسابي (موصى به)"),
        h("form", { class: "stack", onsubmit: e => {
          e.preventDefault();
          if (p.pass && westDigits(curP.value.trim()) !== westDigits(String(p.pass))) {
            pMsg.className = "error"; pMsg.textContent = "كلمة المرور الحالية غير صحيحة."; return;
          }
          const np = westDigits(newP.value.trim()), cp = westDigits(cnfP.value.trim());
          if (np.length < 4) { pMsg.className = "error"; pMsg.textContent = "يجب أن تتكون كلمة المرور من 4 أحرف أو أرقام على الأقل."; return; }
          if (np !== cp) { pMsg.className = "error"; pMsg.textContent = "كلمتا المرور غير متطابقتين."; return; }
          p.pass = np; save();
          curP.value = ""; newP.value = ""; cnfP.value = "";
          pMsg.className = "ok-msg"; pMsg.textContent = "تم حفظ كلمة المرور بنجاح (تعمل دون إنترنت).";
        } },
          p.pass ? curP : null, newP, cnfP,
          h("button", { type: "submit", class: "primary" }, "حفظ كلمة المرور"), pMsg)
      );
    })(),
    gradeReportView(p),
    h("h2", {}, "ميدالياتي"), medals.length ? h("div", { class: "list" }, medals.map(([id, s]) => h("a", { class: "row-link", href: "#s-" + id }, h("b", {}, tr(byId(id).title)), medalDot(...topMedal(s))))) : h("p", { class: "muted" }, "أكمل جولة من 10 أسئلة بدقة " + tr("70%") + " لتنال أول ميدالية."),
    h("h2", {}, "أوسمتي"), h("div", { class: "grid badges" }, BADGES.map(b => h("div", { class: "badge-card" + (p.badges[b[0]] ? " on" : "") }, h("b", {}, tr(b[1])), h("small", {}, tr(b[2])), h("small", {}, p.badges[b[0]] ? "محصَّل" : "لم يُحصَّل بعد")))),
    h("h2", {}, "جولاتي الأخيرة"), p.sessions.length ? h("div", { class: "scroll" }, h("table", {}, h("thead", {}, h("tr", {}, ["التاريخ", "الفنية", "النتيجة", "ثانية", "المكافأة"].map(x => h("th", {}, x)))),
      h("tbody", {}, p.sessions.slice(0, 20).map(x => h("tr", {}, h("td", {}, h("bdi", {}, tr(when(x.t)))), h("td", {}, tr((byId(x.s) || {}).title || x.s) + (x.lv ? " · " + LEVELS[x.lv] : "")), h("td", {}, num(x.right) + " / " + num(x.n)), h("td", {}, num(x.avg)), h("td", {}, num(x.coins))))))) : h("p", { class: "muted" }, "لا جولات بعد."),
    h("h2", {}, "سجل عملياتي"), p.ops.length ? h("div", { class: "list ops" }, p.ops.slice(0, 60).map(o => h("div", { class: "op " + (o.ok ? "ok" : "ko") },
      questionView({ q: o.q, ask: o.ask }, true), h("span", {}, (o.ok ? (o.fix ? "✓ بعد تصحيح · " : "✓ ") : "✗ ") + (o.g === null ? "لم أعرف" : "جوابي: " + answerText(o.g)) + (o.ok ? "" : " · الصحيح: " + answerText(o.a)) + " · " + num(o.sec) + " ث")))) : h("p", { class: "muted" }, "ستظهر هنا كل عملية تحلها."),
    h("details", { class: "panel" }, h("summary", {}, "نسخة احتياطية ونقل الحساب"), h("p", { class: "muted small" }, "انسخ النص واحفظه، أو الصقه على جهاز آخر ثم اضغط استرجاع. الاسترجاع يستبدل الحساب الذي يحمل الاسم نفسه."), backup,
      h("div", { class: "actions" }, h("button", { type: "button", onclick: () => { backup.value = JSON.stringify(p); backup.select(); const fail = () => { msg.textContent = "حُدّد النص، انسخه يدوياً."; };
        if (navigator.clipboard) navigator.clipboard.writeText(backup.value).then(() => { msg.textContent = "نُسخت."; }, fail); else fail(); } }, "انسخ حسابي"), h("button", { type: "button", onclick: restore }, "استرجاع")), msg),
    h("button", { type: "button", class: "quiet danger", onclick: e => { if (!confirmDelete) { confirmDelete = true; e.currentTarget.textContent = "اضغط مرة ثانية لحذف الحساب نهائياً"; return; } delete db.profiles[db.current]; db.current = null; save(); go("#students"); } }, "حذف هذا الحساب")];
}
function pageShop() {
  const p = me();
  return [h("h1", {}, "متجر الهدايا"), h("p", {}, "رصيدك: " + num(p.coins) + " " + COIN + " (نقود وهمية للعب فقط)"),
    h("div", { class: "grid gifts" }, GIFTS.map(([id, icon, name, price]) => {
      const owned = p.gifts.includes(id);
      return h("div", { class: "gift" + (owned ? " on" : "") }, h("span", { class: "icon", "aria-hidden": "true" }, icon), h("b", {}, name),
        owned ? h("small", {}, "في خزانتي") : h("button", { type: "button", disabled: p.coins < price, onclick: () => { if (p.coins < price) return; p.coins -= price; p.gifts.push(id); save(); render(); } }, "اشترِ بـ " + num(price)));
    }))];
}
let installPrompt = null;
window.addEventListener("beforeinstallprompt", e => { e.preventDefault(); installPrompt = e; if (location.hash === "#install") render(); });
function pageInstall() {
  const block = (t, items) => h("section", { class: "panel" }, h("h2", {}, t), h("ol", {}, items.map(i => h("li", {}, i))));
  return [h("h1", {}, "ضع أيقونة اللعبة على جهازك"),
    document.querySelector('link[rel="manifest"]') ? null : h("p", { class: "rule" }, "هذه نسخة للمعاينة ولا يمكن تثبيتها. التثبيت يعمل من الرابط المنشور على موقعك أو على GitHub Pages."),
    installPrompt ? h("button", { type: "button", class: "primary", onclick: async () => { installPrompt.prompt(); await installPrompt.userChoice; installPrompt = null; render(); } }, "ثبّت اللعبة الآن") : null,
    block("هاتف Android (Chrome)", ["افتح رابط اللعبة.", "اضغط على النقاط الثلاث أعلى الشاشة.", "اختر «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية»."]),
    block("هاتف iPhone (Safari)", ["افتح رابط اللعبة في Safari.", "اضغط زر المشاركة.", "اختر «إضافة إلى الشاشة الرئيسية»."]),
    block("الحاسوب (Chrome أو Edge)", ["افتح رابط اللعبة.", "اضغط أيقونة التثبيت في شريط العنوان، أو من القائمة اختر تثبيت التطبيق.", "ثبّت اختصاراً على سطح المكتب إن طُلب منك."])];
}

/* ---------- الرجوع والخروج ---------- */
let leaver = null;
function parentOf(hash) {
  if ((hash === "play" || hash === "result") && game) return game.free ? "#classic" : "#s-" + game.skill.id;
  if (hash.startsWith("s-")) { const s = byId(hash.slice(2)); return s ? "#cat-" + s.cat : "#home"; }
  if (hash.startsWith("lg-")) return "#logic";
  return hash === "home" || hash === "" ? "#students" : "#home";
}
document.getElementById("back").addEventListener("click", () => go(parentOf(location.hash.slice(1))));
document.getElementById("end").addEventListener("click", () => finish());
document.getElementById("exit").addEventListener("click", () => {
  clearTimers();
  if (game && !game.result && game.n) finishSilently();
  game = null;
  const p = me();
  leaver = p ? { name: p.name, today: p.sessions.filter(o => new Date(o.t).toDateString() === new Date().toDateString()).reduce((a, o) => a + o.n, 0), digits: p.digits } : null;
  db.current = null; save(); go("#bye");
});
function pageBye() {
  const note = h("p", { class: "muted", "aria-live": "polite" });
  return [h("section", { class: "panel hero" }, h("h1", {}, leaver ? "إلى اللقاء يا " + leaver.name + "!" : "إلى اللقاء!"),
      leaver && leaver.today ? h("p", {}, "عمليات اليوم في سجلك: " + leaver.today + ". ننتظرك غداً.") : h("p", {}, "ننتظرك في تدريب قادم."),
      h("p", { class: "muted" }, "خرجت من حسابك وحُفظ سجلك.")),
    h("button", { type: "button", class: "primary", onclick: () => go("#students") }, "العودة إلى اللعبة"),
    h("button", { type: "button", onclick: () => { window.close(); later(() => { note.textContent = "لإغلاق التطبيق: اسحب من أسفل الشاشة إلى الأعلى، أو اضغط زر الشاشة الرئيسية في هاتفك. وعلى الحاسوب أغلق النافذة."; }, 300); } }, "إغلاق التطبيق"), note];
}


/* ---------- صفحة الإدارة وبنك التمارين ---------- */
function parseTableRows(rawText) {
  const cleaned = rawText.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  const lines = cleaned.split("\n").filter(l => l.trim());
  if (!lines.length) return [];
  const first = lines[0];
  const delim = first.includes("\t") ? "\t" : ((first.match(/;/g) || []).length >= 3 ? ";" : ",");
  return lines.map(line => {
    if (delim === "\t") return line.split("\t").map(c => c.trim());
    const out = []; let cur = "", inQ = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') { if (inQ && line[i + 1] === '"') { cur += '"'; i++; } else inQ = !inQ; }
      else if (ch === delim && !inQ) { out.push(cur.trim()); cur = ""; }
      else cur += ch;
    }
    out.push(cur.trim());
    return out;
  });
}

function validateImportedRows(rows) {
  const accepted = [], rejected = [];
  const existingAsks = new Set(bank.items.map(it => it.topic + "|" + it.ask.trim()));
  rows.forEach((cols, idx) => {
    if (idx === 0 && (cols[0] === "المحور" || cols[3] === "السؤال")) return;
    const rowNum = idx + 1;
    const [topic, lvlStr, type, ask, ansRaw, choicesRaw, unit, hint, stepsRaw, checkExpr, shape, fr] = cols.map(c => (c || "").trim());
    const errs = [];
    if (!topic) errs.push("عمود المحور فارغ");
    const level = Number(String(lvlStr).replace(/[٠-٩]/g, d => "٠١٢٣٤٥٦٧٨٩".indexOf(d)));
    if (![1, 2, 3, 4, 5].includes(level)) errs.push("المستوى يجب أن يكون من 1 إلى 5");
    if (!["عدد", "كسر", "اختيار", "نص"].includes(type)) errs.push("نوع الجواب غير صالح (" + type + ")");
    if (!ask) errs.push("نص السؤال فارغ");
    if (!ansRaw) errs.push("الجواب الصحيح فارغ");
    const choices = choicesRaw ? choicesRaw.split(/[؛;]/).map(s => s.trim()).filter(Boolean) : [];
    if (type === "اختيار" && choices.length < 2) errs.push("نوع اختيار يتطلب خيارين على الأقل مفصولين بـ ؛");
    if (checkExpr) {
      const expected = evalMathExpr(checkExpr);
      const givenVal = parseAnswerNum(ansRaw);
      if (isNaN(expected)) errs.push("معادلة التحقق غير صالحة: " + checkExpr);
      else if (isNaN(givenVal) || Math.abs(expected - givenVal) > 1e-6) {
        errs.push("عدم تطابق رياضي: الجواب (" + ansRaw + ") لا يطابق نتيجة المعادلة (" + Math.round(expected * 1e6) / 1e6 + ")");
      }
    }
    const dupKey = topic + "|" + ask;
    if (ask && existingAsks.has(dupKey)) errs.push("سؤال مكرر موجود مسبقاً");
    if (errs.length) rejected.push({ row: rowNum, ask: ask || "(بدون نص)", errs });
    else {
      existingAsks.add(dupKey);
      const steps = stepsRaw ? stepsRaw.split("|").map(s => s.trim()).filter(Boolean) : [];
      accepted.push({
        id: "imp-" + Date.now() + "-" + idx,
        topic, level, type, ask,
        a: type === "عدد" ? Number(ansRaw.replace(",", ".")) : ansRaw,
        choices, unit: unit || "", hint: hint || "", steps, check: checkExpr || "", shape: shape || "", fr: fr || ""
      });
    }
  });
  return { accepted, rejected };
}

function downloadBankFile() {
  const content = "/* البنك الرسمي للتمارين - تم تصديره من صفحة الإدارة */\nwindow.OFFICIAL_BANK = " + JSON.stringify(bank, null, 2) + ";\n";
  const blob = new Blob([content], { type: "application/javascript;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "bank.js";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

let adminTab = "import";
function pageAdmin() {
  if (!adminUnlocked) {
    const pinInp = h("input", { type: "password", inputmode: "numeric", placeholder: "أدخل الرمز السري", autocomplete: "off" });
    const msg = h("p", { class: "error" });
    const form = h("form", { class: "panel", onsubmit: e => {
      e.preventDefault();
      const val = westDigits(pinInp.value.trim());
      if (val === getPin()) { adminUnlocked = true; render(); }
      else { msg.textContent = "الرمز السري غير صحيح."; pinInp.value = ""; pinInp.focus(); }
    } },
      h("h1", {}, "وضع الإدارة"),
      h("p", { class: "muted" }, "هذه الصفحة مخصصة للمشرف لإدارة بنك التمارين واستيراد ملفات إكسل."),
      pinInp,
      h("button", { type: "submit", class: "primary" }, "دخول"),
      msg
    );
    later(() => pinInp.focus(), 50);
    return [form];
  }

  const tabs = h("div", { class: "admin-tabs" },
    [["import", "استيراد إكسل"], ["stats", "الإحصائيات"], ["reports", "كشوف التلاميذ"], ["browse", "البنك (" + bank.items.length + ")"], ["topics", "صفحات جديدة"], ["export", "النشر والإعدادات"]].map(([id, label]) =>
      h("button", { type: "button", class: adminTab === id ? "primary" : "", onclick: () => { adminTab = id; render(); } }, label)
    )
  );

  const body = [];
  if (adminTab === "import") {
    const ta = h("textarea", { rows: 6, class: "admin-ta", placeholder: "انسخ الصفوف من ملف إكسل (Ctrl+C) والصقها هنا مباشرة (Ctrl+V)..." });
    const fileInp = h("input", { type: "file", accept: ".csv,.tsv,.txt,.json", onchange: e => {
      const f = e.target.files[0]; if (!f) return;
      const reader = new FileReader();
      reader.onload = () => { ta.value = reader.result; };
      reader.readAsText(f, "utf-8");
    } });
    const report = h("div", { class: "admin-report" });
    let lastAccepted = [];

    const runCheck = () => {
      const txt = ta.value.trim();
      if (!txt) { report.replaceChildren(h("p", { class: "error" }, "الصق التمارين أو اختر ملفاً أولاً.")); return; }
      const rows = parseTableRows(txt);
      const { accepted, rejected } = validateImportedRows(rows);
      lastAccepted = accepted;
      const box = [
        h("p", {}, h("strong", { style: "color:var(--ok)" }, "مقبول: " + accepted.length), " · ", h("strong", { style: "color:var(--bad)" }, "مرفوض: " + rejected.length))
      ];
      if (accepted.length) {
        box.push(h("button", { type: "button", class: "primary", onclick: () => {
          bank.items.push(...lastAccepted);
          saveBank();
          ta.value = "";
          report.replaceChildren(h("p", { class: "ok-msg" }, "تمت إضافة " + lastAccepted.length + " تمريناً بنجاح! يمكنك تجربتها الآن أو تصدير ملف bank.js للنشر."));
          render();
        } }, "اعتماد وإضافة المقبول (" + accepted.length + ")"));
      }
      if (rejected.length) {
        box.push(h("div", { class: "rej-list" }, rejected.map(r =>
          h("p", { class: "rej-item" }, h("b", {}, "صف " + r.row + ": "), r.ask.slice(0, 50) + " — ", h("span", {}, r.errs.join("؛ ")))
        )));
      }
      report.replaceChildren(...box);
    };

    body.push(h("section", { class: "panel" },
      h("h2", {}, "استيراد التمارين والفحص الآلي"),
      h("p", { class: "muted" }, "يدعم اللصق المباشر من إكسل (11 عموداً + العمود 12 للترجمة الفرنسية اختيارياً) أو رفع ملف CSV. يتحقق التطبيق آلياً من «معادلة التحقق» ويكشف التكرار قبل القبول."),
      h("label", { class: "file-lbl" }, "اختر ملف CSV/TSV (اختياري): ", fileInp),
      ta,
      h("div", { class: "actions" }, h("button", { type: "button", class: "primary", onclick: runCheck }, "فحص التمارين آلياً")),
      report
    ));
  } else if (adminTab === "stats") {
    const genSkills = SKILLS.filter(s => !s.id.startsWith("bank-"));
    const catTitles = new Set(CATS.map(c => c.title));
    catTitles.add("مساحات الأشكال الهندسية");
    const extraTopics = [...new Set(bank.items.map(i => i.topic).filter(t => t && !catTitles.has(t)))];
    const allRows = [
      ...CATS.map(c => ({
        title: c.title,
        genCount: genSkills.filter(s => s.cat === c.id).length,
        items: bank.items.filter(i => i.topic === c.title || (c.id === "geom" && i.topic === "مساحات الأشكال الهندسية"))
      })),
      ...extraTopics.map(t => ({
        title: t,
        genCount: 0,
        items: bank.items.filter(i => i.topic === t)
      }))
    ];
    const lvlTotals = [0, 0, 0, 0, 0];
    let grandImported = 0, grandGen = 0;

    const trs = allRows.map(r => {
      const counts = [1, 2, 3, 4, 5].map((l, idx) => {
        const c = r.items.filter(i => Number(i.level) === l).length;
        lvlTotals[idx] += c;
        return c;
      });
      const sum = r.items.length;
      grandImported += sum;
      grandGen += r.genCount;
      const genText = r.genCount ? num(r.genCount) + " فنيات (∞)" : "—";
      return h("tr", {},
        h("td", {}, h("b", {}, tr(r.title))),
        h("td", { style: r.genCount ? "color:var(--accent);font-weight:700" : "color:var(--muted)" }, genText),
        ...counts.map(c => h("td", { style: c ? "font-weight:700" : "color:var(--muted)" }, num(c))),
        h("td", { style: sum ? "font-weight:700;color:var(--good)" : "color:var(--muted)" }, num(sum))
      );
    });

    trs.push(h("tr", { style: "border-top:2px solid var(--accent);background:var(--bg);font-weight:700" },
      h("td", {}, "المجموع الكلي"),
      h("td", {}, num(grandGen) + " فنية (∞)"),
      ...lvlTotals.map(c => h("td", {}, num(c))),
      h("td", { style: "color:var(--good)" }, num(grandImported))
    ));

    body.push(
      h("div", { class: "stats panel" },
        stat(num(CATS.length), "المحاور"),
        stat(num(grandGen) + " (∞)", "فنيات المولّد البرمجي"),
        stat(num(grandImported), "تمارين البنك المستوردة")
      ),
      h("section", { class: "panel" },
        h("h2", {}, "جدول إحصائيات المحتوى حسب المحور والمستوى"),
        h("p", { class: "muted small" }, "يعرض هذا الجدول عدد فنيات المولّد البرمجي المتجدد (∞) وعدد التمارين المستوردة في كل مستوى (من م1 سهل إلى م5 عالمي) لضمان توازن البنك."),
        h("div", { class: "scroll" },
          h("table", {},
            h("thead", {}, h("tr", {}, ["المحور", "المولّد البرمجي", "م1", "م2", "م3", "م4", "م5", "المستورد"].map(t => h("th", {}, t)))),
            h("tbody", {}, trs)
          )
        )
      )
    );
  } else if (adminTab === "reports") {
    const entries = Object.entries(db.profiles);
    if (!entries.length) {
      body.push(h("section", { class: "panel" }, h("h2", {}, "كشوف درجات التلاميذ"), h("p", { class: "muted" }, "لا توجد حسابات تلاميذ على هذا الجهاز بعد.")));
    } else {
      const box = h("div", { class: "stack" });
      const sel = h("select", { onchange: () => paintRep() }, entries.map(([id, sp]) =>
        h("option", { value: id, selected: id === db.current }, sp.name + " (" + num(sp.coins) + " " + COIN + ")")
      ));
      const paintRep = () => {
        const sp = db.profiles[sel.value];
        if (!sp) return;
        const t = sp.totals, pct = eastern() ? "٪" : "%";
        box.replaceChildren(
          h("div", { class: "stats panel" },
            stat(num(sp.coins), COIN),
            stat(num(t.right) + " / " + num(t.total), "إجابات صحيحة"),
            stat(t.total ? num(Math.round(t.right / t.total * 100)) + pct : "—", "الدقة")
          ),
          gradeReportView(sp)
        );
      };
      paintRep();
      body.push(h("section", { class: "panel" }, h("h2", {}, "اختر التلميذ لعرض كشف درجاته"), sel), box);
    }
  } else if (adminTab === "browse") {
    const topics = [...new Set(bank.items.map(i => i.topic))];
    const selTopic = h("select", { onchange: () => paintList() }, h("option", { value: "" }, "كل المحاور"), topics.map(t => h("option", { value: t }, t)));
    const selLvl = h("select", { onchange: () => paintList() }, h("option", { value: "" }, "كل المستويات"), [1, 2, 3, 4, 5].map(l => h("option", { value: l }, "المستوى " + l + " (" + LEVELS[l] + ")")));
    const listBox = h("div", { class: "bank-list" });
    const paintList = () => {
      const t = selTopic.value, l = selLvl.value;
      const items = bank.items.filter(it => (!t || it.topic === t) && (!l || String(it.level) === l));
      if (!items.length) { listBox.replaceChildren(h("p", { class: "muted" }, "لا توجد تمارين مطابقة.")); return; }
      listBox.replaceChildren(...items.slice(0, 100).map(it => {
        const card = h("div", { class: "bank-item" },
          h("div", { class: "bank-meta" }, h("span", { class: "badge" }, it.topic), " · مستوى " + it.level + " · " + it.type),
          h("p", {}, it.ask),
          h("p", { class: "muted" }, "الجواب: ", h("b", {}, String(it.a) + (it.unit ? " " + it.unit : ""))),
          h("div", { class: "actions" },
            h("button", { type: "button", onclick: () => {
              const newAsk = prompt("تعديل نص السؤال:", it.ask);
              if (newAsk !== null && newAsk.trim()) {
                it.ask = newAsk.trim();
                const newAns = prompt("تعديل الجواب الصحيح:", String(it.a));
                if (newAns !== null && newAns.trim()) it.a = it.type === "عدد" ? Number(newAns.replace(",", ".")) : newAns.trim();
                const newFr = prompt("الترجمة الفرنسية (اختياري):", it.fr || "");
                if (newFr !== null) it.fr = newFr.trim();
                saveBank(); paintList();
              }
            } }, "تعديل"),
            h("button", { type: "button", class: "danger", onclick: () => {
              if (confirm("حذف هذا التمرين؟")) {
                bank.items = bank.items.filter(x => x.id !== it.id);
                saveBank(); render();
              }
            } }, "حذف")
          )
        );
        return card;
      }));
    };
    paintList();
    body.push(h("section", { class: "panel" },
      h("h2", {}, "مراجعة وتعديل بنك التمارين"),
      h("div", { class: "filters" }, selTopic, selLvl),
      listBox
    ));
  } else if (adminTab === "topics") {
    const nameInp = h("input", { type: "text", placeholder: "اسم الصفحة الجديدة (مثلاً: التناسبية)" });
    const descInp = h("input", { type: "text", placeholder: "وصف مختصر للصفحة" });
    const markInp = h("input", { type: "text", placeholder: "رمز مختصر (مثلاً: %)", maxlength: 4 });
    const msg = h("p", { class: "ok-msg" });
    body.push(h("section", { class: "panel" },
      h("h2", {}, "إنشاء صفحة تمارين جديدة"),
      h("p", { class: "muted" }, "يمكنك إنشاء صفحة جديدة هنا، أو استيراد تمارين باسم محور جديد وستُنشأ الصفحة تلقائياً."),
      nameInp, descInp, markInp,
      h("button", { type: "button", class: "primary", onclick: () => {
        const title = nameInp.value.trim();
        if (!title) return;
        bank.topics = bank.topics || [];
        if (!bank.topics.some(t => t.title === title)) {
          bank.topics.push({ title, desc: descInp.value.trim() || "تمارين مضافة من الإدارة", mark: markInp.value.trim() || "★" });
          saveBank();
          msg.textContent = "تم إنشاء الصفحة «" + title + "» وستظهر في القائمة الرئيسية.";
          nameInp.value = ""; descInp.value = ""; markInp.value = "";
        }
      } }, "إنشاء الصفحة"),
      msg
    ));
    const customTopics = (bank.topics || []).filter(t => t && t.title);
    if (customTopics.length) {
      body.push(h("section", { class: "panel" },
        h("h2", {}, "الصفحات المضافة حالياً"),
        h("div", { class: "list" }, customTopics.map(t => {
          const cnt = bank.items.filter(i => i.topic === t.title).length;
          return h("div", { class: "row-link" },
            h("span", {}, h("b", {}, (t.mark ? t.mark + " " : "") + t.title), h("small", {}, num(cnt) + " تمرين")),
            h("button", { type: "button", class: "danger", onclick: () => {
              if (!confirm("حذف صفحة «" + t.title + "»؟" + (cnt ? " (سيُحذف معها " + cnt + " تمريناً)" : ""))) return;
              bank.topics = (bank.topics || []).filter(x => x.title !== t.title);
              bank.items = bank.items.filter(i => i.topic !== t.title);
              const cid = "custom-" + encodeURIComponent(t.title).replace(/%/g, "").slice(0, 24);
              const ci = CATS.findIndex(c => c.id === cid);
              if (ci !== -1) CATS.splice(ci, 1);
              saveBank(); render();
            } }, "حذف")
          );
        }))
      ));
    }
  } else {
    const newPin = h("input", { type: "password", inputmode: "numeric", placeholder: "رمز سري جديد (4 أرقام)" });
    const pinMsg = h("p", { class: "ok-msg" });
    body.push(h("section", { class: "panel" },
      h("h2", {}, "نشر التمارين على GitHub"),
      h("p", { class: "muted" }, "التعديلات الحالية محفوظة على جهازك فقط. ليراها جميع التلاميذ، صدّر ملف bank.js وارفعه إلى مستودعك في GitHub."),
      h("div", { class: "actions" },
        h("button", { type: "button", class: "primary", onclick: downloadBankFile }, "تصدير ملف bank.js للنشر"),
        h("button", { type: "button", onclick: () => {
          if (confirm("استعادة البنك الرسمي وإلغاء التعديلات المحلية على هذا الجهاز؟")) {
            localStorage.removeItem(BANK_KEY); bank = loadBank(); syncCustomTopics(); render();
          }
        } }, "استعادة البنك الرسمي")
      )
    ));
    const curRules = loadRules();
    const pgInp = h("input", { type: "number", min: "0", max: "50", value: String(curRules.postGoldRounds) });
    const capInp = h("input", { type: "number", min: "0", max: "10000", step: "50", value: String(curRules.levelCoinCap) });
    const rMsg = h("p", { class: "ok-msg" });
    body.push(h("section", { class: "panel" },
      h("h2", {}, "إعدادات المستوى المتقَن وسقف الأوقية"),
      h("p", { class: "muted small" }, "بعد نيل الميدالية الذهبية في مستوى معيّن (أقل من العالمي) أو بلوغ سقف الأوقية فيه، يُسمح بالمراجعة دون كسب أوقية جديدة لتشجيع الانتقال للمستوى الأعلى."),
      h("label", {}, "عدد الجولات بمكافأة بعد نيل الذهبية (الافتراضي 3):"), pgInp,
      h("label", {}, "سقف الأوقية الذهبية في المستوى الواحد (الافتراضي 400، و0 لإلغاء السقف):"), capInp,
      h("button", { type: "button", class: "primary", onclick: () => {
        const nextR = {
          postGoldRounds: Math.max(0, parseInt(westDigits(pgInp.value), 10) || 0),
          levelCoinCap: Math.max(0, parseInt(westDigits(capInp.value), 10) || 0)
        };
        saveRules(nextR);
        rMsg.textContent = "تم حفظ إعدادات الانتقال وسقف الأوقية بنجاح.";
      } }, "حفظ الإعدادات"),
      rMsg
    ));
    body.push(h("section", { class: "panel" },
      h("h2", {}, "تغيير الرمز السري"),
      newPin,
      h("div", { class: "actions" },
        h("button", { type: "button", class: "primary", onclick: () => {
          const v = westDigits(newPin.value.trim());
          if (v.length >= 4) { setPin(v); newPin.value = ""; pinMsg.textContent = "تم تحديث الرمز السري بنجاح."; }
        } }, "حفظ الرمز الجديد"),
        h("button", { type: "button", onclick: () => { adminUnlocked = false; go("#home"); } }, "قفل الإدارة")
      ),
      pinMsg
    ));
    const stuEntries = Object.entries(db.profiles);
    body.push(h("section", { class: "panel" },
      h("h2", {}, "كلمات مرور التلاميذ (عند النسيان)"),
      h("p", { class: "muted small" }, "إذا نسي تلميذ كلمة مروره على هذا الجهاز، يمكنك تعيين كلمة مرور جديدة له أو إلغاؤها من هنا دون إنترنت."),
      stuEntries.length ? h("div", { class: "list" }, stuEntries.map(([sid, sp]) =>
        h("div", { class: "row-link" },
          h("span", {}, h("b", {}, (sp.pass ? "🔒 " : "") + sp.name), h("small", {}, sp.pass ? "محمي بكلمة مرور" : "دون كلمة مرور")),
          h("div", { class: "actions" },
            h("button", { type: "button", onclick: () => {
              const np = prompt("أدخل كلمة مرور جديدة للتلميذ " + sp.name + " (4 أحرف/أرقام على الأقل، أو اتركها فارغة لإلغاء الحماية):");
              if (np === null) return;
              const clean = westDigits(np.trim());
              if (!clean) { sp.pass = ""; save(); render(); }
              else if (clean.length >= 4) { sp.pass = clean; save(); render(); }
              else alert("كلمة المرور قصيرة جداً (4 أحرف أو أرقام على الأقل).");
            } }, "تغيير / إلغاء")
          )
        )
      )) : h("p", { class: "muted" }, "لا توجد حسابات تلاميذ على هذا الجهاز بعد.")
    ));
  }

  return [h("h1", {}, "إعدادات الإدارة"), tabs, ...body];
}

/* ---------- التوجيه ---------- */
function render() {
  clearTimers(); hush();
  let hash = location.hash.slice(1) || "home";
  if (game && hash !== "play" && hash !== "result") { if (!game.result && game.n) { finishSilently(); } game = null; }
  if (!me() && hash !== "install" && hash !== "bye" && hash !== "admin") hash = "students";
  let page;
  document.getElementById("back").hidden = !me();
  document.getElementById("exit").hidden = !me();
  if (hash === "bye") page = pageBye();
  else if (hash === "students") page = pageStudents();
  else if (hash === "install") page = pageInstall();
  else if (hash === "admin") page = pageAdmin();
  else if (hash === "me") page = pageMe();
  else if (hash === "shop") page = pageShop();
  else if (hash === "classic") page = pageClassic();
  else if (hash === "logic") page = window.renderLogicHub ? window.renderLogicHub() : pageHome();
  else if (hash.startsWith("lg-")) page = window.renderLogicGame ? window.renderLogicGame(hash.slice(3)) : pageHome();
  else if (hash === "play" && game && !game.result) page = pagePlay();
  else if (hash === "result" && game && game.result) page = game.free ? pageFreeResult() : pageResult();
  else if (hash.startsWith("cat-") && CATS.some(c => "cat-" + c.id === hash)) page = pageCat(CATS.find(c => "cat-" + c.id === hash));
  else if (hash.startsWith("s-") && SKILLS.some(s => s.id === hash.slice(2))) page = pageSkill(byId(hash.slice(2)));
  else page = pageHome();
  const playing = hash === "play" && !!game && !game.result;
  document.body.classList.toggle("playing", playing);
  document.getElementById("end").hidden = !playing;
  main.classList.remove("tall");
  main.replaceChildren(...page.flat(Infinity).filter(Boolean));
  if (!storageOk) main.prepend(h("p", { class: "error" }, "المتصفح يمنع الحفظ: لن يبقى سجلك بعد إغلاق الصفحة."));
  who.textContent = me() ? me().name + " · " + num(me().coins) : "";
  nav.querySelectorAll("a").forEach(a => a.toggleAttribute("aria-current", a.hash === "#" + hash));
  window.scrollTo(0, 0);
}
// مغادرة الجولة من القائمة: نحفظ ما أُنجز دون عرض صفحة النتيجة
function finishSilently() {
  const g = game, p = db.profiles[g.pid]; if (!p) return;
  if (!g.free) {
    const st = statOf(p, g.skill.id);
    st.right += g.right; st.total += g.n;
  }
  const today = new Date().toLocaleDateString("en-CA"); if (!p.days.includes(today)) p.days.push(today);
  p.sessions.unshift({ t: Date.now(), s: g.skill.id, lv: g.level, n: g.n, right: g.right, avg: Math.round(g.secs / g.n * 10) / 10, medal: 0, coins: g.coins, timed: g.timed });
  p.sessions.length = Math.min(p.sessions.length, 100); save();
}
window.addEventListener("hashchange", render);
document.addEventListener("keydown", e => {
  if (!game || game.result || game.locked || e.ctrlKey || e.metaKey || e.altKey || game.q.choices) return;
  const k = e.key.replace(/[٠-٩]/, d => "٠١٢٣٤٥٦٧٨٩".indexOf(d));
  if (/^\d$/.test(k)) press(k);
  else if (k === "/" && game.q.frac) press("/");
  else if (k === "," || k === "." || k === "٫") press(",");
  else if (k === "Backspace") press("del");
  else if (k === "Enter" && !e.target.closest(".actions, .quiet, nav")) press("ok");
  else return;
  e.preventDefault();
});
if (document.querySelector('link[rel="manifest"]') && "serviceWorker" in navigator && location.protocol.startsWith("http")) navigator.serviceWorker.register("sw.js").catch(() => {});
window.__game = () => game;
window.__claps = () => claps;
window.__applause = applauseSamples;
window.__appApi = { h, me, save, tr, num, bar, topMedal, levelGroup, statOf, isLevelCapped, masteredMsg, applause, westDigits };
if (document.fonts) document.fonts.ready.then(() => { if (game && !game.result && game.fitMin) fit(game.fitMin); });
render();
})();
