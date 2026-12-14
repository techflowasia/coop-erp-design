// ════════════════════════════════════════════════════════════════════
//  เปลี่ยนแปลงสถานะทางกฎหมาย — หน้าจอบันทึก (single work screen)
//  ระบบงานทะเบียนและติดตามหนี้ › ติดตามและดำเนินคดี
//  โครงสร้าง: ① ข้อมูลคำขอ  ② ก่อน/หลังเปลี่ยนแปลง  (เอาส่วนคนค้ำออกตามคอมเมนต์ ช-01)
// ════════════════════════════════════════════════════════════════════

// ─── แถวฟิลด์: label ซ้าย + control ขวา ──────────────────────────────
function LsRow({
  label,
  required,
  span,
  children
}) {
  const st = span ? {
    gridColumn: '1 / -1'
  } : null;
  return /*#__PURE__*/React.createElement("div", {
    className: "ls-row",
    style: st
  }, /*#__PURE__*/React.createElement("label", {
    className: "ls-row-l"
  }, label, required && /*#__PURE__*/React.createElement("span", {
    className: "cfg-required"
  }, " *")), /*#__PURE__*/React.createElement("div", {
    className: "ls-row-c"
  }, children));
}

// ─── ช่องค้นหา (input + ปุ่มแว่นขยาย) ────────────────────────────────
function LsSearchField({
  value,
  placeholder,
  onOpen,
  mono = true
}) {
  return /*#__PURE__*/React.createElement("div", {
    className: "ls-lookup",
    onClick: onOpen
  }, /*#__PURE__*/React.createElement("input", {
    className: 'cfg-input sr-clickable' + (mono ? ' mono' : ''),
    value: value || '',
    readOnly: true,
    placeholder: placeholder
  }), /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "ls-lookup-btn",
    onClick: onOpen,
    "aria-label": "ค้นหา"
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "search",
    size: 14
  })));
}

// ─── แถว key–value ในการ์ดก่อน/หลัง (อ่านอย่างเดียว) ────────────────
function LsKv({
  label,
  children,
  suffix
}) {
  return /*#__PURE__*/React.createElement("div", {
    className: "ls-kv"
  }, /*#__PURE__*/React.createElement("span", {
    className: "ls-kv-l"
  }, label), /*#__PURE__*/React.createElement("span", {
    className: "ls-kv-v"
  }, children), suffix && /*#__PURE__*/React.createElement("span", {
    className: "ls-kv-u"
  }, suffix));
}

// ฟิลด์กริด 7 คอลัมน์ (label ด้านบน)
function LsG({
  label,
  span,
  required,
  children
}) {
  return /*#__PURE__*/React.createElement("div", {
    className: "icr-fld",
    style: {
      minWidth: 0,
      gridColumn: span ? `span ${span}` : undefined
    }
  }, /*#__PURE__*/React.createElement("span", {
    className: "icr-fld-l"
  }, label, required && /*#__PURE__*/React.createElement("span", {
    className: "cfg-required"
  }, " *")), children);
}
function LsGRO({
  value,
  mono,
  num
}) {
  const empty = value === undefined || value === null || value === '';
  return /*#__PURE__*/React.createElement("div", {
    className: 'icr-ro' + (mono ? ' mono' : '') + (num ? ' num' : '') + (empty ? ' empty' : ''),
    title: empty ? undefined : String(value)
  }, empty ? '—' : value);
}

// ════════════════════════════════════════════════════════════════════
function LegalStatusChangePage({
  onToast
}) {
  const audit = React.useContext(window.AuditContext || React.createContext({
    log: () => {}
  }));
  const today = window.lsToday();
  const beYear = new Date(today).getFullYear() + 543;
  const [member, setMember] = useState(null);
  const [contractNo, setContractNo] = useState('');
  const [modal, setModal] = useState(false); // 'contract' | 'add-related' | false
  const [effDate, setEffDate] = useState(today); // วันที่ตั้งลูกหนี้ / มีผล
  const [newCode, setNewCode] = useState(''); // รหัสสถานะใหม่
  const [approver, setApprover] = useState('');
  const [note, setNote] = useState('');
  const [savedNo, setSavedNo] = useState(''); // เลขที่คำขอหลังบันทึก
  const [relatedExtra, setExtra] = useState([]); // แถวผู้เกี่ยวข้องที่เพิ่มเอง
  const [pcEditing, setPcEditing] = React.useState(false);
  const [error, setError] = useState('');
  const [warn, setWarn] = useState('');
  const contracts = member ? member.debts || [] : [];
  const debt = contracts.find(d => d.contractNo === contractNo) || null;
  const before = debt ? window.lsCurrentLegal(debt) : null;
  const loaded = !!debt;
  const newStatus = newCode ? window.lsStatusByCode(newCode) : null;
  const closed = debt && (debt.status === 'ปิดสัญญา' || debt.status === 'ชำระเสร็จสิ้น');
  const relatedRows = React.useMemo(() => debt ? [...window.lsRelatedRows(debt), ...relatedExtra] : [], [debt, relatedExtra]);

  // ── ยอดหลังเปลี่ยนแปลง (ไม่กระทบยอดหนี้ → คงค่าเดิม) ──
  const remaining = debt ? Number(debt.principalRemaining) || 0 : 0;
  const interestDue = debt ? Number(debt.interestDue) || 0 : 0;
  const loadContract = (m, d) => {
    setMember(m);
    setContractNo(d.contractNo);
    setNewCode('');
    setApprover('');
    setNote('');
    setSavedNo('');
    setExtra([]);
    setEffDate(today);
    setError('');
    setWarn(Number(d.interestDue) > 0 ? `สัญญานี้มีดอกเบี้ยค้างชำระ ${window.fmt.money(d.interestDue, 2)} บาท — ระบบจะล็อกยอด ณ วันที่มีผลเมื่อเปลี่ยนเป็นกลุ่มดำเนินคดี` : '');
  };
  const pickFromModal = ({
    member: m,
    debt: d
  }) => {
    setModal(false);
    loadContract(m, d);
  };
  // เลือกสมาชิกจากช่องเลขสมาชิก — มีสัญญาเดียวโหลดทันที, หลายสัญญาให้เลือกในช่องเลขที่สัญญา
  const pickMember = m => {
    const ds = m && m.debts || [];
    if (ds.length === 1) {
      loadContract(m, ds[0]);
      return;
    }
    setMember(m);
    setContractNo('');
    setNewCode('');
    setApprover('');
    setNote('');
    setSavedNo('');
    setExtra([]);
    setError('');
    setWarn('');
  };
  const pickContract = no => {
    const d = contracts.find(x => x.contractNo === no);
    if (d) loadContract(member, d);
  };
  const addRelated = ({
    member: m,
    debt: d
  }) => {
    setModal(false);
    setExtra(prev => [...prev, {
      no: 0,
      memberCode: m.code,
      name: m.name,
      contractNo: d && d.contractNo || contractNo,
      transferRemaining: 0,
      legalCode: '1',
      legalLabel: 'ปกติ',
      legalPill: 'ok',
      manual: true
    }]);
  };
  const removeRelated = idx => setExtra(prev => prev.filter((_, i) => i !== idx));
  const clearScreen = () => {
    setMember(null);
    setContractNo('');
    setNewCode('');
    setApprover('');
    setNote('');
    setSavedNo('');
    setExtra([]);
    setEffDate(today);
    setError('');
    setWarn('');
  };
  const validate = () => {
    if (!member) return 'กรุณาเลือกสมาชิก (เลขที่สมาชิก) ก่อนบันทึก';
    if (!debt) return 'กรุณาเลือกสัญญาเงินกู้ที่ต้องการเปลี่ยนสถานะทางกฎหมาย';
    if (!effDate) return 'กรุณาระบุวันที่ตั้งลูกหนี้';
    if (!newCode) return 'กรุณาเลือกสถานะทางกฎหมายใหม่';
    if (closed) return 'สัญญาปิดแล้ว ไม่สามารถเปลี่ยนสถานะทางกฎหมายได้ (ยกเว้นผู้มีสิทธิ์พิเศษ)';
    if (remaining < 0) return 'ยอดเงินกู้คงเหลือต้องไม่ติดลบ';
    if (interestDue < 0) return 'ดอกเบี้ยค้างชำระต้องไม่ติดลบ';
    return '';
  };
  const doSave = () => {
    const err = validate();
    if (err) {
      setError(err);
      return false;
    }
    // เตือนกรณีสถานะใหม่ = เดิม
    if (before && newCode === before.code && !window.confirm('สถานะทางกฎหมายใหม่เหมือนกับสถานะเดิม — ต้องการบันทึกรายการหรือไม่?')) return false;
    setError('');
    const no = savedNo || window.lsNextReqNo(beYear);
    setSavedNo(no);
    const rec = {
      reqNo: no,
      effDate,
      contractNo,
      memberCode: member.code,
      memberName: member.name,
      beforeCode: before.code,
      beforeLabel: before.label,
      afterCode: newStatus.code,
      afterLabel: newStatus.label,
      remainingBefore: remaining,
      interestBefore: interestDue,
      remainingAfter: remaining,
      interestAfter: interestDue,
      approver: approver || '—',
      note,
      by: window.LS_USER,
      at: new Date().toISOString().slice(0, 19),
      approveStatus: 'รออนุมัติ'
    };
    window.lsPushHistory(rec);
    audit && audit.log && audit.log({
      action: 'update',
      module: 'ทะเบียนและติดตามหนี้ — เปลี่ยนแปลงสถานะทางกฎหมาย',
      target: `${member.code} · ${member.name} · ${contractNo}`,
      summary: `${no} · เปลี่ยนสถานะทางกฎหมาย ${before.label} → ${newStatus.label} (มีผล ${window.fmt.date(effDate)})`,
      changes: [{
        field: 'สถานะทางกฎหมาย',
        before: before.label,
        after: newStatus.label
      }, {
        field: 'วันที่มีผล',
        before: '—',
        after: window.fmt.date(effDate)
      }]
    });
    onToast && onToast(`บันทึกคำขอ ${no} · เปลี่ยนสถานะเป็น “${newStatus.label}” — รออนุมัติ`);
    return true;
  };
  const doPrint = () => {
    if (!loaded) {
      setError('กรุณาเลือกสัญญาก่อนพิมพ์');
      return;
    }
    onToast && onToast('กำลังเตรียมพิมพ์เอกสารเปลี่ยนแปลงสถานะทางกฎหมาย…');
    setTimeout(() => window.print(), 80);
  };
  return /*#__PURE__*/React.createElement("div", {
    "data-screen-label": "เปลี่ยนแปลงสถานะทางกฎหมาย",
    className: pcEditing ? undefined : 'pc-locked'
  }, /*#__PURE__*/React.createElement("div", {
    className: "page-actions"
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("h1", {
    style: {
      margin: 0,
      fontSize: 18,
      fontWeight: 600,
      letterSpacing: '-.01em'
    }
  }, "เปลี่ยนแปลงสถานะทางกฎหมาย"), /*#__PURE__*/React.createElement("div", {
    className: "muted",
    style: {
      fontSize: 12,
      marginTop: 2
    }
  }, "เมนูสำหรับเปลี่ยนแปลงสถานะทางกฎหมายของสัญญาเงินกู้สมาชิก \xB7 เปรียบเทียบก่อน/หลังก่อนบันทึก")), /*#__PURE__*/React.createElement("span", {
    className: "spacer"
  }), /*#__PURE__*/React.createElement("div", {
    className: "ls-head-actions"
  }, /*#__PURE__*/React.createElement(window.PcEditActions, {
      recordKey: member && contractNo ? 'ls.' + contractNo : '',
      editing: pcEditing,
      setEditing: setPcEditing,
      onSave: doSave,
      onDiscard: () => { const d = contracts.find(x => x.contractNo === contractNo); d && loadContract(member, d); },
      title: "เปลี่ยนแปลงสถานะทางกฎหมาย"
    }))), error && /*#__PURE__*/React.createElement("div", {
    className: "sr-error",
    style: {
      marginBottom: 12
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "info",
    size: 14
  }), " ", error), warn && !error && /*#__PURE__*/React.createElement("div", {
    className: "dn-status-alert warn",
    style: {
      marginBottom: 12
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "info",
    size: 15
  }), /*#__PURE__*/React.createElement("span", null, warn)), /*#__PURE__*/React.createElement("div", {
    className: "search-card"
  }, /*#__PURE__*/React.createElement("div", {
    className: "section-head",
    style: {
      marginBottom: 16
    }
  }, /*#__PURE__*/React.createElement("span", {
    className: "head-bar"
  }), /*#__PURE__*/React.createElement("h3", null, "ข้อมูลคำขอ"), /*#__PURE__*/React.createElement("div", {
    className: "head-actions"
  }, /*#__PURE__*/React.createElement("span", {
    className: "ls-status-lbl"
  }, "สถานะ"), /*#__PURE__*/React.createElement("span", {
    className: 'pill ' + (savedNo ? 'warn' : 'info')
  }, savedNo ? 'รออนุมัติ' : 'ร่างรายการ'))), /*#__PURE__*/React.createElement("div", {
    className: "pc-grid7"
  }, /*#__PURE__*/React.createElement(LsG, {
    label: "เลขที่คำขอ"
  }, savedNo ? /*#__PURE__*/React.createElement(LsGRO, {
    value: savedNo,
    mono: true
  }) : /*#__PURE__*/React.createElement("div", {
    className: "icr-ro icr-auto"
  }, "AUTO")), /*#__PURE__*/React.createElement(LsG, {
    label: "เลขสมาชิก",
    required: true
  }, window.ErpMemberPicker ? /*#__PURE__*/React.createElement(window.ErpMemberPicker, {
    member: member,
    onPick: pickMember,
    source: window.DN_MEMBERS,
    codeOnly: true,
    title: "ค้นหาสมาชิก — เปลี่ยนแปลงสถานะทางกฎหมาย",
    placeholder: "ค้นหาเลขสมาชิก…"
  }) : /*#__PURE__*/React.createElement(LsSearchField, {
    value: member ? member.code : '',
    placeholder: "คลิกเพื่อค้นหาสมาชิก…",
    onOpen: () => setModal('contract')
  })), /*#__PURE__*/React.createElement(LsG, {
    label: "เลขที่สัญญา",
    required: true
  }, member && contracts.length > 1 ? /*#__PURE__*/React.createElement("select", {
    className: "cfg-input mono",
    "data-pc-keep": "1",
    value: contractNo,
    onChange: e => pickContract(e.target.value)
  }, !contractNo && /*#__PURE__*/React.createElement("option", {
    value: ""
  }, "— เลือกสัญญา —"), contracts.map(d => /*#__PURE__*/React.createElement("option", {
    key: d.contractNo,
    value: d.contractNo
  }, d.contractNo, " \xB7 ", d.type))) : window.ErpContractPicker ? /*#__PURE__*/React.createElement(window.ErpContractPicker, {
    contract: contractNo,
    member: member,
    source: window.DN_MEMBERS,
    onPick: r => loadContract(r.member, r.debt),
    title: "ค้นหาสมาชิก / สัญญาเงินกู้",
    placeholder: "ค้นหาเลขที่สัญญา…"
  }) : /*#__PURE__*/React.createElement(LsSearchField, {
    value: contractNo,
    placeholder: "คลิกเพื่อค้นหาเลขที่สัญญา…",
    onOpen: () => setModal('contract')
  })), /*#__PURE__*/React.createElement(LsG, {
    label: "ชื่อ-นามสกุล"
  }, /*#__PURE__*/React.createElement(LsGRO, {
    value: member ? member.name : ''
  })), /*#__PURE__*/React.createElement(LsG, {
    label: "สังกัด",
    span: 2
  }, /*#__PURE__*/React.createElement(LsGRO, {
    value: member ? `${member.deptCode || ''} ${member.dept || ''}`.trim() : ''
  })), /*#__PURE__*/React.createElement(LsG, {
    label: "วันที่ตั้งลูกหนี้",
    required: true
  }, window.ErpDate ? /*#__PURE__*/React.createElement(window.ErpDate, {
    value: effDate,
    onChange: v => setEffDate(v)
  }) : /*#__PURE__*/React.createElement("input", {
    className: "cfg-input",
    type: "date",
    value: effDate,
    onChange: e => setEffDate(e.target.value)
  })), /*#__PURE__*/React.createElement(LsG, {
    label: "หมายเหตุ",
    span: 7
  }, /*#__PURE__*/React.createElement("textarea", {
    className: "cfg-input",
    rows: 2,
    value: note,
    onChange: e => setNote(e.target.value),
    placeholder: "ระบุหมายเหตุประกอบการเปลี่ยนแปลง (ถ้ามี)"
  })))), /*#__PURE__*/React.createElement("div", {
    className: "ls-two-col"
  }, /*#__PURE__*/React.createElement("div", {
    className: "search-card"
  }, /*#__PURE__*/React.createElement("div", {
    className: "section-head",
    style: {
      marginBottom: 14
    }
  }, /*#__PURE__*/React.createElement("span", {
    className: "head-bar"
  }), /*#__PURE__*/React.createElement("h3", null, "ข้อมูลก่อนเปลี่ยนแปลง")), loaded ? /*#__PURE__*/React.createElement("div", {
    className: "ls-kv-list"
  }, /*#__PURE__*/React.createElement(LsKv, {
    label: "สถานะทางกฎหมายเดิม"
  }, /*#__PURE__*/React.createElement("span", {
    className: 'pill ' + before.pill
  }, before.label), /*#__PURE__*/React.createElement("span", {
    className: "ls-kv-code muted mono"
  }, "รหัส ", before.legacyCode)), /*#__PURE__*/React.createElement(LsKv, {
    label: "วันที่คิดดอกเบี้ยล่าสุด"
  }, /*#__PURE__*/React.createElement("span", {
    className: "mono"
  }, window.fmt.date(debt.lastPayDate))), /*#__PURE__*/React.createElement(LsKv, {
    label: "เงินกู้คงเหลือ",
    suffix: "บาท"
  }, /*#__PURE__*/React.createElement("span", {
    className: "mono num"
  }, window.fmt.money(remaining, 2))), /*#__PURE__*/React.createElement(LsKv, {
    label: "ดอกเบี้ยค้างชำระ",
    suffix: "บาท"
  }, /*#__PURE__*/React.createElement("span", {
    className: 'mono num' + (interestDue > 0 ? ' ls-danger' : '')
  }, window.fmt.money(interestDue, 2)))) : /*#__PURE__*/React.createElement("div", {
    className: "ls-empty"
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "search",
    size: 20
  }), /*#__PURE__*/React.createElement("span", null, "เลือกสัญญาเพื่อแสดงสถานะเดิม"))), /*#__PURE__*/React.createElement("div", {
    className: "search-card"
  }, /*#__PURE__*/React.createElement("div", {
    className: "section-head",
    style: {
      marginBottom: 14
    }
  }, /*#__PURE__*/React.createElement("span", {
    className: "head-bar"
  }), /*#__PURE__*/React.createElement("h3", null, "ข้อมูลหลังเปลี่ยนแปลง")), loaded ? /*#__PURE__*/React.createElement("div", {
    className: "pc-grid2"
  }, /*#__PURE__*/React.createElement(LsG, {
    label: "สถานะทางกฎหมายใหม่",
    required: true
  }, /*#__PURE__*/React.createElement("select", {
    className: "cfg-input",
    value: newCode,
    onChange: e => setNewCode(e.target.value)
  }, /*#__PURE__*/React.createElement("option", {
    value: ""
  }, "— เลือกสถานะทางกฎหมาย —"), window.LEGAL_STATUS.map(s => /*#__PURE__*/React.createElement("option", {
    key: s.code,
    value: s.code
  }, s.code, "-", s.label)))), /*#__PURE__*/React.createElement(LsG, {
    label: "วันที่มีผล"
  }, window.ErpDate ? /*#__PURE__*/React.createElement(window.ErpDate, {
    value: effDate,
    onChange: v => setEffDate(v)
  }) : /*#__PURE__*/React.createElement("input", {
    className: "cfg-input",
    type: "date",
    value: effDate,
    onChange: e => setEffDate(e.target.value)
  })), /*#__PURE__*/React.createElement(LsG, {
    label: "เงินกู้คงเหลือ (บาท)"
  }, /*#__PURE__*/React.createElement(LsGRO, {
    value: window.fmt.money(remaining, 2),
    mono: true,
    num: true
  })), /*#__PURE__*/React.createElement(LsG, {
    label: "ดอกเบี้ยค้างชำระ (บาท)"
  }, /*#__PURE__*/React.createElement(LsGRO, {
    value: window.fmt.money(interestDue, 2),
    mono: true,
    num: true
  })), /*#__PURE__*/React.createElement(LsG, {
    label: "ผู้อนุมัติ"
  }, /*#__PURE__*/React.createElement("select", {
    className: "cfg-input",
    value: approver,
    onChange: e => setApprover(e.target.value)
  }, /*#__PURE__*/React.createElement("option", {
    value: ""
  }, "— เลือกผู้อนุมัติ —"), window.LS_APPROVERS.map(a => /*#__PURE__*/React.createElement("option", {
    key: a,
    value: a
  }, a)))), /*#__PURE__*/React.createElement(LsG, {
    label: "สถานะอนุมัติ"
  }, /*#__PURE__*/React.createElement(LsGRO, {
    value: savedNo ? 'รออนุมัติ' : 'ยังไม่บันทึก'
  }))) : /*#__PURE__*/React.createElement("div", {
    className: "ls-empty"
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "edit",
    size: 20
  }), /*#__PURE__*/React.createElement("span", null, "เลือกสัญญาเพื่อเลือกสถานะใหม่")))), modal === 'contract' && /*#__PURE__*/React.createElement(ContractSearchModal, {
    title: "ค้นหาสมาชิก / สัญญาเงินกู้",
    onPick: pickFromModal,
    onClose: () => setModal(false)
  }));
}
Object.assign(window, {
  LegalStatusChangePage
});