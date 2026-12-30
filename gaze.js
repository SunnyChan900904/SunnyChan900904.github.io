// Sunny's portrait. 27 head poses (9 across, 3 up and down) blended by where the pointer is, plus two expressions
// and a blink, each made at 15 poses (5 across, 3 up and down). Files: f/<row><col>.webp, x/<name><row><col>.webp.
// const g = await makeGaze(canvas); g.look(x, y) with x,y in -1..1 (right, up); g.frame(seconds)
async function makeGaze(cv, small, still){
  const FACES=['grin','serious'], HOLD={grin:[2,4.5],serious:[1.8,3.4],wink:[.8,1.4],surprised:[1.2,2.2],doubtful:[1.8,3.4]};
  const gl=cv.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false}); if(!gl) throw Error('no webgl');
  const TW=small?576:864, TH=small?555:832, next=()=>new Promise(r=>setTimeout(r,8));
  const setup=()=>{for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D,k,v)};
  const tex=im=>{const t=gl.createTexture(); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D,t); gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im); setup(); if(im.close) im.close(); return t};
  const pic=async(u,o)=>{const r=await fetch(u); if(!r.ok) throw Error(u); return createImageBitmap(await r.blob(),o)};
  const size=small?{resizeWidth:TW,resizeHeight:TH,resizeQuality:'high'}:undefined, raw={colorSpaceConversion:'none',premultiplyAlpha:'none'};
  // a set of poses: nx by ny pictures and an atlas that says how each pose moves toward its neighbours
  const load=async(name,nx,ny,atlas,k,scale)=>{
    const m=pic(atlas,raw), im=[]; for(let j=0;j<ny;j++)for(let i=0;i<nx;i++) im.push(pic(name+j+i+'.webp',size));
    const s={nx,ny,k,scale,t:[],m:tex(await m)}; for(const p of im){s.t.push(tex(await p)); await next()} return s};
  const drop=s=>{s.t.forEach(t=>gl.deleteTexture(t)); gl.deleteTexture(s.m)};

  const prog=(vs,fs)=>{const P=gl.createProgram(); for(const [t,s] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){const o=gl.createShader(t); gl.shaderSource(o,s); gl.compileShader(o); if(!gl.getShaderParameter(o,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(o)); gl.attachShader(P,o)}
    gl.bindAttribLocation(P,0,'a'); gl.linkProgram(P); const u={}; for(let i=0,n=gl.getProgramParameter(P,gl.ACTIVE_UNIFORMS);i<n;i++){const q=gl.getActiveUniform(P,i).name; u[q]=gl.getUniformLocation(P,q)} return {P,u}};
  const MOVE=`uniform sampler2D mo; uniform vec4 grid; // columns, rows, kinds, pixels per step
    vec2 mv(vec2 c, float k, vec2 p){ vec2 h=vec2(.5/72.,.5/70.), e=clamp(p,h,1.-h); return (texture2D(mo,vec2((c.x+e.x)/grid.x,(k*grid.y+c.y+e.y)/(grid.y*grid.z))).rg*255.-128.)/grid.w/vec2(432.,416.); }`;
  // pass 1: the head at any pose, from the four nearest pictures
  const A=prog('attribute vec2 a; varying vec2 p; void main(){p=a; gl_Position=vec4(a*2.-1.,0.,1.);}',`precision highp float; varying vec2 p; uniform sampler2D f0,f1,f2,f3; uniform vec2 c,s; ${MOVE}
    void main(){ vec2 r=1.-s, x=vec2(1.,0.), y=vec2(0.,1.);
      vec4 a0=texture2D(f0,p-s.x*mv(c,0.,p)-s.y*mv(c,2.,p)), a1=texture2D(f1,p-r.x*mv(c+x,1.,p)-s.y*mv(c+x,2.,p));
      vec4 a2=texture2D(f2,p-s.x*mv(c+y,0.,p)-r.y*mv(c+y,3.,p)), a3=texture2D(f3,p-r.x*mv(c+x+y,1.,p)-r.y*mv(c+x+y,3.,p));
      vec2 w=smoothstep(.2,.8,s); gl_FragColor=mix(mix(a0,a1,w.x),mix(a2,a3,w.x),w.y); }`);
  // pass 2: soft smile to expression, moving and fading together, over the body that stays still
  const B=prog('attribute vec2 a; varying vec2 q; void main(){q=vec2(a.x,1.-a.y)*1536.; gl_Position=vec4(a*2.-1.,0.,1.);}',`precision highp float; varying vec2 q; uniform sampler2D rest,face,body; uniform vec2 c,s; uniform float w; ${MOVE}
    vec2 at(float k, vec2 p){ return mix(mix(mv(c,k,p),mv(c+vec2(1.,0.),k,p),s.x),mix(mv(c+vec2(0.,1.),k,p),mv(c+vec2(1.,1.),k,p),s.x),s.y); }
    void main(){ vec2 p=(q-vec2(120.,-36.))/vec2(1296.,1248.); vec4 h;
      if(w<=0.) h=texture2D(rest,p); else h=mix(texture2D(rest,p-w*at(4.,p)),texture2D(face,p-(1.-w)*at(5.,p)),smoothstep(.34,.62,w));
      gl_FragColor=mix(h,texture2D(body,q/1536.),smoothstep(1085.,1165.,q.y)); }`);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([0,0,1,0,0,1,1,1]),gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
  const target=()=>{const t=gl.createTexture(); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D,t); gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,TW,TH,0,gl.RGBA,gl.UNSIGNED_BYTE,null); setup(); const f=gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER,f); gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0); return {t,f}};
  const T0=target(), T1=target(), bind=(u,i,t)=>{gl.activeTexture(gl.TEXTURE0+i); gl.bindTexture(gl.TEXTURE_2D,t); gl.uniform1i(u,i)};
  const cell=(s,x,y)=>{const X=(x+1)/2*(s.nx-1), Y=(y+1)/2*(s.ny-1), i=Math.min(s.nx-2,Math.floor(X)), j=Math.min(s.ny-2,Math.floor(Y)); return [i,j,X-i,Y-j]};
  const pose=(s,o,x,y)=>{const [i,j,a,b]=cell(s,x,y), {P,u}=A; gl.useProgram(P); gl.bindFramebuffer(gl.FRAMEBUFFER,o.f); gl.viewport(0,0,TW,TH);
    bind(u.f0,0,s.t[j*s.nx+i]); bind(u.f1,1,s.t[j*s.nx+i+1]); bind(u.f2,2,s.t[(j+1)*s.nx+i]); bind(u.f3,3,s.t[(j+1)*s.nx+i+1]); bind(u.mo,4,s.m);
    gl.uniform4f(u.grid,s.nx,s.ny,s.k,s.scale); gl.uniform2f(u.c,i,j); gl.uniform2f(u.s,a,b); gl.drawArrays(gl.TRIANGLE_STRIP,0,4)};

  const [body,REST]=await Promise.all([pic('img/bust.webp').then(tex),load('f/',9,3,'motion.png',4,2.5)]);
  const face=n=>load('x/'+n,5,3,`x/${n}.png`,6,2.5);
  let x=0,y=0, shown=null, name='', w=0, want='', prev='', left=2.4, coming='', step=-1, BL=null, nb=2.6, bl=0;
  const pick=(a,b)=>a+Math.random()*(b-a);
  // bring in one expression at a time; the last one is let go once she is back to the soft smile
  const fetchFace=async n=>{ if(coming) return; coming=n; try{const s=await face(n); while(w>0) await next(); if(shown) drop(shown); shown=s; name=n}catch(e){FACES.splice(FACES.indexOf(n),1); if(want===n) want=''} coming=''};
  const draw=()=>{
    const n=Math.max(2,Math.round(Math.min(1536,cv.clientWidth*Math.min(2,devicePixelRatio||1)))); if(cv.width!==n) cv.width=cv.height=n;
    const e=w>0?w*w*(3-2*w):bl, S=w>0?shown:BL; pose(REST,T0,x,y); if(e>0) pose(S,T1,x,y);
    const {P,u}=B; gl.useProgram(P); gl.bindFramebuffer(gl.FRAMEBUFFER,null); gl.viewport(0,0,n,n); gl.clear(gl.COLOR_BUFFER_BIT);
    bind(u.rest,0,T0.t); bind(u.face,1,T1.t); bind(u.body,2,body); gl.uniform1f(u.w,e);
    if(e>0){const [i,j,a,b]=cell(S,x,y); bind(u.mo,4,S.m); gl.uniform4f(u.grid,S.nx,S.ny,S.k,S.scale); gl.uniform2f(u.c,i,j); gl.uniform2f(u.s,a,b)} else bind(u.mo,4,REST.m);
    gl.drawArrays(gl.TRIANGLE_STRIP,0,4)};
  if(!still) face('blink').then(s=>{BL=s}).catch(()=>{});
  return {
    look(a,b){x=Math.max(-1,Math.min(1,a)); y=Math.max(-1,Math.min(1,b))},
    ask(n,secs=4){want=n; left=secs},                               // wear this expression now
    nextFace(){step=(step+1)%(FACES.length+1); this.ask(FACES[step]||''); return FACES[step]||'soft smile'},
    set(n,k,b){want=n;w=k;bl=b||0;draw()}, get state(){return {name,want,w,bl,coming,blink:!!BL}},   // for checks
    frame(dt){
      left-=dt;
      if(left<=0){ if(want){prev=want; want=''; left=pick(1.4,5)} else if(name&&name!==prev&&!coming){want=name; left=pick(...HOLD[name])} else left=.3 }
      if(want&&name!==want&&!coming) fetchFace(want); else if(!want&&w<=0&&!coming&&(!name||name===prev)){const o=FACES.filter(n=>n!==prev); fetchFace(o[Math.floor(Math.random()*o.length)])}
      const up=want&&shown&&name===want, sp=name==='wink'?5:3; if(want&&!up) left=Math.max(left,1.6);
      w=still?(up?1:0):Math.max(0,Math.min(1,w+(up?dt:-dt)*sp));
      nb-=dt; if(nb<0) nb=2.4+Math.random()*3.2; const q=nb<.24?Math.sin(nb/.24*Math.PI):0; bl=BL&&!still&&w<=0?q*q*(3-2*q):0;
      draw();
    }
  };
}
