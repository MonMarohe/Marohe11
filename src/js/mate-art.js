'use strict';

// A game requests only its own art. Images shared by several games decode once.
// Until an image loads (or if offline), each renderer has a simple fallback.
window.MateArt = (() => {
  const backgrounds = {
    usa: 'cusco', australia: 'iquitos', peru: 'chan', fuel: 'lima',
    city: 'arequipa', blocks: 'block-night'
  };
  const actors = {
    usa: ['alpaca','trot','eagle','flap','bear','stone','heart','flame'],
    peru: ['alpaca','trot','spider','llama','adobe','heart','flame'],
    australia: ['dolphin','snake','koala','kangaroo','heart','flame'],
    fuel: ['bunny','bomb','tree','star','flame'],
    city: ['vicuna'],
    juego: ['bunny','star','bomb','crate','flame','tree','adobe','leaves','crystal','stone'],
    match: ['ruby','mint','boba-black','boba-purple','bunny']
  };
  const cache = new Map(), ready = new Map();
  function load(name) {
    if (!cache.has(name)) {
      const image = new Image();
      image.src = 'assets/mate-art/' + name + '.webp';
      cache.set(name, image.decode().then(() => {
        ready.set(name, image);
      }).catch(() => cache.delete(name)));
    }
    return cache.get(name);
  }
  function watch(route, repaint) {
    const files = [backgrounds[route], ...(actors[route] || [])].filter(Boolean);
    const visit = () => {
      if (location.hash !== '#' + route) return;
      Promise.all(files.map(load)).then(() => {
        if (location.hash === '#' + route) repaint();
      });
    };
    addEventListener('hashchange', visit);
    visit();
  }
  function sprite(ctx, name, x, y, maxWidth, maxHeight, flip = false, angle = 0) {
    const image = ready.get(name);
    if (!image) return false;
    const ratio = Math.min(maxWidth / image.naturalWidth, maxHeight / image.naturalHeight);
    const w = image.naturalWidth * ratio, h = image.naturalHeight * ratio;
    ctx.save();
    ctx.translate(x, y);
    if (angle) ctx.rotate(angle);
    if (flip) ctx.scale(-1, 1);
    ctx.drawImage(image, -w/2, -h/2, w, h);
    ctx.restore();
    return true;
  }
  return { watch, sprite, scene: route => ready.get(backgrounds[route]), image: name => ready.get(name) };
})();
