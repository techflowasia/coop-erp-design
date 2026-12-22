// ════════════════════════════════════════════════════════════════════
//  ระบบงานบัญชี — กระบวนการ & เครื่องมือ
//  อนุมัติรายการ · จัดสรรกำไร · เงินปันผล/เฉลี่ยคืน · เชื่อมโยงระบบย่อย ·
//  นำเข้า/ส่งออกข้อมูล
// ════════════════════════════════════════════════════════════════════
const { useState: apvUseState, useMemo: apvUseMemo } = React;

if (!document.getElementById('apv-card-style')) {
  const st = document.createElement('style');
  st.id = 'apv-card-style';
  st.textContent = '.apv-stat-row { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 10px; margin-top: 4px; }'
    + '.apv-stat { background: #fff; border: 1px solid var(--border); border-radius: 6px; padding: 12px 14px; display: flex; flex-direction: column; gap: 8px; min-width: 0; }'
    + '.apv-stat-lab { font-size: 12.5px; font-weight: 600; color: var(--text); }'
    + '.apv-stat-val { display: flex; align-items: baseline; gap: 5px; min-width: 0; }'
    + '.apv-stat-num { font-size: 22px; font-weight: 700; line-height: 1.15; min-width: 0; overflow-wrap: anywhere; font-variant-numeric: tabular-nums; }'
    + '.apv-stat-unit { flex: 0 0 auto; white-space: nowrap; }'
    + '.apv-stat-unit { font-size: 12px; font-weight: 500; color: var(--text-muted); }'
    + '.apv-tabs { display: flex; align-items: center; gap: 24px; flex-wrap: wrap; border-bottom: 1px solid #F0F0F0; margin-bottom: 4px; }'
    + '.apv-tab { display: inline-flex; align-items: center; gap: 7px; background: none; border: 0; padding: 8px 0 10px; margin-bottom: -1px; font: inherit; font-size: 12.5px; font-weight: 400; color: var(--text-muted); cursor: pointer; border-bottom: 2px solid transparent; transition: color .15s ease, border-color .15s ease; }'
    + '.apv-tab:hover { color: #237450; }'
    + '.apv-tab.is-on { color: #237450; font-weight: 400; border-bottom-color: #237450; }'
    + '.apv-tab-ct { display: inline-flex; align-items: center; justify-content: center; min-width: 18px; height: 18px; padding: 0 6px; border-radius: 999px; background: #F0F0F0; color: var(--text-muted); font-size: 11.5px; font-weight: 600; }'
    + '.apv-tab.is-on .apv-tab-ct { background: #EAFEF2; color: #237450; }'
    + '.apv-stat.is-accent { background: #EAFEF2; border-color: rgba(35,116,80,.35); }'
    + '.apv-stat.is-accent .apv-stat-lab, .apv-stat.is-accent .apv-stat-num { color: #237450; }'
    + '@media (max-width: 640px) { .apv-stat-row { grid-template-columns: 1fr 1fr; } .apv-stat-num { font-size: 19px; } }';
  document.head.appendChild(st);
}

function ApvKpis({ items }) {
  return (
    <div className="apv-stat-row">
      {items.map((k, i) => (
        <div key={i} className={"apv-stat" + (k.accent ? ' is-accent' : '')}>
          <div className="apv-stat-lab">{k.lab}</div>
          <div className="apv-stat-val">
            <span className="apv-stat-num">{k.val}</span>
            {k.unit && <span className="apv-stat-unit">{k.unit}</span>}
          </div>
        </div>
      ))}
    </div>
  );
}

// ╭─────────────────────────────────────────────────────────────────╮
// │   1. อนุมัติรายการ (Approval queue — รวมจากหลายระบบ)             │
// ╰─────────────────────────────────────────────────────────────────╯
function buildApprovalQueue() {
  const q = [];
  try {
    (window.vchLoadVouchers() || []).forEach(v => {
      if (['pending_check', 'pending_appr'].includes(v.status))
        q.push({ id: v.id, doc: 'ใบสำคัญจ่าย', tone: 'info', requester: v.createdBy || '—', amount: window.vchPayeeTotal(v.payees), date: v.docDate, note: v.note || '', route: { view: 'account', page: 'voucher' } });
    });
  } catch (e) {}
  try {
    (window.rcvLoad() || []).forEach(v => {
      if (['pending_check', 'pending_appr'].includes(v.status))
        q.push({ id: v.id, doc: 'ใบสำคัญรับ', tone: 'primary', requester: v.createdBy || '—', amount: window.rcvSumReceived(v.lines), date: v.docDate, note: v.headerNote || '', route: { view: 'account', page: 'receipt' } });
    });
  } catch (e) {}
  try {
    (window.pcLoad() || []).forEach(t => {
      if (t.status === 'pending_clear')
        q.push({ id: t.id, doc: 'เคลียร์เงินสดย่อย', tone: 'warning', requester: t.by || '—', amount: t.amount, date: t.date, note: t.desc || '', route: { view: 'account', page: 'petty' } });
    });
  } catch (e) {}
  q.push({ id: 'JV-6906-0021', doc: 'สมุดรายวันทั่วไป', tone: 'neutral', requester: 'นายเกรียงไกร พูนผล', amount: 145000, date: '2026-06-12', note: 'ปรับปรุงค่าเสื่อมราคาประจำเดือน', route: { view: 'account', page: 'opening' } });
  return q.sort((a, b) => (a.date < b.date ? 1 : -1));
}
function ApprovalPage({ onToast, onNav }) {
  const audit = React.useContext(window.AuditContext || React.createContext({ log: () => {} }));
  const [done, setDone] = apvUseState(() => new Set());
  const [filter, setFilter] = apvUseState('all');
  const all = apvUseMemo(buildApprovalQueue, []);
  const pool = all.filter(x => !done.has(x.id));
  const queue = pool.filter(x => filter === 'all' || x.doc === filter);
  const docTypes = apvUseMemo(() => Array.from(new Set(all.map(x => x.doc))), [all]);

  const act = (item, ok) => {
    setDone(s => new Set(s).add(item.id));
    audit.log && audit.log({ action: ok ? 'approve' : 'reject', module: 'บัญชี — อนุมัติรายการ', target: item.id, summary: `${ok ? 'อนุมัติ' : 'ตีกลับ'} ${item.doc} ${item.id}` });
    onToast && onToast(`${ok ? 'อนุมัติ' : 'ตีกลับ'} ${item.id} แล้ว`);
  };
  const pendingAmt = queue.reduce((s, x) => s + Number(x.amount || 0), 0);

  return (
    <div data-screen-label="หน้าอนุมัติรายการ">
      <div className="page-actions">
        <div>
          <h1 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>อนุมัติรายการ</h1>
          <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>ศูนย์รวมเอกสารทางบัญชีที่รออนุมัติจากทุกระบบงาน — ใบสำคัญรับ/จ่าย เคลียร์เงินสดย่อย และสมุดรายวัน</div>
        </div>
      </div>

      <div className="apv-stat-row">
        {[
          { lab: 'รออนุมัติทั้งหมด', val: queue.length, unit: 'รายการ', accent: true },
          { lab: 'มูลค่ารวมที่รออนุมัติ', val: window.fmt.money(pendingAmt), unit: 'บาท' },
          { lab: 'ประเภทเอกสาร', val: docTypes.length, unit: 'ประเภท' },
        ].map((k, i) => (
          <div key={i} className={"apv-stat" + (k.accent ? ' is-accent' : '')}>
            <span className="apv-stat-lab">{k.lab}</span>
            <span className="apv-stat-val"><b className="apv-stat-num">{k.val}</b>{k.unit && <span className="apv-stat-unit">{k.unit}</span>}</span>
          </div>
        ))}
      </div>

      <div className="search-card fbt-card" style={{ marginTop: 12 }}>
        <div className="apv-tabs">
          <button className={"apv-tab" + (filter === 'all' ? ' is-on' : '')} onClick={() => setFilter('all')}>
            ทั้งหมด <span className="apv-tab-ct">{pool.length}</span>
          </button>
          {docTypes.map(d => (
            <button key={d} className={"apv-tab" + (filter === d ? ' is-on' : '')} onClick={() => setFilter(d)}>
              {d} <span className="apv-tab-ct">{pool.filter(x => x.doc === d).length}</span>
            </button>
          ))}
        </div>
        <div className="table-wrap" style={{ border: 0, overflowX: 'auto' }}>
          <table className="tbl" style={{ minWidth: 940 }}>
            <thead><tr><th style={{ width: 130 }}>เลขที่</th><th style={{ width: 150 }}>ประเภทเอกสาร</th><th style={{ minWidth: 260 }}>รายละเอียด</th><th style={{ width: 150 }}>ผู้จัดทำ</th><th className="right" style={{ width: 120 }}>จำนวนเงิน</th><th className="center" style={{ width: 70 }}>ประวัติ</th><th className="center" style={{ width: 170 }}>ดำเนินการ</th></tr></thead>
            <tbody>
              {queue.length === 0 && <tr><td colSpan={7} className="center muted" style={{ padding: 28 }}>ไม่มีรายการรออนุมัติ</td></tr>}
              {queue.map(x => (
                <tr key={x.id}>
                  <td><button className="btn link sm" style={{ padding: 0 }} onClick={() => onNav && onNav(x.route)}>{x.id}</button><div className="muted mono" style={{ fontSize: 10.5 }}>{window.fmt.date(x.date)}</div></td>
                  <td><span className={"chip " + x.tone}>{x.doc}</span></td>
                  <td>{x.note || <span className="muted">—</span>}</td>
                  <td style={{ fontSize: 12 }}>{x.requester}</td>
                  <td className="right mono" style={{ fontWeight: 600 }}>{window.fmt.money(x.amount)}</td>
                  <td className="center">{window.EbRecHistBtn && <window.EbRecHistBtn title="ประวัติรายการ" module="บัญชี — อนุมัติรายการ" code={x.id} match={[x.id]} smp={"ส่งอนุมัติ " + x.doc} />}</td>
<td className="center">
                    <div style={{ display: 'flex', gap: 6, justifyContent: 'center' }}>
                      <button className="btn danger sm" onClick={() => act(x, false)}>ตีกลับ</button>
                      <button className="btn primary sm" onClick={() => act(x, true)}><Icon name="check" size={12} /> อนุมัติ</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ╭─────────────────────────────────────────────────────────────────╮
// │   2. จัดสรรกำไร (Profit Allocation)                              │
// ╰─────────────────────────────────────────────────────────────────╯
const PROFIT_SEED = [
  { k: 'reserve',  l: 'ทุนสำรอง (ไม่น้อยกว่า 10%)', pct: 10, note: 'ตาม พ.ร.บ.สหกรณ์ มาตรา 26' },
  { k: 'league',   l: 'ค่าบำรุงสันนิบาตสหกรณ์ฯ (ไม่เกิน 1%)', pct: 1, note: 'สูงสุด 30,000 บาท' },
  { k: 'dividend', l: 'เงินปันผลตามหุ้น', pct: 45, note: 'จ่ายตามทุนเรือนหุ้น' },
  { k: 'rebate',   l: 'เงินเฉลี่ยคืน', pct: 24, note: 'ตามดอกเบี้ยเงินกู้ที่ส่งให้สหกรณ์' },
  { k: 'bonus',    l: 'โบนัสกรรมการและเจ้าหน้าที่', pct: 7, note: '' },
  { k: 'public',   l: 'ทุนสาธารณประโยชน์', pct: 4, note: '' },
  { k: 'welfare',  l: 'ทุนสวัสดิการสมาชิก', pct: 6, note: '' },
  { k: 'stabil',   l: 'ทุนรักษาระดับอัตราเงินปันผล', pct: 3, note: '' },
];
function ProfitAllocationPage({ onToast }) {
  const audit = React.useContext(window.AuditContext || React.createContext({ log: () => {} }));
  const [net, setNet] = apvUseState('49645000');
  const [rows, setRows] = apvUseState(() => PROFIT_SEED.map(r => ({ ...r })));
  const netN = Number(String(net).replace(/[^\d.]/g, '')) || 0;
  const totPct = rows.reduce((s, r) => s + Number(r.pct || 0), 0);
  const setPct = (k, v) => setRows(rows.map(r => r.k === k ? { ...r, pct: Number(String(v).replace(/[^\d.]/g, '')) || 0 } : r));
  const ok = Math.abs(totPct - 100) < 0.01;
  return (
    <div data-screen-label="หน้าจัดสรรกำไร">
      <div className="page-actions">
        <div>
          <h1 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>จัดสรรกำไร</h1>
          <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>จัดสรรกำไรสุทธิประจำปีตามข้อบังคับสหกรณ์ — สัดส่วนรวมต้องเท่ากับ 100%</div>
        </div>
        <span className="spacer" />
        <div className="as-money-input" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span className="muted" style={{ fontSize: 12 }}>กำไรสุทธิประจำปี</span>
          <input className="cfg-input mono" style={{ width: 150, textAlign: 'right' }} value={net} onChange={e => setNet(e.target.value.replace(/[^\d.,]/g, ''))} />
        </div>
        <button className="btn primary sm" disabled={!ok} onClick={() => { onToast && onToast('บันทึกการจัดสรรกำไรเรียบร้อย'); audit.log && audit.log({ action: 'create', module: 'บัญชี — จัดสรรกำไร', target: 'กำไรสุทธิ ' + window.fmt.money(netN), summary: 'บันทึกการจัดสรรกำไรประจำปี' }); }}><Icon name="check" /> บันทึกการจัดสรร</button>
      </div>

      <div className="search-card fbt-card" style={{ marginTop: 12 }}>
        <div className="table-wrap" style={{ border: 0, overflowX: 'auto' }}>
          <table className="tbl" style={{ minWidth: 760 }}>
            <thead><tr><th style={{ minWidth: 300 }}>รายการจัดสรร</th><th className="center" style={{ width: 110 }}>สัดส่วน (%)</th><th className="right" style={{ width: 150 }}>จำนวนเงิน (บาท)</th><th style={{ width: 180 }}>สัดส่วน</th></tr></thead>
            <tbody>
              {rows.map(r => {
                const amt = netN * Number(r.pct || 0) / 100;
                return (
                  <tr key={r.k}>
                    <td><div style={{ fontWeight: 600 }}>{r.l}</div>{r.note && <div className="muted" style={{ fontSize: 11 }}>{r.note}</div>}</td>
                    <td className="center"><input className="cfg-input mono" style={{ width: 76, textAlign: 'center' }} value={r.pct} onChange={e => setPct(r.k, e.target.value)} /></td>
                    <td className="right mono" style={{ fontWeight: 600 }}>{window.fmt.money(amt)}</td>
                    <td><div className="pc-bar-wrap"><div className="pc-bar" style={{ width: Math.min(100, r.pct) + '%' }} /><span className="pc-bar-pct">{r.pct}%</span></div></td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot><tr className="pc-rep-tot"><td className="right">รวมการจัดสรร</td><td className="center mono">{totPct}%</td><td className="right mono">{window.fmt.money(netN * totPct / 100)}</td><td>{ok ? <span className="pill ok">ครบ 100%</span> : <span className="pill bad">ต่าง {(100 - totPct).toFixed(2)}%</span>}</td></tr></tfoot>
          </table>
        </div>
      </div>
    </div>
  );
}

// ╭─────────────────────────────────────────────────────────────────╮
// │   3. เงินปันผล / เงินเฉลี่ยคืน (Dividend / Patronage Refund)     │
// ╰─────────────────────────────────────────────────────────────────╯
const DIV_MEMBERS = [
  { code: 'M-058241', name: 'นายสมชาย ใจดี รักษ์ออม', share: 485000, interest: 38400 },
  { code: 'M-058243', name: 'นายอนุชา สุขสวัสดิ์', share: 312000, interest: 24800 },
  { code: 'M-058244', name: 'นางวิภา จันทร์เพ็ญ', share: 690000, interest: 12600 },
  { code: 'M-058246', name: 'นางสาวกานต์ ศิริวงศ์', share: 158000, interest: 45200 },
  { code: 'M-058249', name: 'นางสมหญิง รักดี', share: 942000, interest: 8900 },
  { code: 'M-058252', name: 'นางสาวจุฬาลักษณ์ ทองดี', share: 226000, interest: 31500 },
];
function DividendPage({ onToast }) {
  const [divRate, setDivRate] = apvUseState('5.50');
  const [rebRate, setRebRate] = apvUseState('12.00');
  const dr = Number(divRate) || 0, rr = Number(rebRate) || 0;
  const rows = DIV_MEMBERS.map(m => { const div = m.share * dr / 100; const reb = m.interest * rr / 100; return { ...m, div, reb, total: div + reb }; });
  const tot = rows.reduce((t, r) => { t.share += r.share; t.interest += r.interest; t.div += r.div; t.reb += r.reb; t.total += r.total; return t; }, { share: 0, interest: 0, div: 0, reb: 0, total: 0 });
  return (
    <div data-screen-label="หน้าเงินปันผลและเฉลี่ยคืน">
      <div className="page-actions">
        <div>
          <h1 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>เงินปันผล / เงินเฉลี่ยคืน</h1>
          <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>คำนวณเงินปันผลตามทุนเรือนหุ้น และเงินเฉลี่ยคืนตามดอกเบี้ยเงินกู้ที่สมาชิกส่งให้สหกรณ์</div>
        </div>
        <span className="spacer" />
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}><span className="muted" style={{ fontSize: 12 }}>ปันผล</span><input className="cfg-input mono" style={{ width: 64, textAlign: 'right' }} value={divRate} onChange={e => setDivRate(e.target.value.replace(/[^\d.]/g, ''))} /><span className="muted" style={{ fontSize: 12 }}>%</span></div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}><span className="muted" style={{ fontSize: 12 }}>เฉลี่ยคืน</span><input className="cfg-input mono" style={{ width: 64, textAlign: 'right' }} value={rebRate} onChange={e => setRebRate(e.target.value.replace(/[^\d.]/g, ''))} /><span className="muted" style={{ fontSize: 12 }}>%</span></div>
        <button className="btn primary sm" onClick={() => onToast && onToast('ประมวลผลปันผล/เฉลี่ยคืนเรียบร้อย')}><Icon name="check" /> ประมวลผล</button>
      </div>

      <ApvKpis items={[
        { lab: 'ทุนเรือนหุ้นรวม', val: window.fmt.money(tot.share), unit: 'บาท' },
        { lab: 'เงินปันผลรวม', val: window.fmt.money(tot.div), unit: 'บาท', accent: true },
        { lab: 'เงินเฉลี่ยคืนรวม', val: window.fmt.money(tot.reb), unit: 'บาท', accent: true },
        { lab: 'รวมจ่ายสมาชิก', val: window.fmt.money(tot.total), unit: 'บาท' },
      ]} />

      <div className="search-card fbt-card" style={{ marginTop: 12 }}>
        <div className="table-wrap" style={{ border: 0, overflowX: 'auto' }}>
          <table className="tbl" style={{ minWidth: 880 }}>
            <thead><tr><th style={{ width: 110 }}>รหัสสมาชิก</th><th style={{ minWidth: 200 }}>ชื่อ–สกุล</th><th className="right" style={{ width: 130 }}>ทุนเรือนหุ้น</th><th className="right" style={{ width: 120 }}>ปันผล {dr}%</th><th className="right" style={{ width: 130 }}>ดอกเบี้ยจ่าย</th><th className="right" style={{ width: 120 }}>เฉลี่ยคืน {rr}%</th><th className="right" style={{ width: 120 }}>รวมรับ</th></tr></thead>
            <tbody>
              {rows.map(r => (
                <tr key={r.code}>
                  <td className="mono" style={{ fontSize: 11.5 }}>{r.code}</td>
                  <td>{r.name}</td>
                  <td className="right mono">{window.fmt.money(r.share)}</td>
                  <td className="right mono">{window.fmt.money(r.div)}</td>
                  <td className="right mono">{window.fmt.money(r.interest)}</td>
                  <td className="right mono">{window.fmt.money(r.reb)}</td>
                  <td className="right mono" style={{ fontWeight: 700 }}>{window.fmt.money(r.total)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot><tr className="pc-rep-tot"><td colSpan={2} className="right">รวมทั้งสิ้น</td><td className="right mono">{window.fmt.money(tot.share)}</td><td className="right mono">{window.fmt.money(tot.div)}</td><td className="right mono">{window.fmt.money(tot.interest)}</td><td className="right mono">{window.fmt.money(tot.reb)}</td><td className="right mono">{window.fmt.money(tot.total)}</td></tr></tfoot>
          </table>
        </div>
        <div className="lt-list-foot muted"><Icon name="info" size={12} /> แสดงสมาชิกตัวอย่าง {rows.length} ราย — ระบบจริงจะประมวลผลสมาชิกทั้งหมดและออกเอกสารโอนปันผลเข้าบัญชี/หักชำระหนี้</div>
      </div>
    </div>
  );
}

// ╭─────────────────────────────────────────────────────────────────╮
// │   4. เชื่อมโยงระบบย่อย (Subsystem → GL posting)                  │
// ╰─────────────────────────────────────────────────────────────────╯
const SUBSYS_SEED = [
  { sys: 'ระบบเงินฝาก', event: 'รับฝาก / ถอนเงิน', dr: '110111', cr: '210100', enabled: true, pending: 42, last: '2026-06-13' },
  { sys: 'ระบบเงินฝาก', event: 'ดอกเบี้ยจ่ายเงินฝาก', dr: '510200', cr: '210100', enabled: true, pending: 0, last: '2026-06-10' },
  { sys: 'ระบบสินเชื่อ', event: 'จ่ายเงินกู้', dr: '110202', cr: '110111', enabled: true, pending: 8, last: '2026-06-13' },
  { sys: 'ระบบสินเชื่อ', event: 'รับชำระเงินกู้', dr: '110111', cr: '110202', enabled: true, pending: 15, last: '2026-06-13' },
  { sys: 'ระบบหุ้น', event: 'รับค่าหุ้นรายเดือน', dr: '110111', cr: '310100', enabled: true, pending: 31, last: '2026-06-12' },
  { sys: 'ระบบการเงิน', event: 'รับ–จ่ายเงินเคาน์เตอร์', dr: '110101', cr: '420000', enabled: true, pending: 5, last: '2026-06-14' },
  { sys: 'ระบบสวัสดิการ', event: 'จ่ายเงินสงเคราะห์', dr: '530700', cr: '110111', enabled: false, pending: 0, last: '2026-05-30' },
];
// เก็บค่าที่แก้ / เปิด-ปิดใช้งานไว้ในเครื่อง — รีเฟรชแล้วไม่หาย
const SUBSYS_KEY = 'acct_subsys_v1';
const subsysLoad = () => { try { const s = localStorage.getItem(SUBSYS_KEY); if (s) return JSON.parse(s); } catch (e) {} return SUBSYS_SEED.map(r => ({ ...r })); };
const subsysSave = (l) => { try { localStorage.setItem(SUBSYS_KEY, JSON.stringify(l)); } catch (e) {} };
const subsysAcctName = (c) => (c && window.coaAccountName) ? (window.coaAccountName(String(c)) || '') : (c && window.pcAcctName ? (window.pcAcctName(c) || '') : '');
function SubsysAcctCell({ code }) {
  const nm = subsysAcctName(code);
  return <td className="map-acct-v"><span className="mono">{code || '—'}</span>{nm && <span className="map-acct-name">{nm}</span>}</td>;
}
function SubsysEditModal({ row0, validCodes, onClose, onSubmit }) {
  const guard = window.useAcctCloseGuard ? window.useAcctCloseGuard(onClose) : { props: {}, requestClose: onClose, bar: null };
  const [f, setF] = React.useState({ dr: row0.dr || '', cr: row0.cr || '' });
  const [error, setError] = React.useState('');
  const set = (k, v) => { setF(x => ({ ...x, [k]: v })); setError(''); };
  const submit = (e) => {
    e.preventDefault();
    const dr = String(f.dr).trim(), cr = String(f.cr).trim();
    if (!dr) { setError('กรุณาระบุบัญชีเดบิต'); return; }
    if (!cr) { setError('กรุณาระบุบัญชีเครดิต'); return; }
    if (dr === cr) { setError('บัญชีเดบิตและบัญชีเครดิตต้องไม่ใช่บัญชีเดียวกัน'); return; }
    onSubmit({ dr, cr });
  };
  const fld = (k, label) => {
    const nm = subsysAcctName(f[k]);
    return (
      <div className="bud-fld">
        <label className="lt-modal-label">{label}<span className="cfg-required"> *</span></label>
        <input className="cfg-input mono" list="subsys-acct-list" value={f[k]} onChange={e => set(k, e.target.value)} placeholder="เลือกจากผังบัญชี" />
        {nm ? <div className="bud-fld-hint">{nm}</div>
          : (f[k] && validCodes.size && !validCodes.has(String(f[k]).trim())) ? <div className="bud-fld-hint" style={{ color: 'var(--warning, #d48806)' }}>ยังไม่มีในผังบัญชี</div> : null}
      </div>
    );
  };
  return (
    <>
      <div className="modal-backdrop" />
      <div className="modal-card" role="dialog" aria-modal="true" style={{ width: 560 }} {...guard.props}>
        <div className="modal-head">
          <div className="gc-modal-ico"><Icon name="edit" /></div>
          <div style={{ minWidth: 0 }}>
            <h2>แก้ไขจุดเชื่อมโยง</h2>
            <div className="muted" style={{ fontSize: 11 }}>{row0.sys} · {row0.event}</div>
          </div>
          <button className="close-btn" onClick={guard.requestClose} aria-label="ปิด"><Icon name="close" /></button>
        </div>
        <form className="modal-body" onSubmit={submit}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0,1fr))', gap: 12 }}>
            {fld('dr', 'บัญชีเดบิต')}
            {fld('cr', 'บัญชีเครดิต')}
          </div>
          {error && <div className="dep-error" style={{ marginTop: 10 }}><Icon name="info" size={13} /> {error}</div>}
          {guard.bar ? <div style={{ marginTop: 18 }}>{guard.bar}</div> : (
            <div style={{ display: 'flex', gap: 8, marginTop: 18, justifyContent: 'flex-end' }}>
              <button type="button" className="btn" onClick={guard.requestClose}>ยกเลิก</button>
              <button type="submit" className="btn primary"><Icon name="check" /> บันทึก</button>
            </div>
          )}
        </form>
      </div>
    </>
  );
}
function SubsystemLinkPage({ onToast }) {
  const audit = React.useContext(window.AuditContext || React.createContext({ log: () => {} }));
  const [rows, setRowsRaw] = apvUseState(subsysLoad);
  const setRows = (next) => { setRowsRaw(next); subsysSave(next); };
  const [qIn, setQIn] = apvUseState('');
  const [sysIn, setSysIn] = apvUseState('all');
  const [flt, setFlt] = apvUseState({ q: '', sys: 'all' });
  const [edit, setEdit] = apvUseState(null);
  const systems = [...new Set(rows.map(r => r.sys))];
  const postingAccts = React.useMemo(() => (window.coaFlatAccounts ? window.coaFlatAccounts() : []).filter(a => a.kind === 'posting' && a.enabled !== false), []);
  const validCodes = React.useMemo(() => new Set(postingAccts.map(a => String(a.code))), [postingAccts]);
  const totPending = rows.reduce((s, r) => s + (r.enabled ? r.pending : 0), 0);
  const keyOf = (r) => r.sys + ' · ' + r.event;
  const toggle = (r0) => {
    setRows(rows.map(r => r === r0 ? { ...r, enabled: !r.enabled } : r));
    audit.log && audit.log({ action: 'update', module: 'บัญชี — เชื่อมโยงระบบย่อย', target: keyOf(r0), summary: (r0.enabled ? 'ปิด' : 'เปิด') + 'ใช้งานการเชื่อมโยง ' + keyOf(r0),
      changes: [{ field: 'สถานะ', before: r0.enabled ? 'ใช้งาน' : 'ปิดใช้งาน', after: r0.enabled ? 'ปิดใช้งาน' : 'ใช้งาน' }] });
  };
  const saveEdit = (vals) => {
    const r0 = edit;
    const ch = [];
    if (vals.dr !== r0.dr) ch.push({ field: 'บัญชีเดบิต', before: r0.dr, after: vals.dr });
    if (vals.cr !== r0.cr) ch.push({ field: 'บัญชีเครดิต', before: r0.cr, after: vals.cr });
    setRows(rows.map(r => r === r0 ? { ...r, ...vals } : r));
    if (ch.length) audit.log && audit.log({ action: 'update', module: 'บัญชี — เชื่อมโยงระบบย่อย', target: keyOf(r0), summary: 'แก้ไขคู่บัญชีของการเชื่อมโยง ' + keyOf(r0), changes: ch });
    setEdit(null);
    if (window.acctSaved) window.acctSaved('บันทึกการแก้ไข “' + keyOf(r0) + '” เรียบร้อยแล้ว', onToast); else onToast && onToast('บันทึกการแก้ไขเรียบร้อยแล้ว');
  };
  const postAll = () => { setRows(rows.map(r => r.enabled ? { ...r, pending: 0, last: new Date().toISOString().slice(0, 10) } : r)); onToast && onToast(`ส่งรายการเข้าบัญชีแล้ว ${totPending} รายการ`); audit.log && audit.log({ action: 'create', module: 'บัญชี — เชื่อมโยงระบบย่อย', target: 'ส่งรายการเข้าบัญชี', summary: `ประมวลผลส่งรายการเข้าบัญชี ${totPending} รายการ` }); };
  const shown = rows.filter(r => (flt.sys === 'all' || r.sys === flt.sys) && (!flt.q || window.acctCstMatch([r.sys, r.event, r.dr, r.cr, subsysAcctName(r.dr), subsysAcctName(r.cr)], flt.q)));
  return (
    <div data-screen-label="หน้าเชื่อมโยงระบบย่อย">
      <datalist id="subsys-acct-list">
        {postingAccts.map(a => <option key={a.code} value={a.code}>{a.code} — {a.name}</option>)}
      </datalist>
      <div className="page-actions">
        <div>
          <h1 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>เชื่อมโยงระบบย่อย</h1>
          <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>กำหนดการลงบัญชีอัตโนมัติจากระบบงานย่อย (เงินฝาก/สินเชื่อ/หุ้น/การเงิน) เข้าสู่สมุดรายวันบัญชี</div>
        </div>
        <span className="spacer" />
        <button className="btn primary sm" disabled={!totPending} onClick={postAll}><Icon name="upload" /> ประมวลผลส่งเข้าบัญชี{totPending ? ` (${totPending})` : ''}</button>
      </div>

      <div className="as-stat-row" style={{ marginTop: 4 }}>
        {[
          { lab: 'จุดเชื่อมโยง', val: rows.length, unit: 'รายการ' },
          { lab: 'เปิดใช้งาน', val: rows.filter(r => r.enabled).length, unit: 'รายการ', accent: true },
          { lab: 'รอส่งเข้าบัญชี', val: totPending, unit: 'รายการ' },
        ].map((k, i) => (
          <div key={i} className={"as-stat as-stat-card" + (k.accent ? ' is-active' : '')} style={{ flex: 1 }}>
            <span className="as-stat-lab">{k.lab}</span>
            <span className="as-stat-val"><b className="as-stat-num">{k.val}</b><span className="as-stat-unit">{k.unit}</span></span>
          </div>
        ))}
      </div>

      <div className="search-card" style={{ marginTop: 12 }}>
        <div className="toolbar" style={{ marginBottom: 12, flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
          <div className="search" style={{ flex: '0 1 340px', width: 340, minWidth: 0, height: 32, boxSizing: 'border-box' }}>
            <Icon name="search" size={14} />
            <input value={qIn} onChange={(e) => setQIn(e.target.value)} style={{ height: 32, width: '100%', minWidth: 0 }}
                   onKeyDown={(e) => { if (e.key === 'Enter') setFlt({ q: qIn.trim(), sys: sysIn }); }} placeholder="ค้นหาเหตุการณ์, รหัสหรือชื่อบัญชี" />
          </div>
          <select className="filter-select" value={sysIn} onChange={e => setSysIn(e.target.value)} style={{ width: 200, height: 32 }}>
            <option value="all">ทุกระบบย่อย</option>
            {systems.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          <button className="btn primary pa-tb-btn" onClick={() => setFlt({ q: qIn.trim(), sys: sysIn })}>ค้นหา</button>
          <button className="btn pa-tb-btn" onClick={() => { setQIn(''); setSysIn('all'); setFlt({ q: '', sys: 'all' }); }}>รีเซ็ต</button>
        </div>
        <div className="table-wrap"><div className="table-scroll">
          <table className="tbl" style={{ minWidth: 1100 }}>
            <thead><tr>
              <th style={{ width: 130 }}>ระบบย่อย</th>
              <th style={{ minWidth: 170 }}>เหตุการณ์</th>
              <th style={{ width: 190 }}>บัญชีเดบิต</th>
              <th style={{ width: 190 }}>บัญชีเครดิต</th>
              <th className="center" style={{ width: 80 }}>รอส่ง</th>
              <th style={{ width: 110 }}>ส่งล่าสุด</th>
              <th className="center" style={{ width: 110 }}>สถานะ</th>
              <th className="center" style={{ width: 80 }}>ใช้งาน</th>
              <th className="center" style={{ width: 70 }}>ประวัติ</th>
              <th className="center" style={{ width: 90 }}>จัดการ</th>
            </tr></thead>
            <tbody>
              {shown.length === 0 && <tr><td colSpan={10} className="empty-state" style={{ padding: 28 }}>— ไม่พบจุดเชื่อมโยงตามเงื่อนไข —</td></tr>}
              {shown.map((r, i) => (
                <tr key={keyOf(r)} className={r.enabled ? '' : 'dat-off'}>
                  <td style={{ fontWeight: 600 }}>{r.sys}</td>
                  <td>{r.event}</td>
                  <SubsysAcctCell code={r.dr} />
                  <SubsysAcctCell code={r.cr} />
                  <td className="center">{r.enabled && r.pending ? <span className="chip warning">{r.pending}</span> : <span className="muted">—</span>}</td>
                  <td className="mono" style={{ fontSize: 11.5 }}>{window.fmt.date(r.last)}</td>
                  <td className="center"><window.ConstStatusPill on={r.enabled} /></td>
                  <td className="center">
                    <window.ConstSwitch on={r.enabled}
                      onClick={() => window.depConfirmOff(r.enabled, keyOf(r), () => toggle(r),
                        'เหตุการณ์นี้จะไม่ส่งรายการเข้าระบบบัญชี', 'ปิดการใช้งานการเชื่อมโยง',
                        { effectOn: 'เหตุการณ์นี้จะส่งรายการเข้าระบบบัญชีอีกครั้ง' })} />
                  </td>
                  <td className="center">{window.EbRecHistBtn && <window.EbRecHistBtn title="ประวัติการเชื่อมโยง" module="บัญชี — เชื่อมโยงระบบย่อย" code={keyOf(r)} match={[keyOf(r)]} smp="ตั้งค่าการเชื่อมโยงระบบย่อย" />}</td>
                  <td className="center"><window.AcctCstEditBtn onClick={() => setEdit(r)} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div></div>
      </div>
      {edit && <SubsysEditModal row0={edit} validCodes={validCodes} onClose={() => setEdit(null)} onSubmit={saveEdit} />}
    </div>
  );
}

// ╭─────────────────────────────────────────────────────────────────╮
// │   5. นำเข้า / ส่งออกข้อมูล                                       │
// ╰─────────────────────────────────────────────────────────────────╯
if (!document.getElementById('io-page-style')) {
  const st = document.createElement('style');
  st.id = 'io-page-style';
  st.textContent = '.io-grid > .search-card { display: flex; flex-direction: column; }'
    + '.io-grid .io-list { flex: 1 1 auto; display: flex; flex-direction: column; gap: 8px; }'
    + '.io-grid .io-row { align-items: center; flex-wrap: wrap; min-height: 56px; }'
    + '.io-grid .io-name { white-space: normal; }';
  document.head.appendChild(st);
}

const IMPORT_TEMPLATES = [
  { l: 'ผังบัญชี (Chart of Accounts)', fmt: '.xlsx', note: 'รหัสบัญชี · ชื่อ · หมวด · ระดับ' },
  { l: 'ยอดยกมาต้นงวด', fmt: '.xlsx', note: 'รหัสบัญชี · เดบิต · เครดิต' },
  { l: 'รายการบัญชีทั่วไป (Journal)', fmt: '.csv', note: 'วันที่ · เดบิต/เครดิต · คำอธิบาย' },
  { l: 'ทะเบียนสินทรัพย์ถาวร', fmt: '.xlsx', note: 'รหัส · ราคาทุน · ค่าเสื่อม' },
];
const EXPORT_REPORTS = [
  { l: 'งบทดลอง (Trial Balance)' },
  { l: 'สมุดรายวันทั่วไป' },
  { l: 'บัญชีแยกประเภท (Ledger)' },
  { l: 'ผังบัญชี' },
  { l: 'งบแสดงฐานะการเงิน' },
];
const IO_HISTORY = [
  { ts: '2026-06-13 16:20', job: 'ส่งออก งบทดลอง', fmt: 'PDF', by: 'นางจันทร์เพ็ญ มาลี', status: 'ok', rows: 142 },
  { ts: '2026-06-12 10:05', job: 'นำเข้า รายการบัญชีทั่วไป', fmt: 'CSV', by: 'นายเกรียงไกร พูนผล', status: 'ok', rows: 320 },
  { ts: '2026-06-10 09:32', job: 'นำเข้า ยอดยกมาต้นงวด', fmt: 'XLSX', by: 'นางจันทร์เพ็ญ มาลี', status: 'warn', rows: 11 },
  { ts: '2026-06-08 14:48', job: 'ส่งออก บัญชีแยกประเภท', fmt: 'XLSX', by: 'สุนิสา ทองแท้', status: 'ok', rows: 1860 },
];
function DataIOPage({ onToast }) {
  const audit = React.useContext(window.AuditContext || React.createContext({ log: () => {} }));
  // บันทึกประวัติการนำเข้า / ส่งออก — ดูได้จากปุ่ม "ประวัติ" ด้านบน
  const ioLog = (action, target, summary) => { audit.log && audit.log({ action, module: 'บัญชี — นำเข้า / ส่งออกข้อมูล', target, summary }); };
  return (
    <div data-screen-label="หน้านำเข้าส่งออกข้อมูล">
      <div className="page-actions">
        <div>
          <h1 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>นำเข้า / ส่งออกข้อมูล</h1>
          <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>นำเข้าข้อมูลตั้งต้นและรายการบัญชี และส่งออกรายงานทางบัญชีในรูปแบบ Excel / CSV / PDF</div>
        </div>
      </div>

      <div className="as-grid2 io-grid" style={{ marginTop: 8, alignItems: 'stretch' }}>
        <div className="search-card" style={{ padding: 18 }}>
          <div className="section-head"><span className="head-bar" /><h3>นำเข้าข้อมูล</h3></div>
          <div className="io-list">
            {IMPORT_TEMPLATES.map((t, i) => (
              <div key={i} className="io-row">
                <div className="io-ic"><Icon name="upload" size={15} /></div>
                <div style={{ minWidth: 0, flex: 1 }}><div className="io-name">{t.l}</div><div className="muted" style={{ fontSize: 11 }}>{t.note}</div></div>
                <div style={{ display: 'flex', gap: 4, flex: '0 1 auto' }}>
                  <button className="btn text sm" onClick={() => onToast && onToast(`ดาวน์โหลดเทมเพลต ${t.l}`)}><Icon name="download" size={13} /> เทมเพลต {t.fmt}</button>
                  <button className="btn sm" onClick={() => { ioLog('create', t.l, `นำเข้าข้อมูล ${t.l} (${t.fmt})`); onToast && onToast(`เลือกไฟล์เพื่อนำเข้า ${t.l}`); }}>นำเข้า</button>
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="search-card" style={{ padding: 18 }}>
          <div className="section-head"><span className="head-bar" /><h3>ส่งออกข้อมูล</h3></div>
          <div className="io-list">
            {EXPORT_REPORTS.map((r, i) => (
              <div key={i} className="io-row">
                <div className="io-ic"><Icon name="report" size={15} /></div>
                <div style={{ minWidth: 0, flex: 1 }}><div className="io-name">{r.l}</div></div>
                <div style={{ display: 'flex', gap: 4 }}>
                  {['Excel', 'CSV', 'PDF'].map(f => <button key={f} className="btn sm" onClick={() => { ioLog('export', r.l, `ส่งออก ${r.l} เป็น ${f}`); onToast && onToast(`ส่งออก ${r.l} เป็น ${f}`); }}>{f}</button>)}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

    </div>
  );
}

Object.assign(window, { ApprovalPage, ProfitAllocationPage, DividendPage, SubsystemLinkPage, DataIOPage });
