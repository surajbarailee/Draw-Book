import { describe, expect, it } from 'vitest';
import { normalise } from '../src/input/mapping';

describe('normalise', () => {
  it('maps the screen corners to the tablet corners', () => {
    expect(normalise(0, 0, 1920, 1080)).toEqual({ u: 0, v: 0 });
    expect(normalise(1920, 1080, 1920, 1080)).toEqual({ u: 1, v: 1 });
  });

  it('maps the screen centre to the tablet centre', () => {
    expect(normalise(960, 540, 1920, 1080)).toEqual({ u: 0.5, v: 0.5 });
  });
});
