// ════════════════════════════════════════════════════════════════════
//  ระบบงานการเงินการลงทุน › การทำงาน — บันทึกขายเงินลงทุนก่อนครบกำหนด
//  เลือกหลักทรัพย์ที่ถือครอง → ราคาขาย + ดอกเบี้ยค้างรับ ณ วันขาย → กำไร/ขาดทุน →
//  ปิดสถานะ + ยกเลิกงวดดอกเบี้ยที่เหลือ + ใบสำคัญรับ (ร่าง) ส่งฝ่ายบัญชี
// ════════════════════════════════════════════════════════════════════

const slSticky = (el) => {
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

const SL_GL = { invest: '113000', income: '420000' };

function slSaleValue(p, sellPrice) {
  const sp = Number(sellPrice || 0);
  if (window.ivIsInstallment(p)) return window.ivPrincipalState(p).balance * sp / 100;   // รอบ 10 (CHG-121): ทยอยคืนต้น = % ของหน้าตั๋วคงเหลือ
  if (p.faceValue && !p.units) return p.faceValue * sp / 100;   // ตราสารหนี้: ราคา = % ของมูลค่าหน้าตั๋ว
  if (p.units) return p.units * sp;                              // หุ้น/กองทุน: ราคา × หน่วย
  return (p.investAmount || 0) * sp / 100;                       // เงินฝาก/ตั๋ว: % ของเงินต้น
}
const slIsPct = (p) => !p.units;

// ดอกเบี้ยค้างรับ ณ วันขาย = เงินต้น × อัตรา × วันนับจากงวดล่าสุด / 365
function slAccrued(p, sellDate) {
  const rate = Number(p.couponRate || 0);
  if (!rate || (p.units && !p.faceValue)) return 0;    // หุ้น/กองทุน ไม่มีดอกเบี้ยค้างรับ
  const principal = p.faceValue || p.investAmount || 0;
  const rets = window.ivLoadReturns().filter(r => r.invId === p.id && r.type !== window.IV_PRIN && r.dueDate <= sellDate).map(r => r.dueDate).sort();   // วันรับดอกเบี้ยล่าสุด (ไม่นับงวดเงินต้น)
  const start = p.investDate || p.startDate || '';
  const last = rets.length ? rets[rets.length - 1] : '';
  const from = last > start ? last : start;
  if (!from || from >= sellDate) return 0;
  if (window.ivIsInstallment(p)) {
    // รอบ 10: ดอกเบี้ยค้างรับถึงวันขายคิดจากต้นคงเหลือ — แบ่งช่วงตามวันที่รับเงินต้นจริงหลังวันรับดอกเบี้ยล่าสุด
    const recvd = window.ivPrincipalRows(p.id).filter(r => (r.status === 'received' || r.status === 'partial') && !r.viaRedeem && !r.viaSale);
    const balFrom = Number(p.faceValue || 0) - recvd.filter(r => (r.receivedDate || r.dueDate) <= from).reduce((a, r) => a + Number(r.actual || 0), 0);
    const rows = window.ivBuildInterestRows({ face: balFrom, rate, couponDates: [sellDate], startDate: from,
      principals: recvd.filter(r => (r.receivedDate || r.dueDate) > from && (r.receivedDate || r.dueDate) <= sellDate).map(r => ({ date: r.receivedDate || r.dueDate, amount: Number(r.actual || 0) })) });
    return rows[0] ? rows[0].interest : 0;
  }
  const days = Math.round((new Date(sellDate) - new Date(from)) / 86400000);
  return Math.round(principal * rate / 100 * days / 365 * 100) / 100;
}

// ใบสำคัญรับ (ร่าง): Dr เงินรับ (สุทธิ) · Dr ภาษี · Dr ขาดทุน | Cr เงินลงทุน (ทุน) · Cr ดอกเบี้ยรับ (ค้างรับ ณ วันขาย) · Cr กำไร
//  กำไร/ขาดทุนจากการขาย = มูลค่าขาย − ต้นทุน − ค่าธรรมเนียม
function slBuildJvLines(p, c) {
  const name = p.securityName;
  const debit = window.ivRecvDebitAcct ? window.ivRecvDebitAcct(c.method) : '110120';
  const refTxt = window.ivRecvRefText ? window.ivRecvRefText(c) : '';
  const lines = [{ acct: debit, desc: 'รับเงินขายเงินลงทุน ' + name + ' (' + c.method + ')', ref: refTxt, dr: c.net, cr: 0 }];
  if (c.tax > 0) lines.push({ acct: '', desc: 'ภาษีถูกหัก ณ ที่จ่าย', ref: p.id, dr: c.tax, cr: 0 });
  if (c.gainLoss < 0) lines.push({ acct: '', desc: 'ขาดทุนจากการขายเงินลงทุน', ref: p.id, dr: -c.gainLoss, cr: 0 });
  lines.push({ acct: SL_GL.invest, desc: 'ขายเงินลงทุน ' + name, ref: p.id, dr: 0, cr: c.costValue });
  if (c.accrued > 0) lines.push({ acct: SL_GL.income, desc: 'ดอกเบี้ยค้างรับ ณ วันขาย ' + name, ref: p.id, dr: 0, cr: c.accrued });
  if (c.gainLoss > 0) lines.push({ acct: '', desc: 'กำไรจากการขายเงินลงทุน', ref: p.id, dr: 0, cr: c.gainLoss });
  return lines;
}
function slCreateJv(p, c) {
  if (!window.jvLoad || !window.jvSave || !window.jvNextNo) return null;
  const list = window.jvLoad();
  const id = window.jvNextNo(list, c.sellDate, 'RV');
  list.unshift({ id, vtype: 'RV', mtype: 'TRN', docDate: c.sellDate, createdBy: IV_USER, branch: 'สำนักงานใหญ่',
    ref: c.ref, desc: 'รับเงินขายเงินลงทุนก่อนครบกำหนด ' + p.securityName + ' (' + p.id + ')',
    note: 'สร้างอัตโนมัติจากระบบการลงทุน — ขายก่อนครบกำหนด', status: 'draft', lines: slBuildJvLines(p, c) });
  window.jvSave(list);
  return id;
}

// ─── โมดัลบันทึกการขาย ────────────────────────────────────────────────
function SellModal({ p, onClose, onSave }) {
  const [sellDate, setSellDate] = useState(ivToday());
  // ราคาขายตั้งต้น = ราคาตลาดล่าสุด (จากหน้าราคาตลาดประจำวัน) · ตราสารหนี้แปลงเป็น % ของมูลค่าหน้าตั๋ว
  const mkt = (() => {
    try {
      if (window.ivNeedsMarketPrice && !window.ivNeedsMarketPrice(p.assetTypeCode)) return null;
      const m = window.ivMarketPriceOf(window.ivLoadMarket(), p);
      if (!m || !(m.price > 0)) return null;
      const v = p.units ? +Number(m.price).toFixed(4) : null;
      return v ? { v, asOf: m.asOf } : null;
    } catch (e) { return null; }
  })();
  const basePrice = p.units ? (p.buyPrice || '') : (p.faceValue ? +((window.ivIsInstallment(p) ? window.ivPrincipalState(p).costLeft / Math.max(1, window.ivPrincipalState(p).balance) : (p.investAmount || 0) / p.faceValue) * 100).toFixed(4) : 100);
  const [sellPrice, setSellPrice] = useState(String(mkt ? mkt.v : basePrice));
  const [accrued, setAccrued] = useState(String(slAccrued(p, ivToday())));
  const [tax, setTax] = useState('0');
  const [fee, setFee] = useState('0');
  const [reason, setReason] = useState('');
  const [partial, setPartial] = useState(false);          // ขายบางส่วน (รอบ 6 · FND-4859)
  const [qty, setQty] = useState('');                      // หน่วยที่ขาย (ตราสารแบบหน่วย) หรือ เงินลงทุนส่วนที่ขาย (บาท)
  const [docs, setDocs] = useState([]);
  const addDocs = (fl) => window.erpAttachRead && window.erpAttachRead(fl, { keepData: true }).then(m => setDocs(prev => [...prev, ...m]));
  const [pay, setPay] = useState(() => (window.ivRecvDefaults ? window.ivRecvDefaults(null) : { method: 'โอนเข้าบัญชี' }));

  const changeDate = (d) => { setSellDate(d); setAccrued(String(slAccrued(p, d))); };
  // ขายบางส่วน: ตราสารแบบหน่วย = กรอกจำนวนหน่วย · ตราสารแบบมูลค่า = กรอกเงินลงทุนส่วนที่ขาย → คำนวณสัดส่วนของต้นทุน/หน้าตั๋ว
  const unitBased = !!p.units;
  // รอบ 10 (CHG-121): รายการทยอยคืนเงินต้น ขายทั้งหมดของต้นคงเหลือเท่านั้น (ต้นแบบยังไม่รองรับขายบางส่วน) · ฐานราคาขาย = หน้าตั๋วคงเหลือ · ต้นทุน = ราคาทุนคงเหลือ
  const isInst = window.ivIsInstallment(p);
  const pst = isInst ? window.ivPrincipalState(p) : null;
  const qtyN = Number(qty || 0);
  const whole = unitBased ? p.units : (p.investAmount || 0);
  const ratio = partial && !isInst && qtyN > 0 && qtyN < whole ? qtyN / whole : 1;
  const pp = ratio === 1 ? p : { ...p, units: unitBased ? qtyN : p.units, investAmount: Math.round((p.investAmount || 0) * ratio * 100) / 100, faceValue: p.faceValue ? Math.round(p.faceValue * ratio * 100) / 100 : p.faceValue };
  const saleValue = Math.round(slSaleValue(pp, sellPrice) * 100) / 100;
  const cost = isInst ? pst.costLeft : (pp.investAmount || 0);
  const ac = Number(accrued || 0), tx = Number(tax || 0), f = Number(fee || 0);
  const gainLoss = Math.round((saleValue - cost) * 100) / 100;   // กำไร/ขาดทุน = มูลค่าขาย − ต้นทุน (ไม่หักค่าธรรมเนียม)
  const net = Math.round((saleValue + ac - tx - f) * 100) / 100;
  const pledgeTxt = window.ivEncumbranceText ? window.ivEncumbranceText(p.id) : '';   // ภาระค้ำที่ยังค้ำอยู่ อ่านจากหน้าภาระค้ำประกัน
  const inErr = !sellDate ? 'กรุณาระบุวันที่ขาย' : sellDate > ivToday() ? 'วันที่ขายต้องไม่เป็นวันในอนาคต'
    : (p.investDate && sellDate < p.investDate) ? 'วันที่ขายต้องไม่ก่อนวันที่ลงทุน (' + fmt.date(p.investDate) + ')'
    : (ac < 0 || tx < 0 || f < 0) ? 'ดอกเบี้ยค้างรับ ภาษี และค่าธรรมเนียมต้องไม่ติดลบ'
    : (partial && !(qtyN > 0 && qtyN < whole)) ? (unitBased ? 'จำนวนหน่วยที่ขายต้องมากกว่า 0 และน้อยกว่าที่ถือ ' + fmt.money(p.units, 0) + ' หน่วย' : 'เงินลงทุนส่วนที่ขายต้องมากกว่า 0 และน้อยกว่า ' + fmt.money(p.investAmount, 2) + ' บาท') : '';
  const canSave = Number(sellPrice) > 0 && reason.trim() && sellDate && !inErr && !pledgeTxt && (!window.ivRecvValid || window.ivRecvValid(pay));
  const DateF = window.ThaiDateField;
  const Pay = window.IvRecvMethodFields;
  const sign = (v) => (v > 0 ? '+ ' : v < 0 ? '− ' : '') + fmt.money(Math.abs(v), 2);

  return (
    <>
      <div className="modal-backdrop" />
      <div className="modal-card" role="dialog" aria-modal="true" style={{ width: 600, top: 'calc(50% + 32px)', maxHeight: 'calc(100vh - 112px)', overflowY: 'auto' }}>
        <div className="modal-head">
          <div className="gc-modal-ico"><Icon name="shares" /></div>
          <div style={{ minWidth: 0 }}>
            <h2>ขอขายเงินลงทุนก่อนครบกำหนด</h2>
            <div className="muted" style={{ fontSize: 11 }}>{p.id} · {p.securityName}</div>
          </div>
          <button className="close-btn" onClick={onClose} aria-label="ปิด"><Icon name="close" /></button>
        </div>
        <div className="modal-body">
          <div className="iv-recv-head">
            <div><span className="iv-recv-k">{isInst ? 'ราคาทุนคงเหลือ' : 'ต้นทุนการลงทุน'}</span><span className="iv-recv-v mono" style={{ color: 'var(--info, #1677ff)' }}>{fmt.money(cost, 2)}</span></div>
            <div><span className="iv-recv-k">{p.units ? 'จำนวนหน่วย × ราคาซื้อ' : isInst ? 'หน้าตั๋วคงเหลือ' : 'มูลค่าหน้าตั๋ว'}</span>
              <span className="iv-recv-v mono">{p.units ? fmt.money(p.units, 0) + ' × ' + (p.buyPrice || '—') : isInst ? fmt.money(pst.balance, 2) : fmt.money(p.faceValue || cost, 2)}</span></div>
            {(() => { const cv = p.currentValue || cost; const df = cv - cost; return (
              <div><span className="iv-recv-k">มูลค่าปัจจุบัน</span>
                <span className="iv-recv-v mono" style={{ color: df > 0 ? 'var(--success)' : df < 0 ? 'var(--danger)' : undefined }}>
                  {fmt.money(cv, 2)}</span>
                {df ? <span className="mono" style={{ fontSize: 11.5, fontWeight: 600, color: df > 0 ? 'var(--success)' : 'var(--danger)' }}>{df > 0 ? '+' : '−'}{fmt.money(Math.abs(df), 2)} จากต้นทุน</span> : null}</div>); })()}
          </div>

          <div className="iv-form-grid c2" style={{ marginTop: 10 }}>
            <IvField label="วันที่ขาย" required>
              {DateF ? <DateF value={sellDate} onChange={changeDate} /> : <input className="cfg-input" type="date" value={sellDate} onChange={(e) => changeDate(e.target.value)} />}
            </IvField>
            <IvField label={slIsPct(p) ? 'ราคาขาย (% ของหน้าตั๋ว)' : 'ราคาขาย (บาท/หน่วย)'} required
                     hint={mkt ? 'ราคาตลาด ณ ' + fmt.date(mkt.asOf) + ' · แก้ไขได้' : (slIsPct(p) ? '100 = ขายเท่ามูลค่าหน้าตั๋ว' : 'ยังไม่มีราคาตลาด — ใช้ราคาซื้อเดิม')}>
              <input className="cfg-input mono" type="number" min="0" step="any" value={sellPrice} style={{ textAlign: 'right' }} onChange={(e) => setSellPrice(e.target.value)} />
            </IvField>
            <IvField label="ดอกเบี้ยค้างรับ ณ วันขาย" hint={Number(p.couponRate || 0) && (p.faceValue || !p.units) ? 'คำนวณจากงวดล่าสุดถึงวันขาย · แก้ไขได้' : ''}><IvMoneyInput value={accrued} onChange={setAccrued} /></IvField>
            <IvField label="ภาษีหัก ณ ที่จ่าย"><IvMoneyInput value={tax} onChange={setTax} /></IvField>
            <IvField label="ค่าธรรมเนียม" span={2}><IvMoneyInput value={fee} onChange={setFee} /></IvField>
            {Pay && <Pay v={pay} onChange={setPay} />}
            <IvField label="เหตุผลการขาย" required span={2}>
              <input className="cfg-input" value={reason} placeholder="เช่น ปรับพอร์ตเพื่อเพิ่มสภาพคล่อง" onChange={(e) => setReason(e.target.value)} />
            </IvField>
            <div style={{ gridColumn: 'span 2' }}>
              {isInst
                ? <div className="dat-read" style={{ fontSize: 12.5 }}>ขายทั้งหมดของต้นคงเหลือ · หน้าตั๋วทั้งฉบับ {fmt.money(pst.face, 2)} รับเงินต้นมาแล้ว {fmt.money(pst.received, 2)} · ราคาขาย (%) คิดกับหน้าตั๋วคงเหลือ · ดอกเบี้ยค้างรับคิดจากต้นคงเหลือ · งวดเงินต้นที่ยังรอรับจะถูกยกเลิก · รายการนี้เลือกทยอยคืนเงินต้น ขายได้ทั้งรายการเท่านั้น ยังขายบางส่วนไม่ได้</div>
                : <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
                    <input type="checkbox" checked={partial} onChange={(e) => { setPartial(e.target.checked); setQty(''); }} /> ขายบางส่วน (ไม่ติ๊ก = ขายทั้งหมด)
                  </label>}
            </div>
            {partial && (
              <IvField label={unitBased ? 'จำนวนหน่วยที่ขาย' : 'เงินลงทุนส่วนที่ขาย (บาท)'} required span={2}
                       hint={unitBased ? 'ถืออยู่ ' + fmt.money(p.units, 0) + ' หน่วย' : 'เงินลงทุนทั้งหมด ' + fmt.money(p.investAmount, 2) + ' บาท'}>
                <input className="cfg-input mono" type="number" min="0" step="any" value={qty} style={{ textAlign: 'right' }} onChange={(e) => setQty(e.target.value)} />
              </IvField>
            )}
            <div style={{ gridColumn: 'span 2' }} className="muted"><div style={{ fontSize: 12 }}>การขายต้องผ่านการอนุมัติ — กดส่งแล้วคำขอไปรออนุมัติที่หน้า “รออนุมัติ” ผู้อนุมัติต้องเป็นผู้ใช้อีกคนที่ไม่ใช่ผู้บันทึก รายการจะถูกปิดสถานะ (หรือลดยอดเมื่อขายบางส่วน) เมื่ออนุมัติแล้วเท่านั้น</div></div>
          </div>

          <div style={{ marginTop: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
              <label className="iv-flabel" style={{ margin: 0 }}>เอกสารอนุมัติ</label>
              <span style={{ marginLeft: 'auto' }} className="gc-count">{docs.length}</span>
              {window.ErpAttachBtn && <window.ErpAttachBtn onAdd={addDocs} />}
            </div>
            {window.ErpAttach
              ? <window.ErpAttach files={docs} onAdd={addDocs} button={false}
                  onRemove={(i) => setDocs(docs.filter((_, x) => x !== i))} emptyText="ยังไม่มีเอกสารแนบ" />
              : <IvDocList docs={docs} />}
          </div>

          <div className="iv-net-box">
            <div className="iv-net-row"><span>มูลค่าขาย</span><span className="mono">{fmt.money(saleValue, 2)}</span></div>
            <div className="iv-net-row"><span>บวก ดอกเบี้ยค้างรับ</span><span className="mono">{fmt.money(ac, 2)}</span></div>
            <div className="iv-net-row"><span>หัก ภาษี / ค่าธรรมเนียม</span><span className="mono">{fmt.money(tx + f, 2)}</span></div>
            <div className="iv-net-row"><span>ยอดรับสุทธิ</span><span className="mono"><b>{fmt.money(net, 2)}</b></span></div>
            <div className="iv-net-row"><span>กำไร/ขาดทุนจากการขาย (มูลค่าขาย − ต้นทุน)</span>
              <span className={'mono ' + (gainLoss > 0 ? 'iv-pos' : gainLoss < 0 ? 'iv-neg' : '')}>{sign(gainLoss)}{isInst ? ' (ประมาณการ)' : ''}</span></div>
            {isInst && <div className="muted" style={{ fontSize: 11.5, marginTop: 4 }}>ตัวเลขกำไร/ขาดทุนของรายการทยอยคืนเงินต้นเป็นค่าประมาณจากราคาทุนคงเหลือ · ตามกฎจริงต้องคิดจากมูลค่าตามบัญชีหลังตัดจำหน่ายส่วนเกิน/ส่วนต่ำกว่ามูลค่าตามอัตราผลตอบแทนที่แท้จริง ซึ่งต้นแบบนี้ยังไม่ตัดจำหน่ายรายงวด จึงยังไม่ใช้ตัวเลขนี้เป็นผลบัญชีจริง</div>}
          </div>

          {pledgeTxt && <div className="dep-error" style={{ marginTop: 10 }} role="alert"><Icon name="info" size={13} /> {pledgeTxt}</div>}
          {inErr && <div className="dep-error" style={{ marginTop: 10 }} role="alert"><Icon name="info" size={13} /> {inErr}</div>}
          <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
            <button className="btn" style={{ flex: 1, justifyContent: 'center' }} onClick={onClose}>ยกเลิก</button>
            <button className="btn primary" style={{ flex: 1, justifyContent: 'center' }} disabled={!canSave}
                    onClick={() => onSave(p, { sellDate, sellPrice: Number(sellPrice), saleValue, costValue: cost, gainLoss, accrued: ac,
                      tax: tx, fee: f, net, reason: reason.trim(), docs, ...pay, partial: ratio !== 1, ratio, sellQty: ratio !== 1 ? qtyN : null,
                      bank: pay.method === 'โอนเข้าบัญชี' ? pay.bank : '', ref: pay.transferRef || pay.receiptNo || pay.chequeNo || ('SL-' + sellDate.replace(/-/g, '').slice(2)) })}>
              <Icon name="check" /> ส่งคำขอขายเพื่ออนุมัติ
            </button>
          </div>
        </div>
      </div>
    </>
  );
}

function SellInvestmentPage({ onToast }) {
  const audit = React.useContext(window.AuditContext || React.createContext({ log: () => {} }));
  const [port, setPort] = useState(window.ivLoadPort);
  const [sales, setSales] = useState(window.ivLoadSales);
  const [sellRec, setSellRec] = useState(null);
  const [tab, setTab] = useState('sellable');
  const SL_F0 = { q: '', asset: '' };
  const [f, setF] = useState(SL_F0);
  const [qf, setQf] = useState(SL_F0);

  const sellable = port.filter(p => p.status === 'active');
  const match = (p) => {
    if (qf.asset && (!p || p.assetTypeCode !== qf.asset)) return false;
    const q = qf.q.trim().toLowerCase();
    return !q || (p && (p.id + ' ' + p.securityName + ' ' + (p.securityCode || '')).toLowerCase().includes(q));
  };
  const sellRows = sellable.filter(match);
  const saleRows = sales.filter(s => { const p = window.ivPortById(s.invId); return match(p) || (!p && !qf.asset && (!qf.q.trim() || s.invId.toLowerCase().includes(qf.q.trim().toLowerCase()))); });

  // รอบ 6 (FND-4859): หน้านี้ส่ง "คำขอขาย" เข้าคิวรออนุมัติ — การขายมีผล (บันทึกขาย · ใบสำคัญรับ · ปิดสถานะ/ลดยอด) เมื่ออนุมัติแล้ว (ดู slApplySale)
  const handleSell = (p, c) => {
    if (window.ivEncumbranceText && window.ivEncumbranceText(p.id)) { onToast && onToast(window.ivEncumbranceText(p.id)); return; }
    const full = !c.partial;
    const r = window.ivaSubmitApv({ type: 'MOVEMENT', invId: p.id, amount: c.net, reason: c.reason,
      title: (full ? 'ขาย ' : 'ขายบางส่วน ') + p.securityName + (full ? '' : ' ' + fmt.money(c.sellQty, p.units ? 0 : 2) + (p.units ? ' หน่วย' : ' บาท')),
      payload: { kind: full ? 'SELL' : 'SELLPARTIAL', full, units: c.sellQty, sale: c } });
    if (!r.ok) { onToast && onToast('มีคำขอขายของรายการนี้รออนุมัติอยู่แล้ว'); return; }
    window.ivaLog && window.ivaLog({ action: 'MOVEMENT', invId: p.id, summary: 'ส่งคำขอ' + r.row.title + ' เพื่ออนุมัติ', reason: c.reason });
    audit.log({ action: 'update', module: 'การเงินการลงทุน — ขายก่อนครบกำหนด', target: `${p.id} · ${p.securityName}`, summary: 'ส่งคำขอขายเพื่ออนุมัติ ยอดรับสุทธิ ' + fmt.money(c.net, 2) + ' บาท' });
    setSellRec(null);
    onToast && onToast(`ส่งคำขอขาย ${p.id} ไปรออนุมัติแล้ว — รายการยังคงสถานะถือครองจนกว่าจะอนุมัติ`);
  };

  const realized = sales.reduce((a, s) => a + (s.gainLoss || 0), 0);
  const gainCnt = sales.filter(s => s.gainLoss >= 0).length;
  const sellValue = sellable.reduce((a, p) => a + (p.currentValue || p.investAmount || 0), 0);
  const btnW = { width: 84, justifyContent: 'center', gap: 4 };

  return (
    <div className="cfg-srch-std" data-screen-label="หน้าบันทึกขายก่อนครบกำหนด">
      <div className="page-actions dep-open-sticky" ref={slSticky}>
        <div>
          <h1 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>บันทึกขายเงินลงทุนก่อนครบกำหนด</h1>
          <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>
            ขายหลักทรัพย์ที่ถือครองก่อนครบกำหนด — คำนวณกำไร/ขาดทุน ปิดสถานะ และส่งใบสำคัญรับให้ฝ่ายบัญชี
          </div>
        </div>
      </div>

      <div className="summary-row dmd-kpis" style={{ gridTemplateColumns: 'repeat(4, 1fr)', marginTop: 0 }}>
        <IvStat label="กำไร/ขาดทุนสะสมจากการขาย" value={(realized > 0 ? '+' : realized < 0 ? '−' : '') + fmt.money(Math.abs(realized), 2) + ' บาท'}
                tone={realized >= 0 ? 'success' : 'danger'} sub={sales.length + ' รายการขาย'} />
        <IvStat label="รายการขายมีกำไร" value={gainCnt + ' รายการ'} sub={'ขาดทุน ' + (sales.length - gainCnt) + ' รายการ'} />
        <IvStat label="หลักทรัพย์ที่ขายได้" value={sellable.length + ' รายการ'} sub="สถานะถือครอง" />
        <IvStat label="มูลค่าปัจจุบันที่ขายได้" value={fmt.money(sellValue, 2) + ' บาท'} sub="ตามทะเบียนพอร์ต" />
      </div>

      <div className="search-card" style={{ marginTop: 12 }}>
        <IvCfgToolbar q={f.q} onQ={(v) => setF(s => ({ ...s, q: v }))} placeholder="ค้นหาเลขที่, ชื่อหลักทรัพย์, รหัส..."
          onSearch={() => setQf(f)} onReset={() => { setF(SL_F0); setQf(SL_F0); }} count={tab === 'sellable' ? sellRows.length : saleRows.length} total={tab === 'sellable' ? sellable.length : sales.length}>
          <select className="filter-select" value={f.asset} onChange={(e) => setF(s => ({ ...s, asset: e.target.value }))}>
            <option value="">ทุกประเภทสินทรัพย์</option>
            {window.ivAssetTypes().map(t => <option key={t.code} value={t.code}>{t.name}{t.enabled === false ? ' (ปิดใช้งาน)' : ''}</option>)}
          </select>
        </IvCfgToolbar>
        <div className="pc-tabs" style={{ margin: '0 0 12px' }}>
          <button className={'pc-tab' + (tab === 'sellable' ? ' active' : '')} onClick={() => setTab('sellable')}>หลักทรัพย์ที่ขายได้ <span className="pc-tab-count">{sellRows.length}</span></button>
          <button className={'pc-tab' + (tab === 'history' ? ' active' : '')} onClick={() => setTab('history')}>ประวัติการขาย <span className="pc-tab-count">{saleRows.length}</span></button>
        </div>

        {tab === 'sellable' ? (
          <div className="table-wrap"><div className="table-scroll">
            <table className="tbl" style={{ minWidth: 1060 }}>
              <thead><tr>
                <th style={{ width: 124 }}>เลขที่</th>
                <th style={{ minWidth: 220 }}>หลักทรัพย์</th>
                <th style={{ width: 90 }}>ประเภท</th>
                <th className="center" style={{ width: 160 }}>วันครบกำหนด</th>
                <th className="right" style={{ width: 130 }}>ต้นทุน</th>
                <th className="right" style={{ width: 130 }}>มูลค่าปัจจุบัน</th>
                <th className="center" style={{ width: 110 }}>จัดการ</th>
              </tr></thead>
              <tbody>
                {sellRows.length === 0 && <tr><td colSpan="7" className="empty-state" style={{ padding: 28 }}>— ไม่มีหลักทรัพย์ที่ขายได้ตามเงื่อนไข —</td></tr>}
                {sellRows.map(p => (
                  <tr key={p.id}>
                    <td className="mono">{p.id}</td>
                    <td><div className="lt-row-name">{p.securityName}</div><div className="lt-row-note muted mono">{p.securityCode}</div></td>
                    <td><IvAssetBadge code={p.assetTypeCode} showName={false} /></td>
                    <td className="center">{p.maturityDate ? <IvMaturityTag iso={p.maturityDate} /> : '—'}</td>
                    <td className="right mono">{fmt.money(p.investAmount, 2)}</td>
                    <td className="right mono">{fmt.money(p.currentValue || p.investAmount, 2)}</td>
                    <td className="center"><button className="btn primary sm" style={btnW} disabled={!!(window.ivEncumbrances && window.ivEncumbrances(p.id).length)} title={window.ivEncumbranceText ? window.ivEncumbranceText(p.id) || undefined : undefined} onClick={() => setSellRec(p)}><Icon name="shares" size={13} /> ขาย</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div></div>
        ) : (
          <div className="table-wrap"><div className="table-scroll">
            <table className="tbl" style={{ minWidth: 1140 }}>
              <thead><tr>
                <th style={{ width: 120 }}>เลขที่ขาย</th>
                <th style={{ minWidth: 200 }}>รายการลงทุน</th>
                <th className="center" style={{ width: 110 }}>วันที่ขาย</th>
                <th className="right" style={{ width: 120 }}>ต้นทุน</th>
                <th className="right" style={{ width: 120 }}>มูลค่าขาย</th>
                <th className="right" style={{ width: 120 }}>กำไร/ขาดทุน</th>
                <th className="right" style={{ width: 120 }}>ยอดรับสุทธิ</th>
                <th style={{ width: 110 }}>วิธีรับเงิน</th>
                <th style={{ width: 120 }}>ใบสำคัญรับ</th>
              </tr></thead>
              <tbody>
                {saleRows.length === 0 && <tr><td colSpan="9" className="empty-state" style={{ padding: 28 }}>— ยังไม่มีรายการขาย —</td></tr>}
                {saleRows.map(s => {
                  const p = window.ivPortById(s.invId);
                  return (
                    <tr key={s.id}>
                      <td className="mono">{s.id}</td>
                      <td><div className="lt-row-name">{p ? p.securityName : s.invId}</div><div className="lt-row-note muted mono">{s.invId}</div></td>
                      <td className="center mono" style={{ fontSize: 12 }}>{fmt.date(s.sellDate)}</td>
                      <td className="right mono">{fmt.money(s.costValue, 2)}</td>
                      <td className="right mono">{s.saleValue != null ? fmt.money(s.saleValue, 2) : '—'}</td>
                      <td className="right mono"><span className={s.gainLoss >= 0 ? 'iv-pos' : 'iv-neg'}>{(s.gainLoss > 0 ? '+' : s.gainLoss < 0 ? '−' : '') + fmt.money(Math.abs(s.gainLoss), 2)}</span></td>
                      <td className="right mono"><b>{fmt.money(s.net, 2)}</b></td>
                      <td>{s.method || 'โอนเข้าบัญชี'}</td>
                      <td className="mono" style={{ fontSize: 12 }}>{s.jvId || '—'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div></div>
        )}
      </div>

      {sellRec && <SellModal p={sellRec} onClose={() => setSellRec(null)} onSave={handleSell} />}
    </div>
  );
}

// ─── บันทึกผลการขายเมื่อ "อนุมัติ" แล้ว (เรียกจากหน้ารออนุมัติ) ───────────────────
//  p = รายการลงทุน · c = เงื่อนไขการขายที่ผู้ขอกรอก · full = ขายทั้งหมดหรือไม่ · v = ผลอนุมัติ (ผู้อนุมัติ วันเวลา)
function slApplySale(p, c, full, v) {
  if (!p) return null;
  const sales = window.ivLoadSales();
  const nextNo = sales.reduce((m, s) => Math.max(m, Number(String(s.id).split('-').pop()) || 0), 0) + 1;
  const be = String(Number(c.sellDate.slice(0, 4)) + 543);
  const jvId = slCreateJv(p, c);
  const ratio = c.ratio && c.ratio < 1 ? c.ratio : 1;
  const r2 = (n) => Math.round(n * 100) / 100;
  // เก็บยอดที่ลดออกจากรายการ เพื่อคืนกลับได้เมื่อกลับรายการ (UC-848)
  const undo = full ? { prevStatus: p.status, prevCurrent: p.currentValue, prevAccrued: p.accrued, prevNextCoupon: p.nextCouponDate || null }
    : { redInvest: r2((p.investAmount || 0) * ratio), redFace: p.faceValue ? r2(p.faceValue * ratio) : 0, redCurrent: r2((p.currentValue || 0) * ratio), redUnits: p.units ? (c.sellQty || 0) : 0 };
  const sale = { id: 'SL-' + be + '-' + String(nextNo).padStart(4, '0'), invId: p.id, ...c, jvId, status: 'processed', approver: v && v.approver, approvedAt: v && v.decidedAt, partial: !full, undo, createdStamp: new Date().toISOString() };
  const port = window.ivLoadPort();
  window.ivSavePort(port.map(x => x.id !== p.id ? x
    : full ? { ...x, status: 'sold', currentValue: 0, accrued: 0, nextCouponDate: null }
    : { ...x, units: x.units ? Math.max(0, x.units - (c.sellQty || 0)) : x.units, investAmount: Math.round((x.investAmount || 0) * (1 - ratio) * 100) / 100,
        faceValue: x.faceValue ? Math.round(x.faceValue * (1 - ratio) * 100) / 100 : x.faceValue, currentValue: Math.round((x.currentValue || 0) * (1 - ratio) * 100) / 100 }));
  // ตารางรับดอกเบี้ย: ขายทั้งหมดยกเลิกงวดที่ยังไม่ถึงกำหนด (หลังวันขาย) · บันทึกดอกเบี้ยค้างรับที่ได้พร้อมการขาย
  const rets = window.ivLoadReturns();
  const cut = full ? rets.filter(r => r.invId === p.id && r.status !== 'received' && r.status !== 'partial' && r.type !== window.IV_PRIN && r.dueDate > c.sellDate) : [];   // งวดเงินต้นไม่ถูกตัดทิ้ง — เปลี่ยนเป็น "ยกเลิก" ด้านล่าง
  let kept = full ? rets.filter(r => !cut.includes(r)) : rets;
  // รอบ 11 (CHG-121 · DEC-859 · FND-4918): ทยอยคืนต้น — งวดเงินต้นที่ยังรอรับทุกงวด เปลี่ยนเป็น "ยกเลิก" (เหตุผลอัตโนมัติ "ขายแล้ว") ไม่ใช่ "รับแล้ว" · เงินต้นที่เหลือรวมอยู่ในราคาขายแล้ว · เก็บเลขไว้คืนเป็นรอรับเมื่อกลับรายการ
  undo.prinClosedIds = [];
  if (full && window.ivIsInstallment(p)) {
    const closeIds = kept.filter(r => r.invId === p.id && r.type === window.IV_PRIN && r.status !== 'received' && r.status !== 'cancelled' && !r.restClosed).map(r => r.id);   // รวมงวดที่รับบางส่วน (คงยอดที่รับแล้ว · ส่วนที่เหลือปิด — FND-4928)
    undo.prinClosedIds = closeIds;
    kept = kept.map(r => closeIds.includes(r.id) ? window.ivCancelPrincipalRow(r, window.IV_USER, c.sellDate, 'viaSale') : r);
  }
  // รอบ 13 (FND-4933): งวดดอกเบี้ย/ปันผลที่รับบางส่วนไว้ — ขายทั้งรายการปิดส่วนที่เหลือของงวด (ยอดที่รับแล้วและใบสำคัญเดิมคงไว้ · ไม่ตัดงวดทิ้ง) · กลับรายการขาย ⇒ คืนเป็น "รับบางส่วน" ตามเดิม
  undo.partIntIds = [];
  if (full) {
    const ids = kept.filter(r => r.invId === p.id && r.type !== window.IV_PRIN && r.status === 'partial' && !r.restClosed).map(r => r.id);
    undo.partIntIds = ids;
    kept = kept.map(r => ids.includes(r.id) ? window.ivCancelPrincipalRow(r, window.IV_USER, c.sellDate, 'viaSale') : r);
  }
  let nextRets = kept;
  undo.cutRets = cut;      // เก็บงวดที่ถูกตัดไว้ เพื่อคืนเมื่อกลับรายการขาย (รอบ 7 · FND-4902)
  undo.recId = '';          // เก็บเลขใบรับดอกเบี้ยที่ออกพร้อมการขาย เพื่อกลับใบนั้นเมื่อกลับรายการขาย
  if (c.accrued > 0) {
    const seq = rets.reduce((m, r) => Math.max(m, Number(String(r.id).split('-').pop()) || 0), 0) + 1;
    undo.recId = 'RC-' + be + '-' + String(seq).padStart(4, '0');
    nextRets = [{ id: undo.recId, invId: p.id, type: 'ดอกเบี้ย', dueDate: c.sellDate,
      expect: c.accrued, actual: c.accrued, wht: c.tax, fee: 0, net: c.accrued - c.tax, receivedDate: c.sellDate,
      method: c.method, bank: c.bank, ref: c.ref, jvId, status: 'received', viaSale: true }, ...kept];
  }
  window.ivSaveReturns(nextRets);
  window.ivSaveSales([sale, ...sales]);   // sale.undo ถูกเติมงวดที่ตัด/ใบรับดอกเบี้ยแล้ว
  return sale;
}
// ─── กลับรายการขาย เมื่อ "อนุมัติ" แล้ว (UC-848 · DEC-847 ค) ──────────────────────
//  ขายบางส่วน: แถวขายเป็น "ยกเลิก" ยอดที่ลดคืนกลับเข้ารายการ รายการยังถือครอง · ขายทั้งหมด: รายการกลับเป็นสถานะเดิม
function slReverseSale(saleId, v) {
  const sales = window.ivLoadSales();
  const s = sales.find(x => x.id === saleId);
  if (!s || s.status === 'cancelled') return null;
  const u = s.undo || {};
  window.ivSaveSales(sales.map(x => x.id === saleId ? { ...x, status: 'cancelled', reversedBy: v && v.approver, reversedAt: v && v.decidedAt } : x));
  const r2 = (n) => Math.round(n * 100) / 100;
  window.ivSavePort(window.ivLoadPort().map(x => x.id !== s.invId ? x
    : s.partial ? { ...x, status: 'active', investAmount: r2((x.investAmount || 0) + (u.redInvest || 0)), faceValue: x.faceValue != null ? r2(x.faceValue + (u.redFace || 0)) : x.faceValue,
        currentValue: r2((x.currentValue || 0) + (u.redCurrent || 0)), units: x.units != null ? x.units + (u.redUnits || 0) : x.units }
    : { ...x, status: u.prevStatus || 'active', currentValue: u.prevCurrent != null ? u.prevCurrent : x.currentValue, accrued: u.prevAccrued != null ? u.prevAccrued : x.accrued, nextCouponDate: u.prevNextCoupon || x.nextCouponDate }));
  // ขายทั้งหมด: คืนงวดผลตอบแทนที่ถูกตัด + กลับใบรับดอกเบี้ยค้างรับที่ออกพร้อมการขาย (BR-INV-070 · VAL-929 · รอบ 7 · FND-4902)
  {
    const rets = window.ivLoadReturns();
    const back = (u.cutRets || []).filter(r => !rets.some(x => x.id === r.id));
    const reopen = (u.prinClosedIds || []).concat(u.partIntIds || []);   // รอบ 10: งวดเงินต้นที่ปิดพร้อมการขาย กลับเป็นรอรับ · รอบ 13: งวดดอกเบี้ย/ปันผลที่รับบางส่วนไว้ คืนเป็น "รับบางส่วน"
    window.ivSaveReturns(rets.filter(r => !(u.recId && r.id === u.recId && r.viaSale && r.type !== window.IV_PRIN))
      .map(r => reopen.includes(r.id) ? window.ivReopenPrincipalRow(r, 'viaSale') : r).concat(back));   // งวดที่เคยรับบางส่วนคืนเป็น "รับบางส่วน" · งวดอื่นกลับเป็นรอรับ
  }
  return s;
}

Object.assign(window, { SellInvestmentPage, slApplySale, slReverseSale });
