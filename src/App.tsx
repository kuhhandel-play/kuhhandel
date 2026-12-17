import { useLocalState } from './shim';
import { useAcct, signIn, signUp, signOut, saveProgress, cleanName } from './account';
import qrcode from 'qrcode-generator';
import { say, getVoice, setVoice, type VoiceMode } from './voice';
import React, { useEffect, useReducer, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { play, playAnimal, isMuted, setMuted, isMusicOn, setMusic, startMusic } from './sound';
import { guardTap } from './diag';
import { DISCOVER, makeCode, makePid, post, putAttachment, sendRetry, subscribe, topicFor } from './net';
import { makeLiveCall } from './voicelive';
import an_rooster from './an/rooster.jpg';
import an_goose from './an/goose.jpg';
import an_cat from './an/cat.jpg';
import an_dog from './an/dog.jpg';
import an_sheep from './an/sheep.jpg';
import an_goat from './an/goat.jpg';
import an_donkey from './an/donkey.jpg';
import an_buffalo from './an/buffalo.jpg';
import an_cow from './an/cow.jpg';
import an_horse from './an/horse.jpg';
import { AnimalArt } from './animals';
import { ANIMALS, DONKEY_PAY, pickPayment, MAX_RAISES, pickBots, MONEY_VALUES, aiAct, actor, newGame, reduce, scores, sum, validTrades, settle, legal, slim, unslim, S } from './engine';

const AVATARS = ['🧔', '👩', '👨‍🦳', '👵', '🧑', '👴', '👩‍🦰', '🧑‍🦱'];
const ANIMAL_WORDS: Record<string, [string, string, string]> = {
    'ديك': ['ديك واحد', 'ديكين', 'ديوك'],
    'وزة': ['وزة واحدة', 'وزتين', 'وز'],
    'قطة': ['قطة واحدة', 'قطتين', 'قطط'],
    'كلب': ['كلب واحد', 'كلبين', 'كلاب'],
    'خروف': ['خروف واحد', 'خروفين', 'خرفان'],
    'معزة': ['معزة واحدة', 'معزتين', 'معيز'],
    'حمار': ['حمار واحد', 'حمارين', 'حمير'],
    'جاموسة': ['جاموسة واحدة', 'جاموستين', 'جواميس'],
    'بقرة': ['بقرة واحدة', 'بقرتين', 'بقر'],
    'حصان': ['حصان واحد', 'حصانين', 'حصنة'],
};
function arAnimal(name: string, n: number) {
    const w = ANIMAL_WORDS[name] || [name + ' واحد', name + 'ين', name];
    return n === 1 ? w[0] : n === 2 ? w[1] : n >= 3 && n <= 10 ? n + ' ' + w[2] : n + ' ' + name;
}
function arNotes(n: number) {
    return n === 1 ? 'ورقة واحدة' : n === 2 ? 'ورقتين' : n >= 3 && n <= 10 ? n + ' ورقات' : n + ' ورقة';
}
const av = (i: number) => AVATARS[((i % AVATARS.length) + AVATARS.length) % AVATARS.length];

const IMGS = [an_rooster, an_goose, an_cat, an_dog, an_sheep, an_goat, an_donkey, an_buffalo, an_cow, an_horse];
function CardBacks({ n }: { n: number }) {
    const k = Math.max(0, Math.min(12, n));
    return <span className="kt-backs">{Array.from({ length: k }).map((_, i) => <span key={i} className="kt-back" />)}{n > 12 ? <span className="kt-back-more">+{n - 12}</span> : null}</span>;
}
const MicIcon = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a3 3 0 0 1 3 3v6a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zm7 9a7 7 0 0 1-6 6.93V21h-2v-2.07A7 7 0 0 1 5 12h2a5 5 0 0 0 10 0z" /></svg>;
const ChatIcon = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H9l-5 4v-4H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z" /></svg>;
// a player glyph instead of the name's first letter: two players called داليا and دوو both showed "د"
const PersonIcon = () => <svg className="k-picon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="7.6" r="4.1" fill="currentColor" /><path d="M3.5 21c0-4.4 3.8-7.2 8.5-7.2S20.5 16.6 20.5 21z" fill="currentColor" /></svg>;
const PhoneIcon = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 3h3l1.6 4-2 1.4a12 12 0 0 0 6.5 6.5l1.4-2 4 1.6v3a2 2 0 0 1-2.2 2A17 17 0 0 1 4.5 5.2 2 2 0 0 1 6.5 3z" /></svg>;
function Pic({ a }: { a: number }) { return <img className="k-pic" src={IMGS[a]} alt={ANIMALS[a].n} draggable={false} />; }

// table view (players seated on the sides of the table) - preview flag keeps the live game unchanged
const TABLE_VIEW = !/[?&]table=0/.test(location.search);

// the game is landscape only: in portrait we cover it with a turn-your-phone screen
// the money on the entry screen: printed notes and struck coins, drawn as SVG so they still read as money at 640x360
function NoteSvg({ kind }: { kind: 'green' | 'gold' }) {
    const g = kind === 'green'
        ? { a: '#e8f1d6', b: '#b5cf90', c: '#7f9e5c', ink: '#33501f', val: '100' }
        : { a: '#f9ebc2', b: '#e0c984', c: '#b0904a', ink: '#5e4412', val: '500' };
    const id = 'kn' + kind;
    return <svg viewBox="0 0 132 66" aria-hidden="true">
        <defs>
            <linearGradient id={id + 'g'} x1="0" y1="0" x2=".9" y2="1">
                <stop offset="0" stopColor={g.a} /><stop offset=".5" stopColor={g.b} /><stop offset="1" stopColor={g.c} />
            </linearGradient>
            <pattern id={id + 'p'} width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(38)">
                <path d="M0 0V5" stroke={g.ink} strokeOpacity=".16" strokeWidth=".9" />
            </pattern>
            <linearGradient id={id + 'f'} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#000" stopOpacity="0" /><stop offset=".45" stopColor="#000" stopOpacity=".14" /><stop offset="1" stopColor="#000" stopOpacity="0" />
            </linearGradient>
        </defs>
        <rect x="1" y="1" width="130" height="64" rx="5" fill={'url(#' + id + 'g)'} stroke={g.c} strokeWidth="1.6" />
        <rect x="1" y="1" width="130" height="64" rx="5" fill={'url(#' + id + 'p)'} />
        <rect x="6.5" y="6.5" width="119" height="53" rx="3" fill="none" stroke={g.ink} strokeOpacity=".55" strokeWidth="1.3" />
        <rect x="10" y="10" width="112" height="46" rx="2" fill="none" stroke={g.ink} strokeOpacity=".22" strokeWidth=".8" />
        <circle cx="66" cy="33" r="16" fill="none" stroke={g.ink} strokeOpacity=".45" strokeWidth="1.1" />
        <circle cx="66" cy="33" r="13" fill="#fff" fillOpacity=".28" stroke={g.ink} strokeOpacity=".3" />
        <path d="M66 23.5l2.7 6.4 6.9.6-5.3 4.5 1.7 6.8-6-3.7-6 3.7 1.7-6.8-5.3-4.5 6.9-.6z" fill={g.ink} fillOpacity=".5" />
        {[[16, 20], [116, 20], [16, 52], [116, 52]].map((p, i) => <text key={i} x={p[0]} y={p[1]} textAnchor="middle" fontFamily="Cairo, sans-serif" fontSize="11" fontWeight="800" fill={g.ink} fillOpacity=".78">{g.val}</text>)}
        <rect x="1" y="27" width="130" height="12" fill={'url(#' + id + 'f)'} />
        <path d="M1 31c22 5 44-6 66-3s40 8 64 2" stroke="#fff" strokeOpacity=".26" strokeWidth="1.4" fill="none" />
    </svg>;
}

function CoinSvg() {
    return <svg viewBox="0 0 62 62" aria-hidden="true">
        <defs>
            <linearGradient id="kcf" x1=".2" y1="0" x2=".8" y2="1">
                <stop offset="0" stopColor="#fbe7a6" /><stop offset=".45" stopColor="#e6bd58" /><stop offset="1" stopColor="#b8862a" />
            </linearGradient>
            <linearGradient id="kcr2" x1=".2" y1="0" x2=".8" y2="1">
                <stop offset="0" stopColor="#e0b455" /><stop offset="1" stopColor="#9c7222" />
            </linearGradient>
        </defs>
        <ellipse cx="31" cy="58" rx="22" ry="3.6" fill="#000" opacity=".3" />
        <circle cx="32" cy="33" r="25" fill="#7d5a12" />
        <circle cx="30" cy="31" r="25" fill="url(#kcr2)" stroke="#6f4f10" strokeWidth="1.2" />
        <circle cx="30" cy="31" r="20.5" fill="url(#kcf)" stroke="#8b651b" strokeOpacity=".55" strokeWidth="1" />
        <circle cx="30" cy="31" r="15.5" fill="none" stroke="#7d5a12" strokeOpacity=".3" strokeWidth=".9" />
        <path d="M30 21l2.6 6.2 6.7.5-5.1 4.3 1.6 6.5-5.8-3.5-5.8 3.5 1.6-6.5-5.1-4.3 6.7-.5z" fill="#7d5a12" fillOpacity=".33" />
        <path d="M11.5 22a20 20 0 0 1 11-10" stroke="#fff6d2" strokeOpacity=".6" strokeWidth="2.6" fill="none" strokeLinecap="round" />
    </svg>;
}

function CoinStackSvg() {
    return <svg viewBox="0 0 62 70" aria-hidden="true">
        <defs>
            <linearGradient id="kcf2" x1=".2" y1="0" x2=".8" y2="1">
                <stop offset="0" stopColor="#fbe7a6" /><stop offset=".45" stopColor="#e6bd58" /><stop offset="1" stopColor="#b8862a" />
            </linearGradient>
            <linearGradient id="kcs" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#d9ab41" /><stop offset="1" stopColor="#7d5a12" />
            </linearGradient>
        </defs>
        <ellipse cx="31" cy="64" rx="23" ry="4" fill="#000" opacity=".3" />
        {[0, 1, 2].map(i => <g key={i}>
            <ellipse cx="31" cy={50 - i * 9} rx="22" ry="8" fill="url(#kcs)" stroke="#6f4f10" strokeOpacity=".7" strokeWidth=".8" />
            <ellipse cx="31" cy={46 - i * 9} rx="22" ry="8" fill="url(#kcf2)" stroke="#8b651b" strokeOpacity=".5" strokeWidth=".9" />
        </g>)}
        <ellipse cx="31" cy="28" rx="13" ry="4.8" fill="none" stroke="#7d5a12" strokeOpacity=".28" strokeWidth=".9" />
        <path d="M31 24l1.6 3.8 4.2.3-3.2 2.7 1 4-3.6-2.2-3.6 2.2 1-4-3.2-2.7 4.2-.3z" fill="#7d5a12" fillOpacity=".3" />
        <path d="M11 30a20 8 0 0 1 12-5" stroke="#fff6d2" strokeOpacity=".45" strokeWidth="2.2" fill="none" strokeLinecap="round" />
    </svg>;
}

export function SplashFan() {
    const order = [3, 8, 9, 4, 0]; // ديك، خروف، حصان (البطل)، بقرة، كلب
    return <div className="k-sc-wrap" aria-hidden="true">
        <div className="k-sc-glow" />
        <div className="k-sc-note n1"><NoteSvg kind="green" /></div>
        <div className="k-sc-note n2"><NoteSvg kind="gold" /></div>
        <span className="k-sc-coin c6"><CoinSvg /></span>
        <span className="k-sc-coin c1"><CoinSvg /></span>
        <span className="k-sc-coin c2"><CoinSvg /></span>
        <span className="k-sc-coin c3"><CoinStackSvg /></span>
        <span className="k-sc-coin c4"><CoinSvg /></span>
        <span className="k-sc-coin c5"><CoinSvg /></span>
        {order.map((a, k) => <span key={a} className={'k-sc sc' + (k + 1) + (k === 2 ? ' is-hero' : '')}>
            <Pic a={a} />
            <b>{ANIMALS[a].n}</b>
            <s className="k-val">{ANIMALS[a].v}</s>
        </span>)}
    </div>;
}

export function PortraitGate() {
    const [portrait, setPortrait] = useState(false);
    const [need, setNeed] = useState(false);
    useEffect(() => {
        const mq = window.matchMedia('(orientation: portrait)');
        const sync = () => { setPortrait(mq.matches); if (!mq.matches) setNeed(false); };
        sync();
        mq.addEventListener ? mq.addEventListener('change', sync) : (mq as any).addListener(sync);
        return () => { mq.removeEventListener ? mq.removeEventListener('change', sync) : (mq as any).removeListener(sync); };
    }, []);
    // one tap: fullscreen + a real landscape lock, in the same gesture; only if the browser refuses do we ask for a turn
    const play = () => {
        try {
            const el: any = document.documentElement;
            const req = el.requestFullscreen || el.webkitRequestFullscreen;
            if (req && !document.fullscreenElement) { const p = req.call(el, { navigationUI: 'hide' }); if (p && p.catch) p.catch(() => { }); }
            const so: any = (screen as any).orientation;
            if (so && so.lock) { const q = so.lock('landscape'); if (q && q.catch) q.catch(() => { }); }
        } catch { /* refused: the fallback screen takes over */ }
        try { sessionStorage.setItem('kh-entered', '1'); } catch { /* ignore */ }
        window.dispatchEvent(new Event('kh-entered'));
        setTimeout(() => { if (window.innerHeight > window.innerWidth) setNeed(true); }, 800);
    };
    if (!portrait) return null;
    if (need) return <div className="k-rotate" role="alertdialog" aria-label="لف الموبايل" dir="rtl">
        <svg className="k-rotate-ic" viewBox="0 0 64 64" aria-hidden="true">
            <rect x="22" y="8" width="20" height="48" rx="5" fill="none" stroke="#e8c46a" strokeWidth="4" />
            <rect x="27" y="12" width="10" height="34" rx="2" fill="rgba(232,196,106,.25)" />
            <circle cx="32" cy="51" r="2.6" fill="#e8c46a" />
            <path d="M12 30a20 20 0 0 0 5 13" stroke="#e8c46a" strokeWidth="3.4" fill="none" strokeLinecap="round" />
            <path d="M8 26l4 4 4-4" stroke="#e8c46a" strokeWidth="3.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <b>لف الموبايل</b>
        <span>اللعبة بتتلعب بالعرض</span>
    </div>;
    return <>
    <div className="k-portrait-start" dir="rtl">
        <div className="k-farm k-farm-tall" aria-hidden="true" style={{ backgroundImage: 'url(bg-tall.jpg)' }} />
        <h1 className="k-title">كوهاندل <i>Kuhhandel</i></h1>
        <p className="k-slogan">الألماني بقى مصري</p>
        <div className="k-pa-row">{IMGS.map((_, i) => <span key={i} className="k-pa"><Pic a={i} /></span>)}</div>
        <div className="k-playbar"><button type="button" className="k-btn primary big k-play" onClick={play}>العب</button></div>
    </div>
    </>;
}

function Badges({ animals, big }: { animals: number[]; big?: boolean }) {
    const items = animals.map((n, a) => ({ n, a })).filter(x => x.n > 0);
    if (!items.length) return <span className="k-dim">لسه معندوش حيوانات</span>;
    return <span className={'k-cards' + (big ? ' big' : '')}>{items.map(({ n, a }) => (
        <span key={a} className={'k-card-an' + (n === 4 ? ' is-set' : '')} title={ANIMALS[a].n}>
            <Pic a={a} />
            <b>{ANIMALS[a].n}</b>
            <s className="k-val">{ANIMALS[a].v}</s>
            {n > 1 ? <i>×{n}</i> : null}
        </span>
    ))}</span>;
}

// my hand on the me row: own class names so the compact-table overrides never touch it
function MyHand({ animals }: { animals: number[] }) {
    const items = animals.map((n, a) => ({ n, a })).filter(x => x.n > 0);
    if (!items.length) return null;
    return <span className="kt-hand">{items.map(({ n, a }) => (
        <span key={a} className="kt-hc" title={ANIMALS[a].n}>
            <img className="kt-hc-pic" src={IMGS[a]} alt={ANIMALS[a].n} draggable={false} />
            <s className="kt-hc-val">{ANIMALS[a].v}</s>
            {n > 1 ? <i>×{n}</i> : null}
        </span>
    ))}</span>;
}

// raise steps = the real notes that exist in the game right now: 10 and 50 from the start, then 100, 200, 500 as each donkey pays them out
// the three small raises are always on the table, whatever the donkeys did; the big ones open up as donkeys are revealed
function inPlay(s: S): number[] { return [10, 50, 100, ...DONKEY_PAY.slice(2, Math.min(s.donkeys, 4))].filter((v, i, a) => a.indexOf(v) === i); }

function Note({ v, n, big }: { v: number; n?: number; big?: boolean }) {
    return <span className={'k-note n' + v + (big ? ' big' : '')}>{v}<i>جنيه</i>{n && n > 1 ? <b>×{n}</b> : null}</span>;
}

function Chips({ money }: { money: number[] }) {
    const counts = MONEY_VALUES.map(v => ({ v, n: money.filter(x => x === v).length })).filter(x => x.n > 0);
    return <span className="k-chips k-bills">{counts.map(({ v, n }) => <span key={v} className="k-billgrp">{Array.from({ length: Math.min(n, 12) }).map((_, k) => <Note key={k} v={v} />)}</span>)}</span>;
}

function Picker({ money, onSubmit, onCancel, submitLabel, hint, extra }: { money: number[]; onSubmit: (o: number[], amt: number) => void; onCancel?: () => void; submitLabel: string; hint?: string; extra?: React.ReactNode }) {
    // the player only picks an amount; the game chooses the notes itself (smallest set that covers it, no change given)
    const [amt, setAmt] = useState(0);
    const have = sum(money);
    const steps = MONEY_VALUES.filter(v => v > 0 && money.includes(v));
    const offer = amt > 0 ? pickPayment(money, amt) : [];
    return <div className="k-picker k-amtpick">
        {hint ? <p className={"k-hint" + (submitLabel === "ابعت هندلتي" ? " k-bidhint" : "")}>{hint}</p> : null}
        <div className="k-amtrow">
            <span className="k-amtval"><b>{amt}</b> جنيه</span>
            {have <= 0 ? <span className="k-amtval k-amtnone">مفيش فلوس في إيدك دلوقتي، فأقل عرض هو صفر</span> : null}
            {steps.map(v => <button key={v} type="button" className="k-btn k-amtbtn k-amtnum" disabled={amt + v > have} onClick={() => setAmt(Math.min(have, amt + v))}>+{v}</button>)}
            <button type="button" className="k-btn k-amtbtn" disabled={amt <= 0} onClick={() => setAmt(0)}>صفر</button>
        </div>
        <div className="k-row">
            <button type="button" className="k-btn primary" onClick={() => onSubmit(offer, amt)}>{submitLabel}</button>
            {onCancel ? <button type="button" className="k-btn" onClick={onCancel}>رجوع</button> : null}
            {extra}
        </div>
    </div>;
}

function Timer({ id, secs, label, onExpire }: { id: string; secs: number; label: string; onExpire: () => void }) {
    const [left, setLeft] = useState(secs);
    const cb = useRef(onExpire);
    cb.current = onExpire;
    useEffect(() => {
        const end = Date.now() + secs * 1000;
        let fired = false, lastTick = secs + 1;
        setLeft(secs);
        const iv = setInterval(() => {
            const l = Math.max(0, Math.ceil((end - Date.now()) / 1000));
            setLeft(l);
            if (l <= 5 && l > 0 && l < lastTick) play('tick');
            if (l === 5 && lastTick > 5) say('timer');
            lastTick = l;
            if (l === 0 && !fired) { fired = true; clearInterval(iv); cb.current(); }
        }, 250);
        return () => clearInterval(iv);
    }, [id, secs]);
    return <div className={'k-timer' + (left <= 5 ? ' is-low' : '') + (left === 0 ? ' is-out' : '')} role="timer" aria-label={label}>
        <span className="k-timer-n">⏱ {left}</span>
        <span className="k-timer-bar"><i style={{ width: (left / secs) * 100 + '%' }} /></span>
        <small>{left === 0 ? 'الوقت خلص' : label}</small>
    </div>;
}

function Human({ s, dispatch, meIdx, online }: { s: S; dispatch: (a: any) => void; meIdx: number; online: boolean }) {
    const [picking, setPicking] = useState<{ d: number; animal: number } | null>(null);
    const [pickNote, setPickNote] = useState('');
    const [counter, setCounter] = useState(false);
    const ph = s.phase;
    const me = s.players[meIdx];
    const myMoney = sum(me.money);
    const who = actor(s);
    const latest = useRef(s);
    latest.current = s;
    // Timers act only if the same decision is still open and it is still this player's turn.
    const stillOpen = (kind: 'auction' | 'sellerChoice' | 'buyerChoice' | 'trade' | 'turn', key: string) => {
        const c = latest.current, p = c.phase as any;
        if (kind === 'turn') return p.t === 'turn' && c.turn === meIdx && key === 'pick-' + c.turn;
        if (kind === 'trade') return p.t === 'trade' && actor(c) === meIdx && key === 'trd-' + p.stage + '-' + p.round + '-' + p.c + '-' + p.d + '-' + p.animal;
        if (p.t !== kind || actor(c) !== meIdx) return false;
        return kind === 'auction' ? (p.mode === 'sealed' ? 'bid-' + p.i : 'bid-' + p.i + '-' + (p.high ? p.high.amt : 0) + '-' + p.pass) === key : (kind === 'buyerChoice' ? 'buy-' : 'sell-') + p.animal + '-' + p.amt + '-' + (p.raises || 0) === key;
    };
    // time ran out: send the empty offer, retry once if the board did not move, and never leave the panel hanging.
    // a lost relay message or a pending action must not freeze the turn.
    const expirePick = () => {
        const p = picking;
        if (!p) return;
        const send = () => {
            if (stillOpen('turn', 'pick-' + latest.current.turn)) dispatch({ type: 'challenge', d: p.d, animal: p.animal, offer: [] });
        };
        send();
        setTimeout(send, 1300);
        setTimeout(() => {
            if (!stillOpen('turn', 'pick-' + latest.current.turn)) return;
            setPicking(null);
            setPickNote('الوقت خلص ومفيش تأكيد إن العرض الفاضي وصل. لو لسه دورك، اختار تاني.');
        }, 3400);
    };
    useEffect(() => { setPicking(null); setPickNote(''); setCounter(false); }, [s.phase.t, s.turn, who, (s.phase as any).stage, (s.phase as any).round]);
    // a duel that was on offer when the panel opened can stop being allowed while the player is picking
    // (the opponent draws or wins a fourth of that animal). The room then refuses the offer without a word,
    // so the panel must close itself and say why instead of leaving a button that does nothing.
    const pickGone = 'الكوهاندل ده مابقاش متاح، الحيوان اتغير. اختار تاني.';
    useEffect(() => {
        if (!picking) return;
        if (validTrades(s, meIdx).some(t => t.d === picking.d && t.animal === picking.animal)) return;
        setPicking(null);
        setPickNote(pickGone);
    }, [s, picking]);

    if (ph.t === 'over') {
        const sc = scores(s);
        return <div className="k-panel">
            <h2>خلصت اللعبة</h2>
            <ul className="k-score">{s.players.map((p, i) => <li key={i}><span className="k-name"><span className="k-av">{av(i)}</span>{p.name}</span><b>{sc[i].pts}</b><small>{sc[i].quartets} مجموعة كاملة</small></li>)}</ul>
            <button type="button" className="k-btn primary" onClick={() => dispatch({ type: 'reset' })}>{online ? 'خروج من الغرفة' : 'العب تاني'}</button>
        </div>;
    }
    if (ph.t === 'turn' && who === meIdx) {
        const trades = validTrades(s, meIdx);
        if (picking) {
            const A = ANIMALS[picking.animal];
            return <div className="k-panel">
                <h3>تحدّي {s.players[picking.d].name} على {A.e} {A.n}</h3>
                <Timer id={'pick-' + s.turn + '-' + picking.d + '-' + picking.animal} secs={60} label="عندك 60 ثانية. بعدها اللعبة بتحاول تبعت عرض فاضي." onExpire={expirePick} />
                <Picker money={me.money} submitLabel="ابعت العرض" onCancel={() => setPicking(null)}
                    hint="اختار فلوس بتحطها مخفية. ممكن تلف بأوراق الصفر أو من غير ورق خالص (خدعة)."
                    onSubmit={offer => {
                        if (!validTrades(s, meIdx).some(t => t.d === picking.d && t.animal === picking.animal)) { setPicking(null); setPickNote(pickGone); return; }
                        dispatch({ type: 'challenge', d: picking.d, animal: picking.animal, offer });
                    }} />
            </div>;
        }
        return <div className={'k-panel' + (trades.length || pickNote ? '' : ' is-bare')}>
            <h3>دورك. اختار:</h3>
            {pickNote ? <p className="k-hint k-picknote">{pickNote}</p> : null}
            {s.deck.length ? null : <p className="k-hint">مفيش كروت باقية في السوق.</p>}
            {trades.length ? <><p className="k-hint">أو كوهاندل مع لاعب عنده نفس الحيوان:</p>
                <div className="k-col k-tgt-col">{Array.from(new Set(trades.map(t => t.animal))).map(an => { const owners = trades.filter(t => t.animal === an); return <div key={an} className="k-tradegrp">
                    <span className="k-tc-pic"><Pic a={an} /><s className="k-val">{ANIMALS[an].v}</s></span>
                    <div className="k-col"><b>{ANIMALS[an].n}{owners[0].qty > 1 ? ' (الاتنين)' : ''}</b>
                        <small className="k-hint">{owners.length > 1 ? 'اختار تتحدى مين:' : 'تتحدى:'}</small>
                        <div className="k-row wrap">{owners.map(t => <button type="button" key={t.d} className="k-btn small" onClick={() => { setPickNote(''); setPicking({ d: t.d, animal: t.animal }); }}>{av(t.d)} {s.players[t.d].name}{t.qty > 1 ? ' ×2' : ''} <span className="k-tgt-an">{ANIMALS[t.animal].e} {ANIMALS[t.animal].n}</span></button>)}</div></div>
                </div>; })}</div></> : <p className="k-hint">{s.sold.every(x => x >= 3) ? 'مفيش كوهاندل متاح دلوقتي، محدش عنده نفس حيواناتك.' : 'الكوهاندل بيفتح لما كل لاعب يبيع 3 حيوانات على الأقل.'}</p>}
        </div>;
    }
    if (ph.t === 'auction' && ph.mode === 'open') {
        const h = ph.high ? ph.high.amt : 0;
        const mine = who === meIdx;
        const canBid = ph.seller !== meIdx && ph.order.includes(meIdx);
        const bl0 = (s as any).bluff;
        const meExposed = !!(bl0 && bl0.p === meIdx && Date.now() < bl0.until) || ((ph as any).noOver || []).includes(meIdx);
        const myCards = me.animals.reduce((a, b) => a + b, 0);
        const myState = ph.seller === meIdx ? 'انت اللي بتبيع' : canBid ? (mine ? 'دورك تهندل' : 'تقدر تهندل') : 'بتتفرج';
        return <div className="k-panel k-bidpanel">
            <div className="k-bidinfo">
                <span className="k-bi money"><s>فلوسك</s><b>{myMoney} جنيه</b></span>
                <span className="k-bi lead"><s>أعلى هندلة</s><b>{ph.high ? h + ' جنيه' : 'لسه محدش'}</b></span>
                <span className="k-bi state"><s>حالتك</s><b>{myState}</b></span>
                <span className="k-bi sub"><s>كروتك</s><b>{myCards}</b></span>
                <span className="k-bi sub"><s>البايع</s><b>{s.players[ph.seller].name}</b></span>
            </div>
            {canBid ? <>
                {mine ? <Timer id={'bid-' + ph.i + '-' + h + '-' + ph.pass} secs={120} label="وقتك للهندلة (120 ثانية)، ولو خلص هتعدّي لوحدك" onExpire={() => { if (stillOpen('auction', 'bid-' + ph.i + '-' + h + '-' + ph.pass)) dispatch({ type: 'pass' }); }} /> : null}
                <div className="k-row wrap k-bidbtns">
                    <span className="k-bidlab">هندل بـ</span>
                    {inPlay(s).map(inc => <button type="button" key={inc} aria-label={'زوّد ' + inc + ' جنيه — يبقى ' + (h + inc) + ' جنيه'} disabled={meExposed && h + inc > myMoney} onClick={() => dispatch({ type: 'bid', amt: h + inc, by: meIdx })} style={{ minHeight: 36, minWidth: 66, padding: '0 9px' }} className={'k-btn k-bidbtn' + (h + inc > myMoney && !meExposed ? ' is-bluff' : '')}><b style={{ fontSize: 18, lineHeight: 1.12 }}>+{inc}</b><i style={{ fontSize: 11 }}>{h + inc}</i>{h + inc > myMoney && !meExposed ? <s className="k-bluff">بلوف</s> : null}</button>)}
                    {mine ? <button type="button" className="k-btn warn k-passbtn" onClick={() => dispatch({ type: 'pass' })}>عدّي</button> : null}
                </div>
                {meExposed ? <p className="k-hint">فلوسك مكشوفة للكل، فمش هتقدر تهندل بأكتر من اللي معاك المرة دي.</p> : h + 10 > myMoney ? <p className="k-hint">هندل بأكتر من فلوسك بلوف: لو البايع باعلك، البيع ما يتمش وفلوسك تتكشف للكل دورين.</p> : null}
            </> : <p className="k-hint">{ph.seller === meIdx ? 'انت اللي بتبيع، مش بتهندل. بتستنى الباقيين.' : s.players[who as number].name + ' بيفكر...'}</p>}
        </div>;
    }
    if (ph.t === 'auction') {
        const mine = who === meIdx;
        const done = Object.keys(ph.sealed).length;
        return <div className="k-panel k-bidpanel">
            <div className="k-bidinfo">
                <span className="k-bi"><s>هندلة سرية</s><b>{done}/{ph.order.length}</b></span>
                <span className="k-bi"><s>البايع</s><b>{s.players[ph.seller].name}</b></span>
                <span className="k-bi"><s>الدور على</s><b>{mine ? 'انت' : s.players[who as number].name}</b></span>
            </div>
            <p className="k-big">هندلة سرية: كل واحد بيحط فلوسه من غير ما حد يشوف ({done}/{ph.order.length})</p>
            {ph.seller === meIdx ? <p className="k-hint">انت اللي بتبيع، مش بتهندل. بتستنى الباقيين. الهندلات هتتكشف مرة واحدة في الآخر.</p>
                : !ph.order.includes(meIdx) ? <p className="k-hint">انت بتتفرج على الهندلة السرية.</p>
                : mine ? <>
                    <Timer id={'bid-' + ph.i} secs={120} label="وقتك تحط فلوسك (120 ثانية)، ولو خلص هندلتك هتبقى صفر" onExpire={() => { if (stillOpen('auction', 'bid-' + ph.i)) dispatch({ type: 'pass' }); }} />
                    <Picker key={'sb' + ph.i} money={me.money} submitLabel="ابعت هندلتي" hint={`حط كم فلوس عايز تهندل بيها على الحيوان. محدش هيشوفها لحد ما الكل يخلص. مفيش حاجة = تعدّي.`}
                        onSubmit={(_o, amt) => dispatch({ type: 'bid', amt })} extra={<button type="button" className="k-btn warn" onClick={() => dispatch({ type: 'pass' })}>عدّي</button>} /></>
                    : <p className="k-hint">{s.players[who as number].name} بيحط هندلته...</p>}
        </div>;
    }
    if (ph.t === 'sellerChoice') {
        const A = ANIMALS[ph.animal];
        if (ph.seller === meIdx) return <div className="k-panel">
            <p className="k-big">أعلى سعر على {A.n}: {ph.amt} جنيه من {s.players[ph.buyer].name}</p>
            <p className="k-hint">السعر ده بيظهرلك انت بس لأنك اللي بتبيع. الباقيين مش شايفين غير مين كسب.</p>
            <Timer id={'sell-' + ph.animal + '-' + ph.amt + '-' + (ph.raises || 0)} secs={60} label="وقتك تقرر، ولو خلص هيتباع بالسعر ده" onExpire={() => { if (stillOpen('sellerChoice', 'sell-' + ph.animal + '-' + ph.amt + '-' + (ph.raises || 0))) dispatch({ type: 'sellerTake' }); }} />
            <div className="k-col">
                <button type="button" className="k-btn primary" onClick={() => dispatch({ type: 'sellerTake' })}>بيعه وخد {ph.amt} جنيه</button>
                <button type="button" className="k-btn" disabled={myMoney < ph.amt} onClick={() => dispatch({ type: 'sellerBuy' })}>اشتريه انت بـ {ph.amt} جنيه</button>
            </div>
        </div>;
    }
    if (ph.t === 'buyerChoice') {
        const A = ANIMALS[ph.animal];
        const sn = s.players[ph.seller].name;
        if (ph.buyer === meIdx) {
            const key = 'buy-' + ph.animal + '-' + ph.amt + '-' + ph.raises;
            const canRaise = true; // بلا حد للزيادة طالما معاه فلوس
            return <div className="k-panel">
                <p className="k-big">{sn} قرر يشتري {A.n} بالسعر ده: {ph.amt} جنيه</p>
                <p className="k-hint">تقدر تزوّد السعر تاني، أو تقبل وتاخد الفلوس.</p>
                <Timer id={key} secs={60} label="وقتك ترد، ولو خلص هتقبل وتاخد الفلوس" onExpire={() => { if (stillOpen('buyerChoice', key)) dispatch({ type: 'buyerAccept' }); }} />
                <div className="k-row wrap">
                    {inPlay(s).map(st => <button key={st} type="button" className="k-btn k-bidbtn" aria-label={'زوّد ' + st + ' جنيه — يبقى ' + (ph.amt + st) + ' جنيه'} disabled={!canRaise || myMoney < ph.amt + st} onClick={() => dispatch({ type: 'buyerRaise', amt: ph.amt + st })} style={{ minHeight: 36, minWidth: 66, padding: '0 9px' }}><b style={{ fontSize: 18, lineHeight: 1.12 }}>+{st}</b><i style={{ fontSize: 11 }}>{ph.amt + st}</i></button>)}
                </div>
                <button type="button" className="k-btn primary" onClick={() => dispatch({ type: 'buyerAccept' })}>اقبل وخد {ph.amt} جنيه</button>
            </div>;
        }
        return <div className="k-panel">
            <p className="k-big">{ph.seller === meIdx ? 'انت قررت تشتري ' + A.n : sn + ' قرر يشتري ' + A.n}</p>
            <p className="k-hint">مستنيين {s.players[ph.buyer].name} يزوّد السعر أو يقبل...</p>
        </div>;
    }
    if (ph.t === 'trade') {
        const A = ANIMALS[ph.animal];
        const cHas = s.players[ph.c].animals[ph.animal], dHas = s.players[ph.d].animals[ph.animal];
        const head = <p className="k-big">كوهاندل على {arAnimal(A.n, ph.qty)}: {s.players[ph.c].name} عنده {cHas} ضد {s.players[ph.d].name} عنده {dHas}</p>;
        if (ph.d === meIdx && ph.stage === 'defend') {
            return <div className="k-panel">{head}
                <p className="k-big">{s.players[ph.c].name} حط عرض مخفي</p>
                {ph.c === meIdx || ph.d === meIdx ? <p className="k-hint">حط {arNotes(((ph as any).offer || []).length)} <CardBacks n={((ph as any).offer || []).length} /> (القيمة مخفية)</p> : null}
                <Timer id={'trd-' + ph.stage + '-' + ph.round + '-' + ph.c + '-' + ph.d + '-' + ph.animal} secs={60} label="عندك 60 ثانية تقرر، ولو خلصت هتقبل العرض" onExpire={() => { if (stillOpen('trade', 'trd-' + ph.stage + '-' + ph.round + '-' + ph.c + '-' + ph.d + '-' + ph.animal)) dispatch({ type: 'accept' }); }} />
                {counter ? <Picker money={me.money} submitLabel="ابعت العرض المقابل" onCancel={() => setCounter(false)}
                    hint="اللي يعرض أكتر ياخد الحيوان. كل واحد بيحتفظ بالفلوس اللي جاتله."
                    onSubmit={offer => dispatch({ type: 'counter', offer })} />
                    : <div className="k-col">
                        <button type="button" className="k-btn primary" onClick={() => dispatch({ type: 'accept' })}>اقبل العرض وسلّم الحيوان</button>
                        <button type="button" className="k-btn" onClick={() => setCounter(true)}>اعرض عرض مقابل</button>
                    </div>}
            </div>;
        }
        return <div className="k-panel">{head}<p className="k-hint">{s.players[who as number].name} بيفكر...</p></div>;
    }
    return <div className="k-panel"><p className="k-hint">{who !== null ? `${s.players[who].name} بيفكر...` : ''}</p></div>;
}

const RULES = [
    'الهدف: تجمع مجموعات كاملة (4 كروت من نفس الحيوان). الفلوس مالهاش قيمة في الآخر.',
    'في دورك تختار حاجة واحدة: هندلة (تكشف كارت)، أو كوهاندل مع لاعب عنده نفس الحيوان. الكوهاندل بيفتح بعد ما كل لاعب يبيع 3 حيوانات.',
    'الهندلة: بتكشف كارت والباقيين يهندلوا (انت مش بتهندل). في الآخر تقدر تشتريه بنفس أعلى سعر بدل ما تاخد الفلوس.',
    'الكوهاندل: تتحدى لاعب عنده نفس الحيوان بعرض فلوس مخفي. هو يقبل، أو يعرض عرض مقابل مخفي. اللي عرضه أكتر ياخد الحيوان، وكل واحد بيحتفظ بالفلوس اللي جاتله. تعادل: لو اتعادلتوا، اللي طلب المزايدة هو اللي بياخد الحيوان.',
    'الحمار: كل ما يتكشف حمار، كل اللاعبين ياخدوا فلوس من البنك (50، 100، 200، 500).',
    'الفلوس بتتدفع أوتوماتيك بأقل زيادة ممكنة، ومفيش فكة.',
    'مفيش شراء بفلوس مش موجودة: اللي معاه أقل من السعر ما بياخدش الكارت.',
    'البلوف: تزايد بأكتر من كاشك مسموح، بس لو كسبت ومعاكش تدفع، الصفقة بتتلغي والكارت بيرجع للبايع والهندلة بتتعاد عليه فوراً، وفلوسك بتتكشف للكل شوية.',
    'المكشوف ما يزايدش فوق كاشه: بعد ما فلوسك اتكشفت، أي مزايدة أو هندلة سرية منك بتتقص على قد اللي معاك.',
    'تعادل الهندلة السرية: الكارت بيرجع للبايع وفلوس ما بتتحركش من حد.',
    'النقط: مجموع قيم المجموعات الكاملة × عددها. 4 بقرات = 800. لو معاك مجموعتين، النقط × 2.',
];


const PRAISE = ['برافو {n}! 👏', 'جامد يا {n}! 🔥', 'صفقة حلوة يا {n}! 💰', 'شاطر يا {n}، كمّل! 🌟', 'عاش يا {n}! 🎉'];
const PRAISE_ME = ['برافو عليك! 👏', 'أنت جامد النهارده! 🔥', 'صفقة حلوة، كمّل! 💰', 'عاش يا بطل! 🎉'];
const TEASE = ['معلش يا {n}، حظ أوفر! 😅', 'يا خسارة يا {n}! 🙈', 'مرة تانية يا {n}، متزعلش 😜', '{n} اتسلّب! 😂'];
const TEASE_ME = ['معلش، حظ أوفر المرة الجاية! 😅', 'اتسلبت! بس لسه الجولة طويلة 💪', 'متزعلش، ردّها في الدور الجاي 😜'];
const WIN_ST = ['🎉', '👏', '🔥', '🏆', '💰'];
const LOSE_ST = ['😅', '🙈', '😜', '😂'];
const pick = <T,>(x: T[]) => x[Math.floor(Math.random() * x.length)];
function who_(text: string, names: string[]) { return names.map((n, i) => ({ n, i })).sort((x, y) => y.n.length - x.n.length).find(x => text.startsWith(x.n))?.i ?? -1; }
function reactionFor(head: string, names: string[]) {
    let win = -1, lose = -1;
    if (head.includes(' كسب ') && head.includes(' من ')) { win = who_(head, names); const t = head.split(' من ').pop()!.replace(/\.$/, ''); lose = names.findIndex(n => t.startsWith(n)); }
    else if (head.includes(' قبل عرض ')) { lose = who_(head, names); const t = head.split(' قبل عرض ')[1]; win = names.map((n, i) => ({ n, i })).sort((x, y) => y.n.length - x.n.length).find(x => t.startsWith(x.n))?.i ?? -1; }
    else if (/ (خد|اشترى) /.test(head)) win = who_(head, names);
    return { win, lose };
}
function speak(_text: string) { return; }
function speakOld(text: string) {
    try {
        const ss = (window as any).speechSynthesis; if (!ss || isMuted()) return;
        const u = new (window as any).SpeechSynthesisUtterance(text.replace(/[^\u0600-\u06FF\s،!؟]/g, ''));
        u.lang = 'ar-EG'; u.rate = 1.05; ss.cancel(); ss.speak(u);
    } catch { /* no voice available */ }
}

type Prog = { pts: number; wins: number; losses: number };
const ZERO: Prog = { pts: 0, wins: 0, losses: 0 };
const levelOf = (pts: number) => Math.floor(pts / 150) + 1;

function Stack({ n, label, hide }: { n: number; label: string; hide?: boolean }) {
    return <div className="k-stack"><span className="k-sbox">{Array.from({ length: Math.min(Math.max(n, 1), 4) }).map((_, k) => <span key={k} className="k-sback" style={{ transform: `translate(${k * 3}px, ${-k * 3}px)` }}>{k === Math.min(Math.max(n, 1), 4) - 1 ? (hide ? '؟' : n) : ''}</span>)}</span><small>{label}</small></div>;
}
function LotCenter({ s }: { s: S }) {
    const ph = s.phase;
    if (ph.t === 'trade') {
        const A = ANIMALS[ph.animal];
        return <div className="k-duel">
            <Stack n={1} hide label={s.players[ph.c].name} />
            <div className="k-lotcard"><span className="k-lotval" title="قيمة الحيوان">{A.v} جنيه</span><Pic a={ph.animal} />{ph.qty > 1 ? <i className="k-qty">×2</i> : null}<b>{A.n}</b><small>كوهاندل!</small></div>
            <Stack n={1} hide label={s.players[ph.d].name} />
        </div>;
    }
    if (ph.t === 'auction' || ph.t === 'sellerChoice' || ph.t === 'buyerChoice') {
        const A = ANIMALS[ph.animal];
        const amt = ph.t === 'auction' ? 0 : ph.amt;
        const who = ph.t === 'auction' ? '' : s.players[ph.buyer].name;
        return <div className="k-auc"><div className="k-lotcard"><span className="k-lotval" title="قيمة الحيوان">{A.v} جنيه</span><Pic a={ph.animal} /><b>{A.n}</b><small>{ph.t === 'auction' ? 'للهندلة' : 'للبيع'}</small></div>
            <div className="k-bidchip">{ph.t !== 'auction' ? <><span className="k-coin">🪙</span><small>{who}</small></> : <small>{ph.mode === 'open' ? 'لسه محدش هندل' : '🤫 هندلات سرية'}</small>}</div></div>;
    }
    return <div className="k-deck" aria-label="الكروت الباقية"><span className="k-back"><b>{s.deck.length}</b><small>كارت</small></span><span className="k-back b2" /><span className="k-back b3" /></div>;
}

function Game({ s, meIdx, dispatch, online, top, bottom, onLeave, reacts, onReact, onChat, unreadChat, onVoice, voiceRec, voiceSecs, callOn, callPeers, callMuted, onCallMute, onAskLeave, undo, onUndo }: { s: S; meIdx: number; dispatch: (a: any) => void; online: boolean; top?: React.ReactNode; bottom?: React.ReactNode; onLeave?: () => void; onAskLeave?: () => void; undo?: { left: number; label: string } | null; onUndo?: () => void; reacts?: Bub[]; onReact?: (e: string) => void; onChat?: () => void; unreadChat?: number; onVoice?: () => void; voiceRec?: 'idle' | 'rec' | 'sending'; voiceSecs?: number; callOn?: boolean; callPeers?: number; callMuted?: boolean; onCallMute?: () => void }) {
    const who = actor(s);
    const turnSeat = s.phase.t === 'over' ? null : s.turn;
    const me = s.players[meIdx];
    const nP = s.players.length;
    const roleOf = (i: number): { t: string; c: string } | null => {
        const q = s.phase as any;
        if (q.t === 'turn' && s.turn === i && s.deck.length > 0) return { t: '👆 بيكشف كارت', c: 'open' };
        if (q.t === 'auction' || q.t === 'sellerChoice' || q.t === 'buyerChoice') {
            if (q.seller === i) return { t: '🪙 البايع', c: 'seller' };
            const lead = q.t === 'auction' ? (q.high ? q.high.p : -1) : q.buyer;
            if (lead === i) return { t: '👑 أعلى سعر', c: 'lead' };
        }
        if (q.t === 'trade') { if (q.c === i) return { t: '⚔️ بيتحدّى', c: 'open' }; if (q.d === i) return { t: '🛡️ متحدَّى', c: 'lead' }; }
        return null;
    };
    const seenRv = useRef<number>(s.reveal ? s.reveal.id : 0);
    const [rv, setRv] = useState<NonNullable<S['reveal']> | null>(null);
    useEffect(() => { if (s.reveal && s.reveal.id !== seenRv.current) { seenRv.current = s.reveal.id; if (s.reveal.c === meIdx || s.reveal.d === meIdx) setRv(s.reveal); } }, [s.reveal]);
    useEffect(() => { if (!rv) return; const t = setTimeout(() => setRv(null), 5500); return () => clearTimeout(t); }, [rv]);
    const undoChip = undo && onUndo && s.phase.t !== 'over' ? <button type="button" className="k-undo" onClick={onUndo} aria-label={'تراجع عن ' + undo.label + ' — باقي ' + undo.left + ' ثانية'}>
        <span className="k-undo-ic">↩</span>
        <span className="k-undo-tx">تراجع <s>{undo.label}</s></span>
        <b className="k-undo-n">{undo.left}</b>
        <i className="k-undo-bar" style={{ width: Math.max(0, Math.min(100, undo.left * 10)) + '%' }} />
    </button> : null;
    const opps = s.players.map((p, i) => ({ p, i })).filter(x => x.i !== meIdx).sort((x, y) => ((x.i - meIdx + nP) % nP) - ((y.i - meIdx + nP) % nP));
    const [muted, setM] = useState(isMuted());
    const prev = useRef<S | null>(null);
    const acct = useAcct();
    const [guestProg, setGuestProg] = useState<Prog>(ZERO);
    const prog: Prog = acct.user ? (acct.prog || ZERO) : guestProg;
    const progRef = useRef(prog);
    progRef.current = prog;
    const setProg = (p: Prog) => { progRef.current = p; if (acct.user) { if (acct.prog) void saveProgress(p); } else setGuestProg(p); };
    const loadProg = () => progRef.current; const saveProg = (_p: Prog) => {};
    const saveNote = acct.user ? (acct.saveState === 'saving' ? 'بيتحفظ…' : acct.saveState === 'saved' ? 'اتحفظ على حسابك: ' + acct.user : acct.saveState === 'error' ? 'مقدرتش أحفظ الرصيد، جرب تاني' : 'حسابك: ' + acct.user) : 'إنت لاعب ضيف: الرصيد مش بيتحفظ. سجّل دخول من القايمة.';
    const [result, setResult] = useState<{ won: boolean; delta: number; before: number; after: number; pts: Prog } | null>(null);
    const sideRef = useRef<HTMLDivElement>(null);
    // the history opens in its own panel pinned outside the board (the board is scaled, so it cannot live inside it):
    // it is sized against the real screen so it never covers the status row or the play buttons
    const [logOpen, setLogOpen] = useState(false);
    const [logBox, setLogBox] = useState<{ top: number; maxHeight: number }>({ top: 8, maxHeight: 200 });
    // the history panel is portaled to the body, so it outranks everything: never let it sit on top of the
    // result screen - the moment the game ends it closes, and the result owns the screen
    useEffect(() => { if (s.phase.t === 'over') setLogOpen(false); }, [s.phase.t]);
    const openLog = () => {
        const pick = (sel: string) => document.querySelector(sel) as HTMLElement | null;
        // every real row at the bottom of the screen: the panel has to stay above all of them
        const rows = ['.kt-act', '.k-bidinfo', '.k-bidbtns', '.k-bidbtn', '.k-passbtn', '.kt-bid', '.kt-res', '.kt-status', '.kt-me', '.k-me', '.k-down']
            .map(pick).filter(Boolean) as HTMLElement[];
        // a row can be display:contents or display:none, so take the topmost real box inside it
        const rowTop = (el: HTMLElement) => {
            if (!el.getClientRects().length) return Infinity;
            const all = [el, ...Array.from(el.querySelectorAll('*'))] as HTMLElement[];
            const tops = all.map(x => x.getBoundingClientRect()).filter(r => r.width > 2 && r.height > 2).map(r => r.top);
            return tops.length ? Math.min.apply(null, tops) : Infinity;
        };
        const tops = rows.map(rowTop).filter(t => t > 30 && isFinite(t));
        const limit = (tops.length ? Math.min.apply(null, tops) : window.innerHeight * 0.6) - 8;
        // the sheet starts under the room header (never over the exit button or the counters) and gets a
        // readable height: a 48px strip with a 764px log was useless.
        const exit = pick('.k-exit');
        const head = pick('.k-head');
        const headBottom = Math.max(exit ? exit.getBoundingClientRect().bottom : 0, head ? head.getBoundingClientRect().bottom : 0);
        const top = Math.max(6, Math.round(headBottom) + 6);
        const room = window.innerHeight - top - 10;
        const maxHeight = Math.max(180, Math.min(room, Math.round(window.innerHeight * 0.8)));
        setLogBox({ top, maxHeight });
        setLogOpen(true);
    };
    useEffect(() => { if (who === meIdx) sideRef.current?.scrollIntoView({ block: 'nearest' }); }, [who, meIdx, s.phase]);
    useEffect(() => { const t = setTimeout(() => say('welcome'), 600); return () => clearTimeout(t); }, []);
    const [toast, setToast] = useState<{ k: number; st: string; txt: string; win: boolean } | null>(null);
    // one panel only at the end: the result panel owns the screen, so the act panel, the log sheet and
    // the duel reveal step aside instead of drawing over each other.
    const overResult = !!(result && s.phase.t === 'over');
    useEffect(() => { if (s.phase.t === 'over') { setLogOpen(false); setRv(null); } }, [s.phase.t]);
    useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), 2600); return () => clearTimeout(t); }, [toast]);
    useEffect(() => {
        const p = prev.current;
        prev.current = s;
        if (!p) return;
        const w = actor(s), pw = actor(p);
        if (s.phase.t === 'over' && p.phase.t !== 'over') {
            const sc = scores(s).map(x => x.pts);
            const won = sc[meIdx] === Math.max(...sc);
            play(won ? 'win' : 'lose');
            const q = scores(s)[meIdx].quartets, cur = loadProg();
            const delta = won ? 100 + 20 * q : -40;
            const np: Prog = { pts: Math.max(0, cur.pts + delta), wins: cur.wins + (won ? 1 : 0), losses: cur.losses + (won ? 0 : 1) };
            saveProg(np); setProg(np);
            setResult({ won, delta: np.pts - cur.pts, before: levelOf(cur.pts), after: levelOf(np.pts), pts: np });
            saveOver({ at: Date.now(), won, pts: np.pts, level: levelOf(np.pts), wins: np.wins, losses: np.losses, board: scores(s).map((x, i) => ({ name: s.players[i].name, pts: x.pts, quartets: x.quartets, me: i === meIdx })) });
            say(won ? 'win' : 'lose', true);
            return;
        }
        if (s.phase.t === 'auction' && p.phase.t !== 'auction' && s.donkeys === p.donkeys) setTimeout(() => playAnimal((s.phase as any).animal), 150);
        const head = s.log[0];
        if (s.donkeys > p.donkeys) { playAnimal(6); say('donkey'); }
        else if (head && head !== p.log[0]) {
            if (head.includes('هندلته السرية')) play('bid');
            else if (head.includes('كشف')) play('flip');
            else if (head.includes('تعادل')) { play('tie'); say('tie'); }
            else if (/دفع|خد |قبل|كسب|اشترى|ببلاش/.test(head)) { play('coin'); if (head.includes('ببلاش')) say('free'); else if (head.includes('كوهاندل')) say('trade'); }
            else if (head.includes('أعلى سعر')) play('gavel');
            {
                const meN = s.players[meIdx] ? s.players[meIdx].name : '';
                if (head.includes('بيهندل بـ')) { /* صمت: بلا جملة زايد */ }
                else if (head.includes('عدّى.')) say('pass');
                else if (head.includes('هيشتري')) say('seller_buys');
                else if (head.includes('زوّد السعر لـ')) say('buyer_raise');
                else if (head.includes('قبل. ')) { /* صمت */ }
                else if (head.includes('تحدّى') && head.includes('بعرض مخفي')) say('challenge');
                else if (head.includes('عرض جديد مخفي') || head.includes('يعرض من تاني')) say('counter');
                else if (head.includes(' كسب ') && head.includes(' من ')) { const parts = head.split(' كسب '); if (meN && parts[0].startsWith(meN)) say('duel_win'); else if (meN && head.endsWith(' من ' + meN + '.')) say('duel_lose'); }
                else if (/ خد .* من /.test(head)) say('sold');
                else if (head.includes('كشف')) say('flip');
            }
            const r = reactionFor(head, s.players.map(x => x.name));
            if (r.win >= 0) {
                const mine = r.win === meIdx, txt = mine ? pick(PRAISE_ME) : pick(PRAISE).replace('{n}', s.players[r.win].name);
                setToast({ k: Date.now(), st: pick(WIN_ST), txt, win: true }); play('cheer'); if (mine) say('won_auction');
                if (r.lose >= 0) setTimeout(() => {
                    const lt = r.lose === meIdx ? pick(TEASE_ME) : pick(TEASE).replace('{n}', s.players[r.lose].name);
                    setToast({ k: Date.now(), st: pick(LOSE_ST), txt: lt, win: false }); play('boo'); if (r.lose === meIdx) say('lost_auction');
                }, 2400);
            }
        }
        {
            const me = s.players[meIdx], pm = p.players[meIdx];
            if (me && pm) {
                if (me.animals.some((n, i) => n === 4 && pm.animals[i] < 4)) setTimeout(() => say('quartet', true), 400);
                else if (me.animals.some((n, i) => n === 3 && pm.animals[i] < 3)) setTimeout(() => say('three_animals'), 400);
                else if (me.money.length > 0 && me.money.every(x => x === 0) && !pm.money.every(x => x === 0)) setTimeout(() => say('no_money'), 400);
                else if (me.animals.reduce((x, y) => x + y, 0) > pm.animals.reduce((x, y) => x + y, 0) && !(head || '').includes('ببلاش')) setTimeout(() => say('bought_animal'), 400);
            }
        }
        if (w === meIdx && pw !== meIdx) setTimeout(() => { play('turn'); if (s.phase.t === 'turn') say('my_turn'); }, 250);
    }, [s]);
    return <div className={"k-app k-game" + (onChat ? " has-fabs" : "") + (TABLE_VIEW ? " kt" : "") + ((s as any).lastA && s.phase.t === 'turn' ? " has-res" : "") + (s.phase.t === 'over' ? " has-over" : "")} dir="rtl" lang="ar" onClickCapture={e =>{ if ((e.target as HTMLElement).closest('button') && !(e.target as HTMLElement).closest('.k-mute')) play('tick'); }}>
        <div className="k-scroll">
        <header className="k-head">
            <div className="k-head-right">
                {onLeave ? <button type="button" className="k-exit k-exitgame" aria-label="خروج من اللعبة" onClick={() => { if (onAskLeave) { onAskLeave(); return; } if (window.confirm('تخرج من اللعبة وترجع للصفحة الرئيسية؟ مش هتكمل دورك.')) onLeave(); }}>✕</button> : null}
            </div>
            <h1 className="k-title">كوهاندل <i>Kuhhandel</i></h1>
            <div className="k-meta"><span>الكروت الباقية: <b>{s.deck.length}</b></span><span>حمير اتكشفت: <b>{s.donkeys}/4</b></span><span className="k-lv">⭐ مستوى <b>{levelOf(prog.pts)}</b> • {prog.pts} نقطة</span>
                {top ? <div className="k-head-room">{top}</div> : null}
                <MusicBtn />
                <button type="button" className="k-mute" aria-label={muted ? 'شغّل الصوت' : 'اكتم الصوت'} onClick={() => { setMuted(!muted); setM(!muted); }}>{muted ? '🔇' : '🔊'}</button></div>
        </header>
        <ReactBubbles list={reacts || []} />
        {result ? <div className={'k-result ' + (result.won ? 'is-win' : 'is-lose')} role="dialog" aria-label="نتيجة اللعبة">
            <div className="k-trophy">{result.won ? '🏆' : '🎖️'}</div>
            <h2>{result.won ? 'مبروك! أنت الفايز' : 'خسرت المرة دي'}</h2>
            {s.phase.t === 'over' ? <ul className="k-result-scores" aria-label="الترتيب النهائي">{scores(s).map((x, i) => ({ ...x, i })).sort((a, b) => b.pts - a.pts).map((x, r) => <li key={x.i} className={r === 0 ? 'is-first' : ''}><span>{r === 0 ? '🏆 ' : ''}{av(x.i)} {s.players[x.i].name}</span><b>{x.pts}</b><small>{x.quartets} مجموعة</small></li>)}</ul> : null}
            <p className="k-ruleline">النتيجة بتحسب المجموعات الكاملة بس: مجموع قيم المجموعات الكاملة × عددها. 4 بقرات = 800، ولو معاك مجموعتين النقط × 2. الفلوس لوحدها مش بتتحسب.</p>
            <p className="k-delta">{result.delta > 0 ? '+' + result.delta + ' نقطة مكافأة' : result.delta < 0 ? result.delta + ' نقطة' : 'نقاط حسابك صفر، مفيش حاجة تتخصم'}</p>
            <p>نقاط حسابك: <b>{result.pts.pts}</b> نقطة • مستوى <b>{result.after}</b>{result.after > result.before ? ' ⬆️ طلعت مستوى!' : result.after < result.before ? ' ⬇️ نزلت مستوى' : ''}</p>
            <small>{result.pts.wins} فوز • {result.pts.losses} خسارة </small>
            <small>{saveNote}</small>
            <button type="button" className="k-btn primary" onClick={() => setResult(null)}>تمام</button>
        </div> : null}
        {rv ? <div className="kt-reveal" role="dialog" aria-label="نتيجة الكوهاندل" onClick={() => setRv(null)}>
            <div className="kt-rv-card">
                <div className="kt-rv-title">⚔️ {rv.c === meIdx ? 'أنت تحدّيت ' + s.players[rv.d].name : rv.d === meIdx ? s.players[rv.c].name + ' تحدّاك' : s.players[rv.c].name + ' تحدّى ' + s.players[rv.d].name}</div>
                <div className="kt-rv-an"><span>{ANIMALS[rv.animal].e}</span> {arAnimal(ANIMALS[rv.animal].n, rv.qty)}</div>
                <div className="kt-rv-sides">
                    <div className={'kt-rv-side' + (rv.winner === rv.c ? ' win' : '')}><b>{s.players[rv.c].name}</b><small>المتحدّي</small><i>حط <CardBacks n={rv.cn} /> <span className="kt-rv-cnt">{arNotes(rv.cn)}</span></i></div>
                    <span className="kt-rv-vs">ضد</span>
                    <div className={'kt-rv-side' + (rv.winner === rv.d ? ' win' : '')}><b>{s.players[rv.d].name}</b><small>المتحدَّى</small><i>{rv.accepted ? 'قبل العرض' : <><span className="kt-rv-cnt">حط {arNotes(rv.dn)}</span> <CardBacks n={rv.dn} /></>}</i></div>
                </div>
                {typeof rv.paidC === 'number' ? (rv.accepted ? <div className="kt-rv-paid">دفع {s.players[rv.c].name}: <b>{rv.paidC}</b> • دفع {s.players[rv.d].name}: <b>{rv.paidD || 0}</b></div>
                    : <div className="kt-rv-paid">{s.players[rv.c].name} حط <b>{rv.paidC}</b> • {s.players[rv.d].name} حط <b>{rv.paidD || 0}</b>{rv.tie ? null : ' • اتبدلوا الفلوس'}</div>) : null}
                <div className="kt-rv-win">🏆 {s.players[rv.winner].name} كسب {arAnimal(ANIMALS[rv.animal].n, rv.qty)}</div>
                {rv.tie ? <div className="kt-rv-tie">تعادل: المتحدّي بياخد الحيوان ومفيش فلوس اتحركت</div> : null}
                <small className="kt-rv-hint">دوس عشان تكمل</small>
            </div>
        </div> : null}
        {toast ? <div key={toast.k} className={'k-toast ' + (toast.win ? 'is-win' : 'is-lose')} role="status"><span className="k-sticker">{toast.st}</span><b>{toast.txt}</b></div> : null}
        {TABLE_VIEW ? <>
            {s.phase.t !== 'over' ? <div className={'kt-table n' + opps.length + (['auction', 'sellerChoice', 'buyerChoice'].includes((s.phase as any).t) || ((s.phase as any).t === 'turn' && s.deck.length > 0) ? ' has-bid' : '')}>
                <div className={'kt-felt' + (s.phase.t === 'turn' && s.turn === meIdx && s.deck.length > 0 ? ' is-tappable' : '')}
                    onClick={s.phase.t === 'turn' && s.turn === meIdx && s.deck.length > 0 ? () => dispatch({ type: 'auction' }) : undefined}
                    role={s.phase.t === 'turn' && s.turn === meIdx && s.deck.length > 0 ? 'button' : undefined}
                    aria-label={s.phase.t === 'turn' && s.turn === meIdx && s.deck.length > 0 ? 'دوس على الكارت عشان تبيعه' : undefined}>
                    <LotCenter s={s} />
                </div>
                    {s.phase.t === 'turn' && s.deck.length > 0 ? s.turn === meIdx
                        ? <button type="button" className="kt-status is-tap kt-drawbtn" onClick={() => dispatch({ type: 'auction' })}><small>الدور عليك</small><b>اسحب كارت للبيع</b></button>
                        : <div className="kt-status" role="status"><small>الدور على {s.players[s.turn].name}</small><b>بيكشف كارت</b></div> : null}
                {opps.map(({ p, i }, idx) => { const bl0 = (s as any).bluff; const eye0 = !!(bl0 && bl0.p === i && Date.now() < bl0.until); return <div key={i} className={'kt-seat t' + opps.length + '-' + idx + (who === i ? ' is-turn' : '') + (roleOf(i) ? ' is-' + roleOf(i)!.c : '') + (eye0 ? ' is-blown' : '')}>
                    <div className="kt-snm"><span className="kt-av" aria-hidden="true"><PersonIcon /></span><b>{p.name}</b>{eye0 ? <span className="kt-eye" title="فلوسه مكشوفة للكل">👁 {sum(p.money)}</span> : null}{!roleOf(i) && turnSeat === i ? <em>دوره</em> : null}</div>
                    {roleOf(i) ? <div className={'kt-role r-' + roleOf(i)!.c}>{roleOf(i)!.t}</div> : null}
                    <div className="kt-smeta">{(() => { const bl = (s as any).bluff; const eye = !!(bl && bl.p === i && Date.now() < bl.until); return eye ? '👁 💵 ' + sum(p.money) + ' جنيه' : '' })()}{online && !p.human ? (p.animals.some(n => n > 0) ? ' • 🤖' : '🤖') : ''}</div>
                    <div className="kt-count"><b>{p.animals.reduce((x, y) => x + y, 0)}</b> كارت</div>
                    <Badges animals={p.animals} />
                </div> })}
            </div> : null}
            <div className="kt-side">
            {['auction', 'sellerChoice', 'buyerChoice'].includes((s.phase as any).t) || !s.msg ? null : <p className="kt-msg" role="status">{s.msg}</p>}
            {(() => { const ph = s.phase as any;
                if (ph.t !== 'auction' && ph.t !== 'sellerChoice' && ph.t !== 'buyerChoice') return null;
                const sellerName = s.players[ph.seller].name;
                const line = ph.t === 'auction' ? (ph.mode === 'open' ? (ph.high ? 'أعلى هندلة: ' + ph.high.amt + ' جنيه من ' + s.players[ph.high.p].name : 'لسه محدش هندل') : '🤫 هندلات سرية') : 'أعلى سعر: ' + s.players[ph.buyer].name + ' • ' + ph.amt + ' جنيه';
                return <div className="kt-bid" role="status"><small>🪙 البايع: <u>{sellerName}</u></small><b>{line}</b></div>; })()}
            {(() => { const ph = s.phase as any; const la = (s as any).lastA;
                if (!la || ph.t === 'auction' || ph.t === 'sellerChoice' || ph.t === 'buyerChoice') return null;
                return <div className="kt-bid kt-res" role="status">
                    <b>الفايز: {s.players[la.winner].name} دفع {la.paidW}</b>
                    <b>{la.loser < 0 ? 'محدش دفع حاجة' : 'الخاسر: ' + s.players[la.loser].name + ' دفع ' + la.paidL + (la.paidW > 0 ? ' واستلم ' + la.paidW : '')}</b>
                </div>; })()}
            <div className="kt-act">{overResult ? null : <>{undoChip}<Human s={s} dispatch={dispatch} meIdx={meIdx} online={online} /></>}</div>
            </div>
            <div className={'kt-me kt-mebar' + (who === meIdx ? ' is-turn' : '') + (roleOf(meIdx) ? ' is-' + roleOf(meIdx)!.c : '')}>
                <div className="kt-mecard">
                    <div className="kt-menm"><span className="kt-av" aria-hidden="true"><PersonIcon /></span><b>{me.name}</b>{roleOf(meIdx) ? <em className={'kt-role r-' + roleOf(meIdx)!.c}>{roleOf(meIdx)!.t}</em> : turnSeat === meIdx ? <em>دورك</em> : null}{(() => { const bl = (s as any).bluff; const eye = !!(bl && bl.p === meIdx && Date.now() < bl.until) || (((s.phase as any).noOver || []) as number[]).includes(meIdx); return eye ? <span className="kt-eye" title="فلوسك مكشوفة للكل">👁 {sum(me.money)}</span> : null })()}</div>
                    <MyHand animals={me.animals} />
                    <span className="kt-money">فلوسك: <b>{sum(me.money)}</b> جنيه</span>
                    <span className="kt-mecount">معاك <b>{me.animals.reduce((x, y) => x + y, 0)}</b> كارت</span>
                </div>
                <div className="kt-moneylow">
                    <Chips money={me.money} />
                    {onReact && !overResult ? <div className="k-reactrow" role="group" aria-label="إيموشن">{REACTS.map(e => <button key={e} type="button" aria-label={'ابعت ' + e} onClick={() => onReact(e)}>{e}</button>)}</div> : null}
                </div>
            </div>
            <div className="k-down kt-down">
                {bottom}
                <button type="button" className="k-logbtn" onClick={openLog}>اللي حصل</button>
                <details className="k-rules"><summary>القواعد</summary><ul>{RULES.map(r => <li key={r}>{r}</li>)}</ul></details>
            </div>
        </> : <>
            <section className={'k-table n' + opps.length}>
                <div className="k-felt"><LotCenter s={s} /></div>
                {opps.map(({ p, i }, idx) => <div key={i} className={'k-opp k-seat seat' + opps.length + '-' + idx + (who === i ? ' is-turn' : '')}>
                    <div className="k-name"><span className="k-av">{av(i)}</span>{p.name}{turnSeat === i ? <em>دوره</em> : null}</div>
                    <div className="k-dim">{online && !p.human ? 'كمبيوتر' : ''}</div>
                    <Badges animals={p.animals} />
                </div>)}
            </section>
            <div className="k-side" ref={sideRef}>
                <p className="k-msg" role="status">{s.msg}</p>
                {overResult ? null : <>{undoChip}<Human s={s} dispatch={dispatch} meIdx={meIdx} online={online} /></>}
                <section className={'k-me' + (who === meIdx ? ' is-turn' : '')}>
                    <div className="k-name"><span className="k-av big">{av(meIdx)}</span>{me.name}{turnSeat === meIdx ? <em>دورك</em> : null}</div>
                    <Badges animals={me.animals} big />
                    {onReact && !overResult ? <div className="k-reactrow" role="group" aria-label="إيموشن">{REACTS.map(e => <button key={e} type="button" aria-label={'ابعت ' + e} onClick={() => onReact(e)}>{e}</button>)}</div> : null}
                    <div className="k-money k-mine"><span>فلوسك: <b>{sum(me.money)}</b> جنيه</span><Chips money={me.money} /></div>
                </section>
            </div>
            <div className="k-down">
                {bottom}
                <button type="button" className="k-logbtn" onClick={openLog}>اللي حصل</button>
                <details className="k-rules"><summary>القواعد</summary><ul>{RULES.map(r => <li key={r}>{r}</li>)}</ul></details>
            </div>
        </>}
        </div>
        {!overResult && (onChat || onVoice) ? <div className={'k-dock' + (callOn ? ' has-call' : '')}>
            <div className="k-dock-money"><span>فلوسك: <b>{sum(me.money)}</b> جنيه</span><Chips money={me.money} /></div>
            {onChat ? <button type="button" className="k-chatfab" aria-label="افتح الشات" title="الشات" onClick={onChat}><ChatIcon />{unreadChat ? <b>{unreadChat}</b> : null}</button> : null}
            {onVoice ? <button type="button" className={'k-voicefab' + (voiceRec === 'rec' || callOn ? ' is-rec' : '')} aria-label={voiceRec === 'rec' ? 'وقف التسجيل وابعت' : callOn ? 'اقفل المكالمة الصوتية' : 'مكالمة صوت مباشرة مع اللاعبين'} title={callOn ? 'اقفل المكالمة' : 'مكالمة صوت مباشرة'} disabled={voiceRec === 'sending'} onClick={onVoice}>{voiceRec === 'rec' ? `⏹ ${voiceSecs || 0}` : voiceRec === 'sending' ? '…' : <><PhoneIcon />{callOn && callPeers ? <b>{callPeers}</b> : null}</>}</button> : null}
            {callOn && onCallMute ? <button type="button" className={'k-mutfab' + (callMuted ? ' is-off' : '')} aria-label={callMuted ? 'شغّل المايك' : 'اكتم المايك'} title={callMuted ? 'شغّل المايك' : 'اكتم المايك'} onClick={onCallMute}>{callMuted ? '🔇' : '🎙️'}</button> : null}
        </div> : null}
        {logOpen ? createPortal(<div className="k-logpanel" role="dialog" aria-label="اللي حصل" style={{ top: logBox.top, maxHeight: logBox.maxHeight }} onClick={e => e.stopPropagation()}>
            <div className="k-logpanel-head"><b>اللي حصل</b><button type="button" className="k-logclose" aria-label="اقفل" onClick={() => setLogOpen(false)}>✕</button></div>
            <ol>{s.log.slice(0, 20).map((l, i) => <li key={i}>{l}</li>)}</ol>
        </div>, document.body) : null}
    </div>;
}

// the finished game survives a reload: the result screen comes back instead of the home page
const OVER_KEY = 'kh-over-v1';
type OverRec = { at: number; won: boolean; pts: number; level: number; wins: number; losses: number; board: { name: string; pts: number; quartets: number; me: boolean }[] };
function saveOver(r: OverRec) { try { localStorage.setItem(OVER_KEY, JSON.stringify(r)); } catch { /* ignore */ } }
function loadOver(): OverRec | null { try { const x = JSON.parse(localStorage.getItem(OVER_KEY) || 'null'); if (x && x.at && Array.isArray(x.board) && Date.now() - x.at < 6 * 3600 * 1000) return x; } catch { /* ignore */ } return null; }
function clearOver() { try { localStorage.removeItem(OVER_KEY); } catch { /* ignore */ } }
const SAVE_KEY = 'kh-solo-v1';
function loadSaved(): { s: S; n: number } | null {
    try { const x = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); if (x && x.s && x.s.players && x.s.phase && x.s.phase.t !== 'over') return x; } catch { /* ignore */ }
    return null;
}
function autoSaved(): { s: S; n: number } | null { const x = loadSaved(); return x && (x as any).at && Date.now() - (x as any).at < 6 * 3600 * 1000 ? x : null; }
const OKEY = 'kh-online-v1';
type OSave = { role: 'host' | 'guest'; code: string; pid: string; name: string; at: number; s?: S; roster?: string[]; n?: number };
function loadOnline(): OSave | null {
    try { const x = JSON.parse(localStorage.getItem(OKEY) || 'null'); if (x && x.code && x.pid && Date.now() - (x.at || 0) < 2 * 3600 * 1000) return x; } catch { /* ignore */ }
    return null;
}
const clearOnline = () => { try { localStorage.removeItem(OKEY); } catch { /* ignore */ } };
// a page that was reloaded out from under a running online game (new build, tab thrown out of memory)
// rejoins the same room by itself: the table comes back instead of a "continue" card on the home page
function autoOnline(): OSave | null {
    try { sessionStorage.removeItem('kh-auto-upd'); } catch { /* ignore */ }
    // any load with a room saved in the last 2 hours walks straight back into that room: a paused session, a lost
    // connection or a reloaded tab never lands the player on the home page with a "continue" card
    return loadOnline();
}
const clearSaved = () => { try { localStorage.removeItem(SAVE_KEY); } catch { /* ignore */ } };
// browsers only allow their own generic "leave this page?" prompt, so it is armed while a game is running
function useLeaveGuard(active: boolean) {
    useEffect(() => {
        if (!active) return;
        const h = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ''; return ''; };
        window.addEventListener('beforeunload', h);
        return () => window.removeEventListener('beforeunload', h);
    }, [active]);
}

// the plainest legal move for a bot in each phase: only used when its own choice never lands
function plainMove(s: S, w: number): any {
    const p = s.phase;
    if (p.t === 'turn') return { type: 'auction' };
    if (p.t === 'auction') return { type: 'pass' };
    if (p.t === 'sellerChoice') return { type: 'sellerTake' };
    if (p.t === 'buyerChoice') return { type: 'buyerAccept' };
    if (p.t === 'trade') return { type: 'accept' };
    return { type: 'pass' };
}

function Solo({ onExit, n = 3, resume }: { onExit: () => void; n?: number; resume?: S }) {
    const [s, dispatch0] = useReducer((st: S, a: any) => a.type === 'reset' ? newGame(a.names) : a.type === 'restore' ? a.s : reduce(st, a), undefined, () => resume || newGame(['أنت', ...pickBots(n)]));
    useEffect(() => { clearOver(); }, []);
    const namesRef = useRef<string[]>(s.players.map(p => p.name));
    const [sure, setSure] = useState(false);
    // the ✕ asks the same question as the room's ✕: a real dialog in the page, not the browser's own confirm
    // (some browsers and in-app views drop window.confirm without a trace, and the button then looks dead)
    const [leaveAsk, setLeaveAsk] = useState(false);
    
    const startFresh = () => { setSure(false); clearOver(); const nn = ['أنت', ...pickBots(n)]; namesRef.current = nn; dispatch0({ type: 'reset', names: nn } as any); };
    const newRound = () => { if (s.phase.t !== 'over') { setSure(true); return; } startFresh(); };
    // «تراجع»: the last move the player made stays takeable for ten seconds
    const [undo, setUndo] = useState<{ s: S; label: string; until: number } | null>(null);
    const [, tick] = useState(0);
    useEffect(() => {
        if (!undo) return;
        const iv = setInterval(() => { if (Date.now() >= undo.until) setUndo(null); else tick(x => x + 1); }, 250);
        return () => clearInterval(iv);
    }, [undo]);
    const UNDOABLE: Record<string, string> = { bid: 'الهندلة', pass: 'العدّي', sellerTake: 'البيع', sellerBuy: 'الشراء', buyerAccept: 'الموافقة على السعر', buyerRaise: 'رفع السعر' };
    const dispatch = (a: any) => {
        if (a.type === 'restore' || a.type === 'reset') { setUndo(null); dispatch0(a); return; }
        const mine = a.by !== undefined ? a.by === 0 : actor(s) === 0;
        // a new move of mine restarts the ten seconds on the latest move; other players' moves leave it running
        if (mine && UNDOABLE[a.type]) setUndo({ s, label: UNDOABLE[a.type], until: Date.now() + 10000 });
        dispatch0(a);
    };
    const doUndo = () => { const u = undo; if (!u) return; setUndo(null); dispatch0({ type: 'restore', s: u.s } as any); };
    const undoLeft = undo ? Math.max(0, Math.ceil((undo.until - Date.now()) / 1000)) : 0;
    useLeaveGuard(s.phase.t !== 'over');
    useEffect(() => { try { if (s.phase.t === 'over') clearSaved(); else localStorage.setItem(SAVE_KEY, JSON.stringify({ s, n, at: Date.now() })); } catch { /* ignore */ } }, [s]);
    const who = actor(s);
    const [hold, setHold] = useState(false);
    const rvId = s.reveal ? s.reveal.id : 0;
    const rvSeen = useRef(rvId);
    useEffect(() => { if (rvId === rvSeen.current) return; rvSeen.current = rvId; if (!s.reveal || (s.reveal.c !== 0 && s.reveal.d !== 0)) return; setHold(true); const t = setTimeout(() => setHold(false), 5600); return () => clearTimeout(t); }, [rvId]);
    // the table never freezes: if a bot's move does not land in time the watchdog fires it again,
    // and after two silent tries it plays a plain legal move for that bot itself
    const idleAt = useRef(Date.now());
    const kicks = useRef(0);
    const sigRef = useRef('');
    const sig = JSON.stringify([s.deck.length, s.turn, s.phase, s.emptyTurns, s.players.map(p => [p.money, p.animals])]);
    useEffect(() => { if (sig === sigRef.current) return; sigRef.current = sig; idleAt.current = Date.now(); kicks.current = 0; }, [sig]);
    useEffect(() => { if (!hold) return; const t = setTimeout(() => setHold(false), 9000); return () => clearTimeout(t); }, [hold]);
    useEffect(() => {
        if (who === null || who === 0 || hold) return;
        const ms = s.phase.t === 'trade' ? 2600 : 1600;
        const t = setTimeout(() => { try { dispatch({ ...aiAct(s, who) }); } catch (e) { console.log('[watchdog] bot act threw', e); } }, ms);
        const iv = setInterval(() => {
            if (Date.now() - idleAt.current < ms + 3000) return;
            kicks.current++;
            console.log('[watchdog] bot ' + s.players[who].name + ' did not move in ' + s.phase.t + ' for ' + (Date.now() - idleAt.current) + 'ms (try ' + kicks.current + ')');
            idleAt.current = Date.now();
            try { dispatch(kicks.current <= 2 ? { ...aiAct(s, who) } : plainMove(s, who)); } catch (e) { console.log('[watchdog] plain move threw', e); }
        }, 1000);
        return () => { clearTimeout(t); clearInterval(iv); };
    }, [s, who, hold]);
    const [reacts, setReacts] = useState<Bub[]>([]);
    const pushReact = (nm: string, emoji: string) => {
        const id = Math.random().toString(36).slice(2);
        setReacts(l => [...l, { id, name: nm, emoji }].slice(-4));
        setTimeout(() => setReacts(l => l.filter(x => x.id !== id)), 3200);
    };
    const onReact = (emoji: string) => {
        pushReact('أنت', emoji);
        if (Math.random() < .55) {
            const i = 1 + Math.floor(Math.random() * Math.max(1, s.players.length - 1));
            const nm = s.players[i] ? s.players[i].name : 'كمبيوتر';
            setTimeout(() => pushReact(nm, REACTS[Math.floor(Math.random() * REACTS.length)]), 1300);
        }
    };
    // names are fixed when a game starts: whatever happens to the state, the table keeps showing the same ones
    const sShown: S = namesRef.current.length === s.players.length ? { ...s, players: s.players.map((p, i) => (p.name === namesRef.current[i] ? p : { ...p, name: namesRef.current[i] })) } : s;
    return <>
        <Game s={sShown} meIdx={0} dispatch={dispatch} online={false} onLeave={onExit} onAskLeave={() => setLeaveAsk(true)} undo={undo && s.phase.t !== 'over' ? { left: undoLeft, label: undo.label } : null} onUndo={doUndo} reacts={reacts} onReact={onReact} bottom={<div className="k-row"><button type="button" className="k-btn small" onClick={newRound}>ابدأ لعبة جديدة</button><button type="button" className="k-btn small" onClick={onExit}>القايمة</button></div>} />
        {leaveAsk ? <div className="k-modalback" role="dialog" aria-modal="true" aria-label="تأكيد الخروج">
            <div className="k-modal" dir="rtl">
                <h3>متأكد إنك عايز تخرج؟</h3>
                <p className="k-hint">هتخرج من اللعبة وترجع للصفحة الرئيسية. مش هتكمل دورك.</p>
                <div className="k-row"><button type="button" className="k-btn primary" onClick={() => { setLeaveAsk(false); onExit(); }}>متأكد، اخرج</button><button type="button" className="k-btn" onClick={() => setLeaveAsk(false)}>إلغاء</button></div>
            </div>
        </div> : null}
        {sure ? <div className="k-confirm" role="dialog" aria-label="لعبة جديدة"><div className="k-confirm-card">
            <p className="k-confirm-q">تخرج من اللعبة الحالية وتبدأ لعبة جديدة؟</p>
            <div className="k-row"><button type="button" className="k-btn primary" onClick={startFresh}>نعم</button><button type="button" className="k-btn" onClick={() => setSure(false)}>لا</button></div>
        </div></div> : null}
    </>;
}

type Lobby = { pid: string; name: string }[];

type Msg = { id: string; pid: string; name: string; text?: string; audio?: string; dur?: number; at: number; to?: string[] };
const REACTS = ['👍', '😂', '😮', '😭', '😡', '🎉', '👏', '🔥', '😎', '🤔'];
type Bub = { id: string; name: string; emoji: string };

function ReactBubbles({ list }: { list: Bub[] }) {
    return <div className="k-reacts" aria-live="polite">{list.map(b => <div key={b.id} className="k-reactbub"><span>{b.emoji}</span><b>{b.name}</b></div>)}</div>;
}

function ReactBar({ onPick }: { onPick?: (e: string) => void }) {
    const [open, setOpen] = useState(false);
    if (!onPick) return null;
    return <div className="k-reactbar">
        <button type="button" className="k-reactbtn" aria-label="ابعت إيموشن للاعبين" onClick={() => setOpen(o => !o)}>😊</button>
        {open ? <div className="k-reactpick" role="menu">{REACTS.map(e => <button key={e} type="button" role="menuitem" aria-label={'إيموشن ' + e} onClick={() => { onPick(e); setOpen(false); }}>{e}</button>)}</div> : null}
    </div>;
}

const hhmm = (at: number) => { const d = new Date(at); const h = d.getHours(); return `${h % 12 === 0 ? 12 : h % 12}:${String(d.getMinutes()).padStart(2, '0')} ${h < 12 ? 'ص' : 'م'}`; };

// the room chat: a fixed panel over the board, so opening it never moves anything underneath it
function ChatPanel({ open, onOpen, onClose, msgs, me, onText, onVoice, rec, secs, note, others = [], fab = false }: {
    open: boolean; onOpen: () => void; onClose: () => void;
    msgs: Msg[]; me: string; onText: (t: string, to: string[]) => void; onVoice: () => void;
    rec: 'idle' | 'rec' | 'sending'; secs: number; note: string;
    others?: { pid: string; name: string }[]; fab?: boolean;
}) {
    const [draft, setDraft] = useState('');
    const [to, setTo] = useState<string[]>([]);
    const list = useRef<HTMLDivElement>(null);
    const box = useRef<HTMLDivElement>(null);
    const shown = msgs.filter(m => !m.to || !m.to.length || m.pid === me || m.to.includes(me));
    const toBottom = () => { const el = list.current; if (el) el.scrollTop = el.scrollHeight; };
    useEffect(() => { if (!open) return; toBottom(); const t = setTimeout(toBottom, 80); return () => clearTimeout(t); }, [open, shown.length, rec]);
    // the on-screen keyboard shrinks the view: lift the panel by however much it covers, and keep the newest
    // message and the field in sight
    useEffect(() => {
        if (!open) return;
        const vv = window.visualViewport, el = box.current;
        if (!vv || !el) return;
        const upd = () => { const kb = Math.max(0, Math.round(window.innerHeight - vv.height - (vv.offsetTop || 0))); el.style.setProperty('--kb', kb + 'px'); toBottom(); };
        vv.addEventListener('resize', upd); vv.addEventListener('scroll', upd); upd();
        return () => { vv.removeEventListener('resize', upd); vv.removeEventListener('scroll', upd); };
    }, [open]);
    const send = () => { const t = draft.trim(); if (!t) return; onText(t, to); setDraft(''); setTimeout(toBottom, 40); };
    if (!open) return fab ? <button type="button" className="k-chatfab k-chatfab-solo" aria-label="افتح الشات" title="الشات" onClick={onOpen}><ChatIcon /></button> : null;
    return <>
        <div className="k-chatscrim" onClick={onClose} />
        <div className="k-chatpanel" ref={box} dir="rtl" lang="ar" role="dialog" aria-label="شات الغرفة">
            <div className="k-chead"><span className="k-chead-t"><ChatIcon /> الشات</span>
                <button type="button" className="k-cclose" aria-label="اقفل الشات" onClick={onClose}>✕</button>
            </div>
            {others.length ? <div className="k-chat-to">
                <button type="button" className={'k-chip' + (to.length ? '' : ' is-on')} onClick={() => setTo([])}>الكل</button>
                {others.map(o => <button key={o.pid} type="button" className={'k-chip' + (to.includes(o.pid) ? ' is-on' : '')}
                    onClick={() => setTo(v => v.includes(o.pid) ? v.filter(x => x !== o.pid) : [...v, o.pid])}>{o.name}</button>)}
            </div> : null}
            <div className="k-chat-list" ref={list} aria-live="polite">
                {shown.length ? shown.map(m => <div key={m.id} className={'k-cmsg' + (m.pid === me ? ' is-me' : '')}>
                    <div className="k-cmeta"><b>{m.name}</b><time>{hhmm(m.at)}</time></div>
                    {m.audio
                        ? <audio className="k-chat-audio" controls preload="metadata" src={m.audio} />
                        : <p className="k-ctext">{m.text}</p>}
                </div>) : <p className="k-hint">لسه مفيش كلام. ابدأ انت.</p>}
            </div>
            {note ? <p className="k-hint k-err" role="alert">{note}</p> : null}
            <div className="k-chat-in">
                <input className="k-input k-cinput" value={draft} maxLength={200} placeholder={to.length ? 'رسالة خاصة…' : 'اكتب رسالة…'} aria-label="رسالة" autoComplete="off"
                    onChange={e => setDraft(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); send(); } }} />
                <button type="button" className="k-btn primary k-csend" disabled={!draft.trim()} onClick={send}>ابعت</button>
                <button type="button" className={'k-btn k-mic' + (rec === 'rec' ? ' is-rec' : '')} disabled={rec === 'sending'}
                    aria-label={rec === 'rec' ? 'وقف التسجيل' : 'سجّل رسالة صوتية'} onClick={onVoice}>
                    {rec === 'rec' ? <b className="k-recdot">{secs}</b> : rec === 'sending' ? '…' : <MicIcon />}
                </button>
            </div>
        </div>
    </>;
}

function Online({ role, name, code, onExit: onExit0, advertise, autoStart, noRooms, onFail, showCode = true, typed, resume }: { role: 'host' | 'guest'; name: string; code: string; onExit: () => void; advertise?: boolean; autoStart?: boolean; noRooms?: boolean; onFail?: () => void; showCode?: boolean; typed?: boolean; resume?: OSave }) {
    const onExit = () => { clearOnline(); onExit0(); };
    const topic = topicFor(code);
    const pid = useRef(resume?.pid || makePid()).current;
    const resumed = useRef(role === 'host' && resume && resume.s ? settle(resume.s) : null).current;
    const lastAd = useRef(0);
    const [conn, setConn] = useState(false);
    const [stuck, setStuck] = useState(false);
    useEffect(() => { clearOver(); }, []);
    const [lobby, setLobby] = useState<Lobby>(role === 'host' ? [{ pid, name }] : []);
    const [bots, setBots] = useState(0);
    const [s, setS] = useState<S | null>(resumed);
    const [roster, setRoster] = useState<string[]>(resumed && resume ? resume.roster || [] : []);
    const meSeat = roster.indexOf(pid);
    // a guest who just walked in: no table until the server's own snapshot and my seat in it, so no wrong money on screen
    const [seatLate, setSeatLate] = useState(false);
    // the room finished or has no seat for this player: say it in plain words instead of hanging on a dead table
    const [roomOver, setRoomOver] = useState(false);
    const overRef = useRef(false);
    const [noSeat, setNoSeat] = useState(false);
    useEffect(() => { if (meSeat >= 0) { setSeatLate(false); return; } const t = setTimeout(() => setSeatLate(true), 4000); return () => clearTimeout(t); }, [meSeat]);
    const [tblReady, setTblReady] = useState(false);
    useEffect(() => { if (!s || meSeat < 0) { setTblReady(false); return; } const t = setTimeout(() => setTblReady(true), 700); return () => clearTimeout(t); }, [!!s, meSeat]);
    const [pending, setPending] = useState(false);
    const sRef = useRef<S | null>(resumed);
    const rosterRef = useRef<string[]>(resumed && resume ? resume.roster || [] : []);
    const lobbyRef = useRef<Lobby>(lobby);
    const seen = useRef(new Set<string>());
    const nRef = useRef(resumed && resume ? (resume.n || 0) + 1000 : 0);
    const lastN = useRef(0);
    const lastStateAt = useRef(Date.now());
    const cid = useRef(0);
    // one id per page session, so a reload cannot make the host read new moves as repeats of the old ones
    const sess = useRef(Math.random().toString(36).slice(2, 10)).current;
    const pubRef = useRef<null | (() => void)>(null);
    // the last move that has not been confirmed by the board yet, so a rebuilt link can send it again
    const resendRef = useRef<null | (() => void)>(null);
    const pubLobbyRef = useRef<null | (() => void)>(null);
    // last time each player was heard from: a seat whose phone is gone must never freeze the table
    const seenAt = useRef(new Map<string, number>());
    const markSeen = (p: string) => { if (p) seenAt.current.set(p, Date.now()); };
    const startedRef = useRef(!!resumed);

    // room chat: plain text messages ride the same relay, voice notes ride it as attachments
    const [msgs, setMsgs] = useState<Msg[]>([]);
    const [unread, setUnread] = useState(0);
    const [rec, setRec] = useState<'idle' | 'rec' | 'sending'>('idle');
    const [recSecs, setRecSecs] = useState(0);
    const [chatNote, setChatNote] = useState('');
    const [chatOn, setChatOn] = useState(false);
    const [bubs, setBubs] = useState<Bub[]>([]);
    const pushBub = (nm: string, emoji: string) => {
        const id = 'r' + Math.random().toString(36).slice(2);
        setBubs(l => [...l, { id, name: nm, emoji }].slice(-4));
        setTimeout(() => setBubs(l => l.filter(x => x.id !== id)), 3200);
    };
    const chatOpen = useRef(false);
    const chatIds = useRef(new Set<string>());
    const recRef = useRef<null | { mr: MediaRecorder; stream: MediaStream; timer: any }>(null);
    const recStart = useRef(0);
    const dead = useRef(false);
    const [live, setLive] = useState(false);
    const [livePeers, setLivePeers] = useState(0);
    const [liveMuted, setLiveMuted] = useState(false);
    const liveRef = useRef<ReturnType<typeof makeLiveCall> | null>(null);
    const toggleMute = () => {
        const lc = liveRef.current;
        if (!lc || !lc.active) return;
        lc.setMuted(!lc.muted);
        setLiveMuted(lc.muted);
    };
    const toggleCall = async () => {
        if (liveRef.current && liveRef.current.active) {
            liveRef.current.stop(); liveRef.current = null;
            setLive(false); setLivePeers(0); setLiveMuted(false);
            return;
        }
        const st = sRef.current;
        const others = st ? st.players.filter((x, i) => x.human && rosterRef.current[i] && rosterRef.current[i] !== pid).length : 0;
        if (!others) { setChatNote('مفيش لاعبين بشر تانيين في الغرفة دلوقتي.'); return; }
        try {
            const lc = makeLiveCall({
                pid, name: myName(),
                post: (o: any) => sendRetry(topic, o, 2),
                onPeers: n => { setLivePeers(n); },
            });
            liveRef.current = lc;
            await lc.start();
            setLive(true);
        } catch (e: any) {
            liveRef.current = null; setLive(false); setLiveMuted(false);
            const n = e && e.name;
            setChatNote(n === 'NotAllowedError' || n === 'SecurityError'
                ? 'المتصفح رفض المايك. اسمح بالوصول للمايك من إعدادات المتصفح وجرب تاني.'
                : 'المايك مش متاح على الجهاز ده.');
        }
    };

    const myName = () => {
        const seat = rosterRef.current.indexOf(pid);
        const st = sRef.current;
        return seat >= 0 && st ? st.players[seat].name : name;
    };
    const pushMsg = (m: Msg) => {
        if (chatIds.current.has(m.id)) return;
        chatIds.current.add(m.id);
        setMsgs(list => [...list, m].slice(-60));
        if (m.pid !== pid && !chatOpen.current) { setUnread(u => u + 1); play('chat'); }
    };

    const apply = (seat: number, a: any) => {
        const prev = sRef.current;
        if (!prev || !legal(prev, seat, a)) return;
        const nx = settle(reduce(prev, { ...a, by: seat }));
        sRef.current = nx; setS(nx);
        pubRef.current?.();
    };

    useEffect(() => {
        const lobbyPayload = () => ({ t: 'lobby', players: lobbyRef.current });
        const publishLobby = () => { void sendRetry(topic, lobbyPayload()); };
        pubLobbyRef.current = publishLobby;
        markSeen(pid);
        if (role === 'host') {
            // the board goes out once, then each human gets a copy carrying only his own notes
            pubRef.current = (() => {
                const st = sRef.current;
                if (!st) return;
                const n = ++nRef.current;
                const roster = rosterRef.current;
                roster.forEach((p, seat) => { if (p && p !== pid && st.players[seat] && st.players[seat].human) void post(topic + ':' + p, { t: 'state', n, roster, personal: true, s: slim(st, seat) }); });
                void post(topic, { t: 'state', n, roster, s: slim(st) });
            }) as any;
        }
        const onMsg = (m: any, ev?: any) => {
            if (!m || typeof m !== 'object') return;
            if (m.t === 'rtc') { void liveRef.current?.onMsg(m); return; }
            if (m.t === 'chat' && typeof m.id === 'string') {
                const audio = ev && ev.attachment && typeof ev.attachment.url === 'string' ? String(ev.attachment.url) : undefined;
                if (!m.text && !audio) return;
                pushMsg({
                    id: String(m.id), pid: String(m.pid || ''), name: String(m.name || 'لاعب').slice(0, 14),
                    text: typeof m.text === 'string' ? m.text.slice(0, 300) : undefined,
                    audio, dur: Number(m.dur) || 0, at: Number(m.at) || Date.now(),
                    to: Array.isArray(m.to) ? m.to.map(String).slice(0, 5) : undefined,
                });
                return;
            }
            if (m.t === 'react' && typeof m.emoji === 'string') {
                if (m.pid === pid) return;
                pushBub(String(m.name || 'لاعب').slice(0, 14), m.emoji.slice(0, 4));
                play('chat');
                return;
            }
            if (role === 'host') {
                if (typeof m.pid === 'string' && m.pid) markSeen(m.pid);
                if (m.t === 'join' && typeof m.pid === 'string') {
                    if (!startedRef.current) {
                        if (!lobbyRef.current.some(x => x.pid === m.pid) && lobbyRef.current.length < 5) {
                            lobbyRef.current = [...lobbyRef.current, { pid: m.pid, name: String(m.name || 'لاعب').slice(0, 14) }];
                            setLobby(lobbyRef.current);
                        }
                        publishLobby();
                    } else {
                        // the game is running: a player walking back to his seat gets the board, a stranger is told the room is taken
                        rejoin(m.pid, String(m.name || 'لاعب').slice(0, 14));
                    }
                } else if (m.t === 'act' && startedRef.current) {
                    // the cid counts up inside one page session, so the session has to be part of the key:
                    // a player who reloads starts again from cid 1 and his next moves must not be taken for repeats
                    const key = m.pid + ':' + (typeof m.sess === 'string' ? m.sess : '') + ':' + m.cid;
                    if (seen.current.has(key)) return;
                    seen.current.add(key);
                    const seat = rosterRef.current.indexOf(m.pid);
                    if (seat >= 0) apply(seat, m.a);
                } else if (m.t === 'here' && typeof m.pid === 'string') {
                    // heartbeat: the seat is alive (nothing else to do)
                } else if (m.t === 'hello') {
                    if (startedRef.current) { if (typeof m.pid === 'string') rejoin(m.pid, String(m.name || '')); else pubRef.current?.(); } else publishLobby();
                } else if (m.t === 'leave' && typeof m.pid === 'string') {
                    if (!startedRef.current) {
                        const keep = lobbyRef.current.filter(x => x.pid !== m.pid);
                        if (keep.length !== lobbyRef.current.length) { lobbyRef.current = keep; setLobby(keep); publishLobby(); }
                    } else {
                        const seat = rosterRef.current.indexOf(m.pid);
                        if (seat >= 0 && sRef.current && sRef.current.players[seat].human) park(seat, sRef.current.players[seat].name + ' خرج من الغرفة، الكمبيوتر بيلعب بدله لحد ما يرجع.');
                    }
                }
            } else {
                if (m.t === 'over') { overRef.current = true; setRoomOver(true); clearOnline(); return; }
                if (m.t === 'nosed') { setNoSeat(true); return; }
                if (m.t === 'closed') { try { ((window as any).__khExit = (window as any).__khExit || []).push('closed|' + role + '|' + JSON.stringify(m).slice(0, 80)); } catch { /* ignore */ } clearOnline(); onExit0(); return; }
                if (m.t === 'lobby' && Array.isArray(m.players)) { setLobby(m.players); lobbyRef.current = m.players; }
                if (m.t === 'state' && !m.personal && rosterRef.current.indexOf(pid) >= 0) return;
                if (m.t === 'state' && !overRef.current && typeof m.n === 'number' && (m.n > lastN.current || (m.personal && m.n >= lastN.current))) {
                    lastN.current = m.n; lastStateAt.current = Date.now();
                    const st = unslim(m.s);
                    sRef.current = st; rosterRef.current = m.roster;
                    setS(st); setRoster(m.roster); setPending(false);
                }
            }
        };
        const stop = subscribe(topic, onMsg, ok => { setConn(ok); if (ok) resendRef.current?.(); });
        const stopMe = role === 'guest' ? subscribe(topic + ':' + pid, onMsg, () => {}) : () => {};
        let iv: any;
        if (role === 'guest') {
            const hello = () => {
                if (!sRef.current) {
                    void sendRetry(topic, { t: 'join', pid, name }, 2);
                    // a game already running: ask the host to resend the board to this seat
                    if (resume) void sendRetry(topic, { t: 'hello', pid }, 1);
                    return;
                }
                // heartbeat so the host can tell a live seat from one whose phone is gone
                void sendRetry(topic, { t: 'here', pid }, 1);
                // a lost broadcast would leave this client on a stale board: ask the host to resend
                if (Date.now() - lastStateAt.current > 9000) void sendRetry(topic, { t: 'hello', pid }, 1);
            };
            hello();
            iv = setInterval(hello, 5000);
        } else {
            // periodic resync so a dropped state message never freezes a guest
            iv = setInterval(() => { if (startedRef.current) pubRef.current?.(); }, 4000);
        }
        return () => { liveRef.current?.stop(); stop(); stopMe(); if (iv) clearInterval(iv); };
    }, []);

    const advert = (n: number) => {
        if (!advertise || startedRef.current || n >= 5) return;
        void sendRetry(DISCOVER, { t: 'open', code, host: pid, n }, 2);
    };
    const advertThrottled = () => {
        if (Date.now() - lastAd.current < 2500) return;
        lastAd.current = Date.now();
        advert(lobbyRef.current.length);
    };
    useEffect(() => {
        if (role !== 'host' || !advertise) return;
        advertThrottled();
        const iv = setInterval(advertThrottled, 9000);
        const stopD = subscribe(DISCOVER, (m: any) => {
            if (m && m.t === 'probe' && m.pid !== pid && !startedRef.current) advertThrottled();
        }, () => {});
        return () => {
            clearInterval(iv); stopD();
            if (!startedRef.current) void sendRetry(DISCOVER, { t: 'close', code, host: pid }, 1);
        };
    }, []);
    useEffect(() => {
        if (role !== 'host' || !advertise || startedRef.current) return;
        lastAd.current = Date.now();
        advert(lobby.length);
    }, [lobby.length]);
    useEffect(() => {
        if (role !== 'host' || !advertise) return;
        const bye = () => {
            void sendRetry(DISCOVER, { t: "close", code, host: pid }, 1);
        };
        window.addEventListener('pagehide', bye);
        return () => window.removeEventListener('pagehide', bye);
    }, []);
    useEffect(() => {
        if (role !== 'guest' || !onFail) return;
        const t = setTimeout(() => { if (!sRef.current && lobbyRef.current.length === 0) onFail(); }, 9000);
        return () => clearTimeout(t);
    }, []);

    const start = (botCount?: number) => {
        const now = Date.now();
        // anyone who stopped checking in is not in this game: no seat for a phone that left or reloaded
        const humans = lobbyRef.current.filter(h => h.pid === pid || now - (seenAt.current.get(h.pid) || 0) < 20000);
        if (humans.length !== lobbyRef.current.length) { lobbyRef.current = humans; setLobby(humans); }
        const room = Math.max(0, 5 - humans.length);
        const wanted = Math.max(0, Math.min(typeof botCount === 'number' ? botCount : bots, room));
        // the room never runs with fewer than 3 players: missing seats are filled from the computer
        const nb = Math.min(room, wanted + Math.max(0, 3 - humans.length - wanted));
        if (humans.length + nb < 3) return;
        const seats = [...humans.map(h => ({ pid: h.pid, name: h.name, human: true })), ...pickBots(nb, humans.map(h => h.name)).map(n => ({ pid: '', name: n, human: false }))];
        for (let i = seats.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [seats[i], seats[j]] = [seats[j], seats[i]]; }
        const cnt: Record<string, number> = {};
        seats.forEach(x => { cnt[x.name] = (cnt[x.name] || 0) + 1; if (cnt[x.name] > 1) x.name = x.name + ' ' + cnt[x.name]; });
        startedRef.current = true;
        void sendRetry(DISCOVER, { t: 'close', code, host: pid }, 1);
        rosterRef.current = seats.map(x => x.pid);
        const st = settle(newGame(seats.map(x => x.name), seats.map(x => x.human)));
        sRef.current = st; setRoster(rosterRef.current); setS(st);
        pubRef.current?.();
    };
    const botify = (seat: number, why = '') => {
        const prev = sRef.current; if (!prev) return;
        const c = JSON.parse(JSON.stringify(prev)) as S;
        if (why) { c.log = [why, ...(c.log || [])].slice(0, 40); c.msg = why; }
        c.players[seat].human = false;
        rosterRef.current = rosterRef.current.map((x, i) => (i === seat ? '' : x));
        setRoster(rosterRef.current);
        const nx = settle(c); sRef.current = nx; setS(nx); pubRef.current?.();
    };
    // a player who walks away keeps his seat: the computer plays his hand until he comes back,
    // and his pid stays in the roster so the same phone lands on the same seat again
    const park = (seat: number, why = '') => {
        const prev = sRef.current; if (!prev) return;
        if (!prev.players[seat].human) return;
        const c = JSON.parse(JSON.stringify(prev)) as S;
        if (why) { c.log = [why, ...(c.log || [])].slice(0, 40); c.msg = why; }
        c.players[seat].human = false;
        const nx = settle(c); sRef.current = nx; setS(nx); pubRef.current?.();
    };
    // a running room answers a player walking back in: same pid, or the same name on a seat the computer holds.
    // a seat a human is holding right now is never taken, and a finished room says so instead of handing out a dead table
    const rejoin = (jp: string, jn: string) => {
        const st = sRef.current;
        if (!st) return;
        if (st.phase.t === 'over') { overRef.current = true; void sendRetry(topic + ':' + jp, { t: 'over' }, 2); return; }
        let seat = rosterRef.current.indexOf(jp);
        if (seat < 0) {
            const norm = (x: string) => String(x || '').trim().replace(/\s+/g, ' ').toLowerCase();
            const want = norm(jn);
            // a seat the computer holds is free, and so is a seat whose player went quiet for two heartbeats
            if (want) seat = st.players.findIndex((p, i) => {
                if (norm(p.name) !== want) return false;
                const rp = rosterRef.current[i];
                if (rp === jp) return false;
                return !p.human || (!!rp && Date.now() - (seenAt.current.get(rp) || 0) > 10000);
            });
        }
        if (seat < 0) { void sendRetry(topic + ':' + jp, { t: 'nosed' }, 2); return; }
        markSeen(jp);
        if (rosterRef.current[seat] !== jp) { rosterRef.current = rosterRef.current.map((x, i) => (i === seat ? jp : x)); setRoster(rosterRef.current); }
        const cur = sRef.current;
        if (cur && !cur.players[seat].human) {
            const c = JSON.parse(JSON.stringify(cur)) as S;
            c.players[seat].human = true;
            c.log = [c.players[seat].name + ' رجع لمقعده', ...(c.log || [])].slice(0, 40);
            const nx = settle(c); sRef.current = nx; setS(nx);
        }
        pubRef.current?.();
    };
    // host housekeeping: forget lobby entries that stopped checking in, and hand a silent seat to the computer
    useEffect(() => {
        if (role !== 'host') return;
        const iv = setInterval(() => {
            const now = Date.now();
            if (!startedRef.current) {
                const keep = lobbyRef.current.filter(x => x.pid === pid || now - (seenAt.current.get(x.pid) || 0) < 20000);
                if (keep.length !== lobbyRef.current.length) { lobbyRef.current = keep; setLobby(keep); pubLobbyRef.current?.(); }
                return;
            }
            const st = sRef.current;
            if (!st) return;
            const w = actor(st);
            if (w === null || !st.players[w].human) return;
            const rp = rosterRef.current[w];
            if (!rp || rp === pid) return;
            if (now - (seenAt.current.get(rp) || 0) > 90000) park(w, `${st.players[w].name} مبقاش موجود، الكمبيوتر بيلعب بدله. لو رجع بنفس الاسم هيرجع لمقعده.`);
        }, 5000);
        return () => clearInterval(iv);
    }, [role]);

    // every way out of the room asks first: the ✕ in the header, the end-screen button and the bottom bar
    const [leaveAsk, setLeaveAsk] = useState(false);
    const askLeave = () => setLeaveAsk(true);
    const leaveRoom = () => {
        try { ((window as any).__khExit = (window as any).__khExit || []).push('leaveRoom|' + String((new Error().stack || '').split('\n').slice(1, 4).join(' <'))); } catch { /* ignore */ }
        clearOnline();
        liveRef.current?.stop();
        if (role === 'guest') { if (sRef.current) void sendRetry(topic, { t: 'leave', pid }, 3); }
        else void sendRetry(topic, { t: 'closed', pid }, 3);
        onExit();
    };
    const sendText = (text: string, to: string[] = []) => {
        const t = text.trim().slice(0, 200);
        if (!t) return;
        const m: Msg = { id: 'c' + makePid() + Date.now().toString(36), pid, name: myName(), text: t, at: Date.now(), to: to.length ? to : undefined };
        pushMsg(m);
        void sendRetry(topic, { t: 'chat', id: m.id, pid, name: m.name, text: t, at: m.at, to: m.to }, 3);
    };
    const sendReact = (emoji: string) => {
        pushBub('أنت', emoji);
        void sendRetry(topic, { t: 'react', pid, name: myName(), emoji, at: Date.now() }, 3);
    };

    const sendVoice = async (chunks: Blob[], mime: string) => {
        try {
            const blob = new Blob(chunks, { type: mime || 'audio/webm' });
            if (blob.size < 1200) { setRec('idle'); setRecSecs(0); setChatNote('التسجيل قصير أوي، جرّب تاني.'); return; }
            const id = 'v' + makePid() + Date.now().toString(36);
            const ext = blob.type.includes('mp4') ? 'm4a' : blob.type.includes('ogg') ? 'ogg' : 'webm';
            const dur = Math.max(1, Math.round((Date.now() - recStart.current) / 1000));
            await putAttachment(topic, blob, 'voice-' + id + '.' + ext, { t: 'chat', id, pid, name: myName(), dur, at: Date.now() });
            if (dead.current) return;
            setRec('idle'); setRecSecs(0); setChatNote('');
        } catch {
            if (dead.current) return;
            setRec('idle'); setRecSecs(0);
            setChatNote('الصوت مابعتش، الشبكة قطعت. جرّب تاني.');
        }
    };

    const stopRec = () => {
        const r = recRef.current;
        if (!r) return;
        clearTimeout(r.timer);
        recRef.current = null;
        setRec('sending');
        try { r.mr.stop(); } catch { setRec('idle'); }
    };

    const startRec = async () => {
        if (recRef.current) return;
        setChatNote('');
        try {
            if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('unsupported');
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            const MR = (window as any).MediaRecorder;
            if (!MR) throw new Error('unsupported');
            const types = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'];
            const mime = types.find(t => { try { return MR.isTypeSupported(t); } catch { return false; } }) || '';
            const mr = mime ? new MR(stream, { mimeType: mime }) : new MR(stream);
            const chunks: Blob[] = [];
            mr.ondataavailable = (e: any) => { if (e.data && e.data.size) chunks.push(e.data); };
            mr.onstop = () => { stream.getTracks().forEach(t => t.stop()); void sendVoice(chunks, mr.mimeType); };
            mr.start();
            recStart.current = Date.now();
            recRef.current = { mr, stream, timer: setTimeout(() => stopRec(), 20000) };
            setRec('rec'); setRecSecs(0);
        } catch (e: any) {
            const n = e && e.name;
            setChatNote(n === 'NotAllowedError' || n === 'SecurityError'
                ? 'المتصفح رفض المايك. اسمح بالوصول للمايك من إعدادات المتصفح وجرب تاني، أو اكتب رسالة.'
                : 'مفيش مايك متاح على الجهاز ده. تقدر تكتب رسالة بدل الصوت.');
        }
    };

    useEffect(() => {
        dead.current = false;
        return () => {
            dead.current = true;
            const r = recRef.current;
            if (!r) return;
            clearTimeout(r.timer);
            try { r.mr.stop(); } catch { /* ignore */ }
            r.stream.getTracks().forEach(t => t.stop());
        };
    }, []);
    useEffect(() => {
        if (rec !== 'rec') return;
        const t = setInterval(() => setRecSecs(x => x + 1), 1000);
        return () => clearInterval(t);
    }, [rec]);


    useLeaveGuard(!!s && s.phase.t !== 'over');
    // keep the room on the phone even before the game starts, so a refresh comes back to the same code and seats
    useEffect(() => {
        try {
            if (s) return;
            localStorage.setItem(OKEY, JSON.stringify({ role, code, pid, name, at: Date.now() }));
        } catch { /* ignore */ }
    }, [role, code, pid, name, !!s]);
    useEffect(() => {
        try {
            if (!s) return;
            if (s.phase.t === 'over') { clearOnline(); return; }
            const base = { role, code, pid, name, at: Date.now() };
            localStorage.setItem(OKEY, JSON.stringify(role === 'host' ? { ...base, s: sRef.current, roster: rosterRef.current, n: nRef.current } : base));
        } catch { /* ignore */ }
    }, [s]);
    const phaseSig = () => {
        const c = sRef.current;
        if (!c) return '';
        const p: any = c.phase;
        return [p.t, c.turn, p.stage, p.round, p.c, p.d, p.animal, p.i, p.mode].join('|');
    };
    const dispatch = (a: any) => {
        if (a.type === 'reset') return askLeave();
        const meSeat = roster.indexOf(pid);
        if (role === 'host') return apply(meSeat, a);
        if (pending) return;
        setPending(true);
        const myCid = ++cid.current;
        // the board keeps being resent every few seconds, so compare the position itself, not the message count
        const at = phaseSig();
        const fire = () => { void sendRetry(topic, { t: 'act', pid, sess, cid: myCid, a }).then(ok => { if (!ok) setPending(false); }); };
        fire();
        // a move lost on the way must not leave the button doing nothing: send the same move again
        // (the host drops repeats of the same session and cid, so a retry can never play twice)
        const again = () => { if (phaseSig() === at && cid.current === myCid) fire(); };
        resendRef.current = again;
        // keep trying for a while: the room's phone may be asleep, and the move must land when it wakes
        for (const ms of [2500, 6000, 12000, 22000, 36000]) setTimeout(again, ms);
        setTimeout(() => setPending(false), 9000);
    };

    useEffect(() => {
        if (!resume || s) { setStuck(false); return; }
        const t = setTimeout(() => setStuck(true), 9000);
        return () => clearTimeout(t);
    }, [!!resume, !!s]);
    // a code typed by hand: if no host answers, say so instead of sitting in an empty room with that code
    const [notFound, setNotFound] = useState(false);
    useEffect(() => {
        if (role !== 'guest' || !(typed || showCode === false) || s || lobby.length) { setNotFound(false); return; }
        const t = setTimeout(() => {
            if (sRef.current || lobbyRef.current.length) return;
            setNotFound(true);
            // a saved room nobody answers is a dead room: drop it so the next load starts at home instead of hanging here
            clearOnline();
        }, 5000);
        return () => clearTimeout(t);
    }, [role, showCode, typed, !!s, lobby.length]);
    const retryConnect = () => {
        setStuck(false);
        try { void sendRetry(topic, { t: 'join', pid, name }, 2); void sendRetry(topic, { t: 'hello', pid }, 2); } catch { /* ignore */ }
    };

    // the room code is always in the header, and one tap copies it: the host has to be able to send it to a friend
    const [copied, setCopied] = useState(false);
    const copyCode = () => {
        const ok = () => { setCopied(true); setTimeout(() => setCopied(false), 1800); };
        const fb = () => {
            try { const i = document.createElement('input'); i.value = code; document.body.appendChild(i); i.select(); document.execCommand('copy'); i.remove(); ok(); } catch { /* ignore */ }
        };
        try { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(code).then(ok).catch(fb); else fb(); } catch { fb(); }
    };
    const statusBar = <div className="k-room">
        <button type="button" className={'k-codecopy' + (copied ? ' is-copied' : '')} title="دوس عشان تنسخ كود الغرفة" aria-label={'كود الغرفة ' + code + ' — انسخ'} onClick={copyCode}>
            <span>الغرفة: <b className="k-code">{code}</b></span>
            <span className="k-copyhint">{copied ? 'اتنسخ ✓' : 'انسخ'}</span>
        </button>
        <span className={conn ? 'k-ok' : 'k-bad'}>{conn ? 'متصل' : 'بيحاول يتصل...'}</span>
        {pending ? <span className="k-dim">بيتبعت...</span> : null}
    </div>;

    if (roomOver) return <div className="k-app k-lobby" dir="rtl" lang="ar"><header className="k-head"><h1>غرفة أونلاين</h1></header>
        <div className="k-panel k-waitpanel">
            <h3>اللعبة دي خلصت</h3>
            <p className="k-hint">الغرفة {code} خلصت والنتيجة اتسجلت، فمش هينفع ترجع لنفس الطاولة. تقدر تبدأ لعبة جديدة أو تدخل غرفة شغالة بكود تاني.</p>
            <button type="button" className="k-btn primary big" onClick={onExit0}>ارجع للصفحة الرئيسية</button>
        </div>
    </div>;
    if (!s) {
        const total = lobby.length + (role === 'host' ? Math.min(bots, Math.max(0, 5 - lobby.length)) : 0);
        return <>
        <div className="k-app k-lobby" dir="rtl" lang="ar">
            <header className="k-head"><h1>غرفة أونلاين</h1></header>
            {statusBar}
            {notFound ? <div className="k-panel k-waitpanel">
                <h3>الغرفة دي مش موجودة</h3>
                <p className="k-hint">الغرفة اللي كنت فيها خلصت أو صاحبها قفلها. اتأكد من الكود لو كتبته بنفسك، أو ارجع للرئيسية وابدأ غرفة جديدة.</p>
                <button type="button" className="k-btn primary big" onClick={() => { setNotFound(false); retryConnect(); }}>جرّب تاني</button>
                <button type="button" className="k-btn big" onClick={onExit}>ارجع للصفحة الرئيسية</button>
            </div> : stuck ? <div className="k-panel k-waitpanel">
                <h3>مش لاقي اللعبة دي</h3>
                <p className="k-hint">الغرفة قفلت أو صاحبها خرج من غير ما اللعبة تكمل. جرّب تاني، أو ارجع للصفحة الرئيسية وابدأ لعبة جديدة.</p>
                <button type="button" className="k-btn primary big" onClick={retryConnect}>جرّب تاني</button>
                <button type="button" className="k-btn big" onClick={onExit}>ارجع للصفحة الرئيسية</button>
            </div> : <div className="k-panel">
                {role === 'host' ? <>
                    <p className="k-hint k-lobby-x">أي حد يفتح اللعبة ويدوس «العب أونلاين» هيدخل الغرفة دي تلقائي، من غير كود.</p>
                    <p className="k-codebig k-codebigcopy" onClick={copyCode} title="دوس عشان تنسخ الكود" role="button" tabIndex={0}>{code}</p>
                    <p className="k-hint">{copied ? 'اتنسخ ✓ ابعت الكود لصاحبك.' : 'دوس على الكود عشان تنسخه.'}</p>
                </> : <p className="k-hint">{showCode ? `دخلت غرفة ${code}.` : 'دخلت الغرفة.'} مستني صاحب الغرفة يبدأ اللعبة...<br />اللعبة مش هتبدأ بأقل من 3 لاعبين، وصاحب الغرفة هو اللي يزوّد لاعبين الكمبيوتر ويدوس «ابدأ».</p>}
                <h3>اللاعبين ({lobby.length})</h3>
                <ul className="k-list">{lobby.map((x, ix) => <li key={x.pid}><span className="k-av">{av(ix)}</span> {x.name}{x.pid === pid ? ' (انت)' : ''}</li>)}{!lobby.length ? <li className="k-dim">لسه...</li> : null}</ul>
                {role === 'host' ? <>
                    <div className="k-row"><span>لاعبين كمبيوتر:</span>
                        <div className="k-step"><button type="button" disabled={bots <= 0} onClick={() => setBots(bots - 1)}>−</button><span>{bots}</span><button type="button" disabled={lobby.length + bots >= 5} onClick={() => setBots(bots + 1)}>+</button></div>
                    </div>
                    <p className="k-hint k-lobby-x">الإجمالي {total} (اللعبة من 3 لـ 5 لاعبين).</p>
                    {noRooms && !s ? <p className="k-norooms">مفيش غرف مفتوحة دلوقتي — عملنالك غرفة جديدة. زوّد كمبيوتر وابدأ.</p> : null}
                    <button type="button" className="k-btn primary" disabled={total < 3 || total > 5} onClick={() => start()}>ابدأ اللعبة</button>
                    {total < 3 ? <p className="k-starthint">زوّد كمبيوتر عشان تبدأ — اللعبة من 3 لـ 5 لاعبين.</p> : null}
                </> : null}
                {role === 'guest' && onFail ? <button type="button" className="k-btn small" onClick={onFail}>دوّر على غرفة تانية</button> : null}
                <button type="button" className="k-btn small" onClick={() => { clearOnline(); onExit(); }}>خروج</button>
            </div>}
        </div>
        <ChatPanel open={chatOn} onOpen={() => { setChatOn(true); setUnread(0); chatOpen.current = true; }}
            onClose={() => { setChatOn(false); chatOpen.current = false; }} msgs={msgs} me={pid}
            onText={sendText} onVoice={() => (rec === 'rec' ? stopRec() : void startRec())} rec={rec} secs={recSecs} note={chatNote} fab
            others={lobby.filter(x => x.pid !== pid).map(x => ({ pid: x.pid, name: x.name }))} />
        </>;
    }
    if (meSeat < 0 || !tblReady) return <div className="k-app k-lobby k-waitapp" dir="rtl" lang="ar"><header className="k-head"><h1>غرفة أونلاين</h1></header>
        <div className="k-panel k-waitpanel">
            {!(meSeat < 0 && (seatLate || noSeat)) ? <div className="k-waitdots" aria-hidden="true"><i /><i /><i /></div> : null}
            <h3>{meSeat < 0 && (seatLate || noSeat) ? 'اللعبة بدأت من غير ما تدخل' : 'بندخل الطاولة…'}</h3>
            <p className="k-hint">{meSeat < 0 && (seatLate || noSeat) ? 'مقدرناش نلاقي مقعدك في الطاولة دي. لو كنت لاعب فيها، اكتب نفس الاسم اللي لعبت بيه بالظبط وارجع بنفس الكود.' : 'بنستنى أول تحديث من السيرفر قبل ما نعرض أي أرقام.'}</p>
            {meSeat < 0 && (seatLate || noSeat) && onFail ? <button type="button" className="k-btn primary" onClick={onFail}>دوّر على غرفة تانية</button> : null}
            <button type="button" className="k-btn" onClick={onExit}>رجوع</button>
        </div></div>;
    const away = role === 'host' ? s.players.map((p, i) => ({ p, i })).filter(x => x.p.human && x.i !== meSeat) : [];
    const chatOthers = roster.map((p, i) => ({ pid: p, name: s.players[i] ? s.players[i].name : 'لاعب' })).filter(x => x.pid && x.pid !== pid);
    return <>
    <Game s={s} meIdx={meSeat} dispatch={dispatch} online onLeave={leaveRoom} onAskLeave={askLeave} top={statusBar} reacts={bubs} onReact={sendReact} unreadChat={unread} onChat={() => { setChatOn(v => !v); setUnread(0); chatOpen.current = true; }} onVoice={() => { void toggleCall(); }} voiceRec={rec} voiceSecs={recSecs} callOn={live} callPeers={livePeers} callMuted={liveMuted} onCallMute={toggleMute} bottom={<>
        {away.length ? <details className="k-rules"><summary>لو حد فصل أو وقّف اللعبة</summary>
            <div className="k-col">{away.map(({ p, i }) => <button type="button" key={i} className="k-btn small" onClick={() => botify(i)}>خلّي الكمبيوتر يلعب بدل {p.name}</button>)}</div></details> : null}
        <button type="button" className="k-btn small" onClick={askLeave}>خروج من الغرفة</button>
    </>} />
    {leaveAsk ? <div className="k-modalback" role="dialog" aria-modal="true" aria-label="تأكيد الخروج">
        <div className="k-modal k-leavemodal" dir="rtl">
            <h3>متأكد إنك عايز تخرج؟</h3>
            <p>{role === 'host' ? 'إنت صاحب الغرفة، فلو خرجت الجولة هتتقفل على كل اللي فيها ومش هتقدر ترجع لنفس الغرفة.' : 'هتخرج من الجولة، وتقدر ترجع بنفس الكود واسمك طالما الغرفة لسه مفتوحة.'}</p>
            <div className="k-row"><button type="button" className="k-btn primary" onClick={() => { setLeaveAsk(false); leaveRoom(); }}>متأكد، اخرج</button><button type="button" className="k-btn" onClick={() => setLeaveAsk(false)}>إلغاء</button></div>
        </div>
    </div> : null}
    <ChatPanel open={chatOn} onOpen={() => { setChatOn(true); setUnread(0); chatOpen.current = true; }}
        onClose={() => { setChatOn(false); chatOpen.current = false; }} msgs={msgs} me={pid}
        onText={sendText} onVoice={() => (rec === 'rec' ? stopRec() : void startRec())} rec={rec} secs={recSecs} note={chatNote}
        others={chatOthers} />
    </>;
}

function Auto({ name, onExit }: { name: string; onExit: () => void }) {
    const pid = useRef(makePid()).current;
    const [stage, setStage] = useState<'search' | 'join' | 'host'>('search');
    const [code, setCode] = useState('');
    const [tries, setTries] = useState(0);
    const [secs, setSecs] = useState(0);
    const skip = useRef(new Set<string>());
    const busy = useRef(false);

    useEffect(() => {
        if (stage !== 'search') return;
        busy.current = false;
        setSecs(0);
        const rooms = new Map<string, { n: number; at: number }>();
        let live = false;
        const pick = () => {
            if (busy.current) return;
            let best: { code: string; n: number; at: number } | null = null;
            rooms.forEach((v, c) => {
                if (skip.current.has(c)) return;
                if (!best || v.n > best.n || (v.n === best.n && v.at > best.at)) best = { code: c, n: v.n, at: v.at };
            });
            if (best) { busy.current = true; setCode(best.code); setStage('join'); }
        };
        const stop = subscribe(DISCOVER, (m: any, ev: any) => {
            if (!m || typeof m !== 'object') return;
            if (!live) return;
            const at = ev && typeof ev.time === 'number' ? ev.time * 1000 : Date.now();
            if (m.t === 'close' && typeof m.code === 'string') { rooms.delete(m.code); return; }
            if (m.t === 'open' && typeof m.code === 'string') {
                if (Date.now() - at < 180000 && Number(m.n) < 5) rooms.set(m.code, { n: Number(m.n) || 1, at });
                else rooms.delete(m.code);
                pick();
            }
        }, () => {});
        const liveTimer = setTimeout(() => { live = true; }, 1500);
        const probe = () => { void sendRetry(DISCOVER, { t: 'probe', pid }, 2); };
        probe();
        const pv = setInterval(probe, 3500);
        const tv = setInterval(() => setSecs(x => x + 1), 1000);
        const giveUp = setTimeout(() => {
            if (!busy.current) { busy.current = true; setCode(makeCode()); setStage('host'); }
        }, 7000);
        return () => { stop(); clearInterval(pv); clearInterval(tv); clearTimeout(giveUp); clearTimeout(liveTimer); };
    }, [stage, tries]);

    const retry = () => { skip.current.add(code); setTries(x => x + 1); setStage('search'); };

    if (stage === 'join') return <Online key={'j' + code} role="guest" name={name} code={code} onExit={onExit} onFail={retry} showCode={false} />;
    if (stage === 'host') return <Online key={'h' + code} role="host" name={name} code={code} onExit={onExit} advertise autoStart noRooms showCode={false} />;
    return <div className="k-app" dir="rtl" lang="ar">
        <header className="k-head"><h1 className="k-title">كوهاندل <i>Kuhhandel</i></h1></header>
        <div className="k-panel">
            <h3>بندور على غرفة فيها لاعبين…</h3>
            <p className="k-hint">من غير كود. لو مفيش حد فاتح دلوقتي، هنعمل غرفة ونستنى أصحابك يدخلوا.</p>
            <p className="k-dim">بندور من {secs} ثانية</p>
            <button type="button" className="k-btn small" onClick={onExit}>رجوع</button>
        </div>
    </div>;
}

function AccountPanel({ onGuest }: { onGuest?: () => void }) {
    const acct = useAcct();
    const [last, setLast, savedLast] = useLocalState<string>('kuh-user.v1', '');
    const [name, setName] = useState('');
    const [pw, setPw] = useState('');
    const [mode, setMode] = useState<'in' | 'up'>('in');
    const shown = name || (savedLast.ready ? last : '');
    const go = async () => {
        const ok = mode === 'up' ? await signUp(shown, pw) : await signIn(shown, pw);
        if (ok) { if (savedLast.ready) setLast(cleanName(shown)); setPw(''); }
    };
    if (acct.user) return <div className="k-panel k-acct">
        <h3>حسابك: {acct.user}</h3>
        <p className="k-hint">{acct.prog ? <>رصيدك <b>{acct.prog.pts}</b> نقطة • مستوى <b>{levelOf(acct.prog.pts)}</b> • {acct.prog.wins} فوز • {acct.prog.losses} خسارة</> : 'بحمّل رصيدك…'}</p>
        {acct.msg ? <p className="k-hint" role="alert">{acct.msg}</p> : null}
        <button type="button" className="k-btn small" onClick={signOut}>خروج</button>
    </div>;
    return <div className="k-panel k-acct">
        <h3>{mode === 'in' ? 'دخول' : 'تسجيل لاعب جديد'}</h3>
        <p className="k-hint">رصيدك بيتحفظ على اسم المستخدم وكلمة السر، ويرجعلك من أي موبايل. من غير حساب بتلعب كضيف والرصيد مش بيتحفظ. مفيش استرجاع لكلمة السر لو اتنسيت.</p>
        <label className="k-label">اسم المستخدم (إنجليزي)<input className="k-input" dir="ltr" autoComplete="username" autoCapitalize="none" value={shown} maxLength={20} onChange={e => setName(e.target.value)} /></label>
        <label className="k-label">كلمة السر<input className="k-input" dir="ltr" type="password" autoComplete={mode === 'up' ? 'new-password' : 'current-password'} value={pw} onChange={e => setPw(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && !acct.busy) void go(); }} /></label>
        {acct.msg ? <p className="k-hint k-err" role="alert">{acct.msg}</p> : null}
        <div className="k-row">
            <button type="button" className="k-btn primary" disabled={acct.busy || !shown || !pw} onClick={() => { void go(); }}>{acct.busy ? 'ثواني…' : mode === 'in' ? 'ادخل' : 'سجّل اللاعب'}</button>
            <button type="button" className="k-btn small" onClick={() => setMode(mode === 'in' ? 'up' : 'in')}>{mode === 'in' ? 'تسجيل لاعب جديد' : 'عندي حساب'}</button>
            {onGuest ? <button type="button" className="k-btn small" onClick={onGuest}>اللعب كزائر</button> : null}
        </div>
    </div>;
}

function AppInner() {
    const [privOpen, setPrivOpen] = useState(false);
    const [soloOpen, setSoloOpen] = useState(false);
    const bootOn = useState(() => (autoSaved() ? null : autoOnline()))[0];
    const [mode, setMode] = useState<'home' | 'solo' | 'host' | 'guest' | 'auto' | 'pick' | 'name'>(autoSaved() ? 'solo' : bootOn ? bootOn.role : 'home');
    // a game saved in the last 6 hours reopens by itself: a reload (new build, tab thrown out of memory) never costs him the game
    const [auto] = useState(() => autoSaved());
    const [overRec, setOverRec] = useState<OverRec | null>(() => loadOver());
    // a self-update reload waits for this: never pull the page out from under a running game or an open dialog
    useEffect(() => {
        // the saved result on the home page counts as busy too: the update waits for تمام / الرئيسية
        (window as any).__khBusy = () => mode !== 'home' || soloOpen || privOpen || !!overRec;
        if (mode !== 'home') { try { window.dispatchEvent(new Event('kh-ingame')); } catch { /* ignore */ } }
        return () => { (window as any).__khBusy = null; };
    }, [mode, soloOpen, privOpen, overRec]);
    const modeRef = useRef(mode);
    modeRef.current = mode;
    useEffect(() => {
        const back = () => {
            if (modeRef.current !== 'home') return;
            const o = loadOnline();
            if (!o) return;
            setResumeOn(o); setCode(o.code); setName(o.name); setSavedOn(null); setMode(o.role);
        };
        window.addEventListener('online', back);
        document.addEventListener('visibilitychange', () => { if (!document.hidden) back(); });
        return () => { window.removeEventListener('online', back); };
    }, []);
    const [saved, setSaved] = useState(() => (auto ? null : loadSaved()));
    const [savedOn, setSavedOn] = useState(() => (bootOn ? null : loadOnline()));
    const [resumeOn, setResumeOn] = useState<OSave | null>(() => bootOn);
    const [resumeS, setResumeS] = useState<S | null>(() => (auto ? auto.s : null));
    const [soloN, setSoloN] = useState(() => (auto ? auto.n : 3));
    const [name, setName] = useState(() => (bootOn ? bootOn.name : ''));
    const [after, setAfter] = useState<'auto' | 'host' | 'guest' | 'pick' | 'priv' | 'solo'>('auto');
    const [code, setCode] = useState(() => (bootOn ? bootOn.code : ''));
    const [step, setStep] = useState<'main' | 'join'>('main');
    const acct = useAcct();
    const nm = name.trim() || acct.user || 'لاعب';
    // coming back home always re-reads the saved online room: the card must show the room that is actually running now, not the one saved when the page opened
    const exit = () => { try { ((window as any).__khExit = (window as any).__khExit || []).push('exit|' + String((new Error().stack || '').split('\n').slice(1, 4).join(' <'))); } catch { /* ignore */ } clearOver(); setOverRec(null); setSavedOn(loadOnline()); setMode('home'); setStep('main'); };
    // a visitor must type a name before any online room; a logged-in player already has one
    const enter = (m: 'auto' | 'host' | 'guest') => {
        if (!acct.user && !name.trim()) { setAfter(m); setMode('name'); return; }
        setMode(m);
    };
    const goTile = (k: 'auto' | 'priv' | 'solo') => {
        if (k === 'auto') setMode('auto');
        else if (k === 'priv') { setStep('main'); setPrivOpen(true); }
        else setSoloOpen(true);
    };
    // a visitor without a name goes to the name screen itself, never a dialog: the on-screen keyboard used to cover
    // its button, and a tap outside it closed it silently and dumped him back on the home screen
    const askName = (k: 'auto' | 'priv' | 'solo') => { if (acct.user) goTile(k); else { setAfter(k); setMode('name'); } };
    // a home tile answers on release, not on a synthesized click: on a phone the click can be dropped (a splash
    // going away under the finger, a long press, a re-layout mid-gesture) and the screen then looks dead
    const lastTap = useRef(0);
    const downAt = useRef<{ k: string; x: number; y: number } | null>(null);
    const tapTile = (k: 'auto' | 'priv' | 'solo') => {
        const now = Date.now();
        if (now - lastTap.current < 600) return;
        lastTap.current = now;
        guardTap('tile ' + k, () => askName(k));
    };
    const tileDown = (k: 'auto' | 'priv' | 'solo') => (e: React.PointerEvent) => { downAt.current = { k, x: e.clientX, y: e.clientY }; };
    const tileUp = (k: 'auto' | 'priv' | 'solo') => (e: React.PointerEvent) => {
        const d = downAt.current;
        if (!d || d.k !== k) return;
        if (Math.abs(e.clientX - d.x) > 16 || Math.abs(e.clientY - d.y) > 16) return;
        tapTile(k);
    };
    const finishName = () => {
        const v = name.trim();
        if (v.length < 2) return;
        setName(v);
        const a = after;
        if (a === 'priv') { setMode('home'); setStep('main'); setPrivOpen(true); }
        else if (a === 'solo') { setMode('home'); setSoloOpen(true); }
        else setMode(a);
    };
    // guest: the name comes first, then he chooses online or against the computer
    const guestStart = () => {
        if (!acct.user && !name.trim()) { setAfter('pick'); setMode('name'); return; }
        setMode('pick');
    };
    if (mode === 'name') return <div className="k-app k-namescreen" dir="rtl" lang="ar">
        <header className="k-head"><h1 className="k-title">كوهاندل <i>Kuhhandel</i></h1></header>
        <div className="k-panel">
            <h3>اكتب اسمك الأول</h3>
            <p className="k-hint">اكتب اسمك الأول، وبعدها تختار تلعب أونلاين ولا مع الكمبيوتر. الاسم ده هو اللي هيظهر للاعبين التانيين على الطاولة.</p>
            <label className="k-label">اسمك في اللعبة<input className="k-input" value={name} maxLength={14} placeholder="مثلا: محمد" autoFocus onChange={e => setName(e.target.value)}
                onFocus={e => { const el = e.currentTarget; setTimeout(() => { try { el.scrollIntoView({ block: 'center' }); } catch { /* ignore */ } }, 250); }}
                onKeyDown={e => { if (e.key === 'Enter') finishName(); }} /></label>
            <div className="k-row">
                <button type="button" className="k-btn primary big" disabled={name.trim().length < 2} onClick={finishName}>يلا نلعب</button>
                <button type="button" className="k-btn small" onClick={exit}>رجوع</button>
            </div>
            {name.trim().length < 2 ? <p className="k-namehint">اكتب اسمك الأول (حرفين على الأقل) عشان «يلا نلعب» تشتغل.</p> : null}
        </div>
    </div>;
    if (mode === 'pick') return <div className="k-app" dir="rtl" lang="ar">
        <header className="k-head"><h1>اللعب كزائر</h1></header>
        <div className="k-panel">
            <p className="k-hint">من غير حساب. اختار تلعب إزاي:</p>
            <button type="button" className="k-btn primary big" onClick={() => { setSoloN(2); setMode('solo'); }}>🤖 العب ضد الكمبيوتر</button>
            <button type="button" className="k-btn primary big" onClick={() => enter('auto')}>🌍 العب أونلاين</button>
            <button type="button" className="k-btn small" onClick={exit}>رجوع</button>
        </div>
    </div>;
    // a game that is still running comes back as a card over the home page: the farm and the home stay
    // visible behind it, and it never takes the whole screen
    const resumeCard = savedOn && !saved ? <div className="k-modalback">
        <div className="k-modal" dir="rtl" role="dialog" aria-label="عندك لعبة أونلاين شغالة">
            <h3>عندك لعبة أونلاين شغالة</h3>
            <p className="k-hint">عايز تخرج من اللعبة ولا تكمل في نفس الدور؟ ({savedOn.role === 'host' ? 'انت صاحب الغرفة' : 'انت لاعب في الغرفة'})<br />الغرفة: <b dir="ltr">{savedOn.code}</b></p>
            <button type="button" className="k-btn primary big" onClick={() => { setResumeOn(savedOn); setCode(savedOn.code); setName(savedOn.name); setSavedOn(null); setMode(savedOn.role); }}>كمّل اللعبة</button>
            <button type="button" className="k-btn big" onClick={() => { clearOnline(); setSavedOn(null); enter('auto'); }}>ابدأ لعبة جديدة</button>
            <button type="button" className="k-btn warn big" onClick={() => { clearOnline(); setSavedOn(null); }}>اخرج من اللعبة</button>
        </div>
    </div> : saved ? <div className="k-modalback">
        <div className="k-modal" dir="rtl" role="dialog" aria-label="عندك لعبة شغالة">
            <h3>عندك لعبة شغالة</h3>
            <p className="k-hint">عايز تخرج من اللعبة ولا تكمل في نفس الدور؟</p>
            <button type="button" className="k-btn primary big" onClick={() => { setSoloN(saved.n); setResumeS(saved.s); setSaved(null); setMode('solo'); }}>كمّل اللعبة</button>
            <button type="button" className="k-btn big" onClick={() => { setSoloN(saved.n); setResumeS(null); clearSaved(); setSaved(null); setMode('solo'); }}>ابدأ لعبة جديدة</button>
            <button type="button" className="k-btn warn big" onClick={() => { clearSaved(); setSaved(null); }}>اخرج من اللعبة</button>
        </div>
    </div> : null;
    if (mode === 'solo') return <Solo onExit={() => { clearSaved(); setResumeS(null); exit(); }} n={soloN} resume={resumeS || undefined} />;
    if (mode === 'auto') return <Auto name={nm} onExit={exit} />;
    if (mode === 'host') return <Online key={code} role="host" name={resumeOn ? resumeOn.name : nm} code={code} onExit={() => { setResumeOn(null); exit(); }} advertise={!resumeOn} resume={resumeOn || undefined} />;
    if (mode === 'guest') return <Online key={code} role="guest" name={resumeOn ? resumeOn.name : nm} code={code.toUpperCase()} onExit={() => { setResumeOn(null); exit(); }} typed resume={resumeOn || undefined} />;
    return <>
    <div className="k-farm k-farm-home" aria-hidden="true" style={{ backgroundImage: 'url(bg-wide.jpg)' }} />
    <div className="k-app k-home" dir="rtl" lang="ar">
        <header className="k-head"><h1 className="k-title">كوهاندل <i>Kuhhandel</i></h1></header>
        <p className="k-slogan">الألماني بقى مصري</p>
        <div className="k-animals" aria-hidden="true">{IMGS.map((_, i) => <span key={i} className="k-animal"><Pic a={i} /><i className="k-cv">{ANIMALS[i].v}</i></span>)}</div>
        <AccountPanel />
        <div className="k-tiles">
            <h3 className="k-tiles-h">اللعب كزائر</h3>
            <div className="k-tiles-row">
            <button type="button" className="k-tile gold" onPointerDown={tileDown('auto')} onPointerUp={tileUp('auto')} onClick={() => tapTile('auto')}><span className="k-tile-ic">🌍</span><b>غرفة عامة</b><small>بنلاقي ناس</small></button>
            <button type="button" className="k-tile" onPointerDown={tileDown('priv')} onPointerUp={tileUp('priv')} onClick={() => tapTile('priv')}><span className="k-tile-ic">🔑</span><b>غرفة بكود</b><small>كود من صاحبك</small></button>
            <button type="button" className="k-tile" onPointerDown={tileDown('solo')} onPointerUp={tileUp('solo')} onClick={() => tapTile('solo')}><span className="k-tile-ic">🤖</span><b>العب لوحدك</b><small>ضد الكمبيوتر</small></button>
            </div>
        </div>
<div className="k-hero">
            <div className="k-fan">
                {[0, 4, 9, 8, 3].map(a => <span key={a} className="k-herocard"><Pic a={a} /><b>{ANIMALS[a].n}</b><s className="k-val">{ANIMALS[a].v}</s></span>)}
            </div>
            <p className="k-tagline">لعبة كوتشينة الحيوانات • من 3 لـ 5 لاعبين</p>
            <RulesBtn />
        </div>
            </div>
        {overRec ? <div className="k-modalback"><div className="k-modal k-overmodal" dir="rtl" role="dialog" aria-label="نتيجة آخر لعبة">
            <h3>{overRec.won ? 'مبروك! أنت الفايز' : 'خسرت المرة دي'}</h3>
            <ul className="k-result-scores" aria-label="الترتيب النهائي">{overRec.board.slice().sort((a, b) => b.pts - a.pts).map((x, i) => <li key={i} className={i === 0 ? 'is-first' : ''}><span>{i === 0 ? '🏆 ' : ''}{x.name}{x.me ? ' (أنت)' : ''}</span><b>{x.pts}</b><small>{x.quartets} مجموعة</small></li>)}</ul>
            <p className="k-ruleline">النتيجة بتحسب المجموعات الكاملة بس: مجموع قيم المجموعات الكاملة × عددها. 4 بقرات = 800، ولو معاك مجموعتين النقط × 2. الفلوس لوحدها مش بتتحسب.</p>
            <p className="k-hint">نقاط حسابك: <b>{overRec.pts}</b> نقطة • مستوى {overRec.level} • {overRec.wins} فوز • {overRec.losses} خسارة</p>
            <div className="k-row"><button type="button" className="k-btn primary" onClick={() => { clearOver(); setOverRec(null); }}>تمام</button><button type="button" className="k-btn" onClick={() => { clearOver(); setOverRec(null); }}>الرئيسية</button></div>
        </div></div> : null}
        {soloOpen ? <div className="k-modalback" onClick={() => setSoloOpen(false)}>
            <div className="k-modal k-privroom" dir="rtl" role="dialog" aria-label="العب لوحدك" onClick={e => e.stopPropagation()}>
                <h3>العب لوحدك</h3>
                {[2, 3, 4].map(c => <button key={c} type="button" className="k-btn primary big" onClick={() => { setSoloOpen(false); setSoloN(c); setMode('solo'); }}>ضد {c} كمبيوتر</button>)}
                <button type="button" className="k-btn small" onClick={() => setSoloOpen(false)}>إغلاق</button>
            </div>
        </div> : null}
        {privOpen ? <div className="k-modalback" onClick={() => setPrivOpen(false)}>
            <div className="k-modal k-privroom" dir="rtl" role="dialog" aria-label="غرفة خاصة" onClick={e => e.stopPropagation()}>
                <h3>غرفة خاصة</h3>
                {step === 'main' ? <>
                    <button type="button" className="k-btn primary big" onClick={() => { setPrivOpen(false); setCode(makeCode()); enter('host'); }}>اعمل غرفة جديدة</button>
                    <button type="button" className="k-btn big" onClick={() => { setCode(''); setStep('join'); }}>ادخل غرفة بكود</button>
                </> : <div className="k-row"><input className="k-input code" value={code} maxLength={6} placeholder="الكود" dir="ltr" onChange={e => setCode(e.target.value.toUpperCase())} />
                    <button type="button" className="k-btn primary" disabled={code.trim().length !== 6} onClick={() => { setPrivOpen(false); enter('guest'); }}>ادخل</button></div>}
                <button type="button" className="k-btn small" onClick={() => setPrivOpen(false)}>إغلاق</button>
            </div>
        </div> : null}
        {!soloOpen && !privOpen ? resumeCard : null}
    </>;
}

function MusicBtn() {
    const [on, setOn] = useState(isMusicOn());
    useEffect(() => {
        const go = () => { if (isMusicOn()) startMusic(); };
        const evs = ['pointerdown', 'touchend', 'keydown'];
        evs.forEach(e => window.addEventListener(e, go, { passive: true }));
        const iv = setInterval(go, 1500);
        return () => { evs.forEach(e => window.removeEventListener(e, go)); clearInterval(iv); };
    }, []);
    return <button type="button" className="k-music" aria-label={on ? 'وقّف الموسيقى' : 'شغّل الموسيقى'} onClick={() => { setMusic(!on); setOn(!on); }}>{on ? '🎵' : '🎵\u0338'}</button>;
}

async function qrPngBlob(link: string): Promise<Blob | null> {
    try {
        const q = qrcode(0, 'M'); q.addData(link); q.make();
        const n = q.getModuleCount(); const cell = 12; const pad = 4 * cell; const size = n * cell + pad * 2;
        const cv = document.createElement('canvas'); cv.width = size; cv.height = size;
        const ctx = cv.getContext('2d'); if (!ctx) return null;
        ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, size, size); ctx.fillStyle = '#000';
        for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) ctx.fillRect(pad + c * cell, pad + r * cell, cell, cell);
        return await new Promise<Blob | null>(res => cv.toBlob(b => res(b), 'image/png'));
    } catch { return null; }
}

function RulesBtn() {
    const [open, setOpen] = useState(false);
    return <>
        <button type="button" className="k-btn k-rulesbtn" onClick={() => setOpen(true)}>قواعد اللعبة</button>
        {open ? <div className="k-qrback" onClick={() => setOpen(false)}>
            <div className="k-qrbox k-rulesbox" dir="rtl" onClick={e => e.stopPropagation()}>
                <h3>قواعد كوهاندل</h3>
                <ul>{RULES.map(r => <li key={r}>{r}</li>)}</ul>
                <button type="button" className="k-btn primary" onClick={() => setOpen(false)}>تمام</button>
            </div>
        </div> : null}
    </>;
}

function QrBtn() {
    const [open, setOpen] = useState(false);
    const [note, setNote] = useState('');
    const shareQr = async (link: string) => {
        const blob = await qrPngBlob(link);
        if (!blob) { setNote('مقدرتش أجهز صورة الكود'); return; }
        const file = new File([blob], 'kuhhandel-qr.png', { type: 'image/png' });
        const nav: any = navigator;
        try {
            if (nav.canShare && nav.canShare({ files: [file] }) && nav.share) { await nav.share({ files: [file], title: 'كود لعبة كوهاندل' }); setNote(''); return; }
        } catch (e: any) { if (e && e.name === 'AbortError') return; }
        const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'kuhhandel-qr.png';
        document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
        setNote('المتصفح مش بيدعم المشاركة، نزّلت صورة الكود في التنزيلات. ابعتها من هناك.');
    };
    const copyLink = async (link: string) => {
        try { await navigator.clipboard.writeText(link); setNote('اللينك اتنسخ'); } catch { setNote('مقدرتش أنسخ اللينك'); }
    };
    // shown on the home page only (the page with the animal-card hero), never inside a game or room
    const [home, setHome] = useState(() => !!document.querySelector('.k-hero'));
    useEffect(() => { const t = setInterval(() => setHome(!!document.querySelector('.k-hero')), 300); return () => clearInterval(t); }, []);
    if (!home && !open) return null;
    const link = window.location.origin + window.location.pathname;
    let img = '';
    if (open) { try { const q = qrcode(0, 'M'); q.addData(link); q.make(); img = q.createDataURL(8, 16); } catch { img = ''; } }
    return <>
        <button type="button" className="k-qrbtn" aria-label="QR للعبة" onClick={() => setOpen(true)}>QR</button>
        {open ? <div className="k-qrback" onClick={() => setOpen(false)}>
            <div className="k-qrbox" dir="rtl" onClick={e => e.stopPropagation()}>
                <h3>صوّر الكود وادخل اللعبة</h3>
                {img ? <img src={img} alt="QR" width={240} height={240} /> : <p>مقدرتش أعمل الكود</p>}
                <button type="button" className="k-btn primary" onClick={() => { void shareQr(link); }}>📤 ابعت صورة الباركود</button>
                <button type="button" className="k-btn small" onClick={() => { void copyLink(link); }}>🔗 انسخ اللينك</button>
                {note ? <small role="status">{note}</small> : null}
                <small dir="ltr">{link}</small>
                <button type="button" className="k-btn" onClick={() => { setOpen(false); setNote(''); }}>قفل</button>
            </div>
        </div> : null}
    </>;
}

function ExitBtn() {
    // home page only, same trick as QrBtn
    const [confirm, setConfirm] = useState(false);
    const [bye, setBye] = useState(false);
    const [home, setHome] = useState(() => !!document.querySelector('.k-hero'));
    useEffect(() => { const t = setInterval(() => setHome(!!document.querySelector('.k-hero')), 300); return () => clearInterval(t); }, []);
    if (!home && !confirm && !bye) return null;
    const go = () => {
        setConfirm(false);
        try { signOut(); } catch { /* ignore */ }
        setBye(true);
        try { window.close(); } catch { /* browsers usually refuse */ }
    };
    if (bye) return <div className="k-qrback"><div className="k-qrbox" dir="rtl">
        <h3>مع السلامة 👋</h3>
        <p>تقدر تقفل الصفحة دلوقتي.</p>
        <button type="button" className="k-btn" onClick={() => setBye(false)}>ارجع للعبة</button>
    </div></div>;
    return <>
        <button type="button" className="k-exitbtn" aria-label="خروج من اللعبة" onClick={() => setConfirm(true)}>✕</button>
        {confirm ? <div className="k-qrback" onClick={() => setConfirm(false)}>
            <div className="k-qrbox" dir="rtl" onClick={e => e.stopPropagation()}>
                <h3>متأكد إنك عايز تقفل اللعبة؟</h3>
                <div className="k-row"><button type="button" className="k-exit" onClick={go}>خروج</button><button type="button" className="k-btn" onClick={() => setConfirm(false)}>رجوع</button></div>
            </div>
        </div> : null}
    </>;
}

function VoiceBtn() {
    const [m, setM] = useState<VoiceMode>(getVoice());
    const next: VoiceMode = m === 'f' ? 'm' : m === 'm' ? 'off' : 'f';
    const label = m === 'f' ? 'صوت: بنت' : m === 'm' ? 'صوت: ولد' : 'الصوت مقفول';
    return <button type="button" className="k-voicebtn" aria-label={label} title={label} onClick={() => { setVoice(next); setM(next); if (next !== 'off') say('welcome', true); }}>{m === 'f' ? '👩' : m === 'm' ? '👨' : '🔇'}</button>;
}

function mockState(n: number, v?: string): S {
    const names = ['أنت', 'محمد', 'داليا', 'خالد', 'ناديه'].slice(0, n);
    const animals = [
        [0, 0, 2, 0, 1, 0, 0, 0, 0, 0],
        [4, 0, 0, 0, 0, 1, 0, 0, 0, 0],
        [0, 0, 1, 0, 2, 0, 0, 0, 0, 1],
        [0, 3, 0, 0, 0, 0, 0, 1, 0, 0],
        [0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
    ];
    const money = [
        [0, 0, 10, 10, 50, 100],
        [0, 0, 0, 10, 10, 50],
        [0, 0, 10, 50],
        [0, 10, 10, 10],
        [0, 0, 50],
    ];
    const players = names.map((name, i) => ({ name, human: i === 0, money: money[i], animals: animals[i] }));
    const phase: any = v === 'seller' ? { t: 'sellerChoice', animal: 4, seller: 0, buyer: 2, amt: 80, raises: 0 }
        : v === 'buy' ? { t: 'buyerChoice', animal: 4, seller: 1, buyer: 0, amt: 80, raises: 0 }
        : v === 'trade' ? { t: 'trade', animal: 4, c: 2, d: 0, qty: 1, offer: [10, 10], round: 1, stage: 'defend' }
        : v === 'sealed' ? { t: 'auction', animal: 4, seller: 1, order: [0, 2], i: 0, high: null, pass: 0, limits: {}, sealed: {}, mode: 'sealed' }
        : v === 'turn' ? { t: 'turn' }
        : v === 'over' ? { t: 'over' }
        : { t: 'auction', animal: 4, seller: 1, order: players.map((_, i) => i).filter(i => i !== 1), i: 0, high: { p: 2, amt: 90 }, pass: 0, limits: {}, sealed: {}, mode: 'open' };
    return {
        sold: players.map(() => 3), players, deck: Array.from({ length: 31 }, (_, i) => i % 10),
        turn: 0, donkeys: 0,
        phase,
        log: ['محمد كشف خروف وبدأ هندلة', 'داليا زوّدت لـ 90', 'أنت عدّيت'],
        msg: 'أعلى سعر: 90 (داليا). دورك تهندل',
        emptyTurns: 0,
    };
}

function TablePreview() {
    const q = /[?&]n=([345])/.exec(location.search);
    const vq = /[?&]ph=([a-z]+)/.exec(location.search);
    const v = vq ? vq[1] : undefined;
    const start = q ? Number(q[1]) : 3;
    const [n, setN] = useState(start);
    const [s, setS] = useState<S>(() => mockState(start, v));
    const [rec, setRec] = useState<'idle' | 'rec'>('idle');
    const chat = /[?&]chat=1/.test(location.search);
    const base = new Date(); base.setSeconds(0, 0);
    const demoMsgs: Msg[] = [
        { id: 'd1', pid: 'p2', name: 'داليا', text: 'هندل بـ 90', at: base.getTime() - 4 * 60000 },
        { id: 'd2', pid: 'p3', name: 'خالد', text: 'أنا معايا كروت خروف كتير، هستنى', at: base.getTime() - 2 * 60000 },
        { id: 'd3', pid: 'p1', name: 'محمد', text: 'طيب أنا هعدّي المرة دي', at: base.getTime() - 40000 },
    ];
    const pick = (k: number) => { setN(k); setS(mockState(k, v)); };
    return <>
        {q ? null : <div className="kt-prevbar">
            <span>معاينة التصميم الجديد</span>
            {[3, 4, 5].map(k => <button key={k} type="button" className={'k-btn small' + (n === k ? ' primary' : '')} onClick={() => pick(k)}>{k} لاعبين</button>)}
        </div>}
        <Game s={s} meIdx={0} dispatch={() => { }} online reacts={[]} onReact={() => { }} unreadChat={2}
            top={<div className="k-room"><span>لعبة أونلاين</span><span className="k-ok">متصل</span></div>}
            onChat={() => { }} onVoice={() => setRec(rec === 'rec' ? 'idle' : 'rec')} voiceRec={rec} voiceSecs={7} />
        {chat ? <ChatPanel open onOpen={() => { }} onClose={() => { }} msgs={demoMsgs} me="p1" onText={() => { }} onVoice={() => { }}
            rec="idle" secs={0} note="" others={[{ pid: 'p2', name: 'داليا' }, { pid: 'p3', name: 'خالد' }]} /> : null}
    </>;
}

function goFullLandscape() {
    try {
        const el: any = document.documentElement;
        const req = el.requestFullscreen || el.webkitRequestFullscreen;
        if (req && !document.fullscreenElement) {
            const p = req.call(el, { navigationUI: 'hide' });
            if (p && p.catch) p.catch(() => { });
        }
        const so: any = (screen as any).orientation;
        if (so && so.lock) {
            const q = so.lock('landscape');
            if (q && q.catch) q.catch(() => { });
        }
    } catch { /* refused or unsupported: the rotate screen covers it */ }
}

export function App() {
    useEffect(() => {
        const onTap = (e: Event) => {
            const el = (e.target as HTMLElement | null)?.closest && (e.target as HTMLElement).closest('button');
            if (!el) return;
            const txt = el.textContent || '';
            if (!/ابدأ اللعبة|ضد |اعمل غرفة|ادخل|العب أونلاين|يلا نلعب|كمّل/.test(txt)) return;
            goFullLandscape();
        };
        document.addEventListener('pointerdown', onTap, true);
        return () => document.removeEventListener('pointerdown', onTap, true);
    }, []);
    if ((window as any).__KH_PREVIEW__ === true) return <TablePreview />;
    return <><AppInner /><QrBtn /><ExitBtn /></>;
}
