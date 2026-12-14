// ════════════════════════════════════════════════════════════════════
//  ระบบงานการเงินการลงทุน — ตัวช่วยใช้ร่วมกัน (shared helpers)
//  ใช้โดยหน้าจอ: พอร์ตลงทุน · บันทึกลงทุน · นำเข้า · รับผลตอบแทน ·
//               ครบกำหนด · ขายก่อนครบ · cashflow · ตรวจวงเงิน · เช็ค · โอน
// ════════════════════════════════════════════════════════════════════

// ระบบรวม: ใช้ช่องวันที่มาตรฐาน (ErpDate · วว/ดด/ปปปป พ.ศ.) แทน ThaiDateField ของโปรเจกต์ต้นทาง
if (!window.ThaiDateField && window.ErpDate) window.ThaiDateField = window.ErpDate;

// วันที่ปัจจุบันของเครื่อง (รอบ 6 · FND-4898) — ไม่ตายตัว · ระบบจริงใช้วันที่ของเซิร์ฟเวอร์
const _ivPad = (n) => String(n).padStart(2, '0');
const ivToday = () => { const d = new Date(); return d.getFullYear() + '-' + _ivPad(d.getMonth() + 1) + '-' + _ivPad(d.getDate()); };
const ivNow = () => { const d = new Date(); return ivToday() + ' ' + _ivPad(d.getHours()) + ':' + _ivPad(d.getMinutes()); };
const IV_USER = 'จันทร์เพ็ญ มาลี';

// จำนวนวันระหว่างวันที่ (b - a) เป็นจำนวนวัน
const ivDaysBetween = (a, b) => Math.round((new Date(b) - new Date(a)) / 86400000);
// วัน ครบกำหนด - วันนี้
const ivDaysToMaturity = (iso) => iso ? ivDaysBetween(ivToday(), iso) : null;

// ─── สถานะรายการลงทุน → pill ──────────────────────────────────────────
function IvPortPill({ status }) {
  const st = window.IV_PORT_STATUS[status] || window.IV_PORT_STATUS.draft;
  return <span className={"pill " + st.pill}>{st.l}</span>;
}

// ─── ป้ายประเภทสินทรัพย์ (รหัส + ชื่อ + กลุ่ม) ────────────────────────
function IvAssetBadge({ code, showName = true }) {
  const t = window.ivAssetType(code);
  if (!t) return <span className="muted">{code}</span>;
  return (
    <span className="iv-asset-badge" title={t.name}>
      <span className="iv-asset-code">{t.code}</span>
      {showName && <span className="iv-asset-name">{t.name}</span>}
    </span>
  );
}

// ─── ป้ายความเสี่ยง ───────────────────────────────────────────────────
function IvRiskPill({ risk }) {
  const r = (window.IV_RISK || {})[risk];
  if (!r) return null;
  return <span className={"pill " + r.pill}>{r.label}</span>;
}

// ─── ป้ายแหล่งเงิน (Tag) ──────────────────────────────────────────────
function IvFundChip({ tag }) {
  const f = window.ivFundTag ? window.ivFundTag(tag) : (window.IV_FUND_TAGS || []).find(x => x.tag === tag);
  return <span className={"chip " + (f ? f.color : '')}><span className="dot-c" />{f ? f.tag : (tag || '—')}{f && f.enabled === false ? ' (ปิดใช้งาน)' : ''}</span>;
}

// ─── การ์ดสรุปตัวเลข (KPI) ────────────────────────────────────────────
function IvStat({ label, value, sub, accent, tone }) {
  return (
    <div className={"summary-card" + (accent ? ' accent' : '')}>
      <div className="label">{label}</div>
      <div className="value" style={tone ? { color: 'var(--' + tone + ')' } : undefined}>{value}</div>
      {sub && <div className="sub">{sub}</div>}
    </div>
  );
}

// ─── หัวข้อส่วน (section header) ───────────────────────────────────────
function IvSection({ icon, title, count, right, children }) {
  return (
    <div className="search-card iv-section">
      <div className="section-head">
        <span className="head-bar" />
        <h3>{title}</h3>
        {count != null && <span className="gc-count">{count}</span>}
        {right && <span style={{ marginLeft: 'auto', display: 'flex', gap: 6, alignItems: 'center' }}>{right}</span>}
      </div>
      {children}
    </div>
  );
}

// ─── ช่องกรอกจำนวนเงิน (ขวา, mono) พร้อม suffix ───────────────────────
function IvMoneyInput({ value, onChange, suffix = 'บาท', placeholder = '0.00', disabled }) {
  return (
    <div className="lt-num-wrap">
      <input className="cfg-input mono" type="number" inputMode="decimal" min="0" step="any" value={value} disabled={disabled}
             aria-invalid={Number(value) < 0 ? 'true' : undefined}
             style={{ textAlign: 'right' }} placeholder={placeholder}
             onChange={(e) => onChange(e.target.value)} />
      <span className="lt-suffix">{suffix}</span>
    </div>
  );
}

// ─── ป้ายวันครบกำหนด (สีตามจำนวนวันที่เหลือ) ──────────────────────────
function IvMaturityTag({ iso }) {
  if (!iso) return <span className="muted">— ไม่มีกำหนด —</span>;
  const d = ivDaysToMaturity(iso);
  let cls = 'ok', txt = '';
  if (d < 0) { cls = 'bad'; txt = `เลยกำหนด ${Math.abs(d)} วัน`; }
  else if (d === 0) { cls = 'bad'; txt = 'ครบกำหนดวันนี้'; }
  else if (d <= 30) { cls = 'warn'; txt = `อีก ${d} วัน`; }
  else if (d <= 90) { cls = 'warn'; txt = `อีก ${d} วัน`; }
  else { cls = 'ok'; txt = `อีก ${d} วัน`; }
  return (
    <span className="iv-mat">
      <span className="iv-mat-date">{fmt.date(iso)}</span>
      <span className={"pill " + cls} style={{ height: 18, padding: '0 6px' }}>{txt}</span>
    </span>
  );
}

// ─── แถบเปอร์เซ็นต์ (reuse แนวเดียวกับ IvlBar) ────────────────────────
function IvBar({ pct, tone }) {
  const w = Math.max(0, Math.min(100, pct));
  const color = tone || (pct >= 100 ? 'var(--danger)' : pct >= 80 ? 'var(--warning)' : 'var(--primary)');
  return (
    <div className="iv-bar-track">
      <div className="iv-bar-fill" style={{ width: w + '%', background: color }} />
    </div>
  );
}

// ─── กราฟแท่งแนวตั้งอย่างง่าย (สำหรับ cashflow) ───────────────────────
//  series: [{ label, value }] — value อาจติดลบ; baseline = 0
function IvColumnChart({ series, height = 200, fmtVal }) {
  const max = Math.max(1, ...series.map(s => Math.abs(s.value)));
  const fmtFn = fmtVal || ((v) => fmt.money(v / 1000000, 1) + ' ล.');
  const hasNeg = series.some(s => s.value < 0);
  const zone = hasNeg ? height / 2 : height;
  return (
    <div className="iv-chart" style={{ height: height + 28 }}>
      <div className="iv-chart-plot" style={{ height }}>
        {hasNeg && <div className="iv-chart-zero" style={{ top: height / 2 }} />}
        {series.map((s, i) => {
          const h = (Math.abs(s.value) / max) * zone;
          const pos = s.value >= 0;
          return (
            <div key={i} className="iv-chart-col" title={s.label + ': ' + fmtFn(s.value)}>
              <div className="iv-chart-bar-wrap" style={{ height }}>
                <div className={"iv-chart-bar " + (pos ? 'pos' : 'neg')}
                     style={{ height: Math.max(2, h), [pos ? 'bottom' : 'top']: hasNeg ? height / 2 : 0 }}>
                  <span className="iv-chart-val">{fmtFn(s.value)}</span>
                </div>
              </div>
              <div className="iv-chart-label">{s.label}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── รายการเอกสารแนบ (อ่านอย่างเดียว / แก้ไขได้) ──────────────────────
function IvDocList({ docs, onAdd, onRemove, editable }) {
  return (
    <div className="iv-doclist">
      {(docs || []).length === 0 && <div className="iv-doc-empty">— ยังไม่มีเอกสารแนบ —</div>}
      {(docs || []).map((d, i) => (
        <div key={i} className="iv-doc-item">
          <span className="iv-doc-ico"><Icon name="attach" size={13} /></span>
          <span className="iv-doc-name">{d}</span>
          {editable && <button className="iv-doc-x" onClick={() => onRemove(i)} title="ลบ"><Icon name="close" size={12} /></button>}
        </div>
      ))}
      {editable && (
        <button className="btn dashed sm iv-doc-add" onClick={onAdd}><Icon name="upload" size={13} /> แนบเอกสาร</button>
      )}
    </div>
  );
}

// ─── ฟิลด์ในฟอร์ม (label + control) ───────────────────────────────────
function IvField({ label, required, span, children, hint }) {
  return (
    <div className="iv-field" style={span ? { gridColumn: 'span ' + span } : undefined}>
      <label className="iv-flabel">{label}{required && <span className="cfg-required"> *</span>}</label>
      {children}
      {hint && <div className="iv-fhint">{hint}</div>}
    </div>
  );
}

// ─── โมดัลค้นหา/เลือกรายการลงทุนจากพอร์ต ──────────────────────────────
function IvPortPicker({ port, filter, title, onPick, onClose }) {
  const [q, setQ] = useState('');
  const list = (port || []).filter(p => {
    if (filter && !filter(p)) return false;
    if (!q.trim()) return true;
    const n = q.toLowerCase();
    return p.id.toLowerCase().includes(n) || (p.securityName || '').toLowerCase().includes(n) || (p.securityCode || '').toLowerCase().includes(n);
  });
  return (
    <>
      <div className="modal-backdrop" onClick={onClose} />
      <div className="modal-card gc-modal" style={{ width: 760, maxHeight: '86vh', display: 'flex', flexDirection: 'column' }}>
        <div className="modal-head">
          <div className="gc-modal-ico"><Icon name="search" /></div>
          <div style={{ minWidth: 0 }}>
            <h2>{title || 'เลือกรายการลงทุน'}</h2>
            <div className="muted" style={{ fontSize: 11 }}>ค้นหาจากเลขที่รายการ ชื่อหลักทรัพย์ หรือรหัสหลักทรัพย์</div>
          </div>
          <button className="close-btn" onClick={onClose} aria-label="ปิด"><Icon name="close" /></button>
        </div>
        <div className="modal-body" style={{ overflow: 'auto' }}>
          <div className="toolbar" style={{ marginBottom: 10 }}>
            <div className="search" style={{ flex: '1 1 auto' }}>
              <Icon name="search" size={14} />
              <input value={q} autoFocus onChange={(e) => setQ(e.target.value)} placeholder="ค้นหา…" />
            </div>
          </div>
          <div className="table-wrap">
            <table className="tbl" style={{ minWidth: 640 }}>
              <thead>
                <tr><th>เลขที่</th><th>ประเภท</th><th>หลักทรัพย์</th><th className="right">เงินลงทุน</th><th className="center">ครบกำหนด</th><th /></tr>
              </thead>
              <tbody>
                {list.length === 0 && <tr><td colSpan="6" className="center muted" style={{ padding: 28 }}>ไม่พบรายการ</td></tr>}
                {list.map(p => (
                  <tr key={p.id} className="clickable" onClick={() => onPick(p)}>
                    <td className="mono">{p.id}</td>
                    <td><IvAssetBadge code={p.assetTypeCode} showName={false} /></td>
                    <td><div className="lt-row-name">{p.securityName}</div><div className="lt-row-note muted mono">{p.securityCode}</div></td>
                    <td className="right mono">{fmt.money(p.investAmount, 2)}</td>
                    <td className="center mono" style={{ fontSize: 11 }}>{p.maturityDate ? fmt.date(p.maturityDate) : '—'}</td>
                    <td className="center"><button className="btn ghost sm">เลือก <Icon name="chevRight" size={12} /></button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  );
}


// ─── แถบค้นหามาตรฐานหน้าค่าคงที่ (ช่องค้นหา 340 + dropdown 200 + ค้นหา/รีเซ็ต) ──
//  ใช้คู่กับ wrapper className="cfg-srch-std" · children = <select> ตัวกรอง
function IvCfgToolbar({ q, onQ, onSearch, onReset, placeholder, count, total, unit, children }) {
  return (
    <div className="toolbar" style={{ marginBottom: 12, gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
      <div className="search">
        <Icon name="search" size={14} />
        <input value={q} onChange={(e) => onQ(e.target.value)} placeholder={placeholder}
               onKeyDown={(e) => { if (e.key === 'Enter') onSearch(); }} />
      </div>
      {children}
      <span style={{ display: 'inline-flex', gap: 8, flex: '0 0 auto' }}>
        <button className="btn primary pa-tb-btn" onClick={onSearch}>ค้นหา</button>
        <button className="btn pa-tb-btn" onClick={onReset}>รีเซ็ต</button>
      </span>
      {count != null && <span className="muted" style={{ fontSize: 12, marginLeft: 'auto' }}>พบ {count}{total != null && total !== count ? ' จาก ' + total : ''} {unit || 'รายการ'}</span>}
    </div>
  );
}
// ปุ่มแก้ไขในแถว (มีกรอบ) — ใช้คำเดียวกันทุกหน้าค่าคงที่
function IvRowEditBtn({ onClick }) {
  return <button className="btn sm ex-row-btn" onClick={(e) => { e.stopPropagation(); onClick(); }}><Icon name="edit" size={13} /> แก้ไข</button>;
}

// ปุ่มดูในแถว (มีกรอบ) — ใช้กับรายการที่เปิดหน้ารายละเอียด
function IvRowViewBtn({ onClick }) {
  return <button className="btn sm ex-row-btn fb-act-btn" onClick={(e) => { e.stopPropagation(); onClick(); }}><Icon name="eye" size={13} /> ดู</button>;
}
// สวิตช์เปิด/ปิดใช้งานในตาราง — มาตรฐานค่าคงที่ (ป๊อปอัพยืนยัน + แจ้งผล)
//  usedBy = รายการที่อ้างค่านี้อยู่ (ข้อความรายชื่อ) — ถ้ามี ห้ามปิด ขึ้นหน้าต่างแจ้งเหตุผล + รายชื่อ + ปุ่ม "ปิด"
function IvBlockedOffModal({ name, items, onClose }) {
  const shown = (items || []).slice(0, 12);
  return (
    <>
      <div className="modal-backdrop" />
      <div className="modal-card" role="alertdialog" aria-modal="true" style={{ width: 460 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <div className="gc-modal-ico"><Icon name="info" /></div>
          <div style={{ minWidth: 0 }}><h2>ปิดใช้งานไม่ได้</h2><div className="muted" style={{ fontSize: 11 }}>{name}</div></div>
        </div>
        <div className="modal-body">
          <div style={{ fontSize: 13 }}>ค่านี้ยังถูกใช้อยู่ใน {items.length} รายการ จึงปิดใช้งานหรือลบไม่ได้ ถูกใช้ใน</div>
          <ul style={{ margin: '8px 0 0', paddingLeft: 20, fontSize: 12.5, lineHeight: '22px' }}>
            {shown.map((t, i) => <li key={i}>{t}</li>)}
            {items.length > shown.length && <li className="muted">และอีก {items.length - shown.length} รายการ</li>}
          </ul>
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 16 }}>
            <button type="button" className="btn primary" onClick={onClose}>ปิด</button>
          </div>
        </div>
      </div>
    </>
  );
}
function IvStatusSwitch({ on, name, onToggle, effect, effectOn, usedBy }) {
  const [blocked, setBlocked] = useState(false);
  const click = () => {
    if (on && usedBy && usedBy.length) { setBlocked(true); return; }
    if (window.depConfirmOff) window.depConfirmOff(on, name, onToggle, effect || 'จะไม่แสดงเป็นตัวเลือกในหน้าบันทึกการลงทุน ข้อมูลเดิมยังคงอยู่', 'ปิดการใช้งาน',
      { effectOn: effectOn || 'จะกลับมาแสดงเป็นตัวเลือกในหน้าบันทึกการลงทุน' });
    else onToggle();
  };
  const Sw = window.ConstSwitch;
  const modal = blocked && <IvBlockedOffModal name={name} items={usedBy} onClose={() => setBlocked(false)} />;
  if (Sw) return <>{<Sw on={on} onClick={click} />}{modal}</>;
  return (
    <>
      <button type="button" className={"lt-switch" + (on ? ' on' : '')} role="switch" aria-checked={on} aria-label={name ? (on ? 'ปิดใช้งาน ' : 'เปิดใช้งาน ') + name : undefined}
              onClick={(e) => { e.stopPropagation(); click(); }}><span className="lt-switch-knob" /></button>
      {modal}
    </>
  );
}

// เปรียบเทียบค่าก่อน/หลังแก้ไข → รายการสำหรับป๊อปอัพ "บันทึกการเปลี่ยนแปลง?"
//  labels: { key: 'ชื่อช่อง' } · fmtV(key, value) แปลงค่าเป็นข้อความ (ไม่บังคับ)
function ivDiff(before, after, labels, fmtV) {
  const f = fmtV || ((k, v) => v === true ? 'ใช่' : v === false ? 'ไม่ใช่' : Array.isArray(v) ? v.join(' / ') : v);
  return Object.keys(labels).filter(k => JSON.stringify(before[k] ?? '') !== JSON.stringify(after[k] ?? ''))
    .map(k => ({ field: labels[k], before: f(k, before[k]), after: f(k, after[k]) }));
}
// ป๊อปอัพมาตรฐาน: ยืนยันบันทึก / ทิ้งการแก้ไข (ใช้ของหน้าค่าคงที่เงินฝาก)
function IvSaveConfirm({ subtitle, changes, onOk, onClose }) {
  const C = window.DepChangeConfirm;
  if (!C) { onOk(); return null; }
  return <C title="บันทึกการเปลี่ยนแปลง?" subtitle={subtitle} changes={changes} okLabel="ยืนยันบันทึก" onOk={onOk} onClose={onClose} />;
}
function IvDiscardConfirm({ onKeep, onDiscard }) {
  const C = window.DepDiscardConfirm;
  if (!C) { onDiscard(); return null; }
  return <C onKeep={onKeep} onDiscard={onDiscard} />;
}
const ivSuccess = (title, desc) => { if (window.depSuccess) window.depSuccess({ title, desc }); };

// ─── ประวัติราคาตลาดของหลักทรัพย์ (ป๊อปอัพ) — ใช้ในราคาตลาดประจำวัน + ทะเบียนพอร์ต ──
function IvPriceHistoryModal({ rec, onClose }) {
  const store = window.ivLoadMarket ? window.ivLoadMarket() : { prices: {} };
  const list = ((store.history || {})[rec.securityCode] || []).slice().sort((a, b) => (a.date < b.date ? 1 : -1));
  const fmtP = (v) => Number(v || 0).toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 4 });
  return (
    <>
      <div className="modal-backdrop" onClick={onClose} />
      <div className="modal-card" role="dialog" aria-modal="true" style={{ width: 620, maxHeight: '86vh', display: 'flex', flexDirection: 'column' }}>
        <div className="modal-head">
          <div className="gc-modal-ico"><Icon name="history" /></div>
          <div style={{ minWidth: 0 }}>
            <h2>ประวัติราคาตลาด</h2>
            <div className="muted" style={{ fontSize: 11 }}>{rec.securityCode} · {rec.securityName}</div>
          </div>
          <button className="close-btn" onClick={onClose} aria-label="ปิด"><Icon name="close" /></button>
        </div>
        <div className="modal-body" style={{ overflow: 'auto' }}>
          <div className="table-wrap">
            <table className="tbl cc-ledger-tbl">
              <thead><tr>
                <th style={{ width: 110 }}>วันที่ราคา</th>
                <th className="right" style={{ width: 130 }}>ราคา (บาท/หน่วย)</th>
                <th className="right" style={{ width: 100 }}>เปลี่ยนแปลง</th>
                <th>ผู้บันทึก</th>
              </tr></thead>
              <tbody>
                {list.length === 0 && <tr><td colSpan="4" className="empty-state" style={{ padding: 24 }}>— ยังไม่มีประวัติ (เริ่มเก็บเมื่อบันทึกราคาตลาดประจำวัน) —</td></tr>}
                {list.map((h, i) => {
                  const pct = h.prevClose ? (h.price - h.prevClose) / h.prevClose * 100 : 0;
                  const tone = pct > 0.0001 ? 'success' : pct < -0.0001 ? 'danger' : 'muted';
                  return (
                    <tr key={h.date + i}>
                      <td className="mono">{fmt.date(h.date)}</td>
                      <td className="right mono">{fmtP(h.price)}</td>
                      <td className="right"><span className={"mp-delta " + tone}><span className="mp-delta-ar">{pct > 0.0001 ? '▲' : pct < -0.0001 ? '▼' : '–'}</span>{Math.abs(pct).toFixed(2)}%</span></td>
                      <td><div style={{ fontSize: 12.5 }}>{h.by || '—'}</div>{h.ts && <div className="muted mono" style={{ fontSize: 11 }}>{h.ts}</div>}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  );
}


// ─── ยอด "ใช้ไป" ของวงเงินลงทุนประจำปี = คำนวณจากทะเบียนพอร์ตจริง ─────────────
//  ปีบัญชี (พ.ศ.) Y = 1 ม.ค. ถึง 31 ธ.ค. ของปี Y (ข้อบังคับ ข้อ 22) · นับทุกรายการที่ลงทุนในปีนั้น (ถือครอง/รออนุมัติ/ครบกำหนด/ขายแล้ว) · ปีที่ปิดแล้วใช้ยอดเดิม
var ivFiscalRange = (yearBE) => { const y = Number(yearBE) - 543; return [y + '-01-01', y + '-12-31']; };
var IV_LIMIT_COUNT_ST = ['active', 'approved', 'pending', 'matured', 'sold'];   // รายการยกเลิก/ร่าง/ไม่อนุมัติ ไม่นับ (BR-INV-010)

// ─── ทะเบียนรวมรายการลงทุน = พอร์ต + เงินให้สหกรณ์อื่นกู้ + เงินฝากสหกรณ์อื่น + หุ้นสหกรณ์อื่น (รอบ 7 · FND-4866 · DEC-849 (1)) ───
//  วงเงินประจำปีและเพดานแหล่งเงินนับจากทะเบียนรวมนี้ — รอบ 8–9: รายการสหกรณ์อื่นมีรหัสประเภท (หาจากค่าตั้งกลุ่มสหกรณ์ตามรูปแบบรายละเอียด) จึงนับในแถววงเงินตามประเภทด้วย (AC-REQ-813-5)
//  ของจริงนับจากทะเบียนเดียว (รายการลงทุน) ซึ่งรวมรายการทุกชนิดอยู่แล้ว
function ivCoopInvestments() {
  const rd = (loader, key) => { try { if (window[loader]) return window[loader]() || []; return JSON.parse(localStorage.getItem(key) || '[]') || []; } catch (e) { return []; } };
  const tags = (() => { try { return window.ivFundTags ? window.ivFundTags() : []; } catch (e) { return []; } })();
  const fund = (code) => { const f = tags.find(x => x.code === code); return { fundTagCode: f ? code : '', fundTag: f ? f.tag : (code || '') }; };
  const st = (r) => (r.cancelled ? 'cancelled' : r.invStatus);
  //  รอบ 9 · FND-4913 (ค): รหัสประเภทของรายการสหกรณ์อื่นหาจากค่าตั้ง (ประเภทแรกที่เปิดใช้ในกลุ่ม "สหกรณ์" ตามรูปแบบรายละเอียด) แบบเดียวกับหน้าสหกรณ์อื่น — ไม่ใส่ตายตัว
  const coopType = (detail) => { try { const t = (window.ivAssetTypes ? window.ivAssetTypes() : []).find(x => x.enabled !== false && x.group === 'สหกรณ์' && x.detailType === detail); return t ? t.code : ''; } catch (e) { return ''; } };
  const out = [];
  rd('iclLoadLoans', 'invest_coop_loans').forEach(r => out.push({ id: r.investmentNo, status: st(r), investDate: r.investDate, investAmount: Number(r.amount || 0), assetTypeCode: coopType('LOAN'), ...fund(r.fundSource), coop: 'LOAN' }));
  rd('icdLoadAll', 'invest_coop_deposits').forEach(r => out.push({ id: r.investmentNo, status: st(r), investDate: r.startDate, investAmount: Number(r.amount || 0), assetTypeCode: coopType('DEPOSIT'), ...fund(r.fundSource), coop: 'DEPOSIT' }));
  rd('ichLoadAll', 'invest_coop_shares').forEach(h => (h.moves || []).filter(m => !m.cancelled && ['INITIAL', 'BUYMORE'].includes(m.type))
    .forEach(m => out.push({ id: h.investmentNo, status: st(h), investDate: m.date, investAmount: Number(m.amount || 0), assetTypeCode: coopType('SHARE'), ...fund(h.fundSource), coop: 'SHARE' })));
  //  รอบ 8 · FND-4910 (3): คำขอซื้อหุ้นเพิ่มที่รออนุมัติ นับเป็นยอดใช้ไปแล้ว (สถานะ "รออนุมัติ" นับตาม BR-INV-010) — ตอนพิจารณาคำขอนั้นเอง ตัดคำขอตัวเองออกด้วย skipApvId
  try {
    (window.ivaLoadApv ? window.ivaLoadApv() : []).filter(a => a.result === 'PENDING' && a.type === 'MOVEMENT' && a.payload && a.payload.src === 'COOPSHARE' && a.payload.kind === 'BUYMORE' && a.payload.move)
      .forEach(a => out.push({ id: a.invId, apvId: a.id, status: 'pending', investDate: a.payload.move.date, investAmount: Number(a.payload.move.amount || 0), assetTypeCode: coopType('SHARE'), ...fund(((rd('ichLoadAll', 'invest_coop_shares').find(h => h.investmentNo === a.invId)) || {}).fundSource), coop: 'SHARE' }));
  } catch (e) {}
  return out;
}
const ivInvestRegistry = () => (window.ivLoadPort ? window.ivLoadPort() : []).concat(ivCoopInvestments());

function ivLimitApplyUsage(list) {
  const port = ivInvestRegistry();
  return (list || []).map(r => {
    if (r.status === 'ปิดปี') return r;   // ปีที่ปิดแล้ว: คงยอดใช้ไปตามที่ปิดบัญชีไว้
    const [from, to] = ivFiscalRange(r.year);
    const inYear = port.filter(p => IV_LIMIT_COUNT_ST.includes(p.status) && p.investDate && p.investDate >= from && p.investDate <= to);
    const codes = new Set((r.breakdown || []).map(b => b.typeCode));
    const usedOther = inYear.filter(p => !codes.has(p.assetTypeCode)).reduce((a, p) => a + (p.investAmount || 0), 0);
    return { ...r, usedOther, breakdown: (r.breakdown || []).map(b => ({ ...b,
      used: inYear.filter(p => p.assetTypeCode === b.typeCode).reduce((a, p) => a + (p.investAmount || 0), 0) })) };
  });
}

// รายชื่อรายการลงทุน (ทุกสถานะที่ยังไม่ถูกลบ) ที่ตรงเงื่อนไข — ใช้แจ้งว่าค่าคงที่ถูกใช้อยู่ที่ไหน (ห้ามปิด/ลบ)
function ivPortRefsText(pred) {
  const port = window.ivLoadPort ? window.ivLoadPort() : [];
  return port.filter(p => p.status !== 'deleted' && pred(p)).map(p => 'รายการลงทุน ' + p.id + ' · ' + (p.securityName || ''));
}
// ตรวจวงเงิน 2 มิติ (ตามประเภทสินทรัพย์ + ตามเพดานแหล่งเงิน) ของรายการลงทุน — เกินวงเงินเป็นคำเตือน ไม่ล็อกปุ่ม
//  in: { assetTypeCode, fundTag, fundTagCode, investDate, amount, selfId (ไม่นับรายการตัวเอง) }
//  out: { year, limit (วงเงินที่อนุมัติของปี|null), draft, typeRow, totalRow, fundRow, overs: [ข้อความ], over: bool }
//  แต่ละแถว = { label, limit, used, after, remain, over (จำนวนที่เกิน) }
function ivLimitCheck(q) {
  const port = ivInvestRegistry().filter(p => p.id !== q.selfId && !(q.skipApvId && p.apvId === q.skipApvId));   //ทะเบียนรวมรวมรายการสหกรณ์อื่น (รอบ 7 · FND-4866)
  let limits = [];
  try { const s = localStorage.getItem('invest_limits'); limits = s ? JSON.parse(s) : (window.IV_LIMIT_SEED || []); } catch (e) { limits = window.IV_LIMIT_SEED || []; }
  const pick = window.ivPickLimit ? window.ivPickLimit(limits, q.investDate) : { year: ivYearBE(q.investDate), limit: null, draft: null };
  const amt = Number(q.amount || 0);
  const [from, to] = ivFiscalRange(pick.year);
  const inYear = port.filter(p => IV_LIMIT_COUNT_ST.includes(p.status) && p.investDate && p.investDate >= from && p.investDate <= to);
  const mk = (label, limit, used) => ({ label, limit, used, after: used + amt, remain: limit - used - amt, over: Math.max(0, used + amt - limit) });
  const t = window.ivAssetType ? window.ivAssetType(q.assetTypeCode) : null;
  let typeRow = null, totalRow = null, fundRow = null, noTypeRow = false, noFund = false;
  if (pick.limit && t) {
    const b = (pick.limit.breakdown || []).find(x => x.typeCode === t.code);
    if (b) typeRow = mk('ประเภท ' + t.name, b.limit, inYear.filter(p => p.assetTypeCode === t.code).reduce((a, p) => a + (p.investAmount || 0), 0));
    else noTypeRow = true;
  }
  if (pick.limit) totalRow = mk('วงเงินรวมทั้งปี', pick.limit.totalLimit, inYear.reduce((a, p) => a + (p.investAmount || 0), 0));
  const fr = (window.ivFundTags ? window.ivFundTags() : []).find(f => q.fundTagCode ? f.code === q.fundTagCode : (q.fundTag && f.tag === q.fundTag));
  if (fr) {
    const cap = window.ivFundTagCap ? window.ivFundTagCap(fr, pick.year) : null;
    if (cap == null) noFund = true; else fundRow = mk('แหล่งเงิน ' + fr.tag, cap, window.ivFundTagUsed(fr, pick.year, port));
  }
  const overs = [typeRow, totalRow, fundRow].filter(r => r && r.over > 0).map(r => r.label + ' เกิน ' + fmt.money(r.over, 2) + ' บาท');
  return { year: pick.year, limit: pick.limit, draft: pick.draft, typeRow, totalRow, fundRow, noTypeRow, noFund, overs, over: overs.length > 0 };
}
// เปลี่ยนวันที่ทำรายการให้เป็นปี พ.ศ.
const ivYearBE = (iso) => iso ? Number(String(iso).slice(0, 4)) + 543 : null;

// ─── ภาระค้ำประกันที่ยังค้ำอยู่ — อ่านจากข้อมูลหน้า "ภาระค้ำประกัน" (รอบ 6 · FND-4861) ───
//  ใช้ห้ามขาย / ไถ่ถอน / ปิดบัญชี (ไม่อ่านจากธงบนรายการพอร์ต) · ตราสารที่ค้ำได้ = พันธบัตร ตั๋วเงินคลัง หุ้นกู้ เงินฝากธนาคาร
//  รอบ 7 (FND-4905): ไม่ฝังรายการรหัสประเภทแล้ว — อ่านจาก "รูปแบบรายละเอียด" ของประเภทสินทรัพย์ในค่าตั้ง
//  ตราสารที่ค้ำได้ตาม BR-INV-040 = พันธบัตร (BOND) · หุ้นกู้ (DEBENTURE) · เงินฝาก (DEPOSIT) · ตั๋วเงินคลัง (ประเภทที่อยู่ในหมวดราคาตลาด "ตั๋วเงินคลัง")
//  การแมปตามข้อกำหนดเดิม (BR-INV-040 REQ v0.8.9): พันธบัตร/รัฐวิสาหกิจ/ตั๋วเงินคลัง/หุ้นกู้ ตามรูปแบบรายละเอียด · เงินฝาก = รูปแบบเงินฝากที่อยู่กลุ่ม "ธนาคาร" (BANK)
const ivIsDepositType = (code) => { const t = window.ivAssetType ? window.ivAssetType(code) : null; return !!t && t.detailType === 'DEPOSIT'; };
const ivIsPledgeable = (code) => {
  const t = window.ivAssetType ? window.ivAssetType(code) : null;
  if (!t) return false;
  if (t.group === 'สหกรณ์') return false;   // รอบ 8 · FND-4907: เงินฝาก/ตั๋ว/หุ้น/เงินให้กู้ของสหกรณ์อื่น ค้ำไม่ได้ (ค้ำได้เฉพาะ พันธบัตร ตั๋วเงินคลัง หุ้นกู้ เงินฝากธนาคาร)
  if (t.detailType === 'DEPOSIT') return t.group === 'ธนาคาร';   // รอบ 9 · FND-4913 (ข): เงินฝากค้ำได้เฉพาะกลุ่ม = ธนาคาร (BANK) ตาม BR-INV-040
  if (['BOND', 'DEBENTURE'].includes(t.detailType)) return true;
  const c = window.ivMarketCatOf ? window.ivMarketCatOf(code) : null;
  return !!c && c.key === 'tbill';
};
function ivEncumbrances(invId) {
  let l = [];
  try { l = window.iguLoad ? window.iguLoad() : JSON.parse(localStorage.getItem('invest_encumbrance') || '[]'); } catch (e) { l = []; }
  return (l || []).filter(r => r.investmentNo === invId && r.status === 'ACTIVE');
}
function ivEncumbranceText(invId) {
  const a = ivEncumbrances(invId);
  if (!a.length) return '';
  const sum = a.reduce((s, r) => s + Number(r.amount || 0), 0);
  return 'รายการนี้ถูกใช้ค้ำประกันอยู่ (วงเงินค้ำรวม ' + fmt.money(sum, 2) + ' บาท) จึงขาย ไถ่ถอน ปิดบัญชี ถอน หรือฝากต่อไม่ได้ — ต้องยกเลิกการค้ำที่หน้า "ภาระค้ำประกัน" ก่อน';
}

// ─── ธนาคาร: เลือกจากทะเบียนธนาคารกลาง (ไม่พิมพ์เอง · เฉพาะที่เปิดใช้งาน · ค่าที่บันทึกไว้แล้วถูกปิดแสดง "(ปิดใช้งาน)") (รอบ 6 · FND-4873) ───
function ivBankOptions() {
  try {
    const l = window.depBankLoad ? window.depBankLoad() : [];
    if (l && l.length) return l.map(b => ({ code: String(b.code), name: b.name, enabled: b.enabled !== false }));
  } catch (e) {}
  return (window.ivIssuers ? window.ivIssuers() : []).filter(i => i.issuerType === 'ธนาคาร').map(i => ({ code: i.code, name: i.name, enabled: i.enabled !== false }));
}
const ivBankName = (code) => { const b = ivBankOptions().find(x => x.code === String(code)); return b ? b.name : (code || ''); };
function IvBankSelect({ value, onChange, blank }) {
  const opts = ivBankOptions();
  const cur = value ? opts.find(o => o.code === String(value)) : null;
  return (
    <select className="cfg-input" value={value || ''} onChange={(e) => onChange(e.target.value)}>
      <option value="">{blank || '— เลือกธนาคาร —'}</option>
      {opts.filter(o => o.enabled).map(o => <option key={o.code} value={o.code}>{o.name}</option>)}
      {value && (!cur || !cur.enabled) && <option value={value}>{(cur ? cur.name : value) + ' (ปิดใช้งาน)'}</option>}
    </select>
  );
}

// ─── ค่าตั้งระบบลงทุน / เกณฑ์เตือน — ที่ตั้งที่เดียวคือเมนูค่าคงที่ (หน้า 461) หน้าอื่นอ่านจากคีย์เดียวกัน (รอบ 6 · FND-4879) ───
const ivCfgSystem = () => { let s = {}; try { s = JSON.parse(localStorage.getItem('invest_cfg_system') || '{}') || {}; } catch (e) {} return { limitBlock: 'WARN', minCash: '', ...s }; };
const ivCfgWarning = () => { let s = {}; try { s = JSON.parse(localStorage.getItem('invest_cfg_warning') || '{}') || {}; } catch (e) {} return { limitWatch: '', limitNear: '', concIssuer: '', concRating: '', concFund: '', maturitySoon: '', returnSoon: '', ...s }; };

// ════════════════════════════════════════════════════════════════════
//  ทยอยคืนเงินต้นเป็นงวด (รอบ 10 · CHG-121)
//  หุ้นกู้ · พันธบัตรรัฐวิสาหกิจ · พันธบัตรรัฐบาล (ประเภทที่ติ๊ก "รองรับการทยอยคืนเงินต้น") เลือก "วิธีคืนต้น" ตอนบันทึกการลงทุน
//  • หน้าตั๋ว (faceValue) และราคาทุนเดิม (investAmount) เก็บทั้งฉบับ ไม่ลดเมื่อรับต้น — ต้นคงเหลือ/ราคาทุนคงเหลือคำนวณจากงวดเงินต้นที่รับแล้ว
//  • งวดเงินต้น = แถวในตารางรับผลตอบแทนชนิด "เงินต้น" (ไม่มีภาษีหัก ณ ที่จ่าย) · แถวที่รับแล้วเก็บ costCut (ราคาทุนที่ลด) ไว้ให้กลับรายการคืนได้
//  • งวดเงินต้นสุดท้าย (final) ทำผ่านหน้าไถ่ถอน ไม่ผ่านหน้ารับผลตอบแทน
// ════════════════════════════════════════════════════════════════════
const IV_PRIN = 'เงินต้น';
const ivpR2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
const ivIsInstallment = (p) => !!p && p.principalRepay === 'INSTALLMENT';
function ivPrincipalRows(invId, rets) {
  return (rets || window.ivLoadReturns()).filter(r => r.invId === invId && r.type === IV_PRIN).sort((a, b) => (a.dueDate < b.dueDate ? -1 : a.dueDate > b.dueDate ? 1 : 0));
}
// สถานะเงินต้นของรายการ: face = หน้าตั๋วทั้งฉบับ · balance = ต้นคงเหลือ (หน้าตั๋วคงเหลือ) · costLeft = ราคาทุนคงเหลือ
function ivPrincipalState(p, rets) {
  const face = Number((p && p.faceValue) || 0), cost = Number((p && p.investAmount) || 0);
  if (!ivIsInstallment(p)) return { inst: false, face, received: 0, balance: face, cost, costLeft: cost, rows: [], done: [], pending: [] };
  const rows = ivPrincipalRows(p.id, rets);
  // สถานะงวดเงินต้น: pending = รอรับ · partial = รับบางส่วนแล้ว (ยอดที่รับสะสมอยู่ใน actual) · received = รับครบ · cancelled = ยกเลิก (ปิดพร้อมไถ่ถอน/ขาย — ไม่นับเป็นเงินที่รับ · DEC-859)
  const done = rows.filter(r => r.status === 'received');
  const part = rows.filter(r => r.status === 'partial');
  const pending = rows.filter(r => r.status !== 'received' && r.status !== 'partial' && r.status !== 'cancelled');
  const cancelled = rows.filter(r => r.status === 'cancelled');
  const got = done.concat(part);
  const received = ivpR2(got.reduce((a, r) => a + Number(r.actual || 0), 0));
  const costCut = ivpR2(got.reduce((a, r) => a + Number(r.costCut || 0), 0));
  return { inst: true, face, received, balance: ivpR2(face - received), cost, costLeft: ivpR2(cost - costCut), rows, done, part, pending, cancelled };
}
// งวดเงินต้นที่รับแล้ว (รับครบหรือรับบางส่วน) ล่าสุด (ไม่นับงวดที่ปิดพร้อมไถ่ถอน/ขาย และแถวยอดยกมา) — ใช้ตรวจ "กลับรายการล่าสุดก่อน"
function ivLastPrincipalReceived(invId, rets) {
  const l = ivPrincipalRows(invId, rets).filter(r => (r.status === 'received' || r.status === 'partial') && !r.viaRedeem && !r.viaSale && !r.opening);
  l.sort((a, b) => { const ka = ivRecKey(a) + ' ' + a.id, kb = ivRecKey(b) + ' ' + b.id; return ka < kb ? -1 : ka > kb ? 1 : 0; });   // เรียงตามลำดับเวลาที่บันทึก (DEC-860 (2))
  return l.length ? l[l.length - 1] : null;
}
// ลำดับเวลาที่บันทึกใบรับ (DEC-860 (2) · รอบ 12) — ใช้เทียบ "ใบรับที่ใหม่กว่า" แทนวันที่รับ · ใบที่ไม่มีเวลาบันทึก (ข้อมูลตัวอย่าง) ใช้วันที่รับ 00:00 แทน
const ivStamp = () => new Date().toISOString();
const ivRecKey = (r) => (r && r.recordedAt) || (r && r.receivedAt ? String(r.receivedAt).replace(' ', 'T') : '') || ((r && r.receivedDate) ? r.receivedDate + 'T00:00' : '');
// ไถ่ถอน/ขายทั้งฉบับ → งวดเงินต้นที่ยังรอรับเปลี่ยนเป็น "ยกเลิก" (ไม่ใช่ "รับแล้ว" — เงินต้นที่เหลือรวมอยู่ในยอดไถ่ถอน/ขายแล้ว · DEC-859 · FND-4918)
//  เก็บผู้ยกเลิก/วันที่/เหตุผลอัตโนมัติ · viaRedeem/viaSale ไว้เป็นเครื่องหมายว่าปิดเพราะไถ่ถอน/ขาย เพื่อคืนเป็นรอรับเมื่อกลับรายการ
//  รอบ 12 (FND-4928): งวดที่ "รับบางส่วน" ไว้แล้ว — คงสถานะ/ยอดที่รับแล้วไว้ (ต้นคงเหลือและใบสำคัญเดิมไม่เปลี่ยน) แต่ปิดส่วนที่เหลือ (restClosed) → รับส่วนที่เหลือไม่ได้ · ไม่นับเป็นยอดรอรับ
const ivCancelPrincipalRow = (r, by, date, viaKey) => r.status === 'partial'
  ? { ...r, restClosed: true, cancelledBy: by || IV_USER, cancelledAt: date, cancelReason: viaKey === 'viaSale' ? 'ขายแล้ว (ส่วนที่เหลือของงวดปิด)' : 'ไถ่ถอนแล้ว (ส่วนที่เหลือของงวดปิด)', [viaKey]: true }
  : { ...r, status: 'cancelled', actual: null, net: null, wht: 0, fee: 0, receivedDate: null, bank: '', ref: '', jvId: null, costCut: 0,
  cancelledBy: by || IV_USER, cancelledAt: date, cancelReason: viaKey === 'viaSale' ? 'ขายแล้ว' : 'ไถ่ถอนแล้ว', [viaKey]: true };
// คืนงวดที่ปิดพร้อมไถ่ถอน/ขาย (ใช้ร่วมกับกลับรายการขาย) — งวดที่เคยรับบางส่วนคืนเป็น "รับบางส่วน" ตามเดิม · งวดอื่นกลับเป็น "รอรับ"
const ivReopenPrincipalRow = (r, viaKey) => r.restClosed
  ? { ...r, restClosed: false, [viaKey]: false, cancelledBy: '', cancelledAt: '', cancelReason: '' }
  : { ...r, status: 'pending', actual: null, net: null, receivedDate: null, bank: '', ref: '', jvId: null, [viaKey]: false, costCut: 0, cancelledBy: '', cancelledAt: '', cancelReason: '' };
// กลับรายการไถ่ถอน (รายการกลับเป็นถือครอง) → งวดเงินต้นที่ถูกยกเลิกพร้อมไถ่ถอนกลับเป็น "รอรับ" (ต้นคงเหลือคืนกลับ)
function ivReopenRedeemPrincipal(invId) {
  const rs = window.ivLoadReturns();
  //  รอบ 13 (FND-4933): รวมงวดดอกเบี้ย/ปันผลที่รับบางส่วนไว้และถูกปิดส่วนที่เหลือพร้อมไถ่ถอน (restClosed) — คืนเป็น "รับบางส่วน" ตามเดิม
  const hit = (r) => r.invId === invId && r.viaRedeem && (r.type === IV_PRIN || r.restClosed);
  if (!rs.some(hit)) return;
  window.ivSaveReturns(rs.map(r => hit(r) ? ivReopenPrincipalRow(r, 'viaRedeem') : r));
}
// ใบรับผลตอบแทน (ดอกเบี้ยหรือเงินต้น) ของรายการเดียวกันที่ "บันทึกทีหลัง" ใบนี้ และยังไม่ยกเลิก — กลับรายการ/ยกเลิกการรับเงินต้นต้องยกเลิกใบที่ใหม่กว่าก่อน
//  เพราะดอกเบี้ยช่วงหลังคิดจากต้นคงเหลือที่ลดแล้ว (DEC-858 · DEC-859 · FND-4917) · เทียบลำดับเวลาที่บันทึก ไม่ใช่วันที่รับ (DEC-860 (2) · รอบ 12) · ไม่นับแถวที่ปิดพร้อมไถ่ถอน/ขาย และแถวยอดยกมา
function ivLaterReceiptAfter(invId, row, rets) {
  const k = ivRecKey(row);
  return (rets || window.ivLoadReturns()).find(r => r.invId === invId && (!row || r.id !== row.id) && (r.status === 'received' || r.status === 'partial') && !r.viaSale && !r.viaRedeem && !r.opening && r.receivedDate && ivRecKey(r) > k) || null;
}
// ภาระค้ำประกันที่ยังไม่ยกเลิก (ผลรวมวงเงินค้ำ)
const ivEncumbranceSum = (invId) => ivpR2(ivEncumbrances(invId).reduce((s, r) => s + Number(r.amount || 0), 0));
// ตรวจก่อนบันทึกรับเงินต้น: หน้าตั๋วคงเหลือหลังรับต้องไม่ต่ำกว่าภาระค้ำ — คืนข้อความ (ว่าง = รับได้)
function ivPrincipalRecvBlock(p, amount, rets) {
  const st = ivPrincipalState(p, rets), enc = ivEncumbranceSum(p.id);
  const after = ivpR2(st.balance - Number(amount || 0));
  if (enc > 0 && after < enc - 0.005) {
    return 'บันทึกรับเงินต้นไม่ได้ — หน้าตั๋วคงเหลือจะเหลือ ' + fmt.money(after, 2) + ' บาท ต่ำกว่าภาระค้ำประกันที่ยังไม่ยกเลิก ' + fmt.money(enc, 2) + ' บาท · ให้ลดภาระค้ำอย่างน้อย ' + fmt.money(ivpR2(enc - after), 2) + ' บาท ที่หน้า “ภาระค้ำประกัน” ก่อน';
  }
  return '';
}
// ตารางดอกเบี้ยจากต้นคงเหลือ (BR-INV-089 ข) — คิดตามวันจริง · วันคืนต้นไม่ตรงวันรับดอกเบี้ย = แบ่งช่วงก่อน/หลังวันคืนต้น · คืนต้นตรงวันรับดอกเบี้ย = งวดนั้นยังคิดจากต้นก่อนคืน
//  principals: [{ date, amount }] · couponDates: วันรับดอกเบี้ยเรียงลำดับ (วันสุดท้าย = วันครบกำหนด)
function ivBuildInterestRows({ face, rate, couponDates, startDate, principals, dayBase }) {
  const F = Number(face || 0), r = Number(rate || 0), base = Number(dayBase || 365);
  if (!(F > 0) || !(r > 0) || !startDate || !(couponDates || []).length) return [];
  const ps = (principals || []).filter(x => x.date > startDate && Number(x.amount) > 0).slice().sort((a, b) => (a.date < b.date ? -1 : 1));
  let bal = F, prev = startDate;
  return couponDates.map((due, i) => {
    const segs = []; let cur = prev; const open = bal;
    ps.filter(x => x.date > prev && x.date < due).forEach(x => {
      segs.push({ from: cur, to: x.date, days: window.ivDaysBetween(cur, x.date), bal });
      bal = ivpR2(bal - Number(x.amount)); cur = x.date;
    });
    segs.push({ from: cur, to: due, days: window.ivDaysBetween(cur, due), bal });
    segs.forEach(s => { s.interest = s.bal * r / 100 * s.days / base; });
    const interest = ivpR2(segs.reduce((a, s) => a + s.interest, 0));
    ps.filter(x => x.date === due).forEach(x => { bal = ivpR2(bal - Number(x.amount)); });   // คืนต้นตรงวันรับดอกเบี้ย = ลดต้นหลังสิ้นงวดนี้
    const row = { no: i + 1, from: prev, dueDate: due, days: window.ivDaysBetween(prev, due), interest, openBal: open, balance: bal, principal: 0, segs };
    prev = due;
    return row;
  });
}

// ─── ข้อมูลตัวอย่าง: หุ้นกู้ทยอยคืนต้น 1 รายการ (ข้อมูลสมมติ — รอบ 10) ───────────────────────
//  หน้าตั๋ว 20,000,000 · ซื้อ 100.5% = 20,100,000 · ดอก 3.00% ราย 6 เดือน · คืนต้น 4 งวดงวดละ 5,000,000 (งวดสุดท้ายตรงวันครบกำหนด)
//  รับงวดแรกแล้ว (ต้นคงเหลือ 15,000,000 · ราคาทุนคงเหลือ 15,075,000) — แสดงในทะเบียนเฉพาะเมื่อยังไม่มีรายการนี้ (ไม่ทับข้อมูลที่บันทึกไว้)
const IV_INST_SAMPLE_ID = 'INV-2569-0091';
function ivInstSample() {
  const dates = ['2026-07-15', '2027-01-15', '2027-07-15', '2028-01-15'];
  const prin = dates.map(d => ({ date: d, amount: 5000000 }));
  const rows = ivBuildInterestRows({ face: 20000000, rate: 3, couponDates: dates, startDate: '2026-01-15', principals: prin });
  const port = { id: IV_INST_SAMPLE_ID, investDate: '2026-01-15', assetTypeCode: 'DEBENTURE', securityName: 'หุ้นกู้ตัวอย่างทยอยคืนต้น (ข้อมูลสมมติ)', securityCode: 'DEMO-INST-01',
    issuerCode: 'SCC', rating: 'A+ (tris)', faceValue: 20000000, faceDiff: -100000, buyPrice: 0, units: 0, investAmount: 20100000, currentValue: 15075000,
    marketPrice: null, marketAsOf: null, couponRate: 3, yieldRate: 2.85, couponFreq: 'ราย 6 เดือน', returnKind: 'interest', dividendMonth: null, amortize: false, perPrincipal: 0,
    principalRepay: 'INSTALLMENT', startDate: '2026-01-15', maturityDate: '2028-01-15', nextCouponDate: '2027-01-15', fundTag: 'ทุนสำรอง', fundTagCode: '', accrued: 180000,
    owner: 'ประภาส ทองสุข', status: 'active', approver: 'คณะกรรมการดำเนินการ ชุดที่ 48', docs: [], overLimitWarn: [], submittedBy: '', submittedAt: '' };
  const rets = [];
  rows.forEach((r, i) => rets.push({ id: 'RC-2569-01' + String(10 + i), invId: IV_INST_SAMPLE_ID, type: 'ดอกเบี้ย', dueDate: r.dueDate, expect: r.interest,
    actual: i === 0 ? r.interest : null, wht: 0, fee: 0, net: i === 0 ? r.interest : null, receivedDate: i === 0 ? r.dueDate : null, bank: i === 0 ? 'KTB 067-1-23456-7' : '', ref: i === 0 ? 'CR-IN-26071501' : '', method: 'โอนเข้าบัญชี', status: i === 0 ? 'received' : 'pending' }));
  prin.forEach((x, i) => rets.push({ id: 'RC-2569-01' + String(20 + i), invId: IV_INST_SAMPLE_ID, type: IV_PRIN, dueDate: x.date, expect: x.amount, final: i === prin.length - 1,
    actual: i === 0 ? x.amount : null, wht: 0, fee: 0, net: i === 0 ? x.amount : null, receivedDate: i === 0 ? x.date : null, bank: i === 0 ? 'KTB 067-1-23456-7' : '', ref: i === 0 ? 'CR-PR-26071501' : '', method: 'โอนเข้าบัญชี',
    costCut: i === 0 ? 5025000 : 0, balBefore: i === 0 ? 20000000 : 0, curBefore: i === 0 ? 20100000 : 0, status: i === 0 ? 'received' : 'pending' }));
  return { port, rets };
}
(function ivInstallInstSample() {
  if (window.__ivInstSample) return; window.__ivInstSample = true;
  const lp = window.ivLoadPort, lr = window.ivLoadReturns;
  if (typeof lp === 'function') window.ivLoadPort = function () { const l = lp.apply(this, arguments); return l.some(p => p.id === IV_INST_SAMPLE_ID) ? l : [ivInstSample().port, ...l]; };
  if (typeof lr === 'function') window.ivLoadReturns = function () { const l = lr.apply(this, arguments); return l.some(r => r.invId === IV_INST_SAMPLE_ID) ? l : [...ivInstSample().rets, ...l]; };
})();

Object.assign(window, { ivStamp, ivRecKey, ivReopenPrincipalRow, ivReopenRedeemPrincipal, ivCancelPrincipalRow, ivLaterReceiptAfter, IV_PRIN, ivpR2, ivIsInstallment, ivPrincipalRows, ivPrincipalState, ivLastPrincipalReceived, ivEncumbranceSum, ivPrincipalRecvBlock, ivBuildInterestRows, IV_INST_SAMPLE_ID });
Object.assign(window, { ivBankOptions, ivBankName, IvBankSelect, ivCfgSystem, ivCfgWarning, ivIsDepositType, ivIsPledgeable, ivCoopInvestments, ivInvestRegistry, ivEncumbrances, ivEncumbranceText, ivFiscalRange, ivLimitApplyUsage, ivPortRefsText, ivLimitCheck, ivYearBE, IvBlockedOffModal,
  ivToday, ivNow, IV_USER, ivDaysBetween, ivDaysToMaturity,
  IvPortPill, IvAssetBadge, IvRiskPill, IvFundChip, IvStat, IvSection,
  IvMoneyInput, IvMaturityTag, IvBar, IvColumnChart, IvDocList, IvField, IvPortPicker, IvCfgToolbar, IvRowEditBtn, IvRowViewBtn, IvStatusSwitch, IvPriceHistoryModal, ivDiff, IvSaveConfirm, IvDiscardConfirm, ivSuccess,
});
