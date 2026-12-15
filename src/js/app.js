'use strict';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const storage={read(k,f){try{return JSON.parse(localStorage.getItem(k))??f}catch{return f}},write(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}}};
const worlds=[{name:'Lima',place:'EL DESIERTO',reward:'Corazón',symbol:'♡',color:'#f2caa8',floor:'#ebd1b4',wall:'#c59a80',accent:'#f6a9c8'},{name:'Iquitos',place:'LA SELVA',reward:'Espíritu',symbol:'♧',color:'#76d9bd',floor:'#afd5be',wall:'#507e72',accent:'#93eccd'},{name:'Puno',place:'EL HIELO',reward:'Cristal',symbol:'◇',color:'#b9e1f5',floor:'#cfe4ee',wall:'#7b9fbf',accent:'#d6f6ff'},{name:'Cusco',place:'EL AURA',reward:'Aura',symbol:'✦',color:'#c5a4e9',floor:'#d6c4e0',wall:'#98799d',accent:'#f0b6ec'}];
let progress=storage.read('mate-progress',{unlocked:0,won:[]});if(!Number.isInteger(progress.unlocked)||!Array.isArray(progress.won))progress={unlocked:0,won:[]};progress.unlocked=Math.max(0,Math.min(3,progress.unlocked));
let bag=storage.read('mate-bag',[]);if(!Array.isArray(bag))bag=[];
let current=0,state='ready',player,grid,cubes,sparks,bombs,trees,lastDir=[1,0],hearts=3,treeStock=3,collected=0,total=0,immuneUntil=0,tick=0;
const canvas=$('#game'),ctx=canvas.getContext('2d'),rabbit=new Image();rabbit.src='assets/rabbit.png';rabbit.onload=()=>draw();
const COLS=19,ROWS=13,SIZE=39,OX=(900-COLS*SIZE)/2,OY=54;
const key=(x,y)=>`${x},${y}`,occupied=(list,x,y)=>list.some(p=>p.x===x&&p.y===y);
function route(){
  const hashParts=(location.hash.slice(1)||'inicio').split('/');
  let view=hashParts[0];
  const productId=view==='projects'&&/^[a-z0-9-]+$/.test(hashParts[1]||'')?`producto-${hashParts[1]}`:null;
  const requested=view;
  if(view==='podcast'||view==='news'||view==='episodios')view='inicio';
  if(['agency','proyectos'].includes(view))view='about';
  if(!['inicio','blog','projects','tienda','play','about','events','australia','peru','usa','fuel','juego','city','blocks','match','explorar','proyectos','episodios','productora'].includes(view))view='inicio';
  const name=view==='events'?'explorar':view,navName=['australia','peru','usa','fuel','juego','city','blocks','match'].includes(name)?'play':(['explorar'].includes(name)?'projects':name);
  document.body.dataset.page=name;document.body.dataset.view=view;
  $$('.page').forEach(el=>el.hidden=el.id!==name);
  const storeCategory=name==='projects'?(['teatro','crush'].includes(hashParts[1])?'teatro':['libro','amazonicare','brands','marohe-club'].includes(hashParts[1])?'libro':['bubble-tea','tukituks'].includes(hashParts[1])?'bubble-tea':null):null;
  if($('#store-categories'))$('#store-categories').hidden=Boolean(storeCategory);
  if($('#store-theater'))$('#store-theater').hidden=storeCategory!=='teatro';
  if($('#store-books'))$('#store-books').hidden=storeCategory!=='libro';
  if($('#store-amazonicare'))$('#store-amazonicare').hidden=true;
  if($('#store-tukituks'))$('#store-tukituks').hidden=storeCategory!=='bubble-tea';
  const shopCategory=name==='tienda'&&['amazonicare','tukituks','musica'].includes(hashParts[1])?hashParts[1]:'all';
  const shopProduct=name==='tienda'&&['fundamentos','boba-kit','boba-regalo','cancion-personalizada'].includes(hashParts[2])?hashParts[2]:null;
  if($('#shop-catalog'))$('#shop-catalog').hidden=Boolean(shopProduct);
  $$('[data-shop-listing]').forEach(item=>item.hidden=Boolean(shopProduct)||!(shopCategory==='all'||item.dataset.shopListing===shopCategory));
  $$('[data-shop-detail]').forEach(item=>item.hidden=item.dataset.shopDetail!==shopProduct);
  $$('[data-shop-category-link]').forEach(link=>{const active=link.dataset.shopCategoryLink===shopCategory;link.classList.toggle('active',active);if(active)link.setAttribute('aria-current','page');else link.removeAttribute('aria-current')});
  $$('nav a').forEach(a=>{const active=a.dataset.page===navName;a.classList.toggle('active',active);if(active)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
  if(name==='usa')window.usaGame?.refresh();else window.usaGame?.pause();if(name==='peru')window.peruGame?.refresh();else window.peruGame?.pause();if(name==='australia')window.australiaGame?.refresh();else window.australiaGame?.pause();if(name!=='juego'&&state==='playing')pauseGame();if(name!=='city')window.cityGame?.pause();if(name!=='blocks')window.blockGame?.pause();if(name!=='match')window.bobaGame?.pause();if(name==='fuel')window.platformGame?.refresh();else window.platformGame?.pause();
  $$('.welcome-store-card').forEach(card=>card.classList.toggle('is-featured',card.id===productId));
  const product=productId?document.getElementById(productId):null;
  if(product)requestAnimationFrame(()=>{product.focus({preventScroll:true});product.scrollIntoView({behavior:'smooth',block:'center'})});
  else window.scrollTo?.({top:0});
}
// The launch button can be replaced by the renderer on the same click.
document.addEventListener('click', event => {
  const shell = event.target.closest?.('.game-shell button.primary[id$="start"]')?.closest('.game-shell');
  if (!shell || document.body.classList.contains('mobile-game')) return;
  requestAnimationFrame(() => {
    const rect = shell.getBoundingClientRect();
    if (rect.height && (rect.top < 0 || rect.bottom > innerHeight)) {
      shell.scrollIntoView({block:'center', behavior:'instant'});
    }
  });
}, true);
function updateBrandLabels(){
  // Project labels live in the page markup so they remain clear without JavaScript.
}
addEventListener('hashchange',route);
function renderWorlds(){$('#world-list').innerHTML=worlds.map((w,i)=>`<button class="world-button ${i===current?'selected':''}" data-world="${i}" style="--world-color:${w.color}" ${i>progress.unlocked?'disabled':''}><span class="world-icon">${w.symbol}</span><span><strong>0${i+1} / ${w.name}</strong><small>${w.reward}</small></span><span class="world-state">${progress.won.includes(i)?'✓':i>progress.unlocked?'⌑':'·'}</span></button>`).join('');[...$('#world-list').querySelectorAll('[data-world]')].forEach(b=>b.onclick=()=>{current=Number(b.dataset.world);reset();renderWorlds()})}
function reset(){state='ready';hearts=3;treeStock=3;collected=0;immuneUntil=0;tick=0;lastDir=[1,0];player={x:1,y:1};trees=[];grid=Array.from({length:ROWS},(_,y)=>Array.from({length:COLS},(_,x)=>x===0||y===0||x===COLS-1||y===ROWS-1?1:0));for(let y=2;y<ROWS-2;y+=2)for(let x=2;x<COLS-2;x++){if(x%4!==1&&x!==9)grid[y][x]=1}cubes=[{x:5,y:3},{x:9,y:5},{x:13,y:7},{x:5,y:9}];bombs=[{x:17,y:1},{x:17,y:11},{x:1,y:11}];sparks=new Set();for(let y=1;y<ROWS-1;y++)for(let x=1;x<COLS-1;x++)if(!grid[y][x]&&(x+y)%3===0&&!occupied(cubes,x,y)&&!(x===17&&y===11))sparks.add(key(x,y));total=sparks.size;$('#world-name').textContent=`0${current+1} / ${worlds[current].name.toUpperCase()} · ${worlds[current].place}`;overlay('ready');hud('Recoge las chispas y descubre otra ruta por el Perú.');draw()}
function overlay(mode){const el=$('#game-overlay');el.hidden=false;const w=worlds[current];let title=`Encuentra tu<br>${w.reward.toLowerCase()}.`,text='Recoge las estrellas y empuja las cajas para abrirte paso. Esquiva las bombas y llega a la llama.',button='Jugar ▶';if(mode==='paused'){title='Una pequeña<br>pausa.';text='El descanso también tiene espacio en tu proceso creativo.<br>Tu mapa y tus ideas siguen aquí.';button='Continuar aventura'}if(mode==='lost'){title='La chispa<br>sigue en ti.';text='El ruido te alcanzó. Puedes probar otra ruta.<br>Los árboles de límites detienen a las bombas cercanas.';button='Volver a intentar'}if(mode==='won'){title=`¡Tu ${w.reward.toLowerCase()}<br>ha despertado!`;text=current===3?'¡Tu fuego creativo está encendido! Reuniste ideas, límites y nuevas rutas.':'Tu impulso creativo encontró otra forma de avanzar. Un nuevo mundo te espera.';button=current===3?'Jugar otra vez':'Explorar el siguiente mundo'}el.innerHTML=`<span class="eyebrow">CAPÍTULO 0${current+1} · ${w.place}</span><h2>${title}</h2><p>${text}</p><button id="start" class="primary">${button} <span>✦</span></button>${mode==='won'?'<a class="game-shop-cta" href="#tienda">Visita el Shop ↗</a>':''}<small>Flechas o WASD · Espacio para plantar · P para pausar</small>`;$('#start').onclick=()=>{if(state==='won'){if(current<3)current++;reset();renderWorlds()}else if(state==='lost')reset();state='playing';el.hidden=true;$('#pause').textContent='Ⅱ';hud('Recoge ideas ✦ · Evita el ruido · Tu fuego está abajo a la derecha.');canvas.focus();draw()}}
function hud(message){$('#lives').textContent='♡ '.repeat(hearts).trim();$('#score').textContent=`${collected} / ${total} ✦`;$('#trees').textContent=treeStock;if(message)$('#game-message').textContent=message}
function solid(x,y){return !grid[y]||grid[y][x]===undefined||grid[y][x]===1||occupied(trees,x,y)}
function move(dx,dy){if(state!=='playing')return;lastDir=[dx,dy];const nx=player.x+dx,ny=player.y+dy;if(solid(nx,ny))return;let cube=cubes.find(p=>p.x===nx&&p.y===ny);if(cube){let cx=nx+dx,cy=ny+dy;if(solid(cx,cy)||occupied(cubes,cx,cy)||occupied(bombs,cx,cy)||(cx===17&&cy===11))return;cube.x=cx;cube.y=cy;hud('¡Otra solución! Mover una pieza abre una nueva posibilidad.')}player={x:nx,y:ny};if(sparks.delete(key(nx,ny))){collected++;hud()}collision();if(state==='playing'&&nx===17&&ny===11){if(collected===total)win();else hud(`Faltan ${total-collected} ideas para encender tu fuego creativo. ¡Explora otras rutas!`)}draw()}
function plant(){if(state!=='playing')return;if(!treeStock){hud('Ya plantaste tus tres árboles.');return}let x=player.x+lastDir[0],y=player.y+lastDir[1];if(solid(x,y)||occupied(cubes,x,y)||occupied(bombs,x,y)||sparks.has(key(x,y))||(x===17&&y===11)){hud('Planta en una casilla vacía frente al conejo, sin chispas.');return}trees.push({x,y});if(!allReachable()){trees.pop();hud('Ese árbol cerraría un camino. Busca otro lugar para plantarlo.');return}treeStock--;hud('¡Un límite que protege! Tu árbol detiene el ruido cercano.');draw()}
function allReachable(){const seen=new Set([key(player.x,player.y)]),queue=[player];for(let i=0;i<queue.length;i++)for(const[dX,dY]of[[1,0],[-1,0],[0,1],[0,-1]]){let x=queue[i].x+dX,y=queue[i].y+dY,k=key(x,y);if(!solid(x,y)&&!seen.has(k)){seen.add(k);queue.push({x,y})}}return [...sparks,key(17,11)].every(k=>seen.has(k))}
function collision(){if(Date.now()<immuneUntil)return;if(occupied(bombs,player.x,player.y)){hearts--;immuneUntil=Date.now()+2500;hud('El ruido te alcanzó. Tu chispa sigue contigo: unos segundos de protección.');if(hearts===0){state='lost';overlay('lost')}else player={x:1,y:1}}}
function win(){state='won';if(!progress.won.includes(current))progress.won.push(current);progress.unlocked=Math.min(3,Math.max(progress.unlocked,current+1));storage.write('mate-progress',progress);renderWorlds();overlay('won');hud(`¡Ganaste ${worlds[current].reward}! Tu logro está guardado.`)}
function pauseGame(){if(state==='playing'){state='paused';overlay('paused');$('#pause').textContent='▶'}else if(state==='paused'){$('#start').click()}}
$('#pause').onclick=pauseGame;$('#restart').onclick=()=>{reset();$('#start').click()};$('#tree').onclick=plant;
function portraitMaze(){const r=canvas.parentElement.getBoundingClientRect();return !!window.BunnyMobile?.isMobile()&&r.height>r.width;}
function steer(dx,dy){move(...(portraitMaze()?[dy,dx]:[dx,dy]));}
$$('[data-move]').forEach(b=>b.onclick=()=>{const dirs={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]};steer(...dirs[b.dataset.move])});
let lastMove=0;addEventListener('keydown',e=>{const target=e.target;if(location.hash!=='#juego'||!target?.closest?.('#juego .game-shell')||/INPUT|SELECT|TEXTAREA/.test(target.tagName||''))return;if(target.tagName==='BUTTON'&&['Enter','Space'].includes(e.code))return;const dirs={ArrowUp:[0,-1],w:[0,-1],ArrowDown:[0,1],s:[0,1],ArrowLeft:[-1,0],a:[-1,0],ArrowRight:[1,0],d:[1,0]};if(dirs[e.key]){e.preventDefault();if(Date.now()-lastMove>100){steer(...dirs[e.key]);lastMove=Date.now()}}if(e.code==='Space'){e.preventDefault();plant()}if(e.key.toLowerCase()==='p')pauseGame()});
let touchStart;canvas.addEventListener('pointerdown',e=>{touchStart=[e.clientX,e.clientY]});canvas.addEventListener('pointerup',e=>{if(!touchStart)return;let dx=e.clientX-touchStart[0],dy=e.clientY-touchStart[1];if(Math.max(Math.abs(dx),Math.abs(dy))>15)steer(...(Math.abs(dx)>Math.abs(dy)?[Math.sign(dx),0]:[0,Math.sign(dy)]));touchStart=null});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&state==='playing')pauseGame()});
setInterval(()=>{if(state!=='playing'||document.hidden||location.hash!=='#juego')return;tick++;for(const b of bombs){if(trees.some(t=>Math.abs(t.x-b.x)+Math.abs(t.y-b.y)<=2))continue;let options=[[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dy])=>({x:b.x+dx,y:b.y+dy})).filter(p=>!solid(p.x,p.y)&&!occupied(cubes,p.x,p.y)&&!occupied(bombs,p.x,p.y));if(!options.length)continue;if(tick%3===0)options.sort((a,b)=>Math.abs(a.x-player.x)+Math.abs(a.y-player.y)-Math.abs(b.x-player.x)-Math.abs(b.y-player.y));else options.sort(()=>Math.random()-.5);b.x=options[0].x;b.y=options[0].y}collision();draw()},900);
// Draw each chapter with its own floor and wall set, preserving the same grid
// coordinates when the board switches to portrait on a phone.
const mazeThemes = [
  ['#4b2346','#9b493d','#ffbf73','adobe'],
  ['#062638','#10635d','#87ffca','leaves'],
  ['#11224e','#335299','#99eeff','crystal'],
  ['#201345','#593878','#f6b4ff','stone']
];
function draw(){
  if(!grid) return;
  const portrait=portraitMaze(),width=portrait?620:900,height=portrait?900:620;
  const ox=(width-(portrait?ROWS:COLS)*SIZE)/2,oy=portrait?74:54;
  const point=(x,y)=>[ox+(portrait?y:x)*SIZE+SIZE/2,oy+(portrait?x:y)*SIZE+SIZE/2];
  if(canvas.width!==width) canvas.width=width;
  if(canvas.height!==height) canvas.height=height;
  const [shade,light,accent,material]=mazeThemes[current];
  const art=window.MateArt;
  const floor=ctx.createRadialGradient(width/2,height/2,40,width/2,height/2,width*.8);
  floor.addColorStop(0,light);floor.addColorStop(1,shade);
  ctx.save();
  ctx.fillStyle=floor;ctx.fillRect(0,0,width,height);
  for(let i=0;i<180;i++){
    const x=i*173%width,y=(i*353)%height;
    ctx.fillStyle=i%3 ? accent+'4c' : '#ffffff58';
    ctx.fillRect(x,y,3,3);
    if(i%8===0){ctx.fillRect(x-3,y+1,9,1);ctx.fillRect(x+1,y-3,1,9);}
  }
  ctx.textAlign='center';ctx.fillStyle=accent;ctx.font='bold 17px monospace';
  ctx.fillText('✦  '+worlds[current].name.toUpperCase()+'   /   '+worlds[current].place+'  ✦',width/2,oy-18);
  ctx.fillStyle='#1b0e3775';ctx.fillRect(ox-4,oy-3,width-ox*2+8,ROWS*SIZE+(portrait?(COLS-ROWS)*SIZE:0)+11);
  for(let y=0;y<ROWS;y++) for(let x=0;x<COLS;x++){
    const [px,py]=point(x,y);
    if(grid[y][x]){
      const image=art.image(material);
      if(image) ctx.drawImage(image,px-SIZE/2,py-SIZE/2,SIZE+.25,SIZE+.25);
      else {
        ctx.fillStyle=worlds[current].wall;ctx.fillRect(px-18,py-18,36,36);
        ctx.fillStyle=accent;ctx.fillRect(px-18,py-18,36,5);
      }
    }else{
      ctx.fillStyle=(x+y)%2?'#ffffff0c':'#10052012';ctx.fillRect(px-19,py-19,38,38);
    }
  }
  for(const s of sparks){
    const [x,y]=point(...s.split(',').map(Number));
    if(!art.sprite(ctx,'star',x,y,23,23)) drawIdeaSpark(x,y);
  }
  for(const c of cubes){
    const [x,y]=point(c.x,c.y);
    if(!art.sprite(ctx,'crate',x,y,36,36)){ctx.fillStyle='#ffaf68';ctx.fillRect(x-15,y-15,30,30);}
  }
  for(const t of trees){
    const [x,y]=point(t.x,t.y);
    ctx.fillStyle='#57ed9040';ctx.beginPath();ctx.arc(x,y,SIZE*1.5,0,Math.PI*2);ctx.fill();
    if(!art.sprite(ctx,'tree',x,y,40,42))drawIdeaTree(x,y);
  }
  const [fx,fy]=point(17,11);
  ctx.shadowColor='#ff9832';ctx.shadowBlur=13;
  if(!art.sprite(ctx,'flame',fx,fy,38,40))drawCreativeFire(fx,fy);
  ctx.shadowBlur=0;
  for(const b of bombs){
    const [x,y]=point(b.x,b.y);
    if(!art.sprite(ctx,'bomb',x,y,38,40)){
      ctx.fillStyle='#281c3f';ctx.strokeStyle='#ff658b';ctx.lineWidth=3;
      ctx.beginPath();ctx.arc(x,y,13,0,Math.PI*2);ctx.fill();ctx.stroke();
    }
  }
  const [x,y]=point(player.x,player.y);
  if(Date.now()<immuneUntil){
    ctx.strokeStyle='#89fff3';ctx.lineWidth=3;ctx.beginPath();ctx.arc(x,y,21,0,Math.PI*2);ctx.stroke();
  }
  ctx.shadowColor='#ffb3ec';ctx.shadowBlur=8;
  if(!art.sprite(ctx,'bunny',x,y,42,44,lastDir[portrait?1:0]<0) && rabbit.naturalWidth)
    ctx.drawImage(rabbit,x-16,y-17,33,35);
  ctx.restore();
}
MateArt.watch('juego',draw);

const instagramUrl='https://www.instagram.com/la_tuks/';
const products=[];
function renderProducts(){}
function renderCart(){const count=$('#cart-count'),items=$('#cart-items'),total=$('#cart-total');if(!count||!items||!total)return;bag=bag.filter(id=>{const p=products.find(p=>p.id===id);return p&&Number.isFinite(p.price)});count.textContent=bag.length;let sum=0;items.replaceChildren();if(!bag.length)items.textContent='Tu bolsa está esperando un poquito de magia.';for(const id of [...new Set(bag)]){const p=products.find(p=>p.id===id),n=bag.filter(x=>x===id).length;sum+=n*p.price;const row=document.createElement('div');row.className='cart-row';const text=document.createElement('span');text.textContent=`${p.name} × ${n} · S/ ${(p.price*n).toFixed(2)}`;const btn=document.createElement('button');btn.textContent='Quitar';btn.onclick=()=>{bag.splice(bag.indexOf(id),1);storage.write('mate-bag',bag);renderCart()};row.append(text,btn);items.append(row)}total.textContent=`Total referencial: S/ ${sum.toFixed(2)}`}
$('#cart-open')?.addEventListener('click',()=>window.open(instagramUrl,'_blank','noopener'));$('#cart-close')?.addEventListener('click',()=>$('#cart').close());$('#cart-clear')?.addEventListener('click',()=>{bag=[];storage.write('mate-bag',bag);renderCart()});
if($('#payment-email'))$('#payment-email').value=storage.read('mate-payment-request',{email:''}).email||'';
if($('#payment-form'))$('#payment-form').onsubmit=e=>{e.preventDefault();if(!bag.length){$('#payment-result').textContent='Añade al menos un producto con precio antes de solicitar tu link de pago.';return}const request={email:$('#payment-email').value.trim(),items:[...bag],date:new Date().toISOString()};const ok=storage.write('mate-payment-request',request);$('#payment-result').textContent=ok?'♡ Registramos tu correo para enviarte el link de pago cuando el sistema de cobro esté conectado.':'No se pudo guardar tu correo en este navegador.'};
function fillCommunityForm(prefix,data){for(const key of Object.keys(data||{})){const field=$(`#${prefix}-${key}`);if(field&&typeof data[key]==='string')field.value=data[key]}}
$('#mail-club-open')?.addEventListener('click',()=>{fillCommunityForm('mail',storage.read('mate-mail-club',{}));$('#mail-club-result').textContent='';$('#mail-club-dialog').showModal()});
$('#mail-club-close')?.addEventListener('click',()=>$('#mail-club-dialog').close());
if($('#mail-club-form'))$('#mail-club-form').onsubmit=e=>{e.preventDefault();const request={name:$('#mail-name').value.trim(),email:$('#mail-email').value.trim(),address:$('#mail-address').value.trim(),city:$('#mail-city').value.trim(),region:$('#mail-region').value.trim(),postal:$('#mail-postal').value.trim(),country:$('#mail-country').value.trim(),reference:$('#mail-reference').value.trim(),consent:true,date:new Date().toISOString()};const ok=storage.write('mate-mail-club',request);$('#mail-club-result').textContent=ok?'♡ Tu solicitud y dirección quedaron guardadas en este dispositivo. Aún no se han enviado a MAROHE.':'No se pudo guardar en este navegador. Intenta fuera del modo privado.'};
$('#youtube-link').href='https://www.youtube.com/@missmarohe';$('#youtube-link').hidden=false;$('#youtube-empty').textContent='El primer episodio está en preparación. Visita el canal para conocer las publicaciones disponibles.';
let installPrompt;
let appInstalled = (typeof matchMedia === 'function' && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
const installLabel = () => { const button=$('#hero-install'); if(button)button.textContent = appInstalled ? '✓ App instalada' : '↓ Descargar PWA'; };
function installHelp(message) {
  $('#install-help-heading').textContent = appInstalled ? 'Tu universo ya está contigo' : 'Lleva tu universo contigo';
  $('#install-help-message').textContent = message;
  if (!$('#install-help').open) $('#install-help').showModal();
}
async function requestPWAInstall() {
  if (appInstalled) { installHelp('Ya estás usando MAROHE como una app instalada. Puedes abrirla desde su icono.'); return; }
  if (!installPrompt) { installHelp('Puedes instalar MAROHE desde el menú de un navegador compatible. Si aún no aparece la opción, vuelve a cargar la página tras su primera visita.'); return; }
  const prompt = installPrompt; installPrompt = null; $('#install').hidden = true;
  try {
    await prompt.prompt();
    const choice = await prompt.userChoice;
    if (choice?.outcome === 'accepted') { if (!appInstalled && $('#hero-install')) $('#hero-install').textContent = 'Instalación solicitada ♡'; }
    else { installLabel(); installHelp('Cerraste la instalación. Cuando quieras, puedes volver a instalar desde el menú de tu navegador.'); }
  } catch { installLabel(); installHelp('Este navegador no pudo abrir la instalación automática. Puedes buscar la opción de instalar en su menú.'); }
}
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installPrompt = e; $('#install').hidden = false; installLabel(); });
addEventListener('appinstalled', () => { appInstalled = true; installPrompt = null; $('#install').hidden = true; installLabel(); });
$('#install').onclick = requestPWAInstall; if($('#hero-install'))$('#hero-install').onclick = requestPWAInstall;
$('#install-help-close').onclick = () => $('#install-help').close(); $('#install-help-ok').onclick = () => $('#install-help').close();
installLabel();
if('serviceWorker'in navigator&&/^https?:$/.test(location.protocol)){let refreshed=false;navigator.serviceWorker.addEventListener('controllerchange',()=>{if(refreshed||!navigator.serviceWorker.controller)return;refreshed=true;location.reload()});navigator.serviceWorker.register('./sw.js').then(r=>r.update()).catch(()=>{});}
if(document.modelContext?.registerTool){try{Promise.resolve(document.modelContext.registerTool({name:'read_game_progress',description:'Lee los mundos y recompensas del juego de este dispositivo.',inputSchema:{type:'object',properties:{},additionalProperties:false},annotations:{readOnlyHint:true},execute:()=>({world:worlds[current].name,state,sparks:collected,total,hearts,rewards:progress.won.map(i=>worlds[i].reward)})})).catch(()=>{})}catch{}}
const shopTitle=$('#shop-title');if(shopTitle){shopTitle.innerHTML='Creaciones de <em>LA TUKS.</em>';const shopCopy=shopTitle.nextElementSibling;if(shopCopy)shopCopy.textContent='Estas son todas las creaciones de La Tuks: libros, kits y pequeñas fiestas para leer, preparar y regalar.';const shopEyebrow=shopTitle.closest('.shop-catalog-heading')?.querySelector('.eyebrow');if(shopEyebrow)shopEyebrow.textContent='SHOP · MARCAS Y CREACIONES'}const amazonTextWalker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let amazonTextNode;while(amazonTextNode=amazonTextWalker.nextNode())amazonTextNode.nodeValue=amazonTextNode.nodeValue.replace(/AmazoniCare Club/gi,'AmazoniCare').replace(/AMAZONICARE CLUB/g,'AMAZONICARE');renderProducts();renderCart();renderWorlds();reset();updateBrandLabels();route();

function mountMusicShop(){const sidebar=$('.shop-sidebar'),listings=$('.shop-listings'),content=$('.shop-content');if(!sidebar||!listings||!content||$('[data-shop-detail="cancion-personalizada"]'))return;const musicLink='<a href="#tienda/musica" data-shop-category-link="musica">Música</a>',sidebarNote=$('.shop-sidebar p');if(sidebarNote)sidebarNote.insertAdjacentHTML('beforebegin',musicLink);else sidebar.insertAdjacentHTML('beforeend',musicLink);listings.insertAdjacentHTML('beforeend','<article class="shop-listing shop-listing-music" data-shop-listing="musica"><a href="#tienda/musica/cancion-personalizada" class="shop-product-image music-product-art" aria-label="Ver canción personalizada"><span aria-hidden="true">♫</span></a><div><span>MAROHE MUSIC · CANCIÓN PERSONALIZADA</span><h2>Tu historia en canción</h2><p>Un regalo original, escrito y producido exclusivamente para ti.</p><a href="#tienda/musica/cancion-personalizada" class="shop-view-product">Ver servicio</a></div></article>');content.insertAdjacentHTML('beforeend','<article class="shop-detail shop-music-detail" data-shop-detail="cancion-personalizada" hidden><a href="#tienda/musica" class="shop-back">← Música</a><div class="shop-detail-grid"><div class="music-detail-art" aria-hidden="true"><span>♫</span><small>MAROHE MUSIC</small></div><div><span>MAROHE MUSIC · CANCIÓN PERSONALIZADA</span><h1>Un regalo inolvidable, convertido en canción.</h1><p>Transformo tu historia en una canción completamente original y personalizada. Cada letra es única, escrita exclusivamente para ti: sin plantillas ni letras genéricas. Disponible en español e inglés.</p><h2>¿Cómo funciona?</h2><p>Cuéntame los detalles que te gustaría incluir y me encargo del resto: composición, letra, voces y producción musical. Es perfecto para aniversarios, bodas, cumpleaños, pedidas de mano, graduaciones, baby showers, homenajes y cualquier celebración especial. También puedo crear jingles para publicidad y canciones para cualquier otra ocasión.</p><h2>¿Qué recibirás?</h2><p>Un archivo de audio con acabado profesional, listo para regalar o guardar como recuerdo. Entrega rápida y revisiones incluidas.</p><p class="shop-production-note">Utilizo herramientas profesionales de inteligencia artificial para conseguir un sonido de alta calidad, con acabado de estudio.</p><a class="shop-instagram" href="https://www.instagram.com/marohemusic/" target="_blank" rel="noopener noreferrer">Comprar por Instagram @marohemusic</a></div></div></article>');route()}
mountMusicShop();
function mountTukiTuksImages(){const doypack='assets/store-tukituks-doypack.png',gift='assets/store-tukituks-gift-box.png',birthdayGift='assets/store-tukituks-gift-birthday.png',compactGift='assets/store-tukituks-gift-compact.png';const projectCover=$('.store-category-cover[href="#projects/bubble-tea"] img'),projectDetail=$('#store-tukituks img');if(projectCover){projectCover.src=doypack;projectCover.alt='Doypack TukiTuks Bubble Kit'}if(projectDetail){projectDetail.src=doypack;projectDetail.alt='Doypack TukiTuks Bubble Kit'}const listings=$$('[data-shop-listing="tukituks"] img');if(listings[0]){listings[0].src=doypack;listings[0].alt='Doypack TukiTuks Bubble Kit'}if(listings[1]){listings[1].src=gift;listings[1].alt='Caja TukiTuks Fiesta Bubble Tea'}const kitDetail=$('[data-shop-detail="boba-kit"] img'),giftDetail=$('[data-shop-detail="boba-regalo"] img');if(kitDetail){kitDetail.src=doypack;kitDetail.alt='Doypack TukiTuks Bubble Kit'}if(giftDetail){giftDetail.src=gift;giftDetail.alt='Caja TukiTuks Fiesta Bubble Tea';const detail=giftDetail.closest('[data-shop-detail]'),copy=detail?.querySelector('p');if(copy)copy.textContent='Bebidas boba y kits preparados bajo pedido, presentados en cajitas para regalar. Puedes personalizarlos con una tarjeta para cumpleaños, aniversarios y otras celebraciones.';if(detail&&!detail.querySelector('.shop-gift-gallery'))detail.insertAdjacentHTML('beforeend','<div class="shop-gift-gallery" aria-label="Opciones de caja TukiTuks"><img loading="lazy" src="'+birthdayGift+'" alt="Kit TukiTuks personalizado para cumpleaños"><img loading="lazy" src="'+compactGift+'" alt="Contenido compacto del kit Bubble Tea TukiTuks"></div>')}}
mountTukiTuksImages();

function applyLaTuksBranding(root=document.body){
  const rename=value=>typeof value==='string'?value.replace(/\bmarohe\b/gi,match=>match===match.toUpperCase()?'LA TUKS':'La Tuks'):value;
  const walk=node=>{if(node.nodeType===Node.TEXT_NODE){const next=rename(node.nodeValue);if(next!==node.nodeValue)node.nodeValue=next;return}if(node.nodeType!==Node.ELEMENT_NODE)return;['alt','aria-label','title','placeholder'].forEach(attribute=>{if(node.hasAttribute(attribute)){const next=rename(node.getAttribute(attribute));if(next!==node.getAttribute(attribute))node.setAttribute(attribute,next)}});node.childNodes.forEach(walk)};
  walk(root);
  document.title='La Tuks · Arte, creatividad y amor propio';
  document.querySelectorAll('.shop-music-detail .shop-instagram').forEach(link=>{link.href='https://www.instagram.com/la_tuks/';link.textContent='Comprar por Instagram @la_tuks'});
}
addEventListener('DOMContentLoaded',()=>applyLaTuksBranding());

function drawIdeaSpark(x,y){const radius=window.BunnyMobile?.isMobile()?13:11;ctx.save();ctx.fillStyle='#4d244f';ctx.beginPath();ctx.arc(x,y,radius+2,0,Math.PI*2);ctx.fill();ctx.fillStyle='#ffcb38';ctx.strokeStyle='#fff5d6';ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(x,y-radius);ctx.lineTo(x+radius*.38,y-radius*.38);ctx.lineTo(x+radius,y);ctx.lineTo(x+radius*.38,y+radius*.38);ctx.lineTo(x,y+radius);ctx.lineTo(x-radius*.38,y+radius*.38);ctx.lineTo(x-radius,y);ctx.lineTo(x-radius*.38,y-radius*.38);ctx.closePath();ctx.fill();ctx.stroke();ctx.fillStyle='#fff';ctx.fillRect(x-2,y-3,4,4);ctx.restore()}
function drawIdeaTree(x,y){ctx.save();ctx.fillStyle='#93efd137';ctx.beginPath();ctx.arc(x,y,50,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#2e907455';ctx.lineWidth=1;ctx.beginPath();ctx.arc(x,y,50,0,Math.PI*2);ctx.stroke();ctx.fillStyle='#916447';ctx.fillRect(x-3,y,6,13);for(const[dx,dy,r]of[[-7,-4,9],[7,-4,9],[0,-11,10]]){ctx.fillStyle=dx<0?'#51ad8b':'#79d2a7';ctx.beginPath();ctx.arc(x+dx,y+dy,r,0,Math.PI*2);ctx.fill()}ctx.fillStyle='#b0f3bd';ctx.beginPath();ctx.arc(x-4,y-14,3,0,Math.PI*2);ctx.fill();ctx.restore()}
function drawCreativeFire(x,y){ctx.save();ctx.shadowColor='#ffb55b';ctx.shadowBlur=15;ctx.fillStyle='#f89560';ctx.beginPath();ctx.moveTo(x,y-17);ctx.bezierCurveTo(x+3,y-5,x+14,y-1,x+12,y+8);ctx.bezierCurveTo(x+9,y+18,x-10,y+18,x-12,y+7);ctx.bezierCurveTo(x-14,y+1,x-5,y-7,x,y-17);ctx.fill();ctx.fillStyle='#fff1a6';ctx.beginPath();ctx.moveTo(x,y-2);ctx.bezierCurveTo(x+11,y+8,x+5,y+14,x,y+14);ctx.bezierCurveTo(x-9,y+13,x-8,y+7,x,y-2);ctx.fill();ctx.restore()}

addEventListener('resize',draw);
