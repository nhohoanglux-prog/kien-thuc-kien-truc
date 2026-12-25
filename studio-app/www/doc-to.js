/* Đọc to – đọc tài liệu, sách, trang web bằng giọng của trình duyệt. Không dùng AI hay khóa API. DocTo.mount(el) */
(function(){
'use strict';
var CDN='https://cdnjs.cloudflare.com/ajax/libs/';
var PDFJS=CDN+'pdf.js/3.11.174/pdf.min.js', PDFW=CDN+'pdf.js/3.11.174/pdf.worker.min.js', MAMMOTH=CDN+'mammoth/1.8.0/mammoth.browser.min.js';
/* loại nội dung: [mã, tên, mặc định đọc] */
function LOAI(){return [['h','Tiêu đề',1],['p','Nội dung',1],['fn','Chú thích chân trang',0],['cap','Chú thích hình, bảng',0],['pn','Số trang',0],['hf','Đầu, chân trang',0],['cite','Trích dẫn [1], (Tác giả, 2020)',0],['url','Đường link',0],['tb','Bảng',0],['toc','Mục lục',0],['ref','Tài liệu tham khảo',0],['code','Mã lệnh',0]]}

/* ---------- phân loại chữ ---------- */
var RE_PN=/^\s*(?:[-–—]\s*)?(?:(?:trang|page)\s*)?(?:\d{1,4}|[ivxl]{1,7})(?:\s*(?:\/|of)\s*\d{1,4})?(?:\s*[-–—])?\s*$/i;
var RE_REF=/^\s*(?:\d+[.)]?\s*)?(tài liệu tham khảo|danh mục tài liệu tham khảo|references|bibliography|works cited)\s*:?\s*$/i;
var RE_TOCH=/^\s*(mục lục|contents|table of contents)\s*$/i;
var RE_TOC=/(\.\s?){4,}\s*\d+\s*$|…{2,}\s*\d+\s*$/;
var RE_CAP=/^\s*(hình|bảng|ảnh|sơ đồ|biểu đồ|figure|fig\.|table)\s*\d+([.\-]\d+)*\s*[:.\-–]/i;
var RE_HEAD=/^\s*(chương|phần|chapter|part)\s+([0-9]+|[ivxl]+)\b/i;
var RE_URL=/(?:https?:\/\/|www\.)[^\s<>()]+[^\s<>().,;:!?]|\b[\w.+-]+@[\w-]+\.[\w.-]+\w/gi;
var RE_CITE=/\s*\[\s*\d+(?:\s*[,–-]\s*\d+)*\s*\]|\s*\((?:[^()]{0,60}?,\s*)(?:19|20)\d\d[a-z]?(?:\s*,\s*(?:tr|p|pp)\.?\s*\d+(?:[-–]\d+)?)?\)/g;
function looksHead(t){return RE_HEAD.test(t)||(t.length<80&&!/[.,;:]$/.test(t)&&(/^\s*\d+(\.\d+)*\.?\s+\p{Lu}/u.test(t)||(t===t.toUpperCase()&&/\p{L}{3}/u.test(t))))}
/* blocks: [{t:loại hoặc '', x:chữ}] -> gắn loại theo nội dung và theo mục đang đứng */
function classify(bl){
  var inRef=false,inToc=false;
  return bl.filter(function(b){return b.x&&b.x.trim()}).map(function(b){
    var x=b.x.replace(/\s+/g,' ').trim(),t=b.t||'';
    if(t==='h'||(!t&&looksHead(x))){t='h';inRef=RE_REF.test(x);inToc=RE_TOCH.test(x);if(inRef)t='ref';if(inToc)t='toc'}
    else if(RE_REF.test(x)){inRef=true;t='ref'}
    else if(RE_TOCH.test(x)){inToc=true;t='toc'}
    else if(t!=='hf'&&t!=='pn'){
      if(RE_PN.test(x))t='pn';
      else if(inRef)t='ref';
      else if(RE_TOC.test(x))t='toc';
      else if(inToc&&x.length<90&&/\d\s*$/.test(x))t='toc';
      else if(!t||t==='p'){inToc=false;t=RE_CAP.test(x)?'cap':(!x.replace(RE_URL,'').replace(/[\W\d_]/g,'')?'url':'p')}
    }
    return {t:t,x:x,pg:b.pg}
  });
}
/* dán chữ / TXT: dòng trống hoặc câu đã hết là đoạn mới */
function fromText(s){
  var out=[],cur='';
  function push(){if(cur)out.push({x:cur});cur=''}
  s.replace(/\r/g,'').split('\n').forEach(function(l){
    var x=l.trim();
    if(!x){push();return}
    if((x.match(/\t| {3,}/g)||[]).length>=2){push();out.push({t:'tb',x:x});return}
    if(RE_PN.test(x)||RE_TOC.test(x)||RE_CAP.test(x)||RE_REF.test(x)||RE_TOCH.test(x)||looksHead(x)){push();out.push({x:x});return}
    if(/^([-•*+]|\d+[.)])\s/.test(x))push();
    cur=cur?(/\p{L}-$/u.test(cur)?cur.slice(0,-1)+x:cur+' '+x):x;
    if(/[.!?…:]["”')\]]?$/.test(x)&&x.length<60)push();
  });
  push();return out;
}
function fromHtml(html){
  var d=new DOMParser().parseFromString(html,'text/html'),out=[];
  d.querySelectorAll('h1,h2,h3,h4,h5,h6,p,li,table,pre').forEach(function(e){
    if(e.parentElement.closest('table,li,pre'))return;
    var n=e.tagName,x=e.textContent.replace(/↑/g,'');
    var t=/^H\d/.test(n)?'h':n==='TABLE'?'tb':n==='PRE'?'code':e.closest('[id^="footnote-"],[id^="endnote-"]')?'fn':'';
    out.push({t:t,x:x});
  });
  return out;
}
/* PDF: pages = [{w,h,items:[{s,x,y,w,size}]}], y tính từ trên xuống */
function fromPdfPages(pages){
  var sizes={};
  pages.forEach(function(p){p.items.forEach(function(i){var k=Math.round(i.size*2)/2;sizes[k]=(sizes[k]||0)+i.s.length})});
  var body=+Object.keys(sizes).sort(function(a,b){return sizes[b]-sizes[a]})[0]||11;
  var all=pages.map(function(p){
    /* gom mảnh thành dòng, rồi tách cột nếu giữa trang có khe trống */
    var mid=p.w/2,cross=0,L=0,R=0;
    p.items.forEach(function(i){if(i.x<mid-6&&i.x+i.w>mid+6)cross++;else if(i.x+i.w<=mid+6)L++;else R++});
    var two=L>12&&R>12&&cross<(L+R)*0.08;
    function lines(items){
      items.sort(function(a,b){return a.y-b.y||a.x-b.x});
      var ls=[];
      items.forEach(function(i){var l=ls[ls.length-1];if(l&&Math.abs(l.y-i.y)<i.size*0.5)l.it.push(i);else ls.push({y:i.y,it:[i]})});
      return ls.map(function(l){
        l.it.sort(function(a,b){return a.x-b.x});
        var x='',end=null,gaps=0,big=0,n=0;
        l.it.forEach(function(i){if(end!==null){var g=i.x-end;if(g>i.size*1.6)gaps++;if(g>i.size*0.18&&!/\s$/.test(x))x+=' '}x+=i.s;end=i.x+i.w;big+=i.size*i.s.length;n+=i.s.length});
        return {x:x.trim(),y:l.y,left:l.it[0].x,right:end,size:n?big/n:body,gaps:gaps,h:p.h}
      }).filter(function(l){return l.x});
    }
    if(!two)return lines(p.items.slice());
    var wide=[],a=[],b=[];
    p.items.forEach(function(i){(i.x<mid-6&&i.x+i.w>mid+6?wide:(i.x<mid?a:b)).push(i)});
    var top=lines(wide.filter(function(i){return i.y<p.h/2})),bot=lines(wide.filter(function(i){return i.y>=p.h/2}));
    return top.concat(lines(a),lines(b),bot);
  });
  /* đầu/chân trang: dòng ở mép, lặp lại trên nhiều trang */
  var rep={};
  function edge(l){return l.y<l.h*0.09||l.y>l.h*0.91}
  function key(l){return l.x.replace(/\d+/g,'#').toLowerCase()}
  all.forEach(function(ls){ls.forEach(function(l){if(edge(l))rep[key(l)]=(rep[key(l)]||0)+1})});
  var out=[];
  all.forEach(function(ls,pi){
    var cur=null;
    function push(){if(cur)out.push(cur);cur=null}
    ls.forEach(function(l,k){
      var t='';
      if(edge(l)&&RE_PN.test(l.x))t='pn';
      else if(edge(l)&&pages.length>2&&l.size<=body*1.15&&rep[key(l)]>=Math.max(3,pages.length*0.3))t='hf';
      else if(l.size<body*0.88&&l.y>l.h*0.62&&!RE_CAP.test(l.x))t='fn';
      else if(l.size>body*1.15&&l.x.length<140)t='h';
      else if(l.gaps>=2)t='tb';
      var prev=ls[k-1];
      var join=cur&&cur.t===t&&t!=='pn'&&t!=='hf'&&prev&&l.y>prev.y&&l.y-prev.y<l.size*1.9&&!RE_CAP.test(l.x)&&!looksHead(l.x)&&!RE_TOC.test(l.x)&&!RE_TOC.test(prev.x)&&
        (t==='h'||t==='tb'||!(l.left>prev.left+l.size*1.2)&&!(/[.!?…:]["”')]?$/.test(prev.x)&&prev.right<cur.maxRight-l.size*3));
      if(join){cur.x=/\p{Ll}-$/u.test(cur.x)?cur.x.slice(0,-1)+l.x:cur.x+' '+l.x;cur.maxRight=Math.max(cur.maxRight,l.right)}
      else{push();cur={t:t,x:l.x,pg:pi+1,maxRight:l.right}}
    });
    push();
  });
  return out;
}
/* ---------- câu, ngôn ngữ, chữ để đọc ---------- */
var VI=/[ăâđêôơưàáảãạằắẳẵặầấẩẫậèéẻẽẹềếểễệìíỉĩịòóỏõọồốổỗộờớởỡợùúủũụừứửữựỳýỷỹỵ]/gi;
function isEnglish(x){var L=(x.match(/\p{L}/gu)||[]).length;return L>12&&(x.normalize('NFC').match(VI)||[]).length/L<0.02&&/\b(the|and|of|to|in|is|for|with|a)\b/i.test(x)}
function sentences(x){
  var a;
  if(window.Intl&&Intl.Segmenter)a=Array.from(new Intl.Segmenter('vi',{granularity:'sentence'}).segment(x),function(s){return s.segment});
  else a=x.match(/[^.!?…]+[.!?…]*["”')\]]*\s*/g)||[x];
  /* ghép lại chỗ cắt nhầm sau chữ viết tắt; chẻ câu quá dài (giọng Chrome tự tắt nếu quá dài) */
  var m=[];a.forEach(function(s){var p=m[m.length-1];if(p&&/(?:\b(?:TS|ThS|PGS|GS|KTS|KS|TP|Tp|Dr|Mr|Mrs|St|Fig|e\.g|i\.e|vs|tr)|\b\p{Lu})\.\s*$/u.test(p))m[m.length-1]+=s;else m.push(s)});
  var out=[];
  m.forEach(function(s){s=s.trim();while(s.length>220){var c=Math.max(s.lastIndexOf(', ',220),s.lastIndexOf('; ',220));if(c<60)c=s.lastIndexOf(' ',220);if(c<1)c=220;out.push(s.slice(0,c+1).trim());s=s.slice(c+1).trim()}if(s)out.push(s)});
  return out;
}
var core={voiceInfo:function(n,l){return voiceInfo(n,l)},classify:classify,fromText:fromText,fromHtml:fromHtml,fromPdfPages:fromPdfPages,sentences:sentences,isEnglish:isEnglish};

/* ---------- giao diện ---------- */
var CSS='.dto{--ink:#1d1d1f;--mut:#76767c;--line:#e5e5ea;--soft:#fbfbfd;font:16px/1.65 "Segoe UI",system-ui,Roboto,Arial,sans-serif;color:var(--ink);background:#fff;border:1px solid var(--line);border-radius:14px;display:flex;flex-direction:column;height:100%;min-height:520px;overflow:hidden}.dto *{box-sizing:border-box}.dto button,.dto select{font:inherit;font-size:14px;border:1px solid #d2d2d7;background:#fff;color:var(--ink);border-radius:99px;padding:5px 14px;cursor:pointer;white-space:nowrap}.dto select{border-radius:9px;max-width:230px;padding:5px 8px}.dto button.on{background:var(--ink);color:#fff;border-color:var(--ink)}.dto button:disabled{opacity:.4;cursor:default}'+
'.dto-top,.dto-bar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:10px 16px;background:var(--soft)}.dto-top{border-bottom:1px solid var(--line)}.dto-bar{border-top:1px solid var(--line)}.dto-sp{flex:1}.dto-mid{flex:1;display:flex;min-height:0;position:relative}.dto-main{flex:1;overflow:auto;padding:18px 20px 30px;min-width:0}.dto-side{width:270px;flex:none;border-left:1px solid var(--line);background:var(--soft);overflow:auto;padding:8px 16px 18px}.dto.closed .dto-side{display:none}.dto h4{margin:12px 0 4px;font-size:13px;color:var(--mut)}.dto-side label{display:flex;justify-content:space-between;gap:8px;align-items:center;font-size:14px;padding:2px 0;cursor:pointer}.dto-side input[type=checkbox]{width:17px;height:17px;accent-color:#1d1d1f;flex:none}.dto-side input[type=range]{width:100%;accent-color:#1d1d1f}.dto-side select{width:100%;max-width:none}.dto-side p{font-size:12.5px;color:var(--mut);margin:6px 0}'+
'.dto-voices{display:flex;flex-direction:column;gap:5px}.dto .dto-voices button{display:flex;justify-content:space-between;gap:8px;align-items:center;border-radius:9px;text-align:left;padding:6px 10px}.dto-voices small{opacity:.65;font-size:11.5px;white-space:nowrap}.dto-col{max-width:720px;margin:0 auto}.dto-drop{border:1.5px dashed #b9b9c0;border-radius:14px;padding:22px;text-align:center;margin-bottom:12px}.dto-drop.over{background:#f1f1f4}.dto textarea{width:100%;min-height:170px;border:1px solid #d2d2d7;border-radius:12px;padding:12px;font:inherit;margin-bottom:10px}.dto-b{margin:0 0 10px;cursor:pointer}.dto-b.h{font-size:19px;font-weight:600;margin-top:16px}.dto-b.skip{color:#b0b0b6;font-size:14px;text-decoration:line-through;cursor:default}.dto mark{background:#ffe9a8;color:inherit;border-radius:3px}.dto-cut{color:#b0b0b6;text-decoration:line-through}.dto-pair{display:grid;grid-template-columns:1fr 1fr;gap:0 28px;max-width:1100px;margin:0 auto}.dto-pair>div{margin:0 0 10px}.dto-now{text-align:center;max-width:760px;margin:0 auto;padding-top:5vh}.dto-big{font-size:28px;line-height:1.5;font-weight:600;margin:18px 0 26px}.dto-toc{max-width:520px;margin:26px auto 0;text-align:left}.dto-toc button{display:block;width:100%;text-align:left;border-radius:8px;margin-bottom:4px;white-space:normal}.dto-msg{font-size:13px;color:#a9560f;padding:0 16px;background:var(--soft)}.dto-msg:not(:empty){padding:6px 16px;border-top:1px solid var(--line)}.dto-prog{flex:1;min-width:90px;accent-color:#1d1d1f}'+
'@media(max-width:760px){.dto-side{position:absolute;right:0;top:0;bottom:0;box-shadow:-6px 0 20px #0002}.dto-pair{grid-template-columns:1fr}.dto-pair .src{color:var(--mut);font-size:14px;margin-bottom:2px}.dto-big{font-size:22px}}';

function el(t,a,kids){var e=document.createElement(t);for(var k in a||{}){if(k==='text')e.textContent=a[k];else if(k.slice(0,2)==='on')e[k]=a[k];else e.setAttribute(k,a[k])}(kids||[]).forEach(function(c){e.appendChild(typeof c==='string'?document.createTextNode(c):c)});return e}
function script(src){return new Promise(function(ok,no){var s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=function(){no(new Error('Không tải được thư viện đọc file (cần mạng).'))};document.head.appendChild(s)})}

function mount(root){
  var synth=window.speechSynthesis;
  var S={mode:'gon',rate:1,voice:'',open:innerWidth>900,lang:'vi',on:{}};
  LOAI().forEach(function(l){S.on[l[0]]=l[2]});
  try{var luu=JSON.parse(localStorage.getItem('docto')||'{}');for(var k in luu){if(k==='on')for(var j in luu.on)S.on[j]=luu.on[j];else S[k]=luu[k]}}catch(e){}
  function save(){try{localStorage.setItem('docto',JSON.stringify(S))}catch(e){}}
  var blocks=[],Q=[],pos=0,playing=false,run=0,keep=null,title='';

  root.textContent='';
  if(!document.getElementById('dto-css'))document.head.appendChild(el('style',{id:'dto-css',text:CSS}));
  var file=el('input',{type:'file',accept:'.pdf,.docx,.txt,.md,.html,.htm'});file.style.display='none';
  var modes=[['gon','Gọn'],['song','Song ngữ'],['nghe','Máy nghe']].map(function(m){return el('button',{'data-m':m[0],text:m[1],onclick:function(){S.mode=m[0];save();draw()}})});
  var bNew=el('button',{text:'Tài liệu mới',onclick:function(){stop();blocks=[];Q=[];title='';draw()}});
  var bSet=el('button',{text:'Tùy chọn',onclick:function(){S.open=!S.open;save();frame()}});
  var top=el('div',{class:'dto-top'},modes.concat([el('span',{class:'dto-sp'}),bNew,bSet]));
  var main=el('div',{class:'dto-main'}),side=el('div',{class:'dto-side'}),msg=el('div',{class:'dto-msg','aria-live':'polite'});
  var bPrev=el('button',{text:'⏮','aria-label':'Câu trước',onclick:function(){go(pos-1)}});
  var bPlay=el('button',{text:'▶ Đọc',class:'on',onclick:function(){playing?stop():play()}});
  var bNext=el('button',{text:'⏭','aria-label':'Câu sau',onclick:function(){go(pos+1)}});
  var prog=el('input',{type:'range',class:'dto-prog',min:0,value:0,'aria-label':'Vị trí'});prog.onchange=function(){go(+prog.value)};
  var count=el('small');
  var bar=el('div',{class:'dto-bar'},[bPrev,bPlay,bNext,prog,count]);
  var box=el('div',{class:'dto'},[top,el('div',{class:'dto-mid'},[main,side]),msg,bar,file]);
  root.appendChild(box);
  function say(t){msg.textContent=t||''}

  /* cột tùy chọn */
  var vList=el('div',{class:'dto-voices',role:'radiogroup','aria-label':'Giọng đọc'}),vNote=el('p'),rVal=el('h4'),rate=el('input',{type:'range',min:0.6,max:2,step:0.1,value:S.rate});
  side.appendChild(el('h4',{text:'Giọng đọc (bấm tên để nghe thử và chọn)'}));side.appendChild(vList);side.appendChild(vNote);
  side.appendChild(rVal);side.appendChild(rate);
  side.appendChild(el('h4',{text:'Đọc những gì'}));
  LOAI().forEach(function(l){var c=el('input',{type:'checkbox'});c.checked=!!S.on[l[0]];c.onchange=function(){S.on[l[0]]=c.checked?1:0;save();rebuild()};side.appendChild(el('label',{},[l[1],c]))});
  side.appendChild(el('h4',{text:'Tài liệu tiếng Anh'}));
  var lSel=el('select',{},[el('option',{value:'vi',text:'Dịch rồi đọc tiếng Việt'}),el('option',{value:'en',text:'Đọc nguyên tiếng Anh'})]);lSel.value=S.lang;
  lSel.onchange=function(){S.lang=lSel.value;save();rebuild()};side.appendChild(lSel);
  side.appendChild(el('h4',{text:'Đọc trang web đang xem'}));
  if(location.protocol.indexOf('http')===0){
    var bm=el('a',{text:'📖 Đọc trang này'});bm.href=bookmarklet();bm.onclick=function(e){e.preventDefault();say('Kéo dòng này lên thanh dấu trang (Ctrl+Shift+B để hiện), rồi bấm nó khi đang ở trang muốn nghe.')};
    side.appendChild(bm);side.appendChild(el('p',{text:'Kéo lên thanh dấu trang. Bôi đen trước nếu chỉ muốn nghe một đoạn.'}));
  }
  function rVals(){rVal.textContent='Tốc độ '+(+S.rate).toFixed(1)+'×'}rVals();
  rate.oninput=function(){S.rate=+rate.value;rVals();save()};rate.onchange=function(){if(playing)go(pos)};

  /* giọng: giọng Việt trước, rồi giọng đa ngữ (nói được nhiều thứ tiếng) */
  function voices(lang){return (synth?synth.getVoices():[]).filter(function(v){return v.lang.toLowerCase().indexOf(lang)===0}).sort(function(a,b){return /natural/i.test(b.name)-/natural/i.test(a.name)})}
  function viChoices(){var all=synth?synth.getVoices():[];var vi=voices('vi'),may=function(v){return !/natural/i.test(v.name)};
    return vi.filter(function(v){return !may(v)}).concat(all.filter(function(v){return /multilingual/i.test(v.name)&&v.lang.toLowerCase().indexOf('vi')!==0}),vi.filter(may))}
  function chosen(){var vs=viChoices();return vs.filter(function(v){return v.name===S.voice})[0]||vs[0]}
  var THU='Chào bạn, hôm nay mình đọc cho bạn nghe nhé. Cứ thư giãn, chỗ nào chưa rõ thì mình đọc lại.';
  function fillVoices(){
    var vs=viChoices(),cur=chosen();vList.textContent='';
    vs.forEach(function(v){var i=voiceInfo(v.name,v.lang),b=el('button',{role:'radio','aria-checked':String(v===cur),class:v===cur?'on':''},[el('b',{text:'▶ '+i.ten}),el('small',{text:i.mota})]);
      b.onclick=function(){stop();S.voice=v.name;save();fillVoices();speak(THU,'vi')};vList.appendChild(b)});
    var hay=vs.some(function(v){return /natural/i.test(v.name)});
    vNote.textContent=hay?'Giọng "đa ngữ" là giọng nước ngoài nói tiếng Việt, có thể hơi lơ lớ: nghe thử rồi chọn.':'Ở đây chỉ có giọng máy, nghe khô. Muốn giọng ấm, tự nhiên (nam và nữ): mở tool bằng Microsoft Edge trên máy tính, có mạng.';
    if(!voices('vi').length)say('Trình duyệt này chưa có giọng tiếng Việt. Mở bằng Microsoft Edge (có giọng tự nhiên, cần mạng).');
    else if(msg.textContent.indexOf('giọng tiếng Việt')>0)say('');
  }
  if(synth){fillVoices();synth.onvoiceschanged=fillVoices}else say('Trình duyệt này không đọc được thành tiếng.');

  /* dịch: ưu tiên bộ dịch có sẵn của trình duyệt, không có thì Google Dịch miễn phí */
  var tr=null,trTry=null,cache=new Map();
  function translator(){
    if(!trTry)trTry=(async function(){
      try{if(window.Translator){var o={sourceLanguage:'en',targetLanguage:'vi'};var a=await Translator.availability(o);
        if(a!=='unavailable'){if(a!=='available')say('Đang tải bộ dịch của trình duyệt (chỉ lần đầu)...');
          tr=await Promise.race([Translator.create(o),new Promise(function(_,no){setTimeout(no,45000)})]);say('')}}}catch(e){tr=null;say('')}
    })();
    return trTry;
  }
  function translate(x){
    if(!cache.has(x))cache.set(x,(async function(){
      await translator();
      if(tr)return tr.translate(x);
      var r=await fetch('https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=vi&dt=t&q='+encodeURIComponent(x));
      if(!r.ok)throw new Error(r.status);
      return (await r.json())[0].map(function(s){return s[0]}).join('');
    })().catch(function(e){cache.delete(x);throw e}));
    return cache.get(x);
  }

  /* hàng đợi câu */
  function clean(x){if(!S.on.url)x=x.replace(RE_URL,'');if(!S.on.cite)x=x.replace(RE_CITE,'');return x.replace(/\(\s*\)/g,'').replace(/\s+([.,;:!?])/g,'$1').replace(/\s{2,}/g,' ').trim()}
  function rebuild(){
    var cur=Q[pos],wasPlaying=playing;stop();Q=[];pos=0;
    blocks.forEach(function(b,i){b.skip=!S.on[b.t];b.en=isEnglish(b.x);b.q=[];if(b.skip)return;var x=clean(b.x);if(!/[\p{L}\p{N}]/u.test(x))return;
      (b.t==='h'&&x.length<200?[x]:sentences(x)).forEach(function(s){b.q.push(Q.length);Q.push({b:i,x:s})})});
    if(cur)for(var k=0;k<Q.length;k++)if(Q[k].b>=cur.b){pos=k;break}
    draw();if(wasPlaying)play();
  }
  function load(bl,name){
    blocks=classify(bl);title=name||'';pos=0;Q=[];
    if(!blocks.length){say('Không thấy chữ trong tài liệu (có thể là bản scan, tool chưa đọc được ảnh).');draw();return}
    say('');rebuild();
  }

  /* hiển thị */
  function frame(){box.classList.toggle('closed',!S.open);bSet.classList.toggle('on',S.open);modes.forEach(function(b){b.classList.toggle('on',b.getAttribute('data-m')===S.mode)})}
  var spans=[],viSpans={},big,bigSrc;
  function sentSpans(b,parent){b.q.forEach(function(k){var s=el('span',{text:Q[k].x+' '});s.onclick=function(){go(k,true)};spans[k]=s;parent.appendChild(s)})}
  function draw(){
    frame();main.textContent='';spans=[];viSpans={};big=null;
    bar.style.display=blocks.length?'':'none';bNew.style.display=blocks.length?'':'none';
    if(!blocks.length){drawStart();return}
    if(S.mode==='nghe'){
      var now=el('div',{class:'dto-now'});now.appendChild(el('small',{text:title}));big=el('div',{class:'dto-big'});now.appendChild(big);bigSrc=el('small');now.appendChild(bigSrc);
      var toc=el('div',{class:'dto-toc'});blocks.forEach(function(b){if(b.t==='h'&&b.q.length)toc.appendChild(el('button',{text:b.x,onclick:function(){go(b.q[0],true)}}))});
      now.appendChild(toc);main.appendChild(now);
    }else{
      var song=S.mode==='song',wrap=el('div',{class:song?'dto-pair':'dto-col'});
      blocks.forEach(function(b){
        var d=el('div',{class:'dto-b '+(b.t==='h'?'h ':'')+(b.skip?'skip':'')+(song?' src':'')});
        if(b.skip||!b.q.length)d.textContent=b.x;else sentSpans(b,d);
        wrap.appendChild(d);
        if(song&&(b.skip||!b.en)){d.style.gridColumn='1 / -1';d.classList.remove('src')}
        else if(song){var v=el('div',{class:'dto-b '+(b.t==='h'?'h ':'')+(b.skip?'skip':'')});
          if(!b.skip&&b.en){v.textContent='…';b.q.forEach(function(k){viSpans[k]=el('span',{text:''});viSpans[k].onclick=function(){go(k,true)}});lazy(v,b)}
          else if(!b.skip)v.textContent='';
          wrap.appendChild(v)}
      });
      if(song&&!blocks.some(function(b){return b.en}))say('Tài liệu này không có đoạn tiếng Anh nên không có cột dịch.');
      main.appendChild(wrap);
    }
    mark();
  }
  var io=null;
  function lazy(node,b){ /* chỉ dịch đoạn đang nhìn thấy, khỏi dịch cả cuốn một lúc */
    node._b=b;
    if(!io||io.root!==main)io=new IntersectionObserver(function(es){es.forEach(function(e){if(!e.isIntersecting)return;var n=e.target,bb=n._b;io.unobserve(n);
      Promise.all(bb.q.map(function(k){return translate(Q[k].x)})).then(function(v){n.textContent='';bb.q.forEach(function(k,i){if(!viSpans[k])return;viSpans[k].textContent=v[i]+' ';n.appendChild(viSpans[k])});mark(true)}).catch(function(){n.textContent='(Chưa dịch được, kiểm tra mạng)'})})},{root:main,rootMargin:'300px'});
    io.observe(node);
  }
  function mark(noScroll){
    prog.max=Math.max(0,Q.length-1);prog.value=pos;count.textContent=Q.length?(pos+1)+' / '+Q.length:'0';
    main.querySelectorAll('mark').forEach(function(m){var p=m.parentNode;while(m.firstChild)p.insertBefore(m.firstChild,m);p.removeChild(m)});
    var q=Q[pos];if(!q)return;
    [spans[pos],viSpans[pos]].forEach(function(s){if(!s||!s.textContent)return;var m=el('mark');while(s.firstChild)m.appendChild(s.firstChild);s.appendChild(m)});
    if(big){big.textContent=q.x;bigSrc.textContent='';var b=blocks[q.b];if(b.pg)bigSrc.textContent='trang '+b.pg;
      if(b.en&&S.lang==='vi'){var at=pos;translate(q.x).then(function(v){if(at===pos&&big){big.textContent=v}}).catch(function(){})}}
    else if(!noScroll&&spans[pos])spans[pos].scrollIntoView({block:'center',behavior:'smooth'});
  }

  /* đọc */
  function speak(text,lang,done,err){
    var u=new SpeechSynthesisUtterance(text);
    var v=lang==='vi'?chosen():voices(lang)[0];
    if(v)u.voice=v;u.lang=lang==='vi'?'vi-VN':(v?v.lang:'en-US');
    u.rate=+S.rate;u.onend=done||null;u.onerror=err||null;keep=u;synth.speak(u);
  }
  async function step(my){
    if(my!==run)return;
    var q=Q[pos],b=blocks[q.b],text=q.x,lang=b.en?'en':'vi';
    mark();
    if(b.en&&S.lang==='vi'){
      try{text=await translate(q.x);lang='vi'}catch(e){stop();say('Chưa dịch được (kiểm tra mạng). Hoặc chọn "Đọc nguyên tiếng Anh" trong Tùy chọn.');return}
      if(my!==run)return;
      if(Q[pos+1]&&blocks[Q[pos+1].b].en)translate(Q[pos+1].x).catch(function(){});
    }
    if(lang==='vi'&&!chosen()){stop();fillVoices();return}
    speak(text,lang,function(){
      if(my!==run)return;
      var next=Q[pos+1];
      if(!next){stop();say('Đã đọc xong.');pos=0;mark();return}
      /* nghỉ: sau tiêu đề lâu nhất, hết đoạn vừa, trong đoạn ngắn */
      var nb=blocks[next.b],wait=next.b===q.b?90:(b.t==='h'||nb.t==='h')?850:480;
      pos++;setTimeout(function(){step(my)},wait/S.rate);
    },function(e){if(my!==run||e.error==='interrupted'||e.error==='canceled')return;stop();say('Giọng đọc bị lỗi ('+e.error+'). Kiểm tra mạng hoặc chọn giọng khác.')});
  }
  function play(){if(!synth||!Q.length){if(!Q.length)say('Không có gì để đọc: hãy bật thêm loại nội dung trong Tùy chọn.');return}
    playing=true;bPlay.textContent='⏸ Dừng';say('');synth.cancel();var my=++run;translator();step(my)}
  function stop(){playing=false;run++;if(synth)synth.cancel();bPlay.textContent='▶ Đọc'}
  function go(k,start){if(!Q.length)return;var was=playing;stop();pos=Math.max(0,Math.min(Q.length-1,k));mark();if(was||start)play()}

  /* nạp tài liệu */
  async function openFile(f){
    if(!f)return;stop();say('Đang đọc file '+f.name+'...');
    try{
      var ext=f.name.split('.').pop().toLowerCase();
      if(ext==='pdf'){
        if(!window.pdfjsLib){await script(PDFJS)}pdfjsLib.GlobalWorkerOptions.workerSrc=PDFW;
        var doc=await pdfjsLib.getDocument({data:await f.arrayBuffer()}).promise,pages=[];
        for(var n=1;n<=doc.numPages;n++){
          var pg=await doc.getPage(n),vp=pg.getViewport({scale:1}),tc=await pg.getTextContent();
          pages.push({w:vp.width,h:vp.height,items:tc.items.filter(function(i){return i.str&&i.str.trim()}).map(function(i){var m=pdfjsLib.Util.transform(vp.transform,i.transform);return {s:i.str,x:m[4],y:m[5],w:i.width,size:Math.hypot(m[2],m[3])}})});
          if(n%10===0)say('Đang đọc trang '+n+' / '+doc.numPages+'...');
        }
        load(fromPdfPages(pages),f.name);
      }else if(ext==='docx'){
        if(!window.mammoth)await script(MAMMOTH);
        load(fromHtml((await mammoth.convertToHtml({arrayBuffer:await f.arrayBuffer()})).value),f.name);
      }else if(ext==='html'||ext==='htm')load(fromHtml(await f.text()),f.name);
      else if(ext==='txt'||ext==='md')load(fromText(await f.text()),f.name);
      else say('Chỉ đọc được PDF, Word (.docx), TXT, HTML.');
    }catch(e){say('Không mở được file: '+(e&&e.message||e))}
  }
  file.onchange=function(){openFile(file.files[0]);file.value=''};
  function drawStart(){
    var col=el('div',{class:'dto-col'});
    var drop=el('div',{class:'dto-drop'},['Thả file PDF, Word, TXT vào đây ',el('button',{text:'Chọn file',onclick:function(){file.click()}})]);
    var ta=el('textarea',{placeholder:'Hoặc dán chữ vào đây (Ctrl+V)'});
    col.appendChild(drop);col.appendChild(ta);
    col.appendChild(el('button',{class:'on',text:'▶ Đọc đoạn đã dán',onclick:function(){if(!ta.value.trim())return say('Chưa có chữ để đọc.');load(fromText(ta.value),'Đoạn đã dán');play()}}));
    main.appendChild(col);
  }
  box.ondragover=function(e){e.preventDefault();var d=main.querySelector('.dto-drop');if(d)d.classList.add('over')};
  box.ondrop=function(e){e.preventDefault();openFile(e.dataTransfer.files[0])};

  /* nhận chữ từ dấu trang "Đọc trang này" */
  function onMsg(e){var d=e.data;if(!window.opener||e.source!==window.opener||!d||!d.docto||!Array.isArray(d.blocks))return;
    load(d.blocks.map(function(b){return {t:String(b.t||''),x:String(b.x||'')}}),String(d.title||''));say('Đã lấy xong trang. Bấm ▶ Đọc.')}
  if(window.opener){window.addEventListener('message',onMsg);try{window.opener.postMessage('docto-ready','*')}catch(e){}}
  document.addEventListener('keydown',function(e){if(e.code==='Space'&&blocks.length&&box.offsetParent&&!/INPUT|TEXTAREA|SELECT|BUTTON/.test(e.target.tagName)){e.preventDefault();playing?stop():play()}});
  window.addEventListener('pagehide',stop);
  draw();
}
/* tên giọng của trình duyệt -> tên gọn, nam/nữ, loại */
function voiceInfo(name,lang){
  var ten=name.replace(/^(Microsoft|Google) /,'').replace(/ Online \(Natural\)| \(Natural\)| - .*$/g,'').replace(/ ?Multilingual/i,'').trim();
  var k=ten.split(' ')[0].toLowerCase();
  var gioi=/^(hoaimy|ava|emma|vivienne|seraphina|linh|ada|thalita|isabella)$/.test(k)?'Nữ':/^(namminh|andrew|brian|william|remy|florian|giuseppe|hyunsu|ollie|masaru)$/.test(k)?'Nam':'';
  var loai=/multilingual/i.test(name)&&lang.toLowerCase().indexOf('vi')!==0?'đa ngữ':/natural/i.test(name)?'Việt, tự nhiên':'giọng máy';
  var ten2={hoaimy:'Hoài My',namminh:'Nam Minh'}[k]||ten;
  return {ten:ten2,mota:(gioi?gioi+' · ':'')+loai};
}
/* mã dấu trang: chạy trên trang đang xem, lấy chữ rồi gửi sang cửa sổ Đọc to */
function grab(O){
  var B=[],sel=String(getSelection()).trim();
  if(sel)sel.split(/\n+/).forEach(function(x){B.push({t:'',x:x})});
  else{
    var r=document.querySelector('article')||document.querySelector('main,[role=main]')||document.body;
    r.querySelectorAll('h1,h2,h3,h4,h5,h6,p,li,table,pre,figcaption,blockquote').forEach(function(e){
      if(e.parentElement.closest('table,li,pre,blockquote,figcaption')||!e.getClientRects().length||e.closest('nav,aside,form,[aria-hidden=true]'))return;
      var n=e.tagName,t=e.closest('footer,header')&&!/^H/.test(n)?'hf':/^H\d/.test(n)?'h':n=='TABLE'?'tb':n=='PRE'?'code':n=='FIGCAPTION'?'cap':'';
      var x=e.innerText.trim();if(x)B.push({t:t,x:x})});
  }
  var w=window.open(O,'docto');
  if(!w)return alert('Trình duyệt chặn cửa sổ mới, hãy cho phép rồi bấm lại.');
  addEventListener('message',function f(e){if(e.source===w&&e.data==='docto-ready'){removeEventListener('message',f);w.postMessage({docto:1,title:document.title,blocks:B},new URL(O).origin)}});
}
function bookmarklet(){return 'javascript:'+encodeURIComponent('('+grab.toString()+')('+JSON.stringify(location.origin+location.pathname)+');void 0')}

var api={mount:mount,core:core};
if(typeof module!=='undefined')module.exports=api;else window.DocTo=api;
})();
