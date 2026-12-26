import coldObserverUrl from '../assets/endings/ending_cold_observer.webp?inline';
import escapeFogUrl from '../assets/endings/ending_escape_fog.webp?inline';
import lastBarrierUrl from '../assets/endings/ending_last_barrier.webp?inline';
import narrowEscapeUrl from '../assets/endings/ending_narrow_escape.webp?inline';
import paranoiaMasterUrl from '../assets/endings/ending_paranoia_master.webp?inline';
import perfectProtocolUrl from '../assets/endings/ending_perfect_protocol.webp?inline';
import witnessUrl from '../assets/endings/ending_witness.webp?inline';
import type { EndingId } from '../engine/types';

export const ENDING_ART_MAP: Record<EndingId, string> = {
  perfect_protocol: perfectProtocolUrl,
  witness: witnessUrl,
  last_barrier: lastBarrierUrl,
  escape_fog: escapeFogUrl,
  cold_observer: coldObserverUrl,
  paranoia_master: paranoiaMasterUrl,
  narrow_escape: narrowEscapeUrl
};
