#!/usr/bin/env node
/* Kiểm nhận diện ổ BitLocker (ảnh ổ giả 8 MB tạo trong bộ nhớ). Dùng: node kiem-bitlocker.js */
var KP = require('../cli/nap.js')(), b = Buffer.alloc(8 * 1024 * 1024);
b[446 + 4] = 0x07; b.writeUInt32LE(2048, 446 + 8); b.writeUInt32LE(b.length / 512 - 2048, 446 + 12); b[510] = 0x55; b[511] = 0xAA;
var o = 2048 * 512; b.write('-FVE-FS-', o + 3, 'latin1'); b[o + 510] = 0x55; b[o + 511] = 0xAA;
KP.disk.survey(KP.disk.nodeReader(new Uint8Array(b)), b.length, {}).then(function (r) {
  var ok = r.ghi.join(' ').indexOf('BITLOCKER') >= 0 && r.ents.length === 0; console.log((ok ? '✓' : '✗') + ' nhận diện BitLocker: ' + r.ghi[r.ghi.length - 1].slice(0, 90)); process.exit(ok ? 0 : 1);
});
