/* What cricket's scoring buttons do and what they ask, for score.html (Eric 2027-01-01). The same as CricketDesk.kt
   (which explains the buttons) and CricketDesk.swift, tested against ScoreFrameAndroid/docs/cricket/desk_vectors.json:
   change all three together. Needs cricket.js. */
(function (root) {
  "use strict";
  const C = typeof module !== "undefined" && module.exports ? require("./cricket.js") : root.Cricket;
  const HOW = [["bowled", "Bowled", "hit the stumps"], ["caught", "Caught", "in the air"], ["lbw", "LBW", "the leg blocked it"], ["runout", "Run out", "short of the line"], ["stumped", "Stumped", "by the keeper"], ["hitwicket", "Hit wicket", "knocked their own stumps"]];
  const label = (p) => (p ? [p.n, p.m].filter((x) => x && x.trim()).join(" ") : "") || "Batter";
  const s = (n, w) => n + " " + w + (n === 1 ? "" : "s");
  const row = (id, l, sub) => ({ id, label: l, sub: sub || "" });
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const logged = (m, log) => Object.assign({}, m, { log });

  function tap(m, step, id) {
    const st = C.play(m), inn = st.inn, batNamed = C.named(m, inn.batHome), bowlNamed = C.named(m, !inn.batHome);
    const batSide = inn.batHome ? "home" : "away", bowlSide = inn.batHome ? "away" : "home";
    const known = (p, ok) => (p && ok && !p.i.startsWith("?") ? p : null), sb = C.at(inn, inn.face), cb = C.cur(inn);
    const striker = known(sb && sb.p, batNamed), bowler = known(cb && cb.p, bowlNamed);
    const out = (match, stp, clips, undone) => ({ match, step: stp || "", clips: clips || [], undone: !!undone });
    const clip = (side, stat, player) => ({ side, stat, player });
    if (id === "undo") return out(C.undo(m), "", [], C.canUndo(m));
    if (id === "back") return out(m);
    if (id === "rain") return out(m, "rain");
    if (id.startsWith("p:")) return answer(id.slice(2));
    if (id === "bat:0" || id === "bat:1") return out(m, st.need === "BALL" && batNamed ? id : step);
    if (id === "bowl") return out(m, st.need === "BALL" && bowlNamed ? "bowl" : step);
    if (st.need !== "BALL") return out(m, step);
    if (["0", "1", "2", "3", "5"].includes(id)) return out(C.add(m, id));
    if (id === "4") return out(C.add(m, "4"), "", [clip(batSide, "FOUR", striker)]);
    if (id === "6") return out(C.add(m, "6"), "", [clip(batSide, "SIX", striker)]);
    if (id === "wd" || id === "nb") return out(C.add(m, id + "0"));
    if (id === "b" || id === "lb") return out(C.add(m, id + "1"));
    if (["+wd", "+nb", "+b", "+lb"].includes(id)) return out(m, "more:" + id.slice(1));
    if (id === "out") return !batNamed && !bowlNamed ? out(C.add(m, "w:other:s:0:"), "", [clip(bowlSide, "WKT", null)]) : out(m, "how");
    return out(m, step);

    function answer(a) {
      const fielder = (f) => C.side(m, !inn.batHome).find((p) => p.i === f) || null;
      const wicket = (how, who, runs, f) => {
        const by = fielder(f || ""), w = clip(bowlSide, "WKT", bowler);
        const clips = how === "runout" ? [clip(bowlSide, "RO", by)] : how === "caught" ? [w].concat(by && (!bowler || by.i !== bowler.i) ? [clip(bowlSide, "CT", by)] : []) : how === "stumped" ? [w].concat(by ? [clip(bowlSide, "ST", by)] : []) : [w];
        return out(C.add(m, "w:" + how + ":" + (who || "s") + ":" + (runs || "0") + ":" + (f || "")), "", clips);
      };
      const p = step.split(":"), int = (v) => (/^-?\d+$/.test(v) ? parseInt(v, 10) : null);
      switch (p[0]) {
        case "more": { const n = int(a); if (n == null) return out(m, step); return out(C.add(m, p[1] + n), "", p[1] === "nb" && (n === 4 || n === 6) ? [clip(batSide, n === 4 ? "FOUR" : "SIX", striker)] : []); }
        case "how": if (a === "caught" || a === "stumped") return bowlNamed ? out(m, "by:" + a) : wicket(a); if (a === "runout") return out(m, batNamed ? "ro" : "ror:s"); return wicket(a);
        case "by": return wicket(p[1], "s", "0", a);
        case "ro": return out(m, "ror:" + a);
        case "ror": return bowlNamed ? out(m, "rof:" + p[1] + ":" + a) : wicket("runout", p[1], a);
        case "rof": return wicket("runout", p[1], p[2], a);
        case "bat": { const w = +p[1] === C.facing(inn) ? "s" : "n"; return a === "face" ? out(C.add(m, "sw")) : a === "rt" ? out(C.add(m, "rt:" + w)) : a === "who" ? out(m, "who:" + w) : out(m, step); }
        case "who": return out(C.add(m, "rn:" + p[1] + ":" + a));
        case "bowl": return (m.log[m.log.length - 1] || "").startsWith("bw:") ? out(logged(m, m.log.slice(0, -1).concat("bw:" + a))) : out(C.add(m, "bx:" + a));
        case "rain": return a === "end" ? out(C.add(m, "end")) : out(m, a + ":" + (a === "tg" ? (st.target == null ? inn.runs + 1 : st.target) : inn.limit) + ":" + (st.chase ? inn.limit : m.overs));
        case "ov": { const n = +p[1]; if (["-1", "-5", "1", "5"].includes(a)) return out(m, "ov:" + clamp(n + parseInt(a, 10), Math.max(1, Math.floor((C.balls(inn) + 5) / 6)), 50)); return a === "ok" ? out(C.add(m, "ov:" + n)) : out(m, step); }
        case "tg": { const r = +p[1], o = +p[2];
          if (a === "ok") return out(C.ready(logged(m, m.log.concat("tg:" + r + ":" + o))));
          if (a.startsWith("o")) return out(m, "tg:" + r + ":" + clamp(o + parseInt(a.slice(1), 10), Math.max(1, st.chase ? Math.floor((C.balls(inn) + 5) / 6) : 1), 50));
          return out(m, "tg:" + clamp(r + (int(a) || 0), 1, 999) + ":" + o); }
        case "fix": { const i = +p[1], was = m.log[i]; if (was == null) return out(m); const o = was.split(":");
          return out(C.fix(m, i, a.startsWith("w:") ? "w:" + a.slice(2) + ":" + (o[2] == null ? "s" : o[2]) + ":" + (o[3] == null ? "0" : o[3]) + ":" : a)); }
      }
      switch (st.need) {
        case "TOSS": return out(C.add(m, "first:" + a));
        case "BATTER": return out(C.add(m, a === "end" ? "end" : "in:" + a));
        case "FACING": return out(C.add(m, (a === "0" || a === "1") && +a !== C.facing(inn) ? "sw" : "ok"));
        case "BOWLER": return out(C.add(m, "bw:" + a));
        case "BREAK": return a === "go" ? out(C.startChase(m)) : a === "tg" ? out(m, "tg:" + (st.target == null ? inn.runs + 1 : st.target) + ":" + inn.limit) : out(m, step);
        default: return out(m, step);
      }
    }
  }

  const chaseOvers = (m) => { const g = m.log.filter((t) => t.startsWith("tg:")).pop(), n = g && parseInt(g.split(":")[2], 10); return Number.isFinite(n) ? n : null; };
  const figures = (b, m) => !b ? "" : m.max > 0 && b.balls >= m.max * 6 ? C.overs(b.balls) + " overs, the limit, " + b.w + "-" + b.r : m.max > 0 ? C.overs(b.balls) + " of " + m.max + " overs, " + b.w + "-" + b.r : C.overs(b.balls) + " overs, " + b.w + "-" + b.r;

  function ask(m, step, homeName, awayName) {
    const st = C.play(m), inn = st.inn, p = step.split(":"), fs = C.side(m, !inn.batHome).map((x) => row(x.i, label(x)));
    const q = (title, sub, rows, two, back) => ({ title, sub: sub || "", rows, two: !!two, back: back == null ? "Back" : back });
    const bat = (k) => { const b = C.at(inn, k); return label(b && b.p); }, nums = (l) => l.map((x) => row(String(x), String(x)));
    const last = (m.log[m.log.length - 1] || "").startsWith("bw:"), cb = C.cur(inn);
    switch (p[0]) {
      case "how": return q("How was " + (C.named(m, inn.batHome) ? bat(inn.face) : "the batter") + " out?", inn.free ? "It's a free hit, so normally only a run out counts." : "",
        (inn.free ? HOW.filter((h) => h[0] === "runout").concat(HOW.filter((h) => h[0] !== "runout")) : HOW).map((h) => row(h[0], h[1], h[2])));
      case "by": { const b = cb && p[1] === "caught" && !cb.p.i.startsWith("?") ? cb.p : null;
        return q(p[1] === "stumped" ? "Who stumped them?" : "Who caught it?", "", [row("", "Skip")].concat(b ? [row(b.i, label(b), "the bowler")] : []).concat(fs.filter((r) => p[1] !== "caught" || !cb || r.id !== cb.p.i))); }
      case "ro": return q("Who was run out?", "", [row("s", bat(inn.face), "was facing"), row("n", bat(1 - inn.face), "at the other end")]);
      case "ror": return q("Runs they finished first", "", nums([0, 1, 2, 3]), true);
      case "rof": return q("Who ran them out?", "", [row("", "Skip")].concat(fs));
      case "more": return p[1] === "wd" ? q("A wide, and they also ran", "4 = it went all the way to the rope", nums([1, 2, 3, 4]), true) : p[1] === "nb" ? q("A no ball, and the batter hit", "", nums([1, 2, 3, 4, 6]), true)
        : p[1] === "b" ? q("How many byes?", "They ran and nobody touched it", nums([1, 2, 3, 4]), true) : q("How many leg byes?", "It came off the body, not the bat", nums([1, 2, 3, 4]), true);
      case "bat": { const k = +p[1], b = C.at(inn, k); if (!b) return null;
        return q(label(b.p), s(b.r, "run") + " from " + s(b.b, "ball"), (k !== C.facing(inn) ? [row("face", "Facing the next ball")] : [])
          .concat(C.bench(m, st).some((x) => !inn.bats.some((y) => y.p.i === x.i)) ? [row("who", "It's someone else", "keeps the runs")] : []).concat([row("rt", "Retiring", "not out, can come back")])); }
      case "who": return q("Who is it?", "", C.bench(m, st).filter((x) => !inn.bats.some((y) => y.p.i === x.i)).map((x) => row(x.i, label(x))));
      case "bowl": return q(last ? "Who's bowling this over?" : "Who finishes this over?", "", C.side(m, !inn.batHome).filter((x) => !cb || x.i !== cb.p.i).map((x) => row(x.i, label(x), figures(inn.bowls.find((b) => b.p.i === x.i), m))));
      case "rain": return q("Rain, or stopping early", "", (st.chase ? [] : [row("ov", "Change the overs", inn.limit + " now")]).concat(st.chase ? [row("tg", "Change the target", st.target == null ? "" : st.target + " now")] : []).concat([row("end", "End this innings now")]));
      case "ov": return q(s(+p[1], "over"), "For this innings and the chase", [row("-1", "−1"), row("1", "+1"), row("-5", "−5"), row("5", "+5"), row("ok", "Set it")], true);
      case "tg": return q(p[1] + " to win from " + s(+p[2], "over"), "Use the numbers the umpires give you", [row("-1", "−1 run"), row("1", "+1 run"), row("-10", "−10 runs"), row("10", "+10 runs"), row("o-1", "−1 over"), row("o1", "+1 over"), row("ok", "Set it")], true);
      case "fix": { const b = st.balls.find((x) => x.i === +p[1]); if (!b) return null;
        return b.tok.startsWith("w:") ? q(b.ov + ": " + words(b), "What was it really?", HOW.map((h) => row("w:" + h[0], h[1])).concat([row("0", "Not out, no run")]))
          : q(b.ov + ": " + words(b), "What was it really?", nums([0, 1, 2, 3, 4, 6]).concat([row("wd0", "Wide"), row("nb0", "No ball"), row("b1", "Bye"), row("lb1", "Leg bye")]), true); }
    }
    const batting = inn.batHome ? homeName : awayName, other = inn.batHome ? awayName : homeName, undo = C.canUndo(m) ? "Undo the last ball" : "";
    switch (st.need) {
      case "TOSS": return q("Who bats first?", "The team that won the toss decides.", [row("home", homeName), row("away", awayName)], false, "");
      case "BATTER": { const first = inn.bats.length < 2, bn = C.bench(m, st);
        return q(!inn.bats.length ? "Who faces first?" : first ? "Who's at the other end?" : "Who bats next?", first ? batting + " batting" : "",
          bn.map((b) => row(b.i, label(b), inn.bats.some((y) => y.p.i === b.i) ? "retired, coming back" : "")).concat([row("?", "Someone not listed")]).concat(!bn.length && inn.bats.length >= 2 ? [row("end", "Nobody left: all out")] : []), false, C.canUndo(m) ? (first ? "Undo" : undo) : ""); }
      case "FACING": return q("Who faces the next ball?", "", [0, 1].map((k) => row(String(k), bat(k))), false, undo);
      case "BOWLER": return q(inn.bowls.length ? "Who bowls next?" : "Who bowls first?", !inn.bowls.length ? other + " bowling" : C.named(m, inn.batHome) ? "Over " + (inn.done + 2) + ". " + bat(C.facing(inn)) + " is facing." : "Over " + (inn.done + 2),
        C.attack(m, st).map(([b, f]) => row(b.i, label(b), figures(f, m))).concat([row("?", "Someone not listed")]), false, inn.bowls.length ? undo : C.canUndo(m) ? "Undo" : "");
      case "BREAK": { const ch = st.cut ? chaseOvers(m) : null; return q(batting + " made " + C.scoreText(m, inn), other + " needs " + (st.target == null ? inn.runs + 1 : st.target) + " to win from " + s(ch == null ? inn.limit : ch, "over") + ".", [row("go", "Start the chase"), row("tg", "Change the target", "after rain")], false, undo); }
      case "DONE": return q((C.result(m, homeName, awayName, st) || [0, "Finished"])[1], C.scoreText(m, inn) + " after " + C.overs(C.balls(inn)) + " overs.", [row("endgame", "End game")], false, undo);
      default: return null;
    }
  }

  function words(b) {
    const t = b.tok, dg = t.replace(/r$/, "").replace(/\D/g, ""), n = dg ? parseInt(dg, 10) : 0; let what;
    if (t.startsWith("w:")) { const h = t.split(":")[1]; what = ({ runout: "run out", lbw: "LBW", other: "out", hitwicket: "hit wicket" }[h] || h) + (b.out && b.out.m ? ", " + b.out.m + " is out" : ""); }
    else if (t.startsWith("wd")) what = "wide" + (n > 0 ? " and " + n : ""); else if (t.startsWith("nb")) what = "no ball" + (n > 0 ? " and " + n : "");
    else if (t.startsWith("lb")) what = s(n, "leg bye"); else if (t.startsWith("b")) what = s(n, "bye");
    else what = n === 0 ? "no run" : n === 4 && !t.endsWith("r") ? "four" : n === 6 ? "six" : s(n, "run");
    const who = [b.bowl && b.bowl.m, b.bat && b.bat.m].filter((x) => x && x.trim());
    return who.length === 2 ? who[0] + " to " + who[1] + ", " + what : who.length === 1 ? who[0] + ", " + what : what[0].toUpperCase() + what.slice(1);
  }

  const api = { tap, ask, words, label };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.CricketDesk = api;
})(typeof window !== "undefined" ? window : globalThis);
