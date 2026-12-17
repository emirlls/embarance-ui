// Applies the saved theme before the first paint, so a dark page never flashes white. Kept in step with
// src/shared/theme/theme.ts.
(function () {
  try {
    var saved = localStorage.getItem('embarance.theme');
    var dark = saved === 'dark' || ((saved !== 'light') && window.matchMedia('(prefers-color-scheme: dark)').matches);
    var root = document.documentElement;
    if (dark) root.classList.add('dark');
    root.style.colorScheme = dark ? 'dark' : 'light';
  } catch (e) {
    /* storage blocked: the light theme stays */
  }
})();
