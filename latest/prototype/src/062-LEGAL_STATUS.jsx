// ════════════════════════════════════════════════════════════════════
//  ข้อมูล — เปลี่ยนแปลงสถานะทางกฎหมาย (Legal Status Change)
//  ระบบงานทะเบียนและติดตามหนี้
//  ใช้แหล่งข้อมูลสมาชิก/สัญญา ร่วมกับเมนูอื่น (window.DN_MEMBERS)
// ════════════════════════════════════════════════════════════════════

// ─── รายการสถานะทางกฎหมาย (ค่าคงที่ระบบ) ────────────────────────────
//  code = รหัสอ้างอิงในระบบ · pill = สีป้ายสถานะ
window.LEGAL_STATUS = [{
  code: 'N',
  label: 'ปกติ',
  pill: 'ok'
}, {
  code: 'C',
  label: 'ดำเนินคดี',
  pill: 'warn'
}, {
  code: 'J',
  label: 'พิพากษา',
  pill: 'info'
}, {
  code: 'D',
  label: 'ผ่อนผัน/ขยายงวด',
  pill: 'info'
}, {
  code: 'T',
  label: 'รับภาระค้ำ',
  pill: 'warn'
}, {
  code: 'W',
  label: 'รอสินไหม',
  pill: 'neutral'
}, {
  code: 'P',
  label: 'ชำระตัดแต่ต้น',
  pill: 'info'
}, {
  code: 'I',
  label: 'ประกัน',
  pill: 'neutral'
}, {
  code: 'L',
  label: 'โครงการประกันหนี้',
  pill: 'neutral'
}, {
  code: 'E',
  label: 'ยื่นขอชำระหนี้คดีล้มละลาย',
  pill: 'bad'
}, {
  code: 'A',
  label: 'กู้เพื่อลดยอดอนุมัติ',
  pill: 'neutral'
}];
window.lsStatusByCode = code => window.LEGAL_STATUS.find(s => s.code === code) || window.LEGAL_STATUS[0];

// ─── สถานะทางกฎหมายเดิมของสัญญา — ดึงจากสถานะสัญญา ──────────────────
//  คืน { code, label, legacyCode, pill } เพื่อแสดงใน "ข้อมูลก่อนเปลี่ยนแปลง"
window.lsCurrentLegal = debt => {
  if (!debt) return null;
  const map = {
    'ดำเนินคดี': {
      code: 'C',
      legacyCode: 'C'
    },
    'บอกเลิกสัญญา': {
      code: 'C',
      legacyCode: 'C'
    },
    'ผิดนัดชำระ': {
      code: 'N',
      legacyCode: 'N'
    },
    'ค้างชำระ': {
      code: 'N',
      legacyCode: 'N'
    },
    'ปกติ': {
      code: 'N',
      legacyCode: 'N'
    }
  };
  const m = map[debt.status] || {
    code: 'N',
    legacyCode: 'N'
  };
  const s = window.lsStatusByCode(m.code);
  return {
    code: s.code,
    label: s.label,
    pill: s.pill,
    legacyCode: m.legacyCode
  };
};

// ─── ผู้ค้ำประกัน / รายการที่เกี่ยวข้องกับสัญญา ─────────────────────
//  แปลง debt.guarantors[] → แถวตาราง (รับผิดร่วม = คงเหลือเต็มจำนวน)
window.lsRelatedRows = debt => {
  if (!debt || !debt.guarantors) return [];
  const remaining = Number(debt.principalRemaining) || 0;
  const legal = window.lsCurrentLegal(debt);
  return debt.guarantors.map((g, i) => ({
    no: i + 1,
    memberCode: g.memberCode,
    name: (g.prefix || '') + g.name,
    contractNo: debt.contractNo,
    transferRemaining: remaining,
    legalCode: legal.code,
    legalLabel: legal.label,
    legalPill: legal.pill
  }));
};

// ─── รายชื่อผู้อนุมัติ (Master Data) ────────────────────────────────
window.LS_APPROVERS = ['จีราพร ศรีสวัสดิ์', 'มนตรี ศรีสุข', 'สุพรรณี ธรรมรักษ์', 'อนุรักษ์ พงษ์เจริญ'];
window.LS_USER = window.LOGIN_USER.name;
window.lsToday = () => new Date().toISOString().slice(0, 10);

// ─── เลขที่คำขอ (running) ────────────────────────────────────────────
window.lsNextReqNo = beYear => {
  const key = 'ls_seq_' + beYear;
  const n = (parseInt(localStorage.getItem(key) || '0', 10) || 0) + 1;
  try {
    localStorage.setItem(key, String(n));
  } catch (e) {}
  return `LGS-${beYear}-${String(n).padStart(4, '0')}`;
};

// ─── ประวัติการเปลี่ยนแปลงสถานะทางกฎหมาย (localStorage) ─────────────
const LS_HIST_KEY = 'ls_history_v1';
window.lsLoadHistory = () => {
  try {
    return JSON.parse(localStorage.getItem(LS_HIST_KEY) || '[]');
  } catch (e) {
    return [];
  }
};
window.lsSaveHistory = rows => {
  try {
    localStorage.setItem(LS_HIST_KEY, JSON.stringify(rows));
  } catch (e) {}
};
window.lsHistoryFor = contractNo => window.lsLoadHistory().filter(h => h.contractNo === contractNo);
window.lsPushHistory = rec => {
  const rows = window.lsLoadHistory();
  rows.unshift(rec);
  window.lsSaveHistory(rows);
  return rows;
};