// ════════════════════════════════════════════════════════════════════
//  Overlay: เส้นทาง (route) ของหน้าจอใหม่ในเมนู "ประมวลผลและจัดเก็บ"
//  ซิงก์มาจากโปรเจ็ค สอ.กสท ระบบประมวลผล — App หลัก (src/431) ยังไม่รู้จัก
//  หน้าจอชุดนี้ จึงดักที่ <main className="main"> แล้วเรนเดอร์ให้แทน
//  (เทคนิคเดียวกับ src/430-SCOPE.js)
// ════════════════════════════════════════════════════════════════════
(function () {
  if (typeof React === 'undefined') return;

  var PAGES = {
    'member-payout': 'MemberPayoutPage',
    'monthly-collect': 'MonthlyCollectPage',
    'monthly-cutoff': 'MonthlyCutoffPage',
    'collect-disk': 'CollectDiskPage',
    'collect-other': 'CollectOtherPage',
    'collect-cutoff-disk': 'CollectCutoffDiskPage',
    'receipt-return': 'ReceiptReturnPage',
    'const-keep': 'ConstKeepPage',
    'const-keepitem': 'ConstKeepItemPage',
    'const-unit': 'PcUnitConstPage',
    'const-zone': 'PcZoneConstPage',
    'inst-change-req': 'PcxInstallmentChangeRequestPage',
    'collateral-change': 'PcxCollateralChangePage',
    'const-prefix': 'ConstPrefixPage',
    'const-member-affil': 'ConstMemberAffilPage',
    'const-position': 'ConstPositionPage',
    'const-apply-type': 'ConstApplyTypePage',
    'const-relation': 'ConstRelationPage',
    'const-resign-reason': 'ConstResignReasonPage',
    'const-member-type': 'ConstMemberTypePage',
    'const-shritem': 'ConstShrItemPage',
    'const-member-status': 'ConstMemberStatusPage',
    'const-status-note': 'ConstStatusNotePage',
    'system-status': 'SystemStatusConfigPage',
    'approval-level': 'ApprovalLevelConfigPage',
    'dividend-estimate': 'DividendEstimatePage',
    'dividend-process': 'DividendProcessRunPage',
    'dividend-key-setup': 'DividendKeySetupPage',
    'cancel-monthly-receipt': 'CancelMonthlyReceiptPage',
    'cancel-share-withdraw': 'CancelShareWithdrawPage',
    'cancel-loan-contract': 'CancelLoanContractPage',
    'cancel-receipt-return': 'CancelReceiptReturnPage',
    'cancel-loan-payout': 'CancelLoanPayoutPage',
    'day-close-run': 'DayCloseRunPage',
    'month-close-run': 'MonthCloseRunPage',
    'year-close-run': 'YearCloseRunPage',
    'balance-confirm': 'BalanceConfirmPage',
    'debt-term': 'DebtTermPage',
    'rate-adjust': 'RateAdjustPage',
    'gift-share': 'GiftSharePage',
    'gift-share-cut': 'GiftShareCutPage',
    'year-close-debt': 'YearCloseDebtPage',
    'year-close-share': 'YearCloseSharePage',
    'meeting-fee': 'MeetingFeePage',
    // ค่าคงที่ — 2 หน้าที่ซิงก์จากรวมระบบ (2026-12-14) · โค้ดหน้าอยู่ท้ายไฟล์นี้ เหมือน 456 ของรวมระบบ
    'setting-registry': 'PrcSettingRegistryPage',
    'deposit-consent-flag': 'PrcDepositConsentFlagPage',
    // ดึงจากรวมระบบ 2026-12-14
    'member-status': 'MemberStatusPage',
    'dividend-member-result': 'PrcDividendMemberResultPage',
    'dividend-diff-report': 'PrcDividendDiffReportPage',
    'dividend-hold-release': 'PrcDividendHoldReleasePage',
    'loan-submit-queue': 'PrcLoanSubmitQueuePage',
    'deposit-deduct-entry': 'PrcDepositDeductEntryPage',
    'deposit-deduct-approve': 'PrcDepositDeductApprovePage',
    'collect-review-queue': 'PrcCollectReviewQueuePage',
    'legacy-row-review': 'PrcLegacyRowReviewQueuePage',
    'interest-refund-list': 'PrcInterestRefundListPage',
    'special-pay-excess': 'PrcSpecialPayExcessPage',
    'default-count-report': 'PrcDefaultCountReportPage',
    'default-event-cancel': 'PrcDefaultEventCancelPage',
    'back-assess-over-n': 'PrcBackAssessOverNPage',
    'restructure-cancel': 'PrcRestructureCancelPage',
    // 'debtor-classify' (จัดชั้นลูกหนี้ หน้ารัน) เอาออก — ไม่อยู่ในรายการเพิ่มของผู้ใช้ (สรุปรายการปรับ design 21 ธ.ค. 2569) · โค้ดหน้ายังอยู่ท้ายไฟล์
  };

  // ── ฝังเมนูที่เอาออกจากแถบเมนูไว้ในหน้าหลัก (แจ้งทีมออกแบบ v0.2 · 2026-12-18) ──
  //   HOSTS[หน้าหลัก] = { base: คอมโพเนนต์ของหน้าหลัก (ใช้เมื่อเปิดผ่านเส้นทางย่อย), tabs: [[คีย์, ป้าย, คอมโพเนนต์ย่อย, เส้นทางเดิม]] }
  //   mode 'button' = ปุ่มเปิดหน้าย่อยที่มุมขวาบน แทนแท็บ
  //   เส้นทางเดิมของเมนูย่อยยังเปิดได้ (ลิงก์ตรง/ปุ่มข้ามหน้า) → แสดงหน้าหลักพร้อมเลือกแท็บนั้น
  var HOSTS = {
    'member-close': { base: 'MemberCloseAccountPage', tabs: [['main', 'ปิดบัญชีสมาชิก'], ['deduct', 'หักเงินฝากชำระหนี้', 'PrcDepositDeductEntryPage', 'deposit-deduct-entry'], ['approve', 'รออนุมัติหักเงินฝาก', 'PrcDepositDeductApprovePage', 'deposit-deduct-approve']] },
    // 21 ธ.ค. 2569 (สรุปรายการปรับ design): ถอดแท็บฝังของเมนูที่ตัดออกทั้งหมด — รายการคืนดอกเบี้ย · คืนใบเสร็จ · ใบคำขอเปลี่ยนแปลงงวดชำระ · ใบคำขอหยุดเก็บหนี้ · ประมวลปันผล · ประมวลผลเรียกเก็บ
    //   คงไว้ 2 หน้า: ปิดบัญชีสมาชิก (หักเงินฝากชำระหนี้เป็น logic · ที่วางเป็นข้อเสนอทีมออกแบบ) · ทะเบียนค่าตั้ง (หน้าจัดการความยินยอมให้หักเงินฝาก)
    // const-apply-type: ไม่ฝังแท็บอัตราค่าธรรมเนียมแรกเข้าแล้ว (แก้ไขประเภทการสมัคร v0.1 แทนข้อ 4C ของ v0.2) — อัตราใช้เมนูของตัวเอง
    'setting-registry': { mode: 'sub', backLabel: 'ตั้งค่าเงื่อนไขการใช้งานระบบ', tabs: [['main', 'เงื่อนไขการใช้งานระบบ'], ['consent', 'ความยินยอมให้หักเงินฝาก', 'PrcDepositConsentFlagPage', 'deposit-consent-flag']] },  // mode 'sub' = ไม่มีแท็บ · เปิดจากปุ่ม "ตั้งค่า" ในแถว · มีปุ่มกลับ (ผู้ใช้ 22 ธ.ค. 2569)
  };
  var EMBED = {};
  Object.keys(HOSTS).forEach(function (hp) { HOSTS[hp].tabs.forEach(function (t) { if (t[3]) EMBED[t[3]] = [hp, t[0]]; }); });
  window.PRC_EMBED_ROUTES = EMBED;

  function resolveComp(name) { return name && (window[name] || (function () { try { return (0, eval)(name); } catch (e) { return null; } })()); }

  function PrcHostTabs(p) {
    var cfg = HOSTS[p.host];
    var _t = React.useState(p.tab || 'main'), tab = _t[0], setTab = _t[1];
    var cur = cfg.tabs.filter(function (t) { return t[0] === tab; })[0] || cfg.tabs[0];
    var Sub = cur[2] ? resolveComp(cur[2]) : null;
    var body = cur[0] === 'main' ? (cfg.mode === 'sub' && p.base ? React.cloneElement(p.base, { onOpenTab: setTab }) : p.base)
      : typeof Sub === 'function' ? orig(Sub, { key: 'sub-' + cur[0], onToast: toast, onNavigate: prcNavigate, onBack: function () { setTab('main'); } }) : null;
    if (cfg.mode === 'sub') {
      // หน้าย่อย: หน้าหลักไม่มีแถบ · หน้าย่อยมีปุ่ม "‹ กลับ" มุมขวาบน
      return orig('div', { className: 'prc-host prc-host--sub' },
        body);  // ปุ่มย้อนกลับอยู่ที่หัวหน้าย่อยเอง (ปุ่มไอคอนหน้าชื่อหน้า ตาม DS PageHeader)
    }
    if (cfg.mode === 'button') {
      var other = cfg.tabs[1];
      var bar = orig('div', { className: 'prc-host-actions' },
        tab === 'main'
          ? orig('button', { type: 'button', className: 'btn', onClick: function () { setTab(other[0]); } }, other[1])
          : orig('button', { type: 'button', className: 'btn', onClick: function () { setTab('main'); } }, '‹ กลับ ' + cfg.tabs[0][1]));
      return orig('div', { className: 'prc-host prc-host--btn' }, bar, body);
    }
    var Tabs = window.PrcDsTabs;
    var bar2 = Tabs ? orig(Tabs, { tabs: cfg.tabs.map(function (t) { return [t[0], t[1]]; }), value: cur[0], onChange: setTab })
      : orig('div', null, cfg.tabs.map(function (t) { return orig('button', { key: t[0], className: 'btn sm', onClick: function () { setTab(t[0]); } }, t[1]); }));
    return orig('div', { className: 'prc-host' }, orig('div', { className: 'prc-host-tabs' }, bar2), orig('div', { className: 'prc-host-body', 'data-host-tab': cur[0] }, body));
  }
  window.PrcHostTabs = PrcHostTabs;

  function currentProcessPage() {
    var m = String(window.location.hash || '').match(/^#process\/(.+)$/);
    return m ? decodeURIComponent(m[1]) : null;
  }

  function toast(msg, kind) {
    if (typeof window.__erpToast === 'function') window.__erpToast(msg, kind);
  }

  function prcNavigate(target) {
    var t = String(target || '').replace(/^#?process\//, '');
    if (t === 'collection-hold') t = 'collect-stop';
    window.location.hash = '#process/' + t; return true;
  }

  var orig = React.createElement;
  React.createElement = function (type, props) {
    if (type === 'main' && props && props.className === 'main') {
      var page = currentProcessPage();
      var emb = page && EMBED[page];
      var host = emb ? emb[0] : page;
      if (host && HOSTS[host]) {
        var hn = PAGES[host] || HOSTS[host].base, HC = resolveComp(hn);
        var base = !emb && !PAGES[host] ? arguments[3]
          : typeof HC === 'function' ? orig(HC, { key: 'proc-' + host, onToast: toast, onNavigate: prcNavigate, onBack: function () { prcNavigate('process/dividend-process'); } }) : null;
        return orig(type, props, arguments[2], orig(PrcHostTabs, { key: 'host-' + host + '-' + page, host: host, tab: emb ? emb[1] : 'main', base: base }));
      }
      var name = page && PAGES[page];
      var Comp = resolveComp(name);
      if (typeof Comp === 'function') {
        return orig(type, props, arguments[2],
          orig(Comp, { key: 'proc-' + page, onToast: toast, onNavigate: prcNavigate, onBack: function () { prcNavigate('process/dividend-process'); } }));
      }
    }
    return orig.apply(null, arguments);
  };
})();

// ───── consent-review-112-115.js ─────
// ════════════════════════════════════════════════════════════════════
//  ระบบประมวลผลและจัดเก็บ — 2 หน้าใหม่ที่ต้นแบบยังไม่มี (สคริปต์ธรรมดา · React.createElement · ไม่ใช้ JSX)
//    · SCR-112 ธงความยินยอมให้หักเงินฝาก รายประเภท/แบบสัญญา → window.PrcDepositConsentFlagPage
//        ROLE-PRC-10 · AC-REQ-257-5 · A-PRC-85 · DEC-302/487 · VAL-PRC-32 (9) — ผลรอบ 70/71 (v0.74)
//        ค่าเริ่มต้น "ไม่มีแถว = ไม่ทราบ" · ไม่มีค่าเหมารวมทั้งประเภท · ที่มาข้อมูลตั้งต้น [รอยืนยัน — Q-660 (2)]
//    · SCR-115 คิวตรวจใบเรียกเก็บ → window.PrcCollectReviewQueuePage
//        ออกแบบใหม่ [ข้อเสนอ SA/ux-spec] · ROLE-PRC-11 · VAL-PRC-50–52 · ERR-PRC-28/29/31/32 · ST-PRC-13 · DD-PRC-028
//  ข้อมูลทั้งหมดเป็นข้อมูลสาธิตสมมติ ไม่ใช่ข้อมูลจริงของสหกรณ์
//  Lead นำไปต่อท้ายไฟล์ระบบและลงทะเบียนเส้นทาง/เมนูเอง — ไฟล์นี้ไม่แตะไฟล์อื่น
//  ตัวช่วยกลาง (ClHead · ClSec · PcClFld · Icon) มาจาก 453-process_closing.js — ถ้าไม่พบ ใช้ตัวสำรองในไฟล์นี้
// ════════════════════════════════════════════════════════════════════
(function () {
  function h() { return React.createElement.apply(React, arguments); } //

  // ─── ตัวช่วยร่วม (คำนำหน้า prcCx) ──────────────────────────────────
  var PRC_CX_MONTHS = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'];
  function prcCxPad(n) { return String(n).length < 2 ? '0' + n : String(n); }
  function prcCxToday() { var d = new Date(); return d.getFullYear() + '-' + prcCxPad(d.getMonth() + 1) + '-' + prcCxPad(d.getDate()); }
  function prcCxNow() { var d = new Date(); return prcCxToday() + 'T' + prcCxPad(d.getHours()) + ':' + prcCxPad(d.getMinutes()); }
  function prcCxDate(iso) {
    if (!iso) return '—';
    var p = String(iso).slice(0, 10).split('-');
    return p[2] + '/' + p[1] + '/' + (Number(p[0]) + 543);
  }
  function prcCxDT(iso) { return iso ? prcCxDate(iso) + (String(iso).length > 10 ? ' ' + String(iso).slice(11, 16) + ' น.' : '') : '—'; }
  function prcCxPeriod(p) { var a = String(p).split('/'); return PRC_CX_MONTHS[Number(a[1]) - 1] + ' ' + a[0]; }
  function prcCxAge(p) {
    var a = String(p).split('/'), d = new Date();
    return (d.getFullYear() + 543) * 12 + d.getMonth() + 1 - (Number(a[0]) * 12 + Number(a[1]));
  }
  function prcCxIcon(name) { return typeof Icon === 'function' ? h(Icon, { name: name, size: 13 }) : null; }
  function prcCxHead(p) {
    if (typeof ClHead === 'function') return h(ClHead, p);
    return h('div', { className: 'icr-form-head' }, h('div', { className: 'icr-form-title' }, h('div', null, h('h1', null, p.title), h('div', { className: 'icr-form-sub' }, p.subtitle))), h('div', { className: 'icr-form-actions' }, p.actions));
  }
  function prcCxSec(title, children, style, hint) {
    var kids = Array.isArray(children) ? children : [children];  // กระจายเป็นลูกหลายตัว กันคำเตือน key ของอาร์เรย์
    if (typeof ClSec === 'function') return h.apply(null, [ClSec, { title: title, style: style, hint: hint }].concat(kids));
    return h.apply(null, ['div', { className: 'search-card icr-sec', style: style }, h('h3', null, title)].concat(kids, [hint ? h('div', { className: 'muted', style: { fontSize: 12, marginTop: 8 } }, hint) : null]));
  }
  function prcCxFld(label, w, children, grow, required) {
    if (typeof PcClFld === 'function') return h(PcClFld, { label: label, w: w, grow: grow, required: required }, children);
    return h('div', { className: 'icr-fld', style: grow ? { flex: '1 1 0', minWidth: w || 120 } : { width: w || 170 } }, h('span', { className: 'icr-fld-l' }, label, required ? ' *' : ''), children);
  }
  function prcCxBtn(label, onClick, o) {
    o = o || {};
    return h('button', { className: o.primary ? 'btn primary sm' : 'btn sm', onClick: onClick, disabled: !!o.disabled, title: o.title, style: o.style, key: o.key }, o.icon ? prcCxIcon(o.icon) : null, o.icon ? ' ' : null, label);
  }
  function prcCxAlert(text, kind) {
    return h('div', { className: kind === 'bad' ? 'sr-error' : 'dn-status-alert warn', style: { marginBottom: 10 } }, prcCxIcon('info'), h('span', null, ' ', text));
  }
  var prcCxBackdropDown = false; /* จำว่ากดเมาส์ลงที่พื้นหลังหรือไม่ (ตัวแปรร่วม ไม่หายตอนวาดซ้ำ) */
  function prcCxModal(title, body, foot, onClose) {
    return h('div', { 'data-pc-own': '1', onMouseDown: onClose ? function (e) { prcCxBackdropDown = (e.target === e.currentTarget); } : undefined, onClick: onClose ? function (e) { var startedOnBackdrop = prcCxBackdropDown; prcCxBackdropDown = false; if (e.target === e.currentTarget && startedOnBackdrop) onClose(); } : undefined, style: { position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,.35)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center' } },
      h('div', { style: { background: 'var(--surface, #fff)', color: 'var(--text, #222)', borderRadius: 10, padding: 18, width: 'min(580px, 92vw)', maxHeight: '86vh', overflow: 'auto', boxShadow: '0 10px 30px rgba(0,0,0,.25)' } },
        h('h3', { style: { margin: '0 0 10px', fontSize: 16 } }, title), body,
        h('div', { style: { display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 14 } }, foot)));
  }
  function prcCxStateSel(value, onChange) {
    return h('div', { className: 'muted', style: { fontSize: 12, marginBottom: 10 } }, 'จำลองสถานะหน้าจอ (สำหรับสาธิต): ',
      h('select', { className: 'cfg-input sm', value: value, onChange: function (e) { onChange(e.target.value); }, style: { width: 190 } },
        h('option', { value: 'normal' }, 'ปกติ'), h('option', { value: 'empty' }, 'ไม่มีข้อมูล'), h('option', { value: 'loading' }, 'กำลังโหลด'), h('option', { value: 'error' }, 'โหลดไม่สำเร็จ')));
  }
  function prcCxStateBox(state, emptyText, onRetry) {
    if (state === 'loading') return h('div', { className: 'muted', style: { padding: 28, textAlign: 'center' } }, 'กำลังโหลดข้อมูล…');
    if (state === 'error') return h('div', { className: 'sr-error', style: { margin: '10px 0' } }, prcCxIcon('info'), ' โหลดข้อมูลไม่สำเร็จ กรุณาลองใหม่อีกครั้ง ', prcCxBtn('ลองใหม่', onRetry, { icon: 'refresh' }));
    return h('div', { className: 'muted', style: { padding: 28, textAlign: 'center' } }, emptyText);
  }
  var PRC_CX_TEAM_LABEL = 'ค่าตั้งต้นของทีม ยังไม่ได้รับการยืนยันจากสหกรณ์';
  var prcCxTh = function (t, w, right) { return h('th', { style: { width: w, textAlign: right ? 'right' : undefined } }, t); };

  // ════════════════════════════════════════════════════════════════════
  //  SCR-112 ธงความยินยอมให้หักเงินฝาก รายประเภท/แบบสัญญา
  //  ที่เก็บ: window.PRC_DEPOSIT_CONSENT (หน้าหักเงินฝากชำระหนี้อ่านได้)
  //    .rows   แถวธง {id,typeId,typeName,formId,formName,active,linked[],history[{date,flag,note,by,savedAt}]}
  //    .lookup(typeIdOrName, formIdOrName) → {flag:'HAS'|'UNKNOWN'|'NONE', label, note, by, date, found}
  //      ไม่พบแถว/ยังไม่ถึงวันที่มีผล/ปิดใช้ = 'UNKNOWN' (A-PRC-85 · ไม่มีค่าเหมารวมทั้งประเภท)
  //    .lastChangedBy(typeIdOrName, formIdOrName) → ชื่อผู้ตั้งธงล่าสุด (ใช้ตรวจ SoD ที่หน้าอนุมัติ — ผู้เปลี่ยนธงอนุมัติรายการที่ใช้ธงนั้นไม่ได้)
  // ════════════════════════════════════════════════════════════════════
  var PRC_DC_FLAG = { HAS: 'มี', UNKNOWN: 'ไม่ทราบ', NONE: 'ไม่มี' };
  var PRC_DC_PILL = { HAS: 'pill ok', UNKNOWN: 'pill warn', NONE: 'pill' };
  var PRC_DC_TYPES = [
    { id: 'LT-S', name: 'เงินกู้สามัญ', active: true }, { id: 'LT-E', name: 'เงินกู้ฉุกเฉิน', active: true },
    { id: 'LT-X', name: 'เงินกู้พิเศษ', active: true }, { id: 'LT-P', name: 'เงินกู้สามัญโครงการ', active: true },
    { id: 'LT-Z', name: 'เงินกู้ตัวอย่างที่เลิกใช้แล้ว', active: false }
  ];
  var PRC_DC_FORMS = [
    { id: 'F-X1', typeId: 'LT-X', name: 'แบบสัญญาเงินกู้พิเศษ ตัวอย่าง 1' }, { id: 'F-X2', typeId: 'LT-X', name: 'แบบสัญญาเงินกู้พิเศษ ตัวอย่าง 2' },
    { id: 'F-S1', typeId: 'LT-S', name: 'แบบสัญญาเงินกู้สามัญ ตัวอย่าง 1' }, { id: 'F-E1', typeId: 'LT-E', name: 'แบบสัญญาเงินกู้ฉุกเฉิน ตัวอย่าง 1' }
  ];
  function prcDcEff(row, today) {
    var best = null;
    (row.history || []).forEach(function (x) {
      if (x.date <= today && (!best || x.date > best.date || (x.date === best.date && x.savedAt >= best.savedAt))) best = x;
    });
    return best;
  }
  function prcDcMatch(row, t, f) {
    var tm = row.typeId === t || row.typeName === t, fm = !f ? !row.formId : (row.formId === f || row.formName === f);
    return row.active && tm && fm;
  }
  function prcDcSeed() {
    var seed = function (typeId, formId, flag, note, date, by, linked) {
      var t = PRC_DC_TYPES.filter(function (x) { return x.id === typeId; })[0];
      var f = PRC_DC_FORMS.filter(function (x) { return x.id === formId; })[0];
      return { id: 'dc-' + typeId + (formId || ''), typeId: typeId, typeName: t.name, formId: formId || '', formName: f ? f.name : '', active: true, linked: linked || [], history: [{ date: date, flag: flag, note: note, by: by, savedAt: date + 'T09:00' }] };
    };
    return [
      seed('LT-X', 'F-X1', 'HAS', 'ตรวจสำเนาสัญญาตัวอย่างแล้วมีข้อความยินยอม (ข้อมูลสาธิต)', '2026-11-01', 'ผู้ดูแลข้อมูลตั้งต้น ง', ['รายการหักเงินฝาก ตัวอย่าง 001 · สมาชิกตัวอย่าง ก (M-90001)', 'รายการหักเงินฝาก ตัวอย่าง 002 · สมาชิกตัวอย่าง ข (M-90002)']),
      seed('LT-X', 'F-X2', 'UNKNOWN', '', '2026-11-01', 'ผู้ดูแลตัวอย่าง ข'),
      seed('LT-S', '', 'UNKNOWN', '', '2026-11-01', 'ผู้ดูแลตัวอย่าง ข'),
      seed('LT-E', '', 'NONE', 'ตรวจแบบสัญญาตัวอย่างแล้วไม่มีข้อความยินยอม (ข้อมูลสาธิต)', '2026-11-05', 'ผู้ดูแลตัวอย่าง ก'),
      seed('LT-P', '', 'UNKNOWN', '', '2026-11-05', 'ผู้ดูแลตัวอย่าง ก')
    ];
  }
  if (!window.PRC_DEPOSIT_CONSENT) window.PRC_DEPOSIT_CONSENT = {};
  var prcDcStore = window.PRC_DEPOSIT_CONSENT;
  if (!prcDcStore.rows) prcDcStore.rows = prcDcSeed();
  prcDcStore.lookup = function (t, f) {
    var today = prcCxToday(), hit = null;
    prcDcStore.rows.forEach(function (r) { if (!hit && prcDcMatch(r, t, f)) { var e = prcDcEff(r, today); if (e) hit = e; } });
    return hit ? { flag: hit.flag, label: PRC_DC_FLAG[hit.flag], note: hit.note, by: hit.by, date: hit.date, found: true } : { flag: 'UNKNOWN', label: PRC_DC_FLAG.UNKNOWN, note: '', by: '', date: '', found: false };
  };
  prcDcStore.lastChangedBy = function (t, f) { var r = prcDcStore.lookup(t, f); return r.found ? r.by : ''; };

  // ── ปรับตาม DS ระบบประมวลผล (2026-12-14): ตารางแบบค่าคงที่ (ค้นหา · ประวัติ · สถานะ · ใช้งาน · แก้ไข · แบ่งหน้า)
  //    ฟอร์มเพิ่ม/แก้ไขเป็นหน้าต่าง (modal) · เอาตัวจำลองสถานะหน้าจอออก · ใช้ตัวช่วยของ src/451 (PCCN_* · pccnBtn · PccnIco)
  window.PrcDepositConsentFlagPage = function PrcDepositConsentFlagPage(props) {
    var onToast = props && props.onToast;
    var canEdit = !(props && props.canEdit === false);
    var me = (window.LOGIN_USER && window.LOGIN_USER.name) || (props && props.currentUser) || 'ผู้ดูแลตัวอย่าง ก';
    var ENTITY = 'ความยินยอมให้หักเงินฝาก';  // เดิม "ธงความยินยอมให้หักเงินฝาก" (เปลี่ยนชื่อ 22 ธ.ค. 2569)
    var _r = React.useState(function () { return prcDcStore.rows.slice(); }), rows = _r[0], setRows = _r[1];
    var _q = React.useState(''), q = _q[0], setQ = _q[1];
    var _a = React.useState(''), applied = _a[0], setApplied = _a[1];
    var _p = React.useState(1), page = _p[0], setPage = _p[1];
    var _z = React.useState(20), per = _z[0], setPer = _z[1];
    var _f = React.useState(null), form = _f[0], setForm = _f[1];
    var _e = React.useState([]), errs = _e[0], setErrs = _e[1];
    var _k = React.useState(false), asking = _k[0], setAsking = _k[1];
    var _c = React.useState(null), confirm = _c[0], setConfirm = _c[1];
    var _b = React.useState(null), blocked = _b[0], setBlocked = _b[1];
    var _h = React.useState(null), histRow = _h[0], setHistRow = _h[1];
    var today = prcCxToday();
    function commit(next) { prcDcStore.rows = next; setRows(next); }
    function openForm(row) {
      setErrs([]);
      if (!row) return setForm({ mode: 'add', typeId: '', formId: '', flag: 'UNKNOWN', note: '', date: today });
      var e = prcDcEff(row, today) || row.history[row.history.length - 1];
      var last = row.history[row.history.length - 1];
      setForm({ mode: 'edit', id: row.id, typeId: row.typeId, formId: row.formId, flag: e.flag, note: e.note, date: today, lastBy: last.by, lastAt: last.savedAt });
    }
    function save() {
      var m = [];
      if (!form.typeId) m.push('กรุณาเลือกประเภทเงินกู้');
      if (!form.date) m.push('กรุณาระบุวันที่มีผล');
      if (form.flag === 'HAS' && !form.note.trim()) m.push('ความยินยอม "มี" ต้องระบุที่มา เช่น สัญญาฉบับจริงที่ตรวจแล้ว (ไม่ตั้งค่า "มี" ให้ทั้งประเภทโดยไม่มีหลักฐาน)');
      if (form.note.length > 765) m.push('หมายเหตุที่มายาวเกินกำหนด (ไม่เกิน 765 ตัวอักษร)');
      if (form.mode === 'add' && rows.some(function (r) { return r.active && r.typeId === form.typeId && r.formId === form.formId; })) m.push('ประเภทและแบบสัญญานี้ตั้งความยินยอมไว้แล้ว — ให้แก้แถวเดิมแทนการเพิ่มใหม่');
      setErrs(m);
      if (m.length) return;
      var entry = { date: form.date, flag: form.flag, note: form.note.trim(), by: me, savedAt: prcCxNow() };
      if (form.mode === 'add') {
        var t = PRC_DC_TYPES.filter(function (x) { return x.id === form.typeId; })[0];
        var f = PRC_DC_FORMS.filter(function (x) { return x.id === form.formId; })[0];
        commit(rows.concat([{ id: 'dc-' + Date.now(), typeId: t.id, typeName: t.name, formId: form.formId, formName: f ? f.name : '', active: true, linked: [], history: [entry] }]));
      } else {
        commit(rows.map(function (r) { return r.id === form.id ? Object.assign({}, r, { history: r.history.concat([entry]) }) : r; }));
      }
      setForm(null);
      if (window.pcShowSaved) window.pcShowSaved('บันทึก' + ENTITY + 'เรียบร้อยแล้ว (มีผลวันที่ ' + prcCxDate(entry.date) + ')');
      else onToast && onToast('บันทึก' + ENTITY + 'เรียบร้อยแล้ว');
    }
    function askToggle(r) {
      if (r.active && r.linked.length) { setBlocked(r); return; }  // DEC-487 · ห้ามปิดเมื่อมีรายการอ้างอิง
      setConfirm({ rec: r, next: !r.active });
    }
    function applyToggle() {
      var r = confirm.rec, next = confirm.next;
      var e = prcDcEff(r, today) || r.history[r.history.length - 1];
      var entry = { date: today, flag: e.flag, note: e.note, by: me, savedAt: prcCxNow(), toggle: next ? 'ON' : 'OFF' };
      commit(rows.map(function (x) { return x.id === r.id ? Object.assign({}, x, { active: next, history: x.history.concat([entry]) }) : x; }));
      setConfirm(null);
      onToast && onToast(next ? 'เปิดใช้งานแล้ว' : 'ปิดใช้งานแล้ว — สัญญาแบบนี้จะถือว่า "ไม่ทราบ" ตามเดิม');
    }
    var label = function (r) { return r.typeName + (r.formName ? ' · ' + r.formName : ''); };
    var t = applied.trim().toLowerCase();
    var list = rows.filter(function (r) { return !t || (r.typeName + ' ' + r.formName).toLowerCase().indexOf(t) >= 0; })
      .sort(function (a, b) { return a.typeName.localeCompare(b.typeName, 'th') || a.formName.localeCompare(b.formName, 'th'); });
    var total = list.length, pages = Math.max(1, Math.ceil(total / per)), pg = Math.min(page, pages), start = (pg - 1) * per;
    var shown = list.slice(start, start + per);
    var TH = PCCN_TH, TD = PCCN_TD;
    var ico = function (n, s) { return window.Icon ? h(window.Icon, { name: n, size: s || 14 }) : null; };

    // หัวหน้าแบบ DS PageHeader "หน้าย่อย — ปุ่มย้อนกลับแบบไอคอน" เมื่อเปิดจากตั้งค่าเงื่อนไขการใช้งานระบบ (22 ธ.ค. 2569)
    var headActions = canEdit ? h('button', { type: 'button', className: 'btn primary sm', onClick: function () { openForm(null); } }, ico('plus', 13), ' เพิ่ม' + ENTITY) : null;
    var head = props && props.onBack
      ? h('div', { className: 'icr-form-head' },
          h('div', { className: 'icr-form-title', style: { alignItems: 'center' } },
            h('button', { type: 'button', className: 'btn', 'aria-label': 'กลับ ตั้งค่าเงื่อนไขการใช้งานระบบ', title: 'กลับ ตั้งค่าเงื่อนไขการใช้งานระบบ', onClick: props.onBack, style: { width: 32, height: 32, padding: 0, justifyContent: 'center', flexShrink: 0 } }, ico('chevLeft', 16)),
            h('div', null, h('h1', null, ENTITY), h('div', { className: 'icr-form-sub' }, 'ประมวลผลและจัดเก็บ · ข้อมูลตั้งต้น — รายประเภท/แบบสัญญา (ใช้ตอนหักเงินฝากชำระหนี้เมื่อสมาชิกลาออกยังมีหนี้)'))),
          h('div', { className: 'icr-form-actions' }, headActions))
      : prcCxHead({ icon: 'check', title: ENTITY, subtitle: 'ประมวลผลและจัดเก็บ · ข้อมูลตั้งต้น — รายประเภท/แบบสัญญา (ใช้ตอนหักเงินฝากชำระหนี้เมื่อสมาชิกลาออกยังมีหนี้)', actions: headActions });
    var doSearch = function () { setApplied(q); setPage(1); };
    var searchBar = h('div', { style: { padding: '14px 16px 16px', borderBottom: '1px solid ' + PCCN_LINE } },
      h('div', { style: { fontSize: 12, color: 'rgba(0,0,0,.65)', marginBottom: 6 } }, 'ค้นหา'),
      h('div', { style: { display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 8 } },
        h('label', { style: { display: 'flex', alignItems: 'center', gap: 8, height: 32, padding: '0 10px', background: '#fff', border: '1px solid #d9d9d9', borderRadius: 4, width: 340, maxWidth: '100%', boxSizing: 'border-box', marginRight: 6 } },
          h('span', { style: { display: 'inline-flex', color: 'rgba(0,0,0,.45)' } }, ico('search', 14)),
          h('input', { 'aria-label': 'ค้นหา', maxLength: 100, placeholder: 'ค้นหาประเภทเงินกู้, แบบสัญญา...', value: q, onChange: function (e) { setQ(e.target.value); }, onKeyDown: function (e) { if (e.key === 'Enter') doSearch(); },
            style: { flex: 1, minWidth: 0, border: 'none', outline: 'none', fontFamily: 'inherit', fontSize: 13, color: 'rgba(0,0,0,.88)', background: 'transparent', height: 30 } })),
        h('button', { type: 'button', className: 'btn primary', onClick: doSearch }, 'ค้นหา'),
        h('button', { type: 'button', className: 'btn', onClick: function () { setQ(''); setApplied(''); setPage(1); } }, 'รีเซ็ต')));
    var colCount = 9;
    var table = h('table', { style: { width: '100%', minWidth: 1100, borderCollapse: 'collapse' } },
      h('thead', null, h('tr', { style: { background: '#fafafa' } },
        h('th', { style: Object.assign({}, TH, { minWidth: 150 }) }, 'ประเภทเงินกู้'),
        h('th', { style: Object.assign({}, TH, { minWidth: 200 }) }, 'แบบสัญญา'),
        h('th', { style: Object.assign({}, TH, { width: 100 }) }, 'ความยินยอม'),
        h('th', { style: Object.assign({}, TH, { minWidth: 220 }) }, 'หมายเหตุที่มา'),
        h('th', { style: Object.assign({}, TH, { width: 100 }) }, 'วันที่มีผล'),
        h('th', { style: Object.assign({}, TH, { width: 64, textAlign: 'center' }) }, 'ประวัติ'),
        h('th', { style: Object.assign({}, TH, { width: 112, textAlign: 'center' }) }, 'สถานะ'),
        canEdit ? h('th', { style: Object.assign({}, TH, { width: 64, textAlign: 'center' }) }, 'ใช้งาน') : null,
        canEdit ? h('th', { style: Object.assign({}, TH, { width: 90, textAlign: 'center' }) }, h('span', { style: { position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' } }, 'จัดการ')) : null)),
      h('tbody', null,
        total === 0 ? h('tr', null, h('td', { colSpan: colCount, style: Object.assign({}, TD, { textAlign: 'center', color: 'rgba(0,0,0,.55)', padding: '28px 12px' }) },
          rows.length ? 'ไม่พบข้อมูล' : 'ยังไม่ได้ตั้งความยินยอม — ทุกสัญญาถือว่า "ไม่ทราบ" (ระบบไม่หักเงินฝากเอง ผู้อนุมัติต้องตรวจสำเนาสัญญา)')) : null,
        shown.map(function (r) {
          var e = prcDcEff(r, today), flag = e ? e.flag : 'UNKNOWN';
          return h('tr', { key: r.id, style: r.active ? undefined : { background: '#fafafa', opacity: .72 } },
            h('td', { style: TD }, h('b', null, r.typeName)),
            h('td', { style: TD }, r.formName || h('span', { style: { color: 'rgba(0,0,0,.45)' } }, 'ไม่ระบุแบบสัญญา')),
            h('td', { style: TD }, PRC_DC_FLAG[flag], e ? null : h('div', { style: { fontSize: 11, color: 'rgba(0,0,0,.45)' } }, 'ยังไม่ถึงวันที่มีผล')),
            h('td', { style: TD }, e && e.note ? e.note : h('span', { style: { color: 'rgba(0,0,0,.35)' } }, '—')),
            h('td', { style: Object.assign({}, TD, { whiteSpace: 'nowrap' }) }, e ? prcCxDate(e.date) : '—'),
            h('td', { style: Object.assign({}, TD, { textAlign: 'center' }) },
              h('button', { type: 'button', className: 'pc-hist-btn', title: 'ประวัติ', 'aria-label': 'ประวัติ ' + label(r), onClick: function () { setHistRow(r); } }, ico('history', 15))),
            h('td', { style: Object.assign({}, TD, { textAlign: 'center' }) }, r.active ? h('span', { className: 'pill ok' }, 'เปิดใช้งาน') : h('span', { className: 'pill neutral' }, 'ปิดใช้งาน')),
            canEdit ? h('td', { style: Object.assign({}, TD, { textAlign: 'center' }) },
              h('button', { type: 'button', role: 'switch', 'aria-checked': !!r.active, 'aria-label': (r.active ? 'ปิดใช้งาน ' : 'เปิดใช้งาน ') + label(r), onClick: function () { askToggle(r); },
                style: { position: 'relative', width: 44, height: 22, border: 'none', borderRadius: 9999, cursor: 'pointer', padding: 0, transition: 'background .18s', background: r.active ? PCCN_G : 'rgba(0,0,0,.25)' } },
                h('span', { style: { position: 'absolute', top: 2, left: r.active ? 24 : 2, width: 18, height: 18, borderRadius: 9999, background: '#fff', boxShadow: '0 1px 2px rgba(0,0,0,.2)', transition: 'left .18s' } }))) : null,
            canEdit ? h('td', { style: Object.assign({}, TD, { textAlign: 'center' }) },
              h('button', { type: 'button', className: 'btn sm', disabled: !r.active, title: r.active ? undefined : 'เปิดใช้งานก่อนจึงจะแก้ไขได้', 'aria-label': 'แก้ไข ' + label(r), onClick: function () { openForm(r); } }, h(PccnIco, { d: PCCN_EDIT, s: 14 }), 'แก้ไข')) : null);
        })));
    var pgBtn = function (n, lab, disabled, active, aria) {
      return h('button', { key: lab, type: 'button', disabled: disabled, 'aria-label': aria, 'aria-current': active ? 'page' : undefined, onClick: function () { if (!disabled) setPage(n); },
        style: { minWidth: 28, height: 28, padding: '0 8px', borderRadius: 4, fontFamily: 'inherit', fontSize: 13, cursor: disabled ? 'not-allowed' : 'pointer', border: '1px solid ' + (active ? PCCN_G : disabled ? PCCN_LINE : '#d9d9d9'), background: active ? PCCN_G : '#fff', color: active ? '#fff' : disabled ? 'rgba(0,0,0,.25)' : 'rgba(0,0,0,.88)' } }, lab);
    };
    var pager = h('div', { style: { padding: '12px 0', borderTop: '1px solid ' + PCCN_LINE, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 } },
      h('span', { style: { fontSize: 13, color: 'rgba(0,0,0,.45)' } }, total === 0 ? '0 รายการ' : (start + 1) + '-' + Math.min(start + per, total) + ' จาก ' + total + ' รายการ'),
      h('div', { style: { display: 'flex', alignItems: 'center', gap: 6 } },
        pgBtn(pg - 1, '‹', pg <= 1, false, 'หน้าก่อนหน้า'),
        Array.from({ length: pages }, function (_, i) { return pgBtn(i + 1, String(i + 1), false, pg === i + 1); }),
        pgBtn(pg + 1, '›', pg >= pages, false, 'หน้าถัดไป'),
        h('select', { className: 'pgn-size', value: per, 'aria-label': 'จำนวนต่อหน้า', onChange: function (e) { setPer(Number(e.target.value)); setPage(1); }, style: { height: 28, marginLeft: 6, border: '1px solid #d9d9d9', borderRadius: 4, fontFamily: 'inherit', fontSize: 13, background: '#fff', padding: '0 6px' } },
          h('option', { value: 20 }, '20 / หน้า'), h('option', { value: 50 }, '50 / หน้า'), h('option', { value: 100 }, '100 / หน้า'))));
    var card = h('div', { className: 'ds-card', style: { background: '#fff', border: '1px solid #f0f0f0', borderRadius: 8, boxShadow: '0 1px 2px rgba(0,0,0,.05)', overflow: 'hidden', marginTop: 12 } },
      searchBar, h('div', { style: { padding: '16px 16px 0' } }, h('div', { style: { overflowX: 'auto' } }, table), pager));
    var note = h('div', { style: { display: 'flex', alignItems: 'flex-start', gap: 6, marginTop: 10, fontSize: 12, color: 'rgba(0,0,0,.45)', lineHeight: 1.5 } },
      h('span', { style: { display: 'inline-flex', flexShrink: 0, marginTop: 2 } }, h(PccnIco, { d: PCCN_INFO, s: 12 })),
      h('span', null, 'ทุกค่ามีวันที่มีผลและประวัติ · ไม่มีการตั้งความยินยอมรวมทั้งประเภท — ต้องระบุประเภท (และแบบสัญญาถ้ามี) ทีละแถว · ปิดใช้รายการที่มีรายการหักเงินฝากอ้างอิงอยู่ไม่ได้'));

    // ── หน้าต่างเพิ่ม/แก้ไข (รูปแบบเดียวกับหน้าต่างค่าคงที่) ──
    function formModal() {
      if (!form) return null;
      var locked = form.mode === 'edit';
      var typeOpts = PRC_DC_TYPES.filter(function (x) { return x.active || x.id === form.typeId; });
      var formOpts = PRC_DC_FORMS.filter(function (f) { return f.typeId === form.typeId; });
      var set = function (k) { return function (e) { var v = e.target.value; setErrs([]); setForm(function (o) { var n = Object.assign({}, o); if (k === 'formId') { n.noneSel = v === '__NONE__'; v = n.noneSel ? '' : v; } n[k] = v; if (k === 'typeId') { n.formId = ''; n.noneSel = false; } return n; }); }; };
      var lbl = { display: 'block', fontSize: 12, color: 'rgba(0,0,0,.65)', marginBottom: 5 };
      var req = h('span', { style: { color: '#cf1322' } }, ' *');
      var close = function () { setForm(null); setErrs([]); setAsking(false); };
      var fld = function (text, need, ctl) { return h('div', null, h('label', { style: lbl }, text, need ? req : null), ctl); };
      // DS popup ฟอร์ม M 560 · สูงไม่เกิน 85% ของจอ (2026-12-22)
      return h('div', { 'data-pc-own': '1', style: { position: 'fixed', inset: 0, background: 'rgba(0,0,0,.45)', zIndex: 900, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 } },
        h('div', { role: 'dialog', 'aria-modal': 'true', 'aria-label': (locked ? 'แก้ไข' : 'เพิ่ม') + ENTITY, style: { width: 560, maxWidth: '100%', maxHeight: '85vh', display: 'flex', flexDirection: 'column', background: '#fff', borderRadius: 8, boxShadow: '0 6px 24px rgba(0,0,0,.18)', overflow: 'hidden' } },
          h('div', { style: { display: 'flex', alignItems: 'center', gap: 12, padding: '16px 24px', borderBottom: '1px solid ' + PCCN_LINE, flexShrink: 0 } },
            h('span', { style: { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 34, height: 34, borderRadius: 9999, background: PCCN_SOFT, color: PCCN_G } }, h(PccnIco, { d: locked ? PCCN_EDIT : PCCN_PLUS, s: 16 })),
            h('div', { style: { minWidth: 0 } },
              h('h2', { style: { margin: 0, fontSize: 16, fontWeight: 600, color: 'rgba(0,0,0,.88)' } }, (locked ? 'แก้ไข' : 'เพิ่ม') + ENTITY),
              h('div', { style: { fontSize: 12, color: 'rgba(0,0,0,.55)', marginTop: 2 } }, locked ? (PRC_DC_TYPES.filter(function (x) { return x.id === form.typeId; })[0] || {}).name + (form.formId ? ' · ' + ((PRC_DC_FORMS.filter(function (x) { return x.id === form.formId; })[0] || {}).name || '') : '') : 'ระบุประเภทเงินกู้ (และแบบสัญญาถ้ามี) ทีละแถว')),
            h('span', { style: { flex: 1 } }),
            h('button', { type: 'button', 'aria-label': 'ปิด', title: 'ปิด', onClick: function () { if (window.PcUnsavedModal) setAsking(true); else close(); }, style: { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 28, height: 28, border: 'none', background: 'transparent', borderRadius: 4, color: 'rgba(0,0,0,.45)', cursor: 'pointer' } }, ico('close', 16))),
          h('div', { style: { padding: 24, display: 'grid', gap: 14, overflowY: 'auto', flex: '1 1 auto', minHeight: 0 } },
            locked ? h('div', { style: { display: 'flex', alignItems: 'center', gap: 8, padding: '8px 12px', border: '1px solid #1677ff', borderRadius: 4, background: '#e6f4ff', fontSize: 12.5, color: 'rgba(0,0,0,.65)', lineHeight: 1.5 } },
              h(PccnIco, { d: PCCN_INFO, s: 13 }), h('span', null, 'แก้ไขล่าสุดโดย ', h('b', null, form.lastBy || '—'), ' เมื่อ ', h('b', null, prcCxDT(form.lastAt)))) : null,
            errs.length ? h('div', { role: 'alert', className: 'sr-error' }, errs.map(function (m, i) { return h('div', { key: i }, prcCxIcon('info'), ' ', m); })) : null,
            h('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 } },
              fld('ประเภทเงินกู้', true, h('select', { className: 'cfg-input', style: { width: '100%' }, value: form.typeId, onChange: set('typeId'), disabled: locked }, h('option', { value: '' }, '— เลือก —'), typeOpts.map(function (x) { return h('option', { key: x.id, value: x.id }, x.name + (x.active ? '' : ' (ปิดใช้งาน)')); }))),
              // แบบสัญญา: ยังไม่เลือก = "— เลือก —" (เหมือนประเภทเงินกู้) · ตัวเลือก "ไม่ระบุแบบสัญญา" สั้นลง + คำอธิบายใต้ช่อง (2026-12-22)
              h('div', null, h('label', { style: lbl }, 'แบบสัญญา'),
                h('select', { className: 'cfg-input', style: { width: '100%' }, value: form.formId || ((form.noneSel || (locked && form.typeId)) ? '__NONE__' : ''), onChange: set('formId'), disabled: locked || !form.typeId },
                  h('option', { value: '' }, '— เลือก —'), h('option', { value: '__NONE__' }, 'ไม่ระบุแบบสัญญา'), formOpts.map(function (f) { return h('option', { key: f.id, value: f.id }, f.name); })),
                h('div', { style: { fontSize: 12, color: 'rgba(0,0,0,.45)', marginTop: 4 } }, 'ไม่ระบุ = ใช้กับสัญญาที่ไม่มีแบบสัญญา')),
              fld('ความยินยอมให้หักเงินฝาก', true, h('select', { className: 'cfg-input', style: { width: '100%' }, value: form.flag, onChange: set('flag') }, ['HAS', 'UNKNOWN', 'NONE'].map(function (k) { return h('option', { key: k, value: k }, PRC_DC_FLAG[k]); }))),
              fld('วันที่มีผล', true, h('input', { className: 'cfg-input', type: 'date', value: form.date, onChange: set('date'), style: { width: '100%' } }))),
            fld('หมายเหตุที่มา', form.flag === 'HAS', h('textarea', { className: 'cfg-input', rows: 3, maxLength: 765, value: form.note, onChange: set('note'), placeholder: 'เช่น ตรวจสำเนาสัญญาฉบับจริงแล้ว (จำเป็นเมื่อเลือก "มี")', style: { width: '100%', minHeight: 80, resize: 'vertical' } }))),
          h('div', { style: { display: 'flex', justifyContent: 'flex-end', gap: 8, padding: '12px 24px', borderTop: '1px solid ' + PCCN_LINE, background: '#fafafa', flexShrink: 0 } },
            h('button', { type: 'button', 'data-pc-own': '1', className: 'btn', onClick: function () { if (window.PcUnsavedModal) setAsking(true); else close(); } }, 'ยกเลิก'),
            h('button', { type: 'button', className: 'btn primary', onClick: save }, locked ? 'บันทึกการแก้ไข' : [ico('check', 14), h('span', { key: 't' }, ' สร้าง' + ENTITY)]))),
        asking && window.PcUnsavedModal ? h(window.PcUnsavedModal, { onKeep: function () { setAsking(false); }, onClose: close }) : null);
    }
    var histModal = histRow && window.PcHistoryModal ? ReactDOM.createPortal(h(window.PcHistoryModal, {
      title: ENTITY, sub: label(histRow),
      rows: histRow.history.map(function (x, i) {
        var prev = i ? histRow.history[i - 1] : null;
        var ch = [];
        if (x.toggle) ch.push({ field: 'สถานะ', before: x.toggle === 'ON' ? 'ปิดใช้งาน' : 'เปิดใช้งาน', after: x.toggle === 'ON' ? 'เปิดใช้งาน' : 'ปิดใช้งาน' });
        else {
          if (!prev || prev.flag !== x.flag) ch.push({ field: 'ความยินยอม', before: prev ? PRC_DC_FLAG[prev.flag] : '—', after: PRC_DC_FLAG[x.flag] });
          if (!prev || (prev.note || '') !== (x.note || '')) ch.push({ field: 'หมายเหตุที่มา', before: prev ? (prev.note || '—') : '—', after: x.note || '—' });
        }
        return { at: String(x.savedAt || '').replace('T', ' '), by: x.by, kind: i ? 'edit' : 'create', eff: x.date,
          action: i ? (x.toggle ? (x.toggle === 'ON' ? 'เปิดใช้งาน' : 'ปิดใช้งาน') : 'แก้ไขความยินยอม') : 'สร้างรายการ',
          summary: 'ความยินยอม "' + PRC_DC_FLAG[x.flag] + '" · มีผล ' + prcCxDate(x.date), changes: ch };
      }),
      onClose: function () { setHistRow(null); } }), document.body) : null;
    var toggleModal = confirm && (window.PcToggleConfirm || window.ToggleConfirmModal) ? h(window.PcToggleConfirm || window.ToggleConfirmModal, {
      next: confirm.next, title: (confirm.next ? 'เปิด' : 'ปิด') + 'การใช้งาน' + ENTITY, subtitle: label(confirm.rec),
      detail: confirm.next ? 'เปิดใช้งานความยินยอมของ ' + label(confirm.rec) + ' อีกครั้ง' : 'ปิดใช้งานความยินยอมของ ' + label(confirm.rec) + ' — สัญญาแบบนี้จะถือว่า "ไม่ทราบ" ตามเดิม',
      onCancel: function () { setConfirm(null); }, onConfirm: applyToggle }) : null;
    var blockModal = blocked && (window.PcToggleConfirm || window.ToggleConfirmModal) ? h(window.PcToggleConfirm || window.ToggleConfirmModal, {
      blocked: true, next: false, title: 'ปิดการใช้งาน' + ENTITY, subtitle: label(blocked),
      detail: window.PcToggleConfirm ? 'ปิดใช้ไม่ได้ — มีรายการหักเงินฝากอ้างอิงรายการนี้อยู่ ' + blocked.linked.length + ' รายการ' : 'ปิดใช้ไม่ได้ — มีรายการหักเงินฝากอ้างอิงรายการนี้อยู่ ' + blocked.linked.length + ' รายการ: ' + blocked.linked.join(' · '),
      list: blocked.linked, after: 'กรุณาจัดการรายการเหล่านี้ก่อน จึงจะปิดใช้งานได้',
      onCancel: function () { setBlocked(null); } }) : null;

    return h('div', { 'data-screen-label': ENTITY },
      head,
      window.PcConstBanner ? h(window.PcConstBanner, { label: 'ความยินยอมให้หักเงินฝากทั้งหมด', total: rows.length, on: rows.filter(function (r) { return r.active; }).length, icon: 'database' }) : null,
      card, note, formModal(), histModal, toggleModal, blockModal);
  };

  // ════════════════════════════════════════════════════════════════════
  //  SCR-115 คิวตรวจใบเรียกเก็บ  [ข้อเสนอ — ออกแบบใหม่ · ต้นแบบไม่มีหน้านี้]
  //  คิวเก็บ "สัญญาที่ระบบไม่ออกบรรทัดในใบเรียกเก็บ" เพราะตารางงวดสินเชื่อมีปัญหา (4 เหตุ) · ผู้ตรวจ = ROLE-PRC-11
  //  ปิดได้เฉพาะ: ออกใบแล้ว/แก้แล้ว (ระบบหรือผู้ใช้ปิด) หรือยกเว้นพร้อมเหตุผล · ไม่แก้ข้อมูลสินเชื่อ ไม่แก้/ลบใบที่ออกแล้ว
  // ════════════════════════════════════════════════════════════════════
  var PRC_CR_CAUSE = {
    SCHEDULE_UNREADABLE: 'อ่านตารางงวดของสินเชื่อไม่ได้', MULTI_CURRENT_SCHEDULE: 'ตารางงวดเป็นแผนปัจจุบันหลายชุด',
    MULTI_LINE_IN_MONTH: 'มีหลายบรรทัดครบกำหนดในเดือนเดียวกัน', SCHEDULE_HOLD_MISMATCH: 'ตารางสินเชื่อไม่ตรงรายการพัก'
  };
  var PRC_CR_USERS = { A: 'ผู้ตรวจ ก', B: 'ผู้ตรวจ ข', V: 'ผู้ดูอย่างเดียว' };
  function prcCrRow(o) {
    return Object.assign({ stillFound: 1, detectCount: 1, detectedIn: 'BILLING_RUN', status: 'OPEN', withheld: 1, mode: '', detectedAt: '2026-11-02T08:30', lastChecked: '2026-11-10T09:00', fixable: false, cycleClosed: true, outOfScope: false, refs: [], closedBy: '', closedAt: '', closeReason: '', issuedBill: '', waiveBy: '', waiveAt: '', waiveReason: '', waiveReject: '', withdrawnBy: '', issueMode: '', issueChosenBy: '', carryLocked: false }, o);
  }
  function prcCrSeed() {
    return [
      prcCrRow({ id: 'cr1', member: 'สมาชิกตัวอย่าง ก', memberCode: 'M-90101', contract: 'ส-90101', period: '2569/09', cause: 'MULTI_CURRENT_SCHEDULE', detail: 'พบตารางงวดที่เป็นแผนปัจจุบัน 2 ชุด', detectCount: 2, refs: [{ id: 'ตารางงวด-A901', n: 1, cur: 1 }, { id: 'ตารางงวด-A902', n: 1, cur: 1 }] }),
      prcCrRow({ id: 'cr2', member: 'สมาชิกตัวอย่าง ข', memberCode: 'M-90102', contract: 'ส-90102', period: '2569/10', cause: 'SCHEDULE_HOLD_MISMATCH', detail: 'ตารางสินเชื่อไม่ตรงกับรายการพักของสัญญา ใบออกตามตารางสินเชื่อแล้ว', withheld: 0, stillFound: 0, detectedIn: 'PREVIEW_MANUAL', refs: [{ id: 'ตารางงวด-B901', n: 1, cur: 1 }] }),
      prcCrRow({ id: 'cr3', member: 'สมาชิกตัวอย่าง ค', memberCode: 'M-90103', contract: 'ส-90103', period: '2569/10', cause: 'MULTI_LINE_IN_MONTH', mode: 'HOLD_FOR_REVIEW', detail: 'พบบรรทัดครบกำหนดในเดือนเดียวกัน 2 บรรทัด', fixable: true, cycleClosed: false, detectedIn: 'PREVIEW_MANUAL', refs: [{ id: 'ตารางงวด-C901', n: 2, cur: 1 }] }),
      prcCrRow({ id: 'cr4', member: 'สมาชิกตัวอย่าง ง', memberCode: 'M-90104', contract: 'ส-90104', period: '2569/08', cause: 'SCHEDULE_UNREADABLE', detail: 'อ่านตารางงวดของสัญญาไม่ได้', status: 'WAIVE_PENDING', waiveBy: 'A', waiveAt: '2026-11-12T10:15', waiveReason: 'สมาชิกตัวอย่างแจ้งว่าชำระด้วยวิธีอื่นแล้ว (ข้อมูลสาธิต)', fixable: true, detectCount: 3 }),
      prcCrRow({ id: 'cr5', member: 'สมาชิกตัวอย่าง จ', memberCode: 'M-90105', contract: 'ส-90105', period: '2569/09', cause: 'MULTI_LINE_IN_MONTH', mode: 'SUM_LINES', detail: 'รวมยอดบรรทัดในเดือนเดียวกันตามค่าตั้ง', withheld: 0, outOfScope: true, refs: [{ id: 'ตารางงวด-E901', n: 2, cur: 1 }] }),
      prcCrRow({ id: 'cr6', member: 'สมาชิกตัวอย่าง ฉ', memberCode: 'M-90106', contract: 'ส-90106', period: '2569/09', cause: 'MULTI_CURRENT_SCHEDULE', detail: 'พบตารางงวดที่เป็นแผนปัจจุบัน 2 ชุด', issueMode: 'CARRY', carryLocked: true, issueChosenBy: 'B', refs: [{ id: 'ตารางงวด-F901', n: 1, cur: 1 }, { id: 'ตารางงวด-F902', n: 1, cur: 1 }] }),
      prcCrRow({ id: 'cr7', member: 'สมาชิกตัวอย่าง ช', memberCode: 'M-90107', contract: 'ส-90107', period: '2569/07', cause: 'SCHEDULE_UNREADABLE', detail: 'อ่านตารางงวดของสัญญาไม่ได้', status: 'RESOLVED', closedBy: 'ระบบ', closedAt: '2026-11-05T07:00', issuedBill: 'ใบเรียกเก็บเดือนกรกฎาคม 2569 (ออกในรอบปกติ)', stillFound: 0 }),
      prcCrRow({ id: 'cr8', member: 'สมาชิกตัวอย่าง ซ', memberCode: 'M-90108', contract: 'ส-90108', period: '2569/06', cause: 'MULTI_CURRENT_SCHEDULE', detail: 'พบตารางงวดที่เป็นแผนปัจจุบัน 2 ชุด', status: 'WAIVED', closedBy: 'ผู้ตรวจ ข', closedAt: '2026-11-03T14:20', closeReason: 'สัญญาปิดแล้วในเดือนถัดมา ไม่ต้องเรียกเก็บ (ข้อมูลสาธิต)' }),
      prcCrRow({ id: 'cr9', member: 'สมาชิกตัวอย่าง ฌ', memberCode: 'M-90109', contract: 'ส-90109', period: '2569/10', cause: 'SCHEDULE_UNREADABLE', detail: 'อ่านตารางงวดของสัญญาไม่ได้', fixable: true })
    ];
  }
  var PRC_CR_MOVED = [
    { contract: 'ส-90201', member: 'สมาชิกตัวอย่าง ญ', kind: 'พักชำระ (ตัวอย่าง)', range: 'งวดเดือน กันยายน 2569 – ธันวาคม 2569', st: 'ร่าง' },
    { contract: 'ส-90202', member: 'สมาชิกตัวอย่าง ฎ', kind: 'พักชำระ (ตัวอย่าง)', range: 'งวดเดือน ตุลาคม 2569 – พฤศจิกายน 2569', st: 'รออนุมัติ' }
  ];
  function prcCrStatus(r) {
    if (r.status === 'OPEN') return ['ค้าง', 'pill warn'];
    if (r.status === 'WAIVE_PENDING') return ['รออนุมัติยกเว้น', 'pill warn'];
    if (r.status === 'RESOLVED') return [r.withheld ? 'ออกใบแล้ว' : 'แก้แล้ว', 'pill ok'];
    return ['ยกเว้น (ไม่ใช่การยกหนี้)', 'pill'];
  }
  function prcCrOpen(r) { return r.status === 'OPEN' || r.status === 'WAIVE_PENDING'; }
  function prcCrWho(r, code) { return PRC_CR_USERS[code] || code || '—'; }

  window.PrcCollectReviewQueuePage = function PrcCollectReviewQueuePage(props) {
    var onToast = props && props.onToast;
    var _r = React.useState(prcCrSeed), rows = _r[0], setRows = _r[1];
    var _s = React.useState('loading'), view = _s[0], setView = _s[1];
    var _t = React.useState('queue'), tab = _t[0], setTab = _t[1];
    var FLT0 = { status: 'OPENALL', cause: '', period: '', withheld: '', q: '', minAge: '', outOfScope: false };
    var _fl = React.useState(FLT0), flt = _fl[0], setFlt = _fl[1];
    var _fd = React.useState(FLT0), fd = _fd[0], setFd = _fd[1];
    var _x = React.useState({}), open = _x[0], setOpen = _x[1];
    var _d = React.useState(null), dlg = _d[0], setDlg = _d[1];
    var _dr = React.useState(''), reason = _dr[0], setReason = _dr[1];
    var _dm = React.useState(''), method = _dm[0], setMethod = _dm[1];
    var _de = React.useState(''), derr = _de[0], setDerr = _de[1];
    var _u = React.useState('B'), user = _u[0], setUser = _u[1];
    var _s33 = React.useState('TWO_STEP'), s33 = _s33[0], setS33 = _s33[1];
    var _s34 = React.useState('PENDING_DECISION'), s34 = _s34[0], setS34 = _s34[1];
    var _pv = React.useState(false), previewing = _pv[0], setPreviewing = _pv[1];
    React.useEffect(function () { var t = setTimeout(function () { setView('normal'); }, 400); return function () { clearTimeout(t); }; }, []);
    var canAct = user !== 'V', meName = PRC_CR_USERS[user];

    function patch(id, p) { setRows(function (rs) { return rs.map(function (r) { return r.id === id ? Object.assign({}, r, p) : r; }); }); }
    function begin(kind, row) { setDlg({ kind: kind, row: row }); setReason(''); setMethod(''); setDerr(''); }
    // ปิดกล่อง + ล้างข้อความแดงของกล่อง (ปุ่มยกเลิก · Esc · คลิกพื้นหลัง ใช้ฟังก์ชันเดียวกัน)
    function closeDlg() { setDlg(null); setDerr(''); setReason(''); setMethod(''); }
    React.useEffect(function () {
      if (!dlg) return undefined;
      function onKey(e) { if (e.key === 'Escape' || e.key === 'Esc') { e.preventDefault(); closeDlg(); } }
      document.addEventListener('keydown', onKey);
      return function () { document.removeEventListener('keydown', onKey); };
    }, [dlg]);
    function recheck(r) {
      patch(r.id, { lastChecked: prcCxNow(), stillFound: r.fixable ? 0 : 1, detectCount: r.detectCount + (r.fixable ? 0 : 1) });
      onToast && onToast(r.fixable ? 'ตรวจซ้ำแล้ว — ไม่พบเหตุแล้ว (รายการยังค้าง รอออกใบหรือปิด)' : 'ตรวจซ้ำแล้ว — ยังพบเหตุเดิม');
    }
    function preview() {
      setPreviewing(true);
      setTimeout(function () {
        var still = 0;
        setRows(function (rs) { return rs.map(function (r) { if (!prcCrOpen(r)) return r; if (!r.fixable) still++; return Object.assign({}, r, { lastChecked: prcCxNow(), stillFound: r.fixable ? 0 : 1, detectCount: r.detectCount + (r.fixable ? 0 : 1) }); }); });
        setPreviewing(false);
        onToast && onToast('ตรวจล่วงหน้าเสร็จแล้ว — ยังพบเหตุ ' + still + ' รายการ · ไม่ได้ออกใบและไม่ได้ขยับยอดใด ๆ');
      }, 700);
    }
    function confirm() {
      var r = dlg.row, k = dlg.kind, now = prcCxNow();
      var needReason = { close: 'กรุณาระบุเหตุผลที่ปิดรายการ', waive1: 'กรุณาระบุเหตุผลที่ปิดรายการ', waive2: 'กรุณาระบุเหตุผลที่ขอยกเว้น', reject: 'กรุณาระบุสาเหตุที่ไม่อนุมัติการยกเว้น' }[k];
      if (needReason && !reason.trim()) { setDerr(needReason); return; }
      if (k === 'close') patch(r.id, { status: 'RESOLVED', closedBy: meName, closedAt: now, closeReason: reason.trim() });
      if (k === 'waive1') patch(r.id, { status: 'WAIVED', closedBy: meName, closedAt: now, closeReason: reason.trim() });
      if (k === 'waive2') patch(r.id, { status: 'WAIVE_PENDING', waiveBy: user, waiveAt: now, waiveReason: reason.trim(), waiveReject: '', withdrawnBy: '' });
      if (k === 'approve') patch(r.id, { status: 'WAIVED', closedBy: meName, closedAt: now, closeReason: r.waiveReason });
      if (k === 'reject') patch(r.id, { status: 'OPEN', waiveReject: reason.trim() });
      if (k === 'withdraw') patch(r.id, { status: 'OPEN', withdrawnBy: user });
      if (k === 'issue') {
        if (!r.fixable) {  // ระบบตรวจซ้ำก่อน — ยังพบเหตุ → ปฏิเสธ
          patch(r.id, { lastChecked: now, detectCount: r.detectCount + 1 });
          setDerr('ตารางงวดของสัญญา ' + r.contract + ' ยังพบ "' + PRC_CR_CAUSE[r.cause] + '" สำหรับเดือน ' + prcCxPeriod(r.period) + ' — ยังออกใบไม่ได้ กรุณาแจ้งสินเชื่อแก้ก่อนแล้วตรวจซ้ำ');
          return;
        }
        var how = !r.cycleClosed ? 'REGULAR' : (s34 === 'PENDING_DECISION' ? method : s34);
        if (!how) { setDerr('กรุณาเลือกวิธีออกใบก่อนยืนยัน'); return; }
        var chosen = (r.cycleClosed && s34 === 'PENDING_DECISION') ? user : '';
        if (how === 'CARRY') patch(r.id, { lastChecked: now, stillFound: 0, issueMode: 'CARRY', carryLocked: true, issueChosenBy: chosen, status: 'OPEN' });
        else patch(r.id, { lastChecked: now, stillFound: 0, status: 'RESOLVED', closedBy: 'ระบบ', closedAt: now, issueMode: how, issueChosenBy: chosen, issuedBill: how === 'REGULAR' ? 'ใบเรียกเก็บเดือน ' + prcCxPeriod(r.period) + ' (ออกในรอบปกติ)' : 'ใบเพิ่ม ลำดับที่ 1 ของเดือน ' + prcCxPeriod(r.period) });
      }
      setDlg(null);
      onToast && onToast({ close: 'ปิดรายการเป็นแก้แล้ว', waive1: 'ยกเว้นรายการแล้ว (ไม่ใช่การยกหนี้)', waive2: 'ส่งคำขอยกเว้นให้ผู้อนุมัติอีกคนแล้ว', approve: 'อนุมัติการยกเว้นแล้ว', reject: 'ไม่อนุมัติการยกเว้น รายการกลับเป็นค้าง', withdraw: 'ถอนคำขอยกเว้นแล้ว รายการกลับเป็นค้าง', issue: 'ออกใบเฉพาะสัญญาเรียบร้อยแล้ว' }[k]);
    }

    var openRows = rows.filter(prcCrOpen);
    var oldest = openRows.slice().sort(function (a, b) { return a.period < b.period ? -1 : 1; })[0];
    var list = rows.filter(function (r) {
      var sOk = flt.status === 'ALL' || (flt.status === 'OPENALL' ? prcCrOpen(r) : r.status === flt.status);
      return sOk && (!flt.cause || r.cause === flt.cause) && (!flt.period || r.period === flt.period.trim()) && (!flt.withheld || String(r.withheld) === flt.withheld) &&
        (!flt.q || (r.memberCode + r.member + r.contract).indexOf(flt.q.trim()) >= 0) && (!flt.minAge || prcCxAge(r.period) >= Number(flt.minAge)) && (!flt.outOfScope || (r.outOfScope && prcCrOpen(r)));
    });
    var setF = function (k) { return function (e) { var v = e.target.type === 'checkbox' ? e.target.checked : e.target.value; setFd(function (o) { var n = Object.assign({}, o); n[k] = v; return n; }); }; };
    var state = view !== 'normal' ? view : (rows.length ? 'ok' : 'empty');

    function actions(r) {
      if (!canAct) return h('span', { className: 'muted' }, 'ดูอย่างเดียว');
      if (!prcCrOpen(r)) return h('span', { className: 'muted', style: { fontSize: 12 } }, 'รายการนี้ปิดแล้ว (แก้กลับไม่ได้)');
      var b = [], pend = r.status === 'WAIVE_PENDING', hold = s33 === 'PENDING_DECISION';
      b.push(prcCxBtn('ตรวจซ้ำ', function () { recheck(r); }, { key: 'rc' }));
      if (r.withheld) {
        b.push(prcCxBtn('ออกใบเฉพาะสัญญา', function () { begin('issue', r); }, { key: 'is', primary: true, disabled: r.carryLocked, title: r.carryLocked ? 'รายการนี้เลือกยกไปรวมใบรอบถัดไปแล้ว' : undefined }));
        if (!pend) b.push(prcCxBtn(s33 === 'TWO_STEP' ? 'ขอยกเว้น' : 'ยกเว้น', function () { begin(s33 === 'TWO_STEP' ? 'waive2' : 'waive1', r); }, { key: 'wv', disabled: hold, title: hold ? 'ค่าตั้งขั้นตอนยกเว้นยังไม่ได้ตัดสินใจ' : undefined }));
      } else b.push(prcCxBtn('ปิดเป็นแก้แล้ว', function () { begin('close', r); }, { key: 'cl' }));
      if (pend && user !== r.waiveBy) { b.push(prcCxBtn('อนุมัติยกเว้น', function () { begin('approve', r); }, { key: 'ap' })); b.push(prcCxBtn('ไม่อนุมัติ', function () { begin('reject', r); }, { key: 'rj' })); }
      if (pend && user === r.waiveBy) b.push(prcCxBtn('ถอนคำขอยกเว้น', function () { begin('withdraw', r); }, { key: 'wd' }));
      return h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: 4 } }, b,
        r.carryLocked ? h('div', { key: 'n1', className: 'muted', style: { fontSize: 11.5, width: '100%' } }, 'รายการนี้เลือกยกไปรวมใบรอบถัดไปแล้ว — ระบบจะออกบรรทัดให้ในรอบออกใบถัดไป ไม่ต้องสั่งออกใบอีก' + (pend ? ' (รออนุมัติยกเว้นอยู่ รอบถัดไปจะยังไม่ออกบรรทัดจนกว่ารายการกลับเป็นค้าง)' : '') + ' · ' + 'ยกเว้นได้ตามปกติ') : null,
        pend && user === r.waiveBy ? h('div', { key: 'n2', className: 'muted', style: { fontSize: 11.5, width: '100%' } }, 'รออนุมัติจากผู้ตรวจอีกคน (ผู้ขออนุมัติรายการของตนเองไม่ได้)') : null,
        r.withheld === 0 ? h('div', { key: 'n3', className: 'muted', style: { fontSize: 11.5, width: '100%' } }, 'ใบเดือนนี้ออกตามตารางสินเชื่อแล้ว — ไม่มีบรรทัดให้ออกใบเพิ่ม ถ้าตรวจแล้วถูกต้องให้ปิดเป็นแก้แล้วพร้อมเหตุผล') : null);
    }
    function detailRow(r) {
      var kv = function (k, v) { return h('div', { style: { minWidth: 220, marginBottom: 6 } }, h('div', { className: 'muted', style: { fontSize: 11.5 } }, k), h('div', null, v || '—')); };
      return h('tr', { key: r.id + 'x' }, h('td', { colSpan: 8, style: { background: 'var(--surface-muted, #FAFAFA)' } },
        h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: 18 } },
          kv('ข้อมูลที่พบ', r.detail), kv('ตรวจพบครั้งที่', r.detectCount), kv('พบเมื่อ', prcCxDT(r.detectedAt)), kv('ตรวจล่าสุด', prcCxDT(r.lastChecked)),
          kv('ตรวจพบใน', r.detectedIn === 'PREVIEW_MANUAL' ? 'สั่งตรวจล่วงหน้า' : 'รอบออกใบ'),
          r.cause === 'MULTI_LINE_IN_MONTH' ? kv('วิธีจัดการหลายบรรทัดที่ใช้', r.mode === 'SUM_LINES' ? 'รวมยอดบรรทัด' : 'พักไว้ให้ตรวจ') : null,
          kv('ผู้ปิด · เวลา', r.closedBy ? r.closedBy + ' · ' + prcCxDT(r.closedAt) : ''), kv('เหตุผลที่ปิด', r.closeReason), kv('ใบที่ออก', r.issuedBill),
          r.waiveBy ? kv('คำขอยกเว้นล่าสุด', prcCrWho(r, r.waiveBy) + ' · ' + prcCxDT(r.waiveAt) + ' · เหตุผล: ' + r.waiveReason) : null,
          r.waiveReject ? kv('สาเหตุที่ไม่อนุมัติการยกเว้นครั้งล่าสุด', r.waiveReject) : null,
          r.withdrawnBy ? kv('ถอนคำขอโดย', prcCrWho(r, r.withdrawnBy)) : null,
          r.issueMode === 'CARRY' ? kv('วิธีออกใบ', 'เลือกยกไปรวมใบรอบถัดไปแล้ว' + (r.issueChosenBy ? ' · ผู้เลือก ' + prcCrWho(r, r.issueChosenBy) : '')) : (r.issueMode === 'SUPPLEMENT' ? kv('วิธีออกใบ', 'ใบเพิ่มของเดือนเดิม' + (r.issueChosenBy ? ' · ผู้เลือก ' + prcCrWho(r, r.issueChosenBy) : '')) : null)),
        r.refs.length ? h('table', { className: 'tbl', style: { fontSize: 12, marginTop: 8, maxWidth: 640 } },
          h('thead', null, h('tr', null, h('th', null, 'รหัสตารางงวด'), h('th', null, 'จำนวนบรรทัดครบกำหนดในเดือน'), h('th', null, 'เป็นแผนปัจจุบันตอนตรวจ'))),
          h('tbody', null, r.refs.map(function (x, i) { return h('tr', { key: i }, h('td', null, x.id), h('td', null, x.n), h('td', null, x.cur ? 'ใช่' : 'ไม่')); }))) : null,
        r.refs.length ? h('div', { className: 'muted', style: { fontSize: 11.5, marginTop: 4 } }, 'รหัสตารางงวดคือรหัสแถวหัวตารางที่ระบบสินเชื่อสร้าง — ไม่ใช่เลขเวอร์ชัน ไม่บอกว่าชุดไหนใหม่กว่า') : null));
    }
    function queueTable() {
      if (state !== 'ok') return prcCxStateBox(state, 'ยังไม่มีรายการตรวจใบเรียกเก็บ', function () { setView('normal'); });
      if (!list.length) return h('div', { className: 'muted', style: { padding: 24, textAlign: 'center' } }, 'ไม่พบรายการตามตัวกรองที่เลือก');
      return h('div', { className: 'table-wrap', style: { overflowX: 'auto' } }, h('table', { className: 'tbl', style: { fontSize: 12.5 } },
        h('thead', null, h('tr', null, prcCxTh('', 30), prcCxTh('สมาชิก · สัญญา'), prcCxTh('เดือนของใบ', 110), prcCxTh('เหตุ'), prcCxTh('ไม่ออกบรรทัดของสัญญานี้ในใบ?', 150), prcCxTh('ยังพบเหตุ?', 110), prcCxTh('อายุค้าง', 70), prcCxTh('สถานะ', 130), prcCxTh('การกระทำ', 300))),
        h('tbody', null, list.map(function (r) {
          var st = prcCrStatus(r), isOpen = !!open[r.id];
          return [h('tr', { key: r.id },
            h('td', null, h('button', { className: 'btn sm', onClick: function () { var o = Object.assign({}, open); o[r.id] = !isOpen; setOpen(o); }, title: 'ดูรายละเอียด' }, isOpen ? '▾' : '▸')),
            h('td', null, r.member, h('div', { className: 'muted mono', style: { fontSize: 11.5 } }, r.memberCode + ' · ' + r.contract), r.outOfScope && prcCrOpen(r) ? h('div', { className: 'muted', style: { fontSize: 11 } }, 'สัญญาพ้นขอบเขตตรวจแล้ว') : null),
            h('td', null, prcCxPeriod(r.period)), h('td', null, PRC_CR_CAUSE[r.cause]),
            h('td', null, r.withheld ? 'ใช่ (ไม่ออกบรรทัดสัญญานี้)' : 'ไม่ (ออกใบตามตารางสินเชื่อ — ให้ตรวจยอด)'),
            h('td', null, r.stillFound ? 'ยังพบเหตุ' : 'ไม่พบเหตุแล้ว — รอออกใบ/ปิด'),
            h('td', null, prcCrOpen(r) ? prcCxAge(r.period) + ' เดือน' : '—'), h('td', null, h('span', { className: st[1] }, st[0])), h('td', null, actions(r))),
          isOpen ? detailRow(r) : null];
        }))));
    }
    function reportTab() {
      var sorted = openRows.slice().sort(function (a, b) { return prcCxAge(b.period) - prcCxAge(a.period); });
      var moved = PRC_CR_MOVED, mcount = moved.length;
      return h('div', null,
        h(window.PrcDsStats, { items: [
          { label: 'รายการค้างทั้งหมด', unit: 'รายการ', value: openRows.length, tone: openRows.length ? 'warn' : '' },
          { label: 'รออนุมัติยกเว้น', unit: 'รายการ', value: openRows.filter(function (r) { return r.status === 'WAIVE_PENDING'; }).length },
          { label: 'ไม่ออกบรรทัดในใบ', unit: 'รายการ', value: openRows.filter(function (r) { return r.withheld; }).length, tone: 'bad' },
          { label: 'ออกใบตามตารางสินเชื่อ', unit: 'รายการ', value: openRows.filter(function (r) { return !r.withheld; }).length },
          { label: 'สัญญาพ้นขอบเขตตรวจแล้ว', unit: 'รายการ', value: openRows.filter(function (r) { return r.outOfScope; }).length, tone: 'ok' }
        ] }),
        prcCxAlert('ไฟล์หักเงินต้นสังกัดสร้างจากใบที่ออกแล้วเท่านั้น — ตรวจรายการค้างข้างล่างก่อนส่งไฟล์ทุกครั้ง (รายการที่ไม่ออกบรรทัดจะไม่ถูกหักเงินในรอบนี้)'),
        h('div', { className: 'table-wrap' }, h('table', { className: 'tbl', style: { fontSize: 12.5 } },
          h('thead', null, h('tr', null, prcCxTh('สมาชิก · สัญญา'), prcCxTh('เดือนของใบ'), prcCxTh('เหตุ'), prcCxTh('ไม่ออกบรรทัด?'), prcCxTh('อายุค้าง', 80), prcCxTh('สถานะ', 140))),
          h('tbody', null, sorted.length ? sorted.map(function (r) { var st = prcCrStatus(r); return h('tr', { key: r.id }, h('td', null, r.member + ' · ' + r.contract), h('td', null, prcCxPeriod(r.period)), h('td', null, PRC_CR_CAUSE[r.cause]), h('td', null, r.withheld ? 'ใช่' : 'ไม่'), h('td', null, prcCxAge(r.period) + ' เดือน'), h('td', null, h('span', { className: st[1] }, st[0]))); })
            : h('tr', null, h('td', { colSpan: 6, className: 'muted', style: { textAlign: 'center', padding: 18 } }, 'ไม่มีรายการค้าง'))))),
        prcCxSec('รายการพักที่ย้ายมาจากระบบเดิมและยังไม่มีผล', [
          prcCxAlert('มีรายการพักที่ย้ายมาจากระบบเดิม ' + mcount + ' รายการของ ' + mcount + ' สัญญา ที่ยังไม่มีผล (ยังไม่อนุมัติ/ยังไม่บันทึกมีผล) — สัญญาเหล่านี้ยังถูกเรียกเก็บตามปกติในใบ กรุณาตรวจก่อนส่งไฟล์หักเงิน (เตือนเฉยๆ ไม่เปลี่ยนยอดใบ)'),
          h('div', { key: 'tb', className: 'table-wrap' }, h('table', { className: 'tbl', style: { fontSize: 12.5 } },
            h('thead', null, h('tr', null, prcCxTh('สัญญา'), prcCxTh('สมาชิก'), prcCxTh('ชนิดการพัก'), prcCxTh('งวดเริ่ม – สิ้นสุด'), prcCxTh('สถานะ', 100), prcCxTh('', 110))),
            h('tbody', null, moved.map(function (m, i) { return h('tr', { key: i }, h('td', null, m.contract), h('td', null, m.member), h('td', null, m.kind), h('td', null, m.range), h('td', null, m.st), h('td', null, prcCxBtn('ดูรายการพัก', function () { onToast && onToast('ไปที่หน้ารายการพักของสัญญา ' + m.contract); }))); }))))
        ], { marginTop: 12 }));
    }
    function dialog() {
      if (!dlg) return null;
      var r = dlg.row, k = dlg.kind, body = [], title = '', okLabel = 'ยืนยัน';
      var txt = function (t, key) { return h('p', { key: key, style: { margin: '6px 0', lineHeight: 1.6 } }, t); };
      var reasonBox = function (label) { return h('div', { key: 'rs' }, h('div', { className: 'muted', style: { fontSize: 12 } }, label + ' *'), h('textarea', { className: 'cfg-input', rows: 3, maxLength: 765, value: reason, onChange: function (e) { setReason(e.target.value); }, style: { width: '100%' } })); };
      var head = txt(r.member + ' · สัญญา ' + r.contract + ' · ใบเดือน ' + prcCxPeriod(r.period) + ' · ' + PRC_CR_CAUSE[r.cause], 'h');
      if (k === 'close') { title = 'ปิดเป็นแก้แล้ว'; body = [head, reasonBox('เหตุผลที่ปิดรายการ')]; }
      if (k === 'waive1' || k === 'waive2') {
        title = k === 'waive2' ? 'ขอยกเว้นการออกใบ' : 'ยกเว้นการออกใบ';
        body = [head, txt('ยกเว้นการออกใบงวดนี้ — ไม่ใช่การยกหนี้ สมาชิกจะไม่ถูกเรียกเก็บงวดนี้ผ่านระบบนี้' + (k === 'waive2' ? ' · ส่งให้ผู้อนุมัติอีกคนตัดสิน' : ''), 't'), reasonBox(k === 'waive2' ? 'เหตุผลที่ขอยกเว้น' : 'เหตุผลที่ปิดรายการ')];
      }
      if (k === 'approve') { title = 'อนุมัติการยกเว้น'; body = [head, txt('ผู้ขอ ' + prcCrWho(r, r.waiveBy) + ' เมื่อ ' + prcCxDT(r.waiveAt) + ' · เหตุผล: ' + r.waiveReason, 'q'), txt('อนุมัติแล้วรายการนี้จะปิดเป็น "ยกเว้น" (ไม่ใช่การยกหนี้) และแก้กลับไม่ได้', 'w')]; }
      if (k === 'reject') { title = 'ไม่อนุมัติการยกเว้น'; body = [head, reasonBox('สาเหตุที่ไม่อนุมัติการยกเว้น')]; }
      if (k === 'withdraw') { title = 'ถอนคำขอยกเว้น'; body = [head, txt('ถอนคำขอยกเว้นรายการนี้ใช่หรือไม่ รายการจะกลับเป็น "ค้าง" และขอยกเว้นใหม่ได้ภายหลัง', 'w')]; }
      if (k === 'issue') {
        title = 'ออกใบเฉพาะสัญญา'; okLabel = 'ยืนยันออกใบ';
        var fixed = r.cycleClosed && s34 !== 'PENDING_DECISION' ? s34 : method;
        body = [head];
        if (r.status === 'WAIVE_PENDING') body.push(txt('รายการนี้มีคำขอยกเว้นรออนุมัติ ผู้ขอ ' + prcCrWho(r, r.waiveBy) + ' เมื่อ ' + prcCxDT(r.waiveAt) + ' เหตุผล: ' + r.waiveReason, 'pw'));
        if (!r.cycleClosed) body.push(txt('รอบออกใบของเดือนนี้ยังไม่ปิด — ระบบจะออกบรรทัดของสัญญานี้ในใบรอบปกติ' + (r.status === 'WAIVE_PENDING' ? ' และคำขอยกเว้นจะสิ้นผล' : ''), 'n0'));
        else {
          body.push(txt('รอบออกใบของเดือนนี้ปิดแล้ว — เลือกวิธีออกใบ' + (s34 === 'PENDING_DECISION' ? ' (ค่าตั้งยังไม่ตัดสินใจ ผู้ตรวจเลือกเองและระบบบันทึกชื่อผู้เลือก)' : ' ตามค่าตั้ง'), 'n1'));
          body.push(h('div', { key: 'rd', style: { display: 'flex', flexDirection: 'column', gap: 6, margin: '6px 0' } },
            [['SUPPLEMENT', 'ออกเป็นใบเพิ่มของเดือนเดิม'], ['CARRY', 'ยกไปรวมในใบเดือนถัดไป (เป็นบรรทัดแยก)']].map(function (o) {
              return h('label', { key: o[0], style: { display: 'flex', gap: 8, fontSize: 13 } }, h('input', { type: 'radio', name: 'prc-cr-how', checked: fixed === o[0], disabled: s34 !== 'PENDING_DECISION', onChange: function () { setMethod(o[0]); } }), o[1]);
            })));
          if (r.status === 'WAIVE_PENDING' && fixed === 'SUPPLEMENT') body.push(txt('หากออกใบ คำขอจะสิ้นผล และสมาชิกจะถูกเรียกเก็บงวด ' + prcCxPeriod(r.period) + ' ในใบเพิ่มของเดือนเดิมทันที ยืนยันออกใบหรือไม่', 'g1'));
          if (r.status === 'WAIVE_PENDING' && fixed === 'CARRY') body.push(txt('หากเลือกยกไป คำขอจะสิ้นผล และงวด ' + prcCxPeriod(r.period) + ' จะไม่ถูกเรียกเก็บในรอบนี้ แต่จะถูกเรียกเก็บรวมในใบรอบออกใบถัดไป ยืนยันเลือกยกไปหรือไม่', 'g2'));
          if (fixed === 'CARRY') body.push(txt('เมื่อเลือกยกไปแล้วเปลี่ยนไม่ได้ และปุ่มออกใบของรายการนี้จะปิด (กันเรียกเก็บซ้ำ)', 'g3'));
        }
        body.push(txt('ระบบจะตรวจซ้ำก่อนออกใบ — ถ้ายังพบเหตุจะออกใบไม่ได้ · ยอดต้น/ดอกอ่านจากตารางสินเชื่อตอนออกใบ ไม่เพิ่มดอกเพราะออกช้า', 'rc'));
      }
      if (derr) body.push(h('div', { key: 'er', className: 'sr-error', style: { marginTop: 8 } }, prcCxIcon('info'), ' ', derr));
      return prcCxModal(title, body, [prcCxBtn('ยกเลิก', function (e) { if (e && e.stopPropagation) e.stopPropagation(); closeDlg(); }, { key: 'c' }), prcCxBtn(okLabel, confirm, { key: 'ok', primary: true })], closeDlg);
    }
    var sel = function (k, opts) { return h('select', { className: 'l2-select', value: fd[k], onChange: setF(k) }, opts.map(function (o) { return h('option', { key: o[0], value: o[0] }, o[1]); })); };
    return h('div', { className: 'prc-ds15', 'data-screen-label': 'คิวตรวจใบเรียกเก็บ' },
      prcCxHead({
        icon: 'receipt', title: 'คิวตรวจใบเรียกเก็บ',
        subtitle: 'ประมวลผลและจัดเก็บ · รายเดือน — สัญญาที่ระบบไม่ออกบรรทัดในใบเรียกเก็บเพราะตารางงวดสินเชื่อมีปัญหา',
        actions: [canAct ? prcCxBtn(previewing ? 'กำลังตรวจ…' : 'สั่งตรวจล่วงหน้า', preview, { key: 'pv', primary: true, disabled: previewing, icon: 'refresh' }) : null,
          prcCxBtn('ส่งออก Excel', function () { onToast && onToast('ส่งออกรายการเป็น Excel (สาธิต — ยังไม่สร้างไฟล์จริง)'); }, { key: 'ex' })]
      }),
      openRows.length ? prcCxAlert('มีรายการตรวจใบเรียกเก็บค้าง ' + openRows.length + ' รายการ (เก่าสุด ' + prcCxPeriod(oldest.period) + ') — สมาชิกยังไม่ถูกเรียกเก็บงวดที่เกี่ยวข้อง กรุณาตรวจก่อนจ่ายเงินเฉลี่ยคืนและก่อนส่งไฟล์หักเงิน') : null,
      s33 === 'PENDING_DECISION' ? prcCxAlert('ค่าตั้งขั้นตอนการยกเว้นยังไม่ได้ตัดสินใจ — ยังยกเว้นรายการไม่ได้ (ตรวจซ้ำ/ออกใบเฉพาะสัญญาได้) กรุณาให้ผู้ดูแลตั้งค่า', 'bad') : null,
      h(window.PrcDsTabs, { value: tab, onChange: setTab, tabs: [['queue', 'คิวตรวจ', openRows.length], ['report', 'รายงานตรวจล่วงหน้า']] }),
      tab === 'queue' ? h('div', null,
        prcCxSec('ค้นหา', h('div', { className: 'icr-strip', style: { flexWrap: 'wrap' } },
          prcCxFld('สถานะ', 230, sel('status', [['OPENALL', 'ค้าง (รวมที่รออนุมัติยกเว้น)'], ['OPEN', 'ค้างเฉพาะที่ยังไม่ขอยกเว้น'], ['WAIVE_PENDING', 'รออนุมัติยกเว้น'], ['RESOLVED', 'ออกใบแล้ว/แก้แล้ว'], ['WAIVED', 'ยกเว้น'], ['ALL', 'ทั้งหมด']])),
          prcCxFld('เหตุ', 250, sel('cause', [['', 'ทั้งหมด']].concat(Object.keys(PRC_CR_CAUSE).map(function (c) { return [c, PRC_CR_CAUSE[c]]; })))),
          prcCxFld('เดือนของใบ (พ.ศ./เดือน)', 150, h('input', { className: 'l2-input', value: fd.period, onChange: setF('period'), placeholder: 'เช่น 2569/09' })),
          prcCxFld('ไม่ออกบรรทัด', 150, sel('withheld', [['', 'ทั้งหมด'], ['1', 'ใช่'], ['0', 'ไม่ใช่']])),
          prcCxFld('สมาชิก/สัญญา', 190, h('input', { className: 'l2-input', value: fd.q, onChange: setF('q'), placeholder: 'รหัสสมาชิก ชื่อ หรือเลขสัญญา' })),
          prcCxFld('อายุค้างตั้งแต่ (เดือน)', 150, h('input', { className: 'l2-input', type: 'number', min: 0, value: fd.minAge, onChange: setF('minAge') })),
          h('label', { style: { alignSelf: 'flex-end', fontSize: 13, display: 'flex', gap: 6 } }, h('input', { type: 'checkbox', checked: fd.outOfScope, onChange: setF('outOfScope') }), 'เฉพาะสัญญาพ้นขอบเขตตรวจแล้ว'),
          h(window.PrcDsSearchBtns, { onSearch: function () { setFlt(fd); setOpen({}); }, onReset: function () { setFd(FLT0); setFlt(FLT0); setOpen({}); } })), { marginBottom: 12 }),
        prcCxSec('รายการตรวจ', queueTable())) : prcCxSec('รายงานตรวจล่วงหน้า', reportTab()),
      dialog());
  };
})();

// ───── setting-registry-113.js ─────
// ════════════════════════════════════════════════════════════════════
//  ระบบประมวลผลและจัดเก็บ › ค่าคงที่ › ทะเบียนค่าตั้ง   (SCR-113 · REQ-284 · GN-PRC-50)  [ข้อเสนอทีม — หน้าใหม่ที่ต้นแบบ SRC-034 ไม่มี]
//  แหล่ง: SCR ส่วนที่ 1 §6 · §6.1 · §6.3 · §6.4 (v0.19.17) · SA รอบ 8 §6.3.0 (ทะเบียน 41 แถว / 46 รายการ) · BR-PRC-087/104/131/132/138
//  จำนวน 46 รายการ = [ข้อสมมติ ทีมตัดสินตามคำสั่งผู้ใช้ 2026-11-16] · ชื่อไทยบนจอ/ชื่อค่า = [ข้อเสนอ ux] · ค่าเริ่มต้นตามป้ายแถว (ผู้ใช้ชี้ขาด/ผู้ใช้ตอบ/ทีมเสนอ) ไม่ใช่ยืนยันจากสหกรณ์
//  2026-12-21 ปรับให้เหลือ 15 แถว / 5 กลุ่ม (21 ธ.ค. ผู้ใช้สั่งถอด: ตัวคูณรายเดือน · ลำดับชำระหนี้เมื่อลาออก · ผู้อนุมัติหักเงินฝาก = ทำเป็น logic · โครงการที่ไม่นำดอกเบี้ย = ย้ายไประบบสินเชื่อ) ตามเอกสารแจ้งทีมออกแบบ ทะเบียนค่าตั้ง (แถวที่ติด off = เอาออกจากหน้า)
//  ต้นแบบ: ค่าที่แก้อยู่ในหน่วยความจำของหน้าเว็บ หายเมื่อรีเฟรช (ไม่ persist)
//  ตัวแปรที่หน้านี้เขียน (ให้หน้าอื่นอ่าน):
//    window.PRC_DAY_BASIS            'FIXED_365' | 'ACTUAL'
//    window.PRC_WITHDRAW_SETTINGS    { capPct, maxPerYear }   (รูปแบบที่ 391-PMB_USER.jsx อ่าน · ล้างค่า = '' → หน้าถอนหุ้นบล็อก)
//    window.PRC_SETTINGS             { รหัสค่าตั้ง: ค่าที่มีผล ณ วันนี้ } (ค่าอื่นทั้งหมด)
//  ไม่แตะไฟล์อื่น · Lead ต่อท้ายไฟล์ระบบและลงทะเบียนเส้นทาง/เมนูเอง
// ════════════════════════════════════════════════════════════════════
(function () {
  function h() { return React.createElement.apply(React, arguments); } //
  var G = '#237450', SOFT = '#eafef2', LINE = '#f0f0f0', SEED = '2000-01-01';
  var MON = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'];
  var DIM = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  var S_USER = 'ผู้ใช้ชี้ขาด — ยังไม่ใช่ยืนยันจากสหกรณ์', S_ANS = 'ผู้ใช้ตอบ — ยังไม่ใช่ยืนยันจากสหกรณ์', S_TEAM = 'ทีมเสนอ — รอสหกรณ์ยืนยัน';
  var GRP = ['(ย้ายไประบบผู้ดูแล — ไม่แสดง)', 'ปันผลและเฉลี่ยคืน', 'หุ้นและการสมัครสมาชิก', 'ชำระพิเศษและการหักชำระหนี้', 'การพักเรียกเก็บและผ่อนผัน', 'ใบเรียกเก็บ'];
  var NOCHG = 'ต้องมีค่าเสมอ — ล้างไม่ได้ แก้เป็นค่าใหม่ได้', PEND = 'ยังไม่ตัดสิน — ระบบใช้วิธีชั่วคราว ไม่บล็อกงานหลัก';
  var YN = [['Y', 'นับเป็นโควตา'], ['N', 'ไม่นับเป็นโควตา']];
  var FM = [['NONE', 'ไม่จ่าย'], ['NORMAL', 'จ่ายตามปกติ'], ['IF_SHARES_REMAIN', 'จ่ายเมื่อยังมีหุ้นเหลือ']];
  // ทางเลือกการปัดเศษ (17.12 ทะเบียนค่าตั้ง · 2026-12-18)
  var RND = [['CEIL_QUARTER', 'ปัดขึ้นเต็มสลึง'], ['FLOOR_QUARTER', 'ปัดลงเต็มสลึง'], ['HALF_RULE', 'ปัดตามเกณฑ์ 5/4 (เศษ 0–4 ปัดลง · 5–9 ปัดขึ้น ที่ทศนิยม 2 ตำแหน่ง)'], ['NONE', 'ไม่ปัด']];
  var MTYPES = [['N', 'สมาชิกสามัญ'], ['E', 'สมาชิกสมทบ สมทบพนักงาน'], ['R', 'สมาชิกสมทบ สมทบเครือญาติ']];  // สำรอง เมื่อไม่มีรายการจากค่าคงที่ระบบสมาชิก
  // ประเภทสมาชิกดึงจาก ค่าคงที่ระบบสมาชิก › ประเภทสมาชิก (window.pcMemberTypes ใน 452) → [รหัส, ชื่อ, เปิดใช้งาน] (ผู้ใช้ 22 ธ.ค. 2569)
  var mtypes = function () { var l = window.pcMemberTypes ? window.pcMemberTypes() : null; return l && l.length ? l.map(function (t) { return [t.code, t.name, t.enabled]; }) : MTYPES.map(function (t) { return [t[0], t[1], true]; }); };
  var S_DOC = 'ตามเอกสาร 17.12 ทะเบียนค่าตั้ง — ยังไม่ใช่ยืนยันจากสหกรณ์';

  // ── นิยามค่าตั้ง (เรียงตามกลุ่ม แล้วตามเลขแถวของ SA) · kind: list|int|pct|money|daymonth|set|bytype|scopecount · off = เอาออกจากหน้า (ยังเก็บนิยามไว้ให้โค้ดเดิมอ่าน) ──
  function D(id, code, grp, name, kind, o) { return Object.assign({ id: id, code: code, grp: grp, name: name, kind: kind, type: 'ก', blank: NOCHG }, o); }
  var DEFS = [
    D('3', 'DAY_BASIS', 0, 'ฐานวันที่ใช้คิดดอกเบี้ยต่อปี', 'list', { opts: [['FIXED_365', '365 วันทุกปี'], ['ACTUAL', 'ตามปฏิทินจริง (365 หรือ 366 วัน)']], def: 'FIXED_365', src: S_ANS, help: 'ใช้กับดอกเบี้ยรายวันของใบเรียกเก็บและการชำระพิเศษ · แบบตามปฏิทินจริงต้องให้ระบบสินเชื่อรองรับด้วย' , off: 'ย้ายไประบบผู้ดูแล' }),
    D('18.3', 'FISCAL_YEAR_START', 0, 'วันเริ่มปีบัญชี', 'daymonth', { def: { m: 1, d: 1 }, src: S_ANS, help: 'ตั้งคู่กับวันสิ้นปีบัญชี (บันทึกพร้อมกัน วันที่มีผลวันเดียว)' , off: 'ย้ายไประบบผู้ดูแล' }),
    D('18.4', 'FISCAL_YEAR_END', 0, 'วันสิ้นปีบัญชี', 'daymonth', { def: { m: 12, d: 31 }, src: S_ANS, help: 'ต้องเป็นวันก่อนวันเริ่มปีบัญชีถัดไป' , off: 'ย้ายไประบบผู้ดูแล' }),
    D('27', 'EXCESS_INTEREST_RATE_MODE', 0, 'อัตราดอกเบี้ยของส่วนเกินเมื่ออัตราเปลี่ยนกลางช่วง', 'list', { opts: [['RATE_AT_PAY_DATE', 'อัตราเดียว ณ วันจ่าย'], ['RATE_AT_THROUGH_DATE', 'อัตราเดียว ณ วันคิดดอกถึง'], ['SPLIT_BY_EFFECTIVE_DATE', 'แยกช่วงตามวันที่อัตรามีผล']], pend: true, src: S_TEAM, blank: PEND , off: 'ย้ายไประบบผู้ดูแล' }),
    D('4', 'DIVIDEND_BASE_MODE', 1, 'ฐานหุ้นที่ใช้คิดปันผล', 'list', { opts: [['H2', 'หุ้นยกมา + ที่ได้รับในปี']], def: 'H2', src: S_DOC, help: 'ใช้แบบเดียว: หุ้นยกมา + ที่ได้รับในปี' }),
    D('5', 'DIVIDEND_PERIOD_ATTRIBUTION', 1, 'การนับหุ้นเข้าปีปันผล', 'list', { opts: [['BY_PERIOD', 'นับตามงวดที่หัก'], ['BY_RECEIPT_DATE', 'นับตามวันที่รับเงิน']], def: 'BY_PERIOD', src: S_USER }),
    D('6', 'FORMER_MEMBER_DIVIDEND_MODE', 1, 'ปันผลของอดีตสมาชิก', 'list', { opts: FM, def: 'NONE', src: S_USER }),
    D('7', 'FORMER_MEMBER_REBATE_MODE', 1, 'เฉลี่ยคืนของอดีตสมาชิก', 'list', { opts: FM, def: 'NONE', src: S_USER }),
    D('8', 'DIVIDEND_SUSPEND_DEFAULT_COUNT', 1, 'จำนวนครั้งที่ผิดนัดส่งหุ้นแล้วงดปันผล', 'int', { type: 'ข', clear: true, unit: ' ครั้ง', blank: 'ไม่ใช้เกณฑ์งดปันผลจากการผิดนัดส่งหุ้น (ไม่เตือน)', src: S_TEAM , off: 'เอาออกตาม 17.12' }),
    D('9', 'DIVIDEND_MONTH_MULTIPLIER', 1, 'ตัวคูณรายเดือนของการคำนวณปันผล', 'set', { off: 'ทำเป็น logic ตามผู้ใช้ 21 ธ.ค.', setText: 'ยอดยกมา 12/12 · เดือนที่ n = (12 − n)/12 (ม.ค. 11/12 ถึง ธ.ค. 0/12) — 13 ช่อง', src: S_USER, help: 'ต้องแก้เป็นชุดครบ 13 ช่อง' }),
    D('11', 'DIVIDEND_ROUND_CARRY_IN', 1, 'การปัดเศษปันผลของหุ้นยกมา', 'list', { opts: RND, def: 'FLOOR_QUARTER', src: S_USER }),
    D('12', 'DIVIDEND_ROUND_MONTHLY', 1, 'การปัดเศษปันผลรายเดือน', 'list', { opts: RND, def: 'HALF_RULE', src: S_USER }),
    D('13', 'DIVIDEND_ROUND_TOTAL', 1, 'การปัดเศษปันผลของยอดรวม', 'list', { opts: RND, def: 'FLOOR_QUARTER', src: S_USER }),
    D('14', 'DIVIDEND_PAYOUT_SOURCE', 1, 'การปัดเศษยอดปันผลที่โอนจริง', 'list', { type: 'ข', clear: true, opts: RND, src: 'ยังไม่มีค่า', blank: 'ยังไม่ตั้ง' }),
    D('19', 'REBATE_EXCLUDED_PROJECT_LIST', 1, 'โครงการที่ไม่นำดอกเบี้ยเงินกู้มาคิดเฉลี่ยคืน', 'set', { off: 'ย้ายไประบบสินเชื่อ (ผู้ใช้สั่ง 21 ธ.ค.)', type: 'ข', setText: '', blank: 'ไม่ตัดโครงการใดออก (ผู้ดูแลตั้งตอนติดตั้ง)', help: 'เป็นรายการหลายแถว ต้องแก้เป็นชุด' }),
    D('25', 'HOLD_SHARE_MONTH_REBATE_TREATMENT', 1, 'เดือนที่หยุดเก็บค่าหุ้นโดยได้รับอนุมัติ — ผลต่อฐานเฉลี่ยคืน', 'list', { opts: [['NOT_COUNTED_AS_MISSED', 'ไม่ถือเป็นเดือนขาดส่ง'], ['TREAT_AS_MISSED', 'ถือเป็นเดือนที่ไม่ส่งหุ้น']], pend: true, src: S_TEAM, blank: 'ยืนยันผลเฉลี่ยคืนไม่ได้ ถ้าปีนั้นมีรายที่เข้าเงื่อนไข' , off: 'เอาออกตาม 17.12' }),
    D('26', 'ARREARS_INTEREST_REBATE_YEAR_BASIS', 1, 'ดอกเบี้ยค้างที่เก็บข้ามปี — นับเข้าฐานเฉลี่ยคืนของปีใด', 'list', { opts: [['PAID_YEAR', 'ปีที่ชำระ'], ['ACCRUED_PERIOD_YEAR', 'ปีของงวดที่ดอกเบี้ยเกิด']], def: 'PAID_YEAR', src: S_DOC, off: 'เอาออกตามเอกสารแจ้งทีมออกแบบ ทะเบียนค่าตั้ง 19 แถว' }),
    D('30', 'RESTRUCTURE_DEFAULT_SCOPE', 1, 'ขอบเขตงวดที่นับเป็นผิดนัด (เหตุงดเฉลี่ยคืนหลังปรับโครงสร้างหนี้)', 'list', { opts: [['WHOLE_YEAR', 'ทุกงวดของสัญญาในปีนั้น'], ['FROM_RESTRUCTURE_DATE', 'เฉพาะงวดตั้งแต่วันปรับโครงสร้าง']], def: 'FROM_RESTRUCTURE_DATE', src: S_ANS , off: 'เอาออกตาม 17.12' }),
    D('35', 'RESTRUCTURE_CANCELLED_3A_MODE', 1, 'ผลของการยกเลิกการปรับโครงสร้างหนี้ต่อเหตุงดเฉลี่ยคืน', 'list', { opts: [['MANUAL_REVIEW', 'ตรวจด้วยมือ ไม่ตัดอัตโนมัติ'], ['COUNTS_AS_3A', 'ผิดนัดช่วงที่ยังเป็นสัญญาปรับโครงสร้างยังเป็นเหตุงด'], ['NOT_3A', 'สัญญากลับเป็นปกติ ไม่เป็นเหตุงด']], pend: true, src: S_TEAM, blank: PEND , off: 'เอาออกตาม 17.12' }),
    D('36', 'PROJECT_DEPOSIT_DEFAULT_COUNTER_MODE', 1, 'ตัวนับผิดนัดของเงินฝากโครงการ', 'list', { opts: [['SEPARATE', 'นับแยกเป็นประเภทเงินฝากโครงการ'], ['MERGE_WITH_SHARE', 'รวมกับตัวนับผิดนัดหุ้น'], ['MERGE_WITH_LOAN', 'รวมกับตัวนับผิดนัดเงินกู้']], pend: true, src: S_TEAM, blank: PEND , off: 'ย้ายไประบบเงินฝาก' }),
    D('18.1', 'INITIAL_DEPOSIT', 2, 'เงินฝากแรกเข้า (แยกตามประเภทสมาชิก)', 'bytype', { colLabel: 'เงินฝากแรกเข้า', type: 'ข', clear: true, num: 'money', unit: ' บาท', src: 'ยังไม่มีค่า', blank: 'ยังไม่ตั้ง', help: 'ตั้งค่าแยกรายประเภทสมาชิก · ประเภทที่ยังว่าง = ยังไม่ได้ตั้ง' }),
    D('18.2', 'MIN_INSTALLMENTS_BEFORE_STOP', 2, 'จำนวนงวดก่อนหยุดส่งค่าหุ้น (แยกตามประเภทสมาชิก)', 'bytype', { num: 'int', def: { N: 180 }, unit: ' งวด', src: 'สมาชิกปกติ = ค่าเดิม · ประเภทอื่นรอสหกรณ์ให้ค่า', help: 'ตั้งค่าแยกรายประเภทสมาชิก · ประเภทที่ยังว่าง = ยังไม่ได้ตั้ง', off: 'เอาออกตามเอกสารแจ้งทีมออกแบบ ทะเบียนค่าตั้ง 19 แถว' }),
    D('37', 'SHARE_WITHDRAW_CAP_PCT', 2, 'เพดานถอนหุ้นกึ่งหนึ่ง (เปอร์เซ็นต์ของหุ้นที่ถอนได้)', 'pct', { type: 'ค', clear: true, unit: '%', src: S_ANS + ' · ยังไม่มีค่าที่ยืนยัน', blank: 'ยังไม่ตั้ง — บันทึกการถอนหุ้นกึ่งหนึ่งไม่ได้', help: 'ใช้ที่หน้าถอนหุ้นบางส่วน · ระบบอ่านค่าที่มีผล ณ วันที่ถอน (ไม่ใช่วันที่กดบันทึก)' , off: 'เอาออกชั่วคราว — ต้องคุยพี่ตาลก่อนตัดจาก TOR' }),
    D('38', 'SHARE_WITHDRAW_MAX_PER_YEAR', 2, 'จำนวนครั้งที่ถอนหุ้นได้ต่อปี', 'int', { type: 'ค', clear: true, unit: ' ครั้ง', src: 'รอสหกรณ์ให้ค่า', blank: 'ยังไม่ได้ตั้งจำนวนครั้งที่ถอนหุ้นได้ต่อปี — ตอนนี้บันทึกการถอนหุ้นกึ่งหนึ่งไม่ได้เลยจนกว่าจะตั้งค่า', help: 'ใช้ที่หน้าถอนหุ้นบางส่วน · ว่างจนกว่าสหกรณ์จะให้ค่า' , off: 'เอาออกชั่วคราว — ต้องคุยพี่ตาลก่อนตัดจาก TOR' }),
    D('40', 'REAPPLY_AFTER_RESIGN_YEARS', 2, 'สมัครใหม่หลังลาออก — จำนวนปี', 'int', { type: 'ข', clear: true, unit: ' ปี', src: 'ยังไม่มีค่า', blank: 'ยังไม่ตั้ง — ระบบจะไม่ตรวจระยะเวลาสมัครใหม่หลังลาออก เจ้าหน้าที่ต้องตรวจเอง' }),
    // 41 รวมเข้ากับ 40 แล้ว (17.12)
    D('42', 'MEMBER_CARD_FEE', 2, 'ค่าบัตรสมาชิกใหม่', 'money', { type: 'ข', clear: true, unit: ' บาท', src: 'รอสหกรณ์ให้ค่า', blank: 'ยังไม่ตั้ง — ระบบจะไม่สร้างรายการค่าบัตรให้ เจ้าหน้าที่ต้องเพิ่มเอง (ตั้ง 0.00 = ไม่เก็บค่าบัตร ไม่เตือน)', off: 'เอาออกตามเอกสารแจ้งทีมออกแบบ ทะเบียนค่าตั้ง 19 แถว' }),
    D('1', 'SPECIAL_PAY_ALLOC_MODE', 3, 'การนำยอดชำระพิเศษไปตัดหนี้', 'list', { opts: [['PRINCIPAL_ONLY', 'ตัดเงินต้นอย่างเดียว'], ['G01_ORDER', 'ตัดตามลำดับมาตรฐานของระบบ']], def: 'PRINCIPAL_ONLY', src: S_USER , off: 'เอาออกตาม 17.12 — ใช้ logic เดิม คิดตามวันที่ชำระ' }),
    D('2', 'ADJUST_BILLED_INTEREST', 3, 'การปรับดอกเบี้ยของใบเรียกเก็บที่ออกไปแล้ว', 'list', { opts: [['ADJUST_PENDING_APPROVAL', 'ปรับได้ แต่ต้องรออนุมัติ'], ['NO_ADJUST', 'ไม่ปรับ']], def: 'ADJUST_PENDING_APPROVAL', src: S_USER , off: 'เอาออกตาม 17.12' }),
    D('15', 'DEBT_SETTLEMENT_ORDER', 3, 'ลำดับการชำระหนี้เมื่อลาออก', 'set', { off: 'ทำเป็น logic ตามผู้ใช้ 21 ธ.ค.', setText: 'โอนหุ้น → หักเงินฝาก → โอนผู้ค้ำ', src: 'โน้ตผู้ใช้ 17 ธ.ค. 2569 — ยังไม่ใช่ยืนยันจากสหกรณ์', help: 'ต้องแก้เป็นชุดเรียงลำดับ' }),
    D('43', 'DEBT_PAYMENT_ROUNDING', 3, 'การปัดเศษชำระหนี้', 'list', { opts: RND, pend: true, src: 'แถวใหม่ตาม 17.12 — รอสหกรณ์เลือกค่า', blank: PEND, off: 'เอาออกตามเอกสารแจ้งทีมออกแบบ ทะเบียนค่าตั้ง 19 แถว' }),
    D('16', 'AUTO_FORM_ROUTE', 2, 'ใบคำขอเปลี่ยนแปลงงวดชำระค่าหุ้นที่ระบบสร้างให้เอง — บันทึกเองหรือรออนุมัติ', 'list', { type: 'ค', clear: true, opts: [['AUTO_POST', 'บันทึกอัตโนมัติ'], ['MANUAL_APPROVE', 'รอเจ้าหน้าที่อนุมัติ']], src: 'ยังไม่มีค่า · ย้ายจากกลุ่มชำระพิเศษ (17.12)', blank: 'ยังไม่ตั้ง — ระบบไม่สร้างใบอัตโนมัติ และแจ้งผู้ดูแล' }),
    D('17', 'AUTO_FORM_COUNTS_QUOTA', 2, 'เหมือนกัน — นับเป็นโควตาหรือไม่', 'list', { type: 'ค', clear: true, opts: YN, src: 'ยังไม่มีค่า · ย้ายตามข้อ 16 (17.12)', blank: 'ยังไม่ตั้ง — ระบบไม่สร้างใบอัตโนมัติ และแจ้งผู้ดูแล' }),
    D('21', 'DEPOSIT_DEDUCTION_APPROVER_BINDING', 3, 'ผู้อนุมัติการหักเงินฝากชำระหนี้', 'set', { off: 'ทำเป็น logic ตามผู้ใช้ 21 ธ.ค.', type: 'ค', setText: 'แผนกเงินฝาก', src: 'โน้ตผู้ใช้ 17 ธ.ค. 2569 · ผู้ใช้ 20 ธ.ค. 2569 — ยังไม่ใช่ยืนยันจากสหกรณ์', blank: 'รายการหักเงินฝากจะค้างรออนุมัติจนกว่าจะตั้งผู้อนุมัติ · ห้ามปิดผู้อนุมัติรายสุดท้าย', help: 'ผู้ทำรายการกับผู้อนุมัติต้องเป็นคนละคน · ต้องแก้เป็นชุด' }),
    D('44', 'DEPOSIT_CONSENT_FLAG', 3, 'ความยินยอมให้หักเงินฝาก', 'set', { setText: '', blank: 'ยังไม่ตั้ง — ไม่ทราบความยินยอม', link: 'deposit-consent-flag', src: 'ยังไม่มีค่า', help: 'ไม่มีแถว = ไม่ทราบความยินยอม · กด “ตั้งค่า” เพื่อจัดการรายประเภทสัญญา' }),
    D('20', 'HOLD_INTEREST_RULE_BY_PAUSE_KIND', 4, 'ดอกเบี้ยระหว่างการพักเรียกเก็บ', 'rowopt', { type: 'ข', clear: true, rows: [['PRINCIPAL', 'พักต้น'], ['BOTH', 'พักทั้งต้นและดอก']], opts: [['NORMAL', 'เก็บตามปกติ'], ['ACCRUE', 'ตั้งเป็นดอกเบี้ยค้าง']], src: 'ยังไม่มีค่า', blank: 'ยังไม่ตั้ง', help: 'เลือกวิธีคิดดอกเบี้ยของแต่ละชนิดการพัก (มี 2 ชนิด)' }),
    D('22.1', 'FORBEARANCE_MAX_MONTHS', 4, 'ผ่อนผัน — จำนวนเดือนสะสมสูงสุด (ตามประกาศ/โครงการ)', 'set', { setText: 'กำหนดรายโครงการ: ชื่อโครงการ + จำนวนเดือนสะสมสูงสุด', src: S_DOC, help: 'เพิ่มฟิลด์ “ชื่อโครงการ” ให้เมนูผ่อนผันเลือกใช้ · ต้องแก้เป็นชุดรายโครงการ', off: 'เอาออกตามเอกสารแจ้งทีมออกแบบ ทะเบียนค่าตั้ง 19 แถว' }),
    D('22.2', 'FORBEARANCE_MAX_TIMES', 4, 'ผ่อนผัน — จำนวนครั้งสูงสุด', 'scopecount', { unit: ' ครั้ง', scopes: [['YEAR', 'ภายในปี'], ['CONTRACT', 'ตลอดอายุสัญญา']], pend: true, src: S_DOC + ' · รอสหกรณ์ให้จำนวน', blank: PEND, help: 'เลือกขอบเขตการนับ (ภายในปี / ตลอดอายุสัญญา) และจำนวนครั้ง', off: 'เอาออกตามเอกสารแจ้งทีมออกแบบ ทะเบียนค่าตั้ง 19 แถว' }),
    D('22.3', 'FORBEARANCE_ENFORCE_LEVEL', 4, 'ผ่อนผัน — เมื่อเกินเพดาน', 'list', { opts: [['WARN_ON_FORM', 'เตือนที่หน้าใบคำขอผ่อนผัน']], def: 'WARN_ON_FORM', src: S_DOC, help: 'ระบบนี้เตือนเท่านั้น บันทึกต่อได้', off: 'เอาออกตามเอกสารแจ้งทีมออกแบบ ทะเบียนค่าตั้ง 19 แถว' }),
    D('23', 'STRETCH_TERM_PRINCIPAL_DESTINATION', 4, 'ยืดงวดควบคู่การพัก — ต้นที่พักไปชำระอย่างไร', 'list', { opts: [['SHIFT_MATURITY', 'เลื่อนวันครบกำหนดตามจำนวนเดือนที่พัก'], ['REDISTRIBUTE_INSTALLMENT', 'คงวันครบกำหนดเดิม เกลี่ยเพิ่มในยอดงวด'], ['BALLOON_AT_ORIGINAL_MATURITY', 'คงวันครบกำหนดเดิม เก็บเป็นก้อนท้าย'], ['OTHER_MANUAL', 'ผู้บันทึกกำหนดเอง']], pend: true, src: S_TEAM, blank: PEND , off: 'เอาออกตาม 17.12' }),
    D('24', 'STRETCH_TERM_ITEM_TYPE_MODE', 4, 'ประเภทรายการของการยืดงวดตอนผ่อนผัน', 'list', { opts: [['BY_PROJECT', 'ตามโครงการ'], ['RECORDER_CHOOSES', 'ผู้บันทึกเลือกเอง'], ['FORCE_FORBEARANCE', 'ถือเป็นผ่อนผันเสมอ'], ['FORCE_RESTRUCTURE', 'ถือเป็นปรับโครงสร้างหนี้เสมอ']], def: 'BY_PROJECT', src: S_DOC, off: 'เอาออกตามเอกสารแจ้งทีมออกแบบ ทะเบียนค่าตั้ง 19 แถว' }),
    D('28', 'ARREARS_PLAN_ENFORCE_LEVEL', 4, 'การบังคับกรอกแผนเก็บดอกค้างเดิม', 'list', { opts: [['BLOCK_APPROVAL', 'อนุมัติไม่ได้จนกว่าจะกรอกแผน'], ['WARN', 'เตือนแต่อนุมัติได้']], pend: true, src: S_TEAM, blank: PEND , off: 'เอาออกตาม 17.12' }),
    D('29', 'NEW_ARREARS_NO_PLAN_RULE', 4, 'ดอกค้างใหม่เมื่อไม่กรอกแผนเก็บ', 'list', { opts: [['LUMP_FIRST_BILL_AFTER_PAUSE', 'เก็บทั้งก้อนในใบแรกหลังพ้นช่วงพัก'], ['REQUIRE_PLAN', 'ต้องกรอกแผนก่อนอนุมัติ']], pend: true, src: S_TEAM, blank: PEND, off: 'เอาออกตามเอกสารแจ้งทีมออกแบบ ทะเบียนค่าตั้ง 19 แถว' }),
    D('32', 'PAUSE_APPROVAL_SCOPE', 4, 'รายการพักที่ต้องผ่านขั้นอนุมัติ', 'list', { opts: [['ARREARS_GROUP_ONLY', 'เฉพาะกลุ่มที่เกี่ยวกับดอกค้าง'], ['ALL_PAUSE_ITEMS', 'ทุกรายการพัก']], pend: true, src: S_TEAM, blank: PEND , off: 'เอาออกตาม 17.12' }),
    D('31', 'MULTI_LINE_IN_MONTH_MODE', 5, 'สัญญามีหลายบรรทัดครบกำหนดในเดือนเดียว', 'list', { opts: [['HOLD_FOR_REVIEW', 'ไม่เดา — ไม่ออกบรรทัดนั้น เข้าคิวให้ตรวจ'], ['SUM_LINES', 'รวมยอดทุกบรรทัด แล้วให้ตรวจก่อนออกใบ']], pend: true, src: S_TEAM, blank: PEND , off: 'เอาออกตาม 17.12 — ไม่เกิดขึ้นจริง' }),
    D('33', 'BILLING_CHECK_WAIVE_APPROVAL_MODE', 5, 'การยกเว้นรายการในคิวตรวจใบเรียกเก็บ', 'list', { opts: [['ONE_STEP', 'ผู้ตรวจปิดรายการเองได้ (ขั้นเดียว)'], ['TWO_STEP', 'ต้องมีผู้อนุมัติอีกคน (สองขั้น)']], pend: true, src: S_TEAM, blank: PEND, off: 'เอาออกตามเอกสารแจ้งทีมออกแบบ ทะเบียนค่าตั้ง 19 แถว' }),
    D('34', 'LATE_ISSUED_BILL_MODE', 5, 'ใบเรียกเก็บที่ออกซ้ำหลังปิดรอบของเดือนนั้นแล้ว', 'list', { opts: [['SUPPLEMENT_SAME_MONTH', 'ออกเป็นใบเพิ่มของเดือนเดิม'], ['CARRY_TO_NEXT_BILL', 'ยกไปรวมใบเดือนถัดไปเป็นบรรทัดแยก']], pend: true, src: S_TEAM, blank: PEND , flow: true, help: 'กด “ดู flow” เพื่อดูลำดับงานของแต่ละทางเลือก', off: 'เอาออกตามเอกสารแจ้งทีมออกแบบ ทะเบียนค่าตั้ง 19 แถว' }),
    D('39', 'BILLING_PROCESS_MODE', 5, 'รูปแบบประมวลผลเรียกเก็บ', 'list', { type: 'ค', clear: true, opts: [['ADVANCE_CUTOFF', 'ตัดยอดล่วงหน้า'], ['NO_ADVANCE_CUTOFF', 'ไม่ตัดยอดล่วงหน้า']], def: 'ADVANCE_CUTOFF', src: S_ANS, blank: 'ยังไม่ตั้ง — สั่งประมวลผลเรียกเก็บไม่ได้', help: 'ระบบอ่านค่าที่มีผล ณ วันประมวลผลของงวดตามปฏิทิน (ไม่ใช่วันที่กดสั่ง)' })
  ];
  var BYID = {};
  DEFS.forEach(function (d) { BYID[d.id] = d; });
  var VIS = DEFS.filter(function (d) { return !d.off; });   // แถวที่แสดงบนหน้า (off = เอาออก/ย้ายระบบ)

  // ── ตัวช่วย ──
  function p2(n) { return String(n).padStart(2, '0'); }
  function todayIso() { var t = new Date(); return t.getFullYear() + '-' + p2(t.getMonth() + 1) + '-' + p2(t.getDate()); }
  function be(iso) { if (!iso || iso <= SEED) return 'ตั้งต้นระบบ'; return iso.slice(8, 10) + '/' + iso.slice(5, 7) + '/' + (Number(iso.slice(0, 4)) + 543); }
  function money(n) { return Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function seedRows() {
    return DEFS.map(function (d) {
      var v = d.def, note = '';
      if (d.id === '3' && (window.PRC_DAY_BASIS === 'ACTUAL' || window.PRC_DAY_BASIS === 'FIXED_365')) v = window.PRC_DAY_BASIS;
      // 37: ไม่ดึงค่าสาธิตจากหน้าถอนหุ้นมาเป็นค่าตั้ง (ยังไม่มีค่าที่ผู้ใช้ตอบ)
      // 38: ไม่ดึงค่าสาธิตจากหน้าถอนหุ้นมาเป็นค่าตั้ง (ยังไม่มีค่าที่ผู้ใช้ตอบ)
      var r = { id: d.id, hist: [] };
      if (v !== undefined && !d.pend) r.hist.push({ v: v, eff: SEED, note: note, by: '', at: '' });
      return r;
    });
  }
  function curEntry(r) {
    var t = todayIso(), c = null;
    r.hist.forEach(function (e) { if (e.eff <= t) c = e; });
    return c;
  }
  function nextEntry(r) { var t = todayIso(), n = null; r.hist.forEach(function (e) { if (e.eff > t && !n) n = e; }); return n; }
  function valText(d, v) {
    if (v === null || v === undefined) return '';
    if (d.kind === 'list') { var o = d.opts.filter(function (x) { return x[0] === v; })[0]; return o ? o[1] : String(v); }
    if (d.kind === 'daymonth') return v.d + ' ' + MON[v.m - 1];
    if (d.kind === 'money') return money(v) + (d.unit || '');
    if (d.kind === 'rowopt') return d.rows.map(function (t) { var o = d.opts.filter(function (x) { return x[0] === (v || {})[t[0]]; })[0]; return t[1] + ': ' + (o ? o[1] : '—'); }).join(' · ');
    if (d.kind === 'bytype') {  // แสดงเฉพาะประเภทที่ตั้งค่าแล้ว · เกิน 3 ประเภทสรุปเป็นจำนวน
      var bt = mtypes(), has = function (x) { return !(x === undefined || x === '' || x === null); };
      var setT = bt.filter(function (t) { return has(v[t[0]]); }), onN = bt.filter(function (t) { return t[2]; }).length;
      var one = function (t) { var x = v[t[0]]; return t[1] + ' ' + (d.num === 'money' ? money(x) : x) + (d.unit || ''); };
      return setT.length <= 3 ? setT.map(one).join(' · ') : 'ตั้งแล้ว ' + setT.length + ' จาก ' + onN + ' ประเภท · ' + setT.slice(0, 2).map(one).join(' · ') + ' …';
    }
    if (d.kind === 'scopecount') { var sc = d.scopes.filter(function (x) { return x[0] === v.scope; })[0]; return (sc ? sc[1] : v.scope) + ' · ' + v.n + (d.unit || ''); }
    return v + (d.unit || '');
  }
  // สถานะ: set = ตั้งค่าแล้ว · pending = รอตัดสินใจ (แสดงค่าที่ทีมเสนอ) · blank = ยังไม่ได้ตั้งค่า
  function statusOf(d, r) {
    if (d.kind === 'set') return d.pend ? 'pending' : d.setText ? 'set' : 'blank';
    var e = curEntry(r);
    if (e) return e.v === null || e.v === undefined ? 'blank' : 'set';
    return d.pend && !r.hist.length ? 'pending' : 'blank';
  }
  function curVal(d, rows) { var r = rows.filter(function (x) { return x.id === d.id; })[0]; var e = r && curEntry(r); return e ? e.v : null; }
  function syncWin(rows) {
    var m = {};
    DEFS.forEach(function (d) { if (d.kind !== 'set') { var v = curVal(d, rows); if (v !== null && v !== undefined) m[d.code] = v; } });
    window.PRC_SETTINGS = m;
    window.PRC_DAY_BASIS = m.DAY_BASIS || 'FIXED_365';
    // ไม่ส่งเพดาน/จำนวนครั้งถอนหุ้นไปหน้าถอนหุ้นแล้ว — หน้าถอนหุ้นใช้เพดาน 50% คงที่ ไม่ตรวจจำนวนครั้ง (สรุปรายการปรับ design 21 ธ.ค. 2569 ส่วน ค ข้อ 3)
  }
  function parseVal(d, raw) {
    var s = String(raw === null || raw === undefined ? '' : raw).trim(), n = Number(s);
    if (d.kind === 'list') return d.opts.some(function (o) { return o[0] === s; }) ? { v: s } : { err: 'กรุณาเลือกค่าของ “' + d.name + '”' };
    if (d.kind === 'int') return /^\d+$/.test(s) && n >= 1 ? { v: n } : { err: d.name + ' ต้องเป็นจำนวนเต็มตั้งแต่ 1 ขึ้นไป' };
    if (d.kind === 'pct') return /^\d+(\.\d{1,2})?$/.test(s) && n > 0 && n <= 100 ? { v: n } : { err: d.name + ' ต้องมากกว่า 0 และไม่เกิน 100 (ทศนิยมไม่เกิน 2 ตำแหน่ง)' };
    if (d.kind === 'money') return /^\d+(\.\d{1,2})?$/.test(s) && n >= (d.minPos ? 0.01 : 0) ? { v: n } : { err: d.name + (d.minPos ? ' ต้องมากกว่า 0.00' : ' ต้องเป็นจำนวนเงินตั้งแต่ 0.00 ขึ้นไป') };
    if (d.kind === 'bytype') {
      var out = {}, any = false, bad = '';
      mtypes().forEach(function (t) { var x = String((raw || {})[t[0]] === undefined ? '' : raw[t[0]]).trim(); if (!x) return; var q = parseVal({ kind: d.num, name: d.name + ' (' + t[1] + ')', minPos: d.minPos }, x); if (q.err) bad = bad || q.err; else { out[t[0]] = q.v; any = true; } });
      return bad ? { err: bad } : any ? { v: out } : { err: 'กรุณาระบุค่าอย่างน้อย 1 ประเภทสมาชิก' };
    }
    if (d.kind === 'rowopt') {
      var ro = {}, rbad = '';
      d.rows.forEach(function (t) { var x = String((raw || {})[t[0]] === undefined ? '' : raw[t[0]]); if (!d.opts.some(function (o) { return o[0] === x; })) rbad = rbad || 'กรุณาเลือกวิธีคิดดอกเบี้ยของ “' + t[1] + '”'; else ro[t[0]] = x; });
      return rbad ? { err: rbad } : { v: ro };
    }
    if (d.kind === 'scopecount') {
      var sc = (raw || {}).scope, nn = String((raw || {}).n === undefined ? '' : raw.n).trim();
      if (!sc) return { err: 'กรุณาเลือกขอบเขตการนับ' };
      return /^\d+$/.test(nn) && Number(nn) >= 1 ? { v: { scope: sc, n: Number(nn) } } : { err: 'จำนวนครั้งต้องเป็นจำนวนเต็มตั้งแต่ 1 ขึ้นไป' };
    }
    return { err: 'ค่าไม่ถูกต้อง' };
  }
  function prevDay(m, d) { var t = new Date(Date.UTC(2023, m - 1, d)); t.setUTCDate(t.getUTCDate() - 1); return { m: t.getUTCMonth() + 1, d: t.getUTCDate() }; }
  function addEntry(r, e) {
    var hist = r.hist.slice(), last = hist[hist.length - 1];
    if (last && last.eff === e.eff) hist[hist.length - 1] = Object.assign({}, e, { before: last.before !== undefined ? last.before : last.v, inplace: true });
    else hist.push(e);
    return { id: r.id, hist: hist };
  }
  function lastEff(r) { var l = r.hist[r.hist.length - 1]; return l && l.eff > SEED ? l.eff : ''; }

  // ── ส่วนประกอบย่อย ──
  // ตาราง/หน้าต่างแบบเดียวกับเมนูค่าคงที่อื่น (ปรับตาม DS ระบบประมวลผล 2026-12-14)
  var TH = { textAlign: 'left', fontWeight: 600, fontSize: 12, padding: '9px 10px', borderBottom: '1px solid ' + LINE, color: 'rgba(0,0,0,.88)', whiteSpace: 'nowrap' };
  var TD = { padding: '10px', borderBottom: '1px solid ' + LINE, verticalAlign: 'middle', fontSize: 13 };
  var INP = { width: '100%', height: 32, padding: '0 10px', border: '1px solid #d9d9d9', borderRadius: 4, fontFamily: 'inherit', fontSize: 13, boxSizing: 'border-box' };
  var MUT = { fontSize: 11.5, color: 'rgba(0,0,0,.55)', lineHeight: 1.5, marginTop: 3 };
  function Fld(label, req, child) { return h('div', null, h('label', { style: { display: 'block', fontSize: 12, fontWeight: 400, color: 'rgba(0,0,0,.65)', marginBottom: 5 } }, label, req ? h('span', { style: { color: '#cf1322' } }, ' *') : null), child); }
  var mdBackdropDown = false;   // จำว่ากดเมาส์ลงที่พื้นหลังหรือไม่ (ลากเลือกข้อความจากช่องกรอกไปปล่อยนอกกล่อง ต้องไม่ปิดกล่อง)
  // DS popup ฟอร์ม M 560 · สูงไม่เกิน 85% ของจอ เนื้อหาเลื่อน หัว/ปุ่มอยู่กับที่ (2026-12-22)
  function Modal(title, sub, body, foot, onClose) {
    return h('div', { style: { position: 'fixed', inset: 0, background: 'rgba(0,0,0,.45)', zIndex: 900, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }, onMouseDown: function (e) { mdBackdropDown = (e.target === e.currentTarget); }, onClick: function (e) { var ok = mdBackdropDown && e.target === e.currentTarget; mdBackdropDown = false; if (ok && onClose) onClose(e); } },
      h('div', { role: 'dialog', 'aria-modal': 'true', onClick: function (e) { e.stopPropagation(); }, style: { width: 560, maxWidth: '100%', maxHeight: '85vh', display: 'flex', flexDirection: 'column', background: '#fff', borderRadius: 8, boxShadow: '0 6px 24px rgba(0,0,0,.18)', overflow: 'hidden' } },
        h('div', { style: { display: 'flex', alignItems: 'center', gap: 12, padding: '16px 24px', borderBottom: '1px solid ' + LINE, flexShrink: 0 } },
          h('span', { style: { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 34, height: 34, borderRadius: 9999, background: SOFT, color: G, flexShrink: 0 } }, window.Icon ? h(window.Icon, { name: 'edit', size: 15 }) : null),
          h('div', { style: { flex: 1, minWidth: 0 } }, h('h2', { style: { margin: 0, fontSize: 16, fontWeight: 600, color: 'rgba(0,0,0,.88)' } }, title), sub ? h('div', { style: { fontSize: 12, color: 'rgba(0,0,0,.55)', marginTop: 2 } }, sub) : null),
          h('button', { type: 'button', 'aria-label': 'ปิด', title: 'ปิด', onClick: onClose, style: { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 28, height: 28, border: 'none', background: 'transparent', borderRadius: 4, color: 'rgba(0,0,0,.45)', cursor: 'pointer', flexShrink: 0 } }, window.Icon ? h(window.Icon, { name: 'close', size: 16 }) : '×')),
        h('div', { style: { padding: 24, display: 'grid', gap: 14, overflowY: 'auto', flex: '1 1 auto', minHeight: 0 } }, body),
        foot ? h('div', { style: { display: 'flex', justifyContent: 'flex-end', gap: 8, padding: '12px 24px', borderTop: '1px solid ' + LINE, background: '#fafafa', flexShrink: 0 } }, foot) : null));
  }
  function Alert(kind, text) {
    var c = kind === 'bad' ? ['#fff2f0', '#ffccc7', '#cf1322'] : kind === 'warn' ? ['#fffbe6', '#ffe58f', '#ad6800'] : ['#e6f4ff', '#91caff', 'rgba(0,0,0,.75)'];
    return h('div', { role: kind === 'bad' ? 'alert' : 'note', style: { background: c[0], border: '1px solid ' + c[1], color: c[2], borderRadius: 4, padding: '8px 12px', fontSize: 12.5, lineHeight: 1.55 } }, text);
  }

  // ── ป๊อปอัปแก้ไข ──
  function EditDlg(p) {
    var d = p.def, fiscal = d.kind === 'daymonth', rowOf = function (id) { return p.rows.filter(function (x) { return x.id === id; })[0]; };
    var r = rowOf(d.id), cv = curVal(d, p.rows);
    var st = fiscal ? curVal(BYID['18.3'], p.rows) : null, en = fiscal ? curVal(BYID['18.4'], p.rows) : null;
    var obj = d.kind === 'bytype' || d.kind === 'scopecount' || d.kind === 'rowopt';
    var _v = React.useState(obj ? Object.assign(d.kind === 'scopecount' ? { scope: '', n: '' } : {}, cv || {}) : !fiscal && d.kind !== 'list' ? (cv === null || cv === undefined ? '' : String(cv)) : (cv === null || cv === undefined ? '' : cv)), v = _v[0], setV = _v[1];
    var setK = function (k, x) { var n = Object.assign({}, v); n[k] = x; setV(n); setErr(''); };
    var _f = React.useState({ sm: st ? st.m : 1, sd: st ? st.d : 1, em: en ? en.m : 12, ed: en ? en.d : 31 }), f = _f[0], setF = _f[1];
    var _e = React.useState(todayIso()), eff = _e[0], setEff = _e[1];
    var _n = React.useState(''), note = _n[0], setNote = _n[1];
    var _r = React.useState(''), err = _r[0], setErr = _r[1];
    var floor = fiscal ? [lastEff(rowOf('18.3')), lastEff(rowOf('18.4'))].sort().pop() : lastEff(r);
    function setFs(k, x) { var n = Object.assign({}, f); n[k] = Number(x); setF(n); setErr(''); }
    function save() {
      if (!eff) return setErr('กรุณาเลือกวันที่มีผล');
      if (floor && eff < floor) return setErr('วันที่มีผลต้องไม่ก่อนวันที่มีผลของค่าล่าสุด (' + be(floor) + ')');
      var meta = { eff: eff, note: note.trim(), by: (window.LOGIN_USER && window.LOGIN_USER.name) || 'ผู้ดูแลระบบ', at: todayIso() };
      if (fiscal) {
        if (!(f.sd >= 1 && f.sd <= DIM[f.sm - 1] && f.ed >= 1 && f.ed <= DIM[f.em - 1])) return setErr('วัน/เดือนที่ระบุไม่มีในปฏิทิน (เช่น 31 เมษายน · 31 มิถุนายน · 30 กุมภาพันธ์)');
        var pd = prevDay(f.sm, f.sd), okEnd = (f.em === pd.m && f.ed === pd.d) || (f.sm === 3 && f.sd === 1 && f.em === 2 && f.ed === 29);
        if (!okEnd) return setErr('วันสิ้นปีบัญชีต้องเป็นวันก่อนวันเริ่มปีบัญชีถัดไป (เริ่ม ' + f.sd + ' ' + MON[f.sm - 1] + ' → สิ้นสุดต้องเป็น ' + pd.d + ' ' + MON[pd.m - 1] + ')');
        if (Number(eff.slice(5, 7)) !== f.sm || Number(eff.slice(8, 10)) !== f.sd) return setErr('วันที่มีผลต้องตรงกับวันเริ่มปีบัญชีตามที่ตั้งใหม่ (' + f.sd + ' ' + MON[f.sm - 1] + ')');
        return p.onSave([{ id: '18.3', v: { m: f.sm, d: f.sd } }, { id: '18.4', v: { m: f.em, d: f.ed } }], meta, 'ปีบัญชี');
      }
      var q = parseVal(d, v);
      if (q.err) return setErr(q.err);
      p.onSave([{ id: d.id, v: q.v }], meta, d.name);
    }
    var ctl;
    if (fiscal) {
      var mSel = function (k, val) { return h('select', { className: 'cfg-input', style: INP, value: val, onChange: function (e) { setFs(k, e.target.value); } }, MON.map(function (m, i) { return h('option', { key: i, value: i + 1 }, m); })); };
      var dSel = function (k, val, mo) { return h('select', { className: 'cfg-input', style: INP, value: val, onChange: function (e) { setFs(k, e.target.value); } }, Array.from({ length: 31 }, function (_, i) { return h('option', { key: i, value: i + 1 }, i + 1); })); };
      ctl = h('div', { style: { display: 'grid', gridTemplateColumns: '1fr 90px 1fr 90px', gap: 10 } }, Fld('เดือนที่เริ่มปีบัญชี', true, mSel('sm', f.sm)), Fld('วันที่', true, dSel('sd', f.sd)), Fld('เดือนที่สิ้นปีบัญชี', true, mSel('em', f.em)), Fld('วันที่', true, dSel('ed', f.ed)));
    } else if (d.kind === 'bytype') {
      // ตาราง 2 คอลัมน์: ประเภทสมาชิก | ค่า · ดึงรายการจากค่าคงที่ระบบสมาชิก · หลายประเภท = ตารางเลื่อนในกรอบ (หัวตารางค้าง)
      var allT = mtypes().filter(function (t) { return t[2] || (v[t[0]] !== undefined && v[t[0]] !== ''); });
      var nSet = allT.filter(function (t) { return v[t[0]] !== undefined && String(v[t[0]]).trim() !== ''; }).length;
      var listT = allT;  // ไม่มีช่องค้นหา (ผู้ใช้ 22 ธ.ค. 2569)
      var TH2 = { position: 'sticky', top: 0, zIndex: 1, background: '#fafafa', textAlign: 'left', padding: '8px 12px', fontWeight: 600, fontSize: 13, color: 'rgba(0,0,0,.65)', borderBottom: '1px solid #f0f0f0' };
      var TD2 = { padding: '6px 12px', borderBottom: '1px solid #f0f0f0', fontSize: 13, verticalAlign: 'middle' };
      ctl = h('div', null,
        h('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 8, flexWrap: 'wrap' } },
          h('span', { style: { fontSize: 12, color: 'rgba(0,0,0,.45)' } }, 'ประเภทสมาชิกดึงจาก ค่าคงที่ระบบสมาชิก › ประเภทสมาชิก'),
          h('span', { style: { fontSize: 12, color: 'rgba(0,0,0,.65)' } }, 'ตั้งแล้ว ' + nSet + ' จาก ' + allT.length + ' ประเภท')),
        h('div', { style: { border: '1px solid #f0f0f0', borderRadius: 8, maxHeight: 288, overflowY: 'auto' } },
          h('table', { style: { width: '100%', borderCollapse: 'collapse' } },
            h('thead', null, h('tr', null, h('th', { style: TH2 }, 'ประเภทสมาชิก'), h('th', { style: Object.assign({}, TH2, { width: 190, textAlign: 'right' }) }, (d.colLabel || 'ค่า') + (d.unit ? ' (' + d.unit.trim() + ')' : '')))),
            h('tbody', null, listT.length ? listT.map(function (t) {
              return h('tr', { key: t[0] },
                h('td', { style: TD2 }, h('span', { style: { fontFamily: '"IBM Plex Mono", ui-monospace, monospace', fontSize: 12, color: 'rgba(0,0,0,.45)', marginRight: 8 } }, t[0]), t[1],
                  t[2] ? null : h('span', { className: 'pill neutral', style: { marginLeft: 8 } }, 'ปิดใช้งาน')),
                h('td', { style: TD2 }, h('input', { className: 'cfg-input', 'aria-label': (d.colLabel || 'ค่า') + ' ' + t[1], style: Object.assign({}, INP, { textAlign: 'right' }), inputMode: 'decimal', value: v[t[0]] === undefined ? '' : String(v[t[0]]), placeholder: 'ยังไม่ตั้ง', onChange: function (e) { setK(t[0], e.target.value); } })));
            }) : h('tr', null, h('td', { colSpan: 2, style: Object.assign({}, TD2, { textAlign: 'center', color: 'rgba(0,0,0,.45)', padding: 20 }) }, 'ไม่พบข้อมูล'))))));
    } else if (d.kind === 'scopecount') {
      ctl = h('div', { style: { display: 'grid', gridTemplateColumns: 'minmax(0, 2fr) minmax(0, 1fr)', gap: 14 } },
        Fld('ขอบเขตการนับ', true, h('select', { className: 'cfg-input', style: INP, value: v.scope, onChange: function (e) { setK('scope', e.target.value); } }, h('option', { value: '' }, '— เลือกค่า —'), d.scopes.map(function (o) { return h('option', { key: o[0], value: o[0] }, o[1]); }))),
        Fld('จำนวนครั้ง', true, h('input', { className: 'cfg-input', style: INP, inputMode: 'numeric', value: v.n === undefined ? '' : String(v.n), onChange: function (e) { setK('n', e.target.value); } })));
    } else if (d.kind === 'rowopt') {
      ctl = h('div', { style: { display: 'grid', gap: 14 } }, d.rows.map(function (t) { return h('div', { key: t[0] }, Fld('ชนิดการพัก: ' + t[1] + ' — วิธีคิดดอกเบี้ย', true, h('select', { className: 'cfg-input', style: INP, value: v[t[0]] || '', onChange: function (e) { setK(t[0], e.target.value); } }, h('option', { value: '' }, '— เลือกค่า —'), d.opts.map(function (o) { return h('option', { key: o[0], value: o[0] }, o[1]); })))); }));
    } else if (d.kind === 'list') {
      ctl = Fld('ค่า', true, h('select', { className: 'cfg-input', style: INP, value: v, onChange: function (e) { setV(e.target.value); setErr(''); } }, h('option', { value: '' }, '— เลือกค่า —'), d.opts.map(function (o) { return h('option', { key: o[0], value: o[0] }, o[1]); })));
    } else {
      ctl = Fld('ค่า' + (d.unit ? ' (' + d.unit.trim() + ')' : ''), true, h('input', { className: 'cfg-input', style: INP, inputMode: 'decimal', value: v, autoFocus: true, onChange: function (e) { setV(e.target.value); setErr(''); } }));
    }
    var lastE = r.hist[r.hist.length - 1];
    var body = [
      h('div', { key: 'last', style: { display: 'flex', alignItems: 'center', gap: 8, padding: '8px 12px', border: '1px solid #1677ff', borderRadius: 4, background: '#e6f4ff', fontSize: 12.5, color: 'rgba(0,0,0,.65)', lineHeight: 1.5 } },
        window.Icon ? h(window.Icon, { name: 'info', size: 13 }) : null,
        lastE && lastE.by ? h('span', null, 'แก้ไขล่าสุดโดย ', h('b', null, lastE.by), ' เมื่อ ', h('b', null, be(lastE.at))) : h('span', null, 'ยังไม่เคยแก้ไข — ใช้', h('b', null, lastE ? 'ค่าตั้งต้นของระบบ' : 'ค่าว่าง (รอตัดสินใจ)'))),
      d.pend && !r.hist.length ? Alert('warn', 'ค่านี้ยังรอตัดสินใจ — ยังไม่มีค่าที่ผู้ใช้ตอบ (เลือกค่าแล้วบันทึกเพื่อตั้งค่าจริง)') : null,
      d.help ? h('div', { style: MUT }, d.help) : null, ctl,
      Fld('วันที่มีผล', true, h('input', { type: 'date', className: 'cfg-input', style: INP, value: eff, min: floor || undefined, onChange: function (e) { setEff(e.target.value); setErr(''); } })),
      h('div', { style: MUT }, 'ระบบใช้ค่าที่มีผล ณ วันที่ของรายการที่นำค่าไปใช้ — ไม่ใช่วันที่กดบันทึก · ถ้าวันที่มีผลเท่ากับค่าล่าสุด จะแก้ในที่พร้อมเก็บประวัติก่อน-หลัง'),
      Fld('หมายเหตุ', false, h('textarea', { className: 'cfg-input', rows: 3, style: Object.assign({}, INP, { height: 'auto', minHeight: 80, padding: '7px 10px', lineHeight: 1.5, resize: 'vertical' }), value: note, maxLength: 255, placeholder: 'ระบุหมายเหตุ (ถ้ามี)', onChange: function (e) { setNote(e.target.value); } })),
      err ? Alert('bad', err) : null];
    return Modal('แก้ไขค่าตั้ง', fiscal ? '18.3 / 18.4 · ปีบัญชี (วันเริ่ม + วันสิ้นสุด)' : d.id + ' · ' + d.name, body, [h('button', { key: 'c', type: 'button', className: 'btn', onClick: p.onClose }, 'ยกเลิก'), h('button', { key: 's', type: 'button', className: 'btn primary', onClick: save }, 'บันทึกการแก้ไข')], p.onClose);
  }
  function ClearDlg(p) {
    var d = p.def, r = p.rows.filter(function (x) { return x.id === d.id; })[0], floor = lastEff(r);
    var _e = React.useState(todayIso()), eff = _e[0], setEff = _e[1], _r = React.useState(''), err = _r[0], setErr = _r[1];
    function ok() { if (!eff) return setErr('กรุณาเลือกวันที่มีผล'); if (floor && eff < floor) return setErr('วันที่มีผลต้องไม่ก่อนวันที่มีผลของค่าล่าสุด (' + be(floor) + ')'); p.onSave([{ id: d.id, v: null }], { eff: eff, note: 'ล้างค่า', by: (window.LOGIN_USER && window.LOGIN_USER.name) || 'ผู้ดูแลระบบ', at: todayIso() }, d.name + ' (ล้างค่า)'); }
    return Modal('ล้างค่า (ตั้งเป็นว่างตั้งแต่วันที่เลือก)', d.name, [
      Fld('วันที่มีผล', true, h('input', { type: 'date', className: 'cfg-input', style: INP, value: eff, min: floor || undefined, onChange: function (e) { setEff(e.target.value); setErr(''); } })),
      Alert('warn', 'หลังวันที่ ' + be(eff) + ': ' + d.blank + ' · ระบบจะไม่ถอยไปใช้ค่าเก่า (ประวัติเดิมยังอยู่ · ตั้งค่าใหม่ได้ทุกเมื่อ)'), err ? Alert('bad', err) : null],
      [h('button', { key: 'c', type: 'button', className: 'btn', onClick: p.onClose }, 'ยกเลิก'), h('button', { key: 's', type: 'button', className: 'btn primary', onClick: ok }, 'ยืนยันล้างค่า')], p.onClose);
  }
  function HistDlg(p) {
    var d = p.def, r = p.rows.filter(function (x) { return x.id === d.id; })[0], t = todayIso();
    var rows = r.hist.slice().reverse().map(function (e, i) {
      return h('tr', { key: i }, h('td', { style: TD }, be(e.eff), e.eff > t ? h('span', { className: 'pill warn', style: { marginLeft: 6 } }, 'ยังไม่ถึงวันมีผล') : null),
        h('td', { style: TD }, e.v === null ? h('i', null, 'ว่าง (ล้างค่า)') : valText(d, e.v), e.inplace ? h('div', { style: MUT }, 'แก้ในที่: จาก ' + (e.before === null || e.before === undefined ? 'ว่าง' : valText(d, e.before)) + ' เป็น ' + (e.v === null ? 'ว่าง' : valText(d, e.v))) : null),
        h('td', { style: TD }, e.by ? e.by + ' · ' + be(e.at) : 'ค่าตั้งต้นของต้นแบบ', e.note ? h('div', { style: MUT }, e.note) : null));
    });
    return Modal('ประวัติค่าตั้ง', d.name, r.hist.length ? h('table', { style: { width: '100%', borderCollapse: 'collapse' } }, h('thead', null, h('tr', null, ['มีผลตั้งแต่', 'ค่า', 'ผู้แก้ / หมายเหตุ'].map(function (x) { return h('th', { key: x, style: TH }, x); }))), h('tbody', null, rows)) : h('div', { style: MUT }, d.kind === 'set' || d.pend ? 'ยังไม่มีประวัติการตั้งค่า (ค่าที่ทีมเสนอยังไม่ได้ตั้งเป็นค่าจริง)' : 'ยังไม่มีค่า'), [h('button', { key: 'c', type: 'button', className: 'btn', onClick: p.onClose }, 'ปิด')], p.onClose);
  }
  function ReadyDlg(p) {
    var rows = p.rows, has = function (id) { var v = curVal(BYID[id], rows); return v !== null && v !== undefined; };
    var pend = VIS.filter(function (d) { return statusOf(d, rows.filter(function (x) { return x.id === d.id; })[0]) === 'pending'; }).length;
    var items = [
      ['รูปแบบประมวลผลเรียกเก็บ', has('39'), 'สั่งประมวลผลเรียกเก็บไม่ได้'],
      ['สมัครใหม่หลังลาออก — จำนวนปี', has('40'), 'ไม่ตรวจระยะเวลาสมัครใหม่หลังลาออก (เตือน)'],
      ['ค่าตั้งที่ยังรอตัดสินใจ', pend === 0, 'ยังรออยู่ ' + pend + ' รายการ — ทำงานตามวิธีชั่วคราวของแต่ละรายการ']];
    return Modal('ตรวจความพร้อมก่อนเปิดใช้', 'รายงานเตือนอย่างเดียว ไม่ใช่ตัวล็อกการเปิดระบบ — คำนวณสดจากค่าที่ตั้งอยู่ตอนนี้', [
      h('table', { style: { width: '100%', borderCollapse: 'collapse' } }, h('thead', null, h('tr', null, ['รายการ', 'สถานะ', 'ถ้าไม่พร้อม'].map(function (x) { return h('th', { key: x, style: TH }, x); }))),
        h('tbody', null, items.map(function (it, i) { return h('tr', { key: i }, h('td', { style: TD }, it[0], it[3] ? h('div', { style: MUT }, it[3]) : null), h('td', { style: TD }, h('span', { className: it[1] ? 'pill ok' : 'pill warn' }, it[1] ? 'พร้อม' : 'ยังไม่พร้อม')), h('td', { style: TD }, it[1] ? '—' : it[2])); }))),
      h('div', { style: MUT }, 'ยังไม่ได้ทำในต้นแบบนี้ (ต้องอ่านข้อมูลจากหน้าอื่น): เกณฑ์เกษียณต่อสังกัด · รหัสรายการเรียกเก็บครบหรือไม่ · รายการความพร้อมเดิมของรายงาน')],
      [h('button', { key: 'c', type: 'button', className: 'btn', onClick: p.onClose }, 'ปิด')], p.onClose);
  }

  // ── flow ของค่าตั้ง 34 (ใบเรียกเก็บที่ออกหลังปิดรอบ) — ร่างทีมเสนอ ตามคำขอใน 17.12 ──
  function FlowDlg(p) {
    var box = function (t, tone, k) { return h('div', { key: k, style: { padding: '8px 12px', border: '1px solid ' + (tone === 'g' ? '#b7eb8f' : tone === 'b' ? '#91caff' : '#d9d9d9'), background: tone === 'g' ? '#f6ffed' : tone === 'b' ? '#e6f4ff' : '#fafafa', borderRadius: 6, fontSize: 12.5, lineHeight: 1.5 } }, t); };
    var arrow = function (k) { return h('div', { key: k, style: { textAlign: 'center', color: 'rgba(0,0,0,.35)', fontSize: 14, lineHeight: '18px' } }, '↓'); };
    var lane = function (title, tone, steps) { var out = [h('div', { key: 't', style: { fontWeight: 600, fontSize: 12.5, marginBottom: 6 } }, title)]; steps.forEach(function (st, i) { if (i) out.push(arrow('a' + i)); out.push(box(st, tone, 's' + i)); }); return h('div', { style: { flex: '1 1 220px', minWidth: 0 } }, out); };
    var common = ['1. ปิดรอบเรียกเก็บเดือน ก แล้ว (ออกใบ/ส่งแผ่นไปแล้ว)', '2. มีรายการของเดือน ก ต้องเรียกเก็บเพิ่ม (เช่น อนุมัติย้อนหลัง · แก้ยอด)', '3. ระบบอ่านค่าตั้ง 34 ที่มีผล ณ วันที่ออกใบ'];
    return h(window.PrcDsModal, { title: 'flow: ใบเรียกเก็บที่ออกซ้ำหลังปิดรอบ', sub: p.def.id + ' · ' + p.def.name + ' — ร่างทีมเสนอ รอสหกรณ์ยืนยัน', icon: 'info', tone: 'info', width: 680, onCancel: p.onClose, footer: [h('button', { key: 'c', type: 'button', className: 'btn', onClick: p.onClose }, 'ปิด')] },
      h('div', null, common.map(function (c, i) { return [i ? arrow('ca' + i) : null, box(c, '', 'c' + i)]; }), arrow('split'),
        h('div', { style: { display: 'flex', gap: 14, flexWrap: 'wrap' } },
          lane('ทางเลือก A · ออกเป็นใบเพิ่มของเดือนเดิม', 'g', ['ออกใบเรียกเก็บเพิ่ม (ใบที่ 2) งวดเดือน ก', 'เรียกเก็บแยกจากรอบปกติ / สมาชิกชำระที่เคาน์เตอร์', 'ตัดยอดเข้างวดเดือน ก (รายงานเดือน ก เปลี่ยน)']),
          lane('ทางเลือก B · ยกไปรวมใบเดือนถัดไป', 'b', ['พักรายการไว้เป็นยอดค้างของเดือน ก', 'ประมวลผลเรียกเก็บเดือน ข ตามรอบปกติ', 'ใบเดือน ข มีบรรทัดแยก “ยอดของเดือน ก”', 'ตัดยอดพร้อมใบเดือน ข โดยอ้างอิงงวด ก'])),
        h('div', { style: MUT }, 'A: สมาชิกเห็นยอดเร็ว แต่มีใบมากกว่า 1 ใบต่อเดือน · B: ใบเดียวต่อเดือน แต่ยอดเดือน ก ไปเก็บจริงในเดือน ข')));
  }

  // ── หน้าหลัก ──
  var store = null;
  window.PrcSettingRegistryPage = function PrcSettingRegistryPage(props) {
    var onToast = props && props.onToast;
    var _s = React.useState(function () { if (!store) { store = seedRows(); if (window.PRC_DAY_BASIS === undefined) window.PRC_DAY_BASIS = 'FIXED_365'; if (!window.PRC_SETTINGS) window.PRC_SETTINGS = {}; } return store; }), rows = _s[0], setRows = _s[1];
    var _q = React.useState(''), q = _q[0], setQ = _q[1];
    var _a = React.useState(''), applied = _a[0], setApplied = _a[1];
    var _p = React.useState(1), page = _p[0], setPage = _p[1];
    var _z = React.useState(20), per = _z[0], setPer = _z[1];
    var _d = React.useState(null), dlg = _d[0], setDlg = _d[1];
    var _cl = React.useState({}), cl = _cl[0], setCl = _cl[1];  // กลุ่มที่หุบอยู่ {grp:true} (ผู้ใช้ 22 ธ.ค. 2569)
    var rowOf = function (id) { return rows.filter(function (x) { return x.id === id; })[0]; };
    function commit(list, meta, label) {
      var next = rows.map(function (r) { var u = list.filter(function (x) { return x.id === r.id; })[0]; return u ? addEntry(r, Object.assign({ v: u.v }, meta)) : r; });
      store = next; setRows(next); syncWin(next); setDlg(null);
      if (window.pcShowSaved) window.pcShowSaved('บันทึกค่าตั้ง “' + label + '” เรียบร้อยแล้ว');
      else onToast && onToast('บันทึกค่าตั้ง “' + label + '” เรียบร้อยแล้ว');
    }
    var needle = applied.trim().toLowerCase();
    var shown = VIS.filter(function (d) { return !needle || (d.name + ' ' + d.id + ' ' + GRP[d.grp]).toLowerCase().indexOf(needle) >= 0; })
    shown = shown.map(function (d, i) { return [d, i]; }).sort(function (x, y) { return (x[0].grp - y[0].grp) || (x[1] - y[1]); }).map(function (x) { return x[0]; });
    // ขยาย/หุบรายกลุ่ม: แบ่งหน้าเฉพาะรายการของกลุ่มที่ขยายอยู่ · หัวกลุ่มที่หุบยังแสดงตามตำแหน่งเดิม
    var grpOrder = []; shown.forEach(function (d) { if (grpOrder.indexOf(d.grp) < 0) grpOrder.push(d.grp); });
    var openDefs = shown.filter(function (d) { return !cl[d.grp]; });
    var total = openDefs.length, pages = Math.max(1, Math.ceil(total / per)), pg = Math.min(page, pages), start = (pg - 1) * per;
    var basis = curVal(BYID['3'], rows) || 'FIXED_365';
    var ico = function (n, sz) { return window.Icon ? h(window.Icon, { name: n, size: sz || 14 }) : null; };
    var pill = function (s, d) { return s === 'set' ? h('span', { className: 'pill ok' }, 'ตั้งค่าแล้ว') : s === 'pending' ? h('span', { className: 'pill warn' }, 'รอตัดสินใจ') : h('span', { className: d.type === 'ข' ? 'pill neutral' : 'pill bad' }, d.type === 'ข' ? 'ยังไม่ได้ตั้ง' : 'ยังไม่ได้ตั้ง (จำเป็น)'); };
    var dt = function (iso) { return iso && iso > SEED ? be(iso) : '—'; };
    var COLS = 5, body = [], lastGrp = -1;
    // หัวกลุ่ม (DS: หัวข้อใช้น้ำหนัก + สีเขียว · พื้น surface-sunken #F5F5F5 ให้ต่างจากหัวตาราง #FAFAFA · ไอคอน down/right) — คลิกทั้งแถวเพื่อขยาย/หุบ
    var grpRow = function (g) {
      var n = shown.filter(function (x) { return x.grp === g; }).length, closed = !!cl[g];
      var toggle = function () { setCl(function (o) { var c = Object.assign({}, o); if (c[g]) delete c[g]; else c[g] = true; return c; }); };
      return h('tr', { key: 'g' + g, className: 'pc-grp-row', onClick: toggle, style: { cursor: 'pointer' } },
        h('td', { colSpan: COLS, style: Object.assign({}, TD, { background: '#f5f5f5', padding: '8px 10px' }) },
          h('button', { type: 'button', 'aria-expanded': !closed, 'aria-label': (closed ? 'ขยาย ' : 'หุบ ') + GRP[g], onClick: function (e) { e.stopPropagation(); toggle(); },
            style: { display: 'inline-flex', alignItems: 'center', gap: 8, border: 'none', background: 'transparent', padding: 0, cursor: 'pointer', fontFamily: 'inherit', fontSize: 14, fontWeight: 600, color: '#155b3c' } },
            h('span', { style: { display: 'inline-flex', width: 16, justifyContent: 'center', color: 'rgba(0,0,0,.45)' } }, ico(closed ? 'chevRight' : 'chevDown', 14)),
            GRP[g],
            h('span', { style: { display: 'inline-flex', alignItems: 'center', height: 20, padding: '0 8px', borderRadius: 4, border: '1px solid #d9d9d9', background: '#fff', color: 'rgba(0,0,0,.65)', fontSize: 12, fontWeight: 400, lineHeight: '18px' } }, n + ' รายการ'))));
    };
    var pos = 0, endPos = start + per, isLast = pg === pages;
    grpOrder.forEach(function (g) {
      if (cl[g]) { if (pos >= start && (pos < endPos || isLast)) body.push(grpRow(g)); return; }
      var gd = openDefs.filter(function (x) { return x.grp === g; });
      var onPage = gd.filter(function (x, i) { return pos + i >= start && pos + i < endPos; });
      pos += gd.length;
      if (!onPage.length) return;
      body.push(grpRow(g));
      onPage.forEach(defRow);
    });
    function defRow(d) {
      var r = rowOf(d.id), s = statusOf(d, r), e = d.kind === 'set' ? null : curEntry(r), nx = d.kind === 'set' ? null : nextEntry(r), edit = d.kind !== 'set';
      var shownV = d.kind === 'set' ? (d.setText || 'ยังไม่มีรายการ') : s === 'set' ? valText(d, e.v) : '';
      body.push(h('tr', { key: d.id },
        h('td', { style: TD }, h('b', null, d.name), d.help ? h('div', { style: MUT }, d.help) : null),
        h('td', { style: TD }, s === 'pending' ? h('span', { style: { color: 'rgba(0,0,0,.55)' } }, 'ยังไม่มีค่า — รอตัดสินใจ') : s === 'set' ? h('b', null, shownV) : h('span', { style: { color: '#cf1322' } }, d.blank),
          nx ? h('div', { style: MUT }, 'จะมีผล ' + be(nx.eff) + ': ' + (nx.v === null ? 'ว่าง' : valText(d, nx.v))) : null),
        h('td', { style: Object.assign({}, TD, { whiteSpace: 'nowrap' }) }, e ? dt(e.eff) : '—'),
        h('td', { style: Object.assign({}, TD, { textAlign: 'center' }) },
          h('button', { type: 'button', className: 'pc-hist-btn', title: 'ประวัติ', 'aria-label': 'ประวัติ ' + d.name, onClick: function () { setDlg({ k: 'hist', d: d }); } }, ico('history', 15))),
        h('td', { style: Object.assign({}, TD, { whiteSpace: 'nowrap', textAlign: 'center' }) },
          edit ? h('button', { type: 'button', className: 'btn sm', onClick: function () { setDlg({ k: 'edit', d: d }); }, 'aria-label': 'แก้ไข ' + d.name }, ico('edit', 13), ' แก้ไข')
            : d.link ? h('button', { type: 'button', className: 'btn sm', onClick: function () { if (props && props.onOpenTab) props.onOpenTab('consent'); else if (props && props.onNavigate) props.onNavigate(d.link); }, 'aria-label': 'ตั้งค่า ' + d.name }, ico('cog', 13), ' ตั้งค่า')
            : h('span', { style: { fontSize: 11.5, color: 'rgba(0,0,0,.45)' } }, 'แก้เป็นชุด'),
          d.flow ? h('button', { type: 'button', className: 'btn sm', style: { marginLeft: 6 }, onClick: function () { setDlg({ k: 'flow', d: d }); } }, 'ดู flow') : null,
          null)));  // ปุ่ม "ล้างค่า" เอาออกตามผู้ใช้ 22 ธ.ค. 2569
    }
    var head = typeof ClHead === 'function' ? h(ClHead, { icon: 'receipt', title: 'ตั้งค่าเงื่อนไขการใช้งานระบบ', subtitle: 'ค่าตั้งของระบบประมวลผลและจัดเก็บ — ปรับได้โดยไม่แก้โปรแกรม โดยระบุวันที่มีผล', actions: null })
      : h('div', null, h('h1', { style: { margin: 0, fontSize: 18 } }, 'ตั้งค่าเงื่อนไขการใช้งานระบบ'));
    var doSearch = function () { setApplied(q); setPage(1); };
    var searchBar = h('div', { style: { padding: '14px 16px 16px', borderBottom: '1px solid ' + LINE } },
      h('div', { style: { fontSize: 12, color: 'rgba(0,0,0,.65)', marginBottom: 6 } }, 'ค้นหา'),
      h('div', { style: { display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 8 } },
        h('label', { style: { display: 'flex', alignItems: 'center', gap: 8, height: 32, padding: '0 10px', background: '#fff', border: '1px solid #d9d9d9', borderRadius: 4, width: 340, maxWidth: '100%', boxSizing: 'border-box', marginRight: 6 } },
          h('span', { style: { display: 'inline-flex', color: 'rgba(0,0,0,.45)' } }, ico('search', 14)),
          h('input', { 'aria-label': 'ค้นหา', maxLength: 100, placeholder: 'ค้นหาชื่อค่าตั้ง, เลขที่, กลุ่ม...', value: q, onChange: function (e) { setQ(e.target.value); }, onKeyDown: function (e) { if (e.key === 'Enter') doSearch(); },
            style: { flex: 1, minWidth: 0, border: 'none', outline: 'none', fontFamily: 'inherit', fontSize: 13, color: 'rgba(0,0,0,.88)', background: 'transparent', height: 30 } })),
        h('button', { type: 'button', className: 'btn primary', onClick: doSearch }, 'ค้นหา'),
        h('button', { type: 'button', className: 'btn', onClick: function () { setQ(''); setApplied(''); setPage(1); } }, 'รีเซ็ต')));
    var pgBtn = function (n, lab, disabled, active, aria) {
      return h('button', { key: lab, type: 'button', disabled: disabled, 'aria-label': aria, 'aria-current': active ? 'page' : undefined, onClick: function () { if (!disabled) setPage(n); },
        style: { minWidth: 28, height: 28, padding: '0 8px', borderRadius: 4, fontFamily: 'inherit', fontSize: 13, cursor: disabled ? 'not-allowed' : 'pointer', border: '1px solid ' + (active ? G : disabled ? LINE : '#d9d9d9'), background: active ? G : '#fff', color: active ? '#fff' : disabled ? 'rgba(0,0,0,.25)' : 'rgba(0,0,0,.88)' } }, lab);
    };
    var pager = h('div', { style: { padding: '12px 0', borderTop: '1px solid ' + LINE, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 } },
      h('span', { style: { fontSize: 13, color: 'rgba(0,0,0,.45)' } }, total === 0 ? (shown.length ? 'หุบทุกกลุ่ม · ' + shown.length + ' รายการ' : '0 รายการ') : (start + 1) + '-' + Math.min(start + per, total) + ' จาก ' + total + ' รายการ'),
      h('div', { style: { display: 'flex', alignItems: 'center', gap: 6 } },
        pgBtn(pg - 1, '‹', pg <= 1, false, 'หน้าก่อนหน้า'),
        Array.from({ length: pages }, function (_, i) { return pgBtn(i + 1, String(i + 1), false, pg === i + 1); }),
        pgBtn(pg + 1, '›', pg >= pages, false, 'หน้าถัดไป'),
        h('select', { className: 'pgn-size', value: per, 'aria-label': 'จำนวนต่อหน้า', onChange: function (e) { setPer(Number(e.target.value)); setPage(1); }, style: { height: 28, marginLeft: 6, border: '1px solid #d9d9d9', borderRadius: 4, fontFamily: 'inherit', fontSize: 13, background: '#fff', padding: '0 6px' } },
          h('option', { value: 20 }, '20 / หน้า'), h('option', { value: 50 }, '50 / หน้า'), h('option', { value: 100 }, '100 / หน้า'))));
    var table = h('table', { style: { width: '100%', minWidth: 900, borderCollapse: 'collapse' } },
      h('thead', null, h('tr', { style: { background: '#fafafa' } },
        h('th', { style: Object.assign({}, TH, { minWidth: 280 }) }, 'ชื่อค่าตั้ง'),
        h('th', { style: Object.assign({}, TH, { minWidth: 260 }) }, 'ค่าปัจจุบัน'),
        h('th', { style: Object.assign({}, TH, { width: 110 }) }, 'วันที่มีผล'),
        h('th', { style: Object.assign({}, TH, { width: 64, textAlign: 'center' }) }, 'ประวัติ'),
        h('th', { style: Object.assign({}, TH, { width: 170, textAlign: 'center' }) }, h('span', { style: { position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' } }, 'จัดการ')))),
      h('tbody', null, body.length ? body : h('tr', null, h('td', { colSpan: COLS, style: Object.assign({}, TD, { textAlign: 'center', color: 'rgba(0,0,0,.55)', padding: 28 }) }, 'ไม่พบข้อมูล'))));
    var histModal = null;
    if (dlg && dlg.k === 'hist' && window.PcHistoryModal) {
      var hd = dlg.d, hr = rowOf(hd.id);
      histModal = ReactDOM.createPortal(h(window.PcHistoryModal, {
        title: 'ค่าตั้ง', sub: hd.id + ' · ' + hd.name,
        rows: (hr.hist || []).map(function (e, i) {
          var prev = i ? hr.hist[i - 1] : null, txt = function (v) { return v === null || v === undefined ? 'ว่าง' : valText(hd, v); };
          return { at: e.at || '2026-01-01 09:00', by: e.by || 'ค่าตั้งต้นของระบบ', kind: i ? 'edit' : 'create', eff: e.eff > SEED ? e.eff : (e.at || '2026-01-01'),
            action: i ? (e.v === null ? 'ล้างค่า' : 'แก้ไขค่า') : 'ค่าตั้งต้น', summary: (e.note || '') || ('ค่า: ' + txt(e.v)),
            changes: [{ field: 'ค่า', before: prev ? txt(e.inplace ? e.before : prev.v) : '—', after: txt(e.v) }, { field: 'วันที่มีผล', before: '—', after: e.eff > SEED ? be(e.eff) : 'ตั้งต้นระบบ' }] };
        }),
        onClose: function () { setDlg(null); } }), document.body);
    }
    return h('div', { 'data-screen-label': 'ตั้งค่าเงื่อนไขการใช้งานระบบ' }, head,
      window.PcConstBanner ? h(window.PcConstBanner, { label: 'ค่าตั้งทั้งหมด', total: VIS.length, unit: 'ค่าตั้ง', icon: 'database' }) : null,
      h('div', { className: 'ds-card', style: { background: '#fff', border: '1px solid #f0f0f0', borderRadius: 8, boxShadow: '0 1px 2px rgba(0,0,0,.05)', overflow: 'hidden', marginTop: 12 } },
        searchBar, h('div', { style: { padding: '16px 16px 0' } }, h('div', { style: { overflowX: 'auto' } }, table), pager)),
      dlg && dlg.k === 'edit' ? h(EditDlg, { def: dlg.d, rows: rows, onClose: function () { setDlg(null); }, onSave: commit }) : null,
      dlg && dlg.k === 'flow' ? h(FlowDlg, { def: dlg.d, onClose: function () { setDlg(null); } }) : null,
      dlg && dlg.k === 'clear' ? h(ClearDlg, { def: dlg.d, rows: rows, onClose: function () { setDlg(null); }, onSave: commit }) : null,
      dlg && dlg.k === 'hist' && !window.PcHistoryModal ? h(HistDlg, { def: dlg.d, rows: rows, onClose: function () { setDlg(null); } }) : null,
      histModal);
  };
})();

// ───── prc-ds-kit (2026-12-16) ─────
// ชิ้นส่วนกลางตาม DS ระบบประมวลผล ใช้กับ 15 หน้าที่ดึงจากรวมระบบ: แถบแบ่งหน้า · ปุ่มค้นหา/รีเซ็ต · StatCard · แท็บ
(function () {
  var h = function () { return React.createElement.apply(React, arguments); };
  var ico = function (n, s) { return window.Icon ? h(window.Icon, { name: n, size: s || 14 }) : null; };
  // แถบแบ่งหน้า: "1-20 จาก 45 รายการ  ‹ 1 2 3 ›  [20 / หน้า]"
  window.PrcDsPager = function PrcDsPager(p) {
    var total = p.total || 0, size = p.size || 20;
    var pages = Math.max(1, Math.ceil(total / size)), cur = Math.min(Math.max(1, p.page || 1), pages);
    var from = (cur - 1) * size, to = Math.min(from + size, total);
    var nums = [];
    if (pages <= 7) { for (var i = 1; i <= pages; i++) nums.push(i); }
    else {
      nums.push(1); if (cur > 3) nums.push('…');
      for (var j = Math.max(2, cur - 1); j <= Math.min(pages - 1, cur + 1); j++) nums.push(j);
      if (cur < pages - 2) nums.push('…'); nums.push(pages);
    }
    var btn = function (key, label, disabled, on, go, aria) {
      return h('button', { key: key, type: 'button', className: 'prc-pgn-btn' + (on ? ' on' : ''), disabled: disabled, 'aria-label': aria, 'aria-current': on ? 'page' : undefined, onClick: function () { if (!disabled) p.onPage(go); } }, label);
    };
    return h('div', { className: 'pagination prc-pgn', style: p.style },
      h('span', { className: 'prc-pgn-info' }, total === 0 ? '0 รายการ' : (from + 1) + '-' + to + ' จาก ' + total + ' รายการ'),
      h('div', { className: 'prc-pgn-nav' },
        btn('prev', '‹', cur <= 1, false, cur - 1, 'หน้าก่อนหน้า'),
        nums.map(function (n, k) { return n === '…' ? h('span', { key: 'g' + k, className: 'prc-pgn-gap' }, '…') : btn('n' + n, String(n), false, n === cur, n); }),
        btn('next', '›', cur >= pages, false, cur + 1, 'หน้าถัดไป'),
        p.onSize ? h('select', { className: 'prc-pgn-size', value: size, 'aria-label': 'จำนวนต่อหน้า', onChange: function (e) { p.onSize(Number(e.target.value)); } },
          [20, 50, 100].map(function (n) { return h('option', { key: n, value: n }, n + ' / หน้า'); })) : null));
  };
  // ปุ่มค้นหา/รีเซ็ต — วางต่อท้ายช่องค้นหา (ชิดซ้าย)
  window.PrcDsSearchBtns = function PrcDsSearchBtns(p) {
    return h('div', { className: 'prc-search-btns' },
      h('button', { type: 'button', className: 'btn primary', onClick: p.onSearch }, 'ค้นหา'),
      h('button', { type: 'button', className: 'btn', onClick: p.onReset }, 'รีเซ็ต'));
  };
  // StatCard ตาม DS: label (หน่วย) / ตัวเลข
  window.PrcDsStats = function PrcDsStats(p) {
    return h('div', { className: 'coop-statrow', style: p.style },
      (p.items || []).filter(Boolean).map(function (it, i) {
        var tone = it.tone === 'ok' ? 'brand' : it.tone === 'bad' ? 'danger' : it.tone === 'warn' ? 'warning' : (it.tone || '');
        return h('div', { key: i, className: 'coop-stat' },
          h('div', { className: 'coop-stat__label' }, it.label + (it.unit ? ' (' + it.unit + ')' : '')),
          h('div', { className: 'coop-stat__value' + (tone ? ' coop-stat__value--' + tone : '') }, it.value));
      }));
  };
  // Modal ตาม DS: วงไอคอน · หัวข้อ 16px · ปุ่ม × · ส่วนท้ายพื้นเทา ปุ่มชิดขวา
  window.PrcDsModal = function PrcDsModal(p) {
    var tone = p.tone || 'brand';
    var TC = { brand: ['#eafef2', '#237450'], warn: ['#fffbe6', '#d48806'], danger: ['#fff2f0', '#ff4d4f'], info: ['#e6f4ff', '#1677ff'] }[tone] || ['#eafef2', '#237450'];
    React.useEffect(function () {
      var k = function (e) { if (e.key === 'Escape' && p.onCancel) { e.stopPropagation(); p.onCancel(); } };
      document.addEventListener('keydown', k, true); return function () { document.removeEventListener('keydown', k, true); };
    }, []);
    return h('div', { 'data-pc-own': '1', style: { position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(0,0,0,.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 } },
      h('div', { role: 'dialog', 'aria-modal': 'true', 'aria-label': p.title, style: { width: p.width || 520, maxWidth: '100%', maxHeight: '90vh', display: 'flex', flexDirection: 'column', background: '#fff', borderRadius: 8, boxShadow: '0 6px 24px rgba(0,0,0,.18)', overflow: 'hidden', fontFamily: 'inherit' } },
        h('div', { style: { display: 'flex', alignItems: 'flex-start', gap: 12, padding: '16px 20px', borderBottom: '1px solid #f0f0f0' } },
          h('span', { style: { width: 36, height: 36, borderRadius: '50%', background: TC[0], color: TC[1], display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 } }, ico(p.icon || (tone === 'danger' || tone === 'warn' ? 'warning' : tone === 'info' ? 'info' : 'check'), 18)),
          h('div', { style: { flex: 1, minWidth: 0 } },
            h('div', { style: { fontSize: 16, fontWeight: 600, color: 'rgba(0,0,0,.88)', lineHeight: 1.5 } }, p.title),
            p.sub ? h('div', { style: { fontSize: 12, color: 'rgba(0,0,0,.45)', marginTop: 2 } }, p.sub) : null),
          p.onCancel ? h('button', { type: 'button', 'aria-label': 'ปิด', title: 'ปิด', onClick: p.onCancel, style: { width: 28, height: 28, border: 'none', background: 'transparent', borderRadius: 4, color: 'rgba(0,0,0,.45)', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' } }, ico('close', 16) || '×') : null),
        h('div', { style: { padding: '16px 20px', fontSize: 13, lineHeight: 1.7, overflowY: 'auto' } }, p.children),
        p.noFooter ? null : h('div', { style: { display: 'flex', justifyContent: 'flex-end', gap: 8, padding: '12px 20px', background: '#fafafa', borderTop: '1px solid #f0f0f0' } },
          p.footer || [
            p.onCancel ? h('button', { key: 'c', type: 'button', className: 'btn', onClick: p.onCancel }, p.cancelLabel || 'ยกเลิก') : null,
            p.onConfirm ? h('button', { key: 'o', type: 'button', className: 'btn ' + (tone === 'danger' ? 'danger' : 'primary'), disabled: !!p.confirmDisabled, onClick: p.onConfirm }, p.confirmLabel || 'ยืนยัน') : null
          ])));
  };
  // แท็บตาม DS ระบบประมวลผล (tabs-bar)
  window.PrcDsTabs = function PrcDsTabs(p) {
    return h('div', { className: 'tabs-bar prc-ds-tabs', role: 'tablist', style: p.style },
      p.tabs.map(function (t) {
        var on = t[0] === p.value;
        return h('button', { key: t[0], type: 'button', role: 'tab', 'aria-selected': on, className: 'tab' + (on ? ' active' : ''), onClick: function () { p.onChange(t[0]); } },
          t[1], t[2] != null ? h('span', { className: 'count' }, t[2]) : null);
      }));
  };
})();

// ───── dividend-103-104.js ─────
// ════════════════════════════════════════════════════════════════════
//  ระบบประมวลผลและจัดเก็บ › ปันผล–เฉลี่ยคืน — หน้าที่ต้นแบบยังไม่มี 2 หน้า
//    · SCR-103 ผลปันผล/เงินเฉลี่ยคืนรายสมาชิก   → window.PrcDividendMemberResultPage
//    · SCR-104 รายงานผลต่าง R1/R2 ขั้น PREVIEW   → window.PrcDividendDiffReportPage
//  เขียนด้วย React.createElement ล้วน (ไม่มี JSX) · ห่อด้วย IIFE · Lead ลงทะเบียนเส้นทาง/เมนูเอง
//  ฐานกฎ (ไม่ใช่การยืนยันจากสหกรณ์ · ผ่านการตรวจโดย AI เท่านั้น):
//    SCR-ค ส่วนที่ 1 §3.4 (SCR-103) · §3.5 (SCR-104) · §3.2ก (กันยอด) [ข้อเสนอ ux-spec]
//    REQ-246 · BR-PRC-116 ข้อ (1)(3) [ข้อเสนอ BA] · GN-PRC-57/58 · VAL-PRC-30/33/48/55/91
//    ERR-PRC-17/21/23/39/41/43/64 [ข้อเสนอ SA] · ถ้อยคำไทยของป้าย/ข้อความ = ข้อเสนอทีม
//  ข้อมูลทั้งหมดบนหน้านี้เป็นข้อมูลสมมติที่ไม่ระบุตัวตน (สมาชิกตัวอย่าง · รหัส M-9xxxxx)
// ════════════════════════════════════════════════════════════════════
(function () {
  function h() { return React.createElement.apply(React, arguments); } //

  // ─── ตัวช่วยร่วมของ 2 หน้า (คำนำหน้า prcDx) ───────────────────────────
  function prcDxFmt(v) {
    var n = Number(v) || 0;
    var s = Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    return (n < 0 ? '−' : '') + s;
  }
  function prcDxYearBE() { return new Date().getFullYear() + 543; }
  function prcDxIcon(name, size) {
    var Ic = (typeof Icon !== 'undefined') ? Icon : null;
    return Ic ? h(Ic, { name: name, size: size || 14 }) : null;
  }
  function prcDxHead(p) {
    if (typeof ClHead !== 'undefined') return h(ClHead, p);
    return h('div', { className: 'icr-form-head' },
      h('div', { className: 'icr-form-title' }, h('div', null, h('h1', null, p.title), h('div', { className: 'icr-form-sub' }, p.subtitle))),
      h('div', { className: 'icr-form-actions' }, p.actions));
  }
  function prcDxSec(p) {
    if (typeof ClSec !== 'undefined') return h(ClSec, p, p.children);
    return h('div', { className: 'search-card icr-sec', style: p.style },
      h('div', { className: 'section-head' }, h('h3', null, p.title)), p.children);
  }
  function prcDxFld(p) {
    if (typeof PcClFld !== 'undefined') return h(PcClFld, p, p.children);
    return h('div', { className: 'icr-fld', style: { width: p.w || 170 } }, h('span', { className: 'icr-fld-l' }, p.label), p.children);
  }
  var PRC_DX_TONES = {
    ok: ['#f6ffed', '#b7eb8f'], bad: ['#fff2f0', '#ffccc7'], warn: ['#fffbe6', '#ffe58f'], info: ['#f0f5ff', '#adc6ff']
  };
  function prcDxBox(tone, icon, children, key) {
    var c = PRC_DX_TONES[tone] || PRC_DX_TONES.info;
    return h('div', { key: key, role: tone === 'bad' ? 'alert' : 'status', style: { display: 'flex', alignItems: 'flex-start', gap: 10, padding: '12px 16px', borderRadius: 8, marginTop: 12, fontSize: 13.5, lineHeight: 1.7, background: c[0], border: '1px solid ' + c[1] } },
      prcDxIcon(icon || 'info', 15), h('div', { style: { flex: 1 } }, children));
  }
  function prcDxPill(tone, text, key) {
    return h('span', { key: key, className: 'pill' + (tone ? ' ' + tone : ''), style: { marginRight: 4, marginBottom: 2, display: 'inline-block' } }, text);
  }
  function prcDxSkeleton(cols, rows) {
    var out = [];
    for (var i = 0; i < rows; i++) {
      var tds = [];
      for (var j = 0; j < cols; j++) tds.push(h('td', { key: j }, h('div', { style: { height: 12, borderRadius: 4, background: '#f0f0f0', width: (40 + ((i + j) * 17) % 50) + '%' } })));
      out.push(h('tr', { key: i }, tds));
    }
    return h('tbody', { 'aria-busy': 'true' }, out);
  }
  function prcDxPager(p) {
    return h(window.PrcDsPager, { total: p.total, size: p.size, page: p.page, onPage: p.onPage, onSize: p.onSize });
  }
  function prcDxSortTh(label, key, cur, dir, onSort, num, extra) {
    var on = cur === key;
    return h('th', { className: num ? 'num' : undefined, 'aria-sort': on ? (dir === 'asc' ? 'ascending' : 'descending') : 'none', style: { cursor: 'pointer', whiteSpace: 'nowrap', userSelect: 'none' }, onClick: function () { onSort(key); } },
      label, ' ', h('span', { style: { opacity: on ? 1 : 0.35, fontSize: 11 } }, on ? (dir === 'asc' ? '▲' : '▼') : '⇅'), extra || null);
  }
  function prcDxGoBack(props, onToast) {
    // ปุ่ม "กลับหน้าประมวลผล" → หน้า ประมวลปันผล (process/dividend-process) · ถ้าระบบไม่ส่งตัวพาไปมา ให้แจ้งเตือนแทน
    if (props && typeof props.onBack === 'function') return props.onBack();
    if (props && typeof props.onNavigate === 'function') return props.onNavigate('process/dividend-process');
    onToast && onToast('กลับไปหน้าประมวลปันผล (ต้นแบบนี้ยังไม่ได้ผูกเส้นทาง)');
  }
  // แถบเลือกสถานะหน้าจอสำหรับสาธิตเท่านั้น (ไม่ใช่ส่วนของหน้าจริง)
  function prcDxDemoBar() { return null; } // ตัดแถบสาธิตออกตาม DS
  function prcDxSel(label, value, opts, onChange) {
    return h('label', { style: { display: 'inline-flex', gap: 6, alignItems: 'center' } }, label,
      h('select', { className: 'l2-select', style: { width: 'auto', minWidth: 130 }, value: value, onChange: function (e) { onChange(e.target.value); } },
        opts.map(function (o) { return h('option', { key: o[0], value: o[0] }, o[1]); })));
  }

  // ════════════════════════════════════════════════════════════════════
  //  ข้อมูลสาธิตผลรายสมาชิก (ใช้ร่วม SCR-103 / ตารางกันยอดของ SCR-104)
  // ════════════════════════════════════════════════════════════════════
  var PRC_DM_LET = ['ก', 'ข', 'ค', 'ง', 'จ', 'ฉ', 'ช', 'ซ', 'ฌ', 'ญ', 'ด', 'ต', 'ถ', 'ท', 'ธ', 'น', 'บ', 'ป', 'ผ', 'พ', 'ฟ', 'ภ', 'ม', 'ย', 'ร', 'ล', 'ว', 'ศ', 'ส', 'ห', 'อ', 'ฮ'];
  // ถ้อยคำไทยของป้ายเหตุ 0.00 = ข้อเสนอทีม (DD ให้เฉพาะรหัส · SCR-103 ข้อ 6)
  var PRC_DM_REASONS = {
    FORMER_MEMBER_IN_YEAR: 'พ้นจากสมาชิกภาพภายในปี',
    MEMBER_FLAG_SUSPENDED: 'สมาชิกถูกงดสิทธิ์ ผลเป็น 0.00',
    DEFAULT_COUNT_THRESHOLD: 'ผิดนัดชำระถึงเกณฑ์ที่กำหนด',
    RESTRUCTURE_DEFAULT_3A: 'ผิดนัดในสัญญาที่ปรับโครงสร้างหนี้',
    BASE_ZERO_AFTER_WITHDRAW: 'ถอนหุ้นจนฐานคิดเป็นศูนย์',
    PAYOUT_CLAMPED_AT_ZERO: 'ผลคำนวณติดลบ จึงจ่าย 0.00',
    REBATE_BASE_ZERO_PROJECT_ONLY: 'ฐานเฉลี่ยคืนเป็น 0 (มีแต่ดอกเบี้ยสินเชื่อโครงการ)'
  };
  var PRC_DM_HOLD_LABEL = { HELD: 'กันยอดอยู่', RELEASED: 'ปลดแล้ว', RUN_CANCELLED: 'รอบถูกยกเลิก' };
  var PRC_DM_STEP_LABEL = { CONFIRM_RESULT: 'ตอนยืนยันผลรอบ', BEFORE_OUTBOUND: 'ก่อนส่งผลออกจ่าย' };
  var PRC_DM_ROUND_LABEL = { PREVIEW: 'รอบทดลอง (ไม่ผูกพัน)', COMPLETED: 'ยืนยันผลแล้ว', CANCELLED: 'ยกเลิกแล้ว' };

  function prcDmFloorQ(v) { return Math.floor(v * 4 + 1e-9) / 4; }       // ปัดลงสลึง (CALC-PRC-012 · ค่าตั้งต้น)
  function prcDmR2(v) { return Math.round(v * 100) / 100; }
  function prcDmDate(d, m) { return d + ' ' + m + ' ' + prcDxYearBE(); }

  var _prcDmCache = {};
  function prcDmBuild(kind) {
    if (_prcDmCache[kind]) return _prcDmCache[kind];
    var dividend = kind === 'DIVIDEND';
    var rate = dividend ? 0.05 : 0.10;                 // อัตราสาธิต (ปันผล 5% · เฉลี่ยคืน 10%) ตรงตัวอย่างใน SCR
    var FORCED = ['FORMER_MEMBER_IN_YEAR', 'MEMBER_FLAG_SUSPENDED', 'DEFAULT_COUNT_THRESHOLD', 'RESTRUCTURE_DEFAULT_3A', 'BASE_ZERO_AFTER_WITHDRAW', 'REBATE_BASE_ZERO_PROJECT_ONLY'];
    var rows = [];
    function add(s) {
      var i = rows.length;
      var r = {
        id: 'M-9' + String(101 + i).padStart(5, '0'),
        name: 'สมาชิกตัวอย่าง ' + PRC_DM_LET[i % PRC_DM_LET.length] + (i >= PRC_DM_LET.length ? String(Math.floor(i / PRC_DM_LET.length) + 1) : ''),
        reasons: s.reasons || [], hold: s.hold || null, holdErr: !!s.holdErr, bill: s.bill || null
      };
      if (dividend) {
        r.carry = s.c; r.monthly = s.m; r.withdraw = s.w;
        r.raw = prcDmR2(s.c + s.m + s.w);
        r.base = prcDmR2(r.raw / rate);
      } else {
        r.raw = prcDmR2(s.I * rate);
        r.base = null;
      }
      var forced = r.reasons.some(function (c) { return FORCED.indexOf(c) >= 0; });
      r.amount = (forced || r.raw <= 0) ? 0 : prcDmFloorQ(r.raw);
      r.before = r.raw < 0 ? r.raw : null;               // ยอดก่อนจำกัดที่ 0.00 (เฉพาะติดลบ)
      if (r.hold && !r.hold.amount) r.hold.amount = r.amount;
      rows.push(r);
    }
    if (dividend) {
      add({ c: 200, m: 312.5, w: 0 });                                                                       // 512.50 ตามผังใน SCR
      add({ c: 100, m: 87.5, w: -550, reasons: ['BASE_ZERO_AFTER_WITHDRAW', 'PAYOUT_CLAMPED_AT_ZERO'] });    // ฐาน −7,250 · ก่อนจำกัด −362.50
      add({ c: 150, m: 350, w: 0, hold: { status: 'HELD', step: 'CONFIRM_RESULT', flag: true } });           // ตัวอย่างกันยอด 500.00
      add({ c: 300, m: 200, w: 0, hold: { status: 'RELEASED', step: 'CONFIRM_RESULT', flag: true, at: prcDmDate(20, 'มี.ค.'), by: 'เจ้าหน้าที่ ก', reason: 'ตัวอย่าง: สมาชิกแจ้งยุติการอายัด' } });
      add({ c: 120, m: 380, w: 0, hold: { status: 'HELD', step: 'BEFORE_OUTBOUND', flag: true } });
      add({ c: 400, m: 300, w: 0, reasons: ['FORMER_MEMBER_IN_YEAR'] });
      add({ c: 250, m: 250, w: 0, reasons: ['MEMBER_FLAG_SUSPENDED'] });
      add({ c: 200, m: 100, w: 0, reasons: ['DEFAULT_COUNT_THRESHOLD'] });
      add({ c: 180, m: 220, w: 0, holdErr: true });                                                          // อ่านสถานะอายัดไม่ได้ (ERR-PRC-64 ก)
      add({ c: 100, m: 0, w: -100, reasons: ['BASE_ZERO_AFTER_WITHDRAW'] });
      for (var i = 0; i < 22; i++) {
        add({ c: 100 + (i * 37) % 200, m: 150 + (i * 53) % 300 + (i % 3) * 0.37, w: i % 4 === 0 ? -(20 + i * 3) : 0 });
      }
    } else {
      add({ I: 20000, bill: 'K' });
      add({ I: 5000, bill: 'K', hold: { status: 'HELD', step: 'CONFIRM_RESULT', flag: true } });
      add({ I: 5000, bill: 'K', hold: { status: 'RELEASED', step: 'CONFIRM_RESULT', flag: true, at: prcDmDate(22, 'มี.ค.'), by: 'เจ้าหน้าที่ ข', reason: 'ตัวอย่าง: ยืนยันกับสมาชิกแล้วว่าไม่มีการอายัด' } });
      add({ I: 0, bill: 'K', reasons: ['REBATE_BASE_ZERO_PROJECT_ONLY'] });
      add({ I: 17000, bill: 'K', reasons: ['RESTRUCTURE_DEFAULT_3A'] });
      add({ I: 12000, bill: 'K', reasons: ['DEFAULT_COUNT_THRESHOLD'] });
      add({ I: 9000, bill: 'U' });
      add({ I: 7600, bill: 'U' });
      add({ I: 8000, bill: 'K', reasons: ['MEMBER_FLAG_SUSPENDED'] });
      for (var k = 0; k < 10; k++) add({ I: 3000 + (k * 1370) % 9000 + (k % 3) * 11, bill: 'K' });
    }
    _prcDmCache[kind] = rows;
    return rows;
  }
  // สถานะกันยอดที่แสดง (SCR-103 ข้อ 10) · รอบ PREVIEW ไม่แสดง · รอบ CANCELLED เปลี่ยน HELD เป็น "รอบถูกยกเลิก"
  function prcDmHoldView(r, round) {
    if (round === 'PREVIEW') return null;
    if (r.holdErr) return { err: true, status: null, amount: 0, out: 0 };
    if (!r.hold) return null;
    var st = (round === 'CANCELLED' && r.hold.status === 'HELD') ? 'RUN_CANCELLED' : r.hold.status;
    return { status: st, amount: r.hold.amount, step: r.hold.step, flag: r.hold.flag, at: r.hold.at, by: r.hold.by, reason: r.hold.reason, out: st === 'HELD' ? 0 : (st === 'RELEASED' ? r.amount : 0) };
  }

  // ════════════════════════════════════════════════════════════════════
  //  SCR-103  ผลปันผล/เงินเฉลี่ยคืนรายสมาชิก
  // ════════════════════════════════════════════════════════════════════
  window.PrcDividendMemberResultPage = function PrcDividendMemberResultPage(props) {
    var onToast = props && props.onToast;
    var useState = React.useState, useEffect = React.useEffect, useMemo = React.useMemo;
    var yBE = prcDxYearBE();
    var s1 = useState(String(yBE - 1)), year = s1[0], setYear = s1[1];
    var s2 = useState('DIVIDEND'), kind = s2[0], setKind = s2[1];
    var round = year === String(yBE) ? 'PREVIEW' : 'COMPLETED';   // ปีปัจจุบัน = รอบทดลอง · ปีก่อน = ยืนยันผลแล้ว
    var s4 = useState('normal'), demo = s4[0], setDemo = s4[1];
    var DR0 = { year: String(yBE - 1), kind: 'DIVIDEND', qId: '', qName: '', reasonF: '', onlyZero: false, onlyHeld: false };
    var sDr = useState(DR0), dr = sDr[0], setDr = sDr[1];
    function sd(k) { return function (v) { var o = Object.assign({}, dr); o[k] = v; setDr(o); }; }
    var s5 = useState(''), qId = s5[0], setQId = s5[1];
    var s6 = useState(''), qName = s6[0], setQName = s6[1];
    var s7 = useState(''), reasonF = s7[0], setReasonF = s7[1];
    var s8 = useState(false), onlyZero = s8[0], setOnlyZero = s8[1];
    var s9 = useState(false), onlyHeld = s9[0], setOnlyHeld = s9[1];
    var s10 = useState('id'), sortKey = s10[0], setSortKey = s10[1];
    var s11 = useState('asc'), sortDir = s11[0], setSortDir = s11[1];
    var s12 = useState(1), page = s12[0], setPage = s12[1];
    var s13 = useState(20), size = s13[0], setSize = s13[1];
    var s14 = useState({}), open = s14[0], setOpen = s14[1];
    var s15 = useState(true), loading = s15[0], setLoading = s15[1];
    var s16 = useState(0), tick = s16[0], setTick = s16[1];

    useEffect(function () {
      setLoading(true);
      var t = setTimeout(function () { setLoading(false); }, 450);
      return function () { clearTimeout(t); };
    }, [year, kind, demo, tick]);

    var rows = useMemo(function () { return (year === String(yBE - 1) || year === String(yBE)) ? prcDmBuild(kind) : []; }, [year, kind, yBE]);
    function doSearch(d) { d = d || dr; setYear(d.year); setKind(d.kind); setQId(d.qId); setQName(d.qName); setReasonF(d.reasonF); setOnlyZero(d.onlyZero); setOnlyHeld(d.year === String(yBE) ? false : d.onlyHeld); setPage(1); setOpen({}); }
    function doReset() { setDr(DR0); doSearch(DR0); }
    var dividend = kind === 'DIVIDEND';
    var showHold = round !== 'PREVIEW';
    var kindName = dividend ? 'ปันผล' : 'เฉลี่ยคืน';

    function reset(fn) { return function (v) { fn(v); setPage(1); }; }
    function onSort(k) {
      if (sortKey === k) setSortDir(sortDir === 'asc' ? 'desc' : 'asc');
      else { setSortKey(k); setSortDir(k === 'id' ? 'asc' : 'desc'); }
      setPage(1);
    }
    function heldOf(r) { var v = prcDmHoldView(r, round); return v && v.amount ? v.amount : 0; }

    var view = rows.filter(function (r) {
      if (qId && r.id.toLowerCase() !== qId.trim().toLowerCase()) return false;             // เลขสมาชิก: ตรงตัว
      if (qName && r.name.indexOf(qName.trim()) < 0) return false;                           // ชื่อ-สกุล: บางส่วน
      if (reasonF && r.reasons.indexOf(reasonF) < 0) return false;
      if (onlyZero && r.amount !== 0) return false;
      if (onlyHeld && showHold && !prcDmHoldView(r, round)) return false;
      if (onlyHeld && !showHold) return false;
      return true;
    }).sort(function (a, b) {
      var d = 0;
      if (sortKey === 'id') d = a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
      else if (sortKey === 'amount') d = a.amount - b.amount;
      else if (sortKey === 'reasons') d = a.reasons.length - b.reasons.length;
      else if (sortKey === 'held') d = heldOf(a) - heldOf(b);
      return sortDir === 'asc' ? d : -d;
    });
    var pages = Math.max(1, Math.ceil(view.length / size));
    var cur = Math.min(page, pages);
    var pageRows = view.slice((cur - 1) * size, cur * size);

    // สรุปท้ายตาราง (ทั้งรอบ)
    var paid = rows.filter(function (r) { return r.amount > 0; });
    var sumAmt = rows.reduce(function (a, r) { return a + r.amount; }, 0);
    var zeroRule = rows.filter(function (r) { return r.amount === 0 && r.reasons.length > 0; }).length;
    var heldList = rows.filter(function (r) { var v = prcDmHoldView(r, round); return v && (v.status === 'HELD' || v.err); });
    var sumHeld = heldList.reduce(function (a, r) { return a + r.amount; }, 0);

    var cols = 7 + (dividend ? 0 : -1) + (showHold ? 3 : 0);
    var isErr = demo === 'error';
    var isLoad = loading || demo === 'loading';
    var noData = !isErr && !isLoad && rows.length === 0;

    function exportXls() {
      if (!rows.length) return;
      onToast && onToast('ส่งออก Excel ผล' + kindName + 'รายสมาชิก ปี ' + year + ' จำนวน ' + view.length + ' รายการ (ต้นแบบ — ยังไม่สร้างไฟล์จริง)');
    }

    function reasonChips(r) {
      if (!r.reasons.length) return h('span', { className: 'muted' }, '—');
      return r.reasons.map(function (c) { return prcDxPill(c === 'PAYOUT_CLAMPED_AT_ZERO' ? 'warn' : 'bad', PRC_DM_REASONS[c], c); });
    }
    function holdCells(r) {
      var v = prcDmHoldView(r, round);
      var dash = h('span', { className: 'muted' }, '—');
      if (!v) return [h('td', { key: 'h1' }, dash), h('td', { key: 'h2', className: 'num' }, dash), h('td', { key: 'h3', className: 'num' }, dash)];
      if (v.err) return [h('td', { key: 'h1' }, prcDxPill('bad', 'อ่านสถานะอายัดไม่ได้')), h('td', { key: 'h2', className: 'num' }, dash), h('td', { key: 'h3', className: 'num mono' }, prcDxFmt(0))];
      var tone = v.status === 'HELD' ? 'warn' : v.status === 'RELEASED' ? 'ok' : '';
      return [h('td', { key: 'h1' }, prcDxPill(tone, PRC_DM_HOLD_LABEL[v.status])),
        h('td', { key: 'h2', className: 'num mono' }, prcDxFmt(v.amount)),
        h('td', { key: 'h3', className: 'num mono' }, v.status === 'RUN_CANCELLED' ? '—' : prcDxFmt(v.out))];
    }
    function kv(label, value, key) {
      return h('div', { key: key, style: { minWidth: 170 } }, h('div', { className: 'muted', style: { fontSize: 12 } }, label), h('div', { className: 'mono', style: { fontSize: 13.5 } }, value));
    }
    function detail(r) {
      var v = prcDmHoldView(r, round);
      var items = [];
      if (dividend) {
        items.push(kv('ปันผลส่วนหุ้นยกมา', prcDxFmt(r.carry), 'a'), kv('รวมแถวรายเดือน', prcDxFmt(r.monthly), 'b'), kv('รวมแถวหักถอนหุ้น', prcDxFmt(r.withdraw), 'c'));
      }
      items.push(kv('ยอดรวมก่อนปัด', prcDxFmt(r.raw), 'd'));
      if (r.before !== null) items.push(kv('ยอดก่อนจำกัดที่ 0.00', prcDxFmt(r.before), 'e'));
      if (!dividend) {
        items.push(kv('สถานะผลใบเรียกเก็บเดือน ธ.ค.', r.bill === 'K' ? 'ทราบผลแล้ว' : 'ยังไม่ทราบผล', 'f'),
          kv('วันที่ทราบผล', r.bill === 'K' ? prcDmDate(5, 'ม.ค.') : '—', 'g'));
      }
      if (v && !v.err) {
        items.push(kv('จุดที่กันยอด', PRC_DM_STEP_LABEL[v.step], 'h'), kv('ธงอายัด ณ ตอนกัน', v.flag ? 'ติ๊กอายัดอยู่' : 'ไม่ติ๊ก', 'i'));
        if (v.status === 'RELEASED') items.push(kv('ปลดเมื่อ', v.at, 'j'), kv('ผู้ปลด', v.by, 'k'), kv('เหตุผลที่ปลด', v.reason, 'l'));
      }
      var notes = [];
      if (r.before !== null) notes.push(prcDxBox('warn', 'info', 'ผลคำนวณติดลบ (' + prcDxFmt(r.before) + ') ระบบจำกัดผลที่ 0.00 และไม่ยกยอดติดลบไปปีถัดไป', 'w'));
      if (v && v.err) notes.push(prcDxBox('bad', 'info', 'อ่านสถานะอายัดของสมาชิก ' + r.id + ' ไม่ได้ จึงยังไม่ส่งยอด' + kindName + 'ของรายนี้ กรุณาลองใหม่', 'x'));
      return h('div', { style: { padding: '8px 12px 12px' } },
        h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '10px 28px' } }, items), notes);
    }

    var tbl = h('table', { className: 'tbl', style: { fontSize: 12.5 } },
      h('thead', null, h('tr', null,
        h('th', { style: { width: 34 } }, ''),
        prcDxSortTh('เลขสมาชิก', 'id', sortKey, sortDir, onSort, false),
        h('th', null, 'ชื่อ-สกุล'),
        prcDxSortTh('ยอดที่ได้ (บาท)', 'amount', sortKey, sortDir, onSort, true),
        dividend ? h('th', { className: 'num' }, 'ฐานถ่วงน้ำหนัก (บาท)') : null,
        prcDxSortTh('เหตุ (ทุกเหตุที่เข้า)', 'reasons', sortKey, sortDir, onSort, false),
        h('th', null, 'สถานะผล'),
        showHold ? h('th', { key: 'hh1' }, 'สถานะกันยอด') : null,
        showHold ? prcDxSortTh('ยอดที่ถูกกัน (บาท)', 'held', sortKey, sortDir, onSort, true) : null,
        showHold ? h('th', { className: 'num' }, 'ยอดส่งออกจ่ายได้ (บาท)') : null)),
      isLoad ? prcDxSkeleton(cols, 6) :
        h('tbody', null, pageRows.map(function (r) {
          var isOpen = !!open[r.id];
          var main = h('tr', { key: r.id },
            h('td', null, h('button', { className: 'btn sm', 'aria-expanded': isOpen, title: isOpen ? 'ย่อรายละเอียด' : 'ขยายรายละเอียด', style: { padding: '0 6px', minWidth: 26 },
              onClick: function () { var o = Object.assign({}, open); o[r.id] = !isOpen; setOpen(o); } }, isOpen ? '−' : '+')),
            h('td', { className: 'mono' }, r.id),
            h('td', null, r.name),
            h('td', { className: 'num mono', style: { fontWeight: 600 } }, prcDxFmt(r.amount)),
            dividend ? h('td', { className: 'num mono', style: { color: r.base < 0 ? 'var(--error, #cf1322)' : undefined } }, prcDxFmt(r.base)) : null,
            h('td', null, reasonChips(r)),
            h('td', null, prcDxPill(round === 'COMPLETED' ? 'ok' : round === 'CANCELLED' ? 'bad' : 'warn', round === 'PREVIEW' ? 'รอบทดลอง ไม่ผูกพัน' : round === 'COMPLETED' ? 'ยืนยันผลแล้ว' : 'ยกเลิกแล้ว')),
            showHold ? holdCells(r) : null);
          return isOpen ? [main, h('tr', { key: r.id + '-d' }, h('td', { colSpan: cols, style: { background: 'var(--surface-muted, #FAFAFA)' } }, detail(r)))] : main;
        })));

    var body;
    if (isErr) {
      body = prcDxBox('bad', 'info', h('div', null, h('b', null, 'ยังไม่ได้รับข้อมูลผิดนัดสัญญาปรับโครงสร้างหนี้ของปี ' + year),
        h('div', null, 'จึงแสดงผลรายสมาชิกไม่ได้ในตอนนี้ กรุณาลองใหม่หลังได้รับข้อมูลจากระบบสินเชื่อ'),
        h('button', { className: 'btn sm', style: { marginTop: 8 }, onClick: function () { setDemo('normal'); setTick(tick + 1); onToast && onToast('โหลดข้อมูลใหม่แล้ว'); } }, prcDxIcon('refresh', 13), ' ลองอีกครั้ง')), 'err');
    } else if (noData) {
      body = prcDxBox('info', 'info', 'ยังไม่มีผลการประมวลผล — ปี ' + year + ' ชนิด' + kindName + ' ยังไม่มีรอบที่คำนวณไว้', 'empty');
    } else {
      body = h('div', null,
        h('div', { className: 'table-wrap', style: { marginTop: 10, overflowX: 'auto' } }, tbl),
        (!isLoad && view.length === 0) ? h('div', { className: 'muted', style: { padding: '14px 4px', fontSize: 13 } }, 'ไม่พบรายการตามเงื่อนไขที่เลือก') : null,
        !isLoad ? prcDxPager({ total: view.length, size: size, page: cur, onPage: setPage, onSize: function (n) { setSize(n); setPage(1); } }) : null);
    }

    return h('div', { className: 'prc-ds15', 'data-screen-label': 'ผลปันผล/เงินเฉลี่ยคืนรายสมาชิก' },
      prcDxHead({
        icon: 'shares', title: 'ผลปันผล/เงินเฉลี่ยคืนรายสมาชิก',
        subtitle: 'ประมวลผลและจัดเก็บ · ปันผล–เฉลี่ยคืน — ตรวจผลรายสมาชิกก่อนจ่าย พร้อมเหตุที่ได้ 0.00',
        actions: h(React.Fragment, null,
          h('button', { className: 'btn primary sm', disabled: !rows.length || isLoad || isErr, onClick: exportXls }, prcDxIcon('download', 13), ' ส่งออก Excel'),
          h('button', { className: 'btn sm', onClick: function () { prcDxGoBack(props, onToast); } }, 'กลับหน้าประมวลผล'))
      }),
      round === 'PREVIEW' ? prcDxBox('warn', 'info', h('span', null, h('b', null, 'ผลรอบทดลอง — ไม่ผูกพัน'), ' ยังไม่ใช้เป็นฐานจ่าย หักสมาคม หรือส่งต่อขั้นถัดไป จนกว่าจะยืนยันผลรอบที่หน้าประมวลปันผล'), 'r1') : null,
      round === 'COMPLETED' ? prcDxBox('ok', 'check', h('span', null, h('b', null, 'ยืนยันผลแล้ว'), ' ผลของปีนี้ถูกตรึงไว้ แก้ค่าตั้งภายหลังก็ไม่เปลี่ยนผลที่ตรึง · สมาชิกที่ถูกกันยอดจะยังไม่ถูกส่งออกจ่ายจนกว่าจะปลดที่หน้าปลดการกันยอด'), 'r2') : null,
      round === 'CANCELLED' ? prcDxBox('bad', 'info', h('span', null, h('b', null, 'รอบนี้ถูกยกเลิกแล้ว — ผลที่แสดงเก็บเป็นประวัติเท่านั้น ไม่ใช้จ่าย')), 'r3') : null,
      prcDxSec({
        title: 'ค้นหา',
        children: h('div', { className: 'icr-strip' },
          prcDxFld({ label: 'ปี', w: 120, children: h('select', { className: 'l2-select', value: dr.year, onChange: function (e) { sd('year')(e.target.value); } },
            [String(yBE), String(yBE - 1), String(yBE - 2)].map(function (y) { return h('option', { key: y, value: y }, y); })) }),
          prcDxFld({ label: 'ชนิด', w: 150, children: h('select', { className: 'l2-select', value: dr.kind, onChange: function (e) { var o = Object.assign({}, dr, { kind: e.target.value, reasonF: '' }); setDr(o); } },
            h('option', { value: 'DIVIDEND' }, 'ปันผล'), h('option', { value: 'REBATE' }, 'เฉลี่ยคืน')) }),
          prcDxFld({ label: 'เลขสมาชิก', w: 160, children: h('input', { className: 'l2-input', value: dr.qId, placeholder: 'เช่น M-900101', onChange: function (e) { sd('qId')(e.target.value); }, onKeyDown: function (e) { if (e.key === 'Enter') doSearch(); } }) }),
          prcDxFld({ label: 'ชื่อ-สกุล', w: 190, children: h('input', { className: 'l2-input', value: dr.qName, placeholder: 'ชื่อหรือนามสกุล', onChange: function (e) { sd('qName')(e.target.value); }, onKeyDown: function (e) { if (e.key === 'Enter') doSearch(); } }) }),
          prcDxFld({ label: 'เหตุที่ได้ 0.00', w: 250, children: h('select', { className: 'l2-select', value: dr.reasonF, onChange: function (e) { sd('reasonF')(e.target.value); } },
            [h('option', { key: '', value: '' }, 'ทั้งหมด')].concat(Object.keys(PRC_DM_REASONS).filter(function (c) { return dr.kind === 'DIVIDEND' ? c !== 'REBATE_BASE_ZERO_PROJECT_ONLY' : c !== 'BASE_ZERO_AFTER_WITHDRAW'; })
              .map(function (c) { return h('option', { key: c, value: c }, PRC_DM_REASONS[c]); }))) }),
          h('label', { style: { display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, alignSelf: 'flex-end', height: 32 } },
            h('input', { type: 'checkbox', checked: dr.onlyZero, onChange: function (e) { sd('onlyZero')(e.target.checked); } }), 'เฉพาะผล 0.00'),
          h('label', { style: { display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, alignSelf: 'flex-end', height: 32 }, title: dr.year === String(yBE) ? 'รอบทดลองยังไม่มีการกันยอด' : undefined },
            h('input', { type: 'checkbox', checked: dr.onlyHeld && dr.year !== String(yBE), disabled: dr.year === String(yBE), onChange: function (e) { sd('onlyHeld')(e.target.checked); } }), 'เฉพาะที่ถูกกันยอด'),
          h(window.PrcDsSearchBtns, { onSearch: function () { doSearch(); }, onReset: doReset }))
      }),
      prcDxSec({
        title: 'ผลรายสมาชิก ปี ' + year + ' ชนิด' + kindName + ' — ' + PRC_DM_ROUND_LABEL[round],
        style: { marginTop: 12 },
        children: h('div', null,
          (!isErr && !noData && !isLoad) ? h(window.PrcDsStats, { items: [
            { label: 'ผู้ได้รับ', unit: 'ราย', value: paid.length.toLocaleString('en-US') },
            { label: 'ยอดรวม', unit: 'บาท', value: prcDxFmt(sumAmt), tone: 'ok' },
            { label: 'ได้ 0.00 จากกฎ', unit: 'ราย', value: zeroRule, tone: zeroRule ? 'bad' : '' },
            showHold ? { label: 'กันยอด', unit: 'ราย', value: heldList.length, tone: heldList.length ? 'warn' : '' } : null,
            showHold ? { label: 'ยอดที่กัน', unit: 'บาท', value: prcDxFmt(sumHeld) } : null,
            showHold ? { label: 'ส่งออกจ่ายได้', unit: 'บาท', value: prcDxFmt(round === 'CANCELLED' ? 0 : sumAmt - sumHeld), tone: 'ok' } : null
          ] }) : null,
          body)
      }));
  };

  // ════════════════════════════════════════════════════════════════════
  //  SCR-104  รายงานผลต่าง R1/R2 ที่ขั้น PREVIEW (เฉลี่ยคืน)
  //  R1 = นับทุกงวดของปี · R2 = นับเฉพาะงวดหลังวันปรับโครงสร้างหนี้ (ค่าเริ่มต้นของทีม — ดูหมายเหตุหน้าจอ)
  //  ผลต่าง = R2 − R1 · ตัวเลขทั้งหมดเป็นตัวอย่างสมมติ ไม่ใช่ผลคาดหวังของโหมดใด
  // ════════════════════════════════════════════════════════════════════
  var PRC_DF_SRC = { LOAN: 'ตามระบบสินเชื่อ', REQ: 'ตามใบคำขอของระบบนี้' };
  var PRC_DF_CANCEL = {
    NONE: 'ยังไม่มีข้อมูล', LOCAL: 'บันทึกฝั่งระบบนี้', LOAN: 'ได้จากสินเชื่อ',
    CONFLICT: 'สองแหล่งวันที่ต่างกัน — ใช้ค่าของสินเชื่อ'
  };
  var PRC_DF_ERR = {
    EMPTY: 'ยังไม่ได้รับข้อมูลผิดนัดสัญญาปรับโครงสร้างหนี้ของปีนี้ (วันที่ปรับโครงสร้างว่าง) — ตรวจด้วยมือ ไม่คำนวณให้',
    MISMATCH: 'วันที่ปรับโครงสร้างสองแหล่งไม่ตรงกัน (ระบบสินเชื่อ 15 มี.ค. · ใบคำขอของระบบนี้ 20 มี.ค.) — ตรวจด้วยมือ ไม่ใช้วันที่ประชุมแทน',
    MULTI: 'สัญญานี้ปรับโครงสร้างตั้งแต่ 2 ครั้งขึ้นไป — ตรวจด้วยมือ ไม่ตัดอัตโนมัติ'
  };
  function prcDfRows() {
    var y = prcDxYearBE() - 1;
    function d(day, m) { return day + ' ' + m + ' ' + y; }
    return [
      { id: 'M-900101', ct: 'ส-910101', date: d(15, 'มี.ค.'), src: 'LOAN', r1: 0, r2: 1700, cancel: 'NONE' },
      { id: 'M-900101', ct: 'ส-910102', date: d(15, 'มี.ค.'), src: 'LOAN', r1: 0, r2: 1700, cancel: 'NONE' },   // สมาชิกเดียวมี 2 สัญญา → ผลต่างนับครั้งเดียว
      { id: 'M-900102', ct: 'ส-910201', date: d(12, 'พ.ค.'), src: 'REQ', r1: 0, r2: 2350, cancel: 'NONE' },
      { id: 'M-900103', ct: 'ส-910301', date: null, src: null, r1: null, r2: null, cancel: 'NONE', err: 'EMPTY' },
      { id: 'M-900104', ct: 'ส-910401', date: null, src: null, r1: null, r2: null, cancel: 'NONE', err: 'MISMATCH' },
      { id: 'M-900105', ct: 'ส-910501', date: null, src: null, r1: null, r2: null, cancel: 'NONE', err: 'MULTI' },
      { id: 'M-900106', ct: 'ส-910601', date: d(10, 'มิ.ย.'), src: 'LOAN', r1: 0, r2: 1700, cancel: 'LOCAL', note: 'ยกเลิกการปรับโครงสร้างมีผล 1 ต.ค. ' + y + ' (บันทึกในระบบนี้)' },
      { id: 'M-900107', ct: 'ส-910701', date: d(8, 'ก.ค.'), src: 'LOAN', r1: 0, r2: 1700, cancel: 'CONFLICT',
        note: 'สินเชื่อแจ้งยกเลิกมีผล 1 พ.ย. ' + y + ' ต่างจากที่บันทึกในระบบนี้ (1 ต.ค. ' + y + ') — ระบบใช้ค่าของสินเชื่อ กรุณาตรวจและเพิกถอนรายการที่บันทึกในระบบนี้หากไม่ถูกต้อง' },
      { id: 'M-900108', ct: 'ส-910801', date: d(2, 'ส.ค.'), src: 'REQ', r1: 0, r2: 1300, cancel: 'NONE' }
    ];
  }

  window.PrcDividendDiffReportPage = function PrcDividendDiffReportPage(props) {
    var onToast = props && props.onToast;
    var useState = React.useState, useEffect = React.useEffect;
    var yBE = prcDxYearBE();
    var year = String(yBE - 1);
    var s1 = useState('PREVIEW'), round = s1[0], setRound = s1[1];
    var s2 = useState('R2'), mode = s2[0], setMode = s2[1];            // โหมดที่ตั้งไว้ (ค่าตั้งแถว 30): R1 | R2 | EMPTY (ยังไม่ตั้ง)
    var s3 = useState('normal'), demo = s3[0], setDemo = s3[1];
    var s4 = useState(''), q = s4[0], setQ = s4[1];
    var s5 = useState('diff'), sortKey = s5[0], setSortKey = s5[1];
    var s6 = useState('desc'), sortDir = s6[0], setSortDir = s6[1];
    var s7 = useState(1), page = s7[0], setPage = s7[1];
    var s8 = useState(20), size = s8[0], setSize = s8[1];
    var s9 = useState(true), loading = s9[0], setLoading = s9[1];
    var s10 = useState(0), tick = s10[0], setTick = s10[1];
    var s11 = useState(''), dq = s11[0], setDq = s11[1];
    useEffect(function () {
      setLoading(true);
      var t = setTimeout(function () { setLoading(false); }, 450);
      return function () { clearTimeout(t); };
    }, [round, demo, tick]);

    var all = demo === 'empty' ? [] : prcDfRows();
    var used = mode === 'R1' ? 'R1' : 'R2';                            // ว่าง = ใช้ค่าเริ่มต้น R2 + เตือน (ERR-PRC-17)
    var usedName = used === 'R1' ? 'R1 — นับทุกงวดของปี' : 'R2 — นับเฉพาะงวดหลังวันปรับโครงสร้าง';
    function onSort(k) {
      if (sortKey === k) setSortDir(sortDir === 'asc' ? 'desc' : 'asc'); else { setSortKey(k); setSortDir(k === 'id' ? 'asc' : 'desc'); }
      setPage(1);
    }
    var view = all.filter(function (r) {
      var t = q.trim().toLowerCase();
      return !t || r.id.toLowerCase().indexOf(t) >= 0 || r.ct.toLowerCase().indexOf(t) >= 0;
    }).sort(function (a, b) {
      var d = 0;
      if (sortKey === 'id') d = a.id < b.id ? -1 : a.id > b.id ? 1 : (a.ct < b.ct ? -1 : 1);
      else d = ((a.r2 === null ? -1 : a.r2 - a.r1)) - ((b.r2 === null ? -1 : b.r2 - b.r1));
      return sortDir === 'asc' ? d : -d;
    });
    var pages = Math.max(1, Math.ceil(view.length / size));
    var cur = Math.min(page, pages);
    var pageRows = view.slice((cur - 1) * size, cur * size);

    // ผลต่างรวม: นับสมาชิกไม่ซ้ำ (สมาชิกมี 2 สัญญา = 2 แถว แต่ตัวเลขชุดเดียว) · ห้ามบวกข้ามแถว
    var seen = {}, sumDiff = 0, memberCnt = 0, errCnt = 0;
    all.forEach(function (r) {
      if (r.err) { errCnt++; return; }
      if (!seen[r.id]) { seen[r.id] = 1; sumDiff += (r.r2 - r.r1); memberCnt++; }
    });
    var heldRows = prcDmBuild('REBATE').filter(function (r) { return !!r.hold; });
    var isErr = demo === 'error', isLoad = loading || demo === 'loading', isEmpty = !isErr && !isLoad && all.length === 0;

    function numCell(v, isUsed) {
      return h('td', { className: 'num mono', style: { fontWeight: isUsed ? 700 : 400 } }, v === null ? '—' : prcDxFmt(v));
    }
    var usedTag = h('span', { className: 'muted', style: { fontWeight: 400, fontSize: 11, display: 'block' } }, 'ผลที่จ่ายจริง');
    var tbl = h('table', { className: 'tbl', style: { fontSize: 12.5 } },
      h('thead', null, h('tr', null,
        prcDxSortTh('เลขสมาชิก', 'id', sortKey, sortDir, onSort, false),
        h('th', null, 'สัญญา'),
        h('th', null, 'วันที่ปรับโครงสร้าง (ตามที่เจ้าหน้าที่บันทึก)'),
        h('th', { className: 'num' }, 'ผลโหมด R1 (นับทั้งปี)', used === 'R1' ? usedTag : null),
        h('th', { className: 'num' }, 'ผลโหมด R2 (นับหลังวันปรับ)', used === 'R2' ? usedTag : null),
        prcDxSortTh('ผลต่าง (R2 − R1)', 'diff', sortKey, sortDir, onSort, true),
        h('th', null, 'สถานะข้อมูลยกเลิกการปรับโครงสร้าง'),
        h('th', null, 'หมายเหตุ'))),
      isLoad ? prcDxSkeleton(8, 6) : h('tbody', null, pageRows.map(function (r, i) {
        var bad = !!r.err;
        return h('tr', { key: r.id + r.ct },
          h('td', { className: 'mono' }, r.id),
          h('td', { className: 'mono' }, r.ct),
          h('td', null, r.date ? h('div', null, r.date, h('div', { className: 'muted', style: { fontSize: 11.5 } }, PRC_DF_SRC[r.src])) : h('span', { className: 'muted' }, '—')),
          numCell(r.r1, used === 'R1' && !bad), numCell(r.r2, used === 'R2' && !bad),
          numCell(bad ? null : r.r2 - r.r1, false),
          h('td', null, prcDxPill(r.cancel === 'CONFLICT' ? 'warn' : r.cancel === 'NONE' ? '' : 'ok', PRC_DF_CANCEL[r.cancel]),
            r.cancel === 'CONFLICT' ? h('div', null, h('button', { className: 'btn sm', onClick: function () { window.__prcRcFrom = { ct: r.ct, id: r.id }; (props && typeof props.onNavigate === 'function') ? props.onNavigate('restructure-cancel') : (onToast && onToast('เปิดหน้าเพิกถอนการยกเลิกการปรับโครงสร้างไม่ได้ — ระบบไม่เพิกถอนให้เอง')); } }, 'เพิกถอนรายการที่บันทึกในระบบนี้')) : null,
            r.cancel === 'NONE' && !bad ? h('div', null, h('button', { className: 'btn sm', 'data-pc-own': '1', title: 'เฉพาะผู้มีสิทธิ์บันทึก', onClick: function () { window.__prcRcFrom = { ct: r.ct, id: r.id }; (props && typeof props.onNavigate === 'function') ? props.onNavigate('restructure-cancel') : (onToast && onToast('เปิดหน้าบันทึกการยกเลิกการปรับโครงสร้างไม่ได้')); } }, 'บันทึกการยกเลิก')) : null),
          h('td', { style: { maxWidth: 360, lineHeight: 1.6 } }, bad ? h('span', { style: { color: 'var(--error, #cf1322)' } }, PRC_DF_ERR[r.err]) : (r.note || h('span', { className: 'muted' }, '—'))));
      })));

    var body;
    if (isErr) {
      body = prcDxBox('bad', 'info', h('div', null, h('b', null, 'ยังไม่ได้รับข้อมูลผิดนัดสัญญาปรับโครงสร้างหนี้ของปี ' + year),
        h('div', null, 'จึงสร้างรายงานผลต่างไม่ได้ในตอนนี้ กรุณาลองใหม่หลังได้รับข้อมูลจากระบบสินเชื่อ'),
        h('button', { className: 'btn sm', style: { marginTop: 8 }, onClick: function () { setDemo('normal'); setTick(tick + 1); onToast && onToast('โหลดข้อมูลใหม่แล้ว'); } }, prcDxIcon('refresh', 13), ' ลองอีกครั้ง')), 'err');
    } else if (isEmpty) {
      body = prcDxBox('info', 'info', 'ไม่มีสมาชิกที่ผล R1 กับ R2 ต่างกัน', 'empty');
    } else {
      body = h('div', null,
        h('div', { className: 'table-wrap', style: { marginTop: 10, overflowX: 'auto' } }, tbl),
        (!isLoad && view.length === 0) ? h('div', { className: 'muted', style: { padding: '14px 4px', fontSize: 13 } }, 'ไม่พบรายการตามคำค้น') : null,
        !isLoad ? prcDxPager({ total: view.length, size: size, page: cur, onPage: setPage, onSize: function (n) { setSize(n); setPage(1); } }) : null);
    }

    return h('div', { className: 'prc-ds15', 'data-screen-label': 'รายงานผลต่าง R1/R2' },
      prcDxHead({
        icon: 'receipt', title: 'รายงานผลต่าง R1/R2',
        subtitle: 'เฉลี่ยคืน ปี ' + year + ' · โหมดที่ใช้ตามค่าตั้ง: ' + usedName + ' · ' + (round === 'PREVIEW' ? 'รอบทดลอง (ยังไม่ยืนยันผล)' : 'ยืนยันผลแล้ว (อ่านอย่างเดียว)'),
        actions: h(React.Fragment, null,
          h('button', { className: 'btn primary sm', disabled: isErr || isEmpty || isLoad, onClick: function () { onToast && onToast('ส่งออก Excel รายงานผลต่าง R1/R2 ปี ' + year + ' จำนวน ' + view.length + ' แถว (ต้นแบบ — ยังไม่สร้างไฟล์จริง)'); } }, prcDxIcon('download', 13), ' ส่งออก Excel'),
          h('button', { className: 'btn sm', onClick: function () { prcDxGoBack(props, onToast); } }, 'กลับหน้าประมวลผล'))
      }),
      round === 'PREVIEW' ? prcDxBox('warn', 'info', h('div', null,
        h('div', null, h('b', null, 'คำเตือนก่อนจ่ายเฉลี่ยคืน: '), 'ระบบยังไม่ได้รับข้อมูลการยกเลิกการปรับโครงสร้างหนี้จากสินเชื่อ — 3 รายถูกงดเฉลี่ยคืนด้วยเหตุผิดนัดสัญญาปรับโครงสร้าง กรุณาตรวจกับสินเชื่อว่ามีการยกเลิกการปรับโครงสร้างหรือไม่ก่อนจ่าย หากพบว่ายกเลิกจริง ให้บันทึกการยกเลิกพร้อมวันที่มีผลของสัญญาในระบบนี้แล้วคำนวณซ้ำ'),
        h('div', { className: 'table-wrap', style: { marginTop: 8, overflowX: 'auto' } }, h('table', { className: 'tbl', style: { fontSize: 12.5 } },
          h('thead', null, h('tr', null, ['เลขสมาชิก', 'สัญญา', 'วันที่ปรับโครงสร้าง', 'วิธีตัดสินที่ตั้งไว้', 'โหมดที่ใช้', 'เหตุ'].map(function (t) { return h('th', { key: t }, t); }))),
          h('tbody', null, [['M-900111', 'ส-911101', '12 ก.พ.', 'นับเป็นผิดนัดในสัญญาปรับโครงสร้าง', 'R2'], ['M-900112', 'ส-911201', '3 มิ.ย.', 'ตรวจด้วยมือ', 'R2'], ['M-900113', 'ส-911301', '20 ส.ค.', 'ไม่นับเป็นผิดนัดในสัญญาปรับโครงสร้าง', 'R2']].map(function (r) {
            return h('tr', { key: r[0] }, h('td', { className: 'mono' }, r[0]), h('td', { className: 'mono' }, r[1]), h('td', null, r[2] + ' ' + year), h('td', null, r[3]), h('td', null, r[4]), h('td', null, PRC_DM_REASONS.RESTRUCTURE_DEFAULT_3A));
          })))),
        h('div', { className: 'muted', style: { fontSize: 12, marginTop: 6 } }, 'วิธีแก้ก่อนจ่าย: ตั้งวิธีตัดสินแล้วคำนวณรอบทดลองใหม่ หรือยกเลิกรอบที่ยังไม่ถูกนำไปใช้ต่อ · ไม่มีปุ่มแก้ผลรายบุคคลด้วยมือ'),
        h('div', { style: { marginTop: 8, paddingTop: 8, borderTop: '1px solid #ffe58f' } },
          h('b', null, 'ปี ' + year + ' มี 1 เหตุการณ์ผิดนัดที่ถูกยกเลิกว่าบันทึกผิด'), ' — กรุณาตรวจรายชื่อก่อนจ่ายว่าผลเงินถูกต้อง (เตือนเท่านั้น ไม่เปลี่ยนผลเงินอัตโนมัติ): สมาชิกตัวอย่าง ญ (M-900114) สัญญา ส-911401 เหตุการณ์ผิดนัดเดือน เม.ย. เหตุผลกลับ: บันทึกผิดงวด')), 'warn39') : null,
      round === 'COMPLETED' ? prcDxBox('ok', 'check', 'ยืนยันผลรอบแล้ว — ตัวเลขในรายงานนี้ถูกตรึงตามรอบที่ยืนยัน แสดงอย่างเดียว', 'frozen') : null,
      prcDxSec({
        title: 'ค้นหา',
        style: { marginTop: 12 },
        children: h('div', { className: 'icr-strip' },
          prcDxFld({ label: 'เลขสมาชิก / เลขสัญญา', w: 260, children: h('input', { className: 'l2-input', placeholder: 'เช่น M-900101 หรือ ส-910101', value: dq, onChange: function (e) { setDq(e.target.value); }, onKeyDown: function (e) { if (e.key === 'Enter') { setQ(dq); setPage(1); } } }) }),
          h(window.PrcDsSearchBtns, { onSearch: function () { setQ(dq); setPage(1); }, onReset: function () { setDq(''); setQ(''); setPage(1); } }))
      }),
      prcDxSec({
        title: 'รายชื่อสมาชิกที่ผล R1 กับ R2 ต่างกัน',
        style: { marginTop: 12 },
        children: h('div', null,
          (!isErr && !isEmpty && !isLoad) ? h(window.PrcDsStats, { items: [
            { label: 'ผลต่างรวมของรอบ', unit: 'บาท', value: prcDxFmt(sumDiff), tone: 'ok' },
            { label: 'สมาชิกที่ผลต่างกัน', unit: 'ราย', value: memberCnt },
            { label: 'แถวที่ต้องตรวจด้วยมือ', unit: 'แถว', value: errCnt, tone: errCnt ? 'bad' : '' }
          ] }) : null,
          body)
      }),
      prcDxSec({
        title: 'รายการกันยอดของรอบนี้ (เฉลี่ยคืน)',
        style: { marginTop: 12 },
        hint: 'เป็นรายการเตือนก่อนจ่าย ไม่ทำให้ปุ่มยืนยันผลถูกปิด ไม่เปลี่ยนผล R1/R2 หรือผลเงิน · การปลดการกันยอดทำที่หน้าปลดการกันยอดเท่านั้น',
        children: round === 'PREVIEW'
          ? h('div', { className: 'muted', style: { marginTop: 8, fontSize: 13 } }, 'รอบทดลองยังไม่มีการกันยอด — ระบบกันยอดตอนยืนยันผลรอบ สมาชิกที่ถูกติ๊กอายัดจะได้ผลเท่าเดิมแต่ยอดยังไม่ถูกส่งออกจ่าย')
          : h('div', { className: 'table-wrap', style: { marginTop: 10, overflowX: 'auto' } }, h('table', { className: 'tbl', style: { fontSize: 12.5 } },
            h('thead', null, h('tr', null, h('th', null, 'เลขสมาชิก'), h('th', { className: 'num' }, 'ยอดที่ถูกกัน (บาท)'), h('th', null, 'สถานะ'), h('th', null, 'จุดที่กัน'), h('th', null, ''))),
            h('tbody', null, heldRows.map(function (r) {
              return h('tr', { key: r.id },
                h('td', { className: 'mono' }, r.id), h('td', { className: 'num mono' }, prcDxFmt(r.hold.amount)),
                h('td', null, prcDxPill(r.hold.status === 'HELD' ? 'warn' : 'ok', PRC_DM_HOLD_LABEL[r.hold.status])),
                h('td', null, PRC_DM_STEP_LABEL[r.hold.step]),
                h('td', null, h('button', { className: 'btn sm', onClick: function () { (props && typeof props.onNavigate === 'function') ? props.onNavigate('dividend-hold-release') : (onToast && onToast('เปิดหน้าปลดการกันยอดไม่ได้')); } }, 'ไปหน้าปลดการกันยอด')));
            }))))
      }));
  };
})();

// ───── hold-queue-147-149.js ─────
// ════════════════════════════════════════════════════════════════════
//  ระบบประมวลผลและจัดเก็บ (PRC) — หน้าจอต้นแบบใหม่ 2 หน้า (รันเป็นสคริปต์ธรรมดา ไม่ใช่ JSX)
//    · SCR-147  ปลดการกันยอดจ่ายปันผล/เฉลี่ยคืน (+ รายการกันยอด)      → window.PrcDividendHoldReleasePage
//    · SCR-149  คิวส่งสินเชื่อ (รายการค้างส่ง · ปล่อยคิว · ปิดรอบที่ไม่ทราบผล) → window.PrcLoanSubmitQueuePage
//  ฐานกฎ: SCR-ค ส่วนที่ 2 §4.8.1 (v0.17.18) · §4.9.2 · REQ-ประมวลผลและจัดเก็บ v0.74 (ผลรอบ 70/71)
//  ป้ายฐาน: ค่าที่เป็น [ข้อเสนอทีม]/[ข้อสมมติ ทีมตัดสิน] ติดข้อความสั้นบนจอ "ค่าตั้งต้นของทีม ยังไม่ได้รับการยืนยันจากสหกรณ์"
//  ข้อมูลสาธิตสมมติทั้งหมด (สมาชิกตัวอย่าง · M-9xxxxx) — ไม่ใช่ข้อมูลจริง · ต้นแบบไม่มีระบบสิทธิ์จริง จึงมีแถบ "เลือกผู้ใช้ตัวอย่าง"
//  ตัวช่วยส่วนกลางที่ใช้ (ถ้าไม่มีใช้ตัวสำรองในไฟล์นี้): ClHead · ClSec · PcClFld · clMoney (453-process_closing.js) · Icon
// ════════════════════════════════════════════════════════════════════
(function () {
  function h() { return React.createElement.apply(React, arguments); }

  // ── ตัวช่วยร่วม (คำนำหน้า prcHq) ──────────────────────────────────
  function prcHqHead(p) {
    if (typeof ClHead === 'function') return h(ClHead, p);
    return h('div', null, h('h1', null, p.title), h('div', null, p.subtitle), p.actions);
  }
  function prcHqSec(p, kids) {
    if (typeof ClSec === 'function') return h(ClSec, p, kids);
    return h('div', { className: 'search-card', style: p.style }, h('h3', null, p.title), kids);
  }
  function prcHqFld(p, kids) {
    if (typeof PcClFld === 'function') return h(PcClFld, p, kids);
    return h('div', { style: { width: p.w || 170 } }, h('span', null, p.label, p.required ? ' *' : ''), kids);
  }
  function prcHqMoney(v) {
    var n = Number(v) || 0;
    if (typeof clMoney === 'function') return clMoney(n, 2);
    return n.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  function prcHqIcon(name) { return typeof Icon === 'function' ? h(Icon, { name: name, size: 14 }) : null; }
  function prcHqDate(iso) {
    if (!iso) return '—';
    var d = new Date(iso + 'T00:00:00');
    return d.toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: 'numeric' });
  }
  function prcHqNow() {
    return new Date().toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short' }) + ' น.';
  }
  function prcHqPill(tone, text) { return h('span', { className: 'pill ' + tone }, text); }
  function prcHqMsg(m, i) {
    // m = { tone: 'bad' | 'warn' | 'ok', text }
    var cls = m.tone === 'bad' ? 'sr-error' : 'dn-status-alert ' + (m.tone === 'ok' ? 'ok' : 'warn');
    return h('div', { key: i, className: cls, role: m.tone === 'bad' ? 'alert' : 'status', style: { marginTop: 8 } },
      prcHqIcon('info'), ' ', m.text);
  }
  // ป้ายค่าตั้งต้นของทีม (ใช้กับกติกาที่ยัง [รอยืนยัน] ในเอกสาร)
  function prcHqTeamNote() { return null; } // ตัดป้ายต้นแบบออกตาม DS
  // แถบเลือกผู้ใช้ตัวอย่าง / สถานะหน้า (เฉพาะดูตัวอย่าง ไม่ใช่ฟังก์ชันจริง)
  function prcHqDemoBar() { return null; } // ตัดแถบสาธิตออกตาม DS
  function PrcHqFldBox(p) { return prcHqFld({ label: p.label, w: p.w || 230 }, p.children); }
  function prcHqStateBox(kind, text, onRetry) {
    if (kind === 'loading') return h('div', { className: 'muted', role: 'status', style: { padding: 24, textAlign: 'center' } }, text);
    if (kind === 'error') {
      return h('div', { className: 'sr-error', role: 'alert', style: { marginTop: 10 } }, prcHqIcon('info'), ' ', text, ' ',
        h('button', { className: 'btn sm', onClick: onRetry }, 'ลองใหม่'));
    }
    return h('div', { className: 'muted', style: { padding: 24, textAlign: 'center' } }, text);
  }
  function PrcHqModal(p) {
    return h(window.PrcDsModal, { title: p.title, tone: p.tone || 'brand', onCancel: p.onCancel, onConfirm: p.onConfirm, cancelLabel: p.cancelLabel === 'กลับไปแก้ไข' ? 'ยกเลิก' : (p.cancelLabel || 'ยกเลิก'), confirmLabel: p.confirmLabel }, p.children);
  }

  function prcHqCheck(checked, onChange, label, disabled) {
    return h('label', { style: { display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: 13, lineHeight: 1.5, marginTop: 8, cursor: disabled ? 'default' : 'pointer' } },
      h('input', { type: 'checkbox', checked: !!checked, disabled: !!disabled, onChange: function (e) { onChange(e.target.checked); }, style: { marginTop: 3 } }),
      h('span', null, label));
  }
  function prcHqTable(cols, rows, keyFn) {
    return h('div', { className: 'table-wrap', style: { marginTop: 10, overflowX: 'auto' } },
      h('table', { className: 'tbl', style: { fontSize: 12.5 } },
        h('thead', null, h('tr', null, cols.map(function (c, i) { return h('th', { key: i, className: c.num ? 'num' : '', style: { minWidth: c.w || 90 } }, c.t); }))),
        h('tbody', null, rows.map(function (r, ri) {
          return h('tr', { key: keyFn(r, ri) }, cols.map(function (c, i) { return h('td', { key: i, className: c.num ? 'num mono' : '' }, c.f(r)); }));
        }))));
  }
  function prcHqSum(list, fn) { return list.reduce(function (a, r) { return a + fn(r); }, 0); }

  // ════════════════════════════════════════════════════════════════════
  //  SCR-147 · ปลดการกันยอดจ่ายปันผล/เฉลี่ยคืน (+ รายการกันยอด)
  //  UC-PRC-47 · VAL-PRC-91 · ERR-PRC-64 (ก)–(จ) · ST-PRC-23 · ROLE-PRC-28 (deny-by-default จนผูกตอนติดตั้ง) · GN-PRC-91
  //  ผลตัดสิน D-C04 / DEC-752 [ข้อเสนอทีม — ไม่ใช่สหกรณ์ยืนยัน]: ผู้ปลด ≠ ผู้ตั้งอายัด · เหตุผลบังคับ · เก็บประวัติ · ปลดแล้วไม่จ่ายเอง
  // ════════════════════════════════════════════════════════════════════
  var PRC_HQ_USERS = {
    a: { name: 'ผู้ใช้ตัวอย่าง ก', holder: true, label: 'ผู้ถือสิทธิ์ปลด — ผู้ใช้ตัวอย่าง ก (เป็นผู้ตั้งอายัดของบางรายการ)' },
    b: { name: 'ผู้ใช้ตัวอย่าง ข', holder: true, label: 'ผู้ถือสิทธิ์ปลด — ผู้ใช้ตัวอย่าง ข (เป็นผู้ตั้งอายัดของบางรายการ)' },
    c: { name: 'ผู้ใช้ตัวอย่าง ค', holder: true, label: 'ผู้ถือสิทธิ์ปลด — ผู้ใช้ตัวอย่าง ค (ไม่ได้ตั้งอายัดรายการใด)' },
    d: { name: 'ผู้ใช้ตัวอย่าง ง', holder: false, label: 'ผู้ที่ไม่มีสิทธิ์ปลด (ดูรายการได้ ไม่เห็นปุ่มปลด)' }
  };
  var PRC_HQ_KIND = { DIVIDEND: 'ปันผล', REBATE: 'เฉลี่ยคืน' };
  var PRC_HQ_STAGE = { CONFIRM_RESULT: 'ตอนยืนยันผลรอบ', BEFORE_OUTBOUND: 'ก่อนส่งผลออกจ่าย' };
  var PRC_HQ_HSTATUS = { HELD: ['warn', 'กันยอดแล้ว'], RELEASED: ['ok', 'ปลดแล้ว'], RUN_CANCELLED: ['bad', 'รอบถูกยกเลิก'] };

  function prcHqSeedHolds() {
    // ตัวอย่างสมมติ: ปันผล 10,000.00 × 5% = 500.00 (A-PRC-141 (5)) · ยอดอื่นสมมติ
    return [
      { id: 1, mbr: 'M-900101', name: 'สมาชิกตัวอย่าง ก', kind: 'DIVIDEND', year: 2568, amt: 500, flag: true, setter: 'ผู้ใช้ตัวอย่าง ก', heldAt: '2026-01-20', stage: 'CONFIRM_RESULT', status: 'HELD' },
      { id: 2, mbr: 'M-900102', name: 'สมาชิกตัวอย่าง ข', kind: 'REBATE', year: 2568, amt: 320, flag: true, setter: 'ผู้ใช้ตัวอย่าง ข', heldAt: '2026-01-20', stage: 'CONFIRM_RESULT', status: 'HELD' },
      { id: 3, mbr: 'M-900103', name: 'สมาชิกตัวอย่าง ค', kind: 'DIVIDEND', year: 2568, amt: 1250, flag: false, setter: 'ผู้ใช้ตัวอย่าง ก', heldAt: '2026-01-22', stage: 'BEFORE_OUTBOUND', status: 'HELD' },
      { id: 4, mbr: 'M-900104', name: 'สมาชิกตัวอย่าง ง', kind: 'DIVIDEND', year: 2567, amt: 800, flag: true, setter: 'ผู้ใช้ตัวอย่าง ก', heldAt: '2025-01-18', stage: 'CONFIRM_RESULT', status: 'RELEASED',
        releasedBy: 'ผู้ใช้ตัวอย่าง ข', releasedAt: '25 ก.พ. 2568 10:15 น.', reason: 'สมาชิกนำหนังสือปลดอายัดมายื่น', docNo: 'หนังสือปลดอายัดตัวอย่าง 12/2568', flagAtRelease: true },
      { id: 5, mbr: 'M-900105', name: 'สมาชิกตัวอย่าง จ', kind: 'REBATE', year: 2567, amt: 150, flag: true, setter: 'ผู้ใช้ตัวอย่าง ข', heldAt: '2025-01-18', stage: 'CONFIRM_RESULT', status: 'RUN_CANCELLED' }
    ];
  }

  window.PrcDividendHoldReleasePage = function PrcDividendHoldReleasePage(props) {
    var useState = React.useState;
    var onToast = props && props.onToast;
    var rowsS = useState(prcHqSeedHolds), rows = rowsS[0], setRows = rowsS[1];
    var userS = useState('c'), user = userS[0], setUser = userS[1];
    var scrS = useState('normal'), scr = scrS[0], setScr = scrS[1];
    var qS = useState(''), q = qS[0], setQ = qS[1];
    var kindS = useState(''), kind = kindS[0], setKind = kindS[1];
    var stS = useState('HELD'), stFilter = stS[0], setStFilter = stS[1];
    var drS = useState({ q: '', kind: '', st: 'HELD' }), dr = drS[0], setDr = drS[1];
    var pgS = useState(1), page = pgS[0], setPage = pgS[1];
    var szS = useState(20), size = szS[0], setSize = szS[1];
    function sd(k) { return function (v) { var o = Object.assign({}, dr); o[k] = v; setDr(o); }; }
    function doSearch(d) { d = d || dr; setQ(d.q); setKind(d.kind); setStFilter(d.st); setPage(1); }
    function doReset() { var d = { q: '', kind: '', st: 'HELD' }; setDr(d); doSearch(d); }
    var selS = useState({}), sel = selS[0], setSel = selS[1];
    var reasonS = useState(''), reason = reasonS[0], setReason = reasonS[1];
    var docS = useState(''), docNo = docS[0], setDocNo = docS[1];
    var ackEndS = useState(false), ackEnd = ackEndS[0], setAckEnd = ackEndS[1];
    var ackFlagS = useState(false), ackFlag = ackFlagS[0], setAckFlag = ackFlagS[1];
    var cfS = useState(false), confirmOpen = cfS[0], setConfirmOpen = cfS[1];
    var msgS = useState([]), msgs = msgS[0], setMsgs = msgS[1];

    var me = PRC_HQ_USERS[user];
    var held = rows.filter(function (r) { return r.status === 'HELD'; });
    var shown = rows.filter(function (r) {
      if (stFilter && r.status !== stFilter) return false;
      if (kind && r.kind !== kind) return false;
      var t = q.trim();
      return !t || r.mbr.indexOf(t) >= 0 || r.name.indexOf(t) >= 0;
    });
    var picked = held.filter(function (r) { return sel[r.id]; });
    var anyFlagOn = picked.some(function (r) { return r.flag; });
    var mineSet = picked.filter(function (r) { return r.setter === me.name; });
    var canRelease = me.holder && picked.length > 0 && reason.trim() && docNo.trim() && ackEnd && (!anyFlagOn || ackFlag);

    function doRelease() {
      var out = [], released = 0, total = 0;
      var next = rows.map(function (r) {
        if (!sel[r.id]) return r;
        if (r.status !== 'HELD') { out.push({ tone: 'bad', text: 'ปลดการกันยอดรายการนี้ไม่ได้ — รายการนี้ไม่ได้อยู่ในสถานะกันยอด (สมาชิก ' + r.mbr + ')' }); return r; }
        if (r.setter === me.name) { out.push({ tone: 'bad', text: 'สมาชิก ' + r.mbr + ': ท่านเป็นผู้ตั้งอายัดรายการนี้ จึงปลดเองไม่ได้ กรุณาให้ผู้ถือสิทธิ์ปลดอีกคนดำเนินการ' }); return r; }
        released += 1; total += r.amt;
        return Object.assign({}, r, { status: 'RELEASED', releasedBy: me.name, releasedAt: prcHqNow(), reason: reason.trim(), docNo: docNo.trim(), flagAtRelease: r.flag });
      });
      setRows(next);
      if (released) {
        out.unshift({ tone: 'ok', text: 'ปลดการกันยอดแล้ว ' + released + ' ราย รวม ' + prcHqMoney(total) + ' บาท — ยอดกลับเข้าการจ่ายปกติ ส่งออกได้ในการส่งผลออกครั้งถัดไป (ระบบไม่ส่งจ่ายเอง)' });
        onToast && onToast('ปลดการกันยอด ' + released + ' ราย เรียบร้อยแล้ว');
      }
      setMsgs(out); setConfirmOpen(false);
      setSel({}); setAckEnd(false); setAckFlag(false);
      if (released) { setReason(''); setDocNo(''); }
    }

    var cols = [
      { t: '', w: 36, f: function (r) { return r.status === 'HELD' && me.holder ? h('input', { type: 'checkbox', 'aria-label': 'เลือก ' + r.mbr, checked: !!sel[r.id], onChange: function (e) { var s = Object.assign({}, sel); s[r.id] = e.target.checked; setSel(s); setMsgs([]); } }) : null; } },
      { t: 'สมาชิก', w: 170, f: function (r) { return h('span', null, h('span', { className: 'mono' }, r.mbr), ' · ', r.name); } },
      { t: 'ชนิด', w: 80, f: function (r) { return PRC_HQ_KIND[r.kind]; } },
      { t: 'ปี', w: 60, f: function (r) { return r.year; } },
      { t: 'ยอดที่กันไว้ (บาท)', num: true, w: 130, f: function (r) { return prcHqMoney(r.amt); } },
      { t: 'ติ๊กอายัดตอนนี้', w: 110, f: function (r) { return r.flag ? prcHqPill('warn', 'ยังติ๊กอายัด') : prcHqPill('ok', 'ปิดแล้ว'); } },
      { t: 'ผู้ตั้งอายัด', w: 120, f: function (r) { return r.setter; } },
      { t: 'วันที่กัน', w: 110, f: function (r) { return prcHqDate(r.heldAt); } },
      { t: 'กันตอนไหน', w: 130, f: function (r) { return PRC_HQ_STAGE[r.stage]; } },
      { t: 'สถานะ', w: 110, f: function (r) { var s = PRC_HQ_HSTATUS[r.status]; return prcHqPill(s[0], s[1]); } },
      { t: 'ผลการปลด', w: 240, f: function (r) { return r.status === 'RELEASED' ? h('span', { className: 'muted' }, 'ปลดโดย ' + r.releasedBy + ' · ' + r.releasedAt + ' · ' + r.reason) : '—'; } }
    ];
    var relRows = rows.filter(function (r) { return r.status === 'RELEASED'; });

    var tableArea;
    if (scr === 'loading') tableArea = prcHqStateBox('loading', 'กำลังโหลดรายการกันยอด…');
    else if (scr === 'error') tableArea = prcHqStateBox('error', 'อ่านสถานะอายัดของสมาชิก M-900103 ไม่ได้ จึงยังไม่ส่งยอดปันผล/เฉลี่ยคืนของรายนี้ กรุณาลองใหม่', function () { setScr('normal'); });
    else if (scr === 'empty' || shown.length === 0) tableArea = prcHqStateBox('empty', 'ไม่มีรายการกันยอด');
    else tableArea = h('div', null, prcHqTable(cols, shown.slice((Math.min(page, Math.max(1, Math.ceil(shown.length / size))) - 1) * size, Math.min(page, Math.max(1, Math.ceil(shown.length / size))) * size), function (r) { return r.id; }),
      h(window.PrcDsPager, { total: shown.length, page: page, size: size, onPage: setPage, onSize: function (n) { setSize(n); setPage(1); } }));

    var releasePanel = !me.holder ? h('div', { className: 'muted', style: { fontSize: 13 } }, 'ท่านดูรายการได้ แต่ไม่มีสิทธิ์ปลดการกันยอด จึงไม่แสดงช่องกรอกและปุ่มปลด')
      : h('div', { style: { maxWidth: 680 } },
        picked.length === 0 ? h('div', { className: 'muted', style: { fontSize: 13 } }, 'ติ๊กเลือกรายการที่ต้องการปลดจากตารางด้านบน (เลือกได้เฉพาะรายการที่กันยอดอยู่)') :
          h('div', { style: { fontSize: 13.5 } }, 'เลือกแล้ว ', h('b', null, picked.length), ' ราย · ยอดรวม ', h('b', null, prcHqMoney(prcHqSum(picked, function (r) { return r.amt; }))), ' บาท'),
        h('div', { style: { fontSize: 13, margin: '10px 0 4px' } }, 'เหตุผลการปลด ', h('span', { className: 'cfg-required' }, '*')),
        h('textarea', { className: 'l2-input', rows: 2, value: reason, style: { width: '100%', height: 'auto', resize: 'vertical' }, onChange: function (e) { setReason(e.target.value); } }),
        h('div', { style: { fontSize: 13, margin: '10px 0 4px' } }, 'เลขที่เอกสารปลดอายัด ', h('span', { className: 'cfg-required' }, '*')),
        h('input', { className: 'l2-input', value: docNo, style: { width: '100%' }, onChange: function (e) { setDocNo(e.target.value); } }),
        h('div', { className: 'muted', style: { fontSize: 12, marginTop: 4 } }, 'เลขอ้างอิงต้องเป็นเลขที่เอกสารปลดอายัด (เช่น เลขหนังสือปลด) ห้ามกรอกเลขบัตรประชาชน'),
        prcHqCheck(ackEnd, setAckEnd, 'รับทราบว่าอายัดสิ้นสุดตามเอกสารที่ระบุ (ต้องติ๊กทุกครั้งที่กดปลด)'),
        anyFlagOn ? prcHqCheck(ackFlag, setAckFlag, 'รับทราบว่าสมาชิกยังติ๊กอายัดอยู่ (มีรายการที่เลือกซึ่งสมาชิกยังติ๊กอายัดไว้)') : null,
        mineSet.length > 0 ? prcHqMsg({ tone: 'warn', text: 'ท่านเป็นผู้ตั้งอายัดของ ' + mineSet.length + ' รายการที่เลือก — ระบบจะไม่ปลดรายการเหล่านี้ให้ ต้องให้ผู้ถือสิทธิ์ปลดอีกคนทำ' }, 'mine') : null,
        h('div', { style: { display: 'flex', gap: 8, marginTop: 16, justifyContent: 'flex-end' } },
          h('button', { className: 'btn', onClick: function () { setSel({}); setReason(''); setDocNo(''); setAckEnd(false); setAckFlag(false); setMsgs([]); } }, 'ยกเลิก'),
          h('button', { className: 'btn primary', disabled: !canRelease, onClick: function () { setConfirmOpen(true); } }, 'ปลดการกันยอด')),
        prcHqTeamNote('ผู้ปลดต้องไม่ใช่ผู้ตั้งอายัดรายการนั้น · ไม่ระบุแผนกผู้ปลด'));

    return h('div', { className: 'prc-ds15' },
      prcHqHead({ icon: 'receipt', title: 'ปลดการกันยอดจ่ายปันผล/เฉลี่ยคืน', subtitle: 'รายการยอดที่กันไว้ไม่จ่ายออก เพราะสมาชิกถูกอายัด · ผู้มีสิทธิ์ปลดเป็นรายรายการ พร้อมเหตุผลและเลขเอกสาร' }),
      prcHqSec({ title: 'ค้นหา', style: { marginTop: 12 } },
        h('div', { className: 'icr-strip' },
          prcHqFld({ label: 'เลขสมาชิก / ชื่อ', w: 230 }, h('input', { className: 'l2-input', value: dr.q, placeholder: 'เช่น M-900101', onChange: function (e) { sd('q')(e.target.value); }, onKeyDown: function (e) { if (e.key === 'Enter') doSearch(); } })),
          prcHqFld({ label: 'ชนิด', w: 140 }, h('select', { className: 'l2-select', value: dr.kind, onChange: function (e) { sd('kind')(e.target.value); } }, h('option', { value: '' }, 'ทั้งหมด'), h('option', { value: 'DIVIDEND' }, 'ปันผล'), h('option', { value: 'REBATE' }, 'เฉลี่ยคืน'))),
          prcHqFld({ label: 'สถานะ', w: 160 }, h('select', { className: 'l2-select', value: dr.st, onChange: function (e) { sd('st')(e.target.value); } }, h('option', { value: '' }, 'ทั้งหมด'), h('option', { value: 'HELD' }, 'กันยอดแล้ว'), h('option', { value: 'RELEASED' }, 'ปลดแล้ว'), h('option', { value: 'RUN_CANCELLED' }, 'รอบถูกยกเลิก'))),
          h(window.PrcDsSearchBtns, { onSearch: function () { doSearch(); }, onReset: doReset }))),
      prcHqSec({ title: 'รายการกันยอด', style: { marginTop: 12 } },
        h('div', null,
          h(window.PrcDsStats, { items: [
            { label: 'กันยอดอยู่', unit: 'ราย', value: held.length, tone: held.length ? 'warn' : '' },
            { label: 'ยอดที่กันไว้', unit: 'บาท', value: prcHqMoney(prcHqSum(held, function (r) { return r.amt; })) },
            { label: 'ปลดแล้ว', unit: 'ราย', value: relRows.length, tone: 'ok' }
          ] }),
          tableArea)),
      prcHqSec({ title: 'ปลดการกันยอด', style: { marginTop: 12 } }, h('div', null, releasePanel, msgs.map(prcHqMsg))),
      prcHqSec({ title: 'รายงานการปลด', style: { marginTop: 12 }, hintX: 'อ่านอย่างเดียว · เก็บผู้ปลด เวลา เหตุผล เลขเอกสารปลด และสถานะติ๊กอายัด ณ ตอนปลด' },
        relRows.length === 0 ? prcHqStateBox('empty', 'ยังไม่มีรายการที่ปลดแล้ว') :
          prcHqTable([
            { t: 'สมาชิก', w: 150, f: function (r) { return r.mbr + ' · ' + r.name; } },
            { t: 'ยอด (บาท)', num: true, w: 110, f: function (r) { return prcHqMoney(r.amt); } },
            { t: 'ผู้ปลด', w: 120, f: function (r) { return r.releasedBy; } },
            { t: 'เวลาที่ปลด', w: 150, f: function (r) { return r.releasedAt; } },
            { t: 'เหตุผล', w: 200, f: function (r) { return r.reason; } },
            { t: 'เลขที่เอกสารปลด', w: 200, f: function (r) { return r.docNo; } },
            { t: 'ติ๊กอายัดตอนปลด', w: 120, f: function (r) { return r.flagAtRelease ? 'ยังติ๊กอยู่' : 'ปิดแล้ว'; } }
          ], relRows, function (r) { return r.id; })),
      confirmOpen ? h(PrcHqModal, { title: 'ยืนยันปลดการกันยอด', confirmLabel: 'ยืนยันปลด', cancelLabel: 'กลับไปแก้ไข', onCancel: function () { setConfirmOpen(false); }, onConfirm: doRelease },
        h('div', null,
          h('div', null, 'จะปลดการกันยอด ', h('b', null, picked.length), ' ราย ยอดรวม ', h('b', null, prcHqMoney(prcHqSum(picked, function (r) { return r.amt; }))), ' บาท'),
          h('div', null, 'เหตุผล: ', reason.trim()), h('div', null, 'เลขที่เอกสารปลดอายัด: ', docNo.trim()),
          h('div', { className: 'muted', style: { marginTop: 8 } }, 'หลังปลด ยอดจะส่งออกจ่ายได้ในการส่งผลออกครั้งถัดไป ระบบไม่ส่งจ่ายเอง · ปลดแล้วแก้กลับไม่ได้ · ระบบเก็บชื่อผู้ปลดและเวลาไว้เป็นประวัติ'))) : null);
  };

  // ════════════════════════════════════════════════════════════════════
  //  SCR-149 · คิวส่งสินเชื่อ — รายการค้างส่ง · ปล่อยคิว · ปิดรอบที่ไม่ทราบผล · เปิดช่อง
  //  UC-PRC-66 ขั้น ก–ง · VAL-PRC-114 · ERR-PRC-87 (ก)–(ฏ) · ROLE-PRC-34 (ปล่อยคิว/ตัดสิน) · ROLE-PRC-03 (เปิดช่อง) · BR-PRC-124/125/126
  //  GN-PRC-114 · ผูกสวิตช์ส่งต่อสินเชื่อ NONE → CONFIRMED (ทางเดียว ไม่ย้อน) [ข้อสมมติ Lead — ค่าตั้งต้นของทีม ยังไม่ได้รับการยืนยันจากสหกรณ์]
  // ════════════════════════════════════════════════════════════════════
  var PRC_HQ_EVENT = { COLLECTION_RESULT: 'ผลเก็บรายเดือน', RETURN_POSTED: 'คืนใบเสร็จ', RETURN_CANCELLED: 'ยกเลิกคืนใบเสร็จ', SHARE_DEBT_PAYMENT: 'โอนหุ้นชำระหนี้', SHARE_DEBT_PAYMENT_REVERSAL: 'ย้อนโอนหุ้นชำระหนี้', DEPOSIT_DEBT_PAYMENT: 'หักเงินฝากชำระหนี้', DEPOSIT_DEBT_PAYMENT_REVERSAL: 'ย้อนหักเงินฝากชำระหนี้', LOAN_ADJUST: 'ใบปรับปรุงหนี้', LOAN_ADJUST_REVERSAL: 'ย้อนใบปรับปรุงหนี้' };
  var PRC_HQ_QSTATUS = { PENDING: ['warn', 'รอส่ง'], HELD: ['warn', 'ค้างรอปล่อย'], SENT: ['warn', 'ส่งแล้ว รอผล'], ACKED: ['ok', 'สินเชื่อรับแล้ว'], REJECTED: ['bad', 'สินเชื่อปฏิเสธ'], UNKNOWN_RESULT: ['bad', 'ไม่ทราบผล'], CLOSED_NOTPOSTED: ['warn', 'ผู้ปฏิบัติปิดเพื่อส่งใหม่'] };
  var PRC_HQ_OPEN = ['HELD', 'PENDING', 'SENT', 'UNKNOWN_RESULT'];
  var PRC_HQ_QUSERS = { op: 'ผู้ปฏิบัติคิวส่งสินเชื่อ (ปล่อยคิว · ตัดสินรายการ)', cfg: 'ผู้ตั้งค่าระบบ (เปิดช่องส่งไปสินเชื่อ)', both: 'ผู้ปฏิบัติคิว + ผู้ตั้งค่าระบบ', none: 'ผู้ที่ไม่มีสิทธิ์ (ดูรายงานได้อย่างเดียว)' };
  // ค้นรายการในสินเชื่อ (ง1) — ข้อมูลสาธิต · แถวที่ชนิดรายการเดียวกันถูกอ้างแล้วเลือกไม่ได้ (ERR-PRC-87 (ฎ))
  var PRC_HQ_LEDGER = [
    { id: 'LL-90001', date: '2026-01-05', what: 'ลดต้น จากผลเก็บ', amt: 4000, inst: 'งวดที่ 1', taken: false },
    { id: 'LL-90002', date: '2026-01-05', what: 'ลดต้น จากผลเก็บ', amt: 4000, inst: 'งวดที่ 1', taken: true }
  ];
  function prcHqItem(id, contract, mbr, name, ev, doc, date, amt, dir, status, extra) {
    return Object.assign({ id: id, contract: contract, mbr: mbr, name: name, ev: ev, doc: doc, date: date, amt: amt, dir: dir, status: status, round: 1, created: '2026-11-05', method: 'READBACK', rb: 'notfound', rbRef: '', ackRef: '', rej: '', wait: 0, rev: false, noresend: false, closedBy: '' }, extra || {});
  }
  function prcHqSeedQueue() {
    // ตัวอย่างสมมติตรงกับตัวอย่างในหน้าจอ: ค้างขณะสวิตช์ยังไม่เปิด 4,000.00 × 3 = 12,000.00 (5 ม.ค. · 5 ก.พ. · 5 มี.ค.)
    return [
      prcHqItem(1, 'ส-90004', 'M-900201', 'สมาชิกตัวอย่าง ก', 'COLLECTION_RESULT', 'RC-0001', '2026-01-05', 4000, 'ลด', 'HELD'),
      prcHqItem(2, 'ส-90004', 'M-900201', 'สมาชิกตัวอย่าง ก', 'COLLECTION_RESULT', 'RC-0002', '2026-02-05', 4000, 'ลด', 'HELD'),
      prcHqItem(3, 'ส-90004', 'M-900201', 'สมาชิกตัวอย่าง ก', 'COLLECTION_RESULT', 'RC-0003', '2026-03-05', 4000, 'ลด', 'HELD'),
      prcHqItem(4, 'ส-90007', 'M-900202', 'สมาชิกตัวอย่าง ข', 'COLLECTION_RESULT', 'RC-0101', '2026-02-05', 2500, 'ลด', 'HELD', { rb: 'found', rbRef: 'LL-77012' }),
      prcHqItem(5, 'ส-90007', 'M-900202', 'สมาชิกตัวอย่าง ข', 'RETURN_POSTED', 'RT-0101', '2026-02-20', 2500, 'เพิ่ม', 'HELD', { rev: true }),
      prcHqItem(6, 'ส-90011', 'M-900203', 'สมาชิกตัวอย่าง ค', 'COLLECTION_RESULT', 'RC-0201', '2026-03-05', 1800, 'ลด', 'HELD', { rb: 'unreadable' }),
      prcHqItem(7, 'ส-90015', 'M-900204', 'สมาชิกตัวอย่าง ง', 'COLLECTION_RESULT', 'RC-0301', '2026-03-05', 3000, 'ลด', 'UNKNOWN_RESULT', { noresend: true }),
      prcHqItem(8, 'ส-90016', 'M-900205', 'สมาชิกตัวอย่าง จ', 'COLLECTION_RESULT', 'RC-0401', '2026-04-05', 4200, 'ลด', 'UNKNOWN_RESULT', { noresend: true, rb: 'found', rbRef: 'LL-88123' }),
      prcHqItem(9, 'ส-90018', 'M-900206', 'สมาชิกตัวอย่าง ฉ', 'LOAN_ADJUST', 'ADJ-0501', '2026-04-10', 900, 'ลด', 'SENT', { method: 'MANUAL' }),
      prcHqItem(10, 'ส-90020', 'M-900207', 'สมาชิกตัวอย่าง ช', 'COLLECTION_RESULT', 'RC-0601', '2026-01-05', 4000, 'ลด', 'REJECTED', { rej: 'สินเชื่อไม่รับรายการวันที่ย้อนหลัง', wait: 2 }),
      prcHqItem(11, 'ส-90020', 'M-900207', 'สมาชิกตัวอย่าง ช', 'COLLECTION_RESULT', 'RC-0602', '2026-02-05', 4000, 'ลด', 'PENDING'),
      prcHqItem(12, 'ส-90020', 'M-900207', 'สมาชิกตัวอย่าง ช', 'COLLECTION_RESULT', 'RC-0603', '2026-03-05', 4000, 'ลด', 'PENDING'),
      prcHqItem(13, 'ส-90022', 'M-900208', 'สมาชิกตัวอย่าง ซ', 'COLLECTION_RESULT', 'RC-0701', '2026-04-05', 2000, 'ลด', 'SENT')
    ];
  }
  function prcHqByDate(a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : a.id - b.id; }
  function prcHqRadio(name, checked, onChange, label, disabled) {
    return h('label', { style: { display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, marginTop: 6 } },
      h('input', { type: 'radio', name: name, checked: !!checked, disabled: !!disabled, onChange: onChange }), h('span', null, label));
  }
  function prcHqDays(iso) { return Math.max(0, Math.floor((Date.now() - new Date(iso + 'T00:00:00').getTime()) / 864e5)); }

  window.PrcLoanSubmitQueuePage = function PrcLoanSubmitQueuePage(props) {
    var useState = React.useState;
    var onToast = props && props.onToast;
    var itS = useState(prcHqSeedQueue), items = itS[0], setItems = itS[1];
    var swS = useState({ on: false, by: '', at: '', why: '' }), sw = swS[0], setSw = swS[1];
    var uS = useState('both'), user = uS[0], setUser = uS[1];
    var scS = useState('normal'), scr = scS[0], setScr = scS[1];
    var tabS = useState(1), tab = tabS[0], setTab = tabS[1];
    var fS = useState({ contract: '', mbr: '', ev: '', st: 'OPEN' }), f = fS[0], setF = fS[1];
    var fdS = useState({ contract: '', mbr: '', ev: '', st: 'OPEN' }), fd = fdS[0], setFd = fdS[1];
    var selS = useState({}), selC = selS[0], setSelC = selS[1];
    var viewS = useState(''), view = viewS[0], setView = viewS[1];
    var relS = useState(false), relOpen = relS[0], setRelOpen = relS[1];
    var m1S = useState([]), msgs1 = m1S[0], setMsgs1 = m1S[1];
    var pickS = useState(null), pickId = pickS[0], setPickId = pickS[1];
    var chkS = useState({ res: null, manual: '', ref: '' }), chk = chkS[0], setChk = chkS[1];
    var frmS = useState({ mode: '', ledger: '', why: '', ev: '' }), frm = frmS[0], setFrm = frmS[1];
    var decS = useState(''), dec = decS[0], setDec = decS[1];
    var m2S = useState([]), msgs2 = m2S[0], setMsgs2 = m2S[1];
    var opS = useState({ a: false, b: false, why: '' }), op = opS[0], setOp = opS[1];
    var opCfS = useState(false), opConfirm = opCfS[0], setOpConfirm = opCfS[1];

    var canQ = user === 'op' || user === 'both';
    var canOpen = user === 'cfg' || user === 'both';
    var meName = 'ผู้ใช้ตัวอย่าง ' + (user === 'cfg' ? 'ผู้ตั้งค่า' : 'ผู้ปฏิบัติคิว');
    var heldAll = items.filter(function (r) { return r.status === 'HELD'; });
    var shown = items.filter(function (r) {
      if (f.contract && r.contract !== f.contract.trim()) return false;
      if (f.mbr && r.mbr !== f.mbr.trim()) return false;
      if (f.ev && r.ev !== f.ev) return false;
      if (f.st === 'OPEN') return PRC_HQ_OPEN.indexOf(r.status) >= 0 || (r.status === 'REJECTED' && !r.closedBy);
      return f.st === 'ALL' || r.status === f.st;
    });
    // สรุปต่อสัญญา (แท็บ 1) — เฉพาะผลเก็บ/คืนใบ แยกยอด
    var contracts = [];
    shown.forEach(function (r) {
      var c = contracts.filter(function (x) { return x.no === r.contract; })[0];
      if (!c) { c = { no: r.contract, mbr: r.mbr, name: r.name, list: [] }; contracts.push(c); }
      c.list.push(r);
    });
    function agg(c) {
      var ds = c.list.map(function (r) { return r.date; }).sort();
      return {
        n: c.list.length, held: c.list.filter(function (r) { return r.status === 'HELD'; }).length,
        coll: prcHqSum(c.list.filter(function (r) { return r.ev === 'COLLECTION_RESULT'; }), function (r) { return r.amt; }),
        ret: prcHqSum(c.list.filter(function (r) { return r.ev.indexOf('RETURN') === 0; }), function (r) { return r.amt; }),
        from: ds[0], to: ds[ds.length - 1], rev: c.list.some(function (r) { return r.rev; }),
        chk: c.list.some(function (r) { return PRC_HQ_OPEN.indexOf(r.status) >= 0; })
      };
    }
    var pickedC = contracts.filter(function (c) { return selC[c.no] && agg(c).held > 0; });
    var canRelease = canQ && sw.on && pickedC.length > 0;

    function doRelease() {
      var out = [], next = items.slice(), relC = 0;
      pickedC.forEach(function (c) {
        var list = next.filter(function (r) { return r.contract === c.no && r.status === 'HELD'; }).sort(prcHqByDate);
        var stop = false, rel = 0;
        list.forEach(function (r) {
          if (stop) return;
          var ix = next.indexOf(r);
          if (r.rb === 'unreadable') { out.push({ tone: 'bad', text: 'ตรวจผลจากระบบสินเชื่อไม่ได้ จึงยังปล่อยรายการของสัญญา ' + c.no + ' ไม่ได้ กรุณาลองใหม่หรือแจ้งผู้ดูแลระบบ' }); stop = true; return; }
          if (r.rb === 'found') { next[ix] = Object.assign({}, r, { status: 'ACKED', ackRef: r.rbRef, ackMode: 'อ่านกลับพบ' }); out.push({ tone: 'warn', text: 'รายการเลขที่ ' + r.doc + ' สินเชื่อลงแล้ว ไม่ส่งซ้ำ' }); return; }
          next[ix] = Object.assign({}, r, { status: 'PENDING', relBy: meName, relAt: prcHqNow() }); rel += 1;
        });
        if (rel) relC += 1;
        if (rel) out.unshift({ tone: 'ok', text: 'สัญญา ' + c.no + ': ปล่อยคิว ' + rel + ' รายการ ระบบส่งเรียงตามวันที่รับเงิน เก่า → ใหม่ ทีละรายการ' });
      });
      setItems(next); setMsgs1(out); setRelOpen(false); setSelC({});
      onToast && (relC === pickedC.length ? onToast('สั่งปล่อยคิวแล้ว ' + relC + ' สัญญา') : onToast('สั่งปล่อยคิวแล้ว ' + relC + ' สัญญา จาก ' + pickedC.length + ' สัญญาที่เลือก — อีก ' + (pickedC.length - relC) + ' สัญญาปล่อยไม่ได้ ดูแถบแจ้งเตือน', 'warn'));
    }

    // ── แท็บ 2: รอตัดสิน ──
    var pending = items.filter(function (r) { return r.status === 'UNKNOWN_RESULT' || (r.status === 'SENT' && r.method === 'MANUAL') || (r.status === 'REJECTED' && !r.closedBy); });
    var it = items.filter(function (r) { return r.id === pickId; })[0];
    function pickRow(r) { setPickId(r.id); setChk({ res: null, manual: '', ref: '' }); setFrm({ mode: '', ledger: '', why: '', ev: '' }); setMsgs2([]); }
    function doCheck() {
      if (it.method === 'MANUAL') return;
      if (it.rb === 'unreadable') {
        setChk({ res: null, manual: '', ref: '', at: prcHqNow(), unread: true });
        setMsgs2([]); /* แสดงข้อความแดงที่แถบผลใต้ปุ่มเพียงแถบเดียว */
        onToast && onToast('ตรวจที่สินเชื่อไม่ได้ผล — อ่านผลจากระบบสินเชื่อไม่ได้ ลองใหม่อีกครั้ง');
        return;
      }
      setChk({ res: it.rb === 'found' ? 'found' : 'notfound', manual: '', ref: it.rbRef, at: prcHqNow() }); setMsgs2([]);
      onToast && onToast(it.rb === 'found' ? 'ตรวจที่สินเชื่อแล้ว — พบในสินเชื่อ (อ้างอิง ' + it.rbRef + ')' : 'ตรวจที่สินเชื่อแล้ว — ไม่พบในสินเชื่อ');
    }
    function setManual(v) {
      if (v === 'notfound' && it.rb === 'found') { setMsgs2([{ tone: 'bad', text: 'พบรายการนี้ในระบบสินเชื่อแล้ว (อ้างอิง ' + it.rbRef + ') กรุณาเลือก ลงรายการแล้ว' }]); return; }
      setMsgs2([]); setChk({ res: v, manual: v, ref: chk.ref });
    }
    var evOk = frm.why.trim() && frm.ev.trim();
    var canAck = canQ && chk.res === 'found' && chk.ref.trim();
    var canResend = canQ && chk.res === 'notfound' && evOk && (it && (it.status === 'UNKNOWN_RESULT' || it.method === 'MANUAL'));
    var canRej = canQ && it && it.status === 'REJECTED' && frm.mode && evOk && (frm.mode === '2' || frm.ledger);
    function applyDec() {
      var now = prcHqNow(), next = items.slice(), ix = next.indexOf(it), nid = Math.max.apply(null, items.map(function (r) { return r.id; })) + 1;
      var closeInfo = { closedBy: meName, closedAt: now, closeWhy: frm.why.trim(), closeEv: frm.ev.trim() };
      var newRound = Object.assign({}, it, { id: nid, status: 'PENDING', round: it.round + 1, noresend: false, rej: '', closedBy: '' });
      if (dec === 'ack') next[ix] = Object.assign({}, it, { status: 'ACKED', ackRef: chk.ref.trim(), ackMode: it.method === 'MANUAL' ? 'ผู้ปฏิบัติยืนยันเอง' : 'อ่านกลับพบ', noresend: false });
      if (dec === 'resend') { next[ix] = Object.assign({}, it, closeInfo, { status: 'CLOSED_NOTPOSTED', noresend: false }); next.push(newRound); }
      if (dec === 'rej1') next[ix] = Object.assign({}, it, closeInfo, { status: 'ACKED', ackRef: frm.ledger, ackMode: 'ผู้ปฏิบัติปิดเรื่อง' });
      if (dec === 'rej2') { next[ix] = Object.assign({}, it, closeInfo); next.push(newRound); }
      setItems(next); setDec(''); setPickId(null);
      setMsgs2([{ tone: 'ok', text: dec === 'ack' || dec === 'rej1' ? 'ปิดเป็น สินเชื่อรับแล้ว เรียบร้อย ไม่ส่งซ้ำ' : 'ปิดรอบเดิมเป็นประวัติแล้ว และสร้างรอบใหม่รอส่ง (วันที่มีผลเดิม)' }]);
      onToast && onToast('ตัดสินรายการเรียบร้อยแล้ว');
    }
    function doOpenChannel() {
      setSw({ on: true, by: meName, at: prcHqNow(), why: op.why.trim() }); setOpConfirm(false); setTab(1);
      onToast && onToast('เปิดช่องส่งไปสินเชื่อแล้ว — รายการที่ค้างจะไม่ถูกส่งเอง ต้องมีผู้สั่งปล่อย');
    }

    function listArea(body) {
      if (scr === 'loading') return prcHqStateBox('loading', 'กำลังโหลดรายการค้างส่ง…');
      if (scr === 'error') return prcHqStateBox('error', 'ไม่สามารถอ่านรายการค้างส่งได้ กรุณาลองใหม่', function () { setScr('normal'); });
      return body;
    }
    // ── แท็บ 1 ──
    var itemCols = [
      { t: 'ชนิดรายการ', w: 150, f: function (r) { return PRC_HQ_EVENT[r.ev]; } },
      { t: 'เลขเอกสารต้นทาง', w: 110, f: function (r) { return r.doc; } },
      { t: 'วันที่รับเงินจริง', w: 110, f: function (r) { return prcHqDate(r.date); } },
      { t: 'จำนวน (ทิศ)', num: true, w: 130, f: function (r) { return prcHqMoney(r.amt) + ' (' + r.dir + ')'; } },
      { t: 'สถานะ', w: 150, f: function (r) { var s = PRC_HQ_QSTATUS[r.status]; return prcHqPill(s[0], s[1]); } },
      { t: 'รอบที่ส่ง', w: 70, f: function (r) { return r.round; } },
      { t: 'ผลที่สินเชื่อตอบ / เลขอ้างอิง', w: 220, f: function (r) { return r.ackRef ? r.ackRef + ' (' + r.ackMode + ')' : r.rej || '—'; } },
      { t: 'ห้ามส่งซ้ำ', w: 150, f: function (r) { return r.noresend ? 'ห้ามส่งซ้ำ จนตรวจผล' : '—'; } },
      { t: 'ค้างมาแล้ว (วัน)', num: true, w: 100, f: function (r) { return prcHqDays(r.created); } }
    ];
    var tab1 = listArea(h('div', null,
      h('div', { className: 'icr-strip' },
        prcHqFld({ label: 'เลขที่สัญญา', w: 120 }, h('input', { className: 'l2-input', value: fd.contract, onChange: function (e) { setFd(Object.assign({}, fd, { contract: e.target.value })); } })),
        prcHqFld({ label: 'เลขสมาชิก', w: 120 }, h('input', { className: 'l2-input', value: fd.mbr, onChange: function (e) { setFd(Object.assign({}, fd, { mbr: e.target.value })); } })),
        prcHqFld({ label: 'ชนิดรายการ', w: 190 }, h('select', { className: 'l2-select', value: fd.ev, onChange: function (e) { setFd(Object.assign({}, fd, { ev: e.target.value })); } }, [h('option', { key: '', value: '' }, 'ทั้งหมด')].concat(Object.keys(PRC_HQ_EVENT).map(function (k) { return h('option', { key: k, value: k }, PRC_HQ_EVENT[k]); })))),
        prcHqFld({ label: 'สถานะ', w: 190 }, h('select', { className: 'l2-select', value: fd.st, onChange: function (e) { setFd(Object.assign({}, fd, { st: e.target.value })); } }, [h('option', { key: 'OPEN', value: 'OPEN' }, 'ที่ยังเปิดอยู่'), h('option', { key: 'ALL', value: 'ALL' }, 'ทั้งหมด')].concat(Object.keys(PRC_HQ_QSTATUS).map(function (k) { return h('option', { key: k, value: k }, PRC_HQ_QSTATUS[k][1]); })))),
        h(window.PrcDsSearchBtns, { onSearch: function () { setF(fd); setSelC({}); }, onReset: function () { var z = { contract: '', mbr: '', ev: '', st: 'OPEN' }; setFd(z); setF(z); setSelC({}); } })),
      contracts.length === 0 ? prcHqStateBox('empty', 'ไม่มีรายการค้างส่งสินเชื่อ') :
        prcHqTable([
          { t: '', w: 34, f: function (c) { return canQ && agg(c).held > 0 ? h('input', { type: 'checkbox', 'aria-label': 'เลือกสัญญา ' + c.no, checked: !!selC[c.no], onChange: function (e) { var s = Object.assign({}, selC); s[c.no] = e.target.checked; setSelC(s); setMsgs1([]); } }) : null; } },
          { t: 'เลขที่สัญญา', w: 100, f: function (c) { return c.no; } },
          { t: 'สมาชิก', w: 170, f: function (c) { return c.mbr + ' · ' + c.name; } },
          { t: 'จำนวนรายการ', num: true, w: 90, f: function (c) { return agg(c).n; } },
          { t: 'ยอดผลเก็บ (บาท)', num: true, w: 120, f: function (c) { return agg(c).coll ? prcHqMoney(agg(c).coll) : '–'; } },
          { t: 'ยอดคืนใบเสร็จ (บาท)', num: true, w: 130, f: function (c) { return agg(c).ret ? prcHqMoney(agg(c).ret) : '–'; } },
          { t: 'วันที่รับเงินเก่าสุด – ใหม่สุด', w: 220, f: function (c) { return prcHqDate(agg(c).from) + ' – ' + prcHqDate(agg(c).to); } },
          { t: 'มีรายการย้อน', w: 90, f: function (c) { return agg(c).rev ? 'ใช่' : 'ไม่'; } },
          { t: 'ใบเรียกเก็บ: เข้าคิวตรวจ', w: 130, f: function (c) { return agg(c).chk ? 'ใช่' : 'ไม่'; } },
          { t: '', w: 90, f: function (c) { return h('button', { className: 'btn sm', onClick: function () { setView(view === c.no ? '' : c.no); } }, 'ดูรายการ'); } }
        ], contracts, function (c) { return c.no; }),
      h('div', { style: { display: 'flex', alignItems: 'center', gap: 12, marginTop: 12 } },
        canQ ? h('button', { className: 'btn primary', disabled: !canRelease, onClick: function () { setRelOpen(true); } }, 'ปล่อยคิวที่เลือก') : null,
        canQ && !sw.on ? h('span', { className: 'muted', style: { fontSize: 12.5 } }, 'ยังเปิดช่องส่งไปสินเชื่อไม่ได้ จึงปล่อยรายการค้างไม่ได้') : null),
      msgs1.map(prcHqMsg),
      view ? prcHqSec({ title: 'รายการของสัญญา ' + view, style: { marginTop: 12 }, hint: 'เรียงตามวันที่รับเงินจริง เก่า → ใหม่ (สลับลำดับไม่ได้)' }, prcHqTable(itemCols, shown.filter(function (r) { return r.contract === view; }).sort(prcHqByDate), function (r) { return r.id; })) : null));

    // ── แท็บ 2 ──
    var tab2 = listArea(pending.length === 0 ? prcHqStateBox('empty', 'ไม่มีรายการรอตัดสิน (รวมถึงไม่มีรายการติดรอผู้ปฏิบัติตรวจ)') : h('div', null,
      prcHqTable([
        { t: 'เลขที่สัญญา', w: 100, f: function (r) { return r.contract; } },
        { t: 'ชนิดรายการ', w: 150, f: function (r) { return PRC_HQ_EVENT[r.ev]; } },
        { t: 'วันที่รับเงินจริง', w: 110, f: function (r) { return prcHqDate(r.date); } },
        { t: 'จำนวน (ทิศ)', num: true, w: 130, f: function (r) { return prcHqMoney(r.amt) + ' (' + r.dir + ')'; } },
        { t: 'สถานะ', w: 150, f: function (r) { var s = PRC_HQ_QSTATUS[r.status]; return prcHqPill(s[0], s[1]); } },
        { t: 'เหตุที่สินเชื่อปฏิเสธ', w: 210, f: function (r) { return r.rej || '—'; } },
        { t: 'แถวที่รออยู่ข้างหลัง', num: true, w: 110, f: function (r) { return r.status === 'REJECTED' ? r.wait : '–'; } },
        { t: '', w: 80, f: function (r) { return canQ ? h('button', { className: 'btn sm', onClick: function () { pickRow(r); } }, 'ตัดสิน') : null; } }
      ], pending, function (r) { return r.id; }),
      !canQ ? h('div', { className: 'muted', style: { fontSize: 13, marginTop: 8 } }, 'ท่านไม่มีสิทธิ์ตัดสินรายการส่งสินเชื่อ จึงไม่แสดงปุ่มตัดสิน') : null));
    var decide = null;
    if (it && canQ) {
      var rejected = it.status === 'REJECTED';
      var evFields = [
        h('div', { key: 'w', style: { fontSize: 13, margin: '10px 0 4px' } }, 'เหตุผลที่ปิด ', h('span', { className: 'cfg-required' }, '*')),
        h('textarea', { key: 'wt', className: 'l2-input', rows: 2, value: frm.why, style: { width: '100%', height: 'auto', resize: 'vertical' }, onChange: function (e) { setFrm(Object.assign({}, frm, { why: e.target.value })); } }),
        h('div', { key: 'e', style: { fontSize: 13, margin: '10px 0 4px' } }, 'หลักฐาน/ผลที่ตรวจ ', h('span', { className: 'cfg-required' }, '*')),
        h('input', { key: 'et', className: 'l2-input', maxLength: 60, value: frm.ev, style: { width: '100%' }, onChange: function (e) { setFrm(Object.assign({}, frm, { ev: e.target.value })); } }),
        h('div', { key: 'en', className: 'muted', style: { fontSize: 12, marginTop: 4 } }, 'ห้ามกรอกเลขบัตรประชาชน')
      ];
      decide = prcHqSec({ title: (rejected ? 'ปิดเรื่องรายการที่สินเชื่อปฏิเสธ' : 'ตรวจที่สินเชื่อ') + ' — สัญญา ' + it.contract + ' · ' + PRC_HQ_EVENT[it.ev] + ' ' + prcHqMoney(it.amt) + ' บาท', style: { marginTop: 12 } },
        h('div', { style: { maxWidth: 720 } },
          rejected ? h('div', null,
            h('div', { className: 'muted', style: { fontSize: 13 } }, 'สินเชื่อปฏิเสธเพราะ: ' + it.rej + ' · แถวถัดไปของสัญญานี้ยังรออยู่ ' + it.wait + ' รายการ (ระบบไม่ส่งซ้ำเอง)'),
            prcHqRadio('closeMode', frm.mode === '1', function () { setFrm(Object.assign({}, frm, { mode: '1' })); }, 'สินเชื่อมีรายการนี้แล้ว (ลงด้วยมือ/แก้ที่สินเชื่อ)'),
            prcHqRadio('closeMode', frm.mode === '2', function () { setFrm(Object.assign({}, frm, { mode: '2' })); }, 'ส่งใหม่หลังแก้เหตุที่ถูกปฏิเสธ (สร้างรอบใหม่ วันที่มีผลเดิม)'),
            frm.mode === '1' ? h('div', null, h('div', { style: { fontSize: 13, marginTop: 10 } }, 'ค้นรายการในสินเชื่อ — เลือก 1 แถว'),
              prcHqTable([
                { t: 'เลือก', w: 60, f: function (l) { return h('input', { type: 'radio', name: 'ledger', disabled: l.taken, checked: frm.ledger === l.id, onChange: function () { setFrm(Object.assign({}, frm, { ledger: l.id })); } }); } },
                { t: 'เลขที่แถวในสินเชื่อ', w: 120, f: function (l) { return l.id; } },
                { t: 'วันที่', w: 110, f: function (l) { return prcHqDate(l.date); } },
                { t: 'รายการ', w: 130, f: function (l) { return l.what; } },
                { t: 'จำนวน (บาท)', num: true, w: 110, f: function (l) { return prcHqMoney(l.amt); } },
                { t: 'งวด', w: 80, f: function (l) { return l.inst; } },
                { t: 'ถูกอ้างแล้วหรือไม่', w: 230, f: function (l) { return l.taken ? 'เลือกไม่ได้ — รายการประเภทเดียวกันนี้ถูกอ้างไปแล้ว' : 'ยังไม่ถูกอ้าง'; } }
              ], PRC_HQ_LEDGER, function (l) { return l.id; })) : null,
            evFields,
            h('div', { style: { marginTop: 12 } }, h('button', { className: 'btn primary sm', disabled: !canRej, onClick: function () { setDec(frm.mode === '1' ? 'rej1' : 'rej2'); } }, 'ปิดเรื่อง')))
          : h('div', null,
            it.method === 'READBACK' ? h('div', null, h('button', { className: 'btn sm', onClick: doCheck }, 'ตรวจที่สินเชื่อ (อ่านกลับ)'),
              chk.at ? h('div', { 'data-testid': 'hq-readback-result', role: 'status', className: chk.res === 'found' ? 'dn-status-alert ok' : (chk.res === 'notfound' ? 'dn-status-alert warn' : 'sr-error'), style: { marginTop: 8 } },
                prcHqIcon(chk.res === 'found' ? 'check' : 'info'),
                h('span', null, ' ' + (chk.res === 'found' ? 'พบในสินเชื่อ — เลขอ้างอิง ' + chk.ref : (chk.res === 'notfound' ? 'ไม่พบในสินเชื่อ — ยังไม่มีรายการนี้ที่สินเชื่อ' : 'ตรวจผลจากระบบสินเชื่อไม่ได้ จึงยังปิดรอบหรือส่งซ้ำไม่ได้ กรุณาลองใหม่หรือแจ้งผู้ดูแลระบบ')) + ' · ตรวจเมื่อ ' + chk.at)) : null) :
              h('div', null, h('div', { className: 'muted', style: { fontSize: 13 } }, 'ใบปรับปรุงหนี้: ผู้ปฏิบัติตรวจที่หน้าสินเชื่อแล้วเลือกผลที่ตรวจ'),
                prcHqRadio('manual', chk.manual === 'found', function () { setManual('found'); }, 'พบรายการในสินเชื่อ (ลงรายการแล้ว)'),
                prcHqRadio('manual', chk.manual === 'notfound', function () { setManual('notfound'); }, 'ไม่พบ และอ่านได้ (ยืนยันว่าไม่ได้ลงรายการ)')),
            chk.res === 'found' ? h('div', null,
              h('div', { style: { fontSize: 13, margin: '10px 0 4px' } }, 'เลขอ้างอิงผลที่สินเชื่อ ', h('span', { className: 'cfg-required' }, '*')),
              h('input', { className: 'l2-input', maxLength: 60, value: chk.ref, disabled: it.method === 'READBACK', style: { width: 260 }, onChange: function (e) { setChk(Object.assign({}, chk, { ref: e.target.value })); } }),
              h('div', { style: { marginTop: 12 } }, h('button', { className: 'btn primary sm', disabled: !canAck, onClick: function () { setDec('ack'); } }, 'ลงรายการแล้ว (ปิดเป็น สินเชื่อรับแล้ว)'))) : null,
            chk.res === 'notfound' ? h('div', null, evFields,
              h('div', { style: { marginTop: 12 } }, h('button', { className: 'btn primary sm', disabled: !canResend, onClick: function () { setDec('resend'); } }, 'ปิดรอบเพื่อส่งใหม่'),
                h('span', { className: 'muted', style: { fontSize: 12, marginLeft: 8 } }, 'ไม่ใช่การที่สินเชื่อปฏิเสธ'))) : null)),
        msgs2.map(prcHqMsg));
    }
    // ── แท็บ 3 ──
    var tab3 = h('div', { style: { maxWidth: 640 } },
      sw.on ? h('div', { className: 'dn-status-alert ok', role: 'status' }, prcHqIcon('check'), h('span', null, 'เปิดช่องส่งไปสินเชื่อแล้ว โดย ' + sw.by + ' · ' + sw.at + ' · เหตุผล: ' + sw.why + ' — ไม่มีปุ่มปิดช่องหรือย้อนกลับ · รายการที่ค้างก่อนเปิดจะไม่ถูกส่งเอง ต้องมีผู้สั่งปล่อยคิวที่แท็บแรก'))
        : h('div', null,
          h('div', { style: { fontSize: 13.5 } }, 'รายการที่ยังไม่ส่ง (ช่องยังปิด) ค้างอยู่ ', h('b', null, heldAll.length), ' รายการ'),
          prcHqCheck(op.a, function (v) { setOp(Object.assign({}, op, { a: v })); }, 'ผู้ออกแบบสินเชื่อยืนยันจุดรับและการลงรายการตามที่ระบบนี้ส่งไปแล้ว'),
          prcHqCheck(op.b, function (v) { setOp(Object.assign({}, op, { b: v })); }, 'ทดสอบอ่านข้อมูลจากระบบสินเชื่อได้แล้ว'),
          h('div', { style: { fontSize: 13, margin: '10px 0 4px' } }, 'เหตุผลที่เปิดช่อง ', h('span', { className: 'cfg-required' }, '*')),
          h('textarea', { className: 'l2-input', rows: 2, value: op.why, style: { width: '100%', height: 'auto', resize: 'vertical' }, onChange: function (e) { setOp(Object.assign({}, op, { why: e.target.value })); } }),
          (!op.a || !op.b || !op.why.trim()) ? h('div', { className: 'muted', style: { fontSize: 12, marginTop: 6 } }, 'ยังเปิดช่องส่งไปสินเชื่อไม่ได้ — ต้องติ๊กรับรองครบทั้งสองข้อและระบุเหตุผลก่อน') : null,
          h('div', { style: { marginTop: 12 } }, h('button', { className: 'btn primary sm', disabled: !(op.a && op.b && op.why.trim()), onClick: function () { setOpConfirm(true); } }, 'เปิดช่อง')),
          h('div', { className: 'muted', style: { fontSize: 12, marginTop: 6 } }, 'เปิดแล้วปิดกลับไม่ได้')));

    var tabs = [[1, 'รายการค้างส่ง (ต่อสัญญา)'], [2, 'รอตัดสิน']].concat(canOpen ? [[3, 'เปิดช่อง']] : []);
    var curTab = (tab === 3 && !canOpen) ? 1 : tab;
    return h('div', { className: 'prc-ds15' },
      prcHqHead({ icon: 'receipt', title: 'คิวส่งสินเชื่อ', subtitle: 'รายการผลเก็บ/คืนใบเสร็จที่รอส่งไปลงหนี้ที่ระบบสินเชื่อ · ปล่อยคิวเมื่อเปิดช่องแล้ว · ตัดสินรายการที่ส่งแล้วไม่ทราบผล · หน้านี้ไม่แก้ยอดหนี้เอง' }),
      h('div', { className: 'icr-strip', style: { marginTop: 12 } },
        h('div', { style: { fontSize: 13 } }, 'ช่องส่งไปสินเชื่อ (ผลเก็บ · คืนใบเสร็จ · โอนหุ้นชำระหนี้): ', sw.on ? prcHqPill('ok', 'เปิดแล้ว') : prcHqPill('warn', 'ยังไม่เปิด')),
        h('div', { style: { fontSize: 13 } }, 'ช่องส่งไปสินเชื่อ (หักเงินฝากชำระหนี้): ', prcHqPill('warn', 'ยังไม่เปิด'))),
      prcHqDemoBar([
        { label: 'ผู้ใช้ตัวอย่าง', w: 360, value: user, set: function (v) { setUser(v); setSelC({}); setPickId(null); setMsgs1([]); }, opts: Object.keys(PRC_HQ_QUSERS).map(function (k) { return [k, PRC_HQ_QUSERS[k]]; }) },
        { label: 'สถานะหน้าจอ', w: 190, value: scr, set: setScr, opts: [['normal', 'ปกติ'], ['loading', 'กำลังโหลด'], ['error', 'อ่านข้อมูลไม่ได้']] }
      ]),
      prcHqSec({ title: 'คิวส่งสินเชื่อ', style: { marginTop: 12 } },
        h('div', null,
          h(window.PrcDsTabs, { tabs: tabs.map(function (t) { return [t[0], t[1], t[0] === 1 ? contracts.length : t[0] === 2 ? pending.length : null]; }), value: curTab, onChange: function (v) { setTab(v); } }),
          curTab === 1 ? tab1 : curTab === 2 ? tab2 : tab3)),
      curTab === 2 ? decide : null,
      relOpen ? h(PrcHqModal, { title: 'ยืนยันปล่อยคิว', confirmLabel: 'ยืนยันปล่อยคิว', onCancel: function () { setRelOpen(false); }, onConfirm: doRelease },
        h('div', null, pickedC.map(function (c) { var a = agg(c); return h('div', { key: c.no, style: { marginBottom: 6 } }, 'สัญญา ' + c.no + ': ' + a.held + ' รายการที่ค้าง · ยอดผลเก็บ ' + prcHqMoney(a.coll) + ' บาท · ยอดคืนใบ ' + prcHqMoney(a.ret) + ' บาท · วันที่รับเงิน ' + prcHqDate(a.from) + ' – ' + prcHqDate(a.to)); }),
          h('div', { className: 'muted', style: { marginTop: 8 } }, 'ระบบจะอ่านกลับจากระบบสินเชื่อก่อนส่งทุกรายการ · รายการที่สินเชื่อลงแล้วจะไม่ส่งซ้ำ · ส่งเรียงตามวันที่รับเงิน เก่า → ใหม่ ทีละรายการ'))) : null,
      dec && it ? h(PrcHqModal, { title: dec === 'resend' || dec === 'rej2' ? 'ยืนยันส่งใหม่' : 'ยืนยันปิดเป็น สินเชื่อรับแล้ว', onCancel: function () { setDec(''); }, onConfirm: applyDec },
        dec === 'resend' ? 'รอบเดิมจะถูกเก็บเป็นประวัติ (ผู้ปฏิบัติปิดเพื่อส่งใหม่ ไม่ใช่สินเชื่อปฏิเสธ) และระบบสร้างรอบใหม่รอส่ง ใช้วันที่รับเงินเดิม'
          : dec === 'rej2' ? 'รอบเดิมจะถูกเก็บเป็นประวัติ และระบบสร้างรอบใหม่รอส่ง ใช้วันที่มีผลเดิม'
          : 'รายการนี้จะถูกปิดเป็น สินเชื่อรับแล้ว อ้างอิง ' + (dec === 'ack' ? chk.ref : frm.ledger) + ' และจะไม่ถูกส่งซ้ำ') : null,
      opConfirm ? h(PrcHqModal, { title: 'ยืนยันเปิดช่องส่งไปสินเชื่อ', confirmLabel: 'ยืนยันเปิดช่อง', onCancel: function () { setOpConfirm(false); }, onConfirm: doOpenChannel },
        'เมื่อเปิดแล้ว ปิดกลับไม่ได้ · รายการที่ค้างอยู่ ' + heldAll.length + ' รายการจะไม่ถูกส่งเอง ต้องมีผู้ถือสิทธิ์สั่งปล่อยคิวก่อน · ระบบบันทึกผู้เปิด เวลา และเหตุผลไว้') : null);
  };
})();

// ───── deposit-deduct-110-111.js ─────
// ════════════════════════════════════════════════════════════════════
//  ระบบประมวลผลและจัดเก็บ › หักเงินฝากชำระหนี้ (สมาชิกลาออกยังมีหนี้เหลือ)
//  2 หน้าจอ ใช้ข้อมูลร่วมกันผ่าน window.PRC_DEPOSIT_DEDUCT_LIST
//    SCR-110  PrcDepositDeductEntryPage    บันทึกรายการ + ส่งอนุมัติ + ยกเลิกก่อนอนุมัติ   (ROLE-PRC-08)
//    SCR-111  PrcDepositDeductApprovePage  อนุมัติ / ไม่อนุมัติ                              (ROLE-PRC-09)
//  ฐานกฎ: REQ-257 · BR-PRC-034 · AC-REQ-257-5 · UC-PRC-17 · ST-PRC-10 · VAL-PRC-32 · ERR-PRC-19/22/26
//  ป้ายฐานกฎ: [ข้อเสนอ] [ข้อสมมติ] [รอยืนยัน] ตามเอกสาร SCR-ค ส่วนที่ 1 §5 (v0.14) — ไม่ใช่การยืนยันจากสหกรณ์
//  ข้อมูลในไฟล์นี้เป็นข้อมูลสมมติไม่ระบุตัวตน · ธงความยินยอมอ่านจากตัวแปรสาธิต
//  window.PRC_DEPOSIT_DEDUCT_CONSENT_DEMO (หน้า SCR-112 จริงอยู่ที่ agent อื่น — หน้านี้ไม่แก้ธง)
//  ไม่มีหักอัตโนมัติ · ไม่ทำเป็นชุด · ไม่มีถอนความยินยอม (หลักที่ห้ามเปลี่ยน — SCR-ค §5)
// ════════════════════════════════════════════════════════════════════
(function () {
  var h = function () { return React.createElement.apply(React, arguments); };

  // ─── ข้อมูลสาธิตร่วม (ประกาศถ้ายังไม่มี) ───────────────────────────
  // ผู้ใช้สาธิต: roles = สิทธิ์ที่ถือ (08 ผู้ทำ · 09 ผู้อนุมัติ · 10 ผู้ดูแลธง) · [ข้อสมมติ] การผูกสิทธิ์จริงตั้งที่ผู้ดูแลระบบ
  var DEPT_TN = 'แผนกทะเบียนหุ้นและติดตามหนี้ (ทน)';
  window.PRC_DEPOSIT_DEDUCT_STAFF_DEMO = window.PRC_DEPOSIT_DEDUCT_STAFF_DEMO || [
    { code: 'ST-01', name: 'เจ้าหน้าที่ ก', dept: 'ฝ่ายประมวลผลและจัดเก็บ', roles: ['08'] },
    { code: 'ST-02', name: 'เจ้าหน้าที่ ข', dept: DEPT_TN, roles: ['08', '09'] },
    { code: 'ST-03', name: 'เจ้าหน้าที่ ค', dept: DEPT_TN, roles: ['09'] },
    { code: 'ST-04', name: 'ผู้ดูแลข้อมูลตั้งต้น ง', dept: DEPT_TN, roles: ['09', '10'] },
    { code: 'ST-05', name: 'เจ้าหน้าที่ จ', dept: 'ฝ่ายสินเชื่อ', roles: [] }
  ];
  // ธงความยินยอมรายประเภท/แบบสัญญา (แทนข้อมูลของ SCR-112) · ไม่มีแถว = ไม่ทราบ (VAL-PRC-32 (9) · A-PRC-85)
  window.PRC_DEPOSIT_DEDUCT_CONSENT_DEMO = window.PRC_DEPOSIT_DEDUCT_CONSENT_DEMO || []; // ว่าง: อ่านธงจากหน้า SCR-112 (PRC_DEPOSIT_CONSENT) · ใช้เฉพาะค่าที่ปุ่มสาธิตตั้งทับ
  // สมาชิกลาออกที่ยังมีหนี้เหลือหลังโอนหุ้น (ตัวเลขสมมติ) · บัญชีเงินฝาก "อ่านจากระบบเงินฝาก" (สมมติ)
  window.PRC_DEPOSIT_DEDUCT_MEMBERS = window.PRC_DEPOSIT_DEDUCT_MEMBERS || [
    { id: 'M-900001', name: 'สมาชิกตัวอย่าง ก', exitDate: '2026-10-31', debt: 20000, loanType: 'เงินกู้พิเศษ', loanForm: 'แบบสัญญาเงินกู้พิเศษ ตัวอย่าง 1',
      accounts: [{ ref: 'A-0001', label: 'ออมทรัพย์ ···0001', balance: 25000 }, { ref: 'A-0002', label: 'ประจำ ···0002', balance: 10000 }] },
    { id: 'M-900002', name: 'สมาชิกตัวอย่าง ข', exitDate: '2026-10-31', debt: 15000, loanType: 'เงินกู้พิเศษ', loanForm: 'แบบสัญญาเงินกู้พิเศษ ตัวอย่าง 2',
      accounts: [{ ref: 'A-0003', label: 'ออมทรัพย์ ···0003', balance: 8000 }] },
    { id: 'M-900003', name: 'สมาชิกตัวอย่าง ค', exitDate: '2026-11-05', debt: 12000, loanType: 'เงินกู้ฉุกเฉิน', loanForm: '',
      accounts: [{ ref: 'A-0004', label: 'ออมทรัพย์ ···0004', balance: 30000 }] },
    { id: 'M-900004', name: 'สมาชิกตัวอย่าง ง', exitDate: '2026-11-05', debt: 0, loanType: 'เงินกู้พิเศษ', loanForm: 'แบบสัญญาเงินกู้พิเศษ ตัวอย่าง 1',
      accounts: [{ ref: 'A-0005', label: 'ออมทรัพย์ ···0005', balance: 5000 }] },
    { id: 'M-900005', name: 'สมาชิกตัวอย่าง จ', exitDate: '2026-11-10', debt: 9000, loanType: 'เงินกู้พิเศษ', loanForm: 'แบบสัญญาเงินกู้พิเศษ ตัวอย่าง 1', failFirstRead: true,
      accounts: [{ ref: 'A-0006', label: 'ออมทรัพย์ ···0006', balance: 9000 }] }
  ];
  window.PRC_DEPOSIT_DEDUCT_LIST = window.PRC_DEPOSIT_DEDUCT_LIST || [];
  // ข้อมูลตัวอย่างตั้งต้น (2026-12-16) — ให้หน้าอนุมัติมีรายการให้ดู
  if (!window.PRC_DEPOSIT_DEDUCT_LIST.length && !window.PRC_DEPOSIT_DEDUCT_SEEDED) {
    window.PRC_DEPOSIT_DEDUCT_SEEDED = true;
    window.PRC_DEPOSIT_DEDUCT_SEQ = 4;
    var mk = function (no, mi, acc, amt, status, at, extra) {
      var mm = window.PRC_DEPOSIT_DEDUCT_MEMBERS[mi], a = mm.accounts[acc];
      return Object.assign({ no: no, memberId: mm.id, memberName: mm.name, exitDate: mm.exitDate, exitReason: 'ลาออก', debtBefore: mm.debt, loanType: mm.loanType, loanForm: mm.loanForm,
        flagSnapshot: prcDdFlagOf(mm.loanType, mm.loanForm), flagChangedBySnapshot: '', lines: [{ ref: a.ref, label: a.label, amount: amt }], total: amt, preparerNote: '', attachment: '',
        preparedBy: 'ST-01', preparedByName: 'เจ้าหน้าที่ ก', preparedAt: at, status: status, approver: '', approverName: '', approverNote: '', decidedAt: '', debitMsg: '' }, extra || {});
    };
    window.PRC_DEPOSIT_DEDUCT_LIST.push(
      mk('HDD-000001', 4, 0, 9000, 'DEBITED', '2026-11-12', { approver: 'ST-03', approverName: 'เจ้าหน้าที่ ค', decidedAt: '2026-11-13', debitMsg: 'ตัดบัญชีสำเร็จ — หนี้ลดลง 9,000.00 บาท' }),
      mk('HDD-000002', 2, 0, 12000, 'REJECTED', '2026-11-14', { approver: 'ST-03', approverName: 'เจ้าหน้าที่ ค', approverNote: 'สมาชิกขอชำระเงินสดเอง', decidedAt: '2026-11-15' }),
      mk('HDD-000003', 1, 0, 8000, 'PENDING_APPROVAL', '2026-12-10'),
      mk('HDD-000004', 0, 0, 20000, 'PENDING_APPROVAL', '2026-12-14')
    );
  }
  window.PRC_DEPOSIT_DEDUCT_USER = window.PRC_DEPOSIT_DEDUCT_USER || 'ST-01';

  // ─── ตัวช่วยภายใน ──────────────────────────────────────────────────
  var PRC_DD_STATUS = {
    PENDING_APPROVAL: { t: 'รออนุมัติ', k: 'warn' },
    APPROVED: { t: 'อนุมัติแล้ว — รอผลตัดบัญชี', k: 'warn' },
    DEBITED: { t: 'ตัดบัญชีแล้ว', k: 'ok' },
    DEBIT_FAILED: { t: 'ตัดบัญชีไม่สำเร็จ', k: 'bad' },
    REJECTED: { t: 'ไม่อนุมัติ', k: 'bad' },
    CANCELLED: { t: 'ยกเลิกแล้ว', k: 'bad' }
  };
  var PRC_DD_FLAG_TXT = { HAS: 'มี', UNKNOWN: 'ไม่ทราบ', NONE: 'ไม่มี' };
  var PRC_DD_FLAG_KIND = { HAS: 'ok', UNKNOWN: 'warn', NONE: 'bad' };
  var PRC_DD_TEAM_NOTE = 'ค่าตั้งต้นของทีม ยังไม่ได้รับการยืนยันจากสหกรณ์';

  function prcDdMoney(v) {
    var n = Number(v) || 0;
    if (typeof clMoney === 'function') return clMoney(n);
    return n.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  function prcDdR2(n) { return Math.round((Number(n) || 0) * 100) / 100; }
  function prcDdThDate(iso) {
    var p = String(iso || '').slice(0, 10).split('-');
    return p.length === 3 ? p[2] + '/' + p[1] + '/' + (Number(p[0]) + 543) : '—';
  }
  function prcDdNowIso() {
    var d = new Date();
    return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  }
  function prcDdStaff(code) {
    var l = window.PRC_DEPOSIT_DEDUCT_STAFF_DEMO;
    for (var i = 0; i < l.length; i++) if (l[i].code === code) return l[i];
    return null;
  }
  function prcDdHasRole(user, role) { return !!user && user.roles.indexOf(role) >= 0; }
  // ธงของสัญญานั้นเท่านั้น (ประเภท+แบบสัญญา) · ไม่มีแถว = ไม่ทราบ — ห้ามเหมารวมทั้งประเภท
  function prcDdFlagRow(type, form) {
    // 1) ค่าที่ปุ่มสาธิตบนหน้าอนุมัติตั้งทับไว้ (จำลองผู้ดูแลเปลี่ยนธงหลังส่งอนุมัติ)
    var l = window.PRC_DEPOSIT_DEDUCT_CONSENT_DEMO;
    for (var i = 0; i < l.length; i++) if (l[i].type === type && l[i].form === form) return l[i];
    // 2) ธงจริงของต้นแบบจากหน้า "ธงความยินยอมให้หักเงินฝาก" (SCR-112) — ไม่มีแถว = ไม่ทราบ (ไม่เหมารวมทั้งประเภท)
    var st = window.PRC_DEPOSIT_CONSENT;
    if (st && typeof st.lookup === 'function') {
      var r = st.lookup(type, form);
      if (r && r.found) return { type: type, form: form, flag: r.flag, changedBy: r.by || '' };
    }
    return null;
  }
  function prcDdFlagOf(type, form) { var r = prcDdFlagRow(type, form); return r ? r.flag : 'UNKNOWN'; }
  function prcDdFlagBy(type, form) { var r = prcDdFlagRow(type, form); return r ? r.changedBy : ''; }
  function prcDdMember(id) {
    var l = window.PRC_DEPOSIT_DEDUCT_MEMBERS;
    for (var i = 0; i < l.length; i++) if (l[i].id === id) return l[i];
    return null;
  }
  function prcDdNextNo() {
    window.PRC_DEPOSIT_DEDUCT_SEQ = (window.PRC_DEPOSIT_DEDUCT_SEQ || 0) + 1;
    return 'HDD-' + ('00000' + window.PRC_DEPOSIT_DEDUCT_SEQ).slice(-6);
  }
  // ผู้ที่อนุมัติได้ในหลักการ = ถือสิทธิ์อนุมัติ และไม่ใช่ผู้ทำรายการ (ERR-PRC-26 เมื่อไม่มี)
  function prcDdEligibleApprovers(entry) {
    return window.PRC_DEPOSIT_DEDUCT_STAFF_DEMO.filter(function (s) {
      return prcDdHasRole(s, '09') && s.code !== entry.preparedBy;
    });
  }

  function prcDdFld(label, w, required, grow, children) {
    if (typeof PcClFld === 'function') return h(PcClFld, { label: label, w: w, required: required, grow: grow }, children);
    return h('div', { className: 'icr-fld', style: { width: w || 170 } }, h('span', { className: 'icr-fld-l' }, label), children);
  }
  function prcDdSec(title, hint, children, style) {
    if (typeof ClSec === 'function') return h(ClSec, { title: title, hint: hint, style: style }, children);
    return h('div', { className: 'search-card icr-sec', style: style }, h('h3', null, title), children, hint && h('div', { className: 'muted' }, hint));
  }
  function prcDdHead(title, subtitle, actions) {
    if (typeof ClHead === 'function') return h(ClHead, { icon: 'money', title: title, subtitle: subtitle, actions: actions });
    return h('div', { className: 'icr-form-head' }, h('h1', null, title), h('div', null, subtitle), h('div', null, actions));
  }
  function prcDdRo(value, mono, num) {
    var empty = value === undefined || value === null || value === '';
    return h('div', { className: 'icr-ro' + (mono ? ' mono' : '') + (num ? ' num' : '') + (empty ? ' empty' : '') }, empty ? '—' : value);
  }
  function prcDdIcon(name, size) { return typeof Icon === 'function' ? h(Icon, { name: name, size: size || 14 }) : null; }
  function prcDdAlert(kind, text, style) {
    return h('div', { className: kind === 'err' ? 'sr-error' : 'dn-status-alert warn', style: style || { marginTop: 10 } }, prcDdIcon('info', 15), h('span', null, text));
  }
  function prcDdPill(kind, text) { return h('span', { className: 'pill ' + kind }, text); }
  function prcDdStatusPill(code) { var s = PRC_DD_STATUS[code] || { t: code, k: 'warn' }; return prcDdPill(s.k, s.t); }
  function prcDdFlagPill(flag) { return prcDdPill(PRC_DD_FLAG_KIND[flag], PRC_DD_FLAG_TXT[flag]); }
  function prcDdUserPickerUnused(user, onChange) {
    return prcDdFld('ผู้ใช้ที่กำลังทำรายการ (ส่วนสาธิต)', 300, false, false,
      h('select', { className: 'l2-select', value: user ? user.code : '', onChange: function (e) { onChange(e.target.value); } },
        window.PRC_DEPOSIT_DEDUCT_STAFF_DEMO.map(function (s) {
          return h('option', { key: s.code, value: s.code }, s.name + ' — ' + s.dept);
        })));
  }
  function prcDdTh(txt, num, w) { return h('th', { key: txt, className: num ? 'num' : '', style: w ? { minWidth: w } : undefined }, txt); }
  function prcDdTable(head, body) {
    return h('div', { className: 'table-wrap', style: { marginTop: 10, overflowX: 'auto' } },
      h('table', { className: 'tbl', style: { fontSize: 12.5 } }, h('thead', null, h('tr', null, head)), h('tbody', null, body)));
  }
  function prcDdUseMounted() {
    var ref = React.useRef(true);
    React.useEffect(function () { ref.current = true; return function () { ref.current = false; }; }, []);
    return ref;
  }

  // ════════════════════════════════════════════════════════════════
  //  SCR-110  หักเงินฝากชำระหนี้ — บันทึกรายการ  (ROLE-PRC-08)
  // ════════════════════════════════════════════════════════════════
  window.PrcDepositDeductEntryPage = function PrcDepositDeductEntryPage(props) {
    var onToast = props && props.onToast;
    var mounted = prcDdUseMounted();
    var s1 = React.useState(0), setTick = s1[1];
    var bump = function () { setTick(function (t) { return t + 1; }); };
    var userCode = 'ST-01';  // ผู้ทำรายการ (สิทธิ์บันทึกรายการ)
    var s3 = React.useState(''), q = s3[0], setQ = s3[1];
    var s3b = React.useState(''), dq = s3b[0], setDq = s3b[1];
    var s3c = React.useState(''), dlq = s3c[0], setDlq = s3c[1];
    var s3d = React.useState(1), pg1 = s3d[0], setPg1 = s3d[1];
    var s3e = React.useState(20), sz1 = s3e[0], setSz1 = s3e[1];
    var s3f = React.useState(1), pg2 = s3f[0], setPg2 = s3f[1];
    var s3g = React.useState(20), sz2 = s3g[0], setSz2 = s3g[1];
    var s4 = React.useState(null), selId = s4[0], setSelId = s4[1];          // สมาชิกที่เลือกทำรายการ
    var s5 = React.useState(false), loading = s5[0], setLoading = s5[1];     // กำลังอ่านบัญชีจากระบบเงินฝาก
    var s6 = React.useState(''), loadErr = s6[0], setLoadErr = s6[1];
    var s7 = React.useState({}), picked = s7[0], setPicked = s7[1];          // ref → ติ๊กเลือกบัญชี
    var s8 = React.useState({}), amts = s8[0], setAmts = s8[1];              // ref → จำนวนที่หัก (ข้อความ)
    var s9 = React.useState(''), note = s9[0], setNote = s9[1];
    var s10 = React.useState(''), attach = s10[0], setAttach = s10[1];
    var s11 = React.useState(''), saved = s11[0], setSaved = s11[1];         // ข้อความหลังส่งอนุมัติ
    var s12 = React.useState(''), cancelId = s12[0], setCancelId = s12[1];   // รายการที่รอยืนยันยกเลิก
    var s13 = React.useState(''), listQ = s13[0], setListQ = s13[1];

    var user = prcDdStaff(userCode);
    var canDo = prcDdHasRole(user, '08');
    var m = selId ? prcDdMember(selId) : null;
    var list = window.PRC_DEPOSIT_DEDUCT_LIST;

    var clearForm = function () { setSelId(null); setPicked({}); setAmts({}); setNote(''); setAttach(''); setLoadErr(''); setLoading(false); };
    var pick = function (mem) {
      clearForm(); setSaved(''); setLoading(true);
      // อ่านบัญชีจากระบบเงินฝาก [ข้อเสนอ] — จำลองรอสั้น ๆ · สมาชิก จ อ่านพลาดครั้งแรกเพื่อแสดงสถานะข้อผิดพลาด
      setTimeout(function () {
        if (!mounted.current) return;
        setLoading(false);
        if (mem.failFirstRead && !mem.readTried) { mem.readTried = true; setLoadErr('อ่านบัญชีเงินฝากของ ' + mem.id + ' ไม่สำเร็จ — กดทำรายการอีกครั้ง'); return; }
        setSelId(mem.id);
      }, 600);
    };

    // ตรวจรายบรรทัด/ยอดรวม (VAL-PRC-32 (3) (6) · ERR-PRC-22 (ก)(ค))
    var flag = m ? prcDdFlagOf(m.loanType, m.loanForm) : 'UNKNOWN';
    var lines = [], errs = [], total = 0, onCount = 0;
    if (m) {
      m.accounts.forEach(function (a) {
        if (!picked[a.ref]) return;
        onCount++;
        var amt = prcDdR2(parseFloat(amts[a.ref]));
        if (!(amt > 0)) { errs.push('บัญชี ' + a.label + ': กรุณาระบุจำนวนที่หัก'); return; }
        if (amt > a.balance) errs.push('ตัดบัญชี ' + a.label + ' ไม่สำเร็จ — ยอดเงินฝากไม่พอ (มี ' + prcDdMoney(a.balance) + ' บาท)');
        total = prcDdR2(total + amt);
        lines.push({ ref: a.ref, label: a.label, amount: amt });
      });
      if (total > m.debt) errs.push('จำนวนที่หักรวม ' + prcDdMoney(total) + ' บาท เกินหนี้เหลือ ' + prcDdMoney(m.debt) + ' บาท');
    }
    var blockReason = '';
    if (!canDo) blockReason = 'ผู้ใช้นี้ไม่ได้รับสิทธิ์บันทึกรายการหักเงินฝากชำระหนี้';
    else if (m && m.debt <= 0) blockReason = 'ไม่มีหนี้เหลือ';
    else if (m && flag === 'NONE') blockReason = 'สัญญาประเภท ' + m.loanType + ' ไม่มีข้อความยินยอมให้หักเงินฝาก';
    else if (m && onCount === 0) blockReason = 'เลือกบัญชีเงินฝากอย่างน้อย 1 บัญชี';
    else if (errs.length) blockReason = errs[0];
    var canSubmit = !!m && !blockReason;

    var submit = function () {
      if (!canSubmit) return;
      var e = {
        no: prcDdNextNo(), memberId: m.id, memberName: m.name, exitDate: m.exitDate, exitReason: 'ลาออก',
        debtBefore: m.debt, loanType: m.loanType, loanForm: m.loanForm,
        flagSnapshot: flag, flagChangedBySnapshot: prcDdFlagBy(m.loanType, m.loanForm),
        lines: lines, total: total, preparerNote: note.trim(), attachment: attach.trim(),
        preparedBy: user.code, preparedByName: user.name, preparedAt: prcDdNowIso(),
        status: 'PENDING_APPROVAL', approver: '', approverName: '', approverNote: '', decidedAt: '', debitMsg: ''
      };
      list.push(e);
      var none = prcDdEligibleApprovers(e).length === 0;
      setSaved('ส่งอนุมัติแล้ว — เลขที่รายการ ' + e.no + ' ของ ' + m.id + ' จำนวน ' + prcDdMoney(total) + ' บาท · ยังไม่ตัดเงินฝาก จนกว่าผู้อนุมัติ (ต้องไม่ใช่ผู้ทำรายการ) จะอนุมัติ' +
        (none ? ' · ยังไม่มีผู้อนุมัติที่ไม่ใช่ผู้ทำรายการของสมาชิก ' + m.id + ' — รายการค้างรออนุมัติ' : ''));
      onToast && onToast('ส่งอนุมัติรายการหักเงินฝาก ' + e.no + ' แล้ว');
      clearForm(); bump();
    };
    var doCancel = function (e) {
      e.status = 'CANCELLED'; e.decidedAt = prcDdNowIso(); setCancelId('');
      onToast && onToast('ยกเลิกรายการ ' + e.no + ' แล้ว — ไม่มีการตัดเงินฝาก'); bump();
    };

    // ─ ส่วนที่ 2: เลือกสมาชิก ─
    var cands = window.PRC_DEPOSIT_DEDUCT_MEMBERS.filter(function (x) {
      return !q.trim() || (x.id + ' ' + x.name).toLowerCase().indexOf(q.trim().toLowerCase()) >= 0;
    });
    var pickRows = cands.length === 0
      ? [h('tr', { key: 'none' }, h('td', { colSpan: 6, className: 'muted', style: { textAlign: 'center', padding: 18 } }, 'ไม่พบสมาชิกลาออกที่ตรงกับคำค้น'))]
      : cands.map(function (x) {
        return h('tr', { key: x.id, className: x.id === selId ? 'selected' : '' },
          h('td', { className: 'mono' }, x.id), h('td', null, x.name), h('td', { className: 'mono' }, prcDdThDate(x.exitDate)),
          h('td', null, 'ลาออก'), h('td', { className: 'num mono' }, prcDdMoney(x.debt)),
          h('td', null, h('button', { className: 'btn primary sm', disabled: !canDo || loading, onClick: function () { pick(x); } }, 'ทำรายการ')));
      });

    // ─ ส่วนที่ 3: ฟอร์มรายการ ─
    var form = null;
    if (loading) {
      form = prcDdSec('รายการหักเงินฝาก', null, h('div', { className: 'muted', style: { padding: 14 } }, 'กำลังอ่านบัญชีเงินฝากจากระบบเงินฝาก…'), { marginTop: 12 });
    } else if (loadErr) {
      form = prcDdSec('รายการหักเงินฝาก', null, prcDdAlert('err', loadErr), { marginTop: 12 });
    } else if (m && m.debt <= 0) {
      form = prcDdSec('รายการหักเงินฝาก', null, prcDdAlert('warn', 'ไม่มีหนี้เหลือ ไม่ต้องทำขั้นนี้ (' + m.id + ' ' + m.name + ')'), { marginTop: 12 });
    } else if (m) {
      var accRows = m.accounts.map(function (a) {
        var on = !!picked[a.ref];
        return h('tr', { key: a.ref },
          h('td', null, h('input', { type: 'checkbox', checked: on, onChange: function (e) { var v = e.target.checked; setPicked(function (p) { var n = Object.assign({}, p); n[a.ref] = v; return n; }); } })),
          h('td', null, a.label), h('td', { className: 'num mono' }, prcDdMoney(a.balance)),
          h('td', { className: 'muted' }, 'ไม่พบข้อมูลจากระบบเงินฝาก'),
          h('td', { className: 'num' }, h('input', { className: 'l2-input', type: 'number', min: 0, step: '0.01', style: { width: 130, textAlign: 'right' }, disabled: !on, placeholder: '0.00',
            value: amts[a.ref] || '', onChange: function (e) { var v = e.target.value; setAmts(function (p) { var n = Object.assign({}, p); n[a.ref] = v; return n; }); } })));
      });
      var sameMember = list.filter(function (e) { return e.memberId === m.id && e.status === 'PENDING_APPROVAL'; }).length;
      form = prcDdSec('รายการหักเงินฝาก — ' + m.id + ' ' + m.name, null, h('div', null,
        h('div', { className: 'icr-strip' },
          prcDdFld('สมาชิก', 150, false, false, prcDdRo(m.id, true)),
          prcDdFld('เหตุที่ต้องทำขั้นนี้', 180, false, false, prcDdRo('ลาออก (วันที่ ' + prcDdThDate(m.exitDate) + ')')),
          prcDdFld('หนี้เหลือหลังโอนหุ้น (บาท)', 200, false, false, prcDdRo(prcDdMoney(m.debt), true, true))),
        sameMember > 0 && prcDdAlert('warn', 'สมาชิกรายนี้มีรายการรออนุมัติอยู่แล้ว ' + sameMember + ' รายการ — ตรวจในรายการที่บันทึกไว้ก่อนบันทึกซ้ำ'),
        h('div', { className: 'section-head', style: { marginTop: 14 } }, h('span', { className: 'head-bar' }), h('h3', null, 'สัญญาที่ยังมีหนี้')),
        prcDdTable([prcDdTh('ประเภท/แบบสัญญา', false, 220), prcDdTh('หนี้เหลือ (บาท)', true, 140), prcDdTh('ข้อความยินยอมให้หักเงินฝากในสัญญา', false, 260)],
          h('tr', null, h('td', null, m.loanType + ' · ' + m.loanForm), h('td', { className: 'num mono' }, prcDdMoney(m.debt)), h('td', null, prcDdFlagPill(flag)))),
        flag === 'NONE' && prcDdAlert('err', 'สัญญาประเภท ' + m.loanType + ' ไม่มีข้อความยินยอมให้หักเงินฝาก — ส่งอนุมัติไม่ได้'),
        flag === 'UNKNOWN' && prcDdAlert('warn', 'ยังไม่ทราบว่าสัญญานี้มีข้อความยินยอมหรือไม่ — ส่งอนุมัติได้ แต่ผู้อนุมัติต้องตรวจสำเนาสัญญาก่อนจึงจะอนุมัติได้'),
        flag === 'HAS' && prcDdAlert('warn', 'สัญญานี้มีข้อความยินยอม แต่ระบบไม่หักเงินฝากเอง — ต้องเลือกบัญชีและส่งให้ผู้อนุมัติทุกครั้ง'),
        h('div', { className: 'section-head', style: { marginTop: 14 } }, h('span', { className: 'head-bar' }), h('h3', null, 'บัญชีเงินฝาก (อ่านจากระบบเงินฝาก ณ วันที่ทำรายการ)')),
        prcDdTable([h('th', { key: 'c', style: { width: 44 } }), prcDdTh('บัญชี', false, 200), prcDdTh('ยอดคงเหลือ (บาท)', true, 150), prcDdTh('สถานะ (อายัด/ค้ำ/โครงการ)', false, 220), prcDdTh('จำนวนที่หัก (บาท)', true, 170)], accRows),
        h('div', { className: 'muted', style: { marginTop: 6, fontSize: 12 } }, 'หักได้ไม่เกินหนี้เหลือ และไม่เกินยอดคงเหลือของแต่ละบัญชี · ระบบเงินฝากยังไม่ส่งสถานะอายัด/ค้ำ/เงินฝากโครงการมาให้ จึงให้ผู้อนุมัติตรวจรายบัญชีอีกครั้ง'),
        h('div', { style: { marginTop: 8, fontWeight: 600 } }, 'รวมที่จะหัก ', h('span', { className: 'mono' }, prcDdMoney(total)), ' บาท จากหนี้เหลือ ', h('span', { className: 'mono' }, prcDdMoney(m.debt)), ' บาท'),
        errs.length > 0 && prcDdAlert('err', errs.join(' · ')),
        h('div', { className: 'icr-strip', style: { marginTop: 12 } },
          prcDdFld('หมายเหตุ', 320, false, true, h('input', { className: 'l2-input', type: 'text', value: note, onChange: function (e) { setNote(e.target.value); }, placeholder: 'หมายเหตุของผู้ทำรายการ (ถ้ามี)' })),
          prcDdFld('ชื่อไฟล์เอกสารแนบ', 260, false, false, h('input', { className: 'l2-input', type: 'text', value: attach, onChange: function (e) { setAttach(e.target.value); }, placeholder: 'เช่น สำเนาสัญญา.pdf (ถ้ามี)' }))),
        h('div', { className: 'icr-strip', style: { marginTop: 10 } },
          h('div', { style: { flex: 1 } }),
          h('button', { className: 'btn', onClick: clearForm }, 'ยกเลิก'),
          h('button', { className: 'btn primary', disabled: !canSubmit, onClick: submit }, prcDdIcon('check', 14), 'ส่งอนุมัติ')),
        blockReason && h('div', { className: 'muted', style: { fontSize: 12, marginTop: 6 } }, 'ส่งอนุมัติยังไม่ได้เพราะ: ' + blockReason)
      ), { marginTop: 12 });
    }

    // ─ ส่วนที่ 4: รายการที่บันทึกไว้ (เรียงใหม่→เก่า) ─
    var mine = list.slice().reverse().filter(function (e) { return !listQ.trim() || e.memberId.toLowerCase().indexOf(listQ.trim().toLowerCase()) >= 0; });
    var listRows = mine.length === 0
      ? [h('tr', { key: 'none' }, h('td', { colSpan: 7, className: 'muted', style: { textAlign: 'center', padding: 18 } }, list.length === 0 ? 'ยังไม่มีรายการที่บันทึกไว้' : 'ไม่พบรายการของสมาชิกที่ค้นหา'))]
      : mine.map(function (e) {
        var mineOwn = e.preparedBy === userCode;
        var act = null;
        if (e.status === 'PENDING_APPROVAL') {
          act = h('button', { className: 'btn danger sm', disabled: !mineOwn || !canDo, title: mineOwn ? '' : 'ยกเลิกได้เฉพาะผู้ทำรายการ', onClick: function () { setCancelId(e.no); } }, 'ยกเลิกรายการ');
        }
        return h('tr', { key: e.no },
          h('td', { className: 'mono' }, e.no), h('td', null, e.memberId + ' ' + e.memberName), h('td', { className: 'num mono' }, prcDdMoney(e.total)),
          h('td', null, e.preparedByName), h('td', { className: 'mono' }, prcDdThDate(e.preparedAt)), h('td', null, prcDdStatusPill(e.status)), h('td', null, act));
      });

    var cancelRow = cancelId ? list.filter(function (x) { return x.no === cancelId; })[0] : null;
    var pickShown = pickRows.slice((Math.min(pg1, Math.max(1, Math.ceil(cands.length / sz1))) - 1) * sz1).slice(0, sz1);
    var listShown = listRows.slice((Math.min(pg2, Math.max(1, Math.ceil(mine.length / sz2))) - 1) * sz2).slice(0, sz2);
    return h('div', { className: 'prc-ds15', 'data-screen-label': 'หักเงินฝากชำระหนี้ — บันทึกรายการ' },
      cancelRow ? h(window.PrcDsModal, { title: 'ยืนยันยกเลิกรายการ ' + cancelRow.no, tone: 'danger', confirmLabel: 'ยืนยันยกเลิก', onCancel: function () { setCancelId(''); }, onConfirm: function () { doCancel(cancelRow); } },
        'รายการของ ' + cancelRow.memberId + ' ' + cancelRow.memberName + ' จำนวน ' + prcDdMoney(cancelRow.total) + ' บาท จะถูกยกเลิก — ไม่มีการตัดเงินฝาก') : null,
      prcDdHead('หักเงินฝากชำระหนี้ — บันทึกรายการ', 'ประมวลผลและจัดเก็บ · สมาชิกลาออกที่ยังมีหนี้เหลือหลังโอนหุ้น — ทำทีละราย ไม่หักเงินฝากอัตโนมัติ', null),
      !canDo && prcDdAlert('err', 'ท่านไม่มีสิทธิ์บันทึกรายการหักเงินฝากชำระหนี้'),
      saved && prcDdAlert('warn', saved),
      prcDdSec('เลือกสมาชิกลาออกที่ยังมีหนี้เหลือ', null, h('div', null,
        h('div', { className: 'icr-strip' }, prcDdFld('ค้นหา', 280, false, false, h('input', { className: 'l2-input', type: 'text', value: dq, onChange: function (e) { setDq(e.target.value); }, onKeyDown: function (e) { if (e.key === 'Enter') { setQ(dq); setPg1(1); } }, placeholder: 'เลขสมาชิก หรือชื่อ' })),
          h(window.PrcDsSearchBtns, { onSearch: function () { setQ(dq); setPg1(1); }, onReset: function () { setDq(''); setQ(''); setPg1(1); } })),
        prcDdTable([prcDdTh('เลขสมาชิก', false, 110), prcDdTh('ชื่อ-สกุล', false, 180), prcDdTh('วันที่ลาออก', false, 120), prcDdTh('เหตุ', false, 80), prcDdTh('หนี้เหลือหลังโอนหุ้น (บาท)', true, 200), h('th', { key: 'a', style: { width: 120 } })], pickShown),
        cands.length ? h(window.PrcDsPager, { total: cands.length, page: pg1, size: sz1, onPage: setPg1, onSize: function (n) { setSz1(n); setPg1(1); } }) : null), { marginTop: 12 }),
      form,
      prcDdSec('รายการที่บันทึกไว้', null, h('div', null,
        h('div', { className: 'icr-strip' }, prcDdFld('ค้นหา', 240, false, false, h('input', { className: 'l2-input', type: 'text', value: dlq, onChange: function (e) { setDlq(e.target.value); }, onKeyDown: function (e) { if (e.key === 'Enter') { setListQ(dlq); setPg2(1); } }, placeholder: 'เลขสมาชิก เช่น M-900001' })),
          h(window.PrcDsSearchBtns, { onSearch: function () { setListQ(dlq); setPg2(1); }, onReset: function () { setDlq(''); setListQ(''); setPg2(1); } })),
        prcDdTable([prcDdTh('เลขที่รายการ', false, 130), prcDdTh('สมาชิก', false, 200), prcDdTh('จำนวนที่หัก (บาท)', true, 150), prcDdTh('ผู้ทำรายการ', false, 160), prcDdTh('วันที่ทำ', false, 110), prcDdTh('สถานะ', false, 200), h('th', { key: 'a', style: { minWidth: 170 } })], listShown),
        mine.length ? h(window.PrcDsPager, { total: mine.length, page: pg2, size: sz2, onPage: setPg2, onSize: function (n) { setSz2(n); setPg2(1); } }) : null), { marginTop: 12 }));
  };

  // ════════════════════════════════════════════════════════════════
  //  SCR-111  หักเงินฝากชำระหนี้ — อนุมัติ  (ROLE-PRC-09)
  // ════════════════════════════════════════════════════════════════
  window.PrcDepositDeductApprovePage = function PrcDepositDeductApprovePage(props) {
    var onToast = props && props.onToast;
    var s1 = React.useState(0), setTick = s1[1];
    var bump = function () { setTick(function (t) { return t + 1; }); };
    var userCode = 'ST-03';  // ผู้อนุมัติ (สิทธิ์อนุมัติ · ไม่ใช่ผู้ทำรายการ)
    var s3 = React.useState('PENDING_APPROVAL'), tab = s3[0], setTab = s3[1];
    var s4 = React.useState(''), selNo = s4[0], setSelNo = s4[1];
    var s5 = React.useState(false), ack = s5[0], setAck = s5[1];             // ตรวจสำเนาสัญญาแล้ว (เมื่อธง = ไม่ทราบ)
    var s6 = React.useState(''), aNote = s6[0], setANote = s6[1];            // หมายเหตุผู้อนุมัติ
    var s7 = React.useState(''), aAttach = s7[0], setAAttach = s7[1];
    var s8 = React.useState({}), conf = s8[0], setConf = s8[1];              // ref → ยืนยันรายบัญชี
    var s9 = React.useState(''), msg = s9[0], setMsg = s9[1];

    var user = prcDdStaff(userCode);
    var canDo = prcDdHasRole(user, '09');
    var list = window.PRC_DEPOSIT_DEDUCT_LIST;
    var select = function (no) { setSelNo(no); setAck(false); setANote(''); setAAttach(''); setConf({}); setMsg(''); };

    var e = null;
    for (var i = 0; i < list.length; i++) if (list[i].no === selNo) e = list[i];
    var shown = list.slice().reverse().filter(function (x) { return tab === 'ALL' || x.status === tab; });

    // ─ ตัดสินใจ (ตรวจใหม่ทุกครั้ง · VAL-PRC-32 (4)(5)(10)) ─
    var curFlag = e ? prcDdFlagOf(e.loanType, e.loanForm) : 'UNKNOWN';
    var curChanger = e ? prcDdFlagBy(e.loanType, e.loanForm) : '';
    var isOwner = !!e && e.preparedBy === userCode;
    var myName = user ? user.name : ''; // ธงจากหน้า SCR-112 เก็บผู้ตั้งเป็นชื่อ จึงเทียบด้วยชื่อ
    var isChanger = !!e && !!myName && (myName === e.flagChangedBySnapshot || myName === curChanger);
    var allConf = !!e && e.lines.every(function (l) { return conf[l.ref]; });
    var pending = !!e && e.status === 'PENDING_APPROVAL';
    var approveBlock = '';
    if (!canDo) approveBlock = 'ท่านไม่มีสิทธิ์อนุมัติรายการนี้';
    else if (isOwner) approveBlock = 'ท่านไม่มีสิทธิ์อนุมัติรายการนี้ / ผู้ทำรายการไม่สามารถอนุมัติรายการของตนเอง';
    else if (isChanger) approveBlock = 'ท่านเป็นผู้เปลี่ยนข้อมูลความยินยอมของสัญญาประเภทนี้ล่าสุด จึงอนุมัติรายการที่ใช้ข้อมูลนั้นไม่ได้';
    else if (e && curFlag === 'NONE') approveBlock = 'สัญญาประเภท ' + e.loanType + ' ไม่มีข้อความยินยอมให้หักเงินฝาก — ทำได้เฉพาะ "ไม่อนุมัติ"';
    else if (e && curFlag === 'UNKNOWN' && !ack) approveBlock = 'ต้องติ๊ก "ตรวจสำเนาสัญญาแล้ว" ก่อน';
    else if (e && curFlag === 'UNKNOWN' && !aNote.trim()) approveBlock = 'ต้องกรอกหมายเหตุของผู้อนุมัติ (กรณียังไม่ทราบข้อความยินยอม)';
    else if (e && !allConf) approveBlock = 'ต้องติ๊กยืนยันรายบัญชีให้ครบทุกบัญชี';
    var rejectBlock = !canDo ? 'ท่านไม่มีสิทธิ์' : isOwner ? 'ผู้ทำรายการไม่สามารถตัดสินรายการของตนเอง (ถ้าไม่ต้องการทำต่อให้กดยกเลิกที่หน้าบันทึกรายการ)' : '';

    var decide = function (ok) {
      if (!e || !pending) return;
      if (ok ? approveBlock : rejectBlock) return;
      e.status = ok ? 'APPROVED' : 'REJECTED';
      e.approver = user.code; e.approverName = user.name; e.approverNote = aNote.trim(); e.approverAttach = aAttach.trim();
      e.ackContract = ok && curFlag === 'UNKNOWN'; e.decidedAt = prcDdNowIso();
      setMsg(ok ? 'อนุมัติรายการ ' + e.no + ' แล้ว — ส่งให้ระบบเงินฝากตัดบัญชี รอผลตัดบัญชี'
        : 'ไม่อนุมัติรายการ ' + e.no + ' — ไม่มีการตัดเงินฝาก หนี้ที่เหลือไปขั้นโอนหนี้เก็บผู้ค้ำตามเดิม');
      onToast && onToast((ok ? 'อนุมัติ' : 'ไม่อนุมัติ') + 'รายการ ' + e.no + ' แล้ว');
      bump();
    };
    // ส่วนสาธิต: ผลตัดบัญชีจากระบบเงินฝาก (ปกติระบบเงินฝากส่งกลับมาเอง)
    var simDebit = function (ok) {
      if (!e || e.status !== 'APPROVED') return;
      var mem = prcDdMember(e.memberId);
      if (ok) {
        e.status = 'DEBITED'; e.debitMsg = 'ตัดบัญชีสำเร็จ — หนี้ลดลง ' + prcDdMoney(e.total) + ' บาท';
        if (mem) { mem.debt = prcDdR2(mem.debt - e.total); e.lines.forEach(function (l) { mem.accounts.forEach(function (a) { if (a.ref === l.ref) a.balance = prcDdR2(a.balance - l.amount); }); }); }
      } else {
        e.status = 'DEBIT_FAILED'; e.debitMsg = 'ตัดบัญชี ' + e.lines[0].label + ' ไม่สำเร็จ — ไม่มีเงินถูกตัด ต้องทำรายการใหม่และอนุมัติใหม่';
      }
      setMsg(e.debitMsg); bump();
    };
    // ส่วนสาธิต: จำลองผู้ดูแลเปลี่ยนธงหลังส่งอนุมัติ → ให้เห็นการตรวจซ้ำชั้นที่ 2
    var simFlag = function (v) {
      // ตั้งทับในรายการสาธิต (prcDdFlagRow ให้ค่าจากรายการนี้ก่อนค่าของหน้า SCR-112)
      var l = window.PRC_DEPOSIT_DEDUCT_CONSENT_DEMO, row = null, nmChg = 'ผู้ดูแลข้อมูลตั้งต้น ง';
      for (var li = 0; li < l.length; li++) if (l[li].type === e.loanType && l[li].form === e.loanForm) row = l[li];
      if (row) { row.flag = v; row.changedBy = nmChg; } else l.push({ type: e.loanType, form: e.loanForm, flag: v, changedBy: nmChg });
      setANote(''); setAck(false); bump();
    };

    var tabs = [['PENDING_APPROVAL', 'รออนุมัติ'], ['APPROVED', 'อนุมัติแล้ว'], ['REJECTED', 'ไม่อนุมัติ'], ['DEBITED', 'ตัดบัญชีแล้ว'], ['DEBIT_FAILED', 'ตัดบัญชีไม่สำเร็จ'], ['ALL', 'ทั้งหมด']];
    var rows = shown.length === 0
      ? [h('tr', { key: 'none' }, h('td', { colSpan: 6, className: 'muted', style: { textAlign: 'center', padding: 18 } }, tab === 'PENDING_APPROVAL' ? 'ไม่มีรายการรออนุมัติ' : 'ไม่พบรายการ'))]
      : shown.map(function (x) {
        return h('tr', { key: x.no, className: x.no === selNo ? 'selected' : '', style: { cursor: 'pointer' }, onClick: function () { select(x.no); } },
          h('td', { className: 'mono' }, x.no), h('td', null, x.memberId + ' ' + x.memberName), h('td', { className: 'num mono' }, prcDdMoney(x.total)),
          h('td', null, x.preparedByName), h('td', { className: 'mono' }, prcDdThDate(x.preparedAt)), h('td', null, prcDdStatusPill(x.status)));
      });

    var detail = null;
    if (e) {
      var accs = e.lines.map(function (l) {
        return h('tr', { key: l.ref },
          h('td', null, l.label), h('td', { className: 'num mono' }, prcDdMoney(l.amount)),
          h('td', null, pending ? h('label', { style: { display: 'flex', gap: 8, alignItems: 'flex-start', fontSize: 13 } },
            h('input', { type: 'checkbox', disabled: !canDo, checked: !!conf[l.ref], onChange: function (ev) { var v = ev.target.checked; setConf(function (p) { var n = Object.assign({}, p); n[l.ref] = v; return n; }); } }),
            h('span', null, 'ตรวจแล้ว: บัญชีนี้ไม่ติดอายัด ไม่เป็นหลักประกัน และไม่ใช่เงินฝากโครงการ')) : '—'));
      });
      var noApprover = pending && prcDdEligibleApprovers(e).length === 0;
      detail = prcDdSec('รายละเอียดรายการ ' + e.no, null, h('div', null,
        h('div', { className: 'icr-strip' },
          prcDdFld('สมาชิก', 280, false, true, prcDdRo(e.memberId + ' ' + e.memberName)),
          prcDdFld('เหตุ', 180, false, false, prcDdRo('ลาออก (วันที่ ' + prcDdThDate(e.exitDate) + ')')),
          prcDdFld('หนี้เหลือก่อนหัก (บาท)', 190, false, false, prcDdRo(prcDdMoney(e.debtBefore), true, true)),
          prcDdFld('จำนวนที่หัก (บาท)', 170, false, false, prcDdRo(prcDdMoney(e.total), true, true))),
        h('div', { className: 'icr-strip', style: { marginTop: 8 } },
          prcDdFld('ประเภท/แบบสัญญา', 280, false, true, prcDdRo(e.loanType + ' · ' + e.loanForm)),
          prcDdFld('ข้อความยินยอม ตอนส่งอนุมัติ', 200, false, false, h('div', { style: { paddingTop: 6 } }, prcDdFlagPill(e.flagSnapshot))),
          prcDdFld('ข้อความยินยอม ตอนนี้', 200, false, false, h('div', { style: { paddingTop: 6 } }, prcDdFlagPill(curFlag))),
          prcDdFld('ผู้ทำรายการ', 220, false, false, prcDdRo(e.preparedByName + ' · ' + prcDdThDate(e.preparedAt))),
          prcDdFld('ผู้เปลี่ยนข้อมูลความยินยอมล่าสุด', 240, false, false, prcDdRo(e.flagChangedBySnapshot ? ((prcDdStaff(e.flagChangedBySnapshot) || {}).name || e.flagChangedBySnapshot) : '—'))),
        e.preparerNote && h('div', { style: { marginTop: 8, fontSize: 13 } }, 'หมายเหตุผู้ทำรายการ: ' + e.preparerNote + (e.attachment ? ' · ไฟล์แนบ: ' + e.attachment : '')),
        pending && curFlag !== e.flagSnapshot && prcDdAlert('warn', 'ข้อมูลความยินยอมของสัญญานี้ถูกเปลี่ยนหลังส่งอนุมัติ (จาก "' + PRC_DD_FLAG_TXT[e.flagSnapshot] + '" เป็น "' + PRC_DD_FLAG_TXT[curFlag] + '") — ระบบตรวจซ้ำตอนอนุมัติ'),
        h('div', { className: 'section-head', style: { marginTop: 14 } }, h('span', { className: 'head-bar' }), h('h3', null, 'บัญชีเงินฝากที่จะหัก')),
        prcDdTable([prcDdTh('บัญชี', false, 200), prcDdTh('จำนวนที่หัก (บาท)', true, 160), prcDdTh('ยืนยันรายบัญชี', false, 420)], accs),
        pending && curFlag === 'UNKNOWN' && h('div', { style: { marginTop: 12 } },
          h('label', { style: { display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 } },
            h('input', { type: 'checkbox', disabled: !canDo, checked: ack, onChange: function (ev) { setAck(ev.target.checked); } }), h('span', null, 'ตรวจสำเนาสัญญาแล้ว (ไม่ทราบว่าสัญญามีข้อความยินยอมหรือไม่ — ต้องติ๊กก่อนอนุมัติ)'))),
        pending && h('div', { className: 'icr-strip', style: { marginTop: 10 } },
          prcDdFld('หมายเหตุผู้อนุมัติ', 380, curFlag === 'UNKNOWN', true, h('input', { className: 'l2-input', type: 'text', value: aNote, onChange: function (ev) { setANote(ev.target.value); }, placeholder: curFlag === 'UNKNOWN' ? 'จำเป็นเมื่อยังไม่ทราบข้อความยินยอม' : 'ไม่บังคับ' })),
          prcDdFld('ชื่อไฟล์เอกสารแนบ', 260, false, false, h('input', { className: 'l2-input', type: 'text', value: aAttach, onChange: function (ev) { setAAttach(ev.target.value); }, placeholder: 'เช่น ผลตรวจสัญญา.pdf' }))),
        noApprover && prcDdAlert('warn', 'ยังไม่มีผู้อนุมัติ (' + DEPT_TN + ') ที่ไม่ใช่ผู้ทำรายการของสมาชิก ' + e.memberId + ' — รายการค้างรออนุมัติ'),
        pending && approveBlock && prcDdAlert('err', approveBlock),
        pending && h('div', { className: 'icr-strip', style: { marginTop: 10 } },
          h('div', { style: { flex: 1 } }),
          h('button', { className: 'btn', onClick: function () { setSelNo(''); } }, 'ยกเลิก'),
          h('button', { className: 'btn danger', disabled: !!rejectBlock, title: rejectBlock || undefined, onClick: function () { decide(false); } }, 'ไม่อนุมัติ'),
          h('button', { className: 'btn primary', disabled: !!approveBlock, title: approveBlock || undefined, onClick: function () { decide(true); } }, prcDdIcon('check', 14), 'อนุมัติ')),
        !pending && h('div', { style: { marginTop: 12, fontSize: 13 } }, h('b', null, 'สถานะ: '), prcDdStatusPill(e.status),
          e.approverName && h('span', null, ' · ผู้อนุมัติ ' + e.approverName + ' · ' + prcDdThDate(e.decidedAt)),
          e.approverNote && h('span', null, ' · หมายเหตุ: ' + e.approverNote),
          e.status === 'REJECTED' && h('div', { className: 'muted', style: { marginTop: 4 } }, 'ไม่ตัดเงินฝาก — หนี้ที่เหลือไปขั้นโอนหนี้เก็บผู้ค้ำตามเดิม'),
          e.status === 'CANCELLED' && h('div', { className: 'muted', style: { marginTop: 4 } }, 'ผู้ทำรายการยกเลิกก่อนอนุมัติ — ไม่มีการตัดเงินฝาก'),
          e.debitMsg && h('div', { style: { marginTop: 4 } }, e.debitMsg)),
        null
      ), { marginTop: 12 });
    }

    return h('div', { className: 'prc-ds15', 'data-screen-label': 'หักเงินฝากชำระหนี้ — อนุมัติ' },
      prcDdHead('หักเงินฝากชำระหนี้ — อนุมัติ', 'ประมวลผลและจัดเก็บ · ตรวจรายการที่เจ้าหน้าที่ส่งมา แล้วอนุมัติหรือไม่อนุมัติ — ผู้อนุมัติต้องไม่ใช่ผู้ทำรายการ', null),
      !canDo && prcDdAlert('err', 'ท่านไม่มีสิทธิ์อนุมัติรายการหักเงินฝากชำระหนี้'),
      msg && prcDdAlert('warn', msg),
      prcDdSec('รายการหักเงินฝากชำระหนี้', null, h('div', null,
        h(window.PrcDsTabs, { value: tab, onChange: function (v) { setTab(v); setSelNo(''); }, tabs: tabs.map(function (t) { return [t[0], t[1], list.filter(function (x) { return t[0] === 'ALL' || x.status === t[0]; }).length]; }) }),
        prcDdTable([prcDdTh('เลขที่รายการ', false, 130), prcDdTh('สมาชิก', false, 200), prcDdTh('จำนวนที่หัก (บาท)', true, 150), prcDdTh('ผู้ทำรายการ', false, 160), prcDdTh('วันที่ทำ', false, 110), prcDdTh('สถานะ', false, 200)], rows),
        h('div', { className: 'muted', style: { fontSize: 12, marginTop: 6 } }, 'คลิกแถวเพื่อดูรายละเอียด')), { marginTop: 12 }),
      detail);
  };
})();

// ───── legacy-refund-114-116.js ─────
// ════════════════════════════════════════════════════════════════════
//  ระบบประมวลผลและจัดเก็บ — 2 หน้าที่ต้นแบบยังไม่มี (ต่อท้าย 453-process_closing.js / 454 ได้)
//    · SCR-114 คิวตรวจแถวย้ายข้อมูลระบบเดิม            → window.PrcLegacyRowReviewQueuePage  (GN-PRC-60)
//    · SCR-116 รายการคืนดอกเบี้ย/ส่วนต่าง (รออนุมัติ)   → window.PrcInterestRefundListPage    (GN-PRC-64 · REQ-272)
//  ฐานกฎ: SCR ส่วนที่ 1 v0.19.x §7.1 / §7.3 · REQ v0.74 (ผลรอบ 70/71 ชนะเนื้อเดิมที่ไม่ติดป้าย)
//  ค่า [รอยืนยัน] ใช้ค่าตั้งต้นของทีม + ป้ายบนจอ  · ข้อมูลทั้งหมดเป็นข้อมูลสาธิตสมมติ
//  ใช้ตัวช่วยของ 453: ClHead · ClSec · PcClFld · clMoney · Icon (มีตัวสำรองถ้าไม่พบ) — ไม่ใช้ JSX
// ════════════════════════════════════════════════════════════════════
(function () {
  function h() { return React.createElement.apply(React, arguments); }

  // ── ตัวช่วยร่วม (คำนำหน้า lr = legacy/refund) ─────────────────────
  function lrIcon(name) {
    return name && typeof Icon === 'function' ? h(Icon, { name: name, size: 13 }) : null;
  }
  function lrMoney(v) {
    if (typeof clMoney === 'function') return clMoney(v, 2);
    return Number(v || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  function lrNow() {
    return new Date().toLocaleString('th-TH', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) + ' น.';
  }
  function lrHead(p) {
    if (typeof ClHead === 'function') return h(ClHead, p);
    return h('div', { className: 'icr-form-head' },
      h('div', { className: 'icr-form-title' }, h('div', null, h('h1', null, p.title), h('div', { className: 'icr-form-sub' }, p.subtitle))),
      h('div', { className: 'icr-form-actions' }, p.actions));
  }
  // lrSec(props, ...children) · lrFld(props, ...children) — รับลูกเป็นอาร์กิวเมนต์ถัดไป
  function lrSec(p) {
    var kids = Array.prototype.slice.call(arguments, 1);
    if (typeof ClSec === 'function') return h.apply(null, [ClSec, p].concat(kids));
    return h('div', { className: 'search-card icr-sec', style: p.style },
      h('div', { className: 'section-head' }, h('span', { className: 'head-bar' }), h('h3', null, p.title)),
      kids, p.hint && h('div', { className: 'muted', style: { fontSize: 12, marginTop: 8 } }, p.hint));
  }
  function lrFld(p) {
    var kids = Array.prototype.slice.call(arguments, 1);
    if (typeof PcClFld === 'function') return h.apply(null, [PcClFld, p].concat(kids));
    var st = p.grow ? { flex: '1 1 0', minWidth: p.w || 120 } : { width: p.w || 170 };
    return h('div', { className: 'icr-fld', style: st },
      h('span', { className: 'icr-fld-l' }, p.label, p.required && h('span', { className: 'cfg-required' }, ' *')), kids);
  }
  function lrBtn(label, icon, onClick, kind, disabled, title) {
    return h('button', { className: 'btn ' + (kind || '') + ' sm', onClick: onClick, disabled: !!disabled, title: title, style: disabled ? { marginRight: 6, opacity: 0.45, cursor: 'not-allowed', filter: 'grayscale(0.6)' } : { marginRight: 6 } },
      lrIcon(icon), icon ? ' ' : '', label);
  }
  function lrErr(msg) {
    return msg ? h('div', { className: 'sr-error', style: { marginTop: 10 } }, lrIcon('info'), ' ', msg) : null;
  }
  // ป้ายค่าตั้งต้นของทีม (ข้อกำหนดงาน: ติดป้ายสั้น ๆ บนจอ)
  var LR_DEFAULT_NOTE = 'ค่าตั้งต้นของทีม ยังไม่ได้รับการยืนยันจากสหกรณ์';
  function lrTeamTag() { return null; } // ตัดป้ายต้นแบบออกตาม DS
  // สถานะหน้าจอสำหรับทดสอบต้นแบบ: ปกติ · ไม่มีข้อมูล · กำลังโหลด · ข้อผิดพลาด
  function lrDemoSelect() { return null; } // ตัดตัวเลือกสถานะหน้าจอ (ต้นแบบ) ออกตาม DS
  function lrStateBox(kind, emptyText, onRetry) {
    var box = { textAlign: 'center', padding: 28, fontSize: 13.5 };
    if (kind === 'loading') return h('div', { className: 'muted', style: box }, 'กำลังโหลดข้อมูล…');
    if (kind === 'error') return h('div', { className: 'sr-error', style: box }, lrIcon('info'), ' ไม่สามารถโหลดข้อมูลได้ กรุณาลองใหม่อีกครั้ง ',
      h('button', { className: 'btn sm', onClick: onRetry, style: { marginLeft: 8 } }, lrIcon('refresh'), ' ลองใหม่'));
    return h('div', { className: 'muted', style: box }, emptyText);
  }
  var LR_PAGE_SIZE = 20;
  function lrPager(total, page, setPage, setSize) {
    return h(window.PrcDsPager, { total: total, page: page, size: LR_PAGE_SIZE, onPage: setPage, onSize: setSize ? function (n) { setSize(n); setPage(1); } : null });
  }
  function lrInput(value, onChange, placeholder, extra) {
    return h('input', Object.assign({ className: 'l2-input', value: value, placeholder: placeholder || '', onChange: function (e) { onChange(e.target.value); } }, extra || {}));
  }

  // ════════════════════════════════════════════════════════════════════
  //  SCR-114 คิวตรวจแถวย้ายข้อมูลระบบเดิม  (GN-PRC-60 · MARK_PENDING_REVIEW)
  // ════════════════════════════════════════════════════════════════════
  var LR_OPERATOR = 'เจ้าหน้าที่ตัวอย่าง ก'; // ผู้ใช้สาธิต (ผู้ดูแลคิว)
  var LR_KINDS = ['พักต้น', 'พักดอก', 'พักทั้งสอง'];
  var LR_ST114 = { PENDING: 'รอจับคู่', MAPPED: 'จับคู่แล้ว', REJECTED: 'ปฏิเสธแล้ว' };
  function lrRow114(id, batch, src, mem, name, con, legacy, from, to, reason, raw) {
    return { id: id, batch: batch, src: src, member: mem, name: name, contract: con, legacy: legacy, from: from, to: to, reason: reason, raw: raw, status: 'PENDING' };
  }
  function lrSeed114() {
    var rows = [
      lrRow114(1, 'รุ่นที่ 1', 'แถว 0101', 'M-90011', 'สมาชิกตัวอย่าง ก', 'ส-90011', 'หยุดต้น', '2570/07', '', '', 'STATUS=หยุดต้น;FROM=2570/07;TO=;NOTE='),
      lrRow114(2, 'รุ่นที่ 1', 'แถว 0102', 'M-90012', 'สมาชิกตัวอย่าง ข', 'ส-90012', 'หยุดดอก', '2570/08', '2570/10', 'ขอพักชำระดอกชั่วคราว', 'STATUS=หยุดดอก;FROM=2570/08;TO=2570/10;NOTE=ขอพักชำระดอกชั่วคราว'),
      lrRow114(3, 'รุ่นที่ 1', 'แถว 0103', 'M-90013', 'สมาชิกตัวอย่าง ค', 'ส-90013', 'งดต้น', '', '', '', 'STATUS=งดต้น;FROM=;TO=;NOTE='),
      lrRow114(4, 'รุ่นที่ 1', 'แถว 0104', 'M-90014', 'สมาชิกตัวอย่าง ง', 'ส-90014', 'งดส่ง', '2570/06', '2570/05', 'ย้ายต้นสังกัด', 'STATUS=งดส่ง;FROM=2570/06;TO=2570/05;NOTE=ย้ายต้นสังกัด'),
      lrRow114(5, 'รุ่นที่ 1', 'แถว 0105', 'M-90015', 'สมาชิกตัวอย่าง จ', 'ส-90015', 'หยุดเก็บ', '2570/09', '', 'รอผลพิจารณา', 'STATUS=หยุดเก็บ;FROM=2570/09;TO=;NOTE=รอผลพิจารณา'),
      lrRow114(6, 'รุ่นที่ 2', 'แถว 0201', 'M-90016', 'สมาชิกตัวอย่าง ฉ', 'ส-90016', 'หยุดต้น', '2570/07', '2570/12', '', 'STATUS=หยุดต้น;FROM=2570/07;TO=2570/12;NOTE='),
      lrRow114(7, 'รุ่นที่ 2', 'แถว 0202', 'M-90017', 'สมาชิกตัวอย่าง ช', 'ส-90017', 'งดต้น', '2570/10', '', 'ขอลดภาระชั่วคราว', 'STATUS=งดต้น;FROM=2570/10;TO=;NOTE=ขอลดภาระชั่วคราว'),
      lrRow114(8, 'รุ่นที่ 2', 'แถว 0203', 'M-90018', 'สมาชิกตัวอย่าง ซ', '', 'หยุดดอก', '2570/11', '', '', 'STATUS=หยุดดอก;FROM=2570/11;TO=;NOTE='),
      lrRow114(9, 'รุ่นที่ 1', 'แถว 0090', 'M-90019', 'สมาชิกตัวอย่าง ฌ', 'ส-90019', 'หยุดต้น', '2570/03', '2570/05', 'ขอพักต้น 3 เดือน', 'STATUS=หยุดต้น;FROM=2570/03;TO=2570/05;NOTE=ขอพักต้น 3 เดือน'),
      lrRow114(10, 'รุ่นที่ 1', 'แถว 0091', 'M-90020', 'สมาชิกตัวอย่าง ญ', 'ส-90020', 'หยุดเก็บ', '', '', '', 'STATUS=หยุดเก็บ;FROM=;TO=;NOTE=')
    ];
    rows[8].status = 'MAPPED'; rows[8].kind = 'พักต้น'; rows[8].by = LR_OPERATOR; rows[8].at = '10/11/2569 09:30 น.'; rows[8].holdNo = '90100'; rows[8].decideReason = 'ขอพักต้น 3 เดือน';
    rows[9].status = 'REJECTED'; rows[9].by = LR_OPERATOR; rows[9].at = '10/11/2569 09:41 น.'; rows[9].decideReason = 'ไม่มีงวดและเหตุผล ตรวจแล้วไม่ใช่รายการพักจริง';
    return rows;
  }
  var LR_PERIOD_RE = /^\d{4}\/(0[1-9]|1[0-2])$/;

  window.PrcLegacyRowReviewQueuePage = function PrcLegacyRowReviewQueuePage(props) {
    var onToast = props && props.onToast;
    var onNavigate = props && props.onNavigate;
    var us = React.useState;
    var rowsS = us(lrSeed114), rows = rowsS[0], setRows = rowsS[1];
    var stS = us('PENDING'), stF = stS[0], setStF = stS[1];       // ค่าเริ่มต้น = รอจับคู่ [ข้อเสนอ]
    var bS = us(''), batchF = bS[0], setBatchF = bS[1];
    var qS = us(''), q = qS[0], setQ = qS[1];
    var drS = us({ st: 'PENDING', b: '', q: '' }), dr = drS[0], setDr = drS[1];
    var pgS = us(1), page = pgS[0], setPage = pgS[1];
    var lzS = us(20), lrSize = lzS[0], setLrSize = lzS[1]; LR_PAGE_SIZE = lrSize;
    var demoS = us('normal'), demo = demoS[0], setDemo = demoS[1];
    var rawS = us({}), rawOpen = rawS[0], setRawOpen = rawS[1];
    var panS = us(null), panel = panS[0], setPanel = panS[1];     // { id, mode:'map'|'reject' }
    var fS = us({ kind: '', from: '', to: '', reason: '', rejectReason: '', step: 'edit' }), form = fS[0], setForm = fS[1];
    var eS = us(''), err = eS[0], setErr = eS[1];
    var nS = us(null), notice = nS[0], setNotice = nS[1];
    var seqS = us(90101), seq = seqS[0], setSeq = seqS[1];

    var pendingCount = rows.filter(function (r) { return r.status === 'PENDING'; }).length;
    var batches = []; rows.forEach(function (r) { if (batches.indexOf(r.batch) < 0) batches.push(r.batch); });
    var qq = q.trim();
    var shown = rows.filter(function (r) {
      if (stF !== 'ALL' && r.status !== stF) return false;
      if (batchF && r.batch !== batchF) return false;
      if (qq && !(r.member === qq || r.contract === qq || r.legacy.indexOf(qq) >= 0)) return false; // สมาชิก/สัญญา ตรงตัว · ชื่อสถานะเดิม บางส่วน
      return true;
    }).sort(function (a, b) { return (a.batch + a.src) < (b.batch + b.src) ? -1 : 1; });
    var pageRows = shown.slice((page - 1) * LR_PAGE_SIZE, page * LR_PAGE_SIZE);
    var target = panel ? rows.filter(function (r) { return r.id === panel.id; })[0] : null;

    function patchRow(id, p) { setRows(rows.map(function (r) { return r.id === id ? Object.assign({}, r, p) : r; })); }
    function closePanel() { setPanel(null); setErr(''); }
    function openMap(r) {
      setNotice(null); setErr('');
      setForm({ kind: '', from: r.from, to: r.to, reason: r.reason, rejectReason: '', step: 'edit' }); // เหตุผล = ตามระบบเดิมถ้ามี · ห้ามเติมข้อความอัตโนมัติ
      setPanel({ id: r.id, mode: 'map' });
    }
    function openReject(r) { setNotice(null); setErr(''); setForm({ kind: '', from: '', to: '', reason: '', rejectReason: '', step: 'edit' }); setPanel({ id: r.id, mode: 'reject' }); }
    function setF(k, v) { var n = Object.assign({}, form); n[k] = v; if (k === 'to') n.step = 'edit'; setForm(n); setErr(''); }

    function saveMap(skipNoEndAsk) {
      var miss = [];
      if (!form.reason.trim()) miss.push('เหตุผลของรายการพัก');
      if (!form.from.trim()) miss.push('งวดเริ่ม');
      if (!form.kind) miss.push('ชนิดการพัก');
      if (miss.length) { setErr('กรุณาระบุ ' + miss.join(' / ') + ' ก่อนบันทึกการจับคู่แถวย้ายข้อมูล ' + target.legacy); return; }
      if (!LR_PERIOD_RE.test(form.from.trim()) || (form.to.trim() && !LR_PERIOD_RE.test(form.to.trim()))) { setErr('รูปแบบงวดต้องเป็น ปปปป/ดด (พ.ศ./เดือน) เช่น 2570/07'); return; }
      if (form.to.trim() && form.from.trim() > form.to.trim()) { setErr('งวดเริ่มต้องไม่เกินงวดสิ้นสุด'); return; }
      if (!form.to.trim() && skipNoEndAsk !== true) { setForm(Object.assign({}, form, { step: 'confirmNoEnd' })); setErr(''); return; }
      patchRow(target.id, { status: 'MAPPED', kind: form.kind, from: form.from.trim(), to: form.to.trim(), by: LR_OPERATOR, at: lrNow(), holdNo: String(seq), decideReason: form.reason.trim() });
      setSeq(seq + 1);
      setNotice({ legacy: target.legacy, member: target.member });
      closePanel();
      onToast && onToast('จับคู่แล้ว — สร้างรายการพักสถานะร่างให้สัญญา ' + (target.contract || target.member));
    }
    function saveReject() {
      if (!form.rejectReason.trim()) { setErr('กรุณาระบุเหตุที่ไม่นำเข้า ก่อนบันทึกการปฏิเสธแถวย้ายข้อมูล ' + target.legacy); return; }
      patchRow(target.id, { status: 'REJECTED', by: LR_OPERATOR, at: lrNow(), decideReason: form.rejectReason.trim() });
      closePanel();
      onToast && onToast('ปฏิเสธแถวย้ายข้อมูลแล้ว — ไม่นำเข้า');
    }

    var th = function (t, w, c) { return h('th', { style: { minWidth: w }, className: c || '' }, t); };
    function actionCell(r) {
      var done = r.status !== 'PENDING';
      return h('td', { style: { whiteSpace: 'nowrap' } },
        lrBtn('จับคู่', 'check', function () { openMap(r); }, 'primary', done),
        lrBtn('ปฏิเสธ', 'close', function () { openReject(r); }, 'danger', done),
        done && h('div', { className: 'muted', style: { fontSize: 11.5, marginTop: 4 } },
          (r.status === 'MAPPED' ? 'จับคู่' : 'ปฏิเสธ') + 'โดย ' + r.by + ' · ' + r.at,
          r.status === 'MAPPED' && h('div', null, 'ชนิด: ' + r.kind + ' · รายการพักร่างเลขที่ ' + r.holdNo + ' ',
            h('button', { className: 'btn sm', onClick: function () { onNavigate ? onNavigate('collection-hold') : (onToast && onToast('หน้ารายการพัก (ใบคำขอหยุดเก็บหนี้) อยู่เมนูสินเชื่อ — ต้นแบบนี้ยังไม่เชื่อมลิงก์')); } }, 'ไปที่หน้ารายการพัก')),
          r.status === 'REJECTED' && h('div', null, 'เหตุที่ไม่นำเข้า: ' + r.decideReason)));
    }
    function tableBody() {
      if (demo !== 'normal' || shown.length === 0) {
        var empty = demo === 'empty' || stF === 'PENDING' && shown.length === 0 && !qq && !batchF ? 'ไม่มีแถวรอจับคู่' : 'ไม่พบแถวตามเงื่อนไขที่เลือก';
        return lrStateBox(demo === 'loading' ? 'loading' : demo === 'error' ? 'error' : 'empty', empty, function () { setDemo('normal'); });
      }
      return h('div', null,
        h('div', { className: 'table-wrap', style: { overflowX: 'auto' } },
          h('table', { className: 'tbl', style: { fontSize: 12.5 } },
            h('thead', null, h('tr', null, th('สมาชิก', 150), th('สัญญา', 90), th('ชื่อสถานะเดิม', 100), th('งวดเริ่ม–สิ้นสุด', 130), th('เหตุผลตามระบบเดิม', 160), th('ข้อความต้นฉบับ', 110), th('สถานะ', 90), th('การกระทำ', 240))),
            h('tbody', null, pageRows.map(function (r) {
              var open = !!rawOpen[r.id];
              var rowEl = h('tr', { key: r.id },
                h('td', null, h('span', { className: 'mono' }, r.member), h('div', { className: 'muted', style: { fontSize: 11.5 } }, r.name + ' · ' + r.batch + ' · ' + r.src)),
                h('td', { className: 'mono' }, r.contract || h('span', { className: 'muted' }, '(ว่าง)')),
                h('td', null, r.legacy),
                h('td', { className: 'mono' }, (r.from || '(ว่าง)') + ' – ' + (r.to || '(ว่าง)')),
                h('td', null, r.reason || h('span', { className: 'muted' }, '(ว่าง)')),
                h('td', null, h('button', { className: 'btn sm', onClick: function () { var n = Object.assign({}, rawOpen); n[r.id] = !open; setRawOpen(n); } }, open ? 'ซ่อน' : 'ดูข้อความ')),
                h('td', null, h('span', { className: 'pill ' + (r.status === 'PENDING' ? 'warn' : r.status === 'MAPPED' ? 'ok' : 'bad') }, LR_ST114[r.status])),
                actionCell(r));
              return open ? [rowEl, h('tr', { key: r.id + 'raw' }, h('td', { colSpan: 8, className: 'mono muted', style: { fontSize: 12, background: 'var(--surface-muted, #FAFAFA)' } }, r.raw))] : rowEl;
            }).reduce(function (a, b) { return a.concat(b); }, [])))),
        lrPager(shown.length, page, setPage, setLrSize));
    }

    function panelEl() {
      if (!panel || !target) return null;
      var head = 'แถวที่เลือก: ' + target.member + ' ' + target.name + ' · สัญญา ' + (target.contract || '(ว่าง)') + ' · ชื่อสถานะเดิม "' + target.legacy + '"';
      if (panel.mode === 'reject') {
        return lrSec({ title: 'ปฏิเสธแถวย้ายข้อมูล — ไม่นำเข้า', style: { marginTop: 12 }, hint: head + ' · เมื่อปฏิเสธแล้วแก้กลับไม่ได้ (สถานะสุดท้าย)' },
          h('div', { className: 'icr-strip' },
            lrFld({ label: 'เหตุที่ไม่นำเข้า', required: true, grow: true, w: 320 }, lrInput(form.rejectReason, function (v) { setF('rejectReason', v); }, 'ระบุเหตุที่ไม่นำเข้าแถวนี้', { maxLength: 765 })),
            lrFld({ label: ' ', w: 260 }, h('div', null, lrBtn('ยืนยันปฏิเสธ', 'check', saveReject, 'danger'), lrBtn('ยกเลิก', 'close', closePanel, '')))),
          lrErr(err));
      }
      var noEnd = form.step === 'confirmNoEnd';
      return lrSec({ title: 'จับคู่แถวย้ายข้อมูลเป็นรายการพัก', style: { marginTop: 12 }, hint: head + ' · สัญญานี้ยังถูกเรียกเก็บตามปกติจนกว่ารายการพักจะอนุมัติ · เมื่อจับคู่แล้วแก้กลับไม่ได้ (ถ้าจับคู่ผิด ให้ยกเลิกรายการพักที่สร้างแล้วบันทึกใหม่ด้วยมือ)' },
        h('div', { className: 'icr-strip' },
          lrFld({ label: 'ชนิดการพัก', required: true, w: 160 }, h('select', { className: 'l2-select', value: form.kind, disabled: noEnd, onChange: function (e) { setF('kind', e.target.value); } },
            h('option', { value: '' }, 'เลือกชนิดการพัก'), LR_KINDS.map(function (k) { return h('option', { key: k, value: k }, k); }))),
          lrFld({ label: 'งวดเริ่ม (ปปปป/ดด)', required: true, w: 150 }, lrInput(form.from, function (v) { setF('from', v); }, '2570/07', { disabled: noEnd })),
          lrFld({ label: 'งวดสิ้นสุด (ว่างได้)', w: 150 }, lrInput(form.to, function (v) { setF('to', v); }, '', { disabled: noEnd })),
          lrFld({ label: 'เหตุผลของรายการพัก', required: true, grow: true, w: 260 }, lrInput(form.reason, function (v) { setF('reason', v); }, 'กรอกเหตุผลเอง (ระบบไม่เติมให้)', { maxLength: 765, disabled: noEnd })),
          !noEnd && lrFld({ label: ' ', w: 270 }, h('div', null, lrBtn('บันทึกการจับคู่', 'check', function () { saveMap(false); }, 'primary'), lrBtn('ยกเลิก', 'close', closePanel, '')))),
        noEnd && h('div', { className: 'sr-error', style: { marginTop: 10 } }, lrIcon('info'), ' รายการนี้ไม่กำหนดสิ้นสุด — จะไม่สิ้นสุดเอง ต้องมีคนยกเลิกเอง ',
          lrBtn('ยืนยัน', 'check', function () { saveMap(true); }, 'primary'), lrBtn('กลับไปแก้', 'edit', function () { setForm(Object.assign({}, form, { step: 'edit' })); }, '')),
        lrErr(err));
    }

    return h('div', { className: 'prc-ds15', 'data-screen-label': 'คิวตรวจแถวย้ายข้อมูลระบบเดิม' },
      lrHead({
        icon: 'search', title: 'คิวตรวจแถวย้ายข้อมูลระบบเดิม',
        subtitle: 'ประมวลผลและจัดเก็บ — แถวสถานะ "หยุด/พัก/งด" ของระบบเดิมที่ระบบยังไม่แน่ใจว่าตรงกับพักต้น/พักดอก/พักทั้งสองแบบใด',
        actions: h('button', { className: 'btn sm', onClick: function () { onToast && onToast('ส่งออกรายการที่แสดง ' + shown.length + ' แถว (ตัวอย่าง — ยังไม่สร้างไฟล์จริง)'); } }, lrIcon('download'), ' ส่งออก')
      }),
      pendingCount > 0 && h('div', { className: 'sr-error', style: { marginBottom: 10 } }, lrIcon('info'), ' มีแถวรอจับคู่ ' + pendingCount + ' แถว — สัญญาเหล่านี้ถูกเรียกเก็บตามปกติ จนกว่าจะจับคู่เป็นรายการพักและอนุมัติ'),
      notice && h('div', { className: 'icr-strip', style: { marginBottom: 10, fontSize: 13 } },
        h('span', null, lrIcon('check'), ' สร้างรายการพักสถานะร่างแล้ว (สมาชิก ' + notice.member + ') — ไปที่หน้ารายการพักเพื่อส่งอนุมัติ/บันทึก · รายการนี้ยังไม่มีผลต่อใบเรียกเก็บจนกว่าจะอนุมัติ — สัญญานี้ยังถูกเรียกเก็บตามปกติระหว่างรออนุมัติ · ผู้จับคู่ไม่ใช่ผู้อนุมัติรายการพักที่ได้'),
        lrBtn('ปิดข้อความ', 'close', function () { setNotice(null); }, '')),
      lrSec({ title: 'ค้นหา' },
        h('div', { className: 'icr-strip' },
          lrFld({ label: 'สถานะ', w: 150 }, h('select', { className: 'l2-select', value: dr.st, onChange: function (e) { setDr(Object.assign({}, dr, { st: e.target.value })); } },
            h('option', { value: 'PENDING' }, 'รอจับคู่'), h('option', { value: 'MAPPED' }, 'จับคู่แล้ว'), h('option', { value: 'REJECTED' }, 'ปฏิเสธแล้ว'), h('option', { value: 'ALL' }, 'ทั้งหมด'))),
          lrFld({ label: 'รุ่นที่ย้ายข้อมูล', w: 150 }, h('select', { className: 'l2-select', value: dr.b, onChange: function (e) { setDr(Object.assign({}, dr, { b: e.target.value })); } },
            h('option', { value: '' }, 'ทั้งหมด'), batches.map(function (b) { return h('option', { key: b, value: b }, b); }))),
          lrFld({ label: 'ค้นหา', w: 280 }, lrInput(dr.q, function (v) { setDr(Object.assign({}, dr, { q: v })); }, 'รหัสสมาชิก, เลขสัญญา หรือชื่อสถานะเดิม')),
          h(window.PrcDsSearchBtns, { onSearch: function () { setStF(dr.st); setBatchF(dr.b); setQ(dr.q); setPage(1); }, onReset: function () { setDr({ st: 'PENDING', b: '', q: '' }); setStF('PENDING'); setBatchF(''); setQ(''); setPage(1); } }))),
      lrSec({ title: 'แถวย้ายข้อมูลที่ต้องตรวจ', style: { marginTop: 12 } }, tableBody()),
      panelEl());
  };

  // ════════════════════════════════════════════════════════════════════
  //  SCR-116 รายการคืนดอกเบี้ย/ส่วนต่าง (รออนุมัติ → อนุมัติ/ไม่อนุมัติ)  (GN-PRC-64 · REQ-272)
  //  ผู้อนุมัติต้องเป็นแผนก ทน/สินเชื่อ/บัญชี แผนกใดแผนกหนึ่ง และไม่ใช่ผู้ทำรายการเดียวกัน
  // ════════════════════════════════════════════════════════════════════
  var LR_STAFF = [
    { id: 'U-9001', name: 'เจ้าหน้าที่ตัวอย่าง ก', dept: 'ฝ่ายประมวลผลและจัดเก็บ', approver: false, maker: true },
    { id: 'U-9002', name: 'เจ้าหน้าที่ตัวอย่าง ข', dept: 'ฝ่ายทะเบียนหุ้นและติดตามหนี้ (ทน)', approver: true, maker: true },
    { id: 'U-9003', name: 'เจ้าหน้าที่ตัวอย่าง ค', dept: 'ฝ่ายสินเชื่อ', approver: true, maker: false },
    { id: 'U-9004', name: 'เจ้าหน้าที่ตัวอย่าง ง', dept: 'ฝ่ายบัญชี', approver: true, maker: false },
    { id: 'U-9005', name: 'เจ้าหน้าที่ตัวอย่าง จ', dept: 'ฝ่ายการตลาด', approver: false, maker: false }
  ];
  var LR_SRC = { EXCESS: 'ส่วนเกินดอกเบี้ยจากชำระพิเศษ', OVERPAY: 'เงินเกินจากการชำระ', MANUAL: 'เจ้าหน้าที่ยื่นเอง' }; // ชื่อไทยของป้าย = ของทีมออกแบบ
  var LR_METHODS = ['ลดดอกเบี้ยงวดถัดไป', 'เงินสด', 'โอนธนาคาร', 'เงินฝาก'];
  var LR_ST116 = { PENDING: ['รออนุมัติ', 'warn'], APPROVED: ['อนุมัติแล้ว', 'ok'], REJECTED: ['ไม่อนุมัติ', 'bad'], CANCELLED: ['ยกเลิก', ''], DONE: ['ดำเนินการแล้ว', 'ok'] };
  function lrStaffName(id) { var s = LR_STAFF.filter(function (x) { return x.id === id; })[0]; return s ? s.name + ' (' + s.dept + ')' : (id || '—'); }
  function lrRef(id, mem, name, con, src, amt, method, st, by, date, extra) {
    return Object.assign({ id: id, member: mem, name: name, contract: con, src: src, amount: amt, method: method, status: st, by: by, date: date }, extra || {});
  }
  function lrSeed116() {
    return [
      lrRef(1, 'M-90001', 'สมาชิกตัวอย่าง ก', 'ส-90001', 'EXCESS', 6.83, 'ลดดอกเบี้ยงวดถัดไป', 'PENDING', 'U-9001', '2569-11-02'),
      lrRef(2, 'M-90002', 'สมาชิกตัวอย่าง ข', 'ส-90002', 'OVERPAY', 2500, '', 'PENDING', 'U-9001', '2569-11-03'),
      lrRef(3, 'M-90003', 'สมาชิกตัวอย่าง ค', 'ส-90003', 'MANUAL', 100, 'โอนธนาคาร', 'PENDING', 'U-9002', '2569-11-04'),
      lrRef(4, 'M-90004', 'สมาชิกตัวอย่าง ง', 'ส-90004', 'EXCESS', 120, 'ลดดอกเบี้ยงวดถัดไป', 'PENDING', 'U-9001', '2569-11-05', { loanNote: 'ล-90004' }),
      lrRef(5, 'M-90005', 'สมาชิกตัวอย่าง จ', 'ส-90005', 'OVERPAY', 300, '', 'PENDING', 'U-9001', '2569-11-06', { noNext: true, noDeposit: true }),
      lrRef(6, 'M-90006', 'สมาชิกตัวอย่าง ฉ', 'ส-90006', 'EXCESS', 45.5, 'ลดดอกเบี้ยงวดถัดไป', 'PENDING', 'U-9001', '2569-11-07', { loanUnknown: true }),
      lrRef(7, 'M-90007', 'สมาชิกตัวอย่าง ช', 'ส-90007', 'MANUAL', 100, 'เงินสด', 'APPROVED', 'U-9002', '2569-10-28', { approver: 'U-9003', decideAt: '30/10/2569 10:05 น.' }),
      lrRef(8, 'M-90008', 'สมาชิกตัวอย่าง ซ', 'ส-90008', 'OVERPAY', 80, 'เงินสด', 'REJECTED', 'U-9001', '2569-10-27', { approver: 'U-9004', decideAt: '29/10/2569 14:20 น.', rejectReason: 'ข้อมูลต้นเหตุไม่ครบ' }),
      lrRef(9, 'M-90009', 'สมาชิกตัวอย่าง ฌ', 'ส-90009', 'EXCESS', 55.2, 'ลดดอกเบี้ยงวดถัดไป', 'DONE', 'U-9001', '2569-10-20', { approver: 'U-9002', decideAt: '22/10/2569 09:00 น.' }),
      lrRef(10, 'M-90010', 'สมาชิกตัวอย่าง ญ', 'ส-90010', 'EXCESS', 12, 'ลดดอกเบี้ยงวดถัดไป', 'CANCELLED', 'U-9001', '2569-10-18')
    ];
  }
  var LR_MEMBERS116 = [['M-90021', 'สมาชิกตัวอย่าง ฎ', 'ส-90021'], ['M-90022', 'สมาชิกตัวอย่าง ฏ', 'ส-90022']];

  // สูตรผู้ใช้ SRC-028 ข3.1 ค — คืนค่า form พร้อม amount ที่คำนวณ เมื่อกรอกครบ 3 ช่อง
  function lrCalc(f) {
    var pay = Number(String(f.pay).replace(/,/g, '')), days = Number(f.days), rate = Number(f.rate);
    if (String(f.pay).trim() && String(f.days).trim() && String(f.rate).trim() && pay > 0 && days > 0 && rate > 0) f.amount = (Math.round(pay * days * rate / 100 / 365 * 100) / 100).toFixed(2);
    return f;
  }
  window.PrcInterestRefundListPage = function PrcInterestRefundListPage(props) {
    var onToast = props && props.onToast;
    var us = React.useState;
    var rS = us(lrSeed116), rows = rS[0], setRows = rS[1];
    var aS = us('U-9002'), actorId = aS[0], setActorId = aS[1];
    var stS = us('PENDING'), stF = stS[0], setStF = stS[1];
    var srS = us(''), srcF = srS[0], setSrcF = srS[1];
    var qS = us(''), q = qS[0], setQ = qS[1];
    var drS = us({ st: 'PENDING', src: '', q: '' }), dr = drS[0], setDr = drS[1];
    var pgS = us(1), page = pgS[0], setPage = pgS[1];
    var lzS = us(20), lrSize = lzS[0], setLrSize = lzS[1]; LR_PAGE_SIZE = lrSize;
    var dS = us('normal'), demo = dS[0], setDemo = dS[1];
    var pS = us(null), panel = pS[0], setPanel = pS[1];            // { id, mode:'reject'|'cancel' } หรือ { mode:'new' }
    var fS = us({ reason: '', member: LR_MEMBERS116[0][0], amount: '', method: '', pay: '', days: '', rate: '' }), form = fS[0], setForm = fS[1];
    var eS = us(''), err = eS[0], setErr = eS[1];
    var rowErrS = us({}), rowErr = rowErrS[0], setRowErr = rowErrS[1];
    var ckS = us({}), checked = ckS[0], setChecked = ckS[1];       // ติ๊กว่าตรวจกับสินเชื่อแล้ว (กรณีอ่านข้อมูลสินเชื่อไม่ได้)
    var nS = us(11), nextId = nS[0], setNextId = nS[1];
    // [แก้ 2026-11-19 · พบจากทดสอบจริง] แผน/ฟอร์ม (ไม่อนุมัติ · ยกเลิก · ยื่นคำขอ) ขึ้นท้ายหน้า → เปิดแล้วเลื่อนให้เห็นทันที
    var panelRef = React.useRef(null);
    React.useEffect(function () {
      if (panel && panelRef.current && typeof panelRef.current.scrollIntoView === 'function') {
        panelRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, [panel]);

    var actor = LR_STAFF.filter(function (s) { return s.id === actorId; })[0];
    var qq = q.trim();
    var shown = rows.filter(function (r) {
      if (stF !== 'ALL' && r.status !== stF) return false;
      if (srcF && r.src !== srcF) return false;
      if (qq && !(r.member === qq || r.contract === qq)) return false; // ค้นสมาชิก/สัญญา ตรงตัว
      return true;
    }).sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : a.id - b.id; }); // เก่า → ใหม่
    var pageRows = shown.slice((page - 1) * LR_PAGE_SIZE, page * LR_PAGE_SIZE);
    var target = panel && panel.id ? rows.filter(function (r) { return r.id === panel.id; })[0] : null;

    function patch(id, p) { setRows(rows.map(function (r) { return r.id === id ? Object.assign({}, r, p) : r; })); }
    function setRE(id, msg) { var n = Object.assign({}, rowErr); n[id] = msg; setRowErr(n); }
    function chooseMethod(r, m) {
      if (m === 'เงินฝาก' && r.noDeposit) { setRE(r.id, 'ไม่พบบัญชีเงินฝากของสมาชิกสำหรับรับคืน — กรุณาเลือกทางอื่น'); return; }
      setRE(r.id, ''); patch(r.id, { method: m });
    }
    // ตรวจสิทธิ์/เงื่อนไขก่อนอนุมัติ (ผู้อนุมัติ ≠ ผู้ทำ · 3 แผนก · ต้องเลือกทางคืน · กันคืนซ้ำกับใบลดของสินเชื่อ)
    function approveCheck(r) {
      if (!actor.approver) return 'ท่านไม่มีสิทธิ์อนุมัติรายการนี้';
      if (r.by === actor.id) return 'ผู้ทำรายการไม่สามารถอนุมัติรายการของตนเอง';
      if (!r.method) return 'ต้องเลือกทางคืนก่อนอนุมัติ';
      if (r.loanNote) return 'สินเชื่อออกใบลดแล้ว เลขที่ ' + r.loanNote + ' — ไม่ให้อนุมัติรายการคืนซ้ำ';
      if (r.loanUnknown && !checked[r.id]) return 'อ่านข้อมูลสินเชื่อไม่ได้ — ตรวจกับสินเชื่อแล้วติ๊กยืนยันก่อนอนุมัติ';
      return '';
    }
    function approve(r) {
      var m = approveCheck(r); if (m) { setRE(r.id, m); return; }
      patch(r.id, { status: 'APPROVED', approver: actor.id, decideAt: lrNow() });
      onToast && onToast('อนุมัติรายการคืนของ ' + r.member + ' จำนวน ' + lrMoney(r.amount) + ' บาทแล้ว');
    }
    function confirmReject() {
      if (!target) return;
      if (!actor.approver || target.by === actor.id) { setErr(!actor.approver ? 'ท่านไม่มีสิทธิ์อนุมัติรายการนี้' : 'ผู้ทำรายการไม่สามารถอนุมัติรายการของตนเอง'); return; }
      if (!form.reason.trim()) { setErr('กรุณาระบุสาเหตุที่ไม่อนุมัติ'); return; }
      patch(target.id, { status: 'REJECTED', approver: actor.id, decideAt: lrNow(), rejectReason: form.reason.trim() });
      setPanel(null); setErr(''); onToast && onToast('ไม่อนุมัติรายการคืนของ ' + target.member + ' — ไม่มีเงินเคลื่อน');
    }
    function confirmCancel() {
      patch(target.id, { status: 'CANCELLED' }); setPanel(null); setErr(''); onToast && onToast('ยกเลิกรายการคืนของ ' + target.member + ' แล้ว');
    }
    function createManual() {
      var amt = Math.round(Number(form.amount) * 100) / 100;
      if (!(amt > 0)) { setErr('จำนวนที่คืนต้องมากกว่า 0.00 (ปัดแล้วเป็น 0.00 ไม่สร้างรายการคืน)'); return; }
      var m = LR_MEMBERS116.filter(function (x) { return x[0] === form.member; })[0];
      var d = new Date();
      setRows(rows.concat([lrRef(nextId, m[0], m[1], m[2], 'MANUAL', amt, form.method, 'PENDING', actor.id, (d.getFullYear() + 543) + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2))]));
      setNextId(nextId + 1); setPanel(null); setErr(''); setStF('PENDING');
      onToast && onToast('ยื่นคำขอคืน ' + lrMoney(amt) + ' บาท ของ ' + m[0] + ' แล้ว — รออนุมัติ');
    }

    function methodCell(r) {
      if (r.status !== 'PENDING') return r.method || h('span', { className: 'muted' }, '—');
      var opts = r.noNext ? LR_METHODS.slice(1) : LR_METHODS; // ไม่มีงวดถัดไป → เลือกได้ 3 ทาง (ไม่ใช้ลดดอกเบี้ย)
      return h('div', null, h('select', { className: 'l2-select', value: r.method, onChange: function (e) { chooseMethod(r, e.target.value); } },
        h('option', { value: '' }, '(ยังไม่เลือก)'), opts.map(function (m) { return h('option', { key: m, value: m }, m); })),
        r.noNext && h('div', { className: 'muted', style: { fontSize: 11 } }, 'ไม่มีงวดถัดไป'));
    }
    function actionCell(r) {
      if (r.status !== 'PENDING') {
        return h('td', { style: { fontSize: 11.5 } },
          r.approver ? h('div', { className: 'muted' }, (r.status === 'REJECTED' ? 'ไม่อนุมัติ' : 'อนุมัติ') + 'โดย ' + lrStaffName(r.approver) + ' · ' + r.decideAt) : h('span', { className: 'muted' }, '—'),
          r.rejectReason && h('div', null, 'สาเหตุที่ไม่อนุมัติ: ' + r.rejectReason),
          // ยกเลิกได้เฉพาะผู้ทำรายการ และยกเลิกรายการที่อนุมัติแล้วแต่ยังไม่ดำเนินการได้ [ข้อเสนอทีม]
          (r.status === 'APPROVED' && actor.id === r.by) ? h('div', { style: { marginTop: 4 } }, lrBtn('ยกเลิกรายการ', 'trash', function () { setErr(''); setPanel({ id: r.id, mode: 'cancel' }); }, '')) : null);
      }
      var msg = approveCheck(r);
      var blockedHard = !actor.approver || r.by === actor.id;
      return h('td', { style: { minWidth: 230 } },
        h('div', { style: { whiteSpace: 'nowrap' } },
          lrBtn('อนุมัติ', 'check', function () { approve(r); }, 'primary', !!msg, msg || undefined),
          lrBtn('ไม่อนุมัติ', 'close', function () { setErr(''); setForm(Object.assign({}, form, { reason: '' })); setPanel({ id: r.id, mode: 'reject' }); }, 'danger', blockedHard),
          actor.id === r.by ? lrBtn('ยกเลิกรายการ', 'trash', function () { setErr(''); setPanel({ id: r.id, mode: 'cancel' }); }, '') : null), // เฉพาะผู้ทำรายการ
        r.loanUnknown && !r.loanNote && h('label', { style: { display: 'block', fontSize: 12, marginTop: 4 } },
          h('input', { type: 'checkbox', checked: !!checked[r.id], onChange: function (e) { var n = Object.assign({}, checked); n[r.id] = e.target.checked; setChecked(n); setRE(r.id, ''); } }), ' ตรวจกับสินเชื่อแล้วว่ายังไม่มีใบลด'),
        (rowErr[r.id] || msg) && h('div', { className: 'sr-error', style: { fontSize: 11.5, marginTop: 4 } }, rowErr[r.id] || msg));
    }
    function tableBody() {
      if (demo !== 'normal' || shown.length === 0) {
        var empty = demo === 'empty' || (stF === 'PENDING' && !srcF && !qq) ? 'ไม่มีรายการคืนรออนุมัติ' : 'ไม่พบรายการตามเงื่อนไขที่เลือก';
        return lrStateBox(demo === 'loading' ? 'loading' : demo === 'error' ? 'error' : 'empty', empty, function () { setDemo('normal'); });
      }
      var th = function (t, w, c) { return h('th', { style: { minWidth: w }, className: c || '' }, t); };
      return h('div', null,
        h('div', { className: 'table-wrap', style: { overflowX: 'auto' } },
          h('table', { className: 'tbl', style: { fontSize: 12.5 } },
            h('thead', null, h('tr', null, th('สมาชิก', 150), th('สัญญา', 90), th('ที่มา', 150), th('จำนวนที่คืน (บาท)', 120, 'num'), th('ทางคืน', 170), th('ผู้ทำรายการ', 190), th('สถานะ', 100), th('การกระทำ', 250))),
            h('tbody', null, pageRows.map(function (r) {
              var st = LR_ST116[r.status];
              return h('tr', { key: r.id },
                h('td', null, h('span', { className: 'mono' }, r.member), h('div', { className: 'muted', style: { fontSize: 11.5 } }, r.name)),
                h('td', { className: 'mono' }, r.contract),
                h('td', null, LR_SRC[r.src]),  // ปุ่ม "ดูต้นทาง" (ชี้หน้าส่วนเกินอ้างอิงที่ตัดแล้ว) เอาออก 21 ธ.ค. 2569

                h('td', { className: 'num mono' }, lrMoney(r.amount)),
                h('td', null, methodCell(r)),
                h('td', null, lrStaffName(r.by)),
                h('td', null, h('span', { className: 'pill ' + st[1] }, st[0])),
                actionCell(r));
            })))),
        lrPager(shown.length, page, setPage, setLrSize));
    }
    function panelEl() {
      if (!panel) return null;
      if (panel.mode === 'new') {
        return lrSec({ title: 'ยื่นคำขอคืน (เจ้าหน้าที่ยื่นเอง)', style: { marginTop: 12 }, hint: 'รายการที่ยื่นจะอยู่สถานะ รออนุมัติ — ยังไม่มีเงินเคลื่อนจนกว่าผู้อนุมัติ (ไม่ใช่ผู้ยื่น) จะอนุมัติ · ทางคืนเลือกภายหลังในตารางได้ แต่ต้องเลือกก่อนอนุมัติ' },
          h('div', { className: 'icr-strip' },
            lrFld({ label: 'สมาชิก · สัญญา', required: true, w: 260 }, h('select', { className: 'l2-select', value: form.member, onChange: function (e) { setForm(Object.assign({}, form, { member: e.target.value })); } },
              LR_MEMBERS116.map(function (m) { return h('option', { key: m[0], value: m[0] }, m[0] + ' ' + m[1] + ' · ' + m[2]); }))),
            // คำนวณยอดคืนดอกเบี้ยตามสูตรผู้ใช้ (SRC-028 ข3.1 ค): (เงินที่นำมาจ่าย × วัน × ดอกเบี้ย%) / 365 — เดิมอยู่หน้า "ส่วนเกินอ้างอิง" ที่ตัดแล้ว (21 ธ.ค. 2569)
            lrFld({ label: 'เงินที่นำมาจ่าย (บาท)', w: 150 }, lrInput(form.pay, function (v) { setErr(''); setForm(lrCalc(Object.assign({}, form, { pay: v }))); }, '0.00', { inputMode: 'decimal' })),
            lrFld({ label: 'จำนวนวัน', w: 100 }, lrInput(form.days, function (v) { setErr(''); setForm(lrCalc(Object.assign({}, form, { days: v }))); }, '0', { inputMode: 'numeric' })),
            lrFld({ label: 'ดอกเบี้ย (% ต่อปี)', w: 120 }, lrInput(form.rate, function (v) { setErr(''); setForm(lrCalc(Object.assign({}, form, { rate: v }))); }, '0.00', { inputMode: 'decimal' })),
            lrFld({ label: 'จำนวนที่คืน (บาท)', required: true, w: 160 }, lrInput(form.amount, function (v) { setErr(''); setForm(Object.assign({}, form, { amount: v })); }, '0.00', { inputMode: 'decimal' })),
            lrFld({ label: 'ทางคืน', w: 190 }, h('select', { className: 'l2-select', value: form.method, onChange: function (e) { setForm(Object.assign({}, form, { method: e.target.value })); } },
              h('option', { value: '' }, '(ยังไม่เลือก)'), LR_METHODS.map(function (m) { return h('option', { key: m, value: m }, m); }))),
            lrFld({ label: ' ', w: 250 }, h('div', null, lrBtn('ยื่นคำขอ', 'check', createManual, 'primary'), lrBtn('ยกเลิก', 'close', function () { setPanel(null); setErr(''); }, '')))),
          h('div', { className: 'muted', style: { fontSize: 12, marginTop: 8 } }, 'สูตรคืนดอกเบี้ย: (เงินที่นำมาจ่าย × จำนวนวัน × ดอกเบี้ย%) ÷ 365 = เงินที่ต้องคืน · กรอกครบ 3 ช่อง ระบบคำนวณจำนวนที่คืนให้ (ปัด 2 ตำแหน่ง) · แก้จำนวนที่คืนเองได้'),
          lrErr(err));
      }
      if (!target) return null;
      var who = target.member + ' ' + target.name + ' · สัญญา ' + target.contract + ' · ' + lrMoney(target.amount) + ' บาท';
      if (panel.mode === 'cancel') {
        return lrSec({ title: 'ยืนยันยกเลิกรายการคืน', style: { marginTop: 12 }, hint: who + ' · ยกเลิกได้เฉพาะรายการที่ยังไม่ดำเนินการ' },
          h('div', null, lrBtn('ยืนยันยกเลิกรายการ', 'check', confirmCancel, 'danger'), lrBtn('กลับไปแก้ไข', 'close', function () { setPanel(null); }, '')));
      }
      return lrSec({ title: 'ไม่อนุมัติรายการคืน', style: { marginTop: 12 }, hint: who + ' · เมื่อไม่อนุมัติแล้วเป็นสถานะสุดท้าย ไม่มีเงินเคลื่อน · ผู้ตัดสินในหน้านี้: ' + actor.name },
        h('div', { className: 'icr-strip' },
          lrFld({ label: 'สาเหตุที่ไม่อนุมัติ', required: true, grow: true, w: 320 }, lrInput(form.reason, function (v) { setErr(''); setForm(Object.assign({}, form, { reason: v })); }, 'ระบุสาเหตุที่ไม่อนุมัติ')),
          lrFld({ label: ' ', w: 260 }, h('div', null, lrBtn('ยืนยันไม่อนุมัติ', 'check', confirmReject, 'danger'), lrBtn('ยกเลิก', 'close', function () { setPanel(null); setErr(''); }, '')))),
        lrErr(err));
    }

    return h('div', { className: 'prc-ds15', 'data-screen-label': 'รายการคืนดอกเบี้ย/ส่วนต่าง' },
      lrHead({
        icon: 'receipt', title: 'รายการคืนดอกเบี้ย/ส่วนต่าง',
        subtitle: 'ประมวลผลและจัดเก็บ — รายการคืนที่รออนุมัติ · ผู้อนุมัติเป็นเจ้าหน้าที่แผนกทะเบียนหุ้นและติดตามหนี้ สินเชื่อ หรือบัญชี แผนกใดแผนกหนึ่ง และต้องไม่ใช่คนทำรายการเดียวกัน',
        actions: actor.maker ? h('button', { className: 'btn primary sm', onClick: function () { setErr(''); setForm({ reason: '', member: LR_MEMBERS116[0][0], amount: '', method: '', pay: '', days: '', rate: '' }); setPanel({ mode: 'new' }); } }, lrIcon('plus'), ' ยื่นคำขอคืน') : null
      }),
      lrSec({ title: 'ค้นหา' },
        h('div', { className: 'icr-strip' },
          lrFld({ label: 'สถานะ', w: 150 }, h('select', { className: 'l2-select', value: dr.st, onChange: function (e) { setDr(Object.assign({}, dr, { st: e.target.value })); } },
            h('option', { value: 'PENDING' }, 'รออนุมัติ'), h('option', { value: 'APPROVED' }, 'อนุมัติแล้ว'), h('option', { value: 'REJECTED' }, 'ไม่อนุมัติ'), h('option', { value: 'DONE' }, 'ดำเนินการแล้ว'), h('option', { value: 'CANCELLED' }, 'ยกเลิก'), h('option', { value: 'ALL' }, 'ทั้งหมด'))),
          lrFld({ label: 'ที่มา', w: 220 }, h('select', { className: 'l2-select', value: dr.src, onChange: function (e) { setDr(Object.assign({}, dr, { src: e.target.value })); } },
            h('option', { value: '' }, 'ทั้งหมด'), Object.keys(LR_SRC).map(function (k) { return h('option', { key: k, value: k }, LR_SRC[k]); }))),
          lrFld({ label: 'ค้นหา', w: 240 }, lrInput(dr.q, function (v) { setDr(Object.assign({}, dr, { q: v })); }, 'รหัสสมาชิก หรือเลขสัญญา')),
          h(window.PrcDsSearchBtns, { onSearch: function () { setStF(dr.st); setSrcF(dr.src); setQ(dr.q); setPage(1); }, onReset: function () { setDr({ st: 'PENDING', src: '', q: '' }); setStF('PENDING'); setSrcF(''); setQ(''); setPage(1); } }))),
      lrSec({ title: 'รายการคืน', style: { marginTop: 12 } }, tableBody()),
      h('div', { ref: panelRef }, panelEl()));
  };
})();

// ───── excess-default-117-143.js ─────
// ════════════════════════════════════════════════════════════════════
//  ระบบประมวลผลและจัดเก็บ — หน้าใหม่ 2 หน้า (ต้นแบบยังไม่มี · ❌ ในทะเบียน SCR)
//   · SCR-117  ส่วนเกินอ้างอิงของรายการชำระพิเศษ      → window.PrcSpecialPayExcessPage  (GN-PRC-65 · REQ-272 · BR-PRC-113)
//   · SCR-143  รายงานจำนวนครั้งผิดนัดต่อสมาชิก          → window.PrcDefaultCountReportPage (GN-PRC-74 · REQ-264 · A-PRC-131/132/134)
//  ฐานกฎ: SCR-ค ส่วนที่ 1 §7.4 (SCR-117) · ส่วนที่ 2 §4.6.1 (SCR-143) · REQ v0.74 (บล็อก ↓ ชนะข้อความเดิม · ถ้อยคำผู้ใช้ที่ยืนยันแล้วชนะค่าแนะนำทีม)
//  ข้อมูลทั้งหมดเป็นข้อมูลสมมติ ไม่ระบุตัวตน · ค่าที่ SCR/REQ ยังเป็น [รอยืนยัน] ใช้ค่าตั้งต้นของทีม (ติดป้ายบนจอ)
//  ไฟล์นี้เป็นสคริปต์ธรรมดา (React.createElement) — Lead นำไปต่อท้ายไฟล์ระบบ · ใช้ ClHead / ClSec / PcClFld / Icon ถ้ามี (มีทางสำรอง)
// ════════════════════════════════════════════════════════════════════
(function () {
  function h() { return React.createElement.apply(React, arguments); }

  // ─── ตัวช่วยร่วม (ชื่อมีคำนำหน้า prcEx กันชน) ───────────────────────
  var PRC_EX_TEAM_DEFAULT = 'ค่าตั้งต้นของทีม ยังไม่ได้รับการยืนยันจากสหกรณ์';
  function prcExMoney(v) {
    var n = Number(v) || 0;
    if (window.fmt && window.fmt.money) return window.fmt.money(n, 2);
    return n.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  function prcExDate(iso) { // ISO (ค.ศ.) → วว/ดด/พ.ศ.
    if (!iso) return '—';
    var p = String(iso).split('-');
    return p[2] + '/' + p[1] + '/' + (Number(p[0]) + 543);
  }
  function prcExToday() {
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function prcExIcon(name, size) { return typeof Icon === 'function' ? h(Icon, { name: name, size: size || 14 }) : null; }
  function prcExHead(o) {
    if (typeof ClHead === 'function') return h(ClHead, o);
    return h('div', { className: 'icr-form-head' }, h('div', { className: 'icr-form-title' }, h('div', null, h('h1', null, o.title), h('div', { className: 'icr-form-sub' }, o.subtitle))), h('div', { className: 'icr-form-actions' }, o.actions));
  }
  function prcExSec(o, kids) {
    if (typeof ClSec === 'function') return h(ClSec, o, kids);
    return h('div', { className: 'search-card icr-sec', style: o.style }, h('div', { className: 'section-head' }, h('span', { className: 'head-bar' }), h('h3', null, o.title)), kids, o.hint && h('div', { className: 'muted', style: { fontSize: 12, marginTop: 8 } }, o.hint));
  }
  function prcExFld(o, kid) {
    if (typeof PcClFld === 'function') return h(PcClFld, o, kid);
    return h('div', { className: 'icr-fld', style: o.grow ? { flex: '1 1 0', minWidth: o.w || 120 } : { width: o.w || 170 } }, h('span', { className: 'icr-fld-l' }, o.label), kid);
  }
  function prcExAlert(tone, text) {
    return h('div', { className: 'dn-status-alert ' + (tone || 'warn'), style: { marginBottom: 10 } }, prcExIcon('info', 15), h('span', null, text));
  }
  function prcExPager(p) {
    return h(window.PrcDsPager, { total: p.total, page: p.page, size: p.size, onPage: p.setPage, onSize: function (n) { p.setSize(n); p.setPage(1); } });
  }
  function prcExDemoBar() { return null; } // ตัดแถบสาธิตออกตาม DS
  function prcExDayDiff(a, b) { // จำนวนวัน b - a (ISO)
    var pa = a.split('-'), pb = b.split('-');
    return Math.round((Date.UTC(+pb[0], +pb[1] - 1, +pb[2]) - Date.UTC(+pa[0], +pa[1] - 1, +pa[2])) / 86400000);
  }
  function prcExYearDays(y) { return ((y % 4 === 0 && y % 100 !== 0) || y % 400 === 0) ? 366 : 365; }
  function prcExRound2(x) { return Math.round((x + 1e-9) * 100) / 100; } // ปัดครึ่งขึ้น 2 ตำแหน่ง ครั้งเดียวที่ผลสุดท้าย

  // ════════════════════════════════════════════════════════════════════
  //  SCR-117  ส่วนเกินอ้างอิงของรายการชำระพิเศษ
  //  สูตร [BR-PRC-113 · CALC-PRC-016]: ต้นที่ลด × อัตรา% × จำนวนวันเกิน ÷ ฐานวัน · วันเกิน = max(0, ถึง − จ่าย) · ปัดครั้งเดียวต่อรายการ
  //  FIXED_365 = 365 ทุกปี (ค่าเริ่มต้น · BR-PRC-087) · ACTUAL = จำนวนวันจริงของแต่ละปี นับแยกตามปีที่วันตก แล้วปัดครั้งเดียวที่ผลรวม (AC-REQ-272-8/-11)
  // ════════════════════════════════════════════════════════════════════
  var PRC_EX_STATUS = {
    RECORDED: { label: 'บันทึกแล้ว', pill: 'ok' },
    LINKED: { label: 'สร้างรายการคืนแล้ว', pill: 'ok' },
    NEEDS_REVIEW: { label: 'รอตรวจ', pill: 'warn' },
    VOIDED: { label: 'ยกเลิก (กลับรายการชำระพิเศษ)', pill: 'bad' }
  };
  var PRC_EX_BASIS = { FIXED_365: '365 วันทุกปี', ACTUAL: 'ตามจำนวนวันจริงของปี' };
  var PRC_EX_ADJUST = { NONE: 'ไม่ปรับดอกเบี้ย', PENDING: 'ปรับ แบบรออนุมัติ' };
  var PRC_EX_REQ_LABEL = { billed: 'วันที่ใบเรียกเก็บคิดดอกเบี้ยไว้ถึง', rate: 'อัตราดอกเบี้ย', basis: 'ฐานวัน' };

  function prcExCalc(r) {
    var missing = [];
    if (!r.billed) missing.push('billed');
    if (r.rate === null || r.rate === undefined || r.rate === '') missing.push('rate');
    if (!r.basis) missing.push('basis');
    if (missing.length) return { missing: missing };
    var days = Math.max(0, prcExDayDiff(r.pay, r.billed));
    var raw = 0;
    if (days > 0) {
      var share = 0;
      if (r.basis === 'FIXED_365') share = days / 365;
      else {
        var cur = r.pay.split('-').map(Number), t = Date.UTC(cur[0], cur[1] - 1, cur[2]);
        for (var i = 0; i < days; i++) { share += 1 / prcExYearDays(new Date(t + i * 86400000).getUTCFullYear()); }
      }
      raw = r.principal * (Number(r.rate) / 100) * share;
    }
    return { missing: [], days: days, raw: raw, excess: prcExRound2(raw) };
  }
  var prcExRetSeq = 0;
  function prcExApply(r) { // คำนวณ + กำหนดสถานะตาม ST-PRC-09
    var c = prcExCalc(r), o = Object.assign({}, r);
    o.missing = c.missing; o.days = c.days; o.raw = c.raw; o.excess = c.excess;
    if (c.missing.length) { o.status = 'NEEDS_REVIEW'; o.returnId = null; return o; }
    if (r.voided) { o.status = 'VOIDED'; return o; }
    var eff = r.adjust || 'PENDING'; // ว่าง → ค่าตั้งต้น + เตือน (ERR-PRC-17)
    if (c.excess > 0 && eff !== 'NONE') { o.status = 'LINKED'; o.returnId = r.returnId || ('RT-9-' + String(++prcExRetSeq).padStart(4, '0')); }
    else { o.status = 'RECORDED'; o.returnId = null; }
    return o;
  }
  function prcExSeed117() {
    var base = { alloc: 'ตัดต้นอย่างเดียว', voided: false };
    var rows = [
      { id: 1, m: 'สมาชิกตัวอย่าง ก', mc: 'M-900101', ct: 'LN-9-0101', sp: 'SP-9-0001', principal: 2500, billed: '2028-03-10', pay: '2028-02-20', rate: 5.25, basis: 'FIXED_365', adjust: 'PENDING', demoNote: 'ตัวอย่างทดสอบสูตร: ช่วงวันที่จ่ายถึงวันที่ใบคิดดอกเบี้ยไว้คร่อมวันที่ 29 ก.พ. 2571 (ปีอธิกสุรทิน)' },
      { id: 2, m: 'สมาชิกตัวอย่าง ข', mc: 'M-900102', ct: 'LN-9-0102', sp: 'SP-9-0002', principal: 2500, billed: '2028-03-10', pay: '2028-02-20', rate: 5.25, basis: 'ACTUAL', adjust: 'PENDING', demoNote: 'ตัวอย่างทดสอบสูตร: ชุดเดียวกับแถวบน เทียบฐานวันตามจริง' },
      { id: 3, m: 'สมาชิกตัวอย่าง ค', mc: 'M-900103', ct: 'LN-9-0103', sp: 'SP-9-0003', principal: 2500, billed: '2028-01-10', pay: '2027-12-20', rate: 5.25, basis: 'ACTUAL', adjust: 'NONE', demoNote: 'ตัวอย่างทดสอบสูตร: ช่วงคิดดอกเบี้ยข้ามปี 2570 → 2571' },
      { id: 4, m: 'สมาชิกตัวอย่าง ง', mc: 'M-900104', ct: 'LN-9-0104', sp: 'SP-9-0004', principal: 2500, billed: '2026-11-10', pay: '2026-11-12', rate: 5.25, basis: 'FIXED_365', adjust: 'PENDING' },
      { id: 5, m: 'สมาชิกตัวอย่าง จ', mc: 'M-900105', ct: 'LN-9-0105', sp: 'SP-9-0005', principal: 3000, billed: null, pay: '2026-11-14', rate: 5.25, basis: 'FIXED_365', adjust: 'PENDING' },
      { id: 6, m: 'สมาชิกตัวอย่าง ฉ', mc: 'M-900106', ct: 'LN-9-0106', sp: 'SP-9-0006', principal: 4200, billed: '2026-12-10', pay: '2026-11-17', rate: null, basis: null, adjust: 'PENDING' },
      { id: 7, m: 'สมาชิกตัวอย่าง ช', mc: 'M-900107', ct: 'LN-9-0107', sp: 'SP-9-0007', principal: 1800, billed: '2026-12-10', pay: '2026-11-05', rate: 5.25, basis: 'FIXED_365', adjust: 'PENDING', voided: true },
      { id: 8, m: 'สมาชิกตัวอย่าง ซ', mc: 'M-900108', ct: 'LN-9-0108', sp: 'SP-9-0008', principal: 2000, billed: '2026-12-10', pay: '2026-11-12', rate: 5.25, basis: 'FIXED_365', adjust: null }
    ];
    return rows.map(function (r) { return prcExApply(Object.assign({}, base, r)); });
  }

  window.PrcSpecialPayExcessPage = function PrcSpecialPayExcessPage(props) {
    var onToast = (props && props.onToast) || function () {};
    var S = React.useState;
    var rowsS = S(prcExSeed117), rows = rowsS[0], setRows = rowsS[1];
    var loadS = S(true), loading = loadS[0], setLoading = loadS[1];
    var errS = S(false), failLoad = errS[0], setFailLoad = errS[1];
    var qS = S(''), q = qS[0], setQ = qS[1];
    var stS = S('NEEDS_REVIEW'), st = stS[0], setSt = stS[1]; // ค่าเริ่มต้น = รอตรวจ [ข้อเสนอทีม]
    var apS = S({ q: '', st: 'NEEDS_REVIEW' }), ap = apS[0], setAp = apS[1];
    var sortS = S('desc'), sortDir = sortS[0], setSortDir = sortS[1]; // วันจ่ายใหม่→เก่า [ข้อเสนอทีม]
    var pgS = S(1), page = pgS[0], setPage = pgS[1];
    var szS = S(20), size = szS[0], setSize = szS[1]; // แบ่งหน้า 20 [ค่าตั้งต้นทีม]
    var selS = S(null), sel = selS[0], setSel = selS[1];
    var fillS = S({}), fill = fillS[0], setFill = fillS[1];
    var permS = S('EDIT'), perm = permS[0], setPerm = permS[1];

    React.useEffect(function () {
      if (!loading) return undefined;
      var t = setTimeout(function () { setLoading(false); }, 500);
      return function () { clearTimeout(t); };
    }, [loading]);

    var counts = { NEEDS_REVIEW: 0, RECORDED: 0, LINKED: 0, VOIDED: 0 };
    rows.forEach(function (r) { counts[r.status]++; });
    var list = rows.filter(function (r) {
      if (ap.st && r.status !== ap.st) return false;
      var k = ap.q.trim().toLowerCase();
      return !k || [r.m, r.mc, r.ct, r.sp].join(' ').toLowerCase().indexOf(k) >= 0;
    }).sort(function (a, b) { return sortDir === 'desc' ? (a.pay < b.pay ? 1 : -1) : (a.pay > b.pay ? 1 : -1); });
    var paged = list.slice((page - 1) * size, page * size);

    function doSearch() { setAp({ q: q, st: st }); setPage(1); }
    function quick(s) { setSt(s); setAp({ q: ap.q, st: s }); setPage(1); setSel(null); }
    function recalc(r) {
      var f = fill[r.id] || {};
      var next = prcExApply(Object.assign({}, r, {
        billed: f.billed || r.billed,
        rate: f.rate !== undefined && f.rate !== '' ? Number(f.rate) : r.rate,
        basis: f.basis || r.basis
      }));
      setRows(rows.map(function (x) { return x.id === r.id ? next : x; }));
      if (next.status === 'NEEDS_REVIEW') { onToast('ยังคำนวณไม่ได้ — ยังขาดข้อมูลบางรายการ'); return; }
      onToast('คำนวณซ้ำสัญญา ' + r.ct + ' แล้ว ส่วนเกินอ้างอิง ' + prcExMoney(next.excess) + ' บาท' + (next.status === 'LINKED' ? ' · สร้างรายการคืนแล้ว' : ''));
    }
    function openReturn(r) { (props && typeof props.onNavigate === 'function') ? props.onNavigate('interest-refund-list') : onToast('เปิดรายการคืนดอกเบี้ย ' + r.returnId + ' ไม่ได้'); }

    // ── แถวรายละเอียด/ช่องกรอกข้อมูลที่ขาด (ของแถวที่เลือก) ──
    function detail(r) {
      var f = fill[r.id] || {};
      function setF(k, v) { var n = Object.assign({}, fill); n[r.id] = Object.assign({}, f, (function () { var o = {}; o[k] = v; return o; })()); setFill(n); }
      var allFilled = r.missing.every(function (k) { return f[k] !== undefined && f[k] !== ''; });
      var canRecalc = perm === 'EDIT' && r.status === 'NEEDS_REVIEW';
      var body = [];
      if (r.status !== 'NEEDS_REVIEW') {
        var how = r.basis === 'FIXED_365'
          ? prcExMoney(r.principal) + ' × ' + r.rate + '% × ' + r.days + ' วัน ÷ 365 = ' + r.raw.toFixed(4)
          : prcExMoney(r.principal) + ' × ' + r.rate + '% × (จำนวนวันที่ตกในแต่ละปี ÷ จำนวนวันจริงของปีนั้น รวมกัน) = ' + r.raw.toFixed(4);
        body.push(h('div', { key: 'calc', style: { fontSize: 13, lineHeight: 1.8 } },
          h('div', null, 'วิธีคิด: ' + how + ' → ปัด 2 ตำแหน่ง = ', h('b', null, prcExMoney(r.excess) + ' บาท')),
          h('div', { className: 'muted', style: { fontSize: 12 } }, 'วิธีนับวัน: ' + PRC_EX_BASIS[r.basis] + ' · วิธีใช้อัตรา: อัตราเดียว ณ วันจ่าย (' + PRC_EX_TEAM_DEFAULT + ') · ปัดครั้งเดียวต่อรายการ ไม่ปัดผลรวม'),
          r.days === 0 && h('div', { className: 'muted', style: { fontSize: 12 } }, 'วันจ่ายไม่ก่อนวันที่ใบเรียกเก็บคิดดอกเบี้ยไว้ถึง จึงเป็น 0.00 และไม่สร้างรายการคืน'),
          r.adjust === null && h('div', { style: { fontSize: 12, color: 'var(--warn, #d48806)' } }, 'ไม่พบค่าตั้งการปรับดอกเบี้ย จึงใช้ค่าตั้งต้น "ปรับ แบบรออนุมัติ" (' + PRC_EX_TEAM_DEFAULT + ') — โปรดตรวจค่าตั้ง')));
      } else {
        body.push(h('div', { key: 'fill', className: 'icr-strip', style: { alignItems: 'flex-end' } },
          r.missing.indexOf('billed') >= 0 && prcExFld({ label: PRC_EX_REQ_LABEL.billed, w: 220 }, h('input', { className: 'l2-input', type: 'date', value: f.billed || '', onChange: function (e) { setF('billed', e.target.value); } })),
          r.missing.indexOf('rate') >= 0 && prcExFld({ label: 'อัตราดอกเบี้ย (% ต่อปี)', w: 170 }, h('input', { className: 'l2-input', type: 'number', step: '0.01', min: '0', value: f.rate === undefined ? '' : f.rate, onChange: function (e) { setF('rate', e.target.value); } })),
          r.missing.indexOf('basis') >= 0 && prcExFld({ label: 'ฐานวัน', w: 200 }, h('select', { className: 'l2-input', value: f.basis || '', onChange: function (e) { setF('basis', e.target.value); } },
            h('option', { value: '' }, '— เลือก —'), h('option', { value: 'FIXED_365' }, PRC_EX_BASIS.FIXED_365), h('option', { value: 'ACTUAL' }, PRC_EX_BASIS.ACTUAL))),
          canRecalc && h('button', { className: 'btn primary sm', disabled: !allFilled, onClick: function () { recalc(r); } }, prcExIcon('refresh', 13), ' คำนวณซ้ำ')),
          h('div', { key: 'hint', className: 'muted', style: { fontSize: 12, marginTop: 6 } }, 'ช่องกรอกนี้ใช้สาธิตเท่านั้น — ในระบบจริงเจ้าหน้าที่แก้ข้อมูลที่ใบเรียกเก็บ/ข้อมูลสัญญา แล้วกลับมากดคำนวณซ้ำ'));
      }
      return body;
    }

    var statusOpts = [['', 'ทั้งหมด'], ['NEEDS_REVIEW', 'รอตรวจ'], ['RECORDED', 'บันทึกแล้ว'], ['LINKED', 'สร้างรายการคืนแล้ว'], ['VOIDED', 'ยกเลิก (กลับรายการชำระพิเศษ)']];

    var content;
    if (perm === 'NONE') content = prcExAlert('warn', 'ท่านไม่มีสิทธิ์เข้าถึงหน้านี้ (ข้อความข้อเสนอของทีม)');
    else if (loading) content = h('div', { className: 'muted', style: { padding: 30, textAlign: 'center' } }, 'กำลังโหลดข้อมูล…');
    else if (failLoad) content = h('div', { className: 'sr-error' }, prcExIcon('info', 14), ' โหลดรายการส่วนเกินอ้างอิงไม่สำเร็จ กรุณาลองใหม่ ',
      h('button', { className: 'btn sm', onClick: function () { setFailLoad(false); setLoading(true); } }, 'ลองใหม่'));
    else if (list.length === 0) content = h('div', { className: 'muted', style: { padding: 24, textAlign: 'center' } }, 'ไม่มีรายการ');
    else content = h('div', null,
      h('div', { className: 'table-wrap', style: { overflowX: 'auto' } }, h('table', { className: 'tbl', style: { fontSize: 12.5 } },
        h('thead', null, h('tr', null,
          h('th', null, 'สัญญา · สมาชิก · เลขรายการชำระพิเศษ'),
          h('th', { className: 'num' }, 'ต้นเงินที่ลดจากชำระพิเศษ'),
          h('th', null, 'ใบคิดดอกเบี้ยไว้ถึง'),
          h('th', null, h('button', { className: 'btn sm', title: 'สลับลำดับวันจ่าย', onClick: function () { setSortDir(sortDir === 'desc' ? 'asc' : 'desc'); setPage(1); } }, 'วันจ่าย ' + (sortDir === 'desc' ? '▼ ใหม่→เก่า' : '▲ เก่า→ใหม่'))),
          h('th', { className: 'num' }, 'จำนวนวันเกิน'),
          h('th', null, 'อัตรา (% ต่อปี) · ฐานวัน'),
          h('th', { className: 'num' }, 'ส่วนเกินอ้างอิง (บาท)'),
          h('th', null, 'ค่าตั้งที่ใช้จริง'),
          h('th', null, 'สถานะ'),
          h('th', null, 'รายการคืนที่สร้าง'),
          h('th', null, ''))),
        h('tbody', null, paged.map(function (r) {
          var isSel = sel === r.id, calcOk = r.missing.length === 0;
          return h(React.Fragment, { key: r.id },
            h('tr', { style: isSel ? { background: 'var(--surface-muted, #FAFAFA)' } : undefined },
              h('td', null, h('div', { className: 'mono' }, r.ct), h('div', null, r.m + ' ', h('span', { className: 'mono muted' }, r.mc)), h('div', { className: 'mono muted' }, r.sp)),
              h('td', { className: 'num mono' }, prcExMoney(r.principal)),
              h('td', { className: 'mono' }, prcExDate(r.billed), r.demoNote ? h('div', { className: 'muted', style: { fontSize: 11, fontFamily: 'inherit' } }, r.demoNote) : null),
              h('td', { className: 'mono' }, prcExDate(r.pay)),
              h('td', { className: 'num mono' }, calcOk ? r.days : '—'),
              h('td', null, r.rate === null ? '—' : r.rate.toFixed(2), ' · ', r.basis ? PRC_EX_BASIS[r.basis] : '—'),
              h('td', { className: 'num mono', style: { fontWeight: 600 } }, calcOk ? prcExMoney(r.excess) : '—'),
              h('td', null, h('div', null, r.adjust === null ? 'ไม่พบค่าตั้ง (ใช้ค่าตั้งต้น)' : PRC_EX_ADJUST[r.adjust]), h('div', { className: 'muted' }, r.alloc)),
              h('td', null, h('span', { className: 'pill ' + PRC_EX_STATUS[r.status].pill }, PRC_EX_STATUS[r.status].label)),
              h('td', null, r.returnId ? h('a', { href: '#', onClick: function (e) { e.preventDefault(); openReturn(r); } }, r.returnId) : '—'),
              h('td', null, h('button', { className: 'btn sm', onClick: function () { setSel(isSel ? null : r.id); } }, isSel ? 'ปิด' : (r.status === 'NEEDS_REVIEW' ? 'ตรวจ/แก้' : 'ดูวิธีคิด')))),
            r.status === 'NEEDS_REVIEW' && h('tr', null, h('td', { colSpan: 11, style: { color: 'var(--warn, #d48806)', fontSize: 12.5 } }, prcExIcon('info', 13),
              ' รับเงินแล้ว แต่ยังคำนวณส่วนเกินอ้างอิงของสัญญา ' + r.ct + ' ไม่ได้ ขาด ' + r.missing.map(function (k) { return PRC_EX_REQ_LABEL[k]; }).join(' · ') + ' (เป็นเพียงคำเตือน ไม่ได้ขัดขวางการรับเงิน)')),
            isSel && h('tr', null, h('td', { colSpan: 11, style: { padding: '10px 14px' } }, detail(r))));
        })))),
      prcExPager({ total: list.length, size: size, page: page, setPage: setPage, setSize: setSize }));

    return h('div', { className: 'prc-ds15' },
      prcExHead({ icon: 'receipt', title: 'ส่วนเกินอ้างอิงของรายการชำระพิเศษ', subtitle: 'ดูผลคำนวณของทุกรายการชำระพิเศษ และตรวจรายการที่ยังคำนวณไม่ได้',
        actions: h('button', { className: 'btn sm', onClick: function () { setLoading(true); onToast('โหลดข้อมูลใหม่แล้ว'); } }, prcExIcon('refresh', 13), ' โหลดใหม่') }),
      prcExDemoBar([
        h('label', { key: 'p', style: { fontSize: 12 } }, 'สิทธิ์ผู้ใช้ที่จำลอง: ', h('select', { className: 'l2-input', style: { width: 210, display: 'inline-block' }, value: perm, onChange: function (e) { setPerm(e.target.value); } },
          h('option', { value: 'EDIT' }, 'แก้ข้อมูลและคำนวณซ้ำได้'), h('option', { value: 'VIEW' }, 'ดูอย่างเดียว'), h('option', { value: 'NONE' }, 'ไม่มีสิทธิ์เข้าหน้านี้'))),
        h('button', { key: 'e', className: 'btn sm', onClick: function () { setFailLoad(true); } }, 'จำลองโหลดไม่สำเร็จ')]),
      perm !== 'NONE' && prcExSec({ title: 'ค้นหา' },
        h('div', { className: 'icr-strip', style: { alignItems: 'flex-end' } },
          prcExFld({ label: 'ค้นหา', w: 340 }, h('input', { className: 'l2-input', value: q, placeholder: 'สมาชิก, สัญญา หรือเลขรายการชำระพิเศษ', onChange: function (e) { setQ(e.target.value); }, onKeyDown: function (e) { if (e.key === 'Enter') doSearch(); } })),
          h(window.PrcDsSearchBtns, { onSearch: function () { setAp({ q: q, st: ap.st }); setPage(1); setSel(null); }, onReset: function () { setQ(''); setAp({ q: '', st: ap.st }); setPage(1); setSel(null); } }))),
      prcExSec({ title: 'รายการ', style: { marginTop: 12 } }, h('div', null,
        h(window.PrcDsTabs, { value: ap.st, onChange: quick, tabs: [['NEEDS_REVIEW', 'รอตรวจ', counts.NEEDS_REVIEW], ['LINKED', 'สร้างรายการคืนแล้ว', counts.LINKED], ['RECORDED', 'บันทึกแล้ว', counts.RECORDED], ['VOIDED', 'ยกเลิก', counts.VOIDED], ['', 'ทั้งหมด', rows.length]] }),
        content)));
  };

  // ════════════════════════════════════════════════════════════════════
  //  SCR-143  รายงานจำนวนครั้งผิดนัดต่อสมาชิก
  //  ตัวนับสุทธิ = จำนวนแถว "เกิดผิดนัด" − จำนวนแถว "ยกเลิก" ณ ตอนอ่าน (DD-PRC-032 · ไม่เก็บตัวเลขนับซ้ำ) [ข้อเสนอ SA]
  //  หน่วยนับ: เงินกู้ = ต่อ (สัญญา×ใบ) · หุ้น = ต่อ (สมาชิก×ใบ) · เงินฝากโครงการ = ต่อนัด [ข้อสมมติ BA — A-PRC-131/132/134]
  // ════════════════════════════════════════════════════════════════════
  var PRC_DC_KIND = { SHARE: 'หุ้น', LOAN: 'เงินกู้', PROJECT: 'เงินฝากโครงการ' };
  var PRC_DC_SRC = { PRC: 'ระบบประมวลผลและจัดเก็บ', DEP: 'ระบบเงินฝาก', LEG: 'ย้ายมาจากระบบเดิม' };
  var PRC_DC_REASON = { MARKED_WRONG: 'บันทึกผิด', RECEIPT_RETURN_CANCELLED: 'ยกเลิกการคืนใบเสร็จ' };
  var PRC_DC_MEMBERS = {
    'M-900201': 'สมาชิกตัวอย่าง ก', 'M-900202': 'สมาชิกตัวอย่าง ข', 'M-900203': 'สมาชิกตัวอย่าง ค', 'M-900204': 'สมาชิกตัวอย่าง ง', 'M-900206': 'สมาชิกตัวอย่าง ฉ', 'M-900207': 'สมาชิกตัวอย่าง ช'
  };
  var PRC_DC_N_SHARE = 2;   // เกณฑ์งดปันผล n = ตัวเลขสมมติเพื่อสาธิต (AC-REQ-264-17 ระบุ n=2 เป็นเลขทดสอบ ไม่ใช่เกณฑ์สหกรณ์)
  var PRC_DC_N_PROJECT = 3; // จำนวนนัดที่ขาดได้ N = ตัวเลขสมมติ (AC-REQ-264-16 ระบุ N=3 เป็นเลขทดสอบ)
  function prcDcLine(id, mc, kind, ref, receipt, cycle, date, ev, src, extra) {
    return Object.assign({ id: id, mc: mc, kind: kind, ref: ref, receipt: receipt, cycle: cycle, date: date, ev: ev, src: src }, extra || {});
  }
  function prcDcSeed() {
    var L = prcDcLine;
    return [
      L(1, 'M-900201', 'SHARE', 'ค่าหุ้นรายเดือน', 'RC-9-0101', 'ส.ค. 2569', '2026-08-10', 'OCC', 'PRC'),
      L(2, 'M-900201', 'SHARE', 'ค่าหุ้นรายเดือน', 'RC-9-0102', 'ก.ย. 2569', '2026-09-10', 'OCC', 'PRC'),
      L(3, 'M-900201', 'LOAN', 'สัญญา LN-9-0201', 'RC-9-0102', 'ก.ย. 2569', '2026-09-10', 'OCC', 'PRC'),
      L(4, 'M-900202', 'SHARE', 'ค่าหุ้นรายเดือน', 'RC-9-0103', 'ก.ค. 2569', '2026-07-10', 'OCC', 'PRC'),
      L(5, 'M-900202', 'SHARE', 'ค่าหุ้นรายเดือน', 'RC-9-0103', 'ก.ค. 2569', '2026-09-30', 'REV', 'PRC', { reverses: 4, reason: 'MARKED_WRONG', text: 'บันทึกซ้ำกับใบเดือนเดียวกัน (ข้อความตัวอย่าง)', by: 'เจ้าหน้าที่ตัวอย่าง ผู้ดูแลเหตุการณ์ผิดนัด' }),
      L(6, 'M-900202', 'LOAN', 'สัญญา LN-9-0202', 'RC-9-0104', 'มิ.ย. 2569', '2026-06-10', 'OCC', 'LEG'),
      L(7, 'M-900202', 'LOAN', 'สัญญา LN-9-0202', 'RC-9-0105', 'ก.ค. 2569', '2026-07-10', 'OCC', 'PRC'),
      L(8, 'M-900202', 'LOAN', 'สัญญา LN-9-0203', 'RC-9-0105', 'ก.ค. 2569', '2026-07-10', 'OCC', 'PRC'),
      L(9, 'M-900202', 'LOAN', 'สัญญา LN-9-0202', 'RC-9-0106', 'ส.ค. 2569', '2026-08-10', 'OCC', 'PRC'),
      L(10, 'M-900203', 'PROJECT', 'นัดที่ 1 โครงการออมตัวอย่าง', 'RC-9-0107', 'ก.ค. 2569', '2026-07-10', 'OCC', 'DEP'),
      L(11, 'M-900203', 'PROJECT', 'นัดที่ 2 โครงการออมตัวอย่าง', 'RC-9-0108', 'ส.ค. 2569', '2026-08-10', 'OCC', 'DEP'),
      L(12, 'M-900203', 'PROJECT', 'นัดที่ 3 โครงการออมตัวอย่าง', 'RC-9-0109', 'ก.ย. 2569', '2026-09-10', 'OCC', 'DEP'),
      L(13, 'M-900203', 'PROJECT', 'นัดที่ 4 โครงการออมตัวอย่าง', 'RC-9-0110', 'ต.ค. 2569', '2026-10-10', 'OCC', 'DEP'),
      L(14, 'M-900203', 'SHARE', 'ค่าหุ้นรายเดือน', 'RC-9-0109', 'ก.ย. 2569', '2026-09-10', 'OCC', 'PRC'),
      L(15, 'M-900203', 'SHARE', 'ค่าหุ้นรายเดือน', 'RC-9-0110', 'ต.ค. 2569', '2026-10-10', 'OCC', 'PRC'),
      L(16, 'M-900204', 'LOAN', 'สัญญา LN-9-0204', 'RC-9-0111', 'ต.ค. 2569', '2026-10-10', 'OCC', 'PRC'),
      L(17, 'M-900204', 'LOAN', 'สัญญา LN-9-0204', 'RC-9-0112', 'พ.ย. 2569', '2026-11-10', 'OCC', 'PRC'),
      L(18, 'M-900206', 'LOAN', 'สัญญา LN-9-0206', 'RC-9-0113', 'ต.ค. 2569', '2026-10-10', 'OCC', 'PRC'),
      L(19, 'M-900206', 'LOAN', 'สัญญา LN-9-0206', 'RC-9-0113', 'ต.ค. 2569', '2026-11-02', 'REV', 'PRC', { reverses: 18, reason: 'RECEIPT_RETURN_CANCELLED', text: 'ยกเลิกการคืนใบเสร็จของใบนี้', by: 'ระบบ (ยกเลิกการคืนใบเสร็จ)' }),
      L(20, 'M-900207', 'SHARE', 'ค่าหุ้นรายเดือน', 'RC-9-0114', 'ต.ค. 2569', '2026-10-10', 'OCC', 'PRC'),
      L(21, 'M-900207', 'PROJECT', 'นัดที่ 1 โครงการออมตัวอย่าง', 'RC-9-0115', 'ก.ย. 2569', '2026-09-10', 'OCC', 'DEP'),
      L(22, 'M-900207', 'PROJECT', 'นัดที่ 2 โครงการออมตัวอย่าง', 'RC-9-0116', 'ต.ค. 2569', '2026-10-10', 'OCC', 'DEP')
    ];
  }

  window.PrcDefaultCountReportPage = function PrcDefaultCountReportPage(props) {
    var onToast = (props && props.onToast) || function () {};
    var S = React.useState;
    var linesS = S(prcDcSeed), lines = linesS[0];
    var loadS = S(true), loading = loadS[0], setLoading = loadS[1];
    var errS = S(false), failLoad = errS[0], setFailLoad = errS[1];
    var dS = S({ mc: '', name: '', kind: '', asOf: prcExToday(), onlyRev: false }), draft = dS[0], setDraft = dS[1];
    var aS = S(dS[0]), ap = aS[0], setAp = aS[1];
    var pgS = S(1), page = pgS[0], setPage = pgS[1];
    var szS = S(20), size = szS[0], setSize = szS[1]; // แบ่งหน้า 20 [รอยืนยัน — ค่าตั้งต้นทีม]
    var selS = S(null), sel = selS[0], setSel = selS[1];
    var modeS = S('SEPARATE'), mode = modeS[0], setMode = modeS[1]; // ค่าตั้งแถว 36 — ค่าตั้งต้นทีม: แยกคอลัมน์
    var permS = S('ADMIN'), perm = permS[0], setPerm = permS[1];

    React.useEffect(function () {
      if (!loading) return undefined;
      var t = setTimeout(function () { setLoading(false); }, 500);
      return function () { clearTimeout(t); };
    }, [loading]);

    function setD(k, v) { var o = Object.assign({}, draft); o[k] = v; setDraft(o); }
    function search() { setAp(draft); setPage(1); setSel(null); }
    function clear() { var d = { mc: '', name: '', kind: '', asOf: prcExToday(), onlyRev: false }; setDraft(d); setAp(d); setPage(1); setSel(null); }

    // รวมตัวนับต่อสมาชิก ณ วัน "นับถึง" (นับเฉพาะเหตุการณ์ที่วันที่ไม่เกินวันที่เลือก)
    var inRange = lines.filter(function (l) { return !ap.asOf || l.date <= ap.asOf; });
    var byM = {};
    inRange.forEach(function (l) {
      var m = byM[l.mc] || (byM[l.mc] = { mc: l.mc, SHARE: 0, LOAN: 0, PROJECT: 0, rev: 0, kinds: {} });
      m[l.kind] += (l.ev === 'OCC' ? 1 : -1);
      if (l.ev === 'REV') m.rev++;
      m.kinds[l.kind] = true;
    });
    var all = Object.keys(byM).map(function (k) {
      var m = byM[k];
      m.shareShown = m.SHARE + (mode === 'MERGE_WITH_SHARE' ? m.PROJECT : 0);
      m.loanShown = m.LOAN + (mode === 'MERGE_WITH_LOAN' ? m.PROJECT : 0);
      m.name = PRC_DC_MEMBERS[k] || '';
      m.overStop = m.shareShown >= PRC_DC_N_SHARE;
      m.overProj = m.PROJECT > PRC_DC_N_PROJECT;
      m.total = m.SHARE + m.LOAN + m.PROJECT;
      return m;
    });
    var list = all.filter(function (m) {
      if (ap.mc.trim() && m.mc.toLowerCase() !== ap.mc.trim().toLowerCase()) return false;
      if (ap.name.trim() && m.name.indexOf(ap.name.trim()) < 0) return false;
      if (ap.kind && !m.kinds[ap.kind]) return false;
      if (ap.onlyRev && m.rev === 0) return false;
      return true;
    }).sort(function (a, b) { return b.total - a.total || (a.mc < b.mc ? -1 : 1); }); // ตัวนับสุทธิมาก→น้อย [ข้อเสนอ]
    var paged = list.slice((page - 1) * size, page * size);

    function cancelLine(l) { (props && typeof props.onNavigate === 'function') ? props.onNavigate('default-event-cancel') : onToast('เปิดหน้ายกเลิกเหตุการณ์ผิดนัดไม่ได้ — เหตุการณ์ของใบ ' + l.receipt + ' จึงยังไม่ถูกยกเลิก'); }

    function detail(m) {
      var ls = inRange.filter(function (l) { return l.mc === m.mc && (!ap.kind || l.kind === ap.kind); }).sort(function (a, b) { return a.date < b.date ? 1 : -1; });
      var reversed = {};
      lines.forEach(function (l) { if (l.ev === 'REV') reversed[l.reverses] = true; });
      return prcExSec({ title: 'รายละเอียดรายบรรทัด — ' + m.name + ' (' + m.mc + ')', style: { marginTop: 10 }, hint: 'แถวเดิมที่ถูกยกเลิกยังคงอยู่ในรายการ — ตัวนับสุทธิลดลง 1 ต่อการยกเลิก 1 ครั้ง' },
        h('div', { className: 'table-wrap', style: { overflowX: 'auto' } }, h('table', { className: 'tbl', style: { fontSize: 12.5 } },
          h('thead', null, h('tr', null, ['ชนิดตัวนับ', 'รายการที่ถูกนับ', 'ใบเรียกเก็บ · รอบ', 'วันที่เหตุการณ์', 'ชนิดรายการ', 'ที่มา', 'เหตุผลที่ยกเลิก · ผู้ทำ', ''].map(function (t, i) { return h('th', { key: i }, t); }))),
          h('tbody', null, ls.map(function (l) {
            var isRev = l.ev === 'REV', done = !isRev && reversed[l.id];
            return h('tr', { key: l.id, style: isRev ? { color: 'var(--text-muted, #8c8c8c)' } : undefined },
              h('td', null, PRC_DC_KIND[l.kind]), h('td', null, l.ref),
              h('td', null, l.receipt + ' · ' + l.cycle), h('td', { className: 'mono' }, prcExDate(l.date)),
              h('td', null, h('span', { className: 'pill ' + (isRev ? '' : (done ? 'warn' : 'bad')) }, isRev ? 'ยกเลิกเหตุการณ์' : (done ? 'เกิดผิดนัด (ถูกยกเลิกแล้ว)' : 'เกิดผิดนัด'))),
              h('td', null, PRC_DC_SRC[l.src]),
              h('td', null, isRev ? (PRC_DC_REASON[l.reason] + ' — ' + l.text + ' · ผู้ทำ: ' + l.by) : '—'),
              h('td', null, !isRev && !done && perm === 'ADMIN' ? h('button', { className: 'btn sm', onClick: function () { cancelLine(l); } }, 'ยกเลิกเหตุการณ์') : null));
          })))));
    }

    var showProj = mode === 'SEPARATE';
    var content;
    if (perm === 'NONE') content = prcExAlert('warn', 'ท่านไม่มีสิทธิ์เข้าถึงหน้านี้ (ข้อความข้อเสนอของทีม)');
    else if (loading) content = h('div', { className: 'muted', style: { padding: 30, textAlign: 'center' } }, 'กำลังโหลดรายงาน…');
    else if (failLoad) content = h('div', { className: 'sr-error' }, prcExIcon('info', 14), ' โหลดรายงานไม่สำเร็จ กรุณาลองใหม่ ', h('button', { className: 'btn sm', onClick: function () { setFailLoad(false); setLoading(true); } }, 'ลองใหม่'));
    else if (list.length === 0) content = h('div', { className: 'muted', style: { padding: 24, textAlign: 'center' } }, 'ยังไม่มีเหตุการณ์ผิดนัด');
    else content = h('div', null,
      h('div', { className: 'table-wrap', style: { overflowX: 'auto' } }, h('table', { className: 'tbl', style: { fontSize: 12.5 } },
        h('thead', null, h('tr', null,
          h('th', null, 'เลขสมาชิก · ชื่อ-สกุล'),
          h('th', { className: 'num' }, 'ผิดนัดหุ้น (สุทธิ)' + (mode === 'MERGE_WITH_SHARE' ? ' รวมเงินฝากโครงการ' : '')),
          h('th', { className: 'num' }, 'ผิดนัดเงินกู้ (สุทธิ)' + (mode === 'MERGE_WITH_LOAN' ? ' รวมเงินฝากโครงการ' : '')),
          showProj && h('th', { className: 'num' }, 'เงินฝากโครงการ (สุทธิ · นับต่อนัด)'),
          h('th', { className: 'num' }, 'เหตุการณ์ที่ถูกยกเลิก'),
          h('th', null, 'เกินเกณฑ์งดปันผล'),
          showProj && h('th', null, 'เกินจำนวนนัดโครงการ'),
          h('th', null, ''))),
        h('tbody', null, paged.map(function (m) {
          return h('tr', { key: m.mc, style: sel === m.mc ? { background: 'var(--surface-muted, #FAFAFA)' } : undefined },
            h('td', null, h('span', { className: 'mono' }, m.mc), ' ', m.name),
            h('td', { className: 'num mono' }, m.shareShown), h('td', { className: 'num mono' }, m.loanShown),
            showProj && h('td', { className: 'num mono' }, m.PROJECT),
            h('td', { className: 'num mono' }, m.rev),
            h('td', null, h('span', { className: 'pill ' + (m.overStop ? 'bad' : 'ok') }, m.overStop ? 'ใช่' : 'ไม่ใช่')),
            showProj && h('td', null, m.PROJECT === 0 ? '—' : h('span', { className: 'pill ' + (m.overProj ? 'bad' : 'ok') }, m.overProj ? 'เกิน' : 'ไม่เกิน')),
            h('td', null, h('button', { className: 'btn sm', onClick: function () { setSel(sel === m.mc ? null : m.mc); } }, sel === m.mc ? 'ปิด' : 'ดู')));
        })))),
      prcExPager({ total: list.length, size: size, page: page, setPage: setPage, setSize: setSize }));

    var selM = sel && list.filter(function (m) { return m.mc === sel; })[0];
    return h('div', { className: 'prc-ds15' },
      prcExHead({ icon: 'receipt', title: 'รายงานจำนวนครั้งผิดนัดต่อสมาชิก', subtitle: 'ดูจำนวนครั้งผิดนัดสุทธิของแต่ละคน (หุ้น เงินกู้ เงินฝากโครงการ) และเหตุการณ์ที่ถูกยกเลิก',
        actions: perm === 'NONE' ? null : h('button', { className: 'btn sm', onClick: function () { onToast('พิมพ์/ส่งออกรายงาน (สาธิต — ยังไม่สร้างไฟล์จริง)'); } }, prcExIcon('download', 13), ' พิมพ์/ส่งออก') }),
      prcExDemoBar([
        h('label', { key: 'p', style: { fontSize: 12 } }, 'สิทธิ์ผู้ใช้ที่จำลอง: ', h('select', { className: 'l2-input', style: { width: 230, display: 'inline-block' }, value: perm, onChange: function (e) { setPerm(e.target.value); } },
          h('option', { value: 'ADMIN' }, 'ดูได้และยกเลิกเหตุการณ์ได้'), h('option', { value: 'VIEW' }, 'ดูอย่างเดียว'), h('option', { value: 'NONE' }, 'ไม่มีสิทธิ์เข้าหน้านี้'))),
        h('label', { key: 'm', style: { fontSize: 12 } }, 'ค่าตั้งการนับเงินฝากโครงการ: ', h('select', { className: 'l2-input', style: { width: 230, display: 'inline-block' }, value: mode, onChange: function (e) { setMode(e.target.value); } },
          h('option', { value: 'SEPARATE' }, 'แยกคอลัมน์'), h('option', { value: 'MERGE_WITH_SHARE' }, 'รวมเข้ากับผิดนัดหุ้น'), h('option', { value: 'MERGE_WITH_LOAN' }, 'รวมเข้ากับผิดนัดเงินกู้'))),
        h('button', { key: 'e', className: 'btn sm', onClick: function () { setFailLoad(true); } }, 'จำลองโหลดไม่สำเร็จ')]),
      perm !== 'NONE' && prcExSec({ title: 'ค้นหา' },
        h('div', { className: 'icr-strip', style: { alignItems: 'flex-end' } },
          prcExFld({ label: 'เลขสมาชิก', w: 160 }, h('input', { className: 'l2-input', value: draft.mc, placeholder: 'เช่น M-900201', onChange: function (e) { setD('mc', e.target.value); } })),
          prcExFld({ label: 'ชื่อ-สกุล', w: 200 }, h('input', { className: 'l2-input', value: draft.name, placeholder: 'ชื่อหรือนามสกุล', onChange: function (e) { setD('name', e.target.value); } })),
          prcExFld({ label: 'ชนิดตัวนับ', w: 180 }, h('select', { className: 'l2-select', value: draft.kind, onChange: function (e) { setD('kind', e.target.value); } },
            h('option', { value: '' }, 'ทั้งหมด'), h('option', { value: 'SHARE' }, 'หุ้น'), h('option', { value: 'LOAN' }, 'เงินกู้'), h('option', { value: 'PROJECT' }, 'เงินฝากโครงการ'))),
          prcExFld({ label: 'นับถึงวันที่', w: 170 }, window.ThaiDateInput ? h(window.ThaiDateInput, { value: draft.asOf, onChange: function (v) { setD('asOf', v || prcExToday()); } }) : h('input', { className: 'l2-input', type: 'date', value: draft.asOf, onChange: function (e) { setD('asOf', e.target.value); } })),
          h('label', { style: { fontSize: 13, display: 'flex', gap: 6, alignItems: 'center', paddingBottom: 6 } }, h('input', { type: 'checkbox', checked: draft.onlyRev, onChange: function (e) { setD('onlyRev', e.target.checked); } }), 'เฉพาะที่มีเหตุการณ์ถูกยกเลิก'),
          h(window.PrcDsSearchBtns, { onSearch: search, onReset: clear }))),
      prcExSec({ title: 'ผลรายงาน', style: { marginTop: 12 } }, content),
      perm !== 'NONE' && selM && detail(selM));
  };
})();

// ───── default-restructure-144-146.js ─────
// ════════════════════════════════════════════════════════════════════
//  ระบบประมวลผลและจัดเก็บ — 3 หน้าที่ต้นแบบยังไม่มี (ต่อท้ายไฟล์ระบบ · JavaScript ธรรมดา ไม่ใช้ JSX)
//    SCR-144 ยกเลิกเหตุการณ์ผิดนัด                          = GN-PRC-75 · REQ-264   → window.PrcDefaultEventCancelPage
//    SCR-145 รายชื่อเกิน N จากการประเมินย้อนหลัง รอยืนยัน     = GN-PRC-76             → window.PrcBackAssessOverNPage
//    SCR-146 บันทึก/เพิกถอนยกเลิกการปรับโครงสร้างหนี้+วันที่มีผล = GN-PRC-77             → window.PrcRestructureCancelPage
//  ฐานกฎ: SCR-ค ส่วนที่ 2 §4.6.2–4.6.4 (v0.5) · REQ v0.74 · ผลรอบ 70/71 ชนะเนื้อเดิมที่ไม่ติดป้าย
//  ป้ายฐาน: [ข้อเสนอ ux-spec/SA] = ยังไม่ได้รับการยืนยันจากสหกรณ์ · ใช้ค่าตั้งต้นของทีม
//  ข้อมูลบนจอเป็นข้อมูลสมมติทั้งหมด (สมาชิกตัวอย่าง · รหัส M-9xxxxx) ไม่ใช่ข้อมูลจริง
//  ตัวช่วยส่วนกลางที่ใช้ (ผ่าน window.* พร้อมตัวสำรอง): ClHead · ClSec · PcClFld · Icon
// ════════════════════════════════════════════════════════════════════
(function () {
  function h() { return React.createElement.apply(React, arguments); } // เรียกช้า เพื่อให้ตัวแปลงปฏิทินไทยของ 480 ทำงาน
  var useState = React.useState;
  var useEffect = React.useEffect;

  // ───────── ตัวช่วยร่วม (คำนำหน้า prcDf กันชื่อชน) ─────────
  function prcDfIcon(name, size) {
    // Icon ประกาศเป็น const (ไม่อยู่บน window) — ลองค้นในขอบเขตสากลด้วย
    var Ic = window.Icon || (function () { try { return (0, eval)('Icon'); } catch (e) { return null; } })();
    return typeof Ic === 'function' ? h(Ic, { name: name, size: size || 14 }) : null;
  }
  function prcDfHead(p) {
    if (typeof window.ClHead === 'function') return h(window.ClHead, p);
    return h('div', { className: 'icr-form-head' },
      h('div', { className: 'icr-form-title' }, h('div', null, h('h1', null, p.title), h('div', { className: 'icr-form-sub' }, p.subtitle))),
      h('div', { className: 'icr-form-actions' }, p.actions));
  }
  function prcDfSec(p) { // prcDfSec({title, hint, style}, ...children)
    var kids = Array.prototype.slice.call(arguments, 1);
    p = Object.assign({}, p, { hint: undefined }); // ตัดคำอธิบายใต้หัวข้อออกตาม DS
    if (typeof window.ClSec === 'function') return h.apply(null, [window.ClSec, p].concat(kids));
    return h('div', { className: 'search-card icr-sec', style: p.style },
      h('div', { className: 'section-head' }, h('span', { className: 'head-bar' }), h('h3', null, p.title)),
      kids.map(function (k, i) { return h(React.Fragment, { key: i }, k); }),
      p.hint && h('div', { className: 'muted', style: { fontSize: 12, marginTop: 8 } }, p.hint));
  }
  function prcDfFld(p, child) {
    if (typeof window.PcClFld === 'function') return h(window.PcClFld, p, child);
    return h('div', { className: 'icr-fld', style: p.grow ? { flex: '1 1 0', minWidth: p.w || 120 } : { width: p.w || 170 } },
      h('span', { className: 'icr-fld-l' }, p.label, p.required && h('span', { className: 'cfg-required' }, ' *')), child);
  }
  var PRC_DF_MON = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
  function prcDfThDate(iso) { // 2026-03-15 -> 15 มี.ค. 2569
    if (!iso) return '—';
    var p = String(iso).slice(0, 10).split('-');
    return Number(p[2]) + ' ' + PRC_DF_MON[Number(p[1]) - 1] + ' ' + (Number(p[0]) + 543);
  }
  function prcDfPill(cls, text) {
    return h('span', { className: 'pill ' + cls }, text);
  }
  function prcDfNote(kind, text, extra) { // kind: warn | err
    return h('div', { className: kind === 'err' ? 'sr-error' : 'dn-status-alert warn', style: { marginTop: 10 } },
      prcDfIcon('info', 15), h('span', null, text), extra || null);
  }
  function prcDfModal(p) {
    var kids = Array.prototype.slice.call(arguments, 1); // เนื้อหาส่งมาเป็นอาร์กิวเมนต์ตัวที่ 2 ขึ้นไป · ตัวสุดท้าย = แถวปุ่ม → ย้ายไปส่วนท้ายพื้นเทา
    var foot = kids.pop();
    if (foot && foot.props) foot = React.cloneElement(foot, { style: Object.assign({}, foot.props.style, { marginTop: 0 }) });
    return h(window.PrcDsModal, { title: p.title, tone: p.tone || 'warn', width: p.width, onCancel: p.onClose, footer: foot }, kids.map(function (k, i) { return h(React.Fragment, { key: i }, k); }));
  }
  function prcDfSimBar() { return null; } // ตัดแถบจำลองสถานะ/ผู้ใช้ออกตาม DS
  function prcDfStateBox(st, emptyText, errText, setSt) {
    if (st === 'loading') return h('div', { className: 'muted', style: { padding: '28px 0', textAlign: 'center' } }, 'กำลังโหลดข้อมูล…');
    if (st === 'empty') return h('div', { className: 'muted', style: { padding: '28px 0', textAlign: 'center' } }, emptyText);
    if (st === 'error') return h('div', null, prcDfNote('err', errText),
      h('div', { style: { marginTop: 10 } }, h('button', { className: 'btn sm', onClick: function () { setSt('normal'); } }, prcDfIcon('refresh', 13), ' ลองใหม่')));
    return null;
  }
  // จำลองการโหลดสั้น ๆ เมื่อเข้าหน้า
  function prcDfUseBoot(setSt) {
    useEffect(function () {
      setSt('loading');
      var t = setTimeout(function () { setSt('normal'); }, 500);
      return function () { clearTimeout(t); };
    }, []);
  }
  var PRC_DF_TEAM_TAG = 'ค่าตั้งต้นของทีม ยังไม่ได้รับการยืนยันจากสหกรณ์';
  var PRC_DF_ME = 'เจ้าหน้าที่ติดตามหนี้ (ตัวอย่าง)';

  // ════════════════════════════════════════════════════════════════
  //  SCR-144 ยกเลิกเหตุการณ์ผิดนัด (GN-PRC-75 · REQ-264 · UC-PRC-22 · VAL-PRC-64 · ERR-PRC-41)
  //  ทาง ข "บันทึกผิด" เท่านั้นที่มีปุ่ม · ทาง ก (ยกเลิกคืนใบเสร็จ) ระบบกลับให้เอง ไม่มีปุ่ม
  //  [ข้อเสนอ ux-spec] SCR ระบุเป็นแผงบนหน้ารายงานจำนวนครั้งผิดนัด (SCR-143) ซึ่งต้นแบบยังไม่มี
  //  → หน้านี้มีรายการเหตุการณ์สาธิตให้เลือกก่อน แล้วจึงเปิดแผงยกเลิก
  // ════════════════════════════════════════════════════════════════
  var PRC_DF_KINDS = { LOAN: 'เงินกู้', SHARE: 'หุ้น', DEP: 'เงินฝากโครงการ' };
  var PRC_DF_EVENTS0 = [
    { id: 'EV-001', mem: 'M-900001', name: 'สมาชิกตัวอย่าง ก', kind: 'LOAN', ref: 'สัญญา ส-90001', rc: 'RC-90001', date: '2026-07-25', cycle: 7, rev: null },
    { id: 'EV-002', mem: 'M-900001', name: 'สมาชิกตัวอย่าง ก', kind: 'LOAN', ref: 'สัญญา ส-90001', rc: 'RC-90014', date: '2026-08-25', cycle: 8, rev: null },
    { id: 'EV-003', mem: 'M-900002', name: 'สมาชิกตัวอย่าง ข', kind: 'SHARE', ref: 'หุ้นรายเดือน', rc: 'RC-90020', date: '2026-08-25', cycle: 8, rev: null },
    { id: 'EV-004', mem: 'M-900003', name: 'สมาชิกตัวอย่าง ค', kind: 'DEP', ref: 'โครงการ P-101', rc: 'RC-90031', date: '2026-09-25', cycle: 9, rev: null },
    { id: 'EV-005', mem: 'M-900002', name: 'สมาชิกตัวอย่าง ข', kind: 'LOAN', ref: 'สัญญา ส-90002', rc: 'RC-90040', date: '2026-06-25', cycle: 6,
      rev: { cause: 'WRONG', reason: 'บันทึกผิดสมาชิก (ข้อมูลสาธิต)', by: PRC_DF_ME, at: '2026-10-02 10:15' } },
    { id: 'EV-006', mem: 'M-900004', name: 'สมาชิกตัวอย่าง ง', kind: 'LOAN', ref: 'สัญญา ส-90003', rc: 'RC-90052', date: '2026-07-25', cycle: 7,
      rev: { cause: 'RETURN', reason: 'ยกเลิกการคืนใบเสร็จ RC-90052 (ระบบกลับรายการให้เอง)', by: 'ระบบ', at: '2026-10-05 14:40' } }
  ];

  window.PrcDefaultEventCancelPage = function PrcDefaultEventCancelPage(props) {
    var onToast = props && props.onToast;
    var s1 = useState('loading'), st = s1[0], setSt = s1[1];
    var s2 = useState(true), can = s2[0], setCan = s2[1];
    var s3 = useState(PRC_DF_EVENTS0), events = s3[0], setEvents = s3[1];
    var s4 = useState({ q: '', kind: 'ทั้งหมด' }), q = s4[0], setQ = s4[1];
    var s5 = useState({ q: '', kind: 'ทั้งหมด' }), applied = s5[0], setApplied = s5[1];
    var s6 = useState(null), selId = s6[0], setSelId = s6[1];
    var s7 = useState(''), reason = s7[0], setReason = s7[1];
    var s8 = useState(''), err = s8[0], setErr = s8[1];
    var s9 = useState(false), ask = s9[0], setAsk = s9[1];
    var s10 = useState(null), done = s10[0], setDone = s10[1];
    prcDfUseBoot(setSt);

    function net(mem, kind) {
      return events.filter(function (e) { return e.mem === mem && e.kind === kind && !e.rev; }).length;
    }
    var rows = events.filter(function (e) {
      var kw = applied.q.trim();
      var okQ = !kw || e.mem === kw || e.name.indexOf(kw) >= 0;
      var okK = applied.kind === 'ทั้งหมด' || PRC_DF_KINDS[e.kind] === applied.kind;
      return okQ && okK;
    });
    var sel = events.filter(function (e) { return e.id === selId; })[0] || null;
    var reversed = events.filter(function (e) { return !!e.rev; });

    function pick(e) { setSelId(e.id); setReason(''); setErr(''); setDone(null); }
    function tryConfirm() {
      if (!can) { setErr('ท่านไม่มีสิทธิ์ยกเลิกเหตุการณ์ผิดนัด'); return; }                                  // ERR-PRC-41 (ก)
      if (!sel || sel.rev) { setErr('เหตุการณ์ผิดนัดนี้ถูกยกเลิกแล้ว หรือไม่พบเหตุการณ์ที่เลือก'); return; }  // (ค)
      if (!reason.trim()) { setErr('กรุณาระบุเหตุผลที่ยกเลิกเหตุการณ์ผิดนัด'); return; }                     // (ข) VAL-PRC-64
      setErr(''); setAsk(true);
    }
    function doCancel() {
      var at = '2026-11-19 ' + new Date().toTimeString().slice(0, 5);
      setEvents(function (list) {
        return list.map(function (e) {
          return e.id === sel.id ? Object.assign({}, e, { rev: { cause: 'WRONG', reason: reason.trim(), by: PRC_DF_ME, at: at } }) : e;
        });
      });
      setDone(sel.mem);
      setAsk(false); setReason('');
      onToast && onToast('ยกเลิกเหตุการณ์ผิดนัดของ ' + sel.name + ' แล้ว — เก็บประวัติไว้ ไม่ลบรายการเดิม');
    }

    var box = prcDfStateBox(st, 'ยังไม่มีเหตุการณ์ผิดนัด',
      'ปิดบัญชีเงินฝากโครงการ ยังไม่สำเร็จ — โหลดรายการเหตุการณ์ผิดนัดไม่ได้ กรุณาลองใหม่หรือแจ้งผู้ดูแลระบบ', setSt);

    return h('div', { className: 'prc-ds15' },
      prcDfHead({
        icon: 'close', title: 'ยกเลิกเหตุการณ์ผิดนัด',
        subtitle: 'ยกเลิกเหตุการณ์ผิดนัดที่เจ้าหน้าที่บันทึกผิด · รายการเดิมยังเก็บไว้ ตัวนับผิดนัดลดลง 1 ครั้ง'
      }),
      prcDfSimBar({ st: st, setSt: setSt, can: can, setCan: setCan, roleYes: 'เจ้าหน้าที่ติดตามหนี้ (มีสิทธิ์ยกเลิก)' }),
      !can && prcDfNote('err', 'ท่านไม่มีสิทธิ์ยกเลิกเหตุการณ์ผิดนัด — ดูรายการได้อย่างเดียว'),
      prcDfSec({ title: 'เลือกเหตุการณ์ผิดนัดที่บันทึกผิด', style: { marginTop: 8 } },
        h('div', { className: 'icr-strip' },
          prcDfFld({ label: 'รหัสหรือชื่อสมาชิก', w: 220 }, h('input', { className: 'l2-input', value: q.q, placeholder: 'เช่น M-900001', onChange: function (e) { setQ({ q: e.target.value, kind: q.kind }); } })),
          prcDfFld({ label: 'ชนิดที่ผิดนัด', w: 180 }, h('select', { className: 'l2-select', value: q.kind, onChange: function (e) { setQ({ q: q.q, kind: e.target.value }); } },
            ['ทั้งหมด', 'เงินกู้', 'หุ้น', 'เงินฝากโครงการ'].map(function (o) { return h('option', { key: o }, o); }))),
          h(window.PrcDsSearchBtns, { onSearch: function () { setApplied(q); }, onReset: function () { var z = { q: '', kind: 'ทั้งหมด' }; setQ(z); setApplied(z); } })),
        box ? box : h('div', null,
          h('div', { style: { height: 12 } }),
          rows.length === 0 ? h('div', { className: 'muted', style: { padding: 16, textAlign: 'center' } }, 'ยังไม่มีเหตุการณ์ผิดนัด') :
          h('div', { className: 'table-wrap', style: { overflowX: 'auto' } }, h('table', { className: 'tbl', style: { fontSize: 12.5 } },
            h('thead', null, h('tr', null, ['สมาชิก', 'ชนิดที่ผิดนัด', 'อ้างอิง', 'ใบเสร็จ', 'วันที่เกิดเหตุ', 'รอบ', 'ผิดนัดที่ยังนับอยู่ (ครั้ง)', 'สถานะ', ''].map(function (t, i) {
              return h('th', { key: i, className: i === 6 ? 'num' : undefined }, t);
            }))),
            h('tbody', null, rows.map(function (e) {
              var isSel = sel && sel.id === e.id;
              return h('tr', { key: e.id, style: isSel ? { background: 'var(--surface-muted, #FAFAFA)' } : undefined },
                h('td', null, h('div', { className: 'mono' }, e.mem), h('div', { className: 'muted', style: { fontSize: 11.5 } }, e.name)),
                h('td', null, PRC_DF_KINDS[e.kind]), h('td', null, e.ref), h('td', { className: 'mono' }, e.rc),
                h('td', null, prcDfThDate(e.date)), h('td', { className: 'num' }, e.cycle),
                h('td', { className: 'num mono' }, net(e.mem, e.kind)),
                h('td', null, e.rev ? prcDfPill('bad', 'ยกเลิกแล้ว') : prcDfPill('ok', 'ยังนับอยู่')),
                h('td', null, e.rev ? h('span', { className: 'muted', style: { fontSize: 11.5 } }, 'ยกเลิกซ้ำไม่ได้') :
                  h('button', { className: 'btn sm', disabled: !can, onClick: function () { pick(e); } }, prcDfIcon('close', 13), ' ยกเลิกเหตุการณ์')));
            })))))),
      sel && prcDfSec({ title: 'ยกเลิกเหตุการณ์ผิดนัดที่เลือก', style: { marginTop: 12 } },
        h('div', { className: 'icr-strip' },
          prcDfFld({ label: 'สมาชิก', w: 210 }, h('div', { className: 'icr-ro' }, sel.mem + ' · ' + sel.name)),
          prcDfFld({ label: 'ชนิดที่ผิดนัด', w: 150 }, h('div', { className: 'icr-ro' }, PRC_DF_KINDS[sel.kind])),
          prcDfFld({ label: 'อ้างอิง', w: 150 }, h('div', { className: 'icr-ro' }, sel.ref)),
          prcDfFld({ label: 'ใบเสร็จ', w: 130 }, h('div', { className: 'icr-ro mono' }, sel.rc)),
          prcDfFld({ label: 'วันที่เกิดเหตุ', w: 140 }, h('div', { className: 'icr-ro' }, prcDfThDate(sel.date))),
          prcDfFld({ label: 'รอบ', w: 70 }, h('div', { className: 'icr-ro' }, sel.cycle))),
        h('div', { className: 'icr-strip', style: { marginTop: 10 } },
          prcDfFld({ label: 'สาเหตุที่ยกเลิก', w: 200 }, h('div', { className: 'icr-ro' }, 'บันทึกเหตุการณ์ผิด')),
          prcDfFld({ label: 'ผู้ทำรายการ', w: 260 }, h('div', { className: 'icr-ro' }, PRC_DF_ME)),
          prcDfFld({ label: 'วันที่ทำรายการ', w: 150 }, h('div', { className: 'icr-ro' }, prcDfThDate('2026-11-19')))),
        h('div', { style: { marginTop: 10 } },
          prcDfFld({ label: 'เหตุผลที่ยกเลิก (ต้องพิมพ์เอง ระบบไม่เติมให้)', required: true, grow: true, w: 320 },
            h('textarea', { className: 'l2-input', rows: 3, maxLength: 255, style: { width: '100%', resize: 'vertical' }, value: reason,
              placeholder: 'ระบุเหตุผล เช่น บันทึกผิดสมาชิก', onChange: function (e) { setReason(e.target.value); setErr(''); } })),
          h('div', { className: 'muted', style: { fontSize: 11.5, textAlign: 'right' } }, reason.length + ' / 255 ตัวอักษร')),
        err && prcDfNote('err', err),
        h('div', { style: { display: 'flex', gap: 8, marginTop: 16, justifyContent: 'flex-end' } },
          h('button', { className: 'btn', onClick: function () { setSelId(null); setErr(''); } }, 'ยกเลิก'),
          h('button', { className: 'btn primary', disabled: !reason.trim() || !can, onClick: tryConfirm }, 'ยืนยันยกเลิกเหตุการณ์')),
        null && h('div', { className: 'muted', style: { fontSize: 12, marginTop: 10 } },
          'ยกเลิกแล้วตัวนับผิดนัดลด 1 ครั้ง รายการเดิมยังอยู่ในประวัติ · ระบบไม่เปลี่ยนผลเงินเฉลี่ยคืน/ปันผลที่จ่ายแล้วหรือที่คำนวณไว้ให้เอง')),
      done && prcDfNote('warn', 'รายการนี้จะขึ้นรายชื่อเตือนก่อนจ่ายเฉลี่ยคืน/ปันผล — ระบบไม่เปลี่ยนผลเงินให้เอง'),
      prcDfSec({ title: 'ประวัติเหตุการณ์ที่ถูกยกเลิก', style: { marginTop: 12 }, hint: 'รายการเดิมไม่ถูกแก้หรือลบ — เก็บไว้ทั้งรายการที่ยกเลิกและเหตุผล' },
        reversed.length === 0 ? h('div', { className: 'muted', style: { padding: 12 } }, 'ยังไม่มีเหตุการณ์ที่ถูกยกเลิก') :
        h('div', { className: 'table-wrap', style: { overflowX: 'auto' } }, h('table', { className: 'tbl', style: { fontSize: 12.5 } },
          h('thead', null, h('tr', null, ['สมาชิก', 'ชนิดที่ผิดนัด', 'วันที่เกิดเหตุ', 'สาเหตุที่ยกเลิก', 'เหตุผล', 'ผู้ทำ', 'วันเวลา'].map(function (t, i) { return h('th', { key: i }, t); }))),
          h('tbody', null, reversed.map(function (e) {
            return h('tr', { key: e.id },
              h('td', null, e.mem + ' · ' + e.name), h('td', null, PRC_DF_KINDS[e.kind]), h('td', null, prcDfThDate(e.date)),
              h('td', null, e.rev.cause === 'WRONG' ? prcDfPill('warn', 'บันทึกผิด') : prcDfPill('ok', 'ยกเลิกการคืนใบเสร็จ')),
              h('td', null, e.rev.reason), h('td', null, e.rev.by), h('td', null, e.rev.at));
          }))))),
      ask && sel && prcDfModal({ title: 'ยืนยันการยกเลิกเหตุการณ์ผิดนัด', onClose: function () { setAsk(false); } },
        h('div', { style: { fontSize: 13, lineHeight: 1.7 } },
          'ยกเลิกเหตุการณ์ผิดนัดของ ' + sel.name + ' (' + sel.mem + ') วันที่ ' + prcDfThDate(sel.date) + ' ?',
          h('div', { className: 'muted', style: { marginTop: 6 } }, 'เหตุผล: ' + reason.trim())),
        h('div', { style: { display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 14 } },
          h('button', { className: 'btn sm', onClick: function () { setAsk(false); } }, 'ยกเลิก'),
          h('button', { className: 'btn primary sm', onClick: doCancel }, 'ยืนยันยกเลิก'))));
  };

  // ════════════════════════════════════════════════════════════════
  //  SCR-145 รายชื่อเกิน N จากการประเมินย้อนหลัง รอยืนยัน (GN-PRC-76 · UC-PRC-23 · ST-PRC-15 · ERR-PRC-40/42)
  //  ส่วนที่รอระบบเงินฝาก — ทำเท่าที่ SCR/SA กำหนด · ไม่มีผู้อนุมัติการปิดบัญชี (ระบบปิดเองหลังยืนยัน)
  // ════════════════════════════════════════════════════════════════
  var PRC_DF_ST = {
    PENDING_CONFIRM: { t: 'รอยืนยัน', c: 'warn' },
    SEND_READY: { t: 'พร้อมส่งคำสั่งปิดบัญชี', c: 'ok' },
    SENT_AWAITING_RESULT: { t: 'ส่งแล้ว รอผลจากระบบเงินฝาก', c: 'warn' },
    CLOSED: { t: 'ปิดบัญชีสำเร็จ', c: 'ok' },
    REJECTED_BY_DEPOSIT: { t: 'ระบบเงินฝากปฏิเสธ', c: 'bad' },
    DECLINED: { t: 'ไม่ยืนยัน', c: 'bad' },
    OBSOLETE: { t: 'ไม่ต้องปิดแล้ว', c: 'ok' }
  };
  var PRC_DF_ST_ORDER = ['PENDING_CONFIRM', 'SEND_READY', 'SENT_AWAITING_RESULT', 'CLOSED', 'REJECTED_BY_DEPOSIT', 'DECLINED', 'OBSOLETE'];
  var PRC_DF_OBS = { COUNTER_REVERSED: 'ตัวนับผิดนัดลดลงเพราะมีการยกเลิกเหตุการณ์', LIMIT_CHANGED: 'จำนวนนัดที่โครงการกำหนดเปลี่ยนไป' };
  var PRC_DF_OVER0 = [
    { id: 'OV-01', mem: 'M-900011', name: 'สมาชิกตัวอย่าง จ', proj: 'P-101', origin: 'RETRO', n: 3, atEval: 4, now: 4, evalAt: '2026-11-18 16:20', st: 'PENDING_CONFIRM',
      evs: ['ผิดนัด 25 มิ.ย. 2569', 'ผิดนัด 25 ก.ค. 2569', 'ผิดนัด 25 ส.ค. 2569', 'ผิดนัด 25 ก.ย. 2569'] },
    { id: 'OV-02', mem: 'M-900012', name: 'สมาชิกตัวอย่าง ฉ', proj: 'P-102', origin: 'RETRO', n: 3, atEval: 4, now: 2, evalAt: '2026-11-18 16:20', st: 'PENDING_CONFIRM',
      evs: ['ผิดนัด 25 พ.ค. 2569', 'ผิดนัด 25 มิ.ย. 2569', 'ผิดนัด 25 ก.ค. 2569', 'ผิดนัด 25 ส.ค. 2569 (ถูกยกเลิกว่าบันทึกผิดแล้ว)'] },
    { id: 'OV-03', mem: 'M-900013', name: 'สมาชิกตัวอย่าง ช', proj: 'P-101', origin: 'DIRECT', n: 2, atEval: 3, now: 3, evalAt: '2026-11-17 09:05', st: 'SEND_READY',
      evs: ['ผิดนัด 25 ก.ค. 2569', 'ผิดนัด 25 ส.ค. 2569', 'ผิดนัด 25 ก.ย. 2569'], note: 'เกินจำนวนนัดขณะที่รู้จำนวนนัดแล้ว จึงไม่ต้องรอยืนยัน' },
    { id: 'OV-04', mem: 'M-900014', name: 'สมาชิกตัวอย่าง ซ', proj: 'P-103', origin: 'RETRO', n: 2, atEval: 3, now: 3, evalAt: '2026-11-15 10:00', st: 'SENT_AWAITING_RESULT',
      by: PRC_DF_ME, byAt: '2026-11-16 08:40', sentAt: '2026-11-16 08:41', evs: ['ผิดนัด 25 ก.ค. 2569', 'ผิดนัด 25 ส.ค. 2569', 'ผิดนัด 25 ก.ย. 2569'] },
    { id: 'OV-05', mem: 'M-900015', name: 'สมาชิกตัวอย่าง ฌ', proj: 'P-101', origin: 'RETRO', n: 3, atEval: 4, now: 4, evalAt: '2026-11-10 09:30', st: 'CLOSED',
      by: PRC_DF_ME, byAt: '2026-11-11 09:00', sentAt: '2026-11-11 09:01', resAt: '2026-11-11 09:03', res: 'ปิดบัญชีเรียบร้อย (ข้อมูลสาธิต)', evs: ['ผิดนัด 4 ครั้ง (ข้อมูลสาธิต)'] },
    { id: 'OV-06', mem: 'M-900016', name: 'สมาชิกตัวอย่าง ญ', proj: 'P-104', origin: 'RETRO', n: 3, atEval: 4, now: 4, evalAt: '2026-11-10 09:30', st: 'REJECTED_BY_DEPOSIT',
      by: PRC_DF_ME, byAt: '2026-11-11 09:10', sentAt: '2026-11-11 09:11', resAt: '2026-11-11 09:12', res: 'บัญชีมียอดคงเหลือ ปิดไม่ได้ (ข้อมูลสาธิต)', evs: ['ผิดนัด 4 ครั้ง (ข้อมูลสาธิต)'] },
    { id: 'OV-07', mem: 'M-900017', name: 'สมาชิกตัวอย่าง ฎ', proj: 'P-102', origin: 'RETRO', n: 3, atEval: 4, now: 4, evalAt: '2026-11-09 11:00', st: 'DECLINED',
      by: PRC_DF_ME, byAt: '2026-11-09 15:30', decline: 'สมาชิกมีเหตุจำเป็น รอตัดสินในที่ประชุม (ข้อมูลสาธิต)', evs: ['ผิดนัด 4 ครั้ง (ข้อมูลสาธิต)'] },
    { id: 'OV-08', mem: 'M-900018', name: 'สมาชิกตัวอย่าง ฏ', proj: 'P-103', origin: 'RETRO', n: 3, atEval: 4, now: 3, evalAt: '2026-11-08 08:30', st: 'OBSOLETE',
      obs: 'COUNTER_REVERSED', evs: ['ผิดนัด 4 ครั้ง (ข้อมูลสาธิต)'] }
  ];

  window.PrcBackAssessOverNPage = function PrcBackAssessOverNPage(props) {
    var onToast = props && props.onToast;
    var s1 = useState('loading'), st = s1[0], setSt = s1[1];
    var s2 = useState(true), can = s2[0], setCan = s2[1];
    var s3 = useState(PRC_DF_OVER0), rows = s3[0], setRows = s3[1];
    var s4 = useState({ st: 'ทั้งหมด', proj: '', mem: '' }), f = s4[0], setF = s4[1];
    var s5 = useState({ st: 'ทั้งหมด', proj: '', mem: '' }), af = s5[0], setAf = s5[1];
    var s6 = useState(null), open = s6[0], setOpen = s6[1];
    var s7 = useState(null), decl = s7[0], setDecl = s7[1];       // แถวที่กำลังกด "ไม่ยืนยัน"
    var s8 = useState(''), dReason = s8[0], setDReason = s8[1];
    var s9 = useState(''), dErr = s9[0], setDErr = s9[1];
    var s10 = useState(''), msg = s10[0], setMsg = s10[1];
    var s11 = useState('2026-11-18 16:20'), lastEval = s11[0], setLastEval = s11[1];
    prcDfUseBoot(setSt);

    function patch(id, p) { setRows(function (l) { return l.map(function (r) { return r.id === id ? Object.assign({}, r, p) : r; }); }); }
    function nowTxt() { return '2026-11-19 ' + new Date().toTimeString().slice(0, 5); }
    function confirmRow(r) {
      if (!can) { setMsg('ท่านไม่มีสิทธิ์ยืนยันรายการปิดบัญชีเงินฝากโครงการ'); return; }               // ERR-PRC-42 (ก)
      if (r.st !== 'PENDING_CONFIRM') { setMsg('รายการนี้ไม่อยู่ในสถานะรอยืนยัน'); return; }              // (ข)
      if (!(r.now > r.n)) {                                                                              // ตรวจซ้ำ: ไม่เกิน N แล้ว → ปิดรายการ ไม่ส่งคำสั่ง
        patch(r.id, { st: 'OBSOLETE', obs: 'COUNTER_REVERSED', now: r.now });
        setMsg('สมาชิก ' + r.mem + ' โครงการ ' + r.proj + ' ไม่เกินจำนวนนัดที่กำหนดแล้ว — รายการถูกปิด ไม่ส่งคำสั่ง');  // (ค) แจ้ง
        return;
      }
      patch(r.id, { st: 'SEND_READY', by: PRC_DF_ME, byAt: nowTxt() });
      setMsg('');
      onToast && onToast('ยืนยันให้ปิดบัญชีของ ' + r.name + ' แล้ว — พร้อมส่งคำสั่งไปยังระบบเงินฝาก');
    }
    function saveDecline() {
      if (!dReason.trim()) { setDErr('กรุณาระบุเหตุผลที่ไม่ยืนยัน'); return; }                           // (ข)
      patch(decl.id, { st: 'DECLINED', decline: dReason.trim(), by: PRC_DF_ME, byAt: nowTxt() });
      onToast && onToast('บันทึกไม่ยืนยันการปิดบัญชีของ ' + decl.name + ' แล้ว');
      setDecl(null); setDReason(''); setDErr('');
    }
    var shown = rows.filter(function (r) {
      return (af.st === 'ทั้งหมด' || PRC_DF_ST[r.st].t === af.st) && (!af.proj.trim() || r.proj.indexOf(af.proj.trim()) >= 0) &&
        (!af.mem.trim() || r.mem.indexOf(af.mem.trim()) >= 0 || r.name.indexOf(af.mem.trim()) >= 0);
    });
    var box = prcDfStateBox(st, 'ไม่มีรายการรอยืนยัน',
      'ยังไม่ทราบจำนวนนัดที่โครงการ P-101 กำหนด — ยังตัดสินว่าเกินนัดไม่ได้', setSt);

    return h('div', { className: 'prc-ds15' },
      prcDfHead({
        icon: 'check', title: 'รายชื่อเกิน N จากการประเมินย้อนหลัง',
        subtitle: 'ผู้ผิดนัดเงินฝากโครงการเกินจำนวนนัดที่พบทีหลัง — เจ้าหน้าที่ต้องยืนยันก่อนสั่งปิดบัญชี ระบบไม่ปิดเอง',
        actions: h('button', { className: 'btn sm', disabled: !can, onClick: function () {
          setLastEval(nowTxt());
          onToast && onToast('สั่งประเมินย้อนหลังซ้ำแล้ว (ต้นแบบ: ไม่มีรายการใหม่เพิ่ม)');
        } }, prcDfIcon('refresh', 13), ' สั่งประเมินย้อนหลังซ้ำ')
      }),
      prcDfSimBar({ st: st, setSt: setSt, can: can, setCan: setCan, roleYes: 'เจ้าหน้าที่ติดตามหนี้ (มีสิทธิ์ยืนยัน)' }),
      null && prcDfNote('warn', 'ส่วนนี้รอระบบเงินฝาก — ข้อมูลโครงการและผลปิดบัญชีจริงยังไม่มา หน้านี้แสดงเท่าที่ทีมวิเคราะห์กำหนดไว้ · ' + PRC_DF_TEAM_TAG),
      !can && prcDfNote('err', 'ท่านไม่มีสิทธิ์ยืนยันรายการปิดบัญชีเงินฝากโครงการ — ดูรายการได้อย่างเดียว'),
      msg && prcDfNote(msg.indexOf('ไม่เกินจำนวนนัด') >= 0 ? 'warn' : 'err', msg),
      prcDfSec({ title: 'ค้นหา', style: { marginTop: 10 }, hint: 'ประเมินย้อนหลังล่าสุด ' + prcDfThDate(lastEval) + ' ' + lastEval.slice(11) + ' น. · เรียงตามเวลาประเมิน ใหม่ไปเก่า' },
        h('div', { className: 'icr-strip' },
          prcDfFld({ label: 'สถานะ', w: 220 }, h('select', { className: 'l2-select', value: f.st, onChange: function (e) { setF(Object.assign({}, f, { st: e.target.value })); } },
            ['ทั้งหมด'].concat(PRC_DF_ST_ORDER.map(function (k) { return PRC_DF_ST[k].t; })).map(function (o) { return h('option', { key: o }, o); }))),
          prcDfFld({ label: 'โครงการ', w: 150 }, h('input', { className: 'l2-input', value: f.proj, placeholder: 'เช่น P-101', onChange: function (e) { setF(Object.assign({}, f, { proj: e.target.value })); } })),
          prcDfFld({ label: 'สมาชิก', w: 200 }, h('input', { className: 'l2-input', value: f.mem, placeholder: 'รหัสหรือชื่อ', onChange: function (e) { setF(Object.assign({}, f, { mem: e.target.value })); } })),
          h(window.PrcDsSearchBtns, { onSearch: function () { setAf(f); }, onReset: function () { var z = { st: 'ทั้งหมด', proj: '', mem: '' }; setF(z); setAf(z); } })),
        h('div', { style: { display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 10 } }, PRC_DF_ST_ORDER.map(function (k) {
          var c = rows.filter(function (r) { return r.st === k; }).length;
          return h('span', { key: k, className: 'muted', style: { fontSize: 12, marginRight: 8 } }, PRC_DF_ST[k].t + ' ', h('b', null, c));
        }))),
      prcDfSec({ title: 'รายการ', style: { marginTop: 12 } },
        box ? box : shown.length === 0 ? h('div', { className: 'muted', style: { padding: 20, textAlign: 'center' } }, 'ไม่มีรายการรอยืนยัน') :
        h('div', { className: 'table-wrap', style: { overflowX: 'auto' } }, h('table', { className: 'tbl', style: { fontSize: 12.5 } },
          h('thead', null, h('tr', null, ['สมาชิก', 'โครงการ', 'ที่มา', 'N (จำนวนนัด)', 'ตัวนับตอนประเมิน', 'สถานะ', 'รายการนัด', 'ปุ่ม'].map(function (t, i) {
            return h('th', { key: i, className: i === 3 || i === 4 ? 'num' : undefined }, t);
          }))),
          h('tbody', null, shown.reduce(function (acc, r) {
            var s = PRC_DF_ST[r.st];
            acc.push(h('tr', { key: r.id },
              h('td', null, h('div', { className: 'mono' }, r.mem), h('div', { className: 'muted', style: { fontSize: 11.5 } }, r.name)),
              h('td', { className: 'mono' }, r.proj),
              h('td', null, r.origin === 'DIRECT' ? 'เกินขณะรู้จำนวนนัด' : 'พบจากการประเมินย้อนหลัง'),
              h('td', { className: 'num mono' }, r.n), h('td', { className: 'num mono' }, r.atEval),
              h('td', null, prcDfPill(s.c, s.t)),
              h('td', null, h('button', { className: 'btn sm', onClick: function () { setOpen(open === r.id ? null : r.id); } }, open === r.id ? 'ซ่อน' : 'ดู')),
              h('td', null, r.st === 'PENDING_CONFIRM' ? h('div', { style: { display: 'flex', gap: 6, flexWrap: 'wrap' } },
                h('button', { className: 'btn primary sm', disabled: !can, onClick: function () { confirmRow(r); } }, 'ยืนยันให้ปิดบัญชี'),
                h('button', { className: 'btn sm', disabled: !can, onClick: function () { setDecl(r); setDReason(''); setDErr(''); } }, 'ไม่ยืนยัน')) :
                h('span', { className: 'muted', style: { fontSize: 11.5 } }, r.st === 'SENT_AWAITING_RESULT' ? 'ห้ามสั่งซ้ำ' : '—'))));
            if (open === r.id) {
              acc.push(h('tr', { key: r.id + '-d' }, h('td', { colSpan: 8, style: { background: 'var(--surface-muted, #FAFAFA)' } },
                h('div', { style: { fontSize: 12.5, lineHeight: 1.8 } },
                  h('div', null, h('b', null, 'รายการนัดที่นับ: '), r.evs.join(' · ')),
                  h('div', null, 'ประเมินเมื่อ ' + prcDfThDate(r.evalAt) + ' ' + r.evalAt.slice(11) + ' น. · ตัวนับตอนนี้ ' + r.now + ' ครั้ง'),
                  r.by && h('div', null, 'ผู้ยืนยัน/ผู้ทำรายการ: ' + r.by + ' · ' + prcDfThDate(r.byAt) + ' ' + r.byAt.slice(11) + ' น.'),
                  r.decline && h('div', null, 'เหตุผลที่ไม่ยืนยัน: ' + r.decline),
                  r.obs && h('div', null, 'เหตุที่ไม่ต้องปิดแล้ว: ' + PRC_DF_OBS[r.obs]),
                  r.sentAt && h('div', null, 'ส่งคำสั่งเมื่อ ' + prcDfThDate(r.sentAt) + ' ' + r.sentAt.slice(11) + ' น.'),
                  r.resAt && h('div', null, 'ผลเมื่อ ' + prcDfThDate(r.resAt) + ' ' + r.resAt.slice(11) + ' น. · ' + r.res),
                  r.st === 'SENT_AWAITING_RESULT' && h('div', { style: { color: 'var(--error, #ff4d4f)' } }, 'ปิดบัญชีเงินฝากโครงการของสมาชิก ' + r.mem + ' ยังไม่สำเร็จ — รอผลจากระบบเงินฝาก ห้ามสั่งซ้ำ'),
                  r.note && h('div', { className: 'muted' }, r.note)))));
            }
            return acc;
          }, []))))),
      decl && prcDfModal({ title: 'ไม่ยืนยันการปิดบัญชี — ' + decl.name, onClose: function () { setDecl(null); } },
        h('div', { style: { fontSize: 13 } }, 'เมื่อไม่ยืนยันแล้ว จะเปิดรายการนี้กลับมาไม่ได้'),
        h('div', { style: { marginTop: 10 } }, prcDfFld({ label: 'เหตุผลที่ไม่ยืนยัน', required: true, grow: true, w: 300 },
          h('textarea', { className: 'l2-input', rows: 3, maxLength: 255, style: { width: '100%' }, value: dReason, onChange: function (e) { setDReason(e.target.value); setDErr(''); } }))),
        dErr && prcDfNote('err', dErr),
        h('div', { style: { display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 14 } },
          h('button', { className: 'btn sm', onClick: function () { setDecl(null); } }, 'ยกเลิก'),
          h('button', { className: 'btn primary sm', onClick: saveDecline }, 'บันทึก'))));
  };

  // ════════════════════════════════════════════════════════════════
  //  SCR-146 บันทึก/เพิกถอนการยกเลิกการปรับโครงสร้างหนี้ + วันที่มีผล (GN-PRC-77 · UC-PRC-24 · VAL-PRC-61(10)/65 · ERR-PRC-39/43 · ROLE-PRC-12)
  //  จุดเข้า: รายชื่อเตือนก่อนจ่ายเฉลี่ยคืน (SCR-104) → หน้านี้มีรายการสัญญาสาธิตแทน
  //  ไม่มีช่องกรอกยอด/ผลรายบุคคล · แก้ค่าผิด = เพิกถอนแล้วบันทึกใหม่ (ไม่แก้ ไม่ลบ)
  //  ไม่ฝังตัวเลขผลเงินหลังคำนวณซ้ำ (SCR กำชับ: ต้องระบุค่าแถว 35 และสถานะข้อมูลยกเลิกก่อน)
  // ════════════════════════════════════════════════════════════════
  // window.__prcRcFrom = สัญญา/สมาชิกของแถวที่กดมาจากหน้ารายงานผลต่าง R1/R2 (ตัวแปรกลาง เพราะสองหน้าอยู่คนละชุดฟังก์ชัน · ใช้แจ้งบนหน้านี้ · ล้างเมื่อออกจากหน้า)
  var PRC_DF_CT0 = [
    { id: 'ส-90101', mem: 'M-900021', name: 'สมาชิกตัวอย่าง ก', restr: '2026-03-15', loanSent: false, round: false, recs: [] },
    { id: 'ส-90102', mem: 'M-900022', name: 'สมาชิกตัวอย่าง ข', restr: '2026-02-10', loanSent: false, round: true,
      recs: [{ no: 1, eff: '2026-10-01', reason: 'ลูกหนี้ชำระครบตามแผนปรับโครงสร้าง (ข้อมูลสาธิต)', ev: 'หนังสือ ลง.90-001 (ข้อมูลสาธิต)', status: 'ACTIVE', by: PRC_DF_ME, at: '2026-11-12 10:10', loanEff: '2026-11-01' }] },
    { id: 'ส-90103', mem: 'M-900023', name: 'สมาชิกตัวอย่าง ค', restr: '2026-04-20', loanSent: true, round: false, recs: [] }
  ];

  window.PrcRestructureCancelPage = function PrcRestructureCancelPage(props) {
    var onToast = props && props.onToast;
    var s1 = useState('loading'), st = s1[0], setSt = s1[1];
    var s2 = useState(true), can = s2[0], setCan = s2[1];
    var s3 = useState(PRC_DF_CT0), cts = s3[0], setCts = s3[1];
    var s4 = useState(function () { return (window.__prcRcFrom && PRC_DF_CT0.some(function (c) { return c.id === window.__prcRcFrom.ct; })) ? window.__prcRcFrom.ct : 'ส-90101'; }), cid = s4[0], setCid = s4[1];
    var sFrom = useState(function () { return window.__prcRcFrom; }), fromRow = sFrom[0], setFromRow = sFrom[1];   // แถวที่กดมาจากหน้ารายงานผลต่าง
    useEffect(function () { return function () { window.__prcRcFrom = null; }; }, []);
    var s5 = useState({ eff: '', reason: '', ev: '' }), fm = s5[0], setFm = s5[1];
    var s6 = useState(''), err = s6[0], setErr = s6[1];
    var s7 = useState(null), voidNo = s7[0], setVoidNo = s7[1];
    var s8 = useState(''), vReason = s8[0], setVReason = s8[1];
    var s9 = useState(''), vErr = s9[0], setVErr = s9[1];
    var s10 = useState(''), after = s10[0], setAfter = s10[1];   // ข้อความหลังบันทึก/เพิกถอน
    var s11 = useState(''), warnE = s11[0], setWarnE = s11[1];
    prcDfUseBoot(setSt);

    var ct = cts.filter(function (c) { return c.id === cid; })[0];
    var hasActive = ct.recs.some(function (r) { return r.status === 'ACTIVE'; });
    // เงื่อนไขบันทึกได้ (C8): เป็นสัญญาปรับโครงสร้าง · สินเชื่อยังไม่ส่งค่ายกเลิก · ยังไม่มีแถว ACTIVE
    var reasonBlock = ct.loanSent ? 'สินเชื่อส่งข้อมูลยกเลิกแล้ว' : hasActive ? 'มีรายการบันทึกอยู่แล้ว' : '';
    function pickContract(id) { setFromRow(null); setCid(id); setFm({ eff: '', reason: '', ev: '' }); setErr(''); setAfter(''); setWarnE(''); setVoidNo(null); }
    function nowTxt() { return '2026-11-19 ' + new Date().toTimeString().slice(0, 5); }
    function putRecs(fn) { setCts(function (l) { return l.map(function (c) { return c.id === cid ? Object.assign({}, c, { recs: fn(c.recs) }) : c; }); }); }

    function save() {
      setWarnE('');
      if (!can) { setErr('ท่านไม่มีสิทธิ์บันทึกการยกเลิกการปรับโครงสร้างหนี้'); return; }                                   // ERR-PRC-43 (ก)
      if (reasonBlock) { setErr('สัญญา ' + ct.id + ' ไม่เข้าเงื่อนไขบันทึก (' + reasonBlock + ')'); return; }                  // (ข)
      var miss = [];
      if (!fm.eff) miss.push('วันที่ยกเลิกมีผล');
      if (!fm.reason.trim()) miss.push('เหตุผล');
      if (!fm.ev.trim()) miss.push('เลขอ้างอิงหลักฐาน');
      if (miss.length) { setErr('กรุณาระบุ ' + miss.join(' / ') + ' — วันที่ต้องไม่ก่อนวันที่ปรับโครงสร้าง (' + prcDfThDate(ct.restr) + ')'); return; } // (ค)
      if (fm.eff < ct.restr) { setErr('กรุณาระบุ วันที่ยกเลิกมีผล — วันที่ต้องไม่ก่อนวันที่ปรับโครงสร้าง (' + prcDfThDate(ct.restr) + ')'); return; }
      putRecs(function (rs) { return rs.concat([{ no: rs.length + 1, eff: fm.eff, reason: fm.reason.trim(), ev: fm.ev.trim(), status: 'ACTIVE', by: PRC_DF_ME, at: nowTxt() }]); });
      setErr(''); setFm({ eff: '', reason: '', ev: '' });
      setAfter('บันทึกการยกเลิกแล้ว — ต้องคำนวณซ้ำ (ดูตัวอย่าง) ก่อนยืนยันผล ยังไม่มีผลเงินจนกว่าจะคำนวณซ้ำ');
      if (ct.round) setWarnE('รอบเฉลี่ยคืนปี 2569 ยืนยันผลแล้ว — รายการที่บันทึกใหม่ยังไม่มีผลกับรอบนั้น หากต้องการให้มีผลต้องยกเลิกรอบแล้วรันใหม่ (ทำได้เฉพาะรอบที่ยังไม่ถูกใช้ต่อ)'); // (จ) เตือน ไม่บล็อก
      onToast && onToast('บันทึกการยกเลิกการปรับโครงสร้างหนี้ของสัญญา ' + ct.id + ' แล้ว');
    }
    function doVoid() {
      if (!can) { setVErr('ท่านไม่มีสิทธิ์บันทึกการยกเลิกการปรับโครงสร้างหนี้'); return; }
      if (!vReason.trim()) { setVErr('กรุณาระบุ เหตุผล — เพิกถอนต้องมีเหตุผล'); return; }                                    // (ค)
      var no = voidNo;
      putRecs(function (rs) { return rs.map(function (r) {
        return r.no === no && r.status === 'ACTIVE' ? Object.assign({}, r, { status: 'VOIDED', vReason: vReason.trim(), vBy: PRC_DF_ME, vAt: nowTxt() }) : r; }); });
      setVoidNo(null); setVReason(''); setVErr('');
      setAfter('เพิกถอนแล้ว — ต้องคำนวณซ้ำ (ดูตัวอย่าง) ก่อนยืนยันผล ยังไม่มีผลเงินจนกว่าจะคำนวณซ้ำ');
      onToast && onToast('เพิกถอนรายการยกเลิกการปรับโครงสร้างหนี้แล้ว — เก็บประวัติไว้');
    }
    var box = prcDfStateBox(st, 'ยังไม่มีรายการที่บันทึกไว้',
      'ท่านไม่มีสิทธิ์บันทึกการยกเลิกการปรับโครงสร้างหนี้ หรือโหลดข้อมูลสัญญาไม่ได้ กรุณาลองใหม่', setSt);

    return h('div', { className: 'prc-ds15' },
      prcDfHead({
        icon: 'receipt', title: 'บันทึก/เพิกถอนการยกเลิกการปรับโครงสร้างหนี้',
        subtitle: 'ใช้เมื่อสินเชื่อยังไม่ส่งวันที่ยกเลิกการปรับโครงสร้างมาให้ — บันทึกวันที่มีผล เหตุผล และหลักฐาน (ไม่มีช่องกรอกยอดเงิน)'
      }),
      prcDfSimBar({ st: st, setSt: setSt, can: can, setCan: setCan, roleYes: 'เจ้าหน้าที่ระบบประมวลผล (มีสิทธิ์บันทึก)' }),
      !can && prcDfNote('err', 'ท่านไม่มีสิทธิ์บันทึกการยกเลิกการปรับโครงสร้างหนี้ — ดูรายการได้อย่างเดียว'),
      (fromRow && !PRC_DF_CT0.some(function (c) { return c.id === fromRow.ct; })) && prcDfNote('warn', 'ท่านกดมาจากแถวสัญญา ' + fromRow.ct + ' (สมาชิก ' + fromRow.id + ') ในหน้ารายงานผลต่าง — สัญญานี้ไม่อยู่ในรายการตัวอย่างของหน้านี้ (ข้อมูลสาธิตคนละชุด ในระบบจริงหน้านี้จะเปิดที่สัญญาของแถวนั้น) กรุณาเลือกสัญญาตัวอย่างด้านล่างเพื่อดูวิธีทำงานของหน้านี้'),
      prcDfSec({ title: 'เลือกสัญญาจากรายชื่อเตือนก่อนจ่ายเฉลี่ยคืน', style: { marginTop: 10 }, hint: 'ผู้บันทึกเป็นเจ้าหน้าที่ที่มีสิทธิ์เท่านั้น · ไม่มีผู้อนุมัติอีกชั้น · ' + PRC_DF_TEAM_TAG },
        h('div', { style: { display: 'flex', gap: 8, flexWrap: 'wrap' } }, cts.map(function (c) {
          return h('button', { key: c.id, className: 'btn sm' + (c.id === cid ? ' primary' : ''), onClick: function () { pickContract(c.id); } }, 'สัญญา ' + c.id + ' · ' + c.name);
        }))),
      box ? prcDfSec({ title: 'บันทึกการยกเลิก', style: { marginTop: 12 } }, box) : h(React.Fragment, null,
        prcDfSec({ title: 'บันทึกการยกเลิกการปรับโครงสร้างหนี้', style: { marginTop: 12 } },
          h('div', { className: 'icr-strip' },
            prcDfFld({ label: 'สัญญา', w: 150 }, h('div', { className: 'icr-ro mono' }, ct.id)),
            prcDfFld({ label: 'สมาชิก', w: 230 }, h('div', { className: 'icr-ro' }, ct.mem + ' · ' + ct.name)),
            prcDfFld({ label: 'วันที่ปรับโครงสร้างที่บันทึกไว้', w: 220 }, h('div', { className: 'icr-ro' }, prcDfThDate(ct.restr)))),
          reasonBlock && prcDfNote('warn', 'สัญญา ' + ct.id + ' ไม่เข้าเงื่อนไขบันทึก (' + reasonBlock + ') — ' + (ct.loanSent ? 'ใช้ค่าที่สินเชื่อส่งมา ไม่ต้องบันทึกซ้ำ' : 'ถ้าต้องแก้ค่า ให้เพิกถอนรายการเดิมก่อนแล้วบันทึกใหม่')),
          h('div', { className: 'icr-strip', style: { marginTop: 12 } },
            prcDfFld({ label: 'วันที่ยกเลิกการปรับโครงสร้างมีผล', required: true, w: 220 },
              h('input', { className: 'l2-input', type: 'date', value: fm.eff, disabled: !can || !!reasonBlock, onChange: function (e) { setFm(Object.assign({}, fm, { eff: e.target.value })); setErr(''); } })),
            prcDfFld({ label: 'เหตุผล', required: true, grow: true, w: 260 },
              h('input', { className: 'l2-input', maxLength: 255, value: fm.reason, disabled: !can || !!reasonBlock, onChange: function (e) { setFm(Object.assign({}, fm, { reason: e.target.value })); setErr(''); } })),
            prcDfFld({ label: 'เลขที่/อ้างอิงหลักฐาน', required: true, w: 220 },
              h('input', { className: 'l2-input', maxLength: 255, value: fm.ev, disabled: !can || !!reasonBlock, onChange: function (e) { setFm(Object.assign({}, fm, { ev: e.target.value })); setErr(''); } }))),
          err && prcDfNote('err', err),
          h('div', { style: { display: 'flex', gap: 8, marginTop: 16, justifyContent: 'flex-end' } },
            h('button', { className: 'btn', onClick: function () { setFm({ eff: '', reason: '', ev: '' }); setErr(''); } }, 'ยกเลิก'),
            h('button', { className: 'btn primary', disabled: !can || !!reasonBlock, onClick: save }, prcDfIcon('check', 14), 'บันทึกการยกเลิก'))),
        after && prcDfNote('warn', after, h('button', { className: 'btn sm', style: { marginLeft: 10 }, onClick: function () {
          onToast && onToast('ต้นแบบ: ไปหน้าคำนวณซ้ำแบบดูตัวอย่าง (ยังไม่เชื่อมหน้า)'); } }, 'ไปคำนวณซ้ำ')),
        warnE && prcDfNote('warn', warnE),
        prcDfSec({ title: 'รายการที่บันทึกไว้ของสัญญา ' + ct.id, style: { marginTop: 12 }, hint: 'แก้ค่าที่ผิด = เพิกถอนรายการเดิมแล้วบันทึกใหม่ · ระบบไม่แก้และไม่ลบรายการ' },
          ct.recs.length === 0 ? h('div', { className: 'muted', style: { padding: 14 } }, 'ยังไม่มีรายการที่บันทึกไว้ — กรอกฟอร์มด้านบนเพื่อบันทึก') :
          h('div', { className: 'table-wrap', style: { overflowX: 'auto' } }, h('table', { className: 'tbl', style: { fontSize: 12.5 } },
            h('thead', null, h('tr', null, ['#', 'วันที่ยกเลิกมีผล', 'เหตุผล', 'หลักฐาน', 'สถานะ', 'ผู้บันทึก · เวลา', ''].map(function (t, i) { return h('th', { key: i }, t); }))),
            h('tbody', null, ct.recs.reduce(function (acc, r) {
              acc.push(h('tr', { key: r.no },
                h('td', null, r.no), h('td', null, prcDfThDate(r.eff)), h('td', null, r.reason), h('td', null, r.ev),
                h('td', null, r.status === 'ACTIVE' ? prcDfPill('ok', 'ใช้งาน') : prcDfPill('bad', 'เพิกถอนแล้ว')),
                h('td', null, r.by + ' · ' + prcDfThDate(r.at) + ' ' + r.at.slice(11)),
                h('td', null, r.status === 'ACTIVE' ? h('button', { className: 'btn sm', disabled: !can, onClick: function () { setVoidNo(r.no); setVReason(''); setVErr(''); } }, 'เพิกถอน') :
                  h('span', { className: 'muted', style: { fontSize: 11.5 } }, 'เพิกถอนโดย ' + r.vBy + ' · ' + r.vReason))));
              if (r.status === 'ACTIVE' && r.loanEff && r.loanEff !== r.eff) {   // VAL-PRC-65 (2ก) · ERR-PRC-43 (ฉ): เตือน ไม่บล็อก ไม่เพิกถอนเอง
                acc.push(h('tr', { key: r.no + '-w' }, h('td', { colSpan: 7 }, prcDfNote('warn',
                  'สัญญา ' + ct.id + ': สินเชื่อแจ้งวันที่ยกเลิกการปรับโครงสร้าง ' + prcDfThDate(r.loanEff) + ' ต่างจากที่บันทึกในระบบประมวลผล ' + prcDfThDate(r.eff) +
                  ' — ระบบใช้ค่าของสินเชื่อ กรุณาตรวจและเพิกถอนรายการที่บันทึกในระบบประมวลผลหากไม่ถูกต้อง'))));
              }
              return acc;
            }, []))))),
        voidNo !== null && prcDfModal({ title: 'เพิกถอนรายการที่ ' + voidNo, onClose: function () { setVoidNo(null); } },
          h('div', { style: { fontSize: 13 } }, 'เพิกถอนแล้วแก้กลับไม่ได้ · รายการเดิมยังเก็บไว้ในประวัติ'),
          h('div', { style: { marginTop: 10 } }, prcDfFld({ label: 'เหตุผลการเพิกถอน', required: true, grow: true, w: 300 },
            h('textarea', { className: 'l2-input', rows: 3, maxLength: 255, style: { width: '100%' }, value: vReason, onChange: function (e) { setVReason(e.target.value); setVErr(''); } }))),
          vErr && prcDfNote('err', vErr),
          h('div', { style: { display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 14 } },
            h('button', { className: 'btn sm', onClick: function () { setVoidNo(null); } }, 'ยกเลิก'),
            h('button', { className: 'btn primary sm', onClick: doVoid }, 'ยืนยันเพิกถอน')))));
  };
})();


// ───── debtor-classify (2026-12-18) ─────
// ════════════════════════════════════════════════════════════════════
//  ประมวลผล › จัดชั้นลูกหนี้ — เมนูใหม่ตาม "แจ้งทีมออกแบบ ปรับเมนูใหม่ ระบบประมวลผล v0.2" ข้อ 4A
//  หน้าสั่งประมวล: วันที่ ณ (สิ้นเดือน / สิ้นปี / สั่งเอง) → ประมวล → สรุปตามชั้น · รายการที่ข้าม · ธงค่าไม่ตรง
//  ไม่มีแท็บเกณฑ์ (อยู่ที่ค่าคงที่ › เกณฑ์จัดชั้นลูกหนี้) และไม่มีรายงานในหน้านี้ (อยู่ที่ระบบรายงาน)
//  ข้อมูลทั้งหมดเป็นตัวอย่างสมมติ (สมาชิกตัวอย่าง รหัส M-9xxxxx)
// ════════════════════════════════════════════════════════════════════
(function () {
  if (typeof React === 'undefined') return;
  var h = function () { return React.createElement.apply(React, arguments); };
  var ico = function (n, s) { return window.Icon ? h(window.Icon, { name: n, size: s || 13 }) : null; };
  var p2 = function (n) { return String(n).padStart(2, '0'); };
  var iso = function (d) { return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); };
  var be = function (s) { return s ? s.slice(8, 10) + '/' + s.slice(5, 7) + '/' + (Number(s.slice(0, 4)) + 543) : '—'; };
  var money = function (n) { return Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };
  var int = function (n) { return Number(n).toLocaleString('en-US'); };
  var nowTxt = function () { var d = new Date(); return be(iso(d)) + ' ' + p2(d.getHours()) + ':' + p2(d.getMinutes()) + ' น.'; };
  function asOf(mode, custom) {
    var t = new Date();
    if (mode === 'MONTH') return iso(new Date(t.getFullYear(), t.getMonth(), 0));      // สิ้นเดือนก่อนหน้า
    if (mode === 'YEAR') return (t.getFullYear() - 1) + '-12-31';                      // สิ้นปีก่อนหน้า
    return custom;
  }
  // เกณฑ์ที่มีผล (ตัวอย่างเดียวกับค่าคงที่ › เกณฑ์จัดชั้นลูกหนี้ ชุดวันที่มีผล 01/01/2569)
  var TIERS = [[1, 'ปกติ', 0, 1], [2, 'กล่าวถึงเป็นพิเศษ', 1, 2], [3, 'ต่ำกว่ามาตรฐาน', 3, 20], [4, 'สงสัย', 6, 50], [5, 'สงสัยจะสูญ', 12, 100]];
  var SAMPLE = [[1248, 412580300.5], [86, 21430150.25], [23, 5120880], [9, 1890420.75], [14, 2655300]];
  var SKIP = [
    ['สส-6701234', 'M-900112', 'นายสมมติ ตัวอย่าง', 'สัญญาอยู่ระหว่างโอนย้ายจากระบบเดิม ยังไม่มีตารางงวด'],
    ['สฉ-6809876', 'M-900245', 'นางสาวทดลอง ใจดี', 'สัญญาปิดระหว่างวัน (ชำระครบหลังวันที่ ณ)'],
    ['สพ-6600451', 'M-900318', 'นายตัวอย่าง มีสุข', 'ไม่พบวันครบกำหนดงวดแรก'],
    ['สส-6904410', 'M-900407', 'นางสมมุติ รักงาน', 'สัญญาอยู่ระหว่างดำเนินคดี — จัดชั้นด้วยมือ']
  ];
  var MISMATCH = [
    ['สส-6503321', 'M-900521', 'นายทดสอบ ระบบดี', 3, 2, '4 เดือน', 'งวดค้างจากใบเรียกเก็บ ≠ งวดค้างในระบบสินเชื่อ'],
    ['สฉ-6807712', 'M-900634', 'นางสาวสมมติ สุขใจ', 2, 1, '1 เดือน', 'มีรายการพักเรียกเก็บที่ยังไม่อนุมัติ'],
    ['สพ-6702290', 'M-900788', 'นายตัวอย่าง เรียนดี', 5, 4, '12 เดือน', 'ชั้นจากรอบก่อนถูกปรับด้วยมือ']
  ];
  var hist = [{ at: '2026-11-02 17:05', by: 'สมหญิง ใจงาม', kind: 'create', action: 'ประมวลจัดชั้น', eff: '2026-10-31', summary: 'สิ้นเดือน · ณ 31/10/2569 · 1,380 สัญญา · ข้าม 4 · ค่าไม่ตรง 3', changes: [{ field: 'วันที่ ณ', before: '—', after: '31/10/2569' }, { field: 'จำนวนสัญญาที่จัดชั้น', before: '—', after: '1,376' }] }];
  var MODES = [['MONTH', 'สิ้นเดือน'], ['YEAR', 'สิ้นปี'], ['CUSTOM', 'สั่งเอง (เลือกวันที่)']];
  var TH = { textAlign: 'left', whiteSpace: 'nowrap' }, NUM = { textAlign: 'right', whiteSpace: 'nowrap' };

  function Fld(label, span, child, req) {
    if (typeof PcMoFld === 'function') return h(PcMoFld, { label: label, span: span, required: req }, child);
    return h('div', { style: { gridColumn: 'span ' + span } }, h('label', { style: { display: 'block', fontSize: 12, marginBottom: 5 } }, label), child);
  }
  function Sec(title, actions, kids, style) {
    if (typeof MoSec === 'function') return h.apply(null, [MoSec, { title: title, actions: actions, style: style }].concat(kids));
    return h.apply(null, ['div', { className: 'search-card icr-sec', style: style }, h('h3', null, title)].concat(kids));
  }
  var GRID = (typeof PC_MO_GRID7 !== 'undefined') ? PC_MO_GRID7 : { display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', gap: 14, alignItems: 'end' };

  window.PrcDebtorClassifyPage = function PrcDebtorClassifyPage(props) {
    var onToast = props && props.onToast, us = React.useState;
    var _m = us('MONTH'), mode = _m[0], setMode = _m[1];
    var _c = us(iso(new Date())), custom = _c[0], setCustom = _c[1];
    var _r = us(null), res = _r[0], setRes = _r[1];
    var _k = us(null), ask = _k[0], setAsk = _k[1];
    var _t = us('skip'), tab = _t[0], setTab = _t[1];
    var _hh = us(false), showHist = _hh[0], setShowHist = _hh[1];
    var _hs = us(hist), runs = _hs[0], setRuns = _hs[1];
    var date = asOf(mode, custom);
    var today = iso(new Date());
    var err = !date ? 'กรุณาเลือกวันที่ ณ' : date > today ? 'วันที่ ณ ต้องไม่เกินวันนี้' : '';

    function doRun() {
      var rows = TIERS.map(function (t, i) { return { no: t[0], name: t[1], min: t[2], rate: t[3], n: SAMPLE[i][0], bal: SAMPLE[i][1], res: SAMPLE[i][1] * t[3] / 100 }; });
      var n = rows.reduce(function (a, r) { return a + r.n; }, 0);
      var r = { date: date, mode: mode, at: nowTxt(), rows: rows, n: n, skip: SKIP, mis: MISMATCH };
      setRes(r); setAsk(null); setTab('skip');
      var mlab = MODES.filter(function (x) { return x[0] === mode; })[0][1];
      setRuns(runs.concat([{ at: new Date().toISOString().slice(0, 16).replace('T', ' '), by: (window.LOGIN_USER && window.LOGIN_USER.name) || 'ผู้ใช้งานระบบ', kind: 'create', action: 'ประมวลจัดชั้น', eff: date,
        summary: mlab + ' · ณ ' + be(date) + ' · ' + int(n + SKIP.length) + ' สัญญา · ข้าม ' + SKIP.length + ' · ค่าไม่ตรง ' + MISMATCH.length,
        changes: [{ field: 'วันที่ ณ', before: '—', after: be(date) }, { field: 'จำนวนสัญญาที่จัดชั้น', before: '—', after: int(n) }] }]));
      onToast && onToast('ประมวลจัดชั้นลูกหนี้ ณ วันที่ ' + be(date) + ' เรียบร้อยแล้ว');
    }
    function run() {
      if (err) { onToast && onToast(err); return; }
      setAsk(runs.some(function (x) { return x.eff === date; }) ? 'again' : 'confirm');
    }

    var head = typeof MoHead === 'function'
      ? h(MoHead, { icon: 'report', title: 'จัดชั้นลูกหนี้', subtitle: 'ประมวลผลและจัดเก็บ · ประมวลผล — จัดสัญญาเงินกู้ลงชั้นตามเกณฑ์จัดชั้นลูกหนี้ที่มีผล ณ วันที่เลือก',
          actions: h(React.Fragment, null,
            h('button', { className: 'btn sm', onClick: function () { setShowHist(true); } }, ico('history'), ' ประวัติ'),
            h('button', { className: 'btn primary sm', onClick: run, disabled: !!err }, ico('check'), ' ประมวล')) })
      : h('h1', null, 'จัดชั้นลูกหนี้');

    var form = Sec('ข้อมูลการจัดชั้น', null, [
      h('div', { key: 'g', style: GRID },
        Fld('รอบการจัดชั้น', 2, h('select', { className: 'cfg-input', value: mode, onChange: function (e) { setMode(e.target.value); } }, MODES.map(function (m) { return h('option', { key: m[0], value: m[0] }, m[1]); })), true),
        Fld('วันที่ ณ', 2, mode === 'CUSTOM'
          ? h('input', { className: 'cfg-input', type: 'date', value: custom, max: today, onChange: function (e) { setCustom(e.target.value); } })
          : h('input', { className: 'cfg-input', value: be(date), disabled: true, title: mode === 'MONTH' ? 'วันสิ้นเดือนก่อนหน้า' : 'วันสิ้นปีก่อนหน้า' }), true),
        Fld('เกณฑ์ที่ใช้', 3, h('input', { className: 'cfg-input', value: 'ชุดวันที่มีผล 01/01/2569 · นับค้างเป็นเดือน · 5 ชั้น', disabled: true }))),
      err ? h('div', { key: 'e', className: 'sr-error', style: { marginTop: 10 } }, ico('info'), ' ', err) : null
    ]);

    var out = null;
    if (!res) {
      out = Sec('ผลการจัดชั้น', null, [h('div', { key: 'x', style: { padding: '28px 0', textAlign: 'center', color: 'rgba(0,0,0,.45)', fontSize: 13 } }, 'ยังไม่ได้ประมวล — เลือกรอบและวันที่ ณ แล้วกด “ประมวล”')], { marginTop: 12 });
    } else {
      var sumBal = res.rows.reduce(function (a, r) { return a + r.bal; }, 0), sumRes = res.rows.reduce(function (a, r) { return a + r.res; }, 0);
      var stats = window.PrcDsStats ? h(window.PrcDsStats, { style: { marginTop: 12 }, items: [
        { label: 'สัญญาทั้งหมด', unit: 'สัญญา', value: int(res.n + res.skip.length) },
        { label: 'จัดชั้นแล้ว', unit: 'สัญญา', value: int(res.n), tone: 'ok' },
        { label: 'รายการที่ข้าม', unit: 'สัญญา', value: int(res.skip.length), tone: res.skip.length ? 'warn' : '' },
        { label: 'ค่าไม่ตรง', unit: 'สัญญา', value: int(res.mis.length), tone: res.mis.length ? 'bad' : '' }] }) : null;
      var summary = Sec('สรุปตามชั้น · ณ วันที่ ' + be(res.date), h('span', { style: { fontSize: 12, color: 'rgba(0,0,0,.45)' } }, 'ประมวลเมื่อ ' + res.at), [
        h('div', { key: 't', style: { overflowX: 'auto' } }, h('table', { className: 'tbl', style: { width: '100%', minWidth: 760 } },
          h('thead', null, h('tr', null, h('th', { style: NUM }, 'ชั้น'), h('th', { style: TH }, 'ชื่อชั้น'), h('th', { style: NUM }, 'ค้างตั้งแต่ (เดือน)'), h('th', { style: NUM }, 'จำนวนสัญญา'), h('th', { style: NUM }, 'ยอดหนี้คงเหลือ (บาท)'), h('th', { style: NUM }, 'อัตราสำรอง (%)'), h('th', { style: NUM }, 'ค่าเผื่อหนี้สงสัยจะสูญ (บาท)'))),
          h('tbody', null, res.rows.map(function (r) { return h('tr', { key: r.no }, h('td', { style: NUM }, r.no), h('td', null, r.name), h('td', { style: NUM }, r.min), h('td', { style: NUM }, int(r.n)), h('td', { style: NUM }, money(r.bal)), h('td', { style: NUM }, money(r.rate)), h('td', { style: NUM }, money(r.res))); })),
          h('tfoot', null, h('tr', { style: { background: '#fafafa', fontWeight: 600 } }, h('td', { colSpan: 3 }, 'รวม'), h('td', { style: NUM }, int(res.n)), h('td', { style: NUM }, money(sumBal)), h('td', null), h('td', { style: NUM }, money(sumRes)))))) ], { marginTop: 12 });
      var tabs = window.PrcDsTabs ? h(window.PrcDsTabs, { tabs: [['skip', 'รายการที่ข้าม', res.skip.length], ['mis', 'ค่าไม่ตรง', res.mis.length]], value: tab, onChange: setTab }) : null;
      var list = tab === 'skip'
        ? h('table', { className: 'tbl', style: { width: '100%', minWidth: 760 } },
            h('thead', null, h('tr', null, h('th', { style: TH }, 'เลขที่สัญญา'), h('th', { style: TH }, 'เลขสมาชิก'), h('th', { style: TH }, 'ชื่อ-นามสกุล'), h('th', { style: TH }, 'เหตุผลที่ข้าม'))),
            h('tbody', null, res.skip.map(function (r) { return h('tr', { key: r[0] }, h('td', null, r[0]), h('td', null, r[1]), h('td', null, r[2]), h('td', null, r[3])); })))
        : h('table', { className: 'tbl', style: { width: '100%', minWidth: 860 } },
            h('thead', null, h('tr', null, h('th', { style: TH }, 'เลขที่สัญญา'), h('th', { style: TH }, 'เลขสมาชิก'), h('th', { style: TH }, 'ชื่อ-นามสกุล'), h('th', { style: NUM }, 'ชั้นที่คำนวณ'), h('th', { style: NUM }, 'ชั้นในระบบสินเชื่อ'), h('th', { style: NUM }, 'ค้างชำระ'), h('th', { style: TH }, 'ธง / สาเหตุที่ไม่ตรง'))),
            h('tbody', null, res.mis.map(function (r) { return h('tr', { key: r[0] }, h('td', null, r[0]), h('td', null, r[1]), h('td', null, r[2]), h('td', { style: NUM }, r[3]), h('td', { style: NUM }, r[4]), h('td', { style: NUM }, r[5]), h('td', null, h('span', { className: 'pill bad' }, 'ค่าไม่ตรง'), ' ', r[6])); })));
      var detail = Sec('รายการที่ต้องตรวจ', null, [tabs, h('div', { key: 'l', style: { overflowX: 'auto', marginTop: 12 } }, list),
        h('div', { key: 'n', className: 'muted', style: { fontSize: 12, marginTop: 8 } }, tab === 'skip' ? 'รายการที่ข้ามไม่ถูกจัดชั้นในรอบนี้ — แก้ข้อมูลแล้วประมวลซ้ำได้' : 'ระบบจัดชั้นตามค่าที่คำนวณ และติดธงให้ตรวจ — ไม่แก้ข้อมูลในระบบสินเชื่อให้เอง')], { marginTop: 12 });
      out = h(React.Fragment, null, stats, summary, detail);
    }

    var Modal = window.PrcDsModal;
    var dlg = ask && Modal ? h(Modal, { title: ask === 'again' ? 'ประมวลซ้ำวันที่ ณ เดิม' : 'ยืนยันการประมวลจัดชั้นลูกหนี้', tone: ask === 'again' ? 'warn' : 'brand', icon: ask === 'again' ? 'info' : 'check',
      onCancel: function () { setAsk(null); }, onConfirm: doRun, confirmLabel: ask === 'again' ? 'ประมวลซ้ำ' : 'ประมวล' },
      ask === 'again' ? 'มีผลจัดชั้น ณ วันที่ ' + be(date) + ' อยู่แล้ว — ประมวลซ้ำจะแทนที่ผลเดิม (ผลเดิมยังดูได้ในประวัติ)' : 'จัดชั้นสัญญาเงินกู้ทั้งหมด ณ วันที่ ' + be(date) + ' ตามเกณฑ์ชุดที่มีผล') : null;
    var hm = showHist && window.PcHistoryModal ? ReactDOM.createPortal(h(window.PcHistoryModal, { title: 'จัดชั้นลูกหนี้', sub: 'ประวัติการประมวลจัดชั้น', rows: runs, onClose: function () { setShowHist(false); } }), document.body) : null;
    return h('div', { 'data-screen-label': 'จัดชั้นลูกหนี้', className: 'prc-ds15' }, head, form, out, dlg, hm);
  };
})();
