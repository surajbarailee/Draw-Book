import { describe, expect, it } from 'vitest';
import { EventRate } from '../src/input/eventRate';

describe('EventRate', () => {
  it('counts events in the last second', () => {
    const rate = new EventRate();
    for (let t = 0; t < 1000; t += 5) rate.add(t);
    expect(rate.hz(999)).toBe(200);
  });

  it('drops events older than the window', () => {
    const rate = new EventRate();
    rate.add(0);
    rate.add(500);
    expect(rate.hz(1200)).toBe(1);
    expect(rate.hz(2000)).toBe(0);
  });
});
