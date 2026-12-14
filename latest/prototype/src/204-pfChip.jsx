// ════════════════════════════════════════════════════════════════════
//  ระบบงานการเงินการลงทุน › การทำงาน — ทะเบียนพอร์ตลงทุน
//  รายการสินทรัพย์ลงทุนทั้งหมด ⇄ รายละเอียดรายการ (drill down)
//  ฟังก์ชัน: ค้นหา/กรองตามประเภท·ผู้ออก·แหล่งเงิน·สถานะ·วันครบกำหนด
//           · ดูประวัติ · Export Excel/PDF · Drill down
// ════════════════════════════════════════════════════════════════════

function pfChip(label, active, onClick, count) {
  return (
    <button className={"toolbar-filter filter-chip" + (active ? ' active' : '')} onClick={onClick}>
      {label}{count != null && <span className="count">{count}</span>}
    </button>
  );
}

// หัวข้อ + ปุ่มติดด้านบนเมื่อเลื่อน (แบบเดียวกับลงรับเล่มเช็ค)
const pfSticky = (el) => {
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

// ส่งออก CSV (เปิดใน Excel ได้) — rows = [[หัวคอลัมน์...], [ค่า...]]
function pfDownloadCsv(fileName, rows) {
  const lines = rows.map(r => r.map(v => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"').join(','));
  const blob = new Blob(['﻿' + lines.join('\n')], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = fileName; a.click(); URL.revokeObjectURL(a.href);
}

// ป้าย % เติบโต/เปลี่ยนแปลง แบบมีสี (local — ใช้ในทะเบียนพอร์ต)
function PfDelta({ pct }) {
  const v = Number(pct || 0);
  const tone = v > 0.0001 ? 'success' : v < -0.0001 ? 'danger' : 'muted';
  const ar = v > 0.0001 ? '▲' : v < -0.0001 ? '▼' : '–';
  return <span className={"mp-delta " + tone}><span className="mp-delta-ar">{ar}</span>{Math.abs(v).toFixed(2)}%</span>;
}

// ─── รายละเอียดรายการลงทุน (drill down) ───────────────────────────────

// ─── อนุมัติ / ไม่อนุมัติรายการลงทุน (รายการสถานะ "รออนุมัติ") ─────────
//  ผู้อนุมัติต้องไม่ใช่ผู้ส่งอนุมัติ · ไม่อนุมัติต้องระบุเหตุผล · คณะกรรมการต้องมีครั้งที่ประชุม+วันที่ · ผู้รับมอบอำนาจต้องเลือกจากรายชื่อ
//  อนุมัติ → "ถือครอง" ถ้าวันที่ลงทุนถึงแล้ว · ยังไม่ถึง → "อนุมัติแล้ว"
//  ไม่อนุมัติ → สถานะ "ไม่อนุมัติ" พร้อมเหตุผล
function PfApproveModal({ rec, mode, onClose, onDone }) {
  //  รอบ 6: ผู้อนุมัติ = ผู้ใช้ที่ล็อกอิน (อ่านอย่างเดียว) · วันเวลาอนุมัติ = เวลาระบบ · ผู้รับมอบอำนาจกรองตามประเภท/จำนวนเงิน
  const AUTH = window.ivaAuthorities ? window.ivaAuthorities(rec.assetTypeCode, rec.investAmount) : (window.IV_APPROVAL_AUTHORITIES || []);
  const [authType, setAuthType] = useState('BOARD');      // BOARD = คณะกรรมการดำเนินการ · DELEGATE = ผู้รับมอบอำนาจ
  const [authCode, setAuthCode] = useState('');
  const approver = window.IV_USER;
  const [meetingNo, setMeetingNo] = useState('');
  const [meetingDate, setMeetingDate] = useState('');
  const [docNo, setDocNo] = useState('');
  const decidedAt = ivToday();
  const [reason, setReason] = useState('');
  const [overReason, setOverReason] = useState('');
  const [err, setErr] = useState('');
  const approve = mode === 'approve';
  // ตรวจวงเงิน 2 มิติ ณ ตอนอนุมัติ — ถ้าเกินวงเงินประเภท/เพดานแหล่งเงิน ต้องใส่เหตุผลที่อนุมัติทั้งที่เกิน
  const chk = window.ivLimitCheck({ assetTypeCode: rec.assetTypeCode, fundTag: rec.fundTag, fundTagCode: rec.fundTagCode, investDate: rec.investDate, amount: rec.investAmount, selfId: rec.id });
  const D = window.ThaiDateField;
  const submitter = rec.submittedBy || rec.createdBy || '';
  const dateBox = (v, set) => D ? <D value={v} onChange={set} /> : <input className="cfg-input" type="date" value={v} onChange={(e) => set(e.target.value)} />;
  const submit = () => {
    if (submitter && approver.trim() === submitter.trim()) return setErr('ผู้อนุมัติต้องไม่ใช่ผู้ส่งอนุมัติรายการนี้ (' + submitter + ')');
    if (approve && authType === 'BOARD' && (!meetingNo.trim() || !meetingDate)) return setErr('อนุมัติโดยคณะกรรมการ ต้องระบุครั้งที่ประชุม/มติ และวันที่ประชุม');
    if (approve && authType === 'DELEGATE' && !authCode) return setErr('กรุณาเลือกผู้รับมอบอำนาจ');
    if (!approve && !reason.trim()) return setErr('กรุณาระบุเหตุผลที่ไม่อนุมัติ');
    if (approve && chk.over && !overReason.trim()) return setErr('รายการนี้เกินวงเงิน กรุณาระบุเหตุผลที่อนุมัติทั้งที่เกินวงเงิน');
    const auth = AUTH.find(a => a.code === authCode);
    onDone({ authType, authCode, authName: auth ? auth.name : '', approver: approver.trim(), meetingNo: meetingNo.trim(), meetingDate,
             docNo: docNo.trim(), decidedAt, reason: reason.trim(), overReason: approve && chk.over ? overReason.trim() : '', overs: approve && chk.over ? chk.overs : [] });
  };
  return (
    <>
      <div className="modal-backdrop" />
      <div className="modal-card" role="dialog" aria-modal="true" style={{ width: 560, maxHeight: '92vh', overflowY: 'auto' }}>
        <div className="modal-head">
          <div className="gc-modal-ico"><Icon name={approve ? 'check' : 'close'} /></div>
          <div style={{ minWidth: 0 }}>
            <h2>{approve ? 'อนุมัติรายการลงทุน' : 'ไม่อนุมัติรายการลงทุน'}</h2>
            <div className="muted" style={{ fontSize: 11 }}>{rec.id} · {rec.securityName} · {fmt.money(rec.investAmount || 0, 2)} บาท</div>
          </div>
          <button className="close-btn" onClick={onClose} aria-label="ปิด"><Icon name="close" /></button>
        </div>
        <div className="modal-body">
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <fieldset style={{ gridColumn: '1 / -1', border: 0, padding: 0, margin: 0 }}>
              <legend className="lt-modal-label">อนุมัติโดย <span className="cfg-required">*</span></legend>
              <label style={{ marginRight: 16 }}><input type="radio" name="pf-apv-auth" checked={authType === 'BOARD'} onChange={() => { setAuthType('BOARD'); setErr(''); }} /> คณะกรรมการดำเนินการ</label>
              <label><input type="radio" name="pf-apv-auth" checked={authType === 'DELEGATE'} disabled={AUTH.length === 0} onChange={() => { setAuthType('DELEGATE'); setErr(''); }} /> ผู้รับมอบอำนาจ</label>
              {AUTH.length === 0 && <div className="muted" style={{ fontSize: 11, marginTop: 3 }}>ไม่มีผู้รับมอบอำนาจที่ตรงกับประเภทและจำนวนเงินของรายการนี้ — ต้องให้คณะกรรมการดำเนินการอนุมัติ</div>}
            </fieldset>
            {authType === 'DELEGATE' && (
              <div style={{ gridColumn: '1 / -1' }}>
                <label className="lt-modal-label" htmlFor="pf-apv-auth-code">ผู้รับมอบอำนาจ {approve && <span className="cfg-required">*</span>}</label>
                <select id="pf-apv-auth-code" className="cfg-input" value={authCode} onChange={(e) => { setAuthCode(e.target.value); setErr(''); }}>
                  <option value="">— เลือกผู้รับมอบอำนาจ —</option>
                  {AUTH.map(a => <option key={a.code} value={a.code}>{a.name}</option>)}
                </select>
              </div>
            )}
            <div style={{ gridColumn: '1 / -1' }}>
              <label className="lt-modal-label">ผู้อนุมัติ</label>
              <div className="cfg-input" style={{ display: 'flex', alignItems: 'center', background: '#f5f6f8' }}>{approver} <span className="muted" style={{ marginLeft: 8, fontSize: 11 }}>(ผู้ใช้ที่เข้าสู่ระบบ · วันเวลาอนุมัติบันทึกตามเวลาของระบบ)</span></div>
              <div className="muted" style={{ fontSize: 11, marginTop: 3 }}>ผู้ส่งอนุมัติ: {submitter || '—'} (อนุมัติรายการที่ตนเองส่งไม่ได้)</div>
            </div>
            {authType === 'BOARD' && (<>
              <div>
                <label className="lt-modal-label" htmlFor="pf-apv-meet">ครั้งที่ประชุม / มติที่ {approve && <span className="cfg-required">*</span>}</label>
                <input id="pf-apv-meet" className="cfg-input" value={meetingNo} placeholder="เช่น 12/2569" onChange={(e) => { setMeetingNo(e.target.value); setErr(''); }} />
              </div>
              <div>
                <label className="lt-modal-label">วันที่ประชุม {approve && <span className="cfg-required">*</span>}</label>
                {dateBox(meetingDate, setMeetingDate)}
              </div>
            </>)}
            <div>
              <label className="lt-modal-label" htmlFor="pf-apv-doc">เลขที่หนังสืออนุมัติ</label>
              <input id="pf-apv-doc" className="cfg-input" value={docNo} onChange={(e) => setDocNo(e.target.value)} />
            </div>
            <div style={{ gridColumn: '1 / -1' }}>
              <label className="lt-modal-label" htmlFor="pf-apv-reason">{approve ? 'หมายเหตุ' : 'เหตุผลที่ไม่อนุมัติ'} {!approve && <span className="cfg-required">*</span>}</label>
              <textarea id="pf-apv-reason" className="cfg-input" rows={3} value={reason} onChange={(e) => { setReason(e.target.value); setErr(''); }} />
            </div>
            {approve && chk.over && (
              <div style={{ gridColumn: '1 / -1' }}>
                <div className="ivl-result bad" role="alert" style={{ marginBottom: 8 }}><Icon name="info" size={16} />
                  <div><b>คำเตือน: รายการนี้เกินวงเงิน</b><div className="muted" style={{ fontSize: 11 }}>{chk.overs.map((s, i) => <div key={i}>{s}</div>)}</div></div>
                </div>
                <label className="lt-modal-label" htmlFor="pf-apv-over">เหตุผลที่อนุมัติทั้งที่เกินวงเงิน <span className="cfg-required">*</span></label>
                <textarea id="pf-apv-over" className="cfg-input" rows={2} value={overReason} onChange={(e) => { setOverReason(e.target.value); setErr(''); }} />
              </div>
            )}
            {approve && rec.investDate && rec.investDate > ivToday() && (
              <div className="muted" style={{ gridColumn: '1 / -1', fontSize: 11.5 }}>วันที่ลงทุน {fmt.date(rec.investDate)} ยังมาไม่ถึง — อนุมัติแล้วสถานะเป็น "อนุมัติแล้ว" และเปลี่ยนเป็น "ถือครอง" เมื่อถึงวันที่ลงทุน</div>
            )}
          </div>
          {err && <div className="dep-error" style={{ marginTop: 10 }}><Icon name="info" size={13} /> {err}</div>}
          <div style={{ display: 'flex', gap: 8, marginTop: 18 }}>
            <button type="button" className="btn" style={{ flex: 1, justifyContent: 'center' }} onClick={onClose}>ปิด</button>
            <button type="button" className={'btn ' + (approve ? 'primary' : 'danger')} style={{ flex: 1, justifyContent: 'center' }} onClick={submit}>
              <Icon name={approve ? 'check' : 'close'} /> {approve ? 'ยืนยันอนุมัติ' : 'ยืนยันไม่อนุมัติ'}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}

function PortfolioDetail({ rec, returns, onBack, onToast, onDecide }) {
  const [apvMode, setApvMode] = useState(null);
  const t = window.ivAssetType(rec.assetTypeCode);
  const iss = window.ivIssuer(rec.issuerCode);
  const myReturns = (returns || []).filter(r => r.invId === rec.id)
    .sort((a, b) => (a.dueDate < b.dueDate ? 1 : -1));
  const gain = (rec.currentValue || 0) - (rec.investAmount || 0);
  const isUnitRec = !!(t && t.valuationMode === 'unit');   // เฉพาะประเภทแบบหน่วยที่ประเมินตามราคาตลาด
  const [histOpen, setHistOpen] = useState(false);
  // รอบ 10 (CHG-121): รายการทยอยคืนเงินต้น — หน้าตั๋วทั้งฉบับ / ต้นคงเหลือ / ราคาทุนคงเหลือ
  const isInst = window.ivIsInstallment(rec);
  const pst = isInst ? window.ivPrincipalState(rec, returns) : null;

  const Row =({ k, v, mono }) => (
    <div className="dat-field"><label className="dat-label">{k}</label>
      <div className={"dat-read" + (mono ? ' mono' : '')}>{v}</div></div>
  );

  return (
    <div data-screen-label="หน้ารายละเอียดรายการลงทุน">
      <div className="page-actions dep-open-sticky" ref={pfSticky} style={{ flexWrap: 'wrap' }}>
        <button className="btn sm lrq-back" data-keep-top="" style={{ marginTop: 0 }} title="กลับสู่รายการ" aria-label="กลับสู่รายการ" onClick={onBack}><Icon name="chevLeft" /></button>
        <h1 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>{rec.securityName}</h1>
        <IvPortPill status={rec.status} />
        <span className="spacer" />
        {rec.status === 'pending' && onDecide && (<>
          <button className="btn sm danger" data-keep-top="" onClick={() => setApvMode('reject')}><Icon name="close" /> ไม่อนุมัติ</button>
          <button className="btn sm primary" data-keep-top="" onClick={() => setApvMode('approve')}><Icon name="check" /> อนุมัติ</button>
        </>)}
        <button className="btn sm" data-keep-top="" onClick={() => window.print()}><Icon name="print" /> พิมพ์</button>
        <button className="btn sm" data-keep-top="" onClick={() => {
          pfDownloadCsv('รายการลงทุน_' + rec.id + '.csv', [
            ['เลขที่', 'ประเภทสินทรัพย์', 'หลักทรัพย์', 'รหัส', 'ผู้ออก', 'เงินลงทุน', 'มูลค่าปัจจุบัน', 'อัตราดอกเบี้ย %', 'วันที่ลงทุน', 'วันครบกำหนด', 'แหล่งเงิน', 'สถานะ'],
            [rec.id, t ? t.name : rec.assetTypeCode, rec.securityName, rec.securityCode, iss ? iss.name : '', rec.investAmount, rec.currentValue, rec.couponRate, rec.investDate, rec.maturityDate || '', rec.fundTag, (window.IV_PORT_STATUS[rec.status] || {}).l]]);
          onToast && onToast('ส่งออกรายการลงทุน ' + rec.id + ' เป็นไฟล์ Excel (CSV) แล้ว');
        }}><Icon name="download" /> Export</button>
        <div className="lt-head-meta" style={{ flexBasis: '100%', marginTop: -2, paddingLeft: 42 }}>
          <span className="mono">{rec.id}</span><span className="dot" />
          <span className="mono">{rec.securityCode}</span><span className="dot" />
          <IvAssetBadge code={rec.assetTypeCode} /><span className="dot" />
          <IvFundChip tag={rec.fundTagCode || rec.fundTag} />
        </div>
      </div>

      {/* สรุปมูลค่า */}
      <div className="summary-row dmd-kpis" style={{ gridTemplateColumns: 'repeat(4, 1fr)', marginTop: 0 }}>
        {isInst
          ? <IvStat label="ราคาทุนคงเหลือ" value={fmt.money(pst.costLeft, 2) + ' บาท'} sub={'เงินลงทุนทั้งฉบับ ' + fmt.money(rec.investAmount, 2) + ' · ต้นคงเหลือ ' + fmt.money(pst.balance, 2)} accent />
          : <IvStat label="เงินลงทุน" value={fmt.money(rec.investAmount, 2) + ' บาท'} sub={'ราคาซื้อ ' + (rec.buyPrice || '—')} accent />}
        <IvStat label="มูลค่าปัจจุบัน" value={isUnitRec ? fmt.money(rec.currentValue, 2) + ' บาท' : 'ไม่ได้ประเมิน'}
                sub={rec.status === 'sold' ? 'ขายแล้ว' : isUnitRec ? 'ประเมินตามราคาตลาด ณ ' + fmt.date(rec.marketAsOf || ivToday()) : 'ประเภทนี้แสดงที่เงินลงทุน ไม่ประเมินตามราคาตลาด'} />
        <IvStat label="กำไร/ขาดทุนที่ยังไม่รับรู้" value={isUnitRec ? (gain >= 0 ? '+' : '−') + ' ' + fmt.money(Math.abs(gain), 2) + ' บาท' : '—'}
                tone={isUnitRec ? (gain >= 0 ? 'success' : 'danger') : undefined} sub={isUnitRec && rec.investAmount ? ((gain / rec.investAmount) * 100).toFixed(2) + '%' : '—'} />
        <IvStat label="ดอกเบี้ยค้างรับ" value={fmt.money(rec.accrued, 2) + ' บาท'} sub={rec.couponFreq} tone="warning" />
      </div>

      <div className="dat-cols" style={{ marginTop: 16 }}>
        {/* ข้อมูลหลักทรัพย์ + เงินลงทุน */}
        <div className="search-card dat-section">
          <div className="dat-section-head"><span className="dat-section-ico"><Icon name="info" size={15} /></span>
            <div className="dat-section-title">ข้อมูลหลักทรัพย์และเงินลงทุน</div></div>
          <div className="dat-grid">
            <Row k="ประเภทสินทรัพย์" v={t ? t.name : rec.assetTypeCode} />
            <Row k="กลุ่มสินทรัพย์" v={t ? t.group : '—'} />
            <Row k="ชื่อหลักทรัพย์" v={rec.securityName} />
            <Row k="รหัสหลักทรัพย์" v={rec.securityCode} mono />
            <Row k="ผู้ออกหลักทรัพย์" v={iss ? iss.name : '—'} />
            <Row k="อันดับเครดิต (Rating)" v={rec.rating || '—'} />
            <Row k={isInst ? 'ราคาหน้าตั๋ว (ทั้งฉบับ)' : 'ราคาหน้าตั๋ว'} v={rec.faceValue ? fmt.money(rec.faceValue, 2) + ' บาท' : '—'} mono />
            {isInst && <Row k="วิธีคืนต้น" v="ทยอยคืนเป็นงวด" />}
            {isInst && <Row k="ต้นคงเหลือ (หน้าตั๋วคงเหลือ)" v={fmt.money(pst.balance, 2) + ' บาท · รับเงินต้นแล้ว ' + fmt.money(pst.received, 2) + ' บาท'} mono />}
            {isInst && <Row k="ราคาทุนคงเหลือ" v={fmt.money(pst.costLeft, 2) + ' บาท'} mono />}
            <Row k="จำนวนหน่วย" v={rec.units ? fmt.int(rec.units) + ' หน่วย' : '—'} mono />
            <Row k="ราคาซื้อต่อหน่วย" v={rec.buyPrice ? rec.buyPrice : '—'} mono />
            <Row k="ราคาตลาดล่าสุด" v={<span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              {rec.marketPrice ? rec.marketPrice + (rec.marketAsOf ? '  (ณ ' + fmt.date(rec.marketAsOf) + ')' : '') : '—'}
              {rec.securityCode && <button type="button" className="btn sm" style={{ height: 24, padding: '0 8px', fontSize: 12 }} onClick={() => setHistOpen(true)}><Icon name="history" size={12} /> ประวัติราคา</button>}
            </span>} mono />
            <Row k={isInst ? 'จำนวนเงินลงทุน (ทั้งฉบับ)' : 'จำนวนเงินลงทุน'} v={fmt.money(rec.investAmount, 2) + ' บาท'} mono />
            {rec.faceValue > 0 && (() => { const df = rec.faceValue - (rec.investAmount || 0);
              return <Row k="ส่วนต่าง (หน้าตั๋ว − ราคาซื้อ)" v={(df < 0 ? '−' : '') + fmt.money(Math.abs(df), 2) + ' บาท' + (df > 0 ? ' · ส่วนลดรับ' : df < 0 ? ' · ส่วนเกินมูลค่า' : '')} mono />; })()}
          </div>
        </div>

        {/* ผลตอบแทน + วันสำคัญ */}
        <div className="search-card dat-section">
          <div className="dat-section-head"><span className="dat-section-ico"><Icon name="calendar" size={15} /></span>
            <div className="dat-section-title">ผลตอบแทนและวันสำคัญ</div></div>
          <div className="dat-grid">
            <Row k="อัตราดอกเบี้ย" v={rec.couponRate ? rec.couponRate + '%' : '—'} mono />
            <Row k="อัตราผลตอบแทน (Yield)" v={rec.yieldRate ? rec.yieldRate + '%' : '—'} mono />
            <Row k="รอบจ่ายดอกเบี้ย" v={rec.couponFreq} />
            <Row k="รับดอกเบี้ยครั้งถัดไป" v={rec.nextCouponDate ? fmt.date(rec.nextCouponDate) : '—'} />
            <Row k="วันที่เริ่มลงทุน" v={fmt.date(rec.startDate)} />
            <div className="dat-field"><label className="dat-label">วันที่ครบกำหนด</label>
              <div className="dat-read"><IvMaturityTag iso={rec.maturityDate} /></div></div>
            <Row k="แหล่งเงิน / Tag" v={(window.ivFundTag(rec.fundTagCode || rec.fundTag) || {}).tag || rec.fundTag || '—'} />
            {rec.overLimitReason && <Row k="เหตุผลที่อนุมัติทั้งที่เกินวงเงิน" v={rec.overLimitReason + (rec.overLimitWarn && rec.overLimitWarn.length ? ' (' + rec.overLimitWarn.join(' · ') + ')' : '')} />}
            <Row k="ผู้รับผิดชอบ" v={rec.owner} />
            <Row k="ผู้อนุมัติ" v={rec.approver ? rec.approver + (rec.approvedAt ? ' · ' + fmt.date(rec.approvedAt) : '') + (rec.approvalRef ? ' · ' + rec.approvalRef : '') : '—'} />
            {rec.rejectReason && <Row k="เหตุผลที่ไม่อนุมัติ" v={rec.rejectReason} />}
          </div>
        </div>
      </div>

      {/* ตารางรับผลตอบแทนของรายการนี้ */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16, marginTop: 16 }}>
      <IvSection icon="money" title="แผนรับผลตอบแทนของรายการนี้" count={myReturns.length + ' งวด'}>
        {isInst && <div className="muted" style={{ fontSize: 12 }}>รายการนี้ทยอยคืนเงินต้นเป็นงวด · แถว "เงินต้น" คือเงินต้นที่ทยอยคืน · งวดสุดท้ายรับผ่านการไถ่ถอน · ดอกเบี้ยคิดจากต้นคงเหลือ</div>}
        <div className="table-wrap" style={{ marginTop: 4 }}>
          <table className="tbl" style={{ minWidth: 720 }}>
            <thead><tr>
              <th>เลขที่</th><th>ประเภท</th><th className="center">รอบวันที่รับ</th>
              <th className="right">คาดว่าจะรับ</th><th className="right">รับจริง</th><th className="center">สถานะ</th>
            </tr></thead>
            <tbody>
              {myReturns.length === 0 && <tr><td colSpan="6" className="center muted" style={{ padding: 22 }}>— ยังไม่มีแผนรับผลตอบแทน —</td></tr>}
              {myReturns.map(r => (
                <tr key={r.id}>
                  <td className="mono">{r.id}</td>
                  <td>{r.type}</td>
                  <td className="center mono" style={{ fontSize: 11 }}>{fmt.date(r.dueDate)}</td>
                  <td className="right mono">{fmt.money(r.expect, 2)}</td>
                  <td className="right mono">{r.actual != null ? fmt.money(r.actual, 2) : '—'}</td>
                  <td className="center">
                    {r.status === 'received' ? <span className="pill ok">รับแล้ว</span>
                      : r.status === 'overdue' ? <span className="pill bad">เกินกำหนด</span>
                      : <span className="pill warn">รอรับ</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </IvSection>

      {/* เอกสารแนบ */}
      <IvSection icon="attach" title="เอกสารประกอบ" count={(rec.docs || []).length}>
        {window.ErpAttach ? <window.ErpAttach files={rec.docs || []} readOnly emptyText="ไม่มีเอกสารแนบ" /> : <IvDocList docs={rec.docs} />}
      </IvSection>
      </div>
      {histOpen && <IvPriceHistoryModal rec={rec} onClose={() => setHistOpen(false)} />}
      {apvMode && <PfApproveModal rec={rec} mode={apvMode} onClose={() => setApvMode(null)} onDone={(v) => { setApvMode(null); onDecide(rec, apvMode, v); }} />}
    </div>
  );
}

// ─── หน้าหลัก: ทะเบียนพอร์ต ───────────────────────────────────────────
function PortfolioRegisterPage({ onToast }) {
  const [port, setPort] = useState(window.ivLoadPort);
  const [returns] = useState(window.ivLoadReturns);
  const audit = React.useContext(window.AuditContext || React.createContext({ log: () => {} }));
  // อนุมัติ / ไม่อนุมัติ รายการที่รออนุมัติ
  const decide = (rec, mode, v) => {
    const next = port.map(p => p.id !== rec.id ? p : (mode === 'approve'
      ? { ...p, status: (p.investDate && p.investDate > ivToday()) ? 'approved' : 'active', approver: v.approver, approvedAt: v.decidedAt,
          approvalRef: [v.authType === 'BOARD' ? 'มติ ' + v.meetingNo + (v.meetingDate ? ' (' + fmt.date(v.meetingDate) + ')' : '') : v.authName, v.docNo].filter(Boolean).join(' · '),
          approvalAuthType: v.authType, approvalAuthCode: v.authCode, approveNote: v.reason, rejectReason: '',
          overLimitReason: v.overReason || '', overLimitWarn: v.overs || [] }
      : { ...p, status: 'rejected', approver: v.approver, approvedAt: v.decidedAt, approvalRef: v.docNo, rejectReason: v.reason }));
    setPort(next); window.ivSavePort(next);
    audit.log({ action: 'update', module: 'การเงินการลงทุน — ทะเบียนพอร์ตลงทุน', target: rec.id + ' · ' + rec.securityName,
      summary: (mode === 'approve' ? 'อนุมัติ' : 'ไม่อนุมัติ') + 'รายการลงทุน ' + rec.id,
      changes: [{ field: 'สถานะ', before: 'รออนุมัติ', after: mode === 'approve' ? ((rec.investDate && rec.investDate > ivToday()) ? 'อนุมัติแล้ว' : 'ถือครอง') : 'ไม่อนุมัติ' }] });
    const future = rec.investDate && rec.investDate > ivToday();
    onToast && onToast(mode === 'approve' ? `อนุมัติรายการลงทุน ${rec.id} แล้ว — สถานะเป็น${future ? 'อนุมัติแล้ว (ถือครองเมื่อถึงวันที่ลงทุน)' : 'ถือครอง'}` : `ไม่อนุมัติรายการลงทุน ${rec.id} แล้ว`);
  };
  const [openId, setOpenId] = useState(null);
  const PF_F0 = { q: '', type: 'all', issuer: 'all', fund: 'all', status: 'all' };
  const [f, setF] = useState(PF_F0);       // ค่าที่กำลังเลือก (ยังไม่กดค้นหา)
  const [qf, setQf] = useState(PF_F0);     // ค่าที่ใช้กรองจริง
  const [fMaturity, setFMaturity] = useState('all');
  const [sort, setSort] = useState({ k: '', dir: 1 });
  const [page, setPage] = useState(1);
  const setFv = (k, v) => setF(o => ({ ...o, [k]: v }));
  const doSearch = () => { setQf(f); setPage(1); };
  const doReset = () => { setF(PF_F0); setQf(PF_F0); setFMaturity('all'); setPage(1); setSort({ k: '', dir: 1 }); };

  const openRec = port.find(p => p.id === openId);
  if (openRec) return <PortfolioDetail rec={openRec} returns={returns} onBack={() => setOpenId(null)} onToast={onToast} onDecide={decide} />;

  const matchMat = (p, m) => {
    if (m === 'all') return true;
    const d = window.ivDaysToMaturity(p.maturityDate);
    if (m === 'overdue') return d != null && d < 0;
    if (m === '30') return d != null && d >= 0 && d <= 30;
    if (m === '90') return d != null && d >= 0 && d <= 90;
    return true;
  };
  const base = port.filter(p => {
    if (qf.type !== 'all' && p.assetTypeCode !== qf.type) return false;
    if (qf.issuer !== 'all' && p.issuerCode !== qf.issuer) return false;
    if (qf.fund !== 'all') { const fr = window.ivFundTags().find(x => x.code === qf.fund); if (!fr || !window.ivFundTagMatch(p, fr)) return false; }
    if (qf.status !== 'all' && p.status !== qf.status) return false;
    if (qf.q.trim()) {
      const n = qf.q.trim().toLowerCase();
      return p.id.toLowerCase().includes(n) || (p.securityName || '').toLowerCase().includes(n) ||
             (p.securityCode || '').toLowerCase().includes(n);
    }
    return true;
  });
  const MAT_TABS = [{ v: 'all', l: 'ทั้งหมด' }, { v: 'overdue', l: 'เลยกำหนด' }, { v: '30', l: 'ภายใน 30 วัน' }, { v: '90', l: 'ภายใน 90 วัน' }];
  const matCnt = {}; MAT_TABS.forEach(t => { matCnt[t.v] = base.filter(p => matchMat(p, t.v)).length; });
  const filteredRaw = base.filter(p => matchMat(p, fMaturity));
  // เรียงลำดับ (คลิกหัวคอลัมน์) · แบ่งหน้า 20 รายการ
  const sortVal = (p, k) => k === 'maturityDate' ? (p.maturityDate || '9999-99-99') : k === 'id' ? p.id : Number(p[k] || 0);
  const filtered = sort.k ? filteredRaw.slice().sort((a, b) => { const x = sortVal(a, sort.k), y = sortVal(b, sort.k); return (x < y ? -1 : x > y ? 1 : 0) * sort.dir; }) : filteredRaw;
  const PAGE = 20, pages = Math.max(1, Math.ceil(filtered.length / PAGE)), curPage = Math.min(page, pages);
  const pageRows = filtered.slice((curPage - 1) * PAGE, curPage * PAGE);
  const SortTh = ({ k, children, ...rest }) => (
    <th {...rest} aria-sort={sort.k === k ? (sort.dir > 0 ? 'ascending' : 'descending') : 'none'}>
      <button type="button" className="btn ghost sm" style={{ padding: 0, height: 'auto', font: 'inherit', fontWeight: 600 }} onClick={() => setSort(s => s.k === k ? { k, dir: -s.dir } : { k, dir: 1 })}>
        {children}{sort.k === k ? (sort.dir > 0 ? ' ▲' : ' ▼') : ''}
      </button>
    </th>
  );
  const SEL = { width: 200, height: 32, borderRadius: 2, fontSize: 13 };

  // การ์ดสรุปและแถวรวมท้ายตาราง = ตามผลค้นหา/ตัวกรองที่ใช้อยู่
  const active = filtered.filter(p => p.status === 'active');
  const pfCost = (p) => window.ivIsInstallment(p) ? window.ivPrincipalState(p, returns).costLeft : (p.investAmount || 0);   // รอบ 10: ทยอยคืนต้นใช้ราคาทุนคงเหลือ
  const totalInvest = active.reduce((a, p) => a + pfCost(p), 0);
  const totalValue = active.reduce((a, p) => a + (p.currentValue || 0), 0);
  const totalAccrued = active.reduce((a, p) => a + (p.accrued || 0), 0);
  const portGrowth = totalInvest ? ((totalValue - totalInvest) / totalInvest) * 100 : 0;
  const near = port.filter(p => { const d = window.ivDaysToMaturity(p.maturityDate); return p.status === 'active' && d != null && d >= 0 && d <= 30; }).length;

  return (
    <div data-screen-label="หน้าทะเบียนพอร์ตลงทุน">
      <div className="page-actions dep-open-sticky" ref={pfSticky}>
        <div>
          <h1 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>ทะเบียนพอร์ตลงทุน</h1>
          <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>
            สินทรัพย์ลงทุนทั้งหมดของสหกรณ์ — กรองตามประเภท ผู้ออก แหล่งเงิน และวันครบกำหนด พร้อม Drill down รายการ
          </div>
        </div>
        <span className="spacer" />
        <button className="btn sm" data-keep-top="" onClick={() => {
          pfDownloadCsv('ทะเบียนพอร์ตลงทุน.csv', [['เลขที่', 'ประเภท', 'หลักทรัพย์', 'รหัส', 'ผู้ออก', 'เงินลงทุน', 'มูลค่าปัจจุบัน', 'ดอกเบี้ยค้างรับ', 'วันครบกำหนด', 'แหล่งเงิน', 'สถานะ'],
            ...filtered.map(p => { const is = window.ivIssuer(p.issuerCode); return [p.id, p.assetTypeCode, p.securityName, p.securityCode, is ? is.name : '', p.investAmount, p.currentValue, p.accrued, p.maturityDate || '', p.fundTag, (window.IV_PORT_STATUS[p.status] || {}).l]; })]);
          onToast && onToast('ส่งออกทะเบียนพอร์ต ' + filtered.length + ' รายการเป็นไฟล์ Excel (CSV) แล้ว');
        }}><Icon name="download" /> Excel</button>
        <button className="btn sm" data-keep-top="" onClick={() => window.print()}><Icon name="print" /> พิมพ์ / PDF</button>
      </div>

      <div className="summary-row dmd-kpis" style={{ gridTemplateColumns: 'repeat(5, 1fr)', marginTop: 0 }}>
        <IvStat label="มูลค่าพอร์ตปัจจุบัน (ตามผลค้นหา)" value={fmt.money(totalValue, 2) + ' บาท'} sub={active.length + ' รายการถือครอง'} accent />
        <IvStat label="เงินลงทุนรวม (ต้นทุน)" value={fmt.money(totalInvest, 2) + ' บาท'} sub={'ผลต่างจากต้นทุน (ยังไม่รับรู้) ' + fmt.money(totalValue - totalInvest, 2) + ' บาท'} />
        <div className="summary-card">
          <div className="label">% การเติบโตของพอร์ต</div>
          <div className="value" style={{ color: portGrowth >= 0 ? 'var(--success)' : 'var(--danger)' }}>
            <PfDelta pct={portGrowth} />
          </div>
          <div className="sub">มูลค่าตลาดเทียบต้นทุน</div>
        </div>
        <IvStat label="ดอกเบี้ยค้างรับรวม" value={fmt.money(totalAccrued, 2) + ' บาท'} sub="รอรับตามรอบจ่าย" tone="warning" />
        <IvStat label="ใกล้ครบกำหนด (≤30 วัน)" value={near + ' รายการ'} sub="ควรเตรียมประมวลผล" tone={near ? 'danger' : undefined} />
      </div>

      <div className="search-card" style={{ marginTop: 12 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
            <div className="dep-input" style={{ flex: '1 1 300px', minWidth: 300, height: 32, marginTop: 0, boxSizing: 'border-box', background: '#fff', borderRadius: 2 }}>
              <Icon name="search" size={14} />
              <input value={f.q} onChange={(e) => setFv('q', e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') doSearch(); }}
                     placeholder="ค้นหาเลขที่ / ชื่อ / รหัสหลักทรัพย์…" />
            </div>
            <select className="filter-select" aria-label="ประเภทสินทรัพย์" style={SEL} value={f.type} onChange={(e) => setFv('type', e.target.value)}>
              <option value="all">ทุกประเภทสินทรัพย์</option>
              {window.ivAssetTypes().map(t => <option key={t.code} value={t.code}>{t.name}{t.enabled === false ? ' (ปิดใช้งาน)' : ''}</option>)}
            </select>
            <select className="filter-select" aria-label="ผู้ออกหลักทรัพย์" style={SEL} value={f.issuer} onChange={(e) => setFv('issuer', e.target.value)}>
              <option value="all">ทุกผู้ออกหลักทรัพย์</option>
              {window.ivIssuers().map(i => <option key={i.code} value={i.code}>{i.name}{i.enabled === false ? ' (ปิดใช้งาน)' : ''}</option>)}
            </select>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
            <select className="filter-select" aria-label="แหล่งเงิน" style={SEL} value={f.fund} onChange={(e) => setFv('fund', e.target.value)}>
              <option value="all">ทุกแหล่งเงิน</option>
              {window.ivFundTags().map(x => <option key={x.code || x.tag} value={x.code}>{x.tag}{x.enabled === false ? ' (ปิดใช้งาน)' : ''}</option>)}
            </select>
            <select className="filter-select" aria-label="สถานะ" style={SEL} value={f.status} onChange={(e) => setFv('status', e.target.value)}>
              <option value="all">ทุกสถานะ</option>
              {window.IV_PORT_STATUS_ORDER.map(x => <option key={x} value={x}>{window.IV_PORT_STATUS[x].l}</option>)}
            </select>
            <button className="btn primary pa-tb-btn" onClick={doSearch}>ค้นหา</button>
            <button className="btn pa-tb-btn" onClick={doReset}>รีเซ็ต</button>
          </div>
        </div>
        <div className="pc-tabs" style={{ margin: '12px 0' }}>
          {MAT_TABS.map(t => (
            <button key={t.v} className={'pc-tab' + (fMaturity === t.v ? ' active' : '')} onClick={() => setFMaturity(t.v)}>
              {t.l} <span className="pc-tab-count">{matCnt[t.v]}</span>
            </button>
          ))}
        </div>
        <div className="table-wrap"><div className="table-scroll">
          <table className="tbl" style={{ minWidth: 1100 }}>
            <thead>
              <tr>
                <th className="center" style={{ width: 44 }}>ลำดับ</th>
                <SortTh k="id" style={{ width: 104 }}>เลขที่ลงทุน</SortTh>
                <th style={{ width: 62 }}>ประเภท</th>
                <th style={{ minWidth: 150 }}>หลักทรัพย์ / ผู้ออก</th>
                <SortTh k="investAmount" className="right" style={{ width: 120 }}>เงินลงทุน</SortTh>
                <SortTh k="currentValue" className="right" style={{ width: 120 }}>มูลค่าปัจจุบัน</SortTh>
                <th className="center" style={{ width: 84 }} title="อัตราดอกเบี้ย (ดบ.) หรืออัตราผลตอบแทน (Yield) ของรายการ">ผลตอบแทน (%)</th>
                <th className="right" style={{ width: 100 }}>ดบ.ค้างรับ</th>
                <SortTh k="maturityDate" style={{ width: 120 }}>ครบกำหนด</SortTh>
                <th style={{ width: 100 }}>แหล่งเงิน</th>
                <th className="center" style={{ width: 80 }}>สถานะ</th>
                <th className="center" style={{ width: 68 }}>จัดการ</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 && <tr><td colSpan="12" className="center muted" style={{ padding: 32 }}>ไม่พบรายการที่ตรงกับเงื่อนไข</td></tr>}
              {pageRows.map((p, i) => {
                const iss = window.ivIssuer(p.issuerCode);
                const growth = p.investAmount ? ((p.currentValue - p.investAmount) / p.investAmount) * 100 : 0;
                return (
                  <tr key={p.id} className="clickable" tabIndex={0} onClick={() => setOpenId(p.id)}
                      onKeyDown={(e) => { if (e.key === 'Enter') setOpenId(p.id); }}>
                    <td className="center mono">{(curPage - 1) * PAGE + i + 1}</td>
                    <td className="mono">{p.id}</td>
                    <td><IvAssetBadge code={p.assetTypeCode} showName={false} /></td>
                    <td><div className="lt-row-name">{p.securityName}</div>
                      <div className="lt-row-note muted"><span className="mono">{p.securityCode}</span>{iss ? ' · ' + iss.name : ''}</div></td>
                    <td className="right mono">{window.ivIsInstallment(p)
                      ? <>{fmt.money(window.ivPrincipalState(p, returns).costLeft, 2)}<div className="muted" style={{ fontSize: 11 }}>ทุนคงเหลือ · หน้าตั๋วคงเหลือ {fmt.money(window.ivPrincipalState(p, returns).balance, 2)}</div></>
                      : fmt.money(p.investAmount, 2)}</td>
                    <td className="right mono">{p.currentValue ? <>{fmt.money(p.currentValue, 2)}<div style={{ fontSize: 11 }}><PfDelta pct={growth} /></div></> : <span className="muted">—</span>}</td>
                    <td className="center mono" title={p.couponRate ? 'อัตราดอกเบี้ย' : 'อัตราผลตอบแทน (Yield)'}>{p.couponRate ? p.couponRate + '% ดบ.' : (p.yieldRate ? p.yieldRate + '% Yield' : '—')}</td>
                    <td className="right mono">{p.accrued ? fmt.money(p.accrued, 2) : '—'}</td>
                    <td style={{ whiteSpace: 'nowrap' }}>{p.maturityDate ? <IvMaturityTag iso={p.maturityDate} /> : <span className="muted">— ไม่มีกำหนด —</span>}</td>
                    <td>{p.fundTag || p.fundTagCode ? <IvFundChip tag={p.fundTagCode || p.fundTag} /> : <span className="muted">—</span>}</td>
                    <td className="center"><IvPortPill status={p.status} /></td>
                    <td className="center" onClick={(e) => e.stopPropagation()}>
                      <button className="btn sm ex-row-btn fb-act-btn" onClick={() => setOpenId(p.id)}><Icon name="eye" size={13} /> ดู</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
            {filtered.length > 0 && (
              <tfoot><tr>
                <td colSpan="4" className="right">รวมตามผลค้นหา {filtered.length} รายการ</td>
                <td className="right mono"><b>{fmt.money(filtered.reduce((a, p) => a + pfCost(p), 0), 2)}</b></td>
                <td className="right mono"><b>{fmt.money(filtered.reduce((a, p) => a + (p.currentValue || 0), 0), 2)}</b></td>
                <td />
                <td className="right mono"><b>{fmt.money(filtered.reduce((a, p) => a + (p.accrued || 0), 0), 2)}</b></td>
                <td colSpan="4" />
              </tr></tfoot>
            )}
          </table>
        </div></div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 10, fontSize: 12 }}>
          <span className="muted">พบ {filtered.length} จาก {port.length} รายการ · หน้า {curPage}/{pages}</span>
          <span className="spacer" />
          <button className="btn sm" disabled={curPage <= 1} onClick={() => setPage(curPage - 1)} aria-label="หน้าก่อนหน้า"><Icon name="chevLeft" size={12} /></button>
          <button className="btn sm" disabled={curPage >= pages} onClick={() => setPage(curPage + 1)} aria-label="หน้าถัดไป"><Icon name="chevRight" size={12} /></button>
        </div>
      </div>

      <div className="lt-list-foot muted">
        <Icon name="info" size={12} /> กด “ดู” หรือคลิกแถวเพื่อดูรายละเอียดหลักทรัพย์ แผนรับผลตอบแทน และเอกสารประกอบของแต่ละรายการ
      </div>
    </div>
  );
}

Object.assign(window, { PortfolioRegisterPage });
