// Scroll and pointer: moves the sun, the portrait's gaze and expressions.
{
const $=i=>document.getElementById(i), still=matchMedia('(prefers-reduced-motion: reduce)').matches;
const top=$('top'), hello=$('hello'), white=$('white'), sun=$('sun'), who=$('who'), A=$('hostA'), B=$('hostB'), con=$('contact'), stage=document.querySelector('.stage'), lapin=$('lapin');
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
// where her eyes are in the picture, how close to them counts as straight ahead (px), and how slowly she follows (seconds)
const EYES=[.5,.37], NEAR=26, SMOOTH=.13;
let G=null, host=A, out=0, px=null, py=null, away=false, x=0,y=0,vx=0,vy=0, sx=innerWidth*.74, sy=innerHeight*.3, last=0;
const put=h=>{if(h===host)return; host=h; h.prepend(who); if(h===B&&G)G.ask('grin',3)};
const onScroll=()=>{
  const r=top.getBoundingClientRect(), p=still?0:clamp(-r.top/Math.max(1,r.height-innerHeight));
  out=p; hello.style.opacity=clamp(1-p*4); hello.style.visibility=p>.25?'hidden':''; white.style.opacity=clamp((p-.86)/.1);
  const c=con.getBoundingClientRect(); if(c.top<innerHeight&&r.bottom<0) put(B); else if(r.bottom>0) put(A);
  // scrolling moves in until the laptop screen fills the window
  if(host===A&&p){const z=p*p*(3-2*p), W=who.offsetWidth, H=stage.clientHeight, sw=W*.6069, sh=W*.3757, K=Math.max(innerWidth/sw,H/sh)*1.12,
    k=Math.exp(Math.log(K)*z), cx=who.offsetLeft, cy=who.offsetTop+W*1.0058, m=(k-1)/(K-1);
    who.style.transform=`translate(${((innerWidth/2-cx)*m).toFixed(1)}px,${((H/2-cy)*m).toFixed(1)}px) scale(${k.toFixed(4)})`; lapin.style.opacity=clamp(1-(p-.45)/.25)}
  else{who.style.transform='';lapin.style.opacity=''}
};
const move=e=>{px=e.clientX;py=e.clientY;away=false};
addEventListener('pointermove',move,{passive:true}); addEventListener('pointerdown',move,{passive:true});
document.documentElement.addEventListener('pointerleave',()=>{away=true});
const aim=()=>{ // direction from her eyes to the pointer
  const r=who.getBoundingClientRect(); let dx=px-r.left-r.width*EYES[0], dy=py-r.top-r.height*EYES[1];
  const d=Math.hypot(dx,dy), k=d<NEAR?0:(d-NEAR)/d, soft=v=>Math.tanh(clamp(v,-1)*1.5)/Math.tanh(1.5);
  return [soft(dx*k/(r.width*.8)),-soft(dy*k/(r.height*.55))];
};
// Click her face to step through the expressions, with the name shown. Set FACE_TEST to false to turn it off.
const FACE_TEST=false;
const onFace=e=>{
  if(!G||(host===A&&out>.05)||e.target.closest('a,button,input')) return false;
  const r=who.getBoundingClientRect(); return ((e.clientX-r.left-r.width*.5)/(r.width*.2))**2+((e.clientY-r.top-r.height*.36)/(r.height*.27))**2<1;
};
if(FACE_TEST){
  const tag=document.createElement('div'); let hide=0;
  tag.style.cssText='position:fixed;z-index:30;translate:-50% 0;padding:6px 14px;border-radius:99px;background:var(--ink);color:#fff;font-weight:600;font-size:15px;pointer-events:none;opacity:0;transition:opacity .2s';
  tag.setAttribute('role','status'); document.body.append(tag);
  addEventListener('click',e=>{ if(e.button!==0||!onFace(e)) return;
    const n=G.nextFace(), r=who.getBoundingClientRect(); tag.textContent=n[0].toUpperCase()+n.slice(1); tag.style.left=r.left+r.width/2+'px'; tag.style.top=Math.max(70,r.top-14)+'px'; tag.style.opacity=1;
    clearTimeout(hide); hide=setTimeout(()=>{tag.style.opacity=0},1600); if(still) for(const t of [50,600,1500,3000]) setTimeout(()=>G.frame(.001),t) });
  addEventListener('pointermove',e=>{document.body.style.cursor=onFace(e)?'pointer':''},{passive:true});
}
const paintSun=()=>{sun.style.transform=`translate(${sx.toFixed(1)}px,${sy.toFixed(1)}px)`};
const tick=t=>{
  requestAnimationFrame(tick);
  const dt=Math.min(.05,(t-last)/1000||.016); last=t;
  const h=host.getBoundingClientRect(); if(h.bottom<0||h.top>innerHeight||document.hidden) return;
  let a,b, tx,ty;
  if(px===null){a=Math.sin(t*.0007)*.8;b=Math.sin(t*.0011+1)*.55; const r=who.getBoundingClientRect(); tx=r.left+r.width*(.5+a*.62);ty=r.top+r.height*(.34-b*.4)}
  else{[a,b]=away?[0,0]:aim(); tx=px-h.left;ty=py-h.top}
  if(host===A){const k=1-Math.exp(-dt*6); sx+=(tx-sx)*k; sy+=(ty-sy)*k; paintSun()}
  // a spring with no bounce: she eases into every turn and never overshoots
  const w=1/SMOOTH, e=Math.exp(-w*dt), ux=(vx+w*(x-a))*dt, uy=(vy+w*(y-b))*dt;
  x=a+(x-a+ux)*e; y=b+(y-b+uy)*e; vx=(vx-w*ux)*e; vy=(vy-w*uy)*e;
  if(G&&!(host===A&&out>=.95)){G.look(x,y);G.frame(dt)}
};
addEventListener('scroll',onScroll,{passive:true}); addEventListener('resize',onScroll);
paintSun(); onScroll(); if(!still) requestAnimationFrame(tick);
makeGaze($('cv'),innerWidth<700,still).then(g=>{G=g; g.frame(0); who.classList.add('live'); window.__gaze=g; if(still) addEventListener('resize',()=>g.frame(0))}).catch(e=>console.warn('Portrait stays still:',e.message));
$('mail').onclick=()=>{const ok=()=>{$('cp').firstChild.textContent='Copied. '};navigator.clipboard?navigator.clipboard.writeText('sunnychan0904@gmail.com').then(ok).catch(()=>{}):0};
}
