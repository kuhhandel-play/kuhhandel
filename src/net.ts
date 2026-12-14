// Realtime relay over Supabase Realtime "broadcast" (free tier). No history: every message is live only.
const REF = 'zcxvlnrszunyknzyyudm';
const KEY = 'sb_publishable_bAqkSTf6lI2WZ1hep4N-YQ_MbV2aSrW';
const WS_URL = `wss://${REF}.supabase.co/realtime/v1/websocket?apikey=${KEY}&vsn=1.0.0`;
export const DISCOVER = 'kuhhandel-lobby-v1';
export const topicFor = (code: string) => 'kuhhandel-room-v1-' + code.toLowerCase();
const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));

type Sub = { onMsg: (m: any, ev?: any) => void; onStatus: (ok: boolean) => void };
type Chan = { subs: Set<Sub>; joined: boolean; joinRef: string };
const chans = new Map<string, Chan>();
let ws: WebSocket | null = null;
let wsOpen = false;
let connecting = false;
let hb: any = null;
let rc = 0;
let lastIn = Date.now();
let lastBeat = 0;
// a phone that slept or changed network can leave the socket half-open: no close event ever comes,
// so everything the player sends disappears and the room still says "connected". Watch for silence
// (the relay answers a heartbeat every 25s, so 35 quiet seconds mean the link is gone) and rebuild it.
const SILENT_MS = 24000;
// tear the socket down locally as well: a dead socket often never fires its own close event
function rebuild() {
    const s = ws;
    ws = null; wsOpen = false; connecting = false;
    if (hb) { clearInterval(hb); hb = null; }
    chans.forEach(c => { c.joined = false; c.subs.forEach(x => x.onStatus(false)); });
    rc = 0;
    try { s?.close(); } catch { /* ignore */ }
    setTimeout(connect, 400);
}
function kickIfSilent() {
    if (!ws || !wsOpen) return;
    if (Date.now() - lastIn < SILENT_MS) return;
    rebuild();
}
if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', () => {
        if (document.visibilityState !== 'visible') return;
        if (Date.now() - lastIn > 8000) rebuild();
    });
}
let ref = 0;
const nextRef = () => String(++ref);
const raw = (o: unknown) => { try { ws?.send(JSON.stringify(o)); } catch { /* ignore */ } };

function join(name: string, c: Chan) {
    c.joinRef = nextRef();
    raw({ topic: 'realtime:' + name, event: 'phx_join', ref: c.joinRef, join_ref: c.joinRef, payload: { config: { broadcast: { self: false, ack: false }, presence: { key: '' }, postgres_changes: [], private: false }, access_token: KEY } });
}

function connect() {
    if (ws || connecting) return;
    if (chans.size === 0) return;
    connecting = true;
    let s: WebSocket;
    try { s = new WebSocket(WS_URL); } catch { connecting = false; setTimeout(connect, 3000); return; }
    ws = s;
    s.onopen = () => {
        connecting = false; wsOpen = true; rc = 0; lastIn = Date.now();
        chans.forEach((c, n) => { c.joined = false; join(n, c); });
        hb = setInterval(() => {
            if (Date.now() - lastBeat > 8000) { lastBeat = Date.now(); raw({ topic: 'phoenix', event: 'heartbeat', payload: {}, ref: nextRef() }); }
            kickIfSilent();
        }, 3000);
    };
    s.onmessage = e => {
        lastIn = Date.now();
        let m: any; try { m = JSON.parse(String(e.data)); } catch { return; }
        const name = typeof m.topic === 'string' && m.topic.startsWith('realtime:') ? m.topic.slice(9) : '';
        const c = name ? chans.get(name) : undefined;
        if (!c) return;
        if (m.event === 'phx_reply' && m.ref === c.joinRef) {
            const ok = m.payload && m.payload.status === 'ok';
            c.joined = ok;
            c.subs.forEach(x => x.onStatus(ok));
            if (!ok) setTimeout(() => { if (chans.get(name) === c && wsOpen) join(name, c); }, 4000);
        } else if (m.event === 'broadcast' && m.payload && m.payload.payload) {
            const p = m.payload.payload;
            let ev: any;
            if (p && typeof p === 'object' && typeof p.__audio === 'string') { ev = { attachment: { url: p.__audio } }; delete p.__audio; }
            c.subs.forEach(x => { try { x.onMsg(p, ev); } catch { /* ignore */ } });
        } else if (m.event === 'phx_close' || m.event === 'phx_error') {
            c.joined = false; c.subs.forEach(x => x.onStatus(false));
            setTimeout(() => { if (chans.get(name) === c && wsOpen) join(name, c); }, 3000);
        }
    };
    const drop = () => {
        if (ws !== s) return;
        ws = null; wsOpen = false; connecting = false;
        if (hb) { clearInterval(hb); hb = null; }
        chans.forEach(c => { c.joined = false; c.subs.forEach(x => x.onStatus(false)); });
        rc++;
        setTimeout(connect, Math.min(2000 * rc, 15000));
    };
    s.onclose = drop;
    s.onerror = () => { try { s.close(); } catch { /* ignore */ } };
}

function chan(name: string): Chan {
    let c = chans.get(name);
    if (!c) { c = { subs: new Set(), joined: false, joinRef: '' }; chans.set(name, c); if (wsOpen) join(name, c); }
    connect();
    return c;
}

async function waitJoined(name: string, ms = 8000) {
    const c = chan(name);
    const t0 = Date.now();
    while (!c.joined && Date.now() - t0 < ms) await sleep(150);
    if (!c.joined) throw new Error('not-joined');
}

export async function post(topic: string, obj: unknown) {
    await waitJoined(topic);
    raw({ topic: 'realtime:' + topic, event: 'broadcast', ref: nextRef(), payload: { type: 'broadcast', event: 'm', payload: obj } });
}

const toDataUrl = (b: Blob) => new Promise<string>((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result)); r.onerror = () => rej(new Error('read')); r.readAsDataURL(b); });

// voice notes ride the same channel as a base64 data URL next to the chat payload
export async function putAttachment(topic: string, blob: Blob, _filename: string, meta: unknown) {
    const url = await toDataUrl(blob);
    if (url.length > 220000) throw new Error('too-big');
    await post(topic, { ...(meta as object), __audio: url });
}

// send with retries
export async function sendRetry(topic: string, obj: unknown, tries = 8) {
    for (let k = 0; k < tries; k++) {
        try { await post(topic, obj); return true; } catch { await sleep(k === 0 ? 800 : 3000); }
    }
    return false;
}

// publishes only the latest payload; older ones are dropped when a newer one is waiting
export function makePublisher(topic: string, getPayload: () => unknown | null) {
    let busy = false, dirty = false;
    return async function flush() {
        dirty = true;
        if (busy) return;
        busy = true;
        while (dirty) {
            dirty = false;
            const p = getPayload();
            if (p === null) break;
            try { await post(topic, p); } catch { dirty = true; await sleep(3000); }
        }
        busy = false;
    };
}

export function subscribe(topic: string, onMsg: (m: any, ev?: any) => void, onStatus: (ok: boolean) => void) {
    const c = chan(topic);
    const sub: Sub = { onMsg, onStatus };
    c.subs.add(sub);
    if (c.joined) onStatus(true);
    return () => {
        c.subs.delete(sub);
        if (c.subs.size === 0) {
            setTimeout(() => {
                if (c.subs.size === 0 && chans.get(topic) === c) {
                    chans.delete(topic);
                    raw({ topic: 'realtime:' + topic, event: 'phx_leave', payload: {}, ref: nextRef() });
                }
            }, 1500);
        }
    };
}

const ALPHA = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const makeCode = () => Array.from({ length: 6 }, () => ALPHA[Math.floor(Math.random() * ALPHA.length)]).join('');
export const makePid = () => Math.random().toString(36).slice(2, 10);
