/**
 * Works out what the pen actually delivers, from the events themselves.
 * No OS or device checks: we only look at what arrives.
 */

export type Support = 'unknown' | 'yes' | 'no';

export type Capabilities = {
  /** Does the pen report real pressure while touching? */
  pressure: Support;
  /** Does the pen send move events while hovering above the pad? */
  hover: boolean;
  /** Pen samples seen while touching, used to decide pressure support. */
  contactSamples: number;
};

export type CapabilitySample = {
  pointerType: string;
  /** PointerEvent.buttons: 0 when hovering, non-zero when touching. */
  buttons: number;
  pressure: number;
  /** True for pointermove events (hover can only be detected from moves). */
  isMove: boolean;
};

/**
 * Browsers report pressure 0.5 for any pressed pointer without pressure support,
 * and some drivers report 0. Seeing only these after this many samples means no pressure.
 */
export const PRESSURE_DECISION_SAMPLES = 50;

const FALLBACK_PRESSURES = new Set([0, 0.5]);

export const initialCapabilities: Capabilities = {
  pressure: 'unknown',
  hover: false,
  contactSamples: 0,
};

export function updateCapabilities(caps: Capabilities, s: CapabilitySample): Capabilities {
  if (s.pointerType !== 'pen') return caps;

  if (s.buttons === 0) {
    return s.isMove && !caps.hover ? { ...caps, hover: true } : caps;
  }

  if (caps.pressure !== 'unknown') return caps;

  if (!FALLBACK_PRESSURES.has(s.pressure)) {
    return { ...caps, pressure: 'yes', contactSamples: caps.contactSamples + 1 };
  }

  const contactSamples = caps.contactSamples + 1;
  return {
    ...caps,
    contactSamples,
    pressure: contactSamples >= PRESSURE_DECISION_SAMPLES ? 'no' : 'unknown',
  };
}

/** Pressure to draw with: the real value when supported, otherwise a constant. */
export function effectivePressure(caps: Capabilities, s: CapabilitySample): number {
  if (s.pointerType === 'pen' && caps.pressure === 'yes') return s.pressure;
  return 0.5;
}
