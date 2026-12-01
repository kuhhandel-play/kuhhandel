import clip_rooster from './animals/rooster.mp3';
import clip_goose from './animals/goose.mp3';
import clip_cat from './animals/cat.mp3';
import clip_dog from './animals/dog.mp3';
import clip_sheep from './animals/sheep.mp3';
import clip_goat from './animals/goat.mp3';
import clip_donkey from './animals/donkey.mp3';
import clip_lion from './animals/lion.mp3';
import clip_cow from './animals/cow.mp3';
import clip_horse from './animals/horse.mp3';
let ctx: AudioContext | null = null;
let muted = false;
try { if (localStorage.getItem('k-mute') === '0') muted = true; } catch { /* ignore */ }
export const isMuted = () => muted;
export function setMuted(m: boolean) { muted = m; try { localStorage.setItem('k-mute', m ? '0' : '1'); } catch { /* ignore */ } }

function ac(): AudioContext | null {
    try {
        if (!ctx) { const C = (window as any).AudioContext || (window as any).webkitAudioContext; if (!C) return null; ctx = new C(); }
        if (ctx && ctx.state === 'suspended') void ctx.resume();
        return ctx;
    } catch { return null; }
}
function tone(c: AudioContext, t0: number, f: number, dur: number, type: OscillatorType = 'sine', vol = 0.15, f2?: number) {
    const o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t0);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(c.destination);
    o.start(t0); o.stop(t0 + dur + 0.02);
}
function noise(c: AudioContext, t0: number, dur: number, vol = 0.1, hp = 1500) {
    const n = Math.floor(c.sampleRate * dur), buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = c.createBufferSource(); s.buffer = buf;
    const f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hp;
    const g = c.createGain(); g.gain.value = vol;
    s.connect(f); f.connect(g); g.connect(c.destination); s.start(t0);
}

export type Sfx = 'tick' | 'flip' | 'bid' | 'coin' | 'donkey' | 'turn' | 'win' | 'lose' | 'tie' | 'gavel' | 'cheer' | 'boo' | 'chat';
export function play(name: Sfx) {
    if (muted) return;
    const c = ac(); if (!c) return;
    const t = c.currentTime + 0.01;
    switch (name) {
        case 'tick': tone(c, t, 700, 0.05, 'square', 0.04); break;
        case 'flip': noise(c, t, 0.12, 0.12, 2500); tone(c, t + 0.05, 330, 0.08, 'triangle', 0.06); break;
        case 'bid': tone(c, t, 520, 0.09, 'triangle', 0.14); tone(c, t + 0.08, 780, 0.12, 'triangle', 0.14); break;
        case 'coin': tone(c, t, 988, 0.08, 'square', 0.07); tone(c, t + 0.07, 1319, 0.3, 'square', 0.07); tone(c, t + 0.2, 1760, 0.2, 'sine', 0.05); break;
        case 'gavel': noise(c, t, 0.08, 0.25, 300); tone(c, t, 140, 0.15, 'sine', 0.3, 60); break;
        case 'donkey': tone(c, t, 420, 0.3, 'sawtooth', 0.1, 900); tone(c, t + 0.3, 880, 0.35, 'sawtooth', 0.1, 380); tone(c, t + 0.7, 400, 0.25, 'sawtooth', 0.09, 800); tone(c, t + 0.95, 800, 0.3, 'sawtooth', 0.09, 350); break;
        case 'turn': tone(c, t, 880, 0.12, 'sine', 0.12); tone(c, t + 0.13, 1175, 0.25, 'sine', 0.12); break;
        case 'tie': tone(c, t, 220, 0.2, 'sawtooth', 0.08); tone(c, t + 0.22, 220, 0.2, 'sawtooth', 0.08); break;
        case 'win': [523, 659, 784, 1047].forEach((f, i) => tone(c, t + i * 0.13, f, 0.3, 'triangle', 0.14)); tone(c, t + 0.55, 1319, 0.6, 'triangle', 0.12); break;
        case 'cheer': noise(c, t, 0.35, 0.08, 3000); [659, 784, 988, 1319].forEach((f, i) => tone(c, t + i * 0.08, f, 0.18, 'square', 0.06)); break;
        case 'boo': tone(c, t, 300, 0.35, 'sawtooth', 0.09, 160); tone(c, t + 0.3, 220, 0.4, 'sawtooth', 0.09, 110); break;
        case 'chat': tone(c, t, 1046, 0.07, 'sine', 0.07); tone(c, t + 0.08, 1318, 0.12, 'sine', 0.06); break;
        case 'lose': [392, 330, 262, 196].forEach((f, i) => tone(c, t + i * 0.2, f, 0.3, 'sawtooth', 0.08)); break;
    }
}

// Synthesised imitations of each animal (index follows ANIMALS order). Not recordings.
// Cute, soft animal voices: sine/triangle through a gentle low-pass, vibrato, quiet master level (about a third of the effects).
function cute(c: AudioContext, t0: number, f1: number, f2: number, dur: number, vol: number, type: OscillatorType = 'sine', vib = 0, vibHz = 7) {
    const o = c.createOscillator(), g = c.createGain(), lp = c.createBiquadFilter();
    o.type = type; o.frequency.setValueAtTime(f1, t0); o.frequency.exponentialRampToValueAtTime(Math.max(40, f2), t0 + dur);
    lp.type = 'lowpass'; lp.frequency.value = 1900; lp.Q.value = 0.6;
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol * 0.5, t0 + 0.03);
    g.gain.setValueAtTime(vol * 0.5, t0 + Math.max(0.04, dur - 0.08)); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    if (vib > 0) { const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = vibHz; lg.gain.value = vib; l.connect(lg); lg.connect(o.frequency); l.start(t0); l.stop(t0 + dur + 0.02); }
    o.connect(lp); lp.connect(g); g.connect(c.destination);
    o.start(t0); o.stop(t0 + dur + 0.02);
}
const CLIPS = [clip_rooster, clip_goose, clip_cat, clip_dog, clip_sheep, clip_goat, clip_donkey, clip_lion, clip_cow, clip_horse];
let curAnimal: HTMLAudioElement | null = null;
let hush: (() => void) | null = null;
export function onAnimalSound(f: () => void) { hush = f; }
export let animalAt = 0; // when the last animal sound started, so voice lines keep quiet around it
export function playAnimal(a: number) {
    if (muted) return;
    animalAt = Date.now();
    try { if (hush) hush(); } catch { /* ignore */ }
    if (CLIPS[a]) {
        try { if (curAnimal) curAnimal.pause(); const el = new Audio(CLIPS[a]); el.volume = 0.8; curAnimal = el; void el.play().catch(() => { /* blocked until first tap */ }); return; } catch { /* fall back to synth */ }
    }
    const c = ac(); if (!c) return;
    const t = c.currentTime + 0.12;
    switch (a) {
        case 0: cute(c, t, 620, 880, 0.12, 0.16); cute(c, t + 0.14, 720, 1000, 0.12, 0.16); cute(c, t + 0.28, 800, 1150, 0.22, 0.16, 'sine', 14, 9); break; // rooster, cheeky "koko"
        case 1: cute(c, t, 520, 360, 0.13, 0.2, 'triangle'); cute(c, t + 0.17, 500, 340, 0.13, 0.2, 'triangle'); break; // duck "kwak kwak"
        case 2: cute(c, t, 560, 1000, 0.2, 0.18, 'triangle', 12, 6); cute(c, t + 0.2, 1000, 620, 0.32, 0.18, 'triangle', 16, 7); break; // cat "meeow"
        case 3: cute(c, t, 300, 190, 0.1, 0.24, 'triangle'); cute(c, t + 0.16, 320, 200, 0.1, 0.24, 'triangle'); break; // small dog "woh woh"
        case 4: cute(c, t, 420, 380, 0.5, 0.18, 'triangle', 18, 22); break; // sheep "meh"
        case 5: cute(c, t, 520, 440, 0.42, 0.17, 'triangle', 26, 26); break; // goat, shorter and higher
        case 6: play('donkey'); break;
        case 7: [820, 1100, 900, 1200].forEach((f, i) => cute(c, t + i * 0.1, f, f * 1.25, 0.08, 0.15)); break; // lion
        case 8: cute(c, t, 190, 130, 0.75, 0.3, 'sine', 5, 5); break; // cow "moo"
        case 9: cute(c, t, 800, 1300, 0.18, 0.15, 'sine', 20, 12); cute(c, t + 0.18, 1300, 700, 0.32, 0.15, 'sine', 20, 12); break; // horse "hee-hee"
    }
}
(window as any).__khAnimal = playAnimal;

export function unlockAudio() { const c = ac(); if (c && c.state === 'suspended') void c.resume(); }

// ---- Background music: synthesised, calm, very quiet. No recordings, no copyrighted tune. ----
let musicOn = false;
try { if (localStorage.getItem('k-music') === '1') musicOn = true; } catch { /* ignore */ }
export const isMusicOn = () => musicOn;
let mGain: GainNode | null = null;
let mTimer: number | null = null;
let mNext = 0;
let mStep = 0;
const CHORDS = [[196, 246.9, 293.7], [174.6, 220, 261.6], [130.8, 164.8, 196], [146.8, 174.6, 220]]; // G, F, C, Dm-ish pads
const ARP = [392, 440, 523.3, 587.3, 659.3];
function mTone(c: AudioContext, dest: AudioNode, t0: number, f: number, dur: number, vol: number, attack: number) {
    const o = c.createOscillator(), g = c.createGain();
    o.type = 'sine'; o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + attack);
    g.gain.linearRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(dest); o.start(t0); o.stop(t0 + dur + 0.05);
}
function mSchedule() {
    const c = ctx; if (!c || !mGain || !musicOn) return;
    while (mNext < c.currentTime + 1.5) {
        const beat = 0.75; // seconds per step
        const bar = Math.floor(mStep / 8) % CHORDS.length;
        if (mStep % 8 === 0) CHORDS[bar].forEach(f => mTone(c, mGain!, mNext, f, beat * 8 + 0.6, 0.5, 1.6));
        if (mStep % 2 === 0 || Math.random() < 0.3) {
            const f = ARP[(mStep * 3 + Math.floor(Math.random() * 3)) % ARP.length];
            mTone(c, mGain!, mNext, f, 1.6, 0.22, 0.04);
        }
        mNext += beat; mStep++;
    }
}
function mStop() {
    if (mTimer != null) { clearInterval(mTimer); mTimer = null; }
    if (ctx && mGain) { const g = mGain; g.gain.cancelScheduledValues(ctx.currentTime); g.gain.setTargetAtTime(0, ctx.currentTime, 0.3); setTimeout(() => { try { g.disconnect(); } catch { /* ignore */ } }, 1500); }
    mGain = null;
}
export function startMusic() {
    if (!musicOn || mTimer != null) return;
    const c = ac(); if (!c || c.state !== 'running') return;
    const g = c.createGain(); g.gain.value = 0;
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1400;
    g.connect(lp); lp.connect(c.destination);
    g.gain.setTargetAtTime(0.045, c.currentTime, 1.5); // very quiet
    mGain = g; mNext = c.currentTime + 0.1; mStep = 0;
    mSchedule(); mTimer = window.setInterval(mSchedule, 400);
}
export function setMusic(on: boolean) {
    musicOn = on;
    try { localStorage.setItem('k-music', on ? '1' : '0'); } catch { /* ignore */ }
    if (on) startMusic(); else mStop();
}
