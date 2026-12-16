const root = document.querySelector<HTMLDivElement>('#app');
if (!root) throw new Error('Missing #app element');

// M0 placeholder. The start screen, full screen and drawing arrive in M1.
root.textContent = 'Copybook';
