// ════════════════════════════════════════════════════════════════════
//  ระบบงานการเงินการลงทุน › นำเข้า — ขั้นย้ายยอดยกมา (แบบที่ 2 ของการนำเข้า · ลำดับ 18)
//  วันตัดยอด · ผลตรวจรายแถว · ผู้ยืนยัน (คนละคนกับผู้นำเข้า) · กระทบยอด · เสร็จสิ้น · ยกเลิกทั้งรอบ
//  รายการที่ย้ายมาเป็น “ถือครอง” ทันที ไม่ผ่านอนุมัติทีละรายการ · ข้อมูลตัวอย่างทั้งหมด
// ════════════════════════════════════════════════════════════════════
(function () {
const { useState, useMemo } = React;

// รอบ 6 (FND-4886): ผู้นำเข้าทำถึงขั้น "ส่งขอยืนยัน" · ผู้ยืนยันเป็นผู้ใช้อีกคนที่เข้าสู่ระบบมากดยืนยันเอง (ต้องมีสิทธิ์อนุมัติ · ไม่ใช่ผู้นำเข้า) แล้วรายการจึงเป็น "ถือครอง"
const OB_STEPS = ['ตั้งต้นรอบ', 'ผลตรวจรายแถว', 'กระทบยอด', 'ส่งขอยืนยัน'];
// แถวนำเข้ามี "ดอกเบี้ยรับถึงวันที่" (ใช้คิดดอกเบี้ยค้างรับ) และ "แหล่งเงิน" (ใช้ตรวจเพดานแหล่งเงิน)
const OB_ROWS = [
  { n: 1, ref: 'OLD-0001', name: 'หุ้นกู้ตัวอย่าง ก', type: 'DEBENTURE', amount: 30000000, rate: 3.65, maturity: '2027-01-15', accruedTo: '2026-01-15', fund: 'ทุนดำเนินงาน', issues: [] },
  { n: 2, ref: 'OLD-0002', name: 'พันธบัตรตัวอย่าง ข', type: 'GOVBOND', amount: 50000000, rate: 2.5, maturity: '2028-03-01', accruedTo: '2026-03-01', fund: 'ทุนดำเนินงาน', issues: [] },
  { n: 3, ref: 'OLD-0003', name: 'เงินฝากประจำตัวอย่าง ค', type: 'DEPOSITBANK', amount: 12000000, rate: 1.75, maturity: '2026-12-20', accruedTo: '2026-03-20', fund: 'ทุนดำเนินงาน', issues: [] },
  { n: 4, ref: 'OLD-0004', name: 'กองทุนรวมตัวอย่าง ง', type: 'MUTUALFUND', amount: 8000000, rate: '', maturity: '', accruedTo: '', fund: 'ทุนดำเนินงาน', issues: [] },
  { n: 5, ref: 'OLD-0005', name: 'ตั๋วแลกเงินตัวอย่าง จ', type: 'BILLBANK', amount: 5000000, rate: 2.1, maturity: '2026-02-01', accruedTo: '2025-12-01', fund: 'ทุนดำเนินงาน', issues: ['วันครบกำหนดอยู่ก่อนวันตัดยอด'] },
  { n: 6, ref: 'OLD-0006', name: 'หุ้นกู้ตัวอย่าง ฉ', type: 'XXXX', amount: 7000000, rate: 4.2, maturity: '2029-06-30', accruedTo: '', fund: '', issues: ['ไม่พบประเภทสินทรัพย์ XXXX ในค่าคงที่'] },
  // รอบ 13 (BR-INV-092): รายการทยอยคืนเงินต้น — ไฟล์ยกมาต้องมี วิธีคืนต้น · หน้าตั๋ว · ต้นคงเหลือ ณ วันตัดยอด · งวดเงินต้นที่ยังไม่รับ (ผลรวมงวด = ต้นคงเหลือ) · ยอด (amount) = ราคาทุนคงเหลือ (ใช้กระทบยอดบัญชี)
  //  แถว 7 ผ่าน (รับต้นไปแล้ว 5,000,000 เก็บเป็นแถวรับเงินต้น "ยอดยกมา" 1 แถว · ไฟล์ระบุราคาทุนคงเหลือ) · แถว 8 ไม่ผ่าน (ผลรวมงวดที่เหลือไม่เท่าต้นคงเหลือ) — ข้อมูลสมมติ
  { n: 7, ref: 'OLD-0007', name: 'หุ้นกู้ตัวอย่างทยอยคืนต้น ช (ข้อมูลสมมติ)', type: 'DEBENTURE', amount: 15075000, rate: 3.0, maturity: '2028-01-15', accruedTo: '2026-01-15', fund: 'ทุนดำเนินงาน', issues: [],
    repay: 'INSTALLMENT', face: 20000000, balance: 15000000, costFromFile: true, prin: [{ date: '2027-01-15', amount: 5000000 }, { date: '2027-07-15', amount: 5000000 }, { date: '2028-01-15', amount: 5000000 }] },
  { n: 8, ref: 'OLD-0008', name: 'หุ้นกู้ตัวอย่างทยอยคืนต้น ซ (ข้อมูลสมมติ)', type: 'DEBENTURE', amount: 9000000, rate: 3.2, maturity: '2028-06-30', accruedTo: '2026-06-30', fund: 'ทุนดำเนินงาน', issues: [],
    repay: 'INSTALLMENT', face: 10000000, balance: 9000000, costFromFile: false, prin: [{ date: '2027-06-30', amount: 4000000 }, { date: '2028-06-30', amount: 4000000 }] },
];
// ประเภทที่รองรับการทยอยคืนเงินต้น (พันธบัตร · หุ้นกู้) ตามค่าตั้งของประเภทสินทรัพย์
const OB_INST_OK = ['DEBENTURE', 'GOVBOND'];
const obR2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
// ตรวจรายการทยอยคืนเงินต้นของแถวยกมา — คืนรายการปัญหา (ว่าง = ผ่าน)
function obInstIssues(r, cutoff) {
  if (r.repay !== 'INSTALLMENT') return [];
  if (!OB_INST_OK.includes(r.type)) return ['ประเภทสินทรัพย์นี้ไม่รองรับการทยอยคืนเงินต้น'];
  const ps = r.prin || [];
  if (!(r.face > 0) || !(r.balance > 0) || ps.length === 0) return ['รายการทยอยคืนเงินต้นต้องมีหน้าตั๋ว ต้นคงเหลือ และงวดเงินต้นที่ยังไม่รับ'];
  const out = [];
  if (r.balance > r.face + 0.005) out.push('ต้นคงเหลือมากกว่าหน้าตั๋ว');
  const sum = obR2(ps.reduce((a, x) => a + Number(x.amount || 0), 0));
  if (Math.abs(sum - r.balance) > 0.005) out.push('ผลรวมงวดเงินต้นที่เหลือ ' + ivxMoney(sum) + ' ไม่เท่าต้นคงเหลือ ' + ivxMoney(r.balance));
  if (ps.some(x => !x.date || !(Number(x.amount) > 0))) out.push('งวดเงินต้นทุกงวดต้องมีวันที่และจำนวนเงินมากกว่า 0');
  if (new Set(ps.map(x => x.date)).size !== ps.length) out.push('วันที่งวดเงินต้นซ้ำกัน');
  if (ps.some(x => x.date && x.date <= cutoff)) out.push('งวดเงินต้นที่ยังไม่รับต้องมีวันที่หลังวันตัดยอด');
  const last = ps.map(x => x.date).filter(Boolean).sort().pop();
  if (r.maturity && last && last !== r.maturity) out.push('งวดเงินต้นสุดท้ายต้องตรงวันครบกำหนด');
  return out;
}
const OB_SEED = [
  { id: 'MIG-2570-001', cutoff: '2026-03-31', file: 'ยอดยกมา_ตัวอย่าง.csv', rows: 3, total: 92000000, importer: 'จันทร์เพ็ญ มาลี', confirmer: 'ประภาส ทองสุข', confirmedAt: '2026-04-02 10:15', status: 'DONE', at: '2026-04-02', used: true, note: 'กระทบยอดตรงกับงบทดลอง ณ 31 มี.ค.', cancelReason: '' },
  { id: 'MIG-2570-002', cutoff: '2026-04-30', file: 'ยอดยกมา_ทดสอบ.csv', rows: 2, total: 15000000, importer: 'วิชัย ใจดี', confirmer: '', status: 'CANCELLED', at: '2026-05-03', used: false, note: '', cancelReason: 'นำเข้าผิดไฟล์ — ใช้ไฟล์ฉบับเดือนมีนาคม' },
  { id: 'MIG-2570-003', cutoff: '2026-05-31', file: 'ยอดยกมา_พฤษภาคม_ตัวอย่าง.csv', rows: 4, total: 100000000, importer: 'วิชัย ใจดี', confirmer: '', status: 'WAIT', at: '2026-06-02', used: false, note: 'ยอดตรงกับงบทดลอง ณ 31 พ.ค. (ตัวอย่าง)', cancelReason: '' },
];
const OB_STATUS = { DRAFT: { l: 'กำลังทำ', c: 'info' }, WAIT: { l: 'รอผู้ยืนยัน', c: 'warn' }, DONE: { l: 'เสร็จสิ้น', c: 'ok' }, CANCELLED: { l: 'ยกเลิกแล้ว', c: 'neutral' } };

function IvOpeningBalancePage({ onToast }) {
  const audit = React.useContext(window.AuditContext || React.createContext({ log: () => {} }));
  const [runs, setRuns] = useState(() => ivxLoad('invest_opening_runs', OB_SEED));
  const [wiz, setWiz] = useState(null);
  const [cancel, setCancel] = useState(null);
  const [blocked, setBlocked] = useState(null);
  const [confirmRun, setConfirmRun] = useState(null);
  const me = window.IV_USER || IVX_USER;                 // ผู้ใช้ที่เข้าสู่ระบบ
  const persist = (n) => { setRuns(n); ivxSave('invest_opening_runs', n); };

  if (wiz) return <ObWizard onExit={() => setWiz(null)} onDone={(rec) => { persist([rec, ...runs]); setWiz(null);
    audit.log({ action: 'create', module: 'การเงินการลงทุน — ย้ายยอดยกมา', target: rec.id, summary: 'ส่งขอยืนยันย้ายยอดยกมา ' + rec.rows + ' รายการ ณ ' + rec.cutoff });
    ivSuccess('ส่งขอยืนยันแล้ว', 'รอบ ' + rec.id + ' รอผู้ใช้อีกคนมายืนยัน — รายการจะเป็น “ถือครอง” หลังยืนยัน'); }} runs={runs} />;

  const askCancel = (r) => { if (r.used) setBlocked(r); else setCancel(r); };
  return (
    <div data-screen-label="หน้าย้ายยอดยกมา">
      <IvxHeader title="ย้ายยอดยกมา" sub="นำเข้ารายการที่ถือครองอยู่เดิมจากระบบ/ไฟล์เดิม — ไม่ต้องรออนุมัติทีละรายการ แต่ต้องกระทบยอดให้ตรง และมีผู้ใช้อีกคนที่มีสิทธิ์เข้าสู่ระบบมากดยืนยัน รายการจึงเป็น “ถือครอง”"
        right={<button className="btn primary sm" onClick={() => setWiz(true)}><Icon name="plus" /> เริ่มรอบย้ายยอดยกมา</button>} />
      <IvSection icon="shares" title="ประวัติรอบย้ายยอดยกมา" count={runs.length}>
        <div className="table-wrap"><div className="table-scroll"><table className="tbl" style={{ minWidth: 1000 }}>
          <thead><tr><th>เลขที่รอบ</th><th>แบบนำเข้า</th><th>วันตัดยอด</th><th>ไฟล์</th><th className="center">รายการ</th><th className="right">ยอดรวม (บาท)</th><th>ผู้นำเข้า / ผู้ยืนยัน</th><th className="center">สถานะ</th><th className="center" style={{ width: 120 }}>จัดการ</th></tr></thead>
          <tbody>
            {runs.map(r => (
              <tr key={r.id} className={r.status === 'CANCELLED' ? 'dat-off' : undefined}>
                <td className="mono">{r.id}</td><td><span className="chip warning"><span className="dot-c" />ย้ายยอดยกมา</span></td><td>{ivxDate(r.cutoff)}</td>
                <td style={{ fontSize: 12 }}>{r.file}</td><td className="center">{r.rows}</td><td className="right mono">{ivxMoney(r.total)}</td>
                <td style={{ fontSize: 12 }}>{r.importer}<div className="muted">{r.confirmer ? 'ยืนยัน: ' + r.confirmer + (r.confirmedAt ? ' · ' + r.confirmedAt : '') : '—'}</div></td>
                <td className="center">{ivxPill(OB_STATUS[r.status].c, OB_STATUS[r.status].l)}{r.cancelReason && <div className="muted" style={{ fontSize: 11 }} title={r.cancelReason}>มีเหตุผลยกเลิก</div>}</td>
                <td className="center">
                  {r.status === 'WAIT' && <button type="button" className="btn sm primary" disabled={r.importer === me}
                    title={r.importer === me ? 'ผู้ยืนยันต้องเป็นผู้ใช้อีกคนที่ไม่ใช่ผู้นำเข้า' : undefined} onClick={() => setConfirmRun(r)}><Icon name="check" size={13} /> ยืนยัน</button>}
                  {(r.status === 'DONE') && <button type="button" className="btn sm ex-row-btn" onClick={() => askCancel(r)}>ยกเลิกทั้งรอบ</button>}
                </td>
              </tr>
            ))}
            {runs.length === 0 && <tr><td colSpan="9" className="empty-state" style={{ padding: 28 }}>— ยังไม่มีรอบย้ายยอดยกมา —</td></tr>}
          </tbody>
        </table></div></div>
      </IvSection>
      <div className="lt-list-foot muted"><Icon name="info" size={12} /> การนำเข้าทั่วไป (รายการเริ่มเป็น “ร่าง” และต้องผ่านการอนุมัติ) ใช้หน้านำเข้าข้อมูลตามเดิม · ยกเลิกทั้งรอบได้ตราบที่ยังไม่มีรายการในรอบนั้นถูกนำไปใช้ต่อ</div>
      {cancel && <ObCancel run={cancel} onClose={() => setCancel(null)} onOk={(reason) => {
        persist(runs.map(r => r.id === cancel.id ? { ...r, status: 'CANCELLED', cancelReason: reason } : r));
        audit.log({ action: 'update', module: 'การเงินการลงทุน — ย้ายยอดยกมา', target: cancel.id, summary: 'ยกเลิกทั้งรอบ: ' + reason }); setCancel(null);
        ivSuccess('ยกเลิกทั้งรอบแล้ว', 'รายการในรอบ ' + cancel.id + ' ถูกถอนออกจากพอร์ตทั้งหมด'); }} />}
      {confirmRun && <IvxConfirm title="ยืนยันย้ายยอดยกมา?" sub={confirmRun.id} okLabel="ยืนยัน" onClose={() => setConfirmRun(null)}
        text={'ยืนยันรอบนี้ในนามของ ' + me + ' (ผู้นำเข้า: ' + confirmRun.importer + ') — ' + confirmRun.rows + ' รายการ ยอดรวม ' + ivxMoney(confirmRun.total) + ' บาท จะเป็น “ถือครอง” ทันที วันเวลายืนยันบันทึกตามเวลาของระบบ'}
        onOk={() => { persist(runs.map(r => r.id === confirmRun.id ? { ...r, status: 'DONE', confirmer: me, confirmedAt: window.ivaStamp ? window.ivaStamp() : ivxToday() } : r));
          audit.log({ action: 'update', module: 'การเงินการลงทุน — ย้ายยอดยกมา', target: confirmRun.id, summary: 'ยืนยันย้ายยอดยกมา โดย ' + me });
          ivSuccess('ยืนยันเรียบร้อยแล้ว', confirmRun.rows + ' รายการ เป็น “ถือครอง” แล้ว'); setConfirmRun(null); }} />}
      {blocked && <IvxInUseModal action="ยกเลิกทั้งรอบ" name={blocked.id} onClose={() => setBlocked(null)}
        items={['รายการ OLD-0001 มีการบันทึกรับผลตอบแทนแล้ว', 'รายการ OLD-0002 ถูกส่งบัญชีแล้ว']} />}
    </div>
  );
}

function ObCancel({ run, onClose, onOk }) {
  const [reason, setReason] = useState(''); const [err, setErr] = useState('');
  return (
    <IvxModal title="ยกเลิกทั้งรอบ?" sub={run.id} icon="info" width={480} onClose={onClose}>
      <div style={{ fontSize: 13, lineHeight: 1.6 }}>รายการทั้ง {run.rows} รายการในรอบนี้จะถูกถอนออกจากพอร์ตลงทุน ทำได้เพราะยังไม่มีรายการในรอบนี้ถูกนำไปใช้ต่อ</div>
      <label className="lt-modal-label" style={{ marginTop: 12 }}>เหตุผลที่ยกเลิก <span className="cfg-required">*</span></label>
      <textarea className="cfg-input" rows={3} value={reason} onChange={(e) => { setReason(e.target.value); setErr(''); }} />
      {err && <div className="dep-error" style={{ marginTop: 8 }}><Icon name="info" size={13} /> {err}</div>}
      <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
        <button type="button" className="btn" style={{ flex: 1, justifyContent: 'center' }} onClick={onClose}>ไม่ยกเลิก</button>
        <button type="button" className="btn" style={{ flex: 1, justifyContent: 'center', background: 'var(--danger)', color: '#fff', borderColor: 'var(--danger)' }} onClick={() => reason.trim() ? onOk(reason.trim()) : setErr('กรุณาระบุเหตุผลที่ยกเลิก')}>ยืนยันยกเลิกทั้งรอบ</button>
      </div>
    </IvxModal>
  );
}

function ObStepper({ step }) {
  return (
    <div style={{ display: 'flex', gap: 6, margin: '0 0 12px', flexWrap: 'wrap' }}>
      {OB_STEPS.map((s, i) => (
        <span key={s} className={"chip " + (i < step ? 'success' : i === step ? 'primary' : '')} style={{ height: 26 }}><span className="dot-c" />{i + 1}. {s}</span>
      ))}
    </div>
  );
}

function ObWizard({ onExit, onDone, runs }) {
  const [step, setStep] = useState(0);
  const [cutoff, setCutoff] = useState('2026-05-31');
  const [file, setFile] = useState('');
  const [recon, setRecon] = useState({ ledger: '', note: '' });
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(false);
  const [fixed, setFixed] = useState(false);
  const rows = (fixed ? OB_ROWS.filter(r => r.n <= 4 || r.n === 7) : OB_ROWS).map(r => ({ ...r, issues: [...r.issues,
    ...(r.maturity && r.maturity < cutoff && !r.issues.length ? ['วันครบกำหนดอยู่ก่อนวันตัดยอด'] : []),
    ...(r.rate !== '' && !r.accruedTo ? ['ไม่มีดอกเบี้ยรับถึงวันที่'] : []),
    ...(!r.fund && !r.issues.length ? ['ไม่ระบุแหล่งเงิน'] : []),
    ...obInstIssues(r, cutoff)] }));
  const bad = rows.filter(r => r.issues.length);
  const good = rows.filter(r => !r.issues.length);
  const fileTotal = good.reduce((s, r) => s + r.amount, 0);
  const instRows = rows.filter(r => r.repay === 'INSTALLMENT');   // รายการทยอยคืนเงินต้นในไฟล์ (แสดงต้นคงเหลือ/แถวยอดยกมา/งวดที่เหลือ)
  const instGood = good.filter(r => r.repay === 'INSTALLMENT');
  const diff = recon.ledger === '' ? null : ivxRound(fileTotal - Number(recon.ledger), 2);
  const importer = window.IV_USER || IVX_USER;
  const next = () => {
    setErr('');
    if (step === 0) { if (!cutoff) return setErr('กรุณาระบุวันตัดยอด'); if (!file) return setErr('กรุณาเลือกไฟล์ยอดยกมา'); setLoading(true); setTimeout(() => { setLoading(false); setStep(1); }, 350); return; }
    if (step === 1) { if (bad.length) return setErr('ยังมี ' + bad.length + ' แถวที่ไม่ผ่านการตรวจ — แก้ไฟล์แล้วนำเข้าใหม่ (ทั้งรอบต้องผ่านทุกแถวจึงไปต่อได้)'); return setStep(2); }
    if (step === 2) { if (recon.ledger === '') return setErr('กรุณากรอกยอดตามบัญชีเพื่อกระทบยอด'); if (diff !== 0) return setErr('ยอดในไฟล์ยังไม่ตรงกับยอดตามบัญชี (ผลต่าง ' + ivxMoney(diff) + ' บาท) — กระทบยอดให้ตรงก่อน'); if (!recon.note.trim()) return setErr('กรุณาบันทึกหมายเหตุการกระทบยอด'); return setStep(3); }
  };
  const finish = () => onDone({ id: 'MIG-2570-' + String(runs.length + 1).padStart(3, '0'), cutoff, file, rows: good.length, total: fileTotal, importer, confirmer: '', status: 'WAIT', at: ivxToday(), used: false, note: recon.note, cancelReason: '' });

  return (
    <div data-screen-label="หน้าย้ายยอดยกมา ขั้นตอน">
      <IvxHeader title="เริ่มรอบย้ายยอดยกมา" sub="ทำทีละขั้น — ยังไม่มีรายการเข้าพอร์ตจนกว่าจะกด “เสร็จสิ้น”" right={<button className="btn sm" onClick={onExit}><Icon name="chevLeft" /> กลับสู่รายการ</button>} />
      <ObStepper step={step} />
      {err && <div className="dep-error" style={{ marginBottom: 10 }}><Icon name="info" size={13} /> {err}</div>}

      {step === 0 && (
        <IvSection icon="upload" title="1. ตั้งต้นรอบ">
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, padding: 4, maxWidth: 760 }}>
            <IvField label="วันตัดยอด" required hint="ยอดตามไฟล์ ณ สิ้นวันนี้ · รายการที่ย้ายมาถือว่าเริ่มถือครองก่อนหรือในวันนี้"><ThaiDateField value={cutoff} onChange={setCutoff} /></IvField>
            <IvField label="ผู้นำเข้า"><div className="dat-read">{importer}</div></IvField>
            <IvField label="ไฟล์ยอดยกมา" required span={2} hint="ไฟล์ .csv หรือ .xlsx ตามแบบนำเข้าของระบบลงทุน">
              <input type="file" accept=".csv,.xlsx" onChange={(e) => { setFile(e.target.files && e.target.files[0] ? e.target.files[0].name : ''); setErr(''); }} />
              {file && <div className="muted" style={{ fontSize: 12, marginTop: 4 }}>เลือกแล้ว: {file}</div>}
              <button type="button" className="btn dashed sm" style={{ marginTop: 6 }} onClick={() => setFile('ยอดยกมา_ตัวอย่าง.csv')}>ใช้ไฟล์ตัวอย่าง (สำหรับทดลองหน้าจอ)</button>
            </IvField>
          </div>
        </IvSection>
      )}
      {step === 1 && (
        <IvSection icon="shares" title="2. ผลตรวจรายแถว" count={rows.length + ' แถว'}>
          <div style={{ display: 'flex', gap: 10, padding: '0 4px 10px', flexWrap: 'wrap' }}>
            <IvStat label="ผ่าน" value={good.length} tone="success" /><IvStat label="ไม่ผ่าน" value={bad.length} tone={bad.length ? 'danger' : undefined} /><IvStat label="ยอดรวมแถวที่ผ่าน (บาท)" value={ivxMoney(fileTotal, 2)} />
          </div>
          {bad.length > 0 && <div className="dat-warn" style={{ margin: '0 4px 10px' }}><Icon name="info" size={14} /><span>มี {bad.length} แถวไม่ผ่าน — ต้องแก้ไฟล์แล้วนำเข้าใหม่ทั้งไฟล์ จึงไปขั้นถัดไปได้</span>
            <button type="button" className="btn dashed sm" style={{ marginLeft: 'auto' }} onClick={() => { setFixed(true); setErr(''); }}>นำเข้าไฟล์ที่แก้แล้ว (ตัวอย่าง)</button></div>}
          <div className="table-wrap"><div className="table-scroll"><table className="tbl" style={{ minWidth: 800 }}>
            <thead><tr><th className="center" style={{ width: 50 }}>แถว</th><th>รหัสเดิม</th><th>รายการ</th><th>ประเภท</th><th className="right">ยอด (บาท)</th><th className="right">อัตรา</th><th>ครบกำหนด</th><th>ดอกเบี้ยรับถึงวันที่</th><th>แหล่งเงิน</th><th>ผลตรวจ</th></tr></thead>
            <tbody>{rows.map(r => (
              <tr key={r.n} style={r.issues.length ? { background: 'rgba(220,53,69,.06)' } : undefined}>
                <td className="center">{r.n}</td><td className="mono">{r.ref}</td><td>{r.name}{r.repay === 'INSTALLMENT' && <div className="muted" style={{ fontSize: 11 }}>ทยอยคืนเป็นงวด</div>}</td><td className="mono">{r.type}</td><td className="right mono">{ivxMoney(r.amount)}{r.repay === 'INSTALLMENT' && <div className="muted" style={{ fontSize: 11 }}>ราคาทุนคงเหลือ</div>}</td>
                <td className="right mono">{r.rate === '' ? '—' : Number(r.rate).toFixed(2) + '%'}</td><td>{r.maturity ? ivxDate(r.maturity) : '—'}</td>
                <td>{r.accruedTo ? ivxDate(r.accruedTo) : '—'}</td><td style={{ fontSize: 12 }}>{r.fund || '—'}</td>
                <td>{r.issues.length ? <span style={{ color: 'var(--danger)', fontSize: 12 }}>{r.issues.join(' · ')}</span> : ivxPill('ok', 'ผ่าน')}</td>
              </tr>))}</tbody>
          </table></div></div>
          {instRows.length > 0 && (
            <div style={{ marginTop: 14 }}>
              <div style={{ fontWeight: 600, fontSize: 13, padding: '0 4px 6px' }}>รายการทยอยคืนเงินต้นในไฟล์ ({instRows.length} รายการ)</div>
              <div className="table-wrap"><div className="table-scroll"><table className="tbl" style={{ minWidth: 900 }}>
                <thead><tr><th>รหัสเดิม</th><th className="right">หน้าตั๋วทั้งฉบับ</th><th className="right">ต้นที่รับแล้ว (แถวยอดยกมา)</th><th className="right">ต้นคงเหลือ ณ วันตัดยอด</th><th className="right">ราคาทุนคงเหลือ</th><th className="center">งวดเงินต้นที่เหลือ</th><th className="right">ผลรวมงวดที่เหลือ</th><th>ผลตรวจ</th></tr></thead>
                <tbody>{instRows.map(r => {
                  const sum = obR2((r.prin || []).reduce((a, x) => a + Number(x.amount || 0), 0));
                  const paid = obR2(r.face - r.balance);
                  const issues = obInstIssues(r, cutoff);
                  return (
                    <tr key={r.n} style={issues.length ? { background: 'rgba(220,53,69,.06)' } : undefined}>
                      <td className="mono">{r.ref}</td><td className="right mono">{ivxMoney(r.face)}</td>
                      <td className="right mono">{paid > 0 ? ivxMoney(paid) : '—'}</td><td className="right mono"><b>{ivxMoney(r.balance)}</b></td>
                      <td className="right mono">{ivxMoney(r.amount)}<div className="muted" style={{ fontSize: 11 }}>{r.costFromFile ? 'ตามที่ไฟล์ระบุ' : 'คิดตามสัดส่วนต้นที่รับแล้ว'}</div></td>
                      <td className="center mono">{(r.prin || []).length} งวด</td><td className="right mono" style={{ color: Math.abs(sum - r.balance) > 0.005 ? 'var(--danger)' : undefined }}>{ivxMoney(sum)}</td>
                      <td style={{ fontSize: 12 }}>{issues.length ? <span style={{ color: 'var(--danger)' }}>{issues.join(' · ')}</span> : ivxPill('ok', 'ผ่าน')}</td>
                    </tr>);
                })}</tbody>
              </table></div></div>
              <div className="muted" style={{ fontSize: 12, padding: '6px 4px 0' }}>ต้นที่รับคืนไปแล้วก่อนวันตัดยอด (หน้าตั๋ว − ต้นคงเหลือ) เก็บเป็นแถวรับเงินต้นชนิด “ยอดยกมา” 1 แถว · ราคาทุนคงเหลือ: ถ้าไฟล์ไม่ระบุ ระบบลดราคาทุนตามสัดส่วนต้นที่รับแล้ว · ผลรวมงวดเงินต้นที่ยังไม่รับต้องเท่าต้นคงเหลือ</div>
            </div>
          )}
        </IvSection>
      )}
      {step === 2 && (
        <IvSection icon="shares" title="3. กระทบยอด">
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 14, padding: 4, maxWidth: 860 }}>
            <IvField label="ยอดรวมตามไฟล์ (แถวที่ผ่าน)"><div className="dat-read mono">{ivxMoney(fileTotal)}</div></IvField>
            <IvField label="ยอดตามบัญชี ณ วันตัดยอด" required hint="จากระบบบัญชี/งบทดลอง"><div className="lt-num-wrap"><input className="cfg-input mono" type="number" style={{ textAlign: 'right' }} value={recon.ledger} onChange={(e) => { setRecon(s => ({ ...s, ledger: e.target.value })); setErr(''); }} /><span className="lt-suffix">บาท</span></div></IvField>
            <IvField label="ผลต่าง"><div className="dat-read mono" style={{ color: diff == null ? undefined : diff === 0 ? 'var(--success)' : 'var(--danger)' }}>{diff == null ? '—' : ivxMoney(diff)} {diff === 0 && '(ตรงกัน)'}</div></IvField>
            <IvField label="หมายเหตุการกระทบยอด" required span={3}><textarea className="cfg-input" rows={3} value={recon.note} onChange={(e) => { setRecon(s => ({ ...s, note: e.target.value })); setErr(''); }} /></IvField>
          </div>
          <div className="muted" style={{ fontSize: 12, padding: '0 4px' }}>ตัวอย่างลองกรอกยอดตามบัญชี {ivxMoney(fileTotal, 2)} เพื่อให้ผลต่างเป็น 0{instGood.length > 0 ? ' · รายการทยอยคืนเงินต้น ' + instGood.length + ' รายการ ใช้ “ราคาทุนคงเหลือ” เทียบกับยอดตามบัญชี' : ''}</div>
        </IvSection>
      )}
      {step === 3 && (
        <IvSection icon="check" title="4. ส่งขอยืนยัน">
          <div style={{ padding: 6, fontSize: 13, lineHeight: 1.8 }}>
            วันตัดยอด <b>{ivxDate(cutoff)}</b> · {good.length} รายการ · ยอดรวม <b>{ivxMoney(fileTotal)}</b> บาท · กระทบยอดตรงกัน{instGood.length > 0 && <> · รวมรายการทยอยคืนเงินต้น {instGood.length} รายการ (ต้นคงเหลือรวม <b>{ivxMoney(instGood.reduce((s, r) => s + r.balance, 0))}</b> บาท)</>}<br />
            ผู้นำเข้า {importer}<br />
            <span className="muted">เมื่อกด “ส่งขอยืนยัน” รอบนี้จะไปรอที่รายการรอบย้ายยอดยกมา — ผู้ใช้อีกคนที่มีสิทธิ์อนุมัติต้องเข้าสู่ระบบมากด “ยืนยัน” เอง (เลือกชื่อแทนไม่ได้) รายการทั้งหมดจึงเป็น “ถือครอง” · ยกเลิกทั้งรอบได้เฉพาะเมื่อยังไม่มีรายการถูกนำไปใช้ต่อ (เช่น รับผลตอบแทน ขาย ส่งบัญชี)</span>
          </div>
        </IvSection>
      )}
      <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
        <button className="btn" disabled={step === 0 || loading} onClick={() => { setStep(step - 1); setErr(''); }}>ย้อนกลับ</button>
        <span className="spacer" />
        {step < 3 ? <button className="btn primary" disabled={loading} onClick={next}>{loading ? 'กำลังตรวจไฟล์…' : 'ถัดไป'}</button>
          : <button className="btn primary" onClick={finish}><Icon name="check" /> ส่งขอยืนยัน</button>}
      </div>
    </div>
  );
}

Object.assign(window, { IvOpeningBalancePage });
})();
