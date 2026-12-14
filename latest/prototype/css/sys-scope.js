// ติดชื่อระบบไว้ที่ <html data-sys="…"> ตาม route ปัจจุบัน เพื่อให้ CSS ของแต่ละระบบมีผลเฉพาะหน้าของระบบนั้น
// credit = สินเชื่อ/หลักทรัพย์/ขอสินไหม · dep = เงินฝาก/การเงิน/การลงทุน/บัญชี/ลูกหนี้ตัวแทน · proc = ประมวลผล (+ #loan/ban) · core = อื่นๆ
(function () {
  var MAP = { loan: 'credit', claims: 'credit', deposit: 'dep', finance: 'dep', invest: 'dep', account: 'dep', agent: 'dep', process: 'proc' };
  function sysOf(h) { if (/^#loan\/(ban|cancel-contract|cancel-special-order|cancel-special-pay)(\/|$)/.test(h || '')) return 'proc'; /* หน้าห้ามกู้ + ยกเลิกสัญญา/ใบสั่งชำระพิเศษ/ชำระพิเศษ ใช้ดีไซน์ของระบบประมวลผล */ var m = (h || '').match(/^#([a-z-]+)\//); return (m && MAP[m[1]]) || 'core'; }
  // หน้าระบบประมวลผลใช้ CSS ของต้นทางทั้งชุด (css/proc.css) — ปิดชีตกลาง/ระบบอื่นชั่วคราว
  // เพราะ base.css / dep.css มีกฎที่ต้นทางไม่มี (เช่น .lrq-inbox-tabs width:100%) ทำให้หน้าเพี้ยนจากดีไซน์
  var OFF_IN_PROC = /(shared\/erp-core|css\/base|460-member-registry|css\/dep|css\/credit)\.css(\?|$)/;
  function sheets(s) {
    var ls = document.querySelectorAll('link[rel="stylesheet"][href]');
    for (var i = 0; i < ls.length; i++) { if (OFF_IN_PROC.test(ls[i].getAttribute('href'))) { var off = s === 'proc'; if (ls[i].disabled !== off) ls[i].disabled = off; } }
  }
  function apply() { var s = sysOf(location.hash); if (document.documentElement.dataset.sys !== s) document.documentElement.dataset.sys = s; sheets(s); }
  document.addEventListener('DOMContentLoaded', apply);
  ['pushState', 'replaceState'].forEach(function (k) { var o = history[k]; history[k] = function () { var r = o.apply(this, arguments); apply(); return r; }; });
  window.addEventListener('hashchange', apply);
  window.addEventListener('popstate', apply);
  apply();
})();
