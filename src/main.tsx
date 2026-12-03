
import React from 'react';
import { createRoot } from 'react-dom/client';
import { FileRouter } from './shim';
import { App, RotateGate, SplashFan } from './App';
import './style.css';
import { unlockAudio } from './sound';
for (const ev of ['pointerdown', 'touchend', 'keydown']) window.addEventListener(ev, () => unlockAudio(), { passive: true });


// "سكرو": the game is always landscape. If the phone is held upright and the browser will not go fullscreen-landscape,
// the app itself is rendered at the swapped size and turned 90 degrees, so it is landscape and playable either way.
function OrientationHost({ children }: { children: React.ReactNode }) {
    const [rot, setRot] = React.useState(false);
    React.useEffect(() => {
        const canRotate = typeof CSS !== 'undefined' && !!(CSS as any).supports && (CSS as any).supports('transform', 'rotate(90deg)');
        const lockLandscape = () => { try { const so: any = (screen as any).orientation; if (document.fullscreenElement && so && so.lock) { const q = so.lock('landscape'); if (q && q.catch) q.catch(() => { }); } } catch { /* refused */ } };
        const sync = () => {
            const w = window.innerWidth, h = window.innerHeight;
            let fsLand = false;
            try { fsLand = !!document.fullscreenElement && String(((screen as any).orientation || {}).type || '').indexOf('landscape') === 0; } catch { /* ignore */ }
            const want = canRotate && h > w && !fsLand;
            const de = document.documentElement;
            de.style.setProperty('--kh-w', (want ? h : w) + 'px');
            de.style.setProperty('--kh-h', (want ? w : h) + 'px');
            de.classList.toggle('kh-rot', want);
            setRot(want);
        };
        sync();
        lockLandscape();
        window.addEventListener('resize', sync);
        window.addEventListener('orientationchange', sync);
        document.addEventListener('fullscreenchange', sync);
        const so: any = (screen as any).orientation;
        if (so && so.addEventListener) so.addEventListener('change', sync);
        return () => {
            window.removeEventListener('resize', sync);
            window.removeEventListener('orientationchange', sync);
            document.removeEventListener('fullscreenchange', sync);
            if (so && so.removeEventListener) so.removeEventListener('change', sync);
        };
    }, []);
    return <div className={rot ? 'k-rot90' : 'k-rot-host'}>{children}</div>;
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

createRoot(document.getElementById('root')!).render(<FileRouter><><OrientationHost><EntryGate /><ScreenKick /><App /></OrientationHost></></FileRouter>);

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
