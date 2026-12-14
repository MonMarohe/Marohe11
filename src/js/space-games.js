'use strict';
(() => {
  let frame=0;
  let keys=new Set();
  let active=null;
  let dialog;
  let canvas;
  let title;
  let description;
  let status;
  let startButton;

  const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
  const random=(min,max)=>min+Math.random()*(max-min);

  function setup(){
    if(dialog)return;
    dialog=document.createElement('dialog');
    dialog.className='mini-game-dialog';
    dialog.innerHTML=`<div class="mini-game-shell"><header><div><span class="eyebrow">LA TUKS · VIDEOJUEGOS</span><h2 id="mini-game-title"></h2></div><button type="button" class="mini-game-close" aria-label="Cerrar videojuego">×</button></header><p id="mini-game-description"></p><canvas class="mini-game-canvas" width="900" height="520" aria-label="Área de juego"></canvas><div class="mini-game-bottom"><p id="mini-game-status" aria-live="polite"></p><button type="button" class="mini-game-restart">Jugar de nuevo ↻</button></div><p class="mini-game-help">Usa las flechas o WASD. En celular, toca a la izquierda o derecha del juego.</p></div>`;
    document.body.append(dialog);
    canvas=dialog.querySelector('canvas');
    title=dialog.querySelector('#mini-game-title');
    description=dialog.querySelector('#mini-game-description');
    status=dialog.querySelector('#mini-game-status');
    startButton=dialog.querySelector('.mini-game-restart');
    dialog.querySelector('.mini-game-close').onclick=()=>dialog.close();
    dialog.addEventListener('close',stop);
    startButton.onclick=()=>start(active?.kind);
    canvas.addEventListener('pointerdown',event=>{
      const bounds=canvas.getBoundingClientRect();
      const isLeft=event.clientX-bounds.left<bounds.width/2;
      keys.add(isLeft?'ArrowLeft':'ArrowRight');
      setTimeout(()=>{keys.delete('ArrowLeft');keys.delete('ArrowRight');},180);
    });
  }

  function stop(){
    cancelAnimationFrame(frame);
    frame=0;
    keys.clear();
  }
  addEventListener('keydown',event=>{
    if(!dialog?.open)return;
    if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown',' ','a','d','w','s','A','D','W','S'].includes(event.key)){
      event.preventDefault();keys.add(event.key);
    }
  });
  addEventListener('keyup',event=>keys.delete(event.key));

  function context(){
    const ctx=canvas.getContext('2d');
    const scale=Math.min(canvas.clientWidth/canvas.width||1,canvas.clientHeight/canvas.height||1);
    ctx.setTransform(1,0,0,1,0,0);
    ctx.clearRect(0,0,canvas.width,canvas.height);
    return {ctx,scale};
  }
  function roundRect(ctx,x,y,w,h,r){ctx.beginPath();ctx.roundRect(x,y,w,h,r);}
  function text(ctx,text,x,y,size,color='#fff'){ctx.fillStyle=color;ctx.font=`800 ${size}px Arial`;ctx.textAlign='center';ctx.fillText(text,x,y);}

  function drawPinkExplorer(ctx,p){
    ctx.save();ctx.translate(p.x,p.y);
    ctx.fillStyle='#fde9ee';ctx.beginPath();ctx.arc(0,-20,14,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#ff5fa8';ctx.beginPath();ctx.arc(-3,-25,17,Math.PI*.85,Math.PI*2.05);ctx.fill();
    ctx.fillStyle='#d7c6ff';roundRect(ctx,-14,-5,28,37,10);ctx.fill();
    ctx.fillStyle='#fff';roundRect(ctx,-18,27,13,10,4);ctx.fill();roundRect(ctx,5,27,13,10,4);ctx.fill();
    ctx.fillStyle='#38204e';ctx.fillRect(-7,-22,4,4);ctx.fillRect(5,-22,4,4);ctx.restore();
  }
  function drawRobot(ctx,robot){
    ctx.save();ctx.translate(robot.x,robot.y);ctx.fillStyle='#b4e4eb';roundRect(ctx,-18,-16,36,33,8);ctx.fill();
    ctx.fillStyle='#1e3152';roundRect(ctx,-12,-9,24,12,4);ctx.fill();ctx.fillStyle='#ff77b8';ctx.fillRect(-7,-5,4,4);ctx.fillRect(4,-5,4,4);
    ctx.strokeStyle='#b4e4eb';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(0,-16);ctx.lineTo(0,-27);ctx.stroke();ctx.fillStyle='#ffdd70';ctx.beginPath();ctx.arc(0,-29,4,0,Math.PI*2);ctx.fill();ctx.restore();
  }
  function startSpace(){
    const state={kind:'space',player:{x:450,y:440},robots:[],shots:[],time:0,last:performance.now(),over:false};
    active=state;
    title.textContent='Misión Rosa';description.textContent='Esquiva robots y sus láseres. Sobrevive todo lo que puedas.';
    const tick=now=>{
      if(active!==state||!dialog.open)return;
      const dt=Math.min(.04,(now-state.last)/1000);state.last=now;state.time+=dt;
      const left=keys.has('ArrowLeft')||keys.has('a')||keys.has('A');const right=keys.has('ArrowRight')||keys.has('d')||keys.has('D');
      state.player.x=clamp(state.player.x+(right-left)*360*dt,28,872);
      if(Math.random()<dt*.7)state.robots.push({x:random(36,864),y:-25,fire:random(.8,1.8)});
      state.robots.forEach(robot=>{robot.y+=60*dt;robot.fire-=dt;if(robot.fire<0){state.shots.push({x:robot.x,y:robot.y+17});robot.fire=random(.9,1.7);}});
      state.shots.forEach(shot=>shot.y+=250*dt);state.robots=state.robots.filter(robot=>robot.y<560);state.shots=state.shots.filter(shot=>shot.y<560);
      if(state.shots.some(shot=>Math.abs(shot.x-state.player.x)<19&&Math.abs(shot.y-state.player.y)<28)){state.over=true;}
      const {ctx}=context();
      const bg=ctx.createLinearGradient(0,0,900,520);bg.addColorStop(0,'#100d36');bg.addColorStop(1,'#40265f');ctx.fillStyle=bg;ctx.fillRect(0,0,900,520);
      for(let i=0;i<38;i++){const x=(i*197)%900,y=(i*83)%500;ctx.fillStyle=i%4?'#fff':'#ff94ce';ctx.globalAlpha=.35+(i%3)*.2;ctx.fillRect(x,y,2,2);}ctx.globalAlpha=1;
      ctx.fillStyle='#37356f';ctx.beginPath();ctx.arc(790,92,68,0,Math.PI*2);ctx.fill();ctx.fillStyle='#535394';ctx.beginPath();ctx.arc(812,72,18,0,Math.PI*2);ctx.fill();
      state.robots.forEach(robot=>drawRobot(ctx,robot));ctx.fillStyle='#ffdf50';state.shots.forEach(shot=>{roundRect(ctx,shot.x-3,shot.y-12,6,24,3);ctx.fill();});drawPinkExplorer(ctx,state.player);
      text(ctx,`TIEMPO ${Math.floor(state.time)} s`,100,42,18,'#ffc7e6');
      status.textContent=state.over?`¡Un robot te encontró! Duraste ${Math.floor(state.time)} segundos.`:'Esquiva los láseres amarillos.';
      if(state.over){text(ctx,'MISIÓN PAUSADA',450,245,38,'#fff');return;}
      frame=requestAnimationFrame(tick);
    };frame=requestAnimationFrame(tick);
  }
  function drawCow(ctx,cow){
    ctx.save();ctx.translate(cow.x,cow.y);ctx.scale(cow.dir,1);ctx.fillStyle='#fff8ef';roundRect(ctx,-21,-12,42,24,10);ctx.fill();ctx.fillStyle='#382941';ctx.beginPath();ctx.arc(16,-8,9,0,Math.PI*2);ctx.fill();ctx.fillStyle='#f7a4bc';ctx.beginPath();ctx.arc(22,-4,4,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#382941';ctx.lineWidth=3;[-12,9].forEach(x=>{ctx.beginPath();ctx.moveTo(x,10);ctx.lineTo(x,20);ctx.stroke();});ctx.restore();}
  function startCows(){
    const cows=Array.from({length:5},(_,i)=>({x:130+i*155,y:390+(i%2)*55,dir:i%2?1:-1,speed:random(45,80),cool:random(0,1)}));
    const state={kind:'cows',ufo:{x:450},cows,score:0,last:performance.now(),over:false};active=state;
    title.textContent='Muuu Invasión';description.textContent='Mueve el alien y mantén Espacio para activar el rayo. Las vacas son rápidas.';
    const tick=now=>{
      if(active!==state||!dialog.open)return;
      const dt=Math.min(.04,(now-state.last)/1000);state.last=now;
      const left=keys.has('ArrowLeft')||keys.has('a')||keys.has('A');const right=keys.has('ArrowRight')||keys.has('d')||keys.has('D');state.ufo.x=clamp(state.ufo.x+(right-left)*330*dt,48,852);
      const beam=keys.has(' ')||keys.has('ArrowDown')||keys.has('s')||keys.has('S');
      state.cows.forEach(cow=>{const near=Math.abs(cow.x-state.ufo.x)<145;if(near&&beam){cow.dir=cow.x<state.ufo.x?-1:1;cow.speed=180;}cow.x+=cow.dir*cow.speed*dt;cow.cool-=dt;if(cow.x<20||cow.x>880){cow.dir*=-1;cow.x=clamp(cow.x,20,880);}if(beam&&Math.abs(cow.x-state.ufo.x)<32&&cow.cool<=0){cow.cool=1;state.score++;cow.x=random(50,850);cow.y=random(355,470);}});
      const {ctx}=context();const bg=ctx.createLinearGradient(0,0,0,520);bg.addColorStop(0,'#121133');bg.addColorStop(.7,'#37205f');bg.addColorStop(.7,'#5e508a');bg.addColorStop(1,'#8c7cb5');ctx.fillStyle=bg;ctx.fillRect(0,0,900,520);
      for(let i=0;i<28;i++){ctx.fillStyle=i%3?'#fff':'#93ffe7';ctx.fillRect((i*137)%880,30+(i*67)%280,3,3);}
      if(beam){ctx.fillStyle='#71d8ff44';ctx.beginPath();ctx.moveTo(state.ufo.x-38,116);ctx.lineTo(state.ufo.x+38,116);ctx.lineTo(state.ufo.x+140,520);ctx.lineTo(state.ufo.x-140,520);ctx.closePath();ctx.fill();}
      state.cows.forEach(cow=>drawCow(ctx,cow));ctx.save();ctx.translate(state.ufo.x,88);ctx.fillStyle='#a8ff5c';ctx.beginPath();ctx.ellipse(0,5,54,20,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#d2f0ff';ctx.beginPath();ctx.ellipse(0,-7,25,20,0,Math.PI,0);ctx.fill();ctx.fillStyle='#222244';ctx.beginPath();ctx.arc(-9,-8,4,0,Math.PI*2);ctx.arc(9,-8,4,0,Math.PI*2);ctx.fill();ctx.restore();
      text(ctx,`VACAS RESCATADAS: ${state.score}`,165,43,18,'#f3ccff');status.textContent=beam?'¡Rayo activado! Las vacas intentan escapar.':'Busca una vaca y mantén Espacio para abducirla.';
      frame=requestAnimationFrame(tick);
    };frame=requestAnimationFrame(tick);
  }
  function start(kind){stop();if(kind==='cow-abduction')startCows();else startSpace();}
  window.LaTuksMiniGames={open(kind){setup();dialog.showModal();start(kind);}};
})();
