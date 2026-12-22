/* Nạp lõi vào Node theo đúng thứ tự (dùng cho CLI và kiểm thử). */
var fs = require('fs'), path = require('path'), vm = require('vm');
module.exports = function () {
  var dir = path.join(__dirname, '..', 'engine');
  var files = fs.readdirSync(dir).filter(function (f) { return /\.js$/.test(f); }).sort();
  var ctx = { atob: atob, btoa: btoa, console: console, TextDecoder: TextDecoder, TextEncoder: TextEncoder, Uint8Array: Uint8Array, Int32Array: Int32Array, Uint16Array: Uint16Array, Uint32Array: Uint32Array, Math: Math, String: String, Date: Date, JSON: JSON, escape: escape, unescape: unescape, decodeURIComponent: decodeURIComponent, encodeURIComponent: encodeURIComponent };
  ctx.self = ctx; ctx.globalThis = ctx; vm.createContext(ctx);
  files.forEach(function (f) { vm.runInContext(fs.readFileSync(path.join(dir, f), 'utf8'), ctx, { filename: f }); });
  return ctx.KP;
};
