// ════════════════════════════════════════════════════════════════════
//  ระบบงานการเงินการลงทุน › การทำงาน — ตรวจสอบวงเงินลงทุน
//  วงเงินประจำปี (ใช้ไปคำนวณจากทะเบียนพอร์ตจริง) + สัดส่วนการลงทุน แยกตามประเภท ·
//  ผู้ออกหลักทรัพย์ · Rating · แหล่งเงิน + ตรวจวงเงินก่อนลงทุน + แจ้งเตือนเกิน/กระจุกตัว
// ════════════════════════════════════════════════════════════════════

function lcLoadLimits() {
  const use = (l) => (window.ivLimitApplyUsage ? window.ivLimitApplyUsage(l) : l);
  try { const s = localStorage.getItem('invest_limits'); if (s) return use(JSON.parse(s)); } catch (e) {}
  return use(window.IV_LIMIT_SEED || []);
}

// รวมยอดถือครองตาม key จากพอร์ต (สถานะถือครอง)
function lcGroupBy(port, keyFn, labelFn) {
  const map = {};
  port.filter(p => p.status === 'active').forEach(p => {
    const k = keyFn(p);
    if (!map[k]) map[k] = { key: k, label: labelFn(p), amount: 0, count: 0 };
    map[k].amount += p.investAmount || 0; map[k].count += 1;
  });
  return Object.values(map).sort((a, b) => b.amount - a.amount);
}

const lckSticky = (el) => {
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

// แถบ % + ตัวเลข — แถบกับตัวเลขบอกค่าเดียวกันเสมอ
function LckPctBar({ pct, tone }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <div style={{ flex: 1 }}><IvBar pct={pct} tone={tone} /></div>
      <span className="mono" style={{ fontSize: 12, minWidth: 46, textAlign: 'right' }}>{pct.toFixed(1)}%</span>
    </div>
  );
}
const LCK_TABS = [['type', 'ตามประเภทสินทรัพย์'], ['issuer', 'ตามผู้ออกหลักทรัพย์'], ['rating', 'ตามอันดับเครดิต'], ['fund', 'ตามแหล่งเงิน']];
// เกณฑ์เตือนการลงทุน — อ่านจากค่าตั้ง (เมนูเกณฑ์เตือนการลงทุน) · ช่องที่ว่าง = ไม่เตือน/ไม่แสดงสถานะ · ไม่มีตัวเลขตั้งต้น
//  รูปแบบที่เก็บ: { watch, nearFull (ร้อยละการใช้วงเงิน), issuer, rating, fund (เพดานกระจุกตัว ร้อยละของพอร์ต) }
function lcWarnCfg() {
  // รอบ 6 (FND-4879): ที่ตั้งค่าเดียวคือเมนูค่าคงที่ "เกณฑ์เตือนการลงทุน" — หน้านี้อ่านอย่างเดียว
  const c = window.ivCfgWarning ? window.ivCfgWarning() : {};
  const n = (v) => (v === '' || v == null || isNaN(Number(v))) ? null : Number(v);
  return { watch: n(c.limitWatch), nearFull: n(c.limitNear), issuer: n(c.concIssuer), rating: n(c.concRating), fund: n(c.concFund) };
}

function InvestLimitCheckPage({ onToast }) {
  const [port] = useState(window.ivLoadPort);
  const [limits] = useState(lcLoadLimits);
  const [tab, setTab] = useState('type');
  const W = lcWarnCfg();
  const LCK_CONC = { issuer: W.issuer, rating: W.rating, fund: W.fund };
  // เลือกปีวงเงิน (พ.ศ.) — ตั้งต้นปีปัจจุบัน · ใช้เฉพาะวงเงินที่อนุมัติแล้ว
  const curYearBE = Number(ivToday().slice(0, 4)) + 543;
  const yearOpts = Array.from(new Set([curYearBE, ...limits.map(r => Number(r.year))])).sort((a, b) => b - a);
  const [year, setYear] = useState(curYearBE);
  const yearIso = (year - 543) + '-06-30';
  const pick = window.ivPickLimit ? window.ivPickLimit(limits, yearIso) : { limit: null, draft: null, year };
  const cur = pick.limit;

  const [chkType, setChkType] = useState('');
  const [chkFund, setChkFund] = useState('');
  const [chkAmt, setChkAmt] = useState('');

  const totalLimit = cur ? cur.totalLimit : 0;
  const totalUsed = cur ? cur.breakdown.reduce((a, b) => a + b.used, 0) : 0;
  const totalRemain = totalLimit - totalUsed;
  const active = port.filter(p => p.status === 'active');
  const portTotal = active.reduce((a, p) => a + (p.investAmount || 0), 0);
  const m0 = (v) => fmt.money(v, 2);

  // ตรวจก่อนลงทุน 2 มิติ (ประเภท + แหล่งเงิน) — เลือกได้ทุกประเภทที่เปิดใช้งาน แม้ยังไม่มีแถววงเงิน
  const fundRec = window.ivFundTags().find(f => f.code === chkFund);
  const amt = Number(chkAmt || 0);
  const chk = window.ivLimitCheck({ assetTypeCode: chkType, fundTag: fundRec ? fundRec.tag : '', fundTagCode: chkFund, investDate: yearIso, amount: amt });
  const cat = chk.typeRow;

  const holdBy = (code) => active.filter(p => p.assetTypeCode === code).reduce((a, p) => a + (p.investAmount || 0), 0);
  const byIssuer = lcGroupBy(port, p => p.issuerCode, p => (window.ivIssuer(p.issuerCode) || {}).name || p.issuerCode);
  const byRating = lcGroupBy(port, p => p.rating || '—', p => p.rating || '—');
  const byFund = lcGroupBy(port, p => p.fundTagCode || p.fundTag || '—', p => (window.ivFundTag(p.fundTagCode || p.fundTag) || {}).tag || p.fundTag || '—');

  const overCats = cur ? cur.breakdown.filter(b => b.used > b.limit && b.limit > 0) : [];
  const concOf = (list, k) => W[k] == null ? [] : list.filter(g => portTotal && (g.amount / portTotal) * 100 > W[k]);
  const concIssuer = concOf(byIssuer, 'issuer'), concRating = concOf(byRating, 'rating'), concFund = concOf(byFund, 'fund');
  const fundCapRows = window.ivFundTags().filter(f => f.enabled !== false || window.ivFundTagCap(f, year) != null).map(f => {
    const cap = window.ivFundTagCap(f, year), used = window.ivFundTagUsed(f, year);   // นับจากทะเบียนรวมรายการลงทุน (รอบ 7 · FND-4866)
    return { f, cap, used };
  });
  const overFunds = fundCapRows.filter(r => r.cap != null && r.used > r.cap);
  const alertN = overCats.length + overFunds.length + concIssuer.length + concRating.length + concFund.length;
  const typeStatus = (b) => {
    const p = b.limit ? (b.used / b.limit) * 100 : 0;
    return b.limit && b.used > b.limit ? 'over' : (W.nearFull != null && p >= W.nearFull) ? 'near' : (W.watch != null && p >= W.watch) ? 'watch' : 'ok';
  };
  const pill = (st) => st === 'over' ? <span className="pill bad">เกินวงเงิน</span>
    : st === 'conc' ? <span className="pill warn">กระจุกตัว</span>
    : st === 'near' ? <span className="pill warn">ใกล้เต็ม</span>
    : st === 'watch' ? <span className="pill warn">เฝ้าระวัง</span>
    : (W.watch == null && W.nearFull == null && st === 'ok') ? <span className="muted">—</span>
    : <span className="pill ok">ปกติ</span>;
  const groups = tab === 'issuer' ? byIssuer : tab === 'rating' ? byRating : tab === 'fund' ? byFund : [];

  const exportCsv = () => {
    const q = (v) => '"' + String(v).replace(/"/g, '""') + '"';
    const lines = [['ส่วน', 'รายการ', 'ถือครอง (บาท)', 'สัดส่วนพอร์ต (%)', 'ใช้วงเงินปีนี้ (บาท)', 'วงเงินเพดาน (บาท)', '% ของเพดาน']];
    (cur ? cur.breakdown : []).forEach(b => { const h = holdBy(b.typeCode);
      lines.push(['ประเภทสินทรัพย์', b.name, h, portTotal ? (h / portTotal * 100).toFixed(2) : 0, b.used, b.limit, b.limit ? (b.used / b.limit * 100).toFixed(2) : '']); });
    [['ผู้ออกหลักทรัพย์', byIssuer], ['Rating', byRating], ['แหล่งเงิน', byFund]].forEach(([sec, list]) =>
      list.forEach(g => lines.push([sec, g.label, g.amount, portTotal ? (g.amount / portTotal * 100).toFixed(2) : 0, '', '', ''])));
    const blob = new Blob(['﻿' + lines.map(r => r.map(q).join(',')).join('\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'ตรวจสอบวงเงินลงทุน_' + (cur ? cur.year : '') + '.csv'; a.click(); URL.revokeObjectURL(a.href);
    onToast && onToast('ส่งออกรายงานสัดส่วนการลงทุนเป็น Excel (CSV) แล้ว');
  };

  return (
    <div className="cfg-srch-std" data-screen-label="หน้าตรวจสอบวงเงินลงทุน">
      <div className="page-actions dep-open-sticky" ref={lckSticky}>
        <div>
          <h1 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>ตรวจสอบวงเงินลงทุน</h1>
          <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>
            วงเงินลงทุนประจำปีและสัดส่วนการลงทุน — แยกตามประเภท ผู้ออก Rating และแหล่งเงิน เทียบกับประกาศของสหกรณ์
          </div>
        </div>
        <span className="spacer" />
        <button className="btn sm" data-keep-top="" onClick={exportCsv}><Icon name="download" /> Export รายงาน</button>
      </div>

      <div className="summary-row dmd-kpis" style={{ gridTemplateColumns: 'repeat(4, 1fr)', marginTop: 0 }}>
        <IvStat label={'วงเงินประจำปี ' + year} value={cur ? m0(totalLimit) + ' บาท' : 'ไม่มีวงเงินที่อนุมัติ'} sub={cur ? cur.docRef : (pick.draft ? 'ปีนี้ยังไม่อนุมัติ (สถานะ ' + pick.draft.status + ')' : 'ยังไม่ได้ตั้งวงเงินของปีนี้')} />
        <IvStat label="ใช้ไปแล้ว" value={m0(totalUsed) + ' บาท'} sub={(totalLimit ? (totalUsed / totalLimit * 100).toFixed(1) : 0) + '% ของวงเงิน · จากทะเบียนพอร์ต'} tone="warning" />
        <IvStat label="คงเหลือลงทุนได้" value={(totalRemain < 0 ? '−' : '') + m0(Math.abs(totalRemain)) + ' บาท'} sub="พร้อมลงทุนเพิ่ม" tone={totalRemain < 0 ? 'danger' : 'success'} />
        <IvStat label="แจ้งเตือน" value={alertN + ' รายการ'} sub="เกินวงเงิน/เพดาน · กระจุกตัว (ฐาน: เงินลงทุนต้นทุนของรายการถือครอง)" tone={alertN ? 'danger' : undefined} />
      </div>

      {alertN > 0 && (
        <div className="dat-warn" style={{ marginTop: 12 }}>
          <Icon name="info" size={14} />
          <span>
            {overCats.length > 0 && <>มี <b>{overCats.length} ประเภท</b>ใช้วงเงินเกินเพดาน ({overCats.map(c => c.name).join(', ')}). </>}
            {overFunds.length > 0 && <>มี <b>{overFunds.length} แหล่งเงิน</b>ใช้เกินเพดานรายปี ({overFunds.map(r => r.f.tag).join(', ')}). </>}
            {concIssuer.length > 0 && <>กระจุกตัวในผู้ออก <b>{concIssuer.map(g => g.label).join(', ')}</b> เกิน {W.issuer}% ของพอร์ต. </>}
            {concRating.length > 0 && <>กระจุกตัวใน Rating <b>{concRating.map(g => g.label).join(', ')}</b> เกิน {W.rating}% ของพอร์ต. </>}
            {concFund.length > 0 && <>กระจุกตัวในแหล่งเงิน <b>{concFund.map(g => g.label).join(', ')}</b> เกิน {W.fund}% ของพอร์ต. </>}
          </span>
        </div>
      )}

      {/* ทดลองคำนวณวงเงิน — เลือกประเภทแล้วเห็นวงเงินคงเหลือทันที · กรอกจำนวนเงินแล้วเปลี่ยนเป็น "หลังลงทุน" */}
      <div className="search-card" style={{ marginTop: 12 }}>
        <div className="dat-section-head is-bar" style={{ background: 'transparent', padding: '0 0 10px', border: 'none' }}><span className="head-bar" />
          <div className="dat-section-title">ทดลองคำนวณวงเงิน</div></div>
        {(() => {
          const Fld = window.DatFieldLite || (({ label, children }) => <div><label className="lt-modal-label">{label}</label>{children}</div>);
          return (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 12 }}>
              <Fld label="ปีวงเงิน">
                <select className="cfg-input" style={{ width: '100%' }} value={year} onChange={(e) => setYear(Number(e.target.value))}>
                  {yearOpts.map(y => <option key={y} value={y}>ปี {y} (1 ม.ค. – 31 ธ.ค.)</option>)}
                </select>
              </Fld>
              <Fld label="ประเภทสินทรัพย์">
                <select className="cfg-input" style={{ width: '100%' }} value={chkType} onChange={(e) => setChkType(e.target.value)}>
                  <option value="">— เลือกประเภทสินทรัพย์ —</option>
                  {window.ivAssetTypes().filter(a => a.enabled !== false).map(a => <option key={a.code} value={a.code}>{a.name}</option>)}
                </select>
              </Fld>
              <Fld label="แหล่งเงิน">
                <select className="cfg-input" style={{ width: '100%' }} value={chkFund} onChange={(e) => setChkFund(e.target.value)}>
                  <option value="">— เลือกแหล่งเงิน —</option>
                  {window.ivFundTags().filter(f => f.enabled !== false).map(f => <option key={f.code} value={f.code}>{f.tag}</option>)}
                </select>
              </Fld>
              <Fld label="จำนวนเงินที่จะลงทุน (บาท)">
                <input className="cfg-input mono" type="number" min="0" inputMode="decimal" style={{ width: '100%', textAlign: 'right' }}
                       placeholder="0.00" value={chkAmt} onChange={(e) => setChkAmt(e.target.value)} />
              </Fld>
            </div>
          );
        })()}
        {(chkType || chkFund) && (
          <>
            {!chk.limit && <div className="dat-warn" style={{ marginTop: 12 }}><Icon name="info" size={14} /><span>{chk.draft ? 'วงเงินปี ' + year + ' ยังไม่อนุมัติ — ตรวจตามประเภทไม่ได้' : 'ยังไม่มีวงเงินที่อนุมัติของปี ' + year}</span></div>}
            {chk.limit && chkType && chk.noTypeRow && <div className="dat-warn" style={{ marginTop: 12 }}><Icon name="info" size={14} /><span>ประเภทนี้ยังไม่มีแถววงเงินของปี {year} — เพิ่มได้ที่ค่าคงที่วงเงินลงทุนประจำปี</span></div>}
            {chkFund && chk.noFund && <div className="dat-warn" style={{ marginTop: 12 }}><Icon name="info" size={14} /><span>แหล่งเงินนี้ไม่ได้ตั้งเพดานของปี {year} — ไม่ตรวจเพดานแหล่งเงิน</span></div>}
            {[chk.typeRow, chk.fundRow, chk.totalRow].some(Boolean) && (
              <div className="table-wrap" style={{ marginTop: 12 }}><div className="table-scroll">
                <table className="tbl" style={{ minWidth: 760 }}>
                  <thead><tr>
                    <th style={{ minWidth: 220 }}>รายการ</th>
                    <th className="right" style={{ width: 160 }}>วงเงิน / เพดาน</th>
                    <th className="right" style={{ width: 160 }}>ใช้ไป{amt > 0 ? ' (รวมยอดนี้)' : ''}</th>
                    <th className="right" style={{ width: 160 }}>คงเหลือ</th>
                    <th className="center" style={{ width: 150 }}>ผล</th>
                  </tr></thead>
                  <tbody>
                    {[chk.typeRow, chk.fundRow, chk.totalRow].filter(Boolean).map(r => (
                      <tr key={r.label}>
                        <td>{r.label}</td>
                        <td className="right mono">{m0(r.limit)}</td>
                        <td className="right mono">{m0(amt > 0 ? r.after : r.used)}</td>
                        <td className="right mono"><b style={{ color: r.remain < 0 ? 'var(--danger)' : 'var(--primary)' }}>{(r.remain < 0 ? '−' : '') + m0(Math.abs(r.remain))}</b></td>
                        <td className="center">{r.over > 0 ? <span className="pill bad">เกิน {m0(r.over)}</span>
                          : amt > 0 ? <span className="pill ok">อยู่ในวงเงิน</span> : <span className="muted">—</span>}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div></div>
            )}
          </>
        )}
      </div>

      {/* สัดส่วนการลงทุน */}
      <div className="search-card" style={{ marginTop: 12 }}>
        <div className="pc-tabs" style={{ margin: '0 0 12px' }}>
          {LCK_TABS.map(([k, l]) => (
            <button key={k} className={'pc-tab' + (tab === k ? ' active' : '')} onClick={() => setTab(k)}>{l}</button>
          ))}
        </div>
        <div className="table-wrap"><div className="table-scroll">
          {tab === 'type' ? (
            <table className="tbl cc-ledger-tbl" style={{ minWidth: 1060 }}>
              {!cur && <caption className="muted" style={{ padding: 10, textAlign: 'left' }}>{pick.draft ? 'วงเงินปี ' + year + ' ยังไม่อนุมัติ จึงยังไม่แสดงยอดตามประเภท' : 'ยังไม่มีวงเงินของปี ' + year}</caption>}
              <thead><tr>
                <th style={{ minWidth: 200 }}>ประเภทสินทรัพย์</th>
                <th className="right" style={{ width: 130 }}>ถือครอง (พอร์ต)</th>
                <th className="right" style={{ width: 100 }}>สัดส่วนพอร์ต</th>
                <th className="right" style={{ width: 140 }}>ใช้วงเงินปีนี้</th>
                <th className="right" style={{ width: 140 }}>วงเงินเพดาน</th>
                <th style={{ width: 190 }}>% ของเพดาน</th>
                <th className="center" style={{ width: 100 }}>สถานะ</th>
              </tr></thead>
              <tbody>
                {cur && cur.breakdown.map(b => {
                  const h = holdBy(b.typeCode);
                  return (
                    <tr key={b.typeCode}>
                      <td><div className="lt-row-name">{b.name}</div><div className="lt-row-note muted mono">{b.typeCode}</div></td>
                      <td className="right mono">{h ? m0(h) : '—'}</td>
                      <td className="right mono">{portTotal ? (h / portTotal * 100).toFixed(1) + '%' : '—'}</td>
                      <td className="right mono">{m0(b.used)}</td>
                      <td className="right mono">{m0(b.limit)}</td>
                      <td>{b.limit ? <LckPctBar pct={b.used / b.limit * 100} /> : '—'}</td>
                      <td className="center">{pill(typeStatus(b))}</td>
                    </tr>
                  );
                })}
                {cur && (() => {
                  const codes = new Set(cur.breakdown.map(b => b.typeCode));
                  const h = active.filter(p => !codes.has(p.assetTypeCode)).reduce((a, p) => a + (p.investAmount || 0), 0);
                  if (!h && !cur.usedOther) return null;
                  return (
                    <tr>
                      <td><div className="lt-row-name">อื่น ๆ (ไม่มีวงเงินแยกประเภท)</div><div className="lt-row-note muted">ตั๋วแลกเงิน ตั๋วเงินคลัง ฯลฯ · ไม่นับรวมในวงเงิน</div></td>
                      <td className="right mono">{h ? m0(h) : '—'}</td>
                      <td className="right mono">{portTotal ? (h / portTotal * 100).toFixed(1) + '%' : '—'}</td>
                      <td className="right mono">{cur.usedOther ? m0(cur.usedOther) : '—'}</td>
                      <td className="right mono">—</td><td>—</td><td className="center">—</td>
                    </tr>
                  );
                })()}
              </tbody>
              {cur && (
                <tfoot><tr>
                  <td className="right">รวม</td>
                  <td className="right mono"><b>{m0(portTotal)}</b></td>
                  <td className="right mono">100%</td>
                  <td className="right mono"><b>{m0(totalUsed)}</b></td>
                  <td className="right mono"><b>{m0(totalLimit)}</b></td>
                  <td>{totalLimit ? <LckPctBar pct={totalUsed / totalLimit * 100} /> : '—'}</td>
                  <td />
                </tr></tfoot>
              )}
            </table>
          ) : (
            <table className="tbl cc-ledger-tbl" style={{ minWidth: 900 }}>
              <thead><tr>
                <th style={{ minWidth: 220 }}>{tab === 'issuer' ? 'ผู้ออกหลักทรัพย์' : tab === 'rating' ? 'อันดับเครดิต' : 'แหล่งเงิน'}</th>
                <th className="center" style={{ width: 90 }}>จำนวนรายการ</th>
                <th className="right" style={{ width: 150 }}>ถือครอง (พอร์ต)</th>
                <th style={{ width: 210 }}>สัดส่วนพอร์ต</th>
                <th className="center" style={{ width: 110 }}>เกณฑ์ไม่เกิน</th>
                <th className="center" style={{ width: 100 }}>สถานะ</th>
              </tr></thead>
              <tbody>
                {groups.length === 0 && <tr><td colSpan="6" className="empty-state" style={{ padding: 28 }}>— ไม่มีรายการถือครอง —</td></tr>}
                {groups.map(g => {
                  const pct = portTotal ? g.amount / portTotal * 100 : 0;
                  const lim = LCK_CONC[tab];
                  const conc = lim != null && pct > lim;
                  const iss = tab === 'issuer' ? window.ivIssuer(g.key) : null;
                  return (
                    <tr key={g.key}>
                      <td>
                        {tab === 'fund' && g.key !== '—' ? <IvFundChip tag={g.key} /> : <div className="lt-row-name">{g.label}</div>}
                        {iss && <div className="lt-row-note muted">{iss.issuerType}</div>}
                      </td>
                      <td className="center mono">{g.count}</td>
                      <td className="right mono">{m0(g.amount)}</td>
                      <td><LckPctBar pct={pct} tone={conc ? 'var(--warning)' : 'var(--primary)'} /></td>
                      <td className="center mono">{lim != null ? lim + '%' : <span className="muted" title="ยังไม่ได้ตั้งเกณฑ์เตือน">—</span>}</td>
                      <td className="center">{lim == null ? <span className="muted">—</span> : pill(conc ? 'conc' : 'ok')}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
          {tab === 'fund' && (
            <table className="tbl cc-ledger-tbl" style={{ minWidth: 900, marginTop: 16 }}>
              <thead><tr>
                <th style={{ minWidth: 220 }}>เพดานรายปีของแหล่งเงิน (ปี {year})</th>
                <th className="right" style={{ width: 150 }}>เพดาน</th>
                <th className="right" style={{ width: 150 }}>ใช้ไป</th>
                <th className="right" style={{ width: 150 }}>คงเหลือ</th>
                <th style={{ width: 210 }}>% ของเพดาน</th>
                <th className="center" style={{ width: 100 }}>สถานะ</th>
              </tr></thead>
              <tbody>
                {fundCapRows.length === 0 && <tr><td colSpan="6" className="empty-state" style={{ padding: 20 }}>— ไม่มีแหล่งเงิน —</td></tr>}
                {fundCapRows.map(({ f, cap, used }) => (
                  <tr key={f.code}>
                    <td><IvFundChip tag={f.code} /></td>
                    <td className="right mono">{cap == null ? <span className="muted">ไม่ได้ตั้ง</span> : m0(cap)}</td>
                    <td className="right mono">{m0(used)}</td>
                    <td className="right mono">{cap == null ? '—' : <span style={{ color: cap - used < 0 ? 'var(--danger)' : undefined }}>{(cap - used < 0 ? '−' : '') + m0(Math.abs(cap - used))}</span>}</td>
                    <td>{cap ? <LckPctBar pct={used / cap * 100} /> : '—'}</td>
                    <td className="center">{cap == null ? <span className="muted">—</span> : used > cap ? <span className="pill bad">เกินเพดาน</span> : <span className="pill ok">ปกติ</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div></div>
      </div>
    </div>
  );
}

Object.assign(window, { InvestLimitCheckPage });
