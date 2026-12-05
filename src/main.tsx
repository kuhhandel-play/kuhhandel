
import React from 'react';
import { createRoot } from 'react-dom/client';
import { FileRouter } from './shim';
import { App, PortraitGate, SplashFan } from './App';
import './style.css';
import { unlockAudio } from './sound';
for (const ev of ['pointerdown', 'touchend', 'keydown']) window.addEventListener(ev, () => unlockAudio(), { passive: true });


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
    const [gone, setGone] = React.useState(() => { try { return sessionStorage.getItem('kh-entered') === '1' } catch { return false } });
    React.useEffect(() => {
        const f = () => setGone(true);
        window.addEventListener('kh-entered', f);
        return () => window.removeEventListener('kh-entered', f);
    }, []);
    if (gone) return null;
    const enter = () => {
        try {
            const el: any = document.documentElement;
            const req = el.requestFullscreen || el.webkitRequestFullscreen;
            if (req && !document.fullscreenElement) { const p = req.call(el, { navigationUI: 'hide' }); if (p && p.catch) p.catch(() => { }); }
            const so: any = (screen as any).orientation;
            if (so && so.lock) { const q = so.lock('landscape'); if (q && q.catch) q.catch(() => { }); }
        } catch { /* refused: the rotate screen takes over */ }
        try { sessionStorage.setItem('kh-entered', '1') } catch { /* ignore */ }
        setGone(true);
    };
    return <div className="k-enter" dir="rtl" onPointerDown={enter} role="button" tabIndex={0} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') enter() }} aria-label="ابدأ اللعب">
        <SplashFan />
        <svg className="k-enter-ic" viewBox="0 0 48 60" aria-hidden="true"><rect x="3" y="3" width="42" height="54" rx="7" fill="none" stroke="#e8c46a" strokeWidth="3.2" /><rect x="9" y="9" width="30" height="42" rx="4" fill="rgba(232,196,106,.14)" /><path d="M14 24h20M14 32h14M14 40h20" stroke="#e8c46a" strokeWidth="2.6" strokeLinecap="round" opacity=".8" /></svg>
        <b>كوهاندل</b>
        <i>الألماني بقى مصري</i>
        <u>دوس في أي حتة عشان تبدأ</u>
    </div>;
}


function ScaleBox({ children }: { children: React.ReactNode }) {
    const [z, setZ] = React.useState(1);
    React.useEffect(() => {
        const fit = () => {
            const w = window.innerWidth, h = window.innerHeight;
            const z2 = Math.min(w / 784, h / 358);
            setZ(Math.max(0.35, Math.min(2.6, Math.round(z2 * 1000) / 1000)));
        };
        fit();
        window.addEventListener('resize', fit);
        window.addEventListener('orientationchange', fit);
        if (window.visualViewport) window.visualViewport.addEventListener('resize', fit);
        return () => { window.removeEventListener('resize', fit); window.removeEventListener('orientationchange', fit); if (window.visualViewport) window.visualViewport.removeEventListener('resize', fit); };
    }, []);
    if (z <= 1) return <>{children}</>;
    return <div className="k-scalebox" style={{ ['--khz' as any]: z }}>{children}</div>;
}

createRoot(document.getElementById('root')!).render(<FileRouter><><OrientationHost><PortraitGate /><EntryGate /><ScreenKick /><ScaleBox><App /></ScaleBox></OrientationHost></></FileRouter>);

// stale-tab guard: a tab left open on an old build shows a banner when a newer build is live
(() => {
    const mine = (window as any).__KH_V as string | undefined;
    if (!mine) return;
    let shown = false;
    const check = () => {
        if (shown || document.hidden) return;
        fetch('version.txt?t=' + Date.now(), { cache: 'no-store' }).then(r => r.text()).then(t => {
            t = (t || '').trim();
            if (!t || t === mine || shown) return;
            shown = true;
            const d = document.createElement('div');
            d.setAttribute('dir', 'rtl');
            d.style.cssText = 'position:fixed;top:0;left:0;right:0;z-index:9999;background:#e8c46a;color:#1b1b1b;padding:10px 12px;display:flex;gap:10px;align-items:center;justify-content:center;font:700 14px system-ui,sans-serif;box-shadow:0 2px 10px rgba(0,0,0,.4)';
            d.innerHTML = '<span>فيه نسخة أحدث من اللعبة</span><button type="button" style="border:0;border-radius:8px;padding:6px 12px;font:700 14px system-ui;background:#06301f;color:#fff">حدّث دلوقتي</button>';
            d.querySelector('button')!.addEventListener('click', () => { const u = new URL(location.href); u.searchParams.set('v', t); location.replace(u.toString()); });
            document.body.appendChild(d);
        }).catch(() => { /* offline */ });
    };
    setInterval(check, 45000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
})();
