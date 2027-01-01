/* Cricket: the rules, for score.html, game.html and watch.html (Eric 2027-01-01).
   A match is its settings plus a log of what happened; play() replays it into the scorecard.
   The same rules as CricketMatch.kt (which explains the log) and CricketMatch.swift, all tested against
   ScoreFrameAndroid/docs/cricket/vectors.json: change all three together. */
(function (root) {
  "use strict";
  const CREDITED = ["bowled", "caught", "lbw", "stumped", "hitwicket"], AUTO = ["in:", "bw:", "ok:"];
  const int = (v) => (/^-?\d+$/.test(v == null ? "" : v) ? parseInt(v, 10) : null);
  const isBall = (t) => /^(\d|wd|nb|lb|w:|b\d)/.test(t);
  const overs = (b) => (b % 6 === 0 ? String(b / 6) : Math.floor(b / 6) + "." + (b % 6));
  const usualMax = (n) => Math.floor((n + 4) / 5);

  function make(o) {
    return Object.assign({ v: 1, overs: 20, max: 4, players: 11, freeHit: true, home: [], away: [], log: [] }, o || {});
  }
  const side = (m, home) => (home ? m.home : m.away);
  const named = (m, home) => side(m, home).length > 0;
  const notOut = (b) => !b.how || b.how === "retired";
  const full = (i) => i.good >= 6;
  const balls = (i) => i.done * 6 + Math.min(i.good, 6);
  const extras = (i) => i.wd + i.nb + i.b + i.lb;
  const facing = (i) => (full(i) ? 1 - i.face : i.face);
  const at = (i, slot) => (i.on[slot] < 0 ? null : i.bats[i.on[slot]]);
  const cur = (i) => (i.bowler < 0 ? null : i.bowls[i.bowler]);

  function play(m) {
    const inn0 = (batHome, limit) => ({ batHome, limit, runs: 0, wk: 0, wd: 0, nb: 0, b: 0, lb: 0, done: 0, good: 0, bats: [], bowls: [], field: {},
      on: [-1, -1], face: 0, bowler: -1, lastBowler: -1, over: [], overRuns: 0, overBowlers: 0, free: false, askFace: false, closed: false, fow: [] });
    const inns = [inn0(true, m.overs)], list = [];
    let tossed = false, target = null, cut = false, waiting = false;
    const find = (home, id, n) => side(m, home).find((p) => p.i === id) || { i: !id || id === "?" ? "?" + n : id, n: "", m: "" };
    const finished = (i) => i.closed || i.wk >= m.players - 1 || balls(i) >= i.limit * 6 || (inns.length > 1 && target != null && i.runs >= target);
    const takeBall = (i, id) => {
      const p = find(!i.batHome, id, i.bowls.length + 1), k = id && id !== "?" ? i.bowls.findIndex((b) => b.p.i === p.i) : -1;
      if (k >= 0) i.bowler = k; else { i.bowls.push({ p, balls: 0, r: 0, w: 0, m: 0, wd: 0, nb: 0 }); i.bowler = i.bowls.length - 1; }
      i.overBowlers++;
    };
    const closeOver = (i) => {
      const c = cur(i); if (c && i.overRuns === 0 && i.good >= 6 && i.overBowlers === 1) c.m++;
      i.done++; i.good = 0; i.over = []; i.overRuns = 0; i.overBowlers = 0; i.lastBowler = i.bowler; i.face = 1 - i.face;
    };
    for (let k = 0; k < m.log.length; k++) {
      const t = m.log[k], i = inns[inns.length - 1];
      if (t.startsWith("first:")) { if (!tossed) { inns[0] = inn0(t === "first:home", m.overs); tossed = true; } continue; }
      if (t === "go") {
        if (inns.length === 1 && waiting) {
          if (target == null) target = i.runs + 1;
          let lim = i.limit;
          if (cut) { const g = m.log.slice(0, k).filter((x) => x.startsWith("tg:")).pop(), n = g && int(g.split(":")[2]); if (n != null) lim = n; }
          inns.push(inn0(!inns[0].batHome, lim)); waiting = false;
        }
        continue;
      }
      if (t.startsWith("tg:")) {
        const a = t.split(":"), r = int(a[1]), n = int(a[2]);
        if (r != null) { target = r; cut = true; }
        if (n != null && inns.length > 1) i.limit = n;
        continue;
      }
      if (waiting || finished(i)) continue;
      if (t.startsWith("in:")) {
        const slot = i.on[0] < 0 ? 0 : i.on[1] < 0 ? 1 : -1; if (slot < 0) continue;
        const id = t.slice(3), back = i.bats.findIndex((b) => b.p.i === id && b.how === "retired");
        if (back >= 0) { i.bats[back].how = ""; i.bats[back].out = ""; i.on[slot] = back; }
        else { i.bats.push({ p: find(i.batHome, id, i.bats.length + 1), r: 0, b: 0, f: 0, s: 0, out: "", how: "" }); i.on[slot] = i.bats.length - 1; }
        continue;
      }
      if (t.startsWith("bw:")) { if (i.good > 0 || i.over.length) closeOver(i); takeBall(i, t.slice(3)); continue; }
      if (t.startsWith("bx:")) { takeBall(i, t.slice(3)); continue; }
      if (t.startsWith("rn:")) {
        const a = t.split(":"), id = a.slice(2).join(":"), b = at(i, a[1] === "n" ? 1 - facing(i) : facing(i));
        if (b && id && !i.bats.some((x) => x.p.i === id)) b.p = find(i.batHome, id, 0);
        continue;
      }
      if (t.startsWith("rt:")) {
        const slot = t === "rt:n" ? 1 - facing(i) : facing(i), b = at(i, slot);
        if (b) { b.how = "retired"; b.out = "retired"; i.on[slot] = -1; }
        continue;
      }
      if (t.startsWith("ov:")) { const n = int(t.slice(3)); if (n != null) i.limit = n; if (finished(i) && inns.length === 1) waiting = true; continue; }
      if (t === "sw") { i.face = 1 - i.face; i.askFace = false; continue; }
      if (t === "ok" || t === "ok:") { i.askFace = false; continue; }
      if (t === "end") { i.closed = true; if (inns.length === 1) waiting = true; continue; }

      const st = at(i, i.face), ns = at(i, 1 - i.face), bw = cur(i), ov = i.done + "." + (Math.min(i.good, 5) + 1), before = i.runs;
      let outP = null, fielder = null;
      const charge = (n) => { if (bw) bw.r += n; i.overRuns += n; };
      const good = () => { if (bw) bw.balls++; i.good++; i.free = false; };
      const cross = (n) => { if (n % 2 === 1) i.face = 1 - i.face; };
      const bat = (n, rope) => { if (st) { st.r += n; st.b++; if (rope && n === 4) st.f++; if (rope && n === 6) st.s++; } };
      if (t.startsWith("wd")) {
        const n = int(t.slice(2)); if (n == null) continue;
        i.runs += 1 + n; i.wd += 1 + n; charge(1 + n); if (bw) bw.wd++; if (n !== 4) cross(n); i.over.push(n > 0 ? 1 + n + "wd" : "wd");
      } else if (t.startsWith("nb")) {
        const n = int(t.slice(2)); if (n == null) continue;
        i.runs += 1 + n; i.nb++; charge(1 + n); if (bw) bw.nb++; bat(n, true); cross(n); i.free = m.freeHit; i.over.push(n > 0 ? "nb+" + n : "nb");
      } else if (t.startsWith("lb") || t.startsWith("b")) {
        const leg = t.startsWith("lb"), n = int(t.slice(leg ? 2 : 1)); if (n == null) continue;
        i.runs += n; if (leg) i.lb += n; else i.b += n; if (st) st.b++; good(); cross(n); i.over.push(n + (leg ? "lb" : "b"));
      } else if (t.startsWith("w:")) {
        const a = t.split(":"), how = a[1] || "other", n = int(a[3]) || 0, fid = a[4] || "", x = a[5] || "", who = a[2] === "n" ? ns : st;
        if (x === "wd") { i.runs += 1 + n; i.wd += 1 + n; charge(1 + n); if (bw) bw.wd++; }
        else if (x === "nb") { i.runs += 1 + n; i.nb++; charge(1 + n); if (bw) bw.nb++; bat(n, false); i.free = m.freeHit; }
        else { i.runs += n; charge(n); bat(n, false); good(); }
        cross(n); i.wk++; if (CREDITED.includes(how) && bw) bw.w++;
        if (fid) { fielder = find(!i.batHome, fid, 0); const f = (i.field[fielder.i] = i.field[fielder.i] || { ct: 0, st: 0, ro: 0 }); if (how === "caught") f.ct++; else if (how === "stumped") f.st++; else if (how === "runout") f.ro++; }
        if (who) { who.how = how; who.out = outText(how, bw && bw.p, fielder); outP = who.p; i.on[at(i, 0) === who ? 0 : 1] = -1; }
        i.fow.push([i.wk, i.runs, balls(i), who ? who.p.m : ""]); if (how === "runout") i.askFace = true; i.over.push("W");
      } else {
        const run = t.endsWith("r"), n = int(run ? t.slice(0, -1) : t); if (n == null) continue;
        i.runs += n; charge(n); bat(n, !run); good(); cross(n); i.over.push(n === 0 ? "•" : String(n));
      }
      list.push({ i: k, inn: inns.length - 1, ov, tok: t, bat: st && st.p, bowl: bw && bw.p, out: outP, fielder, runs: i.runs - before, total: i.runs + "/" + i.wk });
      if (finished(i)) {
        const c = cur(i); if (i.good >= 6 && c && i.overRuns === 0 && i.overBowlers === 1) c.m++;
        i.askFace = false; if (inns.length === 1) waiting = true;
      }
    }
    const i = inns[inns.length - 1];
    const need = !tossed ? "TOSS" : waiting ? "BREAK" : finished(i) ? (inns.length === 1 ? "BREAK" : "DONE") : i.on[0] < 0 || i.on[1] < 0 ? "BATTER" : i.askFace ? "FACING" : i.bowler < 0 || full(i) ? "BOWLER" : "BALL";
    return { inns, inn: i, need, target, balls: list, cut, chase: inns.length > 1, toWin: target == null ? 0 : Math.max(0, target - i.runs), ballsLeft: Math.max(0, i.limit * 6 - balls(i)) };
  }

  function outText(how, bw, f) {
    const b = bw && bw.m ? " b " + bw.m : "", by = f && f.m;
    switch (how) {
      case "bowled": return b ? b.trim() : "bowled";
      case "caught": return by && bw && f.i === bw.i ? "c & b " + by : (by ? "c " + by : "caught") + b;
      case "lbw": return "lbw" + b;
      case "runout": return "run out" + (by ? " (" + by + ")" : "");
      case "stumped": return (by ? "st " + by : "stumped") + b;
      case "hitwicket": return "hit wicket" + b;
      default: return "out";
    }
  }

  const withLog = (m, log) => Object.assign({}, m, { log });
  const add = (m, ...t) => ready(withLog(m, m.log.concat(t)));
  function ready(m) {
    for (let n = 0; n < 6; n++) {
      const s = play(m), bat = s.inn.batHome;
      const a = s.need === "BATTER" ? (named(m, bat) ? null : "in:") : s.need === "FACING" ? (named(m, bat) ? null : "ok:") : s.need === "BOWLER" ? (named(m, !bat) ? null : "bw:") : null;
      if (!a) return m;
      m = withLog(m, m.log.concat(a));
    }
    return m;
  }
  const startChase = (m) => add(m, "go");
  const canUndo = (m) => m.log.some((t) => !AUTO.includes(t));
  function undo(m) {
    if (!canUndo(m)) return m;
    const l = m.log.slice(); while (l.length && AUTO.includes(l[l.length - 1])) l.pop();
    l.pop();
    return ready(withLog(m, l));
  }
  function fix(m, i, t) {
    if (i < 0 || i >= m.log.length) return m;
    const l = m.log.slice(), was = l[i]; l[i] = t;
    if (was.startsWith("w:") && !t.startsWith("w:")) {
      let k = i + 1; while (k < l.length && !(l[k].startsWith("in:") || isBall(l[k]) || l[k] === "go")) k++;
      if (k < l.length && l[k].startsWith("in:")) { l.splice(k, 1); if (["ok", "ok:", "sw"].includes(l[k]) && was.startsWith("w:runout")) l.splice(k, 1); }
    }
    return ready(withLog(m, l));
  }
  function bench(m, s) {
    s = s || play(m); const l = side(m, s.inn.batHome), used = {}; s.inn.bats.forEach((b) => (used[b.p.i] = b));
    return l.filter((p) => !used[p.i]).concat(l.filter((p) => used[p.i] && used[p.i].how === "retired"));
  }
  function attack(m, s) {
    s = s || play(m); const i = s.inn, lb = full(i) || !i.over.length ? i.bowls[full(i) ? i.bowler : i.lastBowler] : null, last = lb && lb.p.i, by = {};
    i.bowls.forEach((b) => (by[b.p.i] = b));
    const spent = (p) => (m.max > 0 && ((by[p.i] || {}).balls || 0) >= m.max * 6 ? 1 : 0);
    return side(m, !i.batHome).filter((p) => p.i !== last).map((p, n) => [p, by[p.i] || null, n])
      .sort((a, b) => spent(a[0]) - spent(b[0]) || (a[1] ? 0 : 1) - (b[1] ? 0 : 1) || a[2] - b[2]).map((x) => [x[0], x[1]]);
  }
  function result(m, homeName, awayName, s) {
    s = s || play(m); if (s.need !== "DONE" || s.target == null) return null;
    const i = s.inn, bat = i.batHome ? homeName : awayName, bowl = i.batHome ? awayName : homeName, n = (v, w) => v + " " + w + (v === 1 ? "" : "s");
    if (i.runs >= s.target) return [i.batHome ? "home" : "away", bat + " won by " + n(m.players - 1 - i.wk, "wicket")];
    if (i.runs === s.target - 1) return ["tie", "Match tied"];
    return [i.batHome ? "away" : "home", bowl + " won by " + n(s.target - 1 - i.runs, "run")];
  }
  const scoreText = (m, i) => (i.wk >= m.players - 1 ? String(i.runs) : i.runs + "/" + i.wk);
  const inningsOf = (m, home, s) => (s || play(m)).inns.find((i) => i.batHome === home) || null;
  const score = (m, home, s) => { const i = inningsOf(m, home, s); return i ? scoreText(m, i) : ""; };

  function card(m, homeName, awayName) {
    const s = play(m), res = result(m, homeName, awayName, s), o = { v: 1, overs: m.overs, players: m.players }, who = (p) => ({ i: p.i, n: p.n, m: p.m });
    if (s.target != null) o.target = s.target;
    if (s.cut) o.cut = true;
    if (res) { o.winner = res[0]; o.result = res[1]; }
    o.inns = s.inns.map((i) => {
      const x = { side: i.batHome ? "home" : "away", runs: i.runs, wk: i.wk, balls: balls(i), limit: i.limit, wd: i.wd, nb: i.nb, b: i.b, lb: i.lb };
      if (named(m, i.batHome)) {
        x.bats = i.bats.map((b) => Object.assign(who(b.p), { r: b.r, b: b.b, f: b.f, s: b.s, out: b.out }));
        x.dnb = side(m, i.batHome).filter((p) => !i.bats.some((b) => b.p.i === p.i)).map(who);
      }
      if (named(m, !i.batHome)) x.bowls = i.bowls.map((b) => Object.assign(who(b.p), { balls: b.balls, r: b.r, w: b.w, mdn: b.m, wd: b.wd, nb: b.nb }));
      x.fow = i.fow.map((f) => f.join(",")); return x;
    });
    return o;
  }

  const api = { make, play, add, ready, startChase, canUndo, undo, fix, bench, attack, result, score, scoreText, inningsOf, card, overs, usualMax, isBall, named, side, balls, extras, facing, at, cur, full, notOut };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.Cricket = api;
})(typeof window !== "undefined" ? window : globalThis);
