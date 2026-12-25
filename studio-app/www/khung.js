/* Thêm đầu trang, ảnh đồ án ngẫu nhiên bên phải (có nút tắt) và liên hệ. KHUNG = {anh:[[src,tên]], lienhe:{}, goc, ten} */
(function(){
var K=window.KHUNG||{},b=document.body,s=document.currentScript,goc=s&&s.src?new URL('.',s.src).href:'';
if(/[?&]nhung/.test(location.search)){b.classList.add('kh-nhung');return}
function el(t,c,h){var e=document.createElement(t);if(c)e.className=c;if(h)e.innerHTML=h;return e}
var tat=false;try{tat=localStorage.getItem('anh-tat')==='1'}catch(e){}
b.classList.add('kh');
var h=el('header','khg',(K.goc?'<a href="'+goc+'index.html">Studio AI của Nho</a>':'<b>Studio AI của Nho</b>')+'<span></span>');
h.children[1].textContent=document.title.split(' – ')[0];
var ds=K.anh||[],f;
if(ds.length){
  var a=ds[Math.floor(Math.random()*ds.length)],nut=el('button');nut.type='button';
  f=el('figure','kha','<img alt=""><figcaption></figcaption>');f.firstChild.src=a[0].indexOf('data:')?goc+a[0]:a[0];f.lastChild.textContent='Đồ án '+a[1];
  var ve=function(){b.classList.toggle('kh-tat',tat);nut.textContent=tat?'Hiện ảnh':'Tắt ảnh'};
  nut.onclick=function(){tat=!tat;try{localStorage.setItem('anh-tat',tat?'1':'0')}catch(e){}ve();dispatchEvent(new Event('resize'))};
  h.appendChild(nut);ve();
}
b.insertBefore(h,b.firstChild);if(f)b.insertBefore(f,h.nextSibling);
var L=K.lienhe||{},c=['<b>Đinh Nho Hoàng Phúc</b>'];
if(L.sdt)c.push('<a href="tel:'+L.sdt+'">'+L.sdt+'</a>');
if(L.email)c.push('<a href="mailto:'+L.email+'">'+L.email+'</a>');
if(L.fb)c.push('<a href="'+L.fb+'" target="_blank" rel="noopener">Facebook</a>');
if(c.length>1)b.appendChild(el('footer','khf',c.join('')));
})();
