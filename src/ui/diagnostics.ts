import type { Capabilities } from '../input/capabilities';
import type { TabletPoint } from '../input/mapping';
import type { PenSample } from '../input/pointer';

export type DiagnosticsData = {
  sample: PenSample | null;
  capabilities: Capabilities;
  tablet: TabletPoint | null;
  eventHz: number;
  samplesPerFrame: number;
};

const SUPPORT_LABEL = {
  unknown: 'not yet known — draw a stroke',
  yes: 'yes',
  no: 'no (using constant width)',
};

/** Small panel in the top-left corner, toggled with D. */
export class Diagnostics {
  private readonly el: HTMLElement;
  private visible = false;

  constructor(parent: HTMLElement) {
    this.el = document.createElement('pre');
    this.el.className = 'diagnostics';
    this.el.hidden = true;
    parent.append(this.el);
  }

  toggle(): void {
    this.visible = !this.visible;
    this.el.hidden = !this.visible;
  }

  get isVisible(): boolean {
    return this.visible;
  }

  render(d: DiagnosticsData): void {
    if (!this.visible) return;
    const s = d.sample;
    const fmt = (n: number, digits = 3) => n.toFixed(digits);
    const lines = [
      `pointerType    ${s?.pointerType ?? '—'}`,
      `buttons        ${s ? s.buttons : '—'}`,
      `pressure       ${s ? fmt(s.pressure) : '—'}`,
      `tilt x / y     ${s ? `${s.tiltX}° / ${s.tiltY}°` : '—'}`,
      '',
      `pressure works ${SUPPORT_LABEL[d.capabilities.pressure]}`,
      `hover works    ${d.capabilities.hover ? 'yes' : 'not seen yet'}`,
      '',
      `event rate     ${d.eventHz} Hz`,
      `samples/frame  ${d.samplesPerFrame}`,
      '',
      `screen x, y    ${s ? `${fmt(s.clientX, 1)}, ${fmt(s.clientY, 1)}` : '—'}`,
      `tablet u, v    ${d.tablet ? `${fmt(d.tablet.u)}, ${fmt(d.tablet.v)}` : '—'}`,
      'page x, y      — (mapping arrives in M2)',
      '',
      `full screen    ${document.fullscreenElement ? 'yes' : 'no'}`,
      `viewport       ${window.innerWidth} × ${window.innerHeight}`,
      `screen         ${window.screen.width} × ${window.screen.height}`,
      `pixel ratio    ${window.devicePixelRatio}`,
    ];
    this.el.textContent = lines.join('\n');
  }
}
