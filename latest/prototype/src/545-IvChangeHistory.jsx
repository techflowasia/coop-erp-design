// ════════════════════════════════════════════════════════════════════
//  ระบบงานการเงินการลงทุน › งานหลัก — ประวัติการทำรายการ (ค้นดูรายรายการ / รวมทุกรายการ)
//  แสดง: ใคร ทำอะไร เมื่อไร กับรายการไหน พร้อมเหตุผลและค่าก่อน-หลัง (เมื่อมีการแก้ไข)
//  หน้านี้อ่านอย่างเดียว — เพิ่มประวัติจากหน้าอื่นผ่าน ivaLog (ใน 442)
// ════════════════════════════════════════════════════════════════════

function IvChangeHistoryPage({ onToast }) {
  const [rows] = useState(window.ivaLoadHist);
  const [port] = useState(window.ivLoadPort);
  const EMPTY = { q: '', action: 'all', by: 'all', from: '', to: '' };
  const [f, setF] = useState(EMPTY);          // ค่าที่กำลังกรอก
  const [qf, setQf] = useState(EMPTY);        // ค่าที่ใช้กรองจริง
  const [open, setOpen] = useState({});
  const [page, setPage] = useState(1);
  const PAGE = 20;
  const setFv = (k, v) => setF(o => ({ ...o, [k]: v }));
  const nameOf = (id) => { const p = port.find(x => x.id === id); return p ? p.securityName : ''; };

  const users = Array.from(new Set(rows.map(r => r.by))).sort();
  const list = rows.filter(r => {
    if (qf.action !== 'all' && r.action !== qf.action) return false;
    if (qf.by !== 'all' && r.by !== qf.by) return false;
    const d = (r.at || '').slice(0, 10);
    if (qf.from && d < qf.from) return false;
    if (qf.to && d > qf.to) return false;
    if (qf.q.trim()) {
      const n = qf.q.trim().toLowerCase();
      return [r.invId, r.refNo, r.summary, r.reason, nameOf(r.invId)].some(x => (x || '').toLowerCase().includes(n));
    }
    return true;
  }).sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : 0));
  const pages = Math.max(1, Math.ceil(list.length / PAGE));
  const cur = Math.min(page, pages);
  const view = list.slice((cur - 1) * PAGE, cur * PAGE);
  const search = () => { setQf(f); setPage(1); };
  const reset = () => { setF(EMPTY); setQf(EMPTY); setPage(1); };

  return (
    <div data-screen-label="หน้าประวัติการทำรายการ">
      <div className="page-actions dep-open-sticky">
        <div>
          <h1 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>ประวัติการทำรายการ</h1>
          <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>ใครทำอะไร เมื่อไร กับรายการลงทุนไหน พร้อมเหตุผลและค่าก่อน-หลังเมื่อมีการแก้ไข — ค้นได้ทั้งรายรายการและรวมทุกรายการ</div>
        </div>
        <span className="spacer" />
        <button className="btn sm" data-keep-top="" onClick={() => onToast && onToast('ส่งออกประวัติการทำรายการ ' + list.length + ' แถวเป็น Excel แล้ว')}><Icon name="download" /> Excel</button>
      </div>

      <div className="search-card">
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
          <div className="dep-input" style={{ flex: '1 1 300px', minWidth: 280, height: 32, boxSizing: 'border-box', background: '#fff', borderRadius: 2 }}>
            <Icon name="search" size={14} />
            <input value={f.q} onChange={(e) => setFv('q', e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') search(); }} placeholder="ค้นหาเลขที่รายการ / ชื่อหลักทรัพย์ / ข้อความสรุป / เหตุผล…" />
          </div>
          <select className="filter-select" aria-label="การกระทำ" style={{ width: 210, height: 32, borderRadius: 2, fontSize: 13 }} value={f.action} onChange={(e) => setFv('action', e.target.value)}>
            <option value="all">ทุกการกระทำ</option>
            {Object.keys(IVA_ACTIONS).map(k => <option key={k} value={k}>{IVA_ACTIONS[k]}</option>)}
          </select>
          <select className="filter-select" aria-label="ผู้ทำ" style={{ width: 200, height: 32, borderRadius: 2, fontSize: 13 }} value={f.by} onChange={(e) => setFv('by', e.target.value)}>
            <option value="all">ผู้ทำทุกคน</option>
            {users.map(u => <option key={u} value={u}>{u}</option>)}
          </select>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', margin: '10px 0' }}>
          <span className="muted" style={{ fontSize: 12 }}>ตั้งแต่วันที่</span><div style={{ width: 170 }}><IvaDate value={f.from} max={f.to || undefined} onChange={(v) => setFv('from', v)} /></div>
          <span className="muted" style={{ fontSize: 12 }}>ถึงวันที่</span><div style={{ width: 170 }}><IvaDate value={f.to} min={f.from || undefined} onChange={(v) => setFv('to', v)} /></div>
          <button className="btn primary pa-tb-btn" onClick={search}>ค้นหา</button>
          <button className="btn pa-tb-btn" onClick={reset}>รีเซ็ต</button>
          <span className="spacer" />
          <span className="muted" style={{ fontSize: 12 }}>พบ {list.length} รายการ</span>
        </div>

        <div className="table-wrap"><div className="table-scroll">
          <table className="tbl" style={{ minWidth: 980 }}>
            <thead><tr>
              <th style={{ width: 34 }} />
              <th style={{ width: 130 }}>วันเวลา</th><th style={{ width: 170 }}>การกระทำ</th><th style={{ width: 120 }}>เลขที่รายการ</th>
              <th style={{ minWidth: 260 }}>สรุป</th><th style={{ width: 160 }}>ผู้ทำ</th><th style={{ width: 200 }}>เหตุผล</th>
            </tr></thead>
            <tbody>
              {view.length === 0 && <tr><td colSpan="7" className="center muted" style={{ padding: 32 }}>ไม่พบประวัติตามเงื่อนไข</td></tr>}
              {view.map(h => {
                const has = (h.changes || []).length > 0;
                return (
                  <React.Fragment key={h.id}>
                    <tr className={has ? 'clickable' : ''} onClick={() => has && setOpen(o => ({ ...o, [h.id]: !o[h.id] }))}>
                      <td className="center">{has && <span aria-hidden="true">{open[h.id] ? '▾' : '▸'}</span>}</td>
                      <td className="mono" style={{ fontSize: 11 }}>{h.at}</td>
                      <td><span className={'pill ' + (IVA_ACTION_PILL[h.action] || 'neutral')}>{IVA_ACTIONS[h.action] || h.action}</span></td>
                      <td><span className="mono">{h.invId || '—'}</span>{h.invId && nameOf(h.invId) && <div className="lt-row-note muted">{nameOf(h.invId)}</div>}</td>
                      <td>{h.summary}{has && <span className="muted" style={{ fontSize: 11 }}> · แก้ {h.changes.length} ช่อง</span>}</td>
                      <td>{h.by}</td>
                      <td style={{ fontSize: 12 }}>{h.reason || <span className="muted">—</span>}</td>
                    </tr>
                    {has && open[h.id] && (
                      <tr><td /><td colSpan="6" style={{ background: 'var(--surface-2, #fafafa)' }}>
                        <table className="tbl" style={{ minWidth: 0, margin: '4px 0' }}>
                          <thead><tr><th style={{ width: 200 }}>ช่อง</th><th>ค่าก่อน</th><th>ค่าหลัง</th></tr></thead>
                          <tbody>{h.changes.map((c, i) => <tr key={i}><td>{c.field}</td><td className="muted">{c.before}</td><td><b>{c.after}</b></td></tr>)}</tbody>
                        </table>
                      </td></tr>
                    )}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div></div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 10, justifyContent: 'flex-end' }}>
          <span className="muted" style={{ fontSize: 12 }}>หน้า {cur} / {pages} · แสดงหน้าละ {PAGE} แถว</span>
          <button className="btn sm" disabled={cur <= 1} onClick={() => setPage(cur - 1)}><Icon name="chevLeft" size={12} /> ก่อนหน้า</button>
          <button className="btn sm" disabled={cur >= pages} onClick={() => setPage(cur + 1)}>ถัดไป <Icon name="chevRight" size={12} /></button>
        </div>
      </div>
      <div className="lt-list-foot muted"><Icon name="info" size={12} /> ประวัติเป็นแบบเพิ่มอย่างเดียว แก้ไขหรือลบไม่ได้ · กดแถวที่มี "แก้ … ช่อง" เพื่อดูค่าก่อน-หลัง</div>
    </div>
  );
}

Object.assign(window, { IvChangeHistoryPage });
