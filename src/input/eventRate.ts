/** Counts events in a sliding one-second window, to report a rate in Hz. */
export class EventRate {
  private readonly times: number[] = [];

  constructor(private readonly windowMs = 1000) {}

  add(time: number): void {
    this.times.push(time);
    this.prune(time);
  }

  hz(now: number): number {
    this.prune(now);
    return Math.round((this.times.length * 1000) / this.windowMs);
  }

  private prune(now: number): void {
    while (this.times.length > 0 && (this.times[0] ?? 0) <= now - this.windowMs) {
      this.times.shift();
    }
  }
}
