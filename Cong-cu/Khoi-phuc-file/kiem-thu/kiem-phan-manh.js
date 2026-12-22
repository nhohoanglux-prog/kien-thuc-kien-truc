// Kiểm cắt ảnh phân mảnh: ảnh A bị ảnh B chen vào giữa (ranh giới 512). Mong A báo cụt đúng chỗ B bắt đầu, B nguyên vẹn. Cần /tmp/kp-mau6 (python3 kiem-thu/tao-mau-giau.py /tmp/kp-mau6).
var fs = require('fs'), KP = require('../cli/nap.js')();
var A = fs.readFileSync('/tmp/kp-mau6/base.jpg'), B = fs.readFileSync('/tmp/kp-mau6/prog.jpg'), CL = 4096, cut = Math.floor(A.length / 2 / CL) * CL;
var img = Buffer.concat([Buffer.alloc(8192, 1), A.subarray(0, cut), Buffer.alloc((CL - (cut % CL)) % CL), B, Buffer.alloc(CL - (B.length % CL)), A.subarray(cut), Buffer.alloc(8192, 2)]);
var r = KP.carve(new Uint8Array(img), { minKB: 0 }).filter(function (x) { return x.loai === 'jpg'; });
var okA = r[0] && r[0].offset === 8192 && r[0].cut && r[0].length === cut, okB = r[1] && r[1].offset === 8192 + cut + ((CL - (cut % CL)) % CL) && r[1].length === B.length && !r[1].cut;
// ảnh không phân mảnh có thumbnail EXIF: không được cắt nhầm
var C = fs.readFileSync('/tmp/kp-mau/anh.jpg'), q = KP.carve(new Uint8Array(Buffer.concat([Buffer.alloc(4096, 1), C, Buffer.alloc(4096, 2)])), { minKB: 0 }).filter(function (x) { return x.loai === 'jpg'; });
var okC = q.length === 1 && !q[0].cut && q[0].length === C.length;
console.log('A cụt đúng chỗ:', okA, '| B nguyên:', okB, '| ảnh thường không bị cắt nhầm:', okC);
var ex = r[0] && KP.carveExtract(new Uint8Array(img), r[0]), okG = !!(r[0] && r[0].ghep && ex && /ghep-doan/.test(ex.name) && ex.bytes.length === A.length);
// ghép đoán: mảnh sau của A nằm ngay sau B (cụm kế tiếp) nên ghép lại phải ra đúng A
var okS = okG && Buffer.compare(Buffer.from(ex.bytes), A) === 0;
console.log('ghép đoán ra đúng ảnh gốc (khi mảnh sau liền kề):', okS);
if (!(okA && okB && okC && okS)) { console.log('LỖI'); process.exit(1); }
