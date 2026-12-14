// ════════════════════════════════════════════════════════════════════
//  ระบบประมวลผลและจัดเก็บ › ยกเลิก  (Level 2)
//  8 หน้าจอ — ทุกหน้าทำงานเป็น 4 ขั้น:
//    ① เรียกรหัสพนักงานผู้ทำรายการ (ต้องผ่านก่อนจึงค้นหาได้)
//    ② ค้นหารายการที่ทำไปแล้ว ตามเงื่อนไขของแต่ละประเภท
//    ③ ตรวจรายละเอียดรายการที่เลือก (สมาชิก · เอกสาร · รายการย่อย)
//    ④ ระบุเหตุผล แล้วยกเลิก — สรุปผลและเก็บประวัติการยกเลิก
//  ใช้คอมโพเนนต์ร่วมกับ 441-closing.js (ClHead / ClSec / PcClFld / ClRO)
// ════════════════════════════════════════════════════════════════════

window.CX_STAFF = [{
  code: '90001',
  name: 'เจ้าหน้าที่ตัวอย่าง ก',
  dept: 'ฝ่ายประมวลผลและจัดเก็บ',
  position: 'เจ้าหน้าที่ประมวลผล',
  level: 'อนุมัติยกเลิกได้ทุกประเภท'
}, {
  code: '90002',
  name: 'เจ้าหน้าที่ตัวอย่าง ข',
  dept: 'ฝ่ายการเงิน',
  position: 'หัวหน้าฝ่ายการเงิน',
  level: 'อนุมัติยกเลิกได้ทุกประเภท'
}, {
  code: '90003',
  name: 'เจ้าหน้าที่ตัวอย่าง ค',
  dept: 'ฝ่ายสินเชื่อ',
  position: 'เจ้าหน้าที่สินเชื่อ',
  level: 'ยกเลิกเฉพาะงานสินเชื่อ'
}, {
  code: '90004',
  name: 'เจ้าหน้าที่ตัวอย่าง ง',
  dept: 'ฝ่ายทะเบียนสมาชิก',
  position: 'เจ้าหน้าที่ทะเบียน',
  level: 'ยกเลิกเฉพาะงานทะเบียนและหุ้น'
}];
const CX_HIST_KEY = 'cx_cancel_history_v1';
const cxHistLoad = () => {
  try {
    return JSON.parse(localStorage.getItem(CX_HIST_KEY) || '[]');
  } catch (e) {
    return [];
  }
};
const cxHistSave = rows => {
  try {
    localStorage.setItem(CX_HIST_KEY, JSON.stringify(rows));
  } catch (e) {}
};
const cxMember = (code, name, unit, shares) => ({
  code,
  name,
  unit,
  shares
});
const CX_M1 = cxMember('M-910001', 'สมาชิกตัวอย่าง ค', '00555 พนักงานการปฏิบัติงาน', 184500);
const CX_M2 = cxMember('M-910002', 'สมาชิกตัวอย่าง ง', '00100 กองเกษียณ (ส่วนกลาง 1)', 96200);
const CX_M3 = cxMember('M-910003', 'สมาชิกตัวอย่าง จ', '00311 ฝ่ายการเงิน', 142000);
const CX_M4 = cxMember('M-910004', 'สมาชิกตัวอย่าง ฉ', '00100 กองเกษียณ (ส่วนภูมิภาค)', 78400);

// ─── นิยาม 8 ประเภทการยกเลิก ─────────────────────────────────────────
const CX_TYPES = {
  'monthly-receipt': {
    icon: 'receipt',
    title: 'ยกเลิกใบเสร็จรับเงินรายเดือน',
    subtitle: 'ประมวลผลและจัดเก็บ · ยกเลิก — ยกเลิกใบเสร็จรับเงินที่ออกจากการเรียกเก็บประจำเดือน',
    // ตัวเลือกเฉพาะประเภทนี้ (เรื่อง 10 ชุดที่ 2) · ถอยกลับ = ลบบรรทัดที่ขึ้นต้น reasonRequired / confirmCancel / confirmAmount
    reasonRequired: true,   // เหตุผลเริ่มต้นว่าง ต้องเลือกก่อนกดยกเลิก · BR-PRC-028 · AC-REQ-287-3 `[ข้อเสนอ]`
    confirmCancel: true,    // มีหน้าต่างยืนยันพร้อมผลกระทบก่อนยกเลิก · BR-PRC-028 · AC-REQ-287-2 `[ข้อเสนอ]`
    confirmAmountLabel: 'ยอดรวมใบเสร็จ',  // ป้ายยอดเงินในหน้าต่างยืนยัน (ตรงป้ายในรายละเอียดของหน้านี้)
    unit: 'ใบเสร็จ',
    search: [{
      k: 'member',
      label: 'ทะเบียนสมาชิก',
      w: 160
    }, {
      k: 'period',
      label: 'งวดเรียกเก็บ',
      w: 150,
      placeholder: 'ปปปป/ดด'
    }, {
      k: 'receiptNo',
      label: 'เลขที่ใบเสร็จ',
      w: 180
    }, {
      k: 'from',
      label: 'วันที่เริ่ม',
      w: 170,
      type: 'date'
    }, {
      k: 'to',
      label: 'วันที่สิ้นสุด',
      w: 170,
      type: 'date'
    }],
    cols: [{
      k: 'docNo',
      label: 'เลขที่ใบเสร็จ',
      w: 150,
      mono: true
    }, {
      k: 'date',
      label: 'วันที่ใบเสร็จ',
      w: 130,
      mono: true
    }, {
      k: 'period',
      label: 'งวดเรียกเก็บ',
      w: 120,
      mono: true
    }, {
      k: 'memberCode',
      label: 'ทะเบียน',
      w: 110,
      mono: true
    }, {
      k: 'memberName',
      label: 'ชื่อ-ชื่อสกุล',
      w: 220
    }, {
      k: 'amount',
      label: 'ยอดรวม',
      w: 130,
      num: true,
      money: true
    }, {
      k: 'channel',
      label: 'ช่องทางรับเงิน',
      w: 150
    }, {
      k: 'status',
      label: 'สถานะรายการ',
      w: 130,
      pill: true
    }],
    detail: [{
      title: 'รายละเอียดใบเสร็จ',
      fields: [{
        label: 'เลขที่ใบเสร็จ',
        k: 'docNo',
        mono: true
      }, {
        label: 'วันที่ใบเสร็จ',
        k: 'date',
        mono: true
      }, {
        label: 'งวดเรียกเก็บ',
        k: 'period',
        mono: true
      }, {
        label: 'ช่องทางรับเงิน',
        k: 'channel'
      }, {
        label: 'ผู้ทำรายการเดิม',
        k: 'by'
      }, {
        label: 'ยอดรวมใบเสร็จ',
        k: 'amount',
        money: true
      }]
    }],
    sub: {
      title: 'รายการในใบเสร็จ',
      cols: [{
        k: 'code',
        label: 'รหัส',
        w: 90,
        mono: true
      }, {
        k: 'label',
        label: 'รายการ',
        w: 260
      }, {
        k: 'principal',
        label: 'เงินต้น',
        w: 120,
        num: true,
        money: true
      }, {
        k: 'interest',
        label: 'ดอกเบี้ย',
        w: 120,
        num: true,
        money: true
      }, {
        k: 'total',
        label: 'รวมชำระ',
        w: 130,
        num: true,
        money: true
      }]
    },
    reasons: ['ออกใบเสร็จผิดสมาชิก', 'ออกใบเสร็จผิดงวด', 'ยอดเรียกเก็บไม่ถูกต้อง', 'สมาชิกขอยกเลิกรายการ', 'ระบบบันทึกซ้ำ'],
    rows: [{
      id: 'r1',
      docNo: 'RCV69-114208',
      date: '2026-09-05',
      period: '2569/09',
      memberCode: CX_M1.code,
      memberName: CX_M1.name,
      member: CX_M1,
      amount: 12450,
      channel: 'หักเงินเดือน',
      by: 'เจ้าหน้าที่ตัวอย่าง ก',
      status: 'ปกติ',
      items: [{
        code: 'SHR',
        label: 'ค่าหุ้นรายเดือน',
        principal: 2000,
        interest: 0,
        total: 2000
      }, {
        code: 'LON',
        label: 'เงินกู้สามัญ LN-9-0301',
        principal: 7800,
        interest: 2150,
        total: 9950
      }, {
        code: 'ETC',
        label: 'ค่าธรรมเนียมเรียกเก็บ',
        principal: 500,
        interest: 0,
        total: 500
      }]
    }, {
      id: 'r2',
      docNo: 'RCV69-114377',
      date: '2026-09-05',
      period: '2569/09',
      memberCode: CX_M2.code,
      memberName: CX_M2.name,
      member: CX_M2,
      amount: 7300,
      channel: 'หักเงินเดือน',
      by: 'เจ้าหน้าที่ตัวอย่าง ก',
      status: 'ปกติ',
      items: [{
        code: 'SHR',
        label: 'ค่าหุ้นรายเดือน',
        principal: 1500,
        interest: 0,
        total: 1500
      }, {
        code: 'LON',
        label: 'เงินกู้ฉุกเฉิน LN-9-0302',
        principal: 5200,
        interest: 600,
        total: 5800
      }]
    }]
  },
  'share-withdraw': {
    icon: 'shares',
    title: 'ยกเลิกถอนหุ้น',
    subtitle: 'ประมวลผลและจัดเก็บ · ยกเลิก — ยกเลิกรายการถอนหุ้น/ถอนหุ้นบางส่วนที่บันทึกไปแล้ว',
    // ตัวเลือกเฉพาะประเภทนี้ (เรื่อง 10 ชุดที่ 2) · ถอยกลับ = ลบบรรทัดที่ขึ้นต้น reasonRequired / confirmCancel / confirmAmount
    reasonRequired: true,   // เหตุผลเริ่มต้นว่าง ต้องเลือกก่อนกดยกเลิก · BR-PRC-028 · AC-REQ-287-3 `[ข้อเสนอ]`
    confirmCancel: true,    // มีหน้าต่างยืนยันพร้อมผลกระทบก่อนยกเลิก · BR-PRC-028 · AC-REQ-287-2 `[ข้อเสนอ]`
    confirmAmountLabel: 'ยอดถอน',  // ป้ายยอดเงินในหน้าต่างยืนยัน (ตรงป้ายในรายละเอียดของหน้านี้)
    unit: 'รายการ',
    search: [{
      k: 'member',
      label: 'ทะเบียนสมาชิก',
      w: 160
    }, {
      k: 'docNo',
      label: 'เลขที่ใบถอนหุ้น',
      w: 180
    }, {
      k: 'mode',
      label: 'ประเภทการถอน',
      w: 180,
      options: ['ทั้งหมด', 'ถอนหุ้นบางส่วน', 'ถอนหุ้นทั้งหมด']
    }, {
      k: 'from',
      label: 'วันที่เริ่ม',
      w: 170,
      type: 'date'
    }, {
      k: 'to',
      label: 'วันที่สิ้นสุด',
      w: 170,
      type: 'date'
    }],
    cols: [{
      k: 'docNo',
      label: 'เลขที่ใบถอนหุ้น',
      w: 160,
      mono: true
    }, {
      k: 'date',
      label: 'วันที่ถอน',
      w: 130,
      mono: true
    }, {
      k: 'memberCode',
      label: 'ทะเบียน',
      w: 110,
      mono: true
    }, {
      k: 'memberName',
      label: 'ชื่อ-ชื่อสกุล',
      w: 220
    }, {
      k: 'mode',
      label: 'ประเภทการถอน',
      w: 150
    }, {
      k: 'shares',
      label: 'จำนวนหุ้น',
      w: 110,
      num: true
    }, {
      k: 'amount',
      label: 'ยอดถอน',
      w: 130,
      num: true,
      money: true
    }, {
      k: 'status',
      label: 'สถานะรายการ',
      w: 130,
      pill: true
    }],
    detail: [{
      title: 'รายละเอียดการถอนหุ้น',
      fields: [{
        label: 'เลขที่ใบถอนหุ้น',
        k: 'docNo',
        mono: true
      }, {
        label: 'วันที่ถอน',
        k: 'date',
        mono: true
      }, {
        label: 'ประเภทการถอน',
        k: 'mode'
      }, {
        label: 'จำนวนหุ้นที่ถอน',
        k: 'shares'
      }, {
        label: 'ยอดถอน',
        k: 'amount',
        money: true
      }, {
        label: 'โอนชำระหนี้',
        k: 'toDebt',
        money: true
      }, {
        label: 'จ่ายสุทธิ',
        k: 'net',
        money: true
      }, {
        label: 'ผู้ทำรายการเดิม',
        k: 'by'
      }]
    }],
    sub: {
      title: 'ผลกระทบเมื่อยกเลิก',
      cols: [{
        k: 'label',
        label: 'รายการ',
        w: 280
      }, {
        k: 'before',
        label: 'ก่อนยกเลิก',
        w: 150,
        num: true,
        money: true
      }, {
        k: 'after',
        label: 'หลังยกเลิก',
        w: 150,
        num: true,
        money: true
      }]
    },
    reasons: ['บันทึกถอนหุ้นผิดสมาชิก', 'จำนวนหุ้นที่ถอนไม่ถูกต้อง', 'สมาชิกขอยกเลิกคำขอถอนหุ้น', 'ยังไม่ได้รับอนุมัติจากคณะกรรมการ'],
    rows: [{
      id: 's1',
      docNo: 'SHW69-000418',
      date: '2026-09-08',
      memberCode: CX_M3.code,
      memberName: CX_M3.name,
      member: CX_M3,
      mode: 'ถอนหุ้นบางส่วน',
      shares: 1200,
      amount: 12000,
      toDebt: 4000,
      net: 8000,
      by: 'เจ้าหน้าที่ตัวอย่าง ก',
      status: 'ปกติ',
      items: [{
        label: 'ทุนเรือนหุ้นคงเหลือ',
        before: 130000,
        after: 142000
      }, {
        label: 'ยอดหนี้คงเหลือ',
        before: 226000,
        after: 230000
      }]
    }, {
      id: 's2',
      docNo: 'SHW69-000431',
      date: '2026-09-10',
      memberCode: CX_M4.code,
      memberName: CX_M4.name,
      member: CX_M4,
      mode: 'ถอนหุ้นทั้งหมด',
      shares: 7840,
      amount: 78400,
      toDebt: 0,
      net: 78400,
      by: 'เจ้าหน้าที่ตัวอย่าง จ',
      status: 'ปกติ',
      items: [{
        label: 'ทุนเรือนหุ้นคงเหลือ',
        before: 0,
        after: 78400
      }, {
        label: 'ยอดจ่ายคืนสมาชิก',
        before: 78400,
        after: 0
      }]
    }]
  },
  'resign': {
    icon: 'user',
    title: 'ยกเลิกการลาออก',
    subtitle: 'ประมวลผลและจัดเก็บ · ยกเลิก — ยกเลิกใบลาออกและคืนสถานะการเป็นสมาชิก',
    // ตัวเลือกเฉพาะประเภทนี้ (เรื่อง 10 ชุดที่ 2) · ถอยกลับ = ลบบรรทัดที่ขึ้นต้น reasonRequired / confirmCancel / confirmAmount
    reasonRequired: true,   // เหตุผลเริ่มต้นว่าง ต้องเลือกก่อนกดยกเลิก · BR-PRC-028 · AC-REQ-287-3 `[ข้อเสนอ]`
    confirmCancel: true,    // มีหน้าต่างยืนยันพร้อมผลกระทบก่อนยกเลิก · BR-PRC-028 · AC-REQ-287-2 `[ข้อเสนอ]`
    confirmAmountLabel: 'ทุนเรือนหุ้นคืน',  // ป้ายยอดเงินในหน้าต่างยืนยัน (ตรงป้ายในรายละเอียดของหน้านี้)
    confirmAmountKey: 'shareRefund',
    unit: 'ราย',
    search: [{
      k: 'member',
      label: 'ทะเบียนสมาชิก',
      w: 160
    }, {
      k: 'docNo',
      label: 'เลขที่ใบลาออก',
      w: 180
    }, {
      k: 'state',
      label: 'สถานะใบลาออก',
      w: 180,
      options: ['ทั้งหมด', 'รออนุมัติ', 'อนุมัติแล้ว', 'ปิดบัญชีแล้ว']
    }, {
      k: 'from',
      label: 'วันที่เริ่ม',
      w: 170,
      type: 'date'
    }, {
      k: 'to',
      label: 'วันที่สิ้นสุด',
      w: 170,
      type: 'date'
    }],
    cols: [{
      k: 'docNo',
      label: 'เลขที่ใบลาออก',
      w: 160,
      mono: true
    }, {
      k: 'date',
      label: 'วันที่ยื่น',
      w: 130,
      mono: true
    }, {
      k: 'outDate',
      label: 'วันที่มีผล',
      w: 130,
      mono: true
    }, {
      k: 'memberCode',
      label: 'ทะเบียน',
      w: 110,
      mono: true
    }, {
      k: 'memberName',
      label: 'ชื่อ-ชื่อสกุล',
      w: 220
    }, {
      k: 'reason',
      label: 'สาเหตุการลาออก',
      w: 180
    }, {
      k: 'state',
      label: 'สถานะใบลาออก',
      w: 150
    }, {
      k: 'status',
      label: 'สถานะรายการ',
      w: 130,
      pill: true
    }],
    detail: [{
      title: 'รายละเอียดใบลาออก',
      fields: [{
        label: 'เลขที่ใบลาออก',
        k: 'docNo',
        mono: true
      }, {
        label: 'วันที่ยื่นใบลาออก',
        k: 'date',
        mono: true
      }, {
        label: 'วันที่มีผล',
        k: 'outDate',
        mono: true
      }, {
        label: 'สาเหตุการลาออก',
        k: 'reason'
      }, {
        label: 'สถานะใบลาออก',
        k: 'state'
      }, {
        label: 'ผู้อนุมัติ',
        k: 'approver'
      }, {
        label: 'ทุนเรือนหุ้นคืน',
        k: 'shareRefund',
        money: true
      }, {
        label: 'หนี้คงเหลือ',
        k: 'debtRemain',
        money: true
      }]
    }],
    sub: {
      title: 'สถานะที่จะถูกคืนเมื่อยกเลิกการลาออก',
      cols: [{
        k: 'label',
        label: 'รายการ',
        w: 280
      }, {
        k: 'beforeTxt',
        label: 'สถานะปัจจุบัน',
        w: 200
      }, {
        k: 'afterTxt',
        label: 'หลังยกเลิกการลาออก',
        w: 200
      }]
    },
    reasons: ['สมาชิกขอกลับเข้าเป็นสมาชิกต่อ', 'บันทึกใบลาออกผิดคน', 'ยังมีภาระหนี้/ค้ำประกันคงค้าง', 'คณะกรรมการไม่อนุมัติการลาออก'],
    rows: [{
      id: 'q1',
      docNo: 'RSG69-000284',
      date: '2026-08-28',
      outDate: '2026-09-30',
      memberCode: CX_M2.code,
      memberName: CX_M2.name,
      member: CX_M2,
      reason: 'ลาออกจากงาน',
      state: 'อนุมัติแล้ว',
      approver: 'เจ้าหน้าที่ตัวอย่าง ข',
      shareRefund: 96200,
      debtRemain: 0,
      by: 'เจ้าหน้าที่ตัวอย่าง ก',
      status: 'ปกติ',
      items: [{
        label: 'สถานะการเป็นสมาชิก',
        beforeTxt: 'ลาออก',
        afterTxt: 'ปกติ'
      }, {
        label: 'ทะเบียนหุ้น',
        beforeTxt: 'ปิดบัญชีหุ้น',
        afterTxt: 'เปิดใช้งาน'
      }, {
        label: 'การเรียกเก็บรายเดือน',
        beforeTxt: 'หยุดเรียกเก็บ',
        afterTxt: 'เรียกเก็บตามปกติ'
      }]
    }, {
      id: 'q2',
      docNo: 'RSG69-000291',
      date: '2026-09-02',
      outDate: '2026-10-31',
      memberCode: CX_M4.code,
      memberName: CX_M4.name,
      member: CX_M4,
      reason: 'เกษียณอายุ',
      state: 'รออนุมัติ',
      approver: '—',
      shareRefund: 78400,
      debtRemain: 154000,
      by: 'เจ้าหน้าที่ตัวอย่าง จ',
      status: 'ปกติ',
      items: [{
        label: 'สถานะการเป็นสมาชิก',
        beforeTxt: 'รอลาออก',
        afterTxt: 'ปกติ'
      }, {
        label: 'การค้ำประกัน',
        beforeTxt: 'รอปลดภาระ',
        afterTxt: 'คงภาระค้ำประกันเดิม'
      }]
    }]
  },
  'loan-contract': {
    icon: 'loans',
    title: 'ยกเลิกสัญญาเงินกู้',
    subtitle: 'ประมวลผลและจัดเก็บ · ยกเลิก — ยกเลิกสัญญาเงินกู้ที่ยังไม่มีการเคลื่อนไหวหรือบันทึกผิด',
    // ตัวเลือกเฉพาะประเภทนี้ (เรื่อง 10 ชุดที่ 2) · ถอยกลับ = ลบบรรทัดที่ขึ้นต้น reasonRequired / confirmCancel / confirmAmount
    reasonRequired: true,   // เหตุผลเริ่มต้นว่าง ต้องเลือกก่อนกดยกเลิก · BR-PRC-028 · AC-REQ-287-3 `[ข้อเสนอ]`
    confirmCancel: true,    // มีหน้าต่างยืนยันพร้อมผลกระทบก่อนยกเลิก · BR-PRC-028 · AC-REQ-287-2 `[ข้อเสนอ]`
    confirmAmountLabel: 'ยอดอนุมัติ',  // ป้ายยอดเงินในหน้าต่างยืนยัน (ตรงป้ายในรายละเอียดของหน้านี้)
    confirmAmountKey: 'approved',
    unit: 'สัญญา',
    search: [{
      k: 'contract',
      label: 'เลขที่สัญญา',
      w: 180
    }, {
      k: 'member',
      label: 'ทะเบียนสมาชิก',
      w: 160
    }, {
      k: 'loanType',
      label: 'ประเภทเงินกู้',
      w: 200,
      options: ['ทั้งหมด', 'สามัญ', 'ฉุกเฉิน', 'พิเศษ']
    }, {
      k: 'from',
      label: 'วันที่เริ่ม',
      w: 170,
      type: 'date'
    }, {
      k: 'to',
      label: 'วันที่สิ้นสุด',
      w: 170,
      type: 'date'
    }],
    cols: [{
      k: 'docNo',
      label: 'เลขที่สัญญา',
      w: 150,
      mono: true
    }, {
      k: 'date',
      label: 'วันที่เริ่มสัญญา',
      w: 140,
      mono: true
    }, {
      k: 'memberCode',
      label: 'ทะเบียน',
      w: 110,
      mono: true
    }, {
      k: 'memberName',
      label: 'ชื่อ-ชื่อสกุล',
      w: 220
    }, {
      k: 'loanType',
      label: 'ประเภทเงินกู้',
      w: 180
    }, {
      k: 'approved',
      label: 'ยอดอนุมัติ',
      w: 130,
      num: true,
      money: true
    }, {
      k: 'remain',
      label: 'ยอดคงเหลือ',
      w: 130,
      num: true,
      money: true
    }, {
      k: 'state',
      label: 'สถานะสัญญา',
      w: 140
    }, {
      k: 'status',
      label: 'สถานะรายการ',
      w: 130,
      pill: true
    }],
    detail: [{
      title: 'ยอดเงินอนุมัติ',
      fields: [{
        label: 'ยอดอนุมัติ',
        k: 'approved',
        money: true
      }, {
        label: 'ยอดรอเบิก',
        k: 'pending',
        money: true
      }, {
        label: 'ยอดคงเหลือ',
        k: 'remain',
        money: true
      }, {
        label: 'สถานะสัญญา',
        k: 'state'
      }]
    }, {
      title: 'รายละเอียดการชำระ',
      fields: [{
        label: 'วันที่เริ่มสัญญา',
        k: 'date',
        mono: true
      }, {
        label: 'งวดทั้งหมด',
        k: 'terms'
      }, {
        label: 'ชำระ/งวด',
        k: 'perTerm',
        money: true
      }, {
        label: 'อัตราดอกเบี้ย',
        k: 'rate'
      }, {
        label: 'ประเภทเงินกู้',
        k: 'loanType'
      }, {
        label: 'หมายเหตุ',
        k: 'note'
      }]
    }],
    sub: {
      title: 'รายการเคลื่อนไหวของสัญญา',
      cols: [{
        k: 'date',
        label: 'วันที่',
        w: 120,
        mono: true
      }, {
        k: 'label',
        label: 'รายการ',
        w: 260
      }, {
        k: 'principal',
        label: 'เงินต้น',
        w: 120,
        num: true,
        money: true
      }, {
        k: 'interest',
        label: 'ดอกเบี้ย',
        w: 120,
        num: true,
        money: true
      }, {
        k: 'remain',
        label: 'คงเหลือ',
        w: 130,
        num: true,
        money: true
      }]
    },
    reasons: ['บันทึกสัญญาผิดสมาชิก', 'ประเภทเงินกู้ไม่ถูกต้อง', 'ยอดอนุมัติไม่ถูกต้อง', 'สมาชิกขอยกเลิกการกู้', 'สัญญาซ้ำในระบบ'],
    rows: [{
      id: 'c1',
      docNo: 'LN-9-0301',
      date: '2026-08-14',
      memberCode: CX_M1.code,
      memberName: CX_M1.name,
      member: CX_M1,
      loanType: '20 สามัญ 33 เท่า',
      approved: 500000,
      pending: 0,
      remain: 486400,
      terms: 120,
      perTerm: 5400,
      rate: '5.25% ต่อปี',
      state: 'ปกติ — ยังไม่ชำระงวดแรก',
      note: '—',
      by: 'เจ้าหน้าที่ตัวอย่าง ค',
      status: 'ปกติ',
      items: [{
        date: '2026-08-14',
        label: 'ตั้งสัญญาเงินกู้',
        principal: 500000,
        interest: 0,
        remain: 500000
      }, {
        date: '2026-08-31',
        label: 'ชำระงวดที่ 1',
        principal: 13600,
        interest: 2100,
        remain: 486400
      }]
    }, {
      id: 'c2',
      docNo: 'LN-9-0302',
      date: '2026-09-01',
      memberCode: CX_M3.code,
      memberName: CX_M3.name,
      member: CX_M3,
      loanType: '10 ฉุกเฉินเงินสด',
      approved: 50000,
      pending: 50000,
      remain: 50000,
      terms: 12,
      perTerm: 4400,
      rate: '5.75% ต่อปี',
      state: 'รอจ่ายเงินกู้',
      note: 'ยังไม่มีการเคลื่อนไหว',
      by: 'เจ้าหน้าที่ตัวอย่าง ค',
      status: 'ปกติ',
      items: [{
        date: '2026-09-01',
        label: 'ตั้งสัญญาเงินกู้',
        principal: 50000,
        interest: 0,
        remain: 50000
      }]
    }]
  },
  'receipt-return': {
    icon: 'receipt',
    title: 'ยกเลิกคืนใบเสร็จ',
    subtitle: 'ประมวลผลและจัดเก็บ · ยกเลิก — ยกเลิกใบปรับปรุง (คืนใบเสร็จ) ที่บันทึกไปแล้ว',
    // ตัวเลือกเฉพาะประเภทนี้ (เรื่อง 10 ชุดที่ 2) · ถอยกลับ = ลบบรรทัดที่ขึ้นต้น reasonRequired / confirmCancel / confirmAmount
    reasonRequired: true,   // เหตุผลเริ่มต้นว่าง ต้องเลือกก่อนกดยกเลิก · BR-PRC-028 · AC-REQ-287-3 `[ข้อเสนอ]`
    confirmCancel: true,    // มีหน้าต่างยืนยันพร้อมผลกระทบก่อนยกเลิก · BR-PRC-028 · AC-REQ-287-2 `[ข้อเสนอ]`
    confirmAmountLabel: 'ยอดปรับปรุง',  // ป้ายยอดเงินในหน้าต่างยืนยัน (ตรงป้ายในรายละเอียดของหน้านี้)
    unit: 'ใบปรับปรุง',
    search: [{
      k: 'member',
      label: 'ทะเบียนสมาชิก',
      w: 160
    }, {
      k: 'docNo',
      label: 'เลขที่ใบปรับปรุง',
      w: 190
    }, {
      k: 'adjType',
      label: 'ประเภทปรับปรุง',
      w: 170,
      options: ['ทั้งหมด', 'MTH — รายเดือน', 'CSH — เงินสด', 'SPC — พิเศษ']
    }, {
      k: 'period',
      label: 'งวดเรียกเก็บ',
      w: 150,
      placeholder: 'ปปปป/ดด'
    }, {
      k: 'from',
      label: 'วันที่เริ่ม',
      w: 170,
      type: 'date'
    }, {
      k: 'to',
      label: 'วันที่สิ้นสุด',
      w: 170,
      type: 'date'
    }],
    cols: [{
      k: 'docNo',
      label: 'เลขที่ใบปรับปรุง',
      w: 170,
      mono: true
    }, {
      k: 'date',
      label: 'วันที่ใบปรับปรุง',
      w: 150,
      mono: true
    }, {
      k: 'period',
      label: 'ประจำเดือน',
      w: 130,
      mono: true
    }, {
      k: 'memberCode',
      label: 'ทะเบียน',
      w: 110,
      mono: true
    }, {
      k: 'memberName',
      label: 'ชื่อ-ชื่อสกุล',
      w: 220
    }, {
      k: 'adjType',
      label: 'ประเภทปรับปรุง',
      w: 150
    }, {
      k: 'amount',
      label: 'ยอดปรับปรุง',
      w: 130,
      num: true,
      money: true
    }, {
      k: 'reasonAdj',
      label: 'เหตุผลที่ปรับปรุง',
      w: 170
    }, {
      k: 'status',
      label: 'สถานะรายการ',
      w: 130,
      pill: true
    }],
    detail: [{
      title: 'รายละเอียดใบปรับปรุง',
      fields: [{
        label: 'เลขที่ใบปรับปรุง',
        k: 'docNo',
        mono: true
      }, {
        label: 'วันที่ใบปรับปรุง',
        k: 'date',
        mono: true
      }, {
        label: 'วันที่รายการ',
        k: 'txnDate',
        mono: true
      }, {
        label: 'ประเภทปรับปรุง',
        k: 'adjType'
      }, {
        label: 'ประจำเดือน',
        k: 'period',
        mono: true
      }, {
        label: 'ยอดปรับปรุง',
        k: 'amount',
        money: true
      }, {
        label: 'เหตุผลที่ปรับปรุง',
        k: 'reasonAdj'
      }, {
        label: 'คืนทั้งใบ',
        k: 'fullReturn'
      }, {
        label: 'ผู้ทำรายการเดิม',
        k: 'by'
      }]
    }],
    sub: {
      title: 'รายการที่ปรับปรุง',
      cols: [{
        k: 'code',
        label: 'รหัส',
        w: 90,
        mono: true
      }, {
        k: 'label',
        label: 'รายการ',
        w: 260
      }, {
        k: 'principal',
        label: 'เงินต้น',
        w: 120,
        num: true,
        money: true
      }, {
        k: 'interest',
        label: 'ดอกเบี้ย',
        w: 120,
        num: true,
        money: true
      }, {
        k: 'total',
        label: 'รวมปรับปรุง',
        w: 130,
        num: true,
        money: true
      }]
    },
    reasons: ['คืนใบเสร็จผิดงวด', 'คืนใบเสร็จผิดสมาชิก', 'ยอดปรับปรุงไม่ถูกต้อง', 'บันทึกใบปรับปรุงซ้ำ'],
    rows: [{
      id: 'a1',
      docNo: 'ADJ69-000712',
      date: '2026-09-14',
      txnDate: '2026-09-14',
      period: '2569/08',
      memberCode: CX_M1.code,
      memberName: CX_M1.name,
      member: CX_M1,
      adjType: 'MTH — รายเดือน',
      amount: 9950,
      reasonAdj: 'ไม่ชำระ',
      fullReturn: 'ไม่คืนทั้งใบ',
      by: 'เจ้าหน้าที่ตัวอย่าง ก',
      status: 'ปกติ',
      items: [{
        code: 'LON',
        label: 'เงินกู้สามัญ LN-9-0301',
        principal: 7800,
        interest: 2150,
        total: 9950
      }]
    }, {
      id: 'a2',
      docNo: 'ADJ69-000733',
      date: '2026-09-14',
      txnDate: '2026-09-14',
      period: '2569/09',
      memberCode: CX_M2.code,
      memberName: CX_M2.name,
      member: CX_M2,
      adjType: 'MTH — รายเดือน',
      amount: 7300,
      reasonAdj: 'ไม่ชำระ',
      fullReturn: 'คืนทั้งใบ',
      by: 'เจ้าหน้าที่ตัวอย่าง ก',
      status: 'ปกติ',
      items: [{
        code: 'SHR',
        label: 'ค่าหุ้นรายเดือน',
        principal: 1500,
        interest: 0,
        total: 1500
      }, {
        code: 'LON',
        label: 'เงินกู้ฉุกเฉิน LN-9-0302',
        principal: 5200,
        interest: 600,
        total: 5800
      }]
    }]
  },
  'loan-payout': {
    icon: 'money',
    title: 'ยกเลิกการจ่ายเงินกู้',
    subtitle: 'ประมวลผลและจัดเก็บ · ยกเลิก — ยกเลิกใบสั่งจ่าย/การจ่ายเงินกู้ที่ทำรายการไปแล้ว',
    // ตัวเลือกเฉพาะประเภทนี้ (ประเภทอื่นไม่มี = ทำงานเหมือนเดิม) · ถอยกลับ = ลบ 3 บรรทัดนี้
    needApprover: true,     // เรื่อง 3 · ต้องมีผู้อนุมัติ (ไม่ใช่ผู้ทำรายการ) ก่อนยกเลิกจริง · BR-PRC-023
    reasonRequired: true,   // เรื่อง 10 · เหตุผลเริ่มต้นว่าง ต้องเลือกก่อนกดยกเลิก · BR-PRC-028
    confirmCancel: true,    // เรื่อง 10 · มีหน้าต่างยืนยันพร้อมผลกระทบ (ถ้าระบบมี ToggleConfirmModal)
    unit: 'รายการ',
    search: [{
      k: 'member',
      label: 'ทะเบียนสมาชิก',
      w: 160
    }, {
      k: 'contract',
      label: 'เลขที่สัญญา',
      w: 170
    }, {
      k: 'payNo',
      label: 'เลขที่จ่าย',
      w: 170
    }, {
      k: 'from',
      label: 'ช่วงวันที่ต้องการยกเลิก (เริ่ม)',
      w: 210,
      type: 'date'
    }, {
      k: 'to',
      label: 'ถึงวันที่',
      w: 170,
      type: 'date'
    }],
    cols: [{
      k: 'docNo',
      label: 'เลขที่จ่าย',
      w: 150,
      mono: true
    }, {
      k: 'date',
      label: 'วันที่จ่าย',
      w: 130,
      mono: true
    }, {
      k: 'contractNo',
      label: 'เลขที่สัญญา',
      w: 140,
      mono: true
    }, {
      k: 'memberCode',
      label: 'ทะเบียน',
      w: 110,
      mono: true
    }, {
      k: 'memberName',
      label: 'ชื่อ-ชื่อสกุล',
      w: 220
    }, {
      k: 'payType',
      label: 'ประเภทเงิน',
      w: 150
    }, {
      k: 'amount',
      label: 'ยอดจ่าย',
      w: 130,
      num: true,
      money: true
    }, {
      k: 'status',
      label: 'สถานะรายการ',
      w: 130,
      pill: true
    }],
    detail: [{
      title: 'จ่ายเงินโดย',
      fields: [{
        label: 'ประเภทเงิน',
        k: 'payType'
      }, {
        label: 'ธนาคาร',
        k: 'bank'
      }, {
        label: 'สาขา',
        k: 'branch'
      }, {
        label: 'เลขที่บัญชี',
        k: 'acct',
        mono: true
      }, {
        label: 'เลขที่เอกสาร',
        k: 'docRef',
        mono: true
      }, {
        label: 'วันที่ทำรายการ',
        k: 'date',
        mono: true
      }, {
        label: 'เลขที่สลิป',
        k: 'slipNo',
        mono: true
      }, {
        label: 'ผู้ทำรายการเดิม',
        k: 'by'
      }]
    }, {
      title: 'รายละเอียดการจ่ายเงิน',
      fields: [{
        label: 'ถอนหุ้นบางส่วน',
        k: 'partialShare'
      }, {
        label: 'วันที่จ่ายเงิน',
        k: 'date',
        mono: true
      }, {
        label: 'ครั้งที่ถอน',
        k: 'withdrawRound'
      }, {
        label: 'ยอดหุ้น',
        k: 'shareAmount',
        money: true
      }, {
        label: 'ยอดหักชำระ',
        k: 'deduct',
        money: true
      }, {
        label: 'ยอดรับเงินสุทธิ',
        k: 'net',
        money: true
      }]
    }],
    sub: {
      title: 'รายการ Slip',
      cols: [{
        k: 'label',
        label: 'รายการ',
        w: 240
      }, {
        k: 'term',
        label: 'งวด',
        w: 80,
        num: true
      }, {
        k: 'principal',
        label: 'ชำระต้น',
        w: 120,
        num: true,
        money: true
      }, {
        k: 'interest',
        label: 'ชำระ ด/บ',
        w: 120,
        num: true,
        money: true
      }, {
        k: 'total',
        label: 'รวมชำระ',
        w: 130,
        num: true,
        money: true
      }, {
        k: 'remain',
        label: 'คงเหลือ',
        w: 130,
        num: true,
        money: true
      }]
    },
    reasons: ['โอนเงินเข้าบัญชีผิด', 'ยอดจ่ายไม่ถูกต้อง', 'สมาชิกขอยกเลิกการรับเงินกู้', 'ธนาคารตีกลับรายการโอน', 'บันทึกจ่ายซ้ำ'],
    rows: [{
      id: 'p1',
      docNo: 'LP69-003877',
      date: '2026-09-03',
      contractNo: 'LN-9-0301',
      memberCode: CX_M1.code,
      memberName: CX_M1.name,
      member: CX_M1,
      payType: 'CBT — โอนธนาคาร',
      bank: 'ธ. กรุงไทย',
      branch: 'สาขา ไปรษณีย์ไทย (กสท)',
      acct: '000-0-00000-0',
      docRef: 'LPD69-003877',
      slipNo: 'SLP-778412',
      amount: 486000,
      partialShare: 'ไม่ถอนหุ้นบางส่วน',
      withdrawRound: '—',
      shareAmount: 0,
      deduct: 14000,
      net: 486000,
      by: 'เจ้าหน้าที่ตัวอย่าง ค',
      status: 'ปกติ',
      items: [{
        label: 'หักหนี้เดิม — เงินกู้ฉุกเฉิน',
        term: 1,
        principal: 12000,
        interest: 2000,
        total: 14000,
        remain: 0
      }]
    }, {
      id: 'p2',
      docNo: 'LP69-003901',
      date: '2026-09-09',
      contractNo: 'LN-9-0302',
      memberCode: CX_M3.code,
      memberName: CX_M3.name,
      member: CX_M3,
      payType: 'CSH — เงินสด',
      bank: '—',
      branch: '—',
      acct: '—',
      docRef: 'LPD69-003901',
      slipNo: 'SLP-778590',
      amount: 50000,
      partialShare: 'ถอนหุ้นบางส่วน',
      withdrawRound: '2',
      shareAmount: 12000,
      deduct: 0,
      net: 62000,
      by: 'เจ้าหน้าที่ตัวอย่าง ค',
      status: 'ปกติ',
      items: []
    }]
  },
  'special-order': {
    icon: 'receipt',
    title: 'ยกเลิกใบสั่งชำระพิเศษ',
    subtitle: 'ประมวลผลและจัดเก็บ · ยกเลิก — ยกเลิกใบสั่งชำระพิเศษที่ออกให้สมาชิกแล้ว',
    // ตัวเลือกเฉพาะประเภทนี้ (เรื่อง 10 ชุดที่ 2) · ถอยกลับ = ลบบรรทัดที่ขึ้นต้น reasonRequired / confirmCancel / confirmAmount
    reasonRequired: true,   // เหตุผลเริ่มต้นว่าง ต้องเลือกก่อนกดยกเลิก · BR-PRC-028 · AC-REQ-287-3 `[ข้อเสนอ]`
    confirmCancel: true,    // มีหน้าต่างยืนยันพร้อมผลกระทบก่อนยกเลิก · BR-PRC-028 · AC-REQ-287-2 `[ข้อเสนอ]`
    confirmAmountLabel: 'ยอดรวมใบสั่ง',  // ป้ายยอดเงินในหน้าต่างยืนยัน (ตรงป้ายในรายละเอียดของหน้านี้)
    unit: 'ใบสั่ง',
    search: [{
      k: 'member',
      label: 'ทะเบียนสมาชิก',
      w: 160
    }, {
      k: 'orderNo',
      label: 'เลขที่ใบสั่ง',
      w: 180
    }, {
      k: 'state',
      label: 'สถานะใบสั่ง',
      w: 170,
      options: ['ทั้งหมด', 'ยังไม่ชำระ', 'ชำระบางส่วน', 'ชำระครบแล้ว']
    }, {
      k: 'from',
      label: 'วันที่เริ่ม',
      w: 170,
      type: 'date'
    }, {
      k: 'to',
      label: 'วันที่สิ้นสุด',
      w: 170,
      type: 'date'
    }],
    cols: [{
      k: 'docNo',
      label: 'เลขที่ใบสั่ง',
      w: 150,
      mono: true
    }, {
      k: 'date',
      label: 'วันที่ใบสั่ง',
      w: 130,
      mono: true
    }, {
      k: 'memberCode',
      label: 'ทะเบียน',
      w: 110,
      mono: true
    }, {
      k: 'memberName',
      label: 'ชื่อ-ชื่อสกุล',
      w: 220
    }, {
      k: 'receiptNo',
      label: 'เลขที่ใบเสร็จ',
      w: 150,
      mono: true
    }, {
      k: 'payKind',
      label: 'ประเภท',
      w: 130
    }, {
      k: 'amount',
      label: 'ยอดรวม',
      w: 130,
      num: true,
      money: true
    }, {
      k: 'state',
      label: 'สถานะใบสั่ง',
      w: 140
    }, {
      k: 'status',
      label: 'สถานะรายการ',
      w: 130,
      pill: true
    }],
    detail: [{
      title: 'รายละเอียดใบสั่งชำระ',
      fields: [{
        label: 'เลขที่ใบสั่ง',
        k: 'docNo',
        mono: true
      }, {
        label: 'วันที่ใบสั่ง',
        k: 'date',
        mono: true
      }, {
        label: 'สถานะรายการ',
        k: 'status'
      }, {
        label: 'ทำรายการโดย',
        k: 'by'
      }, {
        label: 'ยอดรวมใบสั่ง',
        k: 'amount',
        money: true
      }, {
        label: 'สถานะใบสั่ง',
        k: 'state'
      }]
    }],
    sub: {
      title: 'รายการชำระตามใบสั่ง',
      cols: [{
        k: 'label',
        label: 'รายละเอียด',
        w: 260
      }, {
        k: 'term',
        label: 'งวด',
        w: 80,
        num: true
      }, {
        k: 'principal',
        label: 'ต้นเงิน',
        w: 120,
        num: true,
        money: true
      }, {
        k: 'interest',
        label: 'ด/บ',
        w: 120,
        num: true,
        money: true
      }, {
        k: 'total',
        label: 'รวมชำระ',
        w: 130,
        num: true,
        money: true
      }, {
        k: 'remain',
        label: 'ต้นคงเหลือ',
        w: 130,
        num: true,
        money: true
      }]
    },
    reasons: ['ออกใบสั่งผิดสมาชิก', 'ยอดในใบสั่งไม่ถูกต้อง', 'สมาชิกยกเลิกการชำระพิเศษ', 'ใบสั่งหมดอายุ', 'ออกใบสั่งซ้ำ'],
    rows: [{
      id: 'o1',
      docNo: 'SPO69-000155',
      date: '2026-09-11',
      memberCode: CX_M1.code,
      memberName: CX_M1.name,
      member: CX_M1,
      receiptNo: 'RCV69-114560',
      payKind: 'ชำระหนี้บางส่วน',
      amount: 42000,
      state: 'ยังไม่ชำระ',
      by: 'เจ้าหน้าที่ตัวอย่าง ก',
      status: 'ปกติ',
      items: [{
        label: 'เงินกู้สามัญ LN-9-0301 — ชำระพิเศษ',
        term: 1,
        principal: 38000,
        interest: 4000,
        total: 42000,
        remain: 448400
      }]
    }, {
      id: 'o2',
      docNo: 'SPO69-000162',
      date: '2026-09-12',
      memberCode: CX_M4.code,
      memberName: CX_M4.name,
      member: CX_M4,
      receiptNo: '—',
      payKind: 'ปิดบัญชีเงินกู้',
      amount: 154000,
      state: 'ชำระบางส่วน',
      by: 'เจ้าหน้าที่ตัวอย่าง จ',
      status: 'ปกติ',
      items: [{
        label: 'เงินกู้ฉุกเฉิน LN-9-0303 — ปิดบัญชี',
        term: 1,
        principal: 148000,
        interest: 6000,
        total: 154000,
        remain: 0
      }]
    }]
  },
  'special-pay': {
    icon: 'money',
    title: 'ยกเลิกชำระพิเศษ',
    subtitle: 'ประมวลผลและจัดเก็บ · ยกเลิก — ยกเลิกรายการรับชำระพิเศษที่รับเงินไปแล้ว',
    // ตัวเลือกเฉพาะประเภทนี้ (เรื่อง 10 ชุดที่ 2) · ถอยกลับ = ลบบรรทัดที่ขึ้นต้น reasonRequired / confirmCancel / confirmAmount
    reasonRequired: true,   // เหตุผลเริ่มต้นว่าง ต้องเลือกก่อนกดยกเลิก · BR-PRC-028 · AC-REQ-287-3 `[ข้อเสนอ]`
    confirmCancel: true,    // มีหน้าต่างยืนยันพร้อมผลกระทบก่อนยกเลิก · BR-PRC-028 · AC-REQ-287-2 `[ข้อเสนอ]`
    confirmAmountLabel: 'ยอดรับชำระ',  // ป้ายยอดเงินในหน้าต่างยืนยัน (ตรงป้ายในรายละเอียดของหน้านี้)
    unit: 'รายการ',
    search: [{
      k: 'member',
      label: 'ทะเบียนสมาชิก',
      w: 160
    }, {
      k: 'receiptNo',
      label: 'เลขที่ใบเสร็จ',
      w: 180
    }, {
      k: 'orderNo',
      label: 'เลขที่ใบสั่ง',
      w: 170
    }, {
      k: 'channel',
      label: 'ช่องทางรับเงิน',
      w: 180,
      options: ['ทั้งหมด', 'เงินสด', 'โอนธนาคาร', 'เช็ค']
    }, {
      k: 'from',
      label: 'วันที่เริ่ม',
      w: 170,
      type: 'date'
    }, {
      k: 'to',
      label: 'วันที่สิ้นสุด',
      w: 170,
      type: 'date'
    }],
    cols: [{
      k: 'docNo',
      label: 'เลขที่ใบเสร็จ',
      w: 160,
      mono: true
    }, {
      k: 'date',
      label: 'วันที่รับชำระ',
      w: 140,
      mono: true
    }, {
      k: 'orderNo',
      label: 'เลขที่ใบสั่ง',
      w: 150,
      mono: true
    }, {
      k: 'memberCode',
      label: 'ทะเบียน',
      w: 110,
      mono: true
    }, {
      k: 'memberName',
      label: 'ชื่อ-ชื่อสกุล',
      w: 220
    }, {
      k: 'channel',
      label: 'ช่องทางรับเงิน',
      w: 150
    }, {
      k: 'amount',
      label: 'ยอดรับชำระ',
      w: 130,
      num: true,
      money: true
    }, {
      k: 'status',
      label: 'สถานะรายการ',
      w: 130,
      pill: true
    }],
    detail: [{
      title: 'รายละเอียดการรับชำระ',
      fields: [{
        label: 'เลขที่ใบเสร็จ',
        k: 'docNo',
        mono: true
      }, {
        label: 'วันที่รับชำระ',
        k: 'date',
        mono: true
      }, {
        label: 'เลขที่ใบสั่งอ้างอิง',
        k: 'orderNo',
        mono: true
      }, {
        label: 'ช่องทางรับเงิน',
        k: 'channel'
      }, {
        label: 'ธนาคาร / สาขา',
        k: 'bank'
      }, {
        label: 'เลขที่บัญชี',
        k: 'acct',
        mono: true
      }, {
        label: 'ยอดรับชำระ',
        k: 'amount',
        money: true
      }, {
        label: 'ผู้รับเงิน',
        k: 'by'
      }]
    }],
    sub: {
      title: 'รายการที่ตัดชำระ',
      cols: [{
        k: 'label',
        label: 'รายละเอียด',
        w: 260
      }, {
        k: 'term',
        label: 'งวด',
        w: 80,
        num: true
      }, {
        k: 'principal',
        label: 'ชำระต้น',
        w: 120,
        num: true,
        money: true
      }, {
        k: 'interest',
        label: 'ชำระ ด/บ',
        w: 120,
        num: true,
        money: true
      }, {
        k: 'total',
        label: 'รวมชำระ',
        w: 130,
        num: true,
        money: true
      }, {
        k: 'remain',
        label: 'คงเหลือหลังชำระ',
        w: 150,
        num: true,
        money: true
      }]
    },
    reasons: ['รับชำระผิดสมาชิก', 'ยอดรับชำระไม่ถูกต้อง', 'เช็คคืน / โอนไม่สำเร็จ', 'บันทึกรับชำระซ้ำ', 'ยกเลิกตามคำขอสมาชิก'],
    rows: [{
      id: 'y1',
      docNo: 'RCV69-114601',
      date: '2026-09-12',
      orderNo: 'SPO69-000155',
      memberCode: CX_M1.code,
      memberName: CX_M1.name,
      member: CX_M1,
      channel: 'โอนธนาคาร',
      bank: 'ธ. กรุงไทย / สาขา ไปรษณีย์ไทย (กสท)',
      acct: '000-0-00000-0',
      amount: 42000,
      by: 'เจ้าหน้าที่ตัวอย่าง ก',
      status: 'ปกติ',
      items: [{
        label: 'เงินกู้สามัญ LN-9-0301 — ชำระพิเศษ',
        term: 1,
        principal: 38000,
        interest: 4000,
        total: 42000,
        remain: 448400
      }]
    }, {
      id: 'y2',
      docNo: 'RCV69-114622',
      date: '2026-09-13',
      orderNo: 'SPO69-000162',
      memberCode: CX_M4.code,
      memberName: CX_M4.name,
      member: CX_M4,
      channel: 'เงินสด',
      bank: '—',
      acct: '—',
      amount: 154000,
      by: 'เจ้าหน้าที่ตัวอย่าง จ',
      status: 'ปกติ',
      items: [{
        label: 'เงินกู้ฉุกเฉิน LN-9-0303 — ปิดบัญชี',
        term: 1,
        principal: 148000,
        interest: 6000,
        total: 154000,
        remain: 0
      }]
    }]
  }
};

// ─── ข้อมูลสาธิตของต้นแบบ (2026-11-19) ────────────────────────────────────
//  เพิ่มให้ทุกประเภทมี "รายการปกติ" สำหรับทดสอบยกเลิกเพิ่ม 1 รายการ และ "รายการที่ยกเลิกแล้ว" 1 รายการ
//  (ไว้ทดสอบว่ายกเลิกซ้ำไม่ได้) — ใช้สมาชิกตัวอย่างรหัส M-9xxxxx เลขเอกสาร …-9xxxx ตัวเลขสมมติ
//  สร้างโดยคัดลอกโครงจากรายการแรกของแต่ละประเภท จึงมีฟิลด์ครบเท่ารายการเดิม
//  ถอยกลับ = ลบบล็อกนี้ทั้งบล็อก (ถึงบรรทัด "จบข้อมูลสาธิต")
const CX_D1 = cxMember('M-900001', 'สมาชิกตัวอย่าง ก', '00999 หน่วยตัวอย่าง (ข้อมูลสาธิต)', 150000);
const CX_D2 = cxMember('M-900002', 'สมาชิกตัวอย่าง ข', '00999 หน่วยตัวอย่าง (ข้อมูลสาธิต)', 90000);
const CX_DEMO_DOC = {
  'monthly-receipt': ['RCV69-90001', 'RCV69-90002'],
  'share-withdraw': ['SHW69-90001', 'SHW69-90002'],
  'resign': ['RSG69-90001', 'RSG69-90002'],
  'loan-contract': ['LN-9-0901', 'LN-9-0902'],
  'receipt-return': ['ADJ69-90001', 'ADJ69-90002'],
  'loan-payout': ['LP69-90001', 'LP69-90002'],
  'special-order': ['SPO69-90001', 'SPO69-90002'],
  'special-pay': ['RCV69-91001', 'RCV69-91002']
};
Object.keys(CX_DEMO_DOC).forEach(k => {
  const base = CX_TYPES[k].rows[0];
  [0, 1].forEach(n => {
    const mem = n === 0 ? CX_D1 : CX_D2;
    const contractNo = 'LN-9-090' + (n + 1);
    const r = {
      ...base,
      id: 'd' + (n + 1),
      docNo: CX_DEMO_DOC[k][n],
      member: mem,
      memberCode: mem.code,
      memberName: mem.name,
      by: 'สาธิต',
      demo: true,
      status: n === 0 ? 'ปกติ' : 'ยกเลิกแล้ว',
      items: (base.items || []).map(it => ({ ...it, label: (it.label || '').replace(/LN-9-\d+/g, contractNo) }))
    };
    if (base.contractNo) r.contractNo = contractNo;
    if (base.docRef) r.docRef = 'LPD69-9000' + (n + 1);
    if (base.slipNo) r.slipNo = 'SLP-90000' + (n + 1);
    if (base.acct && base.acct !== '—') r.acct = '000-0-9000' + (n + 1) + '-0';
    if (base.approver && base.approver !== '—') r.approver = 'เจ้าหน้าที่ตัวอย่าง';
    if (k === 'special-order' && base.receiptNo && base.receiptNo !== '—') r.receiptNo = CX_DEMO_DOC['special-pay'][n];
    if (k === 'special-pay' && base.orderNo) r.orderNo = CX_DEMO_DOC['special-order'][n];
    CX_TYPES[k].rows.push(r);
  });
});
// ─── จบข้อมูลสาธิต ───────────────────────────────────────────────────────
function cxCell(row, c) {
  const v = row[c.k];
  if (v === undefined || v === null || v === '') return /*#__PURE__*/React.createElement("span", {
    className: "muted"
  }, "\u2014");
  if (c.money) return clMoney(v);
  if (c.k === 'date' || c.k === 'txnDate' || c.k === 'outDate') return window.fmt.date(v);
  return v;
}

// ข้อความในหน้าต่างยืนยันของประเภทที่มี cfg.confirmAmountLabel — ใช้เฉพาะข้อมูลที่หน้านั้นมีอยู่ (ยอด + รายการย่อยก่อน/หลัง + เหตุผล) ไม่เติมผลกระทบนอกเหนือจากนี้
function cxConfirmDetail(sel, cfg, reason, note) {
  const lines = [];
  const amt = Number(sel[cfg.confirmAmountKey || 'amount'] || sel.approved || 0);
  if (amt) lines.push(`${cfg.confirmAmountLabel} ${clMoney(amt)} บาท`);
  const cols = cfg.sub.cols.filter(c => c.k !== 'label' && c.k !== 'code' && c.k !== 'date');
  const beforeAfter = cols.length === 2 && /^before/.test(cols[0].k) && /^after/.test(cols[1].k);
  const val = (it, c) => it[c.k] === undefined || it[c.k] === null || it[c.k] === '' ? '—' : c.money ? clMoney(it[c.k]) : it[c.k];
  const items = sel.items || [];
  lines.push(`ผลต่อรายการที่เกี่ยวข้อง (${cfg.sub.title}):`);
  if (!items.length) lines.push('• ไม่มีรายการย่อย');
  items.forEach(it => {
    lines.push('• ' + it.label + ': ' + (beforeAfter ? `${val(it, cols[0])} → ${val(it, cols[1])}` : cols.map(c => `${c.label} ${val(it, c)}`).join(' · ')));
  });
  lines.push(`เหตุผล: ${reason}${note ? ' — ' + note : ''}`);
  return lines.join('\n');
}

// ─── หน้ายกเลิกแบบใช้ร่วมกันทุกประเภท ─────────────────────────────────
function CancelPage({
  typeKey,
  onToast
}) {
  const {
    useState
  } = React;
  const cfg = CX_TYPES[typeKey];
  const audit = clAudit();
  const [staff, setStaff] = useState(null);
  const [staffErr, setStaffErr] = useState('');
  const [query, setQuery] = useState({});
  const [rows, setRows] = useState(null);
  const [selId, setSelId] = useState('');
  const [reason, setReason] = useState(cfg.reasonRequired ? '' : cfg.reasons[0]);
  const [note, setNote] = useState('');
  const [result, setResult] = useState(null);
  // เฉพาะประเภทที่ cfg.needApprover / cfg.confirmCancel (ยกเลิกการจ่ายเงินกู้) — ประเภทอื่นไม่ใช้ state เหล่านี้
  const [pending, setPending] = useState(null);
  const [approver, setApprover] = useState(null);
  const [rejectNote, setRejectNote] = useState('');
  const [approveErr, setApproveErr] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [history, setHistory] = useState(() => cxHistLoad().filter(h => h.type === typeKey));
  const sel = (rows || []).find(r => r.id === selId) || null;
  const pickStaff = s => {
    setStaff(s);
    setStaffErr('');
    onToast && onToast(`เรียกข้อมูลพนักงาน ${s.code} · ${s.name} เรียบร้อยแล้ว`);
  };
  const clearStaff = () => {
    setStaff(null);
    setRows(null);
    setSelId('');
    setResult(null);
  };
  const search = () => {
    if (!staff) return;
    const q = (query.member || '').trim();
    // รายการที่เคยยกเลิกสำเร็จแล้ว (อยู่ในประวัติ) ต้องขึ้นสถานะ "ยกเลิกแล้ว" เมื่อค้นกลับมา — กดยกเลิกซ้ำไม่ได้ · AC-REQ-287-2 `[ข้อเสนอ]`
    const doneDocs = cxHistLoad().filter(h => h.type === typeKey).map(h => h.docNo);
    const rs = cfg.rows.filter(r => !q || (r.memberCode || '').includes(q) || (r.memberName || '').includes(q)).map(r => doneDocs.includes(r.docNo) ? {
      ...r,
      status: 'ยกเลิกแล้ว'
    } : r).map(r => pending && r.id === pending.sel.id ? {
      ...r,
      status: 'รออนุมัติยกเลิก'
    } : r);
    setRows(rs);
    setSelId(rs.length ? rs[0].id : '');
    setResult(null);
    onToast && onToast(`พบรายการที่ทำไปแล้ว ${rs.length} ${cfg.unit}`);
  };
  // ล้างประวัติยกเลิกที่ทดสอบ (เฉพาะต้นแบบ) — ล้างเฉพาะคีย์ประวัติของหน้านี้ แล้วคืนรายการเป็นสถานะตั้งต้น เพื่อให้ผู้ทดสอบเริ่มใหม่ได้ในคลิกเดียว
  const resetDemoHistory = () => {
    try {
      localStorage.removeItem(CX_HIST_KEY);
    } catch (e) {}
    setHistory([]);
    setResult(null);
    setPending(null);
    setApprover(null);
    setRejectNote('');
    setApproveErr('');
    setConfirmOpen(false);
    if (cfg.reasonRequired) {
      setReason('');
      setNote('');
    }
    if (rows) {
      const q = (query.member || '').trim();
      const rs = cfg.rows.filter(r => !q || (r.memberCode || '').includes(q) || (r.memberName || '').includes(q));
      setRows(rs);
      setSelId(rs.length ? rs[0].id : '');
    }
    onToast && onToast('ล้างประวัติยกเลิกที่ทดสอบแล้ว — รายการกลับเป็นสถานะตั้งต้นของต้นแบบ');
  };
  // ยกเลิกจริง (เดิมคือ doCancel) — รับข้อมูลชุดเดียวกับที่กดยกเลิก; ประเภทที่มีผู้อนุมัติส่ง approver มาด้วย
  const execCancel = job => {
    const {
      sel,
      reason,
      note,
      staff,
      approver
    } = job;
    if (!staff || !sel) return;
    const no = `CX${clBE().toString().slice(-2)}${String(Math.floor(Math.random() * 90000) + 10000)}`;
    const rec = {
      no,
      type: typeKey,
      typeLabel: cfg.title,
      at: new Date().toISOString(),
      docNo: sel.docNo,
      memberCode: sel.memberCode,
      memberName: sel.memberName,
      amount: sel.amount || sel.approved || (cfg.confirmAmountKey ? Number(sel[cfg.confirmAmountKey]) : 0) || 0,
      reason,
      note,
      staff: `${staff.code} · ${staff.name}`,
      ...(approver ? {
        approver: `${approver.code} · ${approver.name}`
      } : {}),
      state: 'ยกเลิกสำเร็จ'
    };
    const all = [rec, ...cxHistLoad()];
    cxHistSave(all);
    setHistory(all.filter(h => h.type === typeKey));
    setRows(rs => rs.map(r => r.id === sel.id ? {
      ...r,
      status: 'ยกเลิกแล้ว'
    } : r));
    setResult(clRun({
      no,
      steps: [{
        label: 'ตรวจสอบสิทธิ์ผู้ทำรายการ',
        total: 1,
        failed: 0
      }, ...(approver ? [{
        label: 'ผู้อนุมัติอนุมัติการยกเลิก',
        total: 1,
        failed: 0
      }] : []), {
        label: `ยกเลิก${cfg.title.replace('ยกเลิก', '')} — ${sel.docNo}`,
        total: 1,
        failed: 0
      }, {
        label: 'ปรับปรุงยอดในทะเบียนที่เกี่ยวข้อง',
        total: (sel.items || []).length || 1,
        failed: 0
      }, {
        label: 'บันทึกบัญชีกลับรายการ',
        total: 1,
        failed: 0
      }]
    }));
    audit && audit.log && audit.log({
      action: 'delete',
      module: `ประมวลผลและจัดเก็บ — ${cfg.title}`,
      target: `${sel.docNo} · ${sel.memberCode} ${sel.memberName}`,
      summary: `${no} · ${cfg.title} · เหตุผล: ${reason}${note ? ' — ' + note : ''} · ผู้ทำรายการ ${staff.code} ${staff.name}${approver ? ` · ผู้อนุมัติ ${approver.code} ${approver.name}` : ''}`
    });
    onToast && onToast(`${cfg.title} ${sel.docNo} เรียบร้อยแล้ว (${no})`);
    // ล้างเหตุผล/รายละเอียด เพื่อให้รายการถัดไปต้องเลือกเหตุผลใหม่ (เฉพาะประเภทที่บังคับเลือกเหตุผล · ประเภทมีผู้อนุมัติล้างไปแล้วตอนส่งขออนุมัติ)
    if (cfg.reasonRequired) {
      setReason('');
      setNote('');
    }
  };
  // ส่งขออนุมัติยกเลิก (เฉพาะ cfg.needApprover) — ยังไม่ยกเลิกจริง ไม่บันทึกประวัติ ไม่ปรับยอด
  const submitForApproval = () => {
    setPending({
      sel,
      reason,
      note,
      staff,
      prevStatus: sel.status
    });
    setApprover(null);
    setRejectNote('');
    setApproveErr('');
    setRows(rs => rs.map(r => r.id === sel.id ? {
      ...r,
      status: 'รออนุมัติยกเลิก'
    } : r));
    setResult(null);
    audit && audit.log && audit.log({
      action: 'update',
      module: `ประมวลผลและจัดเก็บ — ${cfg.title}`,
      target: `${sel.docNo} · ${sel.memberCode} ${sel.memberName}`,
      summary: `ส่งขออนุมัติยกเลิก · เหตุผล: ${reason}${note ? ' — ' + note : ''} · ผู้ทำรายการ ${staff.code} ${staff.name}`
    });
    onToast && onToast(`ส่งขออนุมัติยกเลิก ${sel.docNo} แล้ว — รอผู้อนุมัติ`);
    // ล้างเหตุผล/รายละเอียด เพื่อให้รายการถัดไปต้องเลือกเหตุผลใหม่ (เฉพาะประเภทที่บังคับเลือกเหตุผล)
    if (cfg.reasonRequired) {
      setReason('');
      setNote('');
    }
  };
  // กดปุ่มยกเลิก: ตรวจ → (ถ้ามีหน้าต่างยืนยัน) ถามก่อน → ส่งขออนุมัติ หรือยกเลิกเลย
  const doCancel = () => {
    if (!staff || !sel) return;
    if (sel.status === 'ยกเลิกแล้ว') {
      onToast && onToast('รายการนี้ยกเลิกไปแล้ว');
      return;
    }
    if (cfg.reasonRequired && !reason) return;
    if (cfg.confirmCancel && window.ToggleConfirmModal) {
      setConfirmOpen(true);
      return;
    }
    proceedCancel();
  };
  const proceedCancel = () => {
    if (cfg.needApprover) submitForApproval();else execCancel({
      sel,
      reason,
      note,
      staff
    });
  };
  const approveCancel = () => {
    if (!pending) return;
    if (!approver) {
      setApproveErr('กรุณาเลือกผู้อนุมัติ');
      return;
    }
    if (approver.code === pending.staff.code) {
      setApproveErr('ผู้อนุมัติต้องไม่ใช่ผู้ทำรายการ');
      return;
    }
    const job = {
      ...pending,
      approver
    };
    setPending(null);
    setApprover(null);
    setRejectNote('');
    setApproveErr('');
    execCancel(job);
  };
  const rejectCancel = () => {
    if (!pending) return;
    if (!approver) {
      setApproveErr('กรุณาเลือกผู้อนุมัติ');
      return;
    }
    if (approver.code === pending.staff.code) {
      setApproveErr('ผู้อนุมัติต้องไม่ใช่ผู้ทำรายการ');
      return;
    }
    if (!rejectNote.trim()) {
      setApproveErr('กรุณาระบุสาเหตุที่ไม่อนุมัติ');
      return;
    }
    const p = pending;
    setRows(rs => rs.map(r => r.id === p.sel.id ? {
      ...r,
      status: p.prevStatus
    } : r));
    audit && audit.log && audit.log({
      action: 'reject',
      module: `ประมวลผลและจัดเก็บ — ${cfg.title}`,
      target: `${p.sel.docNo} · ${p.sel.memberCode} ${p.sel.memberName}`,
      summary: `ไม่อนุมัติการยกเลิก · สาเหตุ: ${rejectNote.trim()} · ผู้ทำรายการ ${p.staff.code} ${p.staff.name} · ผู้อนุมัติ ${approver.code} ${approver.name}`
    });
    onToast && onToast(`ไม่อนุมัติการยกเลิก ${p.sel.docNo} — รายการกลับเป็นสถานะเดิม`);
    if (cfg.reasonRequired) {
      setReason('');
      setNote('');
    }
    setPending(null);
    setApprover(null);
    setRejectNote('');
    setApproveErr('');
  };
  const m = sel ? sel.member : null;
  return /*#__PURE__*/React.createElement("div", {
    "data-screen-label": cfg.title
  }, /*#__PURE__*/React.createElement(ClHead, {
    icon: cfg.icon,
    title: cfg.title,
    subtitle: cfg.subtitle,
    actions: /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("button", {
      className: "btn sm",
      onClick: resetDemoHistory,
      title: "ของต้นแบบเท่านั้น — ล้างประวัติการยกเลิกของเมนูยกเลิกทั้ง 8 ประเภทที่คุณทดลองไว้ แล้วเริ่มใหม่"
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "refresh",
      size: 13
    }), " ล้างประวัติยกเลิกที่ทดสอบ (ต้นแบบ)"), /*#__PURE__*/React.createElement("button", {
      className: "btn sm",
      onClick: search,
      disabled: !staff
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "search",
      size: 13
    }), " \u0E04\u0E49\u0E19\u0E2B\u0E32\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23"), /*#__PURE__*/React.createElement("button", {
      className: "btn danger sm",
      onClick: doCancel,
      disabled: !staff || !sel || sel && sel.status === 'ยกเลิกแล้ว' || cfg.reasonRequired && !reason || !!pending
    }, /*#__PURE__*/React.createElement(Icon, {
      name: "close",
      size: 13
    }), cfg.needApprover ? ' \u0E2A\u0E48\u0E07\u0E02\u0E2D\u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34\u0E22\u0E01\u0E40\u0E25\u0E34\u0E01' : " \u0E22\u0E01\u0E40\u0E25\u0E34\u0E01\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23"))
  }), /*#__PURE__*/React.createElement("div", {
    className: "muted",
    style: {
      fontSize: 12,
      margin: '6px 0 10px'
    }
  }, "ข้อมูลสาธิตของต้นแบบ — สมาชิกตัวอย่าง รหัส M-9… เป็นข้อมูลสาธิตสำหรับทดสอบ · พิมพ์ M-900 ในช่องทะเบียนสมาชิกเพื่อค้นเฉพาะรายการสาธิตชุดทดสอบเร็ว"), /*#__PURE__*/React.createElement(ClSec, {
    title: "\u2460 \u0E1C\u0E39\u0E49\u0E17\u0E33\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23 \u2014 \u0E40\u0E23\u0E35\u0E22\u0E01\u0E23\u0E2B\u0E31\u0E2A\u0E1E\u0E19\u0E31\u0E01\u0E07\u0E32\u0E19",
    hint: staff ? undefined : 'ต้องเรียกรหัสพนักงานให้ผ่านก่อน จึงจะค้นหารายการเพื่อยกเลิกได้'
  }, /*#__PURE__*/React.createElement("div", {
    className: "icr-strip"
  }, /*#__PURE__*/React.createElement(PcClFld, {
    label: "\u0E23\u0E2B\u0E31\u0E2A\u0E1E\u0E19\u0E31\u0E01\u0E07\u0E32\u0E19",
    w: 280,
    required: true
  }, /*#__PURE__*/React.createElement(MemberSearchField, {
    member: staff,
    onPick: pickStaff,
    source: window.CX_STAFF,
    showUnit: true,
    showName: false,
    title: "\u0E04\u0E49\u0E19\u0E2B\u0E32\u0E1C\u0E39\u0E49\u0E17\u0E33\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23",
    placeholder: "\u0E04\u0E49\u0E19\u0E2B\u0E32\u0E23\u0E2B\u0E31\u0E2A / \u0E0A\u0E37\u0E48\u0E2D\u0E1E\u0E19\u0E31\u0E01\u0E07\u0E32\u0E19\u2026"
  })), /*#__PURE__*/React.createElement(PcClFld, {
    label: "\u0E0A\u0E37\u0E48\u0E2D\u0E1E\u0E19\u0E31\u0E01\u0E07\u0E32\u0E19",
    grow: true,
    w: 200
  }, /*#__PURE__*/React.createElement(ClRO, {
    value: staff ? staff.name : '',
    placeholder: "(\u0E22\u0E31\u0E07\u0E44\u0E21\u0E48\u0E44\u0E14\u0E49\u0E40\u0E23\u0E35\u0E22\u0E01\u0E23\u0E2B\u0E31\u0E2A\u0E1E\u0E19\u0E31\u0E01\u0E07\u0E32\u0E19)"
  })), /*#__PURE__*/React.createElement(PcClFld, {
    label: "\u0E15\u0E33\u0E41\u0E2B\u0E19\u0E48\u0E07",
    w: 190
  }, /*#__PURE__*/React.createElement(ClRO, {
    value: staff ? staff.position : ''
  })), /*#__PURE__*/React.createElement(PcClFld, {
    label: "\u0E1D\u0E48\u0E32\u0E22/\u0E2A\u0E31\u0E07\u0E01\u0E31\u0E14",
    w: 200
  }, /*#__PURE__*/React.createElement(ClRO, {
    value: staff ? staff.dept : ''
  })), /*#__PURE__*/React.createElement(PcClFld, {
    label: "\u0E2A\u0E34\u0E17\u0E18\u0E34\u0E4C\u0E01\u0E32\u0E23\u0E22\u0E01\u0E40\u0E25\u0E34\u0E01",
    w: 220
  }, /*#__PURE__*/React.createElement(ClRO, {
    value: staff ? staff.level : ''
  })), staff && /*#__PURE__*/React.createElement(PcClFld, {
    label: " ",
    w: 120
  }, /*#__PURE__*/React.createElement("button", {
    className: "btn sm",
    onClick: clearStaff,
    disabled: !!pending
  },/*#__PURE__*/React.createElement(Icon, {
    name: "refresh",
    size: 13
  }), " \u0E40\u0E1B\u0E25\u0E35\u0E48\u0E22\u0E19\u0E1C\u0E39\u0E49\u0E17\u0E33\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23"))), staffErr && /*#__PURE__*/React.createElement("div", {
    className: "sr-error",
    style: {
      marginTop: 10
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "info",
    size: 14
  }), " ", staffErr)), /*#__PURE__*/React.createElement(ClSec, {
    title: "\u2461 \u0E04\u0E49\u0E19\u0E2B\u0E32\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E17\u0E35\u0E48\u0E17\u0E33\u0E44\u0E1B\u0E41\u0E25\u0E49\u0E27",
    style: {
      marginTop: 12
    }
  }, /*#__PURE__*/React.createElement("div", {
    className: "icr-strip"
  }, cfg.search.map(f => /*#__PURE__*/React.createElement(PcClFld, {
    key: f.k,
    label: f.label,
    w: f.w
  }, f.options ? /*#__PURE__*/React.createElement("select", {
    className: "l2-select",
    value: query[f.k] || f.options[0],
    disabled: !staff,
    onChange: e => setQuery(q => ({
      ...q,
      [f.k]: e.target.value
    }))
  }, f.options.map(o => /*#__PURE__*/React.createElement("option", {
    key: o
  }, o))) : /*#__PURE__*/React.createElement("input", {
    className: "l2-input",
    type: f.type || 'text',
    value: query[f.k] || '',
    disabled: !staff,
    placeholder: f.placeholder || '',
    onChange: e => setQuery(q => ({
      ...q,
      [f.k]: e.target.value
    }))
  }))), /*#__PURE__*/React.createElement(PcClFld, {
    label: " ",
    w: 130
  }, /*#__PURE__*/React.createElement("button", {
    className: "btn primary sm",
    onClick: search,
    disabled: !staff
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "search",
    size: 13
  }), " \u0E04\u0E49\u0E19\u0E2B\u0E32"))), rows && /*#__PURE__*/React.createElement("div", {
    className: "table-wrap",
    style: {
      marginTop: 12,
      overflowX: 'auto'
    }
  }, /*#__PURE__*/React.createElement("table", {
    className: "tbl",
    style: {
      fontSize: 12.5
    }
  }, /*#__PURE__*/React.createElement("thead", null, /*#__PURE__*/React.createElement("tr", null, /*#__PURE__*/React.createElement("th", {
    style: {
      width: 44
    }
  }), cfg.cols.map(c => /*#__PURE__*/React.createElement("th", {
    key: c.k,
    className: c.num ? 'num' : '',
    style: {
      minWidth: c.w
    }
  }, c.label)))), /*#__PURE__*/React.createElement("tbody", null, rows.length === 0 && /*#__PURE__*/React.createElement("tr", null, /*#__PURE__*/React.createElement("td", {
    colSpan: cfg.cols.length + 1,
    className: "muted",
    style: {
      textAlign: 'center',
      padding: 18
    }
  }, "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25")), rows.map(r => /*#__PURE__*/React.createElement("tr", {
    key: r.id,
    className: r.id === selId ? 'selected' : '',
    onClick: () => {
      setSelId(r.id);
      setResult(null);
      if (cfg.reasonRequired) { setReason(''); setNote(''); } // เหตุผลเลือกต่อรายการ
    },
    style: {
      cursor: 'pointer'
    }
  }, /*#__PURE__*/React.createElement("td", null, /*#__PURE__*/React.createElement("input", {
    type: "radio",
    checked: r.id === selId,
    onChange: () => {
      setSelId(r.id);
      setResult(null);
      if (cfg.reasonRequired) { setReason(''); setNote(''); } // เหตุผลเลือกต่อรายการ
    }
  })), cfg.cols.map(c => /*#__PURE__*/React.createElement("td", {
    key: c.k,
    className: (c.num ? 'num ' : '') + (c.mono ? 'mono' : '')
  }, c.pill ? /*#__PURE__*/React.createElement("span", {
    className: 'pill ' + (r[c.k] === 'ยกเลิกแล้ว' ? 'bad' : r[c.k] === 'รออนุมัติยกเลิก' ? 'warn' : 'ok')
  }, r[c.k]) : cxCell(r, c))))))))), sel && /*#__PURE__*/React.createElement(ClSec, {
    title: "\u2462 \u0E23\u0E32\u0E22\u0E25\u0E30\u0E40\u0E2D\u0E35\u0E22\u0E14\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E17\u0E35\u0E48\u0E40\u0E25\u0E37\u0E2D\u0E01",
    style: {
      marginTop: 12
    }
  }, /*#__PURE__*/React.createElement("div", {
    className: "icr-strip"
  }, /*#__PURE__*/React.createElement(PcClFld, {
    label: "\u0E17\u0E30\u0E40\u0E1A\u0E35\u0E22\u0E19",
    w: 140
  }, /*#__PURE__*/React.createElement(ClRO, {
    value: m ? m.code : sel.memberCode,
    mono: true
  })), /*#__PURE__*/React.createElement(PcClFld, {
    label: "\u0E0A\u0E37\u0E48\u0E2D-\u0E0A\u0E37\u0E48\u0E2D\u0E2A\u0E01\u0E38\u0E25",
    grow: true,
    w: 220
  }, /*#__PURE__*/React.createElement(ClRO, {
    value: m ? m.name : sel.memberName
  })), /*#__PURE__*/React.createElement(PcClFld, {
    label: "\u0E17\u0E38\u0E19\u0E40\u0E23\u0E37\u0E2D\u0E19\u0E2B\u0E38\u0E49\u0E19",
    w: 160
  }, /*#__PURE__*/React.createElement(ClRO, {
    value: m ? clMoney(m.shares) : '',
    num: true,
    mono: true
  })), /*#__PURE__*/React.createElement(PcClFld, {
    label: "\u0E2B\u0E19\u0E48\u0E27\u0E22/\u0E2A\u0E31\u0E07\u0E01\u0E31\u0E14",
    grow: true,
    w: 220
  }, /*#__PURE__*/React.createElement(ClRO, {
    value: m ? m.unit : ''
  }))), cfg.detail.map(g => /*#__PURE__*/React.createElement("div", {
    key: g.title
  }, /*#__PURE__*/React.createElement("div", {
    className: "section-head",
    style: {
      marginTop: 16
    }
  }, /*#__PURE__*/React.createElement("span", {
    className: "head-bar"
  }), /*#__PURE__*/React.createElement("h3", null, g.title)), /*#__PURE__*/React.createElement("div", {
    className: "icr-strip"
  }, g.fields.map(f => /*#__PURE__*/React.createElement(PcClFld, {
    key: f.label,
    label: f.label,
    w: f.w || 190
  }, /*#__PURE__*/React.createElement(ClRO, {
    value: f.money ? clMoney(sel[f.k]) : f.mono && f.k.includes('ate') ? window.fmt.date(sel[f.k]) : sel[f.k],
    mono: f.mono,
    num: f.money
  })))))), cfg.sub && /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("div", {
    className: "section-head",
    style: {
      marginTop: 16
    }
  }, /*#__PURE__*/React.createElement("span", {
    className: "head-bar"
  }), /*#__PURE__*/React.createElement("h3", null, cfg.sub.title)), /*#__PURE__*/React.createElement("div", {
    className: "table-wrap",
    style: {
      marginTop: 8,
      overflowX: 'auto'
    }
  }, /*#__PURE__*/React.createElement("table", {
    className: "tbl",
    style: {
      fontSize: 12.5
    }
  }, /*#__PURE__*/React.createElement("thead", null, /*#__PURE__*/React.createElement("tr", null, cfg.sub.cols.map(c => /*#__PURE__*/React.createElement("th", {
    key: c.k,
    className: c.num ? 'num' : '',
    style: {
      minWidth: c.w
    }
  }, c.label)))), /*#__PURE__*/React.createElement("tbody", null, (sel.items || []).length === 0 && /*#__PURE__*/React.createElement("tr", null, /*#__PURE__*/React.createElement("td", {
    colSpan: cfg.sub.cols.length,
    className: "muted",
    style: {
      textAlign: 'center',
      padding: 16
    }
  }, "\u0E44\u0E21\u0E48\u0E21\u0E35\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E22\u0E48\u0E2D\u0E22")), (sel.items || []).map((it, i) => /*#__PURE__*/React.createElement("tr", {
    key: i
  }, cfg.sub.cols.map(c => /*#__PURE__*/React.createElement("td", {
    key: c.k,
    className: (c.num ? 'num ' : '') + (c.mono ? 'mono' : '')
  }, cxCell(it, c)))))))))), sel && /*#__PURE__*/React.createElement(ClSec, {
    title: "\u2463 \u0E40\u0E2B\u0E15\u0E38\u0E1C\u0E25\u0E01\u0E32\u0E23\u0E22\u0E01\u0E40\u0E25\u0E34\u0E01",
    style: {
      marginTop: 12
    },
    hint: "\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E17\u0E35\u0E48\u0E22\u0E01\u0E40\u0E25\u0E34\u0E01\u0E08\u0E30\u0E16\u0E39\u0E01\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01\u0E43\u0E19 Audit Trail \u0E1E\u0E23\u0E49\u0E2D\u0E21\u0E23\u0E2B\u0E31\u0E2A\u0E1E\u0E19\u0E31\u0E01\u0E07\u0E32\u0E19\u0E1C\u0E39\u0E49\u0E17\u0E33\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23"
  }, /*#__PURE__*/React.createElement("div", {
    className: "icr-strip"
  }, /*#__PURE__*/React.createElement(PcClFld, {
    label: "\u0E2A\u0E32\u0E40\u0E2B\u0E15\u0E38\u0E17\u0E35\u0E48\u0E22\u0E01\u0E40\u0E25\u0E34\u0E01",
    w: 280,
    required: true
  }, /*#__PURE__*/React.createElement("select", {
    className: "l2-select",
    value: reason,
    disabled: !!pending,
    onChange: e => setReason(e.target.value)
  }, cfg.reasonRequired && /*#__PURE__*/React.createElement("option", {
    value: ""
  }, "— เลือกเหตุผล —"), cfg.reasons.map(o => /*#__PURE__*/React.createElement("option", {
    key: o
  }, o)))), /*#__PURE__*/React.createElement(PcClFld, {
    label: "\u0E23\u0E32\u0E22\u0E25\u0E30\u0E40\u0E2D\u0E35\u0E22\u0E14\u0E40\u0E1E\u0E34\u0E48\u0E21\u0E40\u0E15\u0E34\u0E21",
    grow: true,
    w: 280
  }, /*#__PURE__*/React.createElement("input", {
    className: "l2-input",
    value: note,
    disabled: !!pending,
    onChange: e => setNote(e.target.value),
    placeholder: "\u0E23\u0E30\u0E1A\u0E38\u0E23\u0E32\u0E22\u0E25\u0E30\u0E40\u0E2D\u0E35\u0E22\u0E14\u0E1B\u0E23\u0E30\u0E01\u0E2D\u0E1A\u0E01\u0E32\u0E23\u0E22\u0E01\u0E40\u0E25\u0E34\u0E01"
  })), /*#__PURE__*/React.createElement(PcClFld, {
    label: "\u0E1C\u0E39\u0E49\u0E17\u0E33\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E22\u0E01\u0E40\u0E25\u0E34\u0E01",
    w: 220
  }, /*#__PURE__*/React.createElement(ClRO, {
    value: staff ? `${staff.code} · ${staff.name}` : ''
  })), /*#__PURE__*/React.createElement(PcClFld, {
    label: " ",
    w: 150
  }, /*#__PURE__*/React.createElement("button", {
    className: "btn danger sm",
    onClick: doCancel,
    disabled: sel.status === 'ยกเลิกแล้ว' || cfg.reasonRequired && !reason || !!pending
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "close",
    size: 13
  }), cfg.needApprover ? ' \u0E2A\u0E48\u0E07\u0E02\u0E2D\u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34\u0E22\u0E01\u0E40\u0E25\u0E34\u0E01' : " \u0E22\u0E37\u0E19\u0E22\u0E31\u0E19\u0E01\u0E32\u0E23\u0E22\u0E01\u0E40\u0E25\u0E34\u0E01"))), sel.status === 'ยกเลิกแล้ว' && /*#__PURE__*/React.createElement("div", {
    className: "dn-status-alert warn",
    style: {
      marginTop: 10
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "info",
    size: 15
  }), /*#__PURE__*/React.createElement("span", null, "รายการนี้ยกเลิกไปแล้ว — ยกเลิกซ้ำไม่ได้"))), pending && /*#__PURE__*/React.createElement(ClSec, {
    title: "\u2464 \u0E23\u0E2D\u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34\u0E01\u0E32\u0E23\u0E22\u0E01\u0E40\u0E25\u0E34\u0E01",
    style: {
      marginTop: 12
    },
    hint: "\u0E1C\u0E39\u0E49\u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34\u0E15\u0E49\u0E2D\u0E07\u0E40\u0E1B\u0E47\u0E19\u0E40\u0E08\u0E49\u0E32\u0E2B\u0E19\u0E49\u0E32\u0E17\u0E35\u0E48\u0E04\u0E19\u0E2D\u0E37\u0E48\u0E19\u0E17\u0E35\u0E48\u0E44\u0E21\u0E48\u0E43\u0E0A\u0E48\u0E1C\u0E39\u0E49\u0E17\u0E33\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23 \u00B7 \u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34\u0E04\u0E23\u0E31\u0E49\u0E07\u0E40\u0E14\u0E35\u0E22\u0E27\u0E08\u0E1A \u0E44\u0E21\u0E48\u0E15\u0E49\u0E2D\u0E07\u0E02\u0E2D\u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34\u0E0B\u0E49\u0E33 \u00B7 \u0E2A\u0E34\u0E17\u0E18\u0E34\u0E4C\u0E1C\u0E39\u0E49\u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34\u0E23\u0E2D\u0E01\u0E33\u0E2B\u0E19\u0E14"
  }, /*#__PURE__*/React.createElement("div", {
    className: "dn-status-alert warn",
    style: {
      marginTop: 4
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "info",
    size: 15
  }), /*#__PURE__*/React.createElement("span", null, `\u0E04\u0E33\u0E02\u0E2D\u0E22\u0E01\u0E40\u0E25\u0E34\u0E01 ${pending.sel.docNo} \u0E23\u0E2D\u0E1C\u0E39\u0E49\u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34 \u2014 \u0E22\u0E31\u0E07\u0E44\u0E21\u0E48\u0E21\u0E35\u0E01\u0E32\u0E23\u0E22\u0E01\u0E40\u0E25\u0E34\u0E01\u0E41\u0E25\u0E30\u0E22\u0E31\u0E07\u0E44\u0E21\u0E48\u0E1B\u0E23\u0E31\u0E1A\u0E22\u0E2D\u0E14\u0E43\u0E14 \u0E46 \u0E08\u0E19\u0E01\u0E27\u0E48\u0E32\u0E08\u0E30\u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34`)), /*#__PURE__*/React.createElement("div", {
    className: "icr-strip",
    style: {
      marginTop: 10
    }
  }, /*#__PURE__*/React.createElement(PcClFld, {
    label: "\u0E40\u0E25\u0E02\u0E17\u0E35\u0E48\u0E08\u0E48\u0E32\u0E22",
    w: 160
  }, /*#__PURE__*/React.createElement(ClRO, {
    value: pending.sel.docNo,
    mono: true
  })), /*#__PURE__*/React.createElement(PcClFld, {
    label: "\u0E17\u0E30\u0E40\u0E1A\u0E35\u0E22\u0E19 \u00B7 \u0E0A\u0E37\u0E48\u0E2D-\u0E0A\u0E37\u0E48\u0E2D\u0E2A\u0E01\u0E38\u0E25",
    grow: true,
    w: 240
  }, /*#__PURE__*/React.createElement(ClRO, {
    value: `${pending.sel.memberCode} ${pending.sel.memberName}`
  })), /*#__PURE__*/React.createElement(PcClFld, {
    label: "\u0E22\u0E2D\u0E14\u0E08\u0E48\u0E32\u0E22",
    w: 150
  }, /*#__PURE__*/React.createElement(ClRO, {
    value: clMoney(pending.sel.amount || pending.sel.approved || 0),
    num: true,
    mono: true
  })), /*#__PURE__*/React.createElement(PcClFld, {
    label: "\u0E40\u0E2B\u0E15\u0E38\u0E1C\u0E25\u0E17\u0E35\u0E48\u0E22\u0E01\u0E40\u0E25\u0E34\u0E01",
    grow: true,
    w: 220
  }, /*#__PURE__*/React.createElement(ClRO, {
    value: pending.reason + (pending.note ? ' \u2014 ' + pending.note : '')
  })), /*#__PURE__*/React.createElement(PcClFld, {
    label: "\u0E1C\u0E39\u0E49\u0E17\u0E33\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23",
    w: 220
  }, /*#__PURE__*/React.createElement(ClRO, {
    value: `${pending.staff.code} \u00B7 ${pending.staff.name}`
  }))), /*#__PURE__*/React.createElement("div", {
    className: "section-head",
    style: {
      marginTop: 16
    }
  }, /*#__PURE__*/React.createElement("span", {
    className: "head-bar"
  }), /*#__PURE__*/React.createElement("h3", null, "\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E17\u0E35\u0E48\u0E08\u0E30\u0E16\u0E39\u0E01\u0E01\u0E25\u0E31\u0E1A\u0E40\u0E21\u0E37\u0E48\u0E2D\u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34")), /*#__PURE__*/React.createElement("div", {
    className: "table-wrap",
    style: {
      marginTop: 8,
      overflowX: 'auto'
    }
  }, /*#__PURE__*/React.createElement("table", {
    className: "tbl",
    style: {
      fontSize: 12.5
    }
  }, /*#__PURE__*/React.createElement("thead", null, /*#__PURE__*/React.createElement("tr", null, cfg.sub.cols.map(c => /*#__PURE__*/React.createElement("th", {
    key: c.k,
    className: c.num ? 'num' : '',
    style: {
      minWidth: c.w
    }
  }, c.label)))), /*#__PURE__*/React.createElement("tbody", null, (pending.sel.items || []).length === 0 && /*#__PURE__*/React.createElement("tr", null, /*#__PURE__*/React.createElement("td", {
    colSpan: cfg.sub.cols.length,
    className: "muted",
    style: {
      textAlign: 'center',
      padding: 16
    }
  }, "\u0E44\u0E21\u0E48\u0E21\u0E35\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E22\u0E48\u0E2D\u0E22")), (pending.sel.items || []).map((it, i) => /*#__PURE__*/React.createElement("tr", {
    key: i
  }, cfg.sub.cols.map(c => /*#__PURE__*/React.createElement("td", {
    key: c.k,
    className: (c.num ? 'num ' : '') + (c.mono ? 'mono' : '')
  }, cxCell(it, c)))))))), /*#__PURE__*/React.createElement("div", {
    className: "icr-strip",
    style: {
      marginTop: 12
    }
  }, /*#__PURE__*/React.createElement(PcClFld, {
    label: "\u0E1C\u0E39\u0E49\u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34",
    w: 280,
    required: true
  }, /*#__PURE__*/React.createElement(MemberSearchField, {
    member: approver,
    onPick: s => {
      setApprover(s);
      setApproveErr('');
    },
    source: (window.CX_STAFF || []).filter(s => s.code !== pending.staff.code),
    showUnit: true,
    showName: false,
    title: "\u0E04\u0E49\u0E19\u0E2B\u0E32\u0E1C\u0E39\u0E49\u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34",
    placeholder: "\u0E04\u0E49\u0E19\u0E2B\u0E32\u0E23\u0E2B\u0E31\u0E2A / \u0E0A\u0E37\u0E48\u0E2D\u0E1C\u0E39\u0E49\u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34\u2026"
  })), /*#__PURE__*/React.createElement(PcClFld, {
    label: "\u0E2A\u0E32\u0E40\u0E2B\u0E15\u0E38\u0E17\u0E35\u0E48\u0E44\u0E21\u0E48\u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34 (\u0E01\u0E23\u0E2D\u0E01\u0E40\u0E21\u0E37\u0E48\u0E2D\u0E01\u0E14\u0E44\u0E21\u0E48\u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34)",
    grow: true,
    w: 280
  }, /*#__PURE__*/React.createElement("input", {
    className: "l2-input",
    value: rejectNote,
    onChange: e => {
      setRejectNote(e.target.value);
      setApproveErr('');
    },
    placeholder: "\u0E23\u0E30\u0E1A\u0E38\u0E2A\u0E32\u0E40\u0E2B\u0E15\u0E38\u0E17\u0E35\u0E48\u0E44\u0E21\u0E48\u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34"
  })), /*#__PURE__*/React.createElement(PcClFld, {
    label: " ",
    w: 230
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 8
    }
  }, /*#__PURE__*/React.createElement("button", {
    className: "btn primary sm",
    onClick: approveCancel
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "check",
    size: 13
  }), " \u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34"), /*#__PURE__*/React.createElement("button", {
    className: "btn danger sm",
    onClick: rejectCancel
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "close",
    size: 13
  }), " \u0E44\u0E21\u0E48\u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34")))), approveErr && /*#__PURE__*/React.createElement("div", {
    className: "sr-error",
    style: {
      marginTop: 10
    }
  }, /*#__PURE__*/React.createElement(Icon, {
    name: "info",
    size: 14
  }), " ", approveErr)), confirmOpen && sel && window.ToggleConfirmModal && /*#__PURE__*/React.createElement(window.ToggleConfirmModal, {
    next: false,
    title: cfg.needApprover ? '\u0E22\u0E37\u0E19\u0E22\u0E31\u0E19\u0E2A\u0E48\u0E07\u0E02\u0E2D\u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34\u0E22\u0E01\u0E40\u0E25\u0E34\u0E01' : '\u0E22\u0E37\u0E19\u0E22\u0E31\u0E19\u0E01\u0E32\u0E23\u0E22\u0E01\u0E40\u0E25\u0E34\u0E01',
    subtitle: `${sel.docNo} \u00B7 ${sel.memberCode} ${sel.memberName}`,
    detail: cfg.confirmAmountLabel ? cxConfirmDetail(sel, cfg, reason, note) : `\u0E22\u0E2D\u0E14\u0E08\u0E48\u0E32\u0E22 ${clMoney(sel.amount || sel.approved || 0)} \u0E1A\u0E32\u0E17\n\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E17\u0E35\u0E48\u0E08\u0E30\u0E16\u0E39\u0E01\u0E01\u0E25\u0E31\u0E1A: ${(sel.items || []).length ? sel.items.map(it => it.label).join(', ') : '\u0E44\u0E21\u0E48\u0E21\u0E35\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E22\u0E48\u0E2D\u0E22'}\n\u0E40\u0E2B\u0E15\u0E38\u0E1C\u0E25: ${reason}${note ? ' \u2014 ' + note : ''}` + (cfg.needApprover ? '\n\u0E22\u0E31\u0E07\u0E44\u0E21\u0E48\u0E22\u0E01\u0E40\u0E25\u0E34\u0E01\u0E08\u0E23\u0E34\u0E07\u0E08\u0E19\u0E01\u0E27\u0E48\u0E32\u0E1C\u0E39\u0E49\u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34\u0E08\u0E30\u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34' : ''),
    cancelLabel: 'กลับไปแก้ไข',
    confirmLabel: cfg.needApprover ? '\u0E2A\u0E48\u0E07\u0E02\u0E2D\u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34' : '\u0E22\u0E37\u0E19\u0E22\u0E31\u0E19\u0E22\u0E01\u0E40\u0E25\u0E34\u0E01',
    onCancel: () => setConfirmOpen(false),
    onConfirm: () => {
      setConfirmOpen(false);
      proceedCancel();
    }
  }), /*#__PURE__*/React.createElement(ClResult, {
    result: result,
    unit: cfg.unit
  }), history.length > 0 && /*#__PURE__*/React.createElement(ClSec, {
    title: `รายการที่ยกเลิกไปแล้ว (${history.length} ${cfg.unit})`,
    style: {
      marginTop: 12
    }
  }, /*#__PURE__*/React.createElement("div", {
    className: "table-wrap",
    style: {
      marginTop: 10,
      overflowX: 'auto'
    }
  }, /*#__PURE__*/React.createElement("table", {
    className: "tbl",
    style: {
      fontSize: 12.5
    }
  }, /*#__PURE__*/React.createElement("thead", null, /*#__PURE__*/React.createElement("tr", null, /*#__PURE__*/React.createElement("th", {
    style: {
      width: 56
    }
  }, "\u0E25\u0E33\u0E14\u0E31\u0E1A"), /*#__PURE__*/React.createElement("th", {
    style: {
      minWidth: 140
    }
  }, "\u0E40\u0E25\u0E02\u0E17\u0E35\u0E48\u0E01\u0E32\u0E23\u0E22\u0E01\u0E40\u0E25\u0E34\u0E01"), /*#__PURE__*/React.createElement("th", {
    style: {
      minWidth: 150
    }
  }, "\u0E40\u0E2D\u0E01\u0E2A\u0E32\u0E23\u0E17\u0E35\u0E48\u0E22\u0E01\u0E40\u0E25\u0E34\u0E01"), /*#__PURE__*/React.createElement("th", {
    style: {
      minWidth: 110
    }
  }, "\u0E17\u0E30\u0E40\u0E1A\u0E35\u0E22\u0E19"), /*#__PURE__*/React.createElement("th", {
    style: {
      minWidth: 200
    }
  }, "\u0E0A\u0E37\u0E48\u0E2D-\u0E0A\u0E37\u0E48\u0E2D\u0E2A\u0E01\u0E38\u0E25"), /*#__PURE__*/React.createElement("th", {
    className: "num",
    style: {
      minWidth: 130
    }
  }, "\u0E08\u0E33\u0E19\u0E27\u0E19\u0E40\u0E07\u0E34\u0E19"), /*#__PURE__*/React.createElement("th", {
    style: {
      minWidth: 200
    }
  }, "\u0E2A\u0E32\u0E40\u0E2B\u0E15\u0E38\u0E17\u0E35\u0E48\u0E22\u0E01\u0E40\u0E25\u0E34\u0E01"), /*#__PURE__*/React.createElement("th", {
    style: {
      minWidth: 190
    }
  }, "\u0E1C\u0E39\u0E49\u0E17\u0E33\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23"), /*#__PURE__*/React.createElement("th", {
    style: {
      minWidth: 120
    }
  }, "\u0E2A\u0E16\u0E32\u0E19\u0E30"))), /*#__PURE__*/React.createElement("tbody", null, history.map((h, i) => /*#__PURE__*/React.createElement("tr", {
    key: h.no
  }, /*#__PURE__*/React.createElement("td", {
    className: "num mono"
  }, i + 1), /*#__PURE__*/React.createElement("td", {
    className: "mono"
  }, h.no), /*#__PURE__*/React.createElement("td", {
    className: "mono"
  }, h.docNo), /*#__PURE__*/React.createElement("td", {
    className: "mono"
  }, h.memberCode), /*#__PURE__*/React.createElement("td", null, h.memberName), /*#__PURE__*/React.createElement("td", {
    className: "num mono"
  }, clMoney(h.amount)), /*#__PURE__*/React.createElement("td", null, h.reason, h.note ? ` — ${h.note}` : ''), /*#__PURE__*/React.createElement("td", null, h.staff, h.approver ? ` (อนุมัติโดย ${h.approver})` : ''),/*#__PURE__*/React.createElement("td", null, /*#__PURE__*/React.createElement("span", {
    className: "pill ok"
  }, h.state)))))))));
}
function CancelShareWithdrawPage({
  onToast
}) {
  return /*#__PURE__*/React.createElement(CancelPage, {
    typeKey: "share-withdraw",
    onToast: onToast
  });
}
function PcxCancelMonthlyReceiptPage({
  onToast
}) {
  return /*#__PURE__*/React.createElement(CancelPage, {
    typeKey: "monthly-receipt",
    onToast: onToast
  });
}
function CancelReceiptReturnPage({
  onToast
}) {
  return /*#__PURE__*/React.createElement(CancelPage, {
    typeKey: "receipt-return",
    onToast: onToast
  });
}
function CancelLoanPayoutPage({
  onToast
}) {
  return /*#__PURE__*/React.createElement(CancelPage, {
    typeKey: "loan-payout",
    onToast: onToast
  });
}
// ─── ระบบรวม: คงชื่อหน้าจอเดิมไว้ให้ route ของระบบรวมเรียกใช้ ─────────────
//  (src/431 ใช้ CancelLoanContractPage / CancelSpecialOrderPage / CancelSpecialPayPage /
//   CancelResignPage ที่ #loan/cancel-* และ src/456 ใช้ CancelMonthlyReceiptPage)
function CancelMonthlyReceiptPage({ onToast }) {
  return React.createElement(CancelPage, { typeKey: "monthly-receipt", onToast: onToast });
}
function CancelResignPage({ onToast }) {
  return React.createElement(CancelPage, { typeKey: "resign", onToast: onToast });
}
function CancelLoanContractPage({ onToast }) {
  return React.createElement(CancelPage, { typeKey: "loan-contract", onToast: onToast });
}
function CancelSpecialOrderPage({ onToast }) {
  return React.createElement(CancelPage, { typeKey: "special-order", onToast: onToast });
}
function CancelSpecialPayPage({ onToast }) {
  return React.createElement(CancelPage, { typeKey: "special-pay", onToast: onToast });
}
// ─── 2026-11-19 · ชื่อเฉพาะของระบบประมวลผล (ไม่ซ้ำกับหน้าของระบบสินเชื่อ) ──────────
//  ระบบรวมมีฟังก์ชันชื่อ CancelResignPage / CancelLoanContractPage / CancelSpecialOrderPage /
//  CancelSpecialPayPage อีกชุดในไฟล์ของระบบสินเชื่อ (src/149–151 · โหลดแบบ text/babel) ซึ่งทับชุดข้างบนนี้
//  ทำให้เมนูประมวลผลเปิดฟอร์มของระบบสินเชื่อ (ผู้ใช้ตรวจพบ 2026-11-19) — เมนูประมวลผลใช้ชื่อด้านล่างแทน (ดู src/456)
//  ไม่แตะเมนูระบบสินเชื่อ ซึ่งยังเรียกชื่อเดิม
function PrcCancelResignPage({ onToast }) {
  return React.createElement(CancelPage, { typeKey: "resign", onToast: onToast });
}
function PrcCancelLoanContractPage({ onToast }) {
  return React.createElement(CancelPage, { typeKey: "loan-contract", onToast: onToast });
}
function PrcCancelSpecialOrderPage({ onToast }) {
  return React.createElement(CancelPage, { typeKey: "special-order", onToast: onToast });
}
function PrcCancelSpecialPayPage({ onToast }) {
  return React.createElement(CancelPage, { typeKey: "special-pay", onToast: onToast });
}
