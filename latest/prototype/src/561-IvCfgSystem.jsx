// ════════════════════════════════════════════════════════════════════
//  ระบบงานการเงินการลงทุน › ค่าคงที่
//  • ค่าตั้งระบบลงทุน (ชุดเดียวทั้งระบบ ลบไม่ได้)       → IvCfgSystemPage
//  • เกณฑ์เตือนการลงทุน (หน้าเดียว ทุกช่องว่างได้)       → IvCfgWarningPage
// ════════════════════════════════════════════════════════════════════
(function () {
const { useState } = React;

// เดือนกุมภาพันธ์เลือกวันเริ่มปีได้ไม่เกิน 28 (ไม่ให้เลือก 29 — FP-050105 · DEC-870 ข้อ 8)
const SYS_DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

function IvCfgSystemPage({ onToast }) {
  return (
    <IvxSettingsPage
      screen="หน้าค่าตั้งระบบลงทุน" title="ค่าตั้งระบบลงทุน" noun="ค่าตั้งระบบลงทุน"
      sub="ค่ากลางที่ใช้ทุกหน้าของระบบลงทุน — มีชุดเดียวทั้งระบบ ไม่มีปุ่มลบ"
      storageKey="invest_cfg_system"
      defaults={{ fiscalMonth: '1', fiscalDay: '1', dayBase: '365', calcMethod: 'DAILY', limitBlock: 'WARN', tbillMaxTerm: '', minCash: '' }}
      groups={[
        { title: 'ปีบัญชีของวงเงิน', sub: 'วันเริ่มปีบัญชีที่ใช้นับวงเงินลงทุนประจำปีและเพดานแหล่งเงิน (ค่าเริ่มต้น 1 มกราคม ตามข้อบังคับ ข้อ 22)', fields: [
          { k: 'fiscalMonth', label: 'เดือนเริ่มต้นปีบัญชี', type: 'select', required: true, options: window.IVX_MONTHS.map((m, i) => ({ v: String(i + 1), l: m })) },
          { k: 'fiscalDay', label: 'วันที่เริ่มต้นปีบัญชี', type: 'select', required: true, hint: 'เลือกได้ตามจำนวนวันของเดือนที่เลือก · เดือนกุมภาพันธ์เลือกได้ไม่เกินวันที่ 28',
            options: (d) => Array.from({ length: SYS_DAYS[(Number(d.fiscalMonth) || 1) - 1] }, (_, i) => ({ v: String(i + 1), l: String(i + 1) + ' ของเดือน' })) },
        ] },
        { title: 'การคิดดอกเบี้ย', sub: 'ใช้กับดอกเบี้ยค้างรับ ตารางรับผลตอบแทน และการตัดจำหน่าย', fields: [
          { k: 'dayBase', label: 'ฐานจำนวนวันที่ใช้คิดดอกเบี้ย', type: 'number', min: 1, max: 366, int: true, required: true, suffix: 'วัน/ปี', hint: 'ค่าตั้งต้น 365 วัน' },
          { k: 'calcMethod', label: 'วิธีคิดดอกเบี้ย', type: 'select', required: true, options: [{ v: 'DAILY', l: 'รายวัน' }, { v: 'MONTHLY', l: 'รายเดือน' }] },
        ] },
        { title: 'การตรวจและการเตือน', fields: [
          { k: 'limitBlock', label: 'เมื่อรายการลงทุนเกินวงเงิน', type: 'select', required: true, hint: 'เตือน = ผู้มีอำนาจอนุมัติต่อได้ถ้ามีเหตุผล · ห้าม = ส่งอนุมัติไม่ได้ (บันทึกเป็นร่างได้เสมอ) — หน้าบันทึกลงทุนอ่านค่านี้ไปใช้จริง',
            options: [{ v: 'WARN', l: 'แค่เตือน' }, { v: 'BLOCK', l: 'ห้ามส่งอนุมัติ (บันทึกร่างได้)' }] },
          { k: 'tbillMaxTerm', label: 'อายุสูงสุดของตั๋วเงินคลัง', type: 'number', min: 1, max: 999, int: true, suffix: 'เดือน', hint: 'เว้นว่าง = ไม่จำกัด', empty: '— ไม่จำกัด —' },
          { k: 'minCash', label: 'เงินสดขั้นต่ำที่ต้องมี', type: 'money', min: 0, suffix: 'บาท', hint: 'เว้นว่าง = ไม่แสดงเส้นเตือน · ใช้แสดงเส้นเตือนและสีในหน้า Cash Flow เท่านั้น (ไม่ล็อกการบันทึกลงทุน)', empty: '— ไม่ตั้ง —' },
        ] },
      ]}
      validate={(d) => {
        const m = Number(d.fiscalMonth), dd = Number(d.fiscalDay);
        if (dd > SYS_DAYS[m - 1]) return 'เดือน' + window.IVX_MONTHS[m - 1] + 'เลือกวันเริ่มต้นปีบัญชีได้ไม่เกินวันที่ ' + SYS_DAYS[m - 1];
        return '';
      }}
      side={(cur) => (
        <div className="lt-list-foot muted" style={{ marginTop: 10 }}>
          <Icon name="info" size={12} /> ตัวอย่างที่เห็น: ปีบัญชีเริ่ม {cur.fiscalDay || '—'} {window.IVX_MONTHS[(Number(cur.fiscalMonth) || 1) - 1]} · ดอกเบี้ย 1,000,000 บาท อัตรา 3.65% ต่อปี 30 วัน = {ivxMoney(1000000 * 0.0365 * 30 / (Number(cur.dayBase) || 365))} บาท (ข้อมูลสมมติ)
        </div>
      )}
      foot="เกณฑ์เตือน (ใกล้เต็มวงเงิน กระจุกตัว ใกล้ครบกำหนด) อยู่ที่เมนู “เกณฑ์เตือนการลงทุน” แยกต่างหาก"
    />
  );
}

// ─── เกณฑ์เตือนการลงทุน ──────────────────────────────────────────────
function IvCfgWarningPage({ onToast }) {
  const pct = (k, label, hint) => ({ k, label, hint, type: 'number', min: 0, max: 100, suffix: '%', placeholder: 'ไม่ตั้ง', empty: '— ไม่ตั้ง (ไม่เตือน) —' });
  const days = (k, label, hint) => ({ k, label, hint, type: 'number', min: 0, max: 9999, int: true, suffix: 'วัน', placeholder: 'ไม่ตั้ง', empty: '— ไม่ตั้ง (ไม่เตือน) —' });
  return (
    <IvxSettingsPage
      screen="หน้าเกณฑ์เตือนการลงทุน" title="เกณฑ์เตือนการลงทุน" noun="เกณฑ์เตือนการลงทุน"
      sub="ตัวเลขที่สหกรณ์ตั้งเอง ใช้ร่วมทุกหน้า — ช่องที่เว้นว่างหมายถึงไม่แสดงสถานะ/ไม่เตือน (ไม่มีตัวเลขตั้งต้น)"
      storageKey="invest_cfg_warning"
      defaults={{ limitWatch: '', limitNear: '', concIssuer: '', concRating: '', concFund: '', maturitySoon: '', returnSoon: '' }}
      validate={(d) => (!ivxIsBlank(d.limitWatch) && !ivxIsBlank(d.limitNear) && Number(d.limitNear) <= Number(d.limitWatch))
        ? 'ระดับใกล้เต็มต้องมากกว่าระดับเฝ้าระวัง (เมื่อตั้งทั้งสองช่อง)' : ''}
      banner={<div className="dat-warn" style={{ marginBottom: 10 }}><Icon name="info" size={14} /><span>ยังไม่มีตัวเลขตั้งต้น — ตัวเลขที่เคยเห็นในหน้าอื่น (เช่น 25% 40% 50% 80% 90%) เป็นเพียงตัวอย่าง ไม่ใช่กฎ สหกรณ์ต้องกำหนดเอง</span></div>}
      groups={[
        { title: 'การใช้วงเงินประจำปี', sub: 'ใช้แสดงสถานะบนแถบวงเงิน', fields: [
          pct('limitWatch', 'ระดับเฝ้าระวัง', 'เมื่อใช้วงเงินถึงร้อยละนี้ แสดงสถานะ “เฝ้าระวัง”'),
          pct('limitNear', 'ระดับใกล้เต็ม', 'เมื่อใช้วงเงินถึงร้อยละนี้ แสดงสถานะ “ใกล้เต็ม”'),
        ] },
        { title: 'เพดานการกระจุกตัว', sub: 'สัดส่วนสูงสุดของเงินลงทุนรวม เตือนเมื่อเกิน', fields: [
          pct('concIssuer', 'ต่อผู้ออก (ร้อยละของเงินลงทุนรวม)'),
          pct('concRating', 'ต่อระดับอันดับเครดิต (ร้อยละของเงินลงทุนรวม)'),
          pct('concFund', 'ต่อแหล่งเงิน (ร้อยละของเงินลงทุนรวม)'),
        ] },
        { title: 'การเตือนตามวันที่', fields: [
          days('maturitySoon', 'เตือนใกล้ครบกำหนดก่อนกี่วัน'),
          days('returnSoon', 'เตือนใกล้ถึงงวดรับผลตอบแทนก่อนกี่วัน'),
        ] },
      ]}
      side={(cur) => {
        const use = 85;
        let st = 'ไม่แสดงสถานะ (ยังไม่ตั้งเกณฑ์)', cls = 'neutral';
        const near = ivxIsBlank(cur.limitNear) ? null : Number(cur.limitNear), watch = ivxIsBlank(cur.limitWatch) ? null : Number(cur.limitWatch);
        if (near != null && use >= near) { st = 'ใกล้เต็ม'; cls = 'warn'; } else if (watch != null && use >= watch) { st = 'เฝ้าระวัง'; cls = 'info'; } else if (near != null || watch != null) { st = 'ปกติ'; cls = 'ok'; }
        return (
          <div className="search-card" style={{ padding: 12, marginTop: 10, display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
            <div style={{ fontWeight: 600, fontSize: 13 }}>ตัวอย่างผลที่จะเห็น</div>
            <div style={{ width: 220 }}><IvBar pct={use} /></div>
            <span className="muted" style={{ fontSize: 12 }}>ใช้วงเงินไป {use}% (ข้อมูลสมมติ) →</span>
            {ivxPill(cls, st)}
          </div>
        );
      }}
      foot="ทุกช่องรับค่า 0–100 (ร้อยละ) หรือจำนวนวัน ไม่ติดลบ · ระดับใกล้เต็มต้องมากกว่าระดับเฝ้าระวังเมื่อตั้งทั้งสองช่อง · เกินเพดานการกระจุกตัวเป็นคำเตือน ไม่ห้ามบันทึก · ตัวเลขที่ใช้จริงรอคำตอบจากสหกรณ์"
    />
  );
}

Object.assign(window, { IvCfgSystemPage, IvCfgWarningPage });
})();
