/* Nhạc nền thiền, tạo bằng WebAudio ngay trong trang: không file nhạc, không bản quyền. */
function nhacNen(c){
  var ra=c.createGain(), vang=c.createConvolver(), dai=c.sampleRate*4, b=c.createBuffer(2,dai,c.sampleRate), t=0, i=0, n=0;
  for(var k=0;k<2;k++)for(var d=b.getChannelData(k),j=0;j<dai;j++)d[j]=(Math.random()*2-1)*Math.pow(1-j/dai,3);
  vang.buffer=b; var uot=c.createGain(); uot.gain.value=.25; ra.connect(c.destination); ra.connect(vang); vang.connect(uot); uot.connect(c.destination);
  function am(f,luc,dai,to,lech,vao){
    var o=c.createOscillator(), g=c.createGain(), p=c.createStereoPanner(); o.frequency.value=f; p.pan.value=lech;
    g.gain.setValueAtTime(0,luc); g.gain.linearRampToValueAtTime(to,luc+vao); g.gain.exponentialRampToValueAtTime(.0001,luc+dai);
    o.connect(g); g.connect(p); p.connect(ra); o.start(luc); o.stop(luc+dai+.1);
  }
  var NOT=[293.66,440,329.63,392,587.33,440,329.63,293.66];   /* ngũ cung, đi lên rồi về chỗ cũ */
  return function hen(den){
    for(;n*12<den;n++){ [73.42,110,146.83].forEach(function(f,k){ am(f,n*12,18,.05,k-1,6); am(f*1.003,n*12,18,.03,1-k,6); }); }   /* nền trầm, hai tai cân nhau */
    for(;t<den;t+=6,i++){ var f=NOT[i%8], l=i%2?.45:-.45; am(f,t+1,7,.09,l,.04); am(f*2.76,t+1,3,.012,l,.02); }   /* chuông bát, trái rồi phải */
  };
}
(function(){
  if(typeof document==='undefined')return;
  var nut=document.querySelector('.up.nhac'), c, hen, tat=localStorage.getItem('nhac')==='0';
  function ve(){ nut.textContent=tat?'Bật nhạc':'Tắt nhạc'; }
  function chay(){
    if(tat||document.hidden){ if(c)c.suspend(); return; }
    if(!c){ c=new (window.AudioContext||window.webkitAudioContext)(); hen=nhacNen(c); hen(c.currentTime+20); setInterval(function(){ if(c.state==='running')hen(c.currentTime+20); },5000); }
    c.resume();
  }
  nut.onclick=function(){ tat=!tat; localStorage.setItem('nhac',tat?'0':'1'); ve(); chay(); };
  /* trình duyệt chặn tự phát: nhạc bắt đầu ở lần chạm đầu tiên */
  ['pointerdown','keydown'].forEach(function(e){ document.addEventListener(e,function(ev){ if(ev.target!==nut&&!c)chay(); },true); });
  document.addEventListener('visibilitychange',function(){ if(c)chay(); });
  ve();
})();
