// Applique le thème avant le premier affichage, pour éviter un flash clair.
// Même règle que src/context/ThemeContext.jsx.
(function () {
  var choice = null;
  try { choice = localStorage.getItem('theme'); } catch (e) { /* stockage bloqué */ }
  var dark = choice === 'dark'
    || (choice !== 'light' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
})();
