import { createContext, useContext } from 'react';
import type { Me, Rec } from '../../shared/index.ts';
import type { FarmStore, QueuedOp, SyncStatus } from './store.ts';

export type Farm = {
  me: Me;
  setMe: (me: Me | null) => void;
  store: FarmStore;
  status: SyncStatus;
  sheds: Rec<'sheds'>[];
  ops: QueuedOp[];
};
export const FarmContext = createContext<Farm | null>(null);
export const useFarm = () => useContext(FarmContext)!;
