// ════════════════════════════════════════════════════════════════════
//  ระบบงานการเงินการลงทุน › ค่าคงที่ — กำหนดวงเงินลงทุนประจำปี
//  รายการปีงบประมาณ ⇄ รายละเอียดวงเงิน (รวม + แยกตามประเภทสินทรัพย์)
//  ฟังก์ชัน: ตั้งวงเงิน · ตรวจสอบวงเงินก่อนบันทึก · แจ้งเตือนเกินวงเงิน
//           · แสดงใช้ไป/คงเหลือแบบ Real-time · ประวัติการแก้ไขวงเงิน
// ════════════════════════════════════════════════════════════════════

const ivlToday = () => new Date().toISOString().slice(0, 10);
const ivlNow = () => new Date().toISOString().slice(0, 16).replace('T', ' ');
const IVL_USER = 'จันทร์เพ็ญ มาลี';

// แถวหัวข้อติดด้านบนเมื่อเลื่อน (แบบหน้าอนุมัติจ่ายสินเชื่อ)
const ivlSticky = (el) => {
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

function ivlLoad() {
  const use = (l) => (window.ivLimitApplyUsage ? window.ivLimitApplyUsage(l) : l);
  try { const s = localStorage.getItem('invest_limits'); if (s) return use(JSON.parse(s).map(ivlNorm)); } catch (e) {}
  return use(window.IV_LIMIT_SEED.map(r => ({ ...r, breakdown: r.breakdown.map(b => ({ ...b })), history: r.history.map(h => ({ ...h })) })).map(ivlNorm));
}
// รองรับข้อมูลเก่าที่ยังไม่มีฟิลด์มติ คสอ.
const ivlNorm = (r) => ({ ...r, resolution: r.resolution || { meetingNo: '', meetingDate: '', agenda: '', detail: '' } });
function ivlSaveLS(list) { try { localStorage.setItem('invest_limits', JSON.stringify(list)); } catch (e) {} }

const ivlSum = (bd, key) => bd.reduce((a, b) => a + Number(b[key] || 0), 0);
const ivlStatusPill = (s) => {
  if (s === 'อนุมัติ') return <span className="pill ok">อนุมัติแล้ว</span>;
  if (s === 'ร่าง')    return <span className="pill warn">ร่าง</span>;
  if (s === 'ปิดปี')   return <span className="pill neutral">ปิดปี</span>;
  return <span className="pill info">{s}</span>;
};
// สีตามระดับการใช้วงเงิน
const ivlUtilColor = (pct) => pct >= 100 ? 'var(--danger)' : pct >= 80 ? 'var(--warning)' : 'var(--primary)';
const ivlUtilPill = (pct) => {
  if (pct >= 100) return <span className="pill bad">เต็ม/เกินวงเงิน</span>;
  if (pct >= 90)  return <span className="pill warn">ใกล้เต็ม</span>;
  if (pct >= 80)  return <span className="pill warn">เฝ้าระวัง</span>;
  return <span className="pill ok">ปกติ</span>;
};

// ─── แถบวัดการใช้วงเงิน ───────────────────────────────────────────────
function IvlBar({ pct }) {
  const w = Math.min(100, pct);
  return (
    <div style={{ height: 7, background: 'var(--bg-subtle)', borderRadius: 4, overflow: 'hidden', border: '1px solid var(--border)' }}>
      <div style={{ height: '100%', width: w + '%', background: ivlUtilColor(pct), transition: 'width .3s' }} />
    </div>
  );
}

// ════════════════════════════════════════════════════════════════════
//  ป๊อบอัพ: ตรวจสอบวงเงินก่อนบันทึกการลงทุน (Real-time)
// ════════════════════════════════════════════════════════════════════
function IvlCheckModal({ record, onClose }) {
  const [typeCode, setTypeCode] = useState(record.breakdown[0]?.typeCode || '');
  const [amount, setAmount] = useState('');
  const cat = record.breakdown.find(b => b.typeCode === typeCode);
  const amt = Number(amount || 0);

  const totalLimit = record.totalLimit;
  const totalUsed = ivlSum(record.breakdown, 'used');
  const totalRemain = totalLimit - totalUsed;
  const catRemain = cat ? (cat.limit - cat.used) : 0;

  const overCat = cat && amt > catRemain;
  const overTotal = amt > totalRemain;
  const ok = amt > 0 && !overCat && !overTotal;
  const closed = record.status === 'ปิดปี';

  return (
    <>
      <div className="modal-backdrop" onClick={onClose} />
      <div className="modal-card" role="dialog" aria-modal="true" style={{ width: 520 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <div className="gc-modal-ico"><Icon name="shield" /></div>
          <div style={{ minWidth: 0 }}>
            <h2>ตรวจสอบวงเงินก่อนบันทึกการลงทุน</h2>
            <div className="muted" style={{ fontSize: 11 }}>ปีงบประมาณ {record.year} · ตรวจสอบวงเงินคงเหลือแบบ Real-time</div>
          </div>
          <button className="close-btn" onClick={onClose} aria-label="ปิด"><Icon name="close" /></button>
        </div>
        <div className="modal-body">
          {closed && (
            <div className="dat-warn" style={{ marginTop: 0, marginBottom: 12 }}>
              <Icon name="info" size={14} /><span>ปีงบประมาณนี้<b>ปิดปีแล้ว</b> — ไม่สามารถบันทึกการลงทุนเพิ่มได้</span>
            </div>
          )}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <div>
              <label className="lt-modal-label">ประเภทสินทรัพย์</label>
              <select className="cfg-input" value={typeCode} onChange={(e) => setTypeCode(e.target.value)}>
                {record.breakdown.map(b => <option key={b.typeCode} value={b.typeCode}>{b.typeCode} · {b.name}</option>)}
              </select>
            </div>
            <div>
              <label className="lt-modal-label">จำนวนเงินที่จะลงทุน (บาท)</label>
              <input className="cfg-input mono" type="number" inputMode="decimal" value={amount} autoFocus
                     style={{ textAlign: 'right' }} placeholder="0.00" onChange={(e) => setAmount(e.target.value)} />
            </div>
          </div>

          <div className="ivl-check-grid">
            <div className="ivl-check-row">
              <span className="ivl-ck-k">วงเงินคงเหลือ — {cat ? cat.name : '—'}</span>
              <span className={"ivl-ck-v mono" + (overCat ? ' bad' : '')}>{fmt.money(catRemain, 2)}</span>
            </div>
            <div className="ivl-check-row">
              <span className="ivl-ck-k">วงเงินคงเหลือรวมทั้งปี</span>
              <span className={"ivl-ck-v mono" + (overTotal ? ' bad' : '')}>{fmt.money(totalRemain, 2)}</span>
            </div>
            <div className="ivl-check-row" style={{ borderTop: '1px solid var(--border)', paddingTop: 9 }}>
              <span className="ivl-ck-k">จำนวนที่ขอลงทุน</span>
              <span className="ivl-ck-v mono"><b>{fmt.money(amt, 2)}</b></span>
            </div>
          </div>

          {amt > 0 && (
            ok ? (
              <div className="ivl-result ok">
                <Icon name="check" size={16} />
                <div>
                  <b>ผ่าน — อยู่ในวงเงิน</b>
                  <div className="muted" style={{ fontSize: 11.5 }}>
                    หลังบันทึกจะเหลือวงเงินประเภทนี้ {fmt.money(catRemain - amt, 2)} บาท · คงเหลือรวม {fmt.money(totalRemain - amt, 2)} บาท
                  </div>
                </div>
              </div>
            ) : (
              <div className="ivl-result bad">
                <Icon name="info" size={16} />
                <div>
                  <b>คำเตือน: เกินวงเงิน (ส่งอนุมัติได้ ผู้อนุมัติต้องใส่เหตุผล)</b>
                  <div className="muted" style={{ fontSize: 11.5 }}>
                    {overCat && <>เกินวงเงินประเภท {cat.name} {fmt.money(amt - catRemain, 2)} บาท</>}
                    {overCat && overTotal && <br />}
                    {overTotal && <>เกินวงเงินคงเหลือรวมทั้งปี {fmt.money(amt - totalRemain, 2)} บาท</>}
                  </div>
                </div>
              </div>
            )
          )}

          <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
            <button className="btn primary" style={{ flex: 1, justifyContent: 'center' }} onClick={onClose}>ปิด</button>
          </div>
          <div className="muted" style={{ fontSize: 11, marginTop: 8 }}>หน้าต่างนี้ใช้ดูวงเงินคงเหลือเท่านั้น — ตรวจวงเงินแบบ 2 มิติ (ตามประเภท + ตามแหล่งเงิน) ทำได้ที่เมนูตรวจสอบวงเงินลงทุนและหน้าบันทึกการลงทุนใหม่</div>
        </div>
      </div>
    </>
  );
}

// ════════════════════════════════════════════════════════════════════
//  ป๊อบอัพ: เพิ่มปีงบประมาณ
// ════════════════════════════════════════════════════════════════════
function IvlAddYearModal({ list, onClose, onCreate }) {
  const nextYear = Math.max(...list.map(r => r.year)) + 1;
  const [year, setYear] = useState(String(nextYear));
  const [total, setTotal] = useState('');   // ไม่มีตัวเลขตั้งต้น — ให้เจ้าหน้าที่กรอกเอง
  const [error, setError] = useState('');
  const submit = (e) => {
    e.preventDefault();
    const y = Number(year);
    if (!y || y < 2560) return setError('กรุณาระบุปีงบประมาณ (พ.ศ.) ที่ถูกต้อง');
    if (list.some(r => r.year === y)) return setError('มีวงเงินลงทุนของปีนี้อยู่แล้ว');
    if (!(Number(total) > 0)) return setError('กรุณาระบุวงเงินลงทุนรวม (มากกว่า 0)');
    // ปีใหม่เริ่มว่าง — ไม่เลือกประเภทสินทรัพย์ให้เอง เจ้าหน้าที่เพิ่มแถวประเภทเองในหน้ารายละเอียด
    onCreate({
      id: 'IVL-' + y, year: y, totalLimit: Number(total),
      announceDate: '', docRef: '', approver: '', status: 'ร่าง',
      note: 'ร่างวงเงินลงทุนประจำปี ' + y,
      resolution: { meetingNo: '', meetingDate: '', agenda: '', detail: '' },
      breakdown: [],
      history: [{ ts: ivlNow(), user: IVL_USER, action: 'ตั้งวงเงิน', detail: `สร้างร่างวงเงินลงทุนประจำปี ${y} รวม ${fmt.money(Number(total), 2)} บาท` }],
    });
  };
  return (
    <>
      <div className="modal-backdrop" />
      <div className="modal-card" role="dialog" aria-modal="true" style={{ width: 460 }}>
        <div className="modal-head">
          <div className="gc-modal-ico"><Icon name="plus" /></div>
          <div style={{ minWidth: 0 }}>
            <h2>เพิ่มวงเงินลงทุนประจำปี</h2>
            <div className="muted" style={{ fontSize: 11 }}>สร้างร่างวงเงินสำหรับปีงบประมาณใหม่</div>
          </div>
          <button className="close-btn" onClick={onClose} aria-label="ปิด"><Icon name="close" /></button>
        </div>
        <form className="modal-body" onSubmit={submit}>
          <label className="lt-modal-label">ปีงบประมาณ (พ.ศ.) <span className="cfg-required">*</span></label>
          <input className="cfg-input mono" value={year} autoFocus onChange={(e) => { setYear(e.target.value); setError(''); }} />
          <div className="muted" style={{ fontSize: 11, marginTop: 4 }}>ช่วงวันที่ของปี: 1 ม.ค. {Number(year) || '—'} – 31 ธ.ค. {Number(year) || '—'}</div>
          <label className="lt-modal-label" style={{ marginTop: 12 }}>วงเงินลงทุนรวม <span className="cfg-required">*</span></label>
          <div className="lt-num-wrap">
            <input className="cfg-input mono" type="number" min="0" value={total} style={{ textAlign: 'right' }} placeholder="กรอกวงเงินตามมติ/ประกาศ"
                   onChange={(e) => { setTotal(e.target.value); setError(''); }} />
            <span className="lt-suffix">บาท</span>
          </div>
          {Number(total) > 0 && <div className="muted" style={{ fontSize: 11, marginTop: 4 }}>≈ {fmt.money(Number(total || 0) / 1000000, 2)} ล้านบาท</div>}
          {error && <div className="dep-error" style={{ marginTop: 10 }}><Icon name="info" size={13} /> {error}</div>}
          <div style={{ display: 'flex', gap: 8, marginTop: 18 }}>
            <button type="button" className="btn" style={{ flex: 1, justifyContent: 'center' }} onClick={onClose}>ยกเลิก</button>
            <button type="submit" className="btn primary" style={{ flex: 1, justifyContent: 'center' }}><Icon name="check" /> สร้างร่างวงเงิน</button>
          </div>
        </form>
      </div>
    </>
  );
}

// ════════════════════════════════════════════════════════════════════
//  รายละเอียดวงเงินลงทุนรายปี
// ════════════════════════════════════════════════════════════════════
// ช่องวันที่มาตรฐานของระบบ (วว/ดด/ปปปป พ.ศ. + ปฏิทิน) — ถ้ายังไม่โหลดใช้ช่องวันที่ปกติ
function IvlDate({ value, onChange }) {
  const T = window.ThaiDateField;
  if (T) return <T value={value} onChange={onChange} />;
  return <input className="cfg-input" type="date" value={value || ''} onChange={(e) => onChange(e.target.value)} />;
}
function IvlDetail({ record, onBack, onSave, onDelete, onToast, startEditing }) {
  const [editing, setEditing] = useState(!!startEditing && record.status !== 'ปิดปี');
  const [draft, setDraft] = useState(record);
  const [checking, setChecking] = useState(false);
  useEffect(() => { if (!editing) setDraft(record); }, [record, editing]);

  const cur = editing ? draft : record;
  const totalUsed = ivlSum(cur.breakdown, 'used');
  const allocated = ivlSum(cur.breakdown, 'limit');
  const totalRemain = cur.totalLimit - totalUsed;
  const totalPct = cur.totalLimit > 0 ? (totalUsed / cur.totalLimit) * 100 : 0;
  const overCats = record.breakdown.filter(b => b.used >= b.limit && b.limit > 0);

  const setField = (k, v) => setDraft(d => ({ ...d, [k]: v }));
  const setReso = (k, v) => setDraft(d => ({ ...d, resolution: { ...(d.resolution || {}), [k]: v } }));
  const setCat = (i, k, v) => setDraft(d => ({ ...d, breakdown: d.breakdown.map((b, idx) => idx === i ? { ...b, [k]: Number(v || 0) } : b) }));

  const [askSave, setAskSave] = useState(null);
  const [askLeave, setAskLeave] = useState(null);
  const [showHist, setShowHist] = useState(false);
  const dirty = editing && JSON.stringify(draft) !== JSON.stringify(record);
  const startEdit = () => { setDraft(record); setErr(''); setEditing(true); };
  const cancel = () => { setDraft(record); setErr(''); setEditing(false); };
  const askCancel = () => { if (dirty) setAskLeave('cancel'); else cancel(); };
  const askBack = () => { if (dirty) setAskLeave('back'); else onBack(); };
  const [err, setErr] = useState('');
  const [blockedRows, setBlockedRows] = useState(null);   // ลบแถวประเภทที่มีรายการลงทุนใช้อยู่ไม่ได้
  const [addType, setAddType] = useState('');
  const resoOf = (r) => r.resolution || {};
  const usedByType = (code) => window.ivPortRefsText(p => p.assetTypeCode === code && window.ivYearBE(p.investDate) === record.year);
  const removeRow = (i) => {
    const b = draft.breakdown[i], refs = usedByType(b.typeCode);
    if (refs.length) return setBlockedRows({ name: b.typeCode + ' · ' + b.name, items: refs });
    setDraft(d => ({ ...d, breakdown: d.breakdown.filter((_, idx) => idx !== i) }));
  };
  const addRow = () => {
    const t = window.ivAssetTypes().find(x => x.code === addType); if (!t) return;
    setDraft(d => ({ ...d, breakdown: [...d.breakdown, { typeCode: t.code, name: t.name, limit: 0, used: 0 }] })); setAddType('');
  };
  const requestSave = () => {
    // ── ตรวจก่อนบันทึก: ห้าม (บล็อก) / เตือน (แสดงในหน้าต่างยืนยัน) ──
    // ตรวจทุกช่องตอนกดบันทึก — ข้อความตามกติกา (DEC-870 ข้อ 6)
    if (!(Number(draft.totalLimit) > 0)) return setErr('กรุณาระบุวงเงินลงทุนรวม (มากกว่า 0)');
    if ((draft.breakdown || []).some(b => Number(b.limit) < 0)) return setErr('วงเงินแต่ละประเภทต้องไม่ติดลบ');
    const alloc = ivlSum(draft.breakdown, 'limit');
    if (alloc > Number(draft.totalLimit)) return setErr('ยอดจัดสรรรวม (' + fmt.money(alloc, 2) + ') เกินวงเงินลงทุนรวม (' + fmt.money(draft.totalLimit, 2) + ') — ปรับก่อนบันทึก');
    if (draft.status === 'อนุมัติ' && record.status !== 'อนุมัติ') {
      // รอบ 6 (FND-4857): ผู้อนุมัติ = ผู้ใช้ที่ล็อกอินและกดบันทึก (อ่านอย่างเดียว) · ต้องไม่ใช่ผู้บันทึกร่าง
      // DEC-870 ข้อ 6: อนุมัติต้องมีมติที่ประชุม (เลขที่ประชุมและวันที่ประชุม) · เอกสารประกาศไม่บังคับ
      if (!resoOf(draft).meetingNo || !resoOf(draft).meetingDate) return setErr('ตั้งสถานะ "อนุมัติ" ต้องบันทึกครั้งที่ประชุมและวันที่มีมติ');
      if (record.createdBy && record.createdBy === IVL_USER) return setErr('ผู้อนุมัติต้องไม่ใช่ผู้บันทึกร่าง (' + IVL_USER + ') — ให้ผู้ใช้อีกคนที่มีสิทธิ์อนุมัติเป็นผู้กดอนุมัติ');
    }
    if (record.status === 'ปิดปี' || (record.status === 'อนุมัติ' && draft.status === 'ร่าง')) return setErr('ย้อนสถานะ' + (record.status === 'ปิดปี' ? 'ปิดปี' : 'อนุมัติ') + 'กลับเป็นร่างไม่ได้');
    setErr('');
    const ch = ivDiff(record, draft, { totalLimit: 'วงเงินลงทุนรวม', status: 'สถานะ', announceDate: 'วันที่ประกาศ', docRef: 'เอกสารอ้างอิง', approver: 'ผู้อนุมัติ' },
      (k, v) => k === 'totalLimit' ? fmt.money(v || 0, 2) + ' บาท' : k === 'announceDate' ? (v ? fmt.date(v) : '—') : v);
    (draft.breakdown || []).forEach((b, i) => {
      const o = (record.breakdown || []).find(x => x.typeCode === b.typeCode);
      if (!o) ch.push({ field: 'เพิ่มแถววงเงิน ' + b.name, before: '—', after: fmt.money(b.limit || 0, 2) + ' บาท' });
      else if (Number(o.limit) !== Number(b.limit)) ch.push({ field: 'วงเงิน ' + (b.name || b.typeCode), before: fmt.money(o.limit || 0, 2), after: fmt.money(b.limit || 0, 2) + ' บาท' });
      if (Number(b.limit) < Number(b.used) && b.limit !== (o || {}).limit) ch.push({ field: 'คำเตือน: วงเงิน ' + b.name + ' ต่ำกว่ายอดที่ใช้ไปแล้ว', before: fmt.money(b.used, 2), after: fmt.money(b.limit || 0, 2) + ' บาท' });
    });
    (record.breakdown || []).forEach(o => { if (!(draft.breakdown || []).some(b => b.typeCode === o.typeCode)) ch.push({ field: 'ลบแถววงเงิน ' + o.name, before: fmt.money(o.limit || 0, 2), after: '—' }); });
    if (draft.status === 'ปิดปี' && record.status !== 'ปิดปี') ch.push({ field: 'คำเตือน: ปิดปีแล้วแก้ไขไม่ได้และเปิดคืนไม่ได้', before: record.status, after: 'ปิดปี' });
    // จัดสรรน้อยกว่าวงเงินรวมบันทึกได้ — แจ้งส่วนต่างที่ยังไม่ได้จัดสรรเพื่อทราบ (DEC-870 ข้อ 1)
    if (alloc < Number(draft.totalLimit)) ch.push({ field: 'แจ้งเพื่อทราบ: ยอดจัดสรรรวมน้อยกว่าวงเงินรวม — ส่วนต่างที่ยังไม่ได้จัดสรร', before: fmt.money(draft.totalLimit, 2), after: fmt.money(Number(draft.totalLimit) - alloc, 2) + ' บาท' });
    setSaveReason(''); setSaveReasonErr('');
    setAskSave(ch);
  };
  const [saveReason, setSaveReason] = useState('');
  const [saveReasonErr, setSaveReasonErr] = useState('');
  const [askDelete, setAskDelete] = useState(false);
  // แก้ไขหลังอนุมัติ (สถานะอนุมัติแล้วและยังคงอนุมัติ) ต้องระบุเหตุผลในหน้าต่างยืนยัน (DEC-870 ข้อ 6)
  const needReason = record.status === 'อนุมัติ' && draft.status === 'อนุมัติ';
  const save = () => {
    if (needReason && !saveReason.trim()) return setSaveReasonErr('กรุณาระบุเหตุผลที่แก้ไข');
    const ch = askSave || [];
    setAskSave(null);
    const detail = ch.length ? ch.filter(c => !/^(คำเตือน|แจ้งเพื่อทราบ)/.test(String(c.field))).map(c => c.field + ': ' + c.before + ' → ' + c.after).join(' · ') : 'ไม่มีการเปลี่ยนแปลงตัวเลข';
    const entry = { ts: ivlNow(), user: IVL_USER, action: draft.status !== record.status ? 'เปลี่ยนสถานะ' : 'แก้ไข',
      detail: `วงเงินประจำปี ${draft.year} — ${detail}` + (needReason ? ' · เหตุผล: ' + saveReason.trim() : '') };
    if (needReason && window.ivaLog) window.ivaLog({ action: 'EDIT', invId: '', summary: 'แก้ไขวงเงินลงทุนประจำปี ' + draft.year + ' หลังอนุมัติ', reason: saveReason.trim() });
    const becomingApproved = draft.status === 'อนุมัติ' && record.status !== 'อนุมัติ';
    onSave({ ...draft, ...(becomingApproved ? { approver: IVL_USER, approvedAt: ivlNow() } : {}), history: [entry, ...(draft.history || [])] });
    setEditing(false);
    ivSuccess('บันทึกข้อมูลเรียบร้อยแล้ว', 'บันทึกวงเงินลงทุนประจำปี ' + draft.year + ' เรียบร้อยแล้ว');
  };

  return (
    <div data-screen-label="หน้ารายละเอียดวงเงินลงทุนประจำปี">
      <div className="page-actions dep-open-sticky" ref={ivlSticky}>
        <button className="btn sm" onClick={askBack}><Icon name="chevLeft" /> กลับสู่รายการ</button>
        <span className="spacer" />
        {!editing ? (
          <>
            <button className="btn sm" data-keep-top="" onClick={() => setShowHist(true)}><Icon name="history" /> ประวัติ ({(record.history || []).length})</button>
            {record.status === 'ปิดปี'
              ? <>
                  <span className="muted" style={{ fontSize: 12 }}>ปิดปีแล้ว · ดูอย่างเดียว</span>
                  <button className="btn primary sm" data-keep-top="" aria-disabled="true" title="ปิดปีแล้ว แก้ไขไม่ได้" style={{ opacity: .45, cursor: 'not-allowed' }}
                          onClick={() => onToast && onToast('ปีงบประมาณนี้ปิดปีแล้ว แก้ไขไม่ได้')}><Icon name="edit" /> แก้ไขข้อมูล</button>
                </>
              : <>
                  {/* ลบได้เฉพาะวงเงินสถานะ "ร่าง" ที่ไม่เคยอนุมัติและไม่มีมติอ้างอิง (ไม่นับประวัติ "ตั้งวงเงิน") — อนุมัติแล้วลบไม่ได้ (DEC-870 ข้อ 6) */}
                  {record.status === 'ร่าง' && (() => { const r = record.resolution || {}; const hasReso = !!(r.meetingNo || r.meetingDate || r.agenda || r.detail);
                    return hasReso
                      ? <button className="btn sm" data-keep-top="" aria-disabled="true" title="มีมติอ้างอิงอยู่ ลบไม่ได้" style={{ opacity: .45, cursor: 'not-allowed' }} onClick={() => onToast && onToast('ลบไม่ได้ เพราะวงเงินนี้มีมติที่ประชุมอ้างอิงอยู่')}>ลบ</button>
                      : <button className="btn sm" data-keep-top="" onClick={() => setAskDelete(true)}>ลบ</button>; })()}
                  <button className="btn primary sm" data-keep-top="" onClick={startEdit}><Icon name="edit" /> แก้ไขข้อมูล</button>
                </>}
          </>
        ) : (
          <>
            <button className="btn sm" data-keep-top="" onClick={askCancel}>ยกเลิก</button>
            <button className="btn primary sm" data-keep-top="" onClick={requestSave}><Icon name="check" /> บันทึกข้อมูล</button>
          </>
        )}
      </div>

      <div className="search-card lt-head-card">
        <div className="lt-head-main">
          <div className="lt-head-ico"><Icon name="money" size={20} /></div>
          <div style={{ minWidth: 0, flex: 1 }}>
            <h1 className="lt-head-title">วงเงินลงทุนประจำปี <span className="mono">{record.year}</span></h1>
            <div className="lt-head-meta">
              <span className="mono">{'LIM' + record.year}</span><span className="dot" />
              <span>ประกาศ {record.announceDate ? fmt.date(record.announceDate) : '—'}</span><span className="dot" />
              <span>{record.docRef || 'ยังไม่มีเอกสารอ้างอิง'}</span>
              {(record.resolution || {}).meetingNo && <><span className="dot" /><span>มติ {(record.resolution || {}).meetingNo}</span></>}
            </div>
          </div>
          {ivlStatusPill(cur.status)}
        </div>
        <div className="lt-head-dates">
          <div className="lt-date"><span className="lt-date-k">วงเงินลงทุนรวม</span><span className="lt-date-v mono">{fmt.money(cur.totalLimit, 2)} บาท</span></div>
          <div className="lt-date"><span className="lt-date-k">ใช้ไป</span><span className="lt-date-v mono" style={{ color: ivlUtilColor(totalPct) }}>{fmt.money(totalUsed, 2)} บาท ({totalPct.toFixed(1)}%)</span></div>
          <div className="lt-date"><span className="lt-date-k">คงเหลือ</span><span className="lt-date-v mono">{fmt.money(totalRemain, 2)} บาท</span></div>
          <div className="lt-date" style={{ flex: 1 }}><span className="lt-date-k">ผู้อนุมัติ</span>
            <span className="lt-date-v" style={{ fontWeight: 400 }}>{cur.approver || <span className="muted">—</span>}</span></div>
        </div>
      </div>

      {/* แจ้งเตือนเกินวงเงิน / ใกล้เต็ม */}
      {overCats.length > 0 && (
        <div className="dat-warn">
          <Icon name="info" size={14} />
          <span>ใช้วงเงินเต็ม/เกินที่จัดสรร: <b>{overCats.map(c => c.name).join(', ')}</b></span>
        </div>
      )}

      {/* วงเงินแยกตามประเภทสินทรัพย์ */}
      <div className="search-card dat-section" style={{ marginTop: 12 }}>
        <div className="dat-section-head">
          <span className="dat-section-ico"><Icon name="shares" size={15} /></span>
          <div className="dat-section-title">วงเงินแยกตามประเภทสินทรัพย์</div>
          <span className="gc-count" style={{ marginLeft: 'auto' }}>{cur.breakdown.length} ประเภท</span>
        </div>
        <div style={{ padding: 14 }}>
        <div className="table-wrap"><div className="table-scroll">
          {/* cc-ledger-tbl = ไม่ใส่ตัวแบ่งหน้าอัตโนมัติ (ตารางสั้น) */}
          <table className="tbl cc-ledger-tbl" style={{ minWidth: 860 }}>
            <thead>
              <tr>
                <th style={{ width: 84 }}>รหัส</th>
                <th style={{ minWidth: 200 }}>ประเภทสินทรัพย์</th>
                <th className="right" style={{ width: 150 }}>วงเงินจัดสรร</th>
                <th className="right" style={{ width: 150 }}>ใช้ไป</th>
                <th className="right" style={{ width: 150 }}>คงเหลือ</th>
                <th style={{ width: 260 }}>การใช้วงเงิน</th>
                {editing && <th className="center" style={{ width: 60 }}>ลบ</th>}
              </tr>
            </thead>
            <tbody>
              {cur.breakdown.length === 0 && <tr><td colSpan={editing ? 7 : 6} className="empty-state" style={{ padding: 22 }}>— ยังไม่มีแถววงเงินตามประเภท {editing ? 'เลือกประเภทด้านล่างแล้วกด "เพิ่มแถว"' : 'กดแก้ไขข้อมูลเพื่อเพิ่มแถว'} —</td></tr>}
              {cur.breakdown.map((b, i) => {
                const remain = b.limit - b.used;
                const pct = b.limit > 0 ? (b.used / b.limit) * 100 : 0;
                return (
                  <tr key={b.typeCode}>
                    <td className="mono">{b.typeCode}</td>
                    <td>{b.name}</td>
                    <td className="right mono">
                      {editing
                        ? <input className="cfg-input mono" type="number" value={b.limit} style={{ textAlign: 'right', maxWidth: 130, marginLeft: 'auto' }}
                                 onChange={(e) => setCat(i, 'limit', e.target.value)} />
                        : <b>{fmt.money(b.limit, 2)}</b>}
                    </td>
                    <td className="right mono">{fmt.money(b.used, 2)}</td>
                    <td className="right mono" style={{ color: remain < 0 ? 'var(--danger)' : undefined }}>{fmt.money(remain, 2)}</td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <div style={{ flex: 1 }}><IvlBar pct={pct} /></div>
                        <span className="mono" style={{ fontSize: 11, minWidth: 36, textAlign: 'right', color: ivlUtilColor(pct) }}>{pct.toFixed(0)}%</span>
                        {ivlUtilPill(pct)}
                      </div>
                    </td>
                    {editing && <td className="center"><button type="button" className="btn ghost sm" aria-label={'ลบแถววงเงิน ' + b.name} onClick={() => removeRow(i)}><Icon name="close" size={12} /></button></td>}
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr>
                <td colSpan="2" className="right">รวมจัดสรร</td>
                <td className="right mono"><b>{fmt.money(allocated, 2)}</b></td>
                <td className="right mono"><b>{fmt.money(totalUsed, 2)}</b></td>
                <td className="right mono"><b>{fmt.money(allocated - totalUsed, 2)}</b></td>
                <td />
                {editing && <td />}
              </tr>
            </tfoot>
          </table>
        </div></div>
        {editing && (
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 10, flexWrap: 'wrap' }}>
            <select className="cfg-input" style={{ width: 280 }} aria-label="เลือกประเภทสินทรัพย์ที่จะเพิ่มแถววงเงิน" value={addType} onChange={(e) => setAddType(e.target.value)}>
              <option value="">— เลือกประเภทสินทรัพย์ที่จะเพิ่ม —</option>
              {window.ivAssetTypes().filter(t => t.enabled !== false && !cur.breakdown.some(b => b.typeCode === t.code)).map(t => <option key={t.code} value={t.code}>{t.code} · {t.name}</option>)}
            </select>
            <button type="button" className="btn sm" disabled={!addType} onClick={addRow}><Icon name="plus" size={13} /> เพิ่มแถว</button>
          </div>
        )}
        {err && <div className="dep-error" role="alert" style={{ marginTop: 10 }}><Icon name="info" size={13} /> {err}</div>}
        </div>
        {editing && allocated !== cur.totalLimit && (
          <div className="lt-list-foot muted" style={{ borderTop: '1px solid var(--divider)' }}>
            <Icon name="info" size={12} /> ยอดจัดสรรรวม ({fmt.money(allocated, 2)}) {allocated > cur.totalLimit ? 'เกินวงเงินลงทุนรวม (' + fmt.money(cur.totalLimit, 2) + ') — ส่วนต่าง ' + fmt.money(allocated - cur.totalLimit, 2) + ' บาท · บันทึกไม่ได้ ต้องปรับก่อน' : 'น้อยกว่าวงเงินลงทุนรวม (' + fmt.money(cur.totalLimit, 2) + ') — ส่วนต่างที่ยังไม่ได้จัดสรร ' + fmt.money(cur.totalLimit - allocated, 2) + ' บาท · แจ้งเพื่อทราบ บันทึกได้'}
          </div>
        )}
      </div>

      {/* ข้อมูลประกาศ + ผู้อนุมัติ */}
      <div style={{ marginTop: 12 }}>
        <div className="search-card dat-section">
          <div className="dat-section-head"><span className="dat-section-ico"><Icon name="receipt" size={15} /></span>
            <div className="dat-section-title">ข้อมูลประกาศ</div></div>
          <div className="dat-grid">
            <div className="dat-field"><label className="dat-label">วงเงินลงทุนรวมตามประกาศ</label>
              {editing ? <div className="lt-num-wrap" style={{ display: 'flex', alignItems: 'center', width: '100%', maxWidth: 'none' }}>
                  <input className="cfg-input mono" type="number" value={draft.totalLimit} style={{ textAlign: 'right', flex: 1, width: 'auto', maxWidth: 'none' }}
                         onChange={(e) => setField('totalLimit', Number(e.target.value || 0))} />
                  <span className="lt-suffix">บาท</span>
                </div>
                       : <div className="dat-read mono">{fmt.money(cur.totalLimit, 2)} บาท</div>}</div>
            <div className="dat-field"><label className="dat-label">วันที่ประกาศ</label>
              {editing ? <IvlDate value={draft.announceDate} onChange={(v) => setField('announceDate', v)} />
                       : <div className="dat-read">{cur.announceDate ? fmt.date(cur.announceDate) : '—'}</div>}</div>
            <div className="dat-field"><label className="dat-label">สถานะ</label>
              {editing ? <select className="cfg-input" value={draft.status} onChange={(e) => setField('status', e.target.value)}>
                  {['ร่าง', 'อนุมัติ', 'ปิดปี'].filter(s => record.status === 'ร่าง' || s !== 'ร่าง').map(s => <option key={s} value={s}>{s === 'อนุมัติ' ? 'อนุมัติแล้ว' : s}</option>)}
                </select> : <div className="dat-read">{ivlStatusPill(cur.status)}</div>}
              {editing && <div className="muted" style={{ fontSize: 11, marginTop: 3 }}>อนุมัติได้เมื่อมีมติที่ประชุม (ครั้งที่/วันที่) · เอกสารประกาศไม่บังคับ · ผู้อนุมัติคือผู้ใช้ที่กดบันทึก และต้องไม่ใช่ผู้บันทึกร่าง · ปิดปีแล้วเปิดคืนไม่ได้</div>}</div>
            <div className="dat-field"><label className="dat-label">ผู้อนุมัติ</label>
              {editing && draft.status === 'อนุมัติ' && record.status !== 'อนุมัติ'
                ? <div className="dat-read">{IVL_USER} <span className="muted" style={{ fontSize: 11 }}>(ผู้ใช้ที่เข้าสู่ระบบ · วันเวลาอนุมัติตามเวลาระบบ)</span></div>
                : <div className="dat-read">{cur.approver || '—'}</div>}</div>
            <div className="dat-field" style={{ gridColumn: 'span 2' }}><label className="dat-label">เอกสารอ้างอิง</label>
              {editing ? <input className="cfg-input" value={draft.docRef} placeholder="เช่น ประกาศ สอ.กสท. ที่ .../..." onChange={(e) => setField('docRef', e.target.value)} />
                       : <div className="dat-read">{cur.docRef || '—'}</div>}</div>
          </div>
        </div>
      </div>

      {/* มติคณะกรรมการดำเนินการ (มติ คสอ.) */}
      <div className="search-card dat-section" style={{ marginTop: 12 }}>
        <div className="dat-section-head">
          <span className="dat-section-ico"><Icon name="receipt" size={15} /></span>
          <div>
            <div className="dat-section-title">มติคณะกรรมการดำเนินการ (มติ คสอ.)</div>
            <div className="muted" style={{ fontSize: 11.5 }}>รายละเอียดมติที่อนุมัติวงเงินลงทุนประจำปี</div>
          </div>
        </div>
        <div className="dat-grid">
          <div className="dat-field"><label className="dat-label">ครั้งที่ประชุม</label>
            {editing ? <input className="cfg-input" value={(cur.resolution || {}).meetingNo || ''} placeholder="เช่น ครั้งที่ 9/2568" onChange={(e) => setReso('meetingNo', e.target.value)} />
                     : <div className="dat-read">{(cur.resolution || {}).meetingNo || '—'}</div>}</div>
          <div className="dat-field"><label className="dat-label">วันที่มีมติ</label>
            {editing ? <IvlDate value={(cur.resolution || {}).meetingDate || ''} onChange={(v) => setReso('meetingDate', v)} />
                     : <div className="dat-read">{(cur.resolution || {}).meetingDate ? fmt.date((cur.resolution || {}).meetingDate) : '—'}</div>}</div>
          <div className="dat-field"><label className="dat-label">วาระที่</label>
            {editing ? <input className="cfg-input" value={(cur.resolution || {}).agenda || ''} placeholder="เช่น วาระที่ 4.2" onChange={(e) => setReso('agenda', e.target.value)} />
                     : <div className="dat-read">{(cur.resolution || {}).agenda || '—'}</div>}</div>
          <div className="dat-field" style={{ gridColumn: 'span 2' }}><label className="dat-label">รายละเอียดมติ</label>
            {editing ? <textarea className="cfg-input" rows={2} style={{ resize: 'vertical', minHeight: 60 }} value={(cur.resolution || {}).detail || ''} placeholder="สรุปสาระสำคัญของมติ เช่น อนุมัติแผนและวงเงินลงทุนประจำปี ..." onChange={(e) => setReso('detail', e.target.value)} />
                     : <div className="dat-read" style={{ whiteSpace: 'pre-wrap' }}>{(cur.resolution || {}).detail || '—'}</div>}</div>
        </div>
      </div>

      {blockedRows && <window.IvBlockedOffModal name={blockedRows.name} items={blockedRows.items} onClose={() => setBlockedRows(null)} />}
      {checking && <IvlCheckModal record={record} onClose={() => setChecking(false)} />}
      {showHist && (
        <>
          <div className="modal-backdrop" onClick={() => setShowHist(false)} />
          <div className="modal-card" role="dialog" aria-modal="true" style={{ width: 620, maxHeight: '86vh', display: 'flex', flexDirection: 'column' }}>
            <div className="modal-head">
              <div className="gc-modal-ico"><Icon name="history" /></div>
              <div style={{ minWidth: 0 }}>
                <h2>ประวัติการแก้ไขวงเงิน</h2>
                <div className="muted" style={{ fontSize: 11 }}>วงเงินลงทุนประจำปี {record.year} · {(record.history || []).length} รายการ</div>
              </div>
              <button className="close-btn" onClick={() => setShowHist(false)} aria-label="ปิด"><Icon name="close" /></button>
            </div>
            <div className="modal-body" style={{ overflow: 'auto' }}>
          <div>
            {(cur.history || []).length === 0
              ? <div className="empty-state">— ยังไม่มีประวัติ —</div>
              : <div className="ivl-history">
                  {(cur.history || []).map((h, i) => (
                    <div key={i} className="ivl-hist-item">
                      <div className="ivl-hist-dot" />
                      <div className="ivl-hist-body">
                        <div className="ivl-hist-top">
                          <span className={"chip " + (h.action === 'ตั้งวงเงิน' ? 'primary' : h.action === 'ปิดปี' ? 'neutral' : 'info')}><span className="dot-c" />{h.action}</span>
                          <span className="mono muted" style={{ fontSize: 11 }}>{h.ts}</span>
                        </div>
                        <div style={{ fontSize: 12.5, marginTop: 3 }}>{h.detail}</div>
                        <div className="muted" style={{ fontSize: 11, marginTop: 2 }}>โดย {h.user}</div>
                      </div>
                    </div>
                  ))}
                </div>}
          </div>
            </div>
          </div>
        </>
      )}
      {askSave && !needReason && <IvSaveConfirm subtitle={'วงเงินลงทุนประจำปี ' + draft.year} changes={askSave} onOk={save} onClose={() => setAskSave(null)} />}
      {askSave && needReason && (
        <>
          <div className="modal-backdrop" onClick={() => setAskSave(null)} />
          <div className="modal-card" role="dialog" aria-modal="true" style={{ width: 560, maxHeight: '90vh', overflow: 'auto' }}>
            <div className="modal-head">
              <div className="gc-modal-ico"><Icon name="info" /></div>
              <div style={{ minWidth: 0 }}><h2>บันทึกการเปลี่ยนแปลง?</h2><div className="muted" style={{ fontSize: 11 }}>วงเงินลงทุนประจำปี {draft.year} · แก้ไขหลังอนุมัติแล้ว</div></div>
              <button className="close-btn" onClick={() => setAskSave(null)} aria-label="ปิด"><Icon name="close" /></button>
            </div>
            <div className="modal-body">
              <div className="table-wrap"><table className="tbl">
                <thead><tr><th>รายการ</th><th>ก่อนแก้</th><th>หลังแก้</th></tr></thead>
                <tbody>{askSave.map((c, i) => <tr key={i}><td>{c.field}</td><td>{String(c.before)}</td><td><b>{String(c.after)}</b></td></tr>)}</tbody>
              </table></div>
              <label className="lt-modal-label" style={{ marginTop: 12 }}>เหตุผลที่แก้ไข<span className="cfg-required"> *</span></label>
              <textarea className="cfg-input" rows={2} value={saveReason} onChange={(e) => { setSaveReason(e.target.value); setSaveReasonErr(''); }} />
              <div className="muted" style={{ fontSize: 11, marginTop: 3 }}>วงเงินนี้อนุมัติแล้ว การแก้ไขต้องมีเหตุผล ระบบเก็บประวัติ ใครแก้ เมื่อไร ค่าก่อนและหลัง พร้อมเหตุผล</div>
              {saveReasonErr && <div className="dep-error" style={{ marginTop: 8 }}><Icon name="info" size={13} /> {saveReasonErr}</div>}
              <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
                <button type="button" className="btn" style={{ flex: 1, justifyContent: 'center' }} onClick={() => setAskSave(null)}>กลับไปแก้ไข</button>
                <button type="button" className="btn primary" style={{ flex: 1, justifyContent: 'center' }} onClick={save}>ยืนยันบันทึก</button>
              </div>
            </div>
          </div>
        </>
      )}
      {askDelete && (
        <>
          <div className="modal-backdrop" onClick={() => setAskDelete(false)} />
          <div className="modal-card" role="dialog" aria-modal="true" style={{ width: 460 }}>
            <div className="modal-head">
              <div className="gc-modal-ico"><Icon name="info" /></div>
              <div style={{ minWidth: 0 }}><h2>ลบวงเงินลงทุนประจำปี {record.year}?</h2><div className="muted" style={{ fontSize: 11 }}>ร่างที่ยังไม่เคยอนุมัติและไม่มีมติอ้างอิง</div></div>
              <button className="close-btn" onClick={() => setAskDelete(false)} aria-label="ปิด"><Icon name="close" /></button>
            </div>
            <div className="modal-body">
              <div style={{ fontSize: 13, lineHeight: 1.6 }}>ลบแล้วจะไม่แสดงในรายการ และสร้างวงเงินของปี {record.year} ขึ้นใหม่ได้ · ประวัติการตั้งวงเงินที่ระบบจดไว้คงอยู่ ต้องการลบใช่หรือไม่</div>
              <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
                <button type="button" className="btn" style={{ flex: 1, justifyContent: 'center' }} onClick={() => setAskDelete(false)}>ยกเลิก</button>
                <button type="button" className="btn" style={{ flex: 1, justifyContent: 'center', background: 'var(--danger)', color: '#fff', borderColor: 'var(--danger)' }} onClick={() => { setAskDelete(false); onDelete && onDelete(record); }}>ยืนยันลบ</button>
              </div>
            </div>
          </div>
        </>
      )}
      {askLeave && <IvDiscardConfirm onKeep={() => setAskLeave(null)} onDiscard={() => { const w = askLeave; setAskLeave(null); cancel(); if (w === 'back') onBack(); }} />}
    </div>
  );
}

// ════════════════════════════════════════════════════════════════════
//  Main page — รายการปีงบประมาณ
// ════════════════════════════════════════════════════════════════════
function InvestLimitConfigPage({ onToast }) {
  const audit = React.useContext(window.AuditContext || React.createContext({ log: () => {} }));
  const [list, setList] = useState(ivlLoad);
  const [openId, setOpenId] = useState(null);
  const [adding, setAdding] = useState(false);
  const [startEditing, setStartEditing] = useState(false);
  const IVL_F0 = { q: '', status: '' };
  const [f, setF] = useState(IVL_F0);
  const [qf, setQf] = useState(IVL_F0);
  const persist = (next) => { setList(next); ivlSaveLS(next); };
  const openRec = list.find(r => r.id === openId);

  const handleSave = (draft) => {
    persist(list.map(r => r.id === draft.id ? draft : r));
    audit.log({ action: 'update', module: 'การเงินการลงทุน — ค่าคงที่วงเงินลงทุนประจำปี',
      target: `ปีงบประมาณ ${draft.year}`, summary: `แก้ไขวงเงินลงทุนประจำปี ${draft.year} (รวม ${fmt.money(draft.totalLimit, 2)} บาท)`,
      changes: [{ field: 'วงเงินลงทุนรวม', before: '—', after: fmt.money(draft.totalLimit, 2) }] });
    onToast && onToast(`บันทึกวงเงินลงทุนประจำปี ${draft.year} เรียบร้อยแล้ว`);
  };
  // ลบวงเงินร่างที่ไม่เคยอนุมัติและไม่มีมติ — เอาแถวออกจากข้อมูลต้นแบบ (ของจริงลบแบบเก็บประวัติ ประวัติ "ตั้งวงเงิน" คงอยู่) เพื่อให้สร้างปีนั้นใหม่ได้
  const handleDelete = (rec) => {
    persist(list.filter(r => r.id !== rec.id));
    audit.log({ action: 'delete', module: 'การเงินการลงทุน — ค่าคงที่วงเงินลงทุนประจำปี', target: `ปีงบประมาณ ${rec.year}`, summary: `ลบร่างวงเงินลงทุนประจำปี ${rec.year}` });
    setOpenId(null); setStartEditing(false);
    onToast && onToast(`ลบร่างวงเงินลงทุนประจำปี ${rec.year} แล้ว`);
  };
  const handleCreate = (rec) => {
    persist([rec, ...list].sort((a, b) => b.year - a.year));
    audit.log({ action: 'create', module: 'การเงินการลงทุน — ค่าคงที่วงเงินลงทุนประจำปี',
      target: `ปีงบประมาณ ${rec.year}`, summary: `สร้างร่างวงเงินลงทุนประจำปี ${rec.year}`,
      changes: [{ field: 'วงเงินลงทุนรวม', before: '—', after: fmt.money(rec.totalLimit, 2) }] });
    setAdding(false); onToast && onToast(`สร้างร่างวงเงินลงทุนประจำปี ${rec.year} เรียบร้อยแล้ว`);
    setOpenId(rec.id);
  };

  if (openRec) return <IvlDetail record={openRec} startEditing={startEditing} onBack={() => { setOpenId(null); setStartEditing(false); }} onSave={handleSave} onDelete={handleDelete} onToast={onToast} />;

  const curYear = Math.max(...list.map(r => r.year));
  const shown = list.filter(r => {
    if (qf.status && r.status !== qf.status) return false;
    if (qf.q.trim()) { const n = qf.q.toLowerCase(); return [r.year, r.docRef].some(v => String(v ?? '').toLowerCase().includes(n)); }
    return true;
  });

  return (
    <div className="cfg-srch-std" data-screen-label="หน้าค่าคงที่วงเงินลงทุนประจำปี">
      <div className="page-actions">
        <div>
          <h1 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>ค่าคงที่วงเงินลงทุนประจำปี</h1>
          <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>
            กำหนดวงเงินการลงทุนประจำปีตามประกาศ — แยกตามประเภทสินทรัพย์ พร้อมตรวจสอบวงเงินใช้ไป/คงเหลือแบบ Real-time
          </div>
        </div>
        <span className="spacer" />
        <button className="btn primary sm" onClick={() => setAdding(true)}><Icon name="plus" /> เพิ่มวงเงินประจำปี</button>
      </div>

      <div className="lt-active-banner">
        <div className="lt-ab-ico"><Icon name="money" /></div>
        <div>
          <div className="lt-ab-label">วงเงินลงทุนประจำปีปัจจุบัน · {curYear}</div>
          <div className="lt-ab-name">฿ {fmt.money(list.find(r => r.year === curYear)?.totalLimit || 0, 2)}
            <span className="muted" style={{ fontWeight: 400, fontSize: 12 }}> · ทั้งหมด {list.length} ปีงบประมาณ</span>
          </div>
        </div>
      </div>

      <div className="search-card">
        <IvCfgToolbar q={f.q} onQ={(v) => setF(s => ({ ...s, q: v }))} placeholder="ค้นหาปีงบประมาณ, เอกสารอ้างอิง..."
          onSearch={() => setQf(f)} onReset={() => { setF(IVL_F0); setQf(IVL_F0); }}
          count={shown.length} total={list.length} unit="ปี">
          <select className="filter-select" value={f.status} onChange={(e) => setF(s => ({ ...s, status: e.target.value }))}>
            <option value="">ทุกสถานะ</option>
            {['ร่าง', 'อนุมัติ', 'ปิดปี'].map(s => <option key={s} value={s}>{s === 'อนุมัติ' ? 'อนุมัติแล้ว' : s}</option>)}
          </select>
        </IvCfgToolbar>
        <div className="table-wrap">
          <div className="table-scroll">
<table className="tbl" style={{ minWidth: 980 }}>
            <thead>
              <tr>
                <th className="center" style={{ width: 90 }}>ปีงบประมาณ</th>
                <th className="right" style={{ width: 160 }}>วงเงินลงทุนรวม</th>
                <th className="right" style={{ width: 150 }}>ใช้ไป</th>
                <th className="right" style={{ width: 150 }}>คงเหลือ</th>
                <th style={{ minWidth: 180 }}>การใช้วงเงิน</th>
                <th className="center" style={{ width: 100 }}>สถานะ</th>
                <th style={{ minWidth: 180 }}>เอกสารอ้างอิง</th>
                <th className="center" style={{ width: 90 }}>จัดการ</th>
              </tr>
            </thead>
            <tbody>
              {shown.map(r => {
                const used = ivlSum(r.breakdown, 'used');
                const remain = r.totalLimit - used;
                const pct = r.totalLimit > 0 ? (used / r.totalLimit) * 100 : 0;
                return (
                  <tr key={r.id}>
                    <td className="center mono"><b>{r.year}</b></td>
                    <td className="right mono"><b>{fmt.money(r.totalLimit, 2)}</b></td>
                    <td className="right mono">{fmt.money(used, 2)}</td>
                    <td className="right mono">{fmt.money(remain, 2)}</td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <div style={{ flex: 1 }}><IvlBar pct={pct} /></div>
                        <span className="mono" style={{ fontSize: 11, minWidth: 42, textAlign: 'right', color: ivlUtilColor(pct) }}>{pct.toFixed(0)}%</span>
                      </div>
                    </td>
                    <td className="center">{ivlStatusPill(r.status)}</td>
                    <td><span className="muted" style={{ fontSize: 12 }}>{r.docRef || '—'}</span></td>
                    <td className="center" onClick={(e) => e.stopPropagation()}>
                      <IvRowViewBtn onClick={() => { setStartEditing(false); setOpenId(r.id); }} />
                    </td>
                  </tr>
                );
              })}
              {shown.length === 0 && <tr><td colSpan="8" className="empty-state" style={{ padding: 28 }}>— ไม่พบวงเงินตามเงื่อนไข —</td></tr>}
            </tbody>
          </table>
          </div>
        </div>
      </div>

      <div className="lt-list-foot muted">
        <Icon name="info" size={12} /> ระบบจะตรวจสอบวงเงินคงเหลือก่อนบันทึกการลงทุนทุกครั้ง และแจ้งเตือนอัตโนมัติเมื่อยอดลงทุนจะเกินเพดานที่ประกาศไว้
      </div>

      {adding && <IvlAddYearModal list={list} onClose={() => setAdding(false)} onCreate={handleCreate} />}
    </div>
  );
}

Object.assign(window, { InvestLimitConfigPage });
