// ════════════════════════════════════════════════════════════════════
//  ระบบงานการเงินการลงทุน › ค่าคงที่ (หน้ารายการ)
//  ค่าตั้งตราสาร · ผู้มีอำนาจอนุมัติ · สูตรตัดจำหน่าย/คำนวณ · ประเภทผู้ออก/คู่สัญญา · กลุ่มประเภทสินทรัพย์ · หมวดราคาตลาด
//  กติกา: รายการที่ถูกผูกใช้อยู่ ปิด/ลบไม่ได้ (แจ้งเหตุผล + รายชื่อรายการที่ผูก) · รายการให้เลือกแสดงเฉพาะที่เปิดใช้งาน
// ════════════════════════════════════════════════════════════════════
(function () {
const { useState } = React;

const Y = 'ข้อมูลตัวอย่าง';
const mk = (id, code, name, extra) => ({ id, code, name, enabled: true, note: '', createdDate: '2026-01-05', createdBy: 'ประภาส ทองสุข', ...extra });
const money = (v) => ivxIsBlank(v) ? <span className="muted">—</span> : ivxMoney(v, 2);

// ═══ 22 ประเภทผู้ออก/คู่สัญญา ═════════════════════════════════════════
const ISSTYPE_SEED = [
  mk('IST-01', 'COOP', 'สหกรณ์', { sort: 1 }), mk('IST-02', 'FEDERATION', 'ชุมนุมสหกรณ์', { sort: 2 }), mk('IST-03', 'BANK', 'ธนาคาร', { sort: 3 }),
  mk('IST-04', 'SECURITIESCO', 'บริษัทเงินทุนหลักทรัพย์/บริษัทจัดการกองทุน', { sort: 4 }), mk('IST-05', 'GOVERNMENT', 'รัฐบาล', { sort: 5 }),
  mk('IST-06', 'SOE', 'รัฐวิสาหกิจ', { sort: 6 }), mk('IST-07', 'PRIVATE', 'เอกชน', { sort: 7 }),
];
function IvCfgIssuerTypePage({ onToast }) {
  return (
    <IvxCrudPage screen="หน้าค่าคงที่ประเภทผู้ออก/คู่สัญญา" title="ค่าคงที่ประเภทผู้ออก/คู่สัญญา" noun="ประเภทผู้ออก" module="ค่าคงที่ประเภทผู้ออก/คู่สัญญา"
      sub="กำหนดประเภทของผู้ออกหลักทรัพย์/คู่สัญญา เพิ่มเอง แก้ไข เปิด-ปิดได้ — ใช้เลือกในเมนูผู้ออกหลักทรัพย์"
      storageKey="invest_issuer_types" seed={ISSTYPE_SEED} idPrefix="IST" unit="ประเภท" onToast={onToast} sortBy="sort" minWidth={760}
      codePlaceholder="เช่น COOP" namePlaceholder="เช่น สหกรณ์"
      fields={[{ k: 'sort', label: 'ลำดับแสดง', type: 'number', min: 1, max: 99999, hint: 'เรียงจากน้อยไปมาก' }]}
      cols={[
        { k: 'sort', label: 'ลำดับ', width: 70, cls: 'center', render: (r) => r.sort || '—' },
        { k: 'cnt', label: 'ผู้ออกที่ใช้ประเภทนี้', width: 150, cls: 'center', render: (r) => { const n = ivxIssuers().filter(i => i.issuerType === r.name).length; return n ? n + ' ราย' : <span className="muted">—</span>; } },
      ]}
      usedBy={(r) => ivxIssuers().filter(i => i.issuerType === r.name).map(i => 'ผู้ออก ' + i.code + ' · ' + i.name)}
      effect="จะไม่แสดงเป็นตัวเลือกในหน้าผู้ออกหลักทรัพย์ ข้อมูลเดิมยังคงอยู่"
      foot="ประเภทที่มีผู้ออกใช้อยู่ ปิดหรือลบไม่ได้ · ค่าตั้งต้นรองรับ สหกรณ์ · ชุมนุมสหกรณ์ · ธนาคาร · บริษัทเงินทุนหลักทรัพย์/บริษัทจัดการกองทุน · รัฐบาล · รัฐวิสาหกิจ · เอกชน" />
  );
}

// ═══ 23 กลุ่มประเภทสินทรัพย์ลงทุน ═════════════════════════════════════
// 5 กลุ่มตั้งต้นตาม TOR ข้อ 1.2 · รหัสตามชุดข้อมูลตั้งต้นของฐานข้อมูล (DEC-870 ข้อ 14): COOP · BANK · SECURITIESCO · GOVSOE · PRIVATE
const ASSETGRP_CODES = ['COOP', 'BANK', 'SECURITIESCO', 'GOVSOE', 'PRIVATE'];
const ASSETGRP_SEED = (window.IV_ASSET_GROUPS || ['สหกรณ์', 'ธนาคาร', 'บริษัทเงินทุนหลักทรัพย์', 'รัฐบาลและรัฐวิสาหกิจ', 'บริษัทเอกชนในตลาดหลักทรัพย์']).map((g, i) => mk('AGR-0' + (i + 1), ASSETGRP_CODES[i] || ('GRP' + (i + 1)), g, { sort: i + 1 }));
function IvCfgAssetGroupPage({ onToast }) {
  return (
    <IvxCrudPage screen="หน้าค่าคงที่กลุ่มประเภทสินทรัพย์ลงทุน" title="ค่าคงที่กลุ่มประเภทสินทรัพย์ลงทุน" noun="กลุ่มสินทรัพย์" module="ค่าคงที่กลุ่มประเภทสินทรัพย์ลงทุน"
      sub="ตั้งกลุ่มของประเภทสินทรัพย์ได้เอง (แทนกลุ่มตายตัว) — ใช้จัดกลุ่มในรายงานและเลือกในหน้าประเภทสินทรัพย์"
      storageKey="invest_asset_groups" seed={ASSETGRP_SEED} idPrefix="AGR" unit="กลุ่ม" onToast={onToast} sortBy="sort" minWidth={760}
      codePlaceholder="เช่น COOP" namePlaceholder="เช่น สหกรณ์"
      fields={[{ k: 'sort', label: 'ลำดับแสดง', type: 'number', min: 1, max: 99999 }]}
      cols={[
        { k: 'sort', label: 'ลำดับ', width: 70, cls: 'center', render: (r) => r.sort || '—' },
        { k: 'cnt', label: 'ประเภทสินทรัพย์ในกลุ่ม', width: 170, cls: 'center', render: (r) => { const n = ivxAssetTypes().filter(t => t.group === r.name).length; return n ? n + ' ประเภท' : <span className="muted">—</span>; } },
      ]}
      usedBy={(r) => ivxAssetTypes().filter(t => t.group === r.name).map(t => 'ประเภทสินทรัพย์ ' + t.code + ' · ' + t.name + (t.enabled ? '' : ' (ปิดใช้งาน)'))}
      effect="จะไม่แสดงเป็นตัวเลือกกลุ่มในหน้าประเภทสินทรัพย์ ข้อมูลเดิมยังคงอยู่"
      foot="กลุ่มที่มีประเภทสินทรัพย์อ้างอยู่ (นับทุกสถานะที่ยังไม่ถูกลบ) ปิดหรือลบไม่ได้" />
  );
}

// ═══ 24 หมวดราคาตลาด ═══════════════════════════════════════════════════
const MKTCAT_SEED = (window.IV_MARKET_CATEGORIES || []).map((c, i) => mk('MKC-0' + (i + 1), c.key.toUpperCase(), c.label, { sort: i + 1, priceNote: c.priceLabel, codes: c.codes }));
function IvCfgMarketCatPage({ onToast }) {
  return (
    <IvxCrudPage screen="หน้าค่าคงที่หมวดราคาตลาด" title="ค่าคงที่หมวดราคาตลาด" noun="หมวดราคาตลาด" module="ค่าคงที่หมวดราคาตลาด"
      sub="หมวดของหลักทรัพย์ที่ต้องบันทึกราคาตลาดประจำวัน — ประเภทสินทรัพย์เป็นฝ่ายเลือกหมวด ประเภทที่ไม่อยู่ในหมวดจะไม่ปรากฏในหน้าราคาตลาด"
      storageKey="invest_market_cats" seed={MKTCAT_SEED} idPrefix="MKC" unit="หมวด" onToast={onToast} sortBy="sort" minWidth={900}
      codePlaceholder="เช่น TBILL" namePlaceholder="เช่น ตั๋วเงินคลัง"
      defaults={{ codes: [] }}
      fields={[
        { k: 'priceNote', label: 'ข้อความบอกวิธีกรอกราคา', type: 'text', placeholder: 'เช่น NAV (บาท/หน่วย)', hint: 'เป็นข้อความแสดงอย่างเดียว ไม่ใช่ช่องเลือก และไม่มีผลต่อสูตรคำนวณ' },
        { k: 'sort', label: 'ลำดับแสดง', type: 'number', min: 1, max: 99999 },
      ]}
      cols={[
        { k: 'sort', label: 'ลำดับ', width: 60, cls: 'center', render: (r) => r.sort || '—' },
        { k: 'priceNote', label: 'ข้อความบอกวิธีกรอกราคา', width: 190, render: (r) => r.priceNote ? <span className="muted">{r.priceNote}</span> : '—' },
        { k: 'codes', label: 'ประเภทสินทรัพย์ในหมวด', width: 200, render: (r) => (r.codes || []).length ? <span className="mono" style={{ fontSize: 11.5 }}>{r.codes.join(' · ')}</span> : <span className="muted">—</span> },
      ]}
      usedBy={(r) => ivxAssetTypes().filter(t => (r.codes || []).includes(t.code)).map(t => 'ประเภทสินทรัพย์ ' + t.code + ' · ' + t.name + (t.enabled ? '' : ' (ปิดใช้งาน)'))}
      effect="หมวดนี้จะไม่แสดงในหน้าราคาตลาดประจำวัน ข้อมูลราคาเดิมยังคงอยู่"
      foot="ประเภทสินทรัพย์เป็นฝ่ายเลือกหมวด (ตั้งที่หน้าประเภทสินทรัพย์) · หมวดที่มีประเภทอ้างอยู่ ปิดหรือลบไม่ได้" />
  );
}

// ═══ 21 สูตรตัดจำหน่ายและสูตรคำนวณ ═════════════════════════════════════
const FORM_TYPES = [{ v: 'AMORTIZATION', l: 'ตัดจำหน่ายส่วนเกิน/ต่ำกว่ามูลค่า' }, { v: 'MARKETPRICE', l: 'ราคาตลาดตั๋วเงินคลัง' }];
const FORM_METHODS = [{ v: 'STRAIGHTLINE', l: 'เส้นตรง' }, { v: 'EFFECTIVEINTEREST', l: 'อัตราผลตอบแทนที่แท้จริง' }, { v: 'OTHER', l: 'อื่น ๆ' }];
// ค่าตั้งต้นตามที่สหกรณ์ยืนยัน: ตัดจำหน่ายด้วยอัตราผลตอบแทนที่แท้จริง (ตามชุดข้อมูลตั้งต้นของระบบ)
const FORMULA_SEED = [
  mk('FRM-01', 'AMORTEIR', 'ตัดจำหน่ายตามอัตราผลตอบแทนที่แท้จริง', { type: 'AMORTIZATION', method: 'EFFECTIVEINTEREST', sort: 1,
    description: 'ยอดตัดจำหน่ายของงวด = ดอกเบี้ยตามหน้าตั๋ว − (มูลค่าตามบัญชีต้นงวด × อัตราผลตอบแทนที่แท้จริง × วัน ÷ ฐานวัน) · ยอดตัดแต่ละงวดไม่เท่ากัน เปลี่ยนตามมูลค่าตามบัญชีต้นงวด' }),
];
// ประเภทสินทรัพย์ (ยังไม่ถูกลบ ทุกสถานะ) ที่เลือกใช้สูตรนี้ — ค่าคงที่เมนูอื่นผูกใช้ (DEC-487)
const formulaRefs = (r) => ivxAssetTypes().filter(t => !t.deleted && t.formulaCode === r.code);
function IvCfgFormulaPage({ onToast }) {
  const tl = (v) => (FORM_TYPES.find(x => x.v === v) || {}).l || '—';
  return (
    <IvxCrudPage screen="หน้าค่าคงที่สูตรตัดจำหน่ายและสูตรคำนวณ" title="ค่าคงที่สูตรตัดจำหน่ายและสูตรคำนวณ" noun="สูตร" module="ค่าคงที่สูตรตัดจำหน่ายและสูตรคำนวณ"
      sub="เก็บชื่อสูตรและคำอธิบายที่ฝ่ายบัญชีกำหนด สำหรับส่วนเกิน/ต่ำกว่ามูลค่าของพันธบัตร หุ้นกู้ และราคาตลาดของตั๋วเงินคลัง"
      storageKey="invest_formulas" seed={FORMULA_SEED} idPrefix="FRM" unit="สูตร" onToast={onToast} minWidth={980} formWidth={640}
      banner={<IvxDraftNote text="ส่วนต่างราคาซื้อกับมูลค่าหน้าตั๋วตัดจำหน่ายตามอัตราผลตอบแทนที่แท้จริงตลอดอายุของรายการ — หน้านี้เก็บเฉพาะชื่อสูตร ชนิด วิธี และคำอธิบาย ไม่ล็อกสูตรไว้ในหน้านี้ · ข้อมูลในรายการเป็นตัวอย่าง" />}
      codePlaceholder="เช่น AMT-01" namePlaceholder="ชื่อสูตร"
      filters={[{ k: 'type', all: 'ทุกชนิด', options: FORM_TYPES }]}
      fields={[
        { k: 'type', label: 'ชนิดสูตร', type: 'select', required: true, options: FORM_TYPES,
          lockMsg: (rec) => { const n = formulaRefs(rec).length; return n ? 'แก้ชนิดสูตรไม่ได้ เพราะมีประเภทสินทรัพย์ใช้สูตรนี้อยู่ ' + n + ' รายการ' : ''; } },
        { k: 'method', label: 'วิธี', type: 'select', blankLabel: '— ไม่ระบุ —', options: FORM_METHODS, hint: 'ต้องเลือกเมื่อชนิดสูตรเป็น “ตัดจำหน่ายส่วนเกิน/ต่ำกว่ามูลค่า”' },
        { k: 'description', label: 'คำอธิบาย', type: 'textarea', placeholder: 'อธิบายวิธีคำนวณตามที่ฝ่ายบัญชีกำหนด' },
      ]}
      cols={[
        { k: 'type', label: 'ชนิด', width: 210, render: (r) => tl(r.type) },
        { k: 'method', label: 'วิธี', width: 170, render: (r) => (FORM_METHODS.find(x => x.v === r.method) || {}).l || '—' },
        { k: 'description', label: 'คำอธิบาย', render: (r) => <span className="muted" style={{ fontSize: 12 }}>{r.description || '—'}</span> },
      ]}
      validate={(f) => (f.type === 'AMORTIZATION' && !f.method) ? 'กรุณาเลือกวิธีตัดจำหน่าย (ต้องระบุเมื่อชนิดสูตรเป็นตัดจำหน่าย)' : ''}
      usedBy={(r) => formulaRefs(r).map(t => 'ประเภทสินทรัพย์ ' + t.code + ' · ' + t.name)}
      effect="จะไม่แสดงเป็นตัวเลือกสูตรในหน้าอื่น ข้อมูลเดิมยังคงอยู่"
      foot="สูตรที่ประเภทสินทรัพย์เลือกใช้อยู่ ปิดหรือลบไม่ได้" />
  );
}

// ═══ 20 ผู้มีอำนาจอนุมัติ ══════════════════════════════════════════════
const AUTH_TYPES = [{ v: 'BOARD', l: 'คณะกรรมการดำเนินการ' }, { v: 'DELEGATE', l: 'ผู้รับมอบอำนาจ' }];
// ไม่มีแถวตั้งต้น — ถ้าไม่มีแถวที่ตรงกับรายการ ให้ถือเป็นคณะกรรมการดำเนินการอนุมัติ (รอบ 6 · FND-4874)
const AUTH_SEED = [];
// บทบาทผู้รับมอบ เลือกจากทะเบียนบทบาทกลางของระบบผู้ดูแลระบบ (เฉพาะที่เปิดใช้งานและยังไม่ถูกลบ)
const authRoles = () => (window.ADM_ROLES || []).filter(r => r.active !== false && !r.deleted);
// บทบาทที่ถูกลบแล้ว แสดง "(ถูกลบ)" · ที่ปิดใช้งานแสดง "(ปิดใช้งาน)" · ไม่พบในทะเบียนแสดงรหัสเดิม
const authRoleName = (id) => { const r = (window.ADM_ROLES || []).find(x => x.id === id); return r ? r.name + (r.deleted ? ' (ถูกลบ)' : r.active === false ? ' (ปิดใช้งาน)' : '') : id + ' (ถูกลบ)'; };
// ช่วงวงเงินของประเภทเดียวกันห้ามซ้อนทับ — ขอบเท่ากันนับว่าซ้อน (ขอบรวม) · นับเฉพาะแถวที่เปิดใช้งาน ยังไม่ถูกลบ และเป็นผู้อนุมัติแบบเดียวกัน
// แถวที่ระบุประเภทสินทรัพย์ชนะแถว "ทุกประเภท" จึงไม่นับว่าซ้อนกัน (เทียบเฉพาะแถวที่ประเภทเดียวกัน)
const authOverlap = (f, list, isEdit) => {
  const lo = (v) => ivxIsBlank(v) ? 0 : Number(v), hi = (v) => ivxIsBlank(v) ? Infinity : Number(v);
  return list.find(r => !r.deleted && r.enabled !== false && (!isEdit || r.id !== f.id) && r.authType === f.authType && (r.assetType || '') === (f.assetType || '')
    && lo(f.from) <= hi(r.to) && lo(r.from) <= hi(f.to));
};
const authDesc = (r) => (r.code || 'แถว') + (r.note ? ' (' + r.note + ')' : '');
function IvCfgAuthorityPage({ onToast }) {
  const typeName = (c) => { if (!c) return 'ทุกประเภท'; const t = ivxAssetTypes().find(x => x.code === c); return t ? t.code + ' · ' + t.name : c; };
  return (
    <IvxCrudPage screen="หน้าค่าคงที่ผู้มีอำนาจอนุมัติ" title="ค่าคงที่ผู้มีอำนาจอนุมัติ" noun="ผู้มีอำนาจอนุมัติ" module="ค่าคงที่ผู้มีอำนาจอนุมัติ"
      sub="กำหนดว่าใครอนุมัติรายการลงทุน/ขาย ตามประเภทสินทรัพย์และช่วงวงเงิน — ค่าเริ่มต้นคือคณะกรรมการดำเนินการ"
      storageKey="invest_authority" seed={AUTH_SEED} idPrefix="AUT" unit="แถว" onToast={onToast} sortBy="sort" minWidth={1000} formWidth={640} needReason
      banner={<div className="dat-warn" style={{ marginBottom: 10 }}><Icon name="info" size={14} /><span>การมอบอำนาจให้ใคร และวงเงินเท่าไร รอคำตอบจากสหกรณ์ — หน้านี้ออกแบบเฉพาะโครงหน้า ยังไม่มีตัวเลขตั้งต้น</span></div>}
      hideName codeLabel="รหัส" nameLabel="หมายเหตุ" codePlaceholder="เช่น AUTH-02"
      defaults={{ assetType: '', from: '', to: '', authType: 'BOARD', role: '' }}
      filters={[{ k: 'authType', all: 'ทุกผู้อนุมัติ', options: AUTH_TYPES }]}
      fields={[
        { k: 'assetType', label: 'ประเภทสินทรัพย์', type: 'select', blankLabel: 'ทุกประเภท', options: (f) => ivxOpts(ivxAssetTypes(), 'code', t => t.code + ' · ' + t.name, f.assetType), hint: 'เลือกได้เฉพาะประเภทที่เปิดใช้งาน' },
        { k: 'authType', label: 'ผู้อนุมัติ', type: 'select', required: true, options: AUTH_TYPES },
        { k: 'from', label: 'วงเงินต่อรายการ ตั้งแต่', type: 'money', min: 0, suffix: 'บาท', hint: 'เว้นว่าง = ไม่กำหนดขั้นต่ำ' },
        { k: 'to', label: 'ถึง', type: 'money', min: 0, suffix: 'บาท', hint: 'เว้นว่าง = ไม่กำหนดขั้นสูง' },
        { k: 'role', label: 'บทบาทผู้รับมอบ', type: 'select', required: true, show: (f) => f.authType === 'DELEGATE', blankLabel: '— เลือกบทบาท —',
          options: (f) => { const o = authRoles().map(r => ({ v: r.id, l: r.name })); if (f.role && !o.some(x => x.v === f.role)) o.push({ v: f.role, l: authRoleName(f.role) }); return o; },
          hint: 'เลือกจากบทบาทของระบบผู้ดูแลระบบ · ต้องระบุเมื่อเป็นผู้รับมอบอำนาจ' },
        { k: 'sort', label: 'ลำดับแสดง', type: 'number', min: 1, max: 99999 },
      ]}
      cols={[
        { k: 'assetType', label: 'ประเภทสินทรัพย์', width: 190, render: (r) => typeName(r.assetType) },
        { k: 'from', label: 'วงเงินตั้งแต่ (บาท)', width: 140, cls: 'right mono', render: (r) => money(r.from) },
        { k: 'to', label: 'ถึง (บาท)', width: 140, cls: 'right mono', render: (r) => money(r.to) },
        { k: 'authType', label: 'ผู้อนุมัติ', width: 190, render: (r) => <span className={"chip " + (r.authType === 'BOARD' ? 'primary' : 'info')}><span className="dot-c" />{(AUTH_TYPES.find(x => x.v === r.authType) || {}).l}{r.authType === 'DELEGATE' && r.role ? ' (' + authRoleName(r.role) + ')' : ''}</span> },
      ]}
      validate={(f, list, isEdit) => {
        if (!ivxIsBlank(f.from) && !ivxIsBlank(f.to) && Number(f.to) < Number(f.from)) return 'วงเงินถึง ต้องไม่น้อยกว่าวงเงินตั้งแต่';
        if (f.authType === 'DELEGATE' && !String(f.role || '').trim()) return 'กรุณาเลือกบทบาทผู้รับมอบ';
        const hit = authOverlap(f, list || [], isEdit);
        if (hit) return 'ช่วงวงเงินซ้อนทับกับแถว “' + authDesc(hit) + '” ของประเภทสินทรัพย์เดียวกัน (' + (ivxIsBlank(hit.from) ? 'ไม่กำหนดขั้นต่ำ' : ivxMoney(hit.from, 2)) + ' ถึง ' + (ivxIsBlank(hit.to) ? 'ไม่กำหนดขั้นสูง' : ivxMoney(hit.to, 2)) + ' บาท) กรุณาแก้ช่วงวงเงิน';
        return '';
      }}
      canEnable={(rec, list) => {
        const hit = authOverlap(rec, list || [], true);
        return hit ? 'เปิดใช้งานไม่ได้ เพราะช่วงวงเงินซ้อนทับกับแถว “' + authDesc(hit) + '” ที่เปิดใช้งานอยู่ (ประเภทสินทรัพย์และผู้อนุมัติเดียวกัน)' : '';
      }}
      effect="จะไม่ถูกนำมาใช้หาผู้อนุมัติรายการใหม่ รายการที่อนุมัติไปแล้วไม่เปลี่ยน"
      foot="ผู้บันทึกรายการต้องไม่ใช่ผู้อนุมัติรายการเดียวกัน (ตรวจที่หน้าอนุมัติ) · ถ้ามีแถวที่ระบุประเภทสินทรัพย์ตรงกับรายการ ใช้แถวนั้นก่อนแถว “ทุกประเภท” · ถ้าไม่มีแถวที่ตรงกับรายการ ให้ถือเป็นคณะกรรมการดำเนินการ · ช่วงวงเงินที่ขอบเท่ากันนับว่าซ้อนกัน · เปิด ปิด ลบ และแก้ไข ต้องระบุเหตุผลและเก็บประวัติ" />
  );
}

// ═══ 14 ค่าตั้งตราสาร (ตราสาร + รหัสบัญชี) ═════════════════════════════
const ACCT_PURPOSES = [
  { v: 'COST', l: 'ต้นทุนเงินลงทุน' }, { v: 'INTERESTRECEIVABLE', l: 'ดอกเบี้ยค้างรับ' }, { v: 'INTERESTINCOME', l: 'ดอกเบี้ยรับ' },
  { v: 'DIVIDENDINCOME', l: 'เงินปันผลรับ' }, { v: 'GAINLOSS', l: 'กำไร/ขาดทุนจากการขาย' }, { v: 'PREMIUMDISCOUNT', l: 'ส่วนเกิน/ส่วนต่ำกว่ามูลค่า' },
  { v: 'UNREALIZED', l: 'กำไร/ขาดทุนที่ยังไม่เกิดขึ้น' }, { v: 'FEE', l: 'ค่าธรรมเนียม' }, { v: 'TAX', l: 'ภาษี' },
];
const INSTR_SEED = [
  mk('INS-01', 'INS-001', 'พันธบัตรรัฐบาล ตัวอย่าง ก', { short: 'พธบ.ตย.ก', assetType: 'GOVBOND', issuer: 'MOF', rate: 2.5, unitValue: 1000, unitDate: '2026-03-02' }),
  mk('INS-02', 'INS-002', 'กองทุนรวมตราสารหนี้ ตัวอย่าง ข', { short: 'กองทุน ตย.ข', assetType: 'MUTUALFUND', issuer: '', rate: '', unitValue: 10.4521, unitDate: '2026-05-30' }),
];
// ไม่มีแถวตั้งต้น — แถวรหัสบัญชีสร้างเมื่อฝ่ายบัญชีกำหนดรหัสบัญชีแล้วเท่านั้น (รอบ 6 · FND-4875)
const ACCT_SEED = [];
const acctAuto = (f) => {
  const pu = (ACCT_PURPOSES.find(x => x.v === f.purpose) || {}).l || f.purpose;
  const t = ivxAssetTypes().find(x => x.code === f.assetType);
  return { code: [f.assetType, f.instrument || 'ALL', f.purpose].join('|'), name: (t ? t.name : f.assetType) + ' · ' + (f.instrument || 'ทุกตราสาร') + ' · ' + pu };
};
// แถวรหัสบัญชีของตราสารที่อ้างตราสารนี้ (ยังไม่ถูกลบ ทุกสถานะ) — ค่าคงที่เมนูอื่นผูกใช้ (DEC-487) · ใช้ล็อกประเภทสินทรัพย์ของตราสาร (ต้นแบบนับเฉพาะรหัสบัญชีของตราสาร เพราะรายการลงทุนในต้นแบบไม่อ้างรหัสตราสาร)
const instrRefs = (r) => ivxLoad('invest_acct_codes', ACCT_SEED).filter(a => !a.deleted && a.instrument === r.code);
function IvCfgInstrumentPage({ onToast }) {
  const [tab, setTab] = useState('instr');
  const instrList = () => ivxLoad('invest_instruments', INSTR_SEED);
  return (
    <div data-screen-label="หน้าค่าตั้งตราสาร">
      <IvxHeader title="ค่าตั้งตราสาร" sub="ตั้งชื่อตราสาร ดอกเบี้ยรับ มูลค่าหน่วยลงทุน ณ วันลงทุน และรหัสบัญชีของตราสารแต่ละชนิด" />
      <IvxDraftNote text="ฝ่ายบัญชียังไม่ได้ให้รายละเอียดรหัสบัญชี — ยังไม่มีรหัสบัญชีตั้งต้น ช่องและชื่อในหน้านี้อาจปรับตามที่ฝ่ายบัญชียืนยัน · ข้อมูลในรายการเป็นตัวอย่าง" />
      <IvxTabs value={tab} onChange={setTab} tabs={[{ k: 'instr', l: 'ตราสาร' }, { k: 'acct', l: 'รหัสบัญชีของตราสาร' }]} />
      {tab === 'instr' && (
        <IvxCrudPage hideHeader screen="แท็บตราสาร" title="ตราสาร" noun="ตราสาร" module="ค่าตั้งตราสาร"
          storageKey="invest_instruments" seed={INSTR_SEED} idPrefix="INS" unit="ตราสาร" onToast={onToast} minWidth={1100} formWidth={640}
          codeLabel="รหัสตราสาร" nameLabel="ชื่อตราสาร" codePlaceholder="เช่น INS-003"
          fields={[
            { k: 'short', label: 'ชื่อย่อ', type: 'text' },
            { k: 'assetType', label: 'ประเภทสินทรัพย์', type: 'select', required: true, blankLabel: '— เลือกประเภท —', options: (f) => ivxOpts(ivxAssetTypes(), 'code', t => t.code + ' · ' + t.name, f.assetType),
              lockMsg: (rec) => { const n = instrRefs(rec).length; return n ? 'แก้ประเภทสินทรัพย์ไม่ได้ เพราะมีรายการอ้างตราสารนี้อยู่ ' + n + ' รายการ' : ''; } },
            { k: 'issuer', label: 'ผู้ออก', type: 'select', blankLabel: '— ไม่ระบุ —', options: (f) => ivxOpts(ivxIssuers(), 'code', i => i.code + ' · ' + i.name, f.issuer) },
            { k: 'rate', label: 'ดอกเบี้ยรับ (ร้อยละต่อปี)', type: 'number', min: 0, max: 100, suffix: '%', hint: 'เว้นว่างได้' },
            { k: 'unitValue', label: 'มูลค่าหน่วยลงทุน ณ วันลงทุน', type: 'number', min: 0.000001, suffix: 'บาท/หน่วย', hint: 'ต้องมากกว่า 0 · เว้นว่างได้' },
            { k: 'unitDate', label: 'วันที่ของมูลค่าหน่วย', type: 'date', required: true, show: (f) => !ivxIsBlank(f.unitValue), hint: 'ต้องระบุเมื่อกรอกมูลค่าหน่วย (มูลค่ากับวันที่ต้องมาคู่กัน)' },
          ]}
          cols={[
            { k: 'assetType', label: 'ประเภทสินทรัพย์', width: 120, cls: 'mono' },
            { k: 'issuer', label: 'ผู้ออก', width: 90, cls: 'mono', render: (r) => r.issuer || <span className="muted">—</span> },
            { k: 'rate', label: 'ดอกเบี้ยรับ', width: 100, cls: 'right mono', render: (r) => ivxIsBlank(r.rate) ? <span className="muted">—</span> : Number(r.rate).toFixed(2) + '%' },
            { k: 'unitValue', label: 'มูลค่าหน่วย ณ วันลงทุน', width: 160, cls: 'right mono', render: (r) => ivxIsBlank(r.unitValue) ? <span className="muted">—</span> : ivxMoney(r.unitValue, 4) },
          ]}
          validate={(f) => (!ivxIsBlank(f.unitValue) && Number(f.unitValue) <= 0) ? 'มูลค่าหน่วยลงทุนต้องมากกว่า 0' : (ivxIsBlank(f.unitValue) && !ivxIsBlank(f.unitDate)) ? 'ถ้าไม่กรอกมูลค่าหน่วยลงทุน ต้องเว้นวันที่ของมูลค่าหน่วยด้วย' : ''}
          usedBy={(r) => instrRefs(r).map(a => 'รหัสบัญชีของตราสาร ' + a.name)}
          effect="จะไม่แสดงเป็นตัวเลือกตราสารตอนบันทึกรายการลงทุน ข้อมูลเดิมยังคงอยู่"
          foot="ตราสารที่มีรหัสบัญชีผูกอยู่ ปิดหรือลบไม่ได้" />
      )}
      {tab === 'acct' && (
        <IvxCrudPage hideHeader screen="แท็บรหัสบัญชีของตราสาร" title="รหัสบัญชีของตราสาร" noun="รหัสบัญชีของตราสาร" module="ค่าตั้งตราสาร"
          storageKey="invest_acct_codes" seed={ACCT_SEED} idPrefix="ACC" unit="รายการ" onToast={onToast} minWidth={1050} formWidth={640}
          autoKey={acctAuto} codeLabel="ตัวระบุแถว" nameLabel="ประเภท · ตราสาร · วัตถุประสงค์" noUpper
          filters={[{ k: 'purpose', all: 'ทุกวัตถุประสงค์', options: ACCT_PURPOSES }]}
          defaults={{ purpose: 'COST', assetType: '', instrument: '', gl: '' }}
          fields={[
            { k: 'assetType', label: 'ประเภทสินทรัพย์', type: 'select', required: true, blankLabel: '— เลือกประเภท —', options: (f) => ivxOpts(ivxAssetTypes(), 'code', t => t.code + ' · ' + t.name, f.assetType) },
            { k: 'instrument', label: 'ตราสาร (เฉพาะเจาะจง)', type: 'select', blankLabel: 'ทุกตราสารของประเภทนี้', options: (f) => ivxOpts(ivxLoad('invest_instruments', INSTR_SEED), 'code', i => i.code + ' · ' + i.name, f.instrument) },
            { k: 'purpose', label: 'ใช้บันทึกบัญชีเรื่อง', type: 'select', required: true, options: ACCT_PURPOSES },
            { k: 'gl', label: 'รหัสบัญชี (ผังบัญชี)', type: 'custom', required: true, render: (f, set) => {
              // เลือกจากผังบัญชีเท่านั้น พิมพ์เองไม่ได้ (DEC-870 ข้อ 11) · ผังว่าง = รายการเลือกว่าง แจ้ง "ยังไม่มีผังบัญชี"
              const gl = ivxGlList();
              if (!gl.length) return (
                <>
                  <select className="cfg-input" value="" disabled><option value="">— ยังไม่มีผังบัญชี —</option></select>
                  <div className="muted" style={{ fontSize: 11, marginTop: 3 }}>ยังไม่มีผังบัญชี — เพิ่มบัญชีที่ระบบบัญชีก่อน แล้วจึงเลือกรหัสบัญชีได้</div>
                </>
              );
              return (
                <select className="cfg-input" value={f.gl || ''} onChange={(e) => set(e.target.value)}>
                  <option value="">— เลือกรหัสบัญชี —</option>
                  {gl.map(a => <option key={a.code} value={a.code}>{a.code} · {a.name}</option>)}
                </select>
              );
            }, hint: 'บัญชีบันทึกรายการและเปิดใช้งานเท่านั้น' },
          ]}
          cols={[
            { k: 'assetType', label: 'ประเภทสินทรัพย์', width: 110, cls: 'mono' },
            { k: 'instrument', label: 'ตราสาร', width: 100, cls: 'mono', render: (r) => r.instrument || <span className="muted">ทุกตราสาร</span> },
            { k: 'purpose', label: 'ใช้บันทึกเรื่อง', width: 190, render: (r) => (ACCT_PURPOSES.find(x => x.v === r.purpose) || {}).l },
            { k: 'gl', label: 'รหัสบัญชี', width: 200, render: (r) => r.gl ? <><span className="mono">{r.gl}</span>{ivxGlName(r.gl) && <div className="muted" style={{ fontSize: 11 }}>{ivxGlName(r.gl)}</div>}</> : <span className="muted">ยังไม่กำหนด</span> },
          ]}
          effect="จะไม่ถูกใช้ตอนผ่านรายการไประบบบัญชี รายการที่ผ่านไปแล้วไม่เปลี่ยน"
          foot="รหัสบัญชีของตราสารที่ยังไม่กำหนด = ผ่านรายการไประบบบัญชีไม่ได้ (แจ้งเตือนที่หน้าส่งบัญชี)" />
      )}
    </div>
  );
}

// ตัวช่วยให้หน้าค่าคงที่ที่อยู่ไฟล์อื่น (ผู้ออก · ประเภทสินทรัพย์ · วงเงิน) อ่านค่าคงที่ของไฟล์นี้ — ลำดับโหลด 462 มาหลัง 204–206 แต่เรียกตอนแสดงผล จึงใช้ได้
const ivxIssuerTypes = () => ivxLoad('invest_issuer_types', ISSTYPE_SEED).filter(r => !r.deleted);
const ivxInstruments = () => ivxLoad('invest_instruments', INSTR_SEED).filter(r => !r.deleted);
const ivxAcctCodes = () => ivxLoad('invest_acct_codes', ACCT_SEED).filter(r => !r.deleted);
const ivxFormulas = () => ivxLoad('invest_formulas', FORMULA_SEED).filter(r => !r.deleted);
const ivxAuthorityRows = () => ivxLoad('invest_authority', AUTH_SEED).filter(r => !r.deleted);
const ivxAssetGroupRows = () => ivxLoad('invest_asset_groups', ASSETGRP_SEED).filter(r => !r.deleted);
Object.assign(window, { ivxIssuerTypes, ivxInstruments, ivxAcctCodes, ivxFormulas, ivxAuthorityRows, ivxAssetGroupRows, IvCfgIssuerTypePage, IvCfgAssetGroupPage, IvCfgMarketCatPage, IvCfgFormulaPage, IvCfgAuthorityPage, IvCfgInstrumentPage });
})();
