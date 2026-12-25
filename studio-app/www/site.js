const D=window.DL,$=i=>document.getElementById(i),still=matchMedia('(prefers-reduced-motion: reduce)').matches;
const inApp=location.hostname==='127.0.0.1';
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const flat=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/gi,'d').toLowerCase();
if(!D.rieng)document.body.classList.add('cong');
/* bản web không liệt kê tool SketchUp/Photoshop, chỉ app Windows mới có */
if(!inApp)D.tools=D.tools.filter(t=>!(t.n==='ps'||t.n==='su'||((t.n==='script'||t.n==='kho')&&/sketchup|photoshop|\.rb\b/i.test(t.t+' '+t.d))));
$('ver').textContent=D.ver;document.querySelectorAll('.luc').forEach(e=>e.textContent=D.luc);
$('sum').textContent=(D.rieng?`${D.jobs.can.length} việc đang chờ bạn, ${D.jobs.chay.length} việc đang chạy. `:'')+`${D.tools.length} tool và ${D.ai.length-2} trợ lý AI.`;
if(!D.rieng){$('cta1').href='#ai';$('cta1').textContent='Mở trợ lý AI'}
$('board').innerHTML=[['can','Cần bạn','first'],['chay','Đang chạy',''],['xong','Đã xong','']].map(([k,n,c])=>`<div class="${c}"><h3>${n}<b>${D.jobs[k].length}</b></h3>${D.jobs[k].slice(0,k==='xong'?6:9).map(j=>`<div class="job"><b>${esc(j[0])}</b><small>${esc(j[1])}</small>${k==='chay'?`<div class="prog"><i style="width:${j[2]}%"></i></div>`:''}</div>`).join('')}</div>`).join('');
$('ais').innerHTML=D.ai.filter(a=>a.u).map(a=>`<article class="ai"><h3>${a.n}</h3><p>${esc(a.v)}</p><div><a class="btn ghost" href="${a.s}" target="_blank" rel="noopener">Tình trạng</a><a class="btn" href="${a.u}" target="_blank" rel="noopener">Mở</a></div></article>`).join('');
/* giữ app sống khi cửa sổ còn mở; đóng cửa sổ thì app tự tắt */
if(inApp){let tk='';const ping=()=>fetch('/api/ping').then(r=>r.json()).then(k=>tk=k.token).catch(()=>{});ping();setInterval(ping,20000);addEventListener('pagehide',()=>navigator.sendBeacon('/api/thoat?t='+tk))}
/* tool */
let grp='Tất cả',all=false;
const groups=['Tất cả',...new Set(D.tools.map(t=>t.g))];
$('th').textContent=`${D.tools.length} tool, tìm bằng một ô`;
$('chips').innerHTML=groups.map(g=>`<button class="${g===grp?'on':''}">${g}</button>`).join('');
function list(){const q=flat($('q').value),L=D.tools.filter(t=>(grp==='Tất cả'||t.g===grp)&&q.split(/\s+/).every(w=>flat(t.t+' '+t.d+' '+t.g).includes(w))),n=all||q?L.length:12;
 $('cat').innerHTML=L.slice(0,n).map(t=>`<button class="tool" data-i="${D.tools.indexOf(t)}"><small>${t.g}</small><b>${esc(t.t)}</b><span>${esc(t.d)}</span></button>`).join('')||'<p>Chưa có tool nào khớp. Thử từ khác.</p>';
 $('more').hidden=L.length<=n;$('more').textContent=`Xem cả ${L.length} tool`}
$('chips').onclick=e=>{const b=e.target.closest('button');if(!b)return;grp=b.textContent;all=false;[...$('chips').children].forEach(x=>x.classList.toggle('on',x===b));list()};
$('q').oninput=list;$('more').onclick=()=>{all=true;list()};
const api=async(p)=>{const t=(await (await fetch('/api/ping')).json()).token;return (await fetch('/api/'+p,{method:'POST',headers:{'X-TVN':t}})).json()};
$('cat').onclick=async e=>{const b=e.target.closest('[data-i]');if(!b)return;const t=D.tools[b.dataset.i];
 if(inApp&&t.app){window.open(t.app,'_blank');return}
 if(inApp&&(t.jsx||t.mo)){$('note').textContent='Đang chạy...';try{$('note').textContent=(await api(t.jsx?'ps?file='+t.jsx:'mo?app='+t.mo)).thongBao}catch{$('note').textContent='Chưa chạy được. Đóng app rồi mở lại.'}return}
 $('note').innerHTML=`${esc(t.t)}: ${esc(t.cach||'')} ${t.u?`<a href="${esc(t.u)}" target="_blank" rel="noopener">Mở trang của tool</a>`:''}`};
list();
$('rail').innerHTML=D.skills.map(s=>`<article class="skill"><h3>${s[0]}</h3><p>${esc(s[1])}</p><small>${s[2]==='mới tải'?'Mới tải 25/12':'Đã có trong kho'}</small></article>`).join('');
const top1=D.rank[0][1];
$('bars').innerHTML=D.rank.map(r=>`<li><a href="https://github.com/${r[0]}" target="_blank" rel="noopener">${r[0]}</a><i style="transform:scaleX(${r[1]/top1})"></i><span>★ ${r[1].toLocaleString('vi-VN')}</span></li>`).join('');
if(!still){$('bars').className='wait';new IntersectionObserver((e,o)=>{if(e[0].isIntersecting){$('bars').className='';o.disconnect()}},{threshold:.2}).observe($('bars'))}
const KT=D.ktUrl||'';
$('kt').innerHTML=D.kt.map(([n,l])=>`<div><h3>${n}</h3>${l.map(([t,h])=>`<a href="${KT}${h?'#'+h:''}" target="_blank" rel="noopener">${t}</a>`).join('')}</div>`).join('');
/* nút cập nhật */
$('up').onclick=async()=>{const b=$('up');b.textContent='Đang cập nhật...';if(inApp){try{const r=await api('capnhat');b.textContent=r.thongBao;if(r.moi)setTimeout(()=>location.reload(),900);return}catch{b.textContent='Chưa cập nhật được';return}}location.reload()};
const nav=document.querySelector('.nav'),stuck=()=>nav.classList.toggle('stuck',scrollY>40);addEventListener('scroll',stuck,{passive:true});stuck();

/* 5 bản nháp: cùng nội dung, khác bố cục, cảnh, màu, chữ */
const BN={a:'A. Mô hình studio',b:'B. Bản vẽ kỹ thuật',c:'C. Khu đất đồng mức',d:'D. Tìm là ra',e:'E. Trạm điều phối'},BV=document.body.dataset.v||'a';
Object.entries(BN).forEach(([k,n])=>{const a=document.createElement('a');a.href=k==='a'?'index.html':k+'.html';a.textContent=n;if(k===BV)a.className='on';$('chon').append(a)});
if(BV==='d'){const hi=document.querySelector('.intro');hi.querySelector('h1').textContent='Bạn cần làm gì?';hi.querySelector('.cta').replaceWith($('q').parentNode);$('tool').querySelector('.bar')}
if(BV==='e'){const m=(k,n)=>`<aside class="pn ${k}"><h3>${n}<b>${D.jobs[k].length}</b></h3>${D.jobs[k].slice(0,4).map(j=>`<div class="job"><b>${esc(j[0])}</b><small>${esc(j[1])}</small></div>`).join('')}</aside>`;document.querySelector('.hero').insertAdjacentHTML('beforeend',m('can','Cần bạn')+m('chay','Đang chạy'));document.querySelector('.intro h1').textContent='Studio AI của Nho'}

/* mô hình studio: chiếu phối cảnh tự viết; cuộn thì chuyển từ trục đo sang mặt bằng */
const V=document.body.dataset.v||'a',cv=$('model'),g=cv.getContext('2d');let yaw=.62,drag=null,mx=0,t=0,vis=true;
const TAU=Math.PI*2;
function cam(w,h,rx,ry,S,cx0,cy0){const cy=Math.cos(ry),sy=Math.sin(ry),c=Math.cos(rx),s=Math.sin(rx);return(x,y,z)=>{const X=x*cy-z*sy,D=x*sy+z*cy,Y=y*c-D*s,D2=y*s+D*c,k=9/(9+D2);return[cx0+X*k*S,cy0+Y*k*S,D2,k]}}
const col=(base,k)=>`rgb(${base.map(v=>Math.min(255,v*k|0))})`;
const WHITE=[232,238,234],ACC=[232,80,42],BASE=[74,94,87],WOOD=[196,170,132];
function box(P,F,x,y,z,a,h,b,c){const v=[];for(let i=0;i<8;i++)v.push(P(x+(i&1?a:-a),y-(i&2?h:0),z+(i&4?b:-b)));
 [[2,3,7,6,1.06],[4,5,7,6,.7],[0,1,3,2,.82],[0,2,6,4,.6],[1,3,7,5,.92]].forEach(f=>{const p=f.slice(0,4).map(i=>v[i]);F.push({p:[p[0],p[1],p[2],p[3]],c:col(c,f[4]),d:(p[0][2]+p[1][2]+p[2][2]+p[3][2])/4})})}
function paint(F){F.sort((a,b)=>b.d-a.d);for(const f of F){g.beginPath();f.p.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath();g.fillStyle=V==='b'?'#f7f9fc':f.c;g.fill();g.strokeStyle=V==='b'?'#1b4fa0':'#0d121155';g.lineWidth=V==='b'?1:.6;g.stroke()}}
const line=(a,b,c,w=1)=>{g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke()};
function draw(){const w=cv.clientWidth,h=cv.clientHeight,d=Math.min(devicePixelRatio||1,1.5);if(cv.width!==Math.round(w*d)){cv.width=w*d;cv.height=h*d}g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,w,h);
 const k=Math.min(1,Math.max(0,scrollY/(h*.75))),wide=w>860;
 if(V==='c')return topo(w,h,wide,k); if(V==='d'||V==='e')return orb(w,h,wide);
 const P=cam(w,h,+.56+k*.9,yaw+mx*.25-k*.62,wide?Math.min(w*.102,h*.175):w*.165,wide?w*(V==='b'?.64:.67):w*.5,wide?h*.55:h*.77);
 const grid=V==='b'?'#1b4fa022':'#ffffff12';for(let i=-8;i<=8;i++){line(P(i*.45,.3,-3.6),P(i*.45,.3,3.6),grid);line(P(-3.6,.3,i*.45),P(3.6,.3,i*.45),grid)}
 let F=[];box(P,F,0,.3,0,2.15,.12,2.15,BASE);paint(F);F=[];
 const rooms=[['Gemini',-1.35,-1.25],['ChatGPT',1.35,-1.25],['Kho GitHub',1.35,1.25],['Bạn',-1.35,1.25]],Y=.18,labels=[];
 rooms.forEach(([n,x,z],i)=>{box(P,F,x/2,Y,z/2,Math.abs(x)/2,.02,.07,WOOD);
  box(P,F,x,Y,z,.56,.07,.5,WHITE);const sx=Math.sign(x),sz=Math.sign(z),y=Y-.07;
  box(P,F,x+sx*.53,y,z,.03,.34,.5,WHITE);box(P,F,x,y,z+sz*.47,.56,.34,.03,WHITE);
  box(P,F,x+sx*.12,y,z+sz*.14,.2,.11,.11,WOOD);
  [[-.2,-.1],[.14,-.24]].forEach(([a,b])=>box(P,F,x+a*sx,y,z+b*sz,.028,.2,.028,ACC));
  labels.push([P(x+sx*.5,-.42,z+sz*.45),n])});
 box(P,F,0,Y,0,.72,.2,.72,WHITE);
 [[-1,-1],[1,-1],[1,1],[-1,1]].forEach(([a,b])=>box(P,F,a*.64,-.02,b*.64,.025,.82,.025,WOOD));
 for(let i=0;i<7;i++)box(P,F,-.64+i*.213,-.84,0,.022,.045,.66,WOOD);
 [[.3,.35],[-.34,.18],[.05,-.4]].forEach(([a,b])=>box(P,F,a,-.02,b,.03,.22,.03,ACC));
 [[0,-1.8],[-1.85,.1],[1.85,-.1],[.2,1.85]].forEach(([x,z],n)=>{box(P,F,x,Y,z,.02,.2,.02,WOOD);[0,1,2].forEach(j=>box(P,F,x,-.02-j*.11,z,.17-j*.05,.07,.17-j*.05,[120,156,132]))});
 paint(F);
 rooms.forEach(([n,x,z],i)=>{const s=(t*.22+i*.25)%1;line(P(x*.8,.1,z*.8),P(0,-.1,0),'#e8502a55',1.5);const p=P(x*.8*(1-s),.1-.2*s,z*.8*(1-s));g.fillStyle='#ff6a43';g.beginPath();g.arc(p[0],p[1],4,0,TAU);g.fill()});
 labels.push([P(0,-1.22,0),'Claude']);g.font='600 13px "Be Vietnam Pro",sans-serif';g.textAlign='center';
 for(const [p,n] of labels){const m=g.measureText(n).width+18;g.fillStyle='#eef3f0';g.fillRect(p[0]-m/2,p[1]-13,m,24);g.fillStyle='#111614';g.fillText(n,p[0],p[1]+4)}}
function topo(w,h,wide,k){const P=cam(w,h,.75+k*.7,yaw*.6+mx*.3,wide?Math.min(w*.2,h*.34):w*.36,w*.5,h*.68);
 for(let n=0;n<19;n++){g.beginPath();for(let i=0;i<=120;i++){const a=i/120*TAU,r=2.5-n*.125,q=1+.13*Math.sin(3*a+n*.35+t*.35)+.08*Math.sin(5*a-t*.25+n*.2),p=P(Math.cos(a)*r*q*1.25,.5-n*.075,Math.sin(a)*r*q*.8);i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1])}g.closePath();g.fillStyle=n%2?'#dfe3e0':'#e9ebe7';g.fill();g.strokeStyle=n%5?'#1f3f6655':'#1f3f66';g.lineWidth=n%5?1:2;g.stroke()}
 box3(P,0,-.93,0,.16,.26,.16,[232,80,42])}
function box3(P,x,y,z,a,h,b,c){const F=[];box(P,F,x,y,z,a,h,b,c);paint(F)}
function orb(w,h,wide){const dark=V==='e',P=cam(w,h,.35,yaw+mx*.4,dark?Math.min(w*.17,h*.27):Math.min(w*.42,h*.5),w*.5,dark?h*.5:h*.55);
 for(let i=0;i<1100;i++){const y=1-2*(i+.5)/1100,r=Math.sqrt(1-y*y),a=i*2.39996+t*.12,q=.95+.06*Math.sin(t*1.6+i*.04),p=P(Math.cos(a)*r*q,y*q,Math.sin(a)*r*q);g.globalAlpha=(dark?.95:.4)*Math.max(.15,.65-p[2]*.45);g.fillStyle=i%7?(dark?'#ff5a6e':'#2348d8'):(dark?'#ffc39a':'#e8502a');g.beginPath();g.arc(p[0],p[1],Math.max(.4,(dark?1.8:2.2)*p[3]),0,TAU);g.fill()}
 g.globalAlpha=1;[0,1,2].forEach(n=>{g.beginPath();for(let i=0;i<=100;i++){const a=i/100*TAU,p=P(Math.cos(a)*1.35,Math.sin(a)*(n-1)*.55,Math.sin(a)*1.35);i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1])}g.strokeStyle=dark?'#ff8a9555':'#2348d830';g.lineWidth=1;g.stroke();const a=t*(.5+n*.17)+n*2,p=P(Math.cos(a)*1.35,Math.sin(a)*(n-1)*.55,Math.sin(a)*1.35);g.fillStyle=dark?'#ffc39a':'#e8502a';g.beginPath();g.arc(p[0],p[1],5,0,TAU);g.fill()})}
cv.onpointerdown=e=>{drag=e.clientX;cv.setPointerCapture(e.pointerId)};cv.onpointerup=cv.onpointercancel=()=>drag=null;
cv.onpointermove=e=>{mx=e.clientX/innerWidth-.5;if(drag!==null){yaw+=(e.clientX-drag)*.008;drag=e.clientX}draw()};
new IntersectionObserver(e=>vis=e[0].isIntersecting).observe(cv);
let last=0;function tick(ts){requestAnimationFrame(tick);if(!vis||ts-last<33)return;const dt=Math.min(.1,(ts-last)/1000);last=ts;t+=dt;if(drag===null)yaw+=dt*.05;draw()}
addEventListener('resize',draw);addEventListener('scroll',draw,{passive:true});document.fonts.ready.then(draw);draw();if(!still)requestAnimationFrame(tick);
