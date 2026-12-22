(function (root) {
'use strict';
var KP = root.KP, U = KP.util;
/* Nhận diện dấu hiệu mã độc tống tiền (ransomware). Chỉ CHẨN ĐOÁN, không giải mã được. */
var EXTS = ['locked', 'lock', 'locky', 'encrypted', 'encrypt', 'crypt', 'crypted', 'crypto', 'cry', 'enc', 'wncry', 'wnry', 'wcry', 'ryk', 'ryuk', 'conti', 'lockbit', 'royal', 'akira', 'blackcat', 'alphv', 'hive', 'babuk', 'zeppelin', 'globeimposter', 'gandcrab', 'crab', 'krab', 'phobos', 'eking', 'eight', 'dharma', 'wallet', 'arena', 'djvu', 'djvuu', 'djvur', 'djvus', 'tro', 'rumba', 'stop', 'mallox', 'tohnichi', 'makop', 'play', 'medusa', 'medusalocker', 'basta', 'cerber', 'zepto', 'odin', 'thor', 'aesir', 'zzzzz', 'kraken', 'darkside', 'revil', 'sodinokibi', 'nefilim', 'maze', 'egregor', 'clop', 'cl0p', 'ccc', 'abc', 'xyz', 'micro', 'vvv', 'ecc', 'ezz', 'exx', 'bleep', 'darkness', 'fucked', 'pay', 'paym', 'payms', 'paymst', 'paymts', 'pzdc', 'xtbl', 'cbf', 'bip', 'blind', 'rapid', 'ransom', 'ransomed', 'kkk', 'lol', 'hacked', 'bitcoin', 'btc', 'rdm', 'mrcr1', 'dcrtr', 'erif', 'rwx', 'sauron', 'avdn', 'rzx', 'dcrtr'];
var NOTES = [/^readme/i, /how[_ \-]?to[_ \-]?(decrypt|recover|restore)/i, /^decrypt/i, /^restore[_ \-]?files/i, /^recover[_ \-]?files/i, /^!+\s*read/i, /^_?readme\.txt$/i, /^@please_read_me@/i, /^files[_ \-]?encrypted/i, /^info\.hta$/i, /^help_decrypt/i, /^your[_ \-]?files/i, /ransom/i, /^restore-my-files/i, /^_how_to_restore/i, /^#decrypt/i];
KP.ransom = {
  extHit: function (name) {
    var base = U.baseOf(name).toLowerCase(), parts = base.split('.'), hits = [];
    if (parts.length < 2) return hits;
    var last = parts[parts.length - 1];
    if (EXTS.indexOf(last) >= 0) hits.push('đuôi ".' + last + '" thuộc nhóm mã hóa/tống tiền hay gặp');
    if (/\.id[\-\[_]/i.test(base) || /\[[^\]]+@[^\]]+\]/.test(base) || /\.[a-z0-9._%+\-]+@[a-z0-9.\-]+\.[a-z]+/i.test(base)) hits.push('tên file chứa ID/email liên hệ (kiểu Dharma/Phobos)');
    if (parts.length >= 3 && KP.extNhom(parts[parts.length - 2]) && !KP.extNhom(last) && last.length >= 3 && last.length <= 12) hits.push('đuôi kép: ".' + parts[parts.length - 2] + '.' + last + '" (đuôi lạ gắn thêm sau đuôi thật)');
    return hits;
  },
  noteName: function (name) { var b = U.baseOf(name); for (var i = 0; i < NOTES.length; i++) if (NOTES[i].test(b)) return true; return false; },
  noteText: function (b) {
    if (b.length > 200000 || KP.textScore(b) < 0.9) return false;
    var s = U.latin1(b).toLowerCase();
    var k = 0; ['bitcoin', 'btc', 'decrypt', 'encrypted', 'your files', 'ransom', '.onion', 'tor browser', 'private key', 'unique id', 'tox', 'wallet', 'mã hóa', 'giải mã'].forEach(function (w) { if (s.indexOf(w) >= 0) k++; });
    return k >= 3;
  },
  huongDan: function () {
    return ['CÔ LẬP NGAY: rút dây mạng/tắt Wi‑Fi, KHÔNG tắt nguồn đột ngột nếu máy còn chạy (có thể còn khóa giải mã trong RAM), KHÔNG format, KHÔNG cài lại Windows.',
      'Chụp ảnh thông báo đòi tiền, ghi lại đuôi file và tên file ghi chú; giữ nguyên các file đã mã hóa (có thể giải mã được sau này).',
      'Tra loại mã độc bằng ID Ransomware (id-ransomware.malwarehunterteam.com) và công cụ giải mã miễn phí ở nomoreransom.org; chỉ tải công cụ từ các trang này.',
      'Tìm bản sao còn nguyên: Previous Versions / bản sao bóng (vssadmin list shadows), lịch sử phiên bản OneDrive/Google Drive/Dropbox, ổ sao lưu NAS, USB, email đã gửi.',
      'Trước khi dùng lại máy: quét và làm sạch bằng công cụ chính hãng, đổi mọi mật khẩu từ một máy khác sạch.',
      'Không trả tiền chuộc nếu chưa hỏi chuyên gia: không có gì đảm bảo giải mã được.'];
  }
};
KP.analyzeRansom = function (b, ctx) {
  var hits = KP.ransom.extHit(ctx.name), ent = ctx.entropy, det = ctx.det;
  if (KP.ransom.noteName(ctx.name) && KP.ransom.noteText(b)) { ctx.add('loi', 'ransom-note', 'Đây là TỜ GHI CHÚ ĐÒI TIỀN của mã độc tống tiền', 'Có tên file và nội dung điển hình. Máy/ổ này nhiều khả năng đã bị mã hóa dữ liệu.'); ctx.meta.ransomware = true; }
  var coId = hits.some(function (h) { return /ID\/email/.test(h); });
  if (hits.length && det.id !== 'unknown' && det.id !== 'zero' && det.chacChan && !coId) {
    /* chữ ký file còn nguyên thì không phải file đã bị mã hóa; đuôi lạ (.abc...) thường chỉ là bị đổi tên */
    ctx.add(/\.(abc|xyz)$/i.test(ctx.name) ? 'info' : 'canh-bao', 'ransom-ext', 'Đuôi tên file giống đuôi mã độc hay đặt, nhưng nội dung vẫn đọc được là ' + det.nhan, 'Nhiều khả năng chỉ bị đổi tên. Nếu nhiều file trong máy cùng bị đổi đuôi lạ thì nên quét mã độc.');
  } else if (hits.length && !coId && (/\.(abc|xyz)$/i.test(ctx.name) || (EXTS.indexOf(U.extOf(ctx.name)) < 0 && !(det.id === 'unknown' && ent > 7.5)))) {
    /* .abc/.xyz (và "đuôi kép" trên file không giống dữ liệu mã hóa) thường chỉ do đổi tên hoặc hỏng đầu file: không báo động mã độc */
    ctx.add(det.id === 'unknown' && ent > 7.5 ? 'canh-bao' : 'info', 'ransom-ext', 'Đuôi lạ ".' + U.extOf(ctx.name) + '": nhiều khả năng bị đổi tên hoặc hỏng, chưa đủ dấu hiệu mã độc', 'Chỉ nghi mã độc tống tiền nếu rất nhiều file đột ngột đổi đuôi mà bạn không làm, hoặc có tờ ghi chú đòi tiền.');
  } else if (hits.length) {
    var unknown = det.id === 'unknown' && ent > 7.5;
    ctx.add('loi', 'ransom-ext', 'Nghi ngờ mã độc tống tiền: ' + hits.join('; '), unknown ? 'Nội dung gần như ngẫu nhiên (entropy ' + ent.toFixed(2) + '/8) và không còn chữ ký file: đúng với dữ liệu đã mã hóa.' : 'Nhưng nội dung vẫn nhận ra được là ' + det.nhan + ' nên có thể chỉ bị đổi tên, hoặc mới mã hóa một phần.');
    ctx.meta.ransomware = true;
  } else if (det.id === 'unknown' && ent > 7.9 && b.length > 1024 && ctx.ext && !KP.extNhom(ctx.ext) === false && ['zip', 'rar', 'gz', '7z'].indexOf(ctx.ext) < 0) {
    ctx.add('canh-bao', 'ransom-ent', 'Nội dung gần như ngẫu nhiên (entropy ' + ent.toFixed(2) + '/8) và không nhận ra loại file', 'Đuôi ".' + ctx.ext + '" là loại thường KHÔNG nén mạnh. Có thể bị mã hóa (ransomware hoặc phần mềm khóa), hoặc là file nén/đã mã hóa hợp lệ.');
  }
};
})(typeof self !== 'undefined' ? self : (typeof globalThis !== 'undefined' ? globalThis : this));
