/* Motion for Araw Estates. No libraries.
   hero()    live hero photo in WebGL: water, leaves, depth, ripples under the finger or mouse
   page()    scroll reveals, number roll, steps line, card photo slideshow, marquee speed, cursor, tap bursts
   Everything is skipped when the visitor has "reduce motion" on; the page then shows the plain photos. */
window.Motion=(()=>{
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
const FINE=matchMedia('(hover: hover) and (pointer: fine)').matches;
const $$=(s,r=document)=>[...r.querySelectorAll(s)];
const OUT='cubic-bezier(.2,.8,.2,1)';
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));

/* ---------- live hero photo ---------- */
/* images/hero-mask.webp: red = water, green = leaves, blue = depth (dark is far) */
const VS='attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
const FS=`precision highp float;
varying vec2 v;uniform sampler2D D,G,N,M;uniform vec2 fit,off,par;uniform float t,wg,wn;uniform vec4 R[8];
vec2 plane(vec2 u){float z=1./max(u.y-.60,.06);return vec2((u.x-.36)*z,z*.55);}
void main(){
 vec2 u=off+v*fit;
 u=.5+(u-.5)*(.955-.02*(.5-.5*cos(t*.22)));
 vec3 m=texture2D(M,u).rgb;
 u+=par*(m.b-.45);
 m=texture2D(M,clamp(u,0.,1.)).rgb;
 float leaf=m.g*smoothstep(.575,.52,u.y);
 u+=leaf*vec2(sin(t*1.25+u.y*21.+u.x*13.)+.5*sin(t*2.3+u.x*47.),.45*sin(t*1.7+u.x*31.))*.0034;
 vec2 d=vec2(0.);float hi=0.;
 if(m.r>.01){
  vec2 p=plane(u);float near=smoothstep(.68,1.,u.y);
  float a=sin(p.x*24.+t*1.05+1.4*sin(p.y*7.-t*.8)),b=sin(p.y*23.-t*1.75+1.2*sin(p.x*9.+t*.55)),c=sin(p.x*15.-p.y*13.+t*1.4);
  d=vec2(a*.0026+c*.0022,b*.0034+c*.0014)*(.35+near);
  hi=pow(max(0.,a*b*.6+c*.4),3.)*.30;
  for(int i=0;i<8;i++){float g=t-R[i].z;if(R[i].w<=0.||g<0.||g>3.2)continue;
   vec2 q=p-plane(R[i].xy);q.y*=1.5;float r=length(q)+1e-4,f=r-g*.62;
   float w=sin(f*30.)*exp(-f*f*38.)*exp(-g*1.15)*R[i].w;
   d+=vec2(q.x,-q.y)/r*w*.011*(.45+near);hi+=w*.42;}
  d*=m.r;hi*=m.r;
 }
 vec2 s=clamp(u+d,.001,.999);
 float sw=.7*u.x+.3*(1.-u.y);
 vec3 col=mix(texture2D(D,s).rgb,texture2D(G,s).rgb,clamp(wg*1.4-.4*sw,0.,1.));
 float k=clamp(wn*1.5-.5*sw,0.,1.);
 col=mix(col,texture2D(N,s).rgb,k);
 vec3 tint=mix(mix(vec3(1.),vec3(1.,.74,.46),wg),vec3(.42,.92,1.),k);
 col+=tint*hi*(.22+col*.9);
 float gold=wg*(1.-wn);
 col+=vec3(1.,.52,.2)*gold*.30*pow(max(0.,1.-length((u-vec2(.02,.24))*vec2(1.05,1.35))),2.6)*(.92+.08*sin(t*.9));
 gl_FragColor=vec4(col,1.);
}`;

function hero(stage,imgs){
 if(RM)return null;
 const cv=stage.querySelector('.cv'),c=document.createElement('canvas');
 const gl=c.getContext('webgl',{alpha:false,antialias:false,depth:false});if(!gl)return null;
 const sh=(k,s)=>{const o=gl.createShader(k);gl.shaderSource(o,s);gl.compileShader(o);return o};
 const pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,VS));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(pr);
 if(!gl.getProgramParameter(pr,gl.LINK_STATUS)){console.warn('Hero motion off:',gl.getProgramInfoLog(pr));return null}
 gl.useProgram(pr);
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
 gl.enableVertexAttribArray(0);gl.bindAttribLocation(pr,0,'p');gl.vertexAttribPointer(gl.getAttribLocation(pr,'p'),2,gl.FLOAT,false,0,0);
 const U={};['D','G','N','M','fit','off','par','t','wg','wn','R'].forEach(n=>U[n]=gl.getUniformLocation(pr,n));
 const IMG=1240/1040,fit=[1,1],off=[0,0],rip=new Float32Array(32);
 let ready=false,vis=true,ri=0,t=0,next=2.4,px=0,py=0,tx=0,ty=0,wg=0,wn=0,last=null;
 const size=()=>{const w=cv.clientWidth,h=cv.clientHeight;if(!w||!h)return;const r=Math.min(devicePixelRatio||1,1.6);c.width=Math.round(w*r);c.height=Math.round(h*r);gl.viewport(0,0,c.width,c.height);
  const A=w/h;if(A<IMG){fit[0]=A/IMG;fit[1]=1}else{fit[0]=1;fit[1]=IMG/A}off[0]=(1-fit[0])*.22;off[1]=(1-fit[1])*.5};
 const load=src=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=src});
 const whenIn=i=>i.complete&&i.currentSrc?Promise.resolve(i):new Promise(ok=>i.addEventListener('load',()=>ok(i),{once:true}));
 Promise.all([...imgs.map(i=>whenIn(i).then(()=>load(i.currentSrc))),load('images/hero-mask.webp')]).then(A=>{
  A.forEach((im,n)=>{gl.activeTexture(gl.TEXTURE0+n);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,im);gl.uniform1i(U['DGNM'[n]],n)});
  cv.append(c);size();new ResizeObserver(size).observe(cv);ready=true;
  c.animate([{opacity:0},{opacity:1}],{duration:500}).finished.then(()=>imgs.forEach(i=>i.style.visibility='hidden')).catch(()=>{});
 }).catch(()=>{});
 c.addEventListener('webglcontextlost',e=>{e.preventDefault();ready=false;c.remove();imgs.forEach(i=>i.style.visibility='')});
 new IntersectionObserver(e=>{vis=e[0].isIntersecting}).observe(stage);

 const at=e=>{const b=cv.getBoundingClientRect();return[off[0]+(e.clientX-b.left)/b.width*fit[0],off[1]+(e.clientY-b.top)/b.height*fit[1],b]};
 const wet=(x,y)=>y>.69&&y<1&&x>=0&&x<.70+(y-.682)*1.95;
 const drop=(x,y,s)=>{rip.set([x,y,t,s],ri*4);ri=(ri+1)%8};
 const tip=document.createElement('span');tip.className='tip';tip.textContent=FINE?'Move over the pool':'Tap the pool';tip.setAttribute('aria-hidden','true');cv.append(tip);
 const touch=(e,s)=>{if(e.target.closest('button,input,label'))return;const[x,y]=at(e);if(!wet(x,y))return;if(last&&Math.hypot(e.clientX-last[0],e.clientY-last[1])<22)return;last=[e.clientX,e.clientY];drop(x,y,s);tip.classList.add('gone')};
 stage.addEventListener('pointerdown',e=>{last=null;touch(e,1.5)});
 stage.addEventListener('pointermove',e=>{const[,,b]=at(e);if(e.pointerType==='mouse'){tx=(e.clientX-b.left)/b.width-.5;ty=(e.clientY-b.top)/b.height-.5}touch(e,e.pointerType==='mouse'?.75:1)});
 stage.addEventListener('pointerleave',()=>{tx=ty=0});
 if(!FINE){let g0=null,b0=null;addEventListener('deviceorientation',e=>{if(e.gamma==null)return;if(g0==null){g0=e.gamma;b0=e.beta}g0+=(e.gamma-g0)*.01;b0+=(e.beta-b0)*.01;tx=clamp((e.gamma-g0)/26,-.5,.5);ty=clamp((e.beta-b0)/30,-.5,.5)})}
 return{isWet:e=>{const[x,y]=at(e);return wet(x,y)},light(g,n){wg=g;wn=n},
  frame(dt){if(!ready||!vis)return;t+=dt;
   if(t>next){next=t+1.6+Math.random()*2.2;const y=.74+Math.random()*.2;drop(.05+Math.random()*.6,y,.55)}
   px+=(tx-px)*.06;py+=(ty-py)*.06;
   const sy=clamp(scrollY/innerHeight);
   gl.uniform2f(U.fit,fit[0],fit[1]);gl.uniform2f(U.off,off[0],off[1]);gl.uniform2f(U.par,-px*.05+Math.sin(t*.35)*.007,-py*.035-sy*.03);
   gl.uniform1f(U.t,t);gl.uniform1f(U.wg,wg);gl.uniform1f(U.wn,wn);gl.uniform4fv(U.R,rip);gl.drawArrays(gl.TRIANGLES,0,3)}};
}

/* ---------- numbers ---------- */
/* Rolls every number inside a text from 0 (or a start value) while keeping its symbols: "₱4.8M", "₱28,630" */
const rolls=new WeakMap();
function roll(el,to,from=0,ms=900){
 const m=to.match(/[\d,]*\.?\d+/);if(RM||!m){el.textContent=to;return}
 const raw=m[0],end=+raw.replace(/,/g,''),dec=(raw.split('.')[1]||'').length,pre=to.slice(0,m.index),post=to.slice(m.index+raw.length),t0=performance.now(),id={};
 rolls.set(el,id);
 const step=n=>{if(rolls.get(el)!==id)return;const k=clamp((n-t0)/ms),e=1-Math.pow(1-k,4);
  el.textContent=k<1?pre+(from+(end-from)*e).toLocaleString('en-PH',{minimumFractionDigits:dec,maximumFractionDigits:dec})+post:to;if(k<1)requestAnimationFrame(step)};
 step(t0)}

/* ---------- tap burst: the logo's sun rays ---------- */
function burst(x,y,big){if(RM)return;const b=document.createElement('i');b.className='burst'+(big?' big':'');b.style.left=x+'px';b.style.top=y+'px';
 b.innerHTML='<b></b>'.repeat(big?10:8);[...b.children].forEach((r,i,a)=>r.style.setProperty('--a',360/a.length*i+'deg'));
 document.body.append(b);setTimeout(()=>b.remove(),800)}

/* ---------- page ---------- */
function page(photosOf){
 if(RM)return{frame(){}};
 document.documentElement.classList.add('mo');
 /* headings: words rise one by one */
 $$('section h2').forEach(h=>{if(h.closest('dialog'))return;h.innerHTML=h.textContent.trim().split(/\s+/).map((w,i)=>`<span class="w"><span style="--d:${i}">${w}</span></span>`).join(' ');h.classList.add('spl')});
 /* everything else: [selector, start frame, stagger ms] */
 const UP={opacity:0,transform:'translateY(44px)'},L={opacity:0,transform:'translateX(-50px)'},Rr={opacity:0,transform:'translateX(60px) rotate(1.5deg)'};
 const SET=[['.stats>div',UP,90],['.lhead .note',UP,0],['.seg',UP,0],['.chips button',{opacity:0,transform:'translateY(20px) scale(.85)'},55],['.frow label',UP,45],
  ['.calc .sub',UP,0],['.cf>*',L,80],['.out',innerWidth>860?Rr:{opacity:0,transform:'translateY(70px) scale(.94)'},0],
  ['.steps li',UP,120],['.ct .sub',UP,0],['.cinfo>*',L,80],['.kf',{opacity:0,transform:'translateY(70px) scale(.96)'},0],['.kf label,.kf .full',UP,60],['.ft>div',UP,90]];
 const plan=new Map();
 SET.forEach(([s,f,g])=>{const seen=new Map();$$(s).forEach(e=>{const p=e.parentNode,i=seen.get(p)||0;seen.set(p,i+1);plan.set(e,{f,d:Math.min(i,9)*g});e.classList.add('pre')})});
 const stats=new Map($$('.stats b').map(b=>[b,b.textContent]));
 const io=new IntersectionObserver(es=>es.forEach(en=>{if(!en.isIntersecting)return;const e=en.target;io.unobserve(e);
  if(e.classList.contains('spl')){e.classList.add('in');return}
  if(e.classList.contains('card')){showCard(e);return}
  const{f,d}=plan.get(e);e.classList.remove('pre');e.animate([f,{opacity:1,transform:'none'}],{duration:900,delay:d,easing:OUT,fill:'backwards'});
  const b=e.querySelector&&e.matches('.stats>div')&&e.querySelector('b');if(b)setTimeout(()=>roll(b,stats.get(b),0,1500),d);
  if(e.matches('.out')){const m=e.querySelector('.big');roll(m,m.textContent,0,1400);$$('.stackbar i',e).forEach((i,n)=>i.animate([{transform:'scaleX(0)'},{transform:'none'}],{duration:1000,delay:250+n*160,easing:OUT,fill:'backwards'}))}
 }),{rootMargin:'0px 0px -7% 0px',threshold:.06});
 $$('.spl').forEach(e=>io.observe(e));plan.forEach((_,e)=>io.observe(e));
 /* cards: the photo opens like a curtain, then a glint of sun crosses it */
 function showCard(c){const r=c.getBoundingClientRect(),d=FINE?clamp(Math.round(r.left/330),0,3)*110:0;c.classList.remove('pre');
  c.animate([{opacity:0,transform:'translateY(70px) scale(.95)'},{opacity:1,transform:'none'}],{duration:850,delay:d,easing:OUT,fill:'backwards'});
  const p=c.querySelector('.pic'),i=p.querySelector('img');if(!i)return;
  p.animate([{clipPath:'inset(0 0 100% 0)'},{clipPath:'inset(0 0 0 0)'}],{duration:800,delay:d+40,easing:'cubic-bezier(.5,0,.15,1)',fill:'backwards'});
  const g=document.createElement('span');g.className='glint';p.append(g);g.style.animationDelay=d+620+'ms';g.addEventListener('animationend',()=>g.remove())}
 $$('#grid .card').forEach(c=>{c.getAnimations().forEach(a=>a.cancel());c.classList.add('pre');io.observe(c)});

 /* card slideshow: on hover with a mouse, on the card in the middle of the screen on touch */
 const lite=navigator.connection&&navigator.connection.saveData;
 let act=null,timer=0;
 function stop(){if(!act)return;clearInterval(timer);const a=act;act=null;a.c.classList.remove('live');$$('img.sl',a.c).forEach(i=>i.animate([{opacity:1},{opacity:0}],{duration:500,fill:'forwards'}).finished.then(()=>i.remove()).catch(()=>i.remove()));const b=a.c.querySelector('.bars');if(b)b.remove()}
 function play(c){if(act&&act.c===c)return;stop();if(!c||lite)return;const ph=photosOf(c.dataset.id);if(!ph||ph.length<2)return;
  const pic=c.querySelector('.pic'),bars=document.createElement('span');bars.className='bars';bars.innerHTML=ph.map(()=>'<i></i>').join('');pic.append(bars);c.classList.add('live');
  act={c};let n=0;const mark=()=>[...bars.children].forEach((b,i)=>{b.className=i<n?'d':i===n?'n':''});mark();
  const step=()=>{n=(n+1)%ph.length;const i=new Image();i.className='sl';i.alt='';i.src=`images/${ph[n].f}-sm.webp`;
   i.decode().then(()=>{if(!act||act.c!==c)return;const old=$$('img.sl',pic);pic.insertBefore(i,pic.querySelector('.tn'));mark();setTimeout(()=>old.forEach(o=>o.remove()),900)}).catch(()=>{})};
  timer=setInterval(step,2300)}
 const grid=document.getElementById('grid');
 if(FINE){grid.addEventListener('pointerover',e=>{const c=e.target.closest('.card');if(c)play(c)});grid.addEventListener('pointerleave',stop)}
 let centre=null,cT=0;
 const findCentre=()=>{const y=innerHeight*.46,c=$$('.card',grid).find(c=>{const r=c.querySelector('.pic').getBoundingClientRect();return r.top<y&&r.bottom>y&&r.top>-r.height*.2});
  if(c===centre)return;centre=c;clearTimeout(cT);if(act&&act.c!==c)stop();if(c)cT=setTimeout(()=>play(c),500)};

 /* steps: the line fills and each number lights up as you scroll */
 const st=document.querySelector('ol.steps'),li=$$('li',st),tall=()=>innerWidth<=820;
 const steps=()=>{const r=st.getBoundingClientRect();if(r.bottom<-80||r.top>innerHeight+80)return;
  const k=tall()?clamp((innerHeight*.62-r.top)/r.height):clamp((innerHeight*.86-r.top)/(innerHeight*.5));st.style.setProperty('--k',k.toFixed(3));
  li.forEach((l,i)=>l.classList.toggle('on',k>(tall()?l.offsetTop/r.height+.01:i/li.length+.04)))};

 /* marquee speeds up with the scroll */
 const mt=document.querySelector('.mt');let vel=0,ly=scrollY,rate=1;
 /* sun on the progress line */
 const sun=document.getElementById('psun');

 /* buttons pull toward the mouse; hero and contact get a warm light that follows it */
 if(FINE){
  document.addEventListener('pointermove',e=>{const b=e.target.closest&&e.target.closest('.btn,#play,.heart');
   $$('.mag').forEach(m=>{if(m!==b){m.classList.remove('mag');m.style.translate=''}});
   if(b&&!b.disabled){const r=b.getBoundingClientRect();b.classList.add('mag');b.style.translate=`${((e.clientX-r.left-r.width/2)*.18).toFixed(1)}px ${((e.clientY-r.top-r.height/2)*.28).toFixed(1)}px`}
   const s=e.target.closest&&e.target.closest('#hero,#contact');if(s){const r=s.getBoundingClientRect();s.style.setProperty('--gx',e.clientX-r.left+'px');s.style.setProperty('--gy',e.clientY-r.top+'px')}
  },{passive:true});
 }
 document.addEventListener('click',e=>{if(!e.clientX&&!e.clientY)return;const h=e.target.closest('.heart');if(h&&h.getAttribute('aria-pressed')==='true')burst(e.clientX,e.clientY,true);else if(!FINE&&!document.querySelector('dialog[open]'))burst(e.clientX,e.clientY)});

 let n=0;
 return{frame(dt,k){
  const v=(scrollY-ly)/Math.max(dt,.008);ly=scrollY;vel+=(v-vel)*.12;
  const want=1+clamp(Math.abs(vel)/260,0,7);rate+=(want-rate)*.1;
  if(mt&&mt.getAnimations){const a=mt.getAnimations()[0];if(a&&Math.abs(a.playbackRate-rate)>.04)a.updatePlaybackRate(rate)}
  if(sun)sun.style.transform=`translateX(${(k*innerWidth).toFixed(1)}px) rotate(${(k*720).toFixed(0)}deg)`;
  steps();if(!FINE&&++n%12===0)findCentre();
 }}
}
return{hero,page,roll};
})();
