
import React from 'react';
import { createRoot } from 'react-dom/client';
import { FileRouter } from './shim';
import { App } from './App';
import './style.css';
import { unlockAudio } from './sound';
for (const ev of ['pointerdown', 'touchend', 'keydown']) window.addEventListener(ev, () => unlockAudio(), { passive: true });

createRoot(document.getElementById('root')!).render(<FileRouter><App /></FileRouter>);
