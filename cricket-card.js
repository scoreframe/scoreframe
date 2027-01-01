/* The cricket scorecard, for game.html and watch.html (Eric 2027-01-01). Reads what both apps save in
   sportSpecificStats.cricket (CricketMatch.card: a side's batters, bowlers, extras and wickets). */
(function (root) {
  "use strict";
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const n = (v) => Number(v) || 0;
  const overs = (b) => (b % 6 === 0 ? String(b / 6) : Math.floor(b / 6) + "." + (b % 6));
  const plural = (v, w) => v + " " + w + (v === 1 ? "" : "s");
  const of = (game) => { const c = game && game.sportSpecificStats && game.sportSpecificStats.cricket; return c && Array.isArray(c.inns) ? c : null; };
  const inns = (c, side) => c.inns.find((i) => i.side === side) || null;
  /** "118/3", or "156" when they were all out. */
  const score = (c, i) => (n(i.wk) >= (n(c.players) || 11) - 1 ? String(n(i.runs)) : n(i.runs) + "/" + n(i.wk));

  /** Each side's score line and the result: { home: {score, overs}, away, result, winner }. */
  function summary(game) {
    const c = of(game); if (!c) return null;
    const one = (s) => { const i = inns(c, s); return i ? { score: score(c, i), overs: overs(n(i.balls)) + " ov" } : { score: "–", overs: "did not bat" }; };
    return { home: one("home"), away: one("away"), result: c.result || "", winner: c.winner || "" };
  }

  const CSS = `
.ck{display:grid;gap:22px}.ck-inn{display:grid;gap:0;min-width:0}
.ck-h{display:flex;justify-content:space-between;gap:12px;align-items:baseline;color:#fff;border-radius:10px 10px 0 0;padding:10px 14px;font-weight:800;font-size:16px}
.ck-h small{font-weight:600;font-size:13px;opacity:.9}
.ck-w{overflow-x:auto}.ck table{width:100%;border-collapse:collapse;font-size:15px;font-variant-numeric:tabular-nums}
.ck th{font-size:12px;font-weight:700;color:var(--text-secondary);text-align:right;padding:9px 8px 6px;border-bottom:1px solid var(--bg-elevated)}
.ck td{text-align:right;padding:8px;border-bottom:1px solid var(--bg-elevated);color:var(--text-primary);vertical-align:top}
.ck th:first-child,.ck td:first-child{text-align:left;padding-left:4px;min-width:140px}
.ck td small{display:block;font-size:13px;color:var(--text-secondary);font-weight:400}
.ck td b{font-weight:800}.ck a{color:inherit;text-decoration:underline;text-decoration-color:var(--accent);text-underline-offset:3px}
.ck p{margin:10px 4px 0;font-size:14px;line-height:1.5;color:var(--text-secondary)}.ck p b{color:var(--text-primary)}
.ck-v td:first-child::before{content:none}`;
  function style() { if (document.getElementById("ck-css")) return; const s = document.createElement("style"); s.id = "ck-css"; s.textContent = CSS; document.head.appendChild(s); }

  /** The whole card. opts: home, away (names), homeColor, awayColor, name(player) → shown name, href(id) → link or "". "" when there are no names to show. */
  function html(game, opts) {
    const c = of(game); if (!c || !c.inns.some((i) => (i.bats || []).length || (i.bowls || []).length)) return "";
    style();
    const label = (p) => { const t = esc(opts.name ? opts.name(p) : p.m) || (p.n ? "#" + esc(p.n) : "Player"), h = opts.href && !String(p.i).startsWith("?") ? opts.href(p.i) : ""; return h ? `<a href="${h}">${t}</a>` : t; };
    const plain = (p) => esc(opts.name ? opts.name(p) : p.m) || (p.n ? "#" + esc(p.n) : "");
    // How somebody got out is written with names in it: show them the way the rest of the page does.
    const all = []; c.inns.forEach((i) => ["bats", "bowls", "dnb"].forEach((k) => (i[k] || []).forEach((p) => p.m && all.push(p))));
    const out = (t) => { let s = esc(t); all.slice().sort((a, b) => b.m.length - a.m.length).forEach((p) => { s = s.split(esc(p.m)).join(plain(p)); }); return s; };
    const row = (cells) => "<tr>" + cells.map((x) => "<td>" + x + "</td>").join("") + "</tr>";
    return '<div class="ck">' + c.inns.map((i, at) => {
      const home = i.side === "home", bats = i.bats || [], bowls = i.bowls || [], dnb = (i.dnb || []).filter((p) => p.m);
      const ex = [["w", i.wd], ["nb", i.nb], ["b", i.b], ["lb", i.lb]].filter((x) => n(x[1]) > 0), et = n(i.wd) + n(i.nb) + n(i.b) + n(i.lb);
      let h = `<section class="ck-inn"><div class="ck-h" style="background:${esc(home ? opts.homeColor : opts.awayColor)}"><span>${esc(home ? opts.home : opts.away)} ${score(c, i)}</span><small>${overs(n(i.balls))} of ${plural(n(i.limit), "over")}</small></div>`;
      if (bats.length) {
        h += '<div class="ck-w"><table><tr><th>Batting</th><th>R</th><th>B</th><th>4s</th><th>6s</th><th>SR</th></tr>' + bats.map((b) =>
          row([label(b) + "<small>" + (out(b.out) || "not out") + "</small>", "<b>" + n(b.r) + "</b>", n(b.b), n(b.f), n(b.s), n(b.b) ? Math.round((n(b.r) * 1000) / n(b.b)) / 10 : "–"])).join("") +
          row(["Extras<small>" + (ex.map((x) => x[0] + " " + x[1]).join(", ") || "none") + "</small>", "<b>" + et + "</b>", "", "", "", ""]) + "</table></div>";
        if (dnb.length) h += "<p><b>" + (!c.result && at === c.inns.length - 1 ? "Still to bat" : "Did not bat") + ":</b> " + dnb.map(plain).filter(Boolean).join(", ") + "</p>";
      } else h += "<p><b>Extras:</b> " + et + (ex.length ? " (" + ex.map((x) => x[0] + " " + x[1]).join(", ") + ")" : "") + "</p>";
      const fow = (i.fow || []).map((f) => String(f).split(",")).filter((f) => f.length >= 3);
      if (fow.length) h += "<p><b>Fall of wickets:</b> " + fow.map((f) => { const who = f.slice(3).join(","); return f[1] + "/" + f[0] + " (" + (who ? out(who) + ", " : "") + Math.floor(f[2] / 6) + "." + (f[2] % 6) + ")"; }).join(", ") + "</p>";
      if (bowls.length) h += '<div class="ck-w" style="margin-top:12px"><table><tr><th>Bowling</th><th>O</th><th>M</th><th>R</th><th>W</th><th>Econ</th></tr>' + bowls.map((b) =>
        row([label(b), overs(n(b.balls)), n(b.mdn), n(b.r), "<b>" + n(b.w) + "</b>", n(b.balls) ? ((n(b.r) * 6) / n(b.balls)).toFixed(1) : "–"])).join("") + "</table></div>";
      return h + "</section>";
    }).join("") + "</div>";
  }
  root.CricketCard = { of, summary, html, overs };
})(window);
