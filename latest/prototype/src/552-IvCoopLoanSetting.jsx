// ════════════════════════════════════════════════════════════════════
//  ระบบงานการเงินการลงทุน › ค่าคงที่ › ค่าตั้งเงินให้สหกรณ์อื่นกู้
//  (ข้อ 15 ลำดับ 29 · REQ-873 · BR-INV-082) — หน้าเดียว 1 ชุดค่า
//  ลำดับหักเงินที่รับชำระ (ค่าปรับ → ดอกเบี้ย → เงินต้น เปลี่ยนลำดับได้)
//  + อัตราค่าปรับตั้งต้น 4 แบบ (ไม่มีตัวเลขตั้งต้น เว้นว่างได้)
//  ใช้ตัวช่วยกลาง iclXxx จากไฟล์ 450
// ════════════════════════════════════════════════════════════════════
(function () {
const { useState, useEffect } = React;

const ICS_ITEMS = { penalty: 'ค่าปรับ', interest: 'ดอกเบี้ย', principal: 'เงินต้น' };
const ICS_RATES = [
  ['lateRate', 'ชำระล่าช้า', 'ค่าปรับ = เงินต้นของงวดที่ค้าง × อัตรา × จำนวนวันที่ล่าช้า ÷ ฐานวันของรายการลงทุน (ตั้งต้น 365 วัน) เริ่มนับวันถัดจากวันครบกำหนด'],
];
// อัตราค่าปรับอีก 3 ช่อง แสดงแบบล็อก — ยังไม่เปิดใช้ในรอบแรก (DEC-854 · DEC-870 ข้อ 16)
const ICS_LOCKED = [
  ['defaultRate', 'ผิดนัด'],
  ['prepayPartialRate', 'ปิดหนี้ก่อนกำหนด (ชำระบางส่วน)'],
  ['prepayFullRate', 'ปิดหนี้ก่อนกำหนด (ชำระทั้งจำนวน)'],
];
// ลำดับหักชำระตั้งได้ 1–3 ไม่ซ้ำกัน (DEC-837) — เก็บเป็นเลขลำดับของแต่ละรายการ
const icsNos = (s) => ({ penalty: Number(s.penaltyNo) || 1, interest: Number(s.interestNo) || 2, principal: Number(s.principalNo) || 3 });
const icsOrderOf = (s) => { const n = icsNos(s); return ['penalty', 'interest', 'principal'].sort((a, b) => n[a] - n[b]); };
const icsFromNos = (n) => ({ penaltyNo: Number(n.penalty), interestNo: Number(n.interest), principalNo: Number(n.principal) });
const icsNosOk = (n) => { const v = [n.penalty, n.interest, n.principal].map(Number); return v.every(x => [1, 2, 3].includes(x)) && new Set(v).size === 3; };
const icsOrderText = (n) => icsNosOk(n) ? ['penalty', 'interest', 'principal'].sort((a, b) => Number(n[a]) - Number(n[b])).map(k => ICS_ITEMS[k]).join(' → ') : 'ยังไม่ถูกต้อง';

function CoopLoanSettingPage({ onToast, canEdit = true, denied = false }) {
  const [st, setSt] = useState({ state: 'loading', rec: null, msg: '' });
  const [f, setF] = useState(null);
  const [err, setErr] = useState({});
  const [confirm, setConfirm] = useState(false);
  const [discard, setDiscard] = useState(false);
  const load = () => {
    setSt(s => ({ ...s, state: 'loading' }));
    setTimeout(() => { try { const rec = window.iclLoadSetting(); setSt({ state: 'ok', rec, msg: '' }); setF({ nos: icsNos(rec), rates: ICS_RATES.reduce((o, r) => ({ ...o, [r[0]]: rec[r[0]] ?? '' }), {}) }); }
      catch (e) { setSt(s => ({ ...s, state: 'error', msg: e.message })); } }, 250);
  };
  useEffect(load, []);

  if (denied) return <div className="cfg-srch-std"><window.IclStateBox kind="denied" /></div>;
  if (st.state === 'loading' || !f) return st.state === 'error' ? <div className="cfg-srch-std"><window.IclStateBox kind="error" text={st.msg} onRetry={load} /></div> : <div className="cfg-srch-std"><window.IclStateBox kind="loading" /></div>;

  const rec = st.rec;
  const labels = { order: 'ลำดับการหักเงินที่รับชำระ', ...ICS_RATES.reduce((o, r) => ({ ...o, [r[0]]: 'อัตราค่าปรับ' + r[1] }), {}) };
  const beforeV = { order: icsOrderText(icsNos(rec)), ...ICS_RATES.reduce((o, r) => ({ ...o, [r[0]]: rec[r[0]] === '' || rec[r[0]] == null ? '(ไม่ได้ตั้ง)' : rec[r[0]] + '%' }), {}) };
  const afterV = { order: icsOrderText(f.nos) + ' (ลำดับที่ ' + ['penalty', 'interest', 'principal'].map(k => ICS_ITEMS[k] + ' ' + f.nos[k]).join(' · ') + ')', ...ICS_RATES.reduce((o, r) => ({ ...o, [r[0]]: f.rates[r[0]] === '' ? '(ไม่ได้ตั้ง)' : f.rates[r[0]] + '%' }), {}) };
  beforeV.order = beforeV.order + ' (ลำดับที่ ' + ['penalty', 'interest', 'principal'].map(k => ICS_ITEMS[k] + ' ' + icsNos(rec)[k]).join(' · ') + ')';
  const changes = Object.keys(labels).filter(k => beforeV[k] !== afterV[k]).map(k => ({ field: labels[k], before: beforeV[k], after: afterV[k] }));
  const dirty = changes.length > 0;

  const setRate = (k, v) => { setF({ ...f, rates: { ...f.rates, [k]: v } }); setErr(e => ({ ...e, [k]: undefined })); };
  const setNo = (k, v) => { setF({ ...f, nos: { ...f.nos, [k]: Number(v) } }); setErr(e => ({ ...e, order: undefined })); };
  const validate = () => {
    const e = {};
    if (!icsNosOk(f.nos)) e.order = 'ลำดับหักชำระต้องเป็น 1–3 และไม่ซ้ำกัน';
    ICS_RATES.forEach(([k]) => { const v = f.rates[k]; if (v !== '' && (isNaN(Number(v)) || Number(v) < 0)) e[k] = 'อัตราต้องเป็นตัวเลขที่ไม่ติดลบ (หรือเว้นว่าง = ไม่ตั้ง)'; });
    return e;
  };
  const askSave = () => { const e = validate(); setErr(e); if (Object.keys(e).length) return onToast && onToast('ยังบันทึกไม่ได้ — กรุณาแก้ช่องที่มีข้อความสีแดง'); if (!dirty) return onToast && onToast('ไม่มีการเปลี่ยนแปลง'); setConfirm(true); };
  const save = () => {
    const next = { ...rec, ...icsFromNos(f.nos), ...f.rates, updatedBy: window.IV_USER, updatedAt: window.iclToday() };
    window.iclSaveSetting(next); setSt({ ...st, rec: next }); setConfirm(false);
    onToast && onToast('บันทึกค่าตั้งเงินให้สหกรณ์อื่นกู้เรียบร้อยแล้ว');
  };
  const reset = () => { setF({ nos: icsNos(rec), rates: ICS_RATES.reduce((o, r) => ({ ...o, [r[0]]: rec[r[0]] ?? '' }), {}) }); setErr({}); setDiscard(false); };
  const SaveC = window.IvSaveConfirm;

  return (
    <div className="cfg-srch-std" data-screen-label="ค่าตั้งเงินให้สหกรณ์อื่นกู้">
      <div className="page-actions">
        <div>
          <h1 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>ค่าตั้งเงินให้สหกรณ์อื่นกู้</h1>
          <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>ดูลำดับการหักเงินที่รับชำระ และตั้งอัตราค่าปรับชำระล่าช้าตั้งต้นของสัญญาใหม่</div>
        </div>
        <span className="spacer" />
        <button className="btn sm" disabled={!dirty} onClick={() => setDiscard(true)}>คืนค่าเดิม</button>
        <button className="btn primary sm" disabled={!canEdit || !dirty} title={!canEdit ? 'ไม่มีสิทธิ์แก้ไข' : !dirty ? 'ยังไม่มีการเปลี่ยนแปลง' : undefined} onClick={askSave}><Icon name="check" size={14} /> บันทึก</button>
      </div>
      {!canEdit && <div className="dep-error" style={{ marginBottom: 10 }}><Icon name="info" size={13} /> คุณมีสิทธิ์ดูอย่างเดียว</div>}

      <IvSection title="1. ลำดับการหักเงินที่รับชำระ">
        <div className="muted" style={{ fontSize: 12, marginBottom: 10 }}>เมื่อรับเงินจากสหกรณ์ผู้กู้ ระบบหักตามลำดับที่ตั้งไว้ (ตั้งต้น ค่าปรับ → ดอกเบี้ย → เงินต้น) แล้วหักข้ามงวดตามลำดับงวด · เลือกลำดับที่ 1–3 ให้แต่ละรายการโดยไม่ซ้ำกัน · สัญญาที่ออกไปแล้วไม่เปลี่ยนตามการแก้ค่าตั้ง</div>
        <div className="iv-form-grid c2">
          {['penalty', 'interest', 'principal'].map(k => (
            <IvField key={k} label={'ลำดับหัก ' + ICS_ITEMS[k]}>
              <select className="cfg-input" disabled={!canEdit} value={f.nos[k]} onChange={(e) => setNo(k, e.target.value)}>
                {[1, 2, 3].map(n => <option key={n} value={n}>{n}</option>)}
              </select>
            </IvField>
          ))}
        </div>
        {err.order && <div className="dep-error" style={{ marginTop: 6 }}><Icon name="info" size={12} /> {err.order}</div>}
        <div style={{ fontSize: 13, marginTop: 8 }}>ลำดับที่ใช้: <b>{icsOrderText(f.nos)}</b></div>
      </IvSection>

      <IvSection title="2. อัตราค่าปรับตั้งต้น (ใช้กับสัญญาใหม่)">
        <div className="muted" style={{ fontSize: 12, marginBottom: 10 }}>ไม่มีตัวเลขตั้งต้น — เว้นว่างได้ (ยังไม่ตั้ง — ไม่คิดค่าปรับ) · ค่าปรับผิดนัดและค่าปรับปิดหนี้ก่อนกำหนด ยังไม่เปิดใช้ในรอบแรก (ช่องล็อกด้านล่าง) · สัญญาสร้างใหม่จะนำอัตราเหล่านี้ไปเป็นค่าเริ่มต้นและแก้เฉพาะสัญญาได้ · สัญญาที่สร้างไปแล้วไม่เปลี่ยน</div>
        <div className="iv-form-grid c2">
          {ICS_RATES.map(([k, label, hint]) => (
            <IvField key={k} label={'อัตราค่าปรับ' + label} hint={hint}>
              <div className="lt-num-wrap"><input className="cfg-input mono" type="number" min="0" step="0.01" disabled={!canEdit} style={{ textAlign: 'right' }} value={f.rates[k]} placeholder="ไม่ได้ตั้ง" onChange={(e) => setRate(k, e.target.value)} /><span className="lt-suffix">% ต่อปี</span></div>
              {err[k] && <div className="dep-error" style={{ marginTop: 4 }}><Icon name="info" size={12} /> {err[k]}</div>}
            </IvField>
          ))}
          {ICS_LOCKED.map(([k, label]) => (
            <IvField key={k} label={'อัตราค่าปรับ' + label} hint="ยังไม่เปิดใช้ในรอบแรก">
              <div className="lt-num-wrap"><input className="cfg-input mono" disabled style={{ textAlign: 'right' }} value="" placeholder="ยังไม่เปิดใช้ในรอบแรก" readOnly /><span className="lt-suffix">% ต่อปี</span></div>
            </IvField>
          ))}
        </div>
      </IvSection>

      <div className="lt-list-foot muted"><Icon name="info" size={12} /> ดอกเบี้ยคิดตามจำนวนวันจริง ÷ ฐานวันของรายการลงทุน (ตั้งต้น 365 วัน) · วันครบงวดไม่เลื่อนตามวันหยุด · แก้ล่าสุดโดย {rec.updatedBy} เมื่อ {rec.updatedAt}</div>

      {confirm && (SaveC ? <SaveC subtitle="ค่าตั้งเงินให้สหกรณ์อื่นกู้" changes={changes} onOk={save} onClose={() => setConfirm(false)} /> : <window.IclConfirmModal title="บันทึกการเปลี่ยนแปลง?" okLabel="ยืนยันบันทึก" onOk={save} onClose={() => setConfirm(false)}>{changes.map(c => <div key={c.field}>{c.field}: {c.before} → {c.after}</div>)}</window.IclConfirmModal>)}
      {discard && (window.IvDiscardConfirm ? <window.IvDiscardConfirm onKeep={() => setDiscard(false)} onDiscard={reset} /> : null)}
    </div>
  );
}

Object.assign(window, { CoopLoanSettingPage });
})();
