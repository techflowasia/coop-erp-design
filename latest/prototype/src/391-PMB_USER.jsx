// ════════════════════════════════════════════════════════════════════
//  ระบบงานประมวลผลและจัดเก็บ › สมาชิก
//  8 หน้าจอ (Level 3):
//    · อนุมัติลาออก              (process/resign-approve)
//    · อนุมัติเปลี่ยนแปลงค่าหุ้น  (process/share-change-approve)
//    · ปิดบัญชีสมาชิก            (process/member-close)
//    · ใบลาออก                   (process/resign-form)
//    · ใบย้ายสังกัด              (process/affil-transfer-form)
//    · ใบเปลี่ยนแปลงค่าหุ้น       (process/share-change-form)
//    · ถอนหุ้นบางส่วน            (process/share-partial-withdraw)
//    · คืนค่าหุ้น                 (process/share-refund-pay)
//  ใช้ PcxHead / PcxSec / PcxFld / PcxRO / pcxMoney จาก 374_process_credit_pages
// ════════════════════════════════════════════════════════════════════

const PMB_USER = () => window.LOGIN_USER.name;
const pmbDate = d => d ? window.fmt.date(d) : '';
const pmbNo = prefix => prefix + String(Math.floor(Math.random() * 9000000) + 1000000);
const pmbPill = dec => dec === 'yes' ? {
  l: 'อนุมัติ',
  pill: 'ok'
} : dec === 'no' ? {
  l: 'ไม่อนุมัติ',
  pill: 'bad'
} : {
  l: 'รอ',
  pill: 'warn'
};
const PMB_RESIGN_REASONS = ['ลาออกจากการเป็นสมาชิก', 'เกษียณอายุราชการ', 'เสียชีวิต', 'พ้นจากการปฏิบัติงาน', 'โอนย้ายต่างหน่วยงาน'];
const PMB_RESIGN_ROWS = [{
  doc: '6900000121',
  atm: 'อายัด',
  outDate: '2026-01-31',
  reg: '061402',
  name: 'น.ส.วรรณี  ยิ้มบางอ้อ',
  unit: '10110 - ปณ.พระโขนง',
  reqDate: '2026-01-14',
  shares: 214500,
  debt: 0
}, {
  doc: '6900000122',
  atm: 'ไม่อายัด',
  outDate: '2026-01-31',
  reg: '058935',
  name: 'น.ส.ธัญญพร  เล้าจิรพงศ์',
  unit: '04264 - ส่วนปฏิบัติการคลัง',
  reqDate: '2026-01-16',
  shares: 386200,
  debt: 0
}, {
  doc: '6900000123',
  atm: 'อายัด',
  outDate: '2027-01-31',
  reg: '050017',
  name: 'นางชลธิชา  จาเกาะ',
  unit: '04073 - ส่วนพัฒนาโซลูชัน',
  reqDate: '2026-01-21',
  shares: 512900,
  debt: 148300
}, {
  doc: '6900000124',
  atm: 'ไม่อายัด',
  outDate: '2026-02-28',
  reg: '046106',
  name: 'นายปรีชา  ยุติศรี',
  unit: '00555 - พ้นจากการปฏิบัติงาน',
  reqDate: '2026-01-23',
  shares: 118000,
  debt: 0
}, {
  doc: '6900000125',
  atm: 'อายัด',
  outDate: '2027-03-31',
  reg: '051169',
  name: 'น.ส.พรพิมล  ฝอยทอง',
  unit: '00100 - กองเกษียณ (ส่วนภูมิภาค)',
  reqDate: '2026-01-28',
  shares: 745300,
  debt: 0
}, {
  doc: '6900000126',
  atm: 'ไม่อายัด',
  outDate: '2026-02-28',
  reg: '047693',
  name: 'น.ส.ปอร์ศิริ  ไวเรืองศรี',
  unit: '05090 - ฝ่ายระบบการกำกับ',
  reqDate: '2026-02-02',
  shares: 268400,
  debt: 62150
}];
const PMB_SHARE_REQ_ROWS = [{
  doc: '6900000031',
  reg: '049614',
  name: 'นางวิพารัตน์  ขันสำลี',
  unit: '10001 - ศูนย์ไปรษณีย์สุวรรณภูมิ',
  reqDate: '2026-01-19',
  os: 'ส่งหุ้นปกติ',
  op: 2500,
  ns: 'ส่งหุ้นปกติ',
  np: 4000
}, {
  doc: '6900000032',
  reg: '054480',
  name: 'นายโชติอนันต์  ใยสวัสดิ์',
  unit: '12130 - ปณ.รังสิต',
  reqDate: '2026-01-21',
  os: 'ส่งหุ้นปกติ',
  op: 1800,
  ns: 'งดส่งหุ้นรายเดือน',
  np: 0
}, {
  doc: '6900000033',
  reg: '061402',
  name: 'น.ส.วรรณี  ยิ้มบางอ้อ',
  unit: '10110 - ปณ.พระโขนง',
  reqDate: '2026-01-26',
  os: 'งดส่งหุ้นรายเดือน',
  op: 0,
  ns: 'ส่งหุ้นปกติ',
  np: 3000
}, {
  doc: '6900000034',
  reg: '050017',
  name: 'นางชลธิชา  จาเกาะ',
  unit: '04073 - ส่วนพัฒนาโซลูชัน',
  reqDate: '2026-02-03',
  os: 'ส่งหุ้นปกติ',
  op: 5000,
  ns: 'ส่งหุ้นปกติ',
  np: 7500
}, {
  doc: '6900000035',
  reg: '058935',
  name: 'น.ส.ธัญญพร  เล้าจิรพงศ์',
  unit: '04264 - ส่วนปฏิบัติการคลัง',
  reqDate: '2026-02-04',
  os: 'ส่งหุ้นปกติ',
  op: 2000,
  ns: 'ส่งหุ้นปกติ',
  np: 3500,
  decision: 'yes',
  instant: true,
  by: 'สมชาย ใจดี'
}];
const PMB_CLOSE_ROWS = [{
  seq: 1,
  reg: '000072',
  name: 'นายสายัณห์  สาลีพันธ์ (ค/ก)',
  unit: '00100 - กองเกษียณ (ส่วนภูมิภาค)',
  outDate: '2026-01-21',
  reason: 'เสียชีวิต',
  blocked: false
}, {
  seq: 2,
  reg: '000899',
  name: 'นายประเสริฐ  จันทร์ตรี (ก 47)',
  unit: '00111 - เกษียณอายุราชการ',
  outDate: '2026-01-21',
  reason: 'เสียชีวิต',
  blocked: false
}, {
  seq: 3,
  reg: '001391',
  name: 'นายรวม  บางโม้ (ก 45)(ตาย)',
  unit: '00100 - กองเกษียณ (ส่วนภูมิภาค)',
  outDate: '2026-01-23',
  reason: 'เสียชีวิต',
  blocked: false
}, {
  seq: 4,
  reg: '002185',
  name: 'นายนิสสัย  หอมหวล (ก 46)',
  unit: '00100 - กองเกษียณ (ส่วนภูมิภาค)',
  outDate: '2026-01-22',
  reason: 'ลาออกจากการเป็นสมาชิก',
  blocked: true,
  hold: 'มีหนี้เงินกู้สามัญคงเหลือ 148,300.00 บาท'
}, {
  seq: 5,
  reg: '004885',
  name: 'นายอัมพร  สีดาคำ (ตาย)',
  unit: '00100 - กองเกษียณ (ส่วนภูมิภาค)',
  outDate: '2026-01-16',
  reason: 'เสียชีวิต',
  blocked: false
}, {
  seq: 6,
  reg: '005225',
  name: 'นายอุทัย  จันทร์ศิริ (ก 50)(ตาย)',
  unit: '00100 - กองเกษียณ (ส่วนภูมิภาค)',
  outDate: '2026-01-14',
  reason: 'เสียชีวิต',
  blocked: false
}, {
  seq: 7,
  reg: '005339',
  name: 'พระสุชาติ  เกลอสูงเนิน (ก 4)',
  unit: '00100 - กองเกษียณ (ส่วนภูมิภาค)',
  outDate: '2026-01-21',
  reason: 'เสียชีวิต',
  blocked: false
}, {
  seq: 8,
  reg: '005956',
  name: 'นายศาสตรา  แก้วไชโย (ก 5)',
  unit: '00111 - เกษียณอายุราชการ',
  outDate: '2026-01-16',
  reason: 'เสียชีวิต',
  blocked: true,
  hold: 'ปิดบัญชีสมาชิก 005956 ไม่ได้ — สมาชิกมีบัญชีหุ้นมากกว่าหนึ่งบัญชี ระบบยังไม่รองรับในรุ่นนี้ กรุณาแจ้งผู้ดูแลระบบ'
}, {
  seq: 9,
  reg: '007534',
  name: 'นายอุเทน  ตาราช (ลาออกงาน)',
  unit: '00100 - กองเกษียณ (ส่วนภูมิภาค)',
  outDate: '2026-01-16',
  reason: 'ลาออกจากการเป็นสมาชิก',
  blocked: true,
  hold: 'ค้ำประกันสัญญา ส666000455 อยู่'
}, {
  seq: 10,
  reg: '009049',
  name: 'นายสลิด  ผากิ่ง (ก 54)(ตาย)',
  unit: '00111 - เกษียณอายุราชการ',
  outDate: '2026-01-28',
  reason: 'เสียชีวิต',
  blocked: false
}, {
  seq: 11,
  reg: '009468',
  name: 'นางนภากุล  เมธีธนาดำรง (ก)',
  unit: '00111 - เกษียณอายุราชการ',
  outDate: '2026-01-23',
  reason: 'เสียชีวิต',
  blocked: false
}, {
  seq: 12,
  reg: '011050',
  name: 'นายอนุศักดิ์  ว่องวุฒิ (ค/ก)',
  unit: '00111 - เกษียณอายุราชการ',
  outDate: '2026-01-14',
  reason: 'เสียชีวิต',
  blocked: false
}];
const PMB_TRANSFER_ROWS = [{
  doc: '6900000027',
  reg: '061402',
  name: 'น.ส.วรรณี  ยิ้มบางอ้อ',
  from: '10110 - ปณ.พระโขนง',
  to: '00555 - พ้นจากการปฏิบัติงาน',
  reqDate: '2026-02-05'
}, {
  doc: '6900000028',
  reg: '058935',
  name: 'น.ส.ธัญญพร  เล้าจิรพงศ์',
  from: '04264 - ส่วนปฏิบัติการคลัง',
  to: '00111 - เกษียณอายุราชการ',
  reqDate: '2026-02-05'
}, {
  doc: '6900000029',
  reg: '050017',
  name: 'นางชลธิชา  จาเกาะ',
  from: '04073 - ส่วนพัฒนาโซลูชัน',
  to: '04240 - ส่วนขายและบริการ',
  reqDate: '2026-02-05'
}, {
  doc: '6900000030',
  reg: '046106',
  name: 'นายปรีชา  ยุติศรี',
  from: '00555 - พ้นจากการปฏิบัติงาน',
  to: '00111 - เกษียณอายุราชการ',
  reqDate: '2026-02-05'
}];
const PMB_UNITS = ['00100 - กองเกษียณ (ส่วนภูมิภาค)', '00111 - เกษียณอายุราชการ', '00555 - พ้นจากการปฏิบัติงาน', '04073 - ส่วนพัฒนาโซลูชัน', '04240 - ส่วนขายและบริการ', '04264 - ส่วนปฏิบัติการคลัง', '05090 - ฝ่ายระบบการกำกับ', '10001 - ศูนย์ไปรษณีย์สุวรรณภูมิ', '10110 - ปณ.พระโขนง', '10209 - ศป.หลักสี่', '12130 - ปณ.รังสิต'];
const PMB_REFUND_ROWS = [{
  reg: '000072',
  name: 'นายสายัณห์  สาลีพันธ์',
  unit: '00100 - กองเกษียณ (ส่วนภูมิภาค)',
  outDate: '2026-01-21',
  shares: 428500,
  wait: 428500,
  status: 'wait'
}, {
  reg: '000899',
  name: 'นายประเสริฐ  จันทร์ตรี',
  unit: '00111 - เกษียณอายุราชการ',
  outDate: '2026-01-21',
  shares: 612000,
  wait: 612000,
  status: 'wait'
}, {
  reg: '001391',
  name: 'นายรวม  บางโม้',
  unit: '00100 - กองเกษียณ (ส่วนภูมิภาค)',
  outDate: '2026-01-23',
  shares: 184300,
  wait: 184300,
  status: 'wait'
}, {
  reg: '004885',
  name: 'นายอัมพร  สีดาคำ',
  unit: '00100 - กองเกษียณ (ส่วนภูมิภาค)',
  outDate: '2026-01-16',
  shares: 96700,
  wait: 0,
  paidAmt: 96700,
  status: 'paid',
  payType: '01',
  bank: '006',
  acct: '6620019876',
  paidDate: '2026-11-05'
}, {
  reg: '005225',
  name: 'นายอุทัย  จันทร์ศิริ',
  unit: '00100 - กองเกษียณ (ส่วนภูมิภาค)',
  outDate: '2026-01-14',
  shares: 251800,
  wait: 251800,
  status: 'sent',
  payType: '01',
  bank: '014',
  acct: '4021887654',
  sentBy: 'สมชาย ใจดี'
}, {
  reg: '009049',
  name: 'นายสลิด  ผากิ่ง',
  unit: '00111 - เกษียณอายุราชการ',
  outDate: '2026-01-28',
  shares: 132600,
  wait: 132600,
  status: 'sent',
  payType: '02',
  sentBy: 'สมชาย ใจดี',
  review: {
    state: 'wait',
    by: 'สมชาย ใจดี',
    at: '2026-11-26 14:05',
    paidDate: '2026-11-26',
    ref: 'CHQ-0081190'
  }
}];
const PMB_MONEY_TYPES = [{
  v: '01',
  l: 'โอนเข้าบัญชีธนาคาร'
}, {
  v: '02',
  l: 'จ่ายด้วยเช็ค'
}, {
  v: '03',
  l: 'จ่ายเงินสด'
}, {
  v: '04',
  l: 'โอนชำระหนี้สหกรณ์'
}];

// ── แถบสรุปตัวเลข ───────────────────────────────────────────────────
function PmbTotals({
  items
}) {
  return /*#__PURE__*/React.createElement("div", {
    className: "icr-strip",
    style: {
      marginTop: 12
    }
  }, items.map(it => /*#__PURE__*/React.createElement(PcxFld, {
    key: it.label,
    label: it.label,
    w: it.w || 170
  }, /*#__PURE__*/React.createElement(PcxRO, {
    value: it.value,
    num: true,
    mono: true,
    danger: it.danger
  }))));
}
function PmbEmpty({
  colSpan,
  label
}) {
  return /*#__PURE__*/React.createElement("tr", null, /*#__PURE__*/React.createElement("td", {
    colSpan: colSpan,
    className: "muted",
    style: {
      textAlign: 'center',
      padding: '26px 0'
    }
  }, label || 'ไม่พบข้อมูล'));
}

// ── ตัวช่วยร่วมของกลุ่มเมนูสมาชิก (ปรับตามเอกสารส่งทีมออกแบบ 2026-11-30) ──
const PMB_NO_PERM = 'ท่านไม่มีสิทธิ์ใช้งานส่วนนี้ กรุณาติดต่อผู้ดูแลระบบ';
const PMB_LOAD_ERR = 'โหลดข้อมูลไม่สำเร็จ กรุณาลองอีกครั้ง';
const PMB_NO_HIST = 'ยังไม่มีประวัติการทำรายการในหน้าจอนี้';
const PMB_CHECKER = 'วิไล ตรวจสอบ';
// นับขนาดข้อมูลแบบที่ระบบเก็บ (ไทย 1 ตัว = 3 หน่วย · อังกฤษ/ตัวเลข = 1 หน่วย) ตัดช่องว่างหัวท้ายก่อนนับ
const pmbBytes = s => {
  s = String(s == null ? '' : s).trim();
  if (typeof TextEncoder !== 'undefined') return new TextEncoder().encode(s).length;
  let n = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    n += c < 0x80 ? 1 : c < 0x800 ? 2 : 3;
  }
  return n;
};
const PMB_NOTE_MAX = 1200; // 400 ตัวอักษรไทย
const PMB_NOTE_MSG = 'หมายเหตุยาวเกินที่กำหนด (ไม่เกินสี่ร้อยตัวอักษรไทย หรือ 1,200 ตัวอักษรอังกฤษหรือตัวเลข)';
const PMB_REASON_MAX = 900; // 300 ตัวอักษรไทย
const PMB_REASON_MSG = 'สาเหตุยาวเกินที่กำหนด (ไม่เกินสามร้อยตัวอักษรไทย หรือ 900 ตัวอักษรอังกฤษหรือตัวเลข)';
const PMB_ATM_MSG = 'กรุณาเลือก “อายัด ATM” ว่า อายัด หรือ ไม่อายัด';
// ทะเบียนธนาคาร (ข้อมูลสาธิต — ระบบจริงอ่านจากทะเบียนธนาคารของระบบผู้ดูแลระบบ)
const PMB_BANKS = [{
  v: '002',
  l: 'ธนาคารกรุงเทพ'
}, {
  v: '004',
  l: 'ธนาคารกสิกรไทย'
}, {
  v: '006',
  l: 'ธนาคารกรุงไทย'
}, {
  v: '011',
  l: 'ธนาคารทหารไทยธนชาต'
}, {
  v: '014',
  l: 'ธนาคารไทยพาณิชย์'
}, {
  v: '030',
  l: 'ธนาคารออมสิน'
}];
const pmbBankName = v => (PMB_BANKS.find(b => b.v === v) || {}).l || '';
// ช่องส่งข้อมูลไประบบสินเชื่อ (รอบแรกยังปิด) → ซ่อนประเภท "โอนชำระหนี้สหกรณ์"
const PMB_LOAN_LINK_OPEN = false;
const pmbMoneyTypes = () => PMB_MONEY_TYPES.filter(t => PMB_LOAN_LINK_OPEN || t.v !== '04');
const pmbMask = acc => {
  const s = String(acc || '').replace(/\s/g, '');
  if (!s) return '—';
  return s.length <= 4 ? s : '•'.repeat(Math.min(6, s.length - 4)) + s.slice(-4);
};
const pmbNow = () => {
  const d = new Date();
  const p = n => String(n).padStart(2, '0');
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
};
const pmbWhen = ts => {
  const m = String(ts || '').match(/^(\d{4})-(\d{2})-(\d{2})(?: (\d{2}):(\d{2}))?/);
  if (!m) return ts || '—';
  return m[3] + '/' + m[2] + '/' + (Number(m[1]) + 543) + (m[4] ? ' ' + m[4] + ':' + m[5] + ' น.' : '');
};
const pmbDaysSince = ts => {
  const d = new Date(String(ts).slice(0, 10) + 'T00:00:00');
  return Math.max(0, Math.floor((new Date() - d) / 86400000));
};

// ── จำลองสิทธิ์ผู้ใช้ (เฉพาะต้นแบบ) — ใช้ร่วมทุกหน้าในกลุ่มสมาชิก ──
const PMB_ROLES = [['approver', 'มีสิทธิ์อนุมัติ'], ['staff', 'ไม่มีสิทธิ์อนุมัติ'], ['checker', 'ผู้ตรวจ'], ['noview', 'ไม่มีสิทธิ์ดู'], ['loaderr', 'โหลดข้อมูลไม่สำเร็จ']];
window.__pmbRole = window.__pmbRole || 'approver';
const pmbRoleSubs = new Set();
function usePmbRole() {
  const [role, setRole] = React.useState(window.__pmbRole);
  React.useEffect(() => {
    pmbRoleSubs.add(setRole);
    return () => pmbRoleSubs.delete(setRole);
  }, []);
  const set = v => {
    window.__pmbRole = v;
    pmbRoleSubs.forEach(f => f(v));
  };
  return [role, set];
}
const pmbCanApprove = role => role === 'approver';
const pmbMe = role => role === 'checker' ? PMB_CHECKER : PMB_USER();
function PmbRoleSim({
  role,
  setRole,
  only
}) {
  const list = only ? PMB_ROLES.filter(r => only.includes(r[0])) : PMB_ROLES;
  return <label className="pmb-sim" title="ตัวจำลองสิทธิ์ ใช้ดูแบบหน้าจอเท่านั้น ไม่ใช่ส่วนของระบบจริง" data-pc-keep="1">
      จำลองสิทธิ์ (ต้นแบบ)
      <select value={role} onChange={e => setRole(e.target.value)} aria-label="จำลองสิทธิ์ผู้ใช้ (เฉพาะต้นแบบ)">
        {list.map(r => <option key={r[0]} value={r[0]}>{r[1]}</option>)}
      </select>
    </label>;
}
function PmbNoPerm() {
  return <div className="search-card icr-sec pmb-state" role="alert">
      <Icon name="info" size={18} />
      <div className="pmb-state-t">{PMB_NO_PERM}</div>
    </div>;
}
function PmbLoadErr({
  onRetry
}) {
  return <div className="search-card icr-sec pmb-state" role="alert">
      <div className="pmb-state-t danger">{PMB_LOAD_ERR}</div>
      <button className="btn sm" onClick={onRetry}><Icon name="refresh" size={13} /> ลองใหม่</button>
    </div>;
}

// ── ประวัติการทำรายการ (อ่านอย่างเดียว · เรียงใหม่สุดก่อน) ──
window.PMB_HIST = window.PMB_HIST || {};
const pmbLog = (key, e) => {
  const l = window.PMB_HIST[key] = window.PMB_HIST[key] || [];
  l.push({
    at: pmbNow(),
    by: PMB_USER(),
    before: '',
    after: '',
    ...e
  });
};
const pmbHist = key => (window.PMB_HIST[key] || []).slice().sort((a, b) => a.at < b.at ? 1 : a.at > b.at ? -1 : 0);
function PmbHistDrawer({
  title,
  sub,
  rows,
  emptyText,
  onClose
}) {
  React.useEffect(() => {
    const k = e => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, []);
  return ReactDOM.createPortal(<React.Fragment>
      <div className="drawer-backdrop" onClick={onClose} />
      <aside className="drawer pmb-hist" role="dialog" aria-modal="true" aria-label={title}>
        <div className="drawer-head">
          <span className="gc-modal-ico"><Icon name="history" size={16} /></span>
          <div style={{
          minWidth: 0
        }}>
            <h2>{title}</h2>
            {sub && <div className="muted pmb-hist-sub">{sub}</div>}
          </div>
          <button className="close-btn" onClick={onClose} aria-label="ปิด"><Icon name="close" /></button>
        </div>
        <div className="pmb-hist-body">
          {!rows.length && <div className="pmb-hist-empty">{emptyText || PMB_NO_HIST}</div>}
          {rows.map((r, i) => <div key={i} className="pmb-hist-item">
              <div className="pmb-hist-top"><b>{r.action}</b><span className="spacer" /><span className="muted">{pmbWhen(r.at)}</span></div>
              {r.summary && <div className="pmb-hist-sum">{r.summary}</div>}
              <div className="muted pmb-hist-by">โดย {r.by}</div>
              {(r.before || r.after) && <div className="pmb-hist-chg"><span className="muted">{r.before || '—'}</span> → <b>{r.after || '—'}</b></div>}
            </div>)}
        </div>
        <div className="pmb-hist-foot muted">ดูอย่างเดียว — ลบหรือแก้ไขประวัติไม่ได้</div>
      </aside>
    </React.Fragment>, document.body);
}
function PmbHistBtn({
  onClick
}) {
  return <button className="btn sm" onClick={onClick}><Icon name="history" size={12} /> ประวัติ</button>;
}

const pmbSeedHist = (key, e) => {
  if (!window.PMB_HIST[key]) window.PMB_HIST[key] = [{
    before: '',
    after: '',
    ...e
  }];
};
PMB_RESIGN_ROWS.slice(0, 5).forEach(r => pmbSeedHist('resign:' + r.doc, {
  at: r.reqDate + ' 09:20',
  by: 'สมชาย ใจดี',
  action: 'บันทึกใบลาออก',
  summary: 'ใบลาออก ' + r.doc + ' · วันที่ลาออก ' + pmbWhen(r.outDate) + ' · ใบระบุอายัด ATM: ' + r.atm,
  before: '—',
  after: 'รออนุมัติ'
}));
PMB_SHARE_REQ_ROWS.forEach(r => pmbSeedHist('sharereq:' + r.doc, {
  at: r.reqDate + ' 10:05',
  by: r.by || 'สมชาย ใจดี',
  action: r.instant ? 'บันทึกใบ · อนุมัติทันที' : 'บันทึกใบเปลี่ยนแปลงค่าหุ้น',
  summary: r.os + ' ' + pcxMoney(r.op) + ' → ' + r.ns + ' ' + pcxMoney(r.np) + ' บาท/เดือน',
  before: '—',
  after: r.instant ? 'อนุมัติ' : 'รออนุมัติ'
}));
PMB_TRANSFER_ROWS.forEach(r => pmbSeedHist('transfer:' + r.doc, {
  at: r.reqDate + ' 11:10',
  by: 'สมชาย ใจดี',
  action: 'บันทึกใบย้ายสังกัด',
  summary: r.from + ' → ' + r.to,
  before: '—',
  after: 'รออนุมัติ'
}));

// ── หน้าต่างถามยืนยัน (ใช้ร่วม) ──
function PmbAsk({
  title,
  detail,
  children,
  okLabel,
  cancelLabel,
  danger,
  onOk,
  onCancel,
  width
}) {
  const okRef = React.useRef(null);
  React.useEffect(() => {
    okRef.current && okRef.current.focus();
    const k = e => e.key === 'Escape' && onCancel();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, []);
  return ReactDOM.createPortal(<div data-pc-own="1">
      <div className="modal-backdrop" onClick={onCancel} />
      <div className="modal-card" role="alertdialog" aria-modal="true" aria-label={title} style={{
      width: width || 520,
      maxWidth: '95vw'
    }}>
        <div className="modal-head">
          <div className="gc-modal-ico"><Icon name={danger ? 'info' : 'check'} /></div>
          <div style={{
          minWidth: 0
        }}><h2>{title}</h2></div>
          <button className="close-btn" onClick={onCancel} aria-label="ปิด"><Icon name="close" /></button>
        </div>
        <div className="modal-body">
          {detail && <p className="pmb-ask-detail">{detail}</p>}
          {children}
        </div>
        <div className="dba-drawer-foot" style={{
        position: 'static'
      }}>
          <button className="btn" onClick={onCancel}>{cancelLabel || 'ยกเลิก'}</button>
          <button ref={okRef} className={danger ? 'btn danger' : 'btn primary'} onClick={onOk}>{okLabel || 'ยืนยัน'}</button>
        </div>
      </div>
    </div>, document.body);
}

// ── หน้าต่างถามก่อนปิดฟอร์มที่กรอกค้าง (ใช้ร่วม: เมนูสมาชิก + 4 เมนูค่าคงที่) ──
// ปุ่มที่โฟกัสตอนเปิดคือ "กลับไปกรอกต่อ" · Esc = กลับไปกรอกต่อ
function PcUnsavedModal({
  onKeep,
  onClose
}) {
  const keepRef = React.useRef(null);
  React.useEffect(() => {
    keepRef.current && keepRef.current.focus();
    const k = e => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onKeep();
      }
    };
    window.addEventListener('keydown', k, true);
    return () => window.removeEventListener('keydown', k, true);
  }, []);
  // หน้าต่างเดียวกับ "ทิ้งการแก้ไข?" (ShDiscardModal) ตาม DS — ไอคอนกลาง หัวข้อ คำอธิบาย ปุ่ม แก้ไขต่อ | ยกเลิก (2026-12-10)
  return ReactDOM.createPortal(<div data-pc-own="1" className="sh-dc-overlay pc-unsaved" style={{
    zIndex: 1101
  }} onClick={onKeep}>
      <div className="sh-dc-card" role="alertdialog" aria-modal="true" aria-labelledby="pc-uns-title" aria-describedby="pc-uns-text" onClick={e => e.stopPropagation()}>
        <button type="button" className="sh-dc-x" aria-label="ปิด" onClick={onKeep}><Icon name="close" size={14} /></button>
        <span className="sh-dc-ico" aria-hidden="true"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9" /><path d="M12 8v.5M12 11v5" /></svg></span>
        <h2 id="pc-uns-title" className="sh-dc-title">ทิ้งการแก้ไข?</h2>
        <p id="pc-uns-text" className="sh-dc-text">หากออกจากหน้านี้ การเปลี่ยนแปลงล่าสุดจะไม่ถูกบันทึก</p>
        <div className="sh-dc-btns">
          <button ref={keepRef} type="button" className="btn" onClick={onKeep}>แก้ไขต่อ</button>
          <button type="button" className="btn primary" onClick={onClose}>ยกเลิก</button>
        </div>
      </div>
    </div>, document.body);
}
window.PcUnsavedModal = PcUnsavedModal;
// ใช้ในหน้า: const [ask, guard] = usePmbUnsaved(dirty) · guard(fn) = ถ้ามีค่าค้างให้ถามก่อน
function usePmbUnsaved(dirty) {
  const [pending, setPending] = React.useState(null);
  const guard = fn => dirty ? setPending(() => fn) : fn();
  const el = pending ? <PcUnsavedModal onKeep={() => setPending(null)} onClose={() => {
    const f = pending;
    setPending(null);
    f();
  }} /> : null;
  return [el, guard];
}

// ── ตัวเลือก 2 ค่า (ไม่มีค่าตั้งต้น · บังคับเลือก) ──
function PmbChoice({
  value,
  onChange,
  options,
  name,
  invalid
}) {
  return <div className={'pmb-choice' + (invalid ? ' invalid' : '')} role="radiogroup">
      {options.map(o => <label key={o} className="lrq-check">
          <input type="radio" name={name} checked={value === o} onChange={() => onChange(o)} /> {o}
        </label>)}
    </div>;
}
const PMB_ATM_OPTS = ['อายัด', 'ไม่อายัด'];
// ทางเลือกการรับค่าหุ้นของผู้ลาออก (ผู้ใช้สั่ง 20 ธ.ค. 2569 · ถ้อยคำอธิบายอ้างข้อบังคับ ข้อ 45)
const PMB_PAYOUT_OPTS = [{ v: 'NOW', l: 'รับค่าหุ้นทันที', d: 'ไม่ได้ปันผลและเฉลี่ยคืนของปีนั้น' }, { v: 'AFTER_YEAR', l: 'รอรับหลังสิ้นปีบัญชี', d: 'ได้ปันผลและเฉลี่ยคืนของปีนั้น หลังที่ประชุมใหญ่จัดสรรกำไร' }];
const PMB_PAYOUT_LABEL = { NOW: 'รับค่าหุ้นทันที', AFTER_YEAR: 'รอรับหลังสิ้นปีบัญชี' };

// ── หน้าต่างยืนยันผลการพิจารณา ──
function PmbDecisionModal({
  items,
  decision,
  title,
  sub,
  onClose,
  onConfirm,
  cols,
  extra,
  validate,
  okLabel
}) {
  const {
    useState
  } = React;
  const [reason, setReason] = useState('');
  const [err, setErr] = useState('');
  const no = decision === 'no';
  const submit = () => {
    if (no && !reason.trim()) {
      setErr('กรุณาระบุสาเหตุที่ไม่อนุมัติ');
      return;
    }
    if (no && pmbBytes(reason) > PMB_REASON_MAX) {
      setErr(PMB_REASON_MSG);
      return;
    }
    const v = validate && validate();
    if (v) {
      setErr(v);
      return;
    }
    onConfirm(items, reason.trim());
  };
  return <React.Fragment>
      <div className="modal-backdrop" onClick={onClose} />
      <div className="modal-card" style={{
      width: 640,
      maxWidth: '95vw'
    }}>
        <div className="modal-head">
          <div className="gc-modal-ico"><Icon name={no ? 'close' : 'check'} /></div>
          <div style={{
          minWidth: 0
        }}>
            <h2>{typeof title === 'function' ? title(items.length) : title + ' (' + items.length + ' รายการ)'}</h2>
            {sub && <div className="muted pmb-modal-sub">{sub}</div>}
          </div>
          <button className="close-btn" onClick={onClose}><Icon name="close" /></button>
        </div>
        <div className="modal-body">
          <div className="table-wrap">
            <div className="table-scroll" style={{
            maxHeight: 260
          }}>
              <table className="tbl">
                <thead><tr>{cols.map(c => <th key={c.k}>{c.l}</th>)}</tr></thead>
                <tbody>{items.map(r => <tr key={r.doc || r.reg}>{cols.map(c => <td key={c.k} className={c.mono ? 'mono' : ''}>{c.f ? c.f(r) : r[c.k]}</td>)}</tr>)}</tbody>
              </table>
            </div>
          </div>
          {extra && !no && extra(() => setErr(''))}
          {no && <React.Fragment>
              <label className="lt-modal-label" style={{
            marginTop: 14
          }}>สาเหตุที่ไม่อนุมัติ <span className="cfg-required">*</span></label>
              <textarea className="cfg-input" rows={3} value={reason} onChange={e => {
            setReason(e.target.value);
            setErr('');
          }} placeholder="เช่น ยังมีภาระหนี้/ค้ำประกันคงเหลือกับสหกรณ์" />
            </React.Fragment>}
          {err && <div className="sr-error" style={{
          marginTop: 10
        }}><Icon name="info" size={14} /> {err}</div>}
        </div>
        <div className="dba-drawer-foot" style={{
        position: 'static'
      }}>
          <button className="btn" onClick={onClose}>ยกเลิก</button>
          <button className={no ? 'btn danger' : 'btn primary'} onClick={submit}>
            <Icon name={no ? 'close' : 'check'} size={13} /> {okLabel || 'ยืนยัน' + (no ? 'ไม่อนุมัติ' : 'อนุมัติ') + ' ' + items.length + ' รายการ'}
          </button>
        </div>
      </div>
    </React.Fragment>;
}
// ปุ่มพิมพ์: พิมพ์สิ่งที่แสดงบนหน้าจอด้วยการพิมพ์ของเบราว์เซอร์ · ไม่เปลี่ยนข้อมูล · ไม่ลงประวัติ
function PmbPrintBtn() {
  return <button className="btn sm" onClick={() => window.print()} title="พิมพ์สิ่งที่แสดงบนหน้าจอ"><Icon name="print" size={13} /> พิมพ์</button>;
}

// ════════════════════════════════════════════════════════════════════
//  ① อนุมัติลาออก
// ════════════════════════════════════════════════════════════════════
function MemberResignApprovePage({
  onToast
}) {
  const {
    useState
  } = React;
  const audit = pcxAudit();
  const today = pcxToday();
  const [rows, setRows] = useState(() => PMB_RESIGN_ROWS.map(r => ({
    ...r,
    decision: 'wait',
    apprDate: '',
    reason: ''
  })));
  const [tab, setTab] = useState('wait');
  const [q, setQ] = useState('');
  const [holdAtm, setHoldAtm] = useState('');
  const [sel, setSel] = useState(() => new Set());
  const [modal, setModal] = useState(null);
  const [hist, setHist] = useState(null);
  const ahead = r => r.outDate && r.outDate > today; // ลาออกล่วงหน้า (เทียบวันที่เปิดดูหน้า เวลาไทย)
  const cnt = {
    wait: rows.filter(r => r.decision === 'wait').length,
    yes: rows.filter(r => r.decision === 'yes').length,
    no: rows.filter(r => r.decision === 'no').length
  };
  const shown = rows.filter(r => {
    if (r.decision !== tab) return false;
    if (!q.trim()) return true;
    const k = q.trim().toLowerCase();
    return [r.doc, r.reg, r.name, r.unit].some(v => String(v).toLowerCase().includes(k));
  });
  const waitRows = shown.filter(r => r.decision === 'wait');
  const selItems = shown.filter(r => sel.has(r.doc));
  const toggle = doc => setSel(s => {
    const n = new Set(s);
    n.has(doc) ? n.delete(doc) : n.add(doc);
    return n;
  });
  const apply = (items, decision, reason) => {
    const at = pmbDate(today);
    const ids = new Set(items.map(i => i.doc));
    setRows(rs => rs.map(r => ids.has(r.doc) ? {
      ...r,
      decision,
      apprDate: decision === 'yes' ? at : '',
      reason: reason || ''
    } : r));
    setSel(new Set());
    setModal(null);
    items.forEach(r => pmbLog('resign:' + r.doc, {
      action: decision === 'yes' ? 'อนุมัติ' : 'ไม่อนุมัติ',
      summary: (decision === 'yes' ? 'อนุมัติใบลาออก · อายัด ATM: ' + holdAtm : 'ไม่อนุมัติ · ' + reason),
      before: 'รออนุมัติ',
      after: decision === 'yes' ? 'อนุมัติ' : 'ไม่อนุมัติ'
    }));
    setHoldAtm('');
    audit && audit.log && audit.log({
      action: decision === 'yes' ? 'approve' : 'reject',
      module: 'ประมวลผลและจัดเก็บ — อนุมัติลาออก',
      target: items.length > 1 ? items.length + ' รายการ' : items[0].doc + ' · ' + items[0].name,
      summary: (decision === 'yes' ? 'อนุมัติลาออก ' : 'ไม่อนุมัติลาออก ') + items.length + ' คน' + (decision === 'yes' ? ' · อายัด ATM: ' + holdAtm : '') + (reason ? ' · ' + reason : ''),
      changes: items.slice(0, 12).map(r => ({
        field: r.doc + ' · ' + r.name,
        before: 'รอ',
        after: decision === 'yes' ? 'อนุมัติ ' + at : 'ไม่อนุมัติ'
      }))
    });
    onToast && onToast((decision === 'yes' ? 'อนุมัติลาออก ' : 'ไม่อนุมัติ ') + items.length + ' รายการเรียบร้อยแล้ว');
  };
  return /*#__PURE__*/React.createElement("div", {
    "data-screen-label": "อนุมัติลาออก"
  }, /*#__PURE__*/React.createElement(PcxHead, {
    icon: "check",
    title: "อนุมัติลาออก",
    subtitle: "ประมวลผลและจัดเก็บ \xB7 สมาชิก \u2014 พิจารณาใบคำร้องลาออกจากการเป็นสมาชิก",
    actions: /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("button", {
      className: "btn primary sm",
      disabled: !waitRows.length,
      onClick: () => setModal({
        items: waitRows,
        decision: 'yes'
      })
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "check",
      size: 13
    }), " อนุมัติทั้งหมด (", waitRows.length, ")"), <PmbPrintBtn />)
  }), !cnt.wait && tab === 'wait' && /*#__PURE__*/React.createElement("div", {
    className: "dn-status-alert warn",
    style: {
      marginBottom: 12
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "info",
    size: 15
  }), /*#__PURE__*/React.createElement("span", null, "ไม่มีข้อมูลให้อนุมัติ")), /*#__PURE__*/React.createElement(PcxSec, {
    title: "รายการใบคำร้องลาออก"
  }, /*#__PURE__*/React.createElement("div", {
    className: "lrq-inbox-toolbar",
    style: {
      marginTop: 10,
      marginBottom: 10
    }
  }, /*#__PURE__*/React.createElement("div", {
    className: "lrq-inbox-tabs"
  }, [{
    id: 'wait',
    label: 'รอ'
  }, {
    id: 'yes',
    label: 'อนุมัติ'
  }, {
    id: 'no',
    label: 'ไม่อนุมัติ'
  }].map(t => /*#__PURE__*/React.createElement("button", {
    key: t.id,
    className: 'lrq-itab' + (tab === t.id ? ' active' : ''),
    onClick: () => {
      setTab(t.id);
      setSel(new Set());
    }
  }, t.label, /*#__PURE__*/React.createElement("span", {
    className: "lrq-itab-c"
  }, cnt[t.id])))), /*#__PURE__*/React.createElement("span", {
    className: "spacer"
  }), /*#__PURE__*/React.createElement("div", {
    className: "search lrq-inbox-search",
    style: {
      width: 280
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "search",
    size: 14
  }), /*#__PURE__*/React.createElement("input", {
    value: q,
    onChange: e => setQ(e.target.value),
    placeholder: "ใบคำร้อง / ทะเบียน / ชื่อ-สกุล / สังกัด\u2026"
  }))), selItems.length > 0 && /*#__PURE__*/React.createElement("div", {
    className: "wa-selbar"
  }, /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("b", null, selItems.length), " รายการที่เลือก"), /*#__PURE__*/React.createElement("span", {
    className: "spacer"
  }), /*#__PURE__*/React.createElement("button", {
    className: "btn primary sm",
    onClick: () => setModal({
      items: selItems,
      decision: 'yes'
    })
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "check",
    size: 12
  }), " อนุมัติที่เลือก"), /*#__PURE__*/React.createElement("button", {
    className: "btn danger sm",
    onClick: () => setModal({
      items: selItems,
      decision: 'no'
    })
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "close",
    size: 12
  }), " ไม่อนุมัติที่เลือก"), /*#__PURE__*/React.createElement("button", {
    className: "btn text sm",
    onClick: () => setSel(new Set())
  }, "ยกเลิกการเลือก")), /*#__PURE__*/React.createElement("div", {
    className: "table-wrap",
    style: {
      marginTop: 10
    }
  }, /*#__PURE__*/React.createElement("div", {
    className: "table-scroll"
  }, /*#__PURE__*/React.createElement("table", {
    className: "tbl",
    style: {
      minWidth: 1150,
      fontSize: 12
    }
  }, /*#__PURE__*/React.createElement("thead", null, /*#__PURE__*/React.createElement("tr", null, /*#__PURE__*/React.createElement("th", {
    style: {
      width: 38
    }
  }, /*#__PURE__*/React.createElement("input", {
    type: "checkbox",
    disabled: !waitRows.length,
    checked: waitRows.length > 0 && waitRows.every(r => sel.has(r.doc)),
    onChange: e => setSel(e.target.checked ? new Set(waitRows.map(r => r.doc)) : new Set())
  })), /*#__PURE__*/React.createElement("th", null, "ใบคำร้อง"), /*#__PURE__*/React.createElement("th", null, "ทะเบียน"), /*#__PURE__*/React.createElement("th", null, "ชื่อ-สกุล"), /*#__PURE__*/React.createElement("th", null, "สังกัด"), /*#__PURE__*/React.createElement("th", null, "วันที่ขอลาออก"), <th>วันที่ลาออก</th>, <th>อายัด ATM</th>, /*#__PURE__*/React.createElement("th", {
    style: {
      textAlign: 'right'
    }
  }, "ทุนเรือนหุ้น"), /*#__PURE__*/React.createElement("th", {
    style: {
      textAlign: 'right'
    }
  }, "หนี้คงเหลือ"), /*#__PURE__*/React.createElement("th", null, "วันที่อนุมัติ"), /*#__PURE__*/React.createElement("th", null, "สถานะ"), /*#__PURE__*/React.createElement("th", {
    style: {
      width: 270
    }
  }, "ทำรายการ"))), /*#__PURE__*/React.createElement("tbody", null, shown.map(r => {
    const st = pmbPill(r.decision);
    const wait = r.decision === 'wait';
    const histBtn = <PmbHistBtn onClick={() => setHist(r)} />;
    return /*#__PURE__*/React.createElement("tr", {
      key: r.doc,
      className: sel.has(r.doc) ? 'selected' : ''
    }, /*#__PURE__*/React.createElement("td", null, /*#__PURE__*/React.createElement("input", {
      type: "checkbox",
      disabled: !wait,
      checked: sel.has(r.doc),
      onChange: () => toggle(r.doc)
    })), /*#__PURE__*/React.createElement("td", {
      className: "mono"
    }, r.doc), /*#__PURE__*/React.createElement("td", {
      className: "mono"
    }, r.reg), /*#__PURE__*/React.createElement("td", null, r.name), /*#__PURE__*/React.createElement("td", null, r.unit), /*#__PURE__*/React.createElement("td", {
      className: "mono"
    }, pmbDate(r.reqDate)), <td className="mono" style={{
      whiteSpace: 'nowrap'
    }}>{pmbDate(r.outDate)}{ahead(r) && <span className="pill info pmb-tag">ลาออกล่วงหน้า</span>}</td>, <td className="muted" style={{
      whiteSpace: 'nowrap'
    }}>ใบระบุ: {r.atm}</td>, /*#__PURE__*/React.createElement("td", {
      className: "mono",
      style: {
        textAlign: 'right'
      }
    }, pcxMoney(r.shares)), /*#__PURE__*/React.createElement("td", {
      className: "mono",
      style: {
        textAlign: 'right'
      }
    }, r.debt ? pcxMoney(r.debt) : '—'), /*#__PURE__*/React.createElement("td", {
      className: "mono"
    }, r.apprDate || '—'), /*#__PURE__*/React.createElement("td", null, /*#__PURE__*/React.createElement("span", {
      className: 'pill ' + st.pill
    }, st.l)), /*#__PURE__*/React.createElement("td", null, wait ? /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        gap: 6
      }
    }, /*#__PURE__*/React.createElement("button", {
      className: "btn primary sm",
      onClick: () => setModal({
        items: [r],
        decision: 'yes'
      })
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "check",
      size: 12
    }), " อนุมัติ"), /*#__PURE__*/React.createElement("button", {
      className: "btn danger sm",
      onClick: () => setModal({
        items: [r],
        decision: 'no'
      })
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "close",
      size: 12
    }), " ไม่อนุมัติ"), histBtn) : <div style={{
      display: 'flex',
      gap: 6,
      alignItems: 'center'
    }}><span className="muted" style={{
        fontSize: 12
      }}>{r.reason || 'พิจารณาแล้ว'}</span>{histBtn}</div>));
  }), !shown.length && /*#__PURE__*/React.createElement(PmbEmpty, {
    colSpan: 13
  })))))), hist && <PmbHistDrawer title="ประวัติการทำรายการ" sub={'ใบคำร้อง ' + hist.doc + ' · ' + hist.reg + ' ' + hist.name} rows={pmbHist('resign:' + hist.doc)} onClose={() => setHist(null)} />, modal && /*#__PURE__*/React.createElement(PmbDecisionModal, {
    items: modal.items,
    decision: modal.decision,
    title: modal.decision === 'yes' ? n => 'ยืนยันอนุมัติใบลาออก ' + n + ' ใบ?' : 'ไม่อนุมัติลาออก',
    sub: modal.decision === 'yes' ? 'เมื่ออนุมัติ สถานะสมาชิกจะเป็นลาออกและยกเลิกในหน้านี้ไม่ได้ (ยกเลิกได้ที่เมนู ยกเลิกการลาออก ก่อนปิดบัญชี)' : '',
    okLabel: modal.decision === 'yes' ? 'ยืนยันอนุมัติ ' + modal.items.length + ' ใบ' : '',
    extra: clr => <div style={{
      marginTop: 14
    }}><label className="lt-modal-label">อายัด ATM <span className="cfg-required">*</span></label><PmbChoice name="appr-atm" value={holdAtm} options={PMB_ATM_OPTS} onChange={v => {
        setHoldAtm(v);
        clr();
      }} /><div className="pmb-help">ใช้กับทุกใบที่อนุมัติในครั้งนี้ · เทียบกับค่า “ใบระบุ” ในแต่ละแถว ระบบไม่นำค่าจากใบมาใส่ให้</div></div>,
    validate: () => modal.decision === 'yes' && !holdAtm ? PMB_ATM_MSG : '',
    cols: [{
      k: 'doc',
      l: 'ใบคำร้อง',
      mono: true
    }, {
      k: 'reg',
      l: 'ทะเบียน',
      mono: true
    }, {
      k: 'name',
      l: 'ชื่อ-สกุล'
    }, {
      k: 'atm',
      l: 'อายัด ATM',
      f: r => 'ใบระบุ: ' + r.atm
    }, {
      k: 'shares',
      l: 'ทุนเรือนหุ้น',
      mono: true,
      f: r => pcxMoney(r.shares)
    }],
    onClose: () => {
      setModal(null);
      setHoldAtm('');
    },
    onConfirm: (items, reason) => apply(items, modal.decision, reason)
  }));
}

// ════════════════════════════════════════════════════════════════════
//  ② อนุมัติเปลี่ยนแปลงค่าหุ้น
// ════════════════════════════════════════════════════════════════════
function ShareChangeApprovePage({
  onToast
}) {
  const {
    useState
  } = React;
  const audit = pcxAudit();
  const [rows, setRows] = useState(() => PMB_SHARE_REQ_ROWS.map(r => ({
    ...r,
    decision: r.decision || 'wait',
    reason: ''
  })));
  const [tab, setTab] = useState('wait');
  const [q, setQ] = useState('');
  const [sel, setSel] = useState(() => new Set());
  const [modal, setModal] = useState(null);
  const [hist, setHist] = useState(null);
  const cnt = {
    wait: rows.filter(r => r.decision === 'wait').length,
    yes: rows.filter(r => r.decision === 'yes').length,
    no: rows.filter(r => r.decision === 'no').length
  };
  const shown = rows.filter(r => r.decision === tab && (!q.trim() || [r.doc, r.reg, r.name].some(v => String(v).toLowerCase().includes(q.trim().toLowerCase()))));
  const waitRows = shown.filter(r => r.decision === 'wait');
  const selItems = shown.filter(r => sel.has(r.doc));
  const toggle = doc => setSel(s => {
    const n = new Set(s);
    n.has(doc) ? n.delete(doc) : n.add(doc);
    return n;
  });
  const apply = (items, decision, reason) => {
    const ids = new Set(items.map(i => i.doc));
    setRows(rs => rs.map(r => ids.has(r.doc) ? {
      ...r,
      decision,
      reason: reason || ''
    } : r));
    setSel(new Set());
    setModal(null);
    items.forEach(r => pmbLog('sharereq:' + r.doc, {
      action: decision === 'yes' ? 'อนุมัติ' : 'ไม่อนุมัติ',
      summary: decision === 'yes' ? 'อนุมัติใบเปลี่ยนแปลงค่าหุ้น' : 'ไม่อนุมัติ · ' + reason,
      before: 'รออนุมัติ',
      after: decision === 'yes' ? 'อนุมัติ' : 'ไม่อนุมัติ'
    }));
    audit && audit.log && audit.log({
      action: decision === 'yes' ? 'approve' : 'reject',
      module: 'ประมวลผลและจัดเก็บ — อนุมัติเปลี่ยนแปลงค่าหุ้น',
      target: items.length > 1 ? items.length + ' รายการ' : items[0].doc + ' · ' + items[0].name,
      summary: (decision === 'yes' ? 'อนุมัติ' : 'ไม่อนุมัติ') + 'คำขอเปลี่ยนแปลงค่าหุ้น ' + items.length + ' รายการ' + (reason ? ' · ' + reason : ''),
      changes: items.slice(0, 12).map(r => ({
        field: r.doc + ' · ' + r.name,
        before: r.os + ' ' + pcxMoney(r.op) + ' บาท/เดือน',
        after: r.ns + ' ' + pcxMoney(r.np) + ' บาท/เดือน'
      }))
    });
    onToast && onToast((decision === 'yes' ? 'อนุมัติ ' : 'ไม่อนุมัติ ') + items.length + ' รายการเรียบร้อยแล้ว');
  };
  return /*#__PURE__*/React.createElement("div", {
    "data-screen-label": "อนุมัติเปลี่ยนแปลงค่าหุ้น"
  }, /*#__PURE__*/React.createElement(PcxHead, {
    icon: "check",
    title: "อนุมัติเปลี่ยนแปลงค่าหุ้น",
    subtitle: "ประมวลผลและจัดเก็บ \xB7 สมาชิก \u2014 พิจารณาคำขอเปลี่ยนแปลงค่าหุ้นรายเดือนของสมาชิก",
    actions: /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("button", {
      className: "btn primary sm",
      disabled: !waitRows.length,
      onClick: () => setModal({
        items: waitRows,
        decision: 'yes'
      })
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "check",
      size: 13
    }), " อนุมัติทั้งหมด (", waitRows.length, ")"), <PmbPrintBtn />)
  }), /*#__PURE__*/React.createElement(PcxSec, {
    title: "รายการคำขอเปลี่ยนแปลงค่าหุ้น"
  }, /*#__PURE__*/React.createElement("div", {
    className: "lrq-inbox-toolbar",
    style: {
      marginTop: 10,
      marginBottom: 10
    }
  }, /*#__PURE__*/React.createElement("div", {
    className: "lrq-inbox-tabs"
  }, [{
    id: 'wait',
    label: 'รอ'
  }, {
    id: 'yes',
    label: 'อนุมัติ'
  }, {
    id: 'no',
    label: 'ไม่อนุมัติ'
  }].map(t => /*#__PURE__*/React.createElement("button", {
    key: t.id,
    className: 'lrq-itab' + (tab === t.id ? ' active' : ''),
    onClick: () => {
      setTab(t.id);
      setSel(new Set());
    }
  }, t.label, /*#__PURE__*/React.createElement("span", {
    className: "lrq-itab-c"
  }, cnt[t.id])))), /*#__PURE__*/React.createElement("span", {
    className: "spacer"
  }), /*#__PURE__*/React.createElement("div", {
    className: "search lrq-inbox-search",
    style: {
      width: 280
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "search",
    size: 14
  }), /*#__PURE__*/React.createElement("input", {
    value: q,
    onChange: e => setQ(e.target.value),
    placeholder: "เลขที่คำขอ / ทะเบียน / ชื่อ-ชื่อสกุล\u2026"
  }))), selItems.length > 0 && /*#__PURE__*/React.createElement("div", {
    className: "wa-selbar"
  }, /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("b", null, selItems.length), " รายการที่เลือก"), /*#__PURE__*/React.createElement("span", {
    className: "spacer"
  }), /*#__PURE__*/React.createElement("button", {
    className: "btn primary sm",
    onClick: () => setModal({
      items: selItems,
      decision: 'yes'
    })
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "check",
    size: 12
  }), " อนุมัติที่เลือก"), /*#__PURE__*/React.createElement("button", {
    className: "btn danger sm",
    onClick: () => setModal({
      items: selItems,
      decision: 'no'
    })
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "close",
    size: 12
  }), " ไม่อนุมัติที่เลือก"), /*#__PURE__*/React.createElement("button", {
    className: "btn text sm",
    onClick: () => setSel(new Set())
  }, "ยกเลิกการเลือก")), /*#__PURE__*/React.createElement("div", {
    className: "table-wrap",
    style: {
      marginTop: 10
    }
  }, /*#__PURE__*/React.createElement("div", {
    className: "table-scroll"
  }, /*#__PURE__*/React.createElement("table", {
    className: "tbl",
    style: {
      minWidth: 1150,
      fontSize: 12
    }
  }, /*#__PURE__*/React.createElement("thead", null, /*#__PURE__*/React.createElement("tr", null, /*#__PURE__*/React.createElement("th", {
    rowSpan: 2,
    style: {
      width: 38
    }
  }, /*#__PURE__*/React.createElement("input", {
    type: "checkbox",
    disabled: !waitRows.length,
    checked: waitRows.length > 0 && waitRows.every(r => sel.has(r.doc)),
    onChange: e => setSel(e.target.checked ? new Set(waitRows.map(r => r.doc)) : new Set())
  })), /*#__PURE__*/React.createElement("th", {
    rowSpan: 2
  }, "เลขที่คำขอ"), /*#__PURE__*/React.createElement("th", {
    rowSpan: 2
  }, "ทะเบียน"), /*#__PURE__*/React.createElement("th", {
    rowSpan: 2
  }, "ชื่อ-ชื่อสกุล"), /*#__PURE__*/React.createElement("th", {
    rowSpan: 2
  }, "สังกัด"), /*#__PURE__*/React.createElement("th", {
    rowSpan: 2
  }, "วันที่ขอ"), /*#__PURE__*/React.createElement("th", {
    colSpan: 2,
    style: {
      textAlign: 'center'
    }
  }, "ก่อนเปลี่ยนแปลง"), /*#__PURE__*/React.createElement("th", {
    colSpan: 2,
    style: {
      textAlign: 'center'
    }
  }, "หลังเปลี่ยนแปลง"), /*#__PURE__*/React.createElement("th", {
    rowSpan: 2
  }, "สถานะ"), /*#__PURE__*/React.createElement("th", {
    rowSpan: 2,
    style: {
      width: 270
    }
  }, "ทำรายการ")), /*#__PURE__*/React.createElement("tr", null, /*#__PURE__*/React.createElement("th", null, "สถานะการส่ง"), /*#__PURE__*/React.createElement("th", {
    style: {
      textAlign: 'right'
    }
  }, "หุ้น/เดือน"), /*#__PURE__*/React.createElement("th", null, "สถานะการส่ง"), /*#__PURE__*/React.createElement("th", {
    style: {
      textAlign: 'right'
    }
  }, "หุ้น/เดือน"))), /*#__PURE__*/React.createElement("tbody", null, shown.map(r => {
    const st = pmbPill(r.decision);
    const wait = r.decision === 'wait';
    const histBtn = <PmbHistBtn onClick={() => setHist(r)} />;
    return /*#__PURE__*/React.createElement("tr", {
      key: r.doc,
      className: sel.has(r.doc) ? 'selected' : ''
    }, /*#__PURE__*/React.createElement("td", null, /*#__PURE__*/React.createElement("input", {
      type: "checkbox",
      disabled: !wait,
      checked: sel.has(r.doc),
      onChange: () => toggle(r.doc)
    })), /*#__PURE__*/React.createElement("td", {
      className: "mono"
    }, r.doc), /*#__PURE__*/React.createElement("td", {
      className: "mono"
    }, r.reg), /*#__PURE__*/React.createElement("td", null, r.name), /*#__PURE__*/React.createElement("td", null, r.unit), /*#__PURE__*/React.createElement("td", {
      className: "mono"
    }, pmbDate(r.reqDate)), /*#__PURE__*/React.createElement("td", null, r.os), /*#__PURE__*/React.createElement("td", {
      className: "mono",
      style: {
        textAlign: 'right'
      }
    }, pcxMoney(r.op)), /*#__PURE__*/React.createElement("td", null, r.ns), /*#__PURE__*/React.createElement("td", {
      className: "mono",
      style: {
        textAlign: 'right'
      }
    }, pcxMoney(r.np)), <td style={{
      whiteSpace: 'nowrap'
    }}><span className={'pill ' + st.pill}>{st.l}</span>{r.instant && <span className="pill info pmb-tag" title={'ผู้บันทึก (' + (r.by || '') + ') เป็นผู้อนุมัติเองตอนบันทึก — ไม่ผ่านคิวของหน้านี้'}>อนุมัติทันที</span>}</td>, /*#__PURE__*/React.createElement("td", null, wait ? /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        gap: 6
      }
    }, /*#__PURE__*/React.createElement("button", {
      className: "btn primary sm",
      onClick: () => setModal({
        items: [r],
        decision: 'yes'
      })
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "check",
      size: 12
    }), " อนุมัติ"), /*#__PURE__*/React.createElement("button", {
      className: "btn danger sm",
      onClick: () => setModal({
        items: [r],
        decision: 'no'
      })
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "close",
      size: 12
    }), " ไม่อนุมัติ"), histBtn) : <div style={{
      display: 'flex',
      gap: 6,
      alignItems: 'center'
    }}><span className="muted" style={{
        fontSize: 12
      }}>{r.instant ? 'ผู้บันทึกอนุมัติเอง · ' + (r.by || '') : r.reason || 'พิจารณาแล้ว'}</span>{histBtn}</div>));
  }), !shown.length && /*#__PURE__*/React.createElement(PmbEmpty, {
    colSpan: 12
  })))))), hist && <PmbHistDrawer title="ประวัติการทำรายการ" sub={'เลขที่คำขอ ' + hist.doc + ' · ' + hist.reg + ' ' + hist.name} rows={pmbHist('sharereq:' + hist.doc)} onClose={() => setHist(null)} />, modal && /*#__PURE__*/React.createElement(PmbDecisionModal, {
    items: modal.items,
    decision: modal.decision,
    title: modal.decision === 'yes' ? 'ยืนยันการอนุมัติเปลี่ยนแปลงค่าหุ้น' : 'ไม่อนุมัติเปลี่ยนแปลงค่าหุ้น',
    cols: [{
      k: 'doc',
      l: 'เลขที่คำขอ',
      mono: true
    }, {
      k: 'name',
      l: 'ชื่อ-ชื่อสกุล'
    }, {
      k: 'op',
      l: 'เดิม',
      mono: true,
      f: r => pcxMoney(r.op)
    }, {
      k: 'np',
      l: 'ใหม่',
      mono: true,
      f: r => pcxMoney(r.np)
    }, {
      k: 'ns',
      l: 'สถานะใหม่'
    }],
    onClose: () => setModal(null),
    onConfirm: (items, reason) => apply(items, modal.decision, reason)
  }));
}

// ════════════════════════════════════════════════════════════════════
//  ③ ปิดบัญชีสมาชิก
// ════════════════════════════════════════════════════════════════════
function MemberCloseAccountPage({
  onToast
}) {
  const {
    useState
  } = React;
  const audit = pcxAudit();
  const [rows, setRows] = useState(() => PMB_CLOSE_ROWS.map(r => ({
    ...r,
    closed: false
  })));
  const [sel, setSel] = useState(() => new Set(PMB_CLOSE_ROWS.filter(r => !r.blocked).map(r => r.reg)));
  const [q, setQ] = useState('');
  const [confirm, setConfirm] = useState(false);
  const [hist, setHist] = useState(null);
  const shown = rows.filter(r => !q.trim() || [r.reg, r.name, r.unit, r.reason].some(v => String(v).toLowerCase().includes(q.trim().toLowerCase())));
  const openRows = shown.filter(r => !r.blocked && !r.closed);
  const selItems = openRows.filter(r => sel.has(r.reg));
  const toggle = reg => setSel(s => {
    const n = new Set(s);
    n.has(reg) ? n.delete(reg) : n.add(reg);
    return n;
  });
  const doClose = () => {
    const ids = new Set(selItems.map(r => r.reg));
    setRows(rs => rs.map(r => ids.has(r.reg) ? {
      ...r,
      closed: true
    } : r));
    setSel(new Set());
    setConfirm(false);
    selItems.forEach(r => pmbLog('close:' + r.reg, {
      action: 'ปิดบัญชีสมาชิก',
      summary: 'ปิดบัญชีสมาชิก ' + r.reg + ' · ' + r.reason,
      before: 'รอปิดบัญชี',
      after: 'ปิดบัญชีแล้ว'
    }));
    audit && audit.log && audit.log({
      action: 'update',
      module: 'ประมวลผลและจัดเก็บ — ปิดบัญชีสมาชิก',
      target: selItems.length + ' คน',
      summary: 'ปิดบัญชีสมาชิก ' + selItems.length + ' คน',
      changes: selItems.slice(0, 12).map(r => ({
        field: r.reg + ' · ' + r.name,
        before: 'ลาออก (ยังไม่ปิดบัญชี)',
        after: 'ปิดบัญชีแล้ว'
      }))
    });
    onToast && onToast('ปิดบัญชีสมาชิก ' + selItems.length + ' คน เรียบร้อยแล้ว');
  };
  return /*#__PURE__*/React.createElement("div", {
    "data-screen-label": "ปิดบัญชีสมาชิก"
  }, /*#__PURE__*/React.createElement(PcxHead, {
    icon: "members",
    title: "ปิดบัญชีสมาชิก",
    subtitle: "ประมวลผลและจัดเก็บ \xB7 สมาชิก \u2014 ปิดบัญชีสมาชิกที่ลาออก/พ้นสภาพ และไม่มีภาระคงเหลือกับสหกรณ์",
    actions: /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("button", {
      className: "btn primary sm",
      disabled: !selItems.length,
      onClick: () => setConfirm(true)
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "check",
      size: 13
    }), " ปิดบัญชีที่เลือก (", selItems.length, ")"), <PmbPrintBtn />)
  }), /*#__PURE__*/React.createElement("div", {
    className: "dn-status-alert warn",
    style: {
      marginBottom: 12
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "info",
    size: 15
  }), /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("b", null, "หมายเหตุ"), " บรรทัดสีขาวเป็นรายชื่อสมาชิกที่สามารถปิดบัญชีได้ \xB7 บรรทัดสีเทายังปิดบัญชีไม่ได้ เนื่องจากมีภาระกับสหกรณ์")), /*#__PURE__*/React.createElement(PcxSec, {
    title: "รายชื่อสมาชิกที่รอปิดบัญชี"
  }, /*#__PURE__*/React.createElement("div", {
    className: "lrq-inbox-toolbar",
    style: {
      marginTop: 10,
      marginBottom: 10
    }
  }, /*#__PURE__*/React.createElement("span", {
    className: "muted",
    style: {
      fontSize: 11.5
    }
  }, "ปิดบัญชีได้ ", rows.filter(r => !r.blocked && !r.closed).length, " คน \xB7 ติดภาระ ", rows.filter(r => r.blocked).length, " คน \xB7 ปิดบัญชีแล้ว ", rows.filter(r => r.closed).length, " คน"), /*#__PURE__*/React.createElement("span", {
    className: "spacer"
  }), /*#__PURE__*/React.createElement("div", {
    className: "search lrq-inbox-search",
    style: {
      width: 300
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "search",
    size: 14
  }), /*#__PURE__*/React.createElement("input", {
    value: q,
    onChange: e => setQ(e.target.value),
    placeholder: "ทะเบียน / ชื่อ-สกุล / สังกัด / สาเหตุ\u2026"
  }))), /*#__PURE__*/React.createElement("div", {
    className: "table-wrap"
  }, /*#__PURE__*/React.createElement("div", {
    className: "table-scroll"
  }, /*#__PURE__*/React.createElement("table", {
    className: "tbl",
    style: {
      minWidth: 1150,
      fontSize: 12
    }
  }, /*#__PURE__*/React.createElement("thead", null, /*#__PURE__*/React.createElement("tr", null, /*#__PURE__*/React.createElement("th", {
    style: {
      width: 38
    }
  }, /*#__PURE__*/React.createElement("input", {
    type: "checkbox",
    disabled: !openRows.length,
    checked: openRows.length > 0 && openRows.every(r => sel.has(r.reg)),
    onChange: e => setSel(e.target.checked ? new Set(openRows.map(r => r.reg)) : new Set())
  })), /*#__PURE__*/React.createElement("th", {
    style: {
      width: 56
    }
  }, "ลำดับ"), /*#__PURE__*/React.createElement("th", null, "ทะเบียน"), /*#__PURE__*/React.createElement("th", null, "ชื่อ - สกุล"), /*#__PURE__*/React.createElement("th", null, "สังกัด"), /*#__PURE__*/React.createElement("th", null, "วันที่ลาออก"), /*#__PURE__*/React.createElement("th", null, "สาเหตุลาออก"), /*#__PURE__*/React.createElement("th", null, "สถานะ"), <th style={{
    width: 96
  }}>ทำรายการ</th>)), /*#__PURE__*/React.createElement("tbody", null, shown.map(r => /*#__PURE__*/React.createElement("tr", {
    key: r.reg,
    className: sel.has(r.reg) ? 'selected' : '',
    style: r.blocked ? {
      background: '#FAFAFA',
      color: 'rgba(0,0,0,.45)'
    } : undefined
  }, /*#__PURE__*/React.createElement("td", null, /*#__PURE__*/React.createElement("input", {
    type: "checkbox",
    disabled: r.blocked || r.closed,
    checked: sel.has(r.reg),
    onChange: () => toggle(r.reg)
  })), /*#__PURE__*/React.createElement("td", {
    className: "mono"
  }, r.seq), /*#__PURE__*/React.createElement("td", {
    className: "mono"
  }, r.reg), /*#__PURE__*/React.createElement("td", null, r.name), /*#__PURE__*/React.createElement("td", null, r.unit), /*#__PURE__*/React.createElement("td", {
    className: "mono"
  }, pmbDate(r.outDate)), /*#__PURE__*/React.createElement("td", null, r.reason), /*#__PURE__*/React.createElement("td", null, r.closed ? /*#__PURE__*/React.createElement("span", {
    className: "pill ok"
  }, "ปิดบัญชีแล้ว") : r.blocked ? /*#__PURE__*/React.createElement("span", {
    className: "pill bad"
  }, "ปิดบัญชีไม่ได้") : /*#__PURE__*/React.createElement("span", {
    className: "pill warn"
  }, "รอปิดบัญชี"), r.blocked && r.hold && /*#__PURE__*/React.createElement("div", {
    className: "pmb-hold",
    style: {
      fontSize: 12,
      marginTop: 2
    }
  }, r.hold)), <td><PmbHistBtn onClick={() => setHist(r)} /></td>)), !shown.length && /*#__PURE__*/React.createElement(PmbEmpty, {
    colSpan: 9
  })))))), hist && <PmbHistDrawer title="ประวัติการทำรายการ" sub={'ทะเบียน ' + hist.reg + ' · ' + hist.name} rows={pmbHist('close:' + hist.reg)} onClose={() => setHist(null)} />, confirm && /*#__PURE__*/React.createElement(PmbDecisionModal, {
    items: selItems,
    decision: "yes",
    title: "ยืนยันการปิดบัญชีสมาชิก",
    cols: [{
      k: 'reg',
      l: 'ทะเบียน',
      mono: true
    }, {
      k: 'name',
      l: 'ชื่อ - สกุล'
    }, {
      k: 'outDate',
      l: 'วันที่ลาออก',
      mono: true,
      f: r => pmbDate(r.outDate)
    }, {
      k: 'reason',
      l: 'สาเหตุลาออก'
    }],
    onClose: () => setConfirm(false),
    onConfirm: doClose
  }));
}

// ════════════════════════════════════════════════════════════════════
//  ④ ใบลาออก
// ════════════════════════════════════════════════════════════════════
// สาเหตุลาออก: อ่านจากเมนูค่าคงที่ "สาเหตุการลาออก" เฉพาะรายการที่เปิดใช้งาน (ไม่มีค่าตั้งต้น)
const pmbResignReasons = () => {
  let l = null;
  try {
    l = JSON.parse(localStorage.getItem('const_resign_reason_v2') || 'null');
  } catch (e) {}
  if (!Array.isArray(l) || !l.length) l = window.PC_RESIGN_REASON_SEED || PMB_RESIGN_REASONS.map((n, i) => ({
    code: String(i + 1).padStart(2, '0'),
    name: n
  }));
  return l.filter(r => r && r.enabled !== false).map(r => r.name);
};
const PMB_RESIGN_SIMS = [['ok', 'ข้อมูลปกติ'], ['debtfail', 'อ่านหนี้จากระบบสินเชื่อไม่ได้'], ['dup', 'สมาชิกมีใบลาออกอยู่แล้ว'], ['status', 'สมาชิกสถานะไม่ปกติ']];
function MemberResignFormPage({
  onToast
}) {
  const {
    useState
  } = React;
  const audit = pcxAudit();
  const today = pcxToday();
  const [role, setRole] = usePmbRole();
  const [sim, setSim] = useState('ok');
  const [member, setMember] = useState(null);
  const [outDate, setOutDate] = useState(today);
  const [reason, setReason] = useState('');
  const [note, setNote] = useState('');
  const [instant, setInstant] = useState(false);
  const [holdAtm, setHoldAtm] = useState('');
  const [payout, setPayout] = useState(''); // ทางเลือกรับค่าหุ้นของผู้ลาออก — ไม่มีค่าเริ่มต้น (ผู้ใช้ 20 ธ.ค. 2569)
  const [savedNo, setSavedNo] = useState('');
  const [error, setError] = useState('');
  const [ask, setAsk] = useState(false);
  const [hist, setHist] = useState(false);
  const [, bump] = useState(0);
  const canApprove = pmbCanApprove(role);
  const reasons = pmbResignReasons();
  const shares = member ? Number(member.shares) || 0 : 0;
  const debtFail = !!member && sim === 'debtfail';
  const debts = member && member.debts && !debtFail ? member.debts : [];
  const prin = d => Number(d.outstanding) || Number(d.principalRemaining) || Number(d.principalDue) || 0;
  const accr = d => (Number(d.interestDue) || 0) + (Number(d.interestOver) || 0);
  // หนี้รวม = เงินต้นคงเหลือ + ดอกเบี้ยค้างชำระ ของทุกสัญญา
  const debtTotal = debts.reduce((s, d) => s + prin(d) + accr(d), 0);
  const net = shares - debtTotal;
  const dirty = !savedNo && (!!holdAtm || !!payout || !!reason || !!note.trim() || instant || outDate !== today);
  const [unsavedEl, guard] = usePmbUnsaved(dirty);
  const reset = () => {
    setOutDate(today);
    setReason('');
    setNote('');
    setInstant(false);
    setHoldAtm('');
    setPayout('');
    setSavedNo('');
    setError('');
  };
  const clear = () => {
    setMember(null);
    reset();
  };
  const pick = m => guard(() => {
    setMember(m);
    reset();
  });
  const check = () => {
    if (!member) return 'กรุณาเลือกทะเบียนสมาชิกก่อนบันทึก';
    if (!outDate) return 'กรุณาระบุวันที่ลาออก';
    if (!reason) return 'กรุณาเลือกสาเหตุลาออก';
    if (!holdAtm) return PMB_ATM_MSG;
    if (!payout) return 'กรุณาเลือกการรับค่าหุ้นของผู้ลาออก (รับทันที หรือ รอรับหลังสิ้นปีบัญชี)';
    if (pmbBytes(note) > PMB_NOTE_MAX) return PMB_NOTE_MSG;
    if (debtFail) return 'อ่านข้อมูลหนี้จากระบบสินเชื่อไม่ได้ ยังบันทึกใบลาออกไม่ได้ กรุณาลองใหม่หรือแจ้งผู้ดูแลระบบ';
    // ตรวจตอนกดบันทึก: บันทึกได้เฉพาะสมาชิกสถานะปกติ ที่ไม่มีใบลาออก/เหตุพ้นสภาพค้างอยู่
    if (sim === 'dup' || (window.PMB_HIST['member:' + member.code] || []).some(e => e.kind === 'resign')) return 'บันทึกใบลาออกของสมาชิก ' + member.code + ' ไม่ได้ — สมาชิกมีใบลาออกหรือเหตุพ้นสภาพที่ยังไม่สิ้นสุดอยู่แล้ว';
    if (sim === 'status') return 'บันทึกใบลาออกของสมาชิก ' + member.code + ' ไม่ได้ — สถานะสมาชิกไม่ใช่ปกติ';
    return '';
  };
  const trySave = () => {
    const e = check();
    setError(e);
    if (!e) setAsk(true);
  };
  const doSave = () => {
    setAsk(false);
    const no = pmbNo('69');
    const doInstant = canApprove && instant;
    setSavedNo(no);
    pmbLog('member:' + member.code, {
      kind: 'resign',
      action: 'บันทึกใบลาออก',
      summary: 'ใบลาออก ' + no + ' · วันที่ลาออก ' + pmbWhen(outDate) + ' · ' + reason + ' · อายัด ATM: ' + holdAtm + ' · ' + PMB_PAYOUT_LABEL[payout] + (doInstant ? ' · อนุมัติทันที' : ''),
      before: 'ปกติ',
      after: doInstant ? 'ลาออก' : 'รออนุมัติ (ห้ามกู้/ห้ามค้ำ)'
    });
    bump(x => x + 1);
    audit && audit.log && audit.log({
      action: 'create',
      module: 'ประมวลผลและจัดเก็บ — ใบลาออก',
      target: member.code + ' · ' + member.name,
      summary: no + ' · ลาออก ' + pmbDate(outDate) + ' · ' + reason + (doInstant ? ' · อนุมัติทันที' : ''),
      changes: [{
        field: 'วันที่ลาออก',
        before: '—',
        after: pmbDate(outDate)
      }, {
        field: 'สาเหตุลาออก',
        before: '—',
        after: reason
      }, {
        field: 'อายัด ATM',
        before: '—',
        after: holdAtm
      }, {
        field: 'การรับค่าหุ้น',
        before: '—',
        after: PMB_PAYOUT_LABEL[payout]
      }]
    });
    window.pcShowSaved && window.pcShowSaved('บันทึกใบลาออกเลขที่ ' + no + (doInstant ? ' · อนุมัติทันที' : ' · รออนุมัติ'));
  };
  const head = <PcxHead icon="edit" title="ใบลาออก" subtitle={'ประมวลผลและจัดเก็บ · สมาชิก — บันทึกใบคำร้องลาออกจากการเป็นสมาชิก'} actions={<React.Fragment>
        <PmbRoleSim role={role} setRole={setRole} only={['approver', 'staff', 'noview']} />
        {role !== 'noview' && <React.Fragment>
          <button className="btn sm" disabled={!member} onClick={() => setHist(true)}><Icon name="history" size={13} /> ประวัติการทำรายการ</button>
          <PmbPrintBtn />
          <button className="btn sm" onClick={clear}><Icon name="refresh" size={13} /> ล้างข้อมูล</button>
          <button className="btn primary sm" onClick={trySave}><Icon name="check" size={13} /> บันทึก</button>
        </React.Fragment>}
      </React.Fragment>} />;
  if (role === 'noview') return <div data-screen-label="ใบลาออก">{head}<PmbNoPerm /></div>;
  return <div data-screen-label="ใบลาออก">
      {head}
      {error && <div className="sr-error" role="alert" style={{
      marginBottom: 12
    }}><Icon name="info" size={14} /> {error}</div>}
      {savedNo && <div className="dn-status-alert" style={{
      marginBottom: 12
    }}><Icon name="check" size={15} /><span>บันทึกใบลาออกเลขที่ <b className="mono">{savedNo}</b> แล้ว {canApprove && instant ? '· อนุมัติทันที สถานะสมาชิกเป็นลาออก' : '· รออนุมัติ'}</span></div>}
      <PcxSec title="ข้อมูลใบลาออก" actions={<label className="pmb-sim" data-pc-keep="1" title="จำลองกรณีข้อมูล ใช้ดูแบบหน้าจอเท่านั้น">จำลองข้อมูล (ต้นแบบ)<select value={sim} onChange={e => {
          setSim(e.target.value);
          setError('');
        }}>{PMB_RESIGN_SIMS.map(s => <option key={s[0]} value={s[0]}>{s[1]}</option>)}</select></label>}>
        <div className="icr-strip">
          <PcxFld label="เลขที่เอกสาร" w={150}><PcxRO value={savedNo} mono placeholder="(ระบบออกเลขเมื่อบันทึก)" /></PcxFld>
          <PcxFld label="วันที่ทำรายการ" w={130}><PcxRO value={pmbDate(today)} mono /></PcxFld>
          <PcxFld label="ผู้ทำรายการ" w={140}><PcxRO value={PMB_USER()} /></PcxFld>
          <PcxFld label="ทะเบียน" w={220} required><MemberSearchField member={member} source={window.DN_MEMBERS} onPick={pick} title="ค้นหาสมาชิก — ใบลาออก" /></PcxFld>
          <PcxFld label="ชื่อ-ชื่อสกุล" grow w={170}><PcxRO value={member ? member.name : ''} placeholder="(เลือกสมาชิก)" /></PcxFld>
          <PcxFld label="สังกัด" grow w={170}><PcxRO value={member ? member.dept || '—' : ''} /></PcxFld>
        </div>
        <div className="icr-strip" style={{
        marginTop: 14
      }}>
          <PcxFld label="วันที่ลาออก" w={165} required><input className="cfg-input" type="date" value={outDate} onChange={e => {
            setOutDate(e.target.value);
            setError('');
          }} /></PcxFld>
          <PcxFld label="สาเหตุลาออก" w={260} required><select className="cfg-input" value={reason} onChange={e => {
            setReason(e.target.value);
            setError('');
          }}>
              <option value="">เลือกสาเหตุ</option>
              {reasons.map(r => <option key={r} value={r}>{r}</option>)}
            </select></PcxFld>
          <PcxFld label="อายัด ATM" w={190} required><PmbChoice name="rs-atm" value={holdAtm} options={PMB_ATM_OPTS} onChange={v => {
            setHoldAtm(v);
            setError('');
          }} /></PcxFld>
        </div>
        <div className="pmb-help">รายการสาเหตุมาจากเมนูค่าคงที่ “สาเหตุการลาออก” (เฉพาะที่เปิดใช้งาน) · อายัด ATM: ระบบจดค่าที่เลือกไว้เท่านั้น ไม่สั่งอายัดบัตรเอง</div>
        <div className="pmb-payout" style={{
        marginTop: 14
      }}>
          <label className="lt-modal-label">การรับค่าหุ้นของผู้ลาออก <span style={{
            color: '#cf1322'
          }}>*</span></label>
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
            gap: 8
          }}>
            {PMB_PAYOUT_OPTS.map(o => <label key={o.v} style={{
              display: 'flex',
              gap: 8,
              alignItems: 'flex-start',
              padding: '10px 12px',
              border: '1px solid ' + (payout === o.v ? '#237450' : '#d9d9d9'),
              background: payout === o.v ? '#eafef2' : '#fff',
              borderRadius: 4,
              cursor: 'pointer'
            }}><input type="radio" name="rs-payout" checked={payout === o.v} onChange={() => {
                setPayout(o.v);
                setError('');
              }} style={{
                marginTop: 3
              }} /><span><b style={{
                  fontWeight: 600
                }}>{o.l}</b><span className="pmb-help" style={{
                  display: 'block',
                  marginTop: 2
                }}>{o.d}</span></span></label>)}
          </div>
          <div className="pmb-help">ผู้ลาออกเลือกเอง ไม่มีค่าเริ่มต้น · ต้องเลือกก่อนบันทึก (ข้อเสนอทีม — กันสมาชิกเสียปันผลโดยไม่รู้ตัว) · คำเลือกนี้มีผลเหนือค่าตั้ง “ปันผล/เฉลี่ยคืนของอดีตสมาชิก” สำหรับผู้ลาออกคนนี้ · เป็นคนละเรื่องกับ “อนุมัติทันที”</div>
        </div>
        {canApprove && <div className="pmb-instant">
            <label className="lrq-check"><input type="checkbox" checked={instant} onChange={e => setInstant(e.target.checked)} /> อนุมัติทันที</label>
            <span className="pmb-warn-txt"><Icon name="info" size={13} /> ติ๊กช่องนี้ ใบจะมีผลอนุมัติทันทีเมื่อกดบันทึก สถานะสมาชิกจะเป็นลาออก โดยไม่ต้องรอผู้อนุมัติอีกคน</span>
          </div>}
        <div style={{
        marginTop: 14
      }}>
          <label className="lt-modal-label">หมายเหตุ</label>
          <textarea className="cfg-input" rows={3} value={note} onChange={e => {
          setNote(e.target.value);
          setError('');
        }} placeholder="รายละเอียดเพิ่มเติมของคำร้องลาออก" />
          <div className="pmb-help">ไม่เกิน 400 ตัวอักษรไทย หรือ 1,200 ตัวอักษรอังกฤษ/ตัวเลข</div>
        </div>
      </PcxSec>
      <PcxSec title="ภาระคงเหลือกับสหกรณ์" style={{
      marginTop: 12
    }}>
        {debtFail ? <div className="sr-error" role="alert" style={{
        marginTop: 10
      }}><Icon name="info" size={14} /> อ่านข้อมูลหนี้จากระบบสินเชื่อไม่ได้ ยังบันทึกใบลาออกไม่ได้ กรุณาลองใหม่หรือแจ้งผู้ดูแลระบบ</div> : <React.Fragment>
            <PmbTotals items={[{
          label: 'ทุนเรือนหุ้น',
          value: pcxMoney(shares)
        }, {
          label: 'หนี้รวม (เงินต้น + ดอกเบี้ยค้าง)',
          value: pcxMoney(debtTotal),
          danger: debtTotal > 0,
          w: 210
        }, {
          label: 'คงเหลือสุทธิ',
          value: pcxMoney(net),
          w: 180
        }, {
          label: 'จำนวนสัญญาคงเหลือ',
          value: debts.length + ' สัญญา',
          w: 150
        }]} />
            <div className="pmb-help">ยอดนี้เป็นยอด ณ วันที่ยื่นใบลาออก ยอดที่คืนจริงจะคำนวณใหม่ ณ วันคืนค่าหุ้น</div>
          </React.Fragment>}
        <div className="table-wrap" style={{
        marginTop: 12
      }}><div className="table-scroll"><table className="tbl">
              <thead><tr><th>เลขที่สัญญา</th><th>ประเภทเงินกู้</th><th style={{
                textAlign: 'right'
              }}>เงินต้นคงเหลือ</th><th style={{
                textAlign: 'right'
              }}>ดอกเบี้ยค้าง</th><th style={{
                textAlign: 'right'
              }}>รวม</th><th>สถานะ</th></tr></thead>
              <tbody>
                {debts.map(d => <tr key={d.contractNo}>
                    <td className="mono">{d.contractNo}</td><td>{d.type || d.loanType || '—'}</td>
                    <td className="mono" style={{
                  textAlign: 'right'
                }}>{pcxMoney(prin(d))}</td>
                    <td className="mono" style={{
                  textAlign: 'right'
                }}>{pcxMoney(accr(d))}</td>
                    <td className="mono" style={{
                  textAlign: 'right'
                }}>{pcxMoney(prin(d) + accr(d))}</td>
                    <td>{d.status || 'ปกติ'}</td>
                  </tr>)}
                {!debts.length && <PmbEmpty colSpan={6} label={debtFail ? 'อ่านข้อมูลหนี้ไม่ได้' : member ? 'ไม่มีสัญญาคงเหลือ' : 'เลือกสมาชิกเพื่อแสดงภาระคงเหลือ'} />}
              </tbody>
            </table></div></div>
      </PcxSec>
      {ask && <PmbAsk title="ยืนยันบันทึกใบลาออก" okLabel="ยืนยัน" cancelLabel="กลับไปแก้ไข" onOk={doSave} onCancel={() => setAsk(false)} detail={'ยืนยันบันทึกใบลาออกของสมาชิก ' + member.code + ' วันที่ลาออก ' + pmbWhen(outDate) + ' เมื่อบันทึก ระบบจะจดว่าสมาชิกห้ามกู้และห้ามค้ำทันที และคงไว้ถ้าใบได้รับอนุมัติ จะปลดเมื่อใบไม่อนุมัติหรือถูกยกเลิก'} />}
      {hist && member && <PmbHistDrawer title="ประวัติการทำรายการ" sub={'ทะเบียน ' + member.code + ' · ' + member.name} rows={pmbHist('member:' + member.code)} onClose={() => setHist(false)} />}
      {unsavedEl}
    </div>;
}

// ════════════════════════════════════════════════════════════════════
//  ⑤ ใบย้ายสังกัด
// ════════════════════════════════════════════════════════════════════
function AffilTransferFormPage({
  onToast
}) {
  const {
    useState
  } = React;
  const audit = pcxAudit();
  const today = pcxToday();
  const [member, setMember] = useState(null);
  const [fromUnit, setFromUnit] = useState('');
  const [toUnit, setToUnit] = useState('');
  const [effDate, setEffDate] = useState(today);
  const [note, setNote] = useState('');
  const [instant, setInstant] = useState(false);
  const [savedNo, setSavedNo] = useState('');
  const [error, setError] = useState('');
  const [rows, setRows] = useState(() => PMB_TRANSFER_ROWS.map(r => ({
    ...r,
    decision: 'wait'
  })));
  const [role, setRole] = usePmbRole();
  const canApprove = pmbCanApprove(role);
  const [askAppr, setAskAppr] = useState(null);
  const [hist, setHist] = useState(null);
  const dirty = !savedNo && (!!toUnit || !!note.trim() || instant || effDate !== today);
  const [unsavedEl, guard] = usePmbUnsaved(dirty);
  const pick = m => guard(() => {
    setMember(m);
    setToUnit('');
    setEffDate(today);
    setNote('');
    setInstant(false);
    setSavedNo('');
    setError('');
    setFromUnit(m && m.dept ? m.dept : '');
  });
  const clear = () => {
    setMember(null);
    setFromUnit('');
    setToUnit('');
    setEffDate(today);
    setNote('');
    setInstant(false);
    setSavedNo('');
    setError('');
  };
  const doSave = () => {
    if (!member) {
      setError('กรุณาเลือกทะเบียนสมาชิกก่อนบันทึก');
      return;
    }
    if (!toUnit) {
      setError('กรุณาระบุสังกัดใหม่');
      return;
    }
    if (toUnit === fromUnit) {
      setError('สังกัดใหม่ต้องไม่ซ้ำกับสังกัดเดิม');
      return;
    }
    if (pmbBytes(note) > PMB_NOTE_MAX) {
      setError(PMB_NOTE_MSG);
      return;
    }
    setError('');
    const no = pmbNo('69');
    const doInstant = canApprove && instant;
    setSavedNo(no);
    pmbLog('transfer:' + no, {
      action: doInstant ? 'บันทึกใบ · อนุมัติทันที' : 'บันทึกใบย้ายสังกัด',
      summary: (fromUnit || '—') + ' → ' + toUnit + ' มีผล ' + pmbWhen(effDate),
      before: '—',
      after: doInstant ? 'อนุมัติ' : 'รออนุมัติ'
    });
    setRows(rs => [{
      doc: no,
      reg: member.code,
      name: member.name,
      from: fromUnit || '—',
      to: toUnit,
      reqDate: effDate,
      decision: doInstant ? 'yes' : 'wait'
    }, ...rs]);
    audit && audit.log && audit.log({
      action: 'create',
      module: 'ประมวลผลและจัดเก็บ — ใบย้ายสังกัด',
      target: member.code + ' · ' + member.name,
      summary: no + ' · ย้ายสังกัด ' + (fromUnit || '—') + ' → ' + toUnit + ' มีผล ' + pmbDate(effDate),
      changes: [{
        field: 'สังกัด',
        before: fromUnit || '—',
        after: toUnit
      }]
    });
    onToast && onToast('บันทึกใบย้ายสังกัดเลขที่ ' + no + ' เรียบร้อยแล้ว');
  };
  const decide = (doc, decision) => {
    setRows(rs => rs.map(r => r.doc === doc ? {
      ...r,
      decision
    } : r));
    setAskAppr(null);
    pmbLog('transfer:' + doc, {
      action: decision === 'yes' ? 'อนุมัติ' : 'ไม่อนุมัติ',
      summary: decision === 'yes' ? 'อนุมัติคำขอย้ายสังกัด' : 'ไม่อนุมัติคำขอย้ายสังกัด',
      before: 'รออนุมัติ',
      after: decision === 'yes' ? 'อนุมัติ' : 'ไม่อนุมัติ'
    });
    onToast && onToast(decision === 'yes' ? 'อนุมัติย้ายสังกัดเรียบร้อยแล้ว' : 'บันทึกผลไม่อนุมัติแล้ว');
  };
  return /*#__PURE__*/React.createElement("div", {
    "data-screen-label": "ใบย้ายสังกัด"
  }, /*#__PURE__*/React.createElement(PcxHead, {
    icon: "members",
    title: "ใบย้ายสังกัด",
    subtitle: "ประมวลผลและจัดเก็บ \xB7 สมาชิก \u2014 บันทึกคำขอย้ายสังกัด/หน่วยงานของสมาชิก",
    actions: <React.Fragment><PmbRoleSim role={role} setRole={setRole} only={['approver', 'staff']} /><PmbPrintBtn /><button className="btn sm" onClick={clear}><Icon name="refresh" size={13} /> ล้างข้อมูล</button><button className="btn primary sm" onClick={doSave}><Icon name="check" size={13} /> บันทึก</button></React.Fragment>
  }), error && /*#__PURE__*/React.createElement("div", {
    className: "sr-error",
    style: {
      marginBottom: 12
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "info",
    size: 14
  }), " ", error), /*#__PURE__*/React.createElement(PcxSec, {
    title: "ข้อมูลใบย้ายสังกัด"
  }, /*#__PURE__*/React.createElement("div", {
    className: "icr-strip"
  }, /*#__PURE__*/React.createElement(PcxFld, {
    label: "เลขที่คำขอ",
    w: 160
  }, /*#__PURE__*/React.createElement(PcxRO, {
    value: savedNo,
    mono: true,
    placeholder: "(ระบบออกเลขเมื่อบันทึก)"
  })), /*#__PURE__*/React.createElement(PcxFld, {
    label: "วันที่ทำรายการ",
    w: 140
  }, /*#__PURE__*/React.createElement(PcxRO, {
    value: pmbDate(today),
    mono: true
  })), /*#__PURE__*/React.createElement(PcxFld, {
    label: "ผู้ทำรายการ",
    w: 150
  }, /*#__PURE__*/React.createElement(PcxRO, {
    value: PMB_USER()
  })), /*#__PURE__*/React.createElement(PcxFld, {
    label: "ทะเบียน",
    w: 260,
    required: true
  }, /*#__PURE__*/React.createElement(MemberSearchField, {
    member: member,
    source: window.DN_MEMBERS,
    onPick: pick,
    title: "ค้นหาสมาชิก \u2014 ใบย้ายสังกัด"
  })), /*#__PURE__*/React.createElement(PcxFld, {
    label: "ชื่อ-สกุล",
    grow: true,
    w: 200
  }, /*#__PURE__*/React.createElement(PcxRO, {
    value: member ? member.name : '',
    placeholder: "(เลือกสมาชิก)"
  }))), /*#__PURE__*/React.createElement("div", {
    className: "icr-strip",
    style: {
      marginTop: 10
    }
  }, /*#__PURE__*/React.createElement(PcxFld, {
    label: "สังกัดเดิม",
    w: 280
  }, /*#__PURE__*/React.createElement(PcxRO, {
    value: fromUnit,
    placeholder: "(ตามทะเบียนสมาชิก)"
  })), /*#__PURE__*/React.createElement(PcxFld, {
    label: "สังกัดใหม่",
    w: 280,
    required: true
  }, /*#__PURE__*/React.createElement("select", {
    className: "cfg-input",
    value: toUnit,
    onChange: e => {
      setToUnit(e.target.value);
      setError('');
    }
  }, /*#__PURE__*/React.createElement("option", {
    value: ""
  }, "\u2014 เลือกสังกัดใหม่ \u2014"), PMB_UNITS.map(u => /*#__PURE__*/React.createElement("option", {
    key: u,
    value: u
  }, u)))), /*#__PURE__*/React.createElement(PcxFld, {
    label: "วันที่มีผล",
    w: 165,
    required: true
  }, /*#__PURE__*/React.createElement("input", {
    className: "cfg-input",
    type: "date",
    value: effDate,
    onChange: e => setEffDate(e.target.value)
  }))), canApprove && <div className="pmb-instant"><label className="lrq-check"><input type="checkbox" checked={instant} onChange={e => setInstant(e.target.checked)} /> อนุมัติทันที</label><span className="pmb-warn-txt"><Icon name="info" size={13} /> ติ๊กช่องนี้ ใบจะมีผลอนุมัติทันทีเมื่อกดบันทึก โดยไม่ต้องรอผู้อนุมัติอีกคน</span></div>, /*#__PURE__*/React.createElement("div", {
    style: {
      marginTop: 12
    }
  }, /*#__PURE__*/React.createElement("label", {
    className: "lt-modal-label"
  }, "หมายเหตุ"), /*#__PURE__*/React.createElement("textarea", {
    className: "cfg-input",
    rows: 3,
    value: note,
    onChange: e => setNote(e.target.value),
    placeholder: "เช่น คำสั่งย้ายเลขที่ / หน่วยงานต้นสังกัดใหม่"
  }))), /*#__PURE__*/React.createElement(PcxSec, {
    title: "คำขอย้ายสังกัดล่าสุด",
    style: {
      marginTop: 12
    }
  }, /*#__PURE__*/React.createElement("div", {
    className: "table-wrap",
    style: {
      marginTop: 10
    }
  }, /*#__PURE__*/React.createElement("div", {
    className: "table-scroll"
  }, /*#__PURE__*/React.createElement("table", {
    className: "tbl",
    style: {
      minWidth: 1100,
      fontSize: 12
    }
  }, /*#__PURE__*/React.createElement("thead", null, /*#__PURE__*/React.createElement("tr", null, /*#__PURE__*/React.createElement("th", null, "เลขที่คำขอ"), /*#__PURE__*/React.createElement("th", null, "ทะเบียน"), /*#__PURE__*/React.createElement("th", null, "ชื่อ-สกุล"), /*#__PURE__*/React.createElement("th", null, "สังกัดเดิม"), /*#__PURE__*/React.createElement("th", null, "สังกัดใหม่"), /*#__PURE__*/React.createElement("th", null, "วันที่มีผล"), /*#__PURE__*/React.createElement("th", null, "สถานะ"), /*#__PURE__*/React.createElement("th", {
    style: {
      width: 270
    }
  }, "ทำรายการ"))), /*#__PURE__*/React.createElement("tbody", null, rows.map(r => {
    const st = pmbPill(r.decision);
    const histBtn = <PmbHistBtn onClick={() => setHist(r)} />;
    return /*#__PURE__*/React.createElement("tr", {
      key: r.doc
    }, /*#__PURE__*/React.createElement("td", {
      className: "mono"
    }, r.doc), /*#__PURE__*/React.createElement("td", {
      className: "mono"
    }, r.reg), /*#__PURE__*/React.createElement("td", null, r.name), /*#__PURE__*/React.createElement("td", null, r.from), /*#__PURE__*/React.createElement("td", null, r.to), /*#__PURE__*/React.createElement("td", {
      className: "mono"
    }, pmbDate(r.reqDate)), /*#__PURE__*/React.createElement("td", null, /*#__PURE__*/React.createElement("span", {
      className: 'pill ' + st.pill
    }, st.l)), /*#__PURE__*/React.createElement("td", null, r.decision === 'wait' ? /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        gap: 6
      }
    }, /*#__PURE__*/React.createElement("button", {
      className: "btn primary sm",
      onClick: () => setAskAppr(r)
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "check",
      size: 12
    }), " อนุมัติ"), /*#__PURE__*/React.createElement("button", {
      className: "btn danger sm",
      onClick: () => decide(r.doc, 'no')
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "close",
      size: 12
    }), " ไม่อนุมัติ"), histBtn) : <div style={{
      display: 'flex',
      gap: 6,
      alignItems: 'center'
    }}><span className="muted" style={{
        fontSize: 12
      }}>พิจารณาแล้ว</span>{histBtn}</div>));
  }), !rows.length && /*#__PURE__*/React.createElement(PmbEmpty, {
    colSpan: 8
  }))))), askAppr && <PmbAsk title="ยืนยันอนุมัติคำขอย้ายสังกัด" okLabel="ยืนยัน" cancelLabel="ยกเลิก" onOk={() => decide(askAppr.doc, 'yes')} onCancel={() => setAskAppr(null)} detail={'ยืนยันอนุมัติคำขอย้ายสังกัดของสมาชิก ' + askAppr.reg + ' จาก ' + askAppr.from + ' เป็น ' + askAppr.to + ' มีผล ' + pmbWhen(askAppr.reqDate)} />, hist && <PmbHistDrawer title="ประวัติการทำรายการ" sub={'เลขที่คำขอ ' + hist.doc + ' · ' + hist.reg + ' ' + hist.name} rows={pmbHist('transfer:' + hist.doc)} onClose={() => setHist(null)} />, unsavedEl));
}

// ════════════════════════════════════════════════════════════════════
//  ⑥ ใบเปลี่ยนแปลงค่าหุ้น
// ════════════════════════════════════════════════════════════════════
const PMB_SEND_STATUS = ['ส่งหุ้นปกติ', 'งดส่งหุ้นรายเดือน'];

// ขั้นต่ำค่าหุ้นรายเดือนตามช่วงเงินเดือน (BR-PRC-072) — อ่านขั้นบันไดจากข้อกำหนดประเภทหุ้น (share_terms) อย่างเดียว ไม่เขียนกลับ
// คืน { ok:true, min } เมื่อหาขั้นต่ำได้ · { ok:false, reason } เมื่อหาเงินเดือน/ขั้นบันไดไม่ได้ (ไม่เดาค่า)
const pmbShareMinCheck = m => {
  try {
    const code = m && m.code;
    // เงินเดือน: ใช้เฉพาะค่าที่มีจริงในข้อมูลสมาชิก (ไม่ใช้ค่าตั้งต้นสมมติ)
    const sources = [m, ...[window.DN_MEMBERS, window.MEMBERS_LIST, window.GUAR_MEMBERS].flatMap(l => l || [])].filter(x => x && x.code === code && Number(x.salary) > 0);
    const extra = (window.SHC_MEMBER_EXTRA || {})[code];
    const salary = sources.length ? Number(sources[0].salary) : extra && Number(extra.salary) > 0 ? Number(extra.salary) : Number((window.SCHREQ_SALARY || {})[code]) || 0;
    if (!(salary > 0)) return {
      ok: false,
      reason: 'ยังไม่พบเงินเดือนของสมาชิก จึงตรวจขั้นต่ำค่าหุ้นไม่ได้'
    };
    // ข้อกำหนดประเภทหุ้น: ใช้ฉบับที่เปิดใช้งาน กลุ่มหุ้นสามัญ [ข้อสมมติ — ต้นแบบนี้ไม่เก็บว่าสมาชิกถือหุ้นประเภทใด]
    let list = null;
    try {
      const saved = localStorage.getItem('share_terms');
      if (saved) list = JSON.parse(saved);
    } catch (e) {}
    if (!Array.isArray(list)) list = window.SH_SEED || [];
    const rec = list.find(r => r && r.enabled !== false && r.settings && r.settings.shareGroup === 'common');
    const tiers = rec && Array.isArray(rec.tiers) ? rec.tiers : [];
    const par = rec && rec.settings ? Number(rec.settings.parValue) || 0 : 0;
    if (!tiers.length || !(par > 0)) return {
      ok: false,
      reason: 'ยังไม่ได้ตั้งขั้นต่ำค่าหุ้นตามช่วงเงินเดือน'
    };
    // ช่วงเงินเดือน: จาก ≤ เงินเดือน < ถึง (ช่วงถัดไปเริ่มที่ค่า "ถึง" ของช่วงก่อน)
    const tier = tiers.find(t => salary >= Number(t.salaryFrom) && salary < Number(t.salaryTo));
    if (!tier) return {
      ok: false,
      reason: 'ไม่พบช่วงเงินเดือนที่ตรงกับเงินเดือนของสมาชิก'
    };
    return {
      ok: true,
      min: (Number(tier.sharesMin) || 0) * par
    };
  } catch (e) {
    return {
      ok: false,
      reason: 'ตรวจขั้นต่ำค่าหุ้นไม่ได้'
    };
  }
};
function ShareChangeFormPage({
  onToast
}) {
  const {
    useState
  } = React;
  const audit = pcxAudit();
  const today = pcxToday();
  const [member, setMember] = useState(null);
  const [newStatus, setNewStatus] = useState(PMB_SEND_STATUS[0]);
  const [newPerMonth, setNewPerMonth] = useState('');
  const [note, setNote] = useState('');
  const [instant, setInstant] = useState(false);
  const [savedNo, setSavedNo] = useState('');
  const [error, setError] = useState('');
  const [role, setRole] = usePmbRole();
  const canApprove = pmbCanApprove(role);
  const [docHist, setDocHist] = useState(null);
  const [, bump] = useState(0);
  // ใบของสมาชิกที่เลือก (ใบสาธิต + ใบที่บันทึกในรอบนี้)
  window.PMB_SHARE_DOCS = window.PMB_SHARE_DOCS || PMB_SHARE_REQ_ROWS.map(r => ({
    doc: r.doc,
    reg: r.reg,
    capital: 0,
    term: 0,
    perMonth: r.np,
    status: r.ns,
    state: r.instant ? 'อนุมัติ (อนุมัติทันที)' : 'รออนุมัติ',
    note: '—'
  }));
  const history = member ? window.PMB_SHARE_DOCS.filter(d => d.reg === member.code) : [];
  const share = member && member.shares && member.shares.length ? member.shares[0] : null;
  const curStatus = share ? share.sendStatus === 'ปกติ' ? 'ส่งหุ้นปกติ' : 'งดส่งหุ้นรายเดือน' : 'ส่งหุ้นปกติ';
  const curPerMonth = share ? Number(share.perMonth) || 0 : member ? 0 : 0;
  const shareCapital = member ? Number(member.shares) || (share ? Number(share.shareValue) || 0 : 0) : 0;
  const term = share ? share.term : 0;
  const dirty = !savedNo && !!member && (!!note.trim() || instant || String(newPerMonth) !== String(curPerMonth) || newStatus !== curStatus);
  const [unsavedEl, guard] = usePmbUnsaved(dirty);
  const pick = m => guard(() => {
    setMember(m);
    setSavedNo('');
    setError('');
    setNote('');
    setInstant(false);
    const s = m && m.shares && m.shares.length ? m.shares[0] : null;
    setNewStatus(s && s.sendStatus !== 'ปกติ' ? 'งดส่งหุ้นรายเดือน' : 'ส่งหุ้นปกติ');
    setNewPerMonth(s ? String(Number(s.perMonth) || 0) : '');
  });
  const clear = () => {
    setMember(null);
    setNewPerMonth('');
    setNote('');
    setInstant(false);
    setSavedNo('');
    setError('');
  };
  const doSave = () => {
    if (!member) {
      setError('กรุณาเลือกทะเบียนสมาชิกก่อนบันทึก');
      return;
    }
    const np = newStatus === 'งดส่งหุ้นรายเดือน' ? 0 : Number(newPerMonth) || 0;
    if (newStatus === 'ส่งหุ้นปกติ' && np <= 0) {
      setError('กรุณาระบุค่าหุ้นรายเดือนใหม่');
      return;
    }
    if (np === curPerMonth && newStatus === curStatus) {
      setError('ยังไม่มีการเปลี่ยนแปลงจากค่าเดิม');
      return;
    }
    if (newStatus === 'ส่งหุ้นปกติ') {
      // ค่าหุ้นรายเดือนต้องไม่ต่ำกว่าขั้นต่ำของช่วงเงินเดือน (BR-PRC-072) · ข้อยกเว้นสมาชิกข้อมูลย้าย (BR-PRC-081) ต้นแบบไม่มีข้อมูลให้ตรวจ จึงยังไม่ทำ
      const chk = pmbShareMinCheck(member);
      if (!chk.ok) {
        setError(chk.reason + ' — บันทึกไม่ได้');
        return;
      }
      if (np < chk.min) {
        setError('ค่าหุ้นรายเดือนต้องไม่ต่ำกว่าขั้นต่ำของช่วงเงินเดือน (ขั้นต่ำ ' + pcxMoney(chk.min) + ' บาท/เดือน)');
        return;
      }
    }
    if (pmbBytes(note) > PMB_NOTE_MAX) {
      setError(PMB_NOTE_MSG);
      return;
    }
    setError('');
    const no = pmbNo('69');
    const doInstant = canApprove && instant;
    setSavedNo(no);
    window.PMB_SHARE_DOCS.unshift({
      doc: no,
      reg: member.code,
      capital: shareCapital,
      term,
      perMonth: np,
      status: newStatus,
      state: doInstant ? 'อนุมัติ (อนุมัติทันที)' : 'รออนุมัติ',
      note: note || '—'
    });
    pmbLog('sharereq:' + no, {
      action: doInstant ? 'บันทึกใบ · อนุมัติทันที' : 'บันทึกใบเปลี่ยนแปลงค่าหุ้น',
      summary: curStatus + ' ' + pcxMoney(curPerMonth) + ' → ' + newStatus + ' ' + pcxMoney(np) + ' บาท/เดือน',
      before: '—',
      after: doInstant ? 'อนุมัติ' : 'รออนุมัติ'
    });
    bump(x => x + 1);
    audit && audit.log && audit.log({
      action: 'create',
      module: 'ประมวลผลและจัดเก็บ — ใบเปลี่ยนแปลงค่าหุ้น',
      target: member.code + ' · ' + member.name,
      summary: no + ' · ' + curStatus + ' ' + pcxMoney(curPerMonth) + ' → ' + newStatus + ' ' + pcxMoney(np) + ' บาท/เดือน' + (instant ? ' · อนุมัติทันที' : ''),
      changes: [{
        field: 'สถานะการส่ง',
        before: curStatus,
        after: newStatus
      }, {
        field: 'หุ้น/เดือน',
        before: pcxMoney(curPerMonth),
        after: pcxMoney(np)
      }]
    });
    onToast && onToast('บันทึกใบเปลี่ยนแปลงค่าหุ้นเลขที่ ' + no + ' เรียบร้อยแล้ว');
  };
  return /*#__PURE__*/React.createElement("div", {
    "data-screen-label": "ใบเปลี่ยนแปลงค่าหุ้น"
  }, /*#__PURE__*/React.createElement(PcxHead, {
    icon: "shares",
    title: "ใบเปลี่ยนแปลงค่าหุ้น",
    subtitle: "ประมวลผลและจัดเก็บ \xB7 สมาชิก \u2014 บันทึกคำขอเปลี่ยนแปลงค่าหุ้นรายเดือน / งดส่งหุ้น",
    actions: <React.Fragment><PmbRoleSim role={role} setRole={setRole} only={['approver', 'staff']} /><PmbPrintBtn /><button className="btn sm" onClick={clear}><Icon name="refresh" size={13} /> ล้างข้อมูล</button><button className="btn primary sm" onClick={doSave}><Icon name="check" size={13} /> บันทึก</button></React.Fragment>
  }), error && /*#__PURE__*/React.createElement("div", {
    className: "sr-error",
    style: {
      marginBottom: 12
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "info",
    size: 14
  }), " ", error), /*#__PURE__*/React.createElement(PcxSec, {
    title: "ข้อมูลใบเปลี่ยนแปลงค่าหุ้น"
  }, /*#__PURE__*/React.createElement("div", {
    className: "icr-strip"
  }, /*#__PURE__*/React.createElement(PcxFld, {
    label: "เลขที่เอกสาร",
    w: 160
  }, /*#__PURE__*/React.createElement(PcxRO, {
    value: savedNo,
    mono: true,
    placeholder: "(ระบบออกเลขเมื่อบันทึก)"
  })), /*#__PURE__*/React.createElement(PcxFld, {
    label: "วันที่เปลี่ยน",
    w: 140
  }, /*#__PURE__*/React.createElement(PcxRO, {
    value: pmbDate(today),
    mono: true
  })), /*#__PURE__*/React.createElement(PcxFld, {
    label: "ผู้ทำรายการ",
    w: 150
  }, /*#__PURE__*/React.createElement(PcxRO, {
    value: PMB_USER()
  })), /*#__PURE__*/React.createElement(PcxFld, {
    label: "ทะเบียน",
    w: 260,
    required: true
  }, /*#__PURE__*/React.createElement(MemberSearchField, {
    member: member,
    source: window.DN_MEMBERS,
    onPick: pick,
    title: "ค้นหาสมาชิก \u2014 ใบเปลี่ยนแปลงค่าหุ้น"
  })), /*#__PURE__*/React.createElement(PcxFld, {
    label: "ชื่อ-ชื่อสกุล",
    grow: true,
    w: 200
  }, /*#__PURE__*/React.createElement(PcxRO, {
    value: member ? member.name : '',
    placeholder: "(เลือกสมาชิก)"
  })), /*#__PURE__*/React.createElement(PcxFld, {
    label: "สังกัด",
    grow: true,
    w: 180
  }, /*#__PURE__*/React.createElement(PcxRO, {
    value: member ? member.dept || '—' : ''
  }))), canApprove && <div className="pmb-instant"><label className="lrq-check"><input type="checkbox" checked={instant} onChange={e => setInstant(e.target.checked)} /> อนุมัติทันที</label><span className="pmb-warn-txt"><Icon name="info" size={13} /> ติ๊กช่องนี้ ใบจะมีผลอนุมัติทันทีเมื่อกดบันทึก โดยไม่ต้องรอผู้อนุมัติอีกคน</span></div>), /*#__PURE__*/React.createElement(PcxSec, {
    title: "รายละเอียดหุ้น",
    style: {
      marginTop: 12
    }
  }, /*#__PURE__*/React.createElement(PmbTotals, {
    items: [{
      label: 'ทุนเรือนหุ้น',
      value: pcxMoney(shareCapital)
    }, {
      label: 'งวดหุ้น',
      value: term ? term + ' งวด' : '—',
      w: 130
    }, {
      label: 'หุ้น/เดือน (ปัจจุบัน)',
      value: pcxMoney(curPerMonth),
      w: 180
    }, {
      label: 'สถานะการส่ง (ปัจจุบัน)',
      value: member ? curStatus : '—',
      w: 200
    }]
  })), /*#__PURE__*/React.createElement(PcxSec, {
    title: "รายละเอียดการเปลี่ยนแปลง",
    style: {
      marginTop: 12
    }
  }, /*#__PURE__*/React.createElement("div", {
    className: "icr-strip"
  }, /*#__PURE__*/React.createElement(PcxFld, {
    label: "ก่อนเปลี่ยนแปลง \u2014 สถานะการส่ง",
    w: 230
  }, /*#__PURE__*/React.createElement(PcxRO, {
    value: member ? curStatus : ''
  })), /*#__PURE__*/React.createElement(PcxFld, {
    label: "ก่อนเปลี่ยนแปลง \u2014 หุ้น/เดือน",
    w: 200
  }, /*#__PURE__*/React.createElement(PcxRO, {
    value: pcxMoney(curPerMonth),
    num: true,
    mono: true
  })), /*#__PURE__*/React.createElement(PcxFld, {
    label: "หลังเปลี่ยนแปลง \u2014 สถานะการส่ง",
    w: 230,
    required: true
  }, /*#__PURE__*/React.createElement("select", {
    className: "cfg-input",
    value: newStatus,
    onChange: e => {
      setNewStatus(e.target.value);
      if (e.target.value === 'งดส่งหุ้นรายเดือน') setNewPerMonth('0');
      setError('');
    }
  }, PMB_SEND_STATUS.map(s => /*#__PURE__*/React.createElement("option", {
    key: s,
    value: s
  }, s)))), /*#__PURE__*/React.createElement(PcxFld, {
    label: "หลังเปลี่ยนแปลง \u2014 หุ้น/เดือน",
    w: 200,
    required: true
  }, /*#__PURE__*/React.createElement("input", {
    className: "cfg-input",
    type: "number",
    min: "0",
    step: "50",
    value: newPerMonth,
    disabled: newStatus === 'งดส่งหุ้นรายเดือน',
    onChange: e => {
      setNewPerMonth(e.target.value);
      setError('');
    },
    placeholder: "0.00"
  }))), /*#__PURE__*/React.createElement("div", {
    style: {
      marginTop: 12
    }
  }, /*#__PURE__*/React.createElement("label", {
    className: "lt-modal-label"
  }, "หมายเหตุ"), /*#__PURE__*/React.createElement("textarea", {
    className: "cfg-input",
    rows: 3,
    value: note,
    onChange: e => setNote(e.target.value),
    placeholder: "เหตุผลการเปลี่ยนแปลงค่าหุ้น"
  }))), /*#__PURE__*/React.createElement(PcxSec, {
    title: "ประวัติการเปลี่ยนแปลง",
    style: {
      marginTop: 12
    }
  }, /*#__PURE__*/React.createElement("div", {
    className: "table-wrap",
    style: {
      marginTop: 10
    }
  }, /*#__PURE__*/React.createElement("div", {
    className: "table-scroll"
  }, /*#__PURE__*/React.createElement("table", {
    className: "tbl",
    style: {
      fontSize: 12
    }
  }, /*#__PURE__*/React.createElement("thead", null, /*#__PURE__*/React.createElement("tr", null, /*#__PURE__*/React.createElement("th", null, "เลขที่เอกสาร"), /*#__PURE__*/React.createElement("th", {
    style: {
      textAlign: 'right'
    }
  }, "ทุนเรือนหุ้น"), /*#__PURE__*/React.createElement("th", null, "งวดหุ้น"), /*#__PURE__*/React.createElement("th", {
    style: {
      textAlign: 'right'
    }
  }, "หุ้น/เดือน"), /*#__PURE__*/React.createElement("th", null, "สถานะการส่ง"), <th>สถานะใบ</th>, /*#__PURE__*/React.createElement("th", null, "หมายเหตุ"), <th style={{
    width: 96
  }}>ทำรายการ</th>)), /*#__PURE__*/React.createElement("tbody", null, history.map(h => /*#__PURE__*/React.createElement("tr", {
    key: h.doc
  }, /*#__PURE__*/React.createElement("td", {
    className: "mono"
  }, h.doc), /*#__PURE__*/React.createElement("td", {
    className: "mono",
    style: {
      textAlign: 'right'
    }
  }, pcxMoney(h.capital)), /*#__PURE__*/React.createElement("td", {
    className: "mono"
  }, h.term || '—'), /*#__PURE__*/React.createElement("td", {
    className: "mono",
    style: {
      textAlign: 'right'
    }
  }, pcxMoney(h.perMonth)), /*#__PURE__*/React.createElement("td", null, h.status), <td>{h.state}</td>, /*#__PURE__*/React.createElement("td", null, h.note), <td><PmbHistBtn onClick={() => setDocHist(h)} /></td>)), !history.length && /*#__PURE__*/React.createElement(PmbEmpty, {
    colSpan: 8,
    label: member ? 'ยังไม่มีประวัติการเปลี่ยนแปลงค่าหุ้น' : 'เลือกสมาชิกเพื่อแสดงใบเปลี่ยนแปลงค่าหุ้น'
  })))))), docHist && <PmbHistDrawer title="ประวัติการเปลี่ยนแปลงของใบ" sub={'เลขที่เอกสาร ' + docHist.doc} rows={pmbHist('sharereq:' + docHist.doc)} emptyText="ยังไม่มีประวัติการเปลี่ยนแปลงของใบนี้" onClose={() => setDocHist(null)} />, unsavedEl);
}

// ════════════════════════════════════════════════════════════════════
//  ส่วนร่วม: ส่งจ่าย → ทำเครื่องหมาย “จ่ายแล้ว” → ผู้ตรวจอีกคนยืนยัน (ถอนหุ้นบางส่วน · คืนค่าหุ้น)
// ════════════════════════════════════════════════════════════════════
const PMB_PAY_ST = {
  saved: ['บันทึกแล้ว', 'neutral'],
  wait: ['รอถอน', 'warn'],
  sent: ['ส่งการเงินแล้ว/รอจ่าย', 'info'],
  paid: ['จ่ายเงินแล้ว', 'ok'],
  cancel: ['ยกเลิกแล้ว', 'bad']
};
function PmbPayPill({
  r
}) {
  const s = PMB_PAY_ST[r.status] || [r.status, 'neutral'];
  const rv = r.review && r.review.state === 'wait';
  return <span style={{
    whiteSpace: 'nowrap'
  }}><span className={'pill ' + s[1]}>{s[0]}</span>{rv && <span className="pill warn pmb-tag">รอตรวจ</span>}{r.review && r.review.state === 'rejected' && r.status === 'sent' && <span className="pill bad pmb-tag" title={r.review.why}>ผู้ตรวจไม่ยืนยัน</span>}</span>;
}
const pmbPayTypeName = v => (PMB_MONEY_TYPES.find(t => t.v === v) || {}).l || '—';
const pmbPayAcct = (r, full) => r.payType === '01' ? pmbBankName(r.bank) + ' · ' + (full ? r.acct : pmbMask(r.acct)) : '—';
// ทำเครื่องหมาย “จ่ายแล้ว” = ส่งคำขอตรวจ
function PmbMarkPaidModal({
  item,
  label,
  onClose,
  onOk
}) {
  const today = pcxToday();
  const [d, setD] = React.useState('');
  const [ref, setRef] = React.useState('');
  const [err, setErr] = React.useState('');
  const ok = () => {
    if (!d) return setErr('กรุณาระบุวันที่จ่ายจริง');
    if (d > today) return setErr('วันที่จ่ายจริงต้องไม่เกินวันนี้');
    if (!ref.trim()) return setErr('กรุณาระบุเลขหลักฐานการจ่าย');
    if (pmbBytes(ref) > 60) return setErr('เลขหลักฐานการจ่ายยาวเกินที่กำหนด');
    onOk(d, ref.trim());
  };
  return <PmbAsk title={'ทำเครื่องหมาย “จ่ายแล้ว”'} okLabel="ยืนยันส่งให้ผู้ตรวจ" cancelLabel="ยกเลิก" onOk={ok} onCancel={onClose} width={540} detail={label + ' · เมื่อยืนยัน ระบบส่งคำขอให้ผู้ตรวจอีกคนตรวจ รายการยังไม่เป็น “จ่ายเงินแล้ว” จนกว่าผู้ตรวจยืนยัน'}>
      <div className="icr-strip" style={{
      marginTop: 4
    }}>
        <PcxFld label="วันที่จ่ายจริง" w={170} required><input className="cfg-input" type="date" max={today} value={d} onChange={e => {
          setD(e.target.value);
          setErr('');
        }} /></PcxFld>
        <PcxFld label="เลขหลักฐานการจ่าย" grow w={220} required><input className="cfg-input" value={ref} onChange={e => {
          setRef(e.target.value);
          setErr('');
        }} placeholder="เช่น เลขที่ใบสำคัญจ่าย / เลขอ้างอิงการโอน" /></PcxFld>
      </div>
      {err && <div className="sr-error" style={{
      marginTop: 10
    }}><Icon name="info" size={14} /> {err}</div>}
    </PmbAsk>;
}
// แท็บ "รอตรวจ" (เห็นเฉพาะผู้ถือสิทธิ์ผู้ตรวจ)
function PmbReviewTab({
  items,
  me,
  idKey,
  amtKey,
  onConfirm,
  onReject
}) {
  const [view, setView] = React.useState('wait');
  const [msg, setMsg] = React.useState('');
  const [rej, setRej] = React.useState(null);
  const [why, setWhy] = React.useState('');
  const [err, setErr] = React.useState('');
  const waits = items.filter(r => r.review && r.review.state === 'wait').sort((a, b) => a.review.at < b.review.at ? -1 : 1);
  const done = items.filter(r => r.review && r.review.state !== 'wait').sort((a, b) => a.review.doneAt < b.review.doneAt ? 1 : -1);
  const list = view === 'wait' ? waits : done;
  const oldest = waits.length ? Math.max(...waits.map(r => pmbDaysSince(r.review.at))) : 0;
  const self = r => r.review.by === me && (setMsg('ท่านเป็นผู้ทำเครื่องหมายรายการนี้ จึงตรวจยืนยันเองไม่ได้ กรุณาให้ผู้ตรวจอีกคนดำเนินการ'), true);
  return <div>
      {waits.length > 0 && <div className="dn-status-alert warn pmb-banner"><Icon name="info" size={15} /><span>มีรายการรอตรวจ <b>{waits.length}</b> รายการ ค้างนานสุด <b>{oldest}</b> วัน</span></div>}
      {msg && <div className="sr-error" role="alert" style={{
      marginBottom: 10
    }}><Icon name="info" size={14} /> {msg}</div>}
      <div className="lrq-inbox-toolbar" style={{
      marginBottom: 10
    }}>
        <div className="lrq-inbox-tabs">
          {[['wait', 'รอตรวจ', waits.length], ['done', 'ตรวจแล้ว', done.length]].map(t => <button key={t[0]} className={'lrq-itab' + (view === t[0] ? ' active' : '')} onClick={() => {
          setView(t[0]);
          setMsg('');
        }}>{t[1]}<span className="lrq-itab-c">{t[2]}</span></button>)}
        </div>
        <span className="spacer" />
        <PmbPrintBtn />
      </div>
      <div className="table-wrap"><div className="table-scroll"><table className="tbl" style={{
          minWidth: 1100
        }}>
            <thead><tr><th>เลขที่รายการ</th><th>ทะเบียน / ชื่อ-ชื่อสกุล</th><th>ผู้กด</th><th>เวลากด</th><th>วันที่จ่ายจริง</th><th>เลขหลักฐาน</th><th style={{
                textAlign: 'right'
              }}>ยอด (บาท)</th>{view === 'wait' ? <th style={{
                textAlign: 'right'
              }}>ค้าง (วัน)</th> : <th>ผลตรวจ</th>}<th style={{
                width: view === 'wait' ? 200 : 160
              }}>{view === 'wait' ? 'ทำรายการ' : 'ผู้ตรวจ'}</th></tr></thead>
            <tbody>
              {list.map(r => <tr key={r[idKey]}>
                  <td className="mono">{r[idKey]}</td>
                  <td><span className="mono">{r.reg}</span> {r.name}</td>
                  <td>{r.review.by}</td>
                  <td className="mono">{pmbWhen(r.review.at)}</td>
                  <td className="mono">{pmbDate(r.review.paidDate)}</td>
                  <td className="mono">{r.review.ref}</td>
                  <td className="mono" style={{
                textAlign: 'right'
              }}>{pcxMoney(r[amtKey])}</td>
                  {view === 'wait' ? <td className="mono" style={{
                textAlign: 'right'
              }}>{pmbDaysSince(r.review.at)}</td> : <td>{r.review.state === 'ok' ? <span className="pill ok">ยืนยัน</span> : <span className="pill bad" title={r.review.why}>ไม่ยืนยัน</span>}{r.review.why && <div className="muted" style={{
                  fontSize: 12
                }}>{r.review.why}</div>}</td>}
                  <td>{view === 'wait' ? <div style={{
                  display: 'flex',
                  gap: 6
                }}>
                      <button className="btn primary sm" onClick={() => !self(r) && onConfirm(r)}><Icon name="check" size={12} /> ยืนยัน</button>
                      <button className="btn danger sm" onClick={() => {
                    if (self(r)) return;
                    setRej(r);
                    setWhy('');
                    setErr('');
                  }}><Icon name="close" size={12} /> ไม่ยืนยัน</button>
                    </div> : <span>{r.review.checker} · {pmbWhen(r.review.doneAt)}</span>}</td>
                </tr>)}
              {!list.length && <PmbEmpty colSpan={9} label={view === 'wait' ? 'ยังไม่มีรายการรอตรวจ' : 'ยังไม่มีรายการที่ตรวจแล้ว'} />}
            </tbody>
          </table></div></div>
      {rej && <PmbAsk title="ไม่ยืนยันการจ่าย" danger okLabel="ยืนยันไม่ยืนยัน" cancelLabel="ยกเลิก" onCancel={() => setRej(null)} onOk={() => {
      if (!why.trim()) return setErr('กรุณาระบุเหตุผลที่ไม่ยืนยัน');
      if (pmbBytes(why) > PMB_REASON_MAX) return setErr(PMB_REASON_MSG);
      onReject(rej, why.trim());
      setRej(null);
    }} detail={'รายการ ' + rej[idKey] + ' · ' + rej.name + ' · ยอด ' + pcxMoney(rej[amtKey]) + ' บาท — รายการจะกลับเป็น “ส่งการเงินแล้ว/รอจ่าย” ให้ผู้กดทำเครื่องหมายใหม่'}>
          <label className="lt-modal-label">เหตุผลที่ไม่ยืนยัน <span className="cfg-required">*</span></label>
          <textarea className="cfg-input" rows={3} value={why} onChange={e => {
        setWhy(e.target.value);
        setErr('');
      }} />
          {err && <div className="sr-error" style={{
        marginTop: 10
      }}><Icon name="info" size={14} /> {err}</div>}
        </PmbAsk>}
    </div>;
}
const pmbReviewApply = (r, ok, why, checker) => ({
  ...r,
  status: ok ? 'paid' : 'sent',
  paidDate: ok ? r.review.paidDate : r.paidDate,
  review: {
    ...r.review,
    state: ok ? 'ok' : 'rejected',
    why: why || '',
    checker,
    doneAt: pmbNow()
  }
});

// ════════════════════════════════════════════════════════════════════
//  ⑦ ถอนหุ้นบางส่วน — หน้ารายการ + แบบฟอร์มบันทึก
// ════════════════════════════════════════════════════════════════════
const PMB_WD_ROWS = [{
  no: 'SW691000118',
  reg: '061402',
  name: 'น.ส.วรรณี  ยิ้มบางอ้อ',
  wdDate: '2026-11-27',
  amount: 20000,
  payType: '01',
  bank: '006',
  acct: '9871234560',
  status: 'saved',
  at: '2026-11-27 10:12',
  by: 'สมชาย ใจดี'
}, {
  no: 'SW691000117',
  reg: '058935',
  name: 'น.ส.ธัญญพร  เล้าจิรพงศ์',
  wdDate: '2026-11-25',
  amount: 15000,
  payType: '03',
  bank: '',
  acct: '',
  status: 'sent',
  at: '2026-11-25 14:40',
  by: 'สมชาย ใจดี'
}, {
  no: 'SW691000116',
  reg: '050017',
  name: 'นางชลธิชา  จาเกาะ',
  wdDate: '2026-11-20',
  amount: 50000,
  payType: '01',
  bank: '004',
  acct: '0551239876',
  status: 'sent',
  at: '2026-11-20 09:05',
  by: 'สมชาย ใจดี',
  review: {
    state: 'wait',
    by: 'สมชาย ใจดี',
    at: '2026-11-24 15:20',
    paidDate: '2026-11-24',
    ref: 'PV6911-0412'
  }
}, {
  no: 'SW691000115',
  reg: '046106',
  name: 'นายปรีชา  ยุติศรี',
  wdDate: '2026-11-18',
  amount: 8000,
  payType: '02',
  bank: '',
  acct: '',
  status: 'sent',
  at: '2026-11-18 11:30',
  by: PMB_CHECKER,
  review: {
    state: 'wait',
    by: PMB_CHECKER,
    at: '2026-11-28 10:02',
    paidDate: '2026-11-28',
    ref: 'CHQ-0081245'
  }
}, {
  no: 'SW691000112',
  reg: '051169',
  name: 'น.ส.พรพิมล  ฝอยทอง',
  wdDate: '2026-11-10',
  amount: 30000,
  payType: '01',
  bank: '002',
  acct: '1104455667',
  status: 'paid',
  paidDate: '2026-11-12',
  at: '2026-11-10 13:15',
  by: 'สมชาย ใจดี',
  review: {
    state: 'ok',
    by: 'สมชาย ใจดี',
    at: '2026-11-12 16:00',
    paidDate: '2026-11-12',
    ref: 'PV6911-0388',
    checker: PMB_CHECKER,
    doneAt: '2026-11-13 09:10'
  }
}, {
  no: 'SW691000109',
  reg: '047693',
  name: 'น.ส.ปอร์ศิริ  ไวเรืองศรี',
  wdDate: '2026-11-03',
  amount: 12000,
  payType: '03',
  bank: '',
  acct: '',
  status: 'cancel',
  at: '2026-11-03 10:45',
  by: 'สมชาย ใจดี'
}];
PMB_WD_ROWS.forEach(r => pmbSeedHist('wd:' + r.no, {
  at: r.at,
  by: r.by,
  action: 'บันทึกรายการถอนหุ้น',
  summary: 'ถอนหุ้น ' + pcxMoney(r.amount) + ' บาท · ' + pmbPayTypeName(r.payType),
  before: '—',
  after: 'บันทึกแล้ว'
}));
const PMB_WD_CAP_PCT = 50; // เพดานถอนหุ้นกึ่งหนึ่ง (ร้อยละของทุนเรือนหุ้น) — คงที่ ไม่มีแถวในทะเบียนค่าตั้ง
function SharePartialWithdrawForm({
  onSaved,
  onBack,
  setDirtyRef
}) {
  const {
    useState
  } = React;
  const audit = pcxAudit();
  const today = pcxToday();
  const [member, setMember] = useState(null);
  const [payType, setPayType] = useState('');
  const [bank, setBank] = useState('');
  const [branch, setBranch] = useState('');
  const [acctNo, setAcctNo] = useState('');
  const [wdDate, setWdDate] = useState(today);
  const [period, setPeriod] = useState(String(pcxBE()) + '02');
  const [pair, setPair] = useState('');
  const [amount, setAmount] = useState('');
  const [error, setError] = useState('');
  const types = pmbMoneyTypes();
  const shareCapital = member ? Number(member.shares) || 0 : 0;
  const debts = member && member.debts ? member.debts : [];
  const withdraw = Number(amount) || 0;
  // เพดานถอนหุ้นกึ่งหนึ่ง 50% คงที่ในหน้านี้ (ผู้ใช้สั่ง 20 ธ.ค. 2569) — ไม่อ่านจากทะเบียนค่าตั้ง · ไม่ตรวจจำนวนครั้งต่อปี · ไม่บล็อกเมื่อไม่มีค่าตั้ง
  const capAmt = Math.floor(shareCapital * PMB_WD_CAP_PCT) / 100;
  const toDebt = 0; // รอบแรก: ช่องส่งไประบบสินเชื่อยังไม่เปิด → ถอนแบบไม่โอนชำระหนี้เท่านั้น
  const netShare = shareCapital - withdraw;
  const netCash = withdraw - toDebt;
  const dirty = String(amount).trim() !== '';
  setDirtyRef.current = dirty;
  const [unsavedEl, guard] = usePmbUnsaved(dirty);
  const pick = m => guard(() => {
    setMember(m);
    setError('');
    setAmount('');
  });
  const clear = () => {
    setMember(null);
    setAmount('');
    setPayType('');
    setBank('');
    setBranch('');
    setAcctNo('');
    setWdDate(today);
    setPair('');
    setError('');
  };
  const doSave = () => {
    const err = !member ? 'กรุณาเลือกทะเบียนสมาชิกก่อนบันทึก' : !wdDate ? 'กรุณาระบุวันที่ถอน' : wdDate > today ? 'วันที่ถอนต้องไม่เกินวันนี้' : withdraw <= 0 ? 'กรุณาระบุยอดถอนหุ้น' : withdraw > shareCapital ? 'ยอดถอนต้องไม่เกินทุนเรือนหุ้นคงเหลือ' : withdraw > capAmt ? 'ยอดถอนเกินเพดาน ' + PMB_WD_CAP_PCT + '% ของทุนเรือนหุ้น (ถอนได้ไม่เกิน ' + pcxMoney(capAmt) + ' บาท)' : !payType ? 'กรุณาเลือกประเภทเงินก่อนบันทึก' : !types.some(t => t.v === payType) ? 'ประเภทเงินที่เลือกไม่อยู่ในรายการที่ใช้งานได้ กรุณาเลือกใหม่' : payType === '01' && (!bank || !acctNo.trim()) ? 'กรุณาระบุธนาคารและเลขที่บัญชี' : payType === '01' && !pmbBankName(bank) ? 'ธนาคารที่เลือกไม่อยู่ในทะเบียนธนาคาร กรุณาเลือกใหม่' : pmbBytes(branch) > 300 ? 'สาขายาวเกินที่กำหนด (ไม่เกิน 100 ตัวอักษรไทย)' : pmbBytes(acctNo) > 20 ? 'เลขที่บัญชียาวเกินที่กำหนด (ไม่เกิน 20 หลัก)' : '';
    setError(err);
    if (err) return;
    const no = pmbNo('SW69');
    const rec = {
      no,
      reg: member.code,
      name: member.name,
      wdDate,
      amount: withdraw,
      payType,
      bank: payType === '01' ? bank : '',
      acct: payType === '01' ? acctNo.trim() : '',
      status: 'saved',
      at: pmbNow(),
      by: PMB_USER()
    };
    pmbLog('wd:' + no, {
      action: 'บันทึกรายการถอนหุ้น',
      summary: 'ถอนหุ้น ' + pcxMoney(withdraw) + ' บาท · ' + pmbPayTypeName(payType),
      before: '—',
      after: 'บันทึกแล้ว'
    });
    audit && audit.log && audit.log({
      action: 'create',
      module: 'ประมวลผลและจัดเก็บ — ถอนหุ้นบางส่วน',
      target: member.code + ' · ' + member.name,
      summary: no + ' · ถอนหุ้น ' + pcxMoney(withdraw) + ' บาท · จ่ายสุทธิ ' + pcxMoney(netCash) + ' บาท'
    });
    setDirtyRef.current = false;
    onSaved(rec);
  };
  const actions = <React.Fragment>
      <button className="btn sm" onClick={() => guard(onBack)}><Icon name="back" size={13} /> กลับไปหน้ารายการ</button>
      <button className="btn sm" onClick={clear}><Icon name="refresh" size={13} /> ล้างข้อมูล</button>
      <button className="btn primary sm" onClick={doSave}><Icon name="check" size={13} /> บันทึก</button>
    </React.Fragment>;
  return <div>
      <div className="pmb-form-bar">{actions}</div>
      {error && <div className="sr-error" role="alert" style={{
      marginBottom: 12
    }}><Icon name="info" size={14} /> {error}</div>}
      <PcxSec title="ข้อมูลสมาชิก">
        <div className="icr-strip">
          <PcxFld label="ทะเบียน" w={260} required><MemberSearchField member={member} source={window.DN_MEMBERS} onPick={pick} title="ค้นหาสมาชิก — ถอนหุ้นบางส่วน" /></PcxFld>
          <PcxFld label="ชื่อ-ชื่อสกุล" grow w={200}><PcxRO value={member ? member.name : ''} placeholder="(เลือกสมาชิก)" /></PcxFld>
          <PcxFld label="สังกัด" grow w={200}><PcxRO value={member ? member.dept || '—' : ''} /></PcxFld>
          <PcxFld label="ผู้ทำรายการ" w={150}><PcxRO value={PMB_USER()} /></PcxFld>
        </div>
      </PcxSec>
      <PcxSec title="รายละเอียดการจ่ายเงิน" style={{
      marginTop: 12
    }}>
        <div className="icr-strip">
          <PcxFld label="ประเภทเงิน" w={230} required><select className="cfg-input" value={payType} onChange={e => {
            setPayType(e.target.value);
            setError('');
          }}><option value="">เลือกประเภทเงิน</option>{types.map(t => <option key={t.v} value={t.v}>{t.v} · {t.l}</option>)}</select></PcxFld>
          <PcxFld label="ธนาคาร" w={210} required={payType === '01'}><select className="cfg-input" value={bank} disabled={payType !== '01'} onChange={e => {
            setBank(e.target.value);
            setError('');
          }}><option value="">เลือกธนาคาร</option>{PMB_BANKS.map(b => <option key={b.v} value={b.v}>{b.l}</option>)}</select></PcxFld>
          <PcxFld label="สาขา" w={180}><input className="cfg-input" value={branch} disabled={payType !== '01'} onChange={e => setBranch(e.target.value)} placeholder="สาขา" /></PcxFld>
          <PcxFld label="เลขที่บัญชี" w={210} required={payType === '01'}><input className="cfg-input" value={acctNo} disabled={payType !== '01'} inputMode="numeric" onChange={e => {
            setAcctNo(e.target.value.replace(/[^\d-]/g, ''));
            setError('');
          }} placeholder="เลขที่บัญชีธนาคาร" /></PcxFld>
        </div>
        {payType === '01' && acctNo && <div className="pmb-help">แสดงในรายการเป็น {pmbMask(acctNo)} (ผู้ถือสิทธิ์ส่งจ่ายและผู้ตรวจเห็นเลขเต็ม)</div>}
        <div className="icr-strip" style={{
        marginTop: 14
      }}>
          <PcxFld label="วันที่ถอน" w={170} required><input className="cfg-input" type="date" max={today} value={wdDate} onChange={e => {
            setWdDate(e.target.value);
            setError('');
          }} /><div className="pmb-help" style={{
            marginTop: 4
          }}>ใช้เป็นวันที่ของรายการถอนหุ้น</div></PcxFld>
          <PcxFld label="งวดจ่ายเงิน" w={150}><input className="cfg-input" value={period} onChange={e => setPeriod(e.target.value)} placeholder="256902" /></PcxFld>
          <PcxFld label="คู่บัญชี" grow w={240}><input className="cfg-input" value={pair} onChange={e => setPair(e.target.value)} placeholder="รหัสคู่บัญชี / คำอธิบาย" /></PcxFld>
        </div>
      </PcxSec>
      <PcxSec title="ยอดถอนหุ้น" style={{
      marginTop: 12
    }}>
        <div className="icr-strip">
          <PcxFld label="ทุนเรือนหุ้น" w={180}><PcxRO value={pcxMoney(shareCapital)} num mono /></PcxFld>
          <PcxFld label="ยอดถอน" w={180} required><input className="cfg-input" type="number" min="0" step="100" value={amount} style={{
            textAlign: 'right'
          }} onChange={e => {
            setAmount(e.target.value);
            setError('');
          }} placeholder="0.00" /></PcxFld>
          <PcxFld label={'ถอนได้สูงสุด (' + PMB_WD_CAP_PCT + '%)'} w={180}><PcxRO value={member ? pcxMoney(capAmt) : ''} num mono /></PcxFld>
          <PcxFld label="ยอดโอนชำระหนี้" w={180}><PcxRO value={pcxMoney(toDebt)} num mono /></PcxFld>
          <PcxFld label="หุ้นคงเหลือสุทธิ" w={180}><PcxRO value={pcxMoney(netShare)} num mono /></PcxFld>
          <PcxFld label="ยอดถอนคงเหลือ (จ่ายสมาชิก)" w={220}><PcxRO value={pcxMoney(netCash)} num mono /></PcxFld>
        </div>
        <div className="pmb-help">รอบนี้ยังไม่เปิดช่องส่งข้อมูลไประบบสินเชื่อ — ถอนได้แบบไม่โอนชำระหนี้เท่านั้น ยอดโอนชำระหนี้เป็น 0.00</div>
        <div className="table-wrap" style={{
        marginTop: 12
      }}><div className="table-scroll"><table className="tbl" style={{
            minWidth: 900
          }}>
              <thead><tr><th>เลขสัญญา</th><th>ประเภทเงินกู้</th><th style={{
                textAlign: 'right'
              }}>เงินต้นคงเหลือ</th><th style={{
                textAlign: 'right'
              }}>ด/บ ค้าง</th><th style={{
                textAlign: 'right'
              }}>โอนชำระ</th><th style={{
                textAlign: 'right'
              }}>ต้นเงินคงเหลือหลังชำระ</th></tr></thead>
              <tbody>
                {debts.map(d => {
                const out = Number(d.outstanding) || Number(d.principalRemaining) || Number(d.principalDue) || 0;
                return <tr key={d.contractNo}><td className="mono">{d.contractNo}</td><td>{d.type || d.loanType || '—'}</td>
                      <td className="mono" style={{
                    textAlign: 'right'
                  }}>{pcxMoney(out)}</td><td className="mono" style={{
                    textAlign: 'right'
                  }}>{pcxMoney(d.interestDue || 0)}</td>
                      <td className="mono muted" style={{
                    textAlign: 'right'
                  }}>0.00</td><td className="mono" style={{
                    textAlign: 'right'
                  }}>{pcxMoney(out)}</td></tr>;
              })}
                {!debts.length && <PmbEmpty colSpan={6} label={member ? 'ไม่มีสัญญาคงเหลือ' : 'เลือกสมาชิกเพื่อแสดงสัญญาคงเหลือ'} />}
              </tbody>
            </table></div></div>
      </PcxSec>
      {unsavedEl}
    </div>;
}
function SharePartialWithdrawPage({
  onToast
}) {
  const {
    useState
  } = React;
  const [role, setRole] = usePmbRole();
  const me = pmbMe(role);
  const [mode, setMode] = useState('list');
  const [tab, setTab] = useState('list');
  const [rows, setRows] = useState(() => PMB_WD_ROWS.map(r => ({
    ...r
  })));
  const [st, setSt] = useState('');
  const [q, setQ] = useState('');
  const [size, setSize] = useState(20);
  const [page, setPage] = useState(1);
  const [notice, setNotice] = useState('');
  const [askSend, setAskSend] = useState(null);
  const [mark, setMark] = useState(null);
  const [info, setInfo] = useState('');
  const [hist, setHist] = useState(null);
  const dirtyRef = React.useRef(false);
  const isChecker = role === 'checker';
  const full = role === 'approver' || role === 'staff' || isChecker;
  const upd = (no, fn) => setRows(rs => rs.map(r => r.no === no ? fn(r) : r));
  const sorted = rows.slice().sort((a, b) => a.at < b.at ? 1 : -1);
  const k = q.trim().toLowerCase();
  const shown = sorted.filter(r => (!st || r.status === st) && (!k || [r.reg, r.name, r.no].some(v => String(v).toLowerCase().includes(k))));
  const pages = Math.max(1, Math.ceil(shown.length / size));
  const pg = Math.min(page, pages);
  const pageRows = shown.slice((pg - 1) * size, pg * size);
  const waitN = rows.filter(r => r.review && r.review.state === 'wait').length;
  const doSend = r => {
    upd(r.no, x => ({
      ...x,
      status: 'sent',
      sentBy: me,
      sentAt: pmbNow()
    }));
    pmbLog('wd:' + r.no, {
      action: 'ส่งจ่าย',
      summary: 'ตั้งสถานะส่งการเงินแล้ว/รอจ่าย',
      before: 'บันทึกแล้ว',
      after: 'ส่งการเงินแล้ว/รอจ่าย'
    });
    setAskSend(null);
    setNotice('ส่งจ่ายรายการ ' + r.no + ' แล้ว — สถานะ “ส่งการเงินแล้ว/รอจ่าย” (กรองสถานะนี้แล้วกดพิมพ์ส่งให้การเงิน)');
  };
  const openMark = r => {
    if (r.review && r.review.state === 'wait') return setInfo('รายการนี้อยู่ระหว่างรอตรวจแล้ว (ขอโดย ' + r.review.by + ' เมื่อ ' + pmbWhen(r.review.at) + ')');
    setMark(r);
  };
  const doMark = (paidDate, ref) => {
    const r = mark;
    upd(r.no, x => ({
      ...x,
      review: {
        state: 'wait',
        by: me,
        at: pmbNow(),
        paidDate,
        ref
      }
    }));
    pmbLog('wd:' + r.no, {
      action: 'ทำเครื่องหมาย “จ่ายแล้ว”',
      summary: 'วันที่จ่ายจริง ' + pmbDate(paidDate) + ' · หลักฐาน ' + ref + ' · ส่งให้ผู้ตรวจ',
      before: 'ส่งการเงินแล้ว/รอจ่าย',
      after: 'รอตรวจ'
    });
    setMark(null);
    setNotice('ส่งให้ผู้ตรวจแล้ว — รายการยังไม่เป็นจ่ายเงินแล้วจนกว่าผู้ตรวจยืนยัน');
  };
  const review = (r, ok, why) => {
    upd(r.no, x => pmbReviewApply(x, ok, why, me));
    pmbLog('wd:' + r.no, {
      action: ok ? 'ผู้ตรวจยืนยัน' : 'ผู้ตรวจไม่ยืนยัน',
      summary: ok ? 'ยืนยันการจ่าย' : 'ไม่ยืนยัน · ' + why,
      before: 'รอตรวจ',
      after: ok ? 'จ่ายเงินแล้ว' : 'ส่งการเงินแล้ว/รอจ่าย'
    });
  };
  const head = <PcxHead icon="money" title="ถอนหุ้นบางส่วน" subtitle={mode === 'form' ? 'ประมวลผลและจัดเก็บ · สมาชิก — บันทึกรายการถอนทุนเรือนหุ้นบางส่วน' : 'ประมวลผลและจัดเก็บ · สมาชิก — รายการถอนหุ้นบางส่วน: บันทึกแล้ว → ส่งการเงินแล้ว/รอจ่าย → จ่ายเงินแล้ว'} actions={<React.Fragment>
        <PmbRoleSim role={role} setRole={r => {
        setRole(r);
        if (r !== 'checker' && tab === 'review') setTab('list');
      }} only={['approver', 'staff', 'checker', 'noview', 'loaderr']} />
        {mode === 'list' && role !== 'noview' && role !== 'loaderr' && <React.Fragment>
          <PmbPrintBtn />
          {!isChecker && <button className="btn primary sm" onClick={() => {
          setNotice('');
          setMode('form');
        }}><Icon name="plus" size={13} /> บันทึกถอนหุ้น</button>}
        </React.Fragment>}
      </React.Fragment>} />;
  if (role === 'noview') return <div data-screen-label="ถอนหุ้นบางส่วน">{head}<PmbNoPerm /></div>;
  if (mode === 'form') return <div data-screen-label="ถอนหุ้นบางส่วน">{head}<SharePartialWithdrawForm setDirtyRef={dirtyRef} onBack={() => setMode('list')} onSaved={rec => {
      setRows(rs => [rec, ...rs]);
      setMode('list');
      setTab('list');
      setNotice('บันทึกรายการถอนหุ้นเลขที่ ' + rec.no + ' แล้ว — สถานะ “บันทึกแล้ว” กด “ส่งจ่าย” เมื่อพร้อมส่งการเงิน');
      onToast && onToast('บันทึกรายการถอนหุ้นบางส่วนเลขที่ ' + rec.no + ' เรียบร้อยแล้ว');
    }} /></div>;
  if (role === 'loaderr') return <div data-screen-label="ถอนหุ้นบางส่วน">{head}<PmbLoadErr onRetry={() => setRole('approver')} /></div>;
  return <div data-screen-label="ถอนหุ้นบางส่วน">
      {head}
      {notice && <div className="dn-status-alert" style={{
      marginBottom: 12
    }}><Icon name="check" size={15} /><span>{notice}</span></div>}
      <PcxSec title="รายการถอนหุ้น">
        <div className="lrq-inbox-toolbar" style={{
        marginTop: 10,
        marginBottom: 10
      }}>
          <div className="lrq-inbox-tabs">
            <button className={'lrq-itab' + (tab === 'list' ? ' active' : '')} onClick={() => setTab('list')}>รายการถอนหุ้น<span className="lrq-itab-c">{rows.length}</span></button>
            {isChecker && <button className={'lrq-itab' + (tab === 'review' ? ' active' : '')} onClick={() => setTab('review')}>รอตรวจ<span className="lrq-itab-c">{waitN}</span></button>}
          </div>
          <span className="spacer" />
          {tab === 'list' && <React.Fragment>
              <select className="filter-select" value={st} onChange={e => {
            setSt(e.target.value);
            setPage(1);
          }} aria-label="สถานะรายการ" style={{
            width: 190
          }}>
                <option value="">ทุกสถานะ</option>{['saved', 'sent', 'paid', 'cancel'].map(s => <option key={s} value={s}>{PMB_PAY_ST[s][0]}</option>)}
              </select>
              <div className="search lrq-inbox-search" style={{
            width: 280
          }}><Icon name="search" size={14} /><input value={q} onChange={e => {
              setQ(e.target.value);
              setPage(1);
            }} placeholder="ทะเบียน / ชื่อ / เลขที่รายการ…" /></div>
            </React.Fragment>}
        </div>
        {tab === 'review' ? <PmbReviewTab items={rows} me={me} idKey="no" amtKey="amount" onConfirm={r => review(r, true)} onReject={(r, why) => review(r, false, why)} /> : <React.Fragment>
            <div className="table-wrap"><div className="table-scroll"><table className="tbl" style={{
              minWidth: 1420
            }}>
                  <thead><tr><th>เลขที่รายการ</th><th>วันที่ถอน</th><th>ทะเบียน</th><th>ชื่อ-ชื่อสกุล</th><th style={{
                    textAlign: 'right'
                  }}>ยอดถอน (บาท)</th><th>ประเภทเงิน</th><th>ธนาคาร / เลขที่บัญชี</th><th>สถานะ</th><th style={{
                    width: 330
                  }}>ทำรายการ</th></tr></thead>
                  <tbody>
                    {pageRows.map(r => <tr key={r.no}>
                        <td className="mono">{r.no}</td><td className="mono">{pmbDate(r.wdDate)}</td><td className="mono">{r.reg}</td><td>{r.name}</td>
                        <td className="mono" style={{
                      textAlign: 'right'
                    }}>{pcxMoney(r.amount)}</td>
                        <td>{pmbPayTypeName(r.payType)}</td><td className="mono">{pmbPayAcct(r, false)}</td>
                        <td style={{
                      whiteSpace: 'nowrap'
                    }}><PmbPayPill r={r} /></td>
                        <td style={{
                      whiteSpace: 'nowrap'
                    }}><div style={{
                        display: 'flex',
                        gap: 6
                      }}>
                          {!isChecker && r.status === 'saved' && <button className="btn primary sm" onClick={() => setAskSend(r)}><Icon name="send" size={12} /> ส่งจ่าย</button>}
                          {!isChecker && r.status === 'sent' && <button className="btn sm" onClick={() => openMark(r)}><Icon name="check" size={12} /> ทำเครื่องหมาย “จ่ายแล้ว”</button>}
                          <PmbHistBtn onClick={() => setHist(r)} />
                        </div></td>
                      </tr>)}
                    {!pageRows.length && <PmbEmpty colSpan={9} label={rows.length ? 'ไม่พบข้อมูลที่ค้นหา' : 'ยังไม่มีรายการถอนหุ้น'} />}
                  </tbody>
                </table></div></div>
            <div className="pmb-pager">
              <span className="muted">ทั้งหมด {shown.length} รายการ · เรียงรายการที่ทำล่าสุดก่อน</span><span className="spacer" />
              <label className="muted">แสดง <select className="filter-select" value={size} onChange={e => {
              setSize(Number(e.target.value));
              setPage(1);
            }}>{[20, 50, 100].map(n => <option key={n} value={n}>{n}</option>)}</select> แถว</label>
              <button className="btn sm" disabled={pg <= 1} onClick={() => setPage(pg - 1)}>‹</button><span className="mono">{pg} / {pages}</span><button className="btn sm" disabled={pg >= pages} onClick={() => setPage(pg + 1)}>›</button>
            </div>
          </React.Fragment>}
      </PcxSec>
      {askSend && <PmbAsk title="ยืนยันส่งจ่าย" okLabel="ยืนยันส่งจ่าย" cancelLabel="ยกเลิก" onOk={() => doSend(askSend)} onCancel={() => setAskSend(null)} detail={'ยืนยันส่งจ่ายรายการ ' + askSend.no + ' · ' + askSend.reg + ' ' + askSend.name + ' ยอด ' + pcxMoney(askSend.amount) + ' บาท · ' + pmbPayTypeName(askSend.payType) + (askSend.payType === '01' ? ' · ' + pmbPayAcct(askSend, full) : '') + ' — รายการจะเป็น “ส่งการเงินแล้ว/รอจ่าย” (ระบบไม่ส่งข้อมูลเข้าระบบการเงิน)'} />}
      {mark && <PmbMarkPaidModal item={mark} label={'รายการ ' + mark.no + ' · ' + mark.name + ' · ยอด ' + pcxMoney(mark.amount) + ' บาท'} onClose={() => setMark(null)} onOk={doMark} />}
      {info && <PmbAsk title="รอผู้ตรวจ" okLabel="ตกลง" cancelLabel="ปิด" onOk={() => setInfo('')} onCancel={() => setInfo('')} detail={info} />}
      {hist && <PmbHistDrawer title="ประวัติการทำรายการ" sub={'เลขที่รายการ ' + hist.no + ' · ' + hist.reg + ' ' + hist.name} rows={pmbHist('wd:' + hist.no)} onClose={() => setHist(null)} />}
    </div>;
}

// ════════════════════════════════════════════════════════════════════
//  ⑧ คืนค่าหุ้น — ส่งจ่าย (ระบุประเภทเงิน/บัญชีต่อรายการ) → จ่ายแล้ว → ผู้ตรวจยืนยัน
//  รุ่นนี้ไม่มีหน้าดูประวัติของเมนูนี้ (เก็บในประวัติกลาง) จึงไม่มีปุ่ม "ประวัติ"
// ════════════════════════════════════════════════════════════════════
const PMB_REFUND_ACCTS = {
  '000072': [{
    no: '0201457780',
    owner: 'ทายาท: นางสมพร สาลีพันธ์'
  }],
  '000899': [{
    no: '9861002233',
    owner: 'สมาชิก'
  }, {
    no: '4410098877',
    owner: 'ทายาท: นายวีระ จันทร์ตรี'
  }],
  '001391': [{
    no: '1122334455',
    owner: 'ทายาท: นางบัว บางโม้'
  }]
};
function PmbSendPayModal({
  items,
  onClose,
  onOk
}) {
  const types = pmbMoneyTypes();
  const [v, setV] = React.useState(() => Object.fromEntries(items.map(r => [r.reg, {
    payType: '',
    bank: '',
    acct: ''
  }])));
  const [err, setErr] = React.useState('');
  const set = (reg, k, val) => {
    setV(o => ({
      ...o,
      [reg]: {
        ...o[reg],
        [k]: val
      }
    }));
    setErr('');
  };
  const total = items.reduce((s, r) => s + r.wait, 0);
  const ok = () => {
    for (const r of items) {
      const x = v[r.reg];
      if (!x.payType) return setErr(r.reg + ' · กรุณาเลือกประเภทเงินก่อนส่งจ่าย');
      if (!types.some(t => t.v === x.payType)) return setErr(r.reg + ' · ประเภทเงินที่เลือกไม่อยู่ในรายการที่ใช้งานได้ กรุณาเลือกใหม่');
      if (x.payType === '01' && (!x.bank || !x.acct.trim())) return setErr(r.reg + ' · กรุณาระบุธนาคารและเลขที่บัญชี');
      if (x.payType === '01' && !pmbBankName(x.bank)) return setErr(r.reg + ' · ธนาคารที่เลือกไม่อยู่ในทะเบียนธนาคาร กรุณาเลือกใหม่');
      if (pmbBytes(x.acct) > 20) return setErr(r.reg + ' · เลขที่บัญชียาวเกินที่กำหนด (ไม่เกิน 20 หลัก)');
    }
    onOk(v);
  };
  return <PmbAsk title={'ยืนยันส่งจ่ายคืนค่าหุ้น ' + items.length + ' รายการ'} okLabel={'ยืนยันส่งจ่าย ' + items.length + ' รายการ'} cancelLabel="ยกเลิก" onOk={ok} onCancel={onClose} width={1000} detail={'ยอดรวม ' + pcxMoney(total) + ' บาท — ระบุประเภทเงินของแต่ละรายการ เมื่อยืนยัน รายการจะเป็น “ส่งการเงินแล้ว/รอจ่าย” (ยังไม่ใช่ จ่ายเงินแล้ว)'}>
      <div className="table-wrap"><div className="table-scroll" style={{
        maxHeight: 340
      }}><table className="tbl">
            <thead><tr><th>ทะเบียน</th><th>ชื่อ-ชื่อสกุล</th><th style={{
              textAlign: 'right'
            }}>ยอดรอถอน (บาท)</th><th style={{
              width: 200
            }}>ประเภทเงิน <span className="cfg-required">*</span></th><th style={{
              width: 190
            }}>ธนาคาร</th><th style={{
              width: 200
            }}>เลขที่บัญชี</th></tr></thead>
            <tbody>{items.map(r => {
              const x = v[r.reg];
              const bankOn = x.payType === '01';
              const lid = 'pmb-acct-' + r.reg;
              return <tr key={r.reg}>
                  <td className="mono">{r.reg}</td><td>{r.name}</td><td className="mono" style={{
                  textAlign: 'right'
                }}>{pcxMoney(r.wait)}</td>
                  <td><select className="cfg-input" value={x.payType} onChange={e => set(r.reg, 'payType', e.target.value)}><option value="">เลือกประเภทเงิน</option>{types.map(t => <option key={t.v} value={t.v}>{t.l}</option>)}</select></td>
                  <td><select className="cfg-input" value={x.bank} disabled={!bankOn} onChange={e => set(r.reg, 'bank', e.target.value)}><option value="">{bankOn ? 'เลือกธนาคาร *' : '—'}</option>{PMB_BANKS.map(b => <option key={b.v} value={b.v}>{b.l}</option>)}</select></td>
                  <td><input className="cfg-input" list={lid} value={x.acct} disabled={!bankOn} placeholder={bankOn ? 'เลือก/กรอกเลขที่บัญชี *' : '—'} onChange={e => set(r.reg, 'acct', e.target.value.replace(/[^\d-]/g, ''))} />
                    <datalist id={lid}>{(PMB_REFUND_ACCTS[r.reg] || []).map(a => <option key={a.no} value={a.no}>{a.owner}</option>)}</datalist></td>
                </tr>;
            })}</tbody>
          </table></div></div>
      <div className="pmb-help">เลขที่บัญชีเลือกจากบัญชีของสมาชิกหรือทายาทได้ · ในตารางรายการจะแสดงแบบปกปิดเหลือ 4 ตัวท้าย</div>
      {err && <div className="sr-error" style={{
      marginTop: 10
    }}><Icon name="info" size={14} /> {err}</div>}
    </PmbAsk>;
}
function ShareRefundPayPage({
  onToast
}) {
  const {
    useState
  } = React;
  const audit = pcxAudit();
  const [role, setRole] = usePmbRole();
  const me = pmbMe(role);
  const isChecker = role === 'checker';
  const [tab, setTab] = useState('list');
  const [rows, setRows] = useState(() => PMB_REFUND_ROWS.map(r => ({
    ...r
  })));
  const [q, setQ] = useState('');
  const [sel, setSel] = useState(() => new Set());
  const [send, setSend] = useState(false);
  const [mark, setMark] = useState(null);
  const [info, setInfo] = useState('');
  const [notice, setNotice] = useState('');
  const k = q.trim().toLowerCase();
  const shown = rows.filter(r => !k || [r.reg, r.name, r.unit].some(v => String(v).toLowerCase().includes(k)));
  const waitRows = shown.filter(r => r.status === 'wait');
  const selItems = waitRows.filter(r => sel.has(r.reg));
  const selTotal = selItems.reduce((s, r) => s + r.wait, 0);
  const reviewN = rows.filter(r => r.review && r.review.state === 'wait').length;
  const toggle = reg => setSel(s => {
    const n = new Set(s);
    n.has(reg) ? n.delete(reg) : n.add(reg);
    return n;
  });
  const upd = (reg, fn) => setRows(rs => rs.map(r => r.reg === reg ? fn(r) : r));
  const doSend = v => {
    const ids = new Set(selItems.map(r => r.reg));
    setRows(rs => rs.map(r => ids.has(r.reg) ? {
      ...r,
      ...v[r.reg],
      status: 'sent',
      sentBy: me,
      sentAt: pmbNow()
    } : r));
    setSel(new Set());
    setSend(false);
    audit && audit.log && audit.log({
      action: 'update',
      module: 'ประมวลผลและจัดเก็บ — คืนค่าหุ้น',
      target: selItems.length + ' คน',
      summary: 'ส่งจ่ายคืนค่าหุ้น ' + selItems.length + ' คน · ยอดรวม ' + pcxMoney(selTotal) + ' บาท',
      changes: selItems.slice(0, 12).map(r => ({
        field: r.reg + ' · ' + r.name,
        before: 'รอถอน ' + pcxMoney(r.wait),
        after: 'ส่งการเงินแล้ว/รอจ่าย · ' + pmbPayTypeName(v[r.reg].payType)
      }))
    });
    setNotice('ส่งจ่าย ' + selItems.length + ' รายการ · รวม ' + pcxMoney(selTotal) + ' บาท — สถานะ “ส่งการเงินแล้ว/รอจ่าย”');
  };
  const openMark = r => {
    if (r.review && r.review.state === 'wait') return setInfo('รายการนี้อยู่ระหว่างรอตรวจแล้ว (ขอโดย ' + r.review.by + ' เมื่อ ' + pmbWhen(r.review.at) + ')');
    setMark(r);
  };
  const doMark = (paidDate, ref) => {
    upd(mark.reg, x => ({
      ...x,
      review: {
        state: 'wait',
        by: me,
        at: pmbNow(),
        paidDate,
        ref
      }
    }));
    setMark(null);
    setNotice('ส่งให้ผู้ตรวจแล้ว — รายการยังไม่เป็นจ่ายเงินแล้วจนกว่าผู้ตรวจยืนยัน');
  };
  const head = <PcxHead icon="money" title="คืนค่าหุ้น" subtitle={'ประมวลผลและจัดเก็บ · สมาชิก — คืนทุนเรือนหุ้นให้สมาชิกที่ลาออกและปิดบัญชีแล้ว: รอถอน → ส่งการเงินแล้ว/รอจ่าย → จ่ายเงินแล้ว'} actions={<React.Fragment>
        <PmbRoleSim role={role} setRole={r => {
        setRole(r);
        if (r !== 'checker') setTab('list');
      }} only={['approver', 'checker', 'noview', 'loaderr']} />
        {role !== 'noview' && role !== 'loaderr' && <React.Fragment>
          <PmbPrintBtn />
          {!isChecker && <button className="btn primary sm" disabled={!selItems.length} onClick={() => setSend(true)}><Icon name="send" size={13} /> ส่งจ่าย ({selItems.length})</button>}
        </React.Fragment>}
      </React.Fragment>} />;
  if (role === 'noview') return <div data-screen-label="คืนค่าหุ้น">{head}<PmbNoPerm /></div>;
  if (role === 'loaderr') return <div data-screen-label="คืนค่าหุ้น">{head}<PmbLoadErr onRetry={() => setRole('approver')} /></div>;
  return <div data-screen-label="คืนค่าหุ้น">
      {head}
      {notice && <div className="dn-status-alert" style={{
      marginBottom: 12
    }}><Icon name="check" size={15} /><span>{notice}</span></div>}
      <PcxSec title="รายการรอคืนค่าหุ้น">
        <div className="lrq-inbox-toolbar" style={{
        marginTop: 10,
        marginBottom: 10
      }}>
          <div className="lrq-inbox-tabs">
            <button className={'lrq-itab' + (tab === 'list' ? ' active' : '')} onClick={() => setTab('list')}>รายการคืนค่าหุ้น<span className="lrq-itab-c">{rows.length}</span></button>
            {isChecker && <button className={'lrq-itab' + (tab === 'review' ? ' active' : '')} onClick={() => setTab('review')}>รอตรวจ<span className="lrq-itab-c">{reviewN}</span></button>}
          </div>
          <span className="spacer" />
          {tab === 'list' && <React.Fragment>
              <span className="muted" style={{
            fontSize: 12
          }}>รอถอน {rows.filter(r => r.status === 'wait').length} คน · ยอดรวม {pcxMoney(rows.filter(r => r.status === 'wait').reduce((s, r) => s + r.wait, 0))} บาท</span>
              <div className="search lrq-inbox-search" style={{
            width: 280
          }}><Icon name="search" size={14} /><input value={q} onChange={e => setQ(e.target.value)} placeholder="ทะเบียน / ชื่อ-ชื่อสกุล / สังกัด…" /></div>
            </React.Fragment>}
        </div>
        {tab === 'review' ? <PmbReviewTab items={rows.map(r => ({
        ...r,
        amt: r.paidAmt || r.wait
      }))} me={me} idKey="reg" amtKey="amt" onConfirm={r => upd(r.reg, x => ({
        ...pmbReviewApply(x, true, '', me),
        paidAmt: x.paidAmt || x.wait || x.shares,
        wait: 0
      }))} onReject={(r, why) => upd(r.reg, x => pmbReviewApply(x, false, why, me))} /> : <React.Fragment>
            {selItems.length > 0 && <div className="wa-selbar"><span><b>{selItems.length}</b> รายการที่เลือก · ยอดรวม {pcxMoney(selTotal)} บาท</span><span className="spacer" /><button className="btn primary sm" onClick={() => setSend(true)}><Icon name="send" size={12} /> ส่งจ่ายที่เลือก</button><button className="btn text sm" onClick={() => setSel(new Set())}>ยกเลิกการเลือก</button></div>}
            <div className="table-wrap" style={{
          marginTop: 10
        }}><div className="table-scroll"><table className="tbl" style={{
              minWidth: 1250
            }}>
                  <thead><tr>
                    <th style={{
                    width: 38
                  }}>{!isChecker && <input type="checkbox" aria-label="เลือกทุกแถวรอถอนที่เห็นอยู่" disabled={!waitRows.length} checked={waitRows.length > 0 && waitRows.every(r => sel.has(r.reg))} onChange={e => setSel(e.target.checked ? new Set(waitRows.map(r => r.reg)) : new Set())} />}</th>
                    <th>ทะเบียน</th><th>ชื่อ-ชื่อสกุล</th><th>สังกัด</th><th>วันที่ลาออก</th>
                    <th style={{
                    textAlign: 'right'
                  }}>ทุนเรือนหุ้น (บาท)</th><th style={{
                    textAlign: 'right'
                  }}>ยอดรอถอน (บาท)</th><th>ประเภทเงิน / บัญชี</th><th>สถานะ</th><th style={{
                    width: 210
                  }}>ทำรายการ</th>
                  </tr></thead>
                  <tbody>
                    {shown.map(r => <tr key={r.reg} className={sel.has(r.reg) ? 'selected' : ''}>
                        <td>{!isChecker && <input type="checkbox" disabled={r.status !== 'wait'} checked={sel.has(r.reg)} onChange={() => toggle(r.reg)} />}</td>
                        <td className="mono">{r.reg}</td><td>{r.name}</td><td>{r.unit}</td><td className="mono">{pmbDate(r.outDate)}</td>
                        <td className="mono" style={{
                      textAlign: 'right'
                    }}>{pcxMoney(r.shares)}</td>
                        <td className="mono" style={{
                      textAlign: 'right'
                    }}>{r.wait ? pcxMoney(r.wait) : '—'}</td>
                        <td>{r.payType ? <span>{pmbPayTypeName(r.payType)}{r.payType === '01' && <div className="muted mono" style={{
                          fontSize: 12
                        }}>{pmbPayAcct(r, false)}</div>}</span> : <span className="muted">—</span>}</td>
                        <td><PmbPayPill r={r} />{r.paidDate && r.status === 'paid' && <div className="muted" style={{
                        fontSize: 12,
                        marginTop: 2
                      }}>จ่าย {pmbDate(r.paidDate)}</div>}</td>
                        <td>{!isChecker && r.status === 'sent' && <button className="btn sm" onClick={() => openMark(r)}><Icon name="check" size={12} /> ทำเครื่องหมาย “จ่ายแล้ว”</button>}</td>
                      </tr>)}
                    {!shown.length && <PmbEmpty colSpan={10} label={rows.length ? 'ไม่พบข้อมูลที่ค้นหา' : 'ยังไม่มีรายการรอคืนค่าหุ้น'} />}
                  </tbody>
                </table></div></div>
          </React.Fragment>}
      </PcxSec>
      {send && <PmbSendPayModal items={selItems} onClose={() => setSend(false)} onOk={doSend} />}
      {mark && <PmbMarkPaidModal item={mark} label={'ทะเบียน ' + mark.reg + ' · ' + mark.name + ' · ยอด ' + pcxMoney(mark.wait) + ' บาท'} onClose={() => setMark(null)} onOk={doMark} />}
      {info && <PmbAsk title="รอผู้ตรวจ" okLabel="ตกลง" cancelLabel="ปิด" onOk={() => setInfo('')} onCancel={() => setInfo('')} detail={info} />}
    </div>;
}

Object.assign(window, {
  MemberResignApprovePage,
  ShareChangeApprovePage,
  MemberCloseAccountPage,
  MemberResignFormPage,
  AffilTransferFormPage,
  ShareChangeFormPage,
  SharePartialWithdrawPage,
  ShareRefundPayPage
});