import { describe, expect, it } from 'vitest';
import {
  type CapabilitySample,
  effectivePressure,
  initialCapabilities,
  PRESSURE_DECISION_SAMPLES,
  updateCapabilities,
} from '../src/input/capabilities';

const pen = (over: Partial<CapabilitySample> = {}): CapabilitySample => ({
  pointerType: 'pen',
  buttons: 1,
  pressure: 0.5,
  isMove: true,
  ...over,
});

const feed = (samples: CapabilitySample[]) =>
  samples.reduce(updateCapabilities, initialCapabilities);

describe('pressure detection', () => {
  it('is unknown before the pen has touched', () => {
    expect(initialCapabilities.pressure).toBe('unknown');
  });

  it('is supported as soon as a real pressure value arrives', () => {
    expect(feed([pen({ pressure: 0.31 })]).pressure).toBe('yes');
  });

  it('stays unknown while only fallback values arrive', () => {
    const samples = Array.from({ length: PRESSURE_DECISION_SAMPLES - 1 }, () => pen());
    expect(feed(samples).pressure).toBe('unknown');
  });

  it('is unsupported after enough samples of 0.5 or 0', () => {
    const samples = Array.from({ length: PRESSURE_DECISION_SAMPLES }, (_, i) =>
      pen({ pressure: i % 2 ? 0 : 0.5 }),
    );
    expect(feed(samples).pressure).toBe('no');
  });

  it('ignores mouse and touch', () => {
    const caps = feed([pen({ pointerType: 'mouse', pressure: 0.3 })]);
    expect(caps).toEqual(initialCapabilities);
  });

  it('does not change once decided', () => {
    const caps = feed([pen({ pressure: 0.31 }), ...Array.from({ length: 100 }, () => pen())]);
    expect(caps.pressure).toBe('yes');
  });
});

describe('hover detection', () => {
  it('detects hover from a pen move with no buttons pressed', () => {
    expect(feed([pen({ buttons: 0 })]).hover).toBe(true);
  });

  it('does not count a pen down without movement as hover', () => {
    expect(feed([pen({ buttons: 0, isMove: false })]).hover).toBe(false);
  });

  it('does not count moves while touching as hover', () => {
    expect(feed([pen({ buttons: 1 })]).hover).toBe(false);
  });
});

describe('effectivePressure', () => {
  it('uses real pressure when the pen supports it', () => {
    const caps = feed([pen({ pressure: 0.8 })]);
    expect(effectivePressure(caps, pen({ pressure: 0.2 }))).toBe(0.2);
  });

  it('uses a constant while pressure is unknown or unsupported', () => {
    expect(effectivePressure(initialCapabilities, pen({ pressure: 0.2 }))).toBe(0.5);
  });

  it('uses a constant for the mouse', () => {
    const caps = feed([pen({ pressure: 0.8 })]);
    expect(effectivePressure(caps, pen({ pointerType: 'mouse', pressure: 0.9 }))).toBe(0.5);
  });
});
