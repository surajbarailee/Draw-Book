/** Title and a single button. The click is the user gesture that full screen requires. */
export function showStartView(parent: HTMLElement, onStart: () => void): () => void {
  const el = document.createElement('div');
  el.className = 'start';

  const title = document.createElement('h1');
  title.textContent = 'Copybook';

  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = 'Start drawing';
  button.addEventListener('click', onStart);

  const hint = document.createElement('p');
  hint.textContent = 'Opens full screen. Press D for diagnostics, Esc to leave full screen.';

  el.append(title, button, hint);
  parent.append(el);
  button.focus();

  return () => el.remove();
}
