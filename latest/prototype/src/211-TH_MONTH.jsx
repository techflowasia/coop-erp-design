// ════════════════════════════════════════════════════════════════════
//  ระบบงานการเงินการลงทุน › การทำงาน — Cash Flow คาดการณ์
//  คาดการณ์กระแสเงินสดรายเดือน: เงินลงทุนครบกำหนด + ดอกเบี้ย + ปันผล
//  − เงินลงทุนใหม่ (แผน / ที่บันทึกแล้ว) · ตั้งค่าเงินสดยกมาและแผนได้เอง
// ════════════════════════════════════════════════════════════════════

const TH_MONTH = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
const TH_MONTH_FULL = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'];
function cfMonthLabel(key) { const [y, m] = key.split('-'); return TH_MONTH[+m - 1] + ' ' + (String(+y + 543).slice(2)); }
function cfMonthFull(key) { const [y, m] = key.split('-'); return TH_MONTH_FULL[+m - 1] + ' ' + (+y + 543); }
function cfAddMonths(key, n) { const [y, m] = key.split('-').map(Number); const d = new Date(y, m - 1 + n, 1); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); }
const cfFreqMonths = (f) => f === 'รายเดือน' ? 1 : f === 'ราย 3 เดือน' ? 3 : f === 'ราย 6 เดือน' ? 6 : 12;

// ประมาณดอกเบี้ยงวดสุดท้าย — ใช้เฉพาะรายการที่ไม่มีตารางรับดอกเบี้ย
function cfLastCoupon(p) {
  const principal = p.faceValue || p.investAmount || 0;
  return Math.round(principal * (Number(p.couponRate || 0) / 100) * (cfFreqMonths(p.couponFreq) / 12));
}

// ─── ค่าตั้งต้น: เงินสดยกมา + แผนลงทุนใหม่ (บันทึกได้) ─────────────────
const CF_KEY = 'invest_cash_cfg';
function cfLoadCfg() {
  // เงินสดขั้นต่ำเป็นค่าตั้งของสหกรณ์ — ตั้งที่เมนู "ค่าตั้งระบบลงทุน" ที่เดียว หน้านี้อ่านอย่างเดียว (รอบ 6 · FND-4879)
  const minCash = (window.ivCfgSystem ? window.ivCfgSystem().minCash : '');
  try { const v = JSON.parse(localStorage.getItem(CF_KEY) || 'null'); if (v && v.asOf) return { ...v, minCash }; } catch (e) {}
  return { asOf: ivToday().slice(0, 7), opening: window.IV_CASH_OPENING || 0, minCash, plan: (window.IV_CASH_PLAN || []).map(p => ({ ...p })) };
}
function cfSaveCfg(c) { try { localStorage.setItem(CF_KEY, JSON.stringify(c)); } catch (e) {} }

const cfSticky = (el) => {
  if (!el || el.__stk) return; el.__stk = true;
  const sc = el.closest('.main') || window;
  const bc = sc.querySelector ? sc.querySelector('.breadcrumb-bar') : null;
  const topPx = (bc ? bc.offsetHeight : 0) - 16;
  el.style.top = topPx + 'px';
  const on = () => {
    const r = el.getBoundingClientRect(), s2 = sc.getBoundingClientRect ? sc.getBoundingClientRect() : { top: 0 };
    el.classList.toggle('stuck', (sc.scrollTop || 0) > 4 && Math.abs(r.top - (s2.top + topPx + 16)) < 2);
  };
  sc.addEventListener('scroll', on, { passive: true }); on();
};

// คำนวณกระแสเงินสดรายเดือน ตั้งแต่เดือนยกมา (asOf) ถึงเดือนสุดท้ายที่ต้องการ
function cfBuild(cfg, port, returns, lastMonth) {
  const out = [];
  let running = Number(cfg.opening || 0);
  const hasSched = new Set(returns.map(r => r.invId));
  for (let mk = cfg.asOf, i = 0; mk <= lastMonth && i < 60; mk = cfAddMonths(mk, 1), i++) {
    const first = mk === cfg.asOf;
    const inMonth = (d) => d && (first ? d.slice(0, 7) <= mk : d.startsWith(mk));
    const matured = port.filter(p => p.status === 'active' && p.maturityDate && inMonth(p.maturityDate));
    const pend = returns.filter(r => r.status !== 'received' && r.status !== 'cancelled' && !(r.status === 'partial' && r.restClosed) && inMonth(r.dueDate));   // งวดที่ยกเลิก (ไถ่ถอน/ขายแล้ว) และงวดที่รับบางส่วนแต่ส่วนที่เหลือถูกปิดพร้อมไถ่ถอน/ขาย ไม่นับเป็นเงินที่จะรับ (FND-4928)
    const pendPrinLeft = (r) => r.status === 'partial' ? Math.max(0, Number(r.expect || 0) - Number(r.actual || 0)) : Number(r.expect || 0);   // งวดรับบางส่วน = นับเฉพาะยอดที่ยังไม่รับ
    // ลดต้นลดดอก: เงินต้นทยอยคืนตามงวดในตารางรับ (ไม่นับก้อนเดียวตอนครบกำหนด)
    // รอบ 10 (CHG-121): ทยอยคืนเงินต้น — งวดเงินต้นที่รอรับนับเป็นเงินต้นรับตามกำหนด (ไม่นับก้อนเดียวตอนครบกำหนดซ้ำ)
    const maturePrincipal = matured.filter(p => !p.amortize && !(window.ivIsInstallment && window.ivIsInstallment(p))).reduce((a, p) => a + (p.faceValue || p.investAmount || 0), 0)
      + pend.reduce((a, r) => a + Number(r.principal || 0), 0)
      + pend.filter(r => r.type === 'เงินต้น').reduce((a, r) => a + pendPrinLeft(r), 0);
    // รอบ 13 (FND-4933): งวดดอกเบี้ย/ปันผลที่รับบางส่วนแล้ว นับเฉพาะยอดที่ยังไม่รับ (ส่วนที่รับแล้วนับไปในเดือนที่รับ — ไม่นับซ้ำ)
    const interest = pend.filter(r => r.type === 'ดอกเบี้ย').reduce((a, r) => a + pendPrinLeft(r), 0)
      + matured.filter(p => !hasSched.has(p.id)).reduce((a, p) => a + cfLastCoupon(p), 0);
    const dividend = pend.filter(r => r.type !== 'ดอกเบี้ย' && r.type !== 'เงินต้น').reduce((a, r) => a + pendPrinLeft(r), 0);
    const overdue = first ? pend.filter(r => r.dueDate.slice(0, 7) < mk).length : 0;
    const planRow = (cfg.plan || []).find(p => p.month === mk);
    const planned = planRow ? Number(planRow.planInvest || 0) : 0;
    const recorded = port.filter(p => (p.status === 'pending' || p.status === 'active') && p.investDate && p.investDate.startsWith(mk))
      .reduce((a, p) => a + (p.investAmount || 0), 0);
    const newInvest = Math.max(planned, recorded);
    const netFlow = maturePrincipal + interest + dividend - newInvest;
    const openBal = running;
    running += netFlow;
    out.push({ mk, openBal, maturePrincipal, interest, dividend, planned, recorded, newInvest, netFlow, balance: running, overdue });
  }
  return out;
}

// ─── โมดัลตั้งค่าเงินสดยกมา + แผนลงทุนใหม่ ─────────────────────────────
function CfPlanModal({ cfg, onClose, onSave }) {
  const [asOf, setAsOf] = useState(cfg.asOf);
  const [opening, setOpening] = useState(String(cfg.opening || 0));
  const minCash = cfg.minCash !== '' && cfg.minCash != null ? String(cfg.minCash) : '';   // อ่านอย่างเดียว — ตั้งที่เมนูค่าตั้งระบบลงทุน
  const months = Array.from({ length: 12 }, (_, i) => cfAddMonths(asOf, i));
  const [plan, setPlan] = useState(() => { const m = {}; (cfg.plan || []).forEach(p => { m[p.month] = { planInvest: String(p.planInvest || ''), note: p.note || '' }; }); return m; });
  const setP = (mk, k, v) => setPlan(s => ({ ...s, [mk]: { ...(s[mk] || { planInvest: '', note: '' }), [k]: v } }));
  const monthOpts = Array.from({ length: 25 }, (_, i) => cfAddMonths(ivToday().slice(0, 7), i - 12));
  const [err, setErr] = useState('');
  const save = () => {
    if (Number(opening || 0) < 0) return setErr('ยอดเงินสดยกมาต้องไม่ติดลบ');
    if (months.some(mk => plan[mk] && Number(plan[mk].planInvest || 0) < 0)) return setErr('วงเงินที่จะลงทุนรายเดือนต้องไม่ติดลบ');
    doSave();
  };
  const doSave = () => onSave({
    asOf, opening: Number(opening || 0),
    plan: Object.keys(plan).filter(mk => Number(plan[mk].planInvest || 0) > 0 || (plan[mk].note || '').trim())
      .sort().map(mk => ({ month: mk, planInvest: Number(plan[mk].planInvest || 0), note: (plan[mk].note || '').trim() })),
  });
  return (
    <>
      <div className="modal-backdrop" />
      <div className="modal-card" role="dialog" aria-modal="true" style={{ width: 680, top: 'calc(50% + 32px)', maxHeight: 'calc(100vh - 112px)', overflowY: 'auto' }}>
        <div className="modal-head">
          <div className="gc-modal-ico"><Icon name="calendar" /></div>
          <div style={{ minWidth: 0 }}>
            <h2>ตั้งค่าเงินสดยกมาและแผนลงทุนใหม่</h2>
            <div className="muted" style={{ fontSize: 11 }}>ใช้คำนวณ Cash Flow คาดการณ์</div>
          </div>
          <button className="close-btn" onClick={onClose} aria-label="ปิด"><Icon name="close" /></button>
        </div>
        <div className="modal-body">
          <div className="iv-form-grid c2">
            <IvField label="เงินสดยกมา ณ ต้นเดือน" required>
              <select className="cfg-input" value={asOf} onChange={(e) => setAsOf(e.target.value)}>
                {monthOpts.map(mk => <option key={mk} value={mk}>{cfMonthFull(mk)}</option>)}
              </select>
            </IvField>
            <IvField label="ยอดเงินสดยกมา" required><IvMoneyInput value={opening} onChange={setOpening} /></IvField>
            <IvField label="เงินสดขั้นต่ำที่ควรมี" span={2} hint="ตั้งที่เมนู “ค่าตั้งระบบลงทุน” ที่เดียว — ใช้แสดงเส้นเตือนในหน้านี้เท่านั้น ไม่ล็อกการทำงาน · ไม่ตั้ง = ไม่แสดงเส้นเตือน"><div className="cfg-input" style={{ display: 'flex', alignItems: 'center', background: '#f5f6f8' }}>{minCash !== '' ? fmt.money(Number(minCash), 2) + ' บาท' : '— ไม่ตั้ง —'}</div></IvField>
          </div>
          <div style={{ marginTop: 16 }}><label className="iv-flabel">แผนลงทุนใหม่รายเดือน (12 เดือน)</label></div>
          <div className="table-wrap"><table className="tbl cc-ledger-tbl">
            <thead><tr><th style={{ width: 130 }}>เดือน</th><th className="right" style={{ width: 200 }}>วงเงินที่จะลงทุน (บาท)</th><th>รายละเอียด</th></tr></thead>
            <tbody>
              {months.map(mk => (
                <tr key={mk}>
                  <td>{cfMonthFull(mk)}</td>
                  <td><input className="cfg-input mono" type="number" style={{ textAlign: 'right', height: 30 }} placeholder="0"
                             value={(plan[mk] || {}).planInvest || ''} onChange={(e) => setP(mk, 'planInvest', e.target.value)} /></td>
                  <td><input className="cfg-input" style={{ height: 30 }} placeholder="เช่น พันธบัตรออกใหม่"
                             value={(plan[mk] || {}).note || ''} onChange={(e) => setP(mk, 'note', e.target.value)} /></td>
                </tr>
              ))}
            </tbody>
          </table></div>
          {err && <div className="dep-error" style={{ marginTop: 10 }}><Icon name="info" size={13} /> {err}</div>}
          <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
            <button className="btn" style={{ flex: 1, justifyContent: 'center' }} onClick={onClose}>ยกเลิก</button>
            <button className="btn primary" style={{ flex: 1, justifyContent: 'center' }} onClick={save}><Icon name="check" /> บันทึกการตั้งค่า</button>
          </div>
        </div>
      </div>
    </>
  );
}


// ─── กราฟเงินสดคงเหลือปลายเดือน ─────────────────────────────────────────
//  แท่งเรียวปลายมน ไล่สี · เขียว = ปลอดภัย · ส้ม = ต่ำกว่าเงินสดขั้นต่ำ · แดง = ติดลบ
//  ชี้ที่แท่ง: ไฮไลต์ทั้งคอลัมน์ + กล่องข้อมูลพื้นเข้ม · ตัวเลขบนแท่งเฉพาะเดือนที่ติดลบ
function CfBalanceChart({ rows, minCash }) {
  const [hov, setHov] = useState(null);
  const W = 1000, H = 360, L = 64, R = 16, T = 22, B = 50;
  const vals = rows.map(r => r.balance);
  const hi = Math.max(0, minCash || 0, ...vals), lo = Math.min(0, ...vals);
  const rawStep = (hi - lo) / 4 || 1;
  const mag = Math.pow(10, Math.floor(Math.log10(rawStep)));
  const step = [1, 2, 2.5, 5, 10].map(k => k * mag).find(v => v >= rawStep) || rawStep;
  const yMax = Math.ceil(hi / step) * step, yMin = Math.floor(lo / step) * step;
  const span = (yMax - yMin) || 1;
  const y = (v) => T + (yMax - v) / span * (H - T - B);
  const ticks = []; for (let v = yMin; v <= yMax + 1e-6; v += step) ticks.push(v);
  const slot = (W - L - R) / Math.max(1, rows.length);
  const bw = Math.max(18, Math.min(48, slot * 0.45));
  const mil = (v) => (v / 1e6).toLocaleString('th-TH', { maximumFractionDigits: 1 });
  const axis = (v) => v === 0 ? '0' : (v < 0 ? '−' : '') + mil(Math.abs(v)) + ' ล.';
  const C = { ok: '#237450', low: '#d48806', neg: '#cf1322' };
  const C2 = { ok: '#6cc196', low: '#f0c060', neg: '#ec8c90' };
  const lv = (v) => v < 0 ? 'neg' : (minCash && v < minCash) ? 'low' : 'ok';
  const barPath = (x, v) => {
    const y0 = y(0), y1 = y(v), h = Math.abs(y1 - y0);
    const hh = Math.max(h, 6);   // ความสูงขั้นต่ำ ให้ยังเห็นเป็นทรงสี่เหลี่ยมมน
    const y1b = v >= 0 ? y0 - hh : y0 + hh;
    const r = Math.min(8, hh, bw / 2);
    return v >= 0
      ? `M${x},${y0}V${y1b + r}Q${x},${y1b} ${x + r},${y1b}H${x + bw - r}Q${x + bw},${y1b} ${x + bw},${y1b + r}V${y0}Z`
      : `M${x},${y0}V${y1b - r}Q${x},${y1b} ${x + r},${y1b}H${x + bw - r}Q${x + bw},${y1b} ${x + bw},${y1b - r}V${y0}Z`;
  };
  const h = hov != null ? rows[hov] : null;
  const hx = hov != null ? L + slot * hov + slot / 2 : 0;
  return (
    <div style={{ position: 'relative' }}>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="กราฟเงินสดคงเหลือปลายเดือน" style={{ display: 'block', overflow: 'visible' }}>
        <defs>
          {['ok', 'low', 'neg'].map(k => (
            <linearGradient key={k} id={'cfg-' + k} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={k === 'neg' ? C2[k] : C[k]} />
              <stop offset="100%" stopColor={k === 'neg' ? C[k] : C2[k]} />
            </linearGradient>
          ))}
        </defs>
        {hov != null && <rect x={L + slot * hov + (slot - Math.min(slot * 0.86, bw + 36)) / 2} y={T - 8} width={Math.min(slot * 0.86, bw + 36)} height={H - T - B + 8} rx="8" fill="#e8f6ee" />}
        {ticks.map(v => (
          <g key={v}>
            <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke={v === 0 ? '#bfbfbf' : '#f0f0f0'} strokeWidth="1" />
            <text x={L - 10} y={y(v) + 4} textAnchor="end" fontSize="13" fill="#8c8c8c">{axis(v)}</text>
          </g>
        ))}
        {minCash > 0 && (
          <g pointerEvents="none" opacity="0.75">
            <line x1={L} x2={W - R} y1={y(minCash)} y2={y(minCash)} stroke={C.low} strokeWidth="1.2" strokeDasharray="5 5" />
            <text x={W - R} y={y(minCash) - 6} textAnchor="end" fontSize="11.5" fill={C.low}>เงินสดขั้นต่ำ {mil(minCash)} ล.</text>
          </g>
        )}
        {rows.map((r, i) => {
          const x = L + slot * i + (slot - bw) / 2;
          const k = lv(r.balance);
          const first = i === 0 || r.mk.endsWith('-01');
          return (
            <g key={r.mk}>
              <path d={barPath(x, r.balance)} fill={'url(#cfg-' + k + ')'} />
              {r.balance < 0 && (
                <text x={x + bw / 2} y={Math.max(y(r.balance), y(0) + 6) + 17} textAnchor="middle" fontSize="13" fontWeight="600" fill={C.neg}>−{mil(Math.abs(r.balance))}</text>
              )}
              <text x={x + bw / 2} y={H - 28} textAnchor="middle" fontSize="13" fontWeight={hov === i ? 700 : 400} fill={hov === i ? '#237450' : '#595959'}>{TH_MONTH[+r.mk.slice(5, 7) - 1]}</text>
              {first && <text x={x + bw / 2} y={H - 10} textAnchor="middle" fontSize="12" fill="#8c8c8c">{+r.mk.slice(0, 4) + 543}</text>}
              <rect x={L + slot * i} y={T - 10} width={slot} height={H - T + 10} fill="transparent"
                    onMouseEnter={() => setHov(i)} onMouseLeave={() => setHov(null)} />
            </g>
          );
        })}
      </svg>
      <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap', justifyContent: 'center', fontSize: 12, marginTop: 4, color: '#595959' }}>
        {[['ok', 'ปลอดภัย'], ...(minCash > 0 ? [['low', 'ต่ำกว่าเงินสดขั้นต่ำ']] : []), ['neg', 'ติดลบ']].map(([k, l]) => (
          <span key={k} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><span style={{ width: 10, height: 10, borderRadius: 5, background: C[k] }} />{l}</span>
        ))}
        <span>หน่วย: ล้านบาท (ล.)</span>
      </div>
      {h && (
        <div style={{ position: 'absolute', top: Math.max(0, (y(Math.max(h.balance, 0)) / H) * 100 - 4) + '%',
                      left: `calc(${(hx / W) * 100}% + ${hov > rows.length / 2 ? -(slot / W) * 50 - 240 : 22}px)`,
                      width: 220, background: '#1f2937', color: '#fff', borderRadius: 8,
                      boxShadow: '0 8px 20px rgba(0,0,0,.18)', padding: '10px 12px', fontSize: 12.5, pointerEvents: 'none', zIndex: 2 }}>
          <div style={{ fontWeight: 600, marginBottom: 6 }}>{cfMonthFull(h.mk)}</div>
          {[['#8fd3ac', 'เงินเข้า', h.maturePrincipal + h.interest + h.dividend], ['#f5d28a', 'เงินลงทุนใหม่', -h.newInvest]].map(([c, k, v]) => (
            <div key={k} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, lineHeight: '20px' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, opacity: 0.85 }}><span style={{ width: 8, height: 8, borderRadius: 4, background: c }} />{k}</span>
              <span className="mono">{(v > 0 ? '+' : v < 0 ? '−' : '') + fmt.money(Math.abs(v), 2)}</span>
            </div>
          ))}
          <div style={{ borderTop: '1px solid rgba(255,255,255,.15)', marginTop: 6, paddingTop: 6 }}>
            <div style={{ opacity: 0.85 }}>คงเหลือปลายเดือน</div>
            <div className="mono" style={{ fontSize: 17, fontWeight: 700, color: h.balance < 0 ? '#ff8a8f' : (minCash && h.balance < minCash) ? '#ffd27a' : '#8fe3b4' }}>
              {(h.balance < 0 ? '−' : '') + fmt.money(Math.abs(h.balance), 2)} บาท</div>
            {minCash > 0 && h.balance < minCash && <div style={{ color: '#ffd27a', fontSize: 12 }}>ต่ำกว่าเงินสดขั้นต่ำ {fmt.money(minCash - h.balance, 2)} บาท</div>}
          </div>
        </div>
      )}
    </div>
  );
}

function CashflowPage({ onToast }) {
  const [port] = useState(window.ivLoadPort);
  const [returns] = useState(window.ivLoadReturns);
  const [cfg, setCfg] = useState(cfLoadCfg);
  const [planOpen, setPlanOpen] = useState(false);
  const CF_F0 = { start: cfg.asOf, span: 'ye' };
  const [f, setF] = useState(CF_F0);
  const [qf, setQf] = useState(CF_F0);
  const [view, setView] = useState('table');

  const start = qf.start < cfg.asOf ? cfg.asOf : qf.start;
  const endMonth = qf.span === 'ye' ? start.slice(0, 4) + '-12' : cfAddMonths(start, Number(qf.span) - 1);
  const all = cfBuild(cfg, port, returns, endMonth);
  const rows = all.filter(r => r.mk >= start);
  const openBal = rows.length ? rows[0].openBal : cfg.opening;
  const T = rows.reduce((a, r) => { ['maturePrincipal', 'interest', 'dividend', 'newInvest', 'netFlow'].forEach(k => { a[k] += r[k]; }); return a; },
    { maturePrincipal: 0, interest: 0, dividend: 0, newInvest: 0, netFlow: 0 });
  const endBal = rows.length ? rows[rows.length - 1].balance : openBal;
  const negRows = rows.filter(r => r.balance < 0);
  const minCashV = Number(cfg.minCash || 0);   // ว่าง/0 = ไม่เตือน
  const lowRows = minCashV > 0 ? rows.filter(r => r.balance >= 0 && r.balance < minCashV) : [];
  const overdueN = all.length && all[0].overdue && rows[0] && rows[0].mk === cfg.asOf ? all[0].overdue : 0;
  const m0 = (v) => fmt.money(v, 2);
  const signed = (v) => (v > 0 ? '+' : v < 0 ? '−' : '') + m0(Math.abs(v));
  const monthOpts = Array.from({ length: 24 }, (_, i) => cfAddMonths(cfg.asOf, i));

  const exportCsv = () => {
    const head = ['เดือน', 'เงินลงทุนครบกำหนด', 'ดอกเบี้ยรับ', 'เงินปันผลรับ', 'เงินลงทุนใหม่', 'กระแสเงินสดสุทธิ', 'เงินสดคงเหลือ'];
    const lines = [head, ...rows.map(r => [cfMonthFull(r.mk), r.maturePrincipal, r.interest, r.dividend, -r.newInvest, r.netFlow, r.balance]),
      ['รวม', T.maturePrincipal, T.interest, T.dividend, -T.newInvest, T.netFlow, endBal]]
      .map(r => r.map(v => '"' + String(v).replace(/"/g, '""') + '"').join(','));
    const blob = new Blob(['﻿' + lines.join('\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'CashFlow_' + start + '_' + endMonth + '.csv'; a.click(); URL.revokeObjectURL(a.href);
    onToast && onToast('ส่งออก Cash Flow เป็น Excel (CSV) แล้ว');
  };
  const savePlan = (c) => {
    setCfg(c); cfSaveCfg(c); setPlanOpen(false);
    const nf = { start: c.asOf, span: qf.span }; setF(nf); setQf(nf);
    onToast && onToast('บันทึกเงินสดยกมาและแผนลงทุนใหม่แล้ว');
  };

  return (
    <div className="cfg-srch-std" data-screen-label="หน้า Cash Flow คาดการณ์">
      <div className="page-actions dep-open-sticky" ref={cfSticky}>
        <div>
          <h1 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>Cash Flow คาดการณ์</h1>
          <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>
            ประมาณการกระแสเงินสดจากเงินลงทุนครบกำหนด ดอกเบี้ย เงินปันผล และเงินลงทุนใหม่
          </div>
        </div>
        <span className="spacer" />
        <button className="btn sm" data-keep-top="" onClick={() => setPlanOpen(true)}><Icon name="edit" /> ตั้งค่าแผน</button>
        <button className="btn sm" data-keep-top="" onClick={exportCsv}><Icon name="download" /> Export Excel</button>
      </div>

      <div className="summary-row dmd-kpis" style={{ gridTemplateColumns: 'repeat(4, 1fr)', marginTop: 0 }}>
        <IvStat label="เงินสดยกมา" value={m0(openBal) + ' บาท'} sub={'ณ ต้น' + cfMonthFull(start)} />
        <IvStat label="กระแสเงินสดรับรวม" value={m0(T.maturePrincipal + T.interest + T.dividend) + ' บาท'} sub={rows.length + ' เดือน'} tone="success" />
        <IvStat label="เงินลงทุนใหม่รวม" value={m0(T.newInvest) + ' บาท'} sub="ตามแผน / ที่บันทึกแล้ว" tone="warning" />
        <IvStat label="เงินสดคงเหลือปลายงวด" value={(endBal < 0 ? '−' : '') + m0(Math.abs(endBal)) + ' บาท'}
                tone={endBal < 0 ? 'danger' : undefined} sub={'สุทธิ ' + signed(T.netFlow) + ' บาท'} />
      </div>

      {(negRows.length > 0 || lowRows.length > 0 || overdueN > 0) && (
        <div className="dat-warn" style={{ marginTop: 12 }}>
          <Icon name="info" size={14} />
          <span>
            {negRows.length > 0 && <>เงินสดคงเหลือติดลบ <b>{negRows.length} เดือน</b> ตั้งแต่ {cfMonthFull(negRows[0].mk)} — ควรทบทวนแผนลงทุนใหม่</>}
            {negRows.length > 0 && lowRows.length > 0 && ' · '}
            {lowRows.length > 0 && <>เงินสดคงเหลือต่ำกว่าขั้นต่ำที่ตั้งไว้ <b>{lowRows.length} เดือน</b> ตั้งแต่ {cfMonthFull(lowRows[0].mk)}</>}
            {(negRows.length > 0 || lowRows.length > 0) && overdueN > 0 && ' · '}
            {overdueN > 0 && <>รวมงวดผลตอบแทนที่เลยกำหนดแต่ยังไม่รับ <b>{overdueN} งวด</b> ไว้ในเดือนแรก</>}
          </span>
        </div>
      )}

      <div className="search-card" style={{ marginTop: 12 }}>
        <div className="toolbar" style={{ marginBottom: 12, gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <select className="filter-select" value={f.start} onChange={(e) => setF(s => ({ ...s, start: e.target.value }))}>
            {monthOpts.map(mk => <option key={mk} value={mk}>เริ่ม {cfMonthFull(mk)}</option>)}
          </select>
          <select className="filter-select" value={f.span} onChange={(e) => setF(s => ({ ...s, span: e.target.value }))}>
            <option value="6">6 เดือน</option>
            <option value="ye">ถึงสิ้นปี</option>
            <option value="12">12 เดือน</option>
          </select>
          <span style={{ display: 'inline-flex', gap: 8, flex: '0 0 auto' }}>
            <button className="btn primary pa-tb-btn" onClick={() => setQf(f)}>ค้นหา</button>
            <button className="btn pa-tb-btn" onClick={() => { const r = { start: cfg.asOf, span: 'ye' }; setF(r); setQf(r); }}>รีเซ็ต</button>
          </span>
        </div>
        <div className="pc-tabs" style={{ margin: '0 0 12px' }}>
          <button className={'pc-tab' + (view === 'table' ? ' active' : '')} onClick={() => setView('table')}>ตาราง</button>
          <button className={'pc-tab' + (view === 'chart' ? ' active' : '')} onClick={() => setView('chart')}>กราฟ</button>
        </div>

        {view === 'chart' ? (
          rows.length ? <CfBalanceChart rows={rows} minCash={Number(cfg.minCash || 0)} /> : <div className="empty-state" style={{ padding: 28 }}>— ไม่มีข้อมูลในช่วงที่เลือก —</div>
        ) : (
          <div className="table-wrap"><div className="table-scroll">
            <table className="tbl cc-ledger-tbl" style={{ minWidth: 940 }}>
              <thead><tr>
                <th style={{ width: 110 }}>เดือน/ปี</th>
                <th className="right">เงินลงทุนครบกำหนด</th>
                <th className="right">ดอกเบี้ยรับ</th>
                <th className="right">เงินปันผลรับ</th>
                <th className="right">เงินลงทุนใหม่</th>
                <th className="right">กระแสเงินสดสุทธิ</th>
                <th className="right">เงินสดคงเหลือ</th>
              </tr></thead>
              <tbody>
                {rows.length === 0 && <tr><td colSpan="7" className="empty-state" style={{ padding: 28 }}>— ไม่มีข้อมูลในช่วงที่เลือก —</td></tr>}
                {rows.map(r => (
                  <tr key={r.mk}>
                    <td><b>{cfMonthLabel(r.mk)}</b></td>
                    <td className="right mono">{r.maturePrincipal ? m0(r.maturePrincipal) : '—'}</td>
                    <td className="right mono">{r.interest ? m0(r.interest) : '—'}</td>
                    <td className="right mono">{r.dividend ? m0(r.dividend) : '—'}</td>
                    <td className="right mono" style={{ color: r.newInvest ? 'var(--danger)' : undefined }}
                        title={r.newInvest ? 'แผน ' + m0(r.planned) + ' · บันทึกแล้ว ' + m0(r.recorded) : ''}>{r.newInvest ? '(' + m0(r.newInvest) + ')' : '—'}</td>
                    <td className="right mono"><span className={r.netFlow > 0 ? 'iv-pos' : r.netFlow < 0 ? 'iv-neg' : ''}>{signed(r.netFlow)}</span></td>
                    <td className="right mono" style={{ color: r.balance < 0 ? 'var(--danger)' : undefined }}><b>{(r.balance < 0 ? '−' : '') + m0(Math.abs(r.balance))}</b></td>
                  </tr>
                ))}
              </tbody>
              {rows.length > 0 && (
                <tfoot><tr>
                  <td className="right">รวม</td>
                  <td className="right mono"><b>{m0(T.maturePrincipal)}</b></td>
                  <td className="right mono"><b>{m0(T.interest)}</b></td>
                  <td className="right mono"><b>{m0(T.dividend)}</b></td>
                  <td className="right mono"><b>({m0(T.newInvest)})</b></td>
                  <td className="right mono"><b>{signed(T.netFlow)}</b></td>
                  <td className="right mono" style={{ color: endBal < 0 ? 'var(--danger)' : undefined }}><b>{(endBal < 0 ? '−' : '') + m0(Math.abs(endBal))}</b></td>
                </tr></tfoot>
              )}
            </table>
          </div></div>
        )}
      </div>

      {planOpen && <CfPlanModal cfg={cfg} onClose={() => setPlanOpen(false)} onSave={savePlan} />}
    </div>
  );
}

Object.assign(window, { CashflowPage });
