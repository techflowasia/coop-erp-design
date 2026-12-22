// ════════════════════════════════════════════════════════════════════
//  ระบบรวม: ยกมาจาก 420-mod.js ส่วนที่ 2 ของระบบประมวลผล
//  (PcEditActions / PcHistoryModal / pcAskDiscard / pcShowSaved)
//  ส่วน ToggleConfirmModal ของต้นทางไม่นำมา — ระบบรวมใช้ src/415 อยู่แล้ว
//  พฤติกรรมทั้งหน้า (ปุ่ม "ยกเลิก" ถามยืนยันก่อน, แจ้งบันทึกสำเร็จ) จำกัดเฉพาะ
//  หน้า #process/* และ #loan/ban เพื่อไม่ให้กระทบระบบอื่น
// ════════════════════════════════════════════════════════════════════
// ═════════════════════════════════════════════════════════════════
//  Design System — ปุ่มแก้ไขข้อมูลมาตรฐาน + ยกเลิก/บันทึก ทั้งระบบ
//  • window.PcEditActions — ป้ายบันทึกล่าสุด · ประวัติ · แก้ไขข้อมูล ↔ ยกเลิก · บันทึกข้อมูล
//  • ปุ่ม "ยกเลิก" ทุกปุ่ม (ยกเว้นหน้าต่างยืนยัน) → ถาม "ทิ้งการแก้ไข?" ก่อน
//    (2026-12-08 ตาม DS: ใช้คำว่า "ยกเลิก" ไม่ใช้ "ละทิ้ง" — ทั้งปุ่มบนหน้าและปุ่มในหน้าต่างทิ้งการแก้ไข)
//  • ปุ่ม "บันทึก…" ที่สำเร็จ → หน้าต่าง "บันทึกข้อมูลเรียบร้อยแล้ว"
// ═════════════════════════════════════════════════════════════════
(function () {
  if (window.__pcGuard) return;
  window.__pcGuard = true;
  const pcInScope = () => { const hh = String(window.location.hash || ''); return hh.indexOf('#process/') === 0 || hh === '#loan/ban'; };
  const h = React.createElement;
  const css = [
    '.pc-locked :is(input,select,textarea,button,[role=switch]):not([data-pc-keep]):not([data-pc-keep] *):not([data-pc-own]):not([data-pc-own] *):not([role=tab]):not(.sh-pg):not(.sh-per):not(.act-view):not(.lrq-eyebtn){pointer-events:none}',
    '.pc-locked :is(input,select,textarea):not([data-pc-keep]):not([data-pc-keep] *){background-color:var(--surface-muted,#f7f8f7)!important;color:rgba(0,0,0,.72)}',
    '.pc-locked button:not([data-pc-keep]):not([data-pc-keep] *):not([data-pc-own]):not([data-pc-own] *):not([role=tab]):not(.sh-pg):not(.act-view):not(.lrq-eyebtn){opacity:.55}',
    '.pc-edit-actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap}',
    '.pc-edit-actions .btn{min-height:34px}',
    '.icr-form-actions .btn,.page-actions .lb-top-actions .btn,.page-actions .ls-head-actions .btn{min-height:34px}'
  ].join('\n');
  const st = document.createElement('style');
  st.textContent = css;
  document.head.appendChild(st);

  let root = null;
  const mount = el => {
    if (!root) {
      const d = document.createElement('div');
      d.id = 'pc-guard-root';
      document.body.appendChild(d);
      root = ReactDOM.createRoot(d);
    }
    root.render(el);
  };
  const close = () => root && root.render(null);
  const pad = n => String(n).padStart(2, '0');
  const nowTs = () => {
    const t = new Date();
    return t.getFullYear() + '-' + pad(t.getMonth() + 1) + '-' + pad(t.getDate()) + ' ' + pad(t.getHours()) + ':' + pad(t.getMinutes());
  };
  const label = ts => window.savedBadgeLabel && window.savedBadgeLabel(ts) || 'บันทึกล่าสุด: ' + ts;
  const thTs = ts => (label(ts) || '').replace('บันทึกล่าสุด: ', '');

  // ยืนยันละทิ้ง (รูปแบบเดียวกับข้อกำหนดประเภทหุ้น)
  window.pcAskDiscard = onDiscard => {
    // DS popup แบบ A (ไอคอนกลาง · 2 ปุ่มกว้างเท่ากัน) ขนาด S 420 — 2026-12-22
    if (window.PcPopAlert) {
      mount(h(window.PcPopAlert, { inline: true, layout: 'center', tone: 'warn', glyph: 'alert', title: 'ทิ้งการแก้ไข?', detail: 'หากออกจากหน้านี้ การเปลี่ยนแปลงล่าสุดจะไม่ถูกบันทึก', z: 1100, onClose: close,
        buttons: [{ label: 'แก้ไขต่อ', onClick: close, focus: true }, { label: 'ยกเลิก', primary: true, onClick: () => { close(); onDiscard && onDiscard(); } }] }));
      return;
    }
    const M = window.ShDiscardModal;
    if (!M) {
      onDiscard && onDiscard();
      return;
    }
    mount(h(M, {
      onKeep: close,
      onDiscard: () => {
        close();
        onDiscard && onDiscard();
      }
    }));
  };
  // แจ้งบันทึกสำเร็จ
  window.pcShowSaved = detail => {
    if (window.PcStatusDone) {
      mount(h(window.PcStatusDone, { inline: true, title: 'บันทึกข้อมูลเรียบร้อยแล้ว', detail: detail || 'ระบบบันทึกข้อมูลเรียบร้อยแล้ว', onClose: close }));
      return;
    }
    const S = window.StatusModal;
    if (!S) return;
    mount(h(S, {
      variant: 'success',
      title: 'บันทึกข้อมูลเรียบร้อยแล้ว',
      detail: detail || 'ระบบบันทึกข้อมูลเรียบร้อยแล้ว',
      onClose: close
    }));
  };

  // ─── ประวัติการบันทึก (ต่อรายการ) ───
  const HIST = {};
  function PcHistoryModal({
    title,
    heading,
    sub,
    rows,
    onClose,
    noEff
  }) {
    const G = '#237450';
    const items = rows.slice().reverse();
    const ico = d => h("svg", {
      width: 15,
      height: 15,
      viewBox: "0 0 16 16",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: 1.5,
      strokeLinecap: "round",
      strokeLinejoin: "round"
    }, h("path", {
      d: d
    }));
    const tsTxt = ts => {
      const l = thTs(ts);
      return l.replace(/ (\d{2}:\d{2})/, ' · $1');
    };
    const dOnly = ts => thTs(String(ts).slice(0, 10));
    return h("div", {
      style: {
        position: 'fixed',
        inset: 0,
        background: 'rgba(0,0,0,.45)',
        zIndex: 945,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16
      },
      onClick: onClose
    }, h("div", {
      role: "dialog",
      "aria-modal": "true",
      "aria-label": heading || "ประวัติการเพิ่ม/แก้ไข" + (title || ''),
      onClick: e => e.stopPropagation(),
      style: {
        width: 560, // DS ขนาด M
        maxWidth: '100%',
        maxHeight: '85vh',
        display: 'flex',
        flexDirection: 'column',
        background: '#fff',
        borderRadius: 12,
        boxShadow: '0 6px 24px rgba(0,0,0,.18)',
        overflow: 'hidden'
      }
    }, h("div", {
      style: {
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        padding: '16px 24px',
        borderBottom: '1px solid #f0f0f0'
      }
    }, h("span", {
      style: {
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: 40,
        height: 40,
        borderRadius: 9999,
        background: '#eafef2',
        color: G,
        flexShrink: 0
      }
    }, h(Icon, {
      name: "history",
      size: 18
    })), h("div", {
      style: {
        minWidth: 0,
        flex: 1
      }
    }, h("div", {
      style: {
        fontSize: 16,
        fontWeight: 700,
        color: 'rgba(0,0,0,.88)'
      }
    }, heading || "ประวัติการเพิ่ม/แก้ไข" + (title || '')), h("div", {
      style: {
        fontSize: 12,
        color: 'rgba(0,0,0,.5)',
        marginTop: 2
      }
    }, sub ? sub + ' — ' : '', "บันทึกทุกการเปลี่ยนแปลงเพื่อการตรวจสอบ")), h("button", {
      type: "button",
      "aria-label": "ปิด",
      onClick: onClose,
      style: {
        border: 'none',
        background: 'transparent',
        cursor: 'pointer',
        color: 'rgba(0,0,0,.45)',
        width: 28,
        height: 28,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center'
      }
    }, h(Icon, {
      name: "close",
      size: 16
    }))), h("div", {
      style: {
        overflow: 'auto',
        padding: '4px 24px'
      }
    }, items.length === 0 && h("div", {
      style: {
        padding: '28px 0',
        textAlign: 'center',
        fontSize: 13,
        color: 'rgba(0,0,0,.45)'
      }
    }, "ยังไม่มีประวัติการแก้ไข"), items.map((r, i) => {
      const create = r.kind === 'create';
      return h("div", {
        key: i,
        style: {
          display: 'flex',
          gap: 14,
          padding: '16px 0',
          borderBottom: i < items.length - 1 ? '1px solid #f0f0f0' : 'none',
          position: 'relative'
        }
      }, h("div", {
        style: {
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          flexShrink: 0
        }
      }, h("span", {
        style: {
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: 30,
          height: 30,
          borderRadius: 9999,
          background: '#eafef2',
          color: G
        }
      }, ico(create ? 'M8 3v10M3 8h10' : 'm3 13 1-3 7-7 2 2-7 7-3 1Z')), i < items.length - 1 && h("span", {
        style: {
          flex: 1,
          width: 1,
          background: '#e5e5e5',
          marginTop: 4
        }
      })), h("div", {
        style: {
          flex: 1,
          minWidth: 0
        }
      }, h("div", {
        style: {
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          flexWrap: 'wrap'
        }
      }, h("b", {
        style: {
          fontSize: 14,
          color: 'rgba(0,0,0,.88)'
        }
      }, r.action), noEff ? null : h("span", {
        style: {
          display: 'inline-flex',
          alignItems: 'center',
          gap: 5,
          height: 20,
          padding: '0 7px',
          border: '1px solid #d9d9d9',
          borderRadius: 4,
          fontSize: 11.5,
          color: 'rgba(0,0,0,.65)',
          background: '#fafafa'
        }
      }, h("span", {
        style: {
          width: 5,
          height: 5,
          borderRadius: 9,
          background: 'rgba(0,0,0,.55)'
        }
      }), "มีผล ", dOnly(r.eff || r.at)), h("span", {
        style: {
          flex: 1
        }
      }), h("span", {
        style: {
          fontSize: 12,
          color: 'rgba(0,0,0,.5)',
          whiteSpace: 'nowrap'
        }
      }, tsTxt(r.at))), r.summary && h("div", {
        style: {
          fontSize: 13,
          color: 'rgba(0,0,0,.8)',
          marginTop: 4
        }
      }, r.summary), h("div", {
        style: {
          fontSize: 12,
          color: 'rgba(0,0,0,.5)',
          marginTop: 2
        }
      }, "โดย ", r.by), (r.changes || []).length > 0 && h("div", {
        style: {
          display: 'grid',
          gridTemplateColumns: 'minmax(110px,auto) 1fr',
          gap: '4px 16px',
          marginTop: 8,
          fontSize: 12.5
        }
      }, r.changes.map((c, k) => h(React.Fragment, {
        key: k
      }, h("span", {
        style: {
          color: 'rgba(0,0,0,.55)'
        }
      }, c.field), h("span", {
        style: {
          display: 'inline-flex',
          alignItems: 'center',
          gap: 8
        }
      }, h("span", {
        style: {
          color: 'rgba(0,0,0,.4)',
          textDecoration: c.before && c.before !== '—' ? 'line-through' : 'none'
        }
      }, c.before || '—'), h("span", {
        style: {
          color: 'rgba(0,0,0,.45)'
        }
      }, "›"), h("b", {
        className: "mono"
      }, c.after || '—')))))));
    })), h("div", {
      style: {
        display: 'flex',
        justifyContent: 'flex-end',
        padding: '12px 24px',
        background: '#fafafa',
        borderTop: '1px solid #f0f0f0'
      }
    }, h("button", {
      type: "button",
      className: "btn",
      onClick: onClose
    }, "ปิด"))));
  }

  // ─── ปุ่มหัวหน้าจอมาตรฐาน ───
  function PcEditActions({
    recordKey,
    editing,
    setEditing,
    onSave,
    onDiscard,
    title,
    savedDetail
  }) {
    const [hist, setHist] = React.useState(false);
    const [, force] = React.useState(0);
    const has = !!recordKey;
    React.useEffect(() => {
      setEditing(false);
    }, [recordKey]);
    const who = window.LOGIN_USER && window.LOGIN_USER.name || 'มนตรี ศรีสุข';
    const sub = has ? String(recordKey).replace(/^[a-z]+\./, '') : '';
    const rows = has ? HIST[recordKey] = HIST[recordKey] || [{
      at: nowTs().slice(0, 10) + ' 09:30',
      by: who,
      kind: 'create',
      action: 'สร้างรายการ',
      summary: 'สร้างรายการ' + (title ? ' \u201C' + title + '\u201D' : '') + ' \u00B7 ' + sub
    }] : [];
    const last = rows[rows.length - 1];
    const save = () => {
      if (onSave && onSave() === false) return;
      rows.push({
        at: nowTs(),
        by: who,
        kind: 'edit',
        action: 'แก้ไขข้อมูล',
        summary: 'บันทึก' + (title ? ' \u201C' + title + '\u201D' : '') + ' \u00B7 ' + sub
      });
      setEditing(false);
      force(x => x + 1);
      window.pcShowSaved(savedDetail);
    };
    const discard = () => window.pcAskDiscard(() => {
      onDiscard && onDiscard();
      setEditing(false);
    });
    return h("div", {
      className: "pc-edit-actions",
      "data-pc-own": "1"
    }, has && last && !editing && h("span", {
      className: "saved-badge"
    }, label(last.at)), editing ? h(React.Fragment, null, h("button", {
      type: "button",
      className: "btn sm",
      onClick: discard
    }, "ยกเลิก"), h("button", {
      type: "button",
      className: "btn primary sm",
      onClick: save
    }, h(Icon, {
      name: "check",
      size: 13
    }), " บันทึกข้อมูล")) : h(React.Fragment, null, h("button", {
      type: "button",
      className: "btn sm",
      disabled: !has,
      onClick: () => setHist(true)
    }, h(Icon, {
      name: "history",
      size: 13
    }), " ประวัติ"), h("button", {
      type: "button",
      className: "btn primary sm",
      disabled: !has,
      onClick: () => setEditing(true)
    }, h(Icon, {
      name: "edit",
      size: 13
    }), " แก้ไขข้อมูล")), hist && ReactDOM.createPortal(h(PcHistoryModal, {
      title: title,
      sub: sub,
      rows: rows,
      onClose: () => setHist(false)
    }), document.body));
  }
  window.PcEditActions = PcEditActions;
  window.PcHistoryModal = PcHistoryModal;

  // ─── ทั้งระบบ: "ยกเลิก" + ยืนยัน · ป้าย "ละทิ้ง" เดิม → "ยกเลิก" · "บันทึก…" สำเร็จ → แจ้งผล ───
  const DLG = '[role=dialog],[role=alertdialog],.modal-card,.da-modal,.sh-dc-card';
  const isConfirmDlg = b => {
    const d = b.closest(DLG);
    if (!d) return false;
    return Array.prototype.some.call(d.querySelectorAll('button'), x => /ยืนยัน|อนุมัติ|ปิดใช้งาน|เปิดใช้งาน|^\s*ลบ|แก้ไขต่อ/.test(x.textContent));
  };
  const scan = () => {
    if (!pcInScope()) return;
    // ป้าย "ละทิ้ง" ที่มาจากไฟล์กลาง (เช่น หน้าต่างทิ้งการแก้ไข 198) → "ยกเลิก" ตาม DS
    document.querySelectorAll('button').forEach(b => {
      if (b.textContent.trim() !== 'ละทิ้ง') return;
      b.childNodes.forEach(n => {
        if (n.nodeType === 3 && n.nodeValue.indexOf('ละทิ้ง') >= 0) n.nodeValue = n.nodeValue.replace('ละทิ้ง', 'ยกเลิก');
      });
      if (!b.closest(DLG) && !b.closest('[data-pc-own]')) b.setAttribute('data-pc-seen', '1');
    });
    document.querySelectorAll('button:not([data-pc-seen])').forEach(b => {
      if (b.textContent.trim() !== 'ยกเลิก') return;
      if (b.closest('[data-pc-own]') || b.closest('#pc-guard-root')) return;
      if (isConfirmDlg(b)) return;
      b.setAttribute('data-pc-seen', '1');
      b.setAttribute('data-pc-discard', '1');
    });
  };
  let t = null;
  new MutationObserver(() => {
    if (t) return;
    t = requestAnimationFrame(() => {
      t = null;
      scan();
    });
  }).observe(document.body, {
    childList: true,
    subtree: true
  });
  const ERR = '.sr-error,.dep-error,.cfg-error,.da-error,[role=alert]';
  const dialogs = () => Array.prototype.filter.call(document.querySelectorAll(DLG + ',.sh-dc-overlay'), x => x.isConnected);
  const visErr = () => Array.prototype.filter.call(document.querySelectorAll(ERR), x => x.offsetParent !== null);
  const watchSave = btn => {
    const e0 = new Set(visErr());
    const d0 = new Set(dialogs());
    const inDlg = btn.closest(DLG);
    setTimeout(() => {
      const e1 = visErr();
      if (e1.length) return;
      if (document.querySelector('#pc-guard-root *')) return;
      if (dialogs().some(d => !d0.has(d))) return;
      if (inDlg && inDlg.isConnected) return;
      window.pcShowSaved();
    }, 380);
  };
  let bypass = false;
  document.addEventListener('click', e => {
    const tg = e.target && e.target.closest ? e.target : null;
    if (!tg) return;
    if (!pcInScope()) return;
    const b = tg.closest('button[data-pc-discard]');
    if (b && !bypass && !b.disabled && b.textContent.trim() === 'ยกเลิก') {
      e.preventDefault();
      e.stopPropagation();
      window.pcAskDiscard(() => {
        bypass = true;
        try {
          b.click();
        } finally {
          bypass = false;
        }
      });
      return;
    }
    const s = tg.closest('button');
    if (s && !s.disabled && !s.closest('[data-pc-own]') && !s.closest('#pc-guard-root') && /^บันทึก/.test(s.textContent.trim())) watchSave(s);
  }, true);
})();

// ═════════════════════════════════════════════════════════════════
//  DS popup ระบบประมวลผล (2026-12-22) — ขนาด S 420 · M 560 · L 760 · ปุ่มสูง 32 · ตัวอักษร 13 · ระยะปุ่ม 8 · ขอบซ้าย-ขวา 24
//  • PcPopAlert   popup ไม่มีฟอร์ม (S): layout 'center' = ไอคอนกลาง (A) · 'left' = หัวชิดซ้าย (B)
//                 2 ปุ่มกว้างเท่ากัน · 1 ปุ่ม: A อยู่กลาง กว้าง 160 · B เต็มความกว้าง · list = รายการแบบจุด (เลื่อนได้ สูงไม่เกิน 200)
//  • PcToggleConfirm  แทน ToggleConfirmModal ในหน้าระบบประมวลผล (API เดิม + list/after) · ✓ เฉพาะปุ่ม "ยืนยัน"
//  • PcStatusDone     แทน StatusModal (แจ้งบันทึกสำเร็จ แบบ A · ปุ่มเดียว "เสร็จสิ้น")
// ═════════════════════════════════════════════════════════════════
(function () {
  if (typeof React === 'undefined') return;
  var h = React.createElement, G = '#237450', LINE = '#f0f0f0';
  window.PC_POP = { S: 420, M: 560, L: 760 };
  function btn(primary, extra) {
    return Object.assign({ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6, height: 32, padding: '0 16px', border: '1px solid ' + (primary ? G : '#d9d9d9'), background: primary ? G : '#fff', color: primary ? '#fff' : 'rgba(0,0,0,.88)', borderRadius: 4, fontFamily: 'inherit', fontSize: 13, cursor: 'pointer', boxSizing: 'border-box', whiteSpace: 'nowrap' }, extra || {});
  }
  window.pcPopBtn = btn;
  var chk = function () { return h('svg', { width: 14, height: 14, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 3, strokeLinecap: 'round', strokeLinejoin: 'round' }, h('path', { d: 'm4 12.5 5.5 5.5L20 7' })); };
  var TONE = { ok: ['#eafef2', G], warn: ['#fffbe6', '#d48806'], danger: ['#fff1f0', '#cf1322'], info: ['#e6f4ff', '#1677ff'] };
  var glyph = function (k) {
    if (k === 'check') return h('path', { d: 'm4 12.5 5.5 5.5L20 7' });
    return [h('circle', { key: 'c', cx: 12, cy: 12, r: 9, strokeWidth: 1.8 }), h('path', { key: 'a', d: 'M12 7v6' }), h('path', { key: 'b', d: 'M12 16.5v.5' })];
  };
  function PcPopAlert(p) {
    var ref = React.useRef(p.onClose); ref.current = p.onClose;
    React.useEffect(function () {
      var k = function (e) { if (e.key === 'Escape' && ref.current) { e.stopPropagation(); ref.current(); } };
      document.addEventListener('keydown', k, true); return function () { document.removeEventListener('keydown', k, true); };
    }, []);
    var t = TONE[p.tone || 'ok'], center = p.layout === 'center', bs = p.buttons || [], single = bs.length === 1;
    var X = h('button', { key: 'x', type: 'button', 'aria-label': 'ปิด', title: 'ปิด', onClick: p.onClose, style: { position: center ? 'absolute' : 'static', top: 12, right: 12, width: 28, height: 28, border: 'none', background: 'transparent', borderRadius: 4, color: 'rgba(0,0,0,.45)', cursor: 'pointer', fontSize: 18, lineHeight: 1, flexShrink: 0 } }, '×');
    var ico = function (sz) { return h('span', { style: { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: sz, height: sz, borderRadius: 9999, background: t[0], color: t[1], flexShrink: 0 } }, h('svg', { width: Math.round(sz / 2), height: Math.round(sz / 2), viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2.4, strokeLinecap: 'round', strokeLinejoin: 'round' }, glyph(p.glyph))); };
    var row = h('div', { key: 'f', style: { display: 'flex', gap: 8, justifyContent: 'center', padding: center ? '20px 24px 24px' : '0 24px 24px' } },
      bs.map(function (b, i) { return h('button', { key: i, type: 'button', autoFocus: !!b.focus, style: btn(b.primary, single ? (center ? { width: 160 } : { flex: 1 }) : { flex: 1 }), onClick: b.onClick }, b.check ? chk() : null, b.label); }));
    var list = p.list && p.list.length ? h('ul', { style: { margin: '8px 0', padding: '0 0 0 18px', maxHeight: 200, overflowY: 'auto', lineHeight: 1.8, textAlign: 'left' } }, p.list.map(function (x, i) { return h('li', { key: i }, x); })) : null;
    var card = center
      ? [X, h('div', { key: 'b', style: { padding: '32px 24px 0', textAlign: 'center' } }, ico(56),
          h('h2', { style: { margin: '16px 0 0', fontSize: 18, fontWeight: 700, color: 'rgba(0,0,0,.88)', lineHeight: 1.4 } }, p.title),
          p.detail ? h('div', { style: { marginTop: 6, fontSize: 13, color: 'rgba(0,0,0,.6)', lineHeight: 1.6 } }, p.detail) : null, list), row]
      : [h('div', { key: 'h', style: { display: 'flex', alignItems: 'flex-start', gap: 12, padding: '16px 24px', borderBottom: '1px solid ' + LINE } }, ico(36),
          h('div', { style: { flex: 1, minWidth: 0 } }, h('h2', { style: { margin: 0, fontSize: 16, fontWeight: 700, color: 'rgba(0,0,0,.88)', lineHeight: 1.4 } }, p.title),
            p.sub ? h('div', { style: { fontSize: 12, color: 'rgba(0,0,0,.5)', marginTop: 2 } }, p.sub) : null), X),
        h('div', { key: 'b', style: { padding: '16px 24px 20px', fontSize: 13, color: 'rgba(0,0,0,.75)', lineHeight: 1.7, whiteSpace: 'pre-line' } }, p.detail, list, p.after ? h('div', null, p.after) : null), row];
    var el = (h('div', { 'data-pc-own': '1', style: { position: 'fixed', inset: 0, zIndex: p.z || 1000, background: 'rgba(0,0,0,.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }, onClick: p.onClose },
      h('div', { role: 'alertdialog', 'aria-modal': 'true', 'aria-label': p.title, onClick: function (e) { e.stopPropagation(); }, style: { position: 'relative', width: 420, maxWidth: '100%', maxHeight: '85vh', overflowY: 'auto', background: '#fff', borderRadius: 12, boxShadow: '0 6px 24px rgba(0,0,0,.18)' } }, card)));
    return p.inline ? el : ReactDOM.createPortal(el, document.body);
  }
  window.PcPopAlert = PcPopAlert;
  window.PcToggleConfirm = function PcToggleConfirm(p) {
    var blocked = !!p.blocked, next = p.next !== false;
    return h(PcPopAlert, { layout: 'left', tone: blocked ? 'danger' : next ? 'ok' : 'warn', glyph: next && !blocked ? 'check' : 'alert', title: p.title, sub: p.subtitle, detail: p.detail, list: p.list, after: p.after, onClose: p.onCancel,
      buttons: blocked ? [{ label: p.cancelLabel || 'ปิด', onClick: p.onCancel, focus: true }]
        : [{ label: p.cancelLabel || 'ยกเลิก', onClick: p.onCancel }, { label: p.confirmLabel || 'ยืนยัน', primary: true, check: true, onClick: p.onConfirm }] });
  };
  window.PcStatusDone = function PcStatusDone(p) {
    return h(PcPopAlert, { layout: 'center', tone: 'ok', glyph: 'check', title: p.title, detail: p.detail, onClose: p.onClose, z: 1200, inline: p.inline,
      buttons: [{ label: 'เสร็จสิ้น', primary: true, onClick: p.onClose, focus: true }] });
  };
})();
