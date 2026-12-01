// Pre-recorded Egyptian Arabic voice lines (female / male / off), bundled as mp3 data URLs.
import { animalAt, onAnimalSound } from './sound';
import m_welcome from './voice/m_welcome.mp3';
import m_my_turn from './voice/m_my_turn.mp3';
import m_timer from './voice/m_timer.mp3';
import m_won_auction from './voice/m_won_auction.mp3';
import m_lost_auction from './voice/m_lost_auction.mp3';
import m_free from './voice/m_free.mp3';
import m_trade from './voice/m_trade.mp3';
import m_donkey from './voice/m_donkey.mp3';
import m_win from './voice/m_win.mp3';
import m_lose from './voice/m_lose.mp3';
import m_tie from './voice/m_tie.mp3';
import m_bought_animal from './voice/m_bought_animal.mp3';
import m_three_animals from './voice/m_three_animals.mp3';
import m_quartet from './voice/m_quartet.mp3';
import m_no_money from './voice/m_no_money.mp3';
import m_flip from './voice/m_flip.mp3';
import m_pass from './voice/m_pass.mp3';
import m_sold from './voice/m_sold.mp3';
import m_seller_buys from './voice/m_seller_buys.mp3';
import m_buyer_raise from './voice/m_buyer_raise.mp3';
import m_challenge from './voice/m_challenge.mp3';
import m_counter from './voice/m_counter.mp3';
import m_duel_win from './voice/m_duel_win.mp3';
import m_duel_lose from './voice/m_duel_lose.mp3';

export type VoiceKey = 'welcome' | 'my_turn' | 'timer' | 'won_auction' | 'lost_auction' | 'free' | 'trade' | 'donkey' | 'win' | 'lose' | 'tie' | 'bought_animal' | 'three_animals' | 'quartet' | 'no_money' | 'flip' | 'pass' | 'sold' | 'seller_buys' | 'buyer_raise' | 'challenge' | 'counter' | 'duel_win' | 'duel_lose';
export type VoiceMode = 'f' | 'm' | 'off';
const CLIPS: Record<'m', Partial<Record<VoiceKey, string>>> = {
    m: { welcome: m_welcome, my_turn: m_my_turn, timer: m_timer, won_auction: m_won_auction, lost_auction: m_lost_auction, free: m_free, trade: m_trade, donkey: m_donkey, win: m_win, lose: m_lose, tie: m_tie, bought_animal: m_bought_animal, three_animals: m_three_animals, quartet: m_quartet, no_money: m_no_money , flip: m_flip, pass: m_pass, sold: m_sold, seller_buys: m_seller_buys, buyer_raise: m_buyer_raise, challenge: m_challenge, counter: m_counter, duel_win: m_duel_win, duel_lose: m_duel_lose},
};
const KEY = 'kh-voice';
let mode: VoiceMode = 'm'; // only the man's voice is used
let cur: HTMLAudioElement | null = null;
let lastAt = 0;
onAnimalSound(() => { if (cur) { cur.pause(); cur = null; } });
export function getVoice(): VoiceMode { return mode; }
export function setVoice(m: VoiceMode) { mode = m; try { localStorage.setItem(KEY, m); } catch { /* private mode */ } if (m === 'off' && cur) { cur.pause(); cur = null; } }
export function say(k: VoiceKey, force = false) {
    if (mode === 'off') return;
    const now = Date.now();
    if (!force && now - animalAt < 3200) return; // animal reveal: only the animal sound, no voice line over it
    if (!force && now - lastAt < 900) return; // never talk over ourselves
    lastAt = now;
    try {
        if (cur) cur.pause();
        const src = CLIPS.m[k]; if (!src) return;
        const a = new Audio(src); a.volume = 1; cur = a;
        void a.play().catch(() => { /* autoplay blocked until the first tap */ });
    } catch { /* no audio */ }
}
