/* Kiểm ổ lớn: so NỘI DUNG file đọc từ ảnh ổ (exFAT/ext4/NTFS...) với bản gốc. Dùng: node kiem-o-dia-lon.js <ảnh> [thư mục mẫu ...] */
var process=require('process'),fs=require('fs'),crypto=require('crypto');var KP=require('../cli/nap.js')();
var sha=function(b){return crypto.createHash('sha256').update(b).digest('hex')};
var goc={};(process.argv.slice(3).length?process.argv.slice(3):['/tmp/kp-mau','/tmp/kp-mau-lon']).forEach(function(d){fs.readdirSync(d).forEach(function(f){var p=d+'/'+f;if(fs.statSync(p).isFile())goc[sha(fs.readFileSync(p))]=f})});
var buf=fs.readFileSync(process.argv[2]),rd=KP.disk.nodeReader(new Uint8Array(buf));
KP.disk.survey(rd,buf.length,{}).then(function(rep){console.log(rep.ghi.join("|"));var hit=0,miss=0,frag=0;
 return rep.ents.reduce(function(p,e){return p.then(function(){return KP.disk.extract(rd,e).then(function(b){if(goc[sha(Buffer.from(b))])hit++;else miss++;})})},Promise.resolve()).then(function(){console.log('khớp gốc',hit,'không khớp',miss)})});
