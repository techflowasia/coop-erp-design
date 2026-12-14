// ════════════════════════════════════════════════════════════════════
//  ระบบเงินฝาก › การทำงาน — ขอปิดการผูกบัญชีเงินฝาก KTB
//  เลือกบัญชี ATM ที่มีอยู่ → ยกเลิกการผูกบัญชีกรุงไทย/ATM
//  โครงหน้าจอเดียวกับหน้าขอเปิดบัญชี ATM
// ════════════════════════════════════════════════════════════════════

const ATM_CLOSE_REASONS = ['สมาชิกขอยกเลิกบริการ ATM', 'บัตร ATM สูญหาย/ชำรุด', 'เปลี่ยนบัญชีผูก ATM', 'ปิดบัญชีเงินฝาก', 'อื่น ๆ'];

function DepAtmClosePage({ onToast }) {
  const audit = React.useContext(window.AuditContext || React.createContext({ log: () => {} }));
  const [accounts, setAccounts] = useState(window.depTxnLoadAccounts);
  // ค้นหาได้เฉพาะบัญชีที่ผูก KTB อยู่ (รวมบัญชีที่ปิดแล้วแต่ยังไม่ยกเลิกการผูก)
  const boundAccs = useMemo(() => accounts.filter(a => window.depAtmBound(a)), [accounts]);
  const whyNotClose = (a) => (window.depAtmBound(a) ? '' : (a.atm && a.atm.status === 'unbound' ? 'ยกเลิกการผูก KTB ไปแล้ว' : 'ยังไม่ได้ผูกบัญชี KTB'));

  const [acc, setAcc] = useState(null);
  window.useEbHist && window.useEbHist({ acct: acc && acc.accNo, label: acc ? acc.accNo + ' · ' + (acc.name || '') : '' });
  const [reason, setReason] = useState('');          // บังคับเลือก
  const [reasonOther, setReasonOther] = useState(''); // กรอกเมื่อเลือก “อื่น ๆ”
  const [note, setNote] = useState('');
  const [slip, setSlip] = useState(null);

  const member = useMemo(
    () => acc ? (window.DEP_TXN_MEMBERS || []).find(m => m.code === acc.member) || null : null,
    [acc]);

  useEffect(() => { setReason(''); setReasonOther(''); setNote(''); setSlip(null); }, [acc && acc.accNo]);

  const bal = window.depAtmBalances(acc);
  const balance = bal.balance;
  const withdrawable = bal.withdrawable;
  const bookBalance = bal.book;
  const certNo = acc?.certNo || (acc ? '—' : '');
  const citizenId = member?.citizenId || '—';
  const atm = acc && acc.atm ? acc.atm : null;
  const ktbAcc = atm && atm.ktbAcc ? atm.ktbAcc : (acc ? '—' : '—');
  const phone = (atm && atm.phone) || member?.phone || (acc ? '—' : '');
  const bound = window.depAtmBound(acc);

  const isOther = reason === 'อื่น ๆ';
  const reasonText = isOther ? ('อื่น ๆ: ' + reasonOther.trim()) : reason;
  const reasonOk = !!reason && (!isOther || !!reasonOther.trim());
  const canSubmit = !!acc && bound && reasonOk;

  const reset = () => { setAcc(null); setReason(''); setReasonOther(''); setNote(''); setSlip(null); };

  const validate = () => {
    if (!acc) { onToast && onToast('กรุณาเลือกบัญชี ATM ที่ต้องการปิดก่อน'); return; }
    if (!reason) { onToast && onToast('กรุณาเลือกเหตุผลการปิดบัญชี ATM'); return; }
    if (isOther && !reasonOther.trim()) { onToast && onToast('กรุณาระบุเหตุผลอื่น ๆ'); return; }
    onToast && onToast('ตรวจสอบข้อมูลครบถ้วน — พร้อมบันทึกคำขอปิดบัญชี ATM');
  };

  const submit = () => {
    if (!canSubmit) { validate(); return; }
    if (window.depAskConfirm) {
      window.depAskConfirm({
        title: 'ยืนยันขอปิดการผูกบัญชีเงินฝาก KTB', okLabel: 'ยืนยันปิดการผูก', tone: 'danger', onOk: doSubmit,
        lines: [['เลขที่บัญชี', acc.accNo], ['ชื่อบัญชี', acc.name], ['บัญชีกรุงไทยที่ยกเลิก', ktbAcc], ['เหตุผล', reasonText]].concat(note.trim() ? [['หมายเหตุ', note.trim()]] : []),
      });
      return;
    }
    doSubmit();
  };
  const doSubmit = () => {
    const reqId = 'ATC' + String(Date.now()).slice(-6);
    const today = new Date().toISOString().slice(0, 10);
    const by = window.depOpsUser ? window.depOpsUser() : '';
    // 1) ยกเลิกการผูกที่บัญชี (เก็บประวัติการผูกเดิมไว้)  2) ลงทะเบียนคำขอ
    const { acc: upd, list } = window.depAtmSaveAcc(acc.accNo, { ...atm, status: 'unbound', unbindReqNo: reqId, unbindDate: today, unbindBy: by, unbindReason: reasonText, unbindNote: note.trim() });
    window.depAtmReqAdd({ id: reqId, kind: 'unbind', accNo: acc.accNo, member: acc.member, name: acc.name, ktbAcc, reason: reasonText, date: today, by, note: note.trim(), at: new Date().toISOString() });
    setAccounts(list);
    audit.log({
      action: 'delete', module: 'เงินฝาก — ขอปิดบัญชี ATM',
      target: `${acc.accNo} · ${acc.name}`,
      summary: `ขอปิดบัญชี ATM (ยกเลิกการผูกบัญชีกรุงไทย ${ktbAcc}) เหตุผล: ${reasonText}`,
      changes: [
        { field: 'สถานะ ATM', before: 'เปิดใช้งาน', after: 'ยกเลิกการผูก ATM' },
        { field: 'บัญชีกรุงไทย', before: ktbAcc, after: '—' },
      ],
    });
    setSlip({
      title: 'คำขอปิดการผูกบัญชีเงินฝาก KTB',
      sub: `เลขที่คำขอ ${reqId} · วันที่ ${fmt.date(new Date().toISOString().slice(0, 10))}`,
      rows: [
        { k: 'เลขที่บัญชี', v: acc.accNo, mono: true },
        { k: 'ชื่อบัญชี', v: acc.name },
        { k: 'ประเภทเงินฝาก', v: acc.type },
        { k: 'บัญชีกรุงไทย (ATM)', v: ktbAcc, mono: true },
        { k: 'สมาชิก', v: `${acc.member} · ${member?.name || acc.name}` },
        { k: 'เบอร์โทร', v: phone, mono: true },
        { k: 'เหตุผลการปิด', v: reasonText },
        { k: 'ยอดคงเหลือ', v: fmt.money(balance, 2) + ' บาท', mono: true },
        { k: 'สถานะ', v: 'ยกเลิกการผูกบัญชี KTB แล้ว', strong: true },
      ],
      foot: 'คำขอนี้จะส่งให้ธนาคารกรุงไทยยกเลิกการผูกบัญชีเพื่อปิดบริการ ATM',
    });
    window.depSuccess({ title: 'บันทึกข้อมูลเรียบร้อยแล้ว', desc: 'บันทึกคำขอปิดการผูกบัญชีเงินฝาก KTB “' + acc.accNo + '” เรียบร้อยแล้ว' });
    if (upd) setAcc(upd);
  };

  return (
    <div data-screen-label="หน้าขอปิดการผูกบัญชีเงินฝาก KTB" className="dep-open">
      <div className="page-actions dep-open-sticky" ref={(el) => {
        if (!el || el.__stk) return; el.__stk = true;
        const sc = el.closest('.main') || window;
        const bc = sc.querySelector ? sc.querySelector('.breadcrumb-bar') : null;
        const topPx = (bc ? bc.offsetHeight : 0) - 16;
        el.style.top = topPx + 'px';
        const on = () => {
          const r = el.getBoundingClientRect(), s = sc.getBoundingClientRect ? sc.getBoundingClientRect() : { top: 0 };
          el.classList.toggle('stuck', (sc.scrollTop || 0) > 4 && Math.abs(r.top - (s.top + topPx + 16)) < 2);
        };
        sc.addEventListener('scroll', on, { passive: true }); on();
      }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>ขอปิดการผูกบัญชีเงินฝาก KTB</h1>
          <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>เลือกบัญชี ATM ที่มีอยู่ เพื่อยกเลิกการผูกบัญชีกรุงไทยและปิดบริการ ATM</div>
        </div>
        <span className="spacer" />
        <div className="dep-open-toolbar">
          <button className="btn sm" data-keep-top="" style={{ justifyContent: 'center' }} disabled={!acc && !reason && !reasonOther && !note && !slip} onClick={reset}>ล้างหน้าจอ</button>
          {slip && <button className="btn sm" data-keep-top="" onClick={() => depPrintSlip(onToast)}><Icon name="print" /> พิมพ์เอกสาร</button>}
          <button className="btn primary sm" data-keep-top="" disabled={!canSubmit} onClick={submit}><Icon name="check" /> บันทึกคำขอปิด ATM</button>
        </div>
      </div>

      {/* 1 · ข้อมูลบัญชีเงินฝาก */}
      <div className="search-card dat-section">
        <DepSecHead icon="wallet" title="ข้อมูลบัญชีเงินฝาก" sub="ค้นหาและเลือกบัญชี ATM ที่ต้องการปิดใช้งาน" />
        <div className="dat-grid g2">
          <DatFieldLite label="เลขที่บัญชี" required>
            <DepAccountSearchField accounts={boundAccs} value={acc} allAccounts={accounts} whyNot={whyNotClose} onlyActive={false}
                              onPick={setAcc} placeholder={boundAccs.length ? 'คลิกเพื่อค้นหาบัญชีที่ผูก KTB อยู่ (' + boundAccs.length + ' บัญชี)…' : 'ยังไม่มีบัญชีที่ผูก KTB'} />
            {acc && !bound && atm && atm.status === 'unbound' && <div className="dep-atm-req">ยกเลิกการผูกแล้ว · คำขอ {atm.unbindReqNo} · {fmt.date(atm.unbindDate)}</div>}
          </DatFieldLite>
          <DatFieldLite label="PB / Cert.">
            <div className="cfg-display-box mono">{certNo || '—'}</div>
          </DatFieldLite>
          <DatFieldLite label="ชื่อบัญชี">
            <div className="cfg-display-box">{acc ? acc.name : '—'}</div>
          </DatFieldLite>
          <DatFieldLite label="ประเภทเงินฝาก">
            <div className="cfg-display-box">{acc ? acc.type : '—'}</div>
          </DatFieldLite>
          <DatFieldLite label="เลขบัตร / Tax ID">
            <div className="cfg-display-box mono">{acc ? citizenId : '—'}</div>
          </DatFieldLite>
          <DatFieldLite label="บัญชีกรุงไทย (ผูก ATM)">
            <div className="cfg-display-box mono">{acc ? ktbAcc : '—'}</div>
          </DatFieldLite>
          <DatFieldLite label="เหตุผลการปิดบัญชี ATM" required>
            <select className="cfg-input" value={reason} disabled={!acc || !bound} onChange={(e) => { setReason(e.target.value); if (e.target.value !== 'อื่น ๆ') setReasonOther(''); }}>
              <option value="">— เลือกเหตุผล —</option>
              {ATM_CLOSE_REASONS.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
            {isOther && (
              <input className={'cfg-input' + (!reasonOther.trim() ? ' cfg-input-error' : '')} style={{ marginTop: 6 }} value={reasonOther} autoFocus
                     disabled={!acc || !bound} onChange={(e) => setReasonOther(e.target.value)} placeholder="ระบุเหตุผลการปิดบัญชี ATM (บังคับ)" maxLength={200} />
            )}
            {acc && bound && !reasonOk && <div className="dep-atm-req">** {isOther ? 'กรุณาระบุเหตุผลอื่น ๆ' : 'จำเป็นต้องเลือกเหตุผลการปิดบัญชี ATM'}</div>}
          </DatFieldLite>
          <DatFieldLite label="หมายเหตุ">
            <input className="cfg-input" value={note} disabled={!acc || !bound}
                   onChange={(e) => setNote(e.target.value)} placeholder="หมายเหตุประกอบคำขอ (ถ้ามี)" />
          </DatFieldLite>
        </div>
      </div>

      {/* 2 · ข้อมูลสมาชิก */}
      <div className="search-card dat-section">
        <DepSecHead icon="members" title="ข้อมูลสมาชิก" sub="ข้อมูลเจ้าของบัญชีและยอดเงิน (ดึงจากบัญชีที่เลือก)" />
        <div className="dat-grid g2">
          <DatFieldLite label="ทะเบียนสมาชิก">
            <div className="cfg-display-box mono">{acc ? acc.member : '—'}</div>
          </DatFieldLite>
          <DatFieldLite label="ชื่อ - นามสกุล">
            <div className="cfg-display-box">{member?.name || acc?.name || '—'}</div>
          </DatFieldLite>
          <DatFieldLite label="สังกัด">
            <div className="cfg-display-box">{member?.dept || acc?.dept || '—'}</div>
          </DatFieldLite>
          <DatFieldLite label="เบอร์โทร">
            <div className="cfg-display-box mono">{acc ? phone : '—'}</div>
          </DatFieldLite>
          <DatFieldLite label="ยอดคงเหลือ">
            <div className="cfg-display-box mono" style={{ textAlign: 'right' }}>{acc ? fmt.money(balance, 2) : '.00'}</div>
          </DatFieldLite>
          <DatFieldLite label="ยอดถอนได้">
            <div className="cfg-display-box mono" style={{ textAlign: 'right' }}>{acc ? fmt.money(withdrawable, 2) : '.00'}</div>
            {acc && <window.DepAtmBalHint b={bal} kind="wd" />}
          </DatFieldLite>
          <DatFieldLite label="ยอดในสมุด">
            <div className="cfg-display-box mono" style={{ textAlign: 'right' }}>{acc ? fmt.money(bookBalance, 2) : '—'}</div>
            {acc && <window.DepAtmBalHint b={bal} kind="book" />}
          </DatFieldLite>
        </div>
      </div>


      {slip && (
        <div className="dep-slip-host">
          <DepSlip {...slip} />
        </div>
      )}
    </div>
  );
}

Object.assign(window, { DepAtmClosePage });
