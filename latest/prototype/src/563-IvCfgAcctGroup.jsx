// ════════════════════════════════════════════════════════════════════
//  ระบบงานการเงินการลงทุน › ค่าคงที่ — กลุ่มรหัสบัญชีสำหรับ Cash Flow และประมาณการ (ลำดับ 35)
//  ฝ่ายบัญชีตั้งกลุ่มเอง เลือกรหัสบัญชีเข้ากลุ่ม + เครื่องหมาย บวก/ลบ ต่อรหัส · ไม่มีรหัสบัญชีตั้งต้น
//  ชนิดกลุ่ม: แหล่งที่มาของเงิน · แหล่งใช้ไป · รายได้ · ค่าใช้จ่าย  (ตารางเดียวใช้ร่วมทั้ง Cash Flow และประมาณการ)
// ════════════════════════════════════════════════════════════════════
(function () {
const { useState } = React;

const GRP_TYPES = [
  { v: 'SOURCE', l: 'แหล่งที่มาของเงิน' }, { v: 'USE', l: 'แหล่งใช้ไปของเงิน' }, { v: 'INCOME', l: 'รายได้' }, { v: 'EXPENSE', l: 'ค่าใช้จ่าย' },
];
const GRP_PILL = { SOURCE: 'ok', USE: 'warn', INCOME: 'info', EXPENSE: 'neutral' };
const gseed = (type, pre, names) => names.map((n, i) => ({ id: pre + '-0' + (i + 1), code: pre + '-0' + (i + 1), name: n, type, sort: i + 1, lines: [], enabled: true, note: 'ชื่อกลุ่มตั้งต้นเป็นข้อเสนอ ฝ่ายบัญชีแก้/ลบ/เพิ่มได้', createdDate: '2026-01-05', createdBy: 'ประภาส ทองสุข' }));
const GRP_SEED = [
  ...gseed('SOURCE', 'SRC', ['รับชำระต้นเงินกู้สมาชิก', 'รับดอกเบี้ยเงินกู้', 'รับค่าหุ้น', 'รับเงินรับฝาก', 'รับผลตอบแทนจากการลงทุน', 'รับเงินจากไถ่ถอน/ขายการลงทุน', 'รับอื่น ๆ']),
  ...gseed('USE', 'USE', ['จ่ายเงินกู้สมาชิก', 'ซื้อ/ลงทุนเพิ่ม (ระบบลงทุน)', 'ถอน/จ่ายคืนเงินรับฝาก', 'จ่ายคืนค่าหุ้น', 'ค่าใช้จ่ายดำเนินงาน', 'จ่ายเงินปันผล/เฉลี่ยคืน', 'จ่ายอื่น ๆ']),
  ...gseed('INCOME', 'INC', ['ดอกเบี้ยเงินให้กู้สมาชิก', 'ดอกเบี้ยเงินให้สหกรณ์อื่นกู้', 'ผลตอบแทนการลงทุน', 'รายได้อื่น']),
];

// ตัวแก้รายการรหัสบัญชีในกลุ่ม
function AgLinesEditor({ value, onChange }) {
  const lines = Array.isArray(value) ? value : [];
  const gl = ivxGlList();
  const upd = (i, patch) => onChange(lines.map((l, j) => j === i ? { ...l, ...patch } : l));
  return (
    <div style={{ border: '1px solid var(--border, #e5e5e5)', borderRadius: 6, padding: 8 }}>
      {lines.length === 0 && <div className="muted" style={{ fontSize: 12, padding: '4px 2px' }}>— ยังไม่มีรหัสบัญชีในกลุ่ม (กลุ่มที่ไม่มีรหัสจะมียอดเป็น 0) —</div>}
      {lines.map((l, i) => (
        <div key={i} style={{ display: 'grid', gridTemplateColumns: '1fr 120px 36px', gap: 8, marginBottom: 6, alignItems: 'center' }}>
          {gl.length
            ? <select className="cfg-input" value={l.gl || ''} onChange={(e) => upd(i, { gl: e.target.value })}>
                <option value="">— เลือกรหัสบัญชี —</option>
                {l.gl && !gl.some(a => a.code === l.gl) && <option value={l.gl}>{l.gl} (ไม่พบในผังบัญชี)</option>}
                {gl.map(a => <option key={a.code} value={a.code}>{a.code} · {a.name}</option>)}
              </select>
            : <input className="cfg-input mono" value={l.gl || ''} placeholder="รหัสบัญชี" onChange={(e) => upd(i, { gl: e.target.value })} />}
          <select className="cfg-input" value={l.sign || '+'} onChange={(e) => upd(i, { sign: e.target.value })} title="เครื่องหมายของยอดรหัสนี้เมื่อรวมเข้ากลุ่ม">
            <option value="+">+ บวก</option><option value="-">− ลบ</option>
          </select>
          <button type="button" className="btn sm" title="เอารหัสนี้ออก" onClick={() => onChange(lines.filter((_, j) => j !== i))}><Icon name="close" size={12} /></button>
        </div>
      ))}
      <button type="button" className="btn dashed sm" onClick={() => onChange([...lines, { gl: '', sign: '+' }])}><Icon name="plus" size={12} /> เพิ่มรหัสบัญชี</button>
    </div>
  );
}

// ใช้ที่ไหนอยู่บ้าง: ชุด Cash Flow / ประมาณการที่บันทึกไว้ ซึ่งอ้างรหัสกลุ่มนี้
// ชุดที่บันทึกไว้แล้วเป็นผลลัพธ์ ไม่ใช่เมนูค่าคงที่ — ไม่ขวางการปิด/ลบกลุ่ม (ชุดเดิมแสดงกลุ่มนั้นเป็น “(ปิดใช้งาน)”) · ขวางเฉพาะเมื่อมีค่าคงที่เมนูอื่นอ้างกลุ่มนี้ (ปัจจุบันยังไม่มี)
const agUsedBy = (r) => [];

function IvCfgAcctGroupPage({ onToast }) {
  return (
    <IvxCrudPage screen="หน้าค่าคงที่กลุ่มรหัสบัญชีสำหรับ Cash Flow และประมาณการ" title="กลุ่มรหัสบัญชีสำหรับ Cash Flow และประมาณการ" noun="กลุ่มรหัสบัญชี" module="กลุ่มรหัสบัญชี Cash Flow/ประมาณการ"
      sub="ฝ่ายบัญชีตั้งกลุ่มเอง แล้วเลือกรหัสบัญชีเข้ากลุ่มพร้อมเครื่องหมายบวก/ลบ — ระบบใช้กลุ่มเหล่านี้รวมยอดจากระบบบัญชีไปทำ Cash Flow และประมาณการรับ–จ่าย"
      storageKey="invest_acct_groups" seed={GRP_SEED} idPrefix="AGP" unit="กลุ่ม" onToast={onToast} sortBy="sort" minWidth={1000} formWidth={660}
      banner={<IvxDraftNote text="ชื่อกลุ่มตั้งต้นเป็นข้อเสนอของทีมวิเคราะห์ รอฝ่ายบัญชียืนยัน — ยังไม่มีรหัสบัญชีตั้งต้น แก้ ลบ หรือเพิ่มกลุ่มได้เอง · หมวดค่าใช้จ่ายตามงบประมาณรายจ่ายดึงจากงานงบประมาณของระบบบัญชี" />}
      codePlaceholder="เช่น SRC-08" namePlaceholder="เช่น รับเงินปันผลจากสหกรณ์อื่น"
      defaults={{ type: 'SOURCE', lines: [] }}
      filters={[{ k: 'type', all: 'ทุกชนิดกลุ่ม', options: GRP_TYPES }]}
      fields={[
        { k: 'type', label: 'ชนิดกลุ่ม', type: 'select', required: true, options: GRP_TYPES, hint: 'ชนิด “รายได้/ค่าใช้จ่าย” ใช้กับประมาณการ · “แหล่งที่มา/แหล่งใช้ไป” ใช้กับ Cash Flow' },
        { k: 'sort', label: 'ลำดับแสดง', type: 'number', min: 1, max: 99999 },
        { k: 'lines', label: 'รหัสบัญชีในกลุ่ม', type: 'custom', render: (f, set) => <AgLinesEditor value={f.lines} onChange={set} /> },
      ]}
      cols={[
        { k: 'type', label: 'ชนิดกลุ่ม', width: 160, render: (r) => ivxPill(GRP_PILL[r.type], (GRP_TYPES.find(x => x.v === r.type) || {}).l) },
        { k: 'lines', label: 'รหัสบัญชีในกลุ่ม', width: 150, cls: 'center', render: (r) => (r.lines || []).length ? (r.lines.length + ' รหัส') : <span className="muted">ยังไม่กำหนด</span> },
        { k: 'sort', label: 'ลำดับ', width: 70, cls: 'center', render: (r) => r.sort || '—' },
      ]}
      validate={(f) => {
        const ls = f.lines || [];
        if (ls.some(l => !String(l.gl || '').trim())) return 'มีแถวรหัสบัญชีที่ยังไม่ได้เลือก';
        const seen = new Set(); for (const l of ls) { if (seen.has(l.gl)) return 'รหัสบัญชี ' + l.gl + ' ซ้ำในกลุ่มเดียวกัน'; seen.add(l.gl); }
        return '';
      }}
      usedBy={agUsedBy}
      effect="กลุ่มนี้จะไม่ถูกรวมยอดในการทำ Cash Flow / ประมาณการครั้งใหม่ ชุดที่บันทึกไว้เดิมไม่เปลี่ยน"
      foot="ชุด Cash Flow/ประมาณการที่บันทึกไว้ไม่ขวางการปิดกลุ่ม (ชุดเดิมแสดงกลุ่มเป็น “(ปิดใช้งาน)”) · ใช้ตารางกลุ่มเดียวกันทั้ง Cash Flow และประมาณการ" />
  );
}

window.IVX_GROUP_TYPES = GRP_TYPES;
window.ivxLoadAcctGroups = () => ivxLoad('invest_acct_groups', GRP_SEED);
Object.assign(window, { IvCfgAcctGroupPage });
})();
