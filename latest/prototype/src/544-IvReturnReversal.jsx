// ════════════════════════════════════════════════════════════════════
//  ระบบงานการเงินการลงทุน › งานหลัก — กลับรายการ / ยกเลิกรายการรับผลตอบแทน (และไถ่ถอน / ขาย)
//  กติกา: ขอกลับรายการ + เหตุผลบังคับ → รออนุมัติ (ผู้อนุมัติ ≠ ผู้ขอ · หน้า "รออนุมัติ")
//        อนุมัติ → งวดกลับเป็น "รอรับ" (หรือรายการกลับเป็น "ถือครอง") · ไม่อนุมัติ → คงผลเดิม
//        ผู้ขอถอนคำขอของตนได้ · คำขอรออนุมัติของเรื่องเดียวกันมีได้ 1 รายการ
//  ต้องโหลดหลัง 442 (ใช้ helper iva…)
// ════════════════════════════════════════════════════════════════════

function IvReturnReversalPage({ onToast }) {
  const [tab, setTab] = useState('return');   // return | movement | requests
  const [port] = useState(window.ivLoadPort);
  const [returns] = useState(window.ivLoadReturns);
  const [apvs, setApvs] = useState(window.ivaLoadApv);
  const [q, setQ] = useState('');
  const [dlg, setDlg] = useState(null);       // { kind: 'ret'|'mov'|'withdraw', row }
  const refresh = () => setApvs(window.ivaLoadApv());

  const nameOf = (id) => { const p = port.find(x => x.id === id); return p ? p.securityName : id; };
  const pendingFor = (kind, key) => apvs.find(a => a.type === 'REVERSAL' && a.result === 'PENDING' && (a.payload || {}).kind === kind &&
    (kind === 'RETURN' ? a.payload.returnId === key : a.invId === key));
  const match = (s) => !q.trim() || (s || '').toLowerCase().includes(q.trim().toLowerCase());

  const recvRows = returns.filter(r => (r.status === 'received' || r.status === 'partial') && (match(r.id) || match(r.invId) || match(nameOf(r.invId))));
  const rollMv = window.ivaLoad('invest_movements', () => []);
  // รายการธุรกรรมที่กลับได้ของแต่ละการลงทุน: ขาย (เต็ม/บางส่วน) · ฝากต่อ · ปิดบัญชี/ไถ่ถอน — กลับได้เฉพาะรายการล่าสุดก่อน (UC-848)
  const sales = (window.ivLoadSales ? window.ivLoadSales() : []).filter(s => s.status !== 'cancelled' && s.status !== 'REJECTED');
  const txAll = [];
  sales.forEach(s => txAll.push({ type: 'SALE', ref: s.id, invId: s.invId, date: s.sellDate || '', key: (s.sellDate || '') + ' ' + (s.createdStamp || ''), label: s.partial ? 'ขายบางส่วน' : 'ขายทั้งหมด', amount: s.proceeds != null ? s.proceeds : s.amount }));
  rollMv.filter(m => m.status === 'COMPLETED' && m.type === 'ROLLOVER').forEach(m => txAll.push({ type: 'ROLLOVER', ref: m.id, invId: m.invId, newInvId: m.newInvId, date: m.date || '', key: (m.date || '') + ' ' + (m.createdAt || ''), label: 'ฝากต่อ → ' + m.newInvId, amount: m.newAmount }));
  rollMv.filter(m => m.status === 'COMPLETED' && m.type === 'CLOSEACCOUNT').forEach(m => txAll.push({ type: 'CLOSE', ref: m.id, invId: m.invId, date: m.date || '', key: (m.date || '') + ' ' + (m.createdAt || ''), label: 'ปิดบัญชี / ไถ่ถอน', amount: m.principal }));
  port.filter(p => ['matured', 'sold'].includes(p.status) && !txAll.some(t => t.invId === p.id)).forEach(p => txAll.push({ type: 'LEGACY', ref: '', invId: p.id, key: '', label: p.status === 'sold' ? 'ขาย' : 'ไถ่ถอน / ครบกำหนด', amount: p.investAmount }));
  const latestKey = (id) => txAll.filter(t => t.invId === id).map(t => t.key).sort().pop();
  // กลับรายการล่าสุดก่อน (VAL-929 · รอบ 7 · FND-4902): การรับผลตอบแทนที่มีผลและเกิดหลังธุรกรรม (ไม่นับใบรับที่ออกพร้อมการขาย/ไถ่ถอนเอง) ต้องกลับรายการก่อน
  const laterRecv = (t) => (window.ivaLaterReceipt ? window.ivaLaterReceipt(t.invId, t.date) : null);
  // ฝากต่อกลับรายการไม่ได้ถ้ารายการใหม่มีรับผลตอบแทน/เคลื่อนไหวต่อแล้ว
  const newBusy = (t) => (t.type === 'ROLLOVER' && window.ivaNewInvBusy ? window.ivaNewInvBusy(t.newInvId) : '');
  const movRows = txAll.filter(t => { const p = port.find(x => x.id === t.invId); return p && (match(p.id) || match(p.securityName)); })
    .sort((a, b) => (a.invId === b.invId ? (a.key < b.key ? 1 : -1) : (a.invId < b.invId ? -1 : 1)));
  const reqRows = apvs.filter(a => a.type === 'REVERSAL' && (match(a.id) || match(a.invId) || match(a.title)));
  const pendingCnt = apvs.filter(a => a.type === 'REVERSAL' && a.result === 'PENDING').length;

  const submitReq = (kind, row, reason, tx) => {
    const isRet = kind === 'RETURN';
    // รอบ 15 (FND-4939): กันยื่นตั้งแต่ต้นเมื่อใบสำคัญรับผ่านรายการแล้ว
    if (isRet && window.rcReverseBlocked && window.rcReverseBlocked(row)) { setDlg(null); return onToast && onToast('ยื่นคำขอไม่ได้ — ใบสำคัญรับของงวด ' + row.id + ' ผ่านรายการแล้ว · ให้ฝ่ายบัญชียกเลิกใบสำคัญก่อน'); }
    const r =window.ivaSubmitApv(isRet
      ? { type: 'REVERSAL', invId: row.invId, title: 'กลับรายการรับผลตอบแทน ' + row.id + ' · ' + nameOf(row.invId), amount: row.actual != null ? row.actual : row.expect, reason, payload: { kind, returnId: row.id } }
      : { type: 'REVERSAL', invId: row.id, title: 'กลับรายการ' + (tx ? tx.label.split(' →')[0] : (row.status === 'sold' ? 'ขาย' : 'ไถ่ถอน')) + ' ' + row.securityName, amount: tx ? tx.amount : row.investAmount, reason,
        payload: { kind, txType: tx ? tx.type : 'LEGACY', refId: tx ? tx.ref : '' } });
    if (!r.ok) { setDlg(null); return onToast && onToast('มีคำขอกลับรายการเรื่องนี้รออนุมัติอยู่แล้ว (' + r.dup.id + ')'); }
    window.ivaLog({ action: 'SUBMIT', invId: row.invId || row.id, refNo: isRet ? row.id : '', summary: 'ส่งคำขอกลับรายการเพื่ออนุมัติ: ' + r.row.title, reason });
    refresh(); setDlg(null); onToast && onToast('ส่งคำขอกลับรายการแล้ว (' + r.row.id + ') — รอผู้อนุมัติที่เมนู "รออนุมัติ"');
  };
  const withdraw = (a, reason) => {
    window.ivaSaveApv(window.ivaLoadApv().map(x => x.id === a.id ? { ...x, result: 'WITHDRAWN', decidedBy: window.ivaUser(), decidedAt: ivToday(), resultNote: reason } : x));
    window.ivaLog({ action: 'RETRACT', invId: a.invId, summary: 'ถอนคำขอกลับรายการ: ' + a.title, reason });
    refresh(); setDlg(null); onToast && onToast('ถอนคำขอ ' + a.id + ' แล้ว');
  };

  const resLabel = { PENDING: ['รออนุมัติ', 'warn'], APPROVED: ['อนุมัติแล้ว', 'ok'], REJECTED: ['ไม่อนุมัติ', 'bad'], WITHDRAWN: ['ถอนคำขอ', 'neutral'] };
  const dRow = dlg && dlg.row;

  return (
    <div data-screen-label="หน้ากลับรายการ/ยกเลิกรายการรับผลตอบแทน">
      <div className="page-actions dep-open-sticky">
        <div>
          <h1 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>กลับรายการ / ยกเลิกการรับผลตอบแทน</h1>
          <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>ขอกลับรายการที่บันทึกแล้ว พร้อมเหตุผล → ส่งผู้อนุมัติ → งวดกลับเป็น "รอรับ" เมื่ออนุมัติ</div>
        </div>
      </div>

      <div className="summary-row dmd-kpis" style={{ gridTemplateColumns: 'repeat(3, 1fr)', marginTop: 0 }}>
        <IvStat label="งวดที่รับแล้ว (กลับรายการได้)" value={returns.filter(r => r.status === 'received' || r.status === 'partial').length + ' งวด'} accent />
        <IvStat label="คำขอรอผู้อนุมัติ" value={pendingCnt + ' รายการ'} tone={pendingCnt ? 'warning' : undefined} sub="ดูผลที่เมนู รออนุมัติ" />
        <IvStat label="กลับรายการแล้ว" value={apvs.filter(a => a.type === 'REVERSAL' && a.result === 'APPROVED').length + ' รายการ'} />
      </div>

      <div className="search-card" style={{ marginTop: 12 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
          <div className="dep-input" style={{ flex: '1 1 320px', minWidth: 300, height: 32, boxSizing: 'border-box', background: '#fff', borderRadius: 2 }}>
            <Icon name="search" size={14} />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="ค้นหาเลขที่งวด / เลขที่รายการ / ชื่อหลักทรัพย์…" />
          </div>
        </div>
        <div className="pc-tabs" style={{ margin: '12px 0' }}>
          <button className={'pc-tab' + (tab === 'return' ? ' active' : '')} onClick={() => setTab('return')}>รับผลตอบแทน <span className="pc-tab-count">{recvRows.length}</span></button>
          <button className={'pc-tab' + (tab === 'movement' ? ' active' : '')} onClick={() => setTab('movement')}>ไถ่ถอน / ขาย <span className="pc-tab-count">{movRows.length}</span></button>
          <button className={'pc-tab' + (tab === 'requests' ? ' active' : '')} onClick={() => setTab('requests')}>คำขอที่ส่งแล้ว <span className="pc-tab-count">{reqRows.length}</span></button>
        </div>

        {tab === 'return' && (
          <div className="table-wrap"><div className="table-scroll">
            <table className="tbl" style={{ minWidth: 980 }}>
              <thead><tr>
                <th style={{ width: 110 }}>เลขที่งวด</th><th style={{ minWidth: 200 }}>รายการลงทุน</th><th style={{ width: 90 }}>ประเภท</th>
                <th className="center" style={{ width: 100 }}>รอบวันที่รับ</th><th className="right" style={{ width: 110 }}>คาดว่าจะรับ</th>
                <th className="right" style={{ width: 110 }}>รับจริง</th><th className="center" style={{ width: 100 }}>วันที่รับ</th>
                <th style={{ width: 160 }}>บัญชี / อ้างอิง</th><th className="center" style={{ width: 130 }}>จัดการ</th>
              </tr></thead>
              <tbody>
                {recvRows.length === 0 && <tr><td colSpan="9" className="center muted" style={{ padding: 32 }}>ไม่มีงวดที่รับแล้วที่ตรงกับเงื่อนไข</td></tr>}
                {recvRows.map(r => {
                  const pd = pendingFor('RETURN', r.id);
                  // รอบ 10 (CHG-121): งวดเงินต้น — กลับรายการล่าสุดก่อน · งวดที่ปิดพร้อมไถ่ถอน/ขายกลับที่แท็บ "ไถ่ถอน / ขาย" · แถวยอดยกมากลับไม่ได้
                  const isPrin = r.type === window.IV_PRIN;
                  // รอบ 11 (DEC-859 · FND-4917): ต้องกลับรายการใบรับเงินต้นและใบรับดอกเบี้ยที่ใหม่กว่าก่อน (งวดเงินต้นที่ปิดพร้อมไถ่ถอน/ขายเป็นสถานะ “ยกเลิก” ไม่แสดงในแท็บนี้)
                  const prinLast = isPrin ? window.ivLastPrincipalReceived(r.invId) : null;
                  const prinLater = isPrin ? window.ivLaterReceiptAfter(r.invId, r, returns) : null;
                  const prinNote = !isPrin ? '' : r.opening ? 'ยอดยกมา — กลับรายการไม่ได้'
                    : (r.viaRedeem || r.viaSale) ? 'กลับรายการที่แท็บ “ไถ่ถอน / ขาย”'
                    : (!prinLast || prinLast.id !== r.id) ? 'ต้องกลับรายการงวดเงินต้นที่ใหม่กว่าก่อน' + (prinLast ? ' (' + prinLast.id + ')' : '')
                    : prinLater ? 'ต้องกลับรายการใบรับ' + prinLater.type + 'ที่บันทึกหลังใบนี้ก่อน (' + prinLater.id + ')' : '';   // เทียบลำดับเวลาที่บันทึก ไม่ใช่วันที่รับ (DEC-860 (2))
                  // รอบ 13 (FND-4933): งวดดอกเบี้ย/ปันผลที่รับบางส่วนแล้วถูกปิดส่วนที่เหลือพร้อมไถ่ถอน/ขาย — กลับที่แท็บ “ไถ่ถอน / ขาย”
                  const closedNote = !isPrin && r.status === 'partial' && r.restClosed ? 'กลับรายการที่แท็บ “ไถ่ถอน / ขาย”' : '';
                  return (
                    <tr key={r.id}>
                      <td className="mono">{r.id}</td>
                      <td><div className="lt-row-name">{nameOf(r.invId)}</div><div className="lt-row-note muted mono">{r.invId}</div></td>
                      <td>{r.type}{r.status === 'partial' && <div className="muted" style={{ fontSize: 10.5 }}>รับบางส่วน</div>}</td>
                      <td className="center mono" style={{ fontSize: 11 }}>{fmt.date(r.dueDate)}</td>
                      <td className="right mono">{ivaMoney(r.expect, 2)}</td>
                      <td className="right mono">{r.actual != null ? ivaMoney(r.actual, 2) : '—'}</td>
                      <td className="center mono" style={{ fontSize: 11 }}>{r.receivedDate ? fmt.date(r.receivedDate) : '—'}</td>
                      <td style={{ fontSize: 12 }}>{r.bank || '—'}<div className="muted mono" style={{ fontSize: 11 }}>{r.ref || ''}</div></td>
                      <td className="center">
                        {pd ? <span className="pill warn" title={pd.id}>รออนุมัติ</span>
                          : (prinNote || closedNote) ? <span className="muted" style={{ fontSize: 11.5 }}>{prinNote || closedNote}</span>
                          : <button className="btn sm danger" onClick={() => setDlg({ kind: 'ret', row: r })}>ขอกลับรายการ</button>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div></div>
        )}

        {tab === 'movement' && (
          <div className="table-wrap"><div className="table-scroll">
            <table className="tbl" style={{ minWidth: 900 }}>
              <thead><tr>
                <th style={{ width: 120 }}>เลขที่ลงทุน</th><th style={{ minWidth: 220 }}>หลักทรัพย์</th><th className="right" style={{ width: 120 }}>เงินลงทุน</th>
                <th className="center" style={{ width: 100 }}>สถานะ</th><th style={{ width: 120 }}>ธุรกรรมที่จะกลับ</th><th className="center" style={{ width: 170 }}>จัดการ</th>
              </tr></thead>
              <tbody>
                {movRows.length === 0 && <tr><td colSpan="6" className="center muted" style={{ padding: 32 }}>ไม่มีรายการไถ่ถอน/ขายที่ตรงกับเงื่อนไข</td></tr>}
                {movRows.map(t => {
                  const p = port.find(x => x.id === t.invId);
                  const pd = pendingFor('MOVEMENT', p.id);
                  const isLatest = t.key === latestKey(t.invId);
                  const newer = txAll.filter(x => x.invId === t.invId && x.key > t.key).sort((a, b) => (a.key < b.key ? -1 : 1))[0];
                  return (
                    <tr key={t.type + t.ref + t.invId}>
                      <td className="mono">{p.id}</td>
                      <td><div className="lt-row-name">{p.securityName}</div><div className="lt-row-note muted mono">{p.securityCode}</div></td>
                      <td className="right mono">{ivaMoney(t.amount, 2)}</td>
                      <td className="center"><IvaStatusPill status={p.status} /></td>
                      <td>{t.label}{t.ref && <div className="lt-row-note muted mono">{t.ref}</div>}</td>
                      <td className="center">
                        {pd ? <span className="pill warn">รออนุมัติ</span>
                          : !isLatest ? <span className="muted" style={{ fontSize: 11.5 }}>ต้องกลับรายการที่ใหม่กว่าก่อน ({newer ? newer.label : ''})</span>
                          : laterRecv(t) ? <span className="muted" style={{ fontSize: 11.5 }}>ต้องกลับรายการรับผลตอบแทน {laterRecv(t).id} (รับเมื่อ {fmt.date(laterRecv(t).receivedDate)}) ที่เกิดหลังธุรกรรมนี้ก่อน</span>
                          : newBusy(t) ? <span className="muted" style={{ fontSize: 11.5 }}>กลับรายการฝากต่อไม่ได้ — {newBusy(t)} ต้องกลับรายการของรายการใหม่ก่อน</span>
                          : <button className="btn sm danger" onClick={() => setDlg({ kind: 'mov', row: p, tx: t })}>ขอกลับรายการ</button>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div></div>
        )}

        {tab === 'requests' && (
          <div className="table-wrap"><div className="table-scroll">
            <table className="tbl" style={{ minWidth: 960 }}>
              <thead><tr>
                <th style={{ width: 120 }}>เลขที่คำขอ</th><th style={{ minWidth: 240 }}>เรื่อง</th><th style={{ width: 150 }}>ผู้ขอ</th><th style={{ width: 120 }}>วันที่ขอ</th>
                <th>เหตุผล</th><th className="center" style={{ width: 100 }}>ผล</th><th className="center" style={{ width: 90 }}>จัดการ</th>
              </tr></thead>
              <tbody>
                {reqRows.length === 0 && <tr><td colSpan="7" className="center muted" style={{ padding: 32 }}>ยังไม่มีคำขอกลับรายการ</td></tr>}
                {reqRows.map(a => (
                  <tr key={a.id}>
                    <td className="mono">{a.id}</td>
                    <td><div className="lt-row-name">{a.title}</div><div className="lt-row-note muted mono">{a.invId}</div></td>
                    <td>{a.submittedBy}</td><td className="mono" style={{ fontSize: 11 }}>{a.submittedAt}</td>
                    <td style={{ fontSize: 12 }}>{a.reason}{a.resultNote && <div className="muted" style={{ fontSize: 11 }}>ผลพิจารณา: {a.resultNote}</div>}</td>
                    <td className="center"><span className={'pill ' + resLabel[a.result][1]}>{resLabel[a.result][0]}</span></td>
                    <td className="center">{a.result === 'PENDING' && a.submittedBy === window.ivaUser() && <button className="btn sm" onClick={() => setDlg({ kind: 'withdraw', row: a })}>ถอนคำขอ</button>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div></div>
        )}
      </div>
      <div className="lt-list-foot muted"><Icon name="info" size={12} /> การกลับรายการขายบางส่วน/ฝากต่อ ต้องกลับทีละรายการ โดยกลับรายการล่าสุดก่อน · ต้องผ่านผู้อนุมัติที่ไม่ใช่ผู้ขอ · เมื่ออนุมัติแล้วระบบบันทึกประวัติ และหากรายการผ่านบัญชีแล้วจะมีรายการกลับบัญชี</div>

      {dlg && dlg.kind === 'ret' && (
        <IvaReasonModal title="ขอกลับรายการรับผลตอบแทน" subtitle={dRow.id + ' · ' + nameOf(dRow.invId)} label="เหตุผลที่ขอกลับรายการ" confirmText="ส่งคำขอกลับรายการ" danger
          extra={<div className="dat-read" style={{ marginBottom: 10, fontSize: 12.5 }}>งวด {dRow.type} รอบ {fmt.date(dRow.dueDate)} · รับจริง {dRow.actual != null ? ivaMoney(dRow.actual, 2) : '—'} บาท<br />เมื่อผู้อนุมัติอนุมัติ งวดนี้จะกลับเป็น "รอรับ" และเปิดให้บันทึกรับใหม่ได้{dRow.type === window.IV_PRIN ? ' · ต้นคงเหลือและราคาทุนคงเหลือคืนกลับ และมีรายการกลับบัญชี' : ''}</div>}
          onClose={() => setDlg(null)} onDone={(r) => submitReq('RETURN', dRow, r)} />
      )}
      {dlg && dlg.kind === 'mov' && (
        <IvaReasonModal title={'ขอกลับรายการ: ' + dlg.tx.label.split(' →')[0]} subtitle={dRow.id + ' · ' + dRow.securityName} label="เหตุผลที่ขอกลับรายการ" confirmText="ส่งคำขอกลับรายการ" danger
          extra={<div className="dat-read" style={{ marginBottom: 10, fontSize: 12.5 }}>{dlg.tx.type === 'SALE' && dlg.tx.label === 'ขายบางส่วน' ? 'เมื่ออนุมัติ แถวขายจะเป็น "ยกเลิก" ยอดที่ขายคืนกลับเข้ารายการ และรายการยังคงถือครอง'
            : dlg.tx.type === 'ROLLOVER' ? 'เมื่ออนุมัติ การฝากต่อและรายการใหม่จะเป็น "ยกเลิก" และรายการเดิมกลับเป็น "ถือครอง"'
            : 'เมื่ออนุมัติ รายการจะกลับเป็น "ถือครอง"'} · ยังไม่มีผลจนกว่าผู้อนุมัติจะอนุมัติ</div>}
          onClose={() => setDlg(null)} onDone={(r) => submitReq('MOVEMENT', dRow, r, dlg.tx)} />
      )}
      {dlg && dlg.kind === 'withdraw' && (
        <IvaReasonModal title="ถอนคำขอกลับรายการ" subtitle={dRow.id + ' · ' + dRow.title} label="เหตุผลที่ถอนคำขอ" confirmText="ยืนยันถอนคำขอ" onClose={() => setDlg(null)} onDone={(r) => withdraw(dRow, r)} />
      )}
    </div>
  );
}

Object.assign(window, { IvReturnReversalPage });
