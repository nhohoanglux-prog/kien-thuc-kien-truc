/* Thêm đầu trang, ảnh đồ án khổ đứng phủ kín cột bên phải (Phúc 25.12 tối), điện thoại thì nằm dưới tool, có nút Tắt ảnh, và liên hệ. KHUNG = {anh:[[src,tên,rộng,cao]], lienhe:{}, goc} */
(function(){
var K=window.KHUNG||{},b=document.body,s=document.currentScript,goc=s&&s.src?new URL('.',s.src).href:'';
if(/[?&]nhung/.test(location.search)){b.classList.add('kh-nhung');return}
function el(t,c,h){var e=document.createElement(t);if(c)e.className=c;if(h)e.innerHTML=h;return e}
b.classList.add('kh');
var h=el('header','khg',(K.goc?'<a href="'+goc+'index.html">Arch Nho Phúc</a>':'<b>Arch Nho Phúc</b>')+'<span></span>');
h.lastChild.textContent=document.title.split(' – ')[0];
/* nút quay lại ở mép trái (Phúc, 26.12.2026): về đúng chỗ đang xem ở trang chính; vào từ trang PDF thì về trang PDF. Trong app, tool mở ở cửa sổ riêng nên chỉ cần đóng nó. */
if(K.goc){var ve0=el('button','ql','<i aria-hidden="true">←</i> Quay lại');ve0.type='button';h.insertBefore(ve0,h.firstChild);
ve0.onclick=function(){var pdf=/\/pdf(\.html)?([?#]|$)/,den=goc+(pdf.test(document.referrer)&&!pdf.test(location.pathname)?'pdf.html':'index.html');
if(location.hostname==='127.0.0.1'&&history.length===1)window.close();
else try{if(!sessionStorage.getItem('cho'))sessionStorage.setItem('cho','tool')}catch(e){}
setTimeout(function(){location.href=den},location.hostname==='127.0.0.1'?150:0)}}
var ds=K.anh||[],f;
if(ds.length){
var tat=false;try{tat=localStorage.getItem('anh-tat')==='1'}catch(e){}
var a=ds[Math.floor(Math.random()*ds.length)],nut=el('button');nut.type='button';
f=el('figure','kha','<img alt="" loading="lazy"><figcaption></figcaption>');f.lastChild.textContent=a[1];f.firstChild.alt='Đồ án '+a[1];f.firstChild.width=a[2];f.firstChild.height=a[3];
f.firstChild.onerror=function(){f.remove();nut.remove()};
var ve=function(){b.classList.toggle('kh-tat',tat);nut.textContent=tat?'Hiện ảnh':'Tắt ảnh';if(!tat&&!f.firstChild.getAttribute('src'))f.firstChild.src=goc+a[0]};
nut.onclick=function(){tat=!tat;try{localStorage.setItem('anh-tat',tat?'1':'0')}catch(e){}ve();dispatchEvent(new Event('resize'))};h.appendChild(nut);ve();
}
b.insertBefore(h,b.firstChild);
/* Khôi phục file: số ở ô "Tất cả" là 0 thì cất bộ lọc và thanh lưu cho gọn */
var kp=document.getElementById('kp');if(kp){b.classList.add('kh-kp');var dem=function(){var i=kp.querySelector('.side .cat i');b.classList.toggle('kp-trong',!!i&&i.textContent.trim()==='0')};new MutationObserver(dem).observe(kp,{childList:true,subtree:true,characterData:true});dem()}
var L=K.lienhe||{},c=['<b>Đinh Nho Hoàng Phúc</b>'];
if(L.sdt)c.push('<a href="tel:'+L.sdt+'">'+L.sdt+'</a>');
if(L.email)c.push('<a href="mailto:'+L.email+'">'+L.email+'</a>');
if(L.fb)c.push('<a href="'+L.fb+'" target="_blank" rel="noopener">Facebook</a>');
if(f)b.appendChild(f);
if(c.length>1)b.appendChild(el('footer','khf',c.join('')));
})();
/* đếm lượt truy cập, chỉ trên web thật: mỗi trình duyệt cách nhau 30 phút mới tính lượt mới; chưa có chỗ lưu thì im lặng */
if(/^archnhophuc\.pages\.dev$|^localhost$/.test(location.hostname))(async()=>{try{let t=0;try{t=+localStorage.getItem('luot-luc')||0}catch{}const moi=Date.now()-t>18e5,r=await fetch('/api/luot',{method:'POST',body:moi?'1':'0'});if(!r.ok)return;const s=await r.json();try{localStorage.setItem('luot-luc',Date.now())}catch{}}catch{}})();
