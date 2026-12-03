
import React from 'react';
import { createRoot } from 'react-dom/client';
import { FileRouter } from './shim';
import { App, RotateGate, SplashFan } from './App';
import './style.css';
import { unlockAudio } from './sound';
for (const ev of ['pointerdown', 'touchend', 'keydown']) window.addEventListener(ev, () => unlockAudio(), { passive: true });


// tap-to-enter splash: a browser only grants fullscreen from a real tap, so the request hangs off this screen
function EntryGate() {
    const [gone, setGone] = React.useState(() => { try { return sessionStorage.getItem('kh-entered') === '1' } catch { return false } });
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

createRoot(document.getElementById('root')!).render(<FileRouter><><EntryGate /><RotateGate /><App /></></FileRouter>);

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
