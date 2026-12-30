// The four "make your call first" panels.
{
const $=i=>document.getElementById(i), esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
const bar=(n,v,max,l,h)=>`<div${h?' class="hot"':''}><span>${n}</span><i><u style="width:${v/max*100}%"></u></i><em>${l}</em></div>`;
// Ask first, then show the evidence. replies[i] answers choice i.
function call(id,q,choices,replies,show){
 const el=$(id); el.innerHTML=`<h3>${q}</h3><div class="ask">${choices.map((c,i)=>`<button data-c="${i}">${c}</button>`).join('')}</div><p class="fine">Make your call to see the evidence.</p>`;
 el.onclick=e=>{const b=e.target.closest('[data-c]'); if(!b) return; el.onclick=null;
  el.innerHTML=`<p class="say2" tabindex="-1">${replies[+b.dataset.c]}</p><div class="ev"></div>`; show(el.querySelector('.ev')); el.querySelector('.say2').focus({preventScroll:true})};
}

/* 1. search */
const metros=[["New York","New York","nyc|jfk|teterboro|manhattan|white plains|teb"],["Los Angeles","California","la|lax|van nuys|burbank|vny|santa monica"],["Miami","Florida","mia|fort lauderdale|opa locka"],["Las Vegas","Nevada","vegas|lv|las"],["San Francisco","California","sf|sfo|oakland"],["San Diego","California","san"],["San Jose","California","sjc"],["Dallas","Texas","dfw|love field|fort worth"],["Houston","Texas","iah|hobby"],["Austin","Texas","aus"],["Chicago","Illinois","ord|midway"],["Boston","Massachusetts","bos|bedford"],["Washington","District of Columbia","dc|dulles|washington dc|iad"],["Atlanta","Georgia","atl"],["Orlando","Florida","mco"],["Tampa","Florida","tpa"],["Palm Beach","Florida","west palm beach|pbi"],["Naples","Florida","apf"],["Denver","Colorado","den"],["Aspen","Colorado","ase"],["Phoenix","Arizona","phx"],["Scottsdale","Arizona","sdl"],["Seattle","Washington state","sea|boeing field"],["Nashville","Tennessee","bna"],["New Orleans","Louisiana","msy|nola"],["London","United Kingdom","lhr|luton|farnborough"],["Paris","France","le bourget|cdg"],["Dubai","United Arab Emirates","dxb"],["Toronto","Canada","yyz"],["Nassau","Bahamas","bahamas"]];
const norm=s=>s.toLowerCase().normalize('NFD').replace(/[^a-z ]/g,'').trim();
const lev=(a,b)=>{let p=[...Array(b.length+1).keys()];for(let i=1;i<=a.length;i++){const c=[i];for(let j=1;j<=b.length;j++)c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));p=c}return p[b.length]};
const near=(a,b)=>1-lev(a,b)/Math.max(a.length,b.length);
function match(q){
 q=norm(q);if(q.length<2)return{t:0,r:[]};
 const reg=metros.filter(m=>near(q,norm(m[1]))>.72);
 const sc=metros.map(m=>{const n=norm(m[0]),al=m[2].split('|');return[Math.max(near(q,n),n.startsWith(q)?.95:0,...al.map(a=>a===q?1:a.length>4?near(q,a)*.98:0),...al.map(a=>q.length>2&&a.startsWith(q)?.9:0)),m]}).filter(x=>x[0]>.62).sort((a,b)=>b[0]-a[0]).slice(0,3);
 if(sc.length&&!(reg.length>1&&sc[0][0]<1&&norm(sc[0][1][0])!==q))return{t:1,r:sc.map(x=>x[1])};
 return reg.length?{t:2,r:reg.slice(0,4)}:{t:3,r:[]};
}

call('t-search','Half the places people type don’t match your list. What do you fix?',['Clean up the data afterwards','Change the search box'],
 ['That recovers about 72% of the failures. The rest never named a real place, so the box had to change too.','Right for new searches. The 72% already saved in another format still need a cleanup.'],
 el=>{
  el.innerHTML=`<div class="pick"><label for="pk" style="font-weight:600;margin:0 0 6px;display:block">Type a place the way a rushed traveler would</label><input id="pk" value="Spain" autocomplete="off" spellcheck="false"></div><div class="seg" style="margin:12px 0 0">${["Spain","los angelas","NYC","Florida"].map(t=>`<button data-t="${t}">${t}</button>`).join('')}</div><div class="two" id="pr" aria-live="polite"></div><p class="fine">A small rebuild with 30 sample cities, not the company’s product or data.</p>`;
  const inp=$('pk'),draw=()=>{const m=match(inp.value),ex=metros.some(x=>x[0]===inp.value),ty=inp.value.trim();
   $('pr').innerHTML=`<div><b>Before: free text</b><span class="no">${ex?'Accepted':'Accepted, not recognized'}</span><p class="fine" style="margin-top:8px">${ex?'An exact name was the only entry that matched.':`“${esc(ty||'Nothing')}” is saved as typed and matches no known place.`}</p></div><div><b>${ex?'After: ready to search':m.t===2?'After: too broad, pick a city':m.t===1?'After: did you mean':m.t===3?'After: no match, asks again':'After: keep typing'}</b><div class="opts">${ex?`<p>${esc(ty)} is a real place on the list.</p>`:m.r.map(x=>`<button data-t="${x[0]}">${x[0]} <small>${x[1]}</small></button>`).join('')||'<p>Search stays off until a real place is chosen.</p>'}</div></div>`};
  inp.oninput=draw; el.onclick=e=>{const b=e.target.closest('[data-t]');if(b){inp.value=b.dataset.t;draw()}}; draw();
 });

/* 2. promotion */
call('t-promo','People who saw the promotion bought more. Did it work?',['Yes, count their purchases','Can’t tell yet'],
 ['It did help, but far less than that count suggests.','Right. You need a group that never saw it.'],
 el=>{let on=false;
  const draw=()=>{el.innerHTML=`<h3>${on?'15 of these 115 purchases came from the promotion':'115 purchases by people who saw it'}</h3><div class="dg${on?' on':''}" aria-hidden="true">${Array.from({length:115},(_,i)=>`<i${i>=100?' class="x"':''}></i>`).join('')}</div><div class="seg" style="margin:18px 0 0"><button aria-pressed="${on}">${on?'Hide the holdout group':'Compare with the holdout group'}</button></div><p class="fine">${on?'A same-size group that never saw it made 100 purchases.':'Every dot looks like a win for the promotion.'} Purchases are indexed, so 100 is the holdout group’s level.</p>`;
   el.querySelector('button').onclick=()=>{on=!on;draw();el.querySelector('button').focus({preventScroll:true})}}; draw();
 });

/* 3. inventory */
call('t-stock','You run a small store. Which forecast do you order from?',['The one with the smallest error','The one that’s cheapest to run'],
 ['That was XGBoost. It cost 1.0% more than a simple four-week average.','Right, and which one that is depends on your costs.'],
 el=>{let h=0,u=0;const r=[[["Poisson regression","$17,735","11.4% less than a four-week average."],["Poisson regression","$26,859","7.0% less than a four-week average."]],[["Four-week average","$28,186","The simple method wins, so a complex model isn’t worth adopting."],["Poisson regression","$38,342","12.4% less than a four-week average."]]];
  const s=(n,v,l)=>`<p style="font-weight:600;margin-bottom:6px">${l}</p><div class="seg" role="group" aria-label="${l}">${['Low','High'].map((t,k)=>`<button data-${n}="${k}" aria-pressed="${v===k}">${t}</button>`).join('')}</div>`;
  const draw=()=>{const x=r[h][u];el.innerHTML=`${s('h',h,'Cost of holding stock')}${s('u',u,'Cost of a missed sale')}<div class="res" aria-live="polite">Cheapest to run<div class="win">${x[0]}</div><p><b>${x[1]}</b> over 26 weeks. ${x[2]}</p></div><p class="fine">Simulated on 2017 orders with assumed stock and costs.</p>`};
  el.onclick=e=>{const b=e.target.closest('button');if(!b)return;let q;if(b.dataset.h){h=+b.dataset.h;q=`[data-h="${h}"]`}else if(b.dataset.u){u=+b.dataset.u;q=`[data-u="${u}"]`}if(q){draw();el.querySelector(q).focus({preventScroll:true})}};draw();
 });

/* 4. AI */
call('t-ai','“How many crashes happened in San Francisco?” The AI has read five reports. Which answer is better?',['“Two of the five were in San Francisco,” then 521 words about them','“I can’t answer that from five reports”'],
 ['It reads well, but a count from five search results looks like a citywide fact.','Right. It says why, and gives the query that would answer it.'],
 el=>{el.innerHTML=`<div class="chat"><p class="q">How many crashes happened in San Francisco?</p><p class="a">Cannot answer. Five search results can’t support a citywide count. Here is the query that would.</p></div><div class="br">${bar('No documents',3.56,6,'3.56')}${bar('With search, first prompt',5.33,6,'5.33')}${bar('With search, revised prompt',5.78,6,'5.78',1)}</div><p class="fine">Average score out of 6 on nine fixed questions. The answer is shortened from a saved output.</p>`});

$('mail').onclick=()=>{const ok=()=>{$('cp').firstChild.textContent='Copied. '};navigator.clipboard?navigator.clipboard.writeText('sunnychan0904@gmail.com').then(ok).catch(()=>{}):0};
}
