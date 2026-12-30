// Every follower gives a name (Eric 2026-12-29: "we probably need to require a name from people so
// that they can be identified ... they are following a children's team"). The name screen used by
// team.html and dashboard.html before a follow or an accept, and over the team page for a follower
// whose account has no name. The server's twin of missing/full is functions/lib/names.js.
//
// team.html runs inside both apps, so the screen over the team page reaches every app version.

const PLACEHOLDER = /^(user|someone|guest|follower|a follower|anonymous|unknown|staff|null|undefined|none|name|your name|display name|first last|first and last name)$/i;
export const clean = (s, max = 60) => String(s == null ? '' : s).replace(/[<>\u0000-\u001f​-‏‪-‮]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max).trim();

/** No name at all: blank, a stand-in, an email address, or the part of the address before the @. */
export function missing(name, email) {
    const n = clean(name);
    if (!n || PLACEHOLDER.test(n) || n.includes('@') || !/\p{L}/u.test(n)) return true;
    const prefix = String(email || '').split('@')[0].toLowerCase();
    return !!prefix && n.toLowerCase() === prefix;
}
/** A first and a last name (an initial is enough for either). */
export function full(name) {
    const n = clean(name);
    if (missing(n) || /https?:|www\./i.test(n)) return false;
    return n.split(' ').filter((w) => /\p{L}/u.test(w)).length >= 2;
}
/** The account's name: its own, else one from Google or Apple. */
export function nameOf(user) {
    if (!user) return '';
    return [user.displayName, ...((user.providerData || []).map((p) => p && p.displayName))].map((x) => clean(x)).find((n) => !missing(n, user.email)) || '';
}
export const NEED_FULL = 'Enter your first and last name.';

export async function call(app, data) {
    const { getFunctions, httpsCallable } = await import('https://www.gstatic.com/firebasejs/10.12.0/firebase-functions.js');
    return (await httpsCallable(getFunctions(app), 'nameSave')(data)).data || {};
}

const CSS = `
.sfn{position:fixed;inset:0;z-index:10000;display:flex;align-items:flex-end;justify-content:center;background:rgba(12,13,16,.62);font:15px/1.45 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
.sfn.solid{background:var(--bg-deepest,#F5F5F2)}
.sfn-card{box-sizing:border-box;width:100%;max-width:460px;max-height:100%;overflow:auto;padding:24px 20px calc(22px + env(safe-area-inset-bottom,0px));border-radius:24px 24px 0 0;background:var(--bg-deep,#fff);color:var(--text-primary,#1c1b1f);display:flex;flex-direction:column;gap:14px;text-align:left}
.sfn.page{position:static;min-height:0;background:none;padding:0}
@media (min-width:620px){.sfn{align-items:center;padding:20px}.sfn-card{border-radius:22px;padding:28px 26px 24px}}
.sfn-eb{font-size:12px;font-weight:800;letter-spacing:.09em;text-transform:uppercase;color:var(--accent,#8B5000)}
.sfn-card h2{margin:0;font-size:25px;line-height:1.15;font-weight:850;letter-spacing:-.01em;text-wrap:balance;color:inherit}
.sfn-card p{margin:0;color:var(--text-secondary,#49454f)}
.sfn-card label{display:flex;flex-direction:column;gap:6px;font-size:13.5px;font-weight:750}
.sfn-card input{box-sizing:border-box;width:100%;padding:12px 13px;border-radius:12px;border:1.5px solid var(--text-muted,#888);background:var(--bg-surface,#fff);color:var(--text-primary,#1c1b1f);font:16px/1.3 inherit;font-size:16px}
.sfn-card input:focus-visible,.sfn-card button:focus-visible{outline:3px solid var(--accent,#E47A1F);outline-offset:2px}
.sfn-card .sm{font-size:13px;margin-top:-4px}
.sfn-card .er{color:var(--error,#c62828);font-size:14px;font-weight:650}
.sfn-card button{font:inherit;cursor:pointer;border:0;border-radius:14px;padding:14px;font-weight:850;font-size:16px}
.sfn-ok{background:#FF9640;color:#1A1004}.sfn-ok:disabled{opacity:.65;cursor:default}
.sfn-card .sfn-no{background:none;color:var(--text-secondary,#49454f);font-weight:750;font-size:15px;padding:9px}
.sfn-card .sfn-no.red{color:var(--error,#c62828)}`;
function css() {
    if (document.getElementById('sfnCss')) return;
    const s = document.createElement('style'); s.id = 'sfnCss'; s.textContent = CSS; document.head.appendChild(s);
}

const WHY = "Most teams here are children's teams. To protect the players, every follower needs a name and a real connection to someone on the team.";
const WORDS = {
    // Asking to follow, or following an open team.
    follow: { title: 'Tell the coaches who you are', body: WHY },
    // Saying yes to an invitation: the team already knows who they asked, so only the name.
    accept: { title: 'Add your name to join', body: "Most teams here are children's teams, so every person on them needs a name the coaches can recognize." },
    // Already following with no name on the account.
    keep: { title: 'Add your name to keep following', body: "Your account has no name on it, so the coaches can't tell who you are. Most teams here are children's teams, so every follower needs a name and a real connection to someone on the team." },
    // Waiting for an answer with no name on the account.
    waiting: { title: 'Add your name to follow', body: "The coaches can't tell who's asking, because your account has no name on it. Most teams here are children's teams, so every follower needs a name and a real connection to someone on the team." },
};

/**
 * The screen. Resolves { name, about } once `save(name, about)` succeeds, { stopped: true } after
 * `stop()`, or null for Not now.
 * o: kind, team, button, askAbout, name, solid (nothing shows through), into (an element: on the
 *    page itself instead of over it), save, stop, stopLabel, stopAsk.
 */
export function ask(o) {
    css();
    const w = WORDS[o.kind] || WORDS.follow;
    return new Promise((done) => {
        const el = document.createElement('div');
        el.className = 'sfn' + (o.solid ? ' solid' : '') + (o.into ? ' page' : '');
        if (!o.into) { el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); }
        el.setAttribute('aria-labelledby', 'sfnT');
        el.innerHTML = `<form class="sfn-card" novalidate><div class="sfn-eb"></div><h2 id="sfnT"></h2><p class="why"></p>
<label>First and last name<input id="sfnName" type="text" autocomplete="name" autocapitalize="words" maxlength="60"></label>
${o.askAbout ? '<label>Who are you here for?<input id="sfnAbout" type="text" autocomplete="off" maxlength="120" placeholder="Example: Maya, #12. I\'m her grandparent"></label>' : ''}
<p class="sm">The team's coaches and managers will see this.</p><div class="er" role="alert" hidden></div>
<button class="sfn-ok" type="submit"></button><button class="sfn-no" type="button"></button></form>`;
        const q = (s) => el.querySelector(s);
        q('.sfn-eb').textContent = o.team || ''; q('h2').textContent = w.title; q('.why').textContent = w.body;
        const nm = q('#sfnName'), ab = q('#sfnAbout'), er = q('.er'), ok = q('.sfn-ok'), no = q('.sfn-no');
        nm.value = o.name || '';
        const label = o.button || 'Save'; ok.textContent = label;
        const canStop = typeof o.stop === 'function';
        no.textContent = canStop ? (o.stopLabel || 'Stop following this team') : 'Not now';
        no.classList.toggle('red', canStop);
        const was = document.body.style.overflow;
        const close = (r) => { if (!o.into) document.body.style.overflow = was; document.removeEventListener('keydown', esc); el.remove(); done(r); };
        const say = (t) => { er.textContent = t; er.hidden = !t; };
        const esc = (e) => { if (e.key === 'Escape' && !canStop && !ok.disabled) close(null); };
        let sure = false;
        no.onclick = async () => {
            if (!canStop) { close(null); return; }
            if (!sure) { sure = true; say(o.stopAsk || "You'd have to ask again to follow this team later."); no.textContent = 'Yes, stop following'; return; }
            ok.disabled = no.disabled = true; no.textContent = 'Stopping…';
            try { await o.stop(); close({ stopped: true }); }
            catch (_) { ok.disabled = no.disabled = false; no.textContent = 'Yes, stop following'; say("That didn't go through. Check your connection and try again."); }
        };
        q('form').onsubmit = async (e) => {
            e.preventDefault();
            const name = clean(nm.value), about = ab ? clean(ab.value, 120) : '';
            if (!full(name)) { say(NEED_FULL); nm.focus(); return; }
            if (ab && !about && document.activeElement === nm) { say(''); ab.focus(); return; }   // Enter after the name: on to the next box
            if (ab && about.length < 2) { say("Say who you're here for: a player, or how you know the team."); ab.focus(); return; }
            say(''); ok.disabled = no.disabled = true; ok.textContent = 'Saving…';
            try { await o.save(name, about); close({ name, about }); }
            catch (err) {
                ok.disabled = no.disabled = false; ok.textContent = label;
                say(err && /permission-denied|not-found|invalid-argument/.test(err.code || '') && err.message ? err.message : "That didn't save. Check your connection and try again.");
            }
        };
        (o.into || document.body).appendChild(el);
        if (!o.into) { document.body.style.overflow = 'hidden'; document.addEventListener('keydown', esc); }
        setTimeout(() => { try { (nm.value && ab ? ab : nm).focus({ preventScroll: true }); } catch (_) {} }, 60);
    });
}

/**
 * Before a follow or an accept: the person's name and who they're here for, asked only when the
 * account has no first and last name. Resolves { name, about }, or null for Not now.
 */
export async function ensure(app, user, o) {
    const have = nameOf(user);
    if (full(have)) return { name: have, about: '' };
    return ask({ ...o, name: have, save: async (name) => {
        await call(app, { action: 'save', name });
        try { await user.reload(); } catch (_) { /* the server has it */ }
    } });
}
