// ════════════════════════════════════════════════════════════════════
//  ระบบประมวลผลและจัดเก็บ › ปันผล–เฉลี่ยคืน  (Level 2)
//    · ประมาณปันผล                    (process/dividend-estimate)
//    · ประมวลปันผล                    (process/dividend-process)
//    · ประมวลตั้งค่าคีย์ปันผลเฉลี่ยคืน    (process/dividend-key-setup)
//  ใช้คอมโพเนนต์ร่วมกับ 441-closing.js (ClHead / ClSec / PcClFld / ClRO / ClResult)
// ════════════════════════════════════════════════════════════════════

const dvPct = v => (Number(v) || 0).toFixed(2) + '%';
const dvYears = () => {
  const y = clBE();
  return [y, y - 1, y - 2, y - 3, y - 4].map(String);
};

// ─── ข้อมูลสาธิตของต้นแบบ: สมาชิกตัวอย่างสำหรับทดสอบประมวลปันผล ─────────────
// ใช้เฉพาะหน้านี้ (ไม่แตะรายชื่อสมาชิกที่ระบบอื่นใช้ร่วม) · ชื่อ/รหัส/ตัวเลขเป็นค่าสมมติ ไม่ใช่ข้อมูลจริง
// shares = ทุนเรือนหุ้นเฉลี่ย · interest = ดอกเบี้ยเงินกู้ที่ชำระในปี · noDiv/noReb = เหตุที่ปันผล/เฉลี่ยคืนไม่ผ่าน (ข้อความเดียวกับที่หน้าประมวลปันผลใช้อยู่แล้ว)
const DV_DEMO_MEMBERS = [
  { code: 'M-900001', name: 'สมาชิกตัวอย่าง ก', shares: 250000, interest: 18000 },
  { code: 'M-900002', name: 'สมาชิกตัวอย่าง ข', shares: 120000, interest: 9500 },
  { code: 'M-900003', name: 'สมาชิกตัวอย่าง ค', shares: 85000, interest: 0, noReb: 'ไม่พบดอกเบี้ยที่ชำระในปีบัญชี' },
  { code: 'M-900004', name: 'สมาชิกตัวอย่าง ง', shares: 0, interest: 6200, noDiv: 'ไม่พบยอดหุ้นสะสมของสมาชิก' },
  { code: 'M-900005', name: 'สมาชิกตัวอย่าง จ', shares: 300000, interest: 22000, noDiv: 'สมาชิกลาออกก่อนวันปิดบัญชี', noReb: 'สมาชิกลาออกก่อนวันปิดบัญชี' },
  { code: 'M-900006', name: 'สมาชิกตัวอย่าง ฉ', shares: 150000, interest: 14000, noReb: 'สัญญาอยู่ในสถานะดำเนินคดี' },
  { code: 'M-900007', name: 'สมาชิกตัวอย่าง ช', shares: 0, interest: 0, noDiv: 'ไม่พบยอดหุ้นสะสมของสมาชิก', noReb: 'ไม่พบดอกเบี้ยที่ชำระในปีบัญชี' },
  { code: 'M-900008', name: 'สมาชิกตัวอย่าง ซ', shares: 60000, interest: 4000 },
  { code: 'M-900009', name: 'สมาชิกตัวอย่าง ฌ', shares: 500000, interest: 40000 },
  { code: 'M-900010', name: 'สมาชิกตัวอย่าง ญ', shares: 45000, interest: 3000 }
];

// ─── แถบสถานะการประมวลผล: กำลังโหลด (หยุดได้) / Timeout ─────────────
const DV_TIMEOUT_SEC = 15;
function DvJobBanner({ job, onStop, onRetry }) {
  if (!job) return null;
  const h = React.createElement;
  const mmss = (s) => String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
  const fmt = (v) => Number(v).toLocaleString('en-US');
  const box = { display: 'flex', alignItems: 'center', gap: 12, padding: '14px 20px', borderRadius: 8, marginTop: 12, fontSize: 14, fontWeight: 600 };
  const total = job.total || 0, done = Math.min(job.n || 0, total);
  const pct = total ? Math.floor(done * 100 / total) : 0;
  const progress = total ? h('div', { style: { display: 'flex', alignItems: 'center', gap: 12, marginTop: 12 } },
    h('div', { role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': total, 'aria-valuenow': done, style: { flex: 1, height: 8, borderRadius: 4, background: job.state === 'timeout' ? '#ffccc7' : '#d6e4ff', overflow: 'hidden' } },
      h('div', { style: { width: pct + '%', height: '100%', background: job.state === 'timeout' ? '#ff4d4f' : '#1677ff', borderRadius: 4, transition: 'width .25s linear' } })),
    h('span', { className: 'mono', style: { fontWeight: 600, whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' } }, fmt(done) + ' / ' + fmt(total)),
    h('span', { className: 'mono', style: { fontWeight: 600, minWidth: 40, textAlign: 'right', fontVariantNumeric: 'tabular-nums' } }, pct + '%')) : null;
  if (job.state === 'timeout') {
    return h('div', { role: 'alert', style: { ...box, display: 'block', background: '#fff2f0', border: '1px solid #ffccc7', color: '#cf1322' } },
      h('div', { style: { display: 'flex', alignItems: 'center', gap: 12 } },
        h('svg', { width: 16, height: 16, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round', style: { flex: 'none' } },
          h('path', { d: 'M8 2.2 14.2 13H1.8L8 2.2ZM8 6.5v3M8 11.2v.2' })),
        h('span', { style: { flex: 1 } }, 'โหลดข้อมูลไม่สำเร็จ เนื่องจากใช้เวลานานเกินกำหนด'),
        h('button', { className: 'btn primary sm', onClick: onRetry }, h(Icon, { name: 'refresh', size: 13 }), ' ลองอีกครั้ง')),
      progress);
  }
  return h('div', { role: 'status', style: { ...box, display: 'block', background: '#f0f5ff', border: '1px solid #adc6ff', color: 'rgba(0,0,0,.88)' } },
    h('div', { style: { display: 'flex', alignItems: 'center', gap: 12 } },
      h('svg', { width: 16, height: 16, viewBox: '0 0 16 16', fill: 'none', stroke: '#1677ff', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': 'true', style: { flex: 'none' } },
        h('path', { d: 'M8 4.5V8l2.5 1.5M2.2 8a5.8 5.8 0 1 0 11.6 0A5.8 5.8 0 0 0 2.2 8Z' })),
      h('span', { style: { flex: 1 } }, 'กำลังประมวลผลข้อมูลจำนวนมาก อาจใช้เวลาหลายนาที กรุณาอย่าปิดหน้านี้'),
      h('span', { style: { fontWeight: 400, color: 'rgba(0,0,0,.65)', whiteSpace: 'nowrap' } }, 'ผ่านไป ', h('b', { className: 'mono', style: { color: 'rgba(0,0,0,.88)' } }, mmss(job.sec))),
      h('button', { className: 'btn sm', onClick: onStop }, h(Icon, { name: 'close', size: 13 }), ' หยุดประมวลผล')),
    progress);
}

function useDvJob(onToast) {
  const [job, setJob] = React.useState(null);
  const ref = React.useRef(null);
  const clear = () => { const j = ref.current; if (j) { clearInterval(j.tick); clearTimeout(j.done); ref.current = null; } };
  React.useEffect(() => clear, []);
  // จำลอง: ปกติเสร็จใน 4 วินาที · slow = เดินช้าจนหมดเวลา (ถึงราว 40%)
  const start = (fn, slow, total) => {
    clear();
    const t0 = Date.now(), N = total || 0, DUR = 4000;
    const nAt = (ms) => Math.floor(N * (slow ? Math.min(0.4, ms / (DV_TIMEOUT_SEC * 1000) * 0.4) : Math.min(1, ms / DUR)));
    setJob({ state: 'loading', sec: 0, n: 0, total: N });
    const tick = setInterval(() => {
      const ms = Date.now() - t0, sec = Math.floor(ms / 1000);
      if (sec >= DV_TIMEOUT_SEC) { clear(); setJob({ state: 'timeout', sec, n: nAt(ms), total: N }); return; }
      setJob({ state: 'loading', sec, n: nAt(ms), total: N });
    }, 250);
    const done = slow ? null : setTimeout(() => { clear(); setJob(null); fn(); }, DUR);
    ref.current = { tick, done };
  };
  const stop = () => { clear(); setJob(null); onToast && onToast('หยุดการประมวลผลแล้ว'); };
  return { job, start, stop, busy: !!job && job.state === 'loading' };
}

// ─── ประมวลปันผล: รอบทดลอง → ยืนยันรอบ → ยกเลิกรอบ (ตัวช่วยเฉพาะหน้านี้) ───
// ฐานกฎ (ไม่ใช่การยืนยันจากสหกรณ์):
//   BR-PRC-116 ข้อ (1)(3)(4)(6) [ข้อเสนอ BA] · ข้อ (2) ขั้นที่นับเป็น "ถูกใช้ต่อ" [ข้อสมมติ BA]
//   AC-REQ-246-31/32 [ข้อสมมติ ทีมตัดสินตามคำสั่งผู้ใช้ 2026-11-16] · TOR 2.2.6.2 [ยืนยันแล้ว — TOR]
const dvNow = () => new Date().toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short' }) + ' น.';
// หน้าต่างยืนยัน: ใช้ ToggleConfirmModal ของระบบถ้ามี ไม่มีก็ใช้กล่องธรรมดา
function DvRoundConfirm({ next, title, subtitle, detail, confirmLabel, cancelLabel, onConfirm, onCancel }) {
  const h = React.createElement;
  if (window.ToggleConfirmModal) {
    return h(window.ToggleConfirmModal, { next, title, subtitle, detail, cancelLabel, confirmLabel, onCancel, onConfirm });
  }
  return h('div', { role: 'alertdialog', 'aria-label': title, style: { position: 'fixed', inset: 0, zIndex: 920, background: 'rgba(0,0,0,.35)', display: 'flex', alignItems: 'center', justifyContent: 'center' } },
    h('div', { style: { background: '#fff', borderRadius: 8, padding: '20px 24px', width: 460, maxWidth: '92vw', boxShadow: '0 6px 24px rgba(0,0,0,.18)' } },
      h('div', { style: { fontSize: 16, fontWeight: 600 } }, title),
      subtitle ? h('div', { className: 'muted', style: { fontSize: 12.5, marginTop: 4 } }, subtitle) : null,
      h('div', { style: { whiteSpace: 'pre-line', fontSize: 13.5, lineHeight: 1.7, marginTop: 12 } }, detail),
      h('div', { style: { display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 18 } },
        h('button', { className: 'btn sm', onClick: onCancel }, cancelLabel || 'กลับไปแก้ไข'),
        h('button', { className: 'btn primary sm', onClick: onConfirm }, confirmLabel || 'ยืนยัน'))));
}

// ════════════════════════════════════════════════════════════════════
//  ① ประมาณปันผล — เลือกช่วงอัตราเพื่อประมาณการปันผล/เฉลี่ยคืน
// ════════════════════════════════════════════════════════════════════
function DividendEstimatePage({
  onToast
}) {
  const {
    useState
  } = React;
  const audit = clAudit();
  const [year, setYear] = useState(String(clBE() - 1));
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [divFrom, setDivFrom] = useState('4.00');
  const [divTo, setDivTo] = useState('5.00');
  const [divStep, setDivStep] = useState('0.25');
  const [rbFrom, setRbFrom] = useState('8.00');
  const [rbTo, setRbTo] = useState('12.00');
  const [rbStep, setRbStep] = useState('2.00');
  const [source, setSource] = useState('ประมวลจากข้อมูลปัจจุบัน');
  const [matrix, setMatrix] = useState(null);
  const [result, setResult] = useState(null);
  const SHARE_BASE = 1842500000; // ทุนเรือนหุ้นเฉลี่ยทั้งสหกรณ์
  const INT_BASE = 268400000; // ดอกเบี้ยเงินกู้รับทั้งปี
  const PROFIT = 172400000; // กำไรสุทธิประมาณการ

  const compute = () => {
    const ds = [],
      rs = [];
    for (let d = Number(divFrom); d <= Number(divTo) + 1e-9; d += Number(divStep) || 1) ds.push(Number(d.toFixed(2)));
    for (let r = Number(rbFrom); r <= Number(rbTo) + 1e-9; r += Number(rbStep) || 1) rs.push(Number(r.toFixed(2)));
    const cells = [];
    ds.forEach(d => rs.forEach(r => {
      const div = SHARE_BASE * d / 100;
      const reb = INT_BASE * r / 100;
      cells.push({
        div: d,
        reb: r,
        divAmt: div,
        rebAmt: reb,
        total: div + reb,
        left: PROFIT - div - reb
      });
    }));
    setMatrix({
      ds,
      rs,
      cells
    });
    const failed = cells.filter(c => c.left < 0).length;
    const r = clRun({
      no: `DVE${year.slice(-2)}${String(Math.floor(Math.random() * 9000) + 1000)}`,
      steps: [{
        label: 'ดึงฐานทุนเรือนหุ้นและดอกเบี้ยรับ',
        total: 8420,
        failed: 0
      }, {
        label: `คำนวณประมาณการ ${ds.length} × ${rs.length} อัตรา`,
        total: cells.length,
        failed,
        refPrefix: 'EST-',
        reason: 'ยอดจัดสรรเกินกำไรสุทธิประมาณการ'
      }, {
        label: 'จัดเตรียมไฟล์ Excel สำหรับดาวน์โหลด',
        total: 1,
        failed: 0
      }]
    });
    setResult(r);
    audit && audit.log && audit.log({
      action: 'process',
      module: 'ประมวลผลและจัดเก็บ — ประมาณปันผล',
      target: `ปีปันผล ${year}`,
      summary: `${r.no} · ประมาณการ ${cells.length} กรณี · เกินกำไรสุทธิ ${failed} กรณี`
    });
    onToast && onToast(`ประมาณการปันผล–เฉลี่ยคืน ${cells.length} กรณี เรียบร้อยแล้ว`);
  };
  const reset = () => {
    setMatrix(null);
    setResult(null);
  };

  const dvJob = useDvJob(onToast);
  const job = dvJob.job, stopJob = dvJob.stop;
  // จำลอง: "ประมวลจากข้อมูลสิ้นปีบัญชี" ใช้เวลานานจนหมดเวลา (Timeout)
  const run = () => { reset(); dvJob.start(compute, source === 'ประมวลจากข้อมูลสิ้นปีบัญชี', 8420); };
  return /*#__PURE__*/React.createElement("div", {
    "data-screen-label": "\u0E1B\u0E23\u0E30\u0E21\u0E32\u0E13\u0E1B\u0E31\u0E19\u0E1C\u0E25"
  }, /*#__PURE__*/React.createElement(ClHead, {
    icon: "shares",
    title: "\u0E1B\u0E23\u0E30\u0E21\u0E32\u0E13\u0E1B\u0E31\u0E19\u0E1C\u0E25",
    subtitle: "\u0E1B\u0E23\u0E30\u0E21\u0E27\u0E25\u0E1C\u0E25\u0E41\u0E25\u0E30\u0E08\u0E31\u0E14\u0E40\u0E01\u0E47\u0E1A \xB7 \u0E1B\u0E31\u0E19\u0E1C\u0E25\u2013\u0E40\u0E09\u0E25\u0E35\u0E48\u0E22\u0E04\u0E37\u0E19 \u2014 \u0E1B\u0E23\u0E30\u0E21\u0E32\u0E13\u0E01\u0E32\u0E23\u0E2D\u0E31\u0E15\u0E23\u0E32\u0E1B\u0E31\u0E19\u0E1C\u0E25\u0E41\u0E25\u0E30\u0E40\u0E09\u0E25\u0E35\u0E48\u0E22\u0E04\u0E37\u0E19\u0E15\u0E32\u0E21\u0E0A\u0E48\u0E27\u0E07\u0E2D\u0E31\u0E15\u0E23\u0E32\u0E17\u0E35\u0E48\u0E01\u0E33\u0E2B\u0E19\u0E14",
    actions: /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("button", {
      className: "btn primary sm",
      onClick: run,
    disabled: job && job.state === 'loading'
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "check",
      size: 13
    }), " \u0E1B\u0E23\u0E30\u0E21\u0E27\u0E25"), /*#__PURE__*/React.createElement("button", {
      className: "btn sm",
      onClick: reset,
      disabled: dvJob.busy
    },/*#__PURE__*/React.createElement(Icon, {
      name: "refresh",
      size: 13
    }), " \u0E25\u0E49\u0E32\u0E07\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25"), /*#__PURE__*/React.createElement("button", {
      className: "btn sm",
      disabled: !matrix,
      onClick: () => onToast && onToast('กำลังเตรียมไฟล์ Excel ประมาณการปันผล…')
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "download",
      size: 13
    }), " \u0E14\u0E32\u0E27\u0E19\u0E4C\u0E42\u0E2B\u0E25\u0E14 Excel"))
  }), /*#__PURE__*/React.createElement(ClSec, {
    title: "\u0E40\u0E07\u0E37\u0E48\u0E2D\u0E19\u0E44\u0E02\u0E01\u0E32\u0E23\u0E40\u0E25\u0E37\u0E2D\u0E01\u0E1B\u0E23\u0E30\u0E21\u0E32\u0E13\u0E1B\u0E31\u0E19\u0E1C\u0E25 \u2013 \u0E40\u0E09\u0E25\u0E35\u0E48\u0E22\u0E04\u0E37\u0E19"
  }, /*#__PURE__*/React.createElement("div", {
    className: "icr-strip"
  }, /*#__PURE__*/React.createElement(PcClFld, {
    label: "\u0E1B\u0E35\u0E1B\u0E31\u0E19\u0E1C\u0E25",
    w: 150,
    required: true
  }, /*#__PURE__*/React.createElement("input", {
    className: "l2-input",
    value: year,
    onChange: e => {
      setYear(e.target.value);
      reset();
    },
    style: {
      textAlign: 'right'
    }
  })), /*#__PURE__*/React.createElement(PcClFld, {
    label: "\u0E27\u0E31\u0E19\u0E17\u0E35\u0E48\u0E40\u0E23\u0E34\u0E48\u0E21\u0E04\u0E34\u0E14\u0E1B\u0E31\u0E19\u0E1C\u0E25",
    w: 180
  }, /*#__PURE__*/React.createElement("input", {
    className: "l2-input",
    type: "date",
    value: from,
    onChange: e => {
      setFrom(e.target.value);
      reset();
    }
  })), /*#__PURE__*/React.createElement(PcClFld, {
    label: "\u0E2A\u0E34\u0E49\u0E19\u0E2A\u0E38\u0E14\u0E27\u0E31\u0E19\u0E17\u0E35\u0E48",
    w: 180
  }, /*#__PURE__*/React.createElement("input", {
    className: "l2-input",
    type: "date",
    value: to,
    onChange: e => {
      setTo(e.target.value);
      reset();
    }
  })), /*#__PURE__*/React.createElement(PcClFld, {
    label: "\u0E1B\u0E23\u0E30\u0E21\u0E27\u0E25",
    w: 230
  }, /*#__PURE__*/React.createElement("select", {
    className: "l2-select",
    value: source,
    onChange: e => {
      setSource(e.target.value);
      reset();
    }
  }, ['ประมวลจากข้อมูลปัจจุบัน', 'ประมวลจากข้อมูลสิ้นปีบัญชี', 'ประมวลจากข้อมูลที่ตั้งไว้'].map(o => /*#__PURE__*/React.createElement("option", {
    key: o
  }, o))))), /*#__PURE__*/React.createElement("div", {
    className: "section-head",
    style: {
      marginTop: 16
    }
  }, /*#__PURE__*/React.createElement("span", {
    className: "head-bar"
  }), /*#__PURE__*/React.createElement("h3", null, "\u0E0A\u0E48\u0E27\u0E07\u0E2D\u0E31\u0E15\u0E23\u0E32\u0E1B\u0E31\u0E19\u0E1C\u0E25 (\u0E2B\u0E38\u0E49\u0E19)")), /*#__PURE__*/React.createElement("div", {
    className: "icr-strip"
  }, /*#__PURE__*/React.createElement(PcClFld, {
    label: "\u0E40\u0E23\u0E34\u0E48\u0E21 rate \u0E1B\u0E31\u0E19\u0E1C\u0E25",
    w: 160
  }, /*#__PURE__*/React.createElement("input", {
    className: "l2-input",
    value: divFrom,
    onChange: e => {
      setDivFrom(e.target.value);
      reset();
    },
    style: {
      textAlign: 'right'
    }
  })), /*#__PURE__*/React.createElement(PcClFld, {
    label: "\u0E2A\u0E34\u0E49\u0E19\u0E2A\u0E38\u0E14 rate \u0E1B\u0E31\u0E19\u0E1C\u0E25",
    w: 160
  }, /*#__PURE__*/React.createElement("input", {
    className: "l2-input",
    value: divTo,
    onChange: e => {
      setDivTo(e.target.value);
      reset();
    },
    style: {
      textAlign: 'right'
    }
  })), /*#__PURE__*/React.createElement(PcClFld, {
    label: "Step \u0E1B\u0E31\u0E19\u0E1C\u0E25",
    w: 150
  }, /*#__PURE__*/React.createElement("input", {
    className: "l2-input",
    value: divStep,
    onChange: e => {
      setDivStep(e.target.value);
      reset();
    },
    style: {
      textAlign: 'right'
    }
  }))), /*#__PURE__*/React.createElement("div", {
    className: "section-head",
    style: {
      marginTop: 16
    }
  }, /*#__PURE__*/React.createElement("span", {
    className: "head-bar"
  }), /*#__PURE__*/React.createElement("h3", null, "\u0E0A\u0E48\u0E27\u0E07\u0E2D\u0E31\u0E15\u0E23\u0E32\u0E40\u0E09\u0E25\u0E35\u0E48\u0E22\u0E04\u0E37\u0E19")), /*#__PURE__*/React.createElement("div", {
    className: "icr-strip"
  }, /*#__PURE__*/React.createElement(PcClFld, {
    label: "\u0E40\u0E23\u0E34\u0E48\u0E21 rate \u0E40\u0E09\u0E25\u0E35\u0E48\u0E22\u0E04\u0E37\u0E19",
    w: 160
  }, /*#__PURE__*/React.createElement("input", {
    className: "l2-input",
    value: rbFrom,
    onChange: e => {
      setRbFrom(e.target.value);
      reset();
    },
    style: {
      textAlign: 'right'
    }
  })), /*#__PURE__*/React.createElement(PcClFld, {
    label: "\u0E2A\u0E34\u0E49\u0E19\u0E2A\u0E38\u0E14 rate \u0E40\u0E09\u0E25\u0E35\u0E48\u0E22\u0E04\u0E37\u0E19",
    w: 170
  }, /*#__PURE__*/React.createElement("input", {
    className: "l2-input",
    value: rbTo,
    onChange: e => {
      setRbTo(e.target.value);
      reset();
    },
    style: {
      textAlign: 'right'
    }
  })), /*#__PURE__*/React.createElement(PcClFld, {
    label: "Step \u0E40\u0E09\u0E25\u0E35\u0E48\u0E22\u0E04\u0E37\u0E19",
    w: 150
  }, /*#__PURE__*/React.createElement("input", {
    className: "l2-input",
    value: rbStep,
    onChange: e => {
      setRbStep(e.target.value);
      reset();
    },
    style: {
      textAlign: 'right'
    }
  })))), matrix && /*#__PURE__*/React.createElement(ClSec, {
    title: "\u0E15\u0E32\u0E23\u0E32\u0E07\u0E1B\u0E23\u0E30\u0E21\u0E32\u0E13\u0E01\u0E32\u0E23",
    style: {
      marginTop: 12
    },
    hint: `กำไรสุทธิประมาณการ ${clMoney(PROFIT)} บาท · ทุนเรือนหุ้นเฉลี่ย ${clMoney(SHARE_BASE)} บาท · ดอกเบี้ยเงินกู้รับ ${clMoney(INT_BASE)} บาท`
  }, /*#__PURE__*/React.createElement("div", {
    className: "table-wrap",
    style: {
      marginTop: 10,
      overflowX: 'auto'
    }
  }, /*#__PURE__*/React.createElement("table", {
    className: "tbl",
    style: {
      fontSize: 12.5
    }
  }, /*#__PURE__*/React.createElement("thead", null, /*#__PURE__*/React.createElement("tr", null, /*#__PURE__*/React.createElement("th", {
    style: {
      minWidth: 110
    }
  }, "\u0E1B\u0E31\u0E19\u0E1C\u0E25"), /*#__PURE__*/React.createElement("th", {
    style: {
      minWidth: 110
    }
  }, "\u0E40\u0E09\u0E25\u0E35\u0E48\u0E22\u0E04\u0E37\u0E19"), /*#__PURE__*/React.createElement("th", {
    className: "num",
    style: {
      minWidth: 150
    }
  }, "\u0E22\u0E2D\u0E14\u0E1B\u0E31\u0E19\u0E1C\u0E25"), /*#__PURE__*/React.createElement("th", {
    className: "num",
    style: {
      minWidth: 150
    }
  }, "\u0E22\u0E2D\u0E14\u0E40\u0E09\u0E25\u0E35\u0E48\u0E22\u0E04\u0E37\u0E19"), /*#__PURE__*/React.createElement("th", {
    className: "num",
    style: {
      minWidth: 160
    }
  }, "\u0E23\u0E27\u0E21\u0E08\u0E31\u0E14\u0E2A\u0E23\u0E23"), /*#__PURE__*/React.createElement("th", {
    className: "num",
    style: {
      minWidth: 160
    }
  }, "\u0E04\u0E07\u0E40\u0E2B\u0E25\u0E37\u0E2D\u0E08\u0E32\u0E01\u0E01\u0E33\u0E44\u0E23\u0E2A\u0E38\u0E17\u0E18\u0E34"))), /*#__PURE__*/React.createElement("tbody", null, matrix.cells.map((c, i) => /*#__PURE__*/React.createElement("tr", {
    key: i
  }, /*#__PURE__*/React.createElement("td", {
    className: "mono"
  }, dvPct(c.div)), /*#__PURE__*/React.createElement("td", {
    className: "mono"
  }, dvPct(c.reb)), /*#__PURE__*/React.createElement("td", {
    className: "num mono"
  }, clMoney(c.divAmt)), /*#__PURE__*/React.createElement("td", {
    className: "num mono"
  }, clMoney(c.rebAmt)), /*#__PURE__*/React.createElement("td", {
    className: "num mono"
  }, clMoney(c.total)), /*#__PURE__*/React.createElement("td", {
    className: "num mono",
    style: c.left < 0 ? {
      color: 'var(--error, #ff4d4f)',
      fontWeight: 600
    } : undefined
  }, clMoney(c.left)))))))), React.createElement(DvJobBanner, { job: job, onStop: stopJob, onRetry: run }), /*#__PURE__*/React.createElement(ClResult, {
    result: result,
    unit: "\u0E01\u0E23\u0E13\u0E35"
  }));
}

// ════════════════════════════════════════════════════════════════════
//  ② ประมวลปันผล
// ════════════════════════════════════════════════════════════════════
function DividendProcessRunPage({
  onToast
}) {
  const {
    useState
  } = React;
  const audit = clAudit();
  const [year, setYear] = useState(String(clBE() - 1));
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [divRate, setDivRate] = useState('4.75');
  const [rebRate, setRebRate] = useState('10.00');
  const [source, setSource] = useState('ประมวลจากข้อมูลปัจจุบัน');
  const [setAffil, setSetAffil] = useState(true);
  const [result, setResultState] = useState(null);
  const [summary, setSummary] = useState(null);
  // รอบปันผล: null (ยังไม่คำนวณ) | 'PREVIEW' (รอบทดลอง) | 'CONFIRMED' (ยืนยันแล้ว) | 'CANCELLED' (ยกเลิกแล้ว)
  // BR-PRC-116 [ข้อเสนอ BA] · ขั้น "ผ่านรายการ" เป็นการนำผลไปใช้ต่อ ทำได้หลังยืนยันรอบเท่านั้น
  const [round, setRound] = useState(null);
  const [roundInfo, setRoundInfo] = useState(null);
  const [postResult, setPostResult] = useState(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [postOpen, setPostOpen] = useState(null);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelAsk, setCancelAsk] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelErr, setCancelErr] = useState('');
  // ช่องเงื่อนไขเดิมเรียก setResult(null) เมื่อแก้ค่า → ถ้าเป็นรอบทดลองให้ถือว่าผลเก่าใช้ไม่ได้ ต้องคำนวณตรวจดูใหม่
  const setResult = v => {
    setResultState(v);
    if (v === null) {
      setSummary(null);
      setRound(r => r === 'PREVIEW' ? null : r);
    }
  };
  const roundUsed = !!(roundInfo && roundInfo.used);
  const compute = () => {
    const steps = [{
      label: 'คำนวณปันผลตามทุนเรือนหุ้น',
      total: 8420,
      failed: 6,
      refPrefix: 'DIV-',
      reason: ['ไม่พบยอดหุ้นสะสมของสมาชิก', 'สมาชิกลาออกก่อนวันปิดบัญชี']
    }, {
      label: 'คำนวณเฉลี่ยคืนตามดอกเบี้ยที่ชำระ',
      total: 5311,
      failed: 4,
      refPrefix: 'RBT-',
      reason: ['ไม่พบดอกเบี้ยที่ชำระในปีบัญชี', 'สัญญาอยู่ในสถานะดำเนินคดี']
    }];
    if (setAffil) steps.push({
      label: 'ตั้งสังกัดปันผล',
      total: 8420,
      failed: 3,
      refPrefix: 'AFF-',
      reason: 'ไม่พบรหัสสังกัดของสมาชิก'
    });
    // ขั้น "ผ่านรายการปันผลเข้าทะเบียน" / "ผ่านรายการโดยไม่คำนวณ" ย้ายเป็นปุ่มแยกหลังยืนยันรอบ (postRound ด้านล่าง)
    const shareBase = 1842500000,
      intBase = 268400000;
    const divAmt = shareBase * Number(divRate) / 100;
    const rebAmt = intBase * Number(rebRate) / 100;
    setSummary([{
      label: 'ทุนเรือนหุ้นเฉลี่ยที่ใช้คิดปันผล',
      value: shareBase
    }, {
      label: `ยอดปันผลรวม (${dvPct(divRate)})`,
      value: divAmt
    }, {
      label: 'ดอกเบี้ยเงินกู้รับที่ใช้คิดเฉลี่ยคืน',
      value: intBase
    }, {
      label: `ยอดเฉลี่ยคืนรวม (${dvPct(rebRate)})`,
      value: rebAmt
    }, {
      label: 'รวมจัดสรรปันผล–เฉลี่ยคืน',
      value: divAmt + rebAmt
    }]);
    const r = clRun({
      no: `DVP${year.slice(-2)}${String(Math.floor(Math.random() * 9000) + 1000)}`,
      steps
    });
    setResult(r);
    // คำนวณตรวจดู = รอบทดลอง ยังไม่มีผลกับทะเบียน (BR-PRC-116 ข้อ (1) [ข้อเสนอ BA])
    setRound('PREVIEW');
    setRoundInfo({ no: r.no, year, divRate, rebRate, grand: divAmt + rebAmt, failed: r.failed, total: r.total, previewBy: (window.LOGIN_USER && window.LOGIN_USER.name) || '—', previewAt: dvNow(), used: null });
    audit && audit.log && audit.log({
      action: 'process',
      module: 'ประมวลผลและจัดเก็บ — ประมวลปันผล',
      target: `ปีปันผล ${year}`,
      summary: `${r.no} · คำนวณตรวจดู (รอบทดลอง ยังไม่มีผลกับทะเบียน) · ปันผล ${dvPct(divRate)} · เฉลี่ยคืน ${dvPct(rebRate)} · ${r.total} เคส · ไม่ผ่าน ${r.failed}`
    });
    onToast && onToast(`คำนวณตรวจดูปันผล–เฉลี่ยคืน ปี ${year} เรียบร้อยแล้ว (รอบทดลอง ยังไม่มีผลกับทะเบียน)`);
  };

  // ยืนยันรอบ: PREVIEW → CONFIRMED · ตรึงอัตรา/ผลที่ตรวจดูไว้ · บันทึกผู้ยืนยัน-เวลา (AC-REQ-246-31 (ก) [ข้อสมมติ ทีมตัดสิน 2026-11-16])
  // ไม่มีขั้นลงนาม และไม่บังคับผู้ยืนยัน ≠ ผู้สั่งคำนวณ · ไม่ทำจำนวนรายผลต่าง R1/R2 (ต้นแบบยังไม่มีรายงานผลต่าง)
  const confirmRound = () => {
    setConfirmOpen(false);
    const who = (window.LOGIN_USER && window.LOGIN_USER.name) || '—';
    const at = dvNow();
    setRound('CONFIRMED');
    setRoundInfo(ri => ({ ...ri, confirmedBy: who, confirmedAt: at }));
    audit && audit.log && audit.log({
      action: 'process',
      module: 'ประมวลผลและจัดเก็บ — ประมวลปันผล',
      target: `ปีปันผล ${roundInfo.year}`,
      summary: `${roundInfo.no} · ยืนยันรอบ · ปันผล ${dvPct(roundInfo.divRate)} · เฉลี่ยคืน ${dvPct(roundInfo.rebRate)} · ไม่ผ่าน ${roundInfo.failed}`
    });
    onToast && onToast(`ยืนยันรอบปันผล–เฉลี่ยคืน ปี ${roundInfo.year} แล้ว`);
  };
  // ผ่านรายการเข้าทะเบียน = นำผลของรอบไปใช้ต่อ → ทำได้หลังยืนยันรอบเท่านั้น และหลังจากนี้ยกเลิกรอบไม่ได้ (BR-PRC-116 ข้อ (2)(3))
  const postRound = kind => {
    setPostOpen(null);
    if (round !== 'CONFIRMED' || roundUsed) return;
    const noCalc = kind === 'postNoCalc';
    const label = noCalc ? 'ผ่านรายการโดยไม่คำนวณ' : 'ผ่านรายการปันผลเข้าทะเบียน';
    const r = clRun({
      no: `DVP${String(roundInfo.year).slice(-2)}${String(Math.floor(Math.random() * 9000) + 1000)}`,
      steps: [noCalc ? { label, total: 8420, failed: 0 } : {
        label,
        total: 8420,
        failed: 2,
        refPrefix: 'DIV-',
        reason: 'ทะเบียนสมาชิกถูกล็อกโดยผู้ใช้อื่น'
      }]
    });
    setPostResult(r);
    setRoundInfo(ri => ({ ...ri, used: { label, at: dvNow() } }));
    audit && audit.log && audit.log({
      action: 'process',
      module: 'ประมวลผลและจัดเก็บ — ประมวลปันผล',
      target: `ปีปันผล ${roundInfo.year}`,
      summary: `${roundInfo.no} · ${label} · ${r.total} เคส · ไม่ผ่าน ${r.failed} · รอบนี้ยกเลิกไม่ได้แล้ว`
    });
    onToast && onToast(`${label} เรียบร้อยแล้ว — รอบนี้ถูกนำไปใช้ต่อแล้ว ยกเลิกรอบไม่ได้`);
  };
  // ยกเลิกรอบ: CONFIRMED → CANCELLED ได้เมื่อยังไม่ผ่านรายการ · ต้องระบุเหตุผล (AC-REQ-246-31 (ข) · BR-PRC-116 ข้อ (1)(3))
  // ยังไม่ตรวจสิทธิ์ผู้ยกเลิก (ROLE-PRC-18 ผูกตอนติดตั้ง [รอยืนยัน — ตั้งตอนติดตั้ง/UAT] · ต้นแบบนี้ยังไม่มีระบบสิทธิ์)
  const askCancel = () => {
    if (roundUsed) return;
    if (!cancelReason.trim()) { setCancelErr('กรุณาระบุเหตุผลที่ยกเลิกรอบ'); return; }
    setCancelErr('');
    setCancelAsk(true);
  };
  const cancelRound = () => {
    setCancelAsk(false);
    if (round !== 'CONFIRMED' || roundUsed) return;
    const who = (window.LOGIN_USER && window.LOGIN_USER.name) || '—';
    const at = dvNow();
    setRound('CANCELLED');
    setRoundInfo(ri => ({ ...ri, cancelledBy: who, cancelledAt: at, cancelReason: cancelReason.trim() }));
    setCancelOpen(false);
    audit && audit.log && audit.log({
      action: 'process',
      module: 'ประมวลผลและจัดเก็บ — ประมวลปันผล',
      target: `ปีปันผล ${roundInfo.year}`,
      summary: `${roundInfo.no} · ยกเลิกรอบ · เหตุผล: ${cancelReason.trim()}`
    });
    onToast && onToast(`ยกเลิกรอบปันผล–เฉลี่ยคืน ปี ${roundInfo.year} แล้ว — ผลของรอบนี้ไม่ใช้จ่าย`);
  };

  const dvJob = useDvJob(onToast);
  // [บั๊กยกเลิกรอบ] แผงยกเลิกรอบเคยอยู่ท้ายหน้า (ใต้ตารางสรุป) กดแล้วผู้ใช้มองไม่เห็น → ย้ายขึ้นใต้แถบสถานะรอบ + เลื่อนมาให้เห็น + โฟกัสช่องเหตุผล
  const cancelBoxRef = React.useRef(null);
  React.useEffect(() => {
    const el = cancelBoxRef.current;
    if (cancelOpen && el && el.scrollIntoView) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [cancelOpen]);
  // จำลอง: "ประมวลจากข้อมูลสิ้นปีบัญชี" ใช้เวลานานจนหมดเวลา (Timeout)
  const run = () => {
    if (round === 'CONFIRMED') return; // รอบที่ยืนยันแล้วต้องยกเลิกรอบก่อนจึงคำนวณใหม่ได้
    setResult(null); setSummary(null); setPostResult(null); setCancelOpen(false); setCancelReason(''); setCancelErr('');
    dvJob.start(compute, source === 'ประมวลจากข้อมูลสิ้นปีบัญชี', 8420);
  };
  // \u2500\u2500 \u0E41\u0E1C\u0E07\u0E2A\u0E16\u0E32\u0E19\u0E30\u0E23\u0E2D\u0E1A / \u0E02\u0E31\u0E49\u0E19\u0E1C\u0E48\u0E32\u0E19\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23 / \u0E41\u0E1C\u0E07\u0E22\u0E01\u0E40\u0E25\u0E34\u0E01\u0E23\u0E2D\u0E1A (\u0E41\u0E2A\u0E14\u0E07\u0E15\u0E32\u0E21\u0E2A\u0E16\u0E32\u0E19\u0E30\u0E02\u0E2D\u0E07\u0E23\u0E2D\u0E1A) \u2500\u2500
  const h = React.createElement;
  const ri = roundInfo;
  const boxStyle = (bg, bd) => ({ display: 'flex', alignItems: 'flex-start', gap: 10, padding: '12px 16px', borderRadius: 8, marginTop: 12, fontSize: 13.5, lineHeight: 1.7, background: bg, border: '1px solid ' + bd });
  const rateText = ri ? `\u0E1B\u0E31\u0E19\u0E1C\u0E25 ${dvPct(ri.divRate)} \u00B7 \u0E40\u0E09\u0E25\u0E35\u0E48\u0E22\u0E04\u0E37\u0E19 ${dvPct(ri.rebRate)}` : '';
  let roundPanel = null;
  if (round === 'PREVIEW') {
    roundPanel = h('div', { className: 'dn-status-alert warn', role: 'status', style: { marginTop: 12 } }, h(Icon, { name: 'info', size: 15 }),
      h('span', null, h('b', null, '\u0E23\u0E2D\u0E1A\u0E17\u0E14\u0E25\u0E2D\u0E07 \u2014 \u0E22\u0E31\u0E07\u0E44\u0E21\u0E48\u0E21\u0E35\u0E1C\u0E25\u0E01\u0E31\u0E1A\u0E17\u0E30\u0E40\u0E1A\u0E35\u0E22\u0E19'), ' \u0E15\u0E23\u0E27\u0E08\u0E1C\u0E25\u0E14\u0E49\u0E32\u0E19\u0E25\u0E48\u0E32\u0E07\u0E41\u0E25\u0E49\u0E27\u0E01\u0E14 \u201C\u0E22\u0E37\u0E19\u0E22\u0E31\u0E19\u0E23\u0E2D\u0E1A\u201D \u0E40\u0E21\u0E37\u0E48\u0E2D\u0E1E\u0E23\u0E49\u0E2D\u0E21 \u00B7 \u0E16\u0E49\u0E32\u0E41\u0E01\u0E49\u0E40\u0E07\u0E37\u0E48\u0E2D\u0E19\u0E44\u0E02 \u0E15\u0E49\u0E2D\u0E07\u0E04\u0E33\u0E19\u0E27\u0E13\u0E15\u0E23\u0E27\u0E08\u0E14\u0E39\u0E43\u0E2B\u0E21\u0E48'));
  } else if (round === 'CONFIRMED' && ri) {
    roundPanel = h('div', { role: 'status', style: boxStyle('#f6ffed', '#b7eb8f') }, h(Icon, { name: 'check', size: 15 }),
      h('div', null,
        h('div', null, h('b', null, '\u0E22\u0E37\u0E19\u0E22\u0E31\u0E19\u0E23\u0E2D\u0E1A\u0E41\u0E25\u0E49\u0E27'), ` \u2014 \u0E1B\u0E35 ${ri.year} \u00B7 ${rateText} \u00B7 \u0E1C\u0E39\u0E49\u0E22\u0E37\u0E19\u0E22\u0E31\u0E19 ${ri.confirmedBy} \u00B7 ${ri.confirmedAt}`),
        roundUsed
          ? h('div', null, h('b', null, '\u0E16\u0E39\u0E01\u0E19\u0E33\u0E44\u0E1B\u0E43\u0E0A\u0E49\u0E15\u0E48\u0E2D\u0E41\u0E25\u0E49\u0E27'), ` (${ri.used.label} \u0E40\u0E21\u0E37\u0E48\u0E2D ${ri.used.at}) \u2014 \u0E22\u0E01\u0E40\u0E25\u0E34\u0E01\u0E23\u0E2D\u0E1A\u0E44\u0E21\u0E48\u0E44\u0E14\u0E49`)
          : h('div', null, '\u0E22\u0E31\u0E07\u0E44\u0E21\u0E48\u0E16\u0E39\u0E01\u0E19\u0E33\u0E44\u0E1B\u0E43\u0E0A\u0E49\u0E15\u0E48\u0E2D \u2014 \u0E22\u0E01\u0E40\u0E25\u0E34\u0E01\u0E23\u0E2D\u0E1A\u0E44\u0E14\u0E49 \u0E15\u0E23\u0E32\u0E1A\u0E17\u0E35\u0E48\u0E22\u0E31\u0E07\u0E44\u0E21\u0E48\u0E1C\u0E48\u0E32\u0E19\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E40\u0E02\u0E49\u0E32\u0E17\u0E30\u0E40\u0E1A\u0E35\u0E22\u0E19 \u00B7 \u0E40\u0E07\u0E37\u0E48\u0E2D\u0E19\u0E44\u0E02\u0E14\u0E49\u0E32\u0E19\u0E25\u0E48\u0E32\u0E07\u0E16\u0E39\u0E01\u0E25\u0E47\u0E2D\u0E01\u0E44\u0E27\u0E49')));
  } else if (round === 'CANCELLED' && ri) {
    roundPanel = h('div', { role: 'status', style: boxStyle('#fff2f0', '#ffccc7') }, h(Icon, { name: 'info', size: 15 }),
      h('div', null,
        h('div', null, h('b', null, '\u0E22\u0E01\u0E40\u0E25\u0E34\u0E01\u0E23\u0E2D\u0E1A\u0E41\u0E25\u0E49\u0E27 \u2014 \u0E1C\u0E25\u0E02\u0E2D\u0E07\u0E23\u0E2D\u0E1A\u0E19\u0E35\u0E49\u0E44\u0E21\u0E48\u0E43\u0E0A\u0E49\u0E08\u0E48\u0E32\u0E22'), ` \u00B7 \u0E1B\u0E35 ${ri.year} \u00B7 ${rateText}`),
        h('div', null, `\u0E1C\u0E39\u0E49\u0E22\u0E01\u0E40\u0E25\u0E34\u0E01 ${ri.cancelledBy} \u00B7 ${ri.cancelledAt} \u00B7 \u0E40\u0E2B\u0E15\u0E38\u0E1C\u0E25: ${ri.cancelReason}`),
        h('div', null, '\u0E04\u0E33\u0E19\u0E27\u0E13\u0E15\u0E23\u0E27\u0E08\u0E14\u0E39\u0E43\u0E2B\u0E21\u0E48\u0E44\u0E14\u0E49')));
  }
  const postPanel = round === 'CONFIRMED' ? h(ClSec, { title: '\u0E1C\u0E48\u0E32\u0E19\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E40\u0E02\u0E49\u0E32\u0E17\u0E30\u0E40\u0E1A\u0E35\u0E22\u0E19', style: { marginTop: 12 },
    hint: '\u0E17\u0E33\u0E44\u0E14\u0E49\u0E2B\u0E25\u0E31\u0E07\u0E22\u0E37\u0E19\u0E22\u0E31\u0E19\u0E23\u0E2D\u0E1A\u0E41\u0E25\u0E49\u0E27\u0E40\u0E17\u0E48\u0E32\u0E19\u0E31\u0E49\u0E19 \u00B7 \u0E40\u0E21\u0E37\u0E48\u0E2D\u0E1C\u0E48\u0E32\u0E19\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E41\u0E25\u0E49\u0E27\u0E08\u0E30\u0E16\u0E37\u0E2D\u0E27\u0E48\u0E32\u0E23\u0E2D\u0E1A\u0E19\u0E35\u0E49\u0E16\u0E39\u0E01\u0E19\u0E33\u0E44\u0E1B\u0E43\u0E0A\u0E49\u0E15\u0E48\u0E2D \u0E41\u0E25\u0E30\u0E22\u0E01\u0E40\u0E25\u0E34\u0E01\u0E23\u0E2D\u0E1A\u0E44\u0E21\u0E48\u0E44\u0E14\u0E49\u0E2D\u0E35\u0E01' },
    h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 10, alignItems: 'flex-start' } },
      h('div', null,
        h('button', { className: 'btn primary sm', disabled: roundUsed || dvJob.busy, onClick: () => setPostOpen('post') }, '\u0E1C\u0E48\u0E32\u0E19\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E1B\u0E31\u0E19\u0E1C\u0E25')),
      h('div', null,
        h('button', { className: 'btn sm', disabled: roundUsed || dvJob.busy, onClick: () => setPostOpen('postNoCalc') }, '\u0E1C\u0E48\u0E32\u0E19\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E42\u0E14\u0E22\u0E44\u0E21\u0E48\u0E04\u0E33\u0E19\u0E27\u0E13'),
        h('div', { className: 'muted', style: { fontSize: 12, marginTop: 4 } }, '\u0E43\u0E0A\u0E49\u0E40\u0E21\u0E37\u0E48\u0E2D\u0E04\u0E33\u0E19\u0E27\u0E13\u0E44\u0E27\u0E49\u0E41\u0E25\u0E49\u0E27 \u0E15\u0E49\u0E2D\u0E07\u0E01\u0E32\u0E23\u0E1C\u0E48\u0E32\u0E19\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E2D\u0E22\u0E48\u0E32\u0E07\u0E40\u0E14\u0E35\u0E22\u0E27')))) : null;
  const cancelPanel = (cancelOpen && round === 'CONFIRMED' && !roundUsed && ri) ? h(ClSec, { title: '\u0E22\u0E01\u0E40\u0E25\u0E34\u0E01\u0E23\u0E2D\u0E1A', style: { marginTop: 12 },
    hint: '\u0E22\u0E01\u0E40\u0E25\u0E34\u0E01\u0E44\u0E14\u0E49\u0E40\u0E09\u0E1E\u0E32\u0E30\u0E23\u0E2D\u0E1A\u0E17\u0E35\u0E48\u0E22\u0E31\u0E07\u0E44\u0E21\u0E48\u0E16\u0E39\u0E01\u0E19\u0E33\u0E44\u0E1B\u0E43\u0E0A\u0E49\u0E15\u0E48\u0E2D \u00B7 \u0E1C\u0E25\u0E02\u0E2D\u0E07\u0E23\u0E2D\u0E1A\u0E19\u0E35\u0E49\u0E08\u0E30\u0E44\u0E21\u0E48\u0E43\u0E0A\u0E49\u0E08\u0E48\u0E32\u0E22 \u0E41\u0E25\u0E30\u0E04\u0E33\u0E19\u0E27\u0E13\u0E15\u0E23\u0E27\u0E08\u0E14\u0E39\u0E43\u0E2B\u0E21\u0E48\u0E44\u0E14\u0E49' },
    h('div', { style: { marginTop: 10, fontSize: 13.5, lineHeight: 1.7 } }, `\u0E23\u0E2D\u0E1A \u0E1B\u0E35 ${ri.year} \u00B7 ${rateText} \u00B7 \u0E22\u0E37\u0E19\u0E22\u0E31\u0E19\u0E42\u0E14\u0E22 ${ri.confirmedBy} \u00B7 ${ri.confirmedAt} \u00B7 \u0E22\u0E31\u0E07\u0E44\u0E21\u0E48\u0E16\u0E39\u0E01\u0E19\u0E33\u0E44\u0E1B\u0E43\u0E0A\u0E49\u0E15\u0E48\u0E2D`),
    h('div', { style: { marginTop: 10, maxWidth: 640 } },
      h('div', { style: { fontSize: 13, marginBottom: 4 } }, '\u0E40\u0E2B\u0E15\u0E38\u0E1C\u0E25\u0E17\u0E35\u0E48\u0E22\u0E01\u0E40\u0E25\u0E34\u0E01\u0E23\u0E2D\u0E1A ', h('span', { style: { color: 'var(--error, #ff4d4f)' } }, '*')),
      h('textarea', { className: 'l2-input', rows: 3, autoFocus: true, value: cancelReason, style: { width: '100%', height: 'auto', resize: 'vertical' },
        onChange: e => { setCancelReason(e.target.value); setCancelErr(''); } })),
    cancelErr && h('div', { className: 'sr-error', role: 'alert', style: { marginTop: 8 } }, h(Icon, { name: 'info', size: 14 }), ' ', cancelErr),
    h('div', { style: { display: 'flex', gap: 8, marginTop: 12 } },
      h('button', { className: 'btn danger sm', onClick: askCancel }, '\u0E22\u0E01\u0E40\u0E25\u0E34\u0E01\u0E23\u0E2D\u0E1A'),
      h('button', { className: 'btn sm', onClick: () => { setCancelOpen(false); setCancelErr(''); } }, '\u0E1B\u0E34\u0E14'))) : null;
  // ข้อความบอกขั้นต่อไป — ให้ผู้ใช้รู้เสมอว่าปุ่มไหนกดได้/ถูกล็อกเพราะอะไร (ไม่ปล่อยให้ปุ่มเทาโดยไม่บอกเหตุ)
  const stepText = dvJob.busy ? 'กำลังคำนวณ — ปุ่มอื่นกดได้เมื่อคำนวณเสร็จ (หรือกด “หยุดประมวลผล”)'
    : round === 'PREVIEW' ? 'ขั้นต่อไป: ตรวจผลด้านล่าง แล้วกด “ยืนยันรอบ” · “ยกเลิกรอบ” ใช้ได้หลังยืนยันรอบแล้ว · ถ้าแก้เงื่อนไขต้องคำนวณตรวจดูใหม่'
    : round === 'CONFIRMED' && !roundUsed ? 'ขั้นต่อไป: กด “ผ่านรายการ” ที่ส่วนด้านล่าง หรือกด “ยกเลิกรอบ” ที่ปุ่มด้านบนของหน้า (จะมีช่องกรอกเหตุผลขึ้นใต้แถบสีเขียวนี้) · “คำนวณตรวจดู” และ “ล้างข้อมูล” ถูกล็อกจนกว่าจะยกเลิกรอบ'
    : round === 'CONFIRMED' ? 'รอบนี้ผ่านรายการแล้ว — ยกเลิกรอบ ล้างข้อมูล และคำนวณใหม่ในหน้านี้ไม่ได้อีก'
    : round === 'CANCELLED' ? 'ขั้นต่อไป: กด “คำนวณตรวจดู” เพื่อเริ่มรอบใหม่ได้'
    : 'ขั้นตอน: กด “คำนวณตรวจดู” → “ยืนยันรอบ” → “ผ่านรายการ” (หรือ “ยกเลิกรอบ” ถ้ายังไม่ผ่านรายการ) · ปุ่มที่ยังกดไม่ได้จะเป็นสีเทาจนถึงขั้นของมัน';
  const stepHint = h('div', { 'data-step-hint': 'y', className: 'muted', style: { fontSize: 12.5, lineHeight: 1.6, marginTop: 10 } }, stepText);
  const cancelBox = cancelPanel ? h('div', { ref: cancelBoxRef }, cancelPanel) : null;
  const dvModals = ri ? [
    confirmOpen && h(DvRoundConfirm, { key: 'cf', next: true, title: '\u0E22\u0E37\u0E19\u0E22\u0E31\u0E19\u0E23\u0E2D\u0E1A\u0E1B\u0E31\u0E19\u0E1C\u0E25\u2013\u0E40\u0E09\u0E25\u0E35\u0E48\u0E22\u0E04\u0E37\u0E19', subtitle: `\u0E1B\u0E35 ${ri.year} \u00B7 ${ri.no}`,
      detail: `${rateText}\n\u0E23\u0E27\u0E21\u0E08\u0E31\u0E14\u0E2A\u0E23\u0E23 ${clMoney(ri.grand)} \u0E1A\u0E32\u0E17 \u00B7 \u0E21\u0E35\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E44\u0E21\u0E48\u0E1C\u0E48\u0E32\u0E19 ${ri.failed} \u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\n\u0E2B\u0E25\u0E31\u0E07\u0E22\u0E37\u0E19\u0E22\u0E31\u0E19 \u0E40\u0E07\u0E37\u0E48\u0E2D\u0E19\u0E44\u0E02\u0E02\u0E2D\u0E07\u0E23\u0E2D\u0E1A\u0E19\u0E35\u0E49\u0E08\u0E30\u0E16\u0E39\u0E01\u0E25\u0E47\u0E2D\u0E01 \u0E41\u0E25\u0E30\u0E1C\u0E48\u0E32\u0E19\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E40\u0E02\u0E49\u0E32\u0E17\u0E30\u0E40\u0E1A\u0E35\u0E22\u0E19\u0E44\u0E14\u0E49\n\u0E22\u0E01\u0E40\u0E25\u0E34\u0E01\u0E23\u0E2D\u0E1A\u0E44\u0E14\u0E49 \u0E15\u0E23\u0E32\u0E1A\u0E17\u0E35\u0E48\u0E22\u0E31\u0E07\u0E44\u0E21\u0E48\u0E1C\u0E48\u0E32\u0E19\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23`,
      cancelLabel: '\u0E01\u0E25\u0E31\u0E1A\u0E44\u0E1B\u0E15\u0E23\u0E27\u0E08', confirmLabel: '\u0E22\u0E37\u0E19\u0E22\u0E31\u0E19\u0E23\u0E2D\u0E1A', onCancel: () => setConfirmOpen(false), onConfirm: confirmRound }),
    postOpen && h(DvRoundConfirm, { key: 'pt', next: true, title: '\u0E1C\u0E48\u0E32\u0E19\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E40\u0E02\u0E49\u0E32\u0E17\u0E30\u0E40\u0E1A\u0E35\u0E22\u0E19', subtitle: `\u0E1B\u0E35 ${ri.year} \u00B7 ${ri.no}`,
      detail: `${postOpen === 'postNoCalc' ? '\u0E1C\u0E48\u0E32\u0E19\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E42\u0E14\u0E22\u0E44\u0E21\u0E48\u0E04\u0E33\u0E19\u0E27\u0E13' : '\u0E1C\u0E48\u0E32\u0E19\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E1B\u0E31\u0E19\u0E1C\u0E25'}\n\u0E40\u0E21\u0E37\u0E48\u0E2D\u0E1C\u0E48\u0E32\u0E19\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E41\u0E25\u0E49\u0E27 \u0E23\u0E2D\u0E1A\u0E19\u0E35\u0E49\u0E08\u0E30\u0E16\u0E37\u0E2D\u0E27\u0E48\u0E32\u0E16\u0E39\u0E01\u0E19\u0E33\u0E44\u0E1B\u0E43\u0E0A\u0E49\u0E15\u0E48\u0E2D \u0E41\u0E25\u0E30\u0E22\u0E01\u0E40\u0E25\u0E34\u0E01\u0E23\u0E2D\u0E1A\u0E44\u0E21\u0E48\u0E44\u0E14\u0E49\u0E2D\u0E35\u0E01`,
      cancelLabel: '\u0E01\u0E25\u0E31\u0E1A\u0E44\u0E1B\u0E01\u0E48\u0E2D\u0E19', confirmLabel: '\u0E1C\u0E48\u0E32\u0E19\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23', onCancel: () => setPostOpen(null), onConfirm: () => postRound(postOpen) }),
    cancelAsk && h(DvRoundConfirm, { key: 'cc', next: false, title: '\u0E22\u0E37\u0E19\u0E22\u0E31\u0E19\u0E22\u0E01\u0E40\u0E25\u0E34\u0E01\u0E23\u0E2D\u0E1A', subtitle: `\u0E1B\u0E35 ${ri.year} \u00B7 ${ri.no}`,
      detail: `${rateText}\n\u0E40\u0E2B\u0E15\u0E38\u0E1C\u0E25: ${cancelReason.trim()}\n\u0E1C\u0E25\u0E02\u0E2D\u0E07\u0E23\u0E2D\u0E1A\u0E19\u0E35\u0E49\u0E08\u0E30\u0E44\u0E21\u0E48\u0E43\u0E0A\u0E49\u0E08\u0E48\u0E32\u0E22 \u0E41\u0E25\u0E30\u0E04\u0E33\u0E19\u0E27\u0E13\u0E15\u0E23\u0E27\u0E08\u0E14\u0E39\u0E43\u0E2B\u0E21\u0E48\u0E44\u0E14\u0E49`,
      cancelLabel: '\u0E01\u0E25\u0E31\u0E1A\u0E44\u0E1B\u0E41\u0E01\u0E49\u0E44\u0E02', confirmLabel: '\u0E22\u0E01\u0E40\u0E25\u0E34\u0E01\u0E23\u0E2D\u0E1A', onCancel: () => setCancelAsk(false), onConfirm: cancelRound })
  ] : null;
  // ตัวอย่างผลรายสมาชิก (ข้อมูลสาธิตของต้นแบบ) — คิดจากอัตราที่ใช้ในรอบนี้ · ใช้ดูว่าแต่ละรายได้/ไม่ได้ และสถานะตามรอบ
  const demoPanel = (ri && summary) ? (() => {
    const dr = Number(ri.divRate) || 0, rr = Number(ri.rebRate) || 0;
    const rows = DV_DEMO_MEMBERS.map(m => ({ m, div: m.noDiv ? 0 : m.shares * dr / 100, reb: m.noReb ? 0 : m.interest * rr / 100 }));
    const sumDiv = rows.reduce((a, r) => a + r.div, 0), sumReb = rows.reduce((a, r) => a + r.reb, 0);
    const statusOf = r => {
      if (round === 'CANCELLED') return { t: 'ยกเลิกรอบ — ไม่ใช้จ่าย', pill: 'neutral' };
      if (r.div === 0 && r.reb === 0) return { t: 'ไม่มียอดเข้าทะเบียน', pill: 'neutral' };
      if (round === 'CONFIRMED' && roundUsed) return { t: ri.used.label === 'ผ่านรายการโดยไม่คำนวณ' ? 'ผ่านรายการโดยไม่คำนวณแล้ว' : 'ผ่านรายการเข้าทะเบียนแล้ว', pill: 'ok' };
      if (round === 'CONFIRMED') return { t: 'ยืนยันรอบแล้ว — รอผ่านรายการ', pill: 'ok' };
      return { t: 'รอบทดลอง — ยังไม่มีผลกับทะเบียน', pill: 'warn' };
    };
    const th = (t, num) => h('th', { className: num ? 'num' : undefined, style: { minWidth: num ? 120 : 110 } }, t);
    const cell = (amt, why) => amt > 0 ? clMoney(amt) : h('span', { style: { color: 'var(--error, #ff4d4f)' } }, why ? 'ไม่ผ่าน — ' + why : '0.00');
    return h(ClSec, { title: 'ตัวอย่างผลรายสมาชิก (ข้อมูลสาธิตของต้นแบบ)', style: { marginTop: 12 },
      hint: `สมาชิกตัวอย่าง ${rows.length} ราย (ชื่อและตัวเลขเป็นค่าสมมติ ไม่ใช่ข้อมูลจริง) · คิดด้วยอัตราของรอบนี้: ${rateText} · เปลี่ยนอัตราแล้วคำนวณตรวจดูใหม่ ตัวเลขจะเปลี่ยนตาม` },
      h('div', { className: 'table-wrap', style: { marginTop: 10, overflowX: 'auto' } },
        h('table', { className: 'tbl', style: { fontSize: 12.5 } },
          h('thead', null, h('tr', null, th('เลขสมาชิก'), th('ชื่อ'), th('ทุนเรือนหุ้นเฉลี่ย (บาท)', true), th('ดอกเบี้ยที่ชำระ (บาท)', true), th('ยอดปันผล (บาท)', true), th('ยอดเฉลี่ยคืน (บาท)', true), th('สถานะ'))),
          h('tbody', null,
            rows.map(r => { const st = statusOf(r); return h('tr', { key: r.m.code },
              h('td', { className: 'mono' }, r.m.code), h('td', null, r.m.name),
              h('td', { className: 'num mono' }, clMoney(r.m.shares)), h('td', { className: 'num mono' }, clMoney(r.m.interest)),
              h('td', { className: 'num mono' }, cell(r.div, r.m.noDiv)), h('td', { className: 'num mono' }, cell(r.reb, r.m.noReb)),
              h('td', null, h('span', { className: 'pill ' + st.pill }, st.t))); }),
            h('tr', { style: { fontWeight: 700, background: 'var(--surface-muted, #FAFAFA)' } },
              h('td', { colSpan: 4 }, 'รวมสมาชิกตัวอย่าง'), h('td', { className: 'num mono' }, clMoney(sumDiv)), h('td', { className: 'num mono' }, clMoney(sumReb)), h('td', null, ''))))));
  })() : null;
  return /*#__PURE__*/React.createElement("div", {
    "data-screen-label": "\u0E1B\u0E23\u0E30\u0E21\u0E27\u0E25\u0E1B\u0E31\u0E19\u0E1C\u0E25"
  },/*#__PURE__*/React.createElement(ClHead, {
    icon: "shares",
    title: "\u0E1B\u0E23\u0E30\u0E21\u0E27\u0E25\u0E1B\u0E31\u0E19\u0E1C\u0E25",
    subtitle: "\u0E1B\u0E23\u0E30\u0E21\u0E27\u0E25\u0E1C\u0E25\u0E41\u0E25\u0E30\u0E08\u0E31\u0E14\u0E40\u0E01\u0E47\u0E1A \xB7 \u0E1B\u0E31\u0E19\u0E1C\u0E25\u2013\u0E40\u0E09\u0E25\u0E35\u0E48\u0E22\u0E04\u0E37\u0E19 \u2014 \u0E04\u0E33\u0E19\u0E27\u0E13\u0E41\u0E25\u0E30\u0E1C\u0E48\u0E32\u0E19\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E1B\u0E31\u0E19\u0E1C\u0E25\u0E41\u0E25\u0E30\u0E40\u0E09\u0E25\u0E35\u0E48\u0E22\u0E04\u0E37\u0E19\u0E1B\u0E23\u0E30\u0E08\u0E33\u0E1B\u0E35",
    actions: /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("button", {
      className: "btn primary sm",
      onClick: run,
    disabled: dvJob.busy || round === 'CONFIRMED',
      title: round === 'CONFIRMED' ? '\u0E23\u0E2D\u0E1A\u0E19\u0E35\u0E49\u0E22\u0E37\u0E19\u0E22\u0E31\u0E19\u0E41\u0E25\u0E49\u0E27 \u2014 \u0E15\u0E49\u0E2D\u0E07\u0E22\u0E01\u0E40\u0E25\u0E34\u0E01\u0E23\u0E2D\u0E1A\u0E01\u0E48\u0E2D\u0E19\u0E08\u0E36\u0E07\u0E08\u0E30\u0E04\u0E33\u0E19\u0E27\u0E13\u0E43\u0E2B\u0E21\u0E48\u0E44\u0E14\u0E49' : undefined
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "check",
      size: 13
    }), " \u0E04\u0E33\u0E19\u0E27\u0E13\u0E15\u0E23\u0E27\u0E08\u0E14\u0E39"), /*#__PURE__*/React.createElement("button", {
      className: "btn sm",
      onClick: () => setConfirmOpen(true),
      disabled: round !== 'PREVIEW' || dvJob.busy,
      title: round === 'PREVIEW' ? undefined : '\u0E15\u0E49\u0E2D\u0E07\u0E04\u0E33\u0E19\u0E27\u0E13\u0E15\u0E23\u0E27\u0E08\u0E14\u0E39\u0E01\u0E48\u0E2D\u0E19'
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "check",
      size: 13
    }), " \u0E22\u0E37\u0E19\u0E22\u0E31\u0E19\u0E23\u0E2D\u0E1A"), /*#__PURE__*/React.createElement("button", {
      className: "btn sm",
      onClick: () => { setCancelOpen(o => !o); setCancelErr(''); },
      disabled: round !== 'CONFIRMED' || roundUsed || dvJob.busy,
      title: roundUsed ? '\u0E23\u0E2D\u0E1A\u0E19\u0E35\u0E49\u0E16\u0E39\u0E01\u0E19\u0E33\u0E44\u0E1B\u0E43\u0E0A\u0E49\u0E15\u0E48\u0E2D\u0E41\u0E25\u0E49\u0E27 (\u0E1C\u0E48\u0E32\u0E19\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E40\u0E02\u0E49\u0E32\u0E17\u0E30\u0E40\u0E1A\u0E35\u0E22\u0E19\u0E41\u0E25\u0E49\u0E27) \u0E22\u0E01\u0E40\u0E25\u0E34\u0E01\u0E23\u0E2D\u0E1A\u0E44\u0E21\u0E48\u0E44\u0E14\u0E49' : round === 'CONFIRMED' ? undefined : '\u0E22\u0E01\u0E40\u0E25\u0E34\u0E01\u0E23\u0E2D\u0E1A\u0E44\u0E14\u0E49\u0E40\u0E09\u0E1E\u0E32\u0E30\u0E23\u0E2D\u0E1A\u0E17\u0E35\u0E48\u0E22\u0E37\u0E19\u0E22\u0E31\u0E19\u0E41\u0E25\u0E49\u0E27\u0E41\u0E25\u0E30\u0E22\u0E31\u0E07\u0E44\u0E21\u0E48\u0E1C\u0E48\u0E32\u0E19\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23'
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "close",
      size: 13
    }), " \u0E22\u0E01\u0E40\u0E25\u0E34\u0E01\u0E23\u0E2D\u0E1A"), /*#__PURE__*/React.createElement("button", {
      className: "btn sm",
      disabled: round === 'CONFIRMED' || dvJob.busy, // \u0E25\u0E49\u0E32\u0E07\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E44\u0E21\u0E48\u0E44\u0E14\u0E49\u0E23\u0E30\u0E2B\u0E27\u0E48\u0E32\u0E07\u0E01\u0E33\u0E25\u0E31\u0E07\u0E04\u0E33\u0E19\u0E27\u0E13
      title: round === 'CONFIRMED' ? '\u0E23\u0E2D\u0E1A\u0E17\u0E35\u0E48\u0E22\u0E37\u0E19\u0E22\u0E31\u0E19\u0E41\u0E25\u0E49\u0E27\u0E25\u0E49\u0E32\u0E07\u0E08\u0E32\u0E01\u0E2B\u0E19\u0E49\u0E32\u0E19\u0E35\u0E49\u0E44\u0E21\u0E48\u0E44\u0E14\u0E49 \u2014 \u0E15\u0E49\u0E2D\u0E07\u0E22\u0E01\u0E40\u0E25\u0E34\u0E01\u0E23\u0E2D\u0E1A\u0E01\u0E48\u0E2D\u0E19' : dvJob.busy ? '\u0E01\u0E33\u0E25\u0E31\u0E07\u0E04\u0E33\u0E19\u0E27\u0E13 \u2014 \u0E01\u0E14 \u201C\u0E2B\u0E22\u0E38\u0E14\u0E1B\u0E23\u0E30\u0E21\u0E27\u0E25\u0E1C\u0E25\u201D \u0E01\u0E48\u0E2D\u0E19\u0E08\u0E36\u0E07\u0E08\u0E30\u0E25\u0E49\u0E32\u0E07\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E44\u0E14\u0E49' : undefined,
      onClick: () => {
        setResult(null);
        setSummary(null);
        setPostResult(null);
        setRound(null);
        setRoundInfo(null);
        setCancelOpen(false);
      }
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "refresh",
      size: 13
    }), " \u0E25\u0E49\u0E32\u0E07\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25"))
  }), stepHint, roundPanel, cancelBox, /*#__PURE__*/React.createElement("fieldset", {
    // \u0E23\u0E2D\u0E1A\u0E17\u0E35\u0E48\u0E22\u0E37\u0E19\u0E22\u0E31\u0E19\u0E41\u0E25\u0E49\u0E27\u0E25\u0E47\u0E2D\u0E01\u0E40\u0E07\u0E37\u0E48\u0E2D\u0E19\u0E44\u0E02\u0E44\u0E27\u0E49 (\u0E15\u0E23\u0E36\u0E07\u0E04\u0E48\u0E32\u0E02\u0E2D\u0E07\u0E23\u0E2D\u0E1A) \u2014 \u0E41\u0E01\u0E49\u0E44\u0E14\u0E49\u0E2D\u0E35\u0E01\u0E40\u0E21\u0E37\u0E48\u0E2D\u0E22\u0E01\u0E40\u0E25\u0E34\u0E01\u0E23\u0E2D\u0E1A
    disabled: round === 'CONFIRMED' || dvJob.busy, // ล็อกช่องเงื่อนไขระหว่างกำลังคำนวณด้วย
    style: { border: 0, padding: 0, margin: 0, minWidth: 0 }
  }, /*#__PURE__*/React.createElement(ClSec, {
    title: "\u0E40\u0E07\u0E37\u0E48\u0E2D\u0E19\u0E44\u0E02\u0E01\u0E32\u0E23\u0E1B\u0E31\u0E19\u0E1C\u0E25 \u2013 \u0E40\u0E09\u0E25\u0E35\u0E48\u0E22\u0E04\u0E37\u0E19"
  },/*#__PURE__*/React.createElement("div", {
    className: "icr-strip"
  }, /*#__PURE__*/React.createElement(PcClFld, {
    label: "\u0E1B\u0E35\u0E1B\u0E31\u0E19\u0E1C\u0E25",
    w: 150,
    required: true
  }, /*#__PURE__*/React.createElement("input", {
    className: "l2-input",
    value: year,
    onChange: e => {
      setYear(e.target.value);
      setResult(null);
    },
    style: {
      textAlign: 'right'
    }
  })), /*#__PURE__*/React.createElement(PcClFld, {
    label: "\u0E27\u0E31\u0E19\u0E17\u0E35\u0E48\u0E40\u0E23\u0E34\u0E48\u0E21\u0E1B\u0E35\u0E1A\u0E31\u0E0D\u0E0A\u0E35",
    w: 180
  }, /*#__PURE__*/React.createElement("input", {
    className: "l2-input",
    type: "date",
    value: from,
    onChange: e => {
      setFrom(e.target.value);
      setResult(null);
    }
  })), /*#__PURE__*/React.createElement(PcClFld, {
    label: "\u0E27\u0E31\u0E19\u0E17\u0E35\u0E48\u0E2A\u0E34\u0E49\u0E19\u0E2A\u0E38\u0E14\u0E1B\u0E35\u0E1A\u0E31\u0E0D\u0E0A\u0E35",
    w: 180
  }, /*#__PURE__*/React.createElement("input", {
    className: "l2-input",
    type: "date",
    value: to,
    onChange: e => {
      setTo(e.target.value);
      setResult(null);
    }
  })), /*#__PURE__*/React.createElement(PcClFld, {
    label: "% \u0E1B\u0E31\u0E19\u0E1C\u0E25",
    w: 140,
    required: true
  }, /*#__PURE__*/React.createElement("input", {
    className: "l2-input",
    value: divRate,
    onChange: e => {
      setDivRate(e.target.value);
      setResult(null);
    },
    style: {
      textAlign: 'right'
    }
  })), /*#__PURE__*/React.createElement(PcClFld, {
    label: "% \u0E40\u0E09\u0E25\u0E35\u0E48\u0E22\u0E04\u0E37\u0E19",
    w: 140,
    required: true
  }, /*#__PURE__*/React.createElement("input", {
    className: "l2-input",
    value: rebRate,
    onChange: e => {
      setRebRate(e.target.value);
      setResult(null);
    },
    style: {
      textAlign: 'right'
    }
  })), /*#__PURE__*/React.createElement(PcClFld, {
    label: "\u0E1B\u0E23\u0E30\u0E21\u0E27\u0E25",
    w: 230
  }, /*#__PURE__*/React.createElement("select", {
    className: "l2-select",
    value: source,
    onChange: e => {
      setSource(e.target.value);
      setResult(null);
    }
  }, ['ประมวลจากข้อมูลปัจจุบัน', 'ประมวลจากข้อมูลสิ้นปีบัญชี', 'ประมวลจากข้อมูลที่ตั้งไว้'].map(o => /*#__PURE__*/React.createElement("option", {
    key: o
  }, o))))), /*#__PURE__*/React.createElement("div", {
    style: {
      marginTop: 14,
      display: 'grid',
      gap: 10
    }
  }, /*#__PURE__*/React.createElement(ClCheck, {
    label: "\u0E15\u0E31\u0E49\u0E07\u0E2A\u0E31\u0E07\u0E01\u0E31\u0E14\u0E1B\u0E31\u0E19\u0E1C\u0E25",
    checked: setAffil,
    onChange: v => {
      setSetAffil(v);
      setResult(null);
    }
  })))), summary && /*#__PURE__*/React.createElement(ClSec, {
    title: "\u0E2A\u0E23\u0E38\u0E1B\u0E22\u0E2D\u0E14\u0E08\u0E31\u0E14\u0E2A\u0E23\u0E23",
    style: {
      marginTop: 12
    }
  }, /*#__PURE__*/React.createElement("div", {
    className: "table-wrap",
    style: {
      marginTop: 10,
      overflowX: 'auto'
    }
  }, /*#__PURE__*/React.createElement("table", {
    className: "tbl",
    style: {
      fontSize: 12.5
    }
  }, /*#__PURE__*/React.createElement("thead", null, /*#__PURE__*/React.createElement("tr", null, /*#__PURE__*/React.createElement("th", {
    style: {
      minWidth: 300
    }
  }, "\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23"), /*#__PURE__*/React.createElement("th", {
    className: "num",
    style: {
      minWidth: 180
    }
  }, "\u0E08\u0E33\u0E19\u0E27\u0E19\u0E40\u0E07\u0E34\u0E19 (\u0E1A\u0E32\u0E17)"))), /*#__PURE__*/React.createElement("tbody", null, summary.map(s => /*#__PURE__*/React.createElement("tr", {
    key: s.label
  }, /*#__PURE__*/React.createElement("td", null, s.label), /*#__PURE__*/React.createElement("td", {
    className: "num mono"
  }, clMoney(s.value)))))))), demoPanel, postPanel, React.createElement(DvJobBanner, { job: dvJob.job, onStop: dvJob.stop, onRetry: run }), /*#__PURE__*/React.createElement(ClResult, {
    result: result
  }), postResult && h('div', { key: 'post-result' },
    h('div', { style: { marginTop: 16, fontSize: 14, fontWeight: 600 } }, 'ผลการผ่านรายการเข้าทะเบียน'),
    h(ClResult, { result: postResult })), dvModals);
}

// ════════════════════════════════════════════════════════════════════
//  ③ ประมวลตั้งค่าคีย์ปันผลเฉลี่ยคืน
// ════════════════════════════════════════════════════════════════════
const DV_KEY_CONDS = ['ตั้งปันผลเฉลี่ยคืนยกมา', 'ตั้งคีย์ปันผลเฉลี่ยคืนใหม่ทั้งหมด', 'ตั้งเฉพาะสมาชิกที่ยังไม่มีคีย์', 'ล้างคีย์ปันผลเฉลี่ยคืนของปี'];
function DividendKeySetupPage({
  onToast
}) {
  const {
    useState
  } = React;
  const audit = clAudit();
  const years = dvYears();
  const [cond, setCond] = useState(DV_KEY_CONDS[0]);
  const [divYear, setDivYear] = useState(years[0]);
  const [baseYear, setBaseYear] = useState(years[1]);
  const [result, setResult] = useState(null);
  const compute = () => {
    const clearing = cond.startsWith('ล้าง');
    const steps = [{
      label: 'ตรวจสอบทะเบียนสมาชิกที่มีสิทธิ์',
      total: 8420,
      failed: 0
    }, {
      label: clearing ? `ล้างคีย์ปันผล–เฉลี่ยคืน ปี ${divYear}` : `ตั้งค่าคีย์ปันผล–เฉลี่ยคืน ปี ${divYear} จากปี ${baseYear}`,
      total: 8420,
      failed: clearing ? 1 : 7,
      refPrefix: 'KEY-',
      reason: ['ไม่พบคีย์ปันผลของปีตั้งต้น', 'สมาชิกเข้าใหม่ระหว่างปี ไม่มียอดยกมา', 'คีย์ซ้ำกับที่ตั้งไว้แล้ว']
    }, {
      label: 'บันทึกคีย์เข้าทะเบียนปันผล',
      total: 8420,
      failed: 0
    }];
    const r = clRun({
      no: `DVK${divYear.slice(-2)}${String(Math.floor(Math.random() * 9000) + 1000)}`,
      steps
    });
    setResult(r);
    audit && audit.log && audit.log({
      action: 'process',
      module: 'ประมวลผลและจัดเก็บ — ประมวลตั้งค่าคีย์ปันผลเฉลี่ยคืน',
      target: `ปีปันผล ${divYear} · ปีตั้งต้น ${baseYear}`,
      summary: `${r.no} · ${cond} · ${r.total} เคส · ไม่ผ่าน ${r.failed}`
    });
    onToast && onToast(`${cond} ปี ${divYear} เรียบร้อยแล้ว`);
  };

  const dvJob = useDvJob(onToast);
  // จำลอง: เงื่อนไข "ล้างคีย์…" ใช้เวลานานจนหมดเวลา (Timeout)
  const run = () => { setResult(null); dvJob.start(compute, cond.startsWith('ล้าง'), 42376); };
  return /*#__PURE__*/React.createElement("div", {
    "data-screen-label": "\u0E1B\u0E23\u0E30\u0E21\u0E27\u0E25\u0E15\u0E31\u0E49\u0E07\u0E04\u0E48\u0E32\u0E04\u0E35\u0E22\u0E4C\u0E1B\u0E31\u0E19\u0E1C\u0E25\u0E40\u0E09\u0E25\u0E35\u0E48\u0E22\u0E04\u0E37\u0E19"
  }, /*#__PURE__*/React.createElement(ClHead, {
    icon: "shares",
    title: "\u0E1B\u0E23\u0E30\u0E21\u0E27\u0E25\u0E15\u0E31\u0E49\u0E07\u0E04\u0E48\u0E32\u0E04\u0E35\u0E22\u0E4C\u0E1B\u0E31\u0E19\u0E1C\u0E25\u0E40\u0E09\u0E25\u0E35\u0E48\u0E22\u0E04\u0E37\u0E19",
    subtitle: "\u0E1B\u0E23\u0E30\u0E21\u0E27\u0E25\u0E1C\u0E25\u0E41\u0E25\u0E30\u0E08\u0E31\u0E14\u0E40\u0E01\u0E47\u0E1A \xB7 \u0E1B\u0E31\u0E19\u0E1C\u0E25\u2013\u0E40\u0E09\u0E25\u0E35\u0E48\u0E22\u0E04\u0E37\u0E19 \u2014 \u0E15\u0E31\u0E49\u0E07\u0E04\u0E48\u0E32\u0E04\u0E35\u0E22\u0E4C\u0E1B\u0E31\u0E19\u0E1C\u0E25\u0E41\u0E25\u0E30\u0E40\u0E09\u0E25\u0E35\u0E48\u0E22\u0E04\u0E37\u0E19\u0E22\u0E01\u0E21\u0E32\u0E02\u0E2D\u0E07\u0E41\u0E15\u0E48\u0E25\u0E30\u0E1B\u0E35",
    actions: /*#__PURE__*/React.createElement(ClRunBtn, {
      label: "\u0E1B\u0E23\u0E30\u0E21\u0E27\u0E25",
      onClick: run,
      disabled: dvJob.busy
    })
  }), /*#__PURE__*/React.createElement(ClSec, {
    title: "\u0E40\u0E07\u0E37\u0E48\u0E2D\u0E19\u0E44\u0E02\u0E01\u0E32\u0E23\u0E15\u0E31\u0E49\u0E07\u0E04\u0E48\u0E32\u0E04\u0E35\u0E22\u0E4C"
  }, /*#__PURE__*/React.createElement("div", {
    className: "icr-strip"
  }, /*#__PURE__*/React.createElement(PcClFld, {
    label: "\u0E40\u0E07\u0E37\u0E48\u0E2D\u0E19\u0E44\u0E02",
    w: 280,
    required: true
  }, /*#__PURE__*/React.createElement("select", {
    className: "l2-select",
    value: cond,
    onChange: e => {
      setCond(e.target.value);
      setResult(null);
    }
  }, DV_KEY_CONDS.map(o => /*#__PURE__*/React.createElement("option", {
    key: o
  }, o)))), /*#__PURE__*/React.createElement(PcClFld, {
    label: "\u0E1B\u0E35\u0E1B\u0E31\u0E19\u0E1C\u0E25",
    w: 150,
    required: true
  }, /*#__PURE__*/React.createElement("select", {
    className: "l2-select",
    value: divYear,
    onChange: e => {
      setDivYear(e.target.value);
      setResult(null);
    }
  }, years.map(y => /*#__PURE__*/React.createElement("option", {
    key: y
  }, y)))), /*#__PURE__*/React.createElement(PcClFld, {
    label: "\u0E1B\u0E35\u0E15\u0E31\u0E49\u0E07\u0E15\u0E49\u0E19",
    w: 150,
    required: true
  }, /*#__PURE__*/React.createElement("select", {
    className: "l2-select",
    value: baseYear,
    disabled: cond.startsWith('ล้าง'),
    onChange: e => {
      setBaseYear(e.target.value);
      setResult(null);
    }
  }, years.map(y => /*#__PURE__*/React.createElement("option", {
    key: y
  }, y)))), /*#__PURE__*/React.createElement(PcClFld, {
    label: "\u0E1C\u0E39\u0E49\u0E17\u0E33\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23",
    w: 180
  }, /*#__PURE__*/React.createElement(ClRO, {
    value: (window.LOGIN_USER && window.LOGIN_USER.name) || '—'
  })))), React.createElement(DvJobBanner, { job: dvJob.job, onStop: dvJob.stop, onRetry: run }), /*#__PURE__*/React.createElement(ClResult, {
    result: result
  }));
}