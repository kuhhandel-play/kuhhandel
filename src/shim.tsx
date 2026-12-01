import React, { useState } from 'react';
export function useLocalState<T>(key: string, init: T): [T, (v: T) => void, { ready: boolean }] {
    const [v, setV] = useState<T>(() => { try { const s = localStorage.getItem(key); return s != null ? JSON.parse(s) : init; } catch { return init; } });
    return [v, (n: T) => { setV(n); try { localStorage.setItem(key, JSON.stringify(n)); } catch { /* ignore */ } }, { ready: true }];
}
export function FileRouter({ children }: { children: React.ReactNode }) { return <>{children}</>; }
