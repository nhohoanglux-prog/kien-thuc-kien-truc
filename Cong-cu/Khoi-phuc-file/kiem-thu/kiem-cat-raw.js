var fs=require('fs');var KP=require('../cli/nap.js')();
var dng=fs.readFileSync('/tmp/kp-mau/anh-may.dng'),tif=fs.readFileSync('/tmp/kp-mau/anh.tif'),jpg=fs.readFileSync('/tmp/kp-mau/anh.jpg');
// RAW giả "thật hơn": IFD0 có JPEG nhúng (273/279) + dải RAW, cỡ 600 KB, đầu CR2
function mkraw(sz){var b=Buffer.alloc(sz,0x5A);b.write('II*\0',0,'latin1');b.writeUInt32LE(16,4);b.write('CR',8,'latin1');b[10]=2;b[11]=0;b.writeUInt32LE(0,12);
 var tags=[[256,4,1,4000],[257,4,1,3000],[259,3,1,6],[273,4,1,2000],[279,4,1,sz-2000]];b.writeUInt16LE(tags.length,16);
 tags.forEach(function(t,k){var o=18+k*12;b.writeUInt16LE(t[0],o);b.writeUInt16LE(t[1],o+2);b.writeUInt32LE(t[2],o+4);b.writeUInt32LE(t[3],o+8)});b.writeUInt32LE(0,18+tags.length*12);
 jpg.copy(b,2000);return b}
var raw=mkraw(600000),raw2=mkraw(450000);
var parts=[Buffer.alloc(5000,0x11),raw,Buffer.alloc(3000,0),dng,Buffer.alloc(4096,7),raw2,Buffer.alloc(100),tif];
var img=Buffer.concat(parts);var r=KP.carve(new Uint8Array(img),{minKB:0});
r.forEach(function(x){console.log(x.loai,x.offset,x.length,x.uocLuong?'ước':'chính xác',x.cr2?'cr2':'')});
// cắt cụt: thẻ chỉ còn 70% file RAW cuối
var r2=KP.carve(new Uint8Array(img.subarray(0,img.length-2e5)),{minKB:0});console.log('cụt:',r2.map(function(x){return x.loai+':'+x.length+(x.cut?'(cụt)':'')}).join(' '));
var ex=KP.carveExtract(new Uint8Array(img),r.filter(function(x){return x.loai==='raw'})[0]);console.log(ex.name,ex.bytes.length);
// CR3 giả: ftyp + moov + mdat
function box(t,n){var b=Buffer.alloc(n,0x33);b.writeUInt32BE(n,0);b.write(t,4,'latin1');return b}
var ftyp=box('ftyp',24);ftyp.write('crx ',8,'latin1');
var cr3=Buffer.concat([ftyp,box('moov',5000),box('mdat',300000)]);
var im2=Buffer.concat([Buffer.alloc(7777,9),cr3,Buffer.alloc(900,0),Buffer.from('FUJIFILMCCD-RAW 0201'),Buffer.alloc(5000,2),cr3]);
var q=KP.carve(new Uint8Array(im2),{minKB:0});console.log(q.map(function(x){return x.loai+'@'+x.offset+':'+x.length}).join(' '),'cr3 len',cr3.length);
// A bị B ghi đè phần sau (căn theo cụm 4096): A phải được báo cụt đúng chỗ B bắt đầu, B vẫn tìm được
var A=mkraw(600000),B=mkraw(300000);var im3=Buffer.concat([Buffer.alloc(8192,1),A,Buffer.alloc(8192,2)]);B.copy(im3,8192+4096*70);
var q3=KP.carve(new Uint8Array(im3),{minKB:0}).filter(function(x){return x.loai==='raw'});
console.log('ghi đè đuôi:',q3.map(function(x){return x.offset+':'+x.length+(x.cut?' cụt, mất '+x.daBiDe:'')}).join(' | '),'(mong A cụt tại '+4096*70+')');
if(!(q3[0]&&q3[0].length===4096*70&&q3[0].cut&&q3[1]&&q3[1].offset===8192+4096*70)){console.log('LỖI');process.exit(1)}
// NEF/ARW: dữ liệu nằm trong SubIFD (tag 330), NEF dùng big-endian
function mkSub(sz,be){var b=Buffer.alloc(sz,0x6B);var w16=function(v,o){be?b.writeUInt16BE(v,o):b.writeUInt16LE(v,o)},w32=function(v,o){be?b.writeUInt32BE(v,o):b.writeUInt32LE(v,o)};
 b.write(be?'MM\0*':'II*\0',0,'latin1');w32(8,4);var t0=[[271,2,4,0],[272,2,4,0],[330,4,1,200]];w16(t0.length,8);t0.forEach(function(t,k){var o=10+k*12;w16(t[0],o);w16(t[1],o+2);w32(t[2],o+4);w32(t[3],o+8)});w32(0,10+t0.length*12);
 var t1=[[256,4,1,6000],[257,4,1,4000],[273,4,1,4096],[279,4,1,sz-4096]];w16(t1.length,200);t1.forEach(function(t,k){var o=202+k*12;w16(t[0],o);w16(t[1],o+2);w32(t[2],o+4);w32(t[3],o+8)});w32(0,202+t1.length*12);return b}
var nef=mkSub(700000,true),arw=mkSub(500000,false);var im4=Buffer.concat([Buffer.alloc(3000,5),nef,Buffer.alloc(1500,0),arw]);
var q4=KP.carve(new Uint8Array(im4),{minKB:0}).filter(function(x){return x.loai==='raw'});console.log('NEF/ARW:',q4.map(function(x){return x.offset+':'+x.length}).join(' '),'(mong 3000:700000 và 704500:500000)');
if(!(q4.length===2&&q4[0].length===700000&&q4[1].length===500000)){console.log('LỖI');process.exit(1)}
// MP4/MOV/HEIC: tìm theo hộp ftyp, độ dài = cộng các hộp
var mp4=fs.readFileSync('/tmp/kp-mau/video.mp4');function bx(t,n,br){var b=Buffer.alloc(n,0x21);b.writeUInt32BE(n,0);b.write(t,4,'latin1');if(br)b.write(br,8,'latin1');return b}
var heic=Buffer.concat([bx('ftyp',24,'heic'),bx('meta',3000),bx('mdat',200000)]);
var im5=Buffer.concat([Buffer.alloc(6000,3),mp4,Buffer.alloc(2000),heic,Buffer.alloc(700,0),mp4]);
var q5=KP.carve(new Uint8Array(im5),{minKB:0}).filter(function(x){return x.loai==='mp4'||x.loai==='heic'});
console.log('video/HEIC:',q5.map(function(x){return x.loai+'@'+x.offset+':'+x.length}).join(' '),'(mp4 '+mp4.length+', heic '+heic.length+')');
if(!(q5.length===3&&q5[0].length===mp4.length&&q5[1].loai==='heic'&&q5[1].length===heic.length&&q5[2].length===mp4.length)){console.log('LỖI');process.exit(1)}
