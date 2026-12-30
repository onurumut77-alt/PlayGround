const canvas=document.getElementById('game'),ctx=canvas.getContext('2d');
let W=0,H=0,DPR=1,game='menu',score=0,shots=0,streak=0,goalAnim=0,missAnim=0;
let ball={x:0,y:0,r:14,vx:0,vy:0,phase:'ready',spin:0},keeper={x:0,y:0,vx:0,dir:1},aim={x:0,y:0,active:false};
let particles=[];
function resize(){DPR=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;canvas.width=W*DPR;canvas.height=H*DPR;canvas.style.width=W+'px';canvas.style.height=H+'px';ctx.setTransform(DPR,0,0,DPR,0,0);resetPositions()} 
function resetPositions(){ball.x=W*.5;ball.y=H*.78;ball.r=Math.max(11,Math.min(19,W*.038));ball.phase='ready';ball.vx=ball.vy=0;keeper.x=W*.5;keeper.y=H*.35}
addEventListener('resize',resize);resize();
function roundedRect(x,y,w,h,r){ctx.beginPath();ctx.roundRect(x,y,w,h,r)}
function drawStadium(){
  let sky=ctx.createLinearGradient(0,0,0,H);sky.addColorStop(0,'#57b8ff');sky.addColorStop(.48,'#8bd0f2');sky.addColorStop(.49,'#78b7d8');sky.addColorStop(1,'#4a9d35');ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
  ctx.fillStyle='#f1f5ec';ctx.beginPath();ctx.moveTo(0,H*.50);ctx.lineTo(W,H*.43);ctx.lineTo(W,H*.57);ctx.lineTo(0,H*.64);ctx.closePath();ctx.fill();
  ctx.fillStyle='#243d69';ctx.beginPath();ctx.moveTo(0,H*.50);ctx.lineTo(W,H*.43);ctx.lineTo(W,H*.46);ctx.lineTo(0,H*.53);ctx.fill();
  for(let i=0;i<18;i++){ctx.fillStyle=i%3?'#e6eef1':'#6a85ad';ctx.fillRect(i*W/18,H*.49,W/18,2)}
  let field=ctx.createLinearGradient(0,H*.57,0,H);field.addColorStop(0,'#55ad3d');field.addColorStop(1,'#247a32');ctx.fillStyle=field;ctx.fillRect(0,H*.57,W,H*.43);
  ctx.strokeStyle='rgba(255,255,255,.5)';ctx.lineWidth=2;for(let y=H*.62;y<H;y+=32){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y+H*.08);ctx.stroke()}
}
function drawGoal(){let gw=Math.min(W*.72,520),gh=Math.min(H*.30,210),gx=W/2-gw/2,gy=H*.29;
  ctx.save();ctx.strokeStyle='#fff';ctx.lineWidth=8;ctx.strokeRect(gx,gy,gw,gh);ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(gx,gy+gh*.35);ctx.lineTo(gx+gw,gy+gh*.35);ctx.moveTo(gx+gw*.5,gy);ctx.lineTo(gx+gw*.5,gy+gh);ctx.stroke();
  ctx.globalAlpha=.38;ctx.strokeStyle='#dbefff';ctx.lineWidth=1;for(let x=gx;x<=gx+gw;x+=gw/10){ctx.beginPath();ctx.moveTo(x,gy);ctx.lineTo(x,gy+gh);ctx.stroke()}for(let y=gy;y<=gy+gh;y+=gh/7){ctx.beginPath();ctx.moveTo(gx,y);ctx.lineTo(gx+gw,y);ctx.stroke()}ctx.restore();
  ctx.fillStyle='#e9f2f5';ctx.fillRect(gx-8,gy+gh-4,gw+16,10);ctx.fillStyle='#b9c6cc';ctx.fillRect(gx-8,gy+gh+6,gw+16,5);
}
function drawKeeper(){let s=Math.max(.7,Math.min(1.15,W/420));ctx.save();ctx.translate(keeper.x,keeper.y);ctx.scale(s,s);ctx.fillStyle='rgba(0,0,0,.18)';ctx.beginPath();ctx.ellipse(0,76,42,10,0,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#f5c94b';ctx.beginPath();ctx.arc(0,-10,20,0,Math.PI*2);ctx.fill();ctx.fillStyle='#8f4e28';ctx.beginPath();ctx.arc(0,-12,14,Math.PI,0);ctx.fill();ctx.fillStyle='#38a6de';ctx.fillRect(-23,8,46,58);ctx.fillStyle='#102b58';ctx.fillRect(-24,56,20,25);ctx.fillRect(4,56,20,25);ctx.fillStyle='#ffb52e';ctx.fillRect(-31,10,10,38);ctx.fillRect(21,10,10,38);ctx.restore()}
function drawBall(){ctx.save();ctx.translate(ball.x,ball.y);ctx.rotate(ball.spin);ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(0,0,ball.r,0,Math.PI*2);ctx.fill();ctx.clip();ctx.fillStyle='#17233b';for(let i=0;i<5;i++){let a=i*Math.PI*2/5+ball.spin*.15;ctx.beginPath();ctx.moveTo(0,0);ctx.arc(Math.cos(a)*ball.r*.45,Math.sin(a)*ball.r*.45,ball.r*.22,0,Math.PI*2);ctx.fill()}ctx.restore();ctx.fillStyle='rgba(0,0,0,.18)';ctx.beginPath();ctx.ellipse(ball.x,Math.min(H*.89,ball.y+ball.r*1.7),ball.r*1.15,ball.r*.35,0,0,Math.PI*2);ctx.fill()}
function update(){if(game==='playing'&&ball.phase==='shot'){ball.x+=ball.vx;ball.y+=ball.vy;ball.vy+=0.16;ball.vx*=.998;ball.spin+=ball.vx*.04;
  let gw=Math.min(W*.72,520),gh=Math.min(H*.30,210),gx=W/2-gw/2,gy=H*.29;
  if(ball.y<=gy+gh&&ball.y>gy){if(ball.x>keeper.x-45*s(ball.r)&&ball.x<keeper.x+45*s(ball.r)&&ball.y>keeper.y-35*s(ball.r)){registerMiss();}}
  if(ball.y<gy+8){registerMiss(false)}
  if(ball.y<gy&&ball.x>gx&&ball.x<gx+gw){registerGoal()}else if(ball.y<gy||ball.x<-ball.r||ball.x>W+ball.r||ball.y>H+ball.r)registerMiss(); }
  keeper.x+=keeper.vx;if(keeper.x< W*.28||keeper.x>W*.72){keeper.dir*=-1;keeper.vx*=-.8}keeper.vx+=(keeper.dir*(0.15+Math.min(score*.03,.18))-keeper.vx)*.06;
  particles.forEach(p=>{p.x+=p.vx;p.y+=p.vy;p.vy+=.15;p.life--});particles=particles.filter(p=>p.life>0);goalAnim=Math.max(0,goalAnim-1);missAnim=Math.max(0,missAnim-1)}
function s(r){return Math.max(.7,Math.min(1.15,W/420))}
function registerGoal(){if(ball.phase!=='shot')return;ball.phase='done';score++;streak++;shots++;goalAnim=40;for(let i=0;i<24;i++)particles.push({x:ball.x,y:ball.y,vx:(Math.random-.5)*8,vy:-Math.random*8-2,life:60,color:i%2?'#ffdc38':'#fff'});updateHUD();setTimeout(nextShot,1000)}
function registerMiss(save=true){if(ball.phase!=='shot')return;ball.phase='done';streak=0;shots++;missAnim=30;updateHUD();setTimeout(nextShot,800)}
function nextShot(){if(shots>=10){finish();return}resetPositions();let streakEl=document.getElementById('streak');streakEl.classList.toggle('hidden',streak<2);streakEl.querySelector('b').textContent=streak}
function updateHUD(){document.getElementById('score').textContent=score;document.getElementById('shots').textContent=shots;let streakEl=document.getElementById('streak');streakEl.classList.toggle('hidden',streak<2);streakEl.querySelector('b').textContent=streak}
function finish(){game='result';document.getElementById('hud').classList.remove('active');document.getElementById('hint').style.opacity=0;document.getElementById('result').classList.add('active');document.getElementById('finalScore').textContent=score;document.getElementById('resultTitle').textContent=score>=8?'Mükemmel!':score>=5?'Harika!':'Tekrar dene!'}
function draw(){drawStadium();drawGoal();drawKeeper();if(ball.phase==='done'&&goalAnim>0){ctx.fillStyle='#ffdc38';ctx.font='900 '+Math.min(58,W*.13)+'px Arial';ctx.textAlign='center';ctx.fillText('GOL!',W/2,H*.22)}particles.forEach(p=>{ctx.globalAlpha=Math.max(0,p.life/60);ctx.fillStyle=p.color;ctx.fillRect(p.x,p.y,5,5)});ctx.globalAlpha=1;if(ball.phase==='ready'||ball.phase==='shot')drawBall();if(aim.active&&ball.phase==='ready'){ctx.strokeStyle='rgba(255,255,255,.85)';ctx.lineWidth=3;ctx.setLineDash([8,8]);ctx.beginPath();ctx.moveTo(ball.x,ball.y);ctx.lineTo(aim.x,aim.y);ctx.stroke();ctx.setLineDash([])}update();requestAnimationFrame(draw)}
function pointerPos(e){let p=e.touches?e.touches[0]:e;return{x:p.clientX,y:p.clientY}}
canvas.addEventListener('pointerdown',e=>{if(game!=='playing'||ball.phase!=='ready')return;aim.active=true;let p=pointerPos(e);aim.x=p.x;aim.y=p.y});canvas.addEventListener('pointermove',e=>{if(!aim.active)return;let p=pointerPos(e);aim.x=p.x;aim.y=p.y});canvas.addEventListener('pointerup',e=>{if(!aim.active)return;let p=pointerPos(e);let dx=p.x-ball.x,dy=p.y-ball.y;if(dy>30)return;let power=Math.min(24,Math.hypot(dx,dy)/15);let angle=Math.atan2(dy,dx);ball.vx=Math.cos(angle)*power*.8;ball.vy=Math.max(-16,Math.sin(angle)*power);if(ball.vy>-3)ball.vy=-8;ball.phase='shot';aim.active=false;document.getElementById('hint').style.opacity=0});
for(let id of ['playBtn','againBtn'])document.getElementById(id).addEventListener('click',start);
document.getElementById('pauseBtn').addEventListener('click',()=>{game='paused';document.getElementById('pauseMenu').classList.add('active')});document.getElementById('resumeBtn').addEventListener('click',()=>{game='playing';document.getElementById('pauseMenu').classList.remove('active')});document.getElementById('restartBtn').addEventListener('click',start);
function start(){score=0;shots=0;streak=0;particles=[];goalAnim=0;missAnim=0;game='playing';resetPositions();updateHUD();document.querySelectorAll('.overlay').forEach(o=>o.classList.remove('active'));document.getElementById('hud').classList.add('active');document.getElementById('hint').style.opacity=1;document.getElementById('streak').classList.add('hidden')}
requestAnimationFrame(draw);
