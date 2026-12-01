import { useSyncExternalStore } from 'react';

const URL_BASE = 'https://zcxvlnrszunyknzyyudm.supabase.co';
const KEY = 'sb_publishable_bAqkSTf6lI2WZ1hep4N-YQ_MbV2aSrW';
const MAIL_DOMAIN = '@example.com';

export type Prog = { pts: number; wins: number; losses: number };
export type Acct = {
    user: string | null;
    uid: string | null;
    prog: Prog | null;
    busy: boolean;
    msg: string;
    saveState: 'idle' | 'saving' | 'saved' | 'error';
};

let access = '';
let refresh = '';
let expiresAt = 0;
let state: Acct = { user: null, uid: null, prog: null, busy: false, msg: '', saveState: 'idle' };
const subs = new Set<() => void>();
const set = (p: Partial<Acct>) => { state = { ...state, ...p }; subs.forEach(f => f()); };
export const getAcct = () => state;
export function useAcct(): Acct { return useSyncExternalStore(f => { subs.add(f); return () => { subs.delete(f); }; }, getAcct, getAcct); }

export const cleanName = (n: string) => n.trim().toLowerCase();
export const validName = (n: string) => /^[a-z0-9_]{3,20}$/.test(cleanName(n));
const emailFor = (n: string) => cleanName(n) + MAIL_DOMAIN;

async function call(path: string, init: RequestInit & { auth?: boolean } = {}): Promise<Response> {
    const headers: Record<string, string> = { apikey: KEY, 'Content-Type': 'application/json', ...(init.headers as any) };
    if (init.auth) {
        if (Date.now() > expiresAt - 60000 && refresh) await doRefresh();
        headers.Authorization = 'Bearer ' + access;
    }
    return fetch(URL_BASE + path, { ...init, headers });
}

async function doRefresh() {
    const r = await call('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: JSON.stringify({ refresh_token: refresh }) });
    if (!r.ok) throw new Error('session');
    const j = await r.json();
    access = j.access_token; refresh = j.refresh_token; expiresAt = Date.now() + (j.expires_in || 3600) * 1000;
}

const ERR: Record<string, string> = {
    invalid_credentials: 'اسم المستخدم أو كلمة السر غلط',
    user_already_exists: 'الاسم ده مستخدم، اختار اسم تاني',
    weak_password: 'كلمة السر ضعيفة، خليها 8 حروف أو أكتر',
    over_request_rate_limit: 'محاولات كتير، استنى شوية وجرب تاني',
    over_email_send_rate_limit: 'محاولات كتير، استنى شوية وجرب تاني',
};

async function finish(j: any, name: string) {
    access = j.access_token; refresh = j.refresh_token; expiresAt = Date.now() + (j.expires_in || 3600) * 1000;
    const uid = j.user?.id as string;
    set({ user: cleanName(name), uid, prog: null, msg: '', saveState: 'idle' });
    await loadProgress();
}

async function authCall(kind: 'signup' | 'login', name: string, password: string) {
    if (!validName(name)) { set({ msg: 'الاسم لازم يكون من 3 لـ 20 حرف إنجليزي أو رقم أو _' }); return false; }
    if (password.length < 8) { set({ msg: 'كلمة السر لازم تكون 8 حروف أو أكتر' }); return false; }
    set({ busy: true, msg: '' });
    try {
        const path = kind === 'signup' ? '/auth/v1/signup' : '/auth/v1/token?grant_type=password';
        const r = await call(path, { method: 'POST', body: JSON.stringify({ email: emailFor(name), password }) });
        const j = await r.json().catch(() => ({}));
        if (!r.ok || !j.access_token) {
            const m = ERR[j.error_code] || (kind === 'signup' && j.msg ? 'مقدرتش أعمل الحساب' : 'مقدرتش أدخل، جرب تاني');
            set({ busy: false, msg: m });
            return false;
        }
        await finish(j, name);
        set({ busy: false });
        return true;
    } catch {
        set({ busy: false, msg: 'مفيش اتصال بالخدمة، جرب تاني' });
        return false;
    }
}

export const signUp = (n: string, p: string) => authCall('signup', n, p);
export const signIn = (n: string, p: string) => authCall('login', n, p);
export function signOut() { access = ''; refresh = ''; expiresAt = 0; set({ user: null, uid: null, prog: null, msg: '', saveState: 'idle' }); }

export async function loadProgress() {
    if (!state.uid) return;
    try {
        const r = await call('/rest/v1/kuh_progress?select=pts,wins,losses&user_id=eq.' + state.uid, { auth: true });
        if (!r.ok) throw new Error('load');
        const rows = await r.json();
        set({ prog: rows[0] ? { pts: rows[0].pts, wins: rows[0].wins, losses: rows[0].losses } : { pts: 0, wins: 0, losses: 0 }, saveState: 'idle' });
    } catch { set({ prog: null, saveState: 'error', msg: 'مقدرتش أحمّل رصيدك' }); }
}

export async function saveProgress(p: Prog) {
    if (!state.uid) return;
    set({ prog: p, saveState: 'saving' });
    try {
        const r = await call('/rest/v1/kuh_progress?on_conflict=user_id', {
            method: 'POST', auth: true,
            headers: { Prefer: 'resolution=merge-duplicates' } as any,
            body: JSON.stringify({ user_id: state.uid, pts: p.pts, wins: p.wins, losses: p.losses, updated_at: new Date().toISOString() }),
        });
        set({ saveState: r.ok ? 'saved' : 'error' });
    } catch { set({ saveState: 'error' }); }
}
