// ════════════════════════════════════════════════════════════════════
//  ระบบงานการเงินการลงทุน › สหกรณ์อื่น › เงินฝากสหกรณ์อื่น
//  (ข้อ 15 ลำดับ 4 · REQ-812) — รหัสสหกรณ์ · เลขที่บัญชี · ยอดแยกเลขบัญชี ·
//  เงื่อนไขตามบัญชี (ถอนก่อนกำหนด · ผู้มีอำนาจถอน · รับดอกเบี้ย · อื่น ๆ)
//  ข้อมูลตัวอย่างเป็นข้อมูลสมมติ · ใช้ตัวช่วยกลาง iclXxx จากไฟล์ 450
// ════════════════════════════════════════════════════════════════════
(function () {
const { useState, useMemo, useEffect } = React;

const ICD_KEY = 'invest_coop_deposits';
const ICD_TYPES = { FIXED: 'เงินฝากประจำ', SAVING: 'เงินฝากออมทรัพย์' };
const ICD_PAGE = 10;
const icdSeed = () => [
  { id: 'CD-001', investmentNo: 'INV-2569-0201', coopCode: 'COOP-A', depositType: 'FIXED', acctNo: '111-2-33333-1', branch: 'สำนักงานใหญ่ (ตัวอย่าง)', amount: 8000000, rate: 2.75,
    startDate: '2026-02-01', maturityDate: '2027-02-01', earlyAllowed: true, noticeDays: 7, withdrawAuthority: 'ประธานกรรมการและเหรัญญิก ลงนามร่วมกัน (ตัวอย่าง)', interestCond: 'รับดอกเบี้ยทุกสิ้นเดือน เข้าบัญชีออมทรัพย์ของสหกรณ์', otherCond: '', invStatus: 'active' },
  { id: 'CD-002', investmentNo: 'INV-2569-0202', coopCode: 'COOP-A', depositType: 'FIXED', acctNo: '111-2-33333-1', branch: 'สำนักงานใหญ่ (ตัวอย่าง)', amount: 2000000, rate: 2.75,
    startDate: '2026-04-01', maturityDate: '2027-04-01', earlyAllowed: true, noticeDays: 7, withdrawAuthority: '', interestCond: '', otherCond: '', invStatus: 'active' },
  { id: 'CD-003', investmentNo: 'INV-2569-0203', coopCode: 'COOP-B', depositType: 'SAVING', acctNo: '222-1-44444-5', branch: 'สาขาตัวอย่าง', amount: 1500000, rate: 1.25,
    startDate: '2026-01-10', maturityDate: '', earlyAllowed: null, noticeDays: '', withdrawAuthority: 'ผู้จัดการ (ตัวอย่าง)', interestCond: '', otherCond: 'ยอดฝากขั้นต่ำ 100,000 บาท (ตัวอย่าง)', invStatus: 'active' },
  { id: 'CD-004', investmentNo: 'INV-2569-0204', coopCode: 'COOP-C', depositType: 'FIXED', acctNo: '333-2-55555-9', branch: '', amount: 3000000, rate: 3,
    startDate: '2026-07-01', maturityDate: '2027-07-01', earlyAllowed: false, noticeDays: '', withdrawAuthority: '', interestCond: '', otherCond: '', invStatus: 'draft' },
  { id: 'CD-005', investmentNo: 'INV-2569-0205', coopCode: 'COOP-B', depositType: 'FIXED', acctNo: '222-2-66666-0', branch: '', amount: 500000, rate: 2.5,
    startDate: '2026-03-01', maturityDate: '2027-03-01', earlyAllowed: true, noticeDays: 3, withdrawAuthority: '', interestCond: '', otherCond: '', invStatus: 'draft', cancelled: true, cnclReason: 'บันทึกซ้ำ (ตัวอย่าง)' },
];

const icdFunds = () => (window.ivFundTags ? window.ivFundTags() : []).filter(x => x.enabled !== false);

function IcdFormModal({ editRec, list, onClose, onSubmit }) {
  const isEdit = !!editRec;
  // รายการที่ไม่ใช่ร่างผ่านบัญชีแล้ว — ล็อกยอด อัตรา วันที่ (ต้องกลับรายการ/ยกเลิกแล้วบันทึกใหม่) และต้องระบุเหตุผลการแก้ไข (รอบ 6 · FND-4863)
  const locked = isEdit && editRec.invStatus !== 'draft' && editRec.invStatus !== 'rejected';
  const [f, setF] = useState(() => editRec ? { ownCoopCode: '', fundSource: '', ...editRec } : { coopCode: '', ownCoopCode: '', fundSource: '', depositType: 'FIXED', acctNo: '', branch: '', amount: '', rate: '', startDate: '', maturityDate: '',
    earlyAllowed: null, noticeDays: '', withdrawAuthority: '', interestCond: '', otherCond: '' });
  const [reason, setReason] = useState('');
  const [err, setErr] = useState({});
  const set = (k, v) => { setF(s => ({ ...s, [k]: v })); setErr(e => ({ ...e, [k]: undefined })); };
  const E = ({ k }) => err[k] ? <div className="dep-error" style={{ marginTop: 4 }}><Icon name="info" size={12} /> {err[k]}</div> : null;
  const submit = (ev) => {
    ev.preventDefault();
    const e = {};
    if (locked && !reason.trim()) e.reason = 'กรุณาระบุเหตุผลการแก้ไข';
    if (!f.coopCode) e.coopCode = 'กรุณาเลือกสหกรณ์ที่รับฝาก';
    if (!String(f.acctNo).trim()) e.acctNo = 'กรุณาระบุเลขที่บัญชี';
    if (!(window.iclNum(f.amount) > 0)) e.amount = 'ยอดเงินฝากต้องมากกว่า 0';
    if (f.rate !== '' && window.iclNum(f.rate) < 0) e.rate = 'อัตราดอกเบี้ยต้องไม่ติดลบ';
    if (!f.startDate) e.startDate = 'กรุณาระบุวันที่ฝาก';
    if (f.depositType === 'FIXED' && !f.maturityDate) e.maturityDate = 'เงินฝากประจำต้องระบุวันครบกำหนด';
    if (f.startDate && f.maturityDate && f.maturityDate < f.startDate) e.maturityDate = 'วันครบกำหนดต้องไม่ก่อนวันที่ฝาก';
    if (f.noticeDays !== '' && (!(Number.isInteger(window.iclNum(f.noticeDays))) || window.iclNum(f.noticeDays) < 0)) e.noticeDays = 'จำนวนวันแจ้งล่วงหน้าต้องเป็นจำนวนเต็มไม่ติดลบ';
    setErr(e); if (Object.keys(e).length) return;
    const out = { ...f, noticeDays: f.earlyAllowed ? f.noticeDays : '' };
    if (locked) {   // เก็บค่าก่อน/หลัง + เหตุผล + ผู้แก้ ไว้ในประวัติของรายการ
      const L = { amount: 'ยอดเงินฝาก', rate: 'อัตราดอกเบี้ย', startDate: 'วันที่ฝาก', maturityDate: 'วันครบกำหนด', acctNo: 'เลขที่บัญชี', branch: 'สาขา', fundSource: 'แหล่งเงิน', ownCoopCode: 'รหัสประจำตัวสหกรณ์เรา', withdrawAuthority: 'ผู้มีอำนาจถอน', interestCond: 'เงื่อนไขการรับดอกเบี้ย', otherCond: 'เงื่อนไขอื่น ๆ' };
      const changes = Object.keys(L).filter(k => String(editRec[k] ?? '') !== String(f[k] ?? '')).map(k => ({ field: L[k], before: String(editRec[k] ?? '—'), after: String(f[k] ?? '—') }));
      out.changeLog = (editRec.changeLog || []).concat([{ at: window.ivToday(), by: window.IV_USER, reason: reason.trim(), changes }]);
    }
    onSubmit(out);
  };
  return (
    <>
      <div className="modal-backdrop" />
      <div className="modal-card" role="dialog" aria-modal="true" style={{ width: 760, maxHeight: '92vh', display: 'flex', flexDirection: 'column' }}>
        <div className="modal-head">
          <div className="gc-modal-ico"><Icon name={isEdit ? 'edit' : 'plus'} /></div>
          <div style={{ minWidth: 0 }}><h2>{isEdit ? 'แก้ไขเงินฝากสหกรณ์อื่น' : 'เพิ่มเงินฝากสหกรณ์อื่น'}</h2><div className="muted" style={{ fontSize: 11 }}>{isEdit ? editRec.investmentNo : 'บันทึกเป็นร่างก่อน — แล้วกด “ส่งอนุมัติ” ที่รายการ'}</div></div>
          <button className="close-btn" onClick={onClose} aria-label="ปิด"><Icon name="close" /></button>
        </div>
        <form className="modal-body" onSubmit={submit} style={{ overflow: 'auto' }}>
          <div className="iv-form-grid c3">
            <IvField label="สหกรณ์ที่รับฝาก (สหกรณ์ปลายทาง)" required span={2}><select className="cfg-input" value={f.coopCode} onChange={(e) => set('coopCode', e.target.value)}><option value="">— เลือกสหกรณ์ —</option>{window.iclCoops().map(c => <option key={c.code} value={c.code}>{c.code} · {c.name}</option>)}</select><E k="coopCode" /></IvField>
            <IvField label="รหัสประจำตัวสหกรณ์เราที่สหกรณ์ปลายทาง" hint="เลขที่สหกรณ์ปลายทางใช้เรียกสหกรณ์เรา (ถ้ามี)"><input className="cfg-input mono" value={f.ownCoopCode} onChange={(e) => set('ownCoopCode', e.target.value)} /></IvField>
            <IvField label="ชนิดบัญชี" required><select className="cfg-input" value={f.depositType} onChange={(e) => set('depositType', e.target.value)}>{Object.entries(ICD_TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></IvField>
            <IvField label="เลขที่บัญชี" required><input className="cfg-input mono" value={f.acctNo} onChange={(e) => set('acctNo', e.target.value)} /><E k="acctNo" /></IvField>
            <IvField label="แหล่งเงิน" hint={locked ? 'อนุมัติแล้ว — แก้ไม่ได้ ต้องยกเลิกแล้วบันทึกใหม่' : 'ต้องเลือกก่อนส่งอนุมัติ (บันทึกร่างเว้นว่างได้)'}><select className="cfg-input" disabled={locked} value={f.fundSource} onChange={(e) => set('fundSource', e.target.value)}><option value="">— เลือกแหล่งเงิน —</option>{icdFunds().map(x => <option key={x.code || x.tag} value={x.code || x.tag}>{x.tag}</option>)}</select></IvField>
            <IvField label="สาขา" span={2}><input className="cfg-input" value={f.branch} onChange={(e) => set('branch', e.target.value)} /></IvField>
            <IvField label="ยอดเงินฝาก (บาท)" required hint={locked ? 'อนุมัติแล้ว — แก้ไม่ได้ ต้องยกเลิกแล้วบันทึกใหม่' : undefined}><IvMoneyInput value={f.amount} disabled={locked} onChange={(v) => set('amount', v)} /><E k="amount" /></IvField>
            <IvField label="อัตราดอกเบี้ย" hint={locked ? 'อนุมัติแล้ว — แก้ไม่ได้' : undefined}><div className="lt-num-wrap"><input className="cfg-input mono" type="number" min="0" step="0.01" disabled={locked} style={{ textAlign: 'right' }} value={f.rate} onChange={(e) => set('rate', e.target.value)} /><span className="lt-suffix">% ต่อปี</span></div><E k="rate" /></IvField>
            <IvField label="วันที่ฝาก" required>{locked ? <div className="dat-read">{window.fmt.date(f.startDate)}</div> : <ThaiDateField value={f.startDate} onChange={(v) => set('startDate', v)} />}<E k="startDate" /></IvField>
            <IvField label={'วันครบกำหนด' + (f.depositType === 'FIXED' ? '' : ' (ไม่บังคับ)')} required={f.depositType === 'FIXED'}>{locked ? <div className="dat-read">{f.maturityDate ? window.fmt.date(f.maturityDate) : '—'}</div> : <ThaiDateField value={f.maturityDate} min={f.startDate || undefined} onChange={(v) => set('maturityDate', v)} />}<E k="maturityDate" /></IvField>
          </div>
          {locked && (
            <div style={{ marginTop: 12 }}>
              <label className="lt-modal-label">เหตุผลการแก้ไข <span className="cfg-required">*</span></label>
              <textarea className="cfg-input" rows={2} style={{ width: '100%' }} value={reason} onChange={(e) => { setReason(e.target.value); setErr(x => ({ ...x, reason: undefined })); }} /><E k="reason" />
              <div className="muted" style={{ fontSize: 11, marginTop: 3 }}>ระบบเก็บประวัติ ผู้แก้ ค่าก่อน/หลัง และเหตุผลไว้ที่รายการนี้</div>
            </div>
          )}
          <div className="lt-modal-label" style={{ marginTop: 16, fontWeight: 600 }}>เงื่อนไขตามบัญชี (เมนูกำหนดเงื่อนไขการนำฝาก)</div>
          <div className="iv-form-grid c3" style={{ marginTop: 8 }}>
            <IvField label="ถอนก่อนกำหนดได้หรือไม่">
              <select className="cfg-input" value={f.earlyAllowed === null ? '' : f.earlyAllowed ? 'Y' : 'N'} onChange={(e) => set('earlyAllowed', e.target.value === '' ? null : e.target.value === 'Y')}>
                <option value="">ไม่ระบุ</option><option value="Y">ถอนได้</option><option value="N">ถอนไม่ได้</option></select>
            </IvField>
            <IvField label="แจ้งล่วงหน้าก่อนถอน (วัน)" hint={f.earlyAllowed ? undefined : 'กรอกได้เมื่อเลือก “ถอนได้”'}>
              <input className="cfg-input mono" type="number" min="0" disabled={!f.earlyAllowed} value={f.earlyAllowed ? f.noticeDays : ''} onChange={(e) => set('noticeDays', e.target.value)} /><E k="noticeDays" />
            </IvField>
            <IvField label="ผู้มีอำนาจถอน"><input className="cfg-input" value={f.withdrawAuthority} onChange={(e) => set('withdrawAuthority', e.target.value)} /></IvField>
            <IvField label="เงื่อนไขการรับดอกเบี้ย" span={3}><textarea className="cfg-input" rows={2} style={{ width: '100%' }} value={f.interestCond} onChange={(e) => set('interestCond', e.target.value)} /></IvField>
            <IvField label="เงื่อนไขอื่น ๆ" span={3}><textarea className="cfg-input" rows={2} style={{ width: '100%' }} value={f.otherCond} onChange={(e) => set('otherCond', e.target.value)} /></IvField>
          </div>
          <div style={{ display: 'flex', gap: 8, marginTop: 18 }}>
            <button type="button" className="btn" style={{ flex: 1, justifyContent: 'center' }} onClick={onClose}>ยกเลิก</button>
            <button type="submit" className="btn primary" style={{ flex: 1, justifyContent: 'center' }}><Icon name="check" /> {isEdit ? 'บันทึกการแก้ไข' : 'บันทึกร่าง'}</button>
          </div>
        </form>
      </div>
    </>
  );
}

function CoopDepositPage({ onToast, canEdit = true, denied = false }) {
  const [d, setD] = useState({ state: 'loading', list: [], msg: '' });
  const F0 = { q: '', type: '', coop: '' };
  const [f, setF] = useState(F0); const [qf, setQf] = useState(F0);
  const [form, setForm] = useState(null); const [cancel, setCancel] = useState(null);
  const [page, setPage] = useState(1);
  const load = () => {
    setD(x => ({ ...x, state: 'loading' }));
    setTimeout(() => { try { setD({ state: 'ok', list: window.iclRead ? window.iclRead(ICD_KEY, icdSeed) : JSON.parse(localStorage.getItem(ICD_KEY) || 'null') || icdSeed(), msg: '' }); }
      catch (e) { setD(x => ({ ...x, state: 'error', msg: 'ข้อมูลที่บันทึกไว้เสียหาย' })); } }, 250);
  };
  useEffect(load, []);
  const persist = (list) => { setD(x => ({ ...x, list })); try { localStorage.setItem(ICD_KEY, JSON.stringify(list)); } catch (e) {} };

  if (denied) return <div className="cfg-srch-std"><window.IclStateBox kind="denied" /></div>;
  if (d.state === 'loading') return <div className="cfg-srch-std"><window.IclStateBox kind="loading" /></div>;
  if (d.state === 'error') return <div className="cfg-srch-std"><window.IclStateBox kind="error" text={d.msg} onRetry={() => { try { localStorage.removeItem(ICD_KEY); } catch (e) {} load(); }} /></div>;

  const live = d.list.filter(r => !r.cancelled && r.invStatus === 'active');   // ยอดรวมนับเฉพาะรายการ "ถือครอง" (รอบ 6 · FND-4894)
  const byAcct = Object.values(live.reduce((m, r) => { const k = r.coopCode + '|' + r.acctNo; const a = m[k] || (m[k] = { coopCode: r.coopCode, acctNo: r.acctNo, depositType: r.depositType, n: 0, sum: 0 }); a.n++; a.sum += window.iclNum(r.amount); return m; }, {}));
  const shown = d.list.filter(r => {
    if (qf.type && r.depositType !== qf.type) return false;
    if (qf.coop && r.coopCode !== qf.coop) return false;
    if (!qf.q.trim()) return true;
    const n = qf.q.toLowerCase();
    return [r.investmentNo, r.acctNo, r.coopCode, window.iclCoopName(r.coopCode)].some(v => String(v ?? '').toLowerCase().includes(n));
  });
  const pages = Math.max(1, Math.ceil(shown.length / ICD_PAGE)); const pg = Math.min(page, pages);
  const rowsView = shown.slice((pg - 1) * ICD_PAGE, pg * ICD_PAGE);

  const submit = (rec) => {
    if (form.editRec) { persist(d.list.map(r => r.id === form.editRec.id ? { ...r, ...rec } : r)); onToast && onToast('บันทึกการแก้ไขเงินฝากเรียบร้อยแล้ว'); }
    else {
      const no = 'INV-2569-' + window.iclPad(d.list.reduce((m, r) => Math.max(m, Number(r.investmentNo.split('-').pop()) || 0), 200) + 1, 4);
      persist([{ ...rec, id: 'CD-' + window.iclPad(d.list.length + 1, 3), investmentNo: no, invStatus: 'draft', createdBy: window.IV_USER }].concat(d.list)); onToast && onToast('บันทึกร่างเงินฝากเลขที่ ' + no + ' แล้ว — กด “ส่งอนุมัติ” ที่รายการเมื่อพร้อม');
    }
    setForm(null);
  };
  // ส่งอนุมัติ (ต้องเลือกแหล่งเงิน · ต้องมีวงเงินปีที่อนุมัติ) / ยกเลิก: ร่างยกเลิกเองได้ · ถือครอง/อนุมัติแล้วต้องผ่านอนุมัติ (รอบ 6 · FND-4863/4866)
  const sendApproval = (r) => {
    if (!r.fundSource) return onToast && onToast('กรุณาเลือกแหล่งเงินก่อนส่งอนุมัติ (กด “แก้ไข”)');
    const x = window.iclRequestApproval({ src: 'COOPDEP', invId: r.investmentNo, title: 'ลงทุน — เงินฝากสหกรณ์อื่น ' + window.iclCoopName(r.coopCode) + ' ' + r.acctNo, amount: window.iclNum(r.amount), fundKey: r.fundSource, investDate: r.startDate, assetTypeCode: window.iclAssetTypeCode('DEPOSIT') });
    if (!x.ok) return onToast && onToast(x.msg);
    persist(d.list.map(y => y.id === r.id ? { ...y, invStatus: 'pending', submittedBy: window.IV_USER, submittedAt: window.ivToday(), rejectReason: '' } : y));
    onToast && onToast('ส่งอนุมัติรายการ ' + r.investmentNo + ' แล้ว — ดูได้ที่เมนู “รออนุมัติ”');
  };
  //  ร่าง/รออนุมัติ/ไม่อนุมัติ ผู้บันทึกยกเลิกเองได้ (BR-INV-067) — รออนุมัติ: ถอนคำขอในคิวพร้อมกัน · อนุมัติแล้ว/ถือครอง: ส่งคำขอยกเลิกเข้าคิว (รอบ 7 · FND-4905)
  const selfCancel = (s) => ['draft', 'rejected', 'pending'].includes(s);
  const doCancel = (r, reason) => {
    if (selfCancel(r.invStatus)) {
      if (r.invStatus === 'pending' && window.ivaLoadApv) window.ivaSaveApv(window.ivaLoadApv().map(a => a.invId === r.investmentNo && a.result === 'PENDING' ? { ...a, result: 'WITHDRAWN', decidedBy: window.IV_USER, decidedAt: window.ivToday(), resultNote: 'ผู้บันทึกยกเลิกรายการเอง: ' + reason } : a));
      persist(d.list.map(y => y.id === r.id ? { ...y, cancelled: true, invStatus: 'cancelled', cnclBy: window.IV_USER, cnclAt: window.ivToday(), cnclReason: reason } : y));
      onToast && onToast('ยกเลิกรายการเงินฝากแล้ว');
    } else {
      const y = window.ivaSubmitApv({ type: 'CANCEL', invId: r.investmentNo, title: 'ยกเลิกเงินฝากสหกรณ์อื่น ' + window.iclCoopName(r.coopCode) + ' ' + r.acctNo, amount: window.iclNum(r.amount), reason, payload: { src: 'COOPDEP', kind: 'CANCEL' } });
      if (!y.ok) return onToast && onToast('มีคำขอยกเลิกของรายการนี้รออนุมัติอยู่แล้ว');
      if (window.ivaLog) window.ivaLog({ action: 'SUBMIT', invId: r.investmentNo, summary: 'ส่งคำขอยกเลิกเงินฝากสหกรณ์อื่น', reason });
      persist(d.list.map(y => y.id === r.id ? { ...y, cnclPending: true } : y));
      onToast && onToast('ส่งคำขอยกเลิก ' + r.investmentNo + ' ไปรออนุมัติแล้ว');
    }
    setCancel(null);
  };

  return (
    <div className="cfg-srch-std" data-screen-label="เงินฝากสหกรณ์อื่น">
      <div className="page-actions">
        <div>
          <h1 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>เงินฝากสหกรณ์อื่น</h1>
          <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>ทะเบียนเงินฝากที่สหกรณ์นำไปฝากกับสหกรณ์อื่น แยกตามสหกรณ์และเลขที่บัญชี พร้อมเงื่อนไขของแต่ละบัญชี</div>
        </div>
        <span className="spacer" />
        {canEdit && <button className="btn primary sm" onClick={() => setForm({})}><Icon name="plus" /> เพิ่มเงินฝาก</button>}
      </div>

      <IvSection title="ยอดเงินฝากแยกตามเลขที่บัญชี" count={byAcct.length + ' บัญชี'} right={<span className="muted" style={{ fontSize: 12 }}>รวมทั้งหมด {window.iclMoney(byAcct.reduce((a, x) => a + x.sum, 0))} บาท</span>}>
        <div className="table-wrap"><table className="tbl">
          <thead><tr><th>สหกรณ์ที่ฝาก</th><th>เลขที่บัญชี</th><th>ชนิด</th><th className="center">จำนวนรายการ</th><th className="right">ยอดรวมต้นเงิน (บาท)</th></tr></thead>
          <tbody>
            {byAcct.length === 0 && <tr><td colSpan="5" className="empty-state" style={{ padding: 20 }}>— ยังไม่มีเงินฝาก —</td></tr>}
            {byAcct.map(a => <tr key={a.coopCode + a.acctNo}><td>{window.iclCoopName(a.coopCode)}</td><td className="mono">{a.acctNo}</td><td>{ICD_TYPES[a.depositType]}</td><td className="center">{a.n}</td><td className="right mono">{window.iclMoney(a.sum)}</td></tr>)}
          </tbody>
        </table></div>
        <div className="muted" style={{ fontSize: 11, marginTop: 6 }}>รวมเฉพาะรายการสถานะ “ถือครอง” (ร่าง รออนุมัติ และยกเลิก ไม่นับ) — ยอดนับตามเลขที่บัญชี ไม่ใช่ตามรายการ</div>
      </IvSection>

      <div className="search-card">
        <IvCfgToolbar q={f.q} onQ={(v) => setF(s => ({ ...s, q: v }))} placeholder="ค้นหาเลขที่รายการ, เลขที่บัญชี, ชื่อสหกรณ์..."
          onSearch={() => { setQf(f); setPage(1); }} onReset={() => { setF(F0); setQf(F0); setPage(1); }} count={shown.length} total={d.list.length}>
          <select className="filter-select" value={f.type} onChange={(e) => setF(s => ({ ...s, type: e.target.value }))}><option value="">ทุกชนิดบัญชี</option>{Object.entries(ICD_TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
          <select className="filter-select" value={f.coop} onChange={(e) => setF(s => ({ ...s, coop: e.target.value }))}><option value="">ทุกสหกรณ์</option>{window.iclCoops().map(c => <option key={c.code} value={c.code}>{c.name}</option>)}</select>
        </IvCfgToolbar>
        <div className="table-wrap"><div className="table-scroll"><table className="tbl" style={{ minWidth: 1040 }}>
          <thead><tr><th>เลขที่รายการ</th><th>สหกรณ์ที่ฝาก</th><th>เลขที่บัญชี</th><th>ชนิด</th><th className="right">ยอดเงินฝาก</th><th className="center">อัตรา</th><th className="center">ครบกำหนด</th><th>ถอนก่อนกำหนด</th><th className="center">สถานะ</th><th className="center" style={{ width: 150 }}>จัดการ</th></tr></thead>
          <tbody>
            {d.list.length === 0 && <tr><td colSpan="10" className="empty-state" style={{ padding: 28 }}>— ยังไม่มีเงินฝากสหกรณ์อื่น กด “เพิ่มเงินฝาก” เพื่อเริ่มต้น —</td></tr>}
            {d.list.length > 0 && rowsView.length === 0 && <tr><td colSpan="10" className="empty-state" style={{ padding: 28 }}>— ไม่พบรายการตามเงื่อนไข —</td></tr>}
            {rowsView.map(r => (
              <tr key={r.id} className={r.cancelled ? 'dat-off' : undefined}>
                <td className="mono">{r.investmentNo}</td><td>{window.iclCoopName(r.coopCode)}<div className="muted mono" style={{ fontSize: 10 }}>{r.coopCode}</div></td>
                <td className="mono">{r.acctNo}</td><td style={{ fontSize: 12 }}>{ICD_TYPES[r.depositType]}</td>
                <td className="right mono">{window.iclMoney(r.amount)}</td><td className="center mono">{r.rate !== '' ? r.rate + '%' : '—'}</td>
                <td className="center mono">{r.maturityDate ? window.fmt.date(r.maturityDate) : '—'}</td>
                <td style={{ fontSize: 12 }}>{r.earlyAllowed === null ? <span className="muted">ไม่ระบุ</span> : r.earlyAllowed ? 'ได้' + (r.noticeDays !== '' ? ' (แจ้ง ' + r.noticeDays + ' วัน)' : '') : 'ไม่ได้'}</td>
                <td className="center">{r.cancelled ? <><span className="pill bad">ยกเลิก</span><div className="muted" style={{ fontSize: 10 }}>{r.cnclReason}</div></> : <IvPortPill status={r.invStatus} />}</td>
                <td className="center" style={{ whiteSpace: 'nowrap' }}>{!r.cancelled && canEdit
                  ? (r.invStatus === 'pending'
                      ? <><span className="pill warn">รออนุมัติ</span>{' '}<button className="btn sm ex-row-btn" style={{ color: 'var(--danger)' }} onClick={() => setCancel(r)}>ยกเลิก</button></>
                      : <>
                          <IvRowEditBtn onClick={() => setForm({ editRec: r })} />{' '}
                          {['draft', 'rejected'].includes(r.invStatus) && <><button className="btn sm ex-row-btn" onClick={() => sendApproval(r)}>ส่งอนุมัติ</button>{' '}</>}
                          {r.cnclPending ? <span className="pill warn">รออนุมัติยกเลิก</span>
                            : <button className="btn sm ex-row-btn" style={{ color: 'var(--danger)' }} onClick={() => setCancel(r)}>{selfCancel(r.invStatus) ? 'ยกเลิก' : 'ขอยกเลิก'}</button>}
                        </>)
                  : <span className="muted">—</span>}</td>
              </tr>
            ))}
          </tbody>
        </table></div></div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 10, fontSize: 12 }}>
          <span className="muted">แสดง {shown.length ? (pg - 1) * ICD_PAGE + 1 : 0}–{Math.min(pg * ICD_PAGE, shown.length)} จาก {shown.length} รายการ · หน้าละ {ICD_PAGE} รายการ</span><span style={{ flex: 1 }} />
          <button className="btn sm" disabled={pg <= 1} onClick={() => setPage(pg - 1)}>‹ ก่อนหน้า</button><span>หน้า {pg} / {pages}</span><button className="btn sm" disabled={pg >= pages} onClick={() => setPage(pg + 1)}>ถัดไป ›</button>
        </div>
      </div>

      {form && <IcdFormModal editRec={form.editRec} list={d.list} onClose={() => setForm(null)} onSubmit={submit} />}
      {cancel && <window.IclReasonModal title={selfCancel(cancel.invStatus) ? 'ยกเลิกรายการเงินฝาก' : 'ขอยกเลิกรายการเงินฝาก'} sub={cancel.investmentNo + ' · ' + cancel.acctNo} danger
        okLabel={selfCancel(cancel.invStatus) ? 'ยืนยันยกเลิกรายการ' : 'ส่งคำขอยกเลิก'}
        desc={selfCancel(cancel.invStatus) ? 'ยกเลิกแล้วรายการจะไม่นับในยอดเงินฝาก และย้อนกลับไม่ได้ ระบบบันทึกผู้ยกเลิกและวันเวลาไว้' + (cancel.invStatus === 'pending' ? ' · คำขออนุมัติที่รออยู่จะถูกถอนพร้อมกัน' : '') : 'รายการนี้อนุมัติแล้ว การยกเลิกต้องผ่านการอนุมัติ — คำขอจะไปรออนุมัติที่หน้า “รออนุมัติ” (ผู้อนุมัติเป็นผู้ใช้อีกคน)'} onClose={() => setCancel(null)}
        onOk={({ reason }) => doCancel(cancel, reason)} />}
    </div>
  );
}

// ให้ตัวตรวจวงเงินรวมอ่านรายการเงินฝากสหกรณ์อื่น (รอบ 7 · FND-4866)
window.icdLoadAll = () => window.iclRead(ICD_KEY, icdSeed);
Object.assign(window, { CoopDepositPage });
})();
