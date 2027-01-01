/* Arch Nho Phúc: vẽ trang từ window.DL (du-lieu.js công khai, du-lieu-rieng.js chỉ trong app) */
const DL=window.DL,$=i=>document.getElementById(i),inApp=location.hostname==='127.0.0.1';
/* trang của tool: chạy ngay trong trình duyệt. Xem ngoài web GitHub/app (bản claude.ai) thì trỏ về web GitHub */
const GOC=inApp||/github\.io$|pages\.dev$|^localhost$/.test(location.hostname)?'':'https://archnhophuc.pages.dev/';
/* trên web, tool của mình mở ngay trong thẻ đang xem để nút quay lại dùng được; app và bản xem thử thì mở cửa sổ riêng */
const CUNG=!inApp&&!GOC;
/* TỪ ĐỒNG NGHĨA cho ô gõ (chạy tại chỗ, không AI). Viết không dấu: gõ có dấu hay không đều khớp. Mỗi dòng là một ý; thêm từ mới vào đúng dòng. */
const DONGNGHIA=['gui|chuyen|truyen|chia se|share|send|chep|copy|dua qua|ban qua',
'doi|chuyen|chuyen doi|convert|xuat|bien',
'file|tep|tap tin|du lieu|thu muc|folder|tai lieu',
'may khac|may tinh khac|laptop|pc|may ban|dien thoai',
'nen|giam dung luong|giam kich thuoc|lam nhe|bop|thu nho|compress|zip',
'ghep|gop|noi|dinh|merge|hop nhat','tach|cat|chia|split|trich',
'khoi phuc|cuu|phuc hoi|lay lai|recover|sua','hong|loi|mat|xoa|bi xoa|xoa nham|khong mo duoc|corrupt',
'doc to|doc thanh tieng|nghe|giong doc|tts|doc sach','dich|chuyen ngu|translate|anh viet|tieng viet',
'mp3|am thanh|nhac|audio|ghi am|tach tieng','video|mp4|mov|clip|phim',
'anh|hinh|photo|image|jpg|jpeg|png|heic|webp','pdf|acrobat','word|docx|van ban',
'sketchup|su|skp|skb|dae|mo hinh 3d','photoshop|pts|psd','go|van|mdf|lumber','gia|bao gia|don gia',
'tai|download|tai ve','cap nhat|update','lich|thoi khoa bieu|schedule|calendar','chup|camera|chup anh','tien|no|an uong|cong no'].map(x=>x.split('|'));
const BOQUA=new Set('toi minh muon can cho cai tool cong cu giup lam de sang qua thanh ra va the nao dung cach mot cua o den khac voi bi duoc roi nhe'.split(' '));
const trang=t=>t.app||({khoiphuc:'khoi-phuc/index.html',chuyenthumuc:'gui-file.html',dichsach:'dich-sach.html'}[t.mo]||'');
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
if(!DL.rieng)document.body.classList.add('cong');
{const T=$('top'),B=T.querySelector('.ba'),mo=v=>{T.classList.toggle('mo',v);B.setAttribute('aria-expanded',v)};
B.onclick=()=>mo(!T.classList.contains('mo'));
T.addEventListener('click',e=>{if(e.target.closest('a,.brand'))mo(false)});
addEventListener('pointerdown',e=>{if(!T.contains(e.target))mo(false)},true);
addEventListener('keydown',e=>{if(e.key==='Escape'&&T.classList.contains('mo')){e.stopImmediatePropagation();mo(false);B.focus()}},true);
matchMedia('(max-width:900px)').addEventListener('change',()=>mo(false))}
/* Phúc 25.12: Studio AI chỉ chứa công cụ chạy được ngay từ đây (không widget, trang theo dõi, kho ảnh, tra gỗ); tool SketchUp/Photoshop không hiện ở đâu. Lọc cả ở đây vì app đã cài còn giữ du-lieu-rieng.js cũ (nút Cập nhật không ghi đè). */
const BO=DL.tools.filter(t=>!['ps','su','dt','trang','kho'].includes(t.n)&&!/photoshop|sketchup|\.rb|brush|^tra gỗ/i.test(t.t));
const TOOLS=inApp?BO:BO.filter(t=>!['script','kho'].includes(t.n));
const CAN=DL.jobs.can,XONG=DL.jobs.xong.slice(0,4),B=DL.bia||[];
if(!B.length)document.body.classList.add('khonganh');
$('h1').innerHTML=DL.rieng&&CAN.length?CAN.length+' việc<br>đang chờ bạn':'Mọi công cụ<br>của Nho';
$('pick').innerHTML=CAN.map((j,i)=>`<a href="#j${i}" data-j="${i}">${esc(j[0])}</a>`).join('');
$('ais').innerHTML=DL.ai.filter(a=>a.u).map(a=>`<a href="${esc(a.u)}" target="_blank" rel="noopener">${esc(a.n)}</a>`).join('');
$('luc').textContent=DL.luc;
const HOI={'Bật trang web công khai':['Vào Settings, Pages, chọn nhánh main.',['Đã bật','Chỉ mình từng bước']],'Chạy thử app trên máy Windows':['Mở app Studio AI trên máy Windows rồi báo kết quả.',['Chạy được','Có lỗi (ghi ở dưới)','Chưa thử, hướng dẫn lại']],'Gửi lịch thi và thời khóa biểu':['Gửi lịch thi và thời khóa biểu để xếp vào Google Calendar.',['Mình gửi file trong chat','Để sau']]};
$('jobs').innerHTML=CAN.map((j,i)=>{const [cau,chon]=HOI[j[0]]||[j[1],['Làm tiếp','Để sau']];return `<div class="v" id="j${i}"><button class="j" type="button" aria-expanded="false"><b>${esc(j[0])}</b><small>${esc(j[1])}</small><em>Chờ bạn</em></button><div class="jb"><p>${esc(cau)}</p>${j[4]?`<p>Vị trí: <a href="${esc(j[4])}" target="_blank" rel="noopener">${esc(j[5])}</a></p>`:''}<div class="op">${chon.map(c=>`<button type="button" aria-pressed="false">${esc(c)}</button>`).join('')}</div><textarea rows="3" aria-label="Lời nhắn cho Claude" placeholder="Làm gì tiếp, xem gì tiếp?"></textarea><button class="btn ok" type="button">OK, gửi Claude</button><span class="st" role="status"></span></div></div>`}).join('')+XONG.map(j=>`<div class="j done"><b>${esc(j[0])}</b><small>${esc(j[1])}</small><em>Đã xong</em></div>`).join('');
const KINDS=['Tất cả',...new Set(TOOLS.map(t=>t.g))];
$('tn').textContent=`${TOOLS.length} mục. Bấm một dòng, rồi bấm Mở.`;
$('chips').innerHTML=KINDS.map((k,i)=>`<button type="button" aria-pressed="${!i}" data-k="${esc(k)}">${esc(k)}</button>`).join('');
$('rows').innerHTML=TOOLS.map((t,i)=>{const run=inApp&&(t.app||t.jsx||t.mo),pg=inApp?'':trang(t),web=/^https:/.test(t.u||'')&&!pg;return `<article class="row" id="t${i}" data-k="${esc(t.g)}"><div class="head"><div class="info"><button class="ten" type="button" aria-expanded="false"><b>${esc(t.t)}</b><small>${esc(t.g)}</small></button><div class="act"><p>${run||web||pg?'':esc(t.cach||'Chỉ mở được trong app Windows.')}</p>${pg?`<a class="btn" href="${esc(GOC+pg)}"${CUNG?'':' target="_blank" rel="noopener"'}>Mở</a>`:''}${run?`<button class="btn chay" type="button" data-i="${i}">Mở</button>`:''}${web?`<a class="btn${run?' line':''}" href="${esc(t.u)}" target="_blank" rel="noopener">${run?'Trang của tool':'Mở'}</a>`:''}</div></div><span class="pic">${t.anh?`<img src="anh/tool/${esc(t.anh)}" alt="Màn hình ${esc(t.t)}" loading="lazy">`:`<span class="noimg">${esc(t.t)}<small>chưa có ảnh chụp</small></span>`}</span><span class="txt">${esc(t.d)}</span></div></article>`}).join('');
/* Portfolio: bấm một dòng mới tải ảnh; app/bản claude.ai thiếu ảnh thì lấy từ web */
const PFW='https://archnhophuc.pages.dev/',PFL=DL.pf||[];
window.pfLoi=i=>{if(!i.src.startsWith(PFW))i.src=PFW+'anh/pf/'+i.dataset.f};
const anhPf=(f,n)=>`data-f="${esc(f)}" alt="${esc(n)}" onerror="pfLoi(this)"`;
/* Portfolio (bản ghép Phúc duyệt 25.12): thanh kéo 4 nấc + toàn cảnh + bấm ảnh thì hàng tách ra, mở đồ án tại chỗ */
const pf={mo:null};
{const S=$('pfs'),P=$('pfp'),K=$('pfk'),R=K.querySelector('input'),N=K.querySelector('div'),MOTA=DL.pfMota||{};
const MUC=['Toàn cảnh','Mọi ảnh','Vừa','Lớn'];let muc=2,mo=null,chon=0,rongCu=0;
const A=[],T=[],nap=(m,to)=>{const f=(to?'':'nho/')+m.dataset.g;if(m.dataset.f===f||(!to&&m.dataset.f===m.dataset.g))return;m.dataset.f=f;m.src='anh/pf/'+f};
PFL.forEach(([ten,l],i)=>{l.forEach((ten_anh,n)=>{const b=document.createElement('button');b.type='button';b.className='pfa';b.setAttribute('aria-label',ten+', ảnh '+(n+1));
  const m=document.createElement('img');m.alt='';m.loading='lazy';m.dataset.g=ten_anh;m.onerror=()=>pfLoi(m);b.append(m);b.onpointerenter=()=>A.forEach(a=>{if(a.i===i&&!a.m.dataset.f)nap(a.m)});S.append(b);A.push({el:b,m,i,n});b.onclick=()=>mo===i&&chon===n?xem():bam(i,n)});
 const t=document.createElement('div');t.className='pft';t.textContent=ten;S.append(t);T.push(t)});
const dat=(el,r,an)=>{el.style.transform=`translate(${r[0]}px,${r[1]}px)`;el.style.width=r[2]+'px';el.style.height=r[3]+'px';el.classList.toggle('an',!!an);el.tabIndex=an?-1:0;const m=el.firstChild;if(!an&&!m.dataset.f)nap(m)}; /* ảnh đang ẩn thì chưa tải (đỡ khoảng 3 MB lúc mở trang) */
function xep(){const W=S.clientWidth;if(!W||!PFL.length)return 0;const hep=W<640,g=hep?10:24;rongCu=W;
 const cot=[hep?2:3,hep?3:6,hep?2:3,hep?1:2][muc],w=(W-g*(cot-1))/cot,nho=(w-16)/5,
   cover=muc==0&&!hep?Math.min(w*.68,Math.max(110,(innerHeight-330)/3)):w*.68,
   o=muc==1?A:PFL.map((_,i)=>A.find(a=>a.i==i&&a.n==0)),cao=muc==0?cover+nho+44:muc==1?w*.8:cover+40,hang=Math.ceil(o.length/cot),
   sau=mo===null?-1:Math.floor(o.findIndex(a=>a.i==mo&&(muc!=1||a.n==chon))/cot),cua=mo===null?[]:A.filter(a=>a.i==mo),phu=cua.filter(a=>a.n!=chon);
 /* ngăn mở: ảnh lớn giữ đúng tỷ lệ (không cắt), chữ và ảnh nhỏ bên phải (điện thoại: bên dưới) */
 const rong=hep?W:Math.round(W*.64),caoToiDa=Math.max(240,Math.min(rong*.72,innerHeight-190)),lonA=cua.find(a=>a.n==chon);
 const tl=lonA&&lonA.m.naturalWidth?lonA.m.naturalWidth/lonA.m.naturalHeight:1.5,aw=Math.min(rong,caoToiDa*tl),lon=aw/tl,ben=hep?0:rong+g+8,bw=hep?W:W-ben;
 const tc=hep?4:bw<300?3:4,tw=(bw-8*(tc-1))/tc,th=tw*.75;let chu=0;
 if(mo!==null){P.querySelector('h3').textContent=PFL[mo][0];P.querySelector('small').textContent=cua.length+' ảnh';P.querySelector('p').textContent=MOTA[PFL[mo][0]]||'';P.style.width=bw+'px';chu=P.offsetHeight+14}
 const cotAnh=chu+Math.ceil(phu.length/tc)*(th+8),cuoi=hep?lon+cotAnh:Math.max(lon,cotAnh),ngan=mo===null?0:cuoi+g+16,
   top=h=>h*(cao+g)+(sau>=0&&h>sau?ngan:0),py=sau<0?0:top(sau)+cao+g,thay=new Set();
 o.forEach((a,j)=>{if(a.i==mo)return;thay.add(a);nap(a.m,muc==3);dat(a.el,[(j%cot)*(w+g),top(Math.floor(j/cot)),w,muc==1?cao:cover])});
 PFL.forEach((q,i)=>{const t=T[i],x=(i%cot)*(w+g),y=top(Math.floor(i/cot));
  if(muc==1){t.classList.add('an');return}
  t.classList.remove('an');t.classList.toggle('dang',i==mo);t.style.transform=`translate(${x}px,${y+(muc==0?cover+nho+10:cover+8)}px)`;t.style.width=w+'px';
  if(i==mo)return;
  A.filter(a=>a.i==i&&a.n>0).forEach((a,n)=>{const hien=muc==0&&n<5;dat(a.el,hien?[x+n*(nho+4),y+cover+4,nho,nho]:[x+w*.1,y+cover*.1,w*.8,cover*.8],!hien);thay.add(a)})});
 A.forEach(a=>{a.el.classList.remove('to','lon');a.el.setAttribute('aria-label',PFL[a.i][0]+', ảnh '+(a.n+1));if(a.i==mo||thay.has(a))return;const x=(a.i%cot)*(w+g),y=top(Math.floor(a.i/cot));dat(a.el,[x+w*.1,y+cover*.1,w*.8,cover*.8],true)});
 cua.forEach(a=>{a.el.classList.add('to');if(a.n==chon){a.el.classList.add('lon');a.el.setAttribute('aria-label',PFL[a.i][0]+', ảnh '+(a.n+1)+', xem lớn');nap(a.m,true);a.m.loading='eager';dat(a.el,[0,py,aw,lon]);if(!a.m.naturalWidth)a.m.addEventListener('load',xep,{once:true})}
  else{const j=phu.indexOf(a);dat(a.el,[ben+(j%tc)*(tw+8),py+(hep?lon:0)+chu+Math.floor(j/tc)*(th+8),tw,th])}});
 P.classList.toggle('mo',mo!==null);P.inert=mo===null;if(mo!==null)P.style.transform=`translate(${ben}px,${hep?py+lon+10:py}px)`;
 S.style.height=(hang*(cao+g)+ngan)+'px';
 [...N.children].forEach((b,i)=>b.setAttribute('aria-pressed',i==muc));R.value=muc;pf.mo=mo;xep0=py;return py}
const cuon=y=>scrollTo({top:Math.max(0,S.getBoundingClientRect().top+scrollY+y-document.querySelector('.top').offsetHeight-12),behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});
/* link riêng từng đồ án: #do-an/<tên-không-dấu>[/<ảnh thứ n>] */
const SLUG=[];PFL.forEach(([ten])=>{const g=ten.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/gi,'d').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');let s=g,k=1;while(SLUG.includes(s))s=g+'-'+ ++k;SLUG.push(s)});
const ghiHash=()=>{if(mo===null&&!location.hash.startsWith('#do-an/'))return;try{history.replaceState(history.state,'',mo===null?location.pathname+location.search:'#do-an/'+SLUG[mo]+(chon?'/'+(chon+1):''))}catch{}};
const CL=P.querySelector('.chep'),OL=P.querySelector('.pfl');let hen;
const boChep=()=>{clearTimeout(hen);CL.textContent='Chép link';OL.hidden=true};
CL.onclick=async()=>{const u='https://archnhophuc.pages.dev/#do-an/'+SLUG[mo];boChep();try{await navigator.clipboard.writeText(u);CL.textContent='Đã chép';hen=setTimeout(boChep,1600);if(mo!==null)xep()}catch{OL.value=u;OL.hidden=false;xep();OL.focus();OL.select()}};
function bam(i,n){if(mo===i){chon=n;xep();ghiHash();return}boChep();mo=i;chon=n;cuon(xep());ghiHash()}
/* mở từ link: tới thẳng chỗ, giữ vị trí tới khi trang xếp xong (ảnh, phông chữ) hoặc người xem tự thao tác */
function ghim(){const SK=['wheel','touchstart','pointerdown','keydown'],t0=performance.now();let het=false;const thoi=()=>{het=true;SK.forEach(s=>removeEventListener(s,thoi,true))};SK.forEach(s=>addEventListener(s,thoi,true));
 const lap=()=>{if(het||mo===null||performance.now()-t0>3000)return thoi();const y=Math.max(0,Math.min(document.documentElement.scrollHeight-innerHeight,S.getBoundingClientRect().top+scrollY+xep0-document.querySelector('.top').offsetHeight-12));if(Math.abs(scrollY-y)>2)scrollTo({top:y,behavior:'instant'});requestAnimationFrame(lap)};lap()}
let xep0=0;
function tuHash(){const m=location.hash.match(/^#do-an\/([^/]+)(?:\/(\d+))?\/?$/);if(!m)return;const i=SLUG.indexOf(m[1].toLowerCase());if(i<0)return;const n=+m[2]||1;
 if(document.body.classList.contains('veil')){veil(false);q.blur()}
 boChep();mo=i;chon=n>0&&n<=PFL[i][1].length?n-1:0;xep();ghiHash();if(X.open)veXem();else ghim()}
/* khung xem ảnh lớn */
const X=$('pfx'),XA=X.querySelector('img'),XN=X.querySelector('b'),XS=X.querySelector('span');
const tai=(m,f)=>{m.dataset.f=f;m.onerror=()=>pfLoi(m);m.src='anh/pf/'+f};
function veXem(){if(mo===null){X.close();return}const [ten,l]=PFL[mo],so=l.length;XN.textContent=ten;XS.textContent=(chon+1)+' / '+so;XA.alt=ten+', ảnh '+(chon+1);if(XA.dataset.f!==l[chon])tai(XA,l[chon]);tai(new Image(),l[(chon+1)%so]);tai(new Image(),l[(chon+so-1)%so])}
function xem(){if(document.body.classList.contains('tatanh'))return;veXem();document.documentElement.classList.add('khoa');X.showModal()}
const lat=d=>{const so=PFL[mo][1].length;chon=(chon+d+so)%so;xep();ghiHash();veXem()};
X.querySelector('.x').onclick=()=>X.close();X.querySelector('.tr').onclick=()=>lat(-1);X.querySelector('.sa').onclick=()=>lat(1);
X.addEventListener('close',()=>{document.documentElement.classList.remove('khoa');const a=A.find(a=>a.i===mo&&a.n===chon);if(a)a.el.focus({preventScroll:true})});
/* đang mở khung: phím chỉ dành cho khung (Esc không đóng đồ án, không kéo bình phong) */
addEventListener('keydown',e=>{if(!X.open)return;e.stopImmediatePropagation();if(e.key==='Escape'){e.preventDefault();X.close()}else if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();lat(e.key==='ArrowLeft'?-1:1)}},true);
/* vuốt ngang để đổi ảnh; hai ngón (phóng) hoặc đang phóng to thì bỏ qua */
let vuot=null;X.addEventListener('pointerdown',e=>{vuot=e.isPrimary&&!e.target.closest('button')&&!(window.visualViewport&&visualViewport.scale>1.05)?[e.clientX,e.clientY]:null});
X.addEventListener('pointercancel',()=>vuot=null);X.addEventListener('pointerup',e=>{if(!vuot||!e.isPrimary)return;const x=e.clientX-vuot[0],y=e.clientY-vuot[1];vuot=null;if(Math.abs(x)>50&&Math.abs(x)>Math.abs(y))lat(x<0?1:-1)});
addEventListener('hashchange',tuHash);
const dong=()=>{boChep();mo=null;xep();ghiHash()},doi=v=>{muc=+v;const y=xep();if(mo!==null)cuon(y)};
MUC.forEach((t,i)=>{const b=document.createElement('button');b.type='button';b.textContent=t;b.onclick=()=>doi(i);N.append(b)});
R.oninput=()=>doi(R.value);P.querySelector('.dong').onclick=dong;
/* Esc khi đang mở đồ án: chỉ đóng đồ án, không kéo bình phong lại */
addEventListener('keydown',e=>{if(e.key==='Escape'&&mo!==null&&!document.body.classList.contains('veil')){e.stopImmediatePropagation();dong()}},true);
new ResizeObserver(()=>{if(S.clientWidth!==rongCu)xep()}).observe(S);xep();requestAnimationFrame(()=>requestAnimationFrame(()=>S.classList.add('chay')));
Object.assign(pf,{bam,dong,doi,tuHash})}
const REPO=DL.repo||[],so=v=>v.toLocaleString('vi-VN');
const NHOM=[...new Set(REPO.map(r=>r[4]))];
const veRepo=()=>{const mx=Math.max(1,...REPO.map(r=>r[1]));$('reps').innerHTML=NHOM.map(g=>{const L=REPO.map((r,i)=>[r,i]).filter(x=>x[0][4]===g).sort((a,b)=>b[0][1]-a[0][1]);return `<div class="nhom"><h3>${esc(g)}<small>${L.length} repo</small></h3><div>${L.map(([[n,sao,d,x],i])=>`<a class="rp" id="r${i}" href="https://github.com/${esc(n)}" target="_blank" rel="noopener" title="${esc(n)}: ${so(sao)} sao"><b>${esc(n.split('/')[1])}<small>${esc(n.split('/')[0])}</small></b><span class="bar"><s style="width:${Math.max(1,sao/mx*100).toFixed(1)}%"></s><i>★ ${so(sao)}</i></span><span>${esc(d)}</span></a>`).join('')}</div></div>`}).join('')};veRepo();
/* số sao: một lệnh tìm công khai của GitHub, nhớ 24 giờ; lỗi thì giữ số chụp */
const saoMoi=c=>{let doi=0;REPO.forEach(r=>{const v=c.sao[r[0]];if(typeof v==='number'){r[1]=v;doi++}});if(!doi)return;veRepo();const n=new Date(c.t);$('sn').textContent=`Số sao lấy ngày ${n.getDate()}/${n.getMonth()+1}.`};
const laySao=async()=>{try{const c=JSON.parse(localStorage.getItem('sao-repo'));if(c&&Date.now()-c.t<864e5){saoMoi(c);return}}catch{}
try{const r=await fetch('https://api.github.com/search/repositories?q='+REPO.map(x=>'repo:'+x[0]).join('+')+'&per_page=100',{signal:AbortSignal.timeout(8000)});if(!r.ok)return;const c={t:Date.now(),sao:{}};(await r.json()).items.forEach(x=>c.sao[REPO.find(y=>y[0].toLowerCase()===x.full_name.toLowerCase())?.[0]]=x.stargazers_count);saoMoi(c);try{localStorage.setItem('sao-repo',JSON.stringify(c))}catch{}}catch{}};
if(REPO.length){const o=new IntersectionObserver(e=>{if(e.some(x=>x.isIntersecting)){o.disconnect();laySao()}},{rootMargin:'600px'});o.observe($('repo'))}
$('kt').innerHTML=(DL.kt||[]).map(([n,l])=>`<div><h3>${esc(n)}</h3>${l.map(([t,h])=>`<a href="${esc(DL.ktUrl||'')}${h?'#'+esc(h):''}" target="_blank" rel="noopener">${esc(t)}</a>`).join('')}</div>`).join('');
const D=[...PFL.map(([n],i)=>({n,d:'portfolio đồ án',g:'Đồ án',id:'p'+i,u:''})),...TOOLS.map((t,i)=>({n:t.t,d:t.d+' '+t.g,g:'Tool',img:t.anh,k:t.k||'',id:'t'+i,u:inApp&&(t.app||t.jsx||t.mo)?'':t.u})),...REPO.map(([n,s,d],i)=>({n,d,g:'Repo',id:'r'+i,u:'https://github.com/'+n})),...CAN.map((j,i)=>({n:j[0],d:j[1],g:'Việc',id:'j'+i,u:''})),...DL.ai.filter(a=>a.u).map(a=>({n:a.n,d:a.v+' tro ly ai',g:'Trợ lý',id:'top',u:a.u}))];
/* [tên, mô tả, trang, từ khóa] */
const LAM=[['Mục PDF','Mọi công cụ PDF ở một chỗ','pdf.html','pdf|muc pdf|cong cu pdf|anh bia pdf|bia pdf|thumbnail pdf'],
['Nén file xuống đúng số MB','Ảnh, PDF, gửi cho Claude','doi-nen.html#nen','nen|giam dung luong|mb|claude|portfolio'],
['Video, ghi âm sang MP3','Lấy tiếng từ video','doi-nen.html#doi/mp3','mp3|video|ghi am|am thanh'],
['Đổi và nén ảnh','JPG, PNG, WebP, HEIC','doi-nen.html#doi/anh','doi anh|jpg|png|heic|webp|nen anh'],
['Nén PDF','Giảm dung lượng một file PDF','doi-nen.html#doi/nen-pdf','nen pdf'],
['Ghép PDF','Nhiều PDF thành một','doi-nen.html#doi/ghep-pdf','ghep|gop|noi pdf'],
['Tách PDF','Lấy vài trang ra','doi-nen.html#doi/tach-pdf','tach|cat pdf|trich trang'],
['Ảnh thành PDF','Gộp ảnh vào một PDF','doi-nen.html#doi/anh-pdf','anh sang pdf|anh thanh pdf|jpg sang pdf'],
['PDF thành ảnh','Mỗi trang một ảnh','doi-nen.html#doi/pdf-anh','pdf sang anh|pdf thanh anh|pdf sang jpg'],
['SketchUp (SKP) sang DAE','Không cần mở SketchUp','doi-nen.html#skp','skp|skb|dae|sketchup'],
['Đọc to tài liệu','PDF, Word, chữ dán vào','doc-to.html','doc to|doc sach|nghe|giong doc'],
['Gửi file sang máy khác','Thẳng giữa hai máy, file nặng cũng được','gui-file.html','gui file|chuyen file|chuyen du lieu|chia se file|gui thu muc|chuyen thu muc|copy sang may khac|send file'],
['Sắp trang PDF','Đổi thứ tự, xoay, bỏ trang','doi-nen.html#doi/sap-pdf','sap trang|sap xep trang|thu tu trang|doi thu tu|xoay trang|xoay pdf|xoa trang|bo trang'],
['Đánh số trang PDF','Số trang, chữ mờ, nhiều trang trên một tờ','doi-nen.html#doi/sap-pdf','danh so trang|so trang|chu mo|watermark|dong dau|ban nhap|nhieu trang|mot to|2 trang|4 trang'],
['Tỷ lệ bản vẽ','Quy đổi, đổi tỷ lệ, vừa khổ giấy','ty-le.html','ty le|ti le|scale|kho giay|quy doi|phong to|thu nho ban ve'],
['Bản đồ hiện trạng','Phân tích khu đất, khối địa hình','ban-do.html','ban do hien trang|hien trang|phan tich khu dat|site analysis|site plan|dia hinh|dong muc|trieu cuong|thoi gian tiep can|nang gio|groundatlas'],
['Đo ảnh','2 điểm, nhập số đúng, khóa tỉ lệ rồi đo','do-anh.html','do anh|thuoc do|scale anh|do kich thuoc|do khoang cach|do tren anh|do ban ve|can ty le anh|can ti le anh|do dai'],
['Lưu địa điểm','Lưu chỗ đang đứng, mở Google Maps','quan-an.html','luu dia diem|dia diem|quan an|luu quan|quan ngon|dia diem an|an gi|ban do quan|google maps|luu vi tri|quan cafe|quan com|quan pho'],
['Điền form','Một nút điền sẵn câu trả lời vào biểu mẫu web','dien-form.html','dien form|dien bieu mau|tu dien|google form|bieu mau|dang ky|autofill|dien tu dong|dien don'],
['Khôi phục file hỏng','Đoán loại thật, tạo bản khôi phục','khoi-phuc/index.html','khoi phuc|file hong|file loi|recover|mat file|cuu anh|bi xoa|xoa nham|the nho']];
/* MỞ NHANH: 4 ô dưới tiêu đề. Mỗi công cụ nhận ra bằng trang nó mở; lịch sử chỉ nằm trong máy (vua-dung). */
const khoa=t=>t.app||trang(t)||(inApp&&(t.mo||t.jsx))||(/^https:/.test(t.u||'')?t.u:'');
const NHANH=new Map(LAM.map(([n,d,tr])=>[tr,[n,d]]));TOOLS.forEach(t=>{const k=khoa(t);if(k&&!NHANH.has(k))NHANH.set(k,[t.t,t.g])});
const DAU=[['doi-nen.html','Đổi file và nén','Nén, đổi đuôi, ghép PDF'],['gui-file.html','Gửi file sang máy khác','Thẳng giữa hai máy'],['doc-to.html','Đọc to','PDF, Word, chữ dán vào'],['khoi-phuc/index.html','Khôi phục file','Cứu file bị hỏng']];
DAU.forEach(([k,n,d])=>NHANH.set(k,[n,d]));
const daDung=()=>{try{const a=JSON.parse(localStorage.getItem('vua-dung'));return Array.isArray(a)?a:[]}catch{return []}};
function ghiDung(k){if(CUNG&&k&&!/^https:/.test(k))try{sessionStorage.setItem('cho',scrollY)}catch{}if(!NHANH.has(k))return;try{localStorage.setItem('vua-dung',JSON.stringify([k,...daDung().filter(x=>x!==k)].slice(0,8)))}catch{}setTimeout(veNhanh)} /* vẽ lại sau, để liên kết đang bấm còn kịp mở */
function veNhanh(){const cu=daDung().filter(k=>NHANH.has(k)),B=$('nhanh');B.firstElementChild.textContent=cu.length?'Vừa dùng':'Mở nhanh';
B.lastElementChild.replaceChildren(...[...new Set([...cu,...DAU.map(x=>x[0])])].slice(0,4).map(k=>{const [n,d]=NHANH.get(k),i=inApp?TOOLS.findIndex(t=>(t.mo||t.jsx)&&khoa(t)===k):-1,e=document.createElement(i<0?'a':'button');
e.innerHTML=`<b>${esc(n)}</b><span>${esc(d)}</span>`;
if(i<0){e.href=/^https:/.test(k)?k:GOC+k;if(!CUNG||/^https:/.test(k))e.target='_blank';e.rel='noopener';e.onclick=()=>ghiDung(k)}else{e.type='button';e.onclick=()=>{show('t'+i);document.querySelector('#t'+i+' .chay').click()}}
return e}))}
veNhanh();
$('rows').addEventListener('click',e=>{const a=e.target.closest('.act a');if(a)ghiDung(khoa(TOOLS[+a.closest('.row').id.slice(1)]))});
const f=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/gi,'d').toLowerCase(),q=document.getElementById('q'),h=document.getElementById('hits');let L=[],k=0;
function show(id){if(/^p\d+$/.test(id)){pf.bam(+id.slice(1),0);return}const e=document.getElementById(id);if(!e)return;if(e.hidden)loc('Tất cả');if(e.classList.contains('row')&&!moNgay(e))open_(e,true);if(e.classList.contains('v'))moViec(e,true);e.scrollIntoView();e.classList.remove('flash');void e.offsetWidth;e.classList.add('flash')}
/* nút mở của dòng tool: bấm dòng thì nút Mở hiện ngay dưới tên (Phúc, 26.12.2026, thay cho "bấm là mở luôn") */
function moNgay(r){return r.querySelector('.act .chay')||[...r.querySelectorAll('.act a')][0]}
function open_(r,v){r.classList.toggle('open',v);r.querySelector('.ten').setAttribute('aria-expanded',r.classList.contains('open'))}
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches,muot=fn=>document.startViewTransition&&!calm?document.startViewTransition(fn):fn();
document.querySelectorAll('.row .head').forEach(b=>b.onclick=e=>{if(e.target.closest('.act'))return;const r=b.parentNode;r.style.viewTransitionName='dong';const t=muot(()=>open_(r));const x=()=>r.style.viewTransitionName='';t&&t.finished?t.finished.finally(x):x()});
const loc=k=>{document.querySelectorAll('.chips button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.k===k));document.querySelectorAll('.row').forEach(r=>r.hidden=k!=='Tất cả'&&r.dataset.k!==k)};
document.querySelectorAll('.chips button').forEach(b=>b.onclick=()=>muot(()=>loc(b.dataset.k)));
const na=[...document.querySelectorAll('.top nav a[href^="#"]')];addEventListener('scroll',()=>{let c='';na.forEach(a=>{if(document.querySelector(a.hash).getBoundingClientRect().top<innerHeight*.4)c=a.hash});na.forEach(a=>a.classList.toggle('on',a.hash===c))},{passive:true});
const d=new Date(),ngay=Math.floor((d.getTime()-d.getTimezoneOffset()*6e4)/864e5),p=+new URLSearchParams(location.search).get('bia')||0,[anh,ten,cu]=B.length?B[(ngay+p)%B.length]:['','',null],k4=(DL.khung||{})[anh]||cu; /* khung cắt lấy từ du-lieu.js: app đã cài còn giữ danh sách bìa cũ trong du-lieu-rieng.js */
/* ảnh bìa liền một tấm, không cắt dải (Phúc, 26.12.2026) */
const o=document.querySelector('.ob i'),vua=m=>{const [cx,cy,cw,ch]=k4||[0,0,1,1],r=m.naturalWidth*cw/(m.naturalHeight*ch),W=546,H=W/r,IW=W/cw,IH=H/ch;o.style.cssText=`--w:${W}px;--h:${H}px;--l:${-cx*IW}px`;const g=o.firstElementChild;g.style.width=IW+'px';g.style.height=IH+'px';g.style.bottom=-(1-cy-ch)*IH+'px'};const m0=o.firstElementChild;m0.addEventListener('load',()=>vua(m0));
if(anh)document.querySelectorAll('.ob img,.cv img').forEach(i=>i.src='anh/bia/'+anh);document.querySelector('.cap').textContent=ten;document.querySelector('.cv figcaption').textContent=ten+' · đồ án của bạn';document.querySelector('.cv img').alt=ten;
const mo=()=>{document.body.classList.add('gone');setTimeout(()=>{veil(false);document.body.classList.remove('gone')},calm?0:650)};
const cv=document.getElementById('net'),cx=cv.getContext('2d'),nho=devicePixelRatio||1;let kieu='chi',truoc=null,dai=0;
const co=()=>{const c=document.createElement('canvas');c.width=cv.width;c.height=cv.height;if(c.width)c.getContext('2d').drawImage(cv,0,0);cv.width=innerWidth*nho;cv.height=innerHeight*nho;cx.setTransform(1,0,0,1,0,0);if(c.width)cx.drawImage(c,0,0);cx.setTransform(nho,0,0,nho,0,0);cx.strokeStyle=cx.fillStyle='#222';cx.lineCap='round'};addEventListener('resize',co);co();
const r=n=>(Math.random()-.5)*n,ke=(a,b,c,d,w,m)=>{cx.globalAlpha=m;cx.lineWidth=w;cx.beginPath();cx.moveTo(a,b);cx.lineTo(c,d);cx.stroke()};
const NET={chi:(a,b,x,y)=>{for(let i=0;i<3;i++)ke(a+r(3),b+r(3),x+r(3),y+r(3),.7,.3)},
dut:(a,b,x,y,l,s)=>{for(let t=0;t<l;t+=2){if((s+t)%18<10){const u=t/l,v=Math.min(1,(t+2)/l);ke(a+(x-a)*u,b+(y-b)*u,a+(x-a)*v,b+(y-b)*v,1.3,.75)}}},
rung:(a,b,x,y,l)=>{let px=a,py=b;for(let t=4;t<l+4;t+=4){const u=Math.min(1,t/l),nx=a+(x-a)*u+r(5),ny=b+(y-b)*u+r(5);ke(px,py,nx,ny,1,.65);px=nx;py=ny}},
gach:(a,b,x,y,l,s)=>{for(let t=(7-s%7)%7;t<l;t+=7){const u=t/l,i=a+(x-a)*u,j=b+(y-b)*u,h=9+r(6);ke(i-h,j+h,i+h,j-h,.7,.45)}},
cham:(a,b,x,y,l)=>{for(let i=0;i<l/3;i++){const u=Math.random();cx.globalAlpha=.55;cx.beginPath();cx.arc(a+(x-a)*u+r(16),b+(y-b)*u+r(16),Math.random()*1.3+.3,0,7);cx.fill()}}};
const mn=document.getElementById('mn');mn.querySelector('button').onclick=e=>{const m=mn.classList.toggle('mo');e.currentTarget.setAttribute('aria-expanded',m)};
addEventListener('pointerdown',e=>{truoc=document.body.classList.contains('veil')&&e.button===0&&!e.target.closest('a,button,input')?[e.clientX,e.clientY]:null;if(truoc)e.preventDefault()});
addEventListener('pointercancel',()=>truoc=null);
addEventListener('pointermove',e=>{if(!truoc||!(e.buttons&1)||!document.body.classList.contains('veil')){truoc=null;return}const x=e.clientX,y=e.clientY;const l=Math.hypot(x-truoc[0],y-truoc[1]);if(l<4)return;NET[kieu](truoc[0],truoc[1],x,y,l,Math.floor(dai));dai+=l;truoc=[x,y]});
addEventListener('pointerup',()=>truoc=null);
document.querySelectorAll('.but button').forEach(b=>b.onclick=()=>{if(b.dataset.net==='xoa'){cx.clearRect(0,0,innerWidth,innerHeight);return}kieu=b.dataset.net;document.querySelectorAll('.but button').forEach(o=>o.setAttribute('aria-pressed',o===b))});
/* màn ngoài là tờ giấy: giữ ảnh rồi quăng ra ngoài thì còn trắng tinh, chấm đen góc phải gọi lại (Phúc chọn nháp 1, 26.12.2026) */
(function(){const ob=document.querySelector('.ob'),B=document.body,lay=document.createElement('button');lay.type='button';lay.id='lay';lay.title='Lấy ảnh lại';lay.setAttribute('aria-label','Lấy ảnh lại');document.querySelector('.hero').appendChild(lay);
let g=null,an=null,nuot=false;const z=()=>+ob.style.getPropertyValue('--z')||1,o=(x,y,r)=>'translate('+x/z()+'px,'+y/z()+'px) rotate('+r+'deg)',nhac=()=>{g.cam=true;ob.classList.add('cam')};
ob.addEventListener('pointerdown',e=>{if(!e.isPrimary||e.button!==0)return;nuot=false;if(an)an.cancel();an=null;ob.setPointerCapture(e.pointerId);g={x:e.clientX,y:e.clientY,dx:0,dy:0,cam:false,t:[[e.clientX,e.clientY,e.timeStamp]]};g.hen=setTimeout(nhac,250)});
ob.addEventListener('pointermove',e=>{if(!g)return;g.dx=e.clientX-g.x;g.dy=e.clientY-g.y;if(!g.cam){if(Math.hypot(g.dx,g.dy)<8)return;clearTimeout(g.hen);nhac()}ob.style.transform=o(g.dx,g.dy,0);g.t.push([e.clientX,e.clientY,e.timeStamp]);if(g.t.length>5)g.t.shift()});
const tha=e=>{if(!g)return;clearTimeout(g.hen);const {dx,dy,cam,t:[a]}=g;g=null;if(!cam)return;nuot=true;
const ms=Math.max(1,e.timeStamp-a[2]),vx=(e.clientX-a[0])/ms,vy=(e.clientY-a[1])/ms,nh=Math.hypot(vx,vy),xa=Math.hypot(dx,dy),tu=o(dx,dy,0);ob.style.transform='';ob.offsetWidth;ob.classList.remove('cam');
if(e.type==='pointercancel'||!xa||(nh<.5&&xa<Math.min(innerWidth,innerHeight)*.3)){an=ob.animate([{transform:tu},{transform:o(0,0,0)}],{duration:calm?1:400,easing:'cubic-bezier(.3,1.4,.5,1)'});return}
const hx=nh>.5?vx/nh:dx/xa,hy=nh>.5?vy/nh:dy/xa,d=Math.hypot(innerWidth,innerHeight)+ob.getBoundingClientRect().width;
an=ob.animate([{transform:tu},{transform:o(dx+hx*d,dy+hy*d,hx>0?35:-35)}],{duration:calm?1:Math.min(900,Math.max(380,d/Math.max(nh,1.6))),easing:'cubic-bezier(.3,.3,.7,1)',fill:'forwards'});B.classList.add('trang')};
ob.addEventListener('pointerup',tha);ob.addEventListener('pointercancel',tha);
/* vừa giữ hay kéo ảnh thì không tính là bấm mở studio */
ob.addEventListener('click',e=>{if(nuot&&e.detail){e.stopImmediatePropagation();nuot=false}},true);
lay.onclick=()=>{if(an)an.cancel();an=null;B.classList.remove('trang');ob.animate([{opacity:0},{opacity:1}],calm?1:450);q.focus()};})();
document.querySelectorAll('.lpdf').forEach(a=>a.href=GOC+'pdf.html');
document.querySelectorAll('#mn a[href^="#"]').forEach(a=>a.onclick=e=>{e.preventDefault();veil(false);q.blur();document.querySelector(a.hash).scrollIntoView()});
const moViec=(v,m)=>{v.classList.toggle('open',m);v.querySelector('.j').setAttribute('aria-expanded',v.classList.contains('open'))};
let cm=null,guiDuoc=false;(async()=>{try{cm=window.claude&&await claude.use('comments');guiDuoc=!!cm&&await cm.canSendToClaude()==='available'}catch(e){}})();
document.querySelectorAll('.v').forEach(v=>{const st=v.querySelector('.st'),ta=v.querySelector('textarea'),ok=v.querySelector('.ok');v.querySelector('.j').onclick=()=>muot(()=>moViec(v));
v.querySelectorAll('.op button').forEach(o=>o.onclick=()=>o.setAttribute('aria-pressed',o.getAttribute('aria-pressed')!=='true'));
ok.onclick=async()=>{const chon=[...v.querySelectorAll('[aria-pressed=true]')].map(o=>o.textContent).join(', '),them=ta.value.trim();if(!chon&&!them){st.textContent='Chọn một ý hoặc ghi vài chữ đã.';return}
const text='Việc "'+v.querySelector('.j b').textContent+'". '+(chon?'Chọn: '+chon+'. ':'')+(them?'Nhắn: '+them:'');
if(guiDuoc){ok.disabled=true;st.textContent='Đang gửi…';try{await cm.sendToClaude({anchor:await cm.anchorFor(v),text});st.textContent='Đã gửi. Claude trả lời ngay trong bình luận của trang.';ta.value=''}catch(e){guiDuoc=false;st.textContent='Chưa gửi được. Bấm OK lần nữa để chép và mở Claude.'}ok.disabled=false;return}
if(navigator.clipboard)navigator.clipboard.writeText(text).catch(()=>{});const o=CAN[+v.id.slice(1)][4];open_cl(o||'https://claude.ai/new?q='+encodeURIComponent(text));st.textContent=o?'Đã chép lời nhắn và mở đúng chỗ trong Claude. Dán vào ô chat.':'Đã chép lời nhắn và mở Claude. Ô trống thì dán vào.'}});
const open_cl=u=>window.open(u,'_blank','noopener'),moTool=u=>CUNG?location.assign(u):open_cl(u);
if(!calm)addEventListener('mousemove',e=>document.querySelector('.ob').style.translate=(e.clientX/innerWidth-.5)*24+'px '+(e.clientY/innerHeight-.5)*16+'px');
const veil=v=>{document.body.classList.toggle('veil',v);q.placeholder=v?'':'Gõ tên tool, repo, việc… rồi Enter';q.value='';h.textContent='';L=[];scrollTo(0,0);if(v)q.focus()};
document.querySelectorAll('.sign,.ob').forEach(b=>b.onclick=mo);document.querySelector('.brand').onclick=()=>veil(true);q.focus();
function go(x){h.textContent='';q.value='';q.blur();
if(x.trang){ghiDung(x.trang);moTool(GOC+x.trang);return}
document.body.classList.remove('veil');q.placeholder='Gõ tên tool, repo, việc… rồi Enter';if(x.u)window.open(x.u,'_blank','noopener');show(x.id);
if(x.g==='Tool'){const t=TOOLS[+x.id.slice(1)];if(inApp&&(t.app||t.jsx||t.mo))document.querySelector('#'+x.id+' .chay').click();else if(!inApp){if(trang(t))moTool(GOC+trang(t));if(x.u||trang(t))ghiDung(khoa(t))}else if(x.u)ghiDung(khoa(t))}}
const sach=s=>' '+f(s).replace(/[^a-z0-9]+/g,' ').trim()+' ';
/* câu gõ -> các ý; mỗi ý gồm từ đã gõ và mọi từ đồng nghĩa */
function y(cau){const w=sach(cau).trim().split(' ').filter(Boolean),ra=[];for(let i=0;i<w.length;){let n=Math.min(4,w.length-i),g;for(;n>0;n--){const p=w.slice(i,i+n).join(' ');g=DONGNGHIA.filter(x=>x.includes(p));if(g.length)break}if(!n){n=1}const goc=w.slice(i,i+n).join(' ');if(g.length||!BOQUA.has(goc))ra.push([goc,...new Set(g.flat().filter(x=>x!==goc))]);i+=n}return ra.length?ra:w.map(x=>[x])}
const khop=(t,a,goc)=>t.includes(' '+a+(goc||a.length>3?'':' '));
/* điểm khớp: 0 = thiếu một ý; từ gõ đúng hơn từ đồng nghĩa, ở tên hơn ở mô tả; trùng nguyên cụm từ khóa được cộng thêm */
function diem(ys,cau,ten,them,khoa){const n=sach(ten),r=sach(them+' '+khoa);let d=0,cum=0,thieu=0;for(const k of khoa.split('|')){const c=sach(k);if(c.trim().includes(' ')&&sach(cau).includes(c))cum+=8+c.length/10}for(const [g,...dn] of ys){const x=khop(n,g,1)?6:dn.some(a=>khop(n,a))?3:khop(r,g,1)?2:dn.some(a=>khop(r,a))?1:0;if(!x&&!(ys.length>1&&(g==='file'||dn.includes('file'))))thieu++;d+=x}return thieu&&!cum?0:d+cum}
function ve(){h.textContent='';if(!q.value.trim()||(document.body.classList.contains('veil')&&q.value.trim().length<2)){L=[];return}const ys=y(q.value);
const lam=LAM.map(([n,d,trang,tk])=>({n,d,trang,g:'Làm ngay',img:(/gui-file/.test(trang)?'chuyen':/khoi-phuc/.test(trang)?'khoiphuc':/ty-le/.test(trang)?'tyle':/quan-an/.test(trang)?'quanan':/do-anh/.test(trang)?'doanh':/ban-do/.test(trang)?'bando':/dien-form/.test(trang)?'dienform':/sap-pdf|^pdf/.test(trang)?'trangpdf':/doc-to/.test(trang)?'docto':/#skp/.test(trang)?'skp':/#doi/.test(trang)?'xuong':'nen')+'.jpg',diem:diem(ys,q.value,n,d,tk)+.5})).filter(x=>x.diem>.5);
const khac=D.map(x=>({...x,diem:diem(ys,q.value,x.n,x.d,x.k||'')})).filter(x=>x.diem);
const thay=new Set();L=[...lam,...khac].sort((a,b)=>b.diem-a.diem).filter(x=>!thay.has(f(x.n))&&thay.add(f(x.n))).slice(0,8);k=0;
L.forEach((x,i)=>{const b=document.createElement('button');b.type='button';b.className=i?'':'on';b.style.setProperty('--i',i);b.innerHTML=(x.img?'<img alt="" src="anh/tool/'+x.img+'">':'<i></i>')+'<span></span><em>'+x.g+'</em>';b.children[1].textContent=x.n;b.onclick=()=>go(x);h.append(b)});if(!L.length){const p=document.createElement('button');p.innerHTML='<i></i><span>Không thấy. Thử từ khác.</span>';h.append(p)}}
q.oninput=ve;q.onkeydown=e=>{if(e.key==='Enter'&&L[k]){e.preventDefault();go(L[k])}else if(e.key==='Enter'&&f(q.value.trim())==='nho'){mo()}else if(e.key==='Escape'){if(q.value){q.value='';ve()}else veil(true)}else if(e.key.startsWith('Arrow')&&L.length){const d=e.key==='ArrowDown'?1:e.key==='ArrowUp'?-1:0;if(d){e.preventDefault();k=(k+d+L.length)%L.length;[...h.children].forEach((b,i)=>b.className=i===k?'on':'')}}};
addEventListener('keydown',e=>{if(e.key==='Escape'&&document.activeElement!==q&&!document.body.classList.contains('veil'))veil(true)});
addEventListener('keydown',e=>{if(e.key==='/'&&document.activeElement!==q){e.preventDefault();scrollTo(0,0);q.focus()}});
document.querySelectorAll('#pick a').forEach(a=>a.onclick=e=>{e.preventDefault();show('j'+a.dataset.j)});
/* giữ app sống khi cửa sổ còn mở; đóng cửa sổ thì app tự tắt */
if(inApp){let tk='';const ping=()=>fetch('/api/ping').then(r=>r.json()).then(k=>tk=k.token).catch(()=>{});ping();setInterval(ping,20000);addEventListener('pagehide',()=>navigator.sendBeacon('/api/thoat?t='+tk))}
const api=async p=>{const t=(await (await fetch('/api/ping')).json()).token;return (await fetch('/api/'+p,{method:'POST',headers:{'X-TVN':t}})).json()};
document.querySelectorAll('.chay').forEach(b=>b.onclick=async()=>{const t=TOOLS[b.dataset.i];ghiDung(khoa(t));if(t.app){window.open(t.app,'_blank');return}open_(b.closest('.row'),true);const p=b.parentNode.querySelector('p');p.textContent=t.mo==='chuyenthumuc'?'Đang mở... lần đầu tải thêm khoảng 33 MB.':'Đang chạy...';try{p.textContent=(await api(t.jsx?'ps?file='+t.jsx:'mo?app='+t.mo)).thongBao}catch{p.textContent='Chưa chạy được. Đóng app rồi mở lại.'}});
document.querySelector('.cn').onclick=async()=>{const b=document.querySelector('.cn');if(inApp){b.textContent='Đang cập nhật...';try{const r=await api('capnhat');b.textContent=r.thongBao;if(r.moi)setTimeout(()=>location.reload(),900);return}catch{b.textContent='Chưa cập nhật được';return}}location.reload()};
/* nút tắt ảnh đồ án (nhớ cho cả các trang tool) và liên hệ cuối trang */
{const n=document.querySelector('.tat');let tat=false;try{tat=localStorage.getItem('anh-tat')==='1'}catch{}
const ve=()=>{document.body.classList.toggle('tatanh',tat);n.textContent=tat?'Hiện ảnh':'Tắt ảnh'};n.onclick=()=>{tat=!tat;try{localStorage.setItem('anh-tat',tat?'1':'0')}catch{}ve()};ve();
const L=DL.lienhe||{},c=[L.sdt&&`<a href="tel:${esc(L.sdt)}">${esc(L.sdt)}</a>`,L.email&&`<a href="mailto:${esc(L.email)}">${esc(L.email)}</a>`,L.fb&&`<a href="${esc(L.fb)}" target="_blank" rel="noopener">Facebook</a>`].filter(Boolean);
if(c.length)document.querySelector('main').insertAdjacentHTML('beforeend',`<section class="lh" id="lienhe"><h2>Liên hệ</h2><p>Đinh Nho Hoàng Phúc</p><div>${c.join('')}</div></section>`)}
/* mục lục nhỏ bên trái: chạy theo chỗ đang đọc */
{const ds=[['top','Đầu trang','.hero'],['viec','Việc'],['pf','Portfolio'],['tool','Tool'],['repo','Repo'],['kien','Kiến thức'],['lienhe','Liên hệ']].map(([id,ten,s])=>({id,ten,el:document.querySelector(s||'#'+id)})).filter(x=>x.el&&!(x.el.classList.contains('rieng')&&!DL.rieng));
const n=document.createElement('nav');n.className='ml';n.setAttribute('aria-label','Mục lục');n.innerHTML='<s></s>'+ds.map(x=>`<button type="button">${x.ten}</button>`).join('');document.body.append(n);
const nut=[...n.querySelectorAll('button')],vach=n.querySelector('s');
nut.forEach((b,i)=>b.onclick=()=>{if(i)ds[i].el.scrollIntoView({behavior:calm?'auto':'smooth'});else scrollTo({top:0,behavior:calm?'auto':'smooth'})});
const ve=()=>{let k=0;ds.forEach((x,i)=>{if(x.el.getBoundingClientRect().top<innerHeight*.4)k=i});if(innerHeight+scrollY>=document.body.scrollHeight-4)k=ds.length-1;nut.forEach((b,i)=>b.classList.toggle('on',i===k));vach.style.transform=`translateY(${nut[k].offsetTop}px)`;vach.style.height=nut[k].offsetHeight+'px'};
addEventListener('scroll',ve,{passive:true});addEventListener('resize',ve);new ResizeObserver(ve).observe(document.body);ve()}
/* nút Tải app: chỉ trên web công khai, không hiện khi đang chạy trong app */
if(!DL.rieng&&!/^(localhost|127\.0\.0\.1)$/.test(location.hostname))document.querySelectorAll('.tai').forEach(a=>a.hidden=false);
/* ảnh bìa màn mở đầu rộng khoảng 1/3 cửa sổ (Phúc 25.12); điện thoại tối đa 340px; không cao quá màn hình. 582 = 546 ảnh + 2 khe */
const to=()=>document.querySelector('.ob').style.setProperty('--z',(Math.min(Math.max(innerWidth*.34,Math.min(innerWidth*.8,340)),innerHeight*.75)/546).toFixed(3));addEventListener('resize',to);to();

/* Công viên 3D ngay dưới phần đầu: nút Ẩn/Hiện được nhớ; lăn chuột vẫn cuộn trang, kéo vẫn xoay công viên. */
(function(){
  var f=document.querySelector('#congvien iframe'), n=document.querySelector('#congvien button'), an=localStorage.getItem('congvien')==='0';
  function ve(){ f.hidden=an; n.textContent=an?'Hiện công viên':'Ẩn công viên'; if(an)f.removeAttribute('src'); else if(!f.getAttribute('src')&&!document.body.classList.contains('veil'))f.src='cong-vien.html'; }
  /* chưa mở khỏi màn vẽ thì chưa tải công viên, không thì nét vẽ bị trễ (Phúc, 26.12.2026) */
  new MutationObserver(ve).observe(document.body,{attributes:true,attributeFilter:['class']});
  f.addEventListener('load',function(){ try{ var h=f.contentDocument.querySelector('header p'); if(h)h.textContent=h.textContent.replace('cuộn để phóng','Ctrl + cuộn để phóng'); f.contentWindow.addEventListener('wheel',function(e){ if(!e.ctrlKey)e.stopImmediatePropagation(); },{capture:true}); }catch(e){} });
  n.onclick=function(){ an=!an; localStorage.setItem('congvien',an?'0':'1'); ve(); };
  ve();
})();

/* Cài lên máy, mở được khi mất mạng: chỉ trên web công khai (thử ở localhost thì thêm ?sw=1), không chạy trong app. */
if('serviceWorker' in navigator&&!inApp&&((location.protocol==='https:'&&/\.(pages\.dev|github\.io)$/.test(location.hostname))||(location.hostname==='localhost'&&new URLSearchParams(location.search).get('sw')==='1')))navigator.serviceWorker.register('sw.js').catch(()=>{});

/* mở bằng link đồ án: chạy sau cùng, để không bị q.focus() kéo về đầu trang */
if(location.hash.startsWith('#do-an/')){history.scrollRestoration='manual';pf.tuHash()}
/* đếm lượt truy cập, chỉ trên web thật: mỗi trình duyệt cách nhau 30 phút mới tính lượt mới; chưa có chỗ lưu thì im lặng */
if(/^archnhophuc\.pages\.dev$|^localhost$/.test(location.hostname))(async()=>{try{let t=0;try{t=+localStorage.getItem('luot-luc')||0}catch{}const moi=Date.now()-t>18e5,r=await fetch('/api/luot',{method:'POST',body:moi?'1':'0'});if(!r.ok)return;const s=await r.json();try{localStorage.setItem('luot-luc',Date.now())}catch{}const e=$('luot');e.textContent=`Hôm nay ${so(s.nay)} lượt truy cập · Tổng ${so(s.tong)} lượt`;e.hidden=false}catch{}})();
/* Bảng việc: bấm chữ thì chữ biến thành một đường kẻ để gõ mật khẩu; đúng rồi Enter mới chuyển trang, sai thì im lặng (Phúc, 26.12.2026).
   Mã thứ hai: khi bộ gõ tiếng Việt kiểu VNI nuốt số thành dấu thì vẫn nhận.
   Chỉ giữ 12 bit đầu của mã băm nên không dò ngược ra mật khẩu được. Lớp khóa thật là tài khoản claude.ai: trang đó chỉ Phúc mở được. */
const BV=['c26aedfd9e2c6111fcb8a28a','844','432'],doMK=async v=>{const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(v.normalize('NFD').replace(/[\u0300-\u036f\s]/g,'').toLowerCase()),'PBKDF2',false,['deriveBits']),b=new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:new TextEncoder().encode(BV[0]),iterations:2e5},k,256));return BV.indexOf([...b].map(x=>x.toString(16).padStart(2,'0')).join('').slice(0,3))>0};
document.querySelectorAll('.bv').forEach(a=>{const chu=a.textContent;let i=null;
const dong=()=>{if(!i)return;const c=i;i=null;c.remove();a.textContent=chu};
const mo=()=>{if(i)return;const w=a.getBoundingClientRect().width;i=document.createElement('input');i.type='password';i.autocomplete='off';i.setAttribute('aria-label','Mật khẩu');i.style.width=w+'px';a.textContent='';a.append(i);i.focus();
i.onblur=dong;i.onkeydown=async e=>{e.stopPropagation();if(e.key==='Escape'){dong();return}if(e.key!=='Enter')return;e.preventDefault();const c=i,v=c.value;c.value='';if(!v||!await doMK(v))return;dong();const u='https://claude.ai/artifact/9AMeQT3PMZPzbBjtGwjWBY';if(inApp||top!==self)window.open(u,'_blank','noopener');else location.assign(u)}};
a.onclick=e=>{e.preventDefault();e.stopPropagation();mo()};a.onkeydown=e=>{if(e.target===a&&(e.key==='Enter'||e.key===' ')){e.preventDefault();mo()}}});
/* Rời đi mở tool thì nhớ chỗ đang xem, quay lại là về đúng chỗ đó, không qua màn mở đầu */
{let y=null;try{y=sessionStorage.getItem('cho');sessionStorage.removeItem('cho')}catch{}
if(y!==null&&!location.hash){veil(false);q.blur();const ve=()=>y==='tool'?$('rows').scrollIntoView():scrollTo(0,+y);ve();addEventListener('load',ve,{once:true})}
addEventListener('pageshow',e=>{if(e.persisted)try{sessionStorage.removeItem('cho')}catch{}})}
