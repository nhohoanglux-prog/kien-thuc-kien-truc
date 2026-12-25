/* Thêm đầu trang và liên hệ. Phúc 25.12: trang tool KHÔNG có ảnh đồ án. KHUNG = {lienhe:{}, goc} */
(function(){
var K=window.KHUNG||{},b=document.body,s=document.currentScript,goc=s&&s.src?new URL('.',s.src).href:'';
if(/[?&]nhung/.test(location.search)){b.classList.add('kh-nhung');return}
function el(t,c,h){var e=document.createElement(t);if(c)e.className=c;if(h)e.innerHTML=h;return e}
b.classList.add('kh');
var h=el('header','khg',(K.goc?'<a href="'+goc+'index.html">Arch Nho Phúc</a>':'<b>Arch Nho Phúc</b>')+'<span></span>');
h.children[1].textContent=document.title.split(' – ')[0];
b.insertBefore(h,b.firstChild);
/* Khôi phục file: số ở ô "Tất cả" là 0 thì cất bộ lọc và thanh lưu cho gọn */
var kp=document.getElementById('kp');if(kp){b.classList.add('kh-kp');var dem=function(){var i=kp.querySelector('.side .cat i');b.classList.toggle('kp-trong',!!i&&i.textContent.trim()==='0')};new MutationObserver(dem).observe(kp,{childList:true,subtree:true,characterData:true});dem()}
var L=K.lienhe||{},c=['<b>Đinh Nho Hoàng Phúc</b>'];
if(L.sdt)c.push('<a href="tel:'+L.sdt+'">'+L.sdt+'</a>');
if(L.email)c.push('<a href="mailto:'+L.email+'">'+L.email+'</a>');
if(L.fb)c.push('<a href="'+L.fb+'" target="_blank" rel="noopener">Facebook</a>');
if(c.length>1)b.appendChild(el('footer','khf',c.join('')));
})();
