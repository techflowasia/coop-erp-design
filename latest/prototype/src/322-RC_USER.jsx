// ════════════════════════════════════════════════════════════════════
//  ระบบเงินฝาก › ดอกเบี้ย — เปลี่ยนแปลงอัตราดอกเบี้ย
//  เลือกประเภทเงินฝาก (จากหน้ากำหนดประเภทบัญชี) + ประเภทสมาชิก →
//  เห็นอัตราปัจจุบันจากตารางอัตราที่ประเภทนั้นใช้ → แก้อัตรา + วันที่มีผล →
//  บันทึกเป็นแถวใหม่ในตารางอัตรา (เมนูอัตราดอกเบี้ยเงินฝาก) — คำนวณดอกเบี้ยใช้ทันทีเมื่อถึงวันที่มีผล
//  รองรับดอกเบี้ยโปรโมชัน (มีวันหมดอายุ — พ้นวันแล้วกลับไปใช้อัตราปกติ)
// ════════════════════════════════════════════════════════════════════

const RC_USER = 'จันทร์เพ็ญ มาลี';
const RC_MT_FALLBACK = [{ v: 'all', l: 'ทุกประเภท' }, { v: 'regular', l: 'สมาชิกปกติ' }, { v: 'associate', l: 'สมาชิกสมทบ' },
  { v: 'ext-person', l: 'บุคคลภายนอก' }, { v: 'ext-juristic', l: 'นิติบุคคลภายนอก' }];
const RC_MAX = 99999999;

function rcLoad() {
  try { const s = localStorage.getItem('dep_rate_changes'); if (s) return JSON.parse(s); } catch (e) {}
  return [];
}
function rcSave(list) { try { localStorage.setItem('dep_rate_changes', JSON.stringify(list)); } catch (e) {} }
const rcPrevDay = (iso) => { const d = new Date(iso + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() - 1); return d.toISOString().slice(0, 10); };
const rcR2 = (n) => Math.round(Number(n) * 100) / 100;

// แถบปุ่มด้านบนติดหน้าจอเมื่อเลื่อน (แบบเดียวกับหน้าอื่นของเงินฝาก)
const rcStickyRef = (el) => {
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
};

// อัตราที่มีผล ณ วันที่ ของประเภทสมาชิก (ไม่พบเฉพาะประเภท → ใช้ของ “ทุกประเภท”)
function rcCurrentTiers(tb, mt, date) {
  if (!tb) return { rows: [], mt: mt };
  const act = (tb.rows || []).filter(r => (!r.effectiveDate || r.effectiveDate <= date) && (!r.endDate || r.endDate >= date));
  const pick = (m) => {
    const rs = act.filter(r => (r.memberType || 'all') === m);
    const last = rs.reduce((x, r) => (r.effectiveDate || '') > x ? (r.effectiveDate || '') : x, '');
    return rs.filter(r => (r.effectiveDate || '') === last).sort((a, b) => Number(a.balFrom || 0) - Number(b.balFrom || 0));
  };
  let rows = pick(mt); let used = mt;
  if (!rows.length && mt !== 'all') { rows = pick('all'); used = 'all'; }
  return { rows, mt: used };
}

function DepRateChangePage({ onToast }) {
  const audit = React.useContext(window.AuditContext || React.createContext({ log: () => {} }));
  const accTypes = useMemo(() => (window.datLoad ? window.datLoad() : (window.DEP_ACCTYPE_SEED || [])).filter(t => t.enabled !== false), []);
  const MT = window.DEP_INT_MT || RC_MT_FALLBACK;
  const mtLabel = (v) => (MT.find(m => m.v === v) || {}).l || v || '—';
  const today = window.DEP_OPS_TODAY || new Date().toISOString().slice(0, 10);

  const [typeCode, setTypeCode] = useState(accTypes[0]?.code || '');
  const [promo, setPromo] = useState(false);
  const [usage, setUsage] = useState('all');
  const [effDate, setEffDate] = useState(today);
  const [endDate, setEndDate] = useState(today);
  const [tables, setTables] = useState(() => (window.depIntTables ? window.depIntTables() : []));
  const [rows, setRows] = useState([]);
  const [history, setHistory] = useState(rcLoad);
  const [ask, setAsk] = useState(false);

  const accType = accTypes.find(t => t.code === typeCode);
  const tb = useMemo(() => {
    const t = accType && window.dpcRateTableOf ? window.dpcRateTableOf(accType, usage) : null;
    return t ? (tables.find(x => x.code === t.code) || t) : null;
  }, [accType, usage, tables]);
  const cur = useMemo(() => rcCurrentTiers(tb, usage, today), [tb, usage, today]);
  const oldRateOf = (from) => { const h = cur.rows.find(r => rcR2(r.balFrom || 0) === rcR2(from || 0)); return h ? Number(h.rate) : null; };

  // เลือกประเภท / ประเภทสมาชิกใหม่ → ตั้งต้นตารางจากอัตราปัจจุบัน
  useEffect(() => {
    setRows(cur.rows.length ? cur.rows.map(r => ({ from: String(Number(r.balFrom || 0)), rate: String(Number(r.rate)) })) : [{ from: '0', rate: '' }]);
  }, [typeCode, usage, tb && tb.code]);

  const setRow = (i, k, v) => setRows(rs => rs.map((r, idx) => idx === i ? { ...r, [k]: v } : r));
  const addRow = () => setRows(rs => [...rs, { from: '', rate: '' }]);
  const delRow = (i) => setRows(rs => rs.length > 1 ? rs.filter((_, idx) => idx !== i) : rs);

  // แถวที่กรอกแล้ว — แถวว่างไม่นับ
  const filled = rows.map((r, i) => ({ ...r, i })).filter(r => String(r.from).trim() !== '' || String(r.rate).trim() !== '');
  const dupFrom = useMemo(() => {
    const seen = {}; const bad = new Set();
    filled.forEach(r => { if (String(r.from).trim() === '') return; const v = String(rcR2(r.from)); if (seen[v] != null) { bad.add(r.i); bad.add(seen[v]); } else seen[v] = r.i; });
    return bad;
  }, [rows]);
  const incomplete = filled.some(r => String(r.from).trim() === '' || String(r.rate).trim() === '' || isNaN(Number(r.rate)) || Number(r.rate) < 0);
  const validRows = filled.filter(r => String(r.from).trim() !== '' && String(r.rate).trim() !== '' && !isNaN(Number(r.rate)))
    .map(r => ({ from: rcR2(r.from), rate: Number(r.rate) })).sort((a, b) => a.from - b.from);

  // ชนกับอัตราที่ตั้งไว้แล้วในตาราง
  const clash = useMemo(() => {
    if (!tb) return null;
    const rs = (tb.rows || []).filter(r => (r.memberType || 'all') === usage);
    if (!promo) { const f = rs.find(r => !r.promo && (r.effectiveDate || '') >= effDate); return f ? 'มีอัตราที่กำหนดให้มีผลตั้งแต่ ' + fmt.date(f.effectiveDate) + ' อยู่แล้ว — เลือกวันที่มีผลหลังวันนั้น หรือแก้ที่เมนูอัตราดอกเบี้ยเงินฝาก' : null; }
    const f = rs.find(r => r.promo && (r.effectiveDate || '') <= endDate && effDate <= (r.endDate || '9999-12-31'));
    return f ? 'ช่วงโปรโมชันทับกับโปรโมชันเดิม ' + fmt.date(f.effectiveDate) + ' – ' + fmt.date(f.endDate) : null;
  }, [tb, usage, promo, effDate, endDate]);

  const dateErr = promo && (!endDate || endDate < effDate);
  const errMsg = !tb ? 'ประเภทเงินฝากนี้ยังไม่ได้ผูกตารางอัตราดอกเบี้ย — กำหนดที่หน้าประเภทบัญชีเงินฝาก แท็บ “กำหนดอัตรา Int./Div.”'
    : dupFrom.size > 0 ? 'มีช่วง “ตั้งแต่” ซ้ำกัน (แถวสีแดง) — กรุณาแก้ไขก่อนบันทึก'
    : incomplete ? 'กรอกยอด “ตั้งแต่” และอัตราดอกเบี้ยให้ครบทุกแถว (หรือลบแถวที่ไม่ใช้)'
    : !validRows.length ? 'ยังไม่มีอัตราดอกเบี้ย'
    : dateErr ? 'วันที่สิ้นสุดต้องไม่ก่อนวันที่มีผล'
    : clash;
  const canSubmit = !!typeCode && !errMsg;

  const submit = () => {
    setAsk(false);
    const stamp = Date.now().toString(36);
    const newRows = validRows.map((r, i) => ({
      id: tb.code + '-RC' + stamp + '-' + (i + 1), effectiveDate: effDate, endDate: promo ? endDate : '', memberType: usage,
      balFrom: r.from, balTo: i < validRows.length - 1 ? rcR2(validRows[i + 1].from - 0.01) : RC_MAX, rate: r.rate,
      promo: promo || undefined, user: RC_USER, date: today,
    }));
    const recId = 'RC-2569-' + String(history.length + 1).padStart(4, '0');
    const nextTables = tables.map(t => {
      if (t.code !== tb.code) return t;
      // อัตราปกติชุดเดิมของประเภทสมาชิกนี้ สิ้นสุดก่อนวันที่มีผลใหม่ 1 วัน
      const kept = (t.rows || []).map(r => (!promo && !r.promo && (r.memberType || 'all') === usage && (r.effectiveDate || '') < effDate && (!r.endDate || r.endDate >= effDate))
        ? { ...r, endDate: rcPrevDay(effDate) } : r);
      const ts = new Date(); const p = (n) => String(n).padStart(2, '0');
      return { ...t, rows: [...newRows, ...kept],
        history: [{ ts: ts.getFullYear() + '-' + p(ts.getMonth() + 1) + '-' + p(ts.getDate()) + 'T' + p(ts.getHours()) + ':' + p(ts.getMinutes()),
          user: RC_USER, action: 'update', summary: (promo ? 'อัตราโปรโมชัน' : 'เปลี่ยนอัตรา') + ' (' + recId + ') มีผล ' + fmt.date(effDate) + ' · ' + newRows.length + ' ช่วง' }, ...(t.history || [])] };
    });
    if (window.depIntTablesSave) window.depIntTablesSave(nextTables);
    setTables(nextTables);
    const rec = {
      id: recId, code: typeCode, name: accType?.name || typeCode, table: tb.code,
      promo, usage, usageLabel: mtLabel(usage), effDate, endDate: promo ? endDate : '',
      rows: validRows.map(r => ({ ...r, old: oldRateOf(r.from) })), by: RC_USER, savedAt: new Date().toISOString(),
    };
    const next = [rec, ...history];
    setHistory(next); rcSave(next);
    audit.log({ action: 'update', module: 'เงินฝาก — เปลี่ยนแปลงอัตราดอกเบี้ย',
      target: `${rec.code} · ${rec.name} · ${tb.code}`,
      summary: `เปลี่ยนอัตราดอกเบี้ย “${rec.name}” (${rec.rows.length} ช่วง)${promo ? ' · โปรโมชัน' : ''} มีผล ${fmt.date(effDate)}`,
      changes: rec.rows.map(r => ({ field: `ตั้งแต่ ${fmt.money(r.from, 2)}`, before: r.old == null ? '—' : r.old.toFixed(3) + '%', after: r.rate.toFixed(3) + '%' })) });
    if (window.depSuccess) window.depSuccess({ title: 'บันทึกการเปลี่ยนแปลงสำเร็จ', desc: `อัตราดอกเบี้ย “${rec.name}” (${rec.rows.length} ช่วง) มีผล ${fmt.date(effDate)}${promo ? ' ถึง ' + fmt.date(endDate) : ''} — บันทึกลงตาราง ${tb.code} แล้ว` });
    else onToast && onToast(`บันทึกการเปลี่ยนแปลงอัตราดอกเบี้ย “${rec.name}” เรียบร้อย`);
  };

  return (
    <div data-screen-label="หน้าเปลี่ยนแปลงอัตราดอกเบี้ยเงินฝาก">
      <div className="page-actions dep-open-sticky" ref={rcStickyRef}>
        <div>
          <h1 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>เปลี่ยนแปลงอัตราดอกเบี้ย</h1>
          <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>ปรับอัตราดอกเบี้ยเงินฝากตามช่วงยอดเงินและวันที่มีผล — รองรับดอกเบี้ยโปรโมชันที่มีวันหมดอายุ</div>
        </div>
        <span className="spacer" />
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn primary" data-keep-top="" disabled={!canSubmit} title={errMsg || ''} onClick={() => setAsk(true)}><Icon name="check" /> บันทึกการเปลี่ยนแปลง</button>
        </div>
      </div>

      <div className="search-card dat-section">
        <DepSecHead icon="money" title="ขอบเขตการเปลี่ยนแปลง" />
        <div className="dat-grid" style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}>
          <DatFieldLite label="ประเภทเงินฝาก" required>
            <select className="cfg-input" value={typeCode} onChange={(e) => setTypeCode(e.target.value)}>
              {accTypes.map(t => <option key={t.code} value={t.code}>{t.name}</option>)}
            </select>
          </DatFieldLite>
          <DatFieldLite label="ประเภทการใช้">
            <select className="cfg-input" value={usage} onChange={(e) => setUsage(e.target.value)}>
              {MT.map(u => <option key={u.v} value={u.v}>{u.l}</option>)}
            </select>
          </DatFieldLite>
          <DatFieldLite label="ดอกเบี้ยโปรโมชัน">
            <label className={"rc-promo" + (promo ? ' on' : '')}>
              <input type="checkbox" checked={promo} onChange={(e) => setPromo(e.target.checked)} />
              <Icon name={promo ? 'check' : 'calendar'} size={14} />
              <span>ดอกเบี้ยโปรโมชัน — มีวันหมดอายุ</span>
            </label>
          </DatFieldLite>
          <DatFieldLite label="วันที่มีผล" required>
            <window.ThaiDateField value={effDate} onChange={(v) => setEffDate(v)} />
          </DatFieldLite>
          <DatFieldLite label="วันที่สิ้นสุด" required={promo}>
            <div style={promo ? undefined : { opacity: .55, pointerEvents: 'none' }}><window.ThaiDateField value={promo ? endDate : ''} onChange={(v) => setEndDate(v)} /></div>
          </DatFieldLite>
          <DatFieldLite label="ตารางอัตราที่ใช้">
            <input className="cfg-input mono" readOnly disabled value={tb ? tb.code + ' · ' + tb.name.replace(new RegExp('^' + tb.code + '-'), '') : 'ยังไม่ได้ผูกตารางอัตรา'}
                   style={{ background: 'var(--surface-disabled, #f5f5f5)', color: tb ? undefined : 'var(--danger)' }} />
          </DatFieldLite>
        </div>
        {dateErr && (
          <div style={{ padding: '0 16px 14px', color: 'var(--danger)', fontSize: 12 }}><Icon name="info" size={12} /> วันที่สิ้นสุดต้องไม่ก่อนวันที่มีผล</div>
        )}
      </div>

      <div className="search-card" style={{ padding: 0, overflow: 'hidden', marginTop: 12 }}>
        <div className="sh-grid-head">
          <div>
            <div className="sh-grid-title">อัตราดอกเบี้ยตามช่วงยอดเงิน <span className="muted" style={{ fontWeight: 400 }}>· {rows.length} ช่วง</span></div>
            <div className="muted" style={{ fontSize: 11.5, marginTop: 2 }}>
              {cur.rows.length
                ? <>ตั้งต้นจากอัตราที่ใช้อยู่วันนี้{cur.mt !== usage ? ' (ของ “' + mtLabel(cur.mt) + '”)' : ''} — แก้ตัวเลขที่ต้องการ แล้วกดบันทึกด้านบน · ระบบใช้ช่วงที่สูงสุดซึ่งไม่เกินยอดคงเหลือ</>
                : 'ยังไม่มีอัตราที่ใช้อยู่ — กำหนดอัตราต่อปีสำหรับยอดเงินคงเหลือ “ตั้งแต่ ( ≥ )” ที่ระบุ'}
            </div>
          </div>
          <button className="btn primary sm" onClick={addRow}><Icon name="plus" /> เพิ่มรายการ</button>
        </div>
        <div className="table-wrap" style={{ margin: '12px 16px 16px', overflowX: 'auto' }}>
          <table className="tbl" style={{ minWidth: 640 }}>
            <thead>
              <tr>
                <th style={{ minWidth: 220 }}>ตั้งแต่ ( ≥ ) บาท</th>
                <th className="right" style={{ width: 150 }}>อัตราปัจจุบัน (%)</th>
                <th className="right" style={{ width: 200 }}>อัตราใหม่ (% ต่อปี)</th>
                <th className="center" style={{ width: 64 }}>จัดการ</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => {
                const old = String(r.from).trim() !== '' ? oldRateOf(r.from) : null;
                const changed = old != null && r.rate !== '' && Number(r.rate) !== old;
                return (
                  <tr key={i} style={dupFrom.has(i) ? { background: 'var(--danger-50)' } : null}>
                    <td className="num-cell"><input className="sh-grid-input" type="number" step="0.01" value={r.from} onChange={(e) => setRow(i, 'from', e.target.value)} placeholder="0.00" style={{ textAlign: 'right', maxWidth: 'none' }} /></td>
                    <td className="right mono muted">{old == null ? '—' : old.toFixed(3)}</td>
                    <td className="num-cell"><input className="sh-grid-input" type="number" step="0.001" value={r.rate} onChange={(e) => setRow(i, 'rate', e.target.value)} placeholder="0.000" style={{ textAlign: 'right', maxWidth: 'none', fontWeight: changed ? 600 : undefined }} /></td>
                    <td className="center"><button className="btn sm tt-del-btn" onClick={() => delRow(i)} disabled={rows.length <= 1} title="ลบรายการ" aria-label="ลบรายการ"><Icon name="trash" size={13} /></button></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="sh-grid-foot muted" style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span><Icon name="info" size={12} /> {errMsg && (dupFrom.size > 0 || clash || !tb) ? <span style={{ color: 'var(--danger)' }}>{errMsg}</span> : 'เพิ่มได้หลายช่วงเพื่อคิดดอกเบี้ยแบบขั้นบันได'}</span>
        </div>
      </div>

      {history.length > 0 && (
        <div className="search-card" style={{ padding: 0, overflow: 'hidden', marginTop: 12 }}>
          <div className="sh-grid-head"><div className="sh-grid-title">ประวัติการเปลี่ยนแปลงล่าสุด <span className="muted" style={{ fontWeight: 400 }}>· {history.length} รายการ</span></div></div>
          <div className="table-wrap" style={{ margin: '12px 16px 16px', overflowX: 'auto' }}>
            <table className="tbl" style={{ minWidth: 860 }}>
              <thead>
                <tr>
                  <th style={{ width: 130 }}>เลขที่</th>
                  <th style={{ minWidth: 180 }}>ประเภทเงินฝาก</th>
                  <th className="center" style={{ width: 100 }}>ตารางอัตรา</th>
                  <th className="center" style={{ width: 120 }}>ประเภทการใช้</th>
                  <th className="center" style={{ width: 150 }}>มีผล</th>
                  <th className="center" style={{ width: 100 }}>โปรโมชัน</th>
                  <th className="center" style={{ width: 80 }}>ช่วงอัตรา</th>
                  <th style={{ minWidth: 140 }}>ผู้บันทึก</th>
                </tr>
              </thead>
              <tbody>
                {history.map(h => (
                  <tr key={h.id}>
                    <td className="mono">{h.id}</td>
                    <td>{h.name}</td>
                    <td className="center mono">{h.table || '—'}</td>
                    <td className="center">{h.usageLabel || mtLabel(h.usage)}</td>
                    <td className="center mono">{fmt.date(h.effDate)}{h.promo && h.endDate ? <span className="muted"> → {fmt.date(h.endDate)}</span> : ''}</td>
                    <td className="center">{h.promo ? <span className="chip success"><span className="dot-c" />โปรโมชัน</span> : <span className="muted">ปกติ</span>}</td>
                    <td className="center">{h.rows.length}</td>
                    <td>{h.by}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {ask && window.DepConfirmModal && (
        <window.DepConfirmModal title="ยืนยันการเปลี่ยนแปลงอัตราดอกเบี้ย" okLabel="ยืนยันบันทึก"
          lines={[
            ['ประเภทเงินฝาก', accType ? accType.name : typeCode],
            ['ประเภทการใช้', mtLabel(usage)],
            ['ตารางอัตรา', tb ? tb.code : '—'],
            ['วันที่มีผล', fmt.date(effDate) + (promo ? ' ถึง ' + fmt.date(endDate) + ' (โปรโมชัน)' : '')],
            ...validRows.map(r => { const o = oldRateOf(r.from); return ['ตั้งแต่ ' + fmt.money(r.from, 2) + ' บ.', (o != null && o !== r.rate ? o.toFixed(3) + '% → ' : '') + r.rate.toFixed(3) + '%']; }),
          ]}
          onOk={submit} onClose={() => setAsk(false)} />
      )}
    </div>
  );
}

Object.assign(window, { DepRateChangePage });
