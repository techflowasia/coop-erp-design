// ════════════════════════════════════════════════════════════════════
//  ปิดงานประจำวัน (Close Daily Work)
//  · สรุปเงินสดเข้า–ออกของวัน คำนวณยอดยกไป และตรวจเช็คค้าง รอนำส่ง
//  · ปิดได้เมื่อมีรอบที่เปิดค้างอยู่ (opened && !closed) — ปิดวันละครั้ง
//  · ยอดยกไป → กลายเป็นยอดยกมาของรอบเปิดถัดไป (ผ่าน DaySession)
// ════════════════════════════════════════════════════════════════════
const { useState: dcUseState, useContext: dcUseContext, useMemo: dcUseMemo } = React;

// เช็คค้าง รอนำส่ง (ยังไม่ได้นำส่งธนาคาร ณ สิ้นวัน)
function dcPendingCheques() {
  return [
    { chequeNo: '06700143', bank: 'ธนาคารกรุงไทย', amount: 125000, source: 'เงินฝาก' },
    { chequeNo: '06700145', bank: 'ธนาคารกรุงไทย', amount: 42150, source: 'ค่าใช้จ่าย' },
    { chequeNo: '01200334', bank: 'ธนาคารกสิกรไทย', amount: 50000, source: 'เงินกู้' },
  ];
}

// เงินสดเข้า–ออกของวัน — รวมจากลิ้นชักผู้ทำการ (หน้า "ตรวจสอบเงินสด")
//  ไม่นับยอดเปิดลิ้นชัก และไม่นับรายการ "ควบคุมเงินสด" (โยกเงินภายในระหว่างลิ้นชักกับเงินสดกลาง)
function dcCashFlow(date) {
  const tellers = window.cashTellersLive ? window.cashTellersLive(date) : (window.CASH_TELLERS || []);
  const isInternal = (l) => /เปิดลิ้นชัก|เบิกเงินสดจากสหกรณ์|นำเงินสดเข้าสหกรณ์/.test(String(l || ''));
  const sum = (rows) => (rows || []).filter(r => !isInternal(r.label)).reduce((a, r) => a + Number(r.amount || 0), 0);
  const rows = tellers.filter(t => t.drawer === 'open').map(t => ({ user: t.user, name: t.name, cashIn: sum(t.income), cashOut: sum(t.expense),
    count: (t.income || []).concat(t.expense || []).filter(r => !isInternal(r.label)).length }));
  const r2 = (n) => Math.round(n * 100) / 100;
  return { rows, cashIn: r2(rows.reduce((a, r) => a + r.cashIn, 0)), cashOut: r2(rows.reduce((a, r) => a + r.cashOut, 0)) };
}

function DayCloseWorkspace({ onToast }) {
  const audit = dcUseContext(window.AuditContext || React.createContext({ log: () => {} }));
  const coopName = window.COOP_NAME_FULL || 'สหกรณ์ออมทรัพย์การสื่อสารแห่งประเทศไทย จำกัด';
  const DS = window.DaySession;
  const [st, setSt] = dcUseState(() => DS.status());
  const [confirmClose, setConfirmClose] = dcUseState(false);
  const thd = (iso) => (iso ? fmt.date(iso) : '—');

  const phase = st.phase;                            // fresh | open | closed | prevUnclosed
  const canClose = phase === 'open' || phase === 'prevUnclosed';
  const isClosed = phase === 'closed';

  const pendingCheques = dcUseMemo(dcPendingCheques, []);
  const chequePending = pendingCheques.reduce((a, c) => a + c.amount, 0);

  // ยอดเงินสด: ยกมาจากรอบที่เปิด, เข้า–ออก ของวัน (จากลิ้นชักผู้ทำการ)
  const s = st.session;
  const workDate = s ? s.date : DS.todayISO();
  const flow = dcUseMemo(() => dcCashFlow(workDate), [workDate, st]);
  const carry = s ? s.cashCarry : st.carry;
  const cashIn = flow.cashIn;
  const cashOut = flow.cashOut;
  const carryForward = Math.round((carry + cashIn - cashOut) * 100) / 100;

  const doClose = () => {
    setConfirmClose(false);
    if (!canClose) return;
    const res = DS.close({ cashIn, cashOut, chequePending });
    if (!res.ok) { setSt(DS.status()); return; }
    setSt(DS.status());
    audit.log && audit.log({ action: 'create', module: 'การเงิน — ปิดงานประจำวัน', target: thd(res.session.date), summary: `ยอดยกไป ${fmt.money(res.session.carryForward, 2)} บาท` });
    if (window.depSuccess) window.depSuccess({ title: 'ปิดงานประจำวันเรียบร้อยแล้ว', desc: 'ปิดรอบทำการวันที่ ' + thd(res.session.date),
      lines: [['ยอดยกไป', fmt.money(res.session.carryForward, 2) + ' บาท'], ['เช็คค้างรอนำส่ง', fmt.money(chequePending, 2) + ' บาท']],
      next: 'ยอดยกไปจะเป็นยอดยกมาของการเปิดงานวันถัดไป' });
    else onToast && onToast('ปิดงานประจำวันเรียบร้อยแล้ว');
  };

  const view = isClosed && s
    ? { date: s.date, time: s.closeTime, carry: s.cashCarry, cashIn: s.cashIn, cashOut: s.cashOut, carryForward: s.carryForward, chequePending: s.chequePending, by: s.by, closedBy: s.closedBy, branch: s.closeBranch, host: s.closeHost }
    : { date: workDate, time: DS.nowTime(), carry, cashIn, cashOut, carryForward, chequePending, by: (s ? s.by : DS.dsUser()), closedBy: DS.dsUser(), branch: (s ? s.branch : DS.dsBranch()), host: DS.DS_HOST };

  return (
    <div data-screen-label="หน้าปิดงานประจำวัน">
      <div className="page-actions">
        <div>
          <h1 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>ปิดงานประจำวัน</h1>
          <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>
            สรุปเงินสดเข้า–ออกของวัน คำนวณยอดยกไป และตรวจรายการเช็คค้าง รอนำส่ง
          </div>
        </div>
        <span className="spacer" />
        {isClosed && <span className="pill neutral" style={{ marginRight: 8 }}>ปิดงานแล้ว</span>}
        <button className="btn primary" disabled={!canClose} title={canClose ? '' : (isClosed ? 'ปิดงานของวันนี้แล้ว' : 'ต้องเปิดงานประจำวันก่อน')} onClick={() => setConfirmClose(true)}>
          <Icon name="check" /> ปิดงานประจำวัน
        </button>
      </div>

      {phase === 'fresh' && (
        <div className="dayopen-warn"><Icon name="info" size={16} /> ยังไม่ได้เปิดงานประจำวัน — ต้องไปที่ “เปิดงานประจำวัน” เพื่อเปิดรอบทำการก่อนจึงจะปิดงานได้</div>
      )}
      {phase === 'prevUnclosed' && (
        <div className="dayopen-warn"><Icon name="info" size={16} /> กำลังปิดรอบทำการวันที่ {thd(s.date)} ที่เปิดค้างอยู่</div>
      )}
      {isClosed && (
        <div className="dayopen-warn"><Icon name="info" size={16} /> ได้ปิดงานประจำวันแล้ว เมื่อ {view.time} น. — ยอดยกไป {fmt.money(view.carryForward, 2)} บาท จะเป็นยอดยกมาของรอบถัดไป</div>
      )}

      <div className="search-card" style={{ marginBottom: 14 }}>
        <div className="section-head"><Icon name="bank" size={15} /> สหกรณ์</div>
        <div className="dayopen-grid">
          <div className="do-row"><span className="do-k">ชื่อสหกรณ์</span><span className="do-v strong">{coopName}</span></div>
          <div className="do-row2">
            <div className="do-row"><span className="do-k">ปิดงานประจำวันที่</span><span className="do-v mono strong">{thd(view.date)}</span></div>
            <div className="do-row"><span className="do-k">เวลา</span><span className="do-v mono strong">{view.time}</span></div>
          </div>
        </div>
      </div>

      <div className="dayopen-cols" style={{ marginBottom: 14 }}>
        <div className="search-card">
          <div className="section-head"><Icon name="money" size={15} /> จำนวนเงินสดในสหกรณ์</div>
          <div className="dayopen-grid">
            <div className="do-row"><span className="do-k">ยอดยกมา</span><span className="do-v mono num">{fmt.money(view.carry, 2)}</span></div>
            <div className="do-row"><span className="do-k">จำนวนเงินเข้า</span><span className="do-v mono num" style={{ color: 'var(--brand-700)' }}>{fmt.money(view.cashIn, 2)}</span></div>
            <div className="do-row"><span className="do-k">จำนวนเงินออก</span><span className="do-v mono num" style={{ color: 'var(--danger, #c0392b)' }}>{fmt.money(view.cashOut, 2)}</span></div>
            <div className="do-row do-total"><span className="do-k">ยอดยกไป</span><span className="do-v mono num">{fmt.money(view.carryForward, 2)}</span></div>
          </div>
          <div className="muted" style={{ fontSize: 11.5, marginTop: 10 }}><Icon name="info" size={12} /> เงินเข้า–ออกรวมจากลิ้นชักผู้ทำการ · ดูรายละเอียดที่หน้า “ตรวจสอบเงินสด”</div>
        </div>

        <div className="search-card">
          <div className="section-head"><Icon name="info" size={15} /> รายละเอียดอื่น ๆ</div>
          <div className="dayopen-grid">
            <div className="do-row"><span className="do-k">ผู้ทำรายการ</span><span className="do-v">{view.by}</span></div>
            <div className="do-row"><span className="do-k">วันที่ทำรายการ</span><span className="do-v mono">{thd(view.date)}</span></div>
            <div className="do-row"><span className="do-k">ผู้ปิดงาน</span><span className="do-v">{isClosed ? view.closedBy : '—'}</span></div>
            <div className="do-row"><span className="do-k">วันที่ปิดงาน</span><span className="do-v mono">{isClosed ? thd(s.closeDate || view.date) : '—'}</span></div>
            <div className="do-row"><span className="do-k">สาขา</span><span className="do-v">{view.branch}</span></div>
            <div className="do-row"><span className="do-k">ชื่อเครื่อง</span><span className="do-v mono">{view.host}</span></div>
          </div>
        </div>
      </div>

      <div className="search-card icr-sec">
        <div className="icr-sec-head">
          <h3>รายการเช็คค้าง รอนำส่ง</h3>
          <div className="icr-sec-actions"><span className="muted" style={{ fontSize: 11.5 }}>{pendingCheques.length} รายการ</span></div>
        </div>
        <div className="table-wrap"><div className="table-scroll">
          <table className="tbl sw-debt-tbl">
            <thead>
              <tr>
                <th style={{ width: 140 }}>เลขที่เช็ค</th>
                <th style={{ minWidth: 220 }}>ธนาคาร</th>
                <th className="center" style={{ width: 130 }}>จากระบบ</th>
                <th className="num" style={{ width: 180 }}>จำนวนเงิน</th>
              </tr>
            </thead>
            <tbody>
              {pendingCheques.length === 0 ? (
                <tr><td colSpan="4" className="empty-state">ไม่มีเช็คค้างรอนำส่ง</td></tr>
              ) : pendingCheques.map(c => (
                <tr key={c.chequeNo}>
                  <td className="mono"><b>{c.chequeNo}</b></td>
                  <td>{c.bank}</td>
                  <td className="center"><span className="chip info">{c.source}</span></td>
                  <td className="num mono">{fmt.money(c.amount, 2)}</td>
                </tr>
              ))}
            </tbody>
            {pendingCheques.length > 0 && (
              <tfoot>
                <tr className="sw-foot">
                  <td colSpan="3" className="center"><b>รวมเช็คค้างรอนำส่ง</b></td>
                  <td className="num mono"><b>{fmt.money(chequePending, 2)}</b></td>
                </tr>
              </tfoot>
            )}
          </table>
        </div></div>
      </div>

      <div className="lt-list-foot muted"><Icon name="info" size={12} /> การปิดงานประจำวันทำได้วันละหนึ่งครั้ง — ยอดยกไปจะกลายเป็นยอดยกมาของรอบทำการถัดไป</div>

      {confirmClose && window.DepConfirmModal && (
        <window.DepConfirmModal title="ยืนยันการปิดงานประจำวัน" okLabel="ยืนยันปิดงาน"
          lines={[
            ['ปิดงานประจำวันที่', thd(view.date)],
            ['ยอดยกไป', fmt.money(view.carryForward, 2) + ' บาท'],
            ['ยอดยกมา', fmt.money(view.carry, 2) + ' บาท'],
            ['จำนวนเงินเข้า', fmt.money(view.cashIn, 2) + ' บาท'],
            ['จำนวนเงินออก', fmt.money(view.cashOut, 2) + ' บาท'],
            ['เช็คค้างรอนำส่ง', fmt.money(chequePending, 2) + ' บาท'],
          ]}
          onOk={doClose} onClose={() => setConfirmClose(false)} />
      )}
    </div>
  );
}

Object.assign(window, { DayCloseWorkspace });
