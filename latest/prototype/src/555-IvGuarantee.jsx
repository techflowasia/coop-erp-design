// ════════════════════════════════════════════════════════════════════
//  ระบบงานการเงินการลงทุน › ภาระค้ำประกัน
//  (ข้อ 15 ลำดับ 8 · REQ-814) — วงเงินหน้าตั๋ว · วงเงินค้ำเป็นร้อยละและบาท ·
//  ยกเลิกการค้ำ · สถานะค้ำเงินฝากธนาคาร
//  ใช้ตัวช่วยกลาง iclXxx จากไฟล์ 450 · อ้างรายการลงทุนจากทะเบียนพอร์ต · ข้อมูลตัวอย่างเป็นข้อมูลสมมติ
// ════════════════════════════════════════════════════════════════════
(function () {
const { useState, useEffect } = React;

const IGU_KEY = 'invest_encumbrance';
const IGU_PAGE = 10;
const IGU_ST = { ACTIVE: { l: 'ค้ำอยู่', pill: 'warn' }, CANCELLED: { l: 'ยกเลิกการค้ำแล้ว', pill: '' } };

const iguPort = () => { try { return window.ivLoadPort ? window.ivLoadPort() : []; } catch (e) { return []; } };
const iguPortOf = (no) => iguPort().find(p => p.id === no) || null;
// เลือกค้ำได้เฉพาะตราสารที่ค้ำได้ (พันธบัตร ตั๋วเงินคลัง หุ้นกู้ เงินฝากธนาคาร) ที่ถือครอง/อนุมัติแล้ว (รอบ 6 · FND-4861)
const iguPickable = () => iguPort().filter(p => ['active', 'approved'].includes(p.status) && window.ivIsPledgeable(p.assetTypeCode));   // อ่านจากรูปแบบรายละเอียดของประเภทสินทรัพย์ (รอบ 7 · FND-4905)
function iguSeed() {
  const p = iguPickable();
  const mk = (i, face, pct, date) => ({ id: 'EN-00' + i, investmentNo: p[i - 1].id, limitFace: face, pct, amount: window.iclR2(face * pct / 100), date, status: 'ACTIVE', note: 'ตัวอย่าง' });
  return p.length >= 2 ? [mk(1, 10000000, 80, '2026-02-01'), Object.assign(mk(2, 5000000, 50, '2026-03-01'), { status: 'CANCELLED', cnclAt: '2026-05-15', cnclBy: 'จันทร์เพ็ญ มาลี', note: 'ปลดภาระค้ำ ธนาคารคืนหลักประกัน (ตัวอย่าง)' })] : [];
}

function IguForm({ editRec, onClose, onSubmit, list }) {
  const [f, setF] = useState(() => editRec ? { ...editRec } : { investmentNo: '', limitFace: '', pct: '', amount: '', date: '', note: '' });
  const [err, setErr] = useState({});
  const set = (k, v) => { setF(s => ({ ...s, [k]: v })); setErr(e => ({ ...e, [k]: undefined })); };
  const face = window.iclNum(f.limitFace);
  const setPct = (v) => setF(s => ({ ...s, pct: v, amount: v === '' || !face ? s.amount : String(window.iclR2(face * Number(v) / 100)) }));
  const setAmt = (v) => setF(s => ({ ...s, amount: v, pct: v === '' || !face ? s.pct : String(window.iclR2(Number(v) / face * 100)) }));
  const setFace = (v) => setF(s => ({ ...s, limitFace: v, amount: s.pct !== '' && Number(v) ? String(window.iclR2(Number(v) * Number(s.pct) / 100)) : s.amount }));
  const picks = iguPickable(); const cur = iguPortOf(f.investmentNo);
  const E = ({ k }) => err[k] ? <div className="dep-error" style={{ marginTop: 4 }}><Icon name="info" size={12} /> {err[k]}</div> : null;
  const submit = (ev) => {
    ev.preventDefault(); const e = {};
    if (!f.investmentNo) e.investmentNo = 'กรุณาเลือกรายการลงทุนที่ค้ำ';
    if (!(face > 0)) e.limitFace = 'วงเงินหน้าตั๋วต้องมากกว่า 0';
    if (f.pct === '' || window.iclNum(f.pct) < 0 || window.iclNum(f.pct) > 100) e.pct = 'ร้อยละต้องอยู่ระหว่าง 0–100';
    if (f.amount === '' || window.iclNum(f.amount) < 0) e.amount = 'วงเงินค้ำต้องไม่ติดลบ';
    else if (window.iclNum(f.amount) > face + 0.005) e.amount = 'วงเงินค้ำต้องไม่เกินวงเงินหน้าตั๋ว';
    if (!f.date) e.date = 'กรุณาระบุวันที่ค้ำ';
    // ภาระค้ำรวมต่อรายการ (ที่ยังค้ำอยู่) ต้องไม่เกินมูลค่าหน้าตั๋ว
    if (!e.amount && f.investmentNo) {
      const others = (list || []).filter(r => r.investmentNo === f.investmentNo && r.status === 'ACTIVE' && (!editRec || r.id !== editRec.id)).reduce((a, r) => a + window.iclNum(r.amount), 0);
      // รอบ 10 (CHG-121): รายการทยอยคืนเงินต้น เทียบกับหน้าตั๋วคงเหลือ (ต้นคงเหลือ) ไม่ใช่หน้าตั๋วทั้งฉบับ
      const isInst = !!(cur && window.ivIsInstallment && window.ivIsInstallment(cur));
      const faceCap = isInst ? window.ivPrincipalState(cur).balance : ((cur && cur.faceValue) ? Number(cur.faceValue) : face);
      if (others + window.iclNum(f.amount) > faceCap + 0.005) e.amount = 'ภาระค้ำรวมของรายการนี้ (' + window.iclMoney(others + window.iclNum(f.amount)) + ' บาท) เกิน' + (isInst ? 'หน้าตั๋วคงเหลือ ' : 'มูลค่าหน้าตั๋ว ') + window.iclMoney(faceCap) + ' บาท — บันทึกไม่ได้';
    }
    setErr(e); if (Object.keys(e).length) return;
    onSubmit(f);
  };
  return (
    <>
      <div className="modal-backdrop" />
      <div className="modal-card" role="dialog" aria-modal="true" style={{ width: 640 }}>
        <div className="modal-head">
          <div className="gc-modal-ico"><Icon name={editRec ? 'edit' : 'plus'} /></div>
          <div style={{ minWidth: 0 }}><h2>{editRec ? 'แก้ไขภาระค้ำประกัน' : 'เพิ่มภาระค้ำประกัน'}</h2><div className="muted" style={{ fontSize: 11 }}>ตราสารที่ใช้ค้ำ: พันธบัตร ตั๋วเงินคลัง หุ้นกู้ เงินฝากธนาคาร</div></div>
          <button className="close-btn" onClick={onClose} aria-label="ปิด"><Icon name="close" /></button>
        </div>
        <form className="modal-body" onSubmit={submit}>
          <IvField label="รายการลงทุนที่ใช้ค้ำ" required>
            <select className="cfg-input" value={f.investmentNo} disabled={!!editRec} onChange={(e) => set('investmentNo', e.target.value)}>
              <option value="">— เลือกรายการลงทุน —</option>
              {picks.map(p => <option key={p.id} value={p.id}>{p.id} · {p.securityName}</option>)}
            </select><E k="investmentNo" />
            {picks.length === 0 && <div className="muted" style={{ fontSize: 11, marginTop: 4 }}>ยังไม่มีรายการลงทุนที่ถือครอง/อนุมัติแล้วให้เลือก</div>}
            {cur && <div className="muted" style={{ fontSize: 11, marginTop: 4 }}>เงินลงทุน {window.iclMoney(cur.investAmount)} บาท{window.ivIsInstallment && window.ivIsInstallment(cur) ? ' · รายการทยอยคืนเงินต้น หน้าตั๋วคงเหลือ ' + window.iclMoney(window.ivPrincipalState(cur).balance) + ' บาท (ภาระค้ำเทียบกับหน้าตั๋วคงเหลือ)' : ''}</div>}
          </IvField>
          <div className="iv-form-grid c2" style={{ marginTop: 12 }}>
            <IvField label="วงเงินหน้าตั๋ว (บาท)" required><IvMoneyInput value={f.limitFace} onChange={setFace} /><E k="limitFace" /></IvField>
            <IvField label="วันที่ค้ำ" required><ThaiDateField value={f.date} onChange={(v) => set('date', v)} /><E k="date" /></IvField>
            <IvField label="วงเงินค้ำ (ร้อยละของวงเงินหน้าตั๋ว)" required hint="กรอกร้อยละหรือบาทอย่างใดอย่างหนึ่ง อีกช่องคำนวณให้"><div className="lt-num-wrap"><input className="cfg-input mono" type="number" min="0" max="100" step="0.01" style={{ textAlign: 'right' }} value={f.pct} onChange={(e) => setPct(e.target.value)} /><span className="lt-suffix">%</span></div><E k="pct" /></IvField>
            <IvField label="วงเงินค้ำ (บาท)" required><IvMoneyInput value={f.amount} onChange={setAmt} /><E k="amount" /></IvField>
          </div>
          <IvField label="หมายเหตุ"><input className="cfg-input" value={f.note} onChange={(e) => set('note', e.target.value)} /></IvField>
          <div style={{ display: 'flex', gap: 8, marginTop: 18 }}>
            <button type="button" className="btn" style={{ flex: 1, justifyContent: 'center' }} onClick={onClose}>ยกเลิก</button>
            <button type="submit" className="btn primary" style={{ flex: 1, justifyContent: 'center' }}><Icon name="check" /> {editRec ? 'บันทึกการแก้ไข' : 'บันทึกภาระค้ำประกัน'}</button>
          </div>
        </form>
      </div>
    </>
  );
}

function GuaranteePage({ onToast, canEdit = true, denied = false }) {
  const [d, setD] = useState({ state: 'loading', list: [], msg: '' });
  const F0 = { q: '', status: '' };
  const [f, setF] = useState(F0); const [qf, setQf] = useState(F0);
  const [form, setForm] = useState(null); const [cancel, setCancel] = useState(null); const [page, setPage] = useState(1);
  const load = () => {
    setD(x => ({ ...x, state: 'loading' }));
    setTimeout(() => { try { setD({ state: 'ok', list: window.iclRead(IGU_KEY, iguSeed), msg: '' }); } catch (e) { setD(x => ({ ...x, state: 'error', msg: e.message })); } }, 250);
  };
  useEffect(load, []);
  const persist = (list) => { setD(x => ({ ...x, list })); window.iclWrite(IGU_KEY, list); };

  if (denied) return <div className="cfg-srch-std"><window.IclStateBox kind="denied" /></div>;
  if (d.state === 'loading') return <div className="cfg-srch-std"><window.IclStateBox kind="loading" /></div>;
  if (d.state === 'error') return <div className="cfg-srch-std"><window.IclStateBox kind="error" text={d.msg} onRetry={() => { try { localStorage.removeItem(IGU_KEY); } catch (e) {} load(); }} /></div>;

  const nameOf = (no) => { const p = iguPortOf(no); return p ? p.securityName : no; };
  const shown = d.list.filter(r => {
    if (qf.status && r.status !== qf.status) return false;
    if (!qf.q.trim()) return true;
    const n = qf.q.toLowerCase();
    return [r.investmentNo, nameOf(r.investmentNo)].some(v => String(v ?? '').toLowerCase().includes(n));
  });
  const pages = Math.max(1, Math.ceil(shown.length / IGU_PAGE)); const pg = Math.min(page, pages);
  const rowsView = shown.slice((pg - 1) * IGU_PAGE, pg * IGU_PAGE);
  const act = d.list.filter(r => r.status === 'ACTIVE');

  const submit = (rec) => {
    if (form.editRec) { persist(d.list.map(r => r.id === form.editRec.id ? { ...r, ...rec, amount: String(rec.amount), } : r)); onToast && onToast('บันทึกการแก้ไขภาระค้ำประกันแล้ว'); }
    else { persist([{ ...rec, id: 'EN-' + window.iclPad(d.list.length + 1, 3), status: 'ACTIVE' }].concat(d.list)); onToast && onToast('บันทึกภาระค้ำประกันแล้ว — รายการนี้จะถูกห้ามขาย/ไถ่ถอนตามกติกา'); }
    setForm(null);
  };

  return (
    <div className="cfg-srch-std" data-screen-label="ภาระค้ำประกัน">
      <div className="page-actions">
        <div>
          <h1 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>ภาระค้ำประกัน</h1>
          <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>บันทึกตราสาร (พันธบัตร ตั๋วเงินคลัง หุ้นกู้ เงินฝากธนาคาร) ที่ใช้ค้ำประกัน พร้อมวงเงินหน้าตั๋วและวงเงินค้ำ — รายการที่ค้ำอยู่ขาย/ไถ่ถอนไม่ได้</div>
        </div>
        <span className="spacer" />
        {canEdit && <button className="btn primary sm" onClick={() => setForm({})}><Icon name="plus" /> เพิ่มภาระค้ำประกัน</button>}
      </div>
      <div className="summary-row dmd-kpis" style={{ gridTemplateColumns: 'repeat(3, 1fr)', marginTop: 0 }}>
        <IvStat label="รายการที่ค้ำอยู่" value={act.length + ' รายการ'} accent />
        <IvStat label="วงเงินหน้าตั๋วที่ค้ำอยู่" value={window.iclMoney(act.reduce((a, r) => a + window.iclNum(r.limitFace), 0)) + ' บาท'} />
        <IvStat label="วงเงินค้ำรวม" value={window.iclMoney(act.reduce((a, r) => a + window.iclNum(r.amount), 0)) + ' บาท'} tone="warning" />
      </div>
      <div className="search-card">
        <IvCfgToolbar q={f.q} onQ={(v) => setF(s => ({ ...s, q: v }))} placeholder="ค้นหาเลขที่รายการลงทุน, ชื่อหลักทรัพย์..."
          onSearch={() => { setQf(f); setPage(1); }} onReset={() => { setF(F0); setQf(F0); setPage(1); }} count={shown.length} total={d.list.length}>
          <select className="filter-select" value={f.status} onChange={(e) => setF(s => ({ ...s, status: e.target.value }))}><option value="">ทุกสถานะ</option>{Object.entries(IGU_ST).map(([k, v]) => <option key={k} value={k}>{v.l}</option>)}</select>
        </IvCfgToolbar>
        <div className="table-wrap"><div className="table-scroll"><table className="tbl" style={{ minWidth: 960 }}>
          <thead><tr><th>รายการลงทุน</th><th>ประเภท</th><th className="right">วงเงินหน้าตั๋ว</th><th className="right">วงเงินค้ำ (%)</th><th className="right">วงเงินค้ำ (บาท)</th><th className="center">วันที่ค้ำ</th><th className="center">สถานะ</th><th className="center" style={{ width: 170 }}>จัดการ</th></tr></thead>
          <tbody>
            {d.list.length === 0 && <tr><td colSpan="8" className="empty-state" style={{ padding: 28 }}>— ยังไม่มีภาระค้ำประกัน กด “เพิ่มภาระค้ำประกัน” เพื่อเริ่มต้น —</td></tr>}
            {d.list.length > 0 && rowsView.length === 0 && <tr><td colSpan="8" className="empty-state" style={{ padding: 28 }}>— ไม่พบรายการตามเงื่อนไข —</td></tr>}
            {rowsView.map(r => { const p = iguPortOf(r.investmentNo); return (
              <tr key={r.id} className={r.status === 'CANCELLED' ? 'dat-off' : undefined}>
                <td><div className="lt-row-name">{nameOf(r.investmentNo)}</div><div className="lt-row-note muted mono">{r.investmentNo}</div></td>
                <td>{p ? <IvAssetBadge code={p.assetTypeCode} showName={false} /> : '—'}</td>
                <td className="right mono">{window.iclMoney(r.limitFace)}</td><td className="right mono">{window.iclNum(r.pct)}%</td><td className="right mono">{window.iclMoney(r.amount)}</td>
                <td className="center mono">{window.fmt.date(r.date)}</td>
                <td className="center"><span className={"pill " + IGU_ST[r.status].pill}>{IGU_ST[r.status].l}</span>{r.status === 'CANCELLED' && <div className="muted" style={{ fontSize: 10 }}>{window.fmt.date(r.cnclAt)} · {r.cnclBy}</div>}</td>
                <td className="center" style={{ whiteSpace: 'nowrap' }}>{r.status === 'ACTIVE' && canEdit ? <><IvRowEditBtn onClick={() => setForm({ editRec: r })} />{' '}<button className="btn sm ex-row-btn" onClick={() => setCancel(r)}>ยกเลิกการค้ำ</button></> : <span className="muted" style={{ fontSize: 11 }}>{r.note}</span>}</td>
              </tr>); })}
          </tbody>
        </table></div></div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 10, fontSize: 12 }}>
          <span className="muted">แสดง {shown.length ? (pg - 1) * IGU_PAGE + 1 : 0}–{Math.min(pg * IGU_PAGE, shown.length)} จาก {shown.length} รายการ · หน้าละ {IGU_PAGE} รายการ</span><span style={{ flex: 1 }} />
          <button className="btn sm" disabled={pg <= 1} onClick={() => setPage(pg - 1)}>‹ ก่อนหน้า</button><span>หน้า {pg} / {pages}</span><button className="btn sm" disabled={pg >= pages} onClick={() => setPage(pg + 1)}>ถัดไป ›</button>
        </div>
      </div>
      {form && <IguForm editRec={form.editRec} onClose={() => setForm(null)} onSubmit={submit} list={d.list} />}
      {cancel && <window.IclReasonModal title="ยกเลิกการค้ำ" sub={nameOf(cancel.investmentNo)} okLabel="ยืนยันยกเลิกการค้ำ" desc="หลังยกเลิก รายการลงทุนนี้ขายหรือไถ่ถอนได้ตามปกติ" onClose={() => setCancel(null)}
        onOk={({ reason }) => { persist(d.list.map(r => r.id === cancel.id ? { ...r, status: 'CANCELLED', cnclAt: window.iclToday(), cnclBy: window.IV_USER, note: reason } : r)); setCancel(null); onToast && onToast('ยกเลิกการค้ำเรียบร้อยแล้ว'); }} />}
    </div>
  );
}

// ให้หน้าขาย/ไถ่ถอน/ปิดบัญชีอ่านภาระค้ำจากข้อมูลชุดเดียวกัน
window.iguLoad = () => window.iclRead(IGU_KEY, iguSeed);
Object.assign(window, { GuaranteePage });
})();
