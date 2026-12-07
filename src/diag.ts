// build-stamped diagnostic overlay. a device-only "the button does nothing" cannot be guessed at from a desktop,
// so this build says it on the screen: any JS error shows up in a red bar the moment it happens, and the panel
// reports what element actually sits on top of each home tile (a stale overlay is the classic silent killer).

type Line = { k: string; v: string };

let panel: HTMLDivElement | null = null;
let bodyEl: HTMLDivElement | null = null;
let toggle: HTMLButtonElement | null = null;
let errs: string[] = [];
let probe: Line[] = [];

const V = () => String((window as any).__KH_V || '?');

function allText(): string {
    const head = 'البناء: ' + V() + '\n' + 'اللينك: ' + location.href + '\n' + 'المقاس: ' + window.innerWidth + 'x' + window.innerHeight + '\n';
    const e = errs.length ? 'أخطاء:\n' + errs.join('\n') : 'مفيش أخطاء JS.';
    const p = probe.length ? '\nفوق الزراير:\n' + probe.map(l => l.k + ' = ' + l.v).join('\n') : '';
    return head + e + p + '\nUA: ' + navigator.userAgent;
}

function render() {
    if (!bodyEl) return;
    bodyEl.textContent = allText();
}

function mount(open: boolean) {
    if (panel) { if (open) panel.style.display = 'block'; return; }
    panel = document.createElement('div');
    panel.className = 'k-diag';
    panel.setAttribute('dir', 'rtl');
    panel.style.display = open ? 'block' : 'none';

    const head = document.createElement('div');
    head.className = 'k-diag-h';
    const t = document.createElement('b');
    t.textContent = 'تشخيص ' + V();
    const copy = document.createElement('button');
    copy.type = 'button';
    copy.textContent = 'انسخ';
    copy.addEventListener('click', () => {
        const txt = allText();
        try {
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(txt).then(() => { copy.textContent = 'اتنسخ ✓'; setTimeout(() => { copy.textContent = 'انسخ'; }, 1500); }).catch(() => { fallbackCopy(txt, copy); });
                return;
            }
        } catch { /* fall through */ }
        fallbackCopy(txt, copy);
    });
    const close = document.createElement('button');
    close.type = 'button';
    close.textContent = '✕';
    close.addEventListener('click', () => { if (panel) panel.style.display = 'none'; });
    head.appendChild(t);
    head.appendChild(copy);
    head.appendChild(close);

    bodyEl = document.createElement('div');
    bodyEl.className = 'k-diag-b';
    panel.appendChild(head);
    panel.appendChild(bodyEl);
    document.body.appendChild(panel);
    render();
}

function fallbackCopy(txt: string, btn: HTMLButtonElement) {
    try {
        const ta = document.createElement('textarea');
        ta.value = txt;
        ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
        document.body.appendChild(ta);
        ta.select();
        const ok = document.execCommand('copy');
        ta.remove();
        btn.textContent = ok ? 'اتنسخ ✓' : 'مش عارف أنسخ';
        setTimeout(() => { btn.textContent = 'انسخ'; }, 1800);
    } catch {
        btn.textContent = 'مش عارف أنسخ';
    }
}

function addToggle() {
    if (toggle) return;
    toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'k-diag-t';
    toggle.textContent = '🛠';
    toggle.setAttribute('aria-label', 'تشخيص');
    toggle.addEventListener('click', () => { mount(true); probeTiles(); });
    document.body.appendChild(toggle);
}

export function diagReport(s: string) {
    const one = s.replace(/\s+/g, ' ').slice(0, 400);
    errs.push(one);
    if (errs.length > 6) errs = errs.slice(-6);
    mount(true);
    render();
}

// what is really under the middle of each tile: if it is not the tile itself, that element is eating the taps
export function probeTiles() {
    try {
        const tiles = Array.from(document.querySelectorAll('.k-tile')) as HTMLElement[];
        probe = tiles.map((el, i) => {
            const r = el.getBoundingClientRect();
            const x = Math.round(r.left + r.width / 2);
            const y = Math.round(r.top + r.height / 2);
            const name = (el.querySelector('b') || el).textContent || ('#' + i);
            const stack = (document.elementsFromPoint(x, y) || []).slice(0, 4);
            const top = stack[0];
            const desc = top ? describe(top) : 'بره الشاشة';
            const covered = !top || (top !== el && !el.contains(top));
            const extra = stack.slice(1).map(describe).join(' > ');
            return { k: name.trim(), v: (covered ? 'متغطي بـ ' : 'سليم: ') + desc + (extra ? ' [' + extra + ']' : '') + ' @' + x + ',' + y };
        });
        mount(false);
        render();
    } catch (e) {
        diagReport('probe: ' + String(e));
    }
}

function describe(el: Element): string {
    const h = el as HTMLElement;
    const cls = (h.className && typeof h.className === 'string') ? '.' + h.className.trim().split(/\s+/).slice(0, 3).join('.') : '';
    const id = h.id ? '#' + h.id : '';
    return h.tagName + id + cls;
}

export function installDiag() {
    if (!document.body) { document.addEventListener('DOMContentLoaded', () => installDiag()); return; }
    addToggle();
    window.addEventListener('error', (e: any) => {
        const st = String((e && e.error && e.error.stack) || '').split('\n').slice(0, 3).join(' < ');
        diagReport('error: ' + String((e && e.message) || e) + (st ? ' | ' + st : ''));
    });
    window.addEventListener('unhandledrejection', (e: any) => {
        const r = e && e.reason;
        const st = String((r && r.stack) || '').split('\n').slice(0, 3).join(' < ');
        diagReport('rejection: ' + String((r && r.message) || r) + (st ? ' | ' + st : ''));
    });
    // the home tiles only exist once the home is on screen
    let n = 0;
    const tick = () => {
        n++;
        if (document.querySelector('.k-tile')) { probeTiles(); return; }
        if (n < 40) setTimeout(tick, 250);
    };
    setTimeout(tick, 400);
    window.addEventListener('resize', () => { if (document.querySelector('.k-tile')) probeTiles(); });
    // the splash covers the tiles by design; probe again once it is out of the way, that is the reading that matters
    window.addEventListener('kh-entered', () => setTimeout(probeTiles, 120));
    window.addEventListener('kh-ingame', () => setTimeout(probeTiles, 120));
    setTimeout(() => { if (document.querySelector('.k-tile')) probeTiles(); }, 7200);
}

// wrap one tap so a throw inside a handler is reported instead of looking like a dead button
export function guardTap(what: string, fn: () => void) {
    try { fn(); } catch (e: any) {
        diagReport('tap ' + what + ': ' + String((e && e.message) || e) + ' | ' + String((e && e.stack) || '').split('\n').slice(0, 3).join(' < '));
    }
}
