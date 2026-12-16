export type PenSample = {
  clientX: number;
  clientY: number;
  pressure: number;
  tiltX: number;
  tiltY: number;
  pointerType: string;
  buttons: number;
  /** Event timestamp in ms (same clock as performance.now()). */
  time: number;
};

export type PointerPhase = 'down' | 'move' | 'up' | 'cancel';

export type PointerInput = {
  phase: PointerPhase;
  pointerId: number;
  /** Every sample since the last event, oldest first (coalesced for moves). */
  samples: PenSample[];
};

function toSample(e: PointerEvent): PenSample {
  return {
    clientX: e.clientX,
    clientY: e.clientY,
    pressure: e.pressure,
    tiltX: e.tiltX,
    tiltY: e.tiltY,
    pointerType: e.pointerType,
    buttons: e.buttons,
    time: e.timeStamp,
  };
}

function samplesOf(e: PointerEvent): PenSample[] {
  const coalesced = typeof e.getCoalescedEvents === 'function' ? e.getCoalescedEvents() : [];
  return coalesced.length > 0 ? coalesced.map(toSample) : [toSample(e)];
}

/**
 * Listens on `window`, because the pen can be anywhere on screen. Captures the pointer on
 * `captureTarget` while it is down, so the stroke keeps receiving events. Returns a function
 * that removes the listeners.
 */
export function listenToPointer(
  captureTarget: Element,
  onInput: (input: PointerInput) => void,
): () => void {
  const down = (e: PointerEvent) => {
    e.preventDefault();
    captureTarget.setPointerCapture(e.pointerId);
    onInput({ phase: 'down', pointerId: e.pointerId, samples: [toSample(e)] });
  };
  const move = (e: PointerEvent) => {
    onInput({ phase: 'move', pointerId: e.pointerId, samples: samplesOf(e) });
  };
  const up = (e: PointerEvent) => {
    onInput({ phase: 'up', pointerId: e.pointerId, samples: [toSample(e)] });
  };
  const cancel = (e: PointerEvent) => {
    onInput({ phase: 'cancel', pointerId: e.pointerId, samples: [toSample(e)] });
  };
  // The pen's barrel button often sends a right click; don't open the context menu.
  const contextMenu = (e: Event) => e.preventDefault();

  window.addEventListener('pointerdown', down);
  window.addEventListener('pointermove', move);
  window.addEventListener('pointerup', up);
  window.addEventListener('pointercancel', cancel);
  window.addEventListener('contextmenu', contextMenu);

  return () => {
    window.removeEventListener('pointerdown', down);
    window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerup', up);
    window.removeEventListener('pointercancel', cancel);
    window.removeEventListener('contextmenu', contextMenu);
  };
}
