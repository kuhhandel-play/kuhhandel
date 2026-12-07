// a JS error must not look like a dead button on a phone: this bar prints the message and the first stack lines
// the moment anything throws, with a copy button, and clears itself after a while so it never sits over the game.

let panel: HTMLDivElement | null = null;
let bodyEl: HTMLDivElement | null = null;
let errs: string[] = [];
let hideTimer: any = null;

const V = () => String((window as any).__KH_V || '?');

function allText(): string {
    return 'البناء: ' + V() + '\nاللينك: ' + location.href + '\nالمقاس: ' + window.innerWidth + 'x' + window.innerHeight +
        '\n' + (errs.length ? 'أخطاء:\n' + errs.join('\n') : 'مفيش أخطاء.') + '\nUA: ' + navigator.userAgent;
}

function mount() {
    if (panel) { panel.style.display = 'block'; return; }
    panel = document.createElement('div');
    panel.className = 'k-diag';
    panel.setAttribute('dir', 'rtl');

    const head = document.createElement('div');
    head.className = 'k-diag-h';
    const t = document.createElement('b');
    t.textContent = 'فيه خطأ ' + V();
    const copy = document.createElement('button');
    copy.type = 'button';
    copy.textContent = 'انسخ الخطأ';
    copy.addEventListener('click', () => {
        const txt = allText();
        const done = (ok: boolean) => { copy.textContent = ok ? 'اتنسخ ✓' : 'مش عارف أنسخ'; setTimeout(() => { copy.textContent = 'انسخ الخطأ'; }, 1800); };
        try {
            if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(txt).then(() => done(true)).catch(() => done(fallbackCopy(txt))); return; }
        } catch { /* fall through */ }
        done(fallbackCopy(txt));
    });
    const close = document.createElement('button');
    close.type = 'button';
    close.textContent = '✕';
    close.addEventListener('click', () => { if (panel) panel.style.display = 'none'; });
    head.appendChild(t); head.appendChild(copy); head.appendChild(close);

    bodyEl = document.createElement('div');
    bodyEl.className = 'k-diag-b';
    panel.appendChild(head);
    panel.appendChild(bodyEl);
    document.body.appendChild(panel);
}

function fallbackCopy(txt: string): boolean {
    try {
        const ta = document.createElement('textarea');
        ta.value = txt;
        ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
        document.body.appendChild(ta);
        ta.select();
        const ok = document.execCommand('copy');
        ta.remove();
        return ok;
    } catch { return false; }
}

export function diagReport(s: string) {
    const one = s.replace(/\s+/g, ' ').slice(0, 400);
    errs.push(one);
    if (errs.length > 5) errs = errs.slice(-5);
    mount();
    if (bodyEl) bodyEl.textContent = allText();
    // it is a report, not part of the game: it leaves on its own
    if (hideTimer) clearTimeout(hideTimer);
    hideTimer = setTimeout(() => { if (panel) panel.style.display = 'none'; }, 20000);
}

export function installDiag() {
    if (!document.body) { document.addEventListener('DOMContentLoaded', () => installDiag()); return; }
    window.addEventListener('error', (e: any) => {
        const st = String((e && e.error && e.error.stack) || '').split('\n').slice(0, 3).join(' < ');
        diagReport('error: ' + String((e && e.message) || e) + (st ? ' | ' + st : ''));
    });
    window.addEventListener('unhandledrejection', (e: any) => {
        const r = e && e.reason;
        const st = String((r && r.stack) || '').split('\n').slice(0, 3).join(' < ');
        diagReport('rejection: ' + String((r && r.message) || r) + (st ? ' | ' + st : ''));
    });
}

// wrap one tap so a throw inside a handler is reported instead of looking like a dead button
export function guardTap(what: string, fn: () => void) {
    try { fn(); } catch (e: any) {
        diagReport('tap ' + what + ': ' + String((e && e.message) || e) + ' | ' + String((e && e.stack) || '').split('\n').slice(0, 3).join(' < '));
    }
}
