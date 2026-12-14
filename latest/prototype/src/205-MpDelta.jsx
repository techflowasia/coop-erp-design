// ════════════════════════════════════════════════════════════════════
//  ระบบงานการเงินการลงทุน › การทำงาน — ราคาตลาดประจำวัน
//  อัปเดทราคาตลาดของสินทรัพย์ลงทุน (ตั๋วเงินคลัง · พันธบัตร · กองทุนส่วนบุคคล ·
//  กองทุนรวม · หุ้นสามัญ · บริษัทเอกชนในตลาดหลักทรัพย์) แล้วคำนวณมูลค่าตลาด
//  · % เปลี่ยนแปลงรายวัน · % การเติบโต (เทียบต้นทุน) แบบ Real-time
// ════════════════════════════════════════════════════════════════════

// ป้าย % แบบมีสี (เขียวขึ้น/แดงลง)
function MpDelta({ pct, size }) {
  const v = Number(pct || 0);
  const tone = v > 0.0001 ? 'success' : v < -0.0001 ? 'danger' : 'muted';
  const arrow = v > 0.0001 ? '▲' : v < -0.0001 ? '▼' : '–';
  return (
    <span className={"mp-delta " + tone} style={size ? { fontSize: size } : undefined}>
      <span className="mp-delta-ar">{arrow}</span>{Math.abs(v).toFixed(2)}%
    </span>
  );
}

// แถวหัวข้อ + ปุ่มติดด้านบนเมื่อเลื่อน (แบบหน้ารายละเอียด)
const mpSticky = (el) => {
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

const mpFmtPrice = (v) => Number(v || 0).toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 4 });

// ─── รายการทยอยคืนเงินต้น (รอบ 13 · BR-INV-090 (ฉ)) ───────────────────────────────
//  ราคาตลาดของรายการประเภทนี้ระบุเป็น "ร้อยละของหน้าตั๋วคงเหลือ" (ไม่มีจำนวนหน่วย) · มูลค่าตลาด = ต้นคงเหลือ × ราคา ÷ 100 · ต้นทุนที่เทียบ = ราคาทุนคงเหลือ
const mpInst = (r) => !!(window.ivIsInstallment && window.ivIsInstallment(r));
const mpPriceOf = (st, r) => {
  if (!mpInst(r)) return window.ivMarketPriceOf(st, r);
  const o = st && st.prices ? st.prices[r.securityCode] : null;
  const bal = window.ivPrincipalState(r).balance;
  const def = bal > 0 ? +(Number(r.currentValue || 0) / bal * 100).toFixed(4) : 0;
  const price = (o && o.price != null) ? o.price : def;
  const prevClose = (o && o.prevClose != null) ? o.prevClose : window.ivDerivePrevClose(r, price);
  return { price, prevClose, asOf: (o && o.asOf) || (st && st.asOf) || window.ivMarketDefaultDate() };
};

function MarketPricePage({ onToast }) {
  const audit = React.useContext(window.AuditContext || React.createContext({ log: () => {} }));
  const [port, setPort] = useState(window.ivLoadPort);
  const [store, setStore] = useState(window.ivLoadMarket);
  const [asOf, setAsOf] = useState(store.asOf || window.ivMarketDefaultDate());
  const MP_F0 = { q: '', cat: '' };
  const [f, setF] = useState(MP_F0);
  const [qf, setQf] = useState(MP_F0);
  const [askLeave, setAskLeave] = useState(null);
  const [histRec, setHistRec] = useState(null);

  // หมวดของรายการ: ตามตารางหมวดราคาตลาด ถ้าไม่อยู่ในหมวด แต่ค่าคงที่ประเภทสินทรัพย์ตั้ง "ต้องบันทึกมูลค่าตลาด" → อื่น ๆ
  const catOf = (r) => window.ivMarketCatOf(r.assetTypeCode)
    || { key: 'other', label: ((window.ivAssetType && window.ivAssetType(r.assetTypeCode)) || {}).name || 'อื่น ๆ' };
  // รายการที่ต้องอ้างอิงราคาตลาด: ถือครองอยู่ + (อยู่ในหมวดราคาตลาด หรือค่าคงที่ประเภทสินทรัพย์ตั้งให้ต้องบันทึกมูลค่าตลาด)
  const needs = window.ivNeedsMarketPrice || ((c) => !!window.ivMarketCatOf(c));
  const rows = port.filter(p => p.status === 'active' && needs(p.assetTypeCode));

  const snap = (st) => { const o = {}; rows.forEach(r => { o[r.securityCode] = String(mpPriceOf(st, r).price); }); return o; };
  const [base, setBase] = useState(() => snap(store));
  const [prices, setPrices] = useState(() => snap(store));
  const setPrice = (code, v) => setPrices(p => ({ ...p, [code]: v }));
  const changed = rows.filter(r => Number(prices[r.securityCode] || 0) !== Number(base[r.securityCode] || 0)).length;
  const dateChanged = asOf !== (store.asOf || window.ivMarketDefaultDate());
  const dirty = changed > 0 || dateChanged;

  // กันข้อมูลหาย: ออกจากหน้า (กดเมนู/รีเฟรช) ขณะยังไม่บันทึก → ถามก่อน
  const dirtyRef = React.useRef(false); dirtyRef.current = dirty;
  useEffect(() => {
    const onClick = (e) => {
      if (!dirtyRef.current) return;
      const t = e.target.closest && e.target.closest('.sidebar-subitem,.sidebar-item,.breadcrumb-bar a,.breadcrumb-bar [class*="crumb"],a,button,[role="button"],li,[data-route]');
      if (!t || t.closest('main') || t.closest('.modal-card,.dep-dlg,[role="dialog"],.app-action-bar')) return;
      e.preventDefault(); e.stopPropagation();
      setAskLeave({ el: t });
    };
    const onUnload = (e) => { if (dirtyRef.current) { e.preventDefault(); e.returnValue = ''; } };
    document.addEventListener('click', onClick, true);
    window.addEventListener('beforeunload', onUnload);
    return () => { document.removeEventListener('click', onClick, true); window.removeEventListener('beforeunload', onUnload); };
  }, []);

  const cats = window.IV_MARKET_CATEGORIES || [];
  const hasOther = rows.some(r => catOf(r).key === 'other');
  const shown = rows.filter(r => {
    if (qf.cat && catOf(r).key !== qf.cat) return false;
    if (qf.q.trim()) { const n = qf.q.toLowerCase(); return [r.securityName, r.securityCode, r.id].some(v => String(v || '').toLowerCase().includes(n)); }
    return true;
  });

  const metric = (r) => {
    const mk = mpPriceOf(store, r);
    const raw = prices[r.securityCode];
    const price = Number(raw === '' || raw == null ? mk.price : raw) || 0;
    const prevClose = mk.prevClose;
    const inst = mpInst(r);
    const st = inst ? window.ivPrincipalState(r) : null;   // ทยอยคืนต้น: มูลค่าตามต้นคงเหลือ · ต้นทุน = ราคาทุนคงเหลือ
    const mv = inst ? window.ivpR2(st.balance * price / 100) : window.ivMarketValue(r, price);
    const prevValue = inst ? window.ivpR2(st.balance * prevClose / 100) : window.ivMarketValue(r, prevClose);
    const day = window.ivMarketDayChange(price, prevClose);
    const cost = inst ? st.costLeft : (r.investAmount || 0);
    const growth = inst ? (cost ? (mv - cost) / cost * 100 : 0) : window.ivGrowthPct(r, mv);
    return { price, prevClose, mv, prevValue, day, growth, cost, inst, st };
  };

  // สรุปยอดของรายการที่แสดง
  const tot = shown.reduce((a, r) => {
    const m = metric(r);
    a.mv += m.mv; a.prev += m.prevValue; a.cost += m.cost;
    return a;
  }, { mv: 0, prev: 0, cost: 0 });
  const dayValue = tot.mv - tot.prev;
  const dayPct = tot.prev ? (dayValue / tot.prev) * 100 : 0;
  const unreal = tot.mv - tot.cost;
  const growthPct = tot.cost ? (unreal / tot.cost) * 100 : 0;
  const countByCat = (k) => rows.filter(r => catOf(r).key === k).length;
  // จัดกลุ่มแถวตามหมวด (เรียงตามลำดับหมวด แล้วตามด้วย อื่น ๆ)
  const groups = [...cats.map(c => ({ key: c.key, label: c.label })), { key: 'other', label: 'อื่น ๆ' }]
    .map(g => ({ ...g, items: shown.filter(r => catOf(r).key === g.key) }))
    .filter(g => g.items.length > 0);
  const sign = (v) => (v >= 0 ? '+' : '−') + ' ' + fmt.money(Math.abs(v), 2) + ' บาท';

  const cancel = () => { setPrices(base); setAsOf(store.asOf || window.ivMarketDefaultDate()); };
  // เปลี่ยนวันที่ราคา → โหลดราคาที่เคยบันทึกของวันนั้นมาแสดง (ถ้ามี) · ห้ามวันในอนาคต
  const changeDate = (v) => {
    setAsOf(v);
    if (!v) return;
    setPrices(p => { const o = { ...p }; rows.forEach(r => { const h = ((store.history || {})[r.securityCode] || []).find(x => x.date === v); if (h) o[r.securityCode] = String(h.price); }); return o; });
  };
  const dateErr = !asOf ? 'กรุณาระบุวันที่ของราคา' : asOf > ivToday() ? 'วันที่ของราคาต้องไม่เป็นวันในอนาคต' : '';
  const badPrice = rows.filter(r => { const v = prices[r.securityCode]; return v !== '' && v != null && !(Number(v) > 0); });
  const priceErr = badPrice.length ? 'ราคาต้องมากกว่า 0 (' + badPrice.map(r => r.securityCode).join(', ') + ')' : '';
  const save = () => {
    if (dateErr || priceErr) return;
    const next = JSON.parse(JSON.stringify(port));
    const nstore = { asOf, prices: { ...(store.prices || {}) } };
    // บันทึกเฉพาะแถวที่มีราคาวันนั้น (ช่องว่างไม่ใช้ราคาเดิมแทน)
    rows.filter(r => Number(prices[r.securityCode]) > 0).forEach(r => {
      const m = metric(r);
      const old = (store.prices || {})[r.securityCode];
      // ราคาวันก่อนหน้ากลายเป็น "ราคาปิดก่อนหน้า" เมื่อบันทึกวันใหม่ (บันทึกซ้ำวันเดิม → คงราคาปิดเดิม)
      const prevClose = old && old.price != null && old.asOf && old.asOf !== asOf ? old.price : m.prevClose;
      nstore.prices[r.securityCode] = { price: +m.price.toFixed(4), prevClose, asOf };
      // เก็บประวัติราคา (1 รายการต่อวัน — บันทึกซ้ำวันเดิมจะแทนที่)
      const hist = ((store.history || {})[r.securityCode] || []).filter(h => h.date !== asOf);
      nstore.history = nstore.history || { ...(store.history || {}) };
      nstore.history[r.securityCode] = [...hist, { date: asOf, price: +m.price.toFixed(4), prevClose, by: IV_USER, ts: ivNow() }];
      const rec = next.find(x => x.id === r.id);
      if (rec) { rec.currentValue = Math.round(m.mv); rec.marketPrice = +m.price.toFixed(4); rec.marketAsOf = asOf; }
    });
    window.ivSavePort(next); setPort(next);
    window.ivSaveMarket(nstore); setStore(nstore);
    setBase({ ...prices });
    audit.log({ action: 'update', module: 'การเงินการลงทุน — ราคาตลาดประจำวัน',
      target: `ราคาตลาด ณ ${asOf}`, summary: `อัปเดทราคาตลาดประจำวัน ${rows.length} หลักทรัพย์ (มูลค่าตลาดรวม ${fmt.money(tot.mv, 2)} บาท)`,
      changes: [{ field: 'มูลค่าตลาดรวม', before: fmt.money(tot.prev, 2), after: fmt.money(tot.mv, 2) }] });
    onToast && onToast(`บันทึกราคาตลาดประจำวัน ณ ${fmt.date(asOf)} เรียบร้อย — อัปเดท ${rows.length} หลักทรัพย์`);
  };

  const DateF = window.ThaiDateField;

  return (
    <div className="cfg-srch-std" data-screen-label="หน้าราคาตลาดประจำวัน">
      <div className="page-actions dep-open-sticky" ref={mpSticky}>
        <div>
          <h1 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>ราคาตลาดประจำวัน</h1>
          <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>
            อัปเดทราคาตลาดของสินทรัพย์ลงทุน เพื่อคำนวณมูลค่าตลาดและ % การเติบโตของพอร์ตแบบ Real-time
          </div>
        </div>
        <span className="spacer" />
        <div className="mp-asof" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <label className="mp-asof-k">ราคา ณ วันที่</label>
          <div style={{ width: 170 }}>
            {DateF ? <DateF value={asOf} onChange={changeDate} />
                   : <input className="cfg-input" type="date" value={asOf} onChange={(e) => changeDate(e.target.value)} />}
          </div>
        </div>
        {dirty && <span className="muted" style={{ fontSize: 12, whiteSpace: 'nowrap' }}>แก้ไขแล้ว {changed} รายการ · ยังไม่บันทึก</span>}
        <button className="btn sm" data-keep-top="" onClick={cancel} disabled={!dirty}>ยกเลิก</button>
        <button className="btn primary sm" data-keep-top="" onClick={save} disabled={!dirty || !!dateErr || !!priceErr}><Icon name="check" /> บันทึกราคาตลาด</button>
      </div>
      {(dateErr || priceErr) && <div className="dep-error" role="alert" style={{ marginBottom: 8 }}><Icon name="info" size={13} /> {dateErr || priceErr}</div>}

      {/* สรุป */}
      <div className="summary-row dmd-kpis" style={{ gridTemplateColumns: 'repeat(4, 1fr)', marginTop: 0 }}>
        <IvStat label="มูลค่าตลาดรวม" value={fmt.money(tot.mv, 2) + ' บาท'} sub={shown.length + ' หลักทรัพย์'} />
        <IvStat label="ต้นทุนรวม" value={fmt.money(tot.cost, 2) + ' บาท'} sub="เงินลงทุน (ราคาทุน)" />
        <div className="summary-card">
          <div className="label">เปลี่ยนแปลงวันนี้</div>
          <div className="value" style={{ color: dayValue >= 0 ? 'var(--success)' : 'var(--danger)' }}>{sign(dayValue)}</div>
          <div className="sub"><MpDelta pct={dayPct} /> เทียบราคาปิดก่อนหน้า</div>
        </div>
        <div className="summary-card">
          <div className="label">กำไร/ขาดทุนที่ยังไม่รับรู้</div>
          <div className="value" style={{ color: unreal >= 0 ? 'var(--success)' : 'var(--danger)' }}>{sign(unreal)}</div>
          <div className="sub"><MpDelta pct={growthPct} /> % การเติบโต (เทียบต้นทุน)</div>
        </div>
      </div>

      <div className="search-card" style={{ marginTop: 12 }}>
        <IvCfgToolbar q={f.q} onQ={(v) => setF(s => ({ ...s, q: v }))} placeholder="ค้นหาชื่อหลักทรัพย์, รหัส, เลขที่รายการ..."
          onSearch={() => setQf(f)} onReset={() => { setF(MP_F0); setQf(MP_F0); }} count={shown.length} total={rows.length} unit="หลักทรัพย์">
          <select className="filter-select" value={f.cat} onChange={(e) => setF(s => ({ ...s, cat: e.target.value }))}>
            <option value="">ทุกหมวด ({rows.length})</option>
            {cats.map(c => <option key={c.key} value={c.key}>{c.label} ({countByCat(c.key)})</option>)}
            {hasOther && <option value="other">อื่น ๆ ({countByCat('other')})</option>}
          </select>
        </IvCfgToolbar>

        <div className="table-wrap"><div className="table-scroll">
          {/* cc-ledger-tbl = ไม่แบ่งหน้าอัตโนมัติ (กรอกราคาทั้งหมดในหน้าเดียว) */}
          <table className="tbl mp-tbl cc-ledger-tbl" style={{ minWidth: 960 }}>
            <thead>
              <tr>
                <th style={{ minWidth: 220 }}>หลักทรัพย์</th>
                <th className="right" style={{ width: 120 }}>ราคาปิดก่อนหน้า</th>
                <th className="center" style={{ width: 190 }}>ราคาวันนี้</th>
                <th className="right" style={{ width: 96 }}>เปลี่ยนแปลง</th>
                <th className="right" style={{ width: 130 }}>มูลค่าตลาด</th>
                <th className="right" style={{ width: 120 }}>ต้นทุน</th>
                <th className="right" style={{ width: 90 }}>% เติบโต</th>
              </tr>
            </thead>
            <tbody>
              {shown.length === 0 && <tr><td colSpan="7" className="empty-state" style={{ padding: 28 }}>— ไม่พบหลักทรัพย์ตามเงื่อนไข —</td></tr>}
              {groups.map(g => {
                const gt = g.items.reduce((a, r) => { const m = metric(r); a.mv += m.mv; a.cost += m.cost; return a; }, { mv: 0, cost: 0 });
                return (
                <React.Fragment key={g.key}>
                <tr className="mp-group-row">
                  <td colSpan="4" style={{ background: 'var(--surface-2, #fafafa)', fontWeight: 600, fontSize: 13 }}>
                    {g.label} <span className="muted" style={{ fontWeight: 400 }}>({g.items.length})</span>
                  </td>
                  <td className="right mono" style={{ background: 'var(--surface-2, #fafafa)', fontSize: 12 }}>{fmt.money(gt.mv, 2)}</td>
                  <td className="right mono" style={{ background: 'var(--surface-2, #fafafa)', fontSize: 12 }}>{fmt.money(gt.cost, 2)}</td>
                  <td className="right" style={{ background: 'var(--surface-2, #fafafa)' }}><MpDelta pct={gt.cost ? (gt.mv - gt.cost) / gt.cost * 100 : 0} /></td>
                </tr>
              {g.items.map(r => {
                const m = metric(r);
                const edited = Number(prices[r.securityCode] || 0) !== Number(base[r.securityCode] || 0);
                return (
                  <tr key={r.id}>
                    <td>
                      <div className="lt-row-name">{r.securityName}</div>
                      <div className="lt-row-note muted mono">{r.securityCode} · {r.id}</div>
                      {m.inst && <div className="muted" style={{ fontSize: 10.5 }}>ทยอยคืนเงินต้น · ต้นคงเหลือ {fmt.money(m.st.balance, 2)} จากหน้าตั๋ว {fmt.money(m.st.face, 2)} · ราคาเป็น % ของหน้าตั๋วคงเหลือ</div>}
                    </td>
                    <td className="right mono">{mpFmtPrice(m.prevClose)}{m.inst ? ' %' : ''}</td>
                    <td className="center">
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <div className="mp-price-wrap">
                        <input className="cfg-input mono mp-price-in" type="number" inputMode="decimal" min="0" step="any"
                               aria-label={'ราคาวันนี้ของ ' + r.securityName + (m.inst ? ' (ร้อยละของหน้าตั๋วคงเหลือ)' : ' (บาทต่อหน่วย)')}
                               style={{ paddingRight: 38, ...(edited ? { borderColor: 'var(--warning)' } : {}) }}
                               value={prices[r.securityCode] ?? ''} onChange={(e) => setPrice(r.securityCode, e.target.value)} />
                        <span className="mp-price-unit">{m.inst ? '%' : 'บาท'}</span>
                      </div>
                        <button type="button" className="btn ghost sm" title="ประวัติราคา" aria-label="ประวัติราคา"
                                style={{ padding: '0 6px', height: 28 }} onClick={() => setHistRec(r)}><Icon name="history" size={14} /></button>
                      </div>
                    </td>
                    <td className="right"><MpDelta pct={m.day} /></td>
                    <td className="right mono"><b>{fmt.money(m.mv, 2)}</b></td>
                    <td className="right mono">{fmt.money(m.cost, 2)}{m.inst && <div className="muted" style={{ fontSize: 10.5 }}>ราคาทุนคงเหลือ</div>}</td>
                    <td className="right"><MpDelta pct={m.growth} /></td>
                  </tr>
                );
              })}
                </React.Fragment>
                );
              })}
            </tbody>
            {shown.length > 0 && (
              <tfoot>
                <tr>
                  <td colSpan="4" className="right">รวมมูลค่าตลาด ({shown.length} หลักทรัพย์)</td>
                  <td className="right mono"><b>{fmt.money(tot.mv, 2)}</b></td>
                  <td className="right mono"><b>{fmt.money(tot.cost, 2)}</b></td>
                  <td className="right"><MpDelta pct={growthPct} /></td>
                </tr>
              </tfoot>
            )}
          </table>
        </div></div>
      </div>

      <div className="lt-list-foot muted">
        <Icon name="info" size={12} /> ราคาระบุเป็นบาทต่อ 1 หน่วย · มูลค่าตลาด = จำนวนหน่วย × ราคาต่อหน่วย — เมื่อบันทึกแล้วมูลค่าตลาดจะอัปเดทเข้าทะเบียนพอร์ตลงทุนทันที และราคาวันนี้จะเป็นราคาปิดก่อนหน้าของวันถัดไป · รายการทยอยคืนเงินต้น: ราคาระบุเป็นร้อยละของหน้าตั๋วคงเหลือ มูลค่าตลาด = ต้นคงเหลือ × ราคา ÷ 100 และเทียบกับราคาทุนคงเหลือ
      </div>

      {histRec && <IvPriceHistoryModal rec={histRec} onClose={() => setHistRec(null)} />}
      {askLeave && <IvDiscardConfirm onKeep={() => setAskLeave(null)}
        onDiscard={() => { const el = askLeave.el; setAskLeave(null); dirtyRef.current = false; cancel(); setTimeout(() => el && el.click(), 0); }} />}
    </div>
  );
}

Object.assign(window, { MarketPricePage, MpDelta });
