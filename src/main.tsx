
import React from 'react';
import { createRoot } from 'react-dom/client';
import { FileRouter } from './shim';
import { App, PortraitGate, SplashFan } from './App';
import './style.css';
import { unlockAudio } from './sound';
import { installDiag, diagReport, guardTap } from './diag';
for (const ev of ['pointerdown', 'touchend', 'keydown']) window.addEventListener(ev, () => unlockAudio(), { passive: true });

// the diagnostic overlay goes up before anything else, so an error thrown while the app is being built still shows
installDiag();

class Boundary extends React.Component<{ children: React.ReactNode }, { err: any }> {
    state = { err: null as any };
    static getDerivedStateFromError(err: any) { return { err }; }
    componentDidCatch(err: any) {
        diagReport('render: ' + String((err && err.message) || err) + ' | ' + String((err && err.stack) || '').split('\n').slice(0, 3).join(' < '));
    }
    render() {
        if (this.state.err) return <div dir="rtl" style={{ padding: 18, color: '#fff', font: '700 14px system-ui', textAlign: 'center' }}>حصل خطأ في العرض. دوس 🛠 تحت وشوف التفاصيل.</div>;
        return this.props.children;
    }
}


// the game is landscape only. Upright, the app is never drawn or turned: the rotate screen covers everything
// and any focused field is blurred, so no keyboard can open on a sideways page.
function OrientationHost({ children }: { children: React.ReactNode }) {
    React.useEffect(() => {
        const sync = () => {
            const w = window.innerWidth, h = window.innerHeight;
            const portrait = h > w;
            const de = document.documentElement;
            de.classList.toggle('kh-portrait', portrait);
            de.classList.toggle('kh-kb', !portrait && h < 250);
            if (portrait) {
                const el = document.activeElement as HTMLElement | null;
                if (el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) el.blur();
            }
        };
        sync();
        window.addEventListener('resize', sync);
        window.addEventListener('orientationchange', sync);
        if (window.visualViewport) window.visualViewport.addEventListener('resize', sync);
        return () => {
            window.removeEventListener('resize', sync);
            window.removeEventListener('orientationchange', sync);
            if (window.visualViewport) window.visualViewport.removeEventListener('resize', sync);
        };
    }, []);
    // a field that gets focus is scrolled into the part of the screen the keyboard leaves free
    React.useEffect(() => {
        const onFocus = (e: Event) => {
            const t = e.target as HTMLElement | null;
            if (!t || !/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
            setTimeout(() => {
                try { t.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch { t.scrollIntoView(); }
            }, 320);
        };
        document.addEventListener('focusin', onFocus);
        return () => document.removeEventListener('focusin', onFocus);
    }, []);
    return <div className="k-rot-host">{children}</div>;
}

function ScreenKick() {
    // the splash tap already asked for fullscreen; if the splash was skipped in this tab, the first tap in the game asks once
    React.useEffect(() => {
        let gone = false;
        try { gone = sessionStorage.getItem('kh-entered') === '1' } catch { /* ignore */ }
        if (!gone) return;
        const kick = () => {
            try {
                if (document.fullscreenElement) return;
                const el: any = document.documentElement;
                const req = el.requestFullscreen || el.webkitRequestFullscreen;
                if (req) { const p = req.call(el, { navigationUI: 'hide' }); if (p && p.catch) p.catch(() => { }); }
                const so: any = (screen as any).orientation;
                if (so && so.lock) { const q = so.lock('landscape'); if (q && q.catch) q.catch(() => { }); }
            } catch { /* refused: the rotated layout carries it */ }
        };
        window.addEventListener('pointerdown', kick, { capture: true, once: true });
        return () => window.removeEventListener('pointerdown', kick, true);
    }, []);
    return null;
}

// tap-to-enter splash: a browser only grants fullscreen from a real tap, so the request hangs off this screen
function EntryGate() {
    // never throw the splash over someone who is coming back to a game: it covered the home cards and ate the taps
    const [gone, setGone] = React.useState(() => { try { return sessionStorage.getItem('kh-entered') === '1' || !!(localStorage.getItem('kh-solo-v1') || localStorage.getItem('kh-online-v1')) } catch { return false } });
    React.useEffect(() => {
        const f = () => setGone(true);
        window.addEventListener('kh-entered', f);
        window.addEventListener('kh-ingame', f);
        // and it never sits over the table waiting for a tap: after a few seconds it is out of the way anyway
        const t = setTimeout(f, 6000);
        return () => { clearTimeout(t); window.removeEventListener('kh-entered', f); window.removeEventListener('kh-ingame', f); };
    }, []);
    if (gone) return null;
    const enter = (ev?: any) => {
        const px = ev && typeof ev.clientX === 'number' ? ev.clientX : null;
        const py = ev && typeof ev.clientY === 'number' ? ev.clientY : null;
        try {
            const el: any = document.documentElement;
            const req = el.requestFullscreen || el.webkitRequestFullscreen;
            if (req && !document.fullscreenElement) { const p = req.call(el, { navigationUI: 'hide' }); if (p && p.catch) p.catch(() => { }); }
            const so: any = (screen as any).orientation;
            if (so && so.lock) { const q = so.lock('landscape'); if (q && q.catch) q.catch(() => { }); }
        } catch { /* refused: the rotate screen takes over */ }
        try { sessionStorage.setItem('kh-entered', '1') } catch { /* ignore */ }
        // the splash leaves the way of this same gesture instead of vanishing from under it: a tap that removes
        // its own target never turns into a click, so the first tap on a tile used to do nothing at all
        const box = document.querySelector('.k-enter') as HTMLElement | null;
        if (box) { box.style.pointerEvents = 'none'; box.style.opacity = '0'; }
        setGone(true);
        if (px != null && py != null) {
            setTimeout(() => {
                try {
                    const under = document.elementFromPoint(px, py) as HTMLElement | null;
                    const btn = under && (under.closest('button') as HTMLElement | null);
                    if (btn) guardTap('splash->' + (btn.textContent || '').trim().slice(0, 12), () => btn.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window })));
                } catch (e) { diagReport('splash tap: ' + String(e)); }
            }, 70);
        }
    };
    return <div className="k-enter" dir="rtl" onPointerDown={e => enter(e)} role="button" tabIndex={0} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') enter() }} aria-label="ابدأ اللعب">
        <SplashFan />
        <svg className="k-enter-ic" viewBox="0 0 48 60" aria-hidden="true"><rect x="3" y="3" width="42" height="54" rx="7" fill="none" stroke="#e8c46a" strokeWidth="3.2" /><rect x="9" y="9" width="30" height="42" rx="4" fill="rgba(232,196,106,.14)" /><path d="M14 24h20M14 32h14M14 40h20" stroke="#e8c46a" strokeWidth="2.6" strokeLinecap="round" opacity=".8" /></svg>
        <b>كوهاندل</b>
        <i>الألماني بقى مصري</i>
        <u>دوس في أي حتة عشان تبدأ</u>
    </div>;
}


function ScaleBox({ children }: { children: React.ReactNode }) {
    const [z, setZ] = React.useState(1);
    const [ty, setTy] = React.useState(0);
    const [kb, setKb] = React.useState(false);
    React.useEffect(() => {
        // the box is fixed-size, so it has to follow the *visible* viewport: when the on-screen keyboard opens,
        // visualViewport shrinks and the box re-centres and re-fits inside what is left, keeping a field and its
        // button above the keyboard instead of behind it
        const fit = () => {
            const vv = window.visualViewport;
            const w = window.innerWidth;
            const h = vv ? vv.height : window.innerHeight;
            const top = vv ? vv.offsetTop : 0;
            const z2 = Math.min(w / 784, h / 358);
            setZ(Math.max(0.35, Math.min(2.6, Math.round(z2 * 1000) / 1000)));
            setTy(Math.round((top + h / 2) - window.innerHeight / 2));
            setKb(!!vv && window.innerHeight - h > 120);
        };
        fit();
        window.addEventListener('resize', fit);
        window.addEventListener('orientationchange', fit);
        if (window.visualViewport) { window.visualViewport.addEventListener('resize', fit); window.visualViewport.addEventListener('scroll', fit); }
        return () => {
            window.removeEventListener('resize', fit); window.removeEventListener('orientationchange', fit);
            if (window.visualViewport) { window.visualViewport.removeEventListener('resize', fit); window.visualViewport.removeEventListener('scroll', fit); }
        };
    }, []);
    // while the on-screen keyboard is up the box stays on, so the whole screen (field and its button) fits the strip above it.
    // the wrapper element itself is always there: swapping between a fragment and a div changes the tree under App,
    // which remounts the whole app and threw the player back to the home screen the moment the keyboard changed the height
    const on = !(z <= 1 && !kb);
    return <div className={on ? 'k-scalebox' : 'k-scalebox-flat'} style={{ ['--khz' as any]: z, ['--khty' as any]: ty + 'px' }}>{children}</div>;
}

window.addEventListener('error', e => { try { ((window as any).__khErr = (window as any).__khErr || []).push('err|' + String(e.message) + '|' + String((e.error && e.error.stack || '').split('\n').slice(0, 3).join(' <'))); } catch { /* ignore */ } });
window.addEventListener('unhandledrejection', e => { try { ((window as any).__khErr = (window as any).__khErr || []).push('rej|' + String((e as any).reason)); } catch { /* ignore */ } });
document.addEventListener('pointerdown', e => {
    const open = document.querySelector('details.k-log[open], details.k-rules[open]') as HTMLDetailsElement | null;
    if (open && !open.contains(e.target as Node)) open.open = false;
}, true);
createRoot(document.getElementById('root')!).render(<FileRouter><Boundary><OrientationHost><PortraitGate /><EntryGate /><ScreenKick /><ScaleBox><App /></ScaleBox></OrientationHost></Boundary></FileRouter>);

// self-update: a tab left open on an old build moves itself to the new build, but never mid-game
(() => {
    const mine = (window as any).__KH_V as string | undefined;
    if (!mine) return;
    let pending = '';
    let banner: HTMLDivElement | null = null;
    const busy = () => { try { return !!((window as any).__khBusy && (window as any).__khBusy()); } catch { return false; } };
    const hideBanner = () => { if (banner) { banner.remove(); banner = null; } };
    const showBanner = () => {
        if (banner) return;
        banner = document.createElement('div');
        banner.setAttribute('dir', 'rtl');
        banner.style.cssText = 'position:fixed;bottom:6px;left:8px;z-index:9999;background:#e8c46a;color:#1b1b1b;padding:4px 6px 4px 12px;border-radius:999px;font:700 12px system-ui;white-space:nowrap;box-shadow:0 4px 14px rgba(0,0,0,.4);display:flex;align-items:center;gap:8px';
        const msg = document.createElement('span');
        msg.textContent = 'فيه نسخة أحدث — هتتحدث لوحدها بعد اللعب';
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.textContent = 'حدّث دلوقتي';
        btn.style.cssText = 'border:0;border-radius:999px;padding:4px 10px;font:700 12px system-ui;background:#1b1b1b;color:#f5d98a;cursor:pointer';
        btn.addEventListener('click', () => go(true));
        banner.appendChild(msg);
        banner.appendChild(btn);
        document.body.appendChild(banner);
    };
    // never navigate on the first seconds of a load (a service worker taking control, a cold start) and never
    // while a game or a dialog is running: the player only ever moves on his own, or after the round is over
    let armed = false;
    setTimeout(() => { armed = true; }, 6000);
    const go = (force?: boolean) => {
        if (!pending) return;
        if (!force && (busy() || !armed || document.readyState !== 'complete')) { showBanner(); return; }
        hideBanner();
        const key = 'kh-upd-' + pending;
        try { if (sessionStorage.getItem(key)) return; sessionStorage.setItem(key, '1'); sessionStorage.setItem('kh-auto-upd', '1'); } catch { /* ignore */ }
        const u = new URL(location.href); u.searchParams.set('v', pending); location.replace(u.toString());
    };
    const check = () => {
        fetch('version.txt?t=' + Date.now(), { cache: 'no-store' }).then(r => r.text()).then(t => {
            t = (t || '').trim();
            if (!t || t === mine) { pending = ''; hideBanner(); return; }
            pending = t; go();
        }).catch(() => { /* offline */ });
    };
    check();
    setInterval(check, 45000);
    (window as any).__khUpd = { check, go, dbg: () => ({ mine, pending, busy: busy() }) };
    setInterval(go, 4000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
    window.addEventListener('focus', check);
    if ('serviceWorker' in navigator) {
        try { navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => { /* ignore */ }); } catch { /* ignore */ }
    }
})();
