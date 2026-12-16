export function isFullscreen(): boolean {
  return document.fullscreenElement !== null;
}

/** Must be called from a user gesture (click or key press). */
export async function enterFullscreen(): Promise<boolean> {
  if (isFullscreen()) return true;
  try {
    await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
    return true;
  } catch {
    return false;
  }
}

/**
 * Shown whenever the app leaves full screen: the tablet mapping is only correct when the
 * window covers the whole screen, so drawing is paused until the user returns.
 */
export class FullscreenGuard {
  private readonly el: HTMLElement;

  constructor(parent: HTMLElement) {
    this.el = document.createElement('div');
    this.el.className = 'overlay';
    this.el.hidden = true;

    const message = document.createElement('p');
    message.textContent = 'Drawing is paused — the tablet mapping needs full screen.';

    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = 'Return to full screen';
    button.addEventListener('click', () => void enterFullscreen());

    this.el.append(message, button);
    parent.append(this.el);
  }

  update(): void {
    this.el.hidden = isFullscreen();
  }
}
