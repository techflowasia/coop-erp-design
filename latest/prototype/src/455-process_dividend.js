// ════════════════════════════════════════════════════════════════════
//  ระบบประมวลผลและจัดเก็บ › ปันผล–เฉลี่ยคืน  (Level 2)
//    · ประมาณปันผล                    (process/dividend-estimate)
//    · ประมวลปันผล                    (process/dividend-process)
//    · ประมวลตั้งค่าคีย์ปันผลเฉลี่ยคืน    (process/dividend-key-setup)
//  ใช้คอมโพเนนต์ร่วมกับ 441-closing.js (ClHead / ClSec / PcClFld / ClRO / ClResult)
// ════════════════════════════════════════════════════════════════════

const dvPct = v => (Number(v) || 0).toFixed(2) + '%';
// ปีบัญชีตามที่ผู้ดูแลระบบตั้ง (ต้นแบบ: ม.ค.–ธ.ค. ของปีปันผล)
const dvFiscal = beYear => {
  const y = (Number(beYear) || clBE()) - 543;
  return {
    from: y + '-01-01',
    to: y + '-12-31'
  };
};
const DV_DISPLAY_HINT = 'ค่านี้ใช้แสดงเท่านั้น ไม่เปลี่ยนผลประมาณการ';
const dvHint = t => React.createElement("div", {
  className: "pmb-help",
  style: {
    marginTop: 4
  }
}, t);
const dvYears = () => {
  const y = clBE();
  return [y, y - 1, y - 2, y - 3, y - 4].map(String);
};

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
  const [from, setFrom] = useState(() => dvFiscal(clBE() - 1).from);
  const [to, setTo] = useState(() => dvFiscal(clBE() - 1).to);
  const [err, setErr] = useState('');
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
  // รุ่นนี้ไม่เชื่อมงานบัญชี จึงไม่มีตัวเลขกำไรสุทธิประมาณการ และไม่เทียบยอดจัดสรรกับกำไร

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
        total: div + reb
      });
    }));
    setMatrix({
      ds,
      rs,
      cells
    });
    const failed = 0;
    const r = clRun({
      no: `DVE${year.slice(-2)}${String(Math.floor(Math.random() * 9000) + 1000)}`,
      steps: [{
        label: 'ดึงฐานทุนเรือนหุ้นและดอกเบี้ยรับ',
        total: 8420,
        failed: 0
      }, {
        label: `คำนวณประมาณการ ${ds.length} × ${rs.length} อัตรา`,
        total: cells.length,
        failed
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
      summary: `${r.no} · ประมาณการ ${cells.length} กรณี`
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
  const run = () => {
    reset();
    if (from && to && to < from) { setErr('สิ้นสุดวันที่ต้องไม่ก่อนวันที่เริ่มคิดปันผล'); return; }
    setErr('');
    dvJob.start(compute, source === 'ประมวลจากข้อมูลสิ้นปีบัญชี', 8420);
  };
  return /*#__PURE__*/React.createElement("div", {
    "data-screen-label": "ประมาณปันผล"
  }, /*#__PURE__*/React.createElement(ClHead, {
    icon: "shares",
    title: "ประมาณปันผล",
    subtitle: "ประมวลผลและจัดเก็บ \xB7 ปันผล\u2013เฉลี่ยคืน \u2014 ประมาณการอัตราปันผลและเฉลี่ยคืนตามช่วงอัตราที่กำหนด",
    actions: /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("button", {
      className: "btn primary sm",
      onClick: run,
    disabled: job && job.state === 'loading'
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "check",
      size: 13
    }), " ประมวล"), /*#__PURE__*/React.createElement("button", {
      className: "btn sm",
      onClick: reset
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "refresh",
      size: 13
    }), " ล้างข้อมูล"), /*#__PURE__*/React.createElement("button", {
      className: "btn sm",
      disabled: !matrix,
      onClick: () => onToast && onToast('กำลังเตรียมไฟล์ Excel ประมาณการปันผล…')
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "download",
      size: 13
    }), " ดาวน์โหลด Excel"))
  }), /*#__PURE__*/React.createElement(ClSec, {
    title: "เงื่อนไขการเลือกประมาณปันผล \u2013 เฉลี่ยคืน"
  }, /*#__PURE__*/React.createElement("div", {
    className: "icr-strip"
  }, /*#__PURE__*/React.createElement(PcClFld, {
    label: "ปีปันผล",
    w: 150,
    required: true
  }, /*#__PURE__*/React.createElement("input", {
    className: "l2-input",
    value: year,
    onChange: e => {
      setYear(e.target.value);
      const fy = dvFiscal(e.target.value);
      setFrom(fy.from);
      setTo(fy.to);
      reset();
    },
    style: {
      textAlign: 'right'
    }
  })), /*#__PURE__*/React.createElement(PcClFld, {
    label: "วันที่เริ่มคิดปันผล",
    w: 180
  }, /*#__PURE__*/React.createElement("input", {
    className: "l2-input",
    type: "date",
    value: from,
    onChange: e => {
      setFrom(e.target.value);
      setErr('');
      reset();
    }
  }), dvHint(DV_DISPLAY_HINT)), /*#__PURE__*/React.createElement(PcClFld, {
    label: "สิ้นสุดวันที่",
    w: 180
  }, /*#__PURE__*/React.createElement("input", {
    className: "l2-input",
    type: "date",
    value: to,
    onChange: e => {
      setTo(e.target.value);
      setErr('');
      reset();
    }
  }), dvHint(DV_DISPLAY_HINT)), /*#__PURE__*/React.createElement(PcClFld, {
    label: "ประมวล",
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
  }, o))), dvHint(DV_DISPLAY_HINT))), err && React.createElement("div", {
    className: "sr-error",
    role: "alert",
    style: {
      marginTop: 12
    }
  }, React.createElement(Icon, {
    name: "info",
    size: 14
  }), " ", err), /*#__PURE__*/React.createElement("div", {
    className: "section-head",
    style: {
      marginTop: 16
    }
  }, /*#__PURE__*/React.createElement("span", {
    className: "head-bar"
  }), /*#__PURE__*/React.createElement("h3", null, "ช่วงอัตราปันผล (หุ้น)")), /*#__PURE__*/React.createElement("div", {
    className: "icr-strip"
  }, /*#__PURE__*/React.createElement(PcClFld, {
    label: "เริ่ม rate ปันผล",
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
    label: "สิ้นสุด rate ปันผล",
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
    label: "Step ปันผล",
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
  }), /*#__PURE__*/React.createElement("h3", null, "ช่วงอัตราเฉลี่ยคืน")), /*#__PURE__*/React.createElement("div", {
    className: "icr-strip"
  }, /*#__PURE__*/React.createElement(PcClFld, {
    label: "เริ่ม rate เฉลี่ยคืน",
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
    label: "สิ้นสุด rate เฉลี่ยคืน",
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
    label: "Step เฉลี่ยคืน",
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
    title: "ตารางประมาณการ",
    style: {
      marginTop: 12
    },
    hint: `ทุนเรือนหุ้นเฉลี่ย ${clMoney(SHARE_BASE)} บาท · ดอกเบี้ยเงินกู้รับ ${clMoney(INT_BASE)} บาท · เรียงอัตราปันผลน้อยไปมาก แล้วอัตราเฉลี่ยคืนน้อยไปมาก (ไฟล์ Excel เรียงเหมือนตารางนี้)`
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
  }, "ปันผล"), /*#__PURE__*/React.createElement("th", {
    style: {
      minWidth: 110
    }
  }, "เฉลี่ยคืน"), /*#__PURE__*/React.createElement("th", {
    className: "num",
    style: {
      minWidth: 150
    }
  }, "ยอดปันผล"), /*#__PURE__*/React.createElement("th", {
    className: "num",
    style: {
      minWidth: 150
    }
  }, "ยอดเฉลี่ยคืน"), /*#__PURE__*/React.createElement("th", {
    className: "num",
    style: {
      minWidth: 160
    }
  }, "รวมจัดสรร"))), /*#__PURE__*/React.createElement("tbody", null, matrix.cells.map((c, i) => /*#__PURE__*/React.createElement("tr", {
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
  }, clMoney(c.total)))))))), React.createElement(DvJobBanner, { job: job, onStop: stopJob, onRetry: run }), /*#__PURE__*/React.createElement(ClResult, {
    result: result,
    unit: "กรณี"
  }));
}

// ════════════════════════════════════════════════════════════════════
//  ② ประมวลปันผล — แยกหนึ่งรอบต่อหนึ่งชนิด (ปันผล / เฉลี่ยคืน)
//     สถานะรอบ: รอบทดลอง → ยืนยันรอบแล้ว / ยกเลิกรอบแล้ว
// ════════════════════════════════════════════════════════════════════
const DV_KINDS = [['div', 'ปันผล'], ['reb', 'เฉลี่ยคืน']];
const DV_ST = {
  trial: ['รอบทดลอง', 'warn'],
  confirmed: ['ยืนยันรอบแล้ว', 'ok'],
  cancelled: ['ยกเลิกรอบแล้ว', 'neutral']
};
const DV_SHARE_BASE = 1842500000;
const DV_INT_BASE = 268400000;
const dvBytes = s => new TextEncoder().encode(String(s || '').trim()).length;
const dvStamp = () => {
  const d = new Date();
  const p = n => String(n).padStart(2, '0');
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
};
const dvWhen = ts => {
  const m = String(ts || '').match(/^(\d{4})-(\d{2})-(\d{2})(?: (\d{2}):(\d{2}))?/);
  return m ? m[3] + '/' + m[2] + '/' + (Number(m[1]) + 543) + (m[4] ? ' ' + m[4] + ':' + m[5] + ' น.' : '') : '—';
};
const dvUser = () => window.LOGIN_USER && window.LOGIN_USER.name || 'มนตรี ศรีสุข';
// รอบของปีที่ผ่านมา (ข้อมูลสาธิต) — เก็บร่วมกันระหว่างแท็บ
window.DV_ROUNDS = window.DV_ROUNDS || [{
  no: 'DVP680412',
  year: String(clBE() - 2),
  kind: 'div',
  rate: 4.5,
  base: 1760200000,
  amount: 79209000,
  status: 'confirmed',
  confirmedBy: 'ประภา ศรีวงศ์',
  confirmedAt: clBE() - 543 - 1 + '-03-14 10:20',
  used: true,
  diffCount: 0
}, {
  no: 'DVP680413',
  year: String(clBE() - 2),
  kind: 'reb',
  rate: 9.5,
  base: 251900000,
  amount: 23930500,
  status: 'confirmed',
  confirmedBy: 'ประภา ศรีวงศ์',
  confirmedAt: clBE() - 543 - 1 + '-03-14 10:25',
  used: true,
  diffCount: 3
}];
function DividendProcessRunPage({
  onToast
}) {
  const {
    useState
  } = React;
  const audit = clAudit();
  const [tab, setTab] = useState('run');
  const [year, setYear] = useState(String(clBE() - 1));
  const fy = dvFiscal(year);
  const [kind, setKind] = useState('');
  const [rate, setRate] = useState('');
  const [source, setSource] = useState('ประมวลจากข้อมูลปัจจุบัน');
  const [setAffil, setSetAffil] = useState(true);
  const [err, setErr] = useState('');
  const [result, setResult] = useState(null);
  const [rounds, setRounds] = useState(() => window.DV_ROUNDS);
  const [ask, setAsk] = useState(null);
  const [why, setWhy] = useState('');
  const [askErr, setAskErr] = useState('');
  const save = next => {
    window.DV_ROUNDS = next;
    setRounds(next);
  };
  const yearRounds = rounds.filter(r => r.year === year);
  const live = k => yearRounds.find(r => r.kind === k && r.status !== 'cancelled');
  const kindName = k => (DV_KINDS.find(x => x[0] === k) || [])[1] || '';
  const compute = () => {
    const isDiv = kind === 'div';
    const base = isDiv ? DV_SHARE_BASE : DV_INT_BASE;
    const amt = base * Number(rate) / 100;
    const steps = [isDiv ? {
      label: 'คำนวณปันผลตามทุนเรือนหุ้น',
      total: 8420,
      failed: 6,
      refPrefix: 'DIV-',
      reason: ['ไม่พบยอดหุ้นสะสมของสมาชิก', 'สมาชิกลาออกก่อนวันปิดบัญชี']
    } : {
      label: 'คำนวณเฉลี่ยคืนตามดอกเบี้ยที่ชำระ (สองวิธีคิด)',
      total: 5311,
      failed: 4,
      refPrefix: 'RBT-',
      reason: ['ไม่พบดอกเบี้ยที่ชำระในปีบัญชี', 'สัญญาอยู่ในสถานะดำเนินคดี']
    }];
    if (setAffil) steps.push({
      label: 'ตั้งสังกัด' + kindName(kind),
      total: 8420,
      failed: 3,
      refPrefix: 'AFF-',
      reason: 'ไม่พบรหัสสังกัดของสมาชิก'
    });
    const r = clRun({
      no: `DVP${year.slice(-2)}${String(Math.floor(Math.random() * 9000) + 1000)}`,
      steps
    });
    setResult(r);
    const old = live(kind);
    const rec = {
      no: r.no,
      year,
      kind,
      rate: Number(rate),
      base,
      amount: amt,
      status: 'trial',
      runBy: dvUser(),
      runAt: dvStamp(),
      used: false,
      diffCount: kind === 'reb' ? 12 : 0,
      held: kind === 'div' ? {
        n: 14,
        amt: 186450
      } : {
        n: 6,
        amt: 21380
      }
    };
    // รอบทดลองเดิมของชนิดเดียวกันถูกแทนที่ (หนึ่งรอบต่อหนึ่งชนิด)
    save([...rounds.filter(x => !(old && x.no === old.no && old.status === 'trial')), rec]);
    audit && audit.log && audit.log({
      action: 'process',
      module: 'ประมวลผลและจัดเก็บ — ประมวลปันผล',
      target: `ปีปันผล ${year} · ${kindName(kind)}`,
      summary: `${r.no} · รอบทดลอง · ${kindName(kind)} ${dvPct(rate)}`
    });
    onToast && onToast(`ประมวล${kindName(kind)} ปี ${year} เป็นรอบทดลองแล้ว`);
  };
  const dvJob = useDvJob(onToast);
  const run = () => {
    setResult(null);
    const n = String(rate).trim();
    const e = !kind ? 'กรุณาเลือกชนิดรอบ (ปันผล หรือ เฉลี่ยคืน)' : !n ? 'กรุณาระบุอัตรา' + kindName(kind) : !/^\d+(\.\d{1,2})?$/.test(n) || Number(n) <= 0 || Number(n) > 100 ? 'อัตรา' + kindName(kind) + 'ต้องมากกว่า 0 ไม่เกิน 100 และมีทศนิยมไม่เกิน 2 ตำแหน่ง' : live(kind) && live(kind).status === 'confirmed' ? 'ปี ' + year + ' มีรอบ' + kindName(kind) + 'ที่ยืนยันแล้ว — ต้องยกเลิกรอบเดิมก่อนจึงประมวลใหม่ได้' : '';
    setErr(e);
    if (e) return;
    dvJob.start(compute, source === 'ประมวลจากข้อมูลสิ้นปีบัญชี', kind === 'div' ? 8420 : 5311);
  };
  const doConfirm = r => {
    save(rounds.map(x => x.no === r.no ? {
      ...x,
      status: 'confirmed',
      confirmedBy: dvUser(),
      confirmedAt: dvStamp()
    } : x));
    setAsk(null);
    onToast && onToast('ยืนยันรอบ' + kindName(r.kind) + ' ' + r.no + ' แล้ว');
  };
  const doCancel = r => {
    if (!why.trim()) return setAskErr('กรุณาระบุเหตุผลที่ยกเลิกรอบ');
    if (dvBytes(why) > 765) return setAskErr('เหตุผลยาวเกินที่กำหนด (ไม่เกิน 255 ตัวอักษรไทย หรือ 765 ตัวอักษรอังกฤษหรือตัวเลข)');
    save(rounds.map(x => x.no === r.no ? {
      ...x,
      status: 'cancelled',
      cancelledBy: dvUser(),
      cancelledAt: dvStamp(),
      cancelWhy: why.trim()
    } : x));
    setAsk(null);
    onToast && onToast('ยกเลิกรอบ ' + r.no + ' แล้ว');
  };
  const openCancel = r => {
    setWhy('');
    setAskErr('');
    setAsk({
      r,
      act: r.used ? 'used' : 'cancel'
    });
  };
  const sorted = yearRounds.slice().sort((a, b) => a.kind < b.kind ? -1 : a.kind > b.kind ? 1 : (a.runAt || a.confirmedAt) < (b.runAt || b.confirmedAt) ? 1 : -1);
  const heldTotal = yearRounds.filter(r => r.status !== 'cancelled' && r.held).reduce((s, r) => s + r.held.amt, 0);
  const heldN = yearRounds.filter(r => r.status !== 'cancelled' && r.held).reduce((s, r) => s + r.held.n, 0);
  return /*#__PURE__*/React.createElement("div", {
    "data-screen-label": "\u0E1B\u0E23\u0E30\u0E21\u0E27\u0E25\u0E1B\u0E31\u0E19\u0E1C\u0E25"
  }, /*#__PURE__*/React.createElement(ClHead, {
    icon: "shares",
    title: "\u0E1B\u0E23\u0E30\u0E21\u0E27\u0E25\u0E1B\u0E31\u0E19\u0E1C\u0E25",
    subtitle: "\u0E1B\u0E23\u0E30\u0E21\u0E27\u0E25\u0E1C\u0E25\u0E41\u0E25\u0E30\u0E08\u0E31\u0E14\u0E40\u0E01\u0E47\u0E1A \xB7 \u0E1B\u0E31\u0E19\u0E1C\u0E25\u2013\u0E40\u0E09\u0E25\u0E35\u0E48\u0E22\u0E04\u0E37\u0E19 \u2014 \u0E1B\u0E23\u0E30\u0E21\u0E27\u0E25\u0E1B\u0E31\u0E19\u0E1C\u0E25\u0E41\u0E25\u0E30\u0E40\u0E09\u0E25\u0E35\u0E48\u0E22\u0E04\u0E37\u0E19\u0E1B\u0E23\u0E30\u0E08\u0E33\u0E1B\u0E35 \u0E41\u0E22\u0E01\u0E2B\u0E19\u0E36\u0E48\u0E07\u0E23\u0E2D\u0E1A\u0E15\u0E48\u0E2D\u0E2B\u0E19\u0E36\u0E48\u0E07\u0E0A\u0E19\u0E34\u0E14",
    actions: tab === 'run' ? /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("button", {
      className: "btn sm",
      onClick: () => {
        setResult(null);
        setErr('');
        setRate('');
        setKind('');
      }
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "refresh",
      size: 13
    }), " \u0E25\u0E49\u0E32\u0E07\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25"), /*#__PURE__*/React.createElement("button", {
      className: "btn primary sm",
      onClick: run,
      disabled: dvJob.busy
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "check",
      size: 13
    }), " \u0E1B\u0E23\u0E30\u0E21\u0E27\u0E25")) : null
  }), /*#__PURE__*/React.createElement("div", {
    className: "lrq-inbox-tabs dv-tabs"
  }, [['run', 'ประมวลรอบ'], ['assoc', 'ขั้นเงินสมาคม']].map(t => /*#__PURE__*/React.createElement("button", {
    key: t[0],
    className: 'lrq-itab' + (tab === t[0] ? ' active' : ''),
    onClick: () => setTab(t[0])
  }, t[1]))), tab === 'assoc' ? /*#__PURE__*/React.createElement(DvAssocPanel, {
    year: year,
    setYear: setYear,
    rounds: rounds,
    onToast: onToast
  }) : /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(ClSec, {
    title: "\u0E40\u0E07\u0E37\u0E48\u0E2D\u0E19\u0E44\u0E02\u0E01\u0E32\u0E23\u0E1B\u0E23\u0E30\u0E21\u0E27\u0E25"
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
      setResult(null);
    },
    style: {
      textAlign: 'right'
    }
  })), /*#__PURE__*/React.createElement(PcClFld, {
    label: "\u0E27\u0E31\u0E19\u0E17\u0E35\u0E48\u0E40\u0E23\u0E34\u0E48\u0E21\u0E1B\u0E35\u0E1A\u0E31\u0E0D\u0E0A\u0E35",
    w: 170
  }, /*#__PURE__*/React.createElement(ClRO, {
    value: dvWhen(fy.from)
  })), /*#__PURE__*/React.createElement(PcClFld, {
    label: "\u0E27\u0E31\u0E19\u0E17\u0E35\u0E48\u0E2A\u0E34\u0E49\u0E19\u0E2A\u0E38\u0E14\u0E1B\u0E35\u0E1A\u0E31\u0E0D\u0E0A\u0E35",
    w: 170
  }, /*#__PURE__*/React.createElement(ClRO, {
    value: dvWhen(fy.to)
  })), /*#__PURE__*/React.createElement(PcClFld, {
    label: "\u0E0A\u0E19\u0E34\u0E14\u0E23\u0E2D\u0E1A",
    w: 190,
    required: true
  }, /*#__PURE__*/React.createElement("select", {
    className: "l2-select",
    value: kind,
    onChange: e => {
      setKind(e.target.value);
      setRate('');
      setErr('');
      setResult(null);
    }
  }, /*#__PURE__*/React.createElement("option", {
    value: ""
  }, "\u0E40\u0E25\u0E37\u0E2D\u0E01\u0E0A\u0E19\u0E34\u0E14\u0E23\u0E2D\u0E1A"), DV_KINDS.map(k => /*#__PURE__*/React.createElement("option", {
    key: k[0],
    value: k[0]
  }, k[1])))), /*#__PURE__*/React.createElement(PcClFld, {
    label: '% ' + (kindName(kind) || 'อัตรา'),
    w: 150,
    required: true
  }, /*#__PURE__*/React.createElement("input", {
    className: "l2-input",
    value: rate,
    disabled: !kind,
    placeholder: "0.00",
    onChange: e => {
      setRate(e.target.value);
      setErr('');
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
    onChange: e => setSource(e.target.value)
  }, ['ประมวลจากข้อมูลปัจจุบัน', 'ประมวลจากข้อมูลสิ้นปีบัญชี', 'ประมวลจากข้อมูลที่ตั้งไว้'].map(o => /*#__PURE__*/React.createElement("option", {
    key: o
  }, o))))), /*#__PURE__*/React.createElement("div", {
    className: "pmb-help"
  }, "\u0E27\u0E31\u0E19\u0E17\u0E35\u0E48\u0E40\u0E23\u0E34\u0E48\u0E21/\u0E2A\u0E34\u0E49\u0E19\u0E2A\u0E38\u0E14\u0E1B\u0E35\u0E1A\u0E31\u0E0D\u0E0A\u0E35\u0E15\u0E32\u0E21\u0E17\u0E35\u0E48\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A\u0E15\u0E31\u0E49\u0E07 (\u0E2D\u0E48\u0E32\u0E19\u0E2D\u0E22\u0E48\u0E32\u0E07\u0E40\u0E14\u0E35\u0E22\u0E27) \xB7 \u0E2D\u0E31\u0E15\u0E23\u0E32\u0E44\u0E21\u0E48\u0E21\u0E35\u0E04\u0E48\u0E32\u0E15\u0E31\u0E49\u0E07\u0E15\u0E49\u0E19 \xB7 \u0E1B\u0E23\u0E30\u0E21\u0E27\u0E25\u0E0A\u0E19\u0E34\u0E14\u0E43\u0E14\u0E44\u0E14\u0E49\u0E23\u0E2D\u0E1A\u0E02\u0E2D\u0E07\u0E0A\u0E19\u0E34\u0E14\u0E19\u0E31\u0E49\u0E19\u0E2B\u0E19\u0E36\u0E48\u0E07\u0E23\u0E2D\u0E1A (\u0E1B\u0E23\u0E30\u0E21\u0E27\u0E25\u0E0B\u0E49\u0E33\u0E08\u0E30\u0E41\u0E17\u0E19\u0E23\u0E2D\u0E1A\u0E17\u0E14\u0E25\u0E2D\u0E07\u0E40\u0E14\u0E34\u0E21) \xB7 \u0E16\u0E49\u0E32\u0E1B\u0E34\u0E14\u0E2B\u0E19\u0E49\u0E32\u0E02\u0E13\u0E30\u0E1B\u0E23\u0E30\u0E21\u0E27\u0E25 \u0E07\u0E32\u0E19\u0E1B\u0E23\u0E30\u0E21\u0E27\u0E25\u0E1C\u0E25\u0E17\u0E33\u0E15\u0E48\u0E2D\u0E08\u0E19\u0E08\u0E1A"), /*#__PURE__*/React.createElement("div", {
    style: {
      marginTop: 14
    }
  }, /*#__PURE__*/React.createElement(ClCheck, {
    label: 'ตั้งสังกัด' + (kindName(kind) || 'ปันผล'),
    checked: setAffil,
    onChange: v => setSetAffil(v)
  })), err && /*#__PURE__*/React.createElement("div", {
    className: "sr-error",
    role: "alert",
    style: {
      marginTop: 12
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "info",
    size: 14
  }), " ", err)), /*#__PURE__*/React.createElement(DvJobBanner, {
    job: dvJob.job,
    onStop: dvJob.stop,
    onRetry: run
  }), /*#__PURE__*/React.createElement(ClResult, {
    result: result
  }), /*#__PURE__*/React.createElement(ClSec, {
    title: 'รอบประมวลของปี ' + year,
    style: {
      marginTop: 12
    }
  }, heldN > 0 && /*#__PURE__*/React.createElement("div", {
    className: "dn-status-alert warn",
    style: {
      marginTop: 10
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "info",
    size: 15
  }), /*#__PURE__*/React.createElement("span", null, "\u0E22\u0E2D\u0E14\u0E01\u0E31\u0E19\u0E44\u0E27\u0E49 (\u0E1B\u0E31\u0E19\u0E1C\u0E25/\u0E40\u0E09\u0E25\u0E35\u0E48\u0E22\u0E04\u0E37\u0E19\u0E02\u0E2D\u0E07\u0E2A\u0E21\u0E32\u0E0A\u0E34\u0E01\u0E17\u0E35\u0E48\u0E16\u0E39\u0E01\u0E2D\u0E32\u0E22\u0E31\u0E14 \u2014 \u0E44\u0E21\u0E48\u0E08\u0E48\u0E32\u0E22\u0E08\u0E19\u0E01\u0E27\u0E48\u0E32\u0E08\u0E30\u0E1B\u0E25\u0E14) ", /*#__PURE__*/React.createElement("b", null, heldN), " \u0E23\u0E32\u0E22 \u0E23\u0E27\u0E21 ", /*#__PURE__*/React.createElement("b", {
    className: "mono"
  }, clMoney(heldTotal)), " \u0E1A\u0E32\u0E17")), /*#__PURE__*/React.createElement("div", {
    className: "table-wrap",
    style: {
      marginTop: 10
    }
  }, /*#__PURE__*/React.createElement("div", {
    className: "table-scroll"
  }, /*#__PURE__*/React.createElement("table", {
    className: "tbl",
    style: {
      minWidth: 1180
    }
  }, /*#__PURE__*/React.createElement("thead", null, /*#__PURE__*/React.createElement("tr", null, /*#__PURE__*/React.createElement("th", null, "\u0E40\u0E25\u0E02\u0E17\u0E35\u0E48\u0E23\u0E2D\u0E1A"), /*#__PURE__*/React.createElement("th", null, "\u0E0A\u0E19\u0E34\u0E14"), /*#__PURE__*/React.createElement("th", null, "\u0E2A\u0E16\u0E32\u0E19\u0E30"), /*#__PURE__*/React.createElement("th", {
    style: {
      textAlign: 'right'
    }
  }, "\u0E2D\u0E31\u0E15\u0E23\u0E32 (\u0E15\u0E23\u0E36\u0E07\u0E15\u0E2D\u0E19\u0E22\u0E37\u0E19\u0E22\u0E31\u0E19)"), /*#__PURE__*/React.createElement("th", {
    style: {
      textAlign: 'right'
    }
  }, "\u0E10\u0E32\u0E19\u0E17\u0E35\u0E48\u0E43\u0E0A\u0E49\u0E04\u0E34\u0E14 (\u0E1A\u0E32\u0E17)"), /*#__PURE__*/React.createElement("th", {
    style: {
      textAlign: 'right'
    }
  }, "\u0E22\u0E2D\u0E14\u0E23\u0E27\u0E21 (\u0E1A\u0E32\u0E17)"), /*#__PURE__*/React.createElement("th", {
    style: {
      textAlign: 'right'
    }
  }, "\u0E23\u0E32\u0E22\u0E1C\u0E25\u0E15\u0E48\u0E32\u0E07\u0E2A\u0E2D\u0E07\u0E27\u0E34\u0E18\u0E35"), /*#__PURE__*/React.createElement("th", null, "\u0E1C\u0E39\u0E49\u0E22\u0E37\u0E19\u0E22\u0E31\u0E19 / \u0E22\u0E01\u0E40\u0E25\u0E34\u0E01"), /*#__PURE__*/React.createElement("th", {
    style: {
      width: 220
    }
  }, "\u0E17\u0E33\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23"))), /*#__PURE__*/React.createElement("tbody", null, sorted.map(r => {
    const st = DV_ST[r.status];
    return /*#__PURE__*/React.createElement("tr", {
      key: r.no
    }, /*#__PURE__*/React.createElement("td", {
      className: "mono"
    }, r.no), /*#__PURE__*/React.createElement("td", null, kindName(r.kind)), /*#__PURE__*/React.createElement("td", null, /*#__PURE__*/React.createElement("span", {
      className: 'pill ' + st[1]
    }, st[0]), r.used && /*#__PURE__*/React.createElement("span", {
      className: "pill neutral pmb-tag"
    }, "\u0E19\u0E33\u0E44\u0E1B\u0E43\u0E0A\u0E49\u0E15\u0E48\u0E2D\u0E41\u0E25\u0E49\u0E27")), /*#__PURE__*/React.createElement("td", {
      className: "mono",
      style: {
        textAlign: 'right'
      }
    }, dvPct(r.rate)), /*#__PURE__*/React.createElement("td", {
      className: "mono",
      style: {
        textAlign: 'right'
      }
    }, clMoney(r.base)), /*#__PURE__*/React.createElement("td", {
      className: "mono",
      style: {
        textAlign: 'right'
      }
    }, clMoney(r.amount)), /*#__PURE__*/React.createElement("td", {
      className: "mono",
      style: {
        textAlign: 'right'
      }
    }, r.kind === 'reb' ? r.diffCount + ' ราย' : '—'), /*#__PURE__*/React.createElement("td", {
      style: {
        fontSize: 12
      }
    }, r.status === 'confirmed' ? r.confirmedBy + ' · ' + dvWhen(r.confirmedAt) : r.status === 'cancelled' ? r.cancelledBy + ' · ' + dvWhen(r.cancelledAt) + ' — ' + r.cancelWhy : /*#__PURE__*/React.createElement("span", {
      className: "muted"
    }, "\u0E1B\u0E23\u0E30\u0E21\u0E27\u0E25\u0E42\u0E14\u0E22 ", r.runBy, " \xB7 ", dvWhen(r.runAt))), /*#__PURE__*/React.createElement("td", null, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        gap: 6
      }
    }, r.status === 'trial' && /*#__PURE__*/React.createElement("button", {
      className: "btn primary sm",
      onClick: () => setAsk({
        r,
        act: 'confirm'
      })
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "check",
      size: 12
    }), " \u0E22\u0E37\u0E19\u0E22\u0E31\u0E19\u0E23\u0E2D\u0E1A"), r.status !== 'cancelled' && /*#__PURE__*/React.createElement("button", {
      className: "btn danger sm",
      onClick: () => openCancel(r)
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "close",
      size: 12
    }), " \u0E22\u0E01\u0E40\u0E25\u0E34\u0E01\u0E23\u0E2D\u0E1A"))));
  }), !sorted.length && /*#__PURE__*/React.createElement("tr", null, /*#__PURE__*/React.createElement("td", {
    colSpan: 9,
    className: "muted",
    style: {
      textAlign: 'center',
      padding: '26px 0'
    }
  }, "\u0E22\u0E31\u0E07\u0E44\u0E21\u0E48\u0E21\u0E35\u0E23\u0E2D\u0E1A\u0E1B\u0E23\u0E30\u0E21\u0E27\u0E25\u0E02\u0E2D\u0E07\u0E1B\u0E35\u0E19\u0E35\u0E49")))))), /*#__PURE__*/React.createElement("div", {
    className: "pmb-help"
  }, "\u0E22\u0E37\u0E19\u0E22\u0E31\u0E19\u0E23\u0E2D\u0E1A\u0E41\u0E25\u0E49\u0E27 \u0E23\u0E30\u0E1A\u0E1A\u0E15\u0E23\u0E36\u0E07\u0E2D\u0E31\u0E15\u0E23\u0E32\u0E41\u0E25\u0E30\u0E10\u0E32\u0E19\u0E17\u0E35\u0E48\u0E43\u0E0A\u0E49\u0E04\u0E34\u0E14 \u0E1E\u0E23\u0E49\u0E2D\u0E21\u0E1C\u0E39\u0E49\u0E22\u0E37\u0E19\u0E22\u0E31\u0E19\u0E41\u0E25\u0E30\u0E40\u0E27\u0E25\u0E32 \xB7 \u0E23\u0E2D\u0E1A\u0E17\u0E35\u0E48\u0E16\u0E39\u0E01\u0E19\u0E33\u0E44\u0E1B\u0E43\u0E0A\u0E49\u0E15\u0E48\u0E2D\u0E41\u0E25\u0E49\u0E27 (\u0E23\u0E27\u0E21\u0E2B\u0E25\u0E31\u0E07\u0E1C\u0E48\u0E32\u0E19\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23) \u0E22\u0E01\u0E40\u0E25\u0E34\u0E01\u0E44\u0E21\u0E48\u0E44\u0E14\u0E49 \u0E41\u0E25\u0E30\u0E44\u0E21\u0E48\u0E21\u0E35\u0E27\u0E34\u0E18\u0E35\u0E01\u0E25\u0E31\u0E1A\u0E1C\u0E25"))), ask && ask.act === 'confirm' && /*#__PURE__*/React.createElement(DvAsk, {
    title: 'ยืนยันรอบ' + kindName(ask.r.kind) + ' ' + ask.r.no,
    ok: "\u0E22\u0E37\u0E19\u0E22\u0E31\u0E19\u0E23\u0E2D\u0E1A",
    onOk: () => doConfirm(ask.r),
    onCancel: () => setAsk(null)
  }, "\u0E22\u0E37\u0E19\u0E22\u0E31\u0E19\u0E23\u0E2D\u0E1A", kindName(ask.r.kind), " \u0E1B\u0E35 ", ask.r.year, " \u0E2D\u0E31\u0E15\u0E23\u0E32 ", dvPct(ask.r.rate), " \u0E22\u0E2D\u0E14\u0E23\u0E27\u0E21 ", clMoney(ask.r.amount), " \u0E1A\u0E32\u0E17? \u0E40\u0E21\u0E37\u0E48\u0E2D\u0E22\u0E37\u0E19\u0E22\u0E31\u0E19 \u0E23\u0E30\u0E1A\u0E1A\u0E15\u0E23\u0E36\u0E07\u0E04\u0E48\u0E32\u0E15\u0E31\u0E49\u0E07\u0E02\u0E2D\u0E07\u0E23\u0E2D\u0E1A\u0E19\u0E35\u0E49\u0E44\u0E27\u0E49", ask.r.kind === 'reb' && /*#__PURE__*/React.createElement("div", {
    className: "muted",
    style: {
      marginTop: 8
    }
  }, "\u0E21\u0E35\u0E23\u0E32\u0E22\u0E1C\u0E25\u0E15\u0E48\u0E32\u0E07\u0E2A\u0E2D\u0E07\u0E27\u0E34\u0E18\u0E35\u0E04\u0E34\u0E14 ", ask.r.diffCount, " \u0E23\u0E32\u0E22 \u2014 \u0E15\u0E23\u0E27\u0E08\u0E14\u0E49\u0E27\u0E22\u0E21\u0E37\u0E2D\u0E43\u0E2B\u0E49\u0E40\u0E2A\u0E23\u0E47\u0E08\u0E01\u0E48\u0E2D\u0E19\u0E22\u0E37\u0E19\u0E22\u0E31\u0E19 (\u0E2B\u0E25\u0E31\u0E07\u0E22\u0E37\u0E19\u0E22\u0E31\u0E19\u0E08\u0E30\u0E44\u0E21\u0E48\u0E41\u0E2A\u0E14\u0E07\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E15\u0E23\u0E27\u0E08\u0E14\u0E49\u0E27\u0E22\u0E21\u0E37\u0E2D\u0E41\u0E25\u0E49\u0E27)")), ask && ask.act === 'used' && /*#__PURE__*/React.createElement(DvAsk, {
    title: "\u0E22\u0E01\u0E40\u0E25\u0E34\u0E01\u0E23\u0E2D\u0E1A\u0E44\u0E21\u0E48\u0E44\u0E14\u0E49",
    ok: "\u0E15\u0E01\u0E25\u0E07",
    onOk: () => setAsk(null),
    onCancel: () => setAsk(null)
  }, "\u0E23\u0E2D\u0E1A ", ask.r.no, " \u0E16\u0E39\u0E01\u0E19\u0E33\u0E44\u0E1B\u0E43\u0E0A\u0E49\u0E15\u0E48\u0E2D\u0E41\u0E25\u0E49\u0E27 (\u0E23\u0E27\u0E21\u0E2B\u0E25\u0E31\u0E07\u0E1C\u0E48\u0E32\u0E19\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23) \u0E08\u0E36\u0E07\u0E22\u0E01\u0E40\u0E25\u0E34\u0E01\u0E44\u0E21\u0E48\u0E44\u0E14\u0E49 \u0E41\u0E25\u0E30\u0E44\u0E21\u0E48\u0E21\u0E35\u0E27\u0E34\u0E18\u0E35\u0E01\u0E25\u0E31\u0E1A\u0E1C\u0E25"), ask && ask.act === 'cancel' && /*#__PURE__*/React.createElement(DvAsk, {
    title: 'ยกเลิกรอบ ' + ask.r.no,
    ok: "\u0E22\u0E37\u0E19\u0E22\u0E31\u0E19\u0E22\u0E01\u0E40\u0E25\u0E34\u0E01\u0E23\u0E2D\u0E1A",
    danger: true,
    onOk: () => doCancel(ask.r),
    onCancel: () => setAsk(null)
  }, /*#__PURE__*/React.createElement("div", null, "\u0E15\u0E23\u0E27\u0E08\u0E01\u0E48\u0E2D\u0E19\u0E22\u0E01\u0E40\u0E25\u0E34\u0E01: \u0E23\u0E2D\u0E1A\u0E19\u0E35\u0E49\u0E22\u0E31\u0E07\u0E44\u0E21\u0E48\u0E16\u0E39\u0E01\u0E19\u0E33\u0E44\u0E1B\u0E43\u0E0A\u0E49\u0E15\u0E48\u0E2D \xB7 \u0E22\u0E01\u0E40\u0E25\u0E34\u0E01\u0E41\u0E25\u0E49\u0E27\u0E15\u0E49\u0E2D\u0E07\u0E1B\u0E23\u0E30\u0E21\u0E27\u0E25\u0E43\u0E2B\u0E21\u0E48"), /*#__PURE__*/React.createElement("label", {
    className: "lt-modal-label",
    style: {
      marginTop: 12
    }
  }, "\u0E40\u0E2B\u0E15\u0E38\u0E1C\u0E25\u0E17\u0E35\u0E48\u0E22\u0E01\u0E40\u0E25\u0E34\u0E01\u0E23\u0E2D\u0E1A ", /*#__PURE__*/React.createElement("span", {
    className: "cfg-required"
  }, "*")), /*#__PURE__*/React.createElement("textarea", {
    className: "cfg-input",
    rows: 3,
    value: why,
    onChange: e => {
      setWhy(e.target.value);
      setAskErr('');
    }
  }), /*#__PURE__*/React.createElement("div", {
    className: "pmb-help"
  }, "\u0E44\u0E21\u0E48\u0E40\u0E01\u0E34\u0E19 255 \u0E15\u0E31\u0E27\u0E2D\u0E31\u0E01\u0E29\u0E23\u0E44\u0E17\u0E22 \u0E2B\u0E23\u0E37\u0E2D 765 \u0E15\u0E31\u0E27\u0E2D\u0E31\u0E01\u0E29\u0E23\u0E2D\u0E31\u0E07\u0E01\u0E24\u0E29/\u0E15\u0E31\u0E27\u0E40\u0E25\u0E02"), askErr && /*#__PURE__*/React.createElement("div", {
    className: "sr-error",
    style: {
      marginTop: 10
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "info",
    size: 14
  }), " ", askErr)));
}
function DvAsk({
  title,
  ok,
  danger,
  onOk,
  onCancel,
  children
}) {
  return ReactDOM.createPortal(/*#__PURE__*/React.createElement("div", {
    "data-pc-own": "1"
  }, /*#__PURE__*/React.createElement("div", {
    className: "modal-backdrop",
    onClick: onCancel
  }), /*#__PURE__*/React.createElement("div", {
    className: "modal-card",
    role: "alertdialog",
    "aria-modal": "true",
    "aria-label": title,
    style: {
      width: 540,
      maxWidth: '95vw'
    }
  }, /*#__PURE__*/React.createElement("div", {
    className: "modal-head"
  }, /*#__PURE__*/React.createElement("div", {
    className: "gc-modal-ico"
  }, /*#__PURE__*/React.createElement(Icon, {
    name: danger ? 'info' : 'check'
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      minWidth: 0
    }
  }, /*#__PURE__*/React.createElement("h2", null, title)), /*#__PURE__*/React.createElement("button", {
    className: "close-btn",
    onClick: onCancel,
    "aria-label": "\u0E1B\u0E34\u0E14"
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "close"
  }))), /*#__PURE__*/React.createElement("div", {
    className: "modal-body",
    style: {
      fontSize: 13,
      lineHeight: 1.6
    }
  }, children), /*#__PURE__*/React.createElement("div", {
    className: "dba-drawer-foot",
    style: {
      position: 'static'
    }
  }, /*#__PURE__*/React.createElement("button", {
    className: "btn",
    onClick: onCancel
  }, "\u0E22\u0E01\u0E40\u0E25\u0E34\u0E01"), /*#__PURE__*/React.createElement("button", {
    className: danger ? 'btn danger' : 'btn primary',
    onClick: onOk
  }, ok)))), document.body);
}

// ════════════════════════════════════════════════════════════════════
//  ขั้นเงินสมาคม (4 หน้า): นำเข้าไฟล์ยอดสมาคม · แตกยอดหัก · ติดตามยอดค้าง · ใบทวง
//  ฐานหัก = ปันผล + เฉลี่ยคืน (ต้องยืนยันทั้งสองรอบ) · อายัดปันผล = ไม่หักจนกว่าจะปลด
//  ระบบบันทึกการออกใบทวงและการชำระ แต่ไม่พิมพ์ใบทวง (ยังไม่มีแบบฟอร์ม)
// ════════════════════════════════════════════════════════════════════
const DV_ASSOC_FILE = [{
  reg: '061402',
  name: 'น.ส.วรรณี  ยิ้มบางอ้อ',
  due: 280,
  div: 1500,
  reb: 400
}, {
  reg: '058935',
  name: 'น.ส.ธัญญพร  เล้าจิรพงศ์',
  due: 280,
  div: 100,
  reb: 0
}, {
  reg: '050017',
  name: 'นางชลธิชา  จาเกาะ',
  due: 280,
  div: 900,
  reb: 200,
  frozen: true
}, {
  reg: '046106',
  name: 'นายปรีชา  ยุติศรี',
  due: 280,
  div: 0,
  reb: 0,
  noResult: true
}, {
  reg: '051169',
  name: 'น.ส.พรพิมล  ฝอยทอง',
  due: 560,
  div: 2350,
  reb: 610
}];
const DV_ASSOC_TABS = [['import', 'นำเข้าไฟล์ยอดสมาคม'], ['split', 'แตกยอดหัก'], ['track', 'ติดตามยอดค้าง'], ['dun', 'ใบทวง']];
function DvAssocPanel({
  year,
  setYear,
  rounds,
  onToast
}) {
  const {
    useState
  } = React;
  const [sub, setSub] = useState('import');
  const [st, setSt] = useState(() => window.DV_ASSOC_STATE && window.DV_ASSOC_STATE.year === year ? window.DV_ASSOC_STATE : {
    year,
    file: null,
    split: null,
    pays: {},
    duns: []
  });
  const put = n => {
    window.DV_ASSOC_STATE = n;
    setSt(n);
  };
  const [msg, setMsg] = useState('');
  const [pay, setPay] = useState(null);
  const [payAmt, setPayAmt] = useState('');
  const [payDate, setPayDate] = useState('');
  const [payErr, setPayErr] = useState('');
  const yr = rounds.filter(r => r.year === year);
  const anyRound = yr.some(r => r.status !== 'cancelled');
  const bothConfirmed = ['div', 'reb'].every(k => yr.some(r => r.kind === k && r.status === 'confirmed'));
  const doImport = e => {
    const f = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!f) return;
    if (!anyRound) return setMsg('ยังไม่มีรอบปันผลของปี ' + year + ' ที่ไม่ถูกยกเลิก — นำเข้าไฟล์ยอดสมาคมไม่ได้');
    if (!/\.(xlsx|xls)$/i.test(f.name)) return setMsg('ไฟล์ต้องเป็น Excel (.xlsx หรือ .xls) 2 คอลัมน์: เลขสมาชิก และยอดที่ต้องหัก');
    setMsg('');
    put({
      ...st,
      year,
      file: {
        name: f.name,
        at: dvStamp(),
        by: dvUser(),
        rows: DV_ASSOC_FILE
      },
      split: null,
      pays: {},
      duns: []
    });
    onToast && onToast('นำเข้าไฟล์ยอดสมาคม ' + DV_ASSOC_FILE.length + ' รายการแล้ว');
  };
  const doSplit = () => {
    if (!st.file) return setMsg('กรุณานำเข้าไฟล์ยอดสมาคมก่อน');
    if (!bothConfirmed) return setMsg('ต้องยืนยันทั้งรอบปันผลและรอบเฉลี่ยคืนของปี ' + year + ' ก่อน จึงแตกยอดหักได้');
    setMsg('');
    const rows = st.file.rows.map(r => {
      const base = r.noResult ? 0 : r.div + r.reb;
      const cut = r.frozen ? 0 : Math.min(base, r.due);
      return {
        ...r,
        base,
        cut,
        owe: r.frozen ? 0 : r.due - cut,
        net: base - cut,
        note: r.frozen ? 'ปันผลถูกอายัด — ไม่หักจนกว่าจะปลด' : r.noResult ? 'ไม่มีผลปันผล ฐานหัก 0.00 — ปิดทันทีและออกใบทวงเต็มยอด' : r.due > base ? 'หักได้ไม่ครบ ส่งใบทวงส่วนที่ค้าง' : ''
      };
    });
    put({
      ...st,
      split: {
        at: dvStamp(),
        by: dvUser(),
        rows
      }
    });
    onToast && onToast('แตกยอดหักเงินสมาคมแล้ว');
  };
  const owe = st.split ? st.split.rows.filter(r => r.owe > 0) : [];
  const paid = reg => (st.pays[reg] || []).reduce((s, p) => s + p.amt, 0);
  const left = r => Math.max(0, r.owe - paid(r.reg));
  const dunOf = reg => st.duns.filter(d => d.reg === reg);
  const issueDun = r => {
    put({
      ...st,
      duns: [...st.duns, {
        no: 'DUN' + year.slice(-2) + String(st.duns.length + 1).padStart(4, '0'),
        reg: r.reg,
        name: r.name,
        amt: left(r),
        at: dvStamp(),
        by: dvUser()
      }]
    });
    onToast && onToast('บันทึกการออกใบทวง ' + r.reg + ' แล้ว (ระบบไม่พิมพ์ใบทวง)');
  };
  const savePay = () => {
    const a = Number(String(payAmt).replace(/,/g, ''));
    if (!(a > 0)) return setPayErr('กรุณาระบุยอดที่ชำระ');
    if (a > left(pay)) return setPayErr('ยอดชำระต้องไม่เกินยอดค้าง ' + clMoney(left(pay)) + ' บาท');
    if (!payDate) return setPayErr('กรุณาระบุวันที่ชำระ');
    put({
      ...st,
      pays: {
        ...st.pays,
        [pay.reg]: [...(st.pays[pay.reg] || []), {
          amt: a,
          date: payDate,
          by: dvUser(),
          at: dvStamp()
        }]
      }
    });
    setPay(null);
  };
  const money = v => /*#__PURE__*/React.createElement("td", {
    className: "mono",
    style: {
      textAlign: 'right'
    }
  }, clMoney(v));
  const gate = (ok, text) => !ok && /*#__PURE__*/React.createElement("div", {
    className: "dn-status-alert warn",
    style: {
      marginTop: 10
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "info",
    size: 15
  }), /*#__PURE__*/React.createElement("span", null, text));
  return /*#__PURE__*/React.createElement(ClSec, {
    title: 'ขั้นเงินสมาคม · ปีปันผล ' + year
  }, /*#__PURE__*/React.createElement("div", {
    className: "lrq-inbox-toolbar",
    style: {
      marginTop: 10,
      marginBottom: 6
    }
  }, /*#__PURE__*/React.createElement("div", {
    className: "lrq-inbox-tabs"
  }, DV_ASSOC_TABS.map((t, i) => /*#__PURE__*/React.createElement("button", {
    key: t[0],
    className: 'lrq-itab' + (sub === t[0] ? ' active' : ''),
    onClick: () => {
      setSub(t[0]);
      setMsg('');
    }
  }, i + 1, ". ", t[1]))), /*#__PURE__*/React.createElement("span", {
    className: "spacer"
  }), /*#__PURE__*/React.createElement(PcClFld, {
    label: "\u0E1B\u0E35\u0E1B\u0E31\u0E19\u0E1C\u0E25",
    w: 120
  }, /*#__PURE__*/React.createElement("input", {
    className: "l2-input",
    value: year,
    onChange: e => setYear(e.target.value),
    style: {
      textAlign: 'right'
    }
  }))), msg && /*#__PURE__*/React.createElement("div", {
    className: "sr-error",
    role: "alert",
    style: {
      marginTop: 8
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "info",
    size: 14
  }), " ", msg), sub === 'import' && /*#__PURE__*/React.createElement("div", null, gate(anyRound, 'ยังไม่มีรอบปันผลของปี ' + year + ' ที่ไม่ถูกยกเลิก — ต้องประมวลปันผลของปีนั้นก่อนจึงนำเข้าได้'), /*#__PURE__*/React.createElement("div", {
    className: "dv-assoc-bar"
  }, /*#__PURE__*/React.createElement("label", {
    className: 'btn primary sm' + (anyRound ? '' : ' disabled'),
    style: anyRound ? undefined : {
      pointerEvents: 'none',
      opacity: .55
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "upload",
    size: 13
  }), " \u0E40\u0E25\u0E37\u0E2D\u0E01\u0E44\u0E1F\u0E25\u0E4C Excel", /*#__PURE__*/React.createElement("input", {
    type: "file",
    accept: ".xlsx,.xls",
    hidden: true,
    onChange: doImport
  })), /*#__PURE__*/React.createElement("span", {
    className: "muted"
  }, "\u0E44\u0E1F\u0E25\u0E4C 2 \u0E04\u0E2D\u0E25\u0E31\u0E21\u0E19\u0E4C: \u0E40\u0E25\u0E02\u0E2A\u0E21\u0E32\u0E0A\u0E34\u0E01 \xB7 \u0E22\u0E2D\u0E14\u0E17\u0E35\u0E48\u0E15\u0E49\u0E2D\u0E07\u0E2B\u0E31\u0E01 ", st.file && /*#__PURE__*/React.createElement(React.Fragment, null, " \u2014 \u0E19\u0E33\u0E40\u0E02\u0E49\u0E32 ", /*#__PURE__*/React.createElement("b", null, st.file.name), " \u0E42\u0E14\u0E22 ", st.file.by, " \xB7 ", dvWhen(st.file.at)))), /*#__PURE__*/React.createElement("div", {
    className: "table-wrap",
    style: {
      marginTop: 10
    }
  }, /*#__PURE__*/React.createElement("div", {
    className: "table-scroll"
  }, /*#__PURE__*/React.createElement("table", {
    className: "tbl"
  }, /*#__PURE__*/React.createElement("thead", null, /*#__PURE__*/React.createElement("tr", null, /*#__PURE__*/React.createElement("th", null, "\u0E40\u0E25\u0E02\u0E2A\u0E21\u0E32\u0E0A\u0E34\u0E01"), /*#__PURE__*/React.createElement("th", null, "\u0E0A\u0E37\u0E48\u0E2D-\u0E0A\u0E37\u0E48\u0E2D\u0E2A\u0E01\u0E38\u0E25"), /*#__PURE__*/React.createElement("th", {
    style: {
      textAlign: 'right'
    }
  }, "\u0E22\u0E2D\u0E14\u0E17\u0E35\u0E48\u0E15\u0E49\u0E2D\u0E07\u0E2B\u0E31\u0E01 (\u0E1A\u0E32\u0E17)"), /*#__PURE__*/React.createElement("th", null, "\u0E1C\u0E25\u0E15\u0E23\u0E27\u0E08\u0E44\u0E1F\u0E25\u0E4C"))), /*#__PURE__*/React.createElement("tbody", null, st.file ? st.file.rows.map(r => /*#__PURE__*/React.createElement("tr", {
    key: r.reg
  }, /*#__PURE__*/React.createElement("td", {
    className: "mono"
  }, r.reg), /*#__PURE__*/React.createElement("td", null, r.name), money(r.due), /*#__PURE__*/React.createElement("td", null, /*#__PURE__*/React.createElement("span", {
    className: "pill ok"
  }, "\u0E1E\u0E1A\u0E43\u0E19\u0E17\u0E30\u0E40\u0E1A\u0E35\u0E22\u0E19\u0E2A\u0E21\u0E32\u0E04\u0E21")))) : /*#__PURE__*/React.createElement("tr", null, /*#__PURE__*/React.createElement("td", {
    colSpan: 4,
    className: "muted",
    style: {
      textAlign: 'center',
      padding: '26px 0'
    }
  }, "\u0E22\u0E31\u0E07\u0E44\u0E21\u0E48\u0E44\u0E14\u0E49\u0E19\u0E33\u0E40\u0E02\u0E49\u0E32\u0E44\u0E1F\u0E25\u0E4C\u0E22\u0E2D\u0E14\u0E2A\u0E21\u0E32\u0E04\u0E21\u0E02\u0E2D\u0E07\u0E1B\u0E35\u0E19\u0E35\u0E49"))))))), sub === 'split' && /*#__PURE__*/React.createElement("div", null, gate(bothConfirmed, 'ฐานหัก = ปันผล + เฉลี่ยคืน — ต้องยืนยันทั้งรอบปันผลและรอบเฉลี่ยคืนของปี ' + year + ' ก่อน จึงแตกยอดหักได้'), /*#__PURE__*/React.createElement("div", {
    className: "dv-assoc-bar"
  }, /*#__PURE__*/React.createElement("button", {
    className: "btn primary sm",
    disabled: !st.file || !bothConfirmed,
    onClick: doSplit
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "check",
    size: 13
  }), " \u0E41\u0E15\u0E01\u0E22\u0E2D\u0E14\u0E2B\u0E31\u0E01"), st.split && /*#__PURE__*/React.createElement("span", {
    className: "muted"
  }, "\u0E41\u0E15\u0E01\u0E22\u0E2D\u0E14\u0E42\u0E14\u0E22 ", st.split.by, " \xB7 ", dvWhen(st.split.at))), /*#__PURE__*/React.createElement("div", {
    className: "table-wrap",
    style: {
      marginTop: 10
    }
  }, /*#__PURE__*/React.createElement("div", {
    className: "table-scroll"
  }, /*#__PURE__*/React.createElement("table", {
    className: "tbl",
    style: {
      minWidth: 1100
    }
  }, /*#__PURE__*/React.createElement("thead", null, /*#__PURE__*/React.createElement("tr", null, /*#__PURE__*/React.createElement("th", null, "\u0E40\u0E25\u0E02\u0E2A\u0E21\u0E32\u0E0A\u0E34\u0E01"), /*#__PURE__*/React.createElement("th", null, "\u0E0A\u0E37\u0E48\u0E2D-\u0E0A\u0E37\u0E48\u0E2D\u0E2A\u0E01\u0E38\u0E25"), /*#__PURE__*/React.createElement("th", {
    style: {
      textAlign: 'right'
    }
  }, "\u0E1B\u0E31\u0E19\u0E1C\u0E25"), /*#__PURE__*/React.createElement("th", {
    style: {
      textAlign: 'right'
    }
  }, "\u0E40\u0E09\u0E25\u0E35\u0E48\u0E22\u0E04\u0E37\u0E19"), /*#__PURE__*/React.createElement("th", {
    style: {
      textAlign: 'right'
    }
  }, "\u0E10\u0E32\u0E19\u0E2B\u0E31\u0E01"), /*#__PURE__*/React.createElement("th", {
    style: {
      textAlign: 'right'
    }
  }, "\u0E22\u0E2D\u0E14\u0E2A\u0E21\u0E32\u0E04\u0E21"), /*#__PURE__*/React.createElement("th", {
    style: {
      textAlign: 'right'
    }
  }, "\u0E2B\u0E31\u0E01\u0E44\u0E14\u0E49"), /*#__PURE__*/React.createElement("th", {
    style: {
      textAlign: 'right'
    }
  }, "\u0E04\u0E49\u0E32\u0E07 (\u0E2A\u0E48\u0E07\u0E43\u0E1A\u0E17\u0E27\u0E07)"), /*#__PURE__*/React.createElement("th", {
    style: {
      textAlign: 'right'
    }
  }, "\u0E08\u0E48\u0E32\u0E22\u0E2A\u0E38\u0E17\u0E18\u0E34"), /*#__PURE__*/React.createElement("th", null, "\u0E2B\u0E21\u0E32\u0E22\u0E40\u0E2B\u0E15\u0E38"))), /*#__PURE__*/React.createElement("tbody", null, st.split ? st.split.rows.map(r => /*#__PURE__*/React.createElement("tr", {
    key: r.reg
  }, /*#__PURE__*/React.createElement("td", {
    className: "mono"
  }, r.reg), /*#__PURE__*/React.createElement("td", null, r.name), money(r.div), money(r.reb), money(r.base), money(r.due), money(r.cut), money(r.owe), money(r.net), /*#__PURE__*/React.createElement("td", {
    style: {
      fontSize: 12
    }
  }, r.frozen ? /*#__PURE__*/React.createElement("span", {
    className: "pill neutral"
  }, "\u0E2D\u0E32\u0E22\u0E31\u0E14") : null, " ", r.note))) : /*#__PURE__*/React.createElement("tr", null, /*#__PURE__*/React.createElement("td", {
    colSpan: 10,
    className: "muted",
    style: {
      textAlign: 'center',
      padding: '26px 0'
    }
  }, "\u0E22\u0E31\u0E07\u0E44\u0E21\u0E48\u0E44\u0E14\u0E49\u0E41\u0E15\u0E01\u0E22\u0E2D\u0E14\u0E2B\u0E31\u0E01"))))))), sub === 'track' && /*#__PURE__*/React.createElement("div", {
    className: "table-wrap",
    style: {
      marginTop: 10
    }
  }, /*#__PURE__*/React.createElement("div", {
    className: "table-scroll"
  }, /*#__PURE__*/React.createElement("table", {
    className: "tbl",
    style: {
      minWidth: 1000
    }
  }, /*#__PURE__*/React.createElement("thead", null, /*#__PURE__*/React.createElement("tr", null, /*#__PURE__*/React.createElement("th", null, "\u0E40\u0E25\u0E02\u0E2A\u0E21\u0E32\u0E0A\u0E34\u0E01"), /*#__PURE__*/React.createElement("th", null, "\u0E0A\u0E37\u0E48\u0E2D-\u0E0A\u0E37\u0E48\u0E2D\u0E2A\u0E01\u0E38\u0E25"), /*#__PURE__*/React.createElement("th", {
    style: {
      textAlign: 'right'
    }
  }, "\u0E22\u0E2D\u0E14\u0E04\u0E49\u0E32\u0E07 (\u0E1A\u0E32\u0E17)"), /*#__PURE__*/React.createElement("th", {
    style: {
      textAlign: 'right'
    }
  }, "\u0E0A\u0E33\u0E23\u0E30\u0E41\u0E25\u0E49\u0E27"), /*#__PURE__*/React.createElement("th", {
    style: {
      textAlign: 'right'
    }
  }, "\u0E04\u0E07\u0E04\u0E49\u0E32\u0E07"), /*#__PURE__*/React.createElement("th", null, "\u0E2A\u0E16\u0E32\u0E19\u0E30"), /*#__PURE__*/React.createElement("th", {
    style: {
      width: 260
    }
  }, "\u0E17\u0E33\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23"))), /*#__PURE__*/React.createElement("tbody", null, owe.map(r => {
    const l = left(r);
    const d = dunOf(r.reg).length;
    return /*#__PURE__*/React.createElement("tr", {
      key: r.reg
    }, /*#__PURE__*/React.createElement("td", {
      className: "mono"
    }, r.reg), /*#__PURE__*/React.createElement("td", null, r.name), money(r.owe), money(paid(r.reg)), money(l), /*#__PURE__*/React.createElement("td", null, l === 0 ? /*#__PURE__*/React.createElement("span", {
      className: "pill ok"
    }, "\u0E0A\u0E33\u0E23\u0E30\u0E04\u0E23\u0E1A\u0E41\u0E25\u0E49\u0E27") : d ? /*#__PURE__*/React.createElement("span", {
      className: "pill info"
    }, "\u0E2D\u0E2D\u0E01\u0E43\u0E1A\u0E17\u0E27\u0E07\u0E41\u0E25\u0E49\u0E27 (", d, ")") : /*#__PURE__*/React.createElement("span", {
      className: "pill warn"
    }, "\u0E04\u0E49\u0E32\u0E07")), /*#__PURE__*/React.createElement("td", null, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        gap: 6
      }
    }, l > 0 && /*#__PURE__*/React.createElement("button", {
      className: "btn sm",
      onClick: () => issueDun(r)
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "send",
      size: 12
    }), " \u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01\u0E2D\u0E2D\u0E01\u0E43\u0E1A\u0E17\u0E27\u0E07"), l > 0 && /*#__PURE__*/React.createElement("button", {
      className: "btn primary sm",
      onClick: () => {
        setPay(r);
        setPayAmt('');
        setPayDate('');
        setPayErr('');
      }
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "money",
      size: 12
    }), " \u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01\u0E01\u0E32\u0E23\u0E0A\u0E33\u0E23\u0E30"))));
  }), !owe.length && /*#__PURE__*/React.createElement("tr", null, /*#__PURE__*/React.createElement("td", {
    colSpan: 7,
    className: "muted",
    style: {
      textAlign: 'center',
      padding: '26px 0'
    }
  }, st.split ? 'ไม่มียอดค้าง' : 'ยังไม่ได้แตกยอดหัก')))))), sub === 'dun' && /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    className: "dn-status-alert",
    style: {
      marginTop: 10
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "info",
    size: 15
  }), /*#__PURE__*/React.createElement("span", null, "\u0E23\u0E30\u0E1A\u0E1A\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01\u0E01\u0E32\u0E23\u0E2D\u0E2D\u0E01\u0E43\u0E1A\u0E17\u0E27\u0E07\u0E41\u0E25\u0E30\u0E01\u0E32\u0E23\u0E0A\u0E33\u0E23\u0E30 \u0E41\u0E15\u0E48\u0E44\u0E21\u0E48\u0E1E\u0E34\u0E21\u0E1E\u0E4C\u0E43\u0E1A\u0E17\u0E27\u0E07 (\u0E22\u0E31\u0E07\u0E44\u0E21\u0E48\u0E21\u0E35\u0E41\u0E1A\u0E1A\u0E1F\u0E2D\u0E23\u0E4C\u0E21)")), /*#__PURE__*/React.createElement("div", {
    className: "table-wrap",
    style: {
      marginTop: 10
    }
  }, /*#__PURE__*/React.createElement("div", {
    className: "table-scroll"
  }, /*#__PURE__*/React.createElement("table", {
    className: "tbl"
  }, /*#__PURE__*/React.createElement("thead", null, /*#__PURE__*/React.createElement("tr", null, /*#__PURE__*/React.createElement("th", null, "\u0E40\u0E25\u0E02\u0E17\u0E35\u0E48\u0E43\u0E1A\u0E17\u0E27\u0E07"), /*#__PURE__*/React.createElement("th", null, "\u0E40\u0E25\u0E02\u0E2A\u0E21\u0E32\u0E0A\u0E34\u0E01"), /*#__PURE__*/React.createElement("th", null, "\u0E0A\u0E37\u0E48\u0E2D-\u0E0A\u0E37\u0E48\u0E2D\u0E2A\u0E01\u0E38\u0E25"), /*#__PURE__*/React.createElement("th", {
    style: {
      textAlign: 'right'
    }
  }, "\u0E22\u0E2D\u0E14\u0E17\u0E27\u0E07 (\u0E1A\u0E32\u0E17)"), /*#__PURE__*/React.createElement("th", null, "\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01\u0E42\u0E14\u0E22"), /*#__PURE__*/React.createElement("th", null, "\u0E40\u0E27\u0E25\u0E32"))), /*#__PURE__*/React.createElement("tbody", null, st.duns.map(d => /*#__PURE__*/React.createElement("tr", {
    key: d.no
  }, /*#__PURE__*/React.createElement("td", {
    className: "mono"
  }, d.no), /*#__PURE__*/React.createElement("td", {
    className: "mono"
  }, d.reg), /*#__PURE__*/React.createElement("td", null, d.name), money(d.amt), /*#__PURE__*/React.createElement("td", null, d.by), /*#__PURE__*/React.createElement("td", {
    className: "mono"
  }, dvWhen(d.at)))), !st.duns.length && /*#__PURE__*/React.createElement("tr", null, /*#__PURE__*/React.createElement("td", {
    colSpan: 6,
    className: "muted",
    style: {
      textAlign: 'center',
      padding: '26px 0'
    }
  }, "\u0E22\u0E31\u0E07\u0E44\u0E21\u0E48\u0E21\u0E35\u0E01\u0E32\u0E23\u0E2D\u0E2D\u0E01\u0E43\u0E1A\u0E17\u0E27\u0E07"))))))), pay && /*#__PURE__*/React.createElement(DvAsk, {
    title: 'บันทึกการชำระ · ' + pay.reg,
    ok: "\u0E22\u0E37\u0E19\u0E22\u0E31\u0E19\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01\u0E01\u0E32\u0E23\u0E0A\u0E33\u0E23\u0E30",
    onOk: savePay,
    onCancel: () => setPay(null)
  }, /*#__PURE__*/React.createElement("div", null, pay.name, " \xB7 \u0E04\u0E07\u0E04\u0E49\u0E32\u0E07 ", clMoney(left(pay)), " \u0E1A\u0E32\u0E17"), /*#__PURE__*/React.createElement("div", {
    className: "icr-strip",
    style: {
      marginTop: 10
    }
  }, /*#__PURE__*/React.createElement(PcClFld, {
    label: "\u0E22\u0E2D\u0E14\u0E17\u0E35\u0E48\u0E0A\u0E33\u0E23\u0E30 (\u0E1A\u0E32\u0E17)",
    w: 170,
    required: true
  }, /*#__PURE__*/React.createElement("input", {
    className: "l2-input",
    style: {
      textAlign: 'right'
    },
    value: payAmt,
    onChange: e => {
      setPayAmt(e.target.value);
      setPayErr('');
    },
    placeholder: "0.00"
  })), /*#__PURE__*/React.createElement(PcClFld, {
    label: "\u0E27\u0E31\u0E19\u0E17\u0E35\u0E48\u0E0A\u0E33\u0E23\u0E30",
    w: 170,
    required: true
  }, /*#__PURE__*/React.createElement("input", {
    className: "l2-input",
    type: "date",
    value: payDate,
    onChange: e => {
      setPayDate(e.target.value);
      setPayErr('');
    }
  }))), payErr && /*#__PURE__*/React.createElement("div", {
    className: "sr-error",
    style: {
      marginTop: 10
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "info",
    size: 14
  }), " ", payErr)));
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
    "data-screen-label": "ประมวลตั้งค่าคีย์ปันผลเฉลี่ยคืน"
  }, /*#__PURE__*/React.createElement(ClHead, {
    icon: "shares",
    title: "ประมวลตั้งค่าคีย์ปันผลเฉลี่ยคืน",
    subtitle: "ประมวลผลและจัดเก็บ \xB7 ปันผล\u2013เฉลี่ยคืน \u2014 ตั้งค่าคีย์ปันผลและเฉลี่ยคืนยกมาของแต่ละปี",
    actions: /*#__PURE__*/React.createElement(ClRunBtn, {
      label: "ประมวล",
      onClick: run,
      disabled: dvJob.busy
    })
  }), /*#__PURE__*/React.createElement(ClSec, {
    title: "เงื่อนไขการตั้งค่าคีย์"
  }, /*#__PURE__*/React.createElement("div", {
    className: "icr-strip"
  }, /*#__PURE__*/React.createElement(PcClFld, {
    label: "เงื่อนไข",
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
    label: "ปีปันผล",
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
    label: "ปีตั้งต้น",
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
    label: "ผู้ทำรายการ",
    w: 180
  }, /*#__PURE__*/React.createElement(ClRO, {
    value: (window.LOGIN_USER && window.LOGIN_USER.name) || '—'
  })))), React.createElement(DvJobBanner, { job: dvJob.job, onStop: dvJob.stop, onRetry: run }), /*#__PURE__*/React.createElement(ClResult, {
    result: result
  }));
}