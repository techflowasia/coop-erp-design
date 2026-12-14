// ════════════════════════════════════════════════════════════════════
//  DaySession — สถานะรอบทำการประจำวัน (source of truth)
//  ผูก "เปิดงานประจำวัน" ↔ "ปิดงานประจำวัน" ให้ล้อกันเป็น flow เดียว:
//   fresh ── เปิดงาน ──▶ open ── ปิดงาน ──▶ closed
//   • เปิดได้เมื่ออยู่สถานะ fresh เท่านั้น (วันก่อนหน้าต้องปิดแล้ว)
//   • ปิดได้เมื่อมีรอบที่เปิดค้างอยู่ (opened && !closed)
//   • ยอด "ยกไป" ตอนปิด → กลายเป็นยอด "ยกมา" ของรอบเปิดถัดไป
// ════════════════════════════════════════════════════════════════════
(function () {
  const KEY = 'day_session';
  const DEFAULT_CARRY = 4609870.86;
  // ยอดยกมาครั้งแรก (ยังไม่เคยปิดงาน) = ยอดยกไปที่ใช้งานในหน้า "ตั้งยอดยกไป"
  function firstCarry() { const a = window.cfActiveAmount ? window.cfActiveAmount() : null; return a ? a.amount : DEFAULT_CARRY; }
  // วันทำการ — ใช้วันเดียวกับระบบเงินฝาก (DEP_OPS_TODAY) · ถ้าไม่มี ใช้วันที่ตามเวลาเครื่อง (เวลาไทย)
  function todayISO() { if (window.DEP_OPS_TODAY) return window.DEP_OPS_TODAY; const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
  function nowTime() { const d = new Date(); return `${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}:${String(d.getSeconds()).padStart(2,'0')}`; }
  function thDate(iso) { if (!iso) return '—'; const d = new Date(iso); return `${String(d.getDate()).padStart(2,'0')}/${String(d.getMonth()+1).padStart(2,'0')}/${d.getFullYear()+543}`; }
  // ผู้ใช้ที่เข้าระบบ / สาขา / ชื่อเครื่อง
  const DS_HOST = '192.168.102.22';
  function dsUser() { return window.LC_USER || 'มนตรี ศรีสุข'; }
  function dsBranch() { return (window.FCX_CURRENT_USER && window.FCX_CURRENT_USER.branch) || 'สำนักงานใหญ่'; }
  function load() { try { const s = localStorage.getItem(KEY); if (s) return JSON.parse(s); } catch (e) {} return null; }
  function save(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) {} }

  // สถานะปัจจุบันเทียบกับวันนี้
  //  phase: 'fresh' | 'open' | 'closed' | 'prevUnclosed'
  function status() {
    const t = todayISO();
    let s = load();
    // รอบที่บันทึกไว้เป็นวันหลังวันทำการ (ข้อมูลเก่าตอนยังใช้วันที่เครื่อง) → ไม่นับ
    if (s && s.date && s.date > t) s = null;
    if (!s || !s.opened) {
      return { phase: 'fresh', session: null, carry: firstCarry(), chequeCarry: 0 };
    }
    if (s.date === t) {
      return {
        phase: s.closed ? 'closed' : 'open', session: s,
        carry: s.cashCarry, chequeCarry: s.chequeCarry,
      };
    }
    // รอบจากวันก่อนหน้า
    if (!s.closed) {
      // ยังเปิดค้าง — ต้องปิดรอบเดิมก่อนจึงจะเปิดวันใหม่ได้
      return { phase: 'prevUnclosed', session: s, carry: s.cashCarry, chequeCarry: s.chequeCarry };
    }
    // รอบก่อนปิดแล้ว → ยกยอดไปตั้งต้นวันใหม่
    return { phase: 'fresh', session: null, carry: s.carryForward, chequeCarry: s.chequePending || 0 };
  }

  // ยอดยกมาสำหรับรอบเปิดถัดไป (จากยอดยกไปของรอบที่ปิดล่าสุด)
  function nextCarry() {
    let s = load();
    if (s && s.date && s.date > todayISO()) s = null;
    if (s && s.closed) return { cash: s.carryForward, cheque: s.chequePending || 0 };
    return { cash: firstCarry(), cheque: 0 };
  }

  function open(meta) {
    const st = status();
    if (st.phase !== 'fresh') return { ok: false, reason: st.phase };
    const c = nextCarry();
    const sess = {
      date: todayISO(), openTime: nowTime(), opened: true, closed: false,
      cashCarry: c.cash, chequeCarry: c.cheque,
      by: (meta && meta.by) || dsUser(),
      branch: (meta && meta.branch) || dsBranch(),
      host: (meta && meta.host) || DS_HOST,
    };
    save(sess);
    return { ok: true, session: sess };
  }

  function close(vals) {
    const s = load();
    if (s && s.date && s.date > todayISO()) return { ok: false };
    if (!s || !s.opened || s.closed) return { ok: false };
    const cashIn = vals.cashIn, cashOut = vals.cashOut;
    const carryForward = s.cashCarry + cashIn - cashOut;
    const next = Object.assign({}, s, {
      closed: true, closeTime: nowTime(), closeDate: todayISO(),
      cashIn, cashOut, carryForward,
      chequePending: vals.chequePending || 0,
      closedBy: (vals.closedBy) || dsUser(),
      closeBranch: (vals.branch) || dsBranch(),
      closeHost: (vals.host) || DS_HOST,
    });
    save(next);
    return { ok: true, session: next };
  }

  window.DaySession = { KEY, DEFAULT_CARRY, firstCarry, dsUser, dsBranch, DS_HOST, todayISO, nowTime, thDate, load, status, nextCarry, open, close };
})();
