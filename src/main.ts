import {
  type CapabilitySample,
  effectivePressure,
  initialCapabilities,
  updateCapabilities,
} from './input/capabilities';
import { EventRate } from './input/eventRate';
import { normalise } from './input/mapping';
import { listenToPointer, type PenSample, type PointerInput } from './input/pointer';
import { RawInk } from './render/rawInk';
import { Diagnostics } from './ui/diagnostics';
import { enterFullscreen, FullscreenGuard, isFullscreen } from './ui/fullscreen';
import { showStartView } from './ui/startView';

const root = document.querySelector<HTMLDivElement>('#app');
if (!root) throw new Error('Missing #app element');
const app: HTMLDivElement = root;

const hideStart = showStartView(app, async () => {
  hideStart();
  await enterFullscreen();
  startDrawing();
});

function startDrawing(): void {
  document.body.classList.add('drawing');

  const ink = new RawInk(app);
  const diagnostics = new Diagnostics(app);
  const guard = new FullscreenGuard(app);

  let capabilities = initialCapabilities;
  let lastSample: PenSample | null = null;
  let activePointer: number | null = null;
  const eventRate = new EventRate();
  let samplesThisFrame = 0;
  let samplesPerFrame = 0;

  const toCapabilitySample = (s: PenSample, input: PointerInput): CapabilitySample => ({
    pointerType: s.pointerType,
    buttons: s.buttons,
    pressure: s.pressure,
    isMove: input.phase === 'move',
  });

  const inkPoint = (s: PenSample, input: PointerInput) => ({
    x: s.clientX,
    y: s.clientY,
    pressure: effectivePressure(capabilities, toCapabilitySample(s, input)),
  });

  const stopStroke = () => {
    ink.end();
    activePointer = null;
  };

  listenToPointer(ink.canvas, (input) => {
    for (const s of input.samples) {
      capabilities = updateCapabilities(capabilities, toCapabilitySample(s, input));
      eventRate.add(s.time);
    }
    samplesThisFrame += input.samples.length;
    lastSample = input.samples.at(-1) ?? lastSample;

    // The mapping is only right in full screen, so nothing is drawn outside it.
    if (!isFullscreen()) {
      stopStroke();
      return;
    }

    switch (input.phase) {
      case 'down': {
        if (activePointer !== null) return;
        const first = input.samples[0];
        if (!first) return;
        activePointer = input.pointerId;
        ink.begin(inkPoint(first, input));
        break;
      }
      case 'move':
        if (input.pointerId !== activePointer) return;
        for (const s of input.samples) ink.extend(inkPoint(s, input));
        break;
      case 'up':
      case 'cancel':
        if (input.pointerId === activePointer) stopStroke();
        break;
    }
  });

  document.addEventListener('fullscreenchange', () => {
    if (!isFullscreen()) stopStroke();
    guard.update();
  });
  guard.update();

  // Resizing clears the M1 canvas; fine for a raw-ink test.
  window.addEventListener('resize', () => ink.resize());

  window.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
    const key = e.key.toLowerCase();
    if (key === 'd') diagnostics.toggle();
    if (key === 'f') void enterFullscreen();
  });

  const frame = () => {
    if (samplesThisFrame > 0) samplesPerFrame = samplesThisFrame;
    samplesThisFrame = 0;
    diagnostics.render({
      sample: lastSample,
      capabilities,
      tablet: lastSample
        ? normalise(lastSample.clientX, lastSample.clientY, window.innerWidth, window.innerHeight)
        : null,
      eventHz: eventRate.hz(performance.now()),
      samplesPerFrame,
    });
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
