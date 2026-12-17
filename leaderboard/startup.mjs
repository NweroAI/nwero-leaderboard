// Keep the static link usable even if this entry point (or one of its imports) is unavailable.
const main = document.getElementById('lb-main');
const fallback = document.getElementById('lb-static-fallback');

try {
  const { initApp } = await import('./app.js?v=20261217a');
  await initApp();
} catch (error) {
  // initApp may already have replaced the initial markup with a loading skeleton.
  if (main && fallback) {
    main.replaceChildren(fallback);
    fallback.querySelector('#lb-startup-status').textContent =
      'Не удалось загрузить интерактивный рейтинг. / The interactive leaderboard could not start.';
  }
  console.error('Leaderboard startup failed', error);
}
