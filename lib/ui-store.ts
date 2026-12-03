'use client';
// Маленькие глобальные хранилища для всплывающих элементов: меню трека и уведомления.
import { useSyncExternalStore } from 'react';
import type { Track } from './types';

function createStore<T>(initial: T) {
  let value = initial;
  const ls = new Set<() => void>();
  const subscribe = (l: () => void) => {
    ls.add(l);
    return () => {
      ls.delete(l);
    };
  };
  return {
    get: () => value,
    set: (v: T) => {
      value = v;
      ls.forEach((l) => l());
    },
    use: () => useSyncExternalStore(subscribe, () => value, () => initial),
  };
}

export type SheetAction = { label: string; run: () => void; danger?: boolean };
type MenuState = { track: Track; extra: SheetAction[] } | null;

const menu = createStore<MenuState>(null);
export const openTrackMenu = (track: Track, extra: SheetAction[] = []) => menu.set({ track, extra });
export const closeTrackMenu = () => menu.set(null);
export const useTrackMenu = menu.use;

type Toast = { id: number; text: string } | null;
const toastStore = createStore<Toast>(null);
export function toast(text: string) {
  const id = Date.now() + Math.random();
  toastStore.set({ id, text });
  setTimeout(() => {
    if (toastStore.get()?.id === id) toastStore.set(null);
  }, 2400);
}
export const useToast = toastStore.use;
