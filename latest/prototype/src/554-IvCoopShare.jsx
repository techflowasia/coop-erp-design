// ════════════════════════════════════════════════════════════════════
//  ระบบงานการเงินการลงทุน › สหกรณ์อื่น › หุ้นสหกรณ์อื่น / ชุมนุมสหกรณ์
//  (ข้อ 15 ลำดับ 5 · REQ-813) — ประมาณการเงินปันผลได้หลายอัตรา ·
//  วันปิดปีบัญชีของแต่ละที่ · รายการเคลื่อนไหวหุ้น · ยอดคงเหลือรายที่และรวมทั้งหมด
//  (ยอดคงเหลือคำนวณจากรายการเคลื่อนไหว ไม่เก็บซ้ำ) · ข้อมูลตัวอย่างเป็นข้อมูลสมมติ
// ════════════════════════════════════════════════════════════════════
(function () {
const { useState, useEffect } = React;

const ICH_KEY = 'invest_coop_shares';
const ICH_MONTHS = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'];
const ICH_MDAYS = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const ICH_MOVE = { INITIAL: 'ลงทุนครั้งแรก', BUYMORE: 'ซื้อหุ้นเพิ่ม', SELLPARTIAL: 'ขายบางส่วน', SELL: 'ขายทั้งหมด' };
const ICH_SIGN = { INITIAL: 1, BUYMORE: 1, SELLPARTIAL: -1, SELL: -1 };
const ICH_BASIS = { YEARLY: 'รายปี', MONTHLY: 'รายเดือน' };
const ICH_PAGE = 10;
const ichSeed = () => [
  { id: 'SH-001', investmentNo: 'INV-2569-0301', coopCode: 'COOP-A', name: 'หุ้นสหกรณ์ออมทรัพย์ตัวอย่าง ก', closingMonth: 12, closingDay: 31, note: '', invStatus: 'active',
    rates: [{ basis: 'YEARLY', rate: 5, note: 'ประมาณการตามปีก่อน (ตัวอย่าง)' }, { basis: 'YEARLY', rate: 4, note: 'กรณีต่ำ (ตัวอย่าง)' }],
    moves: [{ id: 'M1', date: '2025-12-01', type: 'INITIAL', units: 10000, amount: 1000000 }, { id: 'M2', date: '2026-03-10', type: 'BUYMORE', units: 5000, amount: 500000 }] },
  { id: 'SH-002', investmentNo: 'INV-2569-0302', coopCode: 'COOP-E', name: 'หุ้นชุมนุมสหกรณ์ตัวอย่าง จ', closingMonth: 9, closingDay: 30, note: '', invStatus: 'active',
    rates: [{ basis: 'YEARLY', rate: 6, note: '' }],
    moves: [{ id: 'M3', date: '2026-01-15', type: 'INITIAL', units: 20000, amount: 2000000 }, { id: 'M4', date: '2026-05-20', type: 'SELLPARTIAL', units: 5000, amount: 500000 }] },
  { id: 'SH-003', investmentNo: 'INV-2569-0303', coopCode: 'COOP-D', name: 'หุ้นสหกรณ์การเกษตรตัวอย่าง ง', closingMonth: '', closingDay: '', note: 'ยังไม่ทราบวันปิดบัญชี', invStatus: 'draft', rates: [], moves: [] },
];
const ichBal = (h) => (h.moves || []).filter(m => !m.cancelled).reduce((a, m) => ({ units: a.units + ICH_SIGN[m.type] * window.iclNum(m.units), amount: a.amount + ICH_SIGN[m.type] * window.iclNum(m.amount) }), { units: 0, amount: 0 });
const ichYear = (r, amount) => r.basis === 'MONTHLY' ? window.iclR2(amount * window.iclNum(r.rate) / 100) : window.iclR2(amount * window.iclNum(r.rate) / 100);

function ichUid() { return 'M' + Date.now().toString(36) + Math.floor(Math.random() * 1000); }

// ─── หน้าต่างรายละเอียดหุ้น ───────────────────────────────────────────
function IchDetailModal({ rec, isNew, canEdit, onClose, onSave, onSell, onSend, onBuy, onCancelReq, onCancelInv }) {
  const [cancelInv, setCancelInv] = useState(false);
  const [h, setH] = useState(() => JSON.parse(JSON.stringify(rec)));
  const [err, setErr] = useState({});
  const [dirty, setDirty] = useState(false);
  const [mv, setMv] = useState({ date: '', type: 'BUYMORE', units: '', amount: '', sellPrice: '', reason: '' });
  const [mvErr, setMvErr] = useState('');
  const [cancelMv, setCancelMv] = useState(null);
  const [askLeave, setAskLeave] = useState(false);
  const set = (k, v) => { setH(s => ({ ...s, [k]: v })); setErr(e => ({ ...e, [k]: undefined })); setDirty(true); };
  const bal = ichBal(h);
  // รายการที่ยังเป็นร่าง/ไม่อนุมัติ แก้ไขตรงได้ · รายการอนุมัติแล้วต้องผ่านคำขอ→คิว "รออนุมัติ" (BR-INV-070 · รอบ 7 · FND-4900)
  const draftish = isNew || ['draft', 'rejected'].includes(h.invStatus);
  // รายการเคลื่อนไหวล่าสุดที่ยังมีผล (กลับรายการล่าสุดก่อน · VAL-929) — วันที่ใหม่สุด เท่ากันถือรายการที่บันทึกทีหลัง
  const lastMoveId = (() => { const ms = h.moves || []; let b = -1; ms.forEach((m, i) => { if (!m.cancelled && (b < 0 || m.date >= ms[b].date)) b = i; }); return b >= 0 ? ms[b].id : null; })();
  const E = ({ k }) => err[k] ? <div className="dep-error" style={{ marginTop: 4 }}><Icon name="info" size={12} /> {err[k]}</div> : null;

  const addMove = () => {
    const first = !(h.moves || []).some(m => !m.cancelled);
    const type = first ? 'INITIAL' : mv.type;
    if (!mv.date) return setMvErr('กรุณาระบุวันที่');
    if (!(window.iclNum(mv.units) > 0)) return setMvErr('จำนวนหุ้นต้องมากกว่า 0');
    if (!(window.iclNum(mv.amount) > 0)) return setMvErr('จำนวนเงินต้องมากกว่า 0');
    if (ICH_SIGN[type] < 0 && window.iclNum(mv.units) > bal.units) return setMvErr('ขายเกินจำนวนหุ้นคงเหลือ (' + bal.units.toLocaleString('en-US') + ' หุ้น)');
    if (type === 'SELL' && window.iclNum(mv.units) !== bal.units) return setMvErr('“ขายทั้งหมด” ต้องเท่ากับจำนวนหุ้นคงเหลือ — ถ้าขายบางส่วนให้เลือก “ขายบางส่วน”');
    if (ICH_SIGN[type] < 0) {
      // การขายหุ้น: ต้องมีเหตุผลและราคาขาย และผ่านการอนุมัติ — ยังไม่เปลี่ยนยอดหุ้นจนกว่าจะอนุมัติ (รอบ 6 · FND-4864)
      if (isNew || h.invStatus !== 'active') return setMvErr('ขายหุ้นได้เมื่อรายการอนุมัติและเป็นสถานะ “ถือครอง” แล้ว');
      if (!(window.iclNum(mv.sellPrice) > 0)) return setMvErr('กรุณาระบุราคาขายต่อหุ้น (มากกว่า 0)');
      if (!mv.reason.trim()) return setMvErr('กรุณาระบุเหตุผลการขาย');
      const ok = onSell(h, { id: ichUid(), date: mv.date, type, units: mv.units, amount: mv.amount, sellPrice: mv.sellPrice, reason: mv.reason.trim() });
      if (ok) { setMv({ date: '', type: 'BUYMORE', units: '', amount: '', sellPrice: '', reason: '' }); setMvErr(''); }
      return;
    }
    if (type === 'BUYMORE' && !draftish) {
      // ซื้อหุ้นเพิ่มของรายการที่อนุมัติแล้ว: ส่งคำขอเข้าคิวรออนุมัติ + ตรวจวงเงินแบบลงทุนใหม่ · ยอดหุ้นเปลี่ยนเมื่ออนุมัติแล้วเท่านั้น
      if (!['active', 'approved'].includes(h.invStatus)) return setMvErr('ซื้อหุ้นเพิ่มได้เมื่อรายการอนุมัติแล้ว (สถานะ “อนุมัติแล้ว” หรือ “ถือครอง”) เท่านั้น');
      const ok = onBuy(h, { id: ichUid(), date: mv.date, type, units: mv.units, amount: mv.amount });
      if (ok) { setMv({ date: '', type: 'BUYMORE', units: '', amount: '', sellPrice: '', reason: '' }); setMvErr(''); }
      return;
    }
    setH(s => ({ ...s, moves: (s.moves || []).concat([{ id: ichUid(), date: mv.date, type, units: mv.units, amount: mv.amount }]) }));
    setMv({ date: '', type: 'BUYMORE', units: '', amount: '', sellPrice: '', reason: '' }); setMvErr(''); setDirty(true);
  };
  const submit = () => {
    const e = {};
    if (!h.coopCode) e.coopCode = 'กรุณาเลือกสหกรณ์/ชุมนุมสหกรณ์';
    if (!String(h.name).trim()) e.name = 'กรุณาระบุชื่อรายการหุ้น';
    if ((h.closingMonth === '') !== (h.closingDay === '')) e.closing = 'ต้องระบุทั้งเดือนและวัน หรือเว้นว่างทั้งคู่';
    else if (h.closingMonth !== '' && window.iclNum(h.closingDay) > ICH_MDAYS[window.iclNum(h.closingMonth) - 1]) e.closing = 'เดือนนี้มีไม่เกิน ' + ICH_MDAYS[window.iclNum(h.closingMonth) - 1] + ' วัน';
    else if (h.closingDay !== '' && window.iclNum(h.closingDay) < 1) e.closing = 'วันที่ต้องตั้งแต่ 1';
    if ((h.rates || []).some(r => r.rate === '' || window.iclNum(r.rate) < 0)) e.rates = 'ทุกอัตราต้องระบุและไม่ติดลบ';
    setErr(e); if (Object.keys(e).length) return;
    onSave(h);
  };
  return (
    <>
      <div className="modal-backdrop" />
      <div className="modal-card gc-modal" role="dialog" aria-modal="true" style={{ width: 860, maxHeight: '92vh', display: 'flex', flexDirection: 'column' }}>
        <div className="modal-head">
          <div className="gc-modal-ico"><Icon name={isNew ? 'plus' : 'edit'} /></div>
          <div style={{ minWidth: 0 }}><h2>{isNew ? 'เพิ่มหุ้นสหกรณ์อื่น/ชุมนุมสหกรณ์' : 'หุ้นสหกรณ์อื่น/ชุมนุมสหกรณ์'}</h2><div className="muted" style={{ fontSize: 11 }}>{isNew ? 'บันทึกเป็นร่างก่อน' : h.investmentNo}</div></div>
          <button className="close-btn" onClick={() => (dirty ? setAskLeave(true) : onClose())} aria-label="ปิด"><Icon name="close" /></button>
        </div>
        <div className="modal-body" style={{ overflow: 'auto' }}>
          <div className="summary-row dmd-kpis" style={{ gridTemplateColumns: 'repeat(3, 1fr)', marginTop: 0 }}>
            <IvStat label="จำนวนหุ้นคงเหลือ" value={bal.units.toLocaleString('en-US') + ' หุ้น'} accent />
            <IvStat label="เงินลงทุนคงเหลือ" value={window.iclMoney(bal.amount) + ' บาท'} />
            <IvStat label="ประมาณการปันผล (อัตราแรก)" value={(h.rates || []).length ? window.iclMoney(ichYear(h.rates[0], bal.amount)) + ' บาท' : '—'} sub={(h.rates || []).length ? ICH_BASIS[h.rates[0].basis] + ' ' + h.rates[0].rate + '%' : 'ยังไม่ได้ตั้งอัตรา'} />
          </div>
          <div className="iv-form-grid c3" style={{ marginTop: 14 }}>
            <IvField label="สหกรณ์ / ชุมนุมสหกรณ์" required span={2}><select className="cfg-input" value={h.coopCode} disabled={!canEdit} onChange={(e) => set('coopCode', e.target.value)}><option value="">— เลือก —</option>{window.iclCoops().map(c => <option key={c.code} value={c.code}>{c.name}</option>)}</select><E k="coopCode" /></IvField>
            <IvField label="ชื่อรายการหุ้น" required><input className="cfg-input" value={h.name} disabled={!canEdit} onChange={(e) => set('name', e.target.value)} /><E k="name" /></IvField>
            <IvField label="แหล่งเงิน" hint="ต้องเลือกก่อนส่งอนุมัติ (บันทึกร่างเว้นว่างได้)"><select className="cfg-input" value={h.fundSource || ''} disabled={!canEdit || (!isNew && !['draft', 'rejected'].includes(h.invStatus))} onChange={(e) => set('fundSource', e.target.value)}><option value="">— เลือกแหล่งเงิน —</option>{(window.ivFundTags ? window.ivFundTags() : []).filter(x => x.enabled !== false).map(x => <option key={x.code || x.tag} value={x.code || x.tag}>{x.tag}</option>)}</select></IvField>
            <IvField label="วันปิดปีบัญชี — เดือน" hint="ใช้คำนวณวันรับปันผล"><select className="cfg-input" value={h.closingMonth} disabled={!canEdit} onChange={(e) => set('closingMonth', e.target.value === '' ? '' : Number(e.target.value))}><option value="">— ไม่ระบุ —</option>{ICH_MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}</select></IvField>
            <IvField label="วันปิดปีบัญชี — วันที่"><input className="cfg-input mono" type="number" min="1" max="31" disabled={!canEdit} value={h.closingDay} onChange={(e) => set('closingDay', e.target.value === '' ? '' : Number(e.target.value))} /><E k="closing" /></IvField>
            <IvField label="หมายเหตุ"><input className="cfg-input" value={h.note} disabled={!canEdit} onChange={(e) => set('note', e.target.value)} /></IvField>
          </div>

          <IvSection title="อัตราผลตอบแทน/เงินปันผลที่คาดหวัง (ตั้งได้หลายอัตรา)" count={(h.rates || []).length}
            right={canEdit ? <button type="button" className="btn sm" onClick={() => set('rates', (h.rates || []).concat([{ basis: 'YEARLY', rate: '', note: '' }]))}><Icon name="plus" size={13} /> เพิ่มอัตรา</button> : null}>
            <div className="table-wrap"><table className="tbl">
              <thead><tr><th style={{ width: 130 }}>แบบ</th><th style={{ width: 170 }}>อัตรา</th><th>หมายเหตุ</th><th className="right" style={{ width: 200 }}>ประมาณการ (จากเงินลงทุนคงเหลือ)</th><th style={{ width: 70 }} /></tr></thead>
              <tbody>
                {(h.rates || []).length === 0 && <tr><td colSpan="5" className="empty-state" style={{ padding: 18 }}>— ยังไม่ได้ตั้งอัตรา —</td></tr>}
                {(h.rates || []).map((r, i) => {
                  const up = (p) => set('rates', h.rates.map((x, j) => j === i ? { ...x, ...p } : x));
                  return (
                    <tr key={i}>
                      <td><select className="cfg-input" value={r.basis} disabled={!canEdit} onChange={(e) => up({ basis: e.target.value })}>{Object.entries(ICH_BASIS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></td>
                      <td><div className="lt-num-wrap"><input className="cfg-input mono" type="number" min="0" step="0.01" disabled={!canEdit} style={{ textAlign: 'right' }} value={r.rate} onChange={(e) => up({ rate: e.target.value })} /><span className="lt-suffix">%</span></div></td>
                      <td><input className="cfg-input" value={r.note} disabled={!canEdit} onChange={(e) => up({ note: e.target.value })} /></td>
                      <td className="right mono">{r.rate === '' ? '—' : window.iclMoney(ichYear(r, bal.amount)) + (r.basis === 'MONTHLY' ? ' /เดือน' : ' /ปี')}</td>
                      <td className="center">{canEdit && <button type="button" className="btn sm" onClick={() => set('rates', h.rates.filter((_, j) => j !== i))}>ลบ</button>}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table></div>
            <E k="rates" />
          </IvSection>

          <IvSection title="รายการเคลื่อนไหวหุ้น" count={(h.moves || []).length}>
            <div className="table-wrap"><table className="tbl">
              <thead><tr><th className="center">วันที่</th><th>รายการ</th><th className="right">จำนวนหุ้น</th><th className="right">จำนวนเงิน (บาท)</th><th className="center">สถานะ</th><th style={{ width: 90 }} /></tr></thead>
              <tbody>
                {(h.moves || []).length === 0 && <tr><td colSpan="6" className="empty-state" style={{ padding: 18 }}>— ยังไม่มีรายการเคลื่อนไหว —</td></tr>}
                {(h.moves || []).slice().sort((a, b) => (a.date < b.date ? -1 : 1)).map(m => (
                  <tr key={m.id} className={m.cancelled ? 'dat-off' : undefined}>
                    <td className="center mono">{window.fmt.date(m.date)}</td><td>{ICH_MOVE[m.type]}</td>
                    <td className="right mono">{ICH_SIGN[m.type] < 0 ? '−' : ''}{window.iclNum(m.units).toLocaleString('en-US')}</td><td className="right mono">{ICH_SIGN[m.type] < 0 ? '−' : ''}{window.iclMoney(m.amount)}</td>
                    <td className="center">{m.cancelled ? <><span className="pill bad">ยกเลิก</span><div className="muted" style={{ fontSize: 10 }}>{m.reason}</div></> : <span className="pill ok">มีผล</span>}</td>
                    <td className="center">{!m.cancelled && canEdit && !isNew && (
                      m.cancelPending ? <span className="pill warn">รออนุมัติยกเลิก</span>
                        : draftish ? <button type="button" className="btn sm" style={{ color: 'var(--danger)' }} onClick={() => setCancelMv(m)}>ยกเลิก</button>
                        : h.invStatus === 'pending' ? <span className="muted" style={{ fontSize: 10.5 }}>รออนุมัติ</span>
                        : m.type === 'INITIAL' ? <span className="muted" style={{ fontSize: 10.5 }}>กลับรายการทางนี้ไม่ได้ — ใช้ปุ่ม “ขอยกเลิกรายการลงทุน” ด้านล่าง</span>
                        : m.id === lastMoveId ? <button type="button" className="btn sm" style={{ color: 'var(--danger)' }} onClick={() => setCancelMv(m)}>ขอยกเลิก</button>
                        : <span className="muted" style={{ fontSize: 10.5 }}>ต้องกลับรายการที่ใหม่กว่าก่อน</span>)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot><tr><td colSpan="2" className="right"><b>ยอดคงเหลือ</b></td><td className="right mono"><b>{bal.units.toLocaleString('en-US')}</b></td><td className="right mono"><b>{window.iclMoney(bal.amount)}</b></td><td colSpan="2" /></tr></tfoot>
            </table></div>
            {canEdit && (
              <div style={{ display: 'grid', gridTemplateColumns: '170px 170px 1fr 1fr auto', gap: 8, marginTop: 10, alignItems: 'start' }}>
                <ThaiDateField value={mv.date} onChange={(v) => { setMv(s => ({ ...s, date: v })); setMvErr(''); }} />
                {(h.moves || []).some(m => !m.cancelled)
                  ? <select className="cfg-input" value={mv.type} onChange={(e) => setMv(s => ({ ...s, type: e.target.value }))}>{['BUYMORE', 'SELLPARTIAL', 'SELL'].map(k => <option key={k} value={k}>{ICH_MOVE[k]}</option>)}</select>
                  : <div className="cfg-input" style={{ display: 'flex', alignItems: 'center' }}>{ICH_MOVE.INITIAL}</div>}
                <input className="cfg-input mono" type="number" min="0" placeholder="จำนวนหุ้น" style={{ textAlign: 'right' }} value={mv.units} onChange={(e) => { setMv(s => ({ ...s, units: e.target.value })); setMvErr(''); }} />
                <input className="cfg-input mono" type="number" min="0" placeholder="จำนวนเงิน (บาท)" style={{ textAlign: 'right' }} value={mv.amount} onChange={(e) => { setMv(s => ({ ...s, amount: e.target.value })); setMvErr(''); }} />
                <button type="button" className="btn sm primary" onClick={addMove}><Icon name="plus" size={13} /> {(h.moves || []).some(m => !m.cancelled) && ['SELLPARTIAL', 'SELL'].includes(mv.type) ? 'ส่งคำขอขาย' : (!draftish && mv.type === 'BUYMORE' && (h.moves || []).some(m => !m.cancelled)) ? 'ส่งคำขอซื้อเพิ่ม' : 'เพิ่มรายการ'}</button>
              </div>
            )}
            {canEdit && (h.moves || []).some(m => !m.cancelled) && ['SELLPARTIAL', 'SELL'].includes(mv.type) && (
              <div style={{ display: 'grid', gridTemplateColumns: '220px 1fr', gap: 8, marginTop: 8 }}>
                <input className="cfg-input mono" type="number" min="0" step="any" placeholder="ราคาขายต่อหุ้น (บาท)" style={{ textAlign: 'right' }} value={mv.sellPrice} onChange={(e) => { setMv(s => ({ ...s, sellPrice: e.target.value })); setMvErr(''); }} />
                <input className="cfg-input" placeholder="เหตุผลการขาย (บังคับ)" value={mv.reason} onChange={(e) => { setMv(s => ({ ...s, reason: e.target.value })); setMvErr(''); }} />
              </div>
            )}
            {canEdit && (h.moves || []).some(m => !m.cancelled) && ['SELLPARTIAL', 'SELL'].includes(mv.type) && <div className="muted" style={{ fontSize: 11, marginTop: 4 }}>การขายหุ้นต้องผ่านการอนุมัติ — ส่งคำขอแล้วยอดหุ้นยังไม่เปลี่ยนจนกว่าผู้อนุมัติ (ผู้ใช้อีกคน) จะอนุมัติที่หน้า “รออนุมัติ”</div>}
            {canEdit && !draftish && (h.moves || []).some(m => !m.cancelled) && mv.type === 'BUYMORE' && <div className="muted" style={{ fontSize: 11, marginTop: 4 }}>ซื้อหุ้นเพิ่มของรายการที่อนุมัติแล้วต้องผ่านการอนุมัติและตรวจวงเงินเหมือนลงทุนใหม่ — ส่งคำขอแล้วยอดหุ้นยังไม่เปลี่ยนจนกว่าผู้อนุมัติ (ผู้ใช้อีกคน) จะอนุมัติที่หน้า “รออนุมัติ”</div>}
            {mvErr && <div className="dep-error" style={{ marginTop: 6 }}><Icon name="info" size={12} /> {mvErr}</div>}
            <div className="muted" style={{ fontSize: 11, marginTop: 6 }}>รายการเคลื่อนไหวเพิ่มได้อย่างเดียว ลบไม่ได้ — ผิดพลาดให้ “ยกเลิก” พร้อมเหตุผล (ยอดคงเหลือคำนวณใหม่ให้อัตโนมัติ) · รายการที่ยังเป็นร่างยกเลิกได้ทันที · รายการที่อนุมัติแล้วต้องส่งคำขอกลับรายการเข้าคิว “รออนุมัติ” และกลับได้ทีละรายการ โดยกลับรายการล่าสุดก่อน</div>
          </IvSection>

          <div style={{ display: 'flex', gap: 8, marginTop: 14, justifyContent: 'flex-end' }}>
            <button className="btn" onClick={() => (dirty ? setAskLeave(true) : onClose())}>ปิด</button>
            {canEdit && !isNew && h.cnclPending && <span className="pill warn" style={{ alignSelf: 'center' }}>รออนุมัติยกเลิกรายการลงทุน</span>}
            {canEdit && !isNew && !h.cnclPending && ['active', 'approved'].includes(h.invStatus) && <button type="button" className="btn" style={{ color: 'var(--danger)' }} onClick={() => {
              // ยกเลิกได้เมื่อไม่มีรายการเคลื่อนไหวอื่นหลังลงทุนครั้งแรก (ซื้อเพิ่ม/ขาย) และไม่มีคำขออื่นค้าง — ไม่เช่นนั้นต้องกลับรายการเหล่านั้นก่อน (กลับรายการล่าสุดก่อน)
              const others = (h.moves || []).filter(m => !m.cancelled && m.type !== 'INITIAL');
              if (others.length) return setMvErr('ยกเลิกรายการลงทุนไม่ได้ — มีรายการเคลื่อนไหวอื่นหลังการลงทุนครั้งแรก (' + others.map(m => ICH_MOVE[m.type]).join(', ') + ') ต้องกลับรายการเหล่านั้นก่อน (กลับรายการล่าสุดก่อน)');
              if (h.moves.some(m => m.cancelPending)) return setMvErr('มีคำขอกลับรายการรออนุมัติอยู่ — รอผลอนุมัติก่อน');
              setMvErr(''); setCancelInv(true);
            }}>ขอยกเลิกรายการลงทุน</button>}
            {canEdit && !isNew && ['draft', 'rejected'].includes(h.invStatus) && <button className="btn" onClick={() => {
              if (!h.fundSource) return setErr(e => ({ ...e, fundSource: 'กรุณาเลือกแหล่งเงินก่อนส่งอนุมัติ' })) || setMvErr('กรุณาเลือกแหล่งเงินก่อนส่งอนุมัติ');
              if (!(h.moves || []).some(m => !m.cancelled)) return setMvErr('ต้องมีรายการลงทุนครั้งแรกก่อนส่งอนุมัติ');
              onSend(h, bal);
            }}>ส่งอนุมัติ</button>}
            {canEdit && <button className="btn primary" onClick={submit}><Icon name="check" size={14} /> {isNew ? 'บันทึกร่าง' : 'บันทึก'}</button>}
          </div>
        </div>
      </div>
      {cancelMv && <window.IclReasonModal title={draftish ? 'ยกเลิกรายการเคลื่อนไหว' : 'ขอยกเลิกรายการเคลื่อนไหว (กลับรายการ)'} sub={ICH_MOVE[cancelMv.type] + ' ' + window.fmt.date(cancelMv.date)} danger okLabel={draftish ? 'ยืนยันยกเลิกรายการ' : 'ส่งคำขอกลับรายการ'}
        desc={draftish ? 'ยอดคงเหลือจะคำนวณใหม่โดยไม่นับรายการนี้'
          : 'รายการนี้อนุมัติแล้ว การยกเลิกต้องผ่านการอนุมัติ — ยอดคงเหลือยังไม่เปลี่ยนจนกว่าผู้อนุมัติ (ผู้ใช้อีกคน) จะอนุมัติที่หน้า “รออนุมัติ”' + ' · การกลับรายการใช้กับรายการซื้อเพิ่ม/ขายเท่านั้น (รายการลงทุนครั้งแรกให้ใช้ปุ่ม “ขอยกเลิกรายการลงทุน” ด้านล่างของหน้านี้)'}
        onClose={() => setCancelMv(null)}
        onOk={({ reason }) => {
          const m0 = cancelMv; const id = m0.id;
          if (draftish) { setH(s => ({ ...s, moves: s.moves.map(m => m.id === id ? { ...m, cancelled: true, reason } : m) })); setDirty(true); setCancelMv(null); return; }
          if (onCancelReq(h, m0, reason)) setH(s => ({ ...s, moves: s.moves.map(m => m.id === id ? { ...m, cancelPending: true } : m) }));
          setCancelMv(null);
        }} />}
      {cancelInv && <window.IclReasonModal title="ขอยกเลิกรายการลงทุน" sub={h.investmentNo + ' · ' + h.name} danger okLabel="ส่งคำขอยกเลิก"
        desc="รายการนี้อนุมัติแล้ว การยกเลิกต้องผ่านการอนุมัติ — รายการยังเป็นเดิมจนกว่าผู้อนุมัติ (ผู้ใช้อีกคน) จะอนุมัติที่หน้า “รออนุมัติ” · เมื่ออนุมัติ รายการหุ้นจะเป็น “ยกเลิก”"
        onClose={() => setCancelInv(false)}
        onOk={({ reason }) => { setCancelInv(false); onCancelInv(h, bal, reason); }} />}
      {askLeave && window.IvDiscardConfirm && <window.IvDiscardConfirm onKeep={() => setAskLeave(false)} onDiscard={onClose} />}
    </>
  );
}

function CoopSharePage({ onToast, canEdit = true, denied = false }) {
  const [d, setD] = useState({ state: 'loading', list: [], msg: '' });
  const F0 = { q: '', coop: '' };
  const [f, setF] = useState(F0); const [qf, setQf] = useState(F0);
  const [sel, setSel] = useState(null); const [page, setPage] = useState(1);
  const load = () => {
    setD(x => ({ ...x, state: 'loading' }));
    setTimeout(() => { try { setD({ state: 'ok', list: window.iclRead(ICH_KEY, ichSeed), msg: '' }); } catch (e) { setD(x => ({ ...x, state: 'error', msg: e.message })); } }, 250);
  };
  useEffect(load, []);
  const persist = (list) => { setD(x => ({ ...x, list })); window.iclWrite(ICH_KEY, list); };

  if (denied) return <div className="cfg-srch-std"><window.IclStateBox kind="denied" /></div>;
  if (d.state === 'loading') return <div className="cfg-srch-std"><window.IclStateBox kind="loading" /></div>;
  if (d.state === 'error') return <div className="cfg-srch-std"><window.IclStateBox kind="error" text={d.msg} onRetry={() => { try { localStorage.removeItem(ICH_KEY); } catch (e) {} load(); }} /></div>;

  const withBal = d.list.map(h => ({ h, b: ichBal(h) }));
  const holding = withBal.filter(({ h }) => h.invStatus === 'active');   // ยอดรวมนับเฉพาะรายการ "ถือครอง" (รอบ 6 · FND-4894)
  const shown = withBal.filter(({ h }) => {
    if (qf.coop && h.coopCode !== qf.coop) return false;
    if (!qf.q.trim()) return true;
    const n = qf.q.toLowerCase();
    return [h.investmentNo, h.name, window.iclCoopName(h.coopCode)].some(v => String(v ?? '').toLowerCase().includes(n));
  });
  const pages = Math.max(1, Math.ceil(shown.length / ICH_PAGE)); const pg = Math.min(page, pages);
  const rowsView = shown.slice((pg - 1) * ICH_PAGE, pg * ICH_PAGE);
  const byCoop = Object.values(holding.reduce((m, { h, b }) => { const a = m[h.coopCode] || (m[h.coopCode] = { coopCode: h.coopCode, units: 0, amount: 0 }); a.units += b.units; a.amount += b.amount; return m; }, {}));
  const tot = holding.reduce((a, x) => ({ units: a.units + x.b.units, amount: a.amount + x.b.amount }), { units: 0, amount: 0 });

  const save = (h) => {
    if (sel.isNew) { const no = 'INV-2569-' + window.iclPad(d.list.reduce((m, r) => Math.max(m, Number(r.investmentNo.split('-').pop()) || 0), 300) + 1, 4); persist([{ ...h, id: 'SH-' + window.iclPad(d.list.length + 1, 3), investmentNo: no, invStatus: 'draft' }].concat(d.list)); onToast && onToast('บันทึกร่างหุ้นเลขที่ ' + no + ' แล้ว — เปิดรายการแล้วกด “ส่งอนุมัติ” เมื่อพร้อม'); }
    else { persist(d.list.map(r => r.id === h.id ? { ...r, ...h, invStatus: r.invStatus } : r)); onToast && onToast('บันทึกหุ้นเรียบร้อยแล้ว'); }
    setSel(null);
  };
  // ส่งรายการลงทุนหุ้นเข้าคิวรออนุมัติ (ต้องมีวงเงินปีที่อนุมัติแล้ว) — รอบ 6 · FND-4866
  const send = (h, b) => {
    const first = (h.moves || []).filter(m => !m.cancelled).sort((a, c) => (a.date < c.date ? -1 : 1))[0];
    const x = window.iclRequestApproval({ src: 'COOPSHARE', invId: h.investmentNo, title: 'ลงทุน — หุ้นสหกรณ์อื่น ' + h.name, amount: b.amount, fundKey: h.fundSource, investDate: first ? first.date : window.ivToday(), assetTypeCode: window.iclAssetTypeCode('SHARE') });
    if (!x.ok) { onToast && onToast(x.msg); return; }
    persist(d.list.map(r => r.id === h.id ? { ...r, ...h, invStatus: 'pending', submittedBy: window.IV_USER, submittedAt: window.ivToday(), rejectReason: '' } : r));
    onToast && onToast('ส่งอนุมัติรายการ ' + h.investmentNo + ' แล้ว — ดูได้ที่เมนู “รออนุมัติ”'); setSel(null);
  };
  // ขายหุ้น (บางส่วน/ทั้งหมด) → ส่งคำขอเข้าคิวรออนุมัติ · ยอดหุ้นเปลี่ยนเมื่ออนุมัติแล้วเท่านั้น
  //  รายการหนึ่งมีคำขอ (ขาย/ซื้อเพิ่ม/กลับรายการ) รออนุมัติได้ครั้งละ 1 เรื่อง เพื่อให้ลำดับ "ล่าสุดก่อน" ชัดเจน
  const shPending = (h) => (window.ivaLoadApv ? window.ivaLoadApv() : []).find(a => a.result === 'PENDING' && a.invId === h.investmentNo && (a.payload || {}).src === 'COOPSHARE');
  const buy = (h, move) => {
    const pd = shPending(h); if (pd) { onToast && onToast('รายการนี้มีคำขอรออนุมัติอยู่แล้ว (' + pd.id + ') — รอผลอนุมัติก่อน'); return false; }
    const x = window.iclRequestApproval({ type: 'MOVEMENT', src: 'COOPSHARE', kind: 'BUYMORE', invId: h.investmentNo, title: 'ซื้อหุ้นเพิ่ม ' + h.name + ' ' + window.iclNum(move.units).toLocaleString('en-US') + ' หุ้น',
      amount: window.iclNum(move.amount), fundKey: h.fundSource, investDate: move.date, assetTypeCode: window.iclAssetTypeCode('SHARE'), noSelf: true,
      payload: { full: false, units: window.iclNum(move.units), move } });
    if (!x.ok) { onToast && onToast(x.msg); return false; }
    onToast && onToast('ส่งคำขอซื้อหุ้นเพิ่มไปรออนุมัติแล้ว — ยอดหุ้นยังไม่เปลี่ยนจนกว่าจะอนุมัติ');
    return true;
  };
  // ยกเลิกรายการเคลื่อนไหวที่อนุมัติแล้ว = ส่งคำขอกลับรายการเข้าคิว (ไม่ย้อนทันที)
  const cancelReq = (h, move, reason) => {
    if (move.type === 'INITIAL') { onToast && onToast('รายการลงทุนครั้งแรกกลับรายการทางนี้ไม่ได้ — ให้ใช้ปุ่ม “ขอยกเลิกรายการลงทุน” แทน'); return false; }
    const pd = shPending(h); if (pd) { onToast && onToast('รายการนี้มีคำขอรออนุมัติอยู่แล้ว (' + pd.id + ') — รอผลอนุมัติก่อน'); return false; }
    const r = window.ivaSubmitApv({ type: 'REVERSAL', invId: h.investmentNo, title: 'กลับรายการ' + ICH_MOVE[move.type] + ' ' + h.name + ' ' + window.iclNum(move.units).toLocaleString('en-US') + ' หุ้น', amount: window.iclNum(move.amount), reason,
      payload: { src: 'COOPSHARE', kind: 'SHAREMOVE', moveId: move.id } });
    if (!r.ok) { onToast && onToast('มีคำขอกลับรายการเรื่องนี้รออนุมัติอยู่แล้ว'); return false; }
    if (window.ivaLog) window.ivaLog({ action: 'SUBMIT', invId: h.investmentNo, summary: 'ส่งคำขอ' + r.row.title + ' เพื่ออนุมัติ', reason });
    persist(d.list.map(x => x.id === h.id ? { ...x, moves: (x.moves || []).map(m => m.id === move.id ? { ...m, cancelPending: true } : m) } : x));
    onToast && onToast('ส่งคำขอกลับรายการไปรออนุมัติแล้ว — ยอดหุ้นยังไม่เปลี่ยนจนกว่าจะอนุมัติ');
    return true;
  };
  // ขอยกเลิกรายการลงทุน (BR-INV-067 · แบบเดียวกับหน้า 450/453): รายการอนุมัติแล้ว ⇒ ส่งคำขอ CANCEL เข้าคิว · เป็น "ยกเลิก" เมื่ออนุมัติ (รอบ 9 · FND-4912)
  const cancelInvest = (h, b, reason) => {
    const pd = shPending(h); if (pd) { onToast && onToast('รายการนี้มีคำขอรออนุมัติอยู่แล้ว (' + pd.id + ') — รอผลอนุมัติก่อน'); return false; }
    const y = window.ivaSubmitApv({ type: 'CANCEL', invId: h.investmentNo, title: 'ยกเลิกรายการลงทุน — หุ้นสหกรณ์อื่น ' + h.name, amount: b.amount, reason, payload: { src: 'COOPSHARE', kind: 'CANCEL' } });
    if (!y.ok) { onToast && onToast('มีคำขอยกเลิกของรายการนี้รออนุมัติอยู่แล้ว'); return false; }
    if (window.ivaLog) window.ivaLog({ action: 'SUBMIT', invId: h.investmentNo, summary: 'ส่งคำขอยกเลิกรายการลงทุนหุ้นสหกรณ์อื่น', reason });
    persist(d.list.map(r => r.id === h.id ? { ...r, cnclPending: true } : r));
    onToast && onToast('ส่งคำขอยกเลิก ' + h.investmentNo + ' ไปรออนุมัติแล้ว — รายการยังเป็นเดิมจนกว่าจะอนุมัติ');
    setSel(null);
    return true;
  };
  const sell = (h, move) => {
    const pd = shPending(h); if (pd) { onToast && onToast('รายการนี้มีคำขอรออนุมัติอยู่แล้ว (' + pd.id + ') — รอผลอนุมัติก่อน'); return false; }
    const r = window.ivaSubmitApv({ type: 'MOVEMENT', invId: h.investmentNo, title: (move.type === 'SELL' ? 'ขายหุ้นทั้งหมด ' : 'ขายหุ้นบางส่วน ') + h.name + ' ' + window.iclNum(move.units).toLocaleString('en-US') + ' หุ้น', amount: window.iclNum(move.amount), reason: move.reason,
      payload: { src: 'COOPSHARE', kind: move.type, full: move.type === 'SELL', units: window.iclNum(move.units), move } });
    if (!r.ok) { onToast && onToast('รายการนี้มีคำขอเคลื่อนไหวรออนุมัติอยู่แล้ว'); return false; }
    if (window.ivaLog) window.ivaLog({ action: 'MOVEMENT', invId: h.investmentNo, summary: 'ส่งคำขอ' + r.row.title + ' เพื่ออนุมัติ', reason: move.reason });
    onToast && onToast('ส่งคำขอขายหุ้นไปรออนุมัติแล้ว — ยอดหุ้นยังไม่เปลี่ยนจนกว่าจะอนุมัติ');
    return true;
  };
  const blank = () => ({ id: '', investmentNo: '', coopCode: '', name: '', closingMonth: '', closingDay: '', note: '', rates: [], moves: [] });

  return (
    <div className="cfg-srch-std" data-screen-label="หุ้นสหกรณ์อื่นและชุมนุมสหกรณ์">
      <div className="page-actions">
        <div>
          <h1 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>หุ้นสหกรณ์อื่น / ชุมนุมสหกรณ์</h1>
          <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>ทะเบียนหุ้นที่สหกรณ์ถืออยู่ในสหกรณ์อื่นและชุมนุมสหกรณ์ · รายการเคลื่อนไหวหุ้น · ประมาณการเงินปันผล</div>
        </div>
        <span className="spacer" />
        {canEdit && <button className="btn primary sm" onClick={() => setSel({ rec: blank(), isNew: true })}><Icon name="plus" /> เพิ่มหุ้น</button>}
      </div>

      <div className="summary-row dmd-kpis" style={{ gridTemplateColumns: 'repeat(3, 1fr)', marginTop: 0 }}>
        <IvStat label="จำนวนหุ้นคงเหลือรวมทั้งหมด" value={tot.units.toLocaleString('en-US') + ' หุ้น'} accent />
        <IvStat label="เงินลงทุนคงเหลือรวม" value={window.iclMoney(tot.amount) + ' บาท'} />
        <IvStat label="จำนวนที่ถือหุ้น" value={byCoop.length + ' แห่ง'} sub={d.list.length + ' รายการ'} />
      </div>

      <IvSection title="ยอดคงเหลือรายที่ (แยกตามสหกรณ์/ชุมนุม)" count={byCoop.length}>
        <div className="table-wrap"><table className="tbl">
          <thead><tr><th>สหกรณ์ / ชุมนุมสหกรณ์</th><th className="right">จำนวนหุ้นคงเหลือ</th><th className="right">เงินลงทุนคงเหลือ (บาท)</th></tr></thead>
          <tbody>
            {byCoop.length === 0 && <tr><td colSpan="3" className="empty-state" style={{ padding: 18 }}>— ยังไม่มีรายการ —</td></tr>}
            {byCoop.map(a => <tr key={a.coopCode}><td>{window.iclCoopName(a.coopCode)}</td><td className="right mono">{a.units.toLocaleString('en-US')}</td><td className="right mono">{window.iclMoney(a.amount)}</td></tr>)}
          </tbody>
          <tfoot><tr><td className="right"><b>รวมทั้งหมด</b></td><td className="right mono"><b>{tot.units.toLocaleString('en-US')}</b></td><td className="right mono"><b>{window.iclMoney(tot.amount)}</b></td></tr></tfoot>
        </table></div>
      </IvSection>

      <div className="search-card">
        <IvCfgToolbar q={f.q} onQ={(v) => setF(s => ({ ...s, q: v }))} placeholder="ค้นหาเลขที่รายการ, ชื่อหุ้น, ชื่อสหกรณ์..."
          onSearch={() => { setQf(f); setPage(1); }} onReset={() => { setF(F0); setQf(F0); setPage(1); }} count={shown.length} total={d.list.length}>
          <select className="filter-select" value={f.coop} onChange={(e) => setF(s => ({ ...s, coop: e.target.value }))}><option value="">ทุกสหกรณ์/ชุมนุม</option>{window.iclCoops().map(c => <option key={c.code} value={c.code}>{c.name}</option>)}</select>
        </IvCfgToolbar>
        <div className="table-wrap"><div className="table-scroll"><table className="tbl" style={{ minWidth: 980 }}>
          <thead><tr><th>เลขที่รายการ</th><th>สหกรณ์ / ชุมนุม</th><th>ชื่อรายการหุ้น</th><th className="right">จำนวนหุ้นคงเหลือ</th><th className="right">เงินลงทุนคงเหลือ</th><th className="center">วันปิดปีบัญชี</th><th className="center">อัตราที่คาดหวัง</th><th className="center">สถานะ</th><th className="center" style={{ width: 80 }}>จัดการ</th></tr></thead>
          <tbody>
            {d.list.length === 0 && <tr><td colSpan="9" className="empty-state" style={{ padding: 28 }}>— ยังไม่มีหุ้นสหกรณ์อื่น กด “เพิ่มหุ้น” เพื่อเริ่มต้น —</td></tr>}
            {d.list.length > 0 && rowsView.length === 0 && <tr><td colSpan="9" className="empty-state" style={{ padding: 28 }}>— ไม่พบรายการตามเงื่อนไข —</td></tr>}
            {rowsView.map(({ h, b }) => (
              <tr key={h.id} className="clickable" onClick={() => setSel({ rec: h })}>
                <td className="mono">{h.investmentNo}</td><td>{window.iclCoopName(h.coopCode)}</td><td>{h.name}</td>
                <td className="right mono">{b.units.toLocaleString('en-US')}</td><td className="right mono">{window.iclMoney(b.amount)}</td>
                <td className="center" style={{ fontSize: 12 }}>{h.closingMonth !== '' ? h.closingDay + ' ' + ICH_MONTHS[h.closingMonth - 1] : <span className="muted">ไม่ระบุ</span>}</td>
                <td className="center" style={{ fontSize: 12 }}>{(h.rates || []).length ? h.rates.map(r => r.rate + '%').join(' / ') : <span className="muted">—</span>}</td>
                <td className="center"><IvPortPill status={h.invStatus} /></td>
                <td className="center"><IvRowViewBtn onClick={() => setSel({ rec: h })} /></td>
              </tr>
            ))}
          </tbody>
        </table></div></div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 10, fontSize: 12 }}>
          <span className="muted">แสดง {shown.length ? (pg - 1) * ICH_PAGE + 1 : 0}–{Math.min(pg * ICH_PAGE, shown.length)} จาก {shown.length} รายการ · หน้าละ {ICH_PAGE} รายการ</span><span style={{ flex: 1 }} />
          <button className="btn sm" disabled={pg <= 1} onClick={() => setPage(pg - 1)}>‹ ก่อนหน้า</button><span>หน้า {pg} / {pages}</span><button className="btn sm" disabled={pg >= pages} onClick={() => setPage(pg + 1)}>ถัดไป ›</button>
        </div>
      </div>
      {sel && <IchDetailModal rec={sel.rec} isNew={!!sel.isNew} canEdit={canEdit} onClose={() => setSel(null)} onSave={save} onSell={sell} onSend={send} onBuy={buy} onCancelReq={cancelReq} onCancelInv={cancelInvest} />}
    </div>
  );
}

// ให้ตัวตรวจวงเงินรวมอ่านรายการหุ้นสหกรณ์อื่น (รอบ 7 · FND-4866)
window.ichLoadAll = () => window.iclRead(ICH_KEY, ichSeed);
Object.assign(window, { CoopSharePage });
})();
