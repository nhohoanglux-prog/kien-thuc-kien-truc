var fs=require('fs'),crypto=require('crypto');var KP=require('../../cli/nap.js')();
var sha=function(b){return crypto.createHash('sha256').update(b).digest('hex')};var man=JSON.parse(fs.readFileSync('man.json'));
var buf=fs.readFileSync('sd.img'),u=new Uint8Array(buf),rd=KP.disk.nodeReader(u);
KP.disk.survey(rd,buf.length,{}).then(function(rep){var hit={},tot=0;
 return rep.ents.reduce(function(p,e){return p.then(function(){return KP.disk.extract(rd,e).then(function(b){tot++;var h=man[sha(Buffer.from(b))];if(h)hit[h]=(e.inuse?'còn':'xóa')+':'+e.name})})},Promise.resolve()).then(function(){
  console.log('tên (FAT):',tot,'khớp gốc',Object.keys(hit).length);
  var cv=KP.carve(u,{minKB:1,max:20000}).filter(function(x){return x.loai==='raw'});var ch={};
  cv.forEach(function(x){var b=u.subarray(x.offset,x.offset+x.length);var h=man[sha(Buffer.from(b))];if(h)ch[h]=1});
  console.log('carving RAW:',cv.length,'khớp gốc',Object.keys(ch).length);
  var all={};Object.keys(hit).concat(Object.keys(ch)).forEach(function(k){all[k]=1});console.log('hợp:',Object.keys(all).length,'/14 (gốc đã xóa 8, bị ghi đè 4 vùng)');
  console.log(JSON.stringify(hit));
 })});
