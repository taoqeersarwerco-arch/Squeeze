(function () {
  try {
    var stored = localStorage.getItem('squeeze-theme');
    var mode = stored === 'dark' || stored === 'light' ? stored : 'dark';
    var root = document.documentElement;
    root.dataset.theme = mode;
    if (mode === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
    if (localStorage.getItem('squeeze-reduce-motion') === '1') {
      root.dataset.reduceMotion = '1';
    }
  } catch {}
})();
