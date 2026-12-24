/* Ordered football scripts. Runtime and UI load after simulation and rendering. */
(function (root) {
  root.ARCANE_FOOTBALL_SCRIPTS = [
    'football/ns.js',
    'football/data.js',
    'football/sim.js',
    'football/render.js',
    'football/runtime.js',
    'football/ui.js',
    'football/ranked.js',
    'game.js',
  ];
})(typeof window !== 'undefined' ? window : globalThis);
