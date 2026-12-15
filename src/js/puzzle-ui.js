'use strict';
(() => {
  const game = new BlockBunny(), surface = $('#block-canvas'), paint = surface.getContext('2d');
  const nextPaint = $('#block-next').getContext('2d');
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)');
  let best = Number(storage.read('mate-block-best', 0)) || 0;
  let lastBoard = game.board, lastLines = 0, flash = null;

  // Light, face, edge and shadow. Each piece has its own small pixel motif.
  const palette = [
    ['#adfffb','#22ede5','#01bacc','#276098'],
    ['#fff9a8','#ffda40','#ff9730','#ca4463'],
    ['#fbc5ff','#c38aff','#9546ef','#53279c'],
    ['#ffd8f9','#ff76d5','#eb36a5','#a9238f'],
    ['#b8ecff','#57a9ff','#4768ff','#402295'],
    ['#edffaf','#92f15f','#1fc487','#23677d'],
    ['#ffd2b8','#ff696e','#ef285a','#a33b79']
  ];
  const patterns = [
    [4,14,31,14,4], [31,17,21,17,31], [4,4,31,14,10], [10,31,31,14,4],
    [4,10,17,10,4], [4,14,21,4,4], [10,31,10,31,10]
  ];

  // Prepaint the seven tiles once, then stamp them into the board and preview.
  function tile(kind) {
    const image = document.createElement('canvas');
    image.width = image.height = 30;
    const brush = image.getContext('2d');
    const [light, face, edge, shade] = palette[kind];
    function rect(x, y, w, h, color) {
      brush.fillStyle = color;
      brush.fillRect(x, y, w, h);
    }
    rect(3,0,24,30,'#0c0627'); rect(0,3,30,24,'#0c0627');
    rect(2,4,26,22,shade); rect(4,2,22,26,shade);
    rect(2,4,24,18,light); rect(4,2,22,22,light);
    rect(6,6,22,18,edge); rect(6,24,18,2,edge);
    rect(4,4,20,18,face); rect(6,22,16,2,face);
    rect(6,5,7,2,'#fffff4'); rect(5,7,3,3,'#fffff4');
    rect(15,5,2,2,light); rect(21,20,2,2,light);
    patterns[kind].forEach((row,y) => {
      for (let x=0; x<5; x++) if (row & (16>>x)) {
        rect(10+x*2,9+y*2,2,2,shade+'a0');
      }
    });
    return image;
  }
  const tiles = palette.map((_, kind) => tile(kind));

  function backdrop() {
    const image = window.MateArt?.scene('blocks');
    paint.fillStyle = '#151035';
    paint.fillRect(0,0,300,600);
    if (image) {
      const scale = Math.max(300 / image.width, 600 / image.height);
      const w = image.width * scale, h = image.height * scale;
      paint.drawImage(image, (300-w)/2, (600-h)/2, w, h);
      paint.fillStyle = '#10092e70';
      paint.fillRect(0,0,300,600);
    }
    paint.fillStyle = '#c7b6ff1f';
    for (let x=0; x<300; x+=30) paint.fillRect(x,0,1,600);
    for (let y=0; y<600; y+=30) paint.fillRect(0,y,300,1);
    for (let x=30; x<300; x+=30) {
      for (let y=30; y<600; y+=30) paint.fillRect(x-1,y-1,3,3);
    }
  }

  function piece(ctx, shape, kind, x, y, size, ghost=false) {
    const [light, face] = palette[kind];
    shape.forEach((row, dy) => row.forEach((filled, dx) => {
      if (!filled) return;
      const left = x + dx * size, top = y + dy * size;
      if (!ghost) {
        ctx.drawImage(tiles[kind],left,top,size,size);
        return;
      }
      ctx.fillStyle = '#0e063c99';
      ctx.fillRect(left,top,size,size);
      ctx.fillStyle = face+'42';
      ctx.fillRect(left+2,top+2,size-4,size-4);
      ctx.lineWidth = 2;
      ctx.strokeStyle = light;
      ctx.strokeRect(left+2,top+2,size-4,size-4);
    }));
  }

  function draw() {
    backdrop();
    paint.imageSmoothingEnabled = false;
    game.board.forEach((row, y) => row.forEach((v, x) => {
      if (v) paint.drawImage(tiles[v-1],x*30,y*30);
    }));
    const ghost = game.ghost(), active = game.active;
    piece(paint,ghost.shape,ghost.kind,ghost.x*30,ghost.y*30,30,true);
    paint.save();
    paint.shadowBlur = 10;
    paint.shadowColor = palette[active.kind][1];
    piece(paint,active.shape,active.kind,active.x*30,active.y*30,30);
    paint.restore();
    const shape = BlockBunny.shapes[game.next];
    nextPaint.clearRect(0,0,150,100);
    piece(nextPaint, shape, game.next, 75-shape[0].length*14, 50-shape.length*14, 28);
    $('#block-score').textContent = game.score;
    $('#block-lines').textContent = game.lines;
    $('#block-level').textContent = game.level;
    $('#block-best').textContent = best;
    $('#block-pause').textContent = game.state === 'paused' ? '▶' : 'Ⅱ';
    $('#block-pause').disabled = !['paused','playing'].includes(game.state);
  }

  function overlay() {
    const layer = $('#block-overlay');
    layer.hidden = game.state === 'playing';
    if (layer.hidden) return;
    const over = game.state === 'over', paused = game.state === 'paused';
    layer.innerHTML = `
      <span class="block-emblem" aria-hidden="true"></span>
      <h2>${over ? 'Fin de partida' : paused ? 'En pausa' : 'Block Mate'}</h2>
      <p>${over ? `Completaste ${game.lines} filas y ganaste ${game.score} puntos.` : paused ? 'Tus bloques siguen en su lugar.' : 'Gira y encaja los bloques. Completa filas para despejar la ciudad.'}</p>
      <button id="block-start" class="primary">${over ? 'Volver a jugar' : paused ? 'Continuar' : 'Jugar'} ▶</button>
      ${over ? '<a class="game-shop-cta" href="#tienda">Descubrir el Shop ↗</a>' : ''}`;
    $('#block-start').onclick = () => {
      if (paused) game.resume();
      else game.start();
      surface.focus();
      render();
    };
  }

  function lineCelebration() {
    // The engine removes completed rows when it locks a piece. Their original
    // positions remain in the previous board until we paint this frame.
    if (game.lines > lastLines) {
      const rows = lastBoard.flatMap((row,y) => row.every(Boolean) ? [y] : []);
      flash = { rows, time: Date.now() };
    }
    lastBoard = game.board;
    lastLines = game.lines;
    if (!flash) return;
    const t = (Date.now()-flash.time)/800;
    if (t>=1 || game.state !== 'playing') { flash = null; return; }
    paint.save();
    const n = flash.rows.length;
    if (!reduced?.matches) {
      for (const row of flash.rows) {
        paint.fillStyle = '#abfff9';
        paint.globalAlpha = Math.max(0, .72 - t*2.8);
        paint.fillRect(0,row*30,300,30);
        paint.globalAlpha = 1-t;
        for (let i=0; i<22; i++) {
          const x = 8+i*13, y = row*30 + 12 - t*(45+(i*23)%88);
          paint.fillStyle = palette[i%7][0];
          paint.fillRect(x-4,y,10,2); paint.fillRect(x,y-4,2,10);
        }
      }
    }
    paint.globalAlpha = Math.min(1, 4*(1-t));
    paint.font = 'bold 18px monospace';
    paint.textAlign = 'center';
    paint.lineWidth = 5;
    paint.strokeStyle = '#15062f';
    paint.fillStyle = '#aaffee';
    const message = n===1 ? '✦ ¡Línea! ✦' : `✦ ¡${n} líneas! ✦`;
    paint.strokeText(message,150,110);
    paint.fillText(message,150,110);
    paint.restore();
  }

  function render() {
    if (game.state === 'over' && game.score > best) {
      best = game.score;
      storage.write('mate-block-best',best);
    }
    draw();
    lineCelebration();
    overlay();
  }

  window.MateArt?.watch('blocks', draw);
 function action(type){if(type==='pause'){if(game.state==='playing')game.pause();else if(game.state==='paused')game.resume()}else if(type==='left')game.move(-1);else if(type==='right')game.move(1);else if(type==='rotate')game.rotate();else if(type==='down')game.drop(true);else if(type==='drop')game.hardDrop();render()}
 $$('[data-block]').forEach(b=>b.onclick=()=>action(b.dataset.block));$('#block-pause').onclick=()=>action('pause');$('#block-restart').onclick=()=>{game.reset();game.start();surface.focus();render()};addEventListener('keydown',e=>{if(location.hash!=='#blocks'||/INPUT|SELECT|TEXTAREA/.test(e.target?.tagName))return;if(e.target?.tagName==='BUTTON'&&!e.target.closest?.('#blocks .game-shell'))return;const map={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowUp:'rotate',KeyW:'rotate',ArrowDown:'down',KeyS:'down',Space:'drop',KeyP:'pause'};if(map[e.code]){if(e.target?.tagName==='BUTTON'&&(e.code==='Space'||e.code==='Enter'))return;e.preventDefault();if(e.repeat&&['rotate','drop','pause'].includes(map[e.code]))return;action(map[e.code])}});setInterval(()=>{if(game.state!=='playing')return;if(document.hidden||location.hash!=='#blocks'){game.pause();render();return}game.update(.1);render()},100);document.addEventListener('visibilitychange',()=>{if(document.hidden&&game.state==='playing'){game.pause();render()}});window.blockGame={pause:()=>{if(game.state==='playing'){game.pause();render()}},progress:()=>({state:game.state,score:game.score,best})};render();
})();
