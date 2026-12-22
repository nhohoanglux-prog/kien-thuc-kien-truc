var fs=require('fs'),crypto=require('crypto');var jpg=fs.readFileSync('/tmp/kp-mau/anh.jpg');
function mkraw(sz,seed){var b=Buffer.alloc(sz);var x=seed;for(var i=0;i<sz;i++){x=(x*1103515245+12345)&0x7fffffff;b[i]=(x>>16)&255}
 b.write('II*\0',0,'latin1');b.writeUInt32LE(16,4);b.write('CR',8,'latin1');b[10]=2;b[11]=0;b.writeUInt32LE(0,12);
 var tags=[[256,4,1,4000],[257,4,1,3000],[259,3,1,6],[273,4,1,2000],[279,4,1,sz-2000]];b.writeUInt16LE(tags.length,16);
 tags.forEach(function(t,k){var o=18+k*12;b.writeUInt16LE(t[0],o);b.writeUInt16LE(t[1],o+2);b.writeUInt32LE(t[2],o+4);b.writeUInt32LE(t[3],o+8)});b.writeUInt32LE(0,18+tags.length*12);
 jpg.copy(b,2000);return b}
fs.mkdirSync('raw',{recursive:true});fs.mkdirSync('new',{recursive:true});var man={};
for(var i=1;i<=14;i++){var b=mkraw(20e6+i*1e5,i);fs.writeFileSync('raw/IMG_'+(1000+i)+'.CR2',b);man[crypto.createHash('sha256').update(b).digest('hex')]='IMG_'+(1000+i)}
for(var j=1;j<=4;j++){fs.writeFileSync('new/IMG_'+(2000+j)+'.CR2',mkraw(20e6+j*1e5,100+j))}
fs.writeFileSync('man.json',JSON.stringify(man));
