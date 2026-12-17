export const ANIMALS = [
    { n: 'ديك', v: 10, e: '🐓' },
    { n: 'وزة', v: 40, e: '🦆' },
    { n: 'قطة', v: 90, e: '🐈' },
    { n: 'كلب', v: 160, e: '🐕' },
    { n: 'خروف', v: 250, e: '🐑' },
    { n: 'معزة', v: 350, e: '🐐' },
    { n: 'حمار', v: 500, e: '🫏' },
    { n: 'جاموسة', v: 650, e: '🐃' },
    { n: 'بقرة', v: 800, e: '🐄' },
    { n: 'حصان', v: 1000, e: '🐎' },
];
const BOT_POOL = ['محمد', 'خالد', 'مصطفى', 'داليا', 'ناديه', 'رودي', 'دودو', 'نانا', 'مودي'];
export function pickBots(n: number, avoid: string[] = []): string[] {
    const p = BOT_POOL.filter(x => !avoid.includes(x));
    for (let i = p.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; }
    return p.slice(0, n);
}
export const DONKEY = 6;
export const DONKEY_PAY = [50, 100, 200, 500];
export const MONEY_VALUES = [0, 10, 50, 100, 200, 500];

export type P = { name: string; human: boolean; money: number[]; animals: number[] };
export type Phase =
    | { t: 'turn' }
    | { t: 'auction'; animal: number; seller: number; order: number[]; i: number; high: { p: number; amt: number } | null; pass: number; limits: Record<number, number>; sealed: Record<number, number>; mode: 'open' | 'sealed'; noOver?: number[] }
    | { t: 'sellerChoice'; animal: number; seller: number; buyer: number; amt: number; raises?: number }
    | { t: 'buyerChoice'; animal: number; seller: number; buyer: number; amt: number; raises: number }
    | { t: 'trade'; c: number; d: number; animal: number; qty: number; offer: number[]; round: number; stage: 'defend' }
    | { t: 'over' };
export type S = { sold: number[]; players: P[]; deck: number[]; turn: number; donkeys: number; phase: Phase; log: string[]; msg: string; emptyTurns: number; reveal?: { id: number; c: number; d: number; animal: number; qty: number; cn: number; dn: number; winner: number; accepted: boolean; tie?: boolean; paidC?: number; paidD?: number }; lastA?: { a: number; winner: number; loser: number; paidW: number; paidL: number; amt: number }; bluff?: { p: number; turns: number; until: number } };
export type Action =
    | { type: 'auction' }
    | { type: 'bid'; amt: number; by?: number }
    | { type: 'pass' }
    | { type: 'sellerBuy' }
    | { type: 'sellerTake' }
    | { type: 'buyerAccept' }
    | { type: 'buyerRaise'; amt: number }
    | { type: 'challenge'; d: number; animal: number; offer: number[] }
    | { type: 'accept' }
    | { type: 'counter'; offer: number[] }

export const MAX_RAISES = 3;
export const sum = (m: number[]) => m.reduce((a, b) => a + b, 0);
const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));
const rnd = Math.random;
function shuffle<T>(a: T[]): T[] {
    const r = a.slice();
    for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; }
    return r;
}
const sortMoney = (m: number[]) => m.sort((a, b) => a - b);

export function newGame(names?: string[], humans?: boolean[]): S {
    const deck = shuffle(Array.from({ length: 40 }, (_, i) => Math.floor(i / 4)));
    const nm = names ?? ['أنت', ...pickBots(3)];
    const players: P[] = nm.map((name, i) => ({ name, human: humans ? humans[i] : i === 0, money: [0, 0, 10, 10, 10, 10, 50], animals: Array(10).fill(0) }));
    const turn = Math.floor(rnd() * nm.length);
    return { sold: players.map(() => 0), players, deck, turn, donkeys: 0, phase: { t: 'turn' }, log: [], msg: 'اللعبة بدأت. الدور ' + (players[turn].human ? 'عليك' : 'على ' + players[turn].name) + '.', emptyTurns: 0 };
}

function say(s: S, t: string) { s.log = [t, ...s.log].slice(0, 40); s.msg = t; }

// pick cards from `from` worth at least amt with the smallest overpay
export function pickPayment(money: number[], amt: number): number[] {
    const cards = money.filter(v => v > 0);
    let reach = new Map<number, number[]>([[0, []]]);
    for (let i = 0; i < cards.length; i++) {
        const next = new Map(reach);
        reach.forEach((idx, sm) => {
            const ns = sm + cards[i];
            if (!next.has(ns)) next.set(ns, [...idx, i]);
        });
        reach = next;
    }
    let best = -1;
    reach.forEach((_, sm) => { if (sm >= amt && (best < 0 || sm < best)) best = sm; });
    if (best < 0) return cards;
    return (reach.get(best) || []).map(i => cards[i]);
}
function removeCards(m: number[], cards: number[]) {
    for (const c of cards) { const i = m.indexOf(c); if (i >= 0) m.splice(i, 1); }
}
function owns(money: number[], cards: number[]): boolean {
    const pool = money.slice();
    for (const v of cards) { const i = pool.indexOf(v); if (i < 0) return false; pool.splice(i, 1); }
    return true;
}
function transfer(s: S, from: number, to: number, cards: number[]) {
    removeCards(s.players[from].money, cards);
    s.players[to].money.push(...cards);
    sortMoney(s.players[to].money);
}
function pay(s: S, from: number, to: number, amt: number): number {
    const cards = pickPayment(s.players[from].money, amt);
    transfer(s, from, to, cards);
    return sum(cards);
}

export function validTrades(s: S, c: number) {
    const out: { d: number; animal: number; qty: number }[] = [];
    // duels open up only once every player has put at least 3 animals up for sale
    if (!(s.sold || []).length || !s.sold.every(x => x >= SEALED_AFTER)) return out;
    for (let d = 0; d < s.players.length; d++) {
        if (d === c) continue;
        for (let a = 0; a < 10; a++) {
            const cc = s.players[c].animals[a], dd = s.players[d].animals[a];
            if (cc > 0 && dd > 0 && cc < 4 && dd < 4) out.push({ d, animal: a, qty: Math.min(cc, dd, 2) });
        }
    }
    return out;
}

export function scores(s: S) {
    return s.players.map(p => {
        let pts = 0, q = 0;
        p.animals.forEach((n, a) => { if (n === 4) { pts += ANIMALS[a].v; q++; } });
        return { pts: pts * q, quartets: q, base: pts };
    });
}

function endTurn(s: S) {
    if (s.bluff) {
        s.bluff.turns--;
        if (s.bluff.turns <= 0 || Date.now() > s.bluff.until) delete s.bluff;
    }
    const done = ANIMALS.every((_, a) => s.players.some(p => p.animals[a] === 4));
    if (done) return finish(s);
    if (s.deck.length === 0) {
        s.emptyTurns++;
        if (s.emptyTurns > 14) return finish(s);
    }
    const n = s.players.length;
    for (let k = 1; k <= n; k++) {
        const nxt = (s.turn + k) % n;
        if (s.deck.length > 0 || validTrades(s, nxt).length > 0) {
            s.turn = nxt;
            s.phase = { t: 'turn' };
            return;
        }
    }
    finish(s);
}
function finish(s: S) {
    s.phase = { t: 'over' };
    const sc = scores(s);
    const best = Math.max(...sc.map(x => x.pts));
    const winners = s.players.filter((_, i) => sc[i].pts === best).map(p => p.name).join(' و ');
    say(s, `خلصت اللعبة. الفايز: ${winners} (${best} نقطة).`);
}

function startAuction(s: S) {
    delete s.lastA;
    const card = s.deck.shift() as number;
    const seller = s.turn;
    const n = s.players.length;
    if (card === DONKEY) {
        const amt = DONKEY_PAY[Math.min(s.donkeys, 3)];
        s.donkeys++;
        s.players.forEach(p => { p.money.push(amt); sortMoney(p.money); });
        say(s, `اتكشف حمار! كل لاعب خد ${amt} من البنك.`);
    }
    const all = Array.from({ length: n - 1 }, (_, k) => (seller + 1 + k) % n);
    if (!s.sold) s.sold = s.players.map(() => 0);
    // every sale is an open auction: everyone sees every bid, from the first card to the last
    const mode: 'open' = 'open';
    const order = all;
    const limits: Record<number, number> = {};
    order.forEach(p => {
        if (s.players[p].human) return;
        limits[p] = botCap(s, p, card);
    });
    s.sold[seller]++;
    s.phase = { t: 'auction', animal: card, seller, order, i: 0, high: null, pass: 0, limits, sealed: {}, mode };
    say(s, `${youDo(s, seller, 'كشف', 'كشفت')} ${ANIMALS[card].e} ${ANIMALS[card].n} للهندلة.`);
}

// a sale cancelled over a bluff: the card goes back to the seller, who auctions it again right away.
// Same card, same seller, no second donkey payout and no extra "sold" count: it is the same sale attempt.
function reAuction(s: S, card: number, seller: number) {
    delete s.lastA;
    const n = s.players.length;
    const order = Array.from({ length: n - 1 }, (_, k) => (seller + 1 + k) % n);
    const mode: 'open' = 'open';
    const limits: Record<number, number> = {};
    order.forEach(p => {
        if (s.players[p].human) return;
        limits[p] = botCap(s, p, card);
    });
    // the exposed player cannot bluff again in this auction: everyone knows his money now
    const noOver = s.bluff ? [s.bluff.p] : [];
    s.phase = { t: 'auction', animal: card, seller, order, i: 0, high: null, pass: 0, limits, sealed: {}, mode, noOver };
    say(s, isYou(s, seller) ? `${ANIMALS[card].e} ${ANIMALS[card].n} رجعت ليك والهندلة بتتعاد عليها.` : `${ANIMALS[card].e} ${ANIMALS[card].n} رجعت لـ ${s.players[seller].name} وبيعيد الهندلة عليها.`);
}

// every player has put this many animals up for sale before the Kuhhandel duels open
export const SEALED_AFTER = 3;
// (the sealed-bid helpers below are no longer reached: every auction is open)
function notesAr(n: number) { return n === 1 ? 'ورقة واحدة' : n === 2 ? 'ورقتين' : n >= 3 && n <= 10 ? n + ' ورقات' : n + ' ورقة'; }
// a player whose money is exposed (bluff blown, or barred this auction) may not bid above what he has
function exposedNoBluff(s: S, ph: Extract<Phase, { t: 'auction' }>, p: number): boolean {
    if (ph.noOver && ph.noOver.includes(p)) return true;
    return !!(s.bluff && s.bluff.p === p && Date.now() < s.bluff.until);
}
function advanceAuction(s: S) {
    const ph = s.phase as Extract<Phase, { t: 'auction' }>;
    const len = ph.order.length;
    if (ph.high ? ph.pass >= len - 1 : ph.pass >= len) return endAuction(s);
    let i = ph.i;
    do { i = (i + 1) % len; } while (ph.high && ph.order[i] === ph.high.p);
    ph.i = i;
}
function submitBid(s: S, amt: number) {
    const ph = s.phase as Extract<Phase, { t: 'auction' }>;
    const bidder = ph.order[ph.i];
    let v = Math.max(0, Math.floor(amt));
    // exposed money cannot bluff: cap a sealed bid at what the bidder actually has
    if (exposedNoBluff(s, ph, bidder)) v = Math.min(v, sum(s.players[bidder].money));
    ph.sealed[bidder] = v;
    say(s, `${s.players[bidder].name} حط هندلته السرية.`);
    if (ph.i + 1 < ph.order.length) { ph.i++; return; }
    const entries = ph.order.map(p => ({ p, amt: ph.sealed[p] || 0 }));
    const best = Math.max(...entries.map(e => e.amt));
    // secrecy: no counts, no amounts, and no word that bids matched
    if (best <= 0) { ph.high = null; say(s, `الهندلات اتكشفت. محدش هندل.`); return endAuction(s); }
    const tied = entries.filter(e => e.amt === best);
    if (tied.length > 1) {
        // tie for the highest sealed bid: the player who called the auction (the seller) keeps the animal, no money moves
        const a = ANIMALS[ph.animal];
        s.players[ph.seller].animals[ph.animal]++;
        s.lastA = { a: ph.animal, winner: ph.seller, loser: -1, paidW: 0, paidL: 0, amt: 0 };
        say(s, `الهندلات اتكشفت. ${s.players[ph.seller].name} خد ${a.e} ${a.n}.`);
        return endTurn(s);
    }
    const win = tied[0];
    ph.high = { p: win.p, amt: best };
    say(s, `الهندلات اتكشفت. أعلى سعر كان من ${s.players[win.p].name}.`);
    endAuction(s);
}
function endAuction(s: S) {
    const ph = s.phase as Extract<Phase, { t: 'auction' }>;
    const a = ANIMALS[ph.animal];
    if (!ph.high) {
        s.players[ph.seller].animals[ph.animal]++;
        s.lastA = { a: ph.animal, winner: ph.seller, loser: -1, paidW: 0, paidL: 0, amt: 0 };
        say(s, `ولا حد هندل. ${s.players[ph.seller].name} خد ${a.e} ${a.n} ببلاش.`);
        return endTurn(s);
    }
    s.phase = { t: 'sellerChoice', animal: ph.animal, seller: ph.seller, buyer: ph.high.p, amt: ph.high.amt };
    say(s, `أعلى سعر ${fromYou(s, ph.high.p)}. ${youDo(s, ph.seller, 'يختار', 'تختار')}.`);
}

function resolveTrade(s: S, ph: Extract<Phase, { t: 'trade' }>, offerD: number[] | null) {
    const { c, d, animal } = ph;
    // safety net: a duel can never move more animals than both sides actually hold
    // the duel is 1 vs 1 or 2 vs 2 (ph.qty): the winner takes that same number of animals from the other side
    const qty = Math.min(ph.qty, s.players[c].animals[animal], s.players[d].animals[animal]);
    if (qty <= 0) { say(s, `الكوهاندل اتلغى، الحيوان مش موجود عند الطرفين.`); return endTurn(s); }
    const A = ANIMALS[animal];
    const nm = (i: number) => s.players[i].name;
    const sc = sum(ph.offer);
    let winner = c;
    let tie = false;
    if (offerD === null) {
        // accepted: the challenger takes the animal and pays his own hidden offer to the defender
        transfer(s, c, d, ph.offer);
        say(s, `${youDo(s, d, 'قبل', 'قبلت')} ${offerOf(s, c)} وسلّم ${qty} ${A.n} ${A.e}.`);
    } else {
        const sd = sum(offerD);
        tie = sd === sc;
        winner = sd > sc ? d : c;
        const loser = winner === c ? d : c;
        if (tie) {
            // tie: everyone keeps his own money, the challenger gets the animal
            say(s, `${youDo(s, c, 'كسب', 'كسبت')} ${qty} ${A.n} ${A.e} ${fromYou(s, d)}.`); // the log is public: no amounts, no word about a tie
        } else {
            // win: the two hidden amounts are swapped. The winner takes the loser's money and the loser takes the winner's money
            transfer(s, c, d, ph.offer);
            transfer(s, d, c, offerD);
            say(s, `${youDo(s, winner, 'كسب', 'كسبت')} ${qty} ${A.n} ${A.e} ${fromYou(s, loser)}.`);
        }
    }
    s.reveal = { id: (s.reveal ? s.reveal.id : 0) + 1, c, d, animal, qty, cn: ph.offer.length, dn: offerD ? offerD.length : 0, winner, accepted: offerD === null, tie, paidC: sum(ph.offer), paidD: offerD ? sum(offerD) : 0 };
    const loserIdx = winner === c ? d : c;
    s.players[loserIdx].animals[animal] -= qty;
    s.players[winner].animals[animal] += qty;
    endTurn(s);
}

// The human on a solo table is called «أنت», and a third-person sentence breaks on that name
// («أنت هندل … وفلوسه مش مكفية»). Every line that names a player asks these helpers for the human's
// own wording instead.
const isYou = (s: S, i: number) => s.players[i].name === 'أنت';
const youDo = (s: S, i: number, third: string, second: string) => isYou(s, i) ? 'أنت ' + second : s.players[i].name + ' ' + third;
const fromYou = (s: S, i: number) => isYou(s, i) ? 'منك' : 'من ' + s.players[i].name;
const offerOf = (s: S, i: number) => isYou(s, i) ? 'عرضك' : 'عرض ' + s.players[i].name;

export function reduce(prev: S, act: Action): S {
    const s = clone(prev);
    const ph = s.phase;
    const nm = (i: number) => s.players[i].name;
    switch (act.type) {
        case 'auction':
            if (ph.t === 'turn' && s.deck.length > 0) startAuction(s);
            break;
        case 'bid':
            if (ph.t === 'auction') {
                if (!(Number.isFinite(act.amt) && act.amt >= 0)) break;
                if (ph.mode === 'sealed') submitBid(s, act.amt);
                else {
                    // any seated player may bid on the card, not only the one whose prompt turn it is
                    const asked = ph.order[ph.i];
                    const by = (typeof act.by === 'number' && act.by >= 0 && act.by < s.players.length && act.by !== ph.seller) ? act.by : asked;
                    if (ph.high && act.amt <= ph.high.amt) break;
                    if (act.amt < 10) break;
                    if (exposedNoBluff(s, ph, by) && act.amt > sum(s.players[by].money)) break; // exposed money: no bluffing
                    ph.high = { p: by, amt: act.amt };
                    ph.pass = 0;
                    const oi = ph.order.indexOf(by);
                    if (oi >= 0) ph.i = oi;
                    say(s, `${youDo(s, by, 'بيهندل', 'بتهندل')} بـ ${act.amt}.`);
                    advanceAuction(s);
                }
            }
            break;
        case 'pass':
            if (ph.t === 'auction') {
                if (ph.mode === 'sealed') submitBid(s, 0);
                else {
                    const bidder = ph.order[ph.i];
                    ph.pass++;
                    s.msg = `${youDo(s, bidder, 'عدّى', 'عدّيت')}.`;
                    advanceAuction(s);
                }
            }
            break;
        case 'sellerBuy':
            if (ph.t === 'sellerChoice') {
                if (sum(s.players[ph.seller].money) < ph.amt) return reduce(prev, { type: 'sellerTake' });
                s.phase = { t: 'buyerChoice', animal: ph.animal, seller: ph.seller, buyer: ph.buyer, amt: ph.amt, raises: ph.raises || 0 };
                say(s, `${youDo(s, ph.seller, 'هيشتري', 'هتشتري')} ${ANIMALS[ph.animal].e} ${ANIMALS[ph.animal].n} بنفس سعر الهندلة. الهندل يزوّد السعر أو يقبل ياخد الفلوس.`);
            }
            break;
        case 'buyerAccept':
            if (ph.t === 'buyerChoice') {
                if (sum(s.players[ph.seller].money) < ph.amt) {
                    const paid = pay(s, ph.buyer, ph.seller, ph.amt);
                    s.players[ph.buyer].animals[ph.animal]++;
                    s.lastA = { a: ph.animal, winner: ph.buyer, loser: ph.seller, paidW: paid, paidL: 0, amt: ph.amt };
                    say(s, `${youDo(s, ph.buyer, 'خد', 'خدت')} ${ANIMALS[ph.animal].e} ${ANIMALS[ph.animal].n} ${fromYou(s, ph.seller)}.`);
                    endTurn(s);
                    break;
                }
                const paid = pay(s, ph.seller, ph.buyer, ph.amt);
                s.players[ph.seller].animals[ph.animal]++;
                s.lastA = { a: ph.animal, winner: ph.seller, loser: ph.buyer, paidW: paid, paidL: 0, amt: ph.amt };
                say(s, `${youDo(s, ph.buyer, 'قبل', 'قبلت')}. ${youDo(s, ph.seller, 'اشترى', 'اشتريت')} ${ANIMALS[ph.animal].e} ${ANIMALS[ph.animal].n} بـ ${ph.amt}.`);
                endTurn(s);
            }
            break;
        case 'buyerRaise':
            if (ph.t === 'buyerChoice') {
                const amt = Math.floor(Number(act.amt));
                if (!(Number.isFinite(amt) && amt > ph.amt && amt <= sum(s.players[ph.buyer].money))) break; // بلا حد للزيادة: الفلوس بس هي الحد
                s.phase = { t: 'sellerChoice', animal: ph.animal, seller: ph.seller, buyer: ph.buyer, amt, raises: ph.raises + 1 };
                say(s, `${youDo(s, ph.buyer, 'زوّد السعر', 'زوّدت السعر')} لـ ${amt}. ${youDo(s, ph.seller, 'يختار', 'تختار')} تاني.`);
            }
            break;
        case 'sellerTake':
            if (ph.t === 'sellerChoice') {
                if (sum(s.players[ph.buyer].money) < ph.amt) {
                    // bluff: bid above his money. the sale does not happen and his money is shown to everyone for 2 turns or 30s
                    s.bluff = { p: ph.buyer, turns: 2 * s.players.length, until: Date.now() + 30000 };
                    say(s, isYou(s, ph.buyer) ? `أنت هندلت بـ ${ph.amt} وفلوسك مش مكفية. البيع ما تمش، وفلوسك مكشوفة للكل.` : `${nm(ph.buyer)} هندل بـ ${ph.amt} وفلوسه مش مكفية. البيع ما تمش، وفلوس ${nm(ph.buyer)} مكشوفة للكل.`);
                    // the card goes back to the seller and is auctioned again right away (محمد's rule)
                    reAuction(s, ph.animal, ph.seller);
                    break;
                }
                const paid = pay(s, ph.buyer, ph.seller, ph.amt);
                s.players[ph.buyer].animals[ph.animal]++;
                s.lastA = { a: ph.animal, winner: ph.buyer, loser: ph.seller, paidW: paid, paidL: 0, amt: ph.amt };
                say(s, `${youDo(s, ph.buyer, 'خد', 'خدت')} ${ANIMALS[ph.animal].e} ${ANIMALS[ph.animal].n} ${fromYou(s, ph.seller)}.`);
                endTurn(s);
            }
            break;
        case 'challenge':
            if (ph.t === 'turn') {
                const t = validTrades(s, s.turn).find(x => x.d === act.d && x.animal === act.animal);
                if (!t || !owns(s.players[s.turn].money, act.offer)) break;
                s.phase = { t: 'trade', c: s.turn, d: act.d, animal: act.animal, qty: t.qty, offer: act.offer, round: 1, stage: 'defend' };
                say(s, `${isYou(s, act.d) ? nm(s.turn) + ' تحدّاك' : `${youDo(s, s.turn, 'تحدّى', 'تحدّيت')} ${nm(act.d)}`} على ${ANIMALS[act.animal].e} ${ANIMALS[act.animal].n} بعرض مخفي.`);
            }
            break;
        case 'accept':
            if (ph.t === 'trade' && ph.stage === 'defend') resolveTrade(s, ph, null);
            break;
        case 'counter':
            if (ph.t === 'trade' && ph.stage === 'defend') {
                if (!owns(s.players[ph.d].money, act.offer)) break;
                // a tie is decided on the spot: the challenger takes the animal, nobody's money moves
                resolveTrade(s, ph, act.offer);
            }
            break;
    }
    return s;
}

export function actor(s: S): number | null {
    const ph = s.phase;
    switch (ph.t) {
        case 'turn': return s.turn;
        case 'auction': return ph.order[ph.i];
        case 'sellerChoice': return ph.seller;
        case 'buyerChoice': return ph.buyer;
        case 'trade': return ph.stage === 'defend' ? ph.d : ph.c;
        default: return null;
    }
}

// ---------- computer players ----------
function chooseCards(money: number[], target: number, bluff: boolean): number[] {
    const out: number[] = [];
    let rem = Math.max(0, target);
    const sorted = money.filter(v => v > 0).sort((a, b) => b - a);
    for (const v of sorted) if (v <= rem) { out.push(v); rem -= v; }
    if (rem >= 5) {
        const bigger = money.filter(v => v > 0 && !out.includes(v)).sort((a, b) => a - b)[0];
        if (bigger !== undefined && bigger - rem <= 40 && out.length < 6) out.push(bigger);
    }
    if (bluff) {
        const zeros = money.filter(v => v === 0).length;
        const z = Math.min(zeros, Math.floor(rnd() * 3));
        for (let k = 0; k < z; k++) out.push(0);
    }
    return out;
}

// what one more card of this animal is worth to this bot right now: how much it needs it, how close it
// is to a quartet, whether taking it blocks an opponent, and how much of its money it may risk on it.
// the fourth card is the one that pays, so it is allowed almost everything; a first card is bought cheap.
function botCap(s: S, p: number, card: number): number {
    const pl = s.players[p];
    const mt = sum(pl.money);
    const held = pl.animals[card];
    const v = ANIMALS[card].v;
    const need = [0.6, 0.9, 1.5, 2.6][Math.min(held, 3)];
    const deny = s.players.some((o, i) => i !== p && o.animals[card] >= 3) ? 0.8 : 0;
    const late = 1 - s.deck.length / 40;
    const worth = v * (need + deny) * (1 + 0.25 * late);
    const share = [0.5, 0.6, 0.8, 1.0][Math.min(held, 3)];
    return Math.max(10, Math.round(Math.min(worth, mt * share) / 10) * 10);
}

export function aiAct(s: S, p: number): Action {
    const pl = s.players[p];
    const ph = s.phase;
    const mt = sum(pl.money);
    if (ph.t === 'turn') {
        const trades = validTrades(s, p);
        if (trades.length && (s.deck.length === 0 || rnd() < 0.55)) {
            trades.sort((x, y) => pl.animals[y.animal] * ANIMALS[y.animal].v - pl.animals[x.animal] * ANIMALS[x.animal].v);
            let t = rnd() < 0.7 ? trades[0] : trades[Math.floor(rnd() * trades.length)];
            // several owners of the same animal: pick the target (usually the one holding the fewest notes)
            const same = trades.filter(x => x.animal === t.animal);
            if (same.length > 1) t = rnd() < 0.6 ? same.slice().sort((x, y) => s.players[x.d].money.length - s.players[y.d].money.length)[0] : same[Math.floor(rnd() * same.length)];
            const v = ANIMALS[t.animal].v * t.qty;
            const target = Math.min(mt * 0.6, v * (0.3 + rnd() * 0.7));
            return { type: 'challenge', d: t.d, animal: t.animal, offer: mt > 0 ? chooseCards(pl.money, Math.round(target / 10) * 10, true) : [] };
        }
        return { type: 'auction' };
    }
    if (ph.t === 'auction') {
        const cap = ph.limits[p] ?? 0;
        const v = ANIMALS[ph.animal].v;
        if (ph.mode === 'sealed') {
            const bid = Math.min(Math.round((cap * 0.9) / 10) * 10, Math.floor(mt / 10) * 10);
            return bid >= 10 ? { type: 'bid', amt: bid } : { type: 'pass' };
        }
        const h = ph.high ? ph.high.amt : 0;
        // name a real price on the first word, one decisive raise up to the cap after that, then stay out
        const want = h === 0 ? Math.max(10, Math.round(Math.min(cap, v * 0.5) / 10) * 10) : cap;
        return want > h && want <= mt ? { type: 'bid', amt: want } : { type: 'pass' };
    }
    if (ph.t === 'sellerChoice') {
        // match the top bid and keep the card when it is worth the bot's cap, otherwise take the money
        const cap = botCap(s, p, ph.animal);
        return mt >= ph.amt && ph.amt <= cap ? { type: 'sellerBuy' } : { type: 'sellerTake' };
    }
    if (ph.t === 'buyerChoice') {
        const cap = botCap(s, p, ph.animal);
        const want = Math.min(cap, ph.amt + 30);
        return want > ph.amt && mt >= want ? { type: 'buyerRaise', amt: want } : { type: 'buyerAccept' };
    }
    if (ph.t === 'trade') {
        const v = ANIMALS[ph.animal].v * ph.qty;
        const desire = pl.animals[ph.animal] >= 2;
        // only the number of notes in the hidden offer is public, never the amount: take the money only
        // when the note count says the offer is worth a real share of the animals at stake
        if (mt < 40 || (!desire && ph.offer.length * 60 >= v * 0.6)) return { type: 'accept' };
        const target = Math.round(Math.min(v * (desire ? 1.5 : 1.0), mt * 0.6) / 10) * 10;
        const off = chooseCards(pl.money, target, true);
        return sum(off) > 0 ? { type: 'counter', offer: off } : { type: 'accept' };
    }
    return { type: 'pass' };
}

// ---------- online helpers ----------
export function isBot(s: S, i: number | null) { return i !== null && !s.players[i].human; }
// let the computer seats play until a human has to decide
export function settle(s0: S): S {
    let s = s0;
    for (let k = 0; k < 400; k++) {
        const w = actor(s);
        if (w === null || s.players[w].human) break;
        s = reduce(s, aiAct(s, w));
    }
    return s;
}
export function legal(s: S, seat: number, a: Action): boolean {
    const ph = s.phase;
    // any seated player except the seller may bid while an open auction is running
    if (a.type === 'bid') {
        if (ph.t !== 'auction' || !Number.isFinite(a.amt)) return false;
        // sealed: one secret amount from 0 up to what the bidder holds; open: any raise above the high bid
        if (ph.mode === 'sealed') return actor(s) === seat && a.amt >= 0 && a.amt <= sum(s.players[seat].money);
        return seat !== ph.seller && ph.order.includes(seat) && a.amt >= 10 && a.amt > (ph.high ? ph.high.amt : 0);
    }
    if (actor(s) !== seat) return false;
    if (a.type === 'buyerRaise') return ph.t === 'buyerChoice' && Number.isFinite(a.amt) && a.amt > ph.amt && a.amt <= sum(s.players[seat].money);
    if (a.type === 'auction') return ph.t === 'turn' && s.deck.length > 0;
    if (a.type === 'challenge') return ph.t === 'turn' && validTrades(s, seat).some(x => x.d === a.d && x.animal === a.animal) && owns(s.players[seat].money, a.offer);
    if (a.type === 'counter') return owns(s.players[seat].money, a.offer);
    return true;
}
// viewer = the seat this copy is for: only that seat keeps its own banknote values,
// every other player travels as a count of notes with the values zeroed.
export function slim(s: S, viewer = -1): any {
    const o: any = { ...s, deck: s.deck.length, log: s.log.slice(0, 6) };
    const bluffLive = !!(s.bluff && Date.now() < s.bluff.until);
    const blown = bluffLive ? s.bluff!.p : -1;
    if (!bluffLive) delete o.bluff; // the eye disappears on its own after 30s, no action needed
    o.players = s.players.map((p, i) => (i === viewer || i === blown ? p : { ...p, money: p.money.map(() => 0) }));
    // sealed bids must not leave the host before the reveal
    if (s.phase.t === 'auction' && s.phase.mode === 'sealed') { const sealed: Record<number, number> = {}; Object.keys(s.phase.sealed).forEach(k => { sealed[Number(k)] = 0; }); o.phase = { ...s.phase, sealed, limits: {} }; }
    // a duel offer is hidden: clients get no notes and no note count
    if (s.phase.t === 'trade') { const mine = viewer === s.phase.c || viewer === s.phase.d; o.phase = { ...s.phase, offer: mine ? s.phase.offer.map(() => 0) : [] }; }
    // the price only exists for the two sides of the sale
    if ((s.phase.t === 'sellerChoice' || s.phase.t === 'buyerChoice') && viewer !== s.phase.seller && viewer !== s.phase.buyer) o.phase = { ...s.phase, amt: 0 };
    // the result of a هندلة (who paid what) stays between its two sides
    if (o.lastA && viewer !== o.lastA.winner && viewer !== o.lastA.loser) delete o.lastA;
    if (o.reveal && viewer !== o.reveal.c && viewer !== o.reveal.d) delete o.reveal;
    return o;
}
export function unslim(x: any): S { return { ...x, deck: Array(x.deck).fill(0) }; }
