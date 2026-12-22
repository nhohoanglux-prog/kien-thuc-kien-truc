var fs=require('fs'),crypto=require('crypto');var KP=require('../../cli/nap.js')();
var sha=function(b){return crypto.createHash('sha256').update(b).digest('hex')};var man=JSON.parse(fs.readFileSync('man.json'));
var buf=fs.readFileSync('sd.img'),u=new Uint8Array(buf);var cv=KP.carve(u,{minKB:1,max:20000}).filter(function(x){return x.loai==='raw'});
var pos={};cv.forEach(function(x){var h=man[sha(Buffer.from(u.subarray(x.offset,x.offset+x.length)))];if(h)pos[h]=x});
var nw=fs.readFileSync('new/IMG_2001.CR2'),fd=fs.openSync('sd.img','r+');
function w(name,frac0,frac1){var x=pos[name],a=x.offset+Math.floor(x.length*frac0),b=x.offset+Math.floor(x.length*frac1);fs.writeSync(fd,nw,0,Math.min(nw.length,b-a),a)}
w('IMG_1001',0,1);w('IMG_1002',0,1);w('IMG_1003',0.5,1);w('IMG_1004',0,0.3);fs.closeSync(fd);
