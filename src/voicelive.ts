// Live voice calls between players, peer to peer over WebRTC.
// Signaling rides the room's existing Supabase realtime broadcast channel (no new backend).
// Default ICE is STUN-only: no account, no server, no cost. A TURN relay for strict NATs
// can be passed in later through iceServers without changing any code here.

type Peer = { pc: RTCPeerConnection; connected: boolean; name?: string };

export type LiveOpts = {
    pid: string;
    name: string;
    post: (obj: any) => Promise<boolean> | void;
    iceServers?: RTCIceServer[];
    onPeers: (count: number) => void;
};

const DEFAULT_STUN: RTCIceServer[] = [
    { urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] },
];

export function makeLiveCall(opts: LiveOpts) {
    let local: MediaStream | null = null;
    let muted = false;
    let alive = false;
    const peers = new Map<string, Peer>();
    const audios: HTMLAudioElement[] = [];

    const emitCount = () => opts.onPeers([...peers.values()].filter(p => p.connected).length);
    const send = (m: any) => void opts.post({ t: 'rtc', from: opts.pid, ...m });

    async function ensureLocal() {
        if (local) return local;
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('unsupported');
        const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
        local = stream;
        return stream;
    }

    function dropPeer(remotePid: string) {
        const p = peers.get(remotePid);
        if (!p) return;
        peers.delete(remotePid);
        try { p.pc.close(); } catch { /* ignore */ }
        emitCount();
    }

    async function makePeer(remotePid: string, initiator: boolean, name?: string) {
        const pc = new RTCPeerConnection({ iceServers: opts.iceServers || DEFAULT_STUN });
        const peer: Peer = { pc, connected: false, name };
        peers.set(remotePid, peer);
        pc.onicecandidate = e => { if (e.candidate) send({ to: remotePid, kind: 'ice', data: e.candidate.toJSON() }); };
        pc.ontrack = e => {
            const a = document.createElement('audio');
            a.autoplay = true;
            (a as any).playsInline = true;
            a.srcObject = e.streams[0];
            audios.push(a);
            document.body.appendChild(a);
        };
        pc.onconnectionstatechange = () => {
            const p = peers.get(remotePid);
            if (!p) return;
            p.connected = pc.connectionState === 'connected';
            emitCount();
            if (pc.connectionState === 'failed' || pc.connectionState === 'closed') dropPeer(remotePid);
        };
        const st = await ensureLocal();
        st.getTracks().forEach(t => pc.addTrack(t, st));
        if (initiator) {
            const offer = await pc.createOffer({ offerToReceiveAudio: true });
            await pc.setLocalDescription(offer);
            send({ to: remotePid, kind: 'offer', data: pc.localDescription });
        }
        return peer;
    }

    async function onMsg(m: any) {
        if (!m || m.t !== 'rtc' || m.from === opts.pid) return;
        if (m.to && m.to !== opts.pid) return;
        if (!alive && m.kind !== 'join') return;
        try {
            switch (m.kind) {
                case 'join': {
                    if (!alive || peers.has(m.from)) break;
                    // glare-free: the lexicographically smaller pid offers, the other waits.
                    // answer the announcement so a member who was not in the call yet hears us too
                    send({ to: m.from, kind: 'join', name: opts.name });
                    await makePeer(m.from, opts.pid < m.from, m.name);
                    break;
                }
                case 'leave':
                    dropPeer(m.from);
                    break;
                case 'offer': {
                    let p = peers.get(m.from);
                    if (!p) p = await makePeer(m.from, false, m.name);
                    await p.pc.setRemoteDescription(m.data);
                    const ans = await p.pc.createAnswer();
                    await p.pc.setLocalDescription(ans);
                    send({ to: m.from, kind: 'answer', data: p.pc.localDescription });
                    break;
                }
                case 'answer': {
                    const p = peers.get(m.from);
                    if (p) await p.pc.setRemoteDescription(m.data);
                    break;
                }
                case 'ice': {
                    const p = peers.get(m.from);
                    if (p) { try { await p.pc.addIceCandidate(m.data); } catch { /* ignore */ } }
                    break;
                }
            }
        } catch { /* ignore */ }
    }

    async function start() {
        if (alive) return;
        await ensureLocal();
        alive = true;
        send({ kind: 'join', name: opts.name });
        emitCount();
    }

    function stop() {
        if (!alive) return;
        alive = false;
        send({ kind: 'leave' });
        [...peers.keys()].forEach(dropPeer);
        audios.forEach(a => { try { a.pause(); (a as any).srcObject = null; a.remove(); } catch { /* ignore */ } });
        audios.length = 0;
        if (local) { local.getTracks().forEach(t => t.stop()); local = null; }
    }

    function setMuted(m: boolean) {
        muted = m;
        if (local) local.getAudioTracks().forEach(t => { t.enabled = !muted; });
    }

    return {
        start, stop, onMsg, setMuted,
        get muted() { return muted; },
        get active() { return alive; },
        get peerCount() { return [...peers.values()].filter(p => p.connected).length; },
    };
}
