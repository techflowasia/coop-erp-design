// ════════════════════════════════════════════════════════════════════
//  ระบบงานบัญชี › ค่าคงที่ — สูตรกระดาษทำการกระแสเงินสด
//  รูปแบบหน้าค่าคงที่: ตาราง · สถานะ/สวิตช์ใช้งาน (ไม่มีลบ) · แก้ไขในป๊อปอัป บันทึกทีละรายการ
//  สูตรพิมพ์เองแบบระบบเดิม (+drcr(รหัส) ...) · ช่อง “ลำดับที่” ใช้ย้ายตำแหน่ง · ตรวจตอนบันทึก
// ════════════════════════════════════════════════════════════════════
const cfwMoney = (n) => window.fmt.money(Number(n || 0), 2);
const CFW_DEL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" width="12" height="12" aria-hidden="true">'
  + '<path d="M3.5 6.5h17" /><path d="M9.5 6.5V5a1.5 1.5 0 0 1 1.5-1.5h2A1.5 1.5 0 0 1 14.5 5v1.5" />'
  + '<path d="M5.8 6.5l.8 12.1A2 2 0 0 0 8.6 20.5h6.8a2 2 0 0 0 2-1.9l.8-12.1" />'
  + '<path d="M10 10.5v6M14 10.5v6" /></svg>';
const CFW_TABS = [{ v: 'debit', l: 'สูตรเดบิต' }, { v: 'credit', l: 'สูตรเครดิต' }, { v: 'carry', l: 'ยกมา' }];
const cfwOn = (r) => r.enabled !== false;

if (!document.getElementById('cfw2-style')) {
  const st = document.createElement('style');
  st.id = 'cfw2-style';
  st.textContent = '.modal-card.cfw-edit-modal, .modal-card.cfw-preview-modal, .modal-card.cfw-form-modal { top: calc(50% + 32px) !important; max-height: calc(100vh - 112px) !important; overflow: hidden !important; display: flex; flex-direction: column; }'
    + '.cfw-edit-modal { height: calc(100vh - 112px); }'
    + '.cfw-scroll { overflow-y: auto; overflow-x: hidden; min-height: 0; border: 1px solid var(--border); border-radius: 8px; }'
    + '.cfw-scroll > table { margin: 0; }'
    + '.cfw-scroll thead th { position: sticky; top: 0; z-index: 2; background: #FAFAFA; }'
    + '.cfw-scroll tfoot td { position: sticky; bottom: 0; z-index: 2; background: #fff; border-top: 1px solid var(--border); }'
    + '.cfw-terms { display: flex; flex-direction: column; gap: 2px; font-size: 12.5px; }'
    + '.cfw-terms .mono { font-size: 12px; }'
    + '.cfw-tbl2 td, .cfw-tbl2 th { white-space: normal; word-break: break-word; }'
    + '.cfw-tabs { display: flex; gap: 4px; border-bottom: 1px solid var(--border); margin-bottom: 10px; }'
    + '.cfw-tab { border: 0; background: transparent; padding: 8px 14px; font-size: 13px; color: var(--text-body, #555); border-bottom: 2px solid transparent; cursor: pointer; }'
    + '.cfw-tab.on { color: var(--primary, #237450); border-bottom-color: var(--primary, #237450); font-weight: 600; }'
    + '.cfw-tab .cnt { display: inline-block; min-width: 18px; margin-left: 6px; padding: 0 6px; border-radius: 9px; background: #F0F0F0; font-size: 11.5px; }'
    + '.cfw-tab.on .cnt { background: #EAFEF2; }'
    + '.cfw3-tbl td { padding-top: 4px !important; padding-bottom: 4px !important; vertical-align: middle; }'
    + '.cfw3-in { width: 100%; height: 30px; border: 1px solid var(--border); border-radius: 6px; padding: 0 8px; font-size: 13px; background: #fff; box-sizing: border-box; }'
    + '.cfw3-in.mono { font-family: var(--font-mono, monospace); font-size: 12.5px; }'
    + '.cfw3-in:focus { outline: none; border-color: var(--primary, #237450); box-shadow: 0 0 0 2px rgba(35,116,80,.12); }'
    + '.cfw3-in.bad { border-color: #E5484D; background: #FFF6F6; }'
    + '.cfw3-row.sel td { background: #F3FBF6; }'
    + '.cfw3-bar { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-bottom: 12px; }'
    + '.cfw3-tools { display: flex; align-items: center; gap: 6px; margin-bottom: 10px; flex-wrap: wrap; }'
    + '.cfw3-err { border: 1px solid #F3C5C5; background: #FFF6F6; color: #B42318; border-radius: 8px; padding: 8px 12px; margin-bottom: 10px; font-size: 13px; }'
    + '.cfw3-err ul { margin: 4px 0 0 18px; padding: 0; }'
    + '.cfw3-pager { display: flex; align-items: center; gap: 4px; margin-top: 10px; font-size: 13px; }'
    + '.cfw3-pager .pg { border: 0; background: transparent; padding: 2px 4px; cursor: pointer; color: var(--primary, #237450); }'
    + '.cfw3-pager .pg.on { color: var(--text, #222); font-weight: 700; cursor: default; }'
    + '.cfw4-tbl td { white-space: normal; word-break: break-all; vertical-align: middle; }'
    + '.cfw4-tbl td.fml { font-family: var(--font-mono, monospace); font-size: 12px; }'
    + '.cfw4-tbl tr.hl td { background: #DDF7E8 !important; transition: background .3s; }'
    + '.cfw4-fld-err { color: #B42318; font-size: 12px; margin-top: 4px; }';
  document.head.appendChild(st);
}

// ─── ป๊อปอัป: ผลประมวลกระดาษทำการ (ยอดจริง) ─────────────────────────
function CfwPreviewModal({ rows, setLabel, onClose }) {
  const computed = React.useMemo(() => { window.cfwResetBalances(); return rows.filter(r => !window.cfwRowBlank(r) && cfwOn(r)).map((r, i) => ({ order: i + 1, name: r.name, ...window.cfwComputeRow(r) })); }, [rows]);
  const tot = computed.reduce((a, c) => ({ opening: a.opening + c.opening, debit: a.debit + c.debit, credit: a.credit + c.credit, change: a.change + c.change, ending: a.ending + c.ending }),
    { opening: 0, debit: 0, credit: 0, change: 0, ending: 0 });
  const paren = (v) => (v < 0 ? '(' + cfwMoney(Math.abs(v)) + ')' : cfwMoney(v));
  return (
    <>
      <div className="modal-backdrop" />
      <div className="modal-card cfw-preview-modal" role="dialog" aria-modal="true" style={{ width: 'min(1080px, 96vw)' }}>
        <div className="modal-head" style={{ flex: '0 0 auto' }}>
          <div className="gc-modal-ico"><Icon name="report" /></div>
          <div style={{ minWidth: 0 }}><h2>ผลประมวลกระดาษทำการกระแสเงินสด · {setLabel}</h2></div>
          <button className="close-btn" onClick={onClose} aria-label="ปิด"><Icon name="close" /></button>
        </div>
        <div className="modal-body" style={{ flex: '1 1 auto', minHeight: 0, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          <div className="cfw-scroll" style={{ flex: '1 1 auto' }}>
            <table className="tbl" style={{ width: '100%', minWidth: 0 }}>
              <thead>
                <tr>
                  <th className="center" style={{ width: 56 }}>ลำดับ</th>
                  <th>ชื่อบัญชี</th>
                  <th className="right" style={{ width: 140 }}>ยอดยกมา</th>
                  <th className="right" style={{ width: 140 }}>เดบิต</th>
                  <th className="right" style={{ width: 140 }}>เครดิต</th>
                  <th className="right" style={{ width: 150 }}>เปลี่ยนแปลงสุทธิ</th>
                  <th className="right" style={{ width: 140 }}>ยอดปลายงวด</th>
                </tr>
              </thead>
              <tbody>
                {computed.map(c => (
                  <tr key={c.order}>
                    <td className="center mono">{c.order}</td>
                    <td style={{ whiteSpace: 'normal' }}>{c.name}</td>
                    <td className="right mono">{paren(c.opening)}</td>
                    <td className="right mono">{cfwMoney(c.debit)}</td>
                    <td className="right mono">{cfwMoney(c.credit)}</td>
                    <td className="right mono">{paren(c.change)}</td>
                    <td className="right mono">{paren(c.ending)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <td colSpan={2} className="right"><b>รวมทั้งสิ้น</b></td>
                  <td className="right mono"><b>{paren(tot.opening)}</b></td>
                  <td className="right mono"><b>{cfwMoney(tot.debit)}</b></td>
                  <td className="right mono"><b>{cfwMoney(tot.credit)}</b></td>
                  <td className="right mono"><b>{paren(tot.change)}</b></td>
                  <td className="right mono"><b>{paren(tot.ending)}</b></td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
        <div className="jv-actionbar" style={{ flex: '0 0 auto', position: 'static', display: 'flex', justifyContent: 'flex-end', borderTop: '1px solid var(--border)', margin: 0 }}>
          <button className="btn primary" onClick={onClose}>ปิด</button>
        </div>
      </div>
    </>
  );
}

// ─── ป๊อปอัป: เพิ่ม / แก้ไขรายการ (พิมพ์สูตรแบบระบบเดิม) ───────────────
function CfwFormModal({ row, isNew, order, total, onClose, onSave }) {
  const __g = window.useAcctCloseGuard(onClose); const closeG = __g.requestClose;
  const [f, setF] = useState(() => ({ order: String(order), name: row ? row.name : '', debit: row ? row.debit : '', credit: row ? row.credit : '', carry: row ? row.carry : '' }));
  const [errs, setErrs] = useState({});
  const set = (k, v) => { setF(x => ({ ...x, [k]: v })); if (errs[k]) setErrs(e => { const n = { ...e }; delete n[k]; return n; }); };
  const submit = () => {
    const e = window.cfwRowErrors(f);
    if (!String(f.debit || '').trim() && !String(f.credit || '').trim() && !e.debit) e.debit = 'ต้องมีสูตรเดบิตหรือเครดิตอย่างน้อย 1 ช่อง';
    if (!/^\d+$/.test(String(f.order).trim()) || Number(f.order) < 1) e.order = 'ลำดับที่ต้องเป็นตัวเลขตั้งแต่ 1';
    if (Object.keys(e).length) { setErrs(e); return; }
    onSave({ name: f.name.trim(), debit: f.debit.trim(), credit: f.credit.trim(), carry: window.cfwSplitCarry(f.carry).join(',') }, Number(f.order));
  };
  const fld = (k, label, ph, mono, req) => (
    <div className="bud-fld" style={{ marginBottom: 12 }}>
      <label className="lt-modal-label">{label}{req && <span className="cfg-required"> *</span>}</label>
      <input className={'cfg-input' + (mono ? ' mono' : '')} value={f[k]} placeholder={ph} autoFocus={k === 'name' && isNew}
             style={errs[k] ? { borderColor: '#E5484D', background: '#FFF6F6' } : null} onChange={e => set(k, e.target.value)} />
      {errs[k] && <div className="cfw4-fld-err">{errs[k].replace(/^(เดบิต|เครดิต|ยกมา): /, '')}</div>}
    </div>
  );
  return (
    <>
      <div className="modal-backdrop" />
      <div className="modal-card cfw-form-modal" {...__g.props} role="dialog" aria-modal="true" style={{ width: 640, maxWidth: '96vw' }}>
        <div className="modal-head" style={{ flex: '0 0 auto' }}>
          <div className="gc-modal-ico"><Icon name={isNew ? 'plus' : 'edit'} /></div>
          <div style={{ minWidth: 0 }}><h2>{isNew ? 'เพิ่มรายการ' : 'แก้ไขรายการ'}</h2></div>
          <span className="spacer" />
          <button className="close-btn" onClick={closeG} aria-label="ปิด"><Icon name="close" /></button>
        </div>
        <div className="modal-body" style={{ flex: '1 1 auto', minHeight: 0, overflowY: 'auto' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '120px minmax(0,1fr)', gap: 12 }}>
            {fld('order', 'ลำดับที่', String(total), true, true)}
            {fld('name', 'ชื่อบัญชี', 'เช่น ลูกหนี้เงินให้กู้', false, true)}
          </div>
          {fld('debit', 'เดบิต', '+drcr(รหัส),+drcr(รหัส-รหัส)', true)}
          {fld('credit', 'เครดิต', '+crdr(รหัส),+crdr(รหัส-รหัส)', true)}
          {fld('carry', 'ยกมา', 'รหัส, ช่วงรหัส เช่น 110101,110111-110112', true)}
        </div>
        <div className="jv-actionbar" style={{ flex: '0 0 auto', position: 'static', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 8, borderTop: '1px solid var(--border)', margin: 0 }}>
          <button className="btn" onClick={closeG}>ยกเลิก</button>
          <button className="btn primary" onClick={submit}><Icon name="check" /> บันทึก</button>
        </div>
      </div>
    </>
  );
}

// ════════════════════════════════════════════════════════════════════
//  หน้าหลัก (รูปแบบหน้าค่าคงที่)
// ════════════════════════════════════════════════════════════════════
function CfWorksheetFormulaPage({ onToast }) {
  const audit = React.useContext(window.AuditContext || React.createContext({ log: () => {} }));
  const [sets, setSets] = useState(window.cfwLoadSets);
  const [type, setType] = useState('เดบิต,เครดิต');
  const [sub, setSub] = useState('เดบิต');
  const [query, setQuery] = useState('');
  const [modal, setModal] = useState(null);   // {mode, row} | 'preview'
  const [hlId, setHlId] = useState(null);
  const [key, setKey] = useState(null);                 // ชุดที่ดึงข้อมูลมาแสดง (ยังไม่ดึง = null)
  const rows = key ? (sets[key] || []) : [];
  const label = key ? window.CFW_SET_LABEL[key] : '';
  const persist = (nextRows) => { const n = { ...sets, [key]: nextRows }; setSets(n); window.cfwSaveSets(n); };
  const log = (o) => audit.log && audit.log({ module: 'บัญชี — สูตรกระดาษทำการกระแสเงินสด', ...o });
  const ask = (o) => window.depAskConfirm ? window.depAskConfirm(o) : o.onOk();

  React.useEffect(() => {
    if (!hlId) return;
    const t0 = setTimeout(() => { const el = document.querySelector('tr[data-cfw-id="' + hlId + '"]'); if (el && el.scrollIntoView) el.scrollIntoView({ block: 'center', behavior: 'smooth' }); }, 120);
    const t1 = setTimeout(() => setHlId(null), 2600);
    return () => { clearTimeout(t0); clearTimeout(t1); };
  }, [hlId]);

  const changeType = (t) => { setType(t); setSub(window.CFW_SUB[t][0]); };
  const load = () => { setKey(window.cfwSetKey(type, sub)); setQuery(''); };
  const shown = rows.map((r, i) => ({ r, order: i + 1 }));

  const save = (data, order) => {
    const isAdd = modal.mode === 'add';
    const base = isAdd ? rows : rows.filter(r => r.id !== modal.row.id);
    const item = isAdd ? { id: window.cfwUid(), enabled: true, ...data } : { ...modal.row, ...data };
    const at = Math.max(0, Math.min(order - 1, base.length));
    const next = [...base.slice(0, at), item, ...base.slice(at)];
    persist(next);
    if (isAdd) log({ action: 'create', target: label, summary: 'เพิ่มรายการ “' + item.name + '” (' + label + ')' });
    else {
      const o = modal.row, ch = [];
      const oldOrder = rows.findIndex(r => r.id === o.id) + 1;
      if (oldOrder !== at + 1) ch.push({ field: 'ลำดับที่', before: String(oldOrder), after: String(at + 1) });
      if (o.name !== data.name) ch.push({ field: 'ชื่อบัญชี', before: o.name, after: data.name });
      if ((o.debit || '') !== data.debit) ch.push({ field: 'เดบิต', before: o.debit || '—', after: data.debit || '—' });
      if ((o.credit || '') !== data.credit) ch.push({ field: 'เครดิต', before: o.credit || '—', after: data.credit || '—' });
      if ((o.carry || '') !== data.carry) ch.push({ field: 'ยกมา', before: o.carry || '—', after: data.carry || '—' });
      log({ action: 'update', target: label, summary: 'แก้ไขรายการ “' + item.name + '” (' + label + ')', changes: ch });
    }
    setModal(null);
    setHlId(item.id);
    window.acctSaved((isAdd ? 'เพิ่ม' : 'บันทึก') + 'รายการ “' + item.name + '” เรียบร้อยแล้ว', onToast);
  };
  const toggleRow = (r) => {
    const on = cfwOn(r);
    const apply = () => {
      persist(rows.map(x => x.id === r.id ? { ...x, enabled: !on } : x));
      log({ action: 'update', target: label, summary: (on ? 'ปิด' : 'เปิด') + 'ใช้งานรายการ “' + r.name + '” (' + label + ')',
        changes: [{ field: 'สถานะใช้งาน', before: on ? 'เปิดใช้งาน' : 'ปิดใช้งาน', after: on ? 'ปิดใช้งาน' : 'เปิดใช้งาน' }] });
      onToast && onToast((on ? 'ปิด' : 'เปิด') + 'ใช้งานรายการ “' + r.name + '” แล้ว');
    };
    if (window.depConfirmOff) window.depConfirmOff(on, r.name, apply,
      'รายการนี้จะไม่ถูกนำไปประมวลผลกระดาษทำการ ข้อมูลเดิมยังคงอยู่', 'ปิดการใช้งานรายการ',
      { effectOn: 'รายการนี้จะถูกนำไปประมวลผลกระดาษทำการอีกครั้ง' });
    else apply();
  };

  const editOrder = modal && modal.mode ? (modal.mode === 'add' ? rows.length + 1 : rows.findIndex(r => r.id === modal.row.id) + 1) : 0;

  return (
    <div className="cfw-page" data-screen-label="หน้าสูตรกระดาษทำการงบกระแสเงินสด">
      <div className="page-actions dep-open-sticky" ref={window.acctStickyRef}>
        <div>
          <h1 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>สูตรกระดาษทำการกระแสเงินสด</h1>
          <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>กำหนดสูตรดึงยอดเดบิต เครดิต และยอดยกมา สำหรับทำงบกระแสเงินสดแบบวิธีทางอ้อม</div>
        </div>
        <span className="spacer" />
        <button className="btn sm" data-keep-top="" disabled={!key} onClick={() => setModal('preview')}><Icon name="report" /> ดูผลประมวล</button>
        <button className="btn primary sm" data-keep-top="" disabled={!key} onClick={() => setModal({ mode: 'add', row: null })}><Icon name="plus" /> เพิ่มรายการ</button>
      </div>

      <div className="search-card" style={{ marginBottom: 12 }}>
        <div className="cfw3-bar" style={{ marginBottom: 0 }}>
          <label className="lt-modal-label" style={{ margin: 0 }}>ประเภททำการ</label>
          <select className="cfg-input" style={{ width: 170, height: 32 }} value={type} onChange={e => changeType(e.target.value)}>
            {window.CFW_TXN_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
          <select className="cfg-input" style={{ width: 190, height: 32 }} value={sub} onChange={e => setSub(e.target.value)}>
            {window.CFW_SUB[type].map(t => <option key={t} value={t}>{t}</option>)}
          </select>
          <button className="btn primary pa-tb-btn" onClick={load}><Icon name="download" size={13} /> ดึงข้อมูล</button>
        </div>
      </div>

      <div className="search-card">
        <div className="section-head" style={{ marginBottom: 12, display: 'flex', alignItems: 'center', gap: 10 }}>
          <h3 style={{ margin: 0, fontSize: 15, fontWeight: 600 }}>{key ? 'กระดาษทำการ · ' + label : 'กระดาษทำการ'}</h3>
        </div>
        {!key ? (
          <div className="empty-state" style={{ padding: '40px 12px', textAlign: 'center', fontSize: 13.5 }}>เลือกประเภททำการ แล้วกด “ดึงข้อมูล”</div>
        ) : (<>
        <div className="table-wrap" style={{ border: 0, overflowX: 'auto' }}>
          <table className="tbl cfw4-tbl" style={{ width: '100%', minWidth: 960, tableLayout: 'fixed' }}>
            <thead>
              <tr>
                <th className="center" style={{ width: 60 }}>ลำดับ</th>
                <th style={{ width: '20%' }}>ชื่อบัญชี</th>
                <th>เดบิต</th>
                <th>เครดิต</th>
                <th style={{ width: '14%' }}>ยกมา</th>
                <th className="center" style={{ width: 110 }}>สถานะ</th>
                <th className="center" style={{ width: 80 }}>ใช้งาน</th>
                <th className="center" style={{ width: 70 }}>ประวัติ</th><th className="center" style={{ width: 104 }}>จัดการ</th>
              </tr>
            </thead>
            <tbody>
              {shown.length === 0 && <tr><td colSpan={9} className="empty-state" style={{ padding: 28 }}>{'— ยังไม่มีรายการ กด “เพิ่มรายการ” —'}</td></tr>}
              {shown.map(({ r, order }) => (
                <tr key={r.id} data-cfw-id={r.id} className={(cfwOn(r) ? '' : 'dat-off') + (hlId === r.id ? ' hl' : '')}>
                  <td className="center mono">{order}</td>
                  <td>{r.name}</td>
                  <td className="fml">{r.debit || '—'}</td>
                  <td className="fml">{r.credit || '—'}</td>
                  <td className="fml">{r.carry || '—'}</td>
                  <td className="center">{window.ConstStatusPill && <window.ConstStatusPill on={cfwOn(r)} />}</td>
                  <td className="center">{window.ConstSwitch && <window.ConstSwitch on={cfwOn(r)} onClick={() => toggleRow(r)} />}</td>
                  <td className="center">{window.EbRecHistBtn && <window.EbRecHistBtn title="ประวัติรายการกระดาษทำการ" module="บัญชี — สูตรกระดาษทำการกระแสเงินสด" code={r.name} match={['“' + r.name + '”']} smp="เพิ่มรายการ" />}</td>
                  <td className="center"><window.AcctCstEditBtn onClick={() => setModal({ mode: 'edit', row: r })} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        </>)}
      </div>

      {modal === 'preview' && <CfwPreviewModal rows={rows} setLabel={label} onClose={() => setModal(null)} />}
      {modal && modal.mode && <CfwFormModal row={modal.row} isNew={modal.mode === 'add'} order={editOrder} total={rows.length + (modal.mode === 'add' ? 1 : 0)} onClose={() => setModal(null)} onSave={save} />}
    </div>
  );
}

Object.assign(window, { CfWorksheetFormulaPage });
