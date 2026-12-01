
import React from 'react';
import { createRoot } from 'react-dom/client';
import { FileRouter } from './shim';
import { App } from './App';
import './style.css';
import { unlockAudio } from './sound';
for (const ev of ['pointerdown', 'touchend', 'keydown']) window.addEventListener(ev, () => unlockAudio(), { passive: true });

createRoot(document.getElementById('root')!).render(<FileRouter><App /></FileRouter>);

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
