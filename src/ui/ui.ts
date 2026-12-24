import { useSyncExternalStore } from 'react';
import type { Cat } from '../core/types';
export type SheetState = null | { k: 'add'; cat?: Cat } | { k: 'txn'; id: string } | { k: 'pay'; id: string } | { k: 'remind'; id: string } | { k: 'order' } | { k: 'import' };
export interface Toast { id: number; msg: string; undo?: () => void }
let st: { sheet: SheetState; toast: Toast | null } = { sheet: null, toast: null };
const subs = new Set<() => void>(); let timer: ReturnType<typeof setTimeout>;
const put = (p: Partial<typeof st>) => { st = { ...st, ...p }; subs.forEach((f) => f()); };
export const useUi = () => useSyncExternalStore((f) => (subs.add(f), () => subs.delete(f)), () => st);
export const openSheet = (sheet: SheetState) => put({ sheet });
export const toast = (msg: string, undo?: () => void) => { clearTimeout(timer); put({ toast: { id: Date.now(), msg, undo } }); timer = setTimeout(() => put({ toast: null }), undo ? 7000 : 3500); };
export const hideToast = () => put({ toast: null });

const hash = () => location.hash.replace(/^#/, '') || '/';
export const useRoute = () => useSyncExternalStore((f) => { addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, hash);
export const go = (p: string) => { location.hash = p; };
