// しりとり最短：手札の言葉だけで、出発の言葉から目的の言葉までしりとりでつなぐ。make(seed, lv) が種から問題を作る。
(function (root) {
  "use strict";
  const W = typeof module !== "undefined" ? require("./words.js") : root.SH_WORDS;
  const GN = typeof module !== "undefined" ? require("./lib/gender-ng.js") : root.SH_GENDER_NG;
  // 性別に寄った言葉（lib/gender-ng.js）を含む札。make(seed, L, true) のときだけ選ばない（2026-11-07 からの日・とことん・練習）
  const NGI = new Set(); W.forEach((w, i) => { if (GN.hit(w[0]) || GN.hit(w[1])) NGI.add(i); });
  const OKI = W.map((w, i) => i).filter((i) => !NGI.has(i));
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function seedOf(str) { let h = 2166136261; for (const ch of str) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
  // 字のきまり：小さい字は大きい字に（ゃ→や）。のばす棒「ー」で終わるときは、その前の字
  const BIG = { ぁ: "あ", ぃ: "い", ぅ: "う", ぇ: "え", ぉ: "お", っ: "つ", ゃ: "や", ゅ: "ゆ", ょ: "よ", ゎ: "わ", ゕ: "か", ゖ: "け" };
  const big = (ch) => BIG[ch] || ch;
  const head = (r) => big(r[0]);
  const tail = (r) => { let i = r.length - 1; while (i > 0 && r[i] === "ー") i--; return big(r[i]); };
  // 問題の種類：つなぐ言葉の数（最短）と手札の枚数
  const LV = [
    { name: "ひと息", len: 2, hand: 6 },
    { name: "ふた息", len: 3, hand: 8 },
    { name: "ながい道", len: 4, hand: 10 },
  ];
  const HARD = { name: "上級", len: 5, hand: 12 };
  const byHead = {}; W.forEach((w, i) => { (byHead[head(w[1])] = byHead[head(w[1])] || []).push(i); });
  // 手札だけで、出発から目的まで最短何枚か。返り値 { d, ways }（つなげないと d=-1）
  function shortest(s, g, hand) {
    const goal = head(W[g][1]); let front = [{ last: tail(W[s][1]), used: [] }], d = 0, ways = 0;
    if (tail(W[s][1]) === goal) return { d: 0, ways: 1 };
    while (front.length && d < hand.length) {
      d++; const nf = [];
      for (const f of front) for (const h of hand) { if (f.used.includes(h) || head(W[h][1]) !== f.last) continue; const u = f.used.concat(h); if (tail(W[h][1]) === goal) ways++; else nf.push({ last: tail(W[h][1]), used: u }); }
      if (ways) return { d, ways };
      front = nf;
    }
    return { d: -1, ways: 0 };
  }
  // いまの字 last から、残りの札 avail で目的の字 goal まで最短何枚か（つなげないと -1）
  function rest(last, goal, avail) {
    if (last === goal) return 0;
    let front = [{ last, used: [] }];
    for (let d = 1; d <= avail.length; d++) { const nf = []; for (const f of front) for (const h of avail) { if (f.used.includes(h) || head(W[h][1]) !== f.last) continue; if (tail(W[h][1]) === goal) return d; nf.push({ last: tail(W[h][1]), used: f.used.concat(h) }); } if (!nf.length) return -1; front = nf; }
    return -1;
  }
  // ヒント：いまの字で始まり、目的にいちばん早く着ける札
  function best(last, g, avail) {
    let b = null, bd = 1e9; const goal = head(W[g][1]);
    for (const h of avail) { if (head(W[h][1]) !== last) continue; const r = rest(tail(W[h][1]), goal, avail.filter((x) => x !== h)); if (r >= 0 && r < bd) { bd = r; b = h; } }
    return b;
  }
  // 「いまの字で始まる札のうち、その札の終わりの字で始まる札がいちばん多いもの（出せば最短の枚数で着く札を先に出す）」だけで解けるか。last：同点の中で最後を選ぶ
  // （考えずに先の道が長い札を選ぶだけで解ける問題は、遊びにならない。2026-12-22 に数えた：ひと息93%・ふた息86%・ながい道79%・上級74%が解けた。まよう札の字が道の字からしか始まらないため、道の札だけが「先につながる」目印になっていた）
  function greedySolves(s, g, hand, len, last) {
    const goal = head(W[g][1]); let cur = tail(W[s][1]); const used = [];
    for (let step = 0; step <= len; step++) {
      if (cur === goal) return step === len;
      const c = hand.filter((h) => !used.includes(h) && head(W[h][1]) === cur);
      if (!c.length) return false;
      let pickH = c.find((h) => tail(W[h][1]) === goal);
      if (pickH == null) { let bs = -1; for (const h of c) { const sc = hand.filter((x) => x !== h && !used.includes(x) && head(W[x][1]) === tail(W[h][1])).length; if (sc > bs || (last && sc === bs)) { bs = sc; pickH = h; } } }
      used.push(pickH); cur = tail(W[pickH][1]);
    }
    return false;
  }
  // ng が true のときは性別に寄った言葉（NGI）を出発・目的・札のどれにも選ばない。false のときは前と1字も変わらない（過去の日の問題を変えない）
  function make(seed, L, ng, an) {
    const R = rng(seed), pick = (a) => a[Math.floor(R() * a.length)], ok1 = (i) => !ng || !NGI.has(i);
    for (let t = 0; t < 3000; t++) {
      // 1. 正しい道を作る：出発 → 札1 → … → 札len → 目的。字は重ねない（近道ができないように）
      const s = ng ? OKI[Math.floor(R() * OKI.length)] : Math.floor(R() * W.length), chain = [], letters = [tail(W[s][1])];
      let ok = true;
      for (let k = 0; k < L.len; k++) {
        const c = (byHead[letters[letters.length - 1]] || []).filter((i) => i !== s && !chain.includes(i) && !letters.includes(tail(W[i][1])) && ok1(i));
        if (!c.length) { ok = false; break; }
        const w = pick(c); chain.push(w); letters.push(tail(W[w][1]));
      }
      if (!ok) continue;
      const gs = (byHead[letters[letters.length - 1]] || []).filter((i) => i !== s && !chain.includes(i) && ok1(i));
      if (!gs.length) continue;
      const g = pick(gs);
      // 2. まよう札：道の途中の字で始まる（選びたくなる）が、近道にならない札
      const hand = chain.slice(), tries = L.hand * 30;
      for (let k = 0; k < tries && hand.length < L.hand; k++) {
        const from = pick(letters.slice(0, -1)), c0 = byHead[from] || [], c1 = ng ? c0.filter(ok1) : c0, back = an && R() < 0.6 ? c1.filter((x) => letters.includes(tail(W[x][1]))) : [], c = back.length ? back : c1, w = pick(c); // an：道の字に戻る札を多めに（道の札だけが「先につながる」にならないように）
        if (w == null || w === s || w === g || hand.includes(w) || tail(W[w][1]) === head(W[g][1])) continue;
        if (hand.some((h) => W[h][1] === W[w][1])) continue;
        const r = shortest(s, g, hand.concat(w));
        if (r.d === L.len) hand.push(w);
      }
      if (hand.length < L.hand) continue;
      const r = shortest(s, g, hand);
      if (r.d !== L.len) continue;
      if (an && (greedySolves(s, g, hand, L.len, false) || greedySolves(s, g, hand, L.len, true))) continue; // an：欲ばるだけで解ける問題は作り直す
      // 札の並びは種で混ぜる（正しい道の順にしない）
      for (let i = hand.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [hand[i], hand[j]] = [hand[j], hand[i]]; }
      if (chain.every((h, k) => hand[k] === h)) hand.push(hand.shift()); // 先頭から答えの順に並んだら1枚ずらす
      return { s, g, hand, d: L.len, ways: r.ways, chain, lv: L.name };
    }
    return null;
  }
  const B = { rng, seedOf, LV, HARD, W, head, tail, big, shortest, rest, best, greedySolves, make, NGI, GN, ANTI_FROM: "2026-12-25" };
  if (typeof module !== "undefined") module.exports = B; else root.SHR = B;
})(this);
