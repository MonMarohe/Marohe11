'use strict';
class CityFlight {
 constructor(random=Math.random){this.random=random;this.reset()}
 reset(){Object.assign(this,{state:'ready',y:300,vy:0,x:205,radius:18,score:0,black:0,passed:0,elapsed:0,distance:0,spawnIn:0,buildings:[],pearls:[],lastCenter:300,reason:''});this.spawn()}
 start(){if(this.state==='over')this.reset();this.state='playing';this.flap()}
 flap(){if(this.state==='playing')this.vy=-320}
 pause(){if(this.state==='playing')this.state='paused'}
 resume(){if(this.state==='paused')this.state='playing'}
 end(reason){this.state='over';this.reason=reason}
 spawn(){const center=Math.max(190,Math.min(415,this.lastCenter+(this.random()-.5)*150));this.lastCenter=center;this.buildings.push({x:960,width:82,top:center-117.5,bottom:center+117.5,passed:false,color:this.buildings.length%2});this.pearls.push({x:1001,y:center,r:14,kind:'black'});if(this.passed>0||this.buildings.length>1)this.pearls.push({x:1115,y:Math.max(70,Math.min(535,center+(this.random()>.5?85:-85))),r:16,kind:'red'});this.spawnIn=1.95}
 circleRect(b,top,bottom){const x=Math.max(b.x,Math.min(this.x,b.x+b.width)),y=Math.max(top,Math.min(this.y,bottom));return(this.x-x)**2+(this.y-y)**2<this.radius**2}
 update(dt){if(this.state!=='playing')return;dt=Math.max(0,Math.min(dt,.035));this.elapsed+=dt;const speed=180+Math.min(55,this.passed*1.8);this.distance+=speed*dt;this.vy+=850*dt;this.y+=this.vy*dt;if(this.y-this.radius<=0||this.y+this.radius>=588){this.end('Llegaste al borde del cielo. Un toque a tiempo cambia el vuelo.');return}this.spawnIn-=dt;if(this.spawnIn<=0)this.spawn();for(const b of this.buildings){b.x-=speed*dt;if(this.circleRect(b,0,b.top)||this.circleRect(b,b.bottom,588)){this.end('Un edificio se cruzó en tu camino. ¡Otro vuelo te espera!');return}if(!b.passed&&b.x+b.width<this.x-this.radius){b.passed=true;this.passed++;this.score++}}for(const p of this.pearls){p.x-=speed*dt;if(!p.collected&&(p.x-this.x)**2+(p.y-this.y)**2<(p.r+this.radius)**2){if(p.kind==='red'){this.end('La boba roja te alcanzó. Busca las negras en tu próximo vuelo.');return}p.collected=true;this.black++;this.score+=10}}this.buildings=this.buildings.filter(b=>b.x+b.width>-30);this.pearls=this.pearls.filter(p=>p.x>-30&&!p.collected)}
}
if(typeof module!=='undefined'&&module.exports)module.exports=CityFlight;
if(typeof document!=='undefined'){
 const flight=new CityFlight(),surface=document.querySelector('#city-canvas'),paint=surface.getContext('2d'),id=s=>document.getElementById(s),cover=id('city-overlay');let best=Number(storage.read('mate-city-best',0))||0,previous=0,run=0,lastScore=-1,resultSaved=false;const glowBursts=[];const minimalMotion=()=>window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 function resizeSurface(){const rect=surface.getBoundingClientRect();if(!rect.width||!rect.height)return;const width=window.BunnyMobile?.isMobile()?window.BunnyMobile.viewWidth(rect,620,900):900;if(surface.width!==width)surface.width=width;const height=window.BunnyMobile?.isMobile()?Math.max(120,Math.min(620,Math.round(width*rect.height/rect.width))):620;if(surface.height!==height)surface.height=height;}
 function stats(){id('city-score').textContent=`${flight.score} PUNTOS`;id('city-best').textContent=`RÉCORD ${best}`}
 function showOverlay(){cover.hidden=flight.state==='playing';if(cover.hidden)return;const title=flight.state==='over'?'Otro intento,<br>otra posibilidad.':flight.state==='paused'?'Tu ritmo<br>también importa.':'Vuela por<br>la Ciudad Blanca.',description=flight.state==='over'?`${flight.reason}<br>${flight.score} puntos · ${flight.black} ideas recogidas · ${flight.passed} edificios.`:flight.state==='paused'?'Tus ideas siguen aquí. Regresa cuando quieras; hacer una pausa no borra tu vuelo.':'Acompaña a una vicuña entre edificios de sillar de la Ciudad Blanca.<br>Recoge bobas negras (+10).<br>Evita las rojas y los edificios para seguir descubriendo Arequipa.';cover.innerHTML=`<span class="eyebrow">WELCOME AREQUIPA / ${flight.state==='over'?'SIGUE DESCUBRIENDO':flight.state==='paused'?'PAUSA EN LA RUTA':'UN TOQUE PARA VOLAR'}</span><h2>${title}</h2><p>${description}</p><button id="city-start" class="primary">${flight.state==='over'?'Probar otro vuelo':flight.state==='paused'?'Continuar vuelo':'Explorar Arequipa'} ✦</button>${flight.state==='over'?'<a class="game-shop-cta" href="#tienda">Descubrir la tienda ↗</a>':''}<small>Espacio, flecha arriba o toca la pantalla</small>`;id('city-start').onclick=()=>{if(flight.state==='paused'){flight.resume();previous=0}else{flight.start();resultSaved=false;glowBursts.length=0}activate()}}
 function activate(){showOverlay();stats();id('city-pause').textContent='Ⅱ';id('city-message').textContent='Ideas negras +10 · Edificio superado +1 · Evita la presión roja';surface.focus();schedule()}
 function pause(){flight.pause();previous=0;if(run){cancelAnimationFrame(run);run=0}showOverlay();id('city-pause').textContent='▶';render()}
 function boost(){if(flight.state==='ready'||flight.state==='over'){glowBursts.length=0;flight.start();resultSaved=false;activate()}else if(flight.state==='paused'){flight.resume();flight.flap();previous=0;activate()}else flight.flap()}
 function schedule(){if(!run&&flight.state==='playing')run=requestAnimationFrame(frame)}
 function frame(timestamp){run=0;if(flight.state!=='playing')return;if(location.hash!=='#city'||document.hidden){pause();return}const dt=previous?(timestamp-previous)/1000:1/60,oldBlack=flight.black;previous=timestamp;flight.update(dt);for(const burst of glowBursts)burst.life-=Math.min(dt,.035);while(glowBursts.length&&glowBursts[0].life<=0)glowBursts.shift();if(flight.black>oldBlack){glowBursts.push({x:flight.x,y:flight.y,life:.8});if(glowBursts.length>4)glowBursts.shift();id('city-message').textContent='¡Una idea más! +10 · Un impulso pequeño también cuenta.'}if(flight.score!==lastScore){lastScore=flight.score;stats()}render();if(flight.state==='over'){if(!resultSaved){best=Math.max(best,flight.score);storage.write('mate-city-best',best);resultSaved=true}stats();showOverlay();id('city-message').textContent=flight.reason}else schedule()}
 const art = window.MateArt;
 const ink = '#311945';
 function tile(x, y, w, h, color) {
   paint.fillStyle = color; paint.fillRect(x, y, w, h);
 }
 function sparkle(x, y, size, color) {
   tile(Math.round(x) - size, Math.round(y) - 1, size * 2, 2, color);
   tile(Math.round(x) - 1, Math.round(y) - size, 2, size * 2, color);
 }

 function skyline(reduced) {
   const scene = art?.scene('city');
   if (scene) {
     // Center the skyline on the visible viewport even when the phone crops the sides.
     const scale = Math.max(surface.width / scene.naturalWidth, 620 / scene.naturalHeight);
     const w = Math.round(scene.naturalWidth * scale), h = Math.round(scene.naturalHeight * scale);
     paint.drawImage(scene, Math.round((surface.width - w) / 2), 620 - h, w, h);
   } else {
     const sky = paint.createLinearGradient(0, 0, 0, 620);
     sky.addColorStop(0, '#3958bc'); sky.addColorStop(.5, '#56dbed'); sky.addColorStop(1, '#ffa5cc');
     tile(0, 0, surface.width, 620, sky);
   }
   const t = reduced ? 0 : flight.elapsed;
   for (let i = 0; i < 15; i++) {
     const light = .5 + .4 * Math.cos(t * 2 + i);
     paint.globalAlpha = light;
     sparkle((i * 247 + 29) % 900, (i * 71 + 27) % 230, 2 + i % 4, '#fffbe3');
   }
   paint.globalAlpha = 1;
 }

 // Movable sillar towers with arched windows and terraced stone trim.
 // Every part is drawn inside the rectangle used for collision checks.
 function tower(x, y, width, height, variant, inverted = false) {
   if (height <= 0) return;
   const stone = variant ? '#ffebd4' : '#fff5e7', shadow = variant ? '#cc8e9e' : '#b698c7';
   const tileColor = variant ? '#ff609f' : '#35d5cf';
   paint.save();
   paint.translate(Math.round(x), Math.round(y));
   tile(0, 0, width, height, ink);
   tile(3, 0, width - 6, height, stone);
   tile(3, 0, 5, height, '#fffdf3');
   tile(width - 14, 0, 11, height, shadow);
   tile(width - 7, 0, 4, height, '#835e8e');
   const start = inverted ? 0 : 24, end = height - (inverted ? 24 : 0);
   for (let row = 0, by = start; by + 14 < end; row++, by += 16) {
     tile(3, by + 14, width - 9, 2, '#7a497737');
     for (let bx = row % 2 ? 12 : 28; bx < width - 8; bx += 32) {
       tile(bx, by, 2, 14, '#7a49772b');
     }
   }
   for (let by = start + 6; by + 38 < end; by += 57) {
     for (const bx of [15, 42]) {
       // Stepped silhouette, shaded reveal and a backlit mullion.
       tile(bx + 5, by, 10, 4, ink); tile(bx + 2, by + 3, 16, 5, ink);
       tile(bx, by + 7, 20, 25, ink); tile(bx + 3, by + 9, 14, 20, '#51336c');
       tile(bx + 6, by + 4, 8, 10, '#51336c');
       tile(bx + 4, by + 16, 12, 12, '#ffb15a'); tile(bx + 4, by + 22, 12, 6, '#fff0ac');
       tile(bx + 9, by + 10, 2, 18, ink); tile(bx + 3, by + 19, 14, 2, ink);
       tile(bx - 2, by + 32, 24, 4, shadow); tile(bx - 2, by + 32, 24, 2, '#fffefa');
     }
   }
   // Cornices at the exact upper and lower edges of the safe passage.
   if (inverted) { paint.translate(0, height); paint.scale(1, -1); }
   tile(0, 0, width, 22, ink);
   tile(3, 3, width - 6, 5, '#fffbdc'); tile(3, 8, width - 6, 3, shadow);
   tile(3, 11, width - 6, 7, tileColor);
   for (let i = 9; i < width - 6; i += 15) sparkle(i, 15, 3, '#fff6c1');
   tile(3, 22, width - 7, 4, '#6a366355');
   paint.restore();
 }

 function pearl(p) {
   const danger = p.kind === 'red', r = p.r;
   paint.save(); paint.translate(Math.round(p.x), Math.round(p.y));
   const halo = paint.createRadialGradient(0, 0, r * .6, 0, 0, r * 1.95);
   halo.addColorStop(0, danger ? '#ff226bd9' : '#80ffffdc');
   halo.addColorStop(1, danger ? '#ff226b00' : '#80ffff00');
   tile(-2*r, -2*r, 4*r, 4*r, halo);
   const fill = paint.createLinearGradient(0, -r, 0, r);
   fill.addColorStop(0, danger ? '#ff8973' : '#6c4792');
   fill.addColorStop(.5, danger ? '#f51356' : '#1d0633');
   fill.addColorStop(1, danger ? '#a80847' : '#0a1445');
   paint.fillStyle = fill; paint.strokeStyle = ink; paint.lineWidth = 5;
   paint.beginPath(); paint.arc(0, 0, r - 1, 0, Math.PI * 2); paint.stroke(); paint.fill();
   paint.lineWidth = 2; paint.strokeStyle = danger ? '#ffd3bd' : '#8cffff'; paint.stroke();
   tile(-r + 5, -r + 7, 3, 4, '#fff7df'); tile(-r + 7, -r + 5, 4, 3, '#fff7df');
   if (danger) {
     tile(-2, -9, 5, 12, '#fff6c3'); tile(-2, 6, 5, 4, '#fff6c3');
   } else {
     tile(0, 7, 6, 2, '#a686ff'); tile(6, 4, 2, 3, '#a686ff');
     sparkle(11, -10, 5, '#fffbd7');
   }
   paint.restore();
 }

 // Sample actual positions so the streak follows the flight arc on slower screens.
 const trail = [];
 function flightEffects(reduced) {
   paint.save();
   if (!reduced && flight.state === 'playing') {
     if (trail.length && trail[trail.length - 1].distance > flight.distance) trail.length = 0;
     if (!trail.length || flight.distance - trail[trail.length - 1].distance > 4) {
       trail.push({distance: flight.distance, y: flight.y});
       if (trail.length > 18) trail.shift();
     }
     for (const point of trail) {
       const d = flight.distance - point.distance, factor = Math.max(0, 1 - d / 94);
       const x = Math.round(flight.x - 13 - d), y = Math.round(point.y);
       paint.globalAlpha = factor * .8;
       tile(x, y - 5, 6, 4, '#ff70b5');
       tile(x, y - 1, 6, 4, '#fff7c5');
       tile(x, y + 3, 6, 4, '#65ffff');
       if (Math.floor(point.distance / 5) % 4 === 0) sparkle(x, y + Math.sin(point.distance) * 15, 4, '#fff');
     }
   }
   for (const burst of glowBursts) {
     const age = .8 - burst.life;
     paint.globalAlpha = Math.max(0, burst.life / .8);
     for (let i = 0; i < 8; i++) {
       const a = i * Math.PI / 4, d = reduced ? 26 : 22 + age * 65;
       sparkle(burst.x + Math.cos(a) * d, burst.y + Math.sin(a) * d, 5, i % 2 ? '#fff4b6' : '#67ffff');
     }
     const lift = burst.y - 35 - (reduced ? 0 : age * 34);
     paint.font = 'bold 20px monospace'; paint.textAlign = 'center';
     paint.strokeStyle = ink; paint.lineWidth = 4; paint.strokeText('+10 ✦', burst.x, lift);
     paint.fillStyle = '#fff8ab'; paint.fillText('+10 ✦', burst.x, lift);
   }
   paint.restore();
 }
 const vicunaRows=[
  '......KK..KK..............',
  '......KTK.KTK.............',
  '......KTK.KTK.............',
  '.....KKTTTTTK.............',
  '....KTTTTTTTK.............',
  '...KCTKTTTTTK.............',
  '..KCCCTTTTTK..............',
  '...KKKCTTTK...............',
  '......KCTTK...............',
  '.......KCTK......KK.......',
  '.......KCTKKKKKKKTTK......',
  '.......KTTTTTTTTTTTK......',
  '......KTTTTTTTTTTTTTK.....',
  '......KTCTTTTTTTTTTTK.....',
  '.......KCCCCCCCCCTTK......',
  '........KTTKKTTKKTTK......',
  '........KTTK.KTK.KTK......',
  '........KTTK.KTK.KTK......',
  '........KTTK.KTK.KTK......',
  '........KTTK.KTK.KTK......',
  '........KDDK.KDK.KDK......',
  '........KKKK.KKK.KKK......'
 ];
 function drawVicuna(){const palette={K:'#593e3d',T:'#c99363',C:'#fff0cf',D:'#79534b'};for(let row=0;row<vicunaRows.length;row++)for(let col=0;col<vicunaRows[row].length;col++){const color=palette[vicunaRows[row][col]];if(color){paint.fillStyle=color;paint.fillRect(col*2-25,row*2-27,2,2)}}}
 function render() {
   paint.clearRect(0, 0, surface.width, surface.height);
   paint.save();
   const reduced = minimalMotion();
   const offset = Math.max(0, Math.min(900 - surface.width, flight.x - surface.width * .3));
   paint.translate(0, -Math.round(Math.max(0, Math.min(620 - surface.height, flight.y - surface.height * .5))));
   skyline(reduced);
   paint.translate(-Math.round(offset), 0);
   for (const b of flight.buildings) {
     if (b.x > offset + surface.width || b.x + b.width < offset) continue;
     tower(b.x, 0, b.width, b.top, b.color, true);
     tower(b.x, b.bottom, b.width, 588 - b.bottom, b.color);
   }
   for (const p of flight.pearls) pearl(p);
   flightEffects(reduced);
   const tilt = reduced ? 0 : Math.max(-.34, Math.min(.44, flight.vy / 950));
   if (!art?.sprite(paint, 'vicuna', flight.x, flight.y, 62, 54, false, tilt)) {
     paint.save(); paint.translate(flight.x, flight.y); paint.rotate(tilt);
     paint.scale(-1, 1); drawVicuna(); paint.restore();
   }
   // Tile the bottom boundary independently of the distant city.
   tile(0, 588, 900, 32, ink);
   tile(0, 590, 900, 5, '#fff3c5'); tile(0, 595, 900, 3, '#e395a6');
   const drift = reduced ? 0 : Math.round(flight.distance) % 36;
   for (let x = -drift; x < 900; x += 36) {
     tile(x + 1, 600, 33, 20, '#775296');
     tile(x + 1, 600, 33, 3, '#af88c4');
     sparkle(x + 16, 611, 5, '#67e9e8');
   }
   paint.restore();
 }
 art?.watch('city', render);
 id('city-pause').onclick=()=>{if(flight.state==='playing')pause();else if(flight.state==='paused'){flight.resume();previous=0;activate()}};id('city-restart').onclick=()=>{if(run)cancelAnimationFrame(run);run=0;previous=0;flight.reset();flight.start();resultSaved=false;glowBursts.length=0;activate()};id('city-flap').onclick=boost;surface.addEventListener('pointerdown',e=>{e.preventDefault();boost()});addEventListener('keydown',e=>{if(location.hash!=='#city'||/INPUT|SELECT|TEXTAREA|BUTTON/.test(e.target.tagName))return;if(['Space','ArrowUp','KeyW'].includes(e.code)){e.preventDefault();if(!e.repeat)boost()}if(e.code==='KeyP'){e.preventDefault();id('city-pause').click()}});document.addEventListener('visibilitychange',()=>{if(document.hidden&&flight.state==='playing')pause()});addEventListener('resize',()=>{resizeSurface();render()});window.cityGame={refresh:()=>{resizeSurface();render()},pause:()=>{if(flight.state==='playing')pause()},progress:()=>({state:flight.state,score:flight.score,best})};showOverlay();stats();render();
}
