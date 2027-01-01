/* Nén vạn năng: ảnh + PDF -> PDF không quá N MB; file khác -> ZIP. Chạy trong trình duyệt. */
(function(){
var CDN='https://cdn.jsdelivr.net/npm/',L={lib:CDN+'pdf-lib@1.17.1/dist/pdf-lib.min.js',js:CDN+'pdfjs-dist@3.11.174/build/pdf.min.js',wk:CDN+'pdfjs-dist@3.11.174/build/pdf.worker.min.js',zip:CDN+'jszip@3.10.1/dist/jszip.min.js',heic:CDN+'heic2any@0.0.4/dist/heic2any.min.js'},loaded={};
function load(k){return loaded[k]||(loaded[k]=new Promise(function(ok,no){var s=document.createElement('script');s.src=L[k];s.onload=ok;s.onerror=function(){delete loaded[k];no(new Error('Không tải được thư viện, kiểm tra mạng rồi thử lại.'))};document.head.appendChild(s)}))}
var MB=1e6,PRESET={claude:{mb:29,pg:100,edge:1600},mail:{mb:20,pg:0,edge:2000},nop:{mb:10,pg:0,edge:1800},nhe:{mb:5,pg:0,edge:1300}};
/* Mức nén từ đẹp tới nhẹ; dừng ở mức còn đọc được, quá nữa thì chia file */
var BAC=[[1,.82],[1,.68],[.85,.62],[.72,.55],[.62,.5]];
function chia(sizes,max,pg){var out=[],cur=[],s=0;sizes.forEach(function(n,i){if(cur.length&&(s+n>max||(pg&&cur.length>=pg))){out.push(cur);cur=[];s=0}cur.push(i);s+=n});if(cur.length)out.push(cur);return out}
var MAXPX=64e6,EMAX=12000;
/* Điểm t trên đường nối các mức [cạnh dài, chất lượng] */
function noi(P,t){var i=Math.min(P.length-2,Math.floor(t)),u=t-i,a=P[i],b=P[i+1];return[a[0]*Math.pow(b[0]/a[0],u),a[1]+(b[1]-a[1])*u]}
/* Tìm mức nét nhất mà tổng vẫn <= dich. thu(m) trả {tong,kq} hoặc null nếu quá/không vẽ nổi */
async function sat(P,best,dich,thu){var lo=0,hi=P.length-1;for(var n=0;n<9&&best.tong<dich*.95;n++){var t=(lo+hi)/2,m=noi(P,t),r=await thu(m,n+1);if(r&&r.tong<=dich&&r.tong>=best.tong){best=r;lo=t}else hi=t}return best}
/* Tên tải về = tên file gốc (file đầu tiên) + " - nén" */
function ten(ds,duoi,phan){return ds[0].name.replace(/\.[^.]*$/,'')+(ds.length>1?' và '+(ds.length-1)+' file':'')+' - nén'+(phan?' phần '+phan:'')+'.'+duoi}
function token(w,h){return Math.ceil(w/28)*Math.ceil(h/28)}
function mount(root){
 root.innerHTML='<style>.nv label{display:inline-flex;gap:6px;align-items:center;margin:4px 14px 4px 0}.nv input[type=number]{width:84px;padding:6px;border:1px solid var(--line);border-radius:8px;background:var(--card);color:var(--ink);font:inherit}.nv select,.nv button{font:inherit;padding:8px 12px;border-radius:8px;border:1px solid var(--line);background:var(--card);color:var(--ink);cursor:pointer;max-width:100%}.nv button.go{background:var(--acc);border-color:var(--acc);color:var(--bg);font-weight:600}.nv .drop{display:block;border:2px dashed var(--line);border-radius:12px;padding:22px;text-align:center;margin:12px 0;background:var(--card);cursor:pointer}.nv ol{padding-left:28px;max-height:230px;overflow:auto}.nv li{margin:4px 0;word-break:break-word}.nv li button{padding:0 8px;margin-left:6px}.nv .tt{color:var(--mut);font-size:13.5px}</style>'+
 '<div class="nv"><p><b>1. Chọn mức</b></p><select class="ps"><option value="claude">Cho Claude đọc (khuyên dùng): 29 MB, 100 trang/file</option><option value="mail">Gửi mail, Zalo: 20 MB</option><option value="nop">Nộp bài: 10 MB</option><option value="nhe">Siêu nhẹ: 5 MB</option></select>'+
 '<p><label>Tối đa mỗi file <input type="number" class="mb" min="1" step="1" value="29"> MB</label><label>Số trang/file <input type="number" class="pg" min="0" value="100"> (0 = không giới hạn)</label><label>Cạnh dài ảnh <input type="number" class="edge" min="600" max="12000" step="100" value="1600"> px</label></p>'+
 '<p><label><input type="checkbox" class="sat" checked> Nén sát mức MB (nét nhất có thể, được tăng cạnh dài và chất lượng)</label></p>'+
 '<p><b>2. Thả file</b></p><label class="drop">Bấm để chọn hoặc kéo thả: ảnh, PDF, file bất kỳ<input type="file" multiple hidden></label><ol class="ds"></ol>'+
 '<p><button class="go">Nén</button> <button class="xoa">Bỏ hết</button></p><p class="st" aria-live="polite"></p><div class="kq"></div></div>';
 var $=function(c){return root.querySelector(c)},files=[],busy=false,st=$('.st');
 $('.ps').onchange=function(){var p=PRESET[this.value];$('.mb').value=p.mb;$('.pg').value=p.pg;$('.edge').value=p.edge};
 function ve(){var o=$('.ds');o.textContent='';files.forEach(function(f,i){var li=document.createElement('li');li.textContent=f.name+' · '+co(f.size);[['↑',-1],['✕',0]].forEach(function(b){var x=document.createElement('button');x.type='button';x.textContent=b[0];x.onclick=function(){if(busy)return;if(b[1]){if(i)files.splice(i-1,2,files[i],files[i-1])}else files.splice(i,1);ve()};li.appendChild(x)});o.appendChild(li)})}
 function co(n){return n<MB?Math.round(n/1000)+' KB':(n/MB).toFixed(1).replace('.',',')+' MB'}
 function them(l){if(busy)return;var moi=Array.prototype.slice.call(l);moi.sort(function(a,b){return a.name.localeCompare(b.name,'vi',{numeric:true})});files=files.concat(moi);ve()}
 $('input[type=file]').onchange=function(){them(this.files);this.value=''};
 var d=$('.drop');d.ondragover=function(e){e.preventDefault()};d.ondrop=function(e){e.preventDefault();them(e.dataTransfer.files)};
 $('.xoa').onclick=function(){if(busy)return;files=[];ve();$('.kq').textContent='';st.textContent=''};
 $('.go').onclick=function(){if(busy||!files.length)return;busy=true;$('.kq').textContent='';chay().catch(function(e){st.textContent='Lỗi: '+(e&&e.message||e)}).then(function(){busy=false})};
 function laAnh(f){return /^image\//.test(f.type)&&!/svg/.test(f.type)||/\.(jpe?g|png|webp|gif|bmp|heic|heif)$/i.test(f.name)}
 function laPdf(f){return f.type==='application/pdf'||/\.pdf$/i.test(f.name)}
 async function moAnh(f){var b=f;if(/\.hei[cf]$/i.test(f.name)||/hei[cf]/.test(f.type)){try{return await createImageBitmap(f,{imageOrientation:'from-image'})}catch(e){await load('heic');b=await heic2any({blob:f,toType:'image/jpeg'});if(b.length)b=b[0]}}return createImageBitmap(b,{imageOrientation:'from-image'})}
 /* mỗi trang: {kieu,ve(edge)->canvas} */
 async function cacTrang(ds){var tr=[];for(var f of ds){
  if(laAnh(f)){tr.push(anh(f));continue}
  await load('wk');await load('js');pdfjsLib.GlobalWorkerOptions.workerSrc=L.wk;
  var doc=await pdfjsLib.getDocument({data:new Uint8Array(await f.arrayBuffer())}).promise;
  for(var i=1;i<=doc.numPages;i++)tr.push(trang(doc,i))}
  return tr}
 function khung(w,h){var c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));var x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);if(!x.getImageData(0,0,1,1).data[3])throw new Error('Ảnh quá lớn cho trình duyệt, hạ cạnh dài xuống.');return c}
 function anh(f){return async function(edge){var im=await moAnh(f),s=Math.min(1,edge/Math.max(im.width,im.height)),c=khung(im.width*s,im.height*s);c.getContext('2d').drawImage(im,0,0,c.width,c.height);im.close();return{c:c,w:595.28,h:595.28*c.height/c.width}}}
 function trang(doc,i){return async function(edge){var p=await doc.getPage(i),v=p.getViewport({scale:1}),vp=p.getViewport({scale:Math.min(edge/Math.max(v.width,v.height),Math.sqrt(MAXPX/(v.width*v.height)))}),c=khung(vp.width,vp.height);await p.render({canvasContext:c.getContext('2d'),viewport:vp}).promise;return{c:c,w:v.width,h:v.height}}}
 async function nenTrang(t,edge,q){var r=await t(edge),b=await new Promise(function(ok){r.c.toBlob(ok,'image/jpeg',q)});if(!b)throw new Error('Ảnh quá lớn cho trình duyệt, hạ cạnh dài xuống.');var o={b:b,w:r.w,h:r.h,tk:token(r.c.width,r.c.height)};r.c.width=r.c.height=0;return o}
 async function chay(){
  var mb=Math.max(1,+$('.mb').value||29),max=mb*MB,pg=Math.max(0,+$('.pg').value|0),edge=Math.max(600,+$('.edge').value||1600);
  var doc=files.filter(function(f){return laAnh(f)||laPdf(f)}),khac=files.filter(function(f){return !laAnh(f)&&!laPdf(f)}),ra=[],ghi=[];
  if(doc.length){st.textContent='Đang tải thư viện…';await load('lib');
   var xong=false;
   if(doc.every(laPdf)&&doc.reduce(function(s,f){return s+f.size},0)<=max){
    var out=await PDFLib.PDFDocument.create();
    for(var f of doc){var src=await PDFLib.PDFDocument.load(await f.arrayBuffer(),{ignoreEncryption:false});(await out.copyPages(src,src.getPageIndices())).forEach(function(p){out.addPage(p)})}
    var by=await out.save();if(by.length<=max&&(!pg||out.getPageCount()<=pg)){ra.push({name:ten(doc,'pdf'),blob:new Blob([by],{type:'application/pdf'}),note:out.getPageCount()+' trang, giữ nguyên chữ'});xong=true}}
   if(!xong){var tr=await cacTrang(doc),so=Math.max(1,pg?Math.ceil(tr.length/pg):1),day=$('.sat').checked,dich=max*so*(day?.99:.97),kq,b,tong;
    for(b=0;b<BAC.length;b++){kq=[];tong=0;
     for(var i=0;i<tr.length;i++){st.textContent='Nén trang '+(i+1)+'/'+tr.length+' (mức '+(b+1)+')…';var o=await nenTrang(tr[i],Math.max(600,edge*BAC[b][0]),BAC[b][1]);kq.push(o);tong+=o.b.size+1500;if(b<BAC.length-1&&tong>dich)break}
     if(kq.length===tr.length&&tong<=dich)break}
    if(day&&b<BAC.length){
     var muc=function(i){return[Math.max(600,edge*BAC[i][0]),BAC[i][1]]},cao=Math.max(EMAX,edge);
     var P=b?[muc(b),muc(b-1)]:[muc(0),[muc(0)[0],.95],[cao,.95],[cao,1]];
     var best=await sat(P,{tong:tong,kq:kq},dich,async function(m,lan){var ds=[],s=0;
      try{for(var i=0;i<tr.length;i++){st.textContent='Ép sát '+mb+' MB, lần '+lan+': trang '+(i+1)+'/'+tr.length+'…';var o=await nenTrang(tr[i],m[0],m[1]);ds.push(o);s+=o.b.size+1500;if(s>dich)return null}}catch(e){return null}
      return{tong:s,kq:ds}});
     kq=best.kq;if(best.tong<dich*.9)ghi.push('Chỉ lên được khoảng '+co(best.tong)+': đã ở mức nét nhất mà trình duyệt hoặc ảnh gốc cho phép.')}
    var phan=chia(kq.map(function(o){return o.b.size+1500}),max*(day?.995:.98),pg),tk=0;
    for(var k=0;k<phan.length;k++){st.textContent='Ghép file '+(k+1)+'/'+phan.length+'…';var p=await PDFLib.PDFDocument.create();
     for(var j of phan[k]){var t=kq[j],im=await p.embedJpg(await t.b.arrayBuffer());p.addPage([t.w,t.h]).drawImage(im,{x:0,y:0,width:t.w,height:t.h});tk+=t.tk}
     var bl=new Blob([await p.save()],{type:'application/pdf'});ra.push({name:ten(doc,'pdf',phan.length>1?k+1:0),blob:bl,note:phan[k].length+' trang'+(bl.size>max?', VẪN QUÁ giới hạn (một trang quá nặng, hạ cạnh dài)':'')})}
    ghi.push('Ước tính khi Claude đọc hết: khoảng '+tk.toLocaleString('vi-VN')+' token phần hình ('+kq.length+' trang).');
    if(phan.length>1)ghi.push('Chia '+phan.length+' file để chữ vẫn đọc được.');
    if(doc.some(laPdf))ghi.push('PDF đầu vào đã thành ảnh: không còn bôi đen, tìm chữ được.')}}
  if(khac.length){st.textContent='Đang gói ZIP…';await load('zip');var z=new JSZip(),co_={};khac.forEach(function(f){var n=f.name,k=2;while(co_[n])n=f.name.replace(/(\.[^.]*)?$/,' ('+(k++)+')$1');co_[n]=1;z.file(n,f)});
   var zb=await z.generateAsync({type:'blob',compression:'DEFLATE',compressionOptions:{level:9}});
   ra.push({name:ten(khac,'zip'),blob:zb,note:khac.length+' file'+(zb.size>max?', vẫn quá '+mb+' MB (video, ảnh, file đã nén thì ZIP không giảm; video đổi sang MP3 bằng Xưởng File)':'')})}
  var truoc=files.reduce(function(s,f){return s+f.size},0),sau=ra.reduce(function(s,r){return s+r.blob.size},0);
  st.textContent='Xong: '+co(truoc)+' → '+co(sau)+'.';
  var box=$('.kq');ra.forEach(function(r){var btn=document.createElement('button');btn.className='go';btn.textContent='Tải '+r.name+' ('+co(r.blob.size)+', '+r.note+')';btn.onclick=function(){tai(r)};var p=document.createElement('p');p.appendChild(btn);box.appendChild(p)});
  ghi.forEach(function(g){var p=document.createElement('p');p.className='tt';p.textContent=g;box.appendChild(p)})}
 async function tai(r){var dl=window.claude&&window.claude.use?await window.claude.use('downloads'):null;
  if(dl){try{await dl.save({filename:r.name,data:r.blob})}catch(e){if(e&&e.code!=='declined')st.textContent='Chưa tải được: '+(e.message||e.code)}return}
  var u=URL.createObjectURL(r.blob),a=document.createElement('a');a.href=u;a.download=r.name;document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(u)},60000)}
}
window.NV={mount:mount,chia:chia,ten:ten,sat:sat,noi:noi};
})();
