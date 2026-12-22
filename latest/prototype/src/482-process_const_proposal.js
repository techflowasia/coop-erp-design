// ════════════════════════════════════════════════════════════════════
//  ระบบประมวลผลและจัดเก็บ › ค่าคงที่ — ข้อเสนอการออกแบบ 4 หน้า (ต้นแบบ · รอทีมออกแบบทบทวน)
//    1) อัตราค่าธรรมเนียมแรกเข้า   #process/const-entry-fee    (เมนู 030105)
//    2) เกณฑ์จัดชั้นลูกหนี้        #process/const-debtor-class (เมนู 030107)
//    3) สิทธิ์ผู้ยกเลิกรายการ      #process/const-cancel-level (เมนู 030110)
//    4) ทะเบียนขั้นปิดงาน          #process/const-close-step   (เมนู 030111)
//  ไฟล์นี้เป็นไฟล์ใหม่ทั้งหมด (สคริปต์ธรรมดา ไม่ผ่าน Babel) — ไม่แก้โค้ดหน้าเดิม
//  • ลงทะเบียน route เองด้วยเทคนิคเดียวกับ src/456-process_new_routes.js (ดัก <main className="main">)
//  • ไม่มีข้อมูลสาธิต: เริ่มว่าง ให้เพิ่มเองในหน้าต่าง · เก็บใน localStorage (แบบเดียวกับหน้าค่าคงที่เดิม)
//  • ค่าตัวเลือกที่ใส่ไว้ = เฉพาะที่ Feature Pack ระบุชัด (หน่วยนับ งวด/เดือน · ชนิดการปิด 3 ชนิด ·
//    ประเภทรายการยกเลิก 8 ประเภท · ระดับสิทธิ์ 2 ระดับ · ระบบเจ้าของขั้น 2 ค่า)
//  • ถ้อยคำที่ผู้ว่าจ้างยังไม่ตัดสิน ขึ้นต้นด้วย "(ถ้อยคำรอข้อสรุป)" — ไม่ใช่ข้อความจริงที่ยืนยันแล้ว
// ════════════════════════════════════════════════════════════════════
(function () {
  if (typeof React === 'undefined' || window.__pcpProposalLoaded) return;
  window.__pcpProposalLoaded = true;

  var h = React.createElement;
  var G = '#237450', SOFT = '#eafef2', LINE = '#f0f0f0';
  var PEND = '(ถ้อยคำรอข้อสรุป) ';
  var NO_PERM = 'ท่านไม่มีสิทธิ์ใช้งานส่วนนี้ กรุณาติดต่อผู้ดูแลระบบ';
  var BADGE = 'ข้อเสนอการออกแบบ — รอทีมออกแบบทบทวน';

  // ─── ตัวช่วยทั่วไป ───────────────────────────────────────────────
  var pad = function (n) { return String(n).padStart(2, '0'); };
  var stamp = function () {
    var t = new Date();
    return t.getFullYear() + '-' + pad(t.getMonth() + 1) + '-' + pad(t.getDate()) + ' ' + pad(t.getHours()) + ':' + pad(t.getMinutes());
  };
  var todayISO = function () {
    var t = new Date();
    return t.getFullYear() + '-' + pad(t.getMonth() + 1) + '-' + pad(t.getDate());
  };
  var fmtD = function (iso) {
    var m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
    return m ? m[3] + '/' + m[2] + '/' + (Number(m[1]) + 543) : '—';
  };
  var when = function (v) {
    if (!v) return '—';
    var m = String(v).match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2}))?/);
    if (!m) return String(v);
    return m[3] + '/' + m[2] + '/' + (Number(m[1]) + 543) + (m[4] ? ' ' + m[4] + ':' + m[5] + ' น.' : '');
  };
  var parseD = function (s) {
    var m = String(s || '').trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    if (!m) return null;
    var d = Number(m[1]), mo = Number(m[2]), y = Number(m[3]);
    if (y > 2400) y -= 543;
    var dt = new Date(y, mo - 1, d);
    if (dt.getFullYear() !== y || dt.getMonth() !== mo - 1 || dt.getDate() !== d) return null;
    return y + '-' + pad(mo) + '-' + pad(d);
  };
  var byteLen = function (s) {
    s = String(s == null ? '' : s);
    if (typeof TextEncoder !== 'undefined') return new TextEncoder().encode(s).length;
    var n = 0;
    for (var i = 0; i < s.length; i++) { var c = s.charCodeAt(i); n += c < 0x80 ? 1 : c < 0x800 ? 2 : 3; }
    return n;
  };
  var money = function (v) {
    return Number(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };
  // ระเบียนตัวอย่าง: m(ข้อมูล, รหัส, วันเวลาสร้าง, ผู้สร้าง, สถานะ)
  var mkSeed = function (prefix) {
    return function (d, n, at, by, st) { return Object.assign({ id: prefix + 'S' + n, status: st || 'ACTIVE', createdBy: by, createdAt: at, updatedBy: by, updatedAt: at }, d); };
  };
  var who = function () { return (window.LOGIN_USER && window.LOGIN_USER.name) || 'มนตรี ศรีสุข'; };
  var load = function (key, fallback) {
    try { var s = localStorage.getItem(key); if (s) return JSON.parse(s); } catch (e) {}
    return fallback;
  };
  var save = function (key, v) { try { localStorage.setItem(key, JSON.stringify(v)); } catch (e) {} };
  var uid = function (p) { return p + Date.now() + '-' + Math.floor(Math.random() * 1000); };

  // ─── ไอคอน + สไตล์ (ตามหน้าค่าคงที่เดิม: หน่วยงาน/รหัสเขต) ───────────
  var D_SEARCH_PLUS = 'M8 3v10M3 8h10';
  var D_EDIT = 'm3 13 1-3 7-7 2 2-7 7-3 1Z';
  var D_INFO = 'M8 7v4M8 5v.5M2.5 8a5.5 5.5 0 1 1 11 0 5.5 5.5 0 0 1-11 0Z';
  var D_HIST = 'M2.5 8a5.5 5.5 0 1 0 1.7-4M2.5 2.5v3h3M8 5v3.2l2 1.3';
  var D_CLOSE = 'M4 4l8 8M12 4l-8 8';
  function Ico(p) {
    return h('svg', { width: p.s || 14, height: p.s || 14, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', strokeWidth: '1.4', strokeLinecap: 'round', strokeLinejoin: 'round', style: { flexShrink: 0 }, 'aria-hidden': 'true' }, h('path', { d: p.d }));
  }
  var btnStyle = function (primary, small) {
    return {
      display: 'inline-flex', alignItems: 'center', gap: 6, height: small ? 28 : 32, padding: small ? '0 10px' : '0 16px',
      border: '1px solid ' + (primary ? G : '#d9d9d9'), background: primary ? G : '#fff', borderRadius: 4,
      fontFamily: 'inherit', fontSize: small ? 12 : 13, color: primary ? '#fff' : 'rgba(0,0,0,.88)', cursor: 'pointer', whiteSpace: 'nowrap', flexShrink: 0
    };
  };
  var TH = { textAlign: 'left', fontWeight: 600, fontSize: 12, padding: '9px 10px', borderBottom: '1px solid ' + LINE, color: 'rgba(0,0,0,.88)' };
  var TD = { padding: '10px', borderBottom: '1px solid ' + LINE, verticalAlign: 'middle', fontSize: 13 };
  var LBL = { display: 'block', fontSize: 12, fontWeight: 600, color: 'rgba(0,0,0,.65)', marginBottom: 5 };
  var INP = { width: '100%', height: 32, padding: '0 10px', border: '1px solid #d9d9d9', borderRadius: 4, fontFamily: 'inherit', fontSize: 13, color: 'rgba(0,0,0,.88)', outline: 'none', boxSizing: 'border-box', background: '#fff' };
  var RO = Object.assign({}, INP, { background: '#f7f8f7', color: 'rgba(0,0,0,.65)', cursor: 'not-allowed' });
  var NOTE = { display: 'flex', alignItems: 'flex-start', gap: 6, marginTop: 8, fontSize: 12, color: 'rgba(0,0,0,.55)', lineHeight: 1.5, maxWidth: 900 };

  var Req = function () { return h('span', { style: { color: '#cf1322' } }, '*'); };
  var Fld = function (label, req, control, hint, id) {
    return h('div', { key: label },
      h('label', { style: LBL, htmlFor: id }, label, req ? ' ' : null, req ? h(Req) : null),
      control,
      hint ? h('div', { style: { fontSize: 11.5, color: 'rgba(0,0,0,.5)', marginTop: 4, lineHeight: 1.5 } }, hint) : null);
  };
  var Alert = function (msg) {
    return h('div', { role: 'alert', style: { display: 'flex', alignItems: 'flex-start', gap: 8, background: '#fff2f0', border: '1px solid #ffccc7', borderRadius: 4, padding: '8px 12px', fontSize: 12.5, color: '#cf1322', lineHeight: 1.5 } }, h(Ico, { d: D_INFO, s: 13 }), h('span', null, msg));
  };

  // ─── ตัวเลือกประเภทการสมัคร (ใช้รายการเดียวกับหน้า "ประเภทการสมัคร") ──
  var APPLY_SEED = [{ code: '01', name: 'ครั้งที่ 1' }, { code: '02', name: 'ครั้งที่ 2' }, { code: '03', name: 'ครั้งที่ 3' }, { code: 'ยย', name: '(ไม่ระบุ)' }];
  var applyAll = function () {
    var l = load('const_apply_type_v2', null) || load('const_apply_type', null);
    if (!l || !l.length) l = APPLY_SEED;
    return l.map(function (r) { return { code: r.code, name: r.name, enabled: r.enabled !== false }; });
  };
  var applyName = function (code) {
    var r = applyAll().filter(function (x) { return x.code === code; })[0];
    return r ? r.name + (r.enabled ? '' : ' (ปิดใช้งาน)') : String(code || '—');
  };

  // ─── หน้าต่างพื้นฐาน ──────────────────────────────────────────────
  // DS popup ฟอร์ม: M 560 · L 760 (ฟอร์มยาว/ตารางหลายคอลัมน์) · สูงไม่เกิน 85% ของจอ เนื้อหาเลื่อน หัว/ปุ่มอยู่กับที่ (2026-12-22)
  function Modal(p) {
    return h('div', { 'data-pc-own': '1', style: { position: 'fixed', inset: 0, background: 'rgba(0,0,0,.45)', zIndex: 900, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }, onClick: p.onClose },
      h('div', { role: 'dialog', 'aria-modal': 'true', 'aria-label': p.title, onClick: function (e) { e.stopPropagation(); }, style: { width: (p.width || 560) > 600 ? 760 : 560, maxWidth: '100%', maxHeight: '85vh', display: 'flex', flexDirection: 'column', background: '#fff', borderRadius: 8, boxShadow: '0 6px 24px rgba(0,0,0,.18)', overflow: 'hidden' } },
        h('div', { style: { display: 'flex', alignItems: 'center', gap: 12, padding: '16px 24px', borderBottom: '1px solid ' + LINE, flexShrink: 0 } },
          h('span', { style: { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 34, height: 34, borderRadius: 9999, background: SOFT, color: G } }, h(Ico, { d: p.icon || D_SEARCH_PLUS, s: 16 })),
          h('div', { style: { minWidth: 0 } },
            h('h2', { style: { margin: 0, fontSize: 16, fontWeight: 600, color: 'rgba(0,0,0,.88)' } }, p.title),
            p.sub ? h('div', { style: { fontSize: 12, color: 'rgba(0,0,0,.55)', marginTop: 2 } }, p.sub) : null),
          h('span', { style: { flex: 1 } }),
          h('button', { type: 'button', onClick: p.onClose, 'aria-label': 'ปิด', title: 'ปิด', style: { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 28, height: 28, border: 'none', background: 'transparent', borderRadius: 4, color: 'rgba(0,0,0,.45)', cursor: 'pointer', flexShrink: 0 } }, h(Ico, { d: D_CLOSE, s: 16 }))),
        h('div', { style: { flex: '1 1 auto', overflowY: 'auto', minHeight: 0 } }, p.children),
        p.footer ? h('div', { style: { flexShrink: 0 } }, p.footer) : null));
  }

  // ชื่อปุ่มยืนยันในหน้าต่างเพิ่ม = ไอคอนถูก + "สร้าง" + ชื่อเมนู (มาจาก addLabel ของหน้า) 2026-12-14
  var CreateLabelCtx = React.createContext('');
  function FormShell(p) {
    var isEdit = !!p.rec;
    var createLabel = React.useContext(CreateLabelCtx) || ('สร้าง' + p.entity);
    var st = React.useState(function () { return p.init(); }); var f = st[0], setF = st[1];
    var rs = React.useState(''); var reason = rs[0], setReason = rs[1];
    var es = React.useState(''); var err = es[0], setErr = es[1];
    var bs = React.useState(false); var busy = bs[0], setBusy = bs[1];
    var init0 = React.useRef(null); if (init0.current === null) init0.current = JSON.stringify(f);
    var us = React.useState(false); var asking = us[0], setAsking = us[1];
    var dirty = JSON.stringify(f) !== init0.current || reason.trim() !== '';
    // ปิดแบบฟอร์ม (× · ยกเลิก · Esc · คลิกนอกหน้าต่าง) ขณะมีค่าต่างจากตอนเปิด → ถามก่อน
    var tryClose = function () { if (dirty && window.PcUnsavedModal) setAsking(true); else p.onClose(); };
    var trRef = React.useRef(tryClose); trRef.current = tryClose;
    var askRef = React.useRef(false); askRef.current = asking;
    React.useEffect(function () {
      var k = function (e) { if (e.key === 'Escape' && !askRef.current) { e.stopPropagation(); trRef.current(); } };
      window.addEventListener('keydown', k);
      return function () { window.removeEventListener('keydown', k); };
    }, []);
    var set = function (k, v) { setF(function (o) { var n = Object.assign({}, o); n[k] = v; return n; }); setErr(''); };
    var submit = function () {
      if (busy) return;
      var e = p.validate(f, isEdit ? reason : null);
      if (e) { setErr(e); return; }
      setBusy(true);
      var r = p.onSave(f, reason);
      if (typeof r === 'string') { setErr(r); setBusy(false); }
    };
    return h(Modal, {
      title: (isEdit ? 'แก้ไข' : 'เพิ่ม') + p.entity, sub: isEdit ? p.recLabel : p.hint, width: p.width, icon: isEdit ? D_EDIT : D_SEARCH_PLUS, onClose: tryClose,
      footer: h('div', { style: { display: 'flex', justifyContent: 'flex-end', gap: 8, padding: '12px 24px', borderTop: '1px solid ' + LINE, background: '#fafafa' } },
        asking ? h(window.PcUnsavedModal, { onKeep: function () { setAsking(false); }, onClose: function () { setAsking(false); p.onClose(); } }) : null,
        // ปุ่ม "ยกเลิก" ท้ายแบบฟอร์ม → ถาม "ทิ้งการแก้ไข?" ทุกครั้ง (2026-12-10) · × / Esc / คลิกนอกหน้าต่าง ถามเมื่อมีการเปลี่ยนแปลง
        h('button', { type: 'button', 'data-pc-own': '1', style: btnStyle(false), onClick: function () { if (window.PcUnsavedModal) setAsking(true); else p.onClose(); } }, 'ยกเลิก'),
        h('button', { type: 'button', style: Object.assign(btnStyle(true), busy ? { opacity: .6, cursor: 'not-allowed' } : {}), disabled: busy, onClick: submit }, isEdit ? 'บันทึกการแก้ไข' : [window.Icon ? h(window.Icon, { key: 'i', name: 'check', size: 14 }) : null, createLabel]))
    },
      h('div', { style: { padding: 24, display: 'grid', gap: 14 } },
        isEdit && p.rec.updatedAt ? h('div', { style: { display: 'flex', alignItems: 'center', gap: 8, padding: '8px 12px', border: '1px solid #1677ff', borderRadius: 4, background: '#e6f4ff', fontSize: 12.5, color: 'rgba(0,0,0,.65)', lineHeight: 1.5 } }, h(Ico, { d: D_INFO, s: 13 }), h('span', null, 'บันทึกล่าสุดโดย ', h('b', null, p.rec.updatedBy || p.rec.createdBy), ' เมื่อ ', h('b', null, when(p.rec.updatedAt)))) : null,
        p.fields(f, set, isEdit),
        isEdit && p.needReason ? Fld('เหตุผลการแก้ไข', true,
          h('textarea', { id: 'pcp-reason', rows: 3, style: Object.assign({}, INP, { height: 'auto', minHeight: 72, padding: '7px 10px', lineHeight: 1.5, resize: 'vertical' }), value: reason, placeholder: 'ระบุเหตุผลที่ต้องแก้ไข', onChange: function (e) { setReason(e.target.value); setErr(''); } }),
          'บังคับกรอกทุกครั้งที่แก้ไข · ไม่เกิน 255 ตัวอักษรไทย', 'pcp-reason') : null,
        err ? Alert(err) : null));
  }

  // ─── ประวัติการเปลี่ยนแปลง (อ่านอย่างเดียว) ──────────────────────────
  function HistoryModal(p) {
    var rows = p.rows.slice().sort(function (a, b) { return a.at < b.at ? 1 : a.at > b.at ? -1 : b.seq - a.seq; });
    return h(Modal, {
      title: 'ประวัติการเปลี่ยนแปลง', sub: p.label, width: 900, icon: D_HIST, onClose: p.onClose,
      footer: h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, padding: '12px 20px', borderTop: '1px solid ' + LINE, background: '#fafafa' } },
        h('span', { style: { fontSize: 12, color: 'rgba(0,0,0,.55)' } }, 'อ่านอย่างเดียว — ลบหรือแก้ประวัติไม่ได้ · เรียงล่าสุดก่อน'),
        h('button', { type: 'button', style: btnStyle(false), onClick: p.onClose }, 'ปิด'))
    },
      h('div', { style: { padding: '8px 20px 16px', overflowX: 'auto' } },
        h('table', { style: { width: '100%', minWidth: 720, borderCollapse: 'collapse' } },
          h('thead', null, h('tr', { style: { background: '#fafafa' } },
            ['เวลา', 'ผู้ทำ', 'การกระทำ', 'สรุป', 'ค่าก่อน → ค่าหลัง', 'เหตุผล'].map(function (c) { return h('th', { key: c, style: TH }, c); }))),
          h('tbody', null,
            rows.length === 0 ? h('tr', null, h('td', { colSpan: 6, style: Object.assign({}, TD, { textAlign: 'center', color: 'rgba(0,0,0,.55)', padding: '28px 12px' }) }, 'ยังไม่มีประวัติ')) : null,
            rows.map(function (r) {
              return h('tr', { key: r.id },
                h('td', { style: Object.assign({}, TD, { whiteSpace: 'nowrap' }) }, when(r.at)),
                h('td', { style: Object.assign({}, TD, { whiteSpace: 'nowrap' }) }, r.by),
                h('td', { style: Object.assign({}, TD, { whiteSpace: 'nowrap' }) }, h('span', { className: r.action === 'ปิดใช้งาน' ? 'pill neutral' : 'pill ok' }, r.action)),
                h('td', { style: TD }, r.summary),
                h('td', { style: Object.assign({}, TD, { minWidth: 220 }) }, (r.changes || []).map(function (c, i) {
                  return h('div', { key: i, style: { fontSize: 12, lineHeight: 1.6 } },
                    h('span', { style: { color: 'rgba(0,0,0,.55)' } }, c.field + ': '),
                    h('span', { style: { color: 'rgba(0,0,0,.45)', textDecoration: c.before && c.before !== '—' ? 'line-through' : 'none' } }, c.before || '—'),
                    ' → ', h('b', null, c.after || '—'));
                })),
                h('td', { style: Object.assign({}, TD, { fontSize: 12 }) }, r.reason || '—'));
            })))));
  }

  // ─── ยืนยันเปิด/ปิดใช้งาน · แจ้งผล (ใช้ของระบบ ถ้าไม่มีใช้แบบสำรอง) ─────
  function Confirm(p) {
    if (window.PcToggleConfirm || window.ToggleConfirmModal) {
      return h(window.PcToggleConfirm || window.ToggleConfirmModal, { next: p.next, title: p.title, subtitle: p.subtitle, detail: p.detail, onCancel: p.onCancel, onConfirm: p.onConfirm });
    }
    return h(Modal, { title: p.title, sub: p.subtitle, width: 460, icon: D_INFO, onClose: p.onCancel,
      footer: h('div', { style: { display: 'flex', justifyContent: 'flex-end', gap: 8, padding: '14px 20px', borderTop: '1px solid ' + LINE, background: '#fafafa' } },
        h('button', { type: 'button', style: btnStyle(false), onClick: p.onCancel }, 'ยกเลิก'),
        h('button', { type: 'button', style: btnStyle(true), onClick: p.onConfirm }, 'ยืนยัน')) },
      h('div', { style: { padding: 20, fontSize: 13, lineHeight: 1.6 } }, p.detail));
  }
  function Done(p) {
    if (window.PcStatusDone || window.StatusModal) return h(window.PcStatusDone || window.StatusModal, { variant: 'success', title: p.title, detail: p.detail, onClose: p.onClose });
    return h(Modal, { title: p.title, width: 420, icon: D_INFO, onClose: p.onClose,
      footer: h('div', { style: { display: 'flex', justifyContent: 'flex-end', padding: '14px 20px', borderTop: '1px solid ' + LINE } }, h('button', { type: 'button', style: btnStyle(true), onClick: p.onClose }, 'ตกลง')) },
      h('div', { style: { padding: 20, fontSize: 13 } }, p.detail));
  }

  // ════════════════════════════════════════════════════════════════
  //  หน้ารายการกลาง (ใช้ร่วม 4 หน้า)
  // ════════════════════════════════════════════════════════════════
  var SIMS = [
    ['normal', 'ปกติ'], ['loading', 'กำลังโหลด'], ['error', 'โหลดไม่สำเร็จ'], ['noview', 'ไม่มีสิทธิ์ดู'],
    ['viewonly', 'ดูได้อย่างเดียว'], ['noedit', 'ดู + เพิ่ม (ไม่มีสิทธิ์แก้ไข)']
  ];

  function PcpPage(p) {
    var cfg = p.cfg;
    // ข้อมูลตัวอย่าง (mock) — ใช้เมื่อยังไม่มีข้อมูลที่บันทึกไว้ในเครื่อง (2026-12-10)
    var seeded = React.useMemo(function () {
      var st = load(cfg.key, null);
      if (st && st.length) return { rows: st, hist: load(cfg.key + '_hist', []) };
      var rs = cfg.seed ? cfg.seed() : [];
      var hs = rs.map(function (r, i) { return { id: 'H-S' + i, seq: i + 1, targetId: r.id, at: r.createdAt, by: r.createdBy, action: 'เพิ่ม', summary: cfg.createSummary(r), changes: cfg.createChanges(r), reason: '' }; });
      return { rows: rs, hist: hs };
    }, [cfg.key]);
    var s1 = React.useState(function () { return seeded.rows; }); var rows = s1[0], setRows = s1[1];
    var s2 = React.useState(function () { return seeded.hist; }); var hist = s2[0], setHist = s2[1];
    var s3 = React.useState('normal'); var sim = s3[0], setSim = s3[1];
    var s4 = React.useState(null); var form = s4[0], setForm = s4[1];
    var s5 = React.useState(null); var confirm = s5[0], setConfirm = s5[1];
    var s6 = React.useState(null); var showHist = s6[0], setShowHist = s6[1];
    var s7 = React.useState(null); var done = s7[0], setDone = s7[1];
    var s8 = React.useState({}); var open = s8[0], setOpen = s8[1];
    var s9 = React.useState(''); var blockMsg = s9[0], setBlockMsg = s9[1];
    // ค้นหา + แบ่งหน้า ตาม DS (ListSearch / Pagination) 2026-12-10
    var sQ = React.useState(''); var q = sQ[0], setQ = sQ[1];
    var sA = React.useState(''); var applied = sA[0], setApplied = sA[1];
    var sP = React.useState(1); var page = sP[0], setPage = sP[1];
    var sZ = React.useState(20); var per = sZ[0], setPer = sZ[1];
    var blocked = function (r) { var m = cfg.blockOf ? cfg.blockOf(r, sim) : ''; if (m) setBlockMsg(m); return !!m; };

    var simList = SIMS.concat(cfg.extraSims || []);
    var full = sim === 'normal' || sim === 'used' || /^run-/.test(sim);
    var perms = { view: sim !== 'noview', create: full || sim === 'noedit', edit: full };
    var persist = function (nextRows, nextHist) {
      if (nextRows) { setRows(nextRows); save(cfg.key, nextRows); }
      if (nextHist) { setHist(nextHist); save(cfg.key + '_hist', nextHist); }
    };
    var entry = function (target, action, summary, changes, reason) {
      return { id: uid('H-'), seq: hist.length + 1, targetId: target.id, at: stamp(), by: who(), action: action, summary: summary, changes: changes || [], reason: reason ? String(reason).trim() : '' };
    };
    var canEditRow = function (r) { return !!cfg.edit && perms.edit && cfg.canEdit(r, sim); };

    var doSave = function (data, reason) {
      var at = stamp();
      if (form && form.rec) {
        var old = rows.filter(function (r) { return r.id === form.rec.id; })[0];
        if (!old || !cfg.canEdit(old, 'normal')) return PEND + 'แก้ไขรายการนี้ไม่ได้แล้ว';
        var nr = Object.assign({}, old, cfg.toRecord(data, old), { updatedBy: who(), updatedAt: at });
        var changes = cfg.diff(old, nr);
        if (!changes.length) return PEND + 'ไม่มีค่าที่เปลี่ยนแปลง';
        persist(rows.map(function (r) { return r.id === old.id ? nr : r; }), hist.concat([entry(nr, 'แก้ไข', cfg.updateSummary(nr), changes, reason)]));
        setDone({ title: PEND + 'บันทึกการแก้ไขแล้ว', detail: cfg.entity + ' ' + cfg.label(nr) + ' ถูกแก้ไขแล้ว' });
      } else {
        var rec = Object.assign({ id: uid(cfg.idPrefix) }, cfg.toRecord(data, null), { status: 'ACTIVE', createdBy: who(), createdAt: at, updatedBy: who(), updatedAt: at });
        persist(rows.concat([rec]), hist.concat([entry(rec, 'เพิ่ม', cfg.createSummary(rec), cfg.createChanges(rec))]));
        setDone({ title: PEND + 'เพิ่ม' + cfg.entity + 'แล้ว', detail: cfg.entity + ' ' + cfg.label(rec) + ' ถูกเพิ่มเข้าระบบแล้ว' });
      }
      setForm(null);
      return true;
    };
    var applyToggle = function () {
      var r = confirm.rec, next = confirm.next;
      var nr = Object.assign({}, r, { status: next ? 'ACTIVE' : 'INACTIVE', updatedBy: who(), updatedAt: stamp() });
      persist(rows.map(function (x) { return x.id === r.id ? nr : x; }), hist.concat([entry(nr, next ? 'เปิดใช้งาน' : 'ปิดใช้งาน', (next ? 'เปิดใช้งาน ' : 'ปิดใช้งาน ') + cfg.label(nr), [{ field: 'สถานะ', before: next ? 'ปิดใช้งาน' : 'เปิดใช้งาน', after: next ? 'เปิดใช้งาน' : 'ปิดใช้งาน' }])]));
      setDone({ title: PEND + (next ? 'เปิดใช้งานแล้ว' : 'ปิดใช้งานแล้ว'), detail: cfg.entity + ' ' + cfg.label(nr) });
      setConfirm(null);
    };

    // ----- ส่วนหัว -----
    var head = h('div', { style: { display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' } },
      h('div', { style: { minWidth: 0 } },
        h('div', { style: { display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' } },
          h('h1', { style: { margin: 0, fontSize: 18, fontWeight: 700, lineHeight: 1.3, color: 'rgba(0,0,0,.88)' } }, cfg.title)),
        h('p', { style: { margin: '4px 0 0', fontSize: 12, color: 'rgba(0,0,0,.65)', lineHeight: 1.5, maxWidth: 820 } }, cfg.subtitle)),
      h('div', { style: { display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0, flexWrap: 'wrap' } },
        // ตัวจำลองสถานะ (เฉพาะต้นแบบ) เอาออกตามที่ตกลง 2026-12-10 — หน้าจอแสดงสถานะปกติเสมอ
        perms.view && sim !== 'loading' && sim !== 'error' && perms.create
          ? h('button', { type: 'button', style: btnStyle(true), onClick: function () { setForm({ rec: null }); } }, h(Ico, { d: D_SEARCH_PLUS, s: 15 }), ' ' + cfg.addLabel) : null));

    // ----- เนื้อหาตามสถานะ -----
    var body;
    var box = function (children) { return h('div', { className: 'ds-card', style: { background: '#fff', border: '1px solid #f0f0f0', borderRadius: 8, boxShadow: '0 1px 2px rgba(0,0,0,.05)', overflow: 'hidden', marginTop: 12 } }, children); };
    if (!perms.view) {
      body = box(h('div', { role: 'alert', style: { padding: '56px 24px', textAlign: 'center' } },
        h('div', { style: { fontSize: 15, fontWeight: 700, color: 'rgba(0,0,0,.88)' } }, NO_PERM)));
    } else if (sim === 'loading') {
      body = box(h('div', { role: 'status', 'aria-live': 'polite', style: { padding: '56px 24px', textAlign: 'center', fontSize: 13, color: 'rgba(0,0,0,.65)' } }, 'กำลังโหลดข้อมูล...'));
    } else if (sim === 'error') {
      body = box(h('div', { role: 'alert', style: { padding: '40px 24px', textAlign: 'center' } },
        h('div', { style: { fontSize: 14, fontWeight: 600, color: '#cf1322', marginBottom: 12 } }, 'โหลดข้อมูลไม่สำเร็จ กรุณาลองอีกครั้ง'),
        h('button', { type: 'button', style: btnStyle(false), onClick: function () { setSim('normal'); } }, 'ลองใหม่')));
    } else {
      var hasAct = !!cfg.edit;
      var colCount = cfg.cols.length + 1 + (cfg.toggle ? 1 : 0) + (cfg.toggle && perms.edit ? 1 : 0) + (hasAct ? 1 : 0) + (cfg.expand ? 1 : 0);
      var t = applied.trim().toLowerCase();
      var found = (cfg.sort ? rows.slice().sort(cfg.sort) : rows).filter(function (r) { return !t || String(cfg.searchText ? cfg.searchText(r) : '').toLowerCase().indexOf(t) >= 0; });
      var total = found.length, pages = Math.max(1, Math.ceil(total / per)), pg = Math.min(page, pages), start = (pg - 1) * per;
      var groups = [{ label: null, rows: found.slice(start, start + per) }];
      var trs = [];
      groups.forEach(function (g, gi) {
        if (g.label) trs.push(h('tr', { key: 'g' + gi, style: { background: '#f7f8f7' } }, h('td', { colSpan: colCount, style: Object.assign({}, TD, { fontWeight: 600, fontSize: 13, color: 'rgba(0,0,0,.88)' }) }, g.label)));
        if (g.label && g.rows.length === 0) trs.push(h('tr', { key: 'ge' + gi }, h('td', { colSpan: colCount, style: Object.assign({}, TD, { color: 'rgba(0,0,0,.5)', fontSize: 12 }) }, g.emptyText || 'ยังไม่มีรายการ')));
        g.rows.forEach(function (r) {
          var off = cfg.toggle && r.status !== 'ACTIVE';
          // แถวย่อย (เช่น ชั้นของชุดเกณฑ์) แสดงในตารางเดียว — คอลัมน์ระดับชุดรวมเซลล์ (rowSpan) 2026-12-10
          var subs = cfg.subRows ? cfg.subRows(r) : [null]; if (!subs.length) subs = [null];
          var n = subs.length;
          var span = function (extra) { return { rowSpan: n > 1 ? n : undefined, style: Object.assign({}, TD, extra || {}, n > 1 ? { verticalAlign: 'top', paddingTop: 12 } : {}) }; };
          subs.forEach(function (t, si) {
            var first = si === 0;
            trs.push(h('tr', { key: r.id + '-' + si, style: off ? { background: '#fafafa', opacity: .72 } : undefined },
              first && cfg.expand ? h('td', span({ width: 40, padding: '6px 4px 6px 10px' }),
                h('button', { type: 'button', 'aria-expanded': !!open[r.id], 'aria-label': (open[r.id] ? 'ย่อ' : 'ขยายดู') + 'ชั้นของ' + cfg.label(r), onClick: function () { var o2 = Object.assign({}, open); o2[r.id] = !o2[r.id]; setOpen(o2); },
                  style: { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 24, height: 24, border: '1px solid #d9d9d9', borderRadius: 4, background: '#fff', cursor: 'pointer', fontSize: 12, lineHeight: 1 } }, open[r.id] ? '−' : '+')) : null,
              cfg.cols.map(function (c) {
                if (c.sub) return h('td', { key: c.label, style: Object.assign({}, TD, c.td || {}, si < n - 1 ? { borderBottom: '1px dashed ' + LINE } : {}) }, t ? c.render(r, t) : '—');
                return first ? h('td', Object.assign({ key: c.label }, span(c.td)), c.render(r)) : null;
              }),
              first ? h('td', span({ textAlign: 'center' }),
                h('button', { type: 'button', className: 'pc-hist-btn', title: 'ประวัติ', 'aria-label': 'ประวัติ ' + cfg.label(r), onClick: function () { setShowHist(r); } }, window.Icon ? h(window.Icon, { name: 'history', size: 15 }) : h(Ico, { d: D_HIST, s: 15 }))) : null,
              first && cfg.toggle ? h('td', span({ textAlign: 'center' }), r.status === 'ACTIVE' ? h('span', { className: 'pill ok' }, 'เปิดใช้งาน') : h('span', { className: 'pill neutral' }, 'ปิดใช้งาน')) : null,
              first && cfg.toggle && perms.edit ? h('td', span({ textAlign: 'center' }),
                h('button', { type: 'button', role: 'switch', 'aria-checked': r.status === 'ACTIVE', 'aria-label': (r.status === 'ACTIVE' ? 'ปิดใช้งาน ' : 'เปิดใช้งาน ') + cfg.label(r), onClick: function () { if (blocked(r)) return; setConfirm({ rec: r, next: r.status !== 'ACTIVE' }); },
                  style: { position: 'relative', width: 44, height: 22, flexShrink: 0, border: 'none', borderRadius: 9999, cursor: 'pointer', padding: 0, transition: 'background .18s', background: r.status === 'ACTIVE' ? G : 'rgba(0,0,0,.25)' } },
                  h('span', { style: { position: 'absolute', top: 2, left: r.status === 'ACTIVE' ? 24 : 2, width: 18, height: 18, borderRadius: 9999, background: '#fff', boxShadow: '0 1px 2px rgba(0,0,0,.2)', transition: 'left .18s' } }))) : null,
              first && hasAct ? h('td', span({ whiteSpace: 'nowrap', textAlign: 'center' }),
                perms.edit ? (function () {
                  var ok = canEditRow(r), tip = ok ? '' : (cfg.lockedTip ? cfg.lockedTip(r) : 'แก้ไขรายการนี้ไม่ได้');
                  return h('span', { title: tip || undefined, style: { display: 'inline-flex' } },
                    h('button', { type: 'button', className: 'btn sm', disabled: !ok, 'aria-label': 'แก้ไข ' + cfg.label(r) + (tip ? ' — ' + tip : ''), onClick: function () { if (!ok || blocked(r)) return; setForm({ rec: r }); } }, h(Ico, { d: D_EDIT }), 'แก้ไข'));
                })() : null) : null));
          });
          if (cfg.extraRow && (!cfg.expand || open[r.id])) trs.push(h('tr', { key: r.id + '-x', style: off ? { background: '#fafafa', opacity: .72 } : undefined }, h('td', { colSpan: colCount, style: Object.assign({}, TD, { padding: '4px 10px 14px 52px' }) }, cfg.extraRow(r))));
        });
      });
      var doSearch = function () { setApplied(q); setPage(1); };
      var searchBar = h('div', { style: { padding: '14px 16px 16px', borderBottom: '1px solid ' + LINE } },
        h('div', { style: { fontSize: 12, color: 'rgba(0,0,0,.65)', marginBottom: 6 } }, 'ค้นหา'),
        h('div', { style: { display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 8 } },
          h('label', { style: { display: 'flex', alignItems: 'center', gap: 8, height: 32, padding: '0 10px', background: '#fff', border: '1px solid #d9d9d9', borderRadius: 4, width: 340, maxWidth: '100%', boxSizing: 'border-box', marginRight: 6 } },
            h('span', { style: { display: 'inline-flex', color: 'rgba(0,0,0,.45)' } }, window.Icon ? h(window.Icon, { name: 'search', size: 14 }) : null),
            h('input', { 'aria-label': 'ค้นหา', maxLength: 100, placeholder: cfg.searchPh || 'ค้นหา...', value: q, onChange: function (e) { setQ(e.target.value); }, onKeyDown: function (e) { if (e.key === 'Enter') doSearch(); },
              style: { flex: 1, minWidth: 0, border: 'none', outline: 'none', fontFamily: 'inherit', fontSize: 13, color: 'rgba(0,0,0,.88)', background: 'transparent', height: 30 } })),
          h('button', { type: 'button', className: 'btn primary', onClick: doSearch }, 'ค้นหา'),
          h('button', { type: 'button', className: 'btn', onClick: function () { setQ(''); setApplied(''); setPage(1); } }, 'รีเซ็ต')));
      var pgBtn = function (n, label, disabled, active, aria) {
        return h('button', { key: label, type: 'button', disabled: disabled, 'aria-label': aria, 'aria-current': active ? 'page' : undefined, onClick: function () { if (!disabled) setPage(n); },
          style: { minWidth: 28, height: 28, padding: '0 8px', borderRadius: 4, fontFamily: 'inherit', fontSize: 13, cursor: disabled ? 'not-allowed' : 'pointer', border: '1px solid ' + (active ? G : disabled ? LINE : '#d9d9d9'), background: active ? G : '#fff', color: active ? '#fff' : disabled ? 'rgba(0,0,0,.25)' : 'rgba(0,0,0,.88)' } }, label);
      };
      var pager = h('div', { style: { padding: '12px 0', borderTop: '1px solid ' + LINE, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 } },
        h('span', { style: { fontSize: 13, color: 'rgba(0,0,0,.45)' } }, total === 0 ? '0 รายการ' : (start + 1) + '-' + Math.min(start + per, total) + ' จาก ' + total + ' รายการ'),
        h('div', { style: { display: 'flex', alignItems: 'center', gap: 6 } },
          pgBtn(pg - 1, '‹', pg <= 1, false, 'หน้าก่อนหน้า'),
          Array.from({ length: pages }, function (_, i) { return pgBtn(i + 1, String(i + 1), false, pg === i + 1); }),
          pgBtn(pg + 1, '›', pg >= pages, false, 'หน้าถัดไป'),
          h('select', { className: 'pgn-size', value: per, 'aria-label': 'จำนวนต่อหน้า', onChange: function (e) { setPer(Number(e.target.value)); setPage(1); },
            style: Object.assign({}, SEL, { width: 'auto', height: 28, fontSize: 13, marginLeft: 6 }) },
            h('option', { value: 20 }, '20 / หน้า'), h('option', { value: 50 }, '50 / หน้า'), h('option', { value: 100 }, '100 / หน้า'))));
      body = box(h(React.Fragment, null, searchBar, h('div', { style: { padding: '16px 16px 0' } },
        h('div', { style: { overflowX: 'auto' } },
          h('table', { style: { width: '100%', minWidth: cfg.tableMin || 760, borderCollapse: 'collapse' } },
            h('thead', null, h('tr', { style: { background: '#fafafa' } },
              cfg.expand ? h('th', { style: Object.assign({}, TH, { width: 40 }) }, '') : null,
              cfg.cols.map(function (c) { return h('th', { key: c.label, style: Object.assign({}, TH, c.th || {}) }, c.label); }),
              h('th', { style: Object.assign({}, TH, { width: 64, textAlign: 'center' }) }, 'ประวัติ'),
              cfg.toggle ? h('th', { style: Object.assign({}, TH, { width: 112, textAlign: 'center' }) }, 'สถานะ') : null,
              cfg.toggle && perms.edit ? h('th', { style: Object.assign({}, TH, { width: 64, textAlign: 'center' }) }, 'ใช้งาน') : null,
              hasAct ? h('th', { style: Object.assign({}, TH, { width: 96, textAlign: 'center' }) }, 'จัดการ') : null)),
            h('tbody', null,
              total === 0 && t ? h('tr', null, h('td', { colSpan: colCount, style: Object.assign({}, TD, { textAlign: 'center', color: 'rgba(0,0,0,.55)', padding: '28px 12px' }) }, 'ไม่พบข้อมูล')) : null,
              rows.length === 0 ? h('tr', null, h('td', { colSpan: colCount, style: Object.assign({}, TD, { textAlign: 'center', color: 'rgba(0,0,0,.55)', padding: '36px 12px' }) },
                h('div', { style: { fontSize: 14, fontWeight: 600, color: 'rgba(0,0,0,.65)' } }, cfg.emptyText || 'ยังไม่มีข้อมูล'),
                perms.create ? h('div', { style: { fontSize: 12, marginTop: 4 } }, 'กดปุ่ม “' + cfg.addLabel + '” เพื่อเริ่มตั้งค่า') : null)) : null,
              trs))), pager)));
    }

    var notes = (cfg.notes || []).map(function (t, i) { return h('div', { key: i, style: NOTE }, h('span', { style: { display: 'inline-flex', flexShrink: 0, marginTop: 2 } }, h(Ico, { d: D_INFO, s: 12 })), h('span', null, t)); });

    var histRows = showHist ? hist.filter(function (x) { return x.targetId === showHist.id; }) : [];
    return h('div', { 'data-screen-label': cfg.title, 'data-pcp-page': cfg.key },
      head,
      perms.view && window.PcConstBanner ? h(window.PcConstBanner, { label: cfg.title + 'ทั้งหมด', total: rows.length, on: cfg.toggle ? rows.filter(function (r) { return r.status === 'ACTIVE'; }).length : null, icon: 'database' }) : null,
      body, notes,
      done ? h(Done, { title: done.title, detail: done.detail, onClose: function () { setDone(null); } }) : null,
      form ? h(CreateLabelCtx.Provider, { value: String(cfg.addLabel || '').replace(/^เพิ่ม/, 'สร้าง') }, h(cfg.Form, { rec: form.rec, list: rows, onClose: function () { setForm(null); }, onSave: doSave })) : null,
      confirm ? h(Confirm, { next: confirm.next, title: (confirm.next ? 'เปิด' : 'ปิด') + 'การใช้งาน' + cfg.entity, subtitle: cfg.label(confirm.rec),
        detail: h(React.Fragment, null, 'ยืนยันการ' + (confirm.next ? 'เปิด' : 'ปิด') + 'ใช้งาน ' + cfg.label(confirm.rec),
          !confirm.next && cfg.lastWarn && cfg.lastWarn(confirm.rec, rows) ? h('span', { role: 'alert', style: { display: 'block', marginTop: 10, padding: '8px 12px', border: '1px solid #ffe58f', background: '#fffbe6', borderRadius: 4, fontSize: 12.5, color: '#874d00', lineHeight: 1.5 } }, cfg.lastWarn(confirm.rec, rows)) : null), onCancel: function () { setConfirm(null); }, onConfirm: applyToggle }) : null,
      showHist ? (window.PcHistoryModal ? ReactDOM.createPortal(h(window.PcHistoryModal, { title: cfg.entity, sub: cfg.label(showHist),
        rows: histRows.map(function (x) { return { at: x.at, by: x.by, kind: /^เพิ่ม/.test(x.action) ? 'create' : 'edit', action: x.action, eff: showHist.effDate, summary: x.summary + (x.reason ? ' · เหตุผล: ' + x.reason : ''), changes: x.changes || [] }; }),
        onClose: function () { setShowHist(null); } }), document.body)
        : h(HistoryModal, { label: cfg.label(showHist), rows: histRows, onClose: function () { setShowHist(null); } })) : null,
      blockMsg && window.PcPopAlert ? h(window.PcPopAlert, { layout: 'left', tone: 'danger', glyph: 'alert', title: 'ยังแก้ไขขั้นของชนิดนี้ไม่ได้', detail: blockMsg, onClose: function () { setBlockMsg(''); }, buttons: [{ label: 'ปิด', onClick: function () { setBlockMsg(''); }, focus: true }] }) :
      blockMsg ? h(Modal, { title: 'ยังแก้ไขขั้นของชนิดนี้ไม่ได้', width: 480, icon: D_INFO, onClose: function () { setBlockMsg(''); },
        footer: h('div', { style: { display: 'flex', justifyContent: 'flex-end', padding: '14px 20px', borderTop: '1px solid ' + LINE } }, h('button', { type: 'button', style: btnStyle(true), onClick: function () { setBlockMsg(''); } }, 'ตกลง')) },
        h('div', { role: 'alert', style: { padding: 20, fontSize: 13, lineHeight: 1.6 } }, blockMsg)) : null);
  }

  // ─── ตัวช่วยเปรียบเทียบค่า (ก่อน → หลัง) ──────────────────────────
  var diffFields = function (pairs) {
    return pairs.filter(function (x) { return String(x[1]) !== String(x[2]); }).map(function (x) { return { field: x[0], before: String(x[1]) || '—', after: String(x[2]) || '—' }; });
  };
  // ตาม DS: dropdown มีลูกศร ▾ ด้านขวา (เดิม background:#fff ทับลูกศรของ filter-select จนหาย)
  var SEL_ARROW = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 16 16' fill='none' stroke='rgba(0,0,0,.45)' stroke-width='1.6' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m4 6 4 4 4-4'/%3E%3C/svg%3E\")";
  var SEL = Object.assign({}, INP, { padding: '0 30px 0 10px', appearance: 'none', WebkitAppearance: 'none', backgroundColor: '#fff', backgroundImage: SEL_ARROW, backgroundRepeat: 'no-repeat', backgroundPosition: 'right 10px center', backgroundSize: '12px 12px', cursor: 'pointer' });
  delete SEL.background;
  // ตาม DS: ช่องวันที่ใช้ปฏิทินไทย (พ.ศ.) พร้อมไอคอนปฏิทิน — เก็บค่าในฟอร์มเป็น วว/ดด/ปปปป เหมือนเดิม
  var dateInput = function (id, value, onChange) {
    if (!window.ThaiDateInput) return h('input', { id: id, style: INP, value: value, placeholder: 'วว/ดด/ปปปป (พ.ศ.)', onChange: function (e) { onChange(e.target.value); } });
    return h('div', { id: id, style: { width: '100%' } }, h(window.ThaiDateInput, { value: parseD(value) || '', onChange: function (iso) { onChange(iso ? fmtD(iso) : ''); } }));
  };
  var optSelect = function (id, value, opts, onChange, ph) {
    return h('select', { id: id, style: SEL, value: value, onChange: function (e) { onChange(e.target.value); } },
      h('option', { value: '' }, ph || '— เลือก —'),
      opts.map(function (o) { return h('option', { key: o[0], value: o[0] }, o[1]); }));
  };

  // ════════════════════════════════════════════════════════════════
  //  1) อัตราค่าธรรมเนียมแรกเข้า
  // ════════════════════════════════════════════════════════════════
  var AMT_MSG = 'กรุณาระบุจำนวนเงิน (ตั้งเป็น 0.00 ได้) และต้องไม่ติดลบ';
  var DATE_DUP_MSG = 'กรุณาระบุวันที่มีผลที่ไม่ซ้ำกับชุดเดิม';
  function EntryFeeForm(p) {
    var rec = p.rec;
    return h(FormShell, {
      rec: rec, entity: 'อัตราค่าธรรมเนียมแรกเข้า', hint: 'เพิ่มเป็นชุดใหม่ — ชุดเดิมที่มีผลแล้วไม่ถูกแก้', recLabel: rec ? applyName(rec.applyCode) + ' · มีผล ' + fmtD(rec.effDate) : '', width: 560, needReason: true,
      init: function () { return rec ? { applyCode: rec.applyCode, amount: money(rec.amount), effDate: fmtD(rec.effDate), annNo: rec.annNo || '' } : { applyCode: '', amount: '', effDate: '', annNo: '' }; },
      onClose: p.onClose, onSave: p.onSave,
      validate: function (f, reason) {
        if (!rec && !f.applyCode) return PEND + 'กรุณาเลือกประเภทการสมัคร';
        var a = String(f.amount).replace(/,/g, '').trim();
        if (!/^\d+(\.\d{1,2})?$/.test(a)) return AMT_MSG;
        var iso = parseD(f.effDate);
        if (!f.effDate.trim()) return DATE_DUP_MSG;
        if (!iso) return PEND + 'รูปแบบวันที่ไม่ถูกต้อง (วว/ดด/ปปปป พ.ศ.)';
        var code = rec ? rec.applyCode : f.applyCode;
        if (p.list.some(function (r) { return r.applyCode === code && r.effDate === iso && (!rec || r.id !== rec.id); })) return DATE_DUP_MSG;
        if (!rec && iso < todayISO()) return 'วันที่มีผลต้องเป็นวันนี้หรือวันถัดไป อัตราที่ตั้งแล้วใช้ย้อนหลังไม่ได้';
        if (rec && iso <= todayISO()) return PEND + 'วันที่มีผลต้องยังเป็นวันที่ในอนาคต';
        if (byteLen(f.annNo.trim()) > 60) return PEND + 'เลขที่ประกาศยาวเกินที่กำหนด';
        if (rec) {
          var rs = String(reason || '').trim();
          if (!rs) return PEND + 'กรุณาระบุเหตุผลการแก้ไข';
          if (byteLen(rs) > 765) return PEND + 'เหตุผลยาวเกินที่กำหนด';
        }
        return '';
      },
      fields: function (f, set, isEdit) {
        var opts = applyAll().filter(function (r) { return r.enabled; }).map(function (r) { return [r.code, r.name]; });
        return h(React.Fragment, null,
          Fld('ประเภทการสมัคร', !isEdit, isEdit ? h('input', { id: 'pcp-ef-type', style: RO, readOnly: true, value: applyName(rec.applyCode) }) : optSelect('pcp-ef-type', f.applyCode, opts, function (v) { set('applyCode', v); }),
            isEdit ? 'แก้ไม่ได้ — ถ้าผิดให้เพิ่มชุดใหม่แล้วปิดแถวเดิม' : 'เลือกได้เฉพาะประเภทที่เปิดใช้งานในหน้า “ประเภทการสมัคร”', 'pcp-ef-type'),
          // K-39: ตัดช่องอ่านอย่างเดียว “กลุ่มสมาชิก” ออกจากฟอร์ม
          false && Fld('กลุ่มสมาชิก', false, h('input', { id: 'pcp-ef-grp', style: RO, readOnly: true, value: 'ทุกกลุ่ม (เว้นว่าง)' }), 'รายการกลุ่มสมาชิกและการแยกอัตราตามกลุ่ม รอผู้ว่าจ้างตัดสิน — รอบแรกเว้นว่าง', 'pcp-ef-grp'),
          h('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 } },
            Fld('วันที่มีผล', true, dateInput('pcp-ef-date', f.effDate, function (v) { set('effDate', v); }), isEdit ? 'ต้องยังเป็นวันที่ในอนาคต และไม่ซ้ำกับชุดอื่นของประเภทเดียวกัน' : null, 'pcp-ef-date'),
            Fld('จำนวนเงิน (บาท)', true, h('input', { id: 'pcp-ef-amt', style: Object.assign({}, INP, { textAlign: 'right' }), inputMode: 'decimal', value: f.amount, placeholder: '0.00', onChange: function (e) { set('amount', e.target.value); } }), 'ช่องว่าง ≠ 0.00 · ถ้าไม่เก็บค่าธรรมเนียมให้ตั้งเป็น 0.00', 'pcp-ef-amt')),
          Fld('เลขที่ประกาศ', false, h('input', { id: 'pcp-ef-ann', style: INP, value: f.annNo, placeholder: 'ระบุเลขที่ประกาศ (ถ้ามี)', onChange: function (e) { set('annNo', e.target.value); } }), null, 'pcp-ef-ann'));
      }
    });
  }
  var ENTRY_CFG = {
    seed: function () {
      var m = mkSeed('EF-');
      return [
        m({ applyCode: '01', group: '', amount: 100, effDate: '2022-01-01', annNo: 'ป.01/2564' }, 1, '2021-12-15 10:12', 'สมศรี ใจดี'),
        m({ applyCode: '02', group: '', amount: 200, effDate: '2022-01-01', annNo: 'ป.01/2564' }, 2, '2021-12-15 10:14', 'สมศรี ใจดี'),
        m({ applyCode: '03', group: '', amount: 300, effDate: '2022-01-01', annNo: 'ป.01/2564' }, 3, '2021-12-15 10:15', 'สมศรี ใจดี'),
        m({ applyCode: '01', group: '', amount: 150, effDate: '2025-01-01', annNo: 'ป.07/2567' }, 4, '2024-12-02 14:30', 'มนตรี ศรีสุข'),
        m({ applyCode: 'ยย', group: '', amount: 0, effDate: '2025-01-01', annNo: '' }, 5, '2024-12-02 14:35', 'มนตรี ศรีสุข'),
        m({ applyCode: '01', group: '', amount: 200, effDate: '2027-01-01', annNo: 'ป.12/2569' }, 6, '2026-11-20 09:45', 'มนตรี ศรีสุข')
      ];
    },
    searchPh: 'ค้นหาประเภทการสมัคร, เลขที่ประกาศ...',
    searchText: function (r) { return [applyName(r.applyCode), fmtD(r.effDate), r.annNo].join(' '); },
    key: 'pc_prop_entry_fee_v1', idPrefix: 'EF-', entity: 'อัตราค่าธรรมเนียมแรกเข้า', title: 'อัตราค่าธรรมเนียมแรกเข้า', addLabel: 'เพิ่มอัตราค่าธรรมเนียมแรกเข้า', emptyText: 'ยังไม่มีอัตราค่าธรรมเนียมแรกเข้าในระบบ',
    sort: function (a, b) { return a.effDate < b.effDate ? 1 : a.effDate > b.effDate ? -1 : (a.createdAt < b.createdAt ? 1 : -1); },
    subtitle: 'กำหนดค่าธรรมเนียมแรกเข้าของสมาชิกใหม่แยกตามประเภทการสมัคร พร้อมวันที่มีผล · เปลี่ยนอัตราด้วยการเพิ่มชุดใหม่ ชุดเก่าดูย้อนหลังได้',
    toggle: true, edit: true, Form: EntryFeeForm, tableMin: 900,
    canEdit: function (r) { return r.effDate > todayISO(); },
    lockedTip: function () { return 'ชุดที่มีผลแล้วแก้ไขไม่ได้ — เพิ่มชุดใหม่แทน'; },
    label: function (r) { return applyName(r.applyCode) + ' · มีผล ' + fmtD(r.effDate); },
    cols: [
      { label: 'ประเภทการสมัคร', render: function (r) { return h('b', null, applyName(r.applyCode)); } },
      // คอลัมน์ "กลุ่มสมาชิก" (K-39) และ "ผู้ตั้งล่าสุด" เอาออกตามผู้ใช้ 22 ธ.ค. 2569 — ผู้ตั้งดูได้ในประวัติ
      { label: 'วันที่มีผล', th: { width: 110 }, render: function (r) { return fmtD(r.effDate); } },
      { label: 'จำนวนเงิน (บาท)', th: { width: 130, textAlign: 'right' }, td: { textAlign: 'right' }, render: function (r) { return money(r.amount); } },
      { label: 'เลขที่ประกาศ', th: { width: 140 }, render: function (r) { return r.annNo || h('span', { style: { color: 'rgba(0,0,0,.35)' } }, '—'); } }
    ],
    toRecord: function (d, old) { return { applyCode: old ? old.applyCode : d.applyCode, group: '', amount: Number(String(d.amount).replace(/,/g, '')), effDate: parseD(d.effDate), annNo: d.annNo.trim() }; },
    createSummary: function (r) { return 'เพิ่มอัตราค่าธรรมเนียมแรกเข้า · ' + applyName(r.applyCode) + ' · วันที่มีผล ' + fmtD(r.effDate); },
    updateSummary: function (r) { return 'แก้อัตราค่าธรรมเนียมแรกเข้า · ' + applyName(r.applyCode) + ' · วันที่มีผล ' + fmtD(r.effDate); },
    createChanges: function (r) { return [{ field: 'ประเภทการสมัคร', before: '—', after: applyName(r.applyCode) }, { field: 'วันที่มีผล', before: '—', after: fmtD(r.effDate) }, { field: 'จำนวนเงิน', before: '—', after: money(r.amount) }, { field: 'เลขที่ประกาศ', before: '—', after: r.annNo || '—' }]; },
    diff: function (o, n) { return diffFields([['จำนวนเงิน', money(o.amount), money(n.amount)], ['เลขที่ประกาศ', o.annNo || '', n.annNo || ''], ['วันที่มีผล', fmtD(o.effDate), fmtD(n.effDate)]]); },
    notes: [
      'ชุดที่มีผลแล้ว (วันที่มีผล ≤ วันนี้) แก้ไขไม่ได้ — เปลี่ยนอัตราด้วยการเพิ่มชุดใหม่ · ไม่มีปุ่มลบ ใช้ปิดใช้งานแทน'
    ]
  };

  // ════════════════════════════════════════════════════════════════
  //  2) เกณฑ์จัดชั้นลูกหนี้
  // ════════════════════════════════════════════════════════════════
  var UNITS = [['งวด', 'งวด'], ['เดือน', 'เดือน']];
  var DC_ERR = function (why) { return 'เกณฑ์ชั้นลูกหนี้ไม่ถูกต้อง: ' + why; };
  var blankTier = function () { return { no: '', name: '', min: '', rate: '' }; };
  function DebtorForm(p) {
    var rec = p.rec;
    return h(FormShell, {
      rec: rec, entity: 'ชุดเกณฑ์จัดชั้นลูกหนี้', hint: 'ชุดใหม่ไม่แก้ชุดเดิม — กรอกวันที่มีผล หน่วยนับ และชั้นของชุด', recLabel: rec ? 'ชุดวันที่มีผล ' + fmtD(rec.effDate) : '', width: 860, needReason: true,
      init: function () {
        return rec ? { effDate: fmtD(rec.effDate), unit: rec.unit, note: rec.note || '', removed: [], tiers: rec.tiers.map(function (t) { return { no: String(t.no), name: t.name, min: String(t.min), rate: t.rate === '' || t.rate == null ? '' : String(t.rate), saved: true }; }) }
          : { effDate: '', unit: '', note: '', removed: [], tiers: [blankTier()] };
      },
      onClose: p.onClose, onSave: p.onSave,
      validate: function (f, reason) {
        var iso = parseD(f.effDate);
        if (!f.effDate.trim() || !iso) return DC_ERR('วันที่มีผลว่างหรือรูปแบบไม่ถูกต้อง');
        if (p.list.some(function (r) { return r.effDate === iso && (!rec || r.id !== rec.id); })) return DC_ERR('วันที่มีผลซ้ำกับชุดอื่น');
        if (!f.unit) return PEND + 'กรุณาเลือกหน่วยนับการค้าง';
        if (byteLen(f.note.trim()) > 765) return PEND + 'หมายเหตุยาวเกินที่กำหนด';
        var i, t, names = {}, mins = {}, nos = {}, hasZero = false;
        if (!f.tiers.length) return DC_ERR('ไม่มีชั้นที่เกณฑ์เป็น 0');
        // ชั้นที่ลบไปแล้ว: ลำดับชั้น เกณฑ์ และชื่อ ยังถูกจอง นำกลับมาใช้ในชุดเดียวกันไม่ได้
        var rsv = (rec && rec.reserved || []).concat(f.removed || []);
        for (i = 0; i < f.tiers.length; i++) {
          t = f.tiers[i];
          var nm = t.name.trim();
          if (!/^\d+$/.test(String(t.no).trim()) || Number(t.no) > 999) return PEND + 'ชั้นที่ ' + (i + 1) + ': ลำดับชั้นต้องเป็นจำนวนเต็ม 0–999';
          if (!t.saved && rsv.some(function (x) { return Number(x.no) === Number(t.no) || x.name === nm || Number(x.min) === Number(t.min); })) return DC_ERR('ลำดับชั้น เกณฑ์ หรือชื่อของชั้นที่ลบไปแล้วยังถูกจอง ใช้ซ้ำในชุดเดียวกันไม่ได้');
          if (!nm) return PEND + 'ชั้นที่ ' + (i + 1) + ': กรุณาระบุชื่อชั้น';
          if (byteLen(nm) > 300) return 'ชื่อยาวเกินที่กำหนด';
          if (!/^\d+$/.test(String(t.min).trim())) return PEND + 'ชั้นที่ ' + (i + 1) + ': เกณฑ์ขั้นต่ำที่ค้างต้องเป็นจำนวนเต็มตั้งแต่ 0';
          var rt = String(t.rate).trim();
          if (rt !== '' && (!/^\d+(\.\d{1,2})?$/.test(rt) || Number(rt) > 100)) return DC_ERR('อัตรานอก 0–100');
          if (nos[Number(t.no)]) return PEND + 'ลำดับชั้นซ้ำในชุดเดียวกัน';
          if (names[nm]) return DC_ERR('ชื่อซ้ำ');
          if (mins[Number(t.min)]) return DC_ERR('เกณฑ์ซ้ำ');
          nos[Number(t.no)] = 1; names[nm] = 1; mins[Number(t.min)] = 1;
          if (Number(t.min) === 0) hasZero = true;
        }
        if (!hasZero) return DC_ERR('ไม่มีชั้นที่เกณฑ์เป็น 0');
        if (rec) {
          var rs = String(reason || '').trim();
          if (!rs) return PEND + 'กรุณาระบุเหตุผลการแก้ไข';
          if (byteLen(rs) > 765) return PEND + 'เหตุผลยาวเกินที่กำหนด';
        }
        return '';
      },
      fields: function (f, set, isEdit) {
        var setTier = function (i, k, v) { set('tiers', f.tiers.map(function (t, j) { if (j !== i) return t; var n = Object.assign({}, t); n[k] = v; return n; })); };
        var cell = function (i, k, ph, w, num) {
          return h('input', { 'aria-label': ph + ' ชั้นที่ ' + (i + 1), style: Object.assign({}, INP, w ? { width: w } : {}, num ? { textAlign: 'right' } : {}), value: f.tiers[i][k], placeholder: ph, inputMode: num ? 'decimal' : undefined, onChange: function (e) { setTier(i, k, e.target.value); } });
        };
        return h(React.Fragment, null,
          h('div', { style: { display: 'grid', gridTemplateColumns: '180px 180px 1fr', gap: 12 } },
            Fld('วันที่มีผล', true, dateInput('pcp-dc-date', f.effDate, function (v) { set('effDate', v); }), null, 'pcp-dc-date'),
            Fld('หน่วยนับการค้าง', true, optSelect('pcp-dc-unit', f.unit, UNITS, function (v) { set('unit', v); }), null, 'pcp-dc-unit'),
            Fld('หมายเหตุ', false, h('input', { id: 'pcp-dc-note', style: INP, value: f.note, placeholder: 'เช่น เลขที่ประกาศ', onChange: function (e) { set('note', e.target.value); } }), null, 'pcp-dc-note')),
          h('div', null,
            h('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 } },
              h('span', { style: { fontSize: 13, fontWeight: 600, color: 'rgba(0,0,0,.88)' } }, 'ชั้นของชุดนี้'),
              h('button', { type: 'button', style: btnStyle(true, true), onClick: function () { set('tiers', f.tiers.concat([blankTier()])); } }, h(Ico, { d: D_SEARCH_PLUS }), 'เพิ่มชั้น')),
            h('div', { style: { overflowX: 'auto' } },
              h('table', { style: { width: '100%', minWidth: 640, borderCollapse: 'collapse' } },
                h('thead', null, h('tr', null,
                  ['ลำดับชั้น', 'ชื่อชั้น', 'เกณฑ์ขั้นต่ำที่ค้าง (' + (f.unit || 'งวด/เดือน') + ')', 'อัตราตั้งสำรอง (%)', ''].map(function (c, i) { return h('th', { key: i, style: Object.assign({}, TH, { padding: '6px 6px' }) }, c); }))),
                h('tbody', null, f.tiers.map(function (t, i) {
                  return h('tr', { key: i },
                    h('td', { style: { padding: '4px 6px', width: 100 } }, cell(i, 'no', 'ลำดับ', null, true)),
                    h('td', { style: { padding: '4px 6px' } }, cell(i, 'name', 'ชื่อชั้น')),
                    h('td', { style: { padding: '4px 6px', width: 190 } }, cell(i, 'min', 'เกณฑ์', null, true)),
                    h('td', { style: { padding: '4px 6px', width: 150 } }, cell(i, 'rate', '0.00–100.00', null, true)),
                    h('td', { style: { padding: '4px 6px', width: 70 } }, h('button', { type: 'button', className: 'act-del', title: 'ลบ', 'aria-label': 'ลบชั้นที่ ' + (i + 1), onClick: function () {
                      var gone = f.tiers[i];
                      // แบบฟอร์มแก้ไข: ชั้นที่บันทึกแล้วถูกลบเมื่อกดบันทึกการแก้ไข และค่าของชั้นนั้นถูกจอง
                      if (gone.saved) set('removed', (f.removed || []).concat([{ no: gone.no, name: gone.name.trim(), min: gone.min }]));
                      setTimeout(function () { set('tiers', f.tiers.filter(function (_, j) { return j !== i; })); }, 0);
                    } }, window.Icon ? h(window.Icon, { name: 'trash', size: 13 }) : 'ลบ')));
                })))),
            h('div', { style: { fontSize: 11.5, color: 'rgba(0,0,0,.5)', lineHeight: 1.6, marginTop: 6 } },
              'ต้องมีอย่างน้อย 1 ชั้นที่เกณฑ์เป็น 0 · ไม่จำกัดจำนวนชั้น · ลำดับชั้น 0–999 ห้ามซ้ำ · เกณฑ์และชื่อชั้นห้ามซ้ำในชุดเดียวกัน · อัตราตั้งสำรองเว้นว่างได้' + (isEdit ? ' · ลบชั้นมีผลเมื่อกดบันทึกการแก้ไข และลำดับ/เกณฑ์/ชื่อของชั้นที่ลบยังถูกจอง' : ' · ปุ่มถังขยะเอาแถวที่ยังไม่บันทึกออกจากแบบฟอร์ม'))));
      }
    });
  }
  var DEBTOR_CFG = {
    seed: function () {
      var m = mkSeed('DC-');
      var T = function (a) { return a.map(function (x) { return { no: x[0], name: x[1], min: x[2], rate: x[3] }; }); };
      return [
        m({ effDate: '2023-01-01', unit: 'งวด', note: 'ตามระเบียบ ชสอ. 2565', reserved: [], used: true,
          tiers: T([[1, 'ปกติ', 0, 1], [2, 'กล่าวถึงเป็นพิเศษ', 1, 2], [3, 'ต่ำกว่ามาตรฐาน', 3, 20], [4, 'สงสัย', 6, 50], [5, 'สงสัยจะสูญ', 12, 100]]) }, 1, '2022-12-20 11:00', 'สมศรี ใจดี'),
        m({ effDate: '2026-01-01', unit: 'เดือน', note: 'ประกาศ นทส. ฉบับปรับปรุง', reserved: [], used: true,
          tiers: T([[1, 'ปกติ', 0, 1], [2, 'กล่าวถึงเป็นพิเศษ', 1, 2], [3, 'ต่ำกว่ามาตรฐาน', 3, 20], [4, 'สงสัย', 6, 50], [5, 'สงสัยจะสูญ', 12, 100]]) }, 2, '2025-12-10 15:20', 'มนตรี ศรีสุข'),
        m({ effDate: '2027-01-01', unit: 'เดือน', note: 'ร่างชุดปี 2570', reserved: [],
          tiers: T([[1, 'ปกติ', 0, 1], [2, 'กล่าวถึงเป็นพิเศษ', 1, 2], [3, 'ต่ำกว่ามาตรฐาน', 3, 25], [4, 'สงสัย', 6, 50], [5, 'สงสัยจะสูญ', 9, 100]]) }, 3, '2026-11-28 10:05', 'มนตรี ศรีสุข')
      ];
    },
    searchPh: 'ค้นหาวันที่มีผล, หมายเหตุ, ชื่อชั้น...',
    searchText: function (r) { return [fmtD(r.effDate), r.unit, r.note].concat((r.tiers || []).map(function (t) { return t.name; })).join(' '); },
    key: 'pc_prop_debtor_class_v1', idPrefix: 'DC-', entity: 'ชุดเกณฑ์จัดชั้นลูกหนี้', title: 'เกณฑ์จัดชั้นลูกหนี้', addLabel: 'เพิ่มเกณฑ์จัดชั้นลูกหนี้',
    subtitle: 'กำหนดชุดเกณฑ์ที่ใช้จัดสัญญาเงินกู้ลงชั้นตามจำนวนงวด/เดือนที่ค้างชำระ แต่ละชุดมีวันที่มีผล หน่วยนับ และหลายชั้น · เปลี่ยนเกณฑ์ด้วยการเพิ่มชุดใหม่',
    toggle: true, edit: true, Form: DebtorForm, tableMin: 1000, addLabel: 'เพิ่มเกณฑ์จัดชั้นลูกหนี้',
    lockedTip: function () { return 'ชุดที่ถูกใช้จัดชั้นแล้วแก้ไขไม่ได้ — เพิ่มชุดใหม่แทน'; },
    sort: function (a, b) { return a.effDate < b.effDate ? 1 : -1; },
    extraSims: [['used', 'ชุดที่ถูกใช้แล้ว (จำลอง — ซ่อนปุ่มแก้ไข)']],
    canEdit: function (r, sim) { return sim !== 'used' && !r.used; },
    label: function (r) { return 'ชุดวันที่มีผล ' + fmtD(r.effDate); },
    cols: [
      { label: 'วันที่มีผล', th: { width: 110 }, render: function (r) { return h('b', null, fmtD(r.effDate)); } },
      { label: 'หน่วยนับ', th: { width: 72, whiteSpace: 'nowrap' }, render: function (r) { return r.unit; } },
      { label: 'ลำดับชั้น', sub: true, th: { width: 72, textAlign: 'right', whiteSpace: 'nowrap' }, td: { textAlign: 'right' }, render: function (r, t) { return t.no; } },
      { label: 'ชื่อชั้น', sub: true, th: { minWidth: 130 }, render: function (r, t) { return t.name; } },
      { label: 'เกณฑ์ขั้นต่ำที่ค้าง', sub: true, th: { width: 124, textAlign: 'right', whiteSpace: 'nowrap' }, td: { textAlign: 'right' }, render: function (r, t) { return t.min + ' ' + r.unit; } },
      { label: 'อัตราตั้งสำรอง (%)', sub: true, th: { width: 124, textAlign: 'right', whiteSpace: 'nowrap' }, td: { textAlign: 'right' }, render: function (r, t) { return t.rate === '' || t.rate == null ? '—' : money(t.rate); } },
      { label: 'หมายเหตุ', th: { minWidth: 140 }, render: function (r) { return r.note || h('span', { style: { color: 'rgba(0,0,0,.35)' } }, '—'); } },
      { label: 'ผู้ตั้งชุด', th: { width: 100, whiteSpace: 'nowrap' }, td: { whiteSpace: 'nowrap' }, render: function (r) { return r.createdBy; } }
    ],
    // ตารางเดียว — แต่ละชั้นเป็นหนึ่งแถว คอลัมน์ระดับชุดรวมเซลล์ (ไม่มี +ขยาย/−ซ่อน) ตามที่ตกลง 2026-12-10
    subRows: function (r) { return (r.tiers || []).slice().sort(function (a, b) { return a.no - b.no; }); },


    toRecord: function (d, old) {
      return {
        effDate: parseD(d.effDate), unit: d.unit, note: d.note.trim(), reserved: ((old && old.reserved) || []).concat(d.removed || []),
        tiers: d.tiers.map(function (t) { var rt = String(t.rate).trim(); return { no: Number(t.no), name: t.name.trim(), min: Number(t.min), rate: rt === '' ? '' : Number(rt) }; })
      };
    },
    createSummary: function (r) { return 'เพิ่มชุดเกณฑ์จัดชั้นลูกหนี้ · วันที่มีผล ' + fmtD(r.effDate) + ' · ' + r.tiers.length + ' ชั้น'; },
    updateSummary: function (r) { return 'แก้ชุดเกณฑ์จัดชั้นลูกหนี้ที่ยังไม่ถูกใช้ · วันที่มีผล ' + fmtD(r.effDate); },
    createChanges: function (r) {
      var c = [{ field: 'วันที่มีผล', before: '—', after: fmtD(r.effDate) }, { field: 'หน่วยนับการค้าง', before: '—', after: r.unit }, { field: 'หมายเหตุ', before: '—', after: r.note || '—' }];
      r.tiers.forEach(function (t) { c.push({ field: 'ชั้น ' + t.no, before: '—', after: t.name + ' · เกณฑ์ ' + t.min + ' · สำรอง ' + (t.rate === '' ? '—' : money(t.rate) + '%') }); });
      return c;
    },
    diff: function (o, n) {
      var pairs = [['วันที่มีผล', fmtD(o.effDate), fmtD(n.effDate)], ['หน่วยนับการค้าง', o.unit, n.unit], ['หมายเหตุ', o.note || '', n.note || '']];
      var tierTxt = function (t) { return t.no + ' ' + t.name + ' · เกณฑ์ ' + t.min + ' · สำรอง ' + (t.rate === '' ? '—' : money(t.rate) + '%'); };
      pairs.push(['ชั้นของชุด', o.tiers.map(tierTxt).join(' | '), n.tiers.map(tierTxt).join(' | ')]);
      return diffFields(pairs);
    },
    notes: [
      'ชุดที่ถูกใช้จัดชั้นแล้วแก้ไขไม่ได้ ต้องสร้างชุดใหม่ · ไม่มีปุ่มลบ ใช้ปิดใช้งานแทน',
      'แต่ละชุดแสดงทุกชั้นในตารางเดียว เรียงตามลำดับชั้น'
    ]
  };

  // ════════════════════════════════════════════════════════════════
  //  3) สิทธิ์ผู้ยกเลิกรายการ
  // ════════════════════════════════════════════════════════════════
  var CL_LEVELS = [['LOAN', 'เฉพาะงานสินเชื่อ'], ['REGISTRY', 'เฉพาะงานทะเบียนและหุ้น']];
  var CL_TYPES = [['MONTHLY_RECEIPT', 'ใบเสร็จรับเงินรายเดือน'], ['SHARE_WITHDRAW', 'ถอนหุ้น'], ['RESIGN', 'การลาออก'], ['LOAN_CONTRACT', 'สัญญาเงินกู้'],
    ['RECEIPT_RETURN', 'คืนใบเสร็จ'], ['LOAN_PAYOUT', 'การจ่ายเงินกู้'], ['SPECIAL_ORDER', 'ใบสั่งชำระพิเศษ'], ['SPECIAL_PAY', 'ชำระพิเศษ']];
  var nameOf = function (list, v) { var r = list.filter(function (x) { return x[0] === v; })[0]; return r ? r[1] : String(v || '—'); };
  function CancelLevelForm(p) {
    var rec = p.rec;
    return h(FormShell, {
      rec: rec, entity: 'แถวจับคู่สิทธิ์', hint: 'ระบุว่าระดับใดยกเลิกรายการประเภทใดได้', recLabel: rec ? nameOf(CL_LEVELS, rec.level) + ' × ' + nameOf(CL_TYPES, rec.type) : '', width: 560,
      init: function () { return rec ? { level: rec.level, type: rec.type, note: rec.note || '' } : { level: '', type: '', note: '' }; },
      onClose: p.onClose, onSave: p.onSave,
      validate: function (f) {
        if (!f.level) return PEND + 'กรุณาเลือกระดับสิทธิ์';
        if (!f.type) return PEND + 'กรุณาเลือกประเภทรายการ';
        if (p.list.some(function (r) { return r.level === f.level && r.type === f.type && (!rec || r.id !== rec.id); })) return PEND + 'คู่ระดับสิทธิ์และประเภทรายการนี้มีอยู่แล้ว (ถ้าต้องการให้สิทธิ์อีก ให้เปิดใช้งานแถวเดิม)';
        if (byteLen(f.note.trim()) > 300) return PEND + 'หมายเหตุยาวเกินที่กำหนด';
        return '';
      },
      fields: function (f, set) {
        return h(React.Fragment, null,
          Fld('ระดับสิทธิ์', true, optSelect('pcp-cl-level', f.level, CL_LEVELS, function (v) { set('level', v); }), 'ไม่มีระดับ “ทุกประเภท” ในรายการ เพราะยกเลิกได้ทุกประเภทอยู่แล้วโดยไม่ต้องตั้งแถว', 'pcp-cl-level'),
          Fld('ประเภทรายการ', true, optSelect('pcp-cl-type', f.type, CL_TYPES, function (v) { set('type', v); }), null, 'pcp-cl-type'),
          Fld('หมายเหตุ', false, h('input', { id: 'pcp-cl-note', style: INP, value: f.note, placeholder: 'ระบุหมายเหตุ (ถ้ามี)', onChange: function (e) { set('note', e.target.value); } }), null, 'pcp-cl-note'));
      }
    });
  }
  var CANCEL_CFG = {
    seed: function () {
      var m = mkSeed('CL-');
      return [
        m({ level: 'LOAN', type: 'LOAN_CONTRACT', note: 'หัวหน้าฝ่ายสินเชื่อ' }, 1, '2026-03-02 09:10', 'มนตรี ศรีสุข'),
        m({ level: 'LOAN', type: 'LOAN_PAYOUT', note: '' }, 2, '2026-03-02 09:11', 'มนตรี ศรีสุข'),
        m({ level: 'LOAN', type: 'SPECIAL_ORDER', note: '' }, 3, '2026-03-02 09:12', 'มนตรี ศรีสุข'),
        m({ level: 'LOAN', type: 'SPECIAL_PAY', note: '' }, 4, '2026-03-02 09:12', 'มนตรี ศรีสุข'),
        m({ level: 'REGISTRY', type: 'SHARE_WITHDRAW', note: 'หัวหน้าฝ่ายทะเบียน' }, 5, '2026-03-02 09:20', 'มนตรี ศรีสุข'),
        m({ level: 'REGISTRY', type: 'RESIGN', note: '' }, 6, '2026-03-02 09:21', 'มนตรี ศรีสุข'),
        m({ level: 'REGISTRY', type: 'MONTHLY_RECEIPT', note: 'ใช้เฉพาะช่วงปิดเดือน' }, 7, '2026-04-18 13:40', 'สมศรี ใจดี'),
        m({ level: 'REGISTRY', type: 'RECEIPT_RETURN', note: 'งดใช้ชั่วคราว' }, 8, '2026-04-18 13:42', 'สมศรี ใจดี', 'INACTIVE')
      ];
    },
    searchPh: 'ค้นหาระดับสิทธิ์, ประเภทรายการ...',
    searchText: function (r) { return [nameOf(CL_LEVELS, r.level), nameOf(CL_TYPES, r.type), r.note].join(' '); },
    key: 'pc_prop_cancel_level_v1', idPrefix: 'CL-', entity: 'แถวจับคู่สิทธิ์', title: 'สิทธิ์ผู้ยกเลิกรายการ', addLabel: 'เพิ่มสิทธิ์ผู้ยกเลิกรายการ',
    subtitle: 'ตั้งว่าผู้ถือสิทธิ์ระดับ “เฉพาะงานสินเชื่อ” และ “เฉพาะงานทะเบียนและหุ้น” ยกเลิกรายการประเภทใดได้ · ไม่มีแถวที่ระบุ = ยกเลิกไม่ได้',
    toggle: true, edit: true, Form: CancelLevelForm, tableMin: 900,
    sort: function (a, b) { return a.createdAt < b.createdAt ? 1 : -1; },
    canEdit: function () { return true; },
    label: function (r) { return nameOf(CL_LEVELS, r.level) + ' × ' + nameOf(CL_TYPES, r.type); },
    cols: [
      { label: 'ระดับสิทธิ์', th: { width: 200 }, render: function (r) { return h('b', null, nameOf(CL_LEVELS, r.level)); } },
      { label: 'ประเภทรายการ', th: { width: 200 }, render: function (r) { return nameOf(CL_TYPES, r.type); } },
      { label: 'หมายเหตุ', render: function (r) { return r.note || h('span', { style: { color: 'rgba(0,0,0,.35)' } }, '—'); } },
      { label: 'ผู้ตั้งล่าสุด', th: { width: 120 }, render: function (r) { return r.createdBy; } }
    ],
    toRecord: function (d) { return { level: d.level, type: d.type, note: d.note.trim() }; },
    createSummary: function (r) { return 'เพิ่มแถวจับคู่สิทธิ์ · ' + nameOf(CL_LEVELS, r.level) + ' × ' + nameOf(CL_TYPES, r.type); },
    updateSummary: function (r) { return 'แก้แถวจับคู่สิทธิ์ · ' + nameOf(CL_LEVELS, r.level) + ' × ' + nameOf(CL_TYPES, r.type); },
    createChanges: function (r) { return [{ field: 'ระดับสิทธิ์', before: '—', after: nameOf(CL_LEVELS, r.level) }, { field: 'ประเภทรายการ', before: '—', after: nameOf(CL_TYPES, r.type) }, { field: 'หมายเหตุ', before: '—', after: r.note || '—' }]; },
    diff: function (o, n) { return diffFields([['ระดับสิทธิ์', nameOf(CL_LEVELS, o.level), nameOf(CL_LEVELS, n.level)], ['ประเภทรายการ', nameOf(CL_TYPES, o.type), nameOf(CL_TYPES, n.type)], ['หมายเหตุ', o.note || '', n.note || '']]); },
    notes: [
      'ผู้ถือสิทธิ์ระดับ “ทุกประเภท” ยกเลิกได้ทุกประเภทอยู่แล้ว ไม่ต้องตั้งแถว · แถวที่ปิดใช้งานไม่ให้สิทธิ์',
      'ตั้งคู่ระดับสิทธิ์และประเภทรายการซ้ำไม่ได้ · ไม่มีปุ่มลบ ใช้ปิดใช้งานแทน'
    ]
  };

  // ════════════════════════════════════════════════════════════════
  //  4) ทะเบียนขั้นปิดงาน
  // ════════════════════════════════════════════════════════════════
  var CS_KINDS = [['DAY', 'ประจำวัน'], ['MONTH', 'ประจำเดือน'], ['YEAR', 'สิ้นปี']];
  var CS_OWNERS = [['PRC', 'ระบบประมวลผล'], ['OTHER', 'ระบบอื่น']];
  function CloseStepForm(p) {
    var rec = p.rec;
    return h(FormShell, {
      rec: rec, entity: 'ขั้นปิดงาน', hint: 'เพิ่มขั้นที่ระบบรันตามลำดับเมื่อสั่งปิดงาน', recLabel: rec ? nameOf(CS_KINDS, rec.kind) + ' · ลำดับ ' + rec.no + ' · ' + rec.name : '', width: 560,
      init: function () { return rec ? { kind: rec.kind, no: String(rec.no), code: rec.code, name: rec.name, owner: rec.owner } : { kind: '', no: '', code: '', name: '', owner: '' }; },
      onClose: p.onClose, onSave: p.onSave,
      validate: function (f) {
        var kind = rec ? rec.kind : f.kind;
        if (!kind) return PEND + 'กรุณาเลือกชนิดการปิด';
        var no = String(f.no).trim();
        if (!/^\d+$/.test(no) || Number(no) < 1) return PEND + 'ลำดับขั้นต้องเป็นจำนวนเต็มตั้งแต่ 1';
        var code = f.code.trim(), name = f.name.trim();
        if (!code) return PEND + 'กรุณาระบุรหัสขั้น';
        if (byteLen(code) > 30) return 'รหัสยาวเกินที่กำหนด';
        if (!name) return PEND + 'กรุณาระบุชื่อขั้น';
        if (byteLen(name) > 300) return 'ชื่อยาวเกินที่กำหนด';
        if (!f.owner) return PEND + 'กรุณาเลือกระบบเจ้าของขั้น';
        if (p.list.some(function (r) { return r.kind === kind && Number(r.no) === Number(no) && (!rec || r.id !== rec.id); })) return PEND + 'ลำดับขั้นนี้ถูกใช้แล้วในชนิดการปิดเดียวกัน (รวมขั้นที่ปิดใช้งาน)';
        if (!rec && p.list.some(function (r) { return r.kind === kind && r.code === code; })) return PEND + 'รหัสขั้นนี้ถูกใช้แล้วในชนิดการปิดเดียวกัน (รวมขั้นที่ปิดใช้งาน)';
        return '';
      },
      fields: function (f, set, isEdit) {
        return h(React.Fragment, null,
          Fld('ชนิดการปิด', !isEdit, isEdit ? h('input', { id: 'pcp-cs-kind', style: RO, readOnly: true, value: nameOf(CS_KINDS, rec.kind) }) : optSelect('pcp-cs-kind', f.kind, CS_KINDS, function (v) { set('kind', v); }), isEdit ? 'แก้ไม่ได้' : null, 'pcp-cs-kind'),
          h('div', { style: { display: 'grid', gridTemplateColumns: '140px 1fr', gap: 12 } },
            Fld('ลำดับขั้น', true, h('input', { id: 'pcp-cs-no', style: Object.assign({}, INP, { textAlign: 'right' }), inputMode: 'numeric', value: f.no, placeholder: 'เช่น 1', onChange: function (e) { set('no', e.target.value); } }), null, 'pcp-cs-no'),
            Fld('รหัสขั้น', true, h('input', { id: 'pcp-cs-code', style: isEdit ? RO : INP, readOnly: isEdit, value: f.code, placeholder: 'รหัสอ้างอิงของขั้น', onChange: function (e) { set('code', e.target.value); } }), isEdit ? 'แก้ไม่ได้' : 'ไม่เกิน 30 ตัวอักษรอังกฤษ/ตัวเลข (ไทย 10 ตัว) · ไม่ซ้ำในชนิดการปิดเดียวกัน', 'pcp-cs-code')),
          Fld('ชื่อขั้น', true, h('input', { id: 'pcp-cs-name', style: INP, value: f.name, placeholder: 'ชื่อที่แสดง', onChange: function (e) { set('name', e.target.value); } }), null, 'pcp-cs-name'),
          Fld('ระบบเจ้าของขั้น', true, optSelect('pcp-cs-owner', f.owner, CS_OWNERS, function (v) { set('owner', v); }), null, 'pcp-cs-owner'));
      }
    });
  }
  var CLOSE_CFG = {
    seed: function () {
      var m = mkSeed('CS-'), n = 0, at = '2026-01-05 10:00', by = 'มนตรี ศรีสุข';
      var S = function (kind, no, code, name, owner, st) { n++; return m({ kind: kind, no: no, code: code, name: name, owner: owner }, n, at, by, st); };
      return [
        S('DAY', 1, 'DAY_RECEIPT_POST', 'ผ่านรายการใบเสร็จประจำวัน', 'PRC'),
        S('DAY', 2, 'DAY_DEP_INT', 'คำนวณดอกเบี้ยเงินฝากรายวัน', 'OTHER'),
        S('DAY', 3, 'DAY_LOAN_ACCR', 'ตั้งดอกเบี้ยเงินกู้ค้างรับ', 'PRC'),
        S('DAY', 4, 'DAY_GL_POST', 'ส่งรายการเข้าบัญชีแยกประเภท', 'OTHER'),
        S('MONTH', 1, 'MON_COLLECT', 'ประมวลผลเรียกเก็บประจำเดือน', 'PRC'),
        S('MONTH', 2, 'MON_CUTOFF', 'ตัดยอดเรียกเก็บรายเดือน', 'PRC'),
        S('MONTH', 3, 'MON_DEBT_CLASS', 'จัดชั้นลูกหนี้', 'PRC'),
        S('MONTH', 4, 'MON_SHARE_SNAP', 'บันทึกยอดหุ้นสิ้นเดือน', 'PRC'),
        S('MONTH', 5, 'MON_REPORT', 'ออกรายงานประจำเดือน', 'OTHER', 'INACTIVE'),
        S('YEAR', 1, 'YR_SHARE_CLOSE', 'ปิดยอดหุ้นสิ้นปี', 'PRC'),
        S('YEAR', 2, 'YR_DEBT_CLOSE', 'ปิดยอดลูกหนี้สิ้นปี', 'PRC'),
        S('YEAR', 3, 'YR_DIVIDEND', 'ประมวลปันผล–เฉลี่ยคืน', 'PRC'),
        S('YEAR', 4, 'YR_ROLLOVER', 'ยกยอดขึ้นปีบัญชีใหม่', 'OTHER')
      ];
    },
    searchPh: 'ค้นหารหัสขั้น, ชื่อขั้น...',
    searchText: function (r) { return [nameOf(CS_KINDS, r.kind), r.code, r.name, nameOf(CS_OWNERS, r.owner)].join(' '); },
    key: 'pc_prop_close_step_v1', idPrefix: 'CS-', entity: 'ขั้นปิดงาน', title: 'ทะเบียนขั้นปิดงาน', addLabel: 'เพิ่มขั้นปิดงาน',
    subtitle: 'รายการขั้นที่ระบบรันตามลำดับเมื่อสั่งปิดงานประจำวัน ประจำเดือน หรือสิ้นปี · แต่ละขั้นมีชนิดการปิด ลำดับ รหัส ชื่อ และระบบเจ้าของขั้น',
    toggle: true, edit: true, Form: CloseStepForm, tableMin: 900,
    canEdit: function () { return true; },
    extraSims: [['run-DAY', 'รอบปิดงานประจำวันกำลังทำงาน'], ['run-MONTH', 'รอบปิดงานประจำเดือนกำลังทำงาน'], ['run-YEAR', 'รอบปิดงานสิ้นปีกำลังทำงาน']],
    // ขณะมีรอบปิดงานชนิดเดียวกันกำลังทำงาน: กั้นแก้ไข/ปิด/เปิดขั้นของชนิดนั้น (ไม่กั้นการเพิ่มขั้นใหม่)
    blockOf: function (r, sim) { return sim === 'run-' + r.kind ? 'ขณะนี้มีรอบปิดงาน' + nameOf(CS_KINDS, r.kind) + 'กำลังทำงานอยู่ จึงยังแก้ไขหรือปิด/เปิดขั้นของชนิดนี้ไม่ได้ กรุณาลองใหม่เมื่อรอบนั้นเสร็จ' : ''; },
    // ปิดขั้นสุดท้ายที่เปิดใช้งานของชนิดการปิด: เตือนอย่างเดียว ไม่กั้น
    lastWarn: function (r, rows) { return rows.filter(function (x) { return x.kind === r.kind && x.status === 'ACTIVE'; }).length === 1 ? 'ชนิดการปิดนี้จะไม่เหลือขั้นที่เปิดใช้งาน สั่งปิดงานชนิดนี้ไม่ได้จนกว่าจะเปิดขั้นใดขั้นหนึ่ง' : ''; },
    label: function (r) { return nameOf(CS_KINDS, r.kind) + ' · ลำดับ ' + r.no + ' · ' + r.name; },
    // แสดงชนิดการปิดเป็นคอลัมน์ (แทนหัวข้อแบ่ง 3 กลุ่ม) — เรียงตามชนิดแล้วตามลำดับขั้น 2026-12-10
    sort: function (a, b) { var ka = CS_KINDS.map(function (k) { return k[0]; }); return (ka.indexOf(a.kind) - ka.indexOf(b.kind)) || (a.no - b.no); },
    cols: [
      { label: 'ชนิดการปิด', th: { width: 120 }, render: function (r) { return nameOf(CS_KINDS, r.kind); } },
      { label: 'ลำดับ', th: { width: 70, textAlign: 'right' }, td: { textAlign: 'right' }, render: function (r) { return r.no; } },
      { label: 'รหัสขั้น', th: { width: 170 }, render: function (r) { return r.code; } },
      { label: 'ชื่อขั้น', render: function (r) { return h('b', null, r.name); } },
      { label: 'ระบบเจ้าของ', th: { width: 130 }, render: function (r) { return nameOf(CS_OWNERS, r.owner); } },
      { label: 'ผู้ตั้งล่าสุด', th: { width: 120 }, render: function (r) { return r.updatedBy || r.createdBy; } }
    ],
    toRecord: function (d, old) { return { kind: old ? old.kind : d.kind, no: Number(d.no), code: old ? old.code : d.code.trim(), name: d.name.trim(), owner: d.owner }; },
    createSummary: function (r) { return 'เพิ่มขั้นปิดงาน · ' + nameOf(CS_KINDS, r.kind) + ' · ลำดับ ' + r.no + ' · ' + r.name; },
    updateSummary: function (r) { return 'แก้ขั้นปิดงาน · ' + nameOf(CS_KINDS, r.kind) + ' · ' + r.code; },
    createChanges: function (r) { return [{ field: 'ชนิดการปิด', before: '—', after: nameOf(CS_KINDS, r.kind) }, { field: 'ลำดับขั้น', before: '—', after: String(r.no) }, { field: 'รหัสขั้น', before: '—', after: r.code }, { field: 'ชื่อขั้น', before: '—', after: r.name }, { field: 'ระบบเจ้าของขั้น', before: '—', after: nameOf(CS_OWNERS, r.owner) }]; },
    diff: function (o, n) { return diffFields([['ลำดับขั้น', o.no, n.no], ['ชื่อขั้น', o.name, n.name], ['ระบบเจ้าของขั้น', nameOf(CS_OWNERS, o.owner), nameOf(CS_OWNERS, n.owner)]]); },
    notes: [
      'เมื่อสั่งปิดงาน ระบบรันขั้นที่เปิดใช้งานตามลำดับ — ขั้นที่ปิดใช้งานไม่ถูกรัน',
      'ลำดับและรหัสขั้นห้ามซ้ำในชนิดการปิดเดียวกัน · ไม่มีปุ่มลบ ใช้ปิดใช้งานแทน'
    ]
  };

  // ─── คอมโพเนนต์หน้า + ลงทะเบียน route ──────────────────────────────
  var mk = function (cfg) { return function (props) { return h(PcpPage, { cfg: cfg, onToast: props && props.onToast }); }; };
  window.EntryFeeRatePage = mk(ENTRY_CFG);
  // ให้หน้าประเภทการสมัครตรวจว่ามีอัตราอ้างอยู่ก่อนปิดใช้งาน (นับทุกสถานะ)
  window.pcEntryFeeRefs = function (code) {
    var l = load(ENTRY_CFG.key, null); if (!l || !l.length) l = ENTRY_CFG.seed();
    return l.filter(function (r) { return r.applyCode === code; }).sort(ENTRY_CFG.sort).map(function (r) { return 'มีผล ' + fmtD(r.effDate) + ' · ' + money(r.amount) + ' บาท' + (r.status === 'ACTIVE' ? '' : ' (ปิดใช้งาน)'); });
  };
  window.DebtorClassRulePage = mk(DEBTOR_CFG);
  window.CancelStaffLevelPage = mk(CANCEL_CFG);
  window.PeriodCloseStepPage = mk(CLOSE_CFG);

  var ROUTES = {
    'const-entry-fee': 'EntryFeeRatePage',
    'const-debtor-class': 'DebtorClassRulePage',
    'const-cancel-level': 'CancelStaffLevelPage',
    'const-close-step': 'PeriodCloseStepPage'
  };
  var currentPage = function () {
    var m = String(window.location.hash || '').match(/^#process\/(.+)$/);
    return m ? decodeURIComponent(m[1]) : null;
  };
  var origCreate = React.createElement;
  React.createElement = function (type, props) {
    if (type === 'main' && props && props.className === 'main') {
      var page = currentPage();
      var name = page && ROUTES[page];
      var Comp = name && window[name];
      if (typeof Comp === 'function') {
        var toast = function (msg, kind) { if (typeof window.__erpToast === 'function') window.__erpToast(msg, kind); };
        return origCreate(type, props, arguments[2], origCreate(Comp, { key: 'pcp-' + page, onToast: toast }));
      }
    }
    return origCreate.apply(null, arguments);
  };
})();
