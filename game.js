(() => {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const $ = id => document.getElementById(id);

  let W = 0, H = 0, dpr = 1, running = false, paused = false, over = false;
  let last = 0, speed = 0, distance = 0, score = 0, nitro = 100;
  let playerX = 0, roadOffset = 0, shake = 0;
  let enemies = [], sparks = [];
  const keys = {};

  function resize() {
    dpr = Math.min(devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr,0,0,dpr,0,0);
  }
  addEventListener('resize', resize); resize();

  function reset() {
    speed = 0; distance = 0; score = 0; nitro = 100; playerX = 0;
    roadOffset = 0; shake = 0; enemies = []; sparks = [];
    for (let i=0;i<5;i++) spawnEnemy(-0.18 + i*0.24);
  }

  function spawnEnemy(initial=0) {
    const lane = [-.68, 0, .68][Math.floor(Math.random()*3)];
    enemies.push({ lane, y: initial || 1.05, speed: 0.05+Math.random()*0.09, color:['#ef3d49','#f3a93b','#6e66ff','#dfe4e8'][Math.floor(Math.random()*4)], passed:false });
  }

  function roadGeometry(y) {
    const horizon = H * .24;
    const t = Math.max(0, Math.min(1, (y-horizon)/(H-horizon)));
    const roadTop = W*.28 + (W*.06)*t;
    const roadBottom = W*.82;
    const center = W*.5;
    const half = roadTop*(1-t) + roadBottom*.5*t;
    return { center, half, t };
  }

  function laneX(lane, y) {
    const g = roadGeometry(y); return g.center + lane*g.half*.66;
  }

  function poly(points, fill, stroke) {
    ctx.beginPath(); ctx.moveTo(points[0][0],points[0][1]);
    for(let i=1;i<points.length;i++) ctx.lineTo(points[i][0],points[i][1]);
    ctx.closePath(); if(fill){ctx.fillStyle=fill;ctx.fill()} if(stroke){ctx.strokeStyle=stroke;ctx.stroke()} 
  }

  function drawBackground() {
    const horizon = H*.24;
    const sky = ctx.createLinearGradient(0,0,0,horizon+80);
    sky.addColorStop(0,'#10151d'); sky.addColorStop(.55,'#30333a'); sky.addColorStop(1,'#8b694e');
    ctx.fillStyle=sky; ctx.fillRect(0,0,W,H);
    // distant moon
    ctx.globalAlpha=.75; ctx.fillStyle='#cbd1c8'; ctx.beginPath(); ctx.arc(W*.72,horizon*.42,Math.min(W,H)*.045,0,Math.PI*2); ctx.fill(); ctx.globalAlpha=1;
    // mountains
    ctx.fillStyle='#20262c'; ctx.beginPath(); ctx.moveTo(0,horizon*.75);
    for(let x=0;x<=W;x+=W/12){const py=horizon*(.55+(Math.sin(x*.013)*.12));ctx.lineTo(x,py)}
    ctx.lineTo(W,horizon);ctx.lineTo(0,horizon);ctx.fill();
    ctx.fillStyle='#151a20'; ctx.beginPath();ctx.moveTo(0,horizon*.88);for(let x=0;x<=W;x+=W/10){ctx.lineTo(x,horizon*(.68+Math.abs(Math.sin(x*.021))*0.17))}ctx.lineTo(W,horizon);ctx.lineTo(0,horizon);ctx.fill();

    // road shoulders and asphalt
    const top=roadGeometry(horizon);
    poly([[top.center-top.half,horizon],[top.center+top.half,horizon],[W*.5+W*.82*.5,H],[W*.5-W*.82*.5,H]], '#24292c');
    // edge rumble strips
    const strips=[]; for(let i=0;i<18;i++){
      let y1=((i*54-roadOffset*2)% (H*.9)+H*.9)% (H*.9)+horizon;
      let y2=y1+34; if(y2>H) y2=H;
      let g1=roadGeometry(y1),g2=roadGeometry(y2);
      poly([[g1.center-g1.half*.99,y1],[g1.center-g1.half*.91,y1],[g2.center-g2.half*.91,y2],[g2.center-g2.half*.99,y2]], i%2?'#d9dce0':'#b52d32');
      poly([[g1.center+g1.half*.91,y1],[g1.center+g1.half*.99,y1],[g2.center+g2.half*.99,y2],[g2.center+g2.half*.91,y2]], i%2?'#d9dce0':'#b52d32');
    }
    // lane separators
    ctx.lineWidth=2;
    for(let lane=-.333; lane<=.333; lane+=.666){
      for(let i=0;i<16;i++){
        let y1=((i*70-roadOffset*2.6)% (H*.95)+H*.95)% (H*.95)+horizon;
        let y2=Math.min(H,y1+(24+roadGeometry(y1).t*32));
        let a=roadGeometry(y1),b=roadGeometry(y2);
        poly([[a.center+a.half*lane*.66,y1],[b.center+b.half*lane*.66,y2],[b.center+b.half*(lane+.012)*.66,y2],[a.center+a.half*(lane+.012)*.66,y1]], '#ecebea');
      }
    }

    // roadside speed lights / trees
    for(let i=0;i<9;i++){
      let y=((i*110-roadOffset*1.7)% (H*.9)+H*.9)% (H*.9)+horizon;
      if(y<H){let g=roadGeometry(y); drawLight(g.center-g.half*1.28,y);drawLight(g.center+g.half*1.28,y)}
    }
  }

  function drawLight(x,y){
    const s=.45+roadGeometry(y).t*.75;
    ctx.strokeStyle='#7b8a86';ctx.lineWidth=Math.max(1,s*3);ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x,y-38*s);ctx.stroke();
    ctx.fillStyle='#ffdda0';ctx.shadowColor='#ffd184';ctx.shadowBlur=10*s;ctx.beginPath();ctx.arc(x,y-40*s,3*s,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;
  }

  function drawCar(x,y,w,h,color,player=false) {
    ctx.save(); ctx.translate(x,y);
    if(player && shake>0) ctx.translate((Math.random-.5)*shake,(Math.random-.5)*shake);
    ctx.shadowColor='rgba(0,0,0,.55)';ctx.shadowBlur=12;ctx.shadowOffsetY=8;
    ctx.fillStyle='#090b0d';ctx.fillRect(-w*.58,-h*.30,w*.16,h*.52);ctx.fillRect(w*.42,-h*.30,w*.16,h*.52);
    ctx.shadowBlur=0;
    ctx.fillStyle=color; roundRect(-w*.5,-h*.5,w,h,.12*w);ctx.fill();
    ctx.fillStyle='#151c22'; roundRect(-w*.36,-h*.32,w*.72,h*.34,.08*w);ctx.fill();
    ctx.fillStyle='#95a7ab';ctx.globalAlpha=.7;ctx.fillRect(-w*.29,-h*.27,w*.58,h*.08);ctx.globalAlpha=1;
    ctx.fillStyle='#e9edf0';ctx.fillRect(-w*.38,h*.31,w*.23,h*.07);ctx.fillRect(w*.15,h*.31,w*.23,h*.07);
    ctx.fillStyle='#ff3131';ctx.fillRect(-w*.38,h*.41,w*.20,h*.055);ctx.fillRect(w*.18,h*.41,w*.20,h*.055);
    ctx.fillStyle='#e6e9e8';ctx.fillRect(-w*.08,-h*.52,w*.16,h*.10);
    if(player){ctx.fillStyle='#baff29';ctx.fillRect(-w*.08,h*.47,w*.16,h*.10)}
    ctx.restore();
  }

  function roundRect(x,y,w,h,r){ctx.beginPath();ctx.roundRect(x,y,w,h,r)}

  function update(dt) {
    if(!running||paused||over) return;
    const accel = keys.ArrowUp||keys.w ? 1 : 0;
    const brake = keys.ArrowDown||keys.s ? 1 : 0;
    const boosting = keys.Shift || keys[' '] || keys.nitro;
    if(accel) speed += 55*dt; else speed -= 18*dt;
    if(brake) speed -= 95*dt;
    if(boosting && nitro>1 && speed>80) {speed += 75*dt;nitro-=28*dt}else nitro=Math.min(100,nitro+7*dt);
    speed=Math.max(0,Math.min(260,speed));
    const steer=(keys.ArrowLeft||keys.a||keys.left?-1:0)+(keys.ArrowRight||keys.d||keys.right?1:0);
    playerX += steer*dt*(.72+.0008*speed);
    if(playerX>1||playerX<-1) {playerX=Math.max(-1,Math.min(1,playerX));speed*=.992}
    roadOffset += speed*dt*.75;
    distance += speed*dt/3600;
    score += speed*dt*.38;
    shake=Math.max(0,shake-dt*20);

    enemies.forEach(e=>{
      e.y += dt*(.11 + speed/2800 - e.speed*.12);
      if(e.y>1.12&&!e.passed){e.passed=true;score+=100}
      if(e.y>1.25){e.y=-.08-Math.random*.35;e.passed=false;e.lane=[-.68,0,.68][Math.floor(Math.random()*3)]}
    });
    // collision against onscreen cars
    const py=H*.78, px=laneX(playerX,py);
    enemies.forEach(e=>{
      if(e.y>.48&&e.y<1.08){const ex=laneX(e.lane,H*(.24+(e.y*(H*.76)/H))); // approximation
        const ey=horizonY(e.y); const pw=26, eh=23;
        if(Math.abs(px-ex)<pw+eh*.8 && Math.abs(py-ey)<70){crash()}
      }
    });
    $('distance').textContent=distance.toFixed(2);$('speed').textContent=Math.round(speed);$('score').textContent=Math.floor(score).toString().padStart(5,'0');$('nitroFill').style.width=nitro+'%';
  }

  const horizon=()=>H*.24;
  function horizonY(p){return horizon()+p*(H-horizon())}

  function crash(){
    if(over)return;over=true;running=false;shake=18;
    setTimeout(()=>{
      $('finalDistance').textContent=distance.toFixed(2)+' KM';$('finalScore').textContent=Math.floor(score).toString().padStart(5,'0');$('gameOverScreen').classList.add('visible');
    },280);
  }

  function draw() {
    ctx.save();
    if(shake>0) ctx.translate((Math.random-.5)*shake,(Math.random-.5)*shake);
    drawBackground();

    // cars sorted by depth
    const sorted=[...enemies].sort((a,b)=>a.y-b.y);
    sorted.forEach(e=>{
      if(e.y>.1&&e.y<1.12){const y=horizonY(e.y);const t=roadGeometry(y).t;const x=laneX(e.lane,y);const s=.45+t*.9;drawCar(x,y,48*s,78*s,e.color)}
    });
    const py=H*.78,px=laneX(playerX,py);drawCar(px,py,58,94,'#baff29',true);
    ctx.restore();
  }

  function loop(t){const dt=Math.min(.033,(t-last)/1000||0);last=t;update(dt);draw();requestAnimationFrame(loop)}

  function start(){reset();over=false;paused=false;running=true;$('startScreen').classList.remove('visible');$('pauseScreen').classList.remove('visible');$('gameOverScreen').classList.remove('visible')}
  function togglePause(){if(!running||over)return;paused=!paused;$('pauseScreen').classList.toggle('visible',paused)}

  addEventListener('keydown',e=>{keys[e.key]=true;if(e.key===' '||e.key==='Shift')e.preventKeyDefault?.();if(e.key==='Escape'||e.key==='p')togglePause();if(!running&&!over&&e.key==='Enter')start()});
  addEventListener('keyup',e=>{keys[e.key]=false});
  $('startBtn').onclick=start;$('restartBtn').onclick=start;$('pauseBtn').onclick=togglePause;$('resumeBtn').onclick=togglePause;

  function bind(id,name){const el=$(id);const on=e=>{e.preventDefault();keys[name]=true};const off=e=>{e.preventDefault();keys[name]=false};el.addEventListener('pointerdown',on);el.addEventListener('pointerup',off);el.addEventListener('pointercancel',off);el.addEventListener('pointerleave',off)}
  bind('leftBtn','left');bind('rightBtn','right');bind('brakeBtn','ArrowDown');bind('nitroBtn','nitro');

  reset();requestAnimationFrame(loop);
})();
