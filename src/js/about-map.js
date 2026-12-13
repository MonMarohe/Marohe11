'use strict';

// Studio options now take visitors directly to each world.
(() => {
  document.querySelectorAll('.interest-buttons a').forEach(link => {
    link.addEventListener('click', () => link.blur());
  });
})();
