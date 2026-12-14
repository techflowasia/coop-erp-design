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
  reg: 'M-930001',
  name: 'สมาชิกตัวอย่าง ง',
  unit: '10110 - ปณ.พระโขนง',
  reqDate: '2026-01-14',
  shares: 214500,
  debt: 0
}, {
  doc: '6900000122',
  reg: 'M-930002',
  name: 'สมาชิกตัวอย่าง จ',
  unit: '04264 - ส่วนปฏิบัติการคลัง',
  reqDate: '2026-01-16',
  shares: 386200,
  debt: 0
}, {
  doc: '6900000123',
  reg: 'M-930003',
  name: 'สมาชิกตัวอย่าง ฉ',
  unit: '04073 - ส่วนพัฒนาโซลูชัน',
  reqDate: '2026-01-21',
  shares: 512900,
  debt: 148300
}, {
  doc: '6900000124',
  reg: 'M-930004',
  name: 'สมาชิกตัวอย่าง ช',
  unit: '00555 - พ้นจากการปฏิบัติงาน',
  reqDate: '2026-01-23',
  shares: 118000,
  debt: 0
}, {
  doc: '6900000125',
  reg: 'M-930005',
  name: 'สมาชิกตัวอย่าง ซ',
  unit: '00100 - กองเกษียณ (ส่วนภูมิภาค)',
  reqDate: '2026-01-28',
  shares: 745300,
  debt: 0
}, {
  doc: '6900000126',
  reg: 'M-930006',
  name: 'สมาชิกตัวอย่าง ฌ',
  unit: '05090 - ฝ่ายระบบการกำกับ',
  reqDate: '2026-02-02',
  shares: 268400,
  debt: 62150
}];
const PMB_SHARE_REQ_ROWS = [{
  doc: '6900000031',
  reg: 'M-930007',
  name: 'สมาชิกตัวอย่าง ญ',
  unit: '10001 - ศูนย์ไปรษณีย์สุวรรณภูมิ',
  reqDate: '2026-01-19',
  os: 'ส่งหุ้นปกติ',
  op: 2500,
  ns: 'ส่งหุ้นปกติ',
  np: 4000
}, {
  doc: '6900000032',
  reg: 'M-930008',
  name: 'สมาชิกตัวอย่าง ฎ',
  unit: '12130 - ปณ.รังสิต',
  reqDate: '2026-01-21',
  os: 'ส่งหุ้นปกติ',
  op: 1800,
  ns: 'งดส่งหุ้นรายเดือน',
  np: 0
}, {
  doc: '6900000033',
  reg: 'M-930001',
  name: 'สมาชิกตัวอย่าง ง',
  unit: '10110 - ปณ.พระโขนง',
  reqDate: '2026-01-26',
  os: 'งดส่งหุ้นรายเดือน',
  op: 0,
  ns: 'ส่งหุ้นปกติ',
  np: 3000
}, {
  doc: '6900000034',
  reg: 'M-930003',
  name: 'สมาชิกตัวอย่าง ฉ',
  unit: '04073 - ส่วนพัฒนาโซลูชัน',
  reqDate: '2026-02-03',
  os: 'ส่งหุ้นปกติ',
  op: 5000,
  ns: 'ส่งหุ้นปกติ',
  np: 7500
}];
const PMB_CLOSE_ROWS = [{
  seq: 1,
  reg: 'M-930009',
  name: 'สมาชิกตัวอย่าง ฏ',
  unit: '00100 - กองเกษียณ (ส่วนภูมิภาค)',
  outDate: '2026-01-21',
  reason: 'เสียชีวิต',
  blocked: false
}, {
  seq: 2,
  reg: 'M-930010',
  name: 'สมาชิกตัวอย่าง ฐ',
  unit: '00111 - เกษียณอายุราชการ',
  outDate: '2026-01-21',
  reason: 'เสียชีวิต',
  blocked: false
}, {
  seq: 3,
  reg: 'M-930011',
  name: 'สมาชิกตัวอย่าง ฑ',
  unit: '00100 - กองเกษียณ (ส่วนภูมิภาค)',
  outDate: '2026-01-23',
  reason: 'เสียชีวิต',
  blocked: false
}, {
  seq: 4,
  reg: 'M-930012',
  name: 'สมาชิกตัวอย่าง ฒ',
  unit: '00100 - กองเกษียณ (ส่วนภูมิภาค)',
  outDate: '2026-01-22',
  reason: 'ลาออกจากการเป็นสมาชิก',
  blocked: true,
  hold: 'มีหนี้เงินกู้สามัญคงเหลือ 148,300.00 บาท'
}, {
  seq: 5,
  reg: 'M-930013',
  name: 'สมาชิกตัวอย่าง ณ',
  unit: '00100 - กองเกษียณ (ส่วนภูมิภาค)',
  outDate: '2026-01-16',
  reason: 'เสียชีวิต',
  blocked: false
}, {
  seq: 6,
  reg: 'M-930014',
  name: 'สมาชิกตัวอย่าง ด',
  unit: '00100 - กองเกษียณ (ส่วนภูมิภาค)',
  outDate: '2026-01-14',
  reason: 'เสียชีวิต',
  blocked: false
}, {
  seq: 7,
  reg: 'M-930015',
  name: 'สมาชิกตัวอย่าง ต',
  unit: '00100 - กองเกษียณ (ส่วนภูมิภาค)',
  outDate: '2026-01-21',
  reason: 'เสียชีวิต',
  blocked: false
}, {
  seq: 8,
  reg: 'M-930016',
  name: 'สมาชิกตัวอย่าง ถ',
  unit: '00111 - เกษียณอายุราชการ',
  outDate: '2026-01-16',
  reason: 'เสียชีวิต',
  blocked: false
}, {
  seq: 9,
  reg: 'M-930017',
  name: 'สมาชิกตัวอย่าง ท',
  unit: '00100 - กองเกษียณ (ส่วนภูมิภาค)',
  outDate: '2026-01-16',
  reason: 'ลาออกจากการเป็นสมาชิก',
  blocked: true,
  hold: 'ค้ำประกันสัญญา ส000000001 อยู่'
}, {
  seq: 10,
  reg: 'M-930018',
  name: 'สมาชิกตัวอย่าง ธ',
  unit: '00111 - เกษียณอายุราชการ',
  outDate: '2026-01-28',
  reason: 'เสียชีวิต',
  blocked: false
}, {
  seq: 11,
  reg: 'M-930019',
  name: 'สมาชิกตัวอย่าง น',
  unit: '00111 - เกษียณอายุราชการ',
  outDate: '2026-01-23',
  reason: 'เสียชีวิต',
  blocked: false
}, {
  seq: 12,
  reg: 'M-930020',
  name: 'สมาชิกตัวอย่าง บ',
  unit: '00111 - เกษียณอายุราชการ',
  outDate: '2026-01-14',
  reason: 'เสียชีวิต',
  blocked: false
}];
const PMB_TRANSFER_ROWS = [{
  doc: '6900000027',
  reg: 'M-930001',
  name: 'สมาชิกตัวอย่าง ง',
  from: '10110 - ปณ.พระโขนง',
  to: '00555 - พ้นจากการปฏิบัติงาน',
  reqDate: '2026-02-05'
}, {
  doc: '6900000028',
  reg: 'M-930002',
  name: 'สมาชิกตัวอย่าง จ',
  from: '04264 - ส่วนปฏิบัติการคลัง',
  to: '00111 - เกษียณอายุราชการ',
  reqDate: '2026-02-05'
}, {
  doc: '6900000029',
  reg: 'M-930003',
  name: 'สมาชิกตัวอย่าง ฉ',
  from: '04073 - ส่วนพัฒนาโซลูชัน',
  to: '04240 - ส่วนขายและบริการ',
  reqDate: '2026-02-05'
}, {
  doc: '6900000030',
  reg: 'M-930004',
  name: 'สมาชิกตัวอย่าง ช',
  from: '00555 - พ้นจากการปฏิบัติงาน',
  to: '00111 - เกษียณอายุราชการ',
  reqDate: '2026-02-05'
}];
const PMB_UNITS = ['00100 - กองเกษียณ (ส่วนภูมิภาค)', '00111 - เกษียณอายุราชการ', '00555 - พ้นจากการปฏิบัติงาน', '04073 - ส่วนพัฒนาโซลูชัน', '04240 - ส่วนขายและบริการ', '04264 - ส่วนปฏิบัติการคลัง', '05090 - ฝ่ายระบบการกำกับ', '10001 - ศูนย์ไปรษณีย์สุวรรณภูมิ', '10110 - ปณ.พระโขนง', '10209 - ศป.หลักสี่', '12130 - ปณ.รังสิต'];
const PMB_REFUND_ROWS = [{
  reg: 'M-930009',
  name: 'สมาชิกตัวอย่าง ฏ',
  unit: '00100 - กองเกษียณ (ส่วนภูมิภาค)',
  outDate: '2026-01-21',
  shares: 428500,
  wait: 428500,
  status: 'รอถอน'
}, {
  reg: 'M-930010',
  name: 'สมาชิกตัวอย่าง ฐ',
  unit: '00111 - เกษียณอายุราชการ',
  outDate: '2026-01-21',
  shares: 612000,
  wait: 612000,
  status: 'รอถอน'
}, {
  reg: 'M-930011',
  name: 'สมาชิกตัวอย่าง ฑ',
  unit: '00100 - กองเกษียณ (ส่วนภูมิภาค)',
  outDate: '2026-01-23',
  shares: 184300,
  wait: 184300,
  status: 'รอถอน'
}, {
  reg: 'M-930013',
  name: 'สมาชิกตัวอย่าง ณ',
  unit: '00100 - กองเกษียณ (ส่วนภูมิภาค)',
  outDate: '2026-01-16',
  shares: 96700,
  wait: 0,
  status: 'ถอนแล้ว'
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

// ── ข้อมูลสาธิตของต้นแบบ (ใช้เฉพาะหน้าจอสมาชิกของระบบประมวลผล) ─────────
//  สมาชิกตัวอย่าง 3 ราย ผสมเข้ากับรายชื่อสมาชิกของต้นแบบเฉพาะช่องค้นหาของหน้านี้ (ไม่แก้รายชื่อกลาง DN_MEMBERS)
//  ข้อมูลทั้งหมดสมมติ ไม่ใช่ข้อมูลจริงของสหกรณ์ [ข้อสมมติ]
//   M-900001 ไม่มีหนี้ · เงินเดือน 30,000 (ผ่านทุกหน้า)
//   M-900002 มีหนี้เงินกู้ 1 สัญญา · เงินเดือน 45,000 (ทดสอบกรณีมีหนี้)
//   M-900003 ไม่มีข้อมูลเงินเดือน (ทดสอบกรณีถูกบล็อกในใบเปลี่ยนแปลงค่าหุ้น)
const PMB_DEMO_MEMBERS = [{
  code: 'M-900001',
  name: 'สมาชิกตัวอย่าง ก',
  citizenId: '—',
  dept: '10110 - ปณ.พระโขนง',
  memberType: 'สมาชิกปกติ',
  status: 'ปกติ',
  shares: 300000,
  salary: 30000,
  debts: []
}, {
  code: 'M-900002',
  name: 'สมาชิกตัวอย่าง ข',
  citizenId: '—',
  dept: '04264 - ส่วนปฏิบัติการคลัง',
  memberType: 'สมาชิกปกติ',
  status: 'ปกติ',
  shares: 150000,
  salary: 45000,
  debts: [{
    type: 'เงินกู้สามัญ',
    contractNo: 'DEMO-0001',
    outstanding: 80000,
    interestDue: 1200,
    status: 'ปกติ'
  }]
}, {
  code: 'M-900003',
  name: 'สมาชิกตัวอย่าง ค',
  citizenId: '—',
  dept: '04073 - ส่วนพัฒนาโซลูชัน',
  memberType: 'สมาชิกปกติ',
  status: 'ปกติ',
  shares: 90000,
  debts: []
}];
let PMB_MEMBERS_CACHE = null;
const PMB_MEMBERS = () => {
  const base = Array.isArray(window.DN_MEMBERS) ? window.DN_MEMBERS : [];
  if (PMB_MEMBERS_CACHE && PMB_MEMBERS_CACHE.base === base) return PMB_MEMBERS_CACHE.list;
  const have = new Set(base.map(m => m && m.code));
  const list = [...base, ...PMB_DEMO_MEMBERS.filter(m => !have.has(m.code))];
  PMB_MEMBERS_CACHE = {
    base,
    list
  };
  return list;
};
// ยอดหนี้คงเหลือของสัญญา: รองรับชื่อช่องของข้อมูลสาธิตทั้งสองแบบ (outstanding / principalDue / principalRemaining)
const pmbDebtOut = d => Number(d && d.outstanding) || Number(d && d.principalDue) || Number(d && d.principalRemaining) || 0;

// รายการที่บันทึกจากใบ (ลาออก/เปลี่ยนค่าหุ้น) และส่งต่อไปหน้าถัดไปในรอบที่เปิดต้นแบบนี้ — อยู่ในหน่วยความจำ หายเมื่อโหลดหน้าใหม่
const PMB_NEW_RESIGN = [];
const PMB_NEW_SHARE_REQ = [];
const PMB_NEW_CLOSE = [];
const PMB_NEW_REFUND = [];
const pmbSyncDecision = (list, items, decision, reason, apprDate) => {
  const ids = new Set(items.map(i => i.doc));
  list.forEach(r => {
    if (ids.has(r.doc)) {
      r.decision = decision;
      r.reason = reason || '';
      r.apprDate = decision === 'yes' ? apprDate || '' : '';
    }
  });
};
function PmbDemoNote({
  children
}) {
  return /*#__PURE__*/React.createElement("div", {
    className: "muted",
    style: {
      fontSize: 12,
      margin: '0 0 10px'
    }
  }, /*#__PURE__*/React.createElement("span", {
    className: "pill warn",
    style: {
      marginRight: 8
    }
  }, "ข้อมูลสาธิตของต้นแบบ"), children || 'รายการในหน้านี้เป็นตัวอย่างสำหรับทดสอบ ไม่ใช่ข้อมูลจริงของสหกรณ์');
}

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

// ── modal ยืนยันผลการพิจารณา ────────────────────────────────────────
function PmbDecisionModal({
  items,
  decision,
  title,
  onClose,
  onConfirm,
  cols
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
    onConfirm(items, reason.trim());
  };
  return /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("div", {
    className: "modal-backdrop",
    onClick: onClose
  }), /*#__PURE__*/React.createElement("div", {
    className: "modal-card",
    style: {
      width: 600,
      maxWidth: '95vw'
    }
  }, /*#__PURE__*/React.createElement("div", {
    className: "modal-head"
  }, /*#__PURE__*/React.createElement("div", {
    className: "gc-modal-ico"
  }, /*#__PURE__*/React.createElement(Icon, {
    name: no ? 'close' : 'check'
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      minWidth: 0
    }
  }, /*#__PURE__*/React.createElement("h2", null, title, " (", items.length, " \u0E23\u0E32\u0E22\u0E01\u0E32\u0E23)"), /*#__PURE__*/React.createElement("div", {
    className: "muted",
    style: {
      fontSize: 11.5,
      marginTop: 1
    }
  }, "\u0E01\u0E32\u0E23\u0E14\u0E33\u0E40\u0E19\u0E34\u0E19\u0E01\u0E32\u0E23\u0E19\u0E35\u0E49\u0E08\u0E30\u0E16\u0E39\u0E01\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01\u0E43\u0E19 Audit Trail")), /*#__PURE__*/React.createElement("button", {
    className: "close-btn",
    onClick: onClose
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "close"
  }))), /*#__PURE__*/React.createElement("div", {
    className: "modal-body"
  }, /*#__PURE__*/React.createElement("div", {
    className: "table-wrap"
  }, /*#__PURE__*/React.createElement("div", {
    className: "table-scroll",
    style: {
      maxHeight: 260
    }
  }, /*#__PURE__*/React.createElement("table", {
    className: "tbl"
  }, /*#__PURE__*/React.createElement("thead", null, /*#__PURE__*/React.createElement("tr", null, cols.map(c => /*#__PURE__*/React.createElement("th", {
    key: c.k
  }, c.l)))), /*#__PURE__*/React.createElement("tbody", null, items.map(r => /*#__PURE__*/React.createElement("tr", {
    key: r.doc || r.reg
  }, cols.map(c => /*#__PURE__*/React.createElement("td", {
    key: c.k,
    className: c.mono ? 'mono' : ''
  }, c.f ? c.f(r) : r[c.k])))))))), no && /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("label", {
    className: "lt-modal-label",
    style: {
      marginTop: 14
    }
  }, "\u0E2A\u0E32\u0E40\u0E2B\u0E15\u0E38\u0E17\u0E35\u0E48\u0E44\u0E21\u0E48\u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34 ", /*#__PURE__*/React.createElement("span", {
    className: "cfg-required"
  }, "*")), /*#__PURE__*/React.createElement("textarea", {
    className: "cfg-input",
    rows: 3,
    maxLength: 300,
    value: reason,
    onChange: e => {
      setReason(e.target.value);
      setErr('');
    },
    placeholder: "\u0E40\u0E0A\u0E48\u0E19 \u0E22\u0E31\u0E07\u0E21\u0E35\u0E20\u0E32\u0E23\u0E30\u0E2B\u0E19\u0E35\u0E49/\u0E04\u0E49\u0E33\u0E1B\u0E23\u0E30\u0E01\u0E31\u0E19\u0E04\u0E07\u0E40\u0E2B\u0E25\u0E37\u0E2D\u0E01\u0E31\u0E1A\u0E2A\u0E2B\u0E01\u0E23\u0E13\u0E4C"
  })), err && /*#__PURE__*/React.createElement("div", {
    className: "sr-error",
    style: {
      marginTop: 10
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "info",
    size: 14
  }), " ", err)), /*#__PURE__*/React.createElement("div", {
    className: "dba-drawer-foot",
    style: {
      position: 'static'
    }
  }, /*#__PURE__*/React.createElement("button", {
    className: "btn",
    onClick: onClose
  }, "\u0E22\u0E01\u0E40\u0E25\u0E34\u0E01"), /*#__PURE__*/React.createElement("button", {
    className: no ? 'btn danger' : 'btn primary',
    onClick: submit
  }, /*#__PURE__*/React.createElement(Icon, {
    name: no ? 'close' : 'check',
    size: 13
  }), " \u0E22\u0E37\u0E19\u0E22\u0E31\u0E19", no ? 'ไม่อนุมัติ' : 'อนุมัติ', " ", items.length, " \u0E23\u0E32\u0E22\u0E01\u0E32\u0E23"))));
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
  const [rows, setRows] = useState(() => [...PMB_NEW_RESIGN, ...PMB_RESIGN_ROWS].map(r => ({
    ...r,
    decision: r.decision || 'wait',
    apprDate: r.apprDate || '',
    reason: r.reason || ''
  })));
  const [tab, setTab] = useState('wait');
  const [q, setQ] = useState('');
  const [holdAtm, setHoldAtm] = useState(false);
  const [sel, setSel] = useState(() => new Set());
  const [modal, setModal] = useState(null);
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
    pmbSyncDecision(PMB_NEW_RESIGN, items, decision, reason, at);
    // ลาออกที่อนุมัติแล้ว ส่งต่อไปหน้า "ปิดบัญชีสมาชิก" (มีหนี้คงเหลือ = ปิดบัญชีไม่ได้)
    if (decision === 'yes') items.forEach(r => {
      if (PMB_CLOSE_ROWS.some(c => c.reg === r.reg) || PMB_NEW_CLOSE.some(c => c.reg === r.reg)) return;
      PMB_NEW_CLOSE.push({
        reg: r.reg,
        name: r.name,
        unit: r.unit,
        outDate: r.reqDate,
        reason: 'ลาออกจากการเป็นสมาชิก',
        shares: r.shares,
        blocked: r.debt > 0,
        hold: r.debt > 0 ? 'มีหนี้คงเหลือ ' + pcxMoney(r.debt) + ' บาท' : undefined
      });
    });
    audit && audit.log && audit.log({
      action: decision === 'yes' ? 'approve' : 'reject',
      module: 'ประมวลผลและจัดเก็บ — อนุมัติลาออก',
      target: items.length > 1 ? items.length + ' รายการ' : items[0].doc + ' · ' + items[0].name,
      summary: (decision === 'yes' ? 'อนุมัติลาออก ' : 'ไม่อนุมัติลาออก ') + items.length + ' คน' + (decision === 'yes' && holdAtm ? ' · อายัด ATM' : '') + (reason ? ' · ' + reason : ''),
      changes: items.slice(0, 12).map(r => ({
        field: r.doc + ' · ' + r.name,
        before: 'รอ',
        after: decision === 'yes' ? 'อนุมัติ ' + at : 'ไม่อนุมัติ'
      }))
    });
    onToast && onToast((decision === 'yes' ? 'อนุมัติลาออก ' : 'ไม่อนุมัติ ') + items.length + ' รายการเรียบร้อยแล้ว');
  };
  return /*#__PURE__*/React.createElement("div", {
    "data-screen-label": "\u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34\u0E25\u0E32\u0E2D\u0E2D\u0E01"
  }, /*#__PURE__*/React.createElement(PcxHead, {
    icon: "check",
    title: "\u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34\u0E25\u0E32\u0E2D\u0E2D\u0E01",
    subtitle: "\u0E1B\u0E23\u0E30\u0E21\u0E27\u0E25\u0E1C\u0E25\u0E41\u0E25\u0E30\u0E08\u0E31\u0E14\u0E40\u0E01\u0E47\u0E1A \xB7 \u0E2A\u0E21\u0E32\u0E0A\u0E34\u0E01 \u2014 \u0E1E\u0E34\u0E08\u0E32\u0E23\u0E13\u0E32\u0E43\u0E1A\u0E04\u0E33\u0E23\u0E49\u0E2D\u0E07\u0E25\u0E32\u0E2D\u0E2D\u0E01\u0E08\u0E32\u0E01\u0E01\u0E32\u0E23\u0E40\u0E1B\u0E47\u0E19\u0E2A\u0E21\u0E32\u0E0A\u0E34\u0E01",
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
    }), " \u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34\u0E17\u0E31\u0E49\u0E07\u0E2B\u0E21\u0E14 (", waitRows.length, ")"), /*#__PURE__*/React.createElement("button", {
      className: "btn sm",
      onClick: () => {
        onToast && onToast('กำลังเตรียมพิมพ์รายการอนุมัติลาออก…');
        setTimeout(() => window.print(), 80);
      }
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "print",
      size: 13
    }), " \u0E1E\u0E34\u0E21\u0E1E\u0E4C\u0E40\u0E2D\u0E01\u0E2A\u0E32\u0E23"))
  }), /*#__PURE__*/React.createElement(PmbDemoNote, null), !cnt.wait && tab === 'wait' && /*#__PURE__*/React.createElement("div", {
    className: "dn-status-alert warn",
    style: {
      marginBottom: 12
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "info",
    size: 15
  }), /*#__PURE__*/React.createElement("span", null, "\u0E44\u0E21\u0E48\u0E21\u0E35\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E43\u0E2B\u0E49\u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34")), /*#__PURE__*/React.createElement(PcxSec, {
    title: "\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E43\u0E1A\u0E04\u0E33\u0E23\u0E49\u0E2D\u0E07\u0E25\u0E32\u0E2D\u0E2D\u0E01"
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
  }), /*#__PURE__*/React.createElement("label", {
    className: "lrq-check",
    style: {
      marginRight: 12
    }
  }, /*#__PURE__*/React.createElement("input", {
    type: "checkbox",
    checked: holdAtm,
    onChange: e => setHoldAtm(e.target.checked)
  }), "\u0E2D\u0E32\u0E22\u0E31\u0E14 ATM \u0E40\u0E21\u0E37\u0E48\u0E2D\u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34"), /*#__PURE__*/React.createElement("div", {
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
    placeholder: "\u0E43\u0E1A\u0E04\u0E33\u0E23\u0E49\u0E2D\u0E07 / \u0E17\u0E30\u0E40\u0E1A\u0E35\u0E22\u0E19 / \u0E0A\u0E37\u0E48\u0E2D-\u0E2A\u0E01\u0E38\u0E25 / \u0E2B\u0E19\u0E48\u0E27\u0E22\u2026"
  }))), selItems.length > 0 && /*#__PURE__*/React.createElement("div", {
    className: "wa-selbar"
  }, /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("b", null, selItems.length), " \u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E17\u0E35\u0E48\u0E40\u0E25\u0E37\u0E2D\u0E01"), /*#__PURE__*/React.createElement("span", {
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
  }), " \u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34\u0E17\u0E35\u0E48\u0E40\u0E25\u0E37\u0E2D\u0E01"), /*#__PURE__*/React.createElement("button", {
    className: "btn danger sm",
    onClick: () => setModal({
      items: selItems,
      decision: 'no'
    })
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "close",
    size: 12
  }), " \u0E44\u0E21\u0E48\u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34\u0E17\u0E35\u0E48\u0E40\u0E25\u0E37\u0E2D\u0E01"), /*#__PURE__*/React.createElement("button", {
    className: "btn text sm",
    onClick: () => setSel(new Set())
  }, "\u0E22\u0E01\u0E40\u0E25\u0E34\u0E01\u0E01\u0E32\u0E23\u0E40\u0E25\u0E37\u0E2D\u0E01")), /*#__PURE__*/React.createElement("div", {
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
  })), /*#__PURE__*/React.createElement("th", null, "\u0E43\u0E1A\u0E04\u0E33\u0E23\u0E49\u0E2D\u0E07"), /*#__PURE__*/React.createElement("th", null, "\u0E17\u0E30\u0E40\u0E1A\u0E35\u0E22\u0E19"), /*#__PURE__*/React.createElement("th", null, "\u0E0A\u0E37\u0E48\u0E2D-\u0E2A\u0E01\u0E38\u0E25"), /*#__PURE__*/React.createElement("th", null, "\u0E2B\u0E19\u0E48\u0E27\u0E22"), /*#__PURE__*/React.createElement("th", null, "\u0E27\u0E31\u0E19\u0E17\u0E35\u0E48\u0E02\u0E2D\u0E25\u0E32\u0E2D\u0E2D\u0E01"), /*#__PURE__*/React.createElement("th", {
    style: {
      textAlign: 'right'
    }
  }, "\u0E17\u0E38\u0E19\u0E40\u0E23\u0E37\u0E2D\u0E19\u0E2B\u0E38\u0E49\u0E19"), /*#__PURE__*/React.createElement("th", {
    style: {
      textAlign: 'right'
    }
  }, "\u0E2B\u0E19\u0E35\u0E49\u0E04\u0E07\u0E40\u0E2B\u0E25\u0E37\u0E2D"), /*#__PURE__*/React.createElement("th", null, "\u0E27\u0E31\u0E19\u0E17\u0E35\u0E48\u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34"), /*#__PURE__*/React.createElement("th", null, "\u0E2A\u0E16\u0E32\u0E19\u0E30"), /*#__PURE__*/React.createElement("th", {
    style: {
      width: 190
    }
  }, "\u0E17\u0E33\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23"))), /*#__PURE__*/React.createElement("tbody", null, shown.map(r => {
    const st = pmbPill(r.decision);
    const wait = r.decision === 'wait';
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
    }, pmbDate(r.reqDate)), /*#__PURE__*/React.createElement("td", {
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
    }), " \u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34"), /*#__PURE__*/React.createElement("button", {
      className: "btn danger sm",
      onClick: () => setModal({
        items: [r],
        decision: 'no'
      })
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "close",
      size: 12
    }), " \u0E44\u0E21\u0E48\u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34")) : /*#__PURE__*/React.createElement("span", {
      className: "muted",
      style: {
        fontSize: 11.5
      }
    }, r.reason || 'พิจารณาแล้ว')));
  }), !shown.length && /*#__PURE__*/React.createElement(PmbEmpty, {
    colSpan: 11
  })))))), modal && /*#__PURE__*/React.createElement(PmbDecisionModal, {
    items: modal.items,
    decision: modal.decision,
    title: modal.decision === 'yes' ? 'ยืนยันการอนุมัติลาออก' : 'ไม่อนุมัติลาออก',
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
      k: 'shares',
      l: 'ทุนเรือนหุ้น',
      mono: true,
      f: r => pcxMoney(r.shares)
    }],
    onClose: () => setModal(null),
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
  const [rows, setRows] = useState(() => [...PMB_NEW_SHARE_REQ, ...PMB_SHARE_REQ_ROWS].map(r => ({
    ...r,
    decision: r.decision || 'wait',
    reason: r.reason || ''
  })));
  const [tab, setTab] = useState('wait');
  const [q, setQ] = useState('');
  const [sel, setSel] = useState(() => new Set());
  const [modal, setModal] = useState(null);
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
    pmbSyncDecision(PMB_NEW_SHARE_REQ, items, decision, reason);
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
    "data-screen-label": "\u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34\u0E40\u0E1B\u0E25\u0E35\u0E48\u0E22\u0E19\u0E41\u0E1B\u0E25\u0E07\u0E04\u0E48\u0E32\u0E2B\u0E38\u0E49\u0E19"
  }, /*#__PURE__*/React.createElement(PcxHead, {
    icon: "check",
    title: "\u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34\u0E40\u0E1B\u0E25\u0E35\u0E48\u0E22\u0E19\u0E41\u0E1B\u0E25\u0E07\u0E04\u0E48\u0E32\u0E2B\u0E38\u0E49\u0E19",
    subtitle: "\u0E1B\u0E23\u0E30\u0E21\u0E27\u0E25\u0E1C\u0E25\u0E41\u0E25\u0E30\u0E08\u0E31\u0E14\u0E40\u0E01\u0E47\u0E1A \xB7 \u0E2A\u0E21\u0E32\u0E0A\u0E34\u0E01 \u2014 \u0E1E\u0E34\u0E08\u0E32\u0E23\u0E13\u0E32\u0E04\u0E33\u0E02\u0E2D\u0E40\u0E1B\u0E25\u0E35\u0E48\u0E22\u0E19\u0E41\u0E1B\u0E25\u0E07\u0E04\u0E48\u0E32\u0E2B\u0E38\u0E49\u0E19\u0E23\u0E32\u0E22\u0E40\u0E14\u0E37\u0E2D\u0E19\u0E02\u0E2D\u0E07\u0E2A\u0E21\u0E32\u0E0A\u0E34\u0E01",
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
    }), " \u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34\u0E17\u0E31\u0E49\u0E07\u0E2B\u0E21\u0E14 (", waitRows.length, ")"), /*#__PURE__*/React.createElement("button", {
      className: "btn sm",
      onClick: () => {
        onToast && onToast('กำลังเตรียมพิมพ์รายการอนุมัติเปลี่ยนแปลงค่าหุ้น…');
        setTimeout(() => window.print(), 80);
      }
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "print",
      size: 13
    }), " \u0E1E\u0E34\u0E21\u0E1E\u0E4C\u0E40\u0E2D\u0E01\u0E2A\u0E32\u0E23"))
  }), /*#__PURE__*/React.createElement(PmbDemoNote, null), /*#__PURE__*/React.createElement(PcxSec, {
    title: "\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E04\u0E33\u0E02\u0E2D\u0E40\u0E1B\u0E25\u0E35\u0E48\u0E22\u0E19\u0E41\u0E1B\u0E25\u0E07\u0E04\u0E48\u0E32\u0E2B\u0E38\u0E49\u0E19"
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
    placeholder: "\u0E40\u0E25\u0E02\u0E17\u0E35\u0E48\u0E04\u0E33\u0E02\u0E2D / \u0E17\u0E30\u0E40\u0E1A\u0E35\u0E22\u0E19 / \u0E0A\u0E37\u0E48\u0E2D-\u0E0A\u0E37\u0E48\u0E2D\u0E2A\u0E01\u0E38\u0E25\u2026"
  }))), selItems.length > 0 && /*#__PURE__*/React.createElement("div", {
    className: "wa-selbar"
  }, /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("b", null, selItems.length), " \u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E17\u0E35\u0E48\u0E40\u0E25\u0E37\u0E2D\u0E01"), /*#__PURE__*/React.createElement("span", {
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
  }), " \u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34\u0E17\u0E35\u0E48\u0E40\u0E25\u0E37\u0E2D\u0E01"), /*#__PURE__*/React.createElement("button", {
    className: "btn danger sm",
    onClick: () => setModal({
      items: selItems,
      decision: 'no'
    })
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "close",
    size: 12
  }), " \u0E44\u0E21\u0E48\u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34\u0E17\u0E35\u0E48\u0E40\u0E25\u0E37\u0E2D\u0E01"), /*#__PURE__*/React.createElement("button", {
    className: "btn text sm",
    onClick: () => setSel(new Set())
  }, "\u0E22\u0E01\u0E40\u0E25\u0E34\u0E01\u0E01\u0E32\u0E23\u0E40\u0E25\u0E37\u0E2D\u0E01")), /*#__PURE__*/React.createElement("div", {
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
  }, "\u0E40\u0E25\u0E02\u0E17\u0E35\u0E48\u0E04\u0E33\u0E02\u0E2D"), /*#__PURE__*/React.createElement("th", {
    rowSpan: 2
  }, "\u0E17\u0E30\u0E40\u0E1A\u0E35\u0E22\u0E19"), /*#__PURE__*/React.createElement("th", {
    rowSpan: 2
  }, "\u0E0A\u0E37\u0E48\u0E2D-\u0E0A\u0E37\u0E48\u0E2D\u0E2A\u0E01\u0E38\u0E25"), /*#__PURE__*/React.createElement("th", {
    rowSpan: 2
  }, "\u0E2B\u0E19\u0E48\u0E27\u0E22"), /*#__PURE__*/React.createElement("th", {
    rowSpan: 2
  }, "\u0E27\u0E31\u0E19\u0E17\u0E35\u0E48\u0E02\u0E2D"), /*#__PURE__*/React.createElement("th", {
    colSpan: 2,
    style: {
      textAlign: 'center'
    }
  }, "\u0E01\u0E48\u0E2D\u0E19\u0E40\u0E1B\u0E25\u0E35\u0E48\u0E22\u0E19\u0E41\u0E1B\u0E25\u0E07"), /*#__PURE__*/React.createElement("th", {
    colSpan: 2,
    style: {
      textAlign: 'center'
    }
  }, "\u0E2B\u0E25\u0E31\u0E07\u0E40\u0E1B\u0E25\u0E35\u0E48\u0E22\u0E19\u0E41\u0E1B\u0E25\u0E07"), /*#__PURE__*/React.createElement("th", {
    rowSpan: 2
  }, "\u0E2A\u0E16\u0E32\u0E19\u0E30"), /*#__PURE__*/React.createElement("th", {
    rowSpan: 2,
    style: {
      width: 190
    }
  }, "\u0E17\u0E33\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23")), /*#__PURE__*/React.createElement("tr", null, /*#__PURE__*/React.createElement("th", null, "\u0E2A\u0E16\u0E32\u0E19\u0E30\u0E01\u0E32\u0E23\u0E2A\u0E48\u0E07"), /*#__PURE__*/React.createElement("th", {
    style: {
      textAlign: 'right'
    }
  }, "\u0E2B\u0E38\u0E49\u0E19/\u0E40\u0E14\u0E37\u0E2D\u0E19"), /*#__PURE__*/React.createElement("th", null, "\u0E2A\u0E16\u0E32\u0E19\u0E30\u0E01\u0E32\u0E23\u0E2A\u0E48\u0E07"), /*#__PURE__*/React.createElement("th", {
    style: {
      textAlign: 'right'
    }
  }, "\u0E2B\u0E38\u0E49\u0E19/\u0E40\u0E14\u0E37\u0E2D\u0E19"))), /*#__PURE__*/React.createElement("tbody", null, shown.map(r => {
    const st = pmbPill(r.decision);
    const wait = r.decision === 'wait';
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
    }, pcxMoney(r.np)), /*#__PURE__*/React.createElement("td", null, /*#__PURE__*/React.createElement("span", {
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
    }), " \u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34"), /*#__PURE__*/React.createElement("button", {
      className: "btn danger sm",
      onClick: () => setModal({
        items: [r],
        decision: 'no'
      })
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "close",
      size: 12
    }), " \u0E44\u0E21\u0E48\u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34")) : /*#__PURE__*/React.createElement("span", {
      className: "muted",
      style: {
        fontSize: 11.5
      }
    }, r.reason || 'พิจารณาแล้ว')));
  }), !shown.length && /*#__PURE__*/React.createElement(PmbEmpty, {
    colSpan: 12
  })))))), modal && /*#__PURE__*/React.createElement(PmbDecisionModal, {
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
  const [rows, setRows] = useState(() => [...PMB_NEW_CLOSE, ...PMB_CLOSE_ROWS].map((r, i) => ({
    ...r,
    seq: i + 1,
    closed: !!r.closed
  })));
  const [sel, setSel] = useState(() => new Set([...PMB_NEW_CLOSE, ...PMB_CLOSE_ROWS].filter(r => !r.blocked && !r.closed).map(r => r.reg)));
  const [q, setQ] = useState('');
  const [confirm, setConfirm] = useState(false);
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
    // ปิดบัญชีแล้ว ส่งต่อไปหน้า "คืนค่าหุ้น" (เฉพาะรายที่มียอดทุนเรือนหุ้นในรายการ)
    selItems.forEach(r => {
      const n = PMB_NEW_CLOSE.find(c => c.reg === r.reg);
      if (n) n.closed = true;
      if (r.shares > 0 && !PMB_REFUND_ROWS.some(x => x.reg === r.reg) && !PMB_NEW_REFUND.some(x => x.reg === r.reg)) PMB_NEW_REFUND.push({
        reg: r.reg,
        name: r.name,
        unit: r.unit,
        outDate: r.outDate,
        shares: r.shares,
        wait: r.shares,
        status: 'รอถอน'
      });
    });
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
    "data-screen-label": "\u0E1B\u0E34\u0E14\u0E1A\u0E31\u0E0D\u0E0A\u0E35\u0E2A\u0E21\u0E32\u0E0A\u0E34\u0E01"
  }, /*#__PURE__*/React.createElement(PcxHead, {
    icon: "members",
    title: "\u0E1B\u0E34\u0E14\u0E1A\u0E31\u0E0D\u0E0A\u0E35\u0E2A\u0E21\u0E32\u0E0A\u0E34\u0E01",
    subtitle: "\u0E1B\u0E23\u0E30\u0E21\u0E27\u0E25\u0E1C\u0E25\u0E41\u0E25\u0E30\u0E08\u0E31\u0E14\u0E40\u0E01\u0E47\u0E1A \xB7 \u0E2A\u0E21\u0E32\u0E0A\u0E34\u0E01 \u2014 \u0E1B\u0E34\u0E14\u0E1A\u0E31\u0E0D\u0E0A\u0E35\u0E2A\u0E21\u0E32\u0E0A\u0E34\u0E01\u0E17\u0E35\u0E48\u0E25\u0E32\u0E2D\u0E2D\u0E01/\u0E1E\u0E49\u0E19\u0E2A\u0E20\u0E32\u0E1E \u0E41\u0E25\u0E30\u0E44\u0E21\u0E48\u0E21\u0E35\u0E20\u0E32\u0E23\u0E30\u0E04\u0E07\u0E40\u0E2B\u0E25\u0E37\u0E2D\u0E01\u0E31\u0E1A\u0E2A\u0E2B\u0E01\u0E23\u0E13\u0E4C",
    actions: /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("button", {
      className: "btn primary sm",
      disabled: !selItems.length,
      onClick: () => setConfirm(true)
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "check",
      size: 13
    }), " \u0E1B\u0E34\u0E14\u0E1A\u0E31\u0E0D\u0E0A\u0E35\u0E17\u0E35\u0E48\u0E40\u0E25\u0E37\u0E2D\u0E01 (", selItems.length, ")"), /*#__PURE__*/React.createElement("button", {
      className: "btn sm",
      onClick: () => {
        onToast && onToast('กำลังเตรียมพิมพ์รายชื่อปิดบัญชีสมาชิก…');
        setTimeout(() => window.print(), 80);
      }
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "print",
      size: 13
    }), " \u0E1E\u0E34\u0E21\u0E1E\u0E4C\u0E40\u0E2D\u0E01\u0E2A\u0E32\u0E23"))
  }), /*#__PURE__*/React.createElement(PmbDemoNote, null), /*#__PURE__*/React.createElement("div", {
    className: "dn-status-alert warn",
    style: {
      marginBottom: 12
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "info",
    size: 15
  }), /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("b", null, "\u0E2B\u0E21\u0E32\u0E22\u0E40\u0E2B\u0E15\u0E38"), " \u0E1A\u0E23\u0E23\u0E17\u0E31\u0E14\u0E2A\u0E35\u0E02\u0E32\u0E27\u0E40\u0E1B\u0E47\u0E19\u0E23\u0E32\u0E22\u0E0A\u0E37\u0E48\u0E2D\u0E2A\u0E21\u0E32\u0E0A\u0E34\u0E01\u0E17\u0E35\u0E48\u0E2A\u0E32\u0E21\u0E32\u0E23\u0E16\u0E1B\u0E34\u0E14\u0E1A\u0E31\u0E0D\u0E0A\u0E35\u0E44\u0E14\u0E49 \xB7 \u0E1A\u0E23\u0E23\u0E17\u0E31\u0E14\u0E2A\u0E35\u0E40\u0E17\u0E32\u0E22\u0E31\u0E07\u0E1B\u0E34\u0E14\u0E1A\u0E31\u0E0D\u0E0A\u0E35\u0E44\u0E21\u0E48\u0E44\u0E14\u0E49 \u0E40\u0E19\u0E37\u0E48\u0E2D\u0E07\u0E08\u0E32\u0E01\u0E21\u0E35\u0E20\u0E32\u0E23\u0E30\u0E01\u0E31\u0E1A\u0E2A\u0E2B\u0E01\u0E23\u0E13\u0E4C")), /*#__PURE__*/React.createElement(PcxSec, {
    title: "\u0E23\u0E32\u0E22\u0E0A\u0E37\u0E48\u0E2D\u0E2A\u0E21\u0E32\u0E0A\u0E34\u0E01\u0E17\u0E35\u0E48\u0E23\u0E2D\u0E1B\u0E34\u0E14\u0E1A\u0E31\u0E0D\u0E0A\u0E35"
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
  }, "\u0E1B\u0E34\u0E14\u0E1A\u0E31\u0E0D\u0E0A\u0E35\u0E44\u0E14\u0E49 ", rows.filter(r => !r.blocked && !r.closed).length, " \u0E04\u0E19 \xB7 \u0E15\u0E34\u0E14\u0E20\u0E32\u0E23\u0E30 ", rows.filter(r => r.blocked).length, " \u0E04\u0E19 \xB7 \u0E1B\u0E34\u0E14\u0E1A\u0E31\u0E0D\u0E0A\u0E35\u0E41\u0E25\u0E49\u0E27 ", rows.filter(r => r.closed).length, " \u0E04\u0E19"), /*#__PURE__*/React.createElement("span", {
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
    placeholder: "\u0E17\u0E30\u0E40\u0E1A\u0E35\u0E22\u0E19 / \u0E0A\u0E37\u0E48\u0E2D-\u0E2A\u0E01\u0E38\u0E25 / \u0E2A\u0E31\u0E07\u0E01\u0E31\u0E14 / \u0E2A\u0E32\u0E40\u0E2B\u0E15\u0E38\u2026"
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
  }, "\u0E25\u0E33\u0E14\u0E31\u0E1A"), /*#__PURE__*/React.createElement("th", null, "\u0E17\u0E30\u0E40\u0E1A\u0E35\u0E22\u0E19"), /*#__PURE__*/React.createElement("th", null, "\u0E0A\u0E37\u0E48\u0E2D - \u0E2A\u0E01\u0E38\u0E25"), /*#__PURE__*/React.createElement("th", null, "\u0E2A\u0E31\u0E07\u0E01\u0E31\u0E14"), /*#__PURE__*/React.createElement("th", null, "\u0E27\u0E31\u0E19\u0E17\u0E35\u0E48\u0E25\u0E32\u0E2D\u0E2D\u0E01"), /*#__PURE__*/React.createElement("th", null, "\u0E2A\u0E32\u0E40\u0E2B\u0E15\u0E38\u0E25\u0E32\u0E2D\u0E2D\u0E01"), /*#__PURE__*/React.createElement("th", null, "\u0E2A\u0E16\u0E32\u0E19\u0E30"))), /*#__PURE__*/React.createElement("tbody", null, shown.map(r => /*#__PURE__*/React.createElement("tr", {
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
  }, "\u0E1B\u0E34\u0E14\u0E1A\u0E31\u0E0D\u0E0A\u0E35\u0E41\u0E25\u0E49\u0E27") : r.blocked ? /*#__PURE__*/React.createElement("span", {
    className: "pill bad"
  }, "\u0E1B\u0E34\u0E14\u0E1A\u0E31\u0E0D\u0E0A\u0E35\u0E44\u0E21\u0E48\u0E44\u0E14\u0E49") : /*#__PURE__*/React.createElement("span", {
    className: "pill warn"
  }, "\u0E23\u0E2D\u0E1B\u0E34\u0E14\u0E1A\u0E31\u0E0D\u0E0A\u0E35"), r.blocked && r.hold && /*#__PURE__*/React.createElement("div", {
    className: "muted",
    style: {
      fontSize: 10.5,
      marginTop: 2
    }
  }, r.hold)))), !shown.length && /*#__PURE__*/React.createElement(PmbEmpty, {
    colSpan: 8
  })))))), confirm && /*#__PURE__*/React.createElement(PmbDecisionModal, {
    items: selItems,
    decision: "yes",
    title: "\u0E22\u0E37\u0E19\u0E22\u0E31\u0E19\u0E01\u0E32\u0E23\u0E1B\u0E34\u0E14\u0E1A\u0E31\u0E0D\u0E0A\u0E35\u0E2A\u0E21\u0E32\u0E0A\u0E34\u0E01",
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
function MemberResignFormPage({
  onToast
}) {
  const {
    useState
  } = React;
  const audit = pcxAudit();
  const today = pcxToday();
  const [member, setMember] = useState(null);
  const [outDate, setOutDate] = useState(today);
  const [reason, setReason] = useState(PMB_RESIGN_REASONS[0]);
  const [note, setNote] = useState('');
  const [instant, setInstant] = useState(false);
  const [holdAtm, setHoldAtm] = useState(true);
  const [savedNo, setSavedNo] = useState('');
  const [error, setError] = useState('');
  const shares = member ? Number(member.shares) || 0 : 0;
  const debts = member && member.debts ? member.debts : [];
  const debtTotal = debts.reduce((s, d) => s + pmbDebtOut(d), 0);
  const net = shares - debtTotal;
  const clear = () => {
    setMember(null);
    setOutDate(today);
    setReason(PMB_RESIGN_REASONS[0]);
    setNote('');
    setSavedNo('');
    setError('');
  };
  const doSave = () => {
    if (!member) {
      setError('กรุณาเลือกทะเบียนสมาชิกก่อนบันทึก');
      return;
    }
    if (!outDate) {
      setError('กรุณาระบุวันที่ลาออก');
      return;
    }
    setError('');
    const no = pmbNo('69');
    setSavedNo(no);
    PMB_NEW_RESIGN.unshift({
      doc: no,
      reg: member.code,
      name: member.name,
      unit: member.dept || '—',
      reqDate: outDate,
      shares,
      debt: debtTotal,
      decision: instant ? 'yes' : 'wait',
      apprDate: instant ? pmbDate(today) : ''
    });
    if (instant && !PMB_CLOSE_ROWS.some(c => c.reg === member.code) && !PMB_NEW_CLOSE.some(c => c.reg === member.code)) PMB_NEW_CLOSE.push({
      reg: member.code,
      name: member.name,
      unit: member.dept || '—',
      outDate,
      reason,
      shares,
      blocked: debtTotal > 0,
      hold: debtTotal > 0 ? 'มีหนี้คงเหลือ ' + pcxMoney(debtTotal) + ' บาท' : undefined
    });
    audit && audit.log && audit.log({
      action: 'create',
      module: 'ประมวลผลและจัดเก็บ — ใบลาออก',
      target: member.code + ' · ' + member.name,
      summary: no + ' · ลาออก ' + pmbDate(outDate) + ' · ' + reason + (instant ? ' · อนุมัติทันที' : ''),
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
        after: holdAtm ? 'อายัด' : 'ไม่อายัด'
      }]
    });
    onToast && onToast('บันทึกใบลาออกเลขที่ ' + no + ' เรียบร้อยแล้ว');
  };
  return /*#__PURE__*/React.createElement("div", {
    "data-screen-label": "\u0E43\u0E1A\u0E25\u0E32\u0E2D\u0E2D\u0E01"
  }, /*#__PURE__*/React.createElement(PcxHead, {
    icon: "edit",
    title: "\u0E43\u0E1A\u0E25\u0E32\u0E2D\u0E2D\u0E01",
    subtitle: "\u0E1B\u0E23\u0E30\u0E21\u0E27\u0E25\u0E1C\u0E25\u0E41\u0E25\u0E30\u0E08\u0E31\u0E14\u0E40\u0E01\u0E47\u0E1A \xB7 \u0E2A\u0E21\u0E32\u0E0A\u0E34\u0E01 \u2014 \u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01\u0E43\u0E1A\u0E04\u0E33\u0E23\u0E49\u0E2D\u0E07\u0E25\u0E32\u0E2D\u0E2D\u0E01\u0E08\u0E32\u0E01\u0E01\u0E32\u0E23\u0E40\u0E1B\u0E47\u0E19\u0E2A\u0E21\u0E32\u0E0A\u0E34\u0E01",
    actions: /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("button", {
      className: "btn primary sm",
      onClick: doSave
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "check",
      size: 13
    }), " \u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01"), /*#__PURE__*/React.createElement("button", {
      className: "btn sm",
      onClick: clear
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "refresh",
      size: 13
    }), " \u0E25\u0E49\u0E32\u0E07\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25"), /*#__PURE__*/React.createElement("button", {
      className: "btn sm",
      onClick: () => {
        onToast && onToast('กำลังเตรียมพิมพ์ใบลาออก…');
        setTimeout(() => window.print(), 80);
      }
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "print",
      size: 13
    }), " \u0E1E\u0E34\u0E21\u0E1E\u0E4C\u0E40\u0E2D\u0E01\u0E2A\u0E32\u0E23"))
  }), /*#__PURE__*/React.createElement(PmbDemoNote, null, "สมาชิกตัวอย่างที่ค้นหาได้: M-900001 · M-900002 · M-900003 (สมาชิกสาธิตอื่นของต้นแบบใช้ได้เหมือนเดิม)"), error && /*#__PURE__*/React.createElement("div", {
    className: "sr-error",
    style: {
      marginBottom: 12
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "info",
    size: 14
  }), " ", error), savedNo && /*#__PURE__*/React.createElement("div", {
    className: "dn-status-alert",
    style: {
      marginBottom: 12
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "check",
    size: 15
  }), /*#__PURE__*/React.createElement("span", null, "\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01\u0E43\u0E1A\u0E25\u0E32\u0E2D\u0E2D\u0E01\u0E40\u0E25\u0E02\u0E17\u0E35\u0E48 ", /*#__PURE__*/React.createElement("b", {
    className: "mono"
  }, savedNo), " \u0E41\u0E25\u0E49\u0E27 ", instant ? '· อนุมัติทันที' : '· รออนุมัติ')), /*#__PURE__*/React.createElement(PcxSec, {
    title: "\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E43\u0E1A\u0E25\u0E32\u0E2D\u0E2D\u0E01"
  }, /*#__PURE__*/React.createElement("div", {
    className: "icr-strip"
  }, /*#__PURE__*/React.createElement(PcxFld, {
    label: "\u0E40\u0E25\u0E02\u0E17\u0E35\u0E48\u0E40\u0E2D\u0E01\u0E2A\u0E32\u0E23",
    w: 160
  }, /*#__PURE__*/React.createElement(PcxRO, {
    value: savedNo,
    mono: true,
    placeholder: "(\u0E23\u0E30\u0E1A\u0E1A\u0E2D\u0E2D\u0E01\u0E40\u0E25\u0E02\u0E40\u0E21\u0E37\u0E48\u0E2D\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01)"
  })), /*#__PURE__*/React.createElement(PcxFld, {
    label: "\u0E27\u0E31\u0E19\u0E17\u0E35\u0E48\u0E17\u0E33\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23",
    w: 140
  }, /*#__PURE__*/React.createElement(PcxRO, {
    value: pmbDate(today),
    mono: true
  })), /*#__PURE__*/React.createElement(PcxFld, {
    label: "\u0E1C\u0E39\u0E49\u0E17\u0E33\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23",
    w: 150
  }, /*#__PURE__*/React.createElement(PcxRO, {
    value: PMB_USER()
  })), /*#__PURE__*/React.createElement(PcxFld, {
    label: "\u0E17\u0E30\u0E40\u0E1A\u0E35\u0E22\u0E19",
    w: 260,
    required: true
  }, /*#__PURE__*/React.createElement(MemberSearchField, {
    member: member,
    source: PMB_MEMBERS(),
    onPick: m => {
      setMember(m);
      setSavedNo('');
      setError('');
    },
    title: "\u0E04\u0E49\u0E19\u0E2B\u0E32\u0E2A\u0E21\u0E32\u0E0A\u0E34\u0E01 \u2014 \u0E43\u0E1A\u0E25\u0E32\u0E2D\u0E2D\u0E01"
  })), /*#__PURE__*/React.createElement(PcxFld, {
    label: "\u0E0A\u0E37\u0E48\u0E2D-\u0E0A\u0E37\u0E48\u0E2D\u0E2A\u0E01\u0E38\u0E25",
    grow: true,
    w: 200
  }, /*#__PURE__*/React.createElement(PcxRO, {
    value: member ? member.name : '',
    placeholder: "(\u0E40\u0E25\u0E37\u0E2D\u0E01\u0E2A\u0E21\u0E32\u0E0A\u0E34\u0E01)"
  })), /*#__PURE__*/React.createElement(PcxFld, {
    label: "\u0E2A\u0E31\u0E07\u0E01\u0E31\u0E14",
    grow: true,
    w: 200
  }, /*#__PURE__*/React.createElement(PcxRO, {
    value: member ? member.dept || '—' : ''
  }))), /*#__PURE__*/React.createElement("div", {
    className: "icr-strip",
    style: {
      marginTop: 10
    }
  }, /*#__PURE__*/React.createElement(PcxFld, {
    label: "\u0E27\u0E31\u0E19\u0E17\u0E35\u0E48\u0E25\u0E32\u0E2D\u0E2D\u0E01",
    w: 165,
    required: true
  }, /*#__PURE__*/React.createElement("input", {
    className: "cfg-input",
    type: "date",
    value: outDate,
    onChange: e => {
      setOutDate(e.target.value);
      setError('');
    }
  })), /*#__PURE__*/React.createElement(PcxFld, {
    label: "\u0E2A\u0E32\u0E40\u0E2B\u0E15\u0E38\u0E25\u0E32\u0E2D\u0E2D\u0E01",
    w: 230
  }, /*#__PURE__*/React.createElement("select", {
    className: "cfg-input",
    value: reason,
    onChange: e => setReason(e.target.value)
  }, PMB_RESIGN_REASONS.map(r => /*#__PURE__*/React.createElement("option", {
    key: r,
    value: r
  }, r)))), /*#__PURE__*/React.createElement(PcxFld, {
    label: "\u0E01\u0E32\u0E23\u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34",
    w: 170
  }, /*#__PURE__*/React.createElement("label", {
    className: "lrq-check"
  }, /*#__PURE__*/React.createElement("input", {
    type: "checkbox",
    checked: instant,
    onChange: e => setInstant(e.target.checked)
  }), " \u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34\u0E17\u0E31\u0E19\u0E17\u0E35")), /*#__PURE__*/React.createElement(PcxFld, {
    label: "\u0E1A\u0E31\u0E15\u0E23 ATM",
    w: 150
  }, /*#__PURE__*/React.createElement("label", {
    className: "lrq-check"
  }, /*#__PURE__*/React.createElement("input", {
    type: "checkbox",
    checked: holdAtm,
    onChange: e => setHoldAtm(e.target.checked)
  }), " \u0E2D\u0E32\u0E22\u0E31\u0E14 ATM"))), /*#__PURE__*/React.createElement("div", {
    style: {
      marginTop: 12
    }
  }, /*#__PURE__*/React.createElement("label", {
    className: "lt-modal-label"
  }, "\u0E2B\u0E21\u0E32\u0E22\u0E40\u0E2B\u0E15\u0E38"), /*#__PURE__*/React.createElement("textarea", {
    className: "cfg-input",
    rows: 3,
    value: note,
    maxLength: 400,
    onChange: e => setNote(e.target.value),
    placeholder: "\u0E23\u0E32\u0E22\u0E25\u0E30\u0E40\u0E2D\u0E35\u0E22\u0E14\u0E40\u0E1E\u0E34\u0E48\u0E21\u0E40\u0E15\u0E34\u0E21\u0E02\u0E2D\u0E07\u0E04\u0E33\u0E23\u0E49\u0E2D\u0E07\u0E25\u0E32\u0E2D\u0E2D\u0E01"
  }))), /*#__PURE__*/React.createElement(PcxSec, {
    title: "\u0E20\u0E32\u0E23\u0E30\u0E04\u0E07\u0E40\u0E2B\u0E25\u0E37\u0E2D\u0E01\u0E31\u0E1A\u0E2A\u0E2B\u0E01\u0E23\u0E13\u0E4C",
    style: {
      marginTop: 12
    }
  }, /*#__PURE__*/React.createElement(PmbTotals, {
    items: [{
      label: 'ทุนเรือนหุ้น',
      value: pcxMoney(shares)
    }, {
      label: 'หนี้คงเหลือรวม',
      value: pcxMoney(debtTotal),
      danger: debtTotal > 0
    }, {
      label: 'คงเหลือสุทธิ',
      value: pcxMoney(net),
      w: 180
    }, {
      label: 'จำนวนสัญญาคงเหลือ',
      value: debts.length + ' สัญญา',
      w: 150
    }]
  }), /*#__PURE__*/React.createElement("div", {
    className: "table-wrap",
    style: {
      marginTop: 12
    }
  }, /*#__PURE__*/React.createElement("div", {
    className: "table-scroll"
  }, /*#__PURE__*/React.createElement("table", {
    className: "tbl",
    style: {
      fontSize: 12
    }
  }, /*#__PURE__*/React.createElement("thead", null, /*#__PURE__*/React.createElement("tr", null, /*#__PURE__*/React.createElement("th", null, "\u0E40\u0E25\u0E02\u0E17\u0E35\u0E48\u0E2A\u0E31\u0E0D\u0E0D\u0E32"), /*#__PURE__*/React.createElement("th", null, "\u0E1B\u0E23\u0E30\u0E40\u0E20\u0E17\u0E40\u0E07\u0E34\u0E19\u0E01\u0E39\u0E49"), /*#__PURE__*/React.createElement("th", {
    style: {
      textAlign: 'right'
    }
  }, "\u0E40\u0E07\u0E34\u0E19\u0E15\u0E49\u0E19\u0E04\u0E07\u0E40\u0E2B\u0E25\u0E37\u0E2D"), /*#__PURE__*/React.createElement("th", {
    style: {
      textAlign: 'right'
    }
  }, "\u0E14\u0E2D\u0E01\u0E40\u0E1A\u0E35\u0E49\u0E22\u0E04\u0E49\u0E32\u0E07"), /*#__PURE__*/React.createElement("th", null, "\u0E2A\u0E16\u0E32\u0E19\u0E30"))), /*#__PURE__*/React.createElement("tbody", null, debts.map(d => /*#__PURE__*/React.createElement("tr", {
    key: d.contractNo
  }, /*#__PURE__*/React.createElement("td", {
    className: "mono"
  }, d.contractNo), /*#__PURE__*/React.createElement("td", null, d.type || d.loanType || '—'), /*#__PURE__*/React.createElement("td", {
    className: "mono",
    style: {
      textAlign: 'right'
    }
  }, pcxMoney(pmbDebtOut(d))), /*#__PURE__*/React.createElement("td", {
    className: "mono",
    style: {
      textAlign: 'right'
    }
  }, pcxMoney(d.interestDue || 0)), /*#__PURE__*/React.createElement("td", null, d.status || 'ปกติ'))), !debts.length && /*#__PURE__*/React.createElement(PmbEmpty, {
    colSpan: 5,
    label: member ? 'ไม่มีสัญญาคงเหลือ' : 'เลือกสมาชิกเพื่อแสดงภาระคงเหลือ'
  })))))));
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
  const pick = m => {
    setMember(m);
    setSavedNo('');
    setError('');
    setFromUnit(m && m.dept ? m.dept : '');
  };
  const clear = () => {
    setMember(null);
    setFromUnit('');
    setToUnit('');
    setEffDate(today);
    setNote('');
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
    setError('');
    const no = pmbNo('69');
    setSavedNo(no);
    setRows(rs => [{
      doc: no,
      reg: member.code,
      name: member.name,
      from: fromUnit || '—',
      to: toUnit,
      reqDate: effDate,
      decision: instant ? 'yes' : 'wait'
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
    onToast && onToast(decision === 'yes' ? 'อนุมัติย้ายสังกัดเรียบร้อยแล้ว' : 'บันทึกผลไม่อนุมัติแล้ว');
  };
  return /*#__PURE__*/React.createElement("div", {
    "data-screen-label": "\u0E43\u0E1A\u0E22\u0E49\u0E32\u0E22\u0E2A\u0E31\u0E07\u0E01\u0E31\u0E14"
  }, /*#__PURE__*/React.createElement(PcxHead, {
    icon: "members",
    title: "\u0E43\u0E1A\u0E22\u0E49\u0E32\u0E22\u0E2A\u0E31\u0E07\u0E01\u0E31\u0E14",
    subtitle: "\u0E1B\u0E23\u0E30\u0E21\u0E27\u0E25\u0E1C\u0E25\u0E41\u0E25\u0E30\u0E08\u0E31\u0E14\u0E40\u0E01\u0E47\u0E1A \xB7 \u0E2A\u0E21\u0E32\u0E0A\u0E34\u0E01 \u2014 \u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01\u0E04\u0E33\u0E02\u0E2D\u0E22\u0E49\u0E32\u0E22\u0E2A\u0E31\u0E07\u0E01\u0E31\u0E14/\u0E2B\u0E19\u0E48\u0E27\u0E22\u0E07\u0E32\u0E19\u0E02\u0E2D\u0E07\u0E2A\u0E21\u0E32\u0E0A\u0E34\u0E01",
    actions: /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("button", {
      className: "btn primary sm",
      onClick: doSave
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "check",
      size: 13
    }), " \u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01"), /*#__PURE__*/React.createElement("button", {
      className: "btn sm",
      onClick: clear
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "refresh",
      size: 13
    }), " \u0E25\u0E49\u0E32\u0E07\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25"), /*#__PURE__*/React.createElement("button", {
      className: "btn sm",
      onClick: () => {
        onToast && onToast('กำลังเตรียมพิมพ์ใบย้ายสังกัด…');
        setTimeout(() => window.print(), 80);
      }
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "print",
      size: 13
    }), " \u0E1E\u0E34\u0E21\u0E1E\u0E4C\u0E40\u0E2D\u0E01\u0E2A\u0E32\u0E23"))
  }), /*#__PURE__*/React.createElement(PmbDemoNote, null, "สมาชิกตัวอย่างที่ค้นหาได้: M-900001 · M-900002 · M-900003 (สมาชิกสาธิตอื่นของต้นแบบใช้ได้เหมือนเดิม)"), error && /*#__PURE__*/React.createElement("div", {
    className: "sr-error",
    style: {
      marginBottom: 12
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "info",
    size: 14
  }), " ", error), /*#__PURE__*/React.createElement(PcxSec, {
    title: "\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E43\u0E1A\u0E22\u0E49\u0E32\u0E22\u0E2A\u0E31\u0E07\u0E01\u0E31\u0E14"
  }, /*#__PURE__*/React.createElement("div", {
    className: "icr-strip"
  }, /*#__PURE__*/React.createElement(PcxFld, {
    label: "\u0E40\u0E25\u0E02\u0E17\u0E35\u0E48\u0E04\u0E33\u0E02\u0E2D",
    w: 160
  }, /*#__PURE__*/React.createElement(PcxRO, {
    value: savedNo,
    mono: true,
    placeholder: "(\u0E23\u0E30\u0E1A\u0E1A\u0E2D\u0E2D\u0E01\u0E40\u0E25\u0E02\u0E40\u0E21\u0E37\u0E48\u0E2D\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01)"
  })), /*#__PURE__*/React.createElement(PcxFld, {
    label: "\u0E27\u0E31\u0E19\u0E17\u0E35\u0E48\u0E17\u0E33\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23",
    w: 140
  }, /*#__PURE__*/React.createElement(PcxRO, {
    value: pmbDate(today),
    mono: true
  })), /*#__PURE__*/React.createElement(PcxFld, {
    label: "\u0E1C\u0E39\u0E49\u0E17\u0E33\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23",
    w: 150
  }, /*#__PURE__*/React.createElement(PcxRO, {
    value: PMB_USER()
  })), /*#__PURE__*/React.createElement(PcxFld, {
    label: "\u0E17\u0E30\u0E40\u0E1A\u0E35\u0E22\u0E19",
    w: 260,
    required: true
  }, /*#__PURE__*/React.createElement(MemberSearchField, {
    member: member,
    source: PMB_MEMBERS(),
    onPick: pick,
    title: "\u0E04\u0E49\u0E19\u0E2B\u0E32\u0E2A\u0E21\u0E32\u0E0A\u0E34\u0E01 \u2014 \u0E43\u0E1A\u0E22\u0E49\u0E32\u0E22\u0E2A\u0E31\u0E07\u0E01\u0E31\u0E14"
  })), /*#__PURE__*/React.createElement(PcxFld, {
    label: "\u0E0A\u0E37\u0E48\u0E2D-\u0E2A\u0E01\u0E38\u0E25",
    grow: true,
    w: 200
  }, /*#__PURE__*/React.createElement(PcxRO, {
    value: member ? member.name : '',
    placeholder: "(\u0E40\u0E25\u0E37\u0E2D\u0E01\u0E2A\u0E21\u0E32\u0E0A\u0E34\u0E01)"
  }))), /*#__PURE__*/React.createElement("div", {
    className: "icr-strip",
    style: {
      marginTop: 10
    }
  }, /*#__PURE__*/React.createElement(PcxFld, {
    label: "\u0E2A\u0E31\u0E07\u0E01\u0E31\u0E14\u0E40\u0E14\u0E34\u0E21",
    w: 280
  }, /*#__PURE__*/React.createElement(PcxRO, {
    value: fromUnit,
    placeholder: "(\u0E15\u0E32\u0E21\u0E17\u0E30\u0E40\u0E1A\u0E35\u0E22\u0E19\u0E2A\u0E21\u0E32\u0E0A\u0E34\u0E01)"
  })), /*#__PURE__*/React.createElement(PcxFld, {
    label: "\u0E2A\u0E31\u0E07\u0E01\u0E31\u0E14\u0E43\u0E2B\u0E21\u0E48",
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
  }, "\u2014 \u0E40\u0E25\u0E37\u0E2D\u0E01\u0E2A\u0E31\u0E07\u0E01\u0E31\u0E14\u0E43\u0E2B\u0E21\u0E48 \u2014"), PMB_UNITS.map(u => /*#__PURE__*/React.createElement("option", {
    key: u,
    value: u
  }, u)))), /*#__PURE__*/React.createElement(PcxFld, {
    label: "\u0E27\u0E31\u0E19\u0E17\u0E35\u0E48\u0E21\u0E35\u0E1C\u0E25",
    w: 165,
    required: true
  }, /*#__PURE__*/React.createElement("input", {
    className: "cfg-input",
    type: "date",
    value: effDate,
    onChange: e => setEffDate(e.target.value)
  })), /*#__PURE__*/React.createElement(PcxFld, {
    label: "\u0E01\u0E32\u0E23\u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34",
    w: 170
  }, /*#__PURE__*/React.createElement("label", {
    className: "lrq-check"
  }, /*#__PURE__*/React.createElement("input", {
    type: "checkbox",
    checked: instant,
    onChange: e => setInstant(e.target.checked)
  }), " \u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34\u0E17\u0E31\u0E19\u0E17\u0E35"))), /*#__PURE__*/React.createElement("div", {
    style: {
      marginTop: 12
    }
  }, /*#__PURE__*/React.createElement("label", {
    className: "lt-modal-label"
  }, "\u0E2B\u0E21\u0E32\u0E22\u0E40\u0E2B\u0E15\u0E38"), /*#__PURE__*/React.createElement("textarea", {
    className: "cfg-input",
    rows: 3,
    value: note,
    maxLength: 400,
    onChange: e => setNote(e.target.value),
    placeholder: "\u0E40\u0E0A\u0E48\u0E19 \u0E04\u0E33\u0E2A\u0E31\u0E48\u0E07\u0E22\u0E49\u0E32\u0E22\u0E40\u0E25\u0E02\u0E17\u0E35\u0E48 / \u0E2B\u0E19\u0E48\u0E27\u0E22\u0E07\u0E32\u0E19\u0E15\u0E49\u0E19\u0E2A\u0E31\u0E07\u0E01\u0E31\u0E14\u0E43\u0E2B\u0E21\u0E48"
  }))), /*#__PURE__*/React.createElement(PcxSec, {
    title: "\u0E04\u0E33\u0E02\u0E2D\u0E22\u0E49\u0E32\u0E22\u0E2A\u0E31\u0E07\u0E01\u0E31\u0E14\u0E25\u0E48\u0E32\u0E2A\u0E38\u0E14",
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
  }, /*#__PURE__*/React.createElement("thead", null, /*#__PURE__*/React.createElement("tr", null, /*#__PURE__*/React.createElement("th", null, "\u0E40\u0E25\u0E02\u0E17\u0E35\u0E48\u0E04\u0E33\u0E02\u0E2D"), /*#__PURE__*/React.createElement("th", null, "\u0E17\u0E30\u0E40\u0E1A\u0E35\u0E22\u0E19"), /*#__PURE__*/React.createElement("th", null, "\u0E0A\u0E37\u0E48\u0E2D-\u0E2A\u0E01\u0E38\u0E25"), /*#__PURE__*/React.createElement("th", null, "\u0E2A\u0E31\u0E07\u0E01\u0E31\u0E14\u0E40\u0E14\u0E34\u0E21"), /*#__PURE__*/React.createElement("th", null, "\u0E2A\u0E31\u0E07\u0E01\u0E31\u0E14\u0E43\u0E2B\u0E21\u0E48"), /*#__PURE__*/React.createElement("th", null, "\u0E27\u0E31\u0E19\u0E17\u0E35\u0E48\u0E21\u0E35\u0E1C\u0E25"), /*#__PURE__*/React.createElement("th", null, "\u0E2A\u0E16\u0E32\u0E19\u0E30"), /*#__PURE__*/React.createElement("th", {
    style: {
      width: 190
    }
  }, "\u0E17\u0E33\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23"))), /*#__PURE__*/React.createElement("tbody", null, rows.map(r => {
    const st = pmbPill(r.decision);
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
      onClick: () => decide(r.doc, 'yes')
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "check",
      size: 12
    }), " \u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34"), /*#__PURE__*/React.createElement("button", {
      className: "btn danger sm",
      onClick: () => decide(r.doc, 'no')
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "close",
      size: 12
    }), " \u0E44\u0E21\u0E48\u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34")) : /*#__PURE__*/React.createElement("span", {
      className: "muted",
      style: {
        fontSize: 11.5
      }
    }, "\u0E1E\u0E34\u0E08\u0E32\u0E23\u0E13\u0E32\u0E41\u0E25\u0E49\u0E27")));
  }), !rows.length && /*#__PURE__*/React.createElement(PmbEmpty, {
    colSpan: 8
  })))))));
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
  const [history, setHistory] = useState([]);
  const share = member && member.shares && member.shares.length ? member.shares[0] : null;
  const curStatus = share ? share.sendStatus === 'ปกติ' ? 'ส่งหุ้นปกติ' : 'งดส่งหุ้นรายเดือน' : 'ส่งหุ้นปกติ';
  const curPerMonth = share ? Number(share.perMonth) || 0 : member ? 0 : 0;
  const shareCapital = member ? Number(member.shares) || (share ? Number(share.shareValue) || 0 : 0) : 0;
  const term = share ? share.term : 0;
  const pick = m => {
    setMember(m);
    setSavedNo('');
    setError('');
    const s = m && m.shares && m.shares.length ? m.shares[0] : null;
    setNewStatus(s && s.sendStatus !== 'ปกติ' ? 'งดส่งหุ้นรายเดือน' : 'ส่งหุ้นปกติ');
    setNewPerMonth(s ? String(Number(s.perMonth) || 0) : '');
  };
  const clear = () => {
    setMember(null);
    setNewPerMonth('');
    setNote('');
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
    setError('');
    const no = pmbNo('69');
    setSavedNo(no);
    PMB_NEW_SHARE_REQ.unshift({
      doc: no,
      reg: member.code,
      name: member.name,
      unit: member.dept || '—',
      reqDate: today,
      os: curStatus,
      op: curPerMonth,
      ns: newStatus,
      np,
      decision: instant ? 'yes' : 'wait',
      reason: ''
    });
    setHistory(h => [{
      doc: no,
      capital: shareCapital,
      term,
      perMonth: np,
      status: newStatus,
      note: note || '—'
    }, ...h]);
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
    "data-screen-label": "\u0E43\u0E1A\u0E40\u0E1B\u0E25\u0E35\u0E48\u0E22\u0E19\u0E41\u0E1B\u0E25\u0E07\u0E04\u0E48\u0E32\u0E2B\u0E38\u0E49\u0E19"
  }, /*#__PURE__*/React.createElement(PcxHead, {
    icon: "shares",
    title: "\u0E43\u0E1A\u0E40\u0E1B\u0E25\u0E35\u0E48\u0E22\u0E19\u0E41\u0E1B\u0E25\u0E07\u0E04\u0E48\u0E32\u0E2B\u0E38\u0E49\u0E19",
    subtitle: "\u0E1B\u0E23\u0E30\u0E21\u0E27\u0E25\u0E1C\u0E25\u0E41\u0E25\u0E30\u0E08\u0E31\u0E14\u0E40\u0E01\u0E47\u0E1A \xB7 \u0E2A\u0E21\u0E32\u0E0A\u0E34\u0E01 \u2014 \u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01\u0E04\u0E33\u0E02\u0E2D\u0E40\u0E1B\u0E25\u0E35\u0E48\u0E22\u0E19\u0E41\u0E1B\u0E25\u0E07\u0E04\u0E48\u0E32\u0E2B\u0E38\u0E49\u0E19\u0E23\u0E32\u0E22\u0E40\u0E14\u0E37\u0E2D\u0E19 / \u0E07\u0E14\u0E2A\u0E48\u0E07\u0E2B\u0E38\u0E49\u0E19",
    actions: /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("button", {
      className: "btn primary sm",
      onClick: doSave
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "check",
      size: 13
    }), " \u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01"), /*#__PURE__*/React.createElement("button", {
      className: "btn sm",
      onClick: clear
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "refresh",
      size: 13
    }), " \u0E25\u0E49\u0E32\u0E07\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25"), /*#__PURE__*/React.createElement("button", {
      className: "btn sm",
      onClick: () => {
        onToast && onToast('กำลังเตรียมพิมพ์ใบเปลี่ยนแปลงค่าหุ้น…');
        setTimeout(() => window.print(), 80);
      }
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "print",
      size: 13
    }), " \u0E1E\u0E34\u0E21\u0E1E\u0E4C\u0E40\u0E2D\u0E01\u0E2A\u0E32\u0E23"))
  }), /*#__PURE__*/React.createElement(PmbDemoNote, null, "สมาชิกตัวอย่างที่ค้นหาได้: M-900001 · M-900002 · M-900003 (สมาชิกสาธิตอื่นของต้นแบบใช้ได้เหมือนเดิม)"), error && /*#__PURE__*/React.createElement("div", {
    className: "sr-error",
    style: {
      marginBottom: 12
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "info",
    size: 14
  }), " ", error), /*#__PURE__*/React.createElement(PcxSec, {
    title: "\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E43\u0E1A\u0E40\u0E1B\u0E25\u0E35\u0E48\u0E22\u0E19\u0E41\u0E1B\u0E25\u0E07\u0E04\u0E48\u0E32\u0E2B\u0E38\u0E49\u0E19"
  }, /*#__PURE__*/React.createElement("div", {
    className: "icr-strip"
  }, /*#__PURE__*/React.createElement(PcxFld, {
    label: "\u0E40\u0E25\u0E02\u0E17\u0E35\u0E48\u0E40\u0E2D\u0E01\u0E2A\u0E32\u0E23",
    w: 160
  }, /*#__PURE__*/React.createElement(PcxRO, {
    value: savedNo,
    mono: true,
    placeholder: "(\u0E23\u0E30\u0E1A\u0E1A\u0E2D\u0E2D\u0E01\u0E40\u0E25\u0E02\u0E40\u0E21\u0E37\u0E48\u0E2D\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01)"
  })), /*#__PURE__*/React.createElement(PcxFld, {
    label: "\u0E27\u0E31\u0E19\u0E17\u0E35\u0E48\u0E40\u0E1B\u0E25\u0E35\u0E48\u0E22\u0E19",
    w: 140
  }, /*#__PURE__*/React.createElement(PcxRO, {
    value: pmbDate(today),
    mono: true
  })), /*#__PURE__*/React.createElement(PcxFld, {
    label: "\u0E1C\u0E39\u0E49\u0E17\u0E33\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23",
    w: 150
  }, /*#__PURE__*/React.createElement(PcxRO, {
    value: PMB_USER()
  })), /*#__PURE__*/React.createElement(PcxFld, {
    label: "\u0E17\u0E30\u0E40\u0E1A\u0E35\u0E22\u0E19",
    w: 260,
    required: true
  }, /*#__PURE__*/React.createElement(MemberSearchField, {
    member: member,
    source: PMB_MEMBERS(),
    onPick: pick,
    title: "\u0E04\u0E49\u0E19\u0E2B\u0E32\u0E2A\u0E21\u0E32\u0E0A\u0E34\u0E01 \u2014 \u0E43\u0E1A\u0E40\u0E1B\u0E25\u0E35\u0E48\u0E22\u0E19\u0E41\u0E1B\u0E25\u0E07\u0E04\u0E48\u0E32\u0E2B\u0E38\u0E49\u0E19"
  })), /*#__PURE__*/React.createElement(PcxFld, {
    label: "\u0E0A\u0E37\u0E48\u0E2D-\u0E0A\u0E37\u0E48\u0E2D\u0E2A\u0E01\u0E38\u0E25",
    grow: true,
    w: 200
  }, /*#__PURE__*/React.createElement(PcxRO, {
    value: member ? member.name : '',
    placeholder: "(\u0E40\u0E25\u0E37\u0E2D\u0E01\u0E2A\u0E21\u0E32\u0E0A\u0E34\u0E01)"
  })), /*#__PURE__*/React.createElement(PcxFld, {
    label: "\u0E2B\u0E19\u0E48\u0E27\u0E22",
    grow: true,
    w: 180
  }, /*#__PURE__*/React.createElement(PcxRO, {
    value: member ? member.dept || '—' : ''
  })), /*#__PURE__*/React.createElement(PcxFld, {
    label: "\u0E01\u0E32\u0E23\u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34",
    w: 150
  }, /*#__PURE__*/React.createElement("label", {
    className: "lrq-check"
  }, /*#__PURE__*/React.createElement("input", {
    type: "checkbox",
    checked: instant,
    onChange: e => setInstant(e.target.checked)
  }), " \u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34\u0E17\u0E31\u0E19\u0E17\u0E35")))), /*#__PURE__*/React.createElement(PcxSec, {
    title: "\u0E23\u0E32\u0E22\u0E25\u0E30\u0E40\u0E2D\u0E35\u0E22\u0E14\u0E2B\u0E38\u0E49\u0E19",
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
    title: "\u0E23\u0E32\u0E22\u0E25\u0E30\u0E40\u0E2D\u0E35\u0E22\u0E14\u0E01\u0E32\u0E23\u0E40\u0E1B\u0E25\u0E35\u0E48\u0E22\u0E19\u0E41\u0E1B\u0E25\u0E07",
    style: {
      marginTop: 12
    }
  }, /*#__PURE__*/React.createElement("div", {
    className: "icr-strip"
  }, /*#__PURE__*/React.createElement(PcxFld, {
    label: "\u0E01\u0E48\u0E2D\u0E19\u0E40\u0E1B\u0E25\u0E35\u0E48\u0E22\u0E19\u0E41\u0E1B\u0E25\u0E07 \u2014 \u0E2A\u0E16\u0E32\u0E19\u0E30\u0E01\u0E32\u0E23\u0E2A\u0E48\u0E07",
    w: 230
  }, /*#__PURE__*/React.createElement(PcxRO, {
    value: member ? curStatus : ''
  })), /*#__PURE__*/React.createElement(PcxFld, {
    label: "\u0E01\u0E48\u0E2D\u0E19\u0E40\u0E1B\u0E25\u0E35\u0E48\u0E22\u0E19\u0E41\u0E1B\u0E25\u0E07 \u2014 \u0E2B\u0E38\u0E49\u0E19/\u0E40\u0E14\u0E37\u0E2D\u0E19",
    w: 200
  }, /*#__PURE__*/React.createElement(PcxRO, {
    value: pcxMoney(curPerMonth),
    num: true,
    mono: true
  })), /*#__PURE__*/React.createElement(PcxFld, {
    label: "\u0E2B\u0E25\u0E31\u0E07\u0E40\u0E1B\u0E25\u0E35\u0E48\u0E22\u0E19\u0E41\u0E1B\u0E25\u0E07 \u2014 \u0E2A\u0E16\u0E32\u0E19\u0E30\u0E01\u0E32\u0E23\u0E2A\u0E48\u0E07",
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
    label: "\u0E2B\u0E25\u0E31\u0E07\u0E40\u0E1B\u0E25\u0E35\u0E48\u0E22\u0E19\u0E41\u0E1B\u0E25\u0E07 \u2014 \u0E2B\u0E38\u0E49\u0E19/\u0E40\u0E14\u0E37\u0E2D\u0E19",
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
  }, "\u0E2B\u0E21\u0E32\u0E22\u0E40\u0E2B\u0E15\u0E38"), /*#__PURE__*/React.createElement("textarea", {
    className: "cfg-input",
    rows: 3,
    value: note,
    maxLength: 400,
    onChange: e => setNote(e.target.value),
    placeholder: "\u0E40\u0E2B\u0E15\u0E38\u0E1C\u0E25\u0E01\u0E32\u0E23\u0E40\u0E1B\u0E25\u0E35\u0E48\u0E22\u0E19\u0E41\u0E1B\u0E25\u0E07\u0E04\u0E48\u0E32\u0E2B\u0E38\u0E49\u0E19"
  }))), /*#__PURE__*/React.createElement(PcxSec, {
    title: "\u0E1B\u0E23\u0E30\u0E27\u0E31\u0E15\u0E34\u0E01\u0E32\u0E23\u0E40\u0E1B\u0E25\u0E35\u0E48\u0E22\u0E19\u0E41\u0E1B\u0E25\u0E07",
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
  }, /*#__PURE__*/React.createElement("thead", null, /*#__PURE__*/React.createElement("tr", null, /*#__PURE__*/React.createElement("th", null, "\u0E40\u0E25\u0E02\u0E17\u0E35\u0E48\u0E40\u0E2D\u0E01\u0E2A\u0E32\u0E23"), /*#__PURE__*/React.createElement("th", {
    style: {
      textAlign: 'right'
    }
  }, "\u0E17\u0E38\u0E19\u0E40\u0E23\u0E37\u0E2D\u0E19\u0E2B\u0E38\u0E49\u0E19"), /*#__PURE__*/React.createElement("th", null, "\u0E07\u0E27\u0E14\u0E2B\u0E38\u0E49\u0E19"), /*#__PURE__*/React.createElement("th", {
    style: {
      textAlign: 'right'
    }
  }, "\u0E2B\u0E38\u0E49\u0E19/\u0E40\u0E14\u0E37\u0E2D\u0E19"), /*#__PURE__*/React.createElement("th", null, "\u0E2A\u0E16\u0E32\u0E19\u0E30"), /*#__PURE__*/React.createElement("th", null, "\u0E2B\u0E21\u0E32\u0E22\u0E40\u0E2B\u0E15\u0E38"))), /*#__PURE__*/React.createElement("tbody", null, history.map(h => /*#__PURE__*/React.createElement("tr", {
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
  }, pcxMoney(h.perMonth)), /*#__PURE__*/React.createElement("td", null, h.status), /*#__PURE__*/React.createElement("td", null, h.note))), !history.length && /*#__PURE__*/React.createElement(PmbEmpty, {
    colSpan: 6,
    label: "\u0E22\u0E31\u0E07\u0E44\u0E21\u0E48\u0E21\u0E35\u0E1B\u0E23\u0E30\u0E27\u0E31\u0E15\u0E34\u0E01\u0E32\u0E23\u0E40\u0E1B\u0E25\u0E35\u0E48\u0E22\u0E19\u0E41\u0E1B\u0E25\u0E07"
  })))))));
}

// ════════════════════════════════════════════════════════════════════
//  ⑦ ถอนหุ้นบางส่วน
// ════════════════════════════════════════════════════════════════════

// ตรวจเงื่อนไขถอนหุ้นกึ่งหนึ่ง (BR-PRC-099 · BR-PRC-131 · BR-PRC-132) — อ่านค่าอย่างเดียว ไม่เขียนข้อกำหนดประเภทหุ้น (share_terms)
//  ฐานกฎ: ฐาน 50% = ทุนเรือนหุ้นไม่รวมหุ้นที่ติดภาระ · ต้องเป็นสมาชิกที่เกษียณแล้ว · จำนวนครั้ง/ปีเป็นค่าตั้งได้ = [ยืนยันแล้ว — ถ้อยคำ]
//  ค่าเพดาน % (ค่าตั้งต้น 50) = [ผู้ใช้ตอบ รอสหกรณ์ยืนยัน] · จำนวนครั้ง/ปีว่าง = บล็อก = [ข้อสมมติ ทีมตัดสิน] (BR-PRC-132 (3))
//  ความหมาย "ติดภาระ" (A-PRC-29) และ "เกษียณแล้ว" (A-PRC-30) = [ข้อสมมติ]
//  ข้อมูลสาธิตของต้นแบบ (DN_MEMBERS) ยังไม่มี: วันเกษียณ · ยอดหุ้นที่ติดภาระ · จำนวนครั้งที่ถอนมาก่อน · ค่าตั้งเพดาน/จำนวนครั้ง (ข้อกำหนดประเภทหุ้นไม่มีช่องนี้ — BR-PRC-131 ให้เป็นค่าตั้งเดี่ยวทั้งระบบ)
//  จึงอ่านจากช่องข้อมูลที่ระบุด้านล่างถ้ามี · ไม่มี = บล็อก ไม่เดา (ข้อมูลสาธิตขาด ไม่ใช่เหตุให้ข้ามกฎ)
//   - สมาชิก: m.retireDate (ปี ค.ศ. yyyy-mm-dd) · m.encumberedShares (บาท) · m.withdrawCountThisYear (ครั้งก่อนเริ่มใช้ต้นแบบ)
//     หรือ window.PMB_RETIRE_DATES[รหัส] · window.PMB_ENCUMBERED_SHARES[รหัส]
//   - ค่าตั้ง: window.PRC_WITHDRAW_SETTINGS = { capPct, maxPerYear } (ไม่ตั้ง capPct = ค่าตั้งต้น 50 · ไม่ตั้ง maxPerYear = บล็อก)
//  ปีที่นับครั้ง = ปีบัญชี (BR-PRC-132 (4)) ตั้งต้น 1 ม.ค.–31 ธ.ค. [ผู้ใช้ตอบ รอ QPRC-05-F3] · รายการที่ถอนในรอบการใช้ต้นแบบนี้เก็บไว้ใน PMB_WITHDRAW_LOG
//  ค่าสาธิตของต้นแบบ (ให้คนเปิดต้นแบบเห็นทั้งกรณีผ่านและกรณีถูกบล็อก ไม่ต้องใช้ Console) — ตั้งให้เฉพาะตัวแปรที่ "ยังไม่ถูกประกาศ" (=== undefined)
//  ถ้าถูกตั้งเป็นค่าว่างโดยตั้งใจ (เช่น {} หรือ maxPerYear ว่าง) ยังบล็อกตามกฎเดิมทุกข้อ ไม่ถูกทับด้วยค่าสาธิต
//  ชื่อตัวแปร 3 ตัวนี้เป็นข้อเสนอของต้นแบบ ไม่ใช่ชื่อในระบบจริง · ค่าทั้งหมดเป็นค่าสาธิต ยังไม่ใช่ค่าที่สหกรณ์กำหนด [ข้อสมมติ]
//   - maxPerYear 2 = ตัวอย่างสมมติใน AC-REQ-255-9 (ไม่ใช่ค่าของสหกรณ์) · capPct ไม่ตั้ง = ค่าตั้งต้น 50
//   - M-067012: เกษียณแล้ว (ก่อนวันนี้) + หุ้นติดภาระ 60,000 (ทุน 185,000 → ฐาน 125,000 → เพดาน 62,500) · M-064120: ไม่มีวันเกษียณ = ถอนไม่ได้
let PMB_WITHDRAW_DEMO = false;
if (typeof window !== 'undefined') {
  if (window.PRC_WITHDRAW_SETTINGS === undefined) {
    window.PRC_WITHDRAW_SETTINGS = {
      capPct: 50,
      maxPerYear: 2
    };
    PMB_WITHDRAW_DEMO = true;
  }
  if (window.PMB_RETIRE_DATES === undefined) {
    window.PMB_RETIRE_DATES = {
      'M-067012': '2025-10-01'
    };
    PMB_WITHDRAW_DEMO = true;
  }
  if (window.PMB_ENCUMBERED_SHARES === undefined) {
    window.PMB_ENCUMBERED_SHARES = {
      'M-067012': 60000
    };
    PMB_WITHDRAW_DEMO = true;
  }
}
const PMB_WITHDRAW_LOG = [];
const PMB_FISCAL_START_MONTH = 1;
const pmbWithdrawYear = ds => {
  const mt = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(ds || ''));
  if (!mt) return null;
  const y = Number(mt[1]);
  const mo = Number(mt[2]);
  return mo >= PMB_FISCAL_START_MONTH ? y : y - 1;
};
const pmbWithdrawCheck = (m, capital, dateStr) => {
  try {
    const code = m && m.code;
    const fy = pmbWithdrawYear(dateStr);
    if (fy === null) return {
      ok: false,
      reason: 'กรุณาระบุวันที่ถอนให้ถูกต้องก่อน'
    };
    // (3) ต้องเป็นสมาชิกที่เกษียณแล้ว: วันเกษียณในทะเบียน ≤ วันที่ถอน · ไม่มีวันเกษียณ = ถอนไม่ได้
    const retire = String(m && m.retireDate || (window.PMB_RETIRE_DATES || {})[code] || '');
    const rm = /^(\d{4})-(\d{2})-(\d{2})/.exec(retire);
    if (!rm) return {
      ok: false,
      reason: 'ถอนหุ้นได้เฉพาะสมาชิกที่เกษียณแล้ว — ยังไม่มีวันเกษียณของสมาชิกรายนี้ในทะเบียน จึงบันทึกไม่ได้'
    };
    if (retire.slice(0, 10) > String(dateStr).slice(0, 10)) return {
      ok: false,
      reason: 'ถอนหุ้นได้เฉพาะสมาชิกที่เกษียณแล้ว — วันเกษียณของสมาชิกรายนี้คือ ' + rm[3] + '/' + rm[2] + '/' + (Number(rm[1]) + 543) + ' ซึ่งยังมาไม่ถึง'
    };
    // (2) จำนวนครั้งต่อปี: ค่าตั้งเดี่ยวทั้งระบบ · ว่าง/ไม่ใช่จำนวนเต็ม ≥ 1 = บล็อก (BR-PRC-132 (3) [ข้อสมมติ ทีมตัดสิน])
    const st = window.PRC_WITHDRAW_SETTINGS || {};
    const maxRaw = st.maxPerYear;
    const maxTimes = maxRaw === undefined || maxRaw === null || maxRaw === '' ? NaN : Number(maxRaw);
    if (!(Number.isInteger(maxTimes) && maxTimes >= 1)) return {
      ok: false,
      reason: 'ยังไม่ได้ตั้งจำนวนครั้งที่ถอนได้ต่อปี จึงบันทึกไม่ได้'
    };
    const used = (Number(m && m.withdrawCountThisYear) || 0) + PMB_WITHDRAW_LOG.filter(x => x.code === code && x.fy === fy).length;
    if (used >= maxTimes) return {
      ok: false,
      reason: 'ปีนี้ถอนหุ้นครบ ' + used + ' ครั้งแล้ว (ตั้งไว้ปีละ ' + maxTimes + ' ครั้ง) จึงถอนเพิ่มไม่ได้'
    };
    // (1) ฐาน = ทุนเรือนหุ้น − หุ้นที่ติดภาระ · อ่านยอดภาระไม่ได้ ห้ามถือเป็น 0 (A-PRC-29)
    const encRaw = m && m.encumberedShares !== undefined && m.encumberedShares !== null ? m.encumberedShares : (window.PMB_ENCUMBERED_SHARES || {})[code];
    const enc = encRaw === undefined || encRaw === null || encRaw === '' ? NaN : Number(encRaw);
    if (!(Number.isFinite(enc) && enc >= 0)) return {
      ok: false,
      reason: 'ยังอ่านยอดหุ้นที่ติดภาระ (ค้ำประกันเงินกู้ ฯลฯ) ของสมาชิกรายนี้ไม่ได้ จึงบันทึกไม่ได้'
    };
    // เพดาน % ค่าตั้งเดี่ยว ค่าตั้งต้น 50 · ตั้งแล้วแต่อยู่นอกช่วง (>0 ถึง 100 ทศนิยมไม่เกิน 2 ตำแหน่ง) = บล็อก (BR-PRC-131)
    // [FND-2344 · QA50 · BR-PRC-131 (5)] ไม่มีค่า/ถูกลบ/ว่าง = บล็อก ไม่ถอยไปใช้ 50 เงียบ ๆ (ค่าเริ่มต้น 50 ติดตั้งไว้ในค่าสาธิตด้านบนแล้ว)
    const capRaw = st.capPct;
    const cap = capRaw === undefined || capRaw === null || capRaw === '' ? NaN : Number(capRaw);
    const capH = Math.round(cap * 100);
    if (!(Number.isFinite(cap) && cap > 0 && cap <= 100 && Math.abs(cap * 100 - capH) < 1e-6)) return {
      ok: false,
      reason: 'ค่าสัดส่วนสูงสุดที่ถอนหุ้นได้ยังไม่ถูกต้อง จึงบันทึกไม่ได้'
    };
    const base = Math.max(0, (Number(capital) || 0) - enc);
    // ปัดเศษลงเป็นสตางค์ (ฝั่งไม่จ่ายเกิน)
    const ceiling = Math.floor(Math.round(base * 100) * capH / 10000) / 100;
    return {
      ok: true,
      ceiling,
      base,
      cap,
      maxTimes,
      used,
      fy
    };
  } catch (e) {
    return {
      ok: false,
      reason: 'ตรวจเงื่อนไขการถอนหุ้นไม่ได้ จึงบันทึกไม่ได้'
    };
  }
};
function SharePartialWithdrawPage({
  onToast
}) {
  const {
    useState
  } = React;
  const audit = pcxAudit();
  const today = pcxToday();
  const [member, setMember] = useState(null);
  const [payType, setPayType] = useState(PMB_MONEY_TYPES[0].v);
  const [bank, setBank] = useState('');
  const [branch, setBranch] = useState('');
  const [acctNo, setAcctNo] = useState('');
  const [payDate, setPayDate] = useState(today);
  const [period, setPeriod] = useState(String(pcxBE()) + '02');
  const [pair, setPair] = useState('');
  const [amount, setAmount] = useState('');
  const [debtPay, setDebtPay] = useState({});
  const [savedNo, setSavedNo] = useState('');
  const [error, setError] = useState('');
  const shareCapital = member ? Number(member.shares) || 0 : 0;
  const debts = member && member.debts ? member.debts : [];
  const withdraw = Number(amount) || 0;
  const toDebt = debts.reduce((s, d) => s + (Number(debtPay[d.contractNo]) || 0), 0);
  const netShare = shareCapital - withdraw;
  const netCash = withdraw - toDebt;
  // ทุนเรือนหุ้น ณ วันถอน สำหรับคำนวณเพดาน: หักยอดที่ถอนไปแล้วในรอบการใช้ต้นแบบนี้ (ฐานเปลี่ยนทุกครั้งที่ถอน — AC-REQ-255-16 (ข))
  const baseCapital = shareCapital - (member ? PMB_WITHDRAW_LOG.filter(x => x.code === member.code).reduce((s, x) => s + x.amount, 0) : 0);
  const wdChk = member ? pmbWithdrawCheck(member, baseCapital, payDate || today) : null;
  const pick = m => {
    setMember(m);
    setSavedNo('');
    setError('');
    setAmount('');
    setDebtPay({});
  };
  const clear = () => {
    setMember(null);
    setAmount('');
    setDebtPay({});
    setBank('');
    setBranch('');
    setAcctNo('');
    setPair('');
    setSavedNo('');
    setError('');
  };
  const doSave = () => {
    if (!member) {
      setError('กรุณาเลือกทะเบียนสมาชิกก่อนบันทึก');
      return;
    }
    if (withdraw <= 0) {
      setError('กรุณาระบุยอดถอนหุ้น');
      return;
    }
    if (withdraw > shareCapital) {
      setError('ยอดถอนต้องไม่เกินทุนเรือนหุ้นคงเหลือ');
      return;
    }
    // เงื่อนไขถอนหุ้นกึ่งหนึ่ง: เกษียณแล้ว · จำนวนครั้งต่อปี · เพดานจากทุนเรือนหุ้นที่ไม่ติดภาระ (BR-PRC-099 · 131 · 132) — ดูตัวตรวจ pmbWithdrawCheck
    const wd = pmbWithdrawCheck(member, baseCapital, payDate || today);
    if (!wd.ok) {
      setError(wd.reason);
      return;
    }
    if (Math.round(withdraw * 100) > Math.round(wd.ceiling * 100)) {
      setError('ถอนได้ไม่เกิน ' + pcxMoney(wd.ceiling) + ' บาท (' + (wd.cap === 50 ? 'ครึ่งหนึ่ง' : wd.cap + '% ') + 'ของทุนเรือนหุ้นที่ไม่ติดภาระ ' + pcxMoney(wd.base) + ' บาท)');
      return;
    }
    if (toDebt > withdraw) {
      setError('ยอดโอนชำระหนี้ต้องไม่เกินยอดถอน');
      return;
    }
    if (payType === '01' && (!bank.trim() || !acctNo.trim())) {
      setError('กรุณาระบุธนาคารและเลขที่บัญชีสำหรับการโอนเงิน');
      return;
    }
    setError('');
    const no = pmbNo('SW69');
    PMB_WITHDRAW_LOG.push({
      code: member.code,
      fy: wd.fy,
      amount: withdraw
    });
    setSavedNo(no);
    audit && audit.log && audit.log({
      action: 'create',
      module: 'ประมวลผลและจัดเก็บ — ถอนหุ้นบางส่วน',
      target: member.code + ' · ' + member.name,
      summary: no + ' · ถอนหุ้น ' + pcxMoney(withdraw) + ' บาท · โอนชำระหนี้ ' + pcxMoney(toDebt) + ' บาท · จ่ายสุทธิ ' + pcxMoney(netCash) + ' บาท',
      changes: [{
        field: 'ทุนเรือนหุ้น',
        before: pcxMoney(shareCapital),
        after: pcxMoney(netShare)
      }, {
        field: 'ยอดถอน',
        before: '—',
        after: pcxMoney(withdraw)
      }, {
        field: 'ยอดโอนชำระหนี้',
        before: '—',
        after: pcxMoney(toDebt)
      }]
    });
    onToast && onToast('บันทึกรายการถอนหุ้นบางส่วนเลขที่ ' + no + ' เรียบร้อยแล้ว');
  };
  return /*#__PURE__*/React.createElement("div", {
    "data-screen-label": "\u0E16\u0E2D\u0E19\u0E2B\u0E38\u0E49\u0E19\u0E1A\u0E32\u0E07\u0E2A\u0E48\u0E27\u0E19"
  }, /*#__PURE__*/React.createElement(PcxHead, {
    icon: "money",
    title: "\u0E16\u0E2D\u0E19\u0E2B\u0E38\u0E49\u0E19\u0E1A\u0E32\u0E07\u0E2A\u0E48\u0E27\u0E19",
    subtitle: "\u0E1B\u0E23\u0E30\u0E21\u0E27\u0E25\u0E1C\u0E25\u0E41\u0E25\u0E30\u0E08\u0E31\u0E14\u0E40\u0E01\u0E47\u0E1A \xB7 \u0E2A\u0E21\u0E32\u0E0A\u0E34\u0E01 \u2014 \u0E16\u0E2D\u0E19\u0E17\u0E38\u0E19\u0E40\u0E23\u0E37\u0E2D\u0E19\u0E2B\u0E38\u0E49\u0E19\u0E1A\u0E32\u0E07\u0E2A\u0E48\u0E27\u0E19 \u0E1E\u0E23\u0E49\u0E2D\u0E21\u0E42\u0E2D\u0E19\u0E0A\u0E33\u0E23\u0E30\u0E2B\u0E19\u0E35\u0E49\u0E04\u0E07\u0E40\u0E2B\u0E25\u0E37\u0E2D",
    actions: /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("button", {
      className: "btn primary sm",
      onClick: doSave
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "check",
      size: 13
    }), " \u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01"), /*#__PURE__*/React.createElement("button", {
      className: "btn sm",
      onClick: clear
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "refresh",
      size: 13
    }), " \u0E25\u0E49\u0E32\u0E07\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25"), /*#__PURE__*/React.createElement("button", {
      className: "btn sm",
      onClick: () => {
        onToast && onToast('กำลังเตรียมพิมพ์ใบถอนหุ้นบางส่วน…');
        setTimeout(() => window.print(), 80);
      }
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "print",
      size: 13
    }), " \u0E1E\u0E34\u0E21\u0E1E\u0E4C\u0E40\u0E2D\u0E01\u0E2A\u0E32\u0E23"))
  }), error && /*#__PURE__*/React.createElement("div", {
    className: "sr-error",
    style: {
      marginBottom: 12
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "info",
    size: 14
  }), " ", error), savedNo && /*#__PURE__*/React.createElement("div", {
    className: "dn-status-alert",
    style: {
      marginBottom: 12
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "check",
    size: 15
  }), /*#__PURE__*/React.createElement("span", null, "\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E40\u0E25\u0E02\u0E17\u0E35\u0E48 ", /*#__PURE__*/React.createElement("b", {
    className: "mono"
  }, savedNo), " \xB7 \u0E08\u0E48\u0E32\u0E22\u0E2A\u0E38\u0E17\u0E18\u0E34 ", pcxMoney(netCash), " \u0E1A\u0E32\u0E17")), /*#__PURE__*/React.createElement(PcxSec, {
    title: "\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E2A\u0E21\u0E32\u0E0A\u0E34\u0E01"
  }, /*#__PURE__*/React.createElement("div", {
    className: "icr-strip"
  }, /*#__PURE__*/React.createElement(PcxFld, {
    label: "\u0E17\u0E30\u0E40\u0E1A\u0E35\u0E22\u0E19",
    w: 260,
    required: true
  }, /*#__PURE__*/React.createElement(MemberSearchField, {
    member: member,
    source: window.DN_MEMBERS,
    onPick: pick,
    title: "\u0E04\u0E49\u0E19\u0E2B\u0E32\u0E2A\u0E21\u0E32\u0E0A\u0E34\u0E01 \u2014 \u0E16\u0E2D\u0E19\u0E2B\u0E38\u0E49\u0E19\u0E1A\u0E32\u0E07\u0E2A\u0E48\u0E27\u0E19"
  })), /*#__PURE__*/React.createElement(PcxFld, {
    label: "\u0E0A\u0E37\u0E48\u0E2D-\u0E0A\u0E37\u0E48\u0E2D\u0E2A\u0E01\u0E38\u0E25",
    grow: true,
    w: 200
  }, /*#__PURE__*/React.createElement(PcxRO, {
    value: member ? member.name : '',
    placeholder: "(\u0E40\u0E25\u0E37\u0E2D\u0E01\u0E2A\u0E21\u0E32\u0E0A\u0E34\u0E01)"
  })), /*#__PURE__*/React.createElement(PcxFld, {
    label: "\u0E2A\u0E31\u0E07\u0E01\u0E31\u0E14",
    grow: true,
    w: 200
  }, /*#__PURE__*/React.createElement(PcxRO, {
    value: member ? member.dept || '—' : ''
  })), /*#__PURE__*/React.createElement(PcxFld, {
    label: "\u0E1C\u0E39\u0E49\u0E17\u0E33\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23",
    w: 150
  }, /*#__PURE__*/React.createElement(PcxRO, {
    value: PMB_USER()
  })))), /*#__PURE__*/React.createElement(PcxSec, {
    title: "\u0E23\u0E32\u0E22\u0E25\u0E30\u0E40\u0E2D\u0E35\u0E22\u0E14\u0E01\u0E32\u0E23\u0E08\u0E48\u0E32\u0E22\u0E40\u0E07\u0E34\u0E19",
    style: {
      marginTop: 12
    }
  }, /*#__PURE__*/React.createElement("div", {
    className: "icr-strip"
  }, /*#__PURE__*/React.createElement(PcxFld, {
    label: "\u0E1B\u0E23\u0E30\u0E40\u0E20\u0E17\u0E40\u0E07\u0E34\u0E19",
    w: 230
  }, /*#__PURE__*/React.createElement("select", {
    className: "cfg-input",
    value: payType,
    onChange: e => {
      setPayType(e.target.value);
      setError('');
    }
  }, PMB_MONEY_TYPES.map(t => /*#__PURE__*/React.createElement("option", {
    key: t.v,
    value: t.v
  }, t.v, " \xB7 ", t.l)))), /*#__PURE__*/React.createElement(PcxFld, {
    label: "\u0E18\u0E19\u0E32\u0E04\u0E32\u0E23",
    w: 200
  }, /*#__PURE__*/React.createElement("input", {
    className: "cfg-input",
    value: bank,
    onChange: e => {
      setBank(e.target.value);
      setError('');
    },
    placeholder: "\u0E40\u0E0A\u0E48\u0E19 \u0E18\u0E19\u0E32\u0E04\u0E32\u0E23\u0E01\u0E23\u0E38\u0E07\u0E44\u0E17\u0E22"
  })), /*#__PURE__*/React.createElement(PcxFld, {
    label: "\u0E2A\u0E32\u0E02\u0E32",
    w: 180
  }, /*#__PURE__*/React.createElement("input", {
    className: "cfg-input",
    value: branch,
    onChange: e => setBranch(e.target.value),
    placeholder: "\u0E2A\u0E32\u0E02\u0E32"
  })), /*#__PURE__*/React.createElement(PcxFld, {
    label: "\u0E27\u0E31\u0E19\u0E17\u0E35\u0E48\u0E08\u0E48\u0E32\u0E22\u0E40\u0E07\u0E34\u0E19",
    w: 165
  }, /*#__PURE__*/React.createElement("input", {
    className: "cfg-input",
    type: "date",
    value: payDate,
    onChange: e => setPayDate(e.target.value)
  }))), /*#__PURE__*/React.createElement("div", {
    className: "icr-strip",
    style: {
      marginTop: 10
    }
  }, /*#__PURE__*/React.createElement(PcxFld, {
    label: "\u0E40\u0E25\u0E02\u0E17\u0E35\u0E48\u0E1A\u0E31\u0E0D\u0E0A\u0E35",
    w: 230
  }, /*#__PURE__*/React.createElement("input", {
    className: "cfg-input",
    value: acctNo,
    onChange: e => {
      setAcctNo(e.target.value);
      setError('');
    },
    placeholder: "\u0E40\u0E25\u0E02\u0E17\u0E35\u0E48\u0E1A\u0E31\u0E0D\u0E0A\u0E35\u0E18\u0E19\u0E32\u0E04\u0E32\u0E23"
  })), /*#__PURE__*/React.createElement(PcxFld, {
    label: "\u0E07\u0E27\u0E14\u0E08\u0E48\u0E32\u0E22\u0E40\u0E07\u0E34\u0E19",
    w: 150
  }, /*#__PURE__*/React.createElement("input", {
    className: "cfg-input",
    value: period,
    onChange: e => setPeriod(e.target.value),
    placeholder: "256902"
  })), /*#__PURE__*/React.createElement(PcxFld, {
    label: "\u0E04\u0E39\u0E48\u0E1A\u0E31\u0E0D\u0E0A\u0E35",
    grow: true,
    w: 240
  }, /*#__PURE__*/React.createElement("input", {
    className: "cfg-input",
    value: pair,
    onChange: e => setPair(e.target.value),
    placeholder: "\u0E23\u0E2B\u0E31\u0E2A\u0E04\u0E39\u0E48\u0E1A\u0E31\u0E0D\u0E0A\u0E35 / \u0E04\u0E33\u0E2D\u0E18\u0E34\u0E1A\u0E32\u0E22"
  })))), /*#__PURE__*/React.createElement(PcxSec, {
    title: "\u0E22\u0E2D\u0E14\u0E16\u0E2D\u0E19\u0E2B\u0E38\u0E49\u0E19",
    style: {
      marginTop: 12
    }
  }, /*#__PURE__*/React.createElement("div", {
    className: "icr-strip"
  }, /*#__PURE__*/React.createElement(PcxFld, {
    label: "\u0E17\u0E38\u0E19\u0E40\u0E23\u0E37\u0E2D\u0E19\u0E2B\u0E38\u0E49\u0E19",
    w: 180
  }, /*#__PURE__*/React.createElement(PcxRO, {
    value: pcxMoney(shareCapital),
    num: true,
    mono: true
  })), /*#__PURE__*/React.createElement(PcxFld, {
    label: "\u0E22\u0E2D\u0E14\u0E16\u0E2D\u0E19",
    w: 180,
    required: true
  }, /*#__PURE__*/React.createElement("input", {
    className: "cfg-input",
    type: "number",
    min: "0",
    step: "100",
    value: amount,
    style: {
      textAlign: 'right'
    },
    onChange: e => {
      setAmount(e.target.value);
      setError('');
    },
    placeholder: "0.00"
  })), /*#__PURE__*/React.createElement(PcxFld, {
    label: "\u0E22\u0E2D\u0E14\u0E42\u0E2D\u0E19\u0E0A\u0E33\u0E23\u0E30\u0E2B\u0E19\u0E35\u0E49",
    w: 180
  }, /*#__PURE__*/React.createElement(PcxRO, {
    value: pcxMoney(toDebt),
    num: true,
    mono: true,
    danger: toDebt > 0
  })), /*#__PURE__*/React.createElement(PcxFld, {
    label: "\u0E2B\u0E38\u0E49\u0E19\u0E04\u0E07\u0E40\u0E2B\u0E25\u0E37\u0E2D\u0E2A\u0E38\u0E17\u0E18\u0E34",
    w: 180
  }, /*#__PURE__*/React.createElement(PcxRO, {
    value: pcxMoney(netShare),
    num: true,
    mono: true
  })), /*#__PURE__*/React.createElement(PcxFld, {
    label: "\u0E22\u0E2D\u0E14\u0E16\u0E2D\u0E19\u0E04\u0E07\u0E40\u0E2B\u0E25\u0E37\u0E2D (\u0E08\u0E48\u0E32\u0E22\u0E2A\u0E21\u0E32\u0E0A\u0E34\u0E01)",
    w: 220
  }, /*#__PURE__*/React.createElement(PcxRO, {
    value: pcxMoney(netCash),
    num: true,
    mono: true
  }))), PMB_WITHDRAW_DEMO && /*#__PURE__*/React.createElement("div", {
    style: {
      marginTop: 8,
      fontSize: 12,
      color: 'var(--muted, #6b7280)'
    }
  }, "ค่าสาธิตของต้นแบบ — ยังไม่ใช่ค่าที่สหกรณ์กำหนด (วันเกษียณ ยอดหุ้นติดภาระ และจำนวนครั้งที่ถอนได้ต่อปี)"), wdChk && /*#__PURE__*/React.createElement("div", {
    style: {
      marginTop: 8,
      fontSize: 12,
      color: wdChk.ok ? 'inherit' : 'var(--danger, #b42318)'
    }
  }, wdChk.ok ? 'ถอนได้ไม่เกิน ' + pcxMoney(wdChk.ceiling) + ' บาท (' + (wdChk.cap === 50 ? 'ครึ่งหนึ่ง' : wdChk.cap + '% ') + 'ของทุนเรือนหุ้นที่ไม่ติดภาระ ' + pcxMoney(wdChk.base) + ' บาท) · ปีนี้ถอนแล้ว ' + wdChk.used + ' จาก ' + wdChk.maxTimes + ' ครั้ง' : wdChk.reason), /*#__PURE__*/React.createElement("div", {
    className: "table-wrap",
    style: {
      marginTop: 12
    }
  }, /*#__PURE__*/React.createElement("div", {
    className: "table-scroll"
  }, /*#__PURE__*/React.createElement("table", {
    className: "tbl",
    style: {
      minWidth: 1000,
      fontSize: 12
    }
  }, /*#__PURE__*/React.createElement("thead", null, /*#__PURE__*/React.createElement("tr", null, /*#__PURE__*/React.createElement("th", null, "\u0E40\u0E25\u0E02\u0E2A\u0E31\u0E0D\u0E0D\u0E32"), /*#__PURE__*/React.createElement("th", null, "\u0E1B\u0E23\u0E30\u0E40\u0E20\u0E17\u0E40\u0E07\u0E34\u0E19\u0E01\u0E39\u0E49"), /*#__PURE__*/React.createElement("th", {
    style: {
      textAlign: 'right'
    }
  }, "\u0E40\u0E07\u0E34\u0E19\u0E15\u0E49\u0E19\u0E04\u0E07\u0E40\u0E2B\u0E25\u0E37\u0E2D"), /*#__PURE__*/React.createElement("th", {
    style: {
      textAlign: 'right'
    }
  }, "\u0E14/\u0E1A \u0E04\u0E49\u0E32\u0E07"), /*#__PURE__*/React.createElement("th", {
    style: {
      textAlign: 'right'
    }
  }, "\u0E42\u0E2D\u0E19\u0E0A\u0E33\u0E23\u0E30"), /*#__PURE__*/React.createElement("th", {
    style: {
      textAlign: 'right'
    }
  }, "\u0E15\u0E49\u0E19\u0E40\u0E07\u0E34\u0E19\u0E04\u0E07\u0E40\u0E2B\u0E25\u0E37\u0E2D\u0E2B\u0E25\u0E31\u0E07\u0E0A\u0E33\u0E23\u0E30"))), /*#__PURE__*/React.createElement("tbody", null, debts.map(d => {
    const out = pmbDebtOut(d);
    const pay = Number(debtPay[d.contractNo]) || 0;
    return /*#__PURE__*/React.createElement("tr", {
      key: d.contractNo
    }, /*#__PURE__*/React.createElement("td", {
      className: "mono"
    }, d.contractNo), /*#__PURE__*/React.createElement("td", null, d.type || d.loanType || '—'), /*#__PURE__*/React.createElement("td", {
      className: "mono",
      style: {
        textAlign: 'right'
      }
    }, pcxMoney(out)), /*#__PURE__*/React.createElement("td", {
      className: "mono",
      style: {
        textAlign: 'right'
      }
    }, pcxMoney(d.interestDue || 0)), /*#__PURE__*/React.createElement("td", {
      style: {
        textAlign: 'right'
      }
    }, /*#__PURE__*/React.createElement("input", {
      className: "cfg-input",
      type: "number",
      min: "0",
      max: out,
      step: "100",
      style: {
        textAlign: 'right',
        width: 130
      },
      value: debtPay[d.contractNo] || '',
      onChange: e => {
        setDebtPay(p => ({
          ...p,
          [d.contractNo]: e.target.value
        }));
        setError('');
      },
      placeholder: "0.00"
    })), /*#__PURE__*/React.createElement("td", {
      className: "mono",
      style: {
        textAlign: 'right'
      }
    }, pcxMoney(Math.max(0, out - pay))));
  }), !debts.length && /*#__PURE__*/React.createElement(PmbEmpty, {
    colSpan: 6,
    label: member ? 'ไม่มีสัญญาคงเหลือ' : 'เลือกสมาชิกเพื่อแสดงสัญญาคงเหลือ'
  })))))));
}

// ════════════════════════════════════════════════════════════════════
//  ⑧ คืนค่าหุ้น
// ════════════════════════════════════════════════════════════════════
function ShareRefundPayPage({
  onToast
}) {
  const {
    useState
  } = React;
  const audit = pcxAudit();
  const today = pcxToday();
  const [rows, setRows] = useState(() => [...PMB_NEW_REFUND, ...PMB_REFUND_ROWS].map(r => ({
    ...r
  })));
  const [q, setQ] = useState('');
  const [sel, setSel] = useState(() => new Set());
  const [confirm, setConfirm] = useState(false);
  const shown = rows.filter(r => !q.trim() || [r.reg, r.name, r.unit].some(v => String(v).toLowerCase().includes(q.trim().toLowerCase())));
  const waitRows = shown.filter(r => r.status === 'รอถอน');
  const selItems = waitRows.filter(r => sel.has(r.reg));
  const selTotal = selItems.reduce((s, r) => s + r.wait, 0);
  const toggle = reg => setSel(s => {
    const n = new Set(s);
    n.has(reg) ? n.delete(reg) : n.add(reg);
    return n;
  });
  const doWithdraw = () => {
    const ids = new Set(selItems.map(r => r.reg));
    setRows(rs => rs.map(r => ids.has(r.reg) ? {
      ...r,
      wait: 0,
      status: 'ถอนแล้ว',
      paidDate: today
    } : r));
    setSel(new Set());
    setConfirm(false);
    PMB_NEW_REFUND.forEach(n => {
      if (ids.has(n.reg)) {
        n.wait = 0;
        n.status = 'ถอนแล้ว';
        n.paidDate = today;
      }
    });
    audit && audit.log && audit.log({
      action: 'create',
      module: 'ประมวลผลและจัดเก็บ — คืนค่าหุ้น',
      target: selItems.length + ' คน',
      summary: 'คืนค่าหุ้น ' + selItems.length + ' คน · ยอดรวม ' + pcxMoney(selTotal) + ' บาท',
      changes: selItems.slice(0, 12).map(r => ({
        field: r.reg + ' · ' + r.name,
        before: 'รอถอน ' + pcxMoney(r.wait),
        after: 'ถอนแล้ว ' + pmbDate(today)
      }))
    });
    onToast && onToast('ทำรายการถอนหุ้น ' + selItems.length + ' รายการ · รวม ' + pcxMoney(selTotal) + ' บาท');
  };
  return /*#__PURE__*/React.createElement("div", {
    "data-screen-label": "\u0E04\u0E37\u0E19\u0E04\u0E48\u0E32\u0E2B\u0E38\u0E49\u0E19"
  }, /*#__PURE__*/React.createElement(PcxHead, {
    icon: "money",
    title: "\u0E04\u0E37\u0E19\u0E04\u0E48\u0E32\u0E2B\u0E38\u0E49\u0E19",
    subtitle: "\u0E1B\u0E23\u0E30\u0E21\u0E27\u0E25\u0E1C\u0E25\u0E41\u0E25\u0E30\u0E08\u0E31\u0E14\u0E40\u0E01\u0E47\u0E1A \xB7 \u0E2A\u0E21\u0E32\u0E0A\u0E34\u0E01 \u2014 \u0E04\u0E37\u0E19\u0E17\u0E38\u0E19\u0E40\u0E23\u0E37\u0E2D\u0E19\u0E2B\u0E38\u0E49\u0E19\u0E43\u0E2B\u0E49\u0E2A\u0E21\u0E32\u0E0A\u0E34\u0E01\u0E17\u0E35\u0E48\u0E25\u0E32\u0E2D\u0E2D\u0E01\u0E41\u0E25\u0E30\u0E1B\u0E34\u0E14\u0E1A\u0E31\u0E0D\u0E0A\u0E35\u0E41\u0E25\u0E49\u0E27",
    actions: /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("button", {
      className: "btn primary sm",
      disabled: !selItems.length,
      onClick: () => setConfirm(true)
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "check",
      size: 13
    }), " \u0E16\u0E2D\u0E19\u0E2B\u0E38\u0E49\u0E19 (", selItems.length, ")"), /*#__PURE__*/React.createElement("button", {
      className: "btn sm",
      onClick: () => {
        onToast && onToast('กำลังเตรียมพิมพ์รายการคืนค่าหุ้น…');
        setTimeout(() => window.print(), 80);
      }
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "print",
      size: 13
    }), " \u0E1E\u0E34\u0E21\u0E1E\u0E4C\u0E40\u0E2D\u0E01\u0E2A\u0E32\u0E23"))
  }), /*#__PURE__*/React.createElement(PmbDemoNote, null), /*#__PURE__*/React.createElement(PcxSec, {
    title: "\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E23\u0E2D\u0E04\u0E37\u0E19\u0E04\u0E48\u0E32\u0E2B\u0E38\u0E49\u0E19"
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
  }, "\u0E23\u0E2D\u0E16\u0E2D\u0E19 ", rows.filter(r => r.status === 'รอถอน').length, " \u0E04\u0E19 \xB7 \u0E22\u0E2D\u0E14\u0E23\u0E27\u0E21 ", pcxMoney(rows.reduce((s, r) => s + r.wait, 0)), " \u0E1A\u0E32\u0E17"), /*#__PURE__*/React.createElement("span", {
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
    placeholder: "\u0E17\u0E30\u0E40\u0E1A\u0E35\u0E22\u0E19 / \u0E0A\u0E37\u0E48\u0E2D-\u0E0A\u0E37\u0E48\u0E2D\u0E2A\u0E01\u0E38\u0E25 / \u0E2B\u0E19\u0E48\u0E27\u0E22\u2026"
  }))), selItems.length > 0 && /*#__PURE__*/React.createElement("div", {
    className: "wa-selbar"
  }, /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("b", null, selItems.length), " \u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E17\u0E35\u0E48\u0E40\u0E25\u0E37\u0E2D\u0E01 \xB7 \u0E22\u0E2D\u0E14\u0E23\u0E27\u0E21 ", pcxMoney(selTotal), " \u0E1A\u0E32\u0E17"), /*#__PURE__*/React.createElement("span", {
    className: "spacer"
  }), /*#__PURE__*/React.createElement("button", {
    className: "btn primary sm",
    onClick: () => setConfirm(true)
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "check",
    size: 12
  }), " \u0E16\u0E2D\u0E19\u0E2B\u0E38\u0E49\u0E19\u0E17\u0E35\u0E48\u0E40\u0E25\u0E37\u0E2D\u0E01"), /*#__PURE__*/React.createElement("button", {
    className: "btn text sm",
    onClick: () => setSel(new Set())
  }, "\u0E22\u0E01\u0E40\u0E25\u0E34\u0E01\u0E01\u0E32\u0E23\u0E40\u0E25\u0E37\u0E2D\u0E01")), /*#__PURE__*/React.createElement("div", {
    className: "table-wrap",
    style: {
      marginTop: 10
    }
  }, /*#__PURE__*/React.createElement("div", {
    className: "table-scroll"
  }, /*#__PURE__*/React.createElement("table", {
    className: "tbl",
    style: {
      minWidth: 1050,
      fontSize: 12
    }
  }, /*#__PURE__*/React.createElement("thead", null, /*#__PURE__*/React.createElement("tr", null, /*#__PURE__*/React.createElement("th", {
    style: {
      width: 38
    }
  }, /*#__PURE__*/React.createElement("input", {
    type: "checkbox",
    disabled: !waitRows.length,
    checked: waitRows.length > 0 && waitRows.every(r => sel.has(r.reg)),
    onChange: e => setSel(e.target.checked ? new Set(waitRows.map(r => r.reg)) : new Set())
  })), /*#__PURE__*/React.createElement("th", {
    style: {
      textAlign: 'right'
    }
  }, "\u0E2B\u0E38\u0E49\u0E19"), /*#__PURE__*/React.createElement("th", null, "\u0E17\u0E30\u0E40\u0E1A\u0E35\u0E22\u0E19"), /*#__PURE__*/React.createElement("th", null, "\u0E0A\u0E37\u0E48\u0E2D-\u0E0A\u0E37\u0E48\u0E2D\u0E2A\u0E01\u0E38\u0E25"), /*#__PURE__*/React.createElement("th", null, "\u0E2B\u0E19\u0E48\u0E27\u0E22"), /*#__PURE__*/React.createElement("th", null, "\u0E27\u0E31\u0E19\u0E17\u0E35\u0E48\u0E25\u0E32\u0E2D\u0E2D\u0E01"), /*#__PURE__*/React.createElement("th", {
    style: {
      textAlign: 'right'
    }
  }, "\u0E22\u0E2D\u0E14\u0E23\u0E2D\u0E16\u0E2D\u0E19"), /*#__PURE__*/React.createElement("th", null, "\u0E2A\u0E16\u0E32\u0E19\u0E30"))), /*#__PURE__*/React.createElement("tbody", null, shown.map(r => /*#__PURE__*/React.createElement("tr", {
    key: r.reg,
    className: sel.has(r.reg) ? 'selected' : ''
  }, /*#__PURE__*/React.createElement("td", null, /*#__PURE__*/React.createElement("input", {
    type: "checkbox",
    disabled: r.status !== 'รอถอน',
    checked: sel.has(r.reg),
    onChange: () => toggle(r.reg)
  })), /*#__PURE__*/React.createElement("td", {
    className: "mono",
    style: {
      textAlign: 'right'
    }
  }, pcxMoney(r.shares)), /*#__PURE__*/React.createElement("td", {
    className: "mono"
  }, r.reg), /*#__PURE__*/React.createElement("td", null, r.name), /*#__PURE__*/React.createElement("td", null, r.unit), /*#__PURE__*/React.createElement("td", {
    className: "mono"
  }, pmbDate(r.outDate)), /*#__PURE__*/React.createElement("td", {
    className: "mono",
    style: {
      textAlign: 'right'
    }
  }, r.wait ? pcxMoney(r.wait) : '—'), /*#__PURE__*/React.createElement("td", null, r.status === 'ถอนแล้ว' ? /*#__PURE__*/React.createElement("span", {
    className: "pill ok"
  }, "\u0E16\u0E2D\u0E19\u0E41\u0E25\u0E49\u0E27") : /*#__PURE__*/React.createElement("span", {
    className: "pill warn"
  }, "\u0E23\u0E2D\u0E16\u0E2D\u0E19"), r.paidDate && /*#__PURE__*/React.createElement("div", {
    className: "muted",
    style: {
      fontSize: 10.5,
      marginTop: 2
    }
  }, pmbDate(r.paidDate))))), !shown.length && /*#__PURE__*/React.createElement(PmbEmpty, {
    colSpan: 8
  })))))), confirm && /*#__PURE__*/React.createElement(PmbDecisionModal, {
    items: selItems,
    decision: "yes",
    title: "\u0E22\u0E37\u0E19\u0E22\u0E31\u0E19\u0E01\u0E32\u0E23\u0E04\u0E37\u0E19\u0E04\u0E48\u0E32\u0E2B\u0E38\u0E49\u0E19",
    cols: [{
      k: 'reg',
      l: 'ทะเบียน',
      mono: true
    }, {
      k: 'name',
      l: 'ชื่อ-ชื่อสกุล'
    }, {
      k: 'wait',
      l: 'ยอดรอถอน',
      mono: true,
      f: r => pcxMoney(r.wait)
    }, {
      k: 'outDate',
      l: 'วันที่ลาออก',
      mono: true,
      f: r => pmbDate(r.outDate)
    }],
    onClose: () => setConfirm(false),
    onConfirm: doWithdraw
  }));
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