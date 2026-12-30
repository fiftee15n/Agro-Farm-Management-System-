import { createContext, useContext, useSyncExternalStore } from 'react';
import type { Totals } from '../../shared/calc.ts';
import type { Me } from '../../shared/index.ts';
import type { Book } from '../../shared/model.ts';
import type { FarmStore, QueuedOp, SyncStatus } from './store.ts';

export type Farm = {
  me: Me;
  setMe: (me: Me | null) => void;
  store: FarmStore;
  status: SyncStatus;
  book: Book;
  /** Everything worked out from the book: costs, gains, stock, dues. */
  calc: Totals;
  today: string;
  ops: QueuedOp[];
};
export const FarmContext = createContext<Farm | null>(null);
export const useFarm = () => useContext(FarmContext)!;

const listen = (fn: () => void) => { addEventListener('hashchange', fn); return () => removeEventListener('hashchange', fn); };
export const useHash = () => useSyncExternalStore(listen, () => location.hash || '#/');
export const go = (path: string) => { location.hash = `#${path}`; };

/** Small message at the bottom after saving. */
export const toast = (text: string) => dispatchEvent(new CustomEvent('toast', { detail: text }));
