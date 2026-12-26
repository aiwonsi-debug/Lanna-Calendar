import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  getLannaDate,
  getDirections,
  getSongkranLabel,
  getDailyRituals,
  LannaCalcResult,
} from '../utils/lannaCalc';
import { monthChips, flagKalaYoks } from '../utils/dayLabels';
import './elder.css';

/* ============================================================
   ปฏิทินล้านนา ฉบับผู้สูงอายุ (สาขา elder-ui เท่านั้น)
   โครงหน้าตามภาพจำลองที่ผู้ใช้อนุมัติ 27 ธ.ค. 2569
   ข้อมูลและกฎเนื้อหาชุดเดียวกับสาขา dispatch-design ทุกประการ:
   - ตัวอักษรใหญ่ ปุ่มและช่องวันพื้นที่แตะใหญ่ ปรับขนาดตัวอักษรได้และบันทึกค่าไว้
   - ใช้คำว่า "วันศีล" ไม่ใช้ "วันพระ" ป้ายเต็มคำบรรทัดละป้าย ไม่มีจุลภาค
   - ไม่มีเครื่องหมายทวิภาคคั่นป้ายกับคำอธิบาย ป้ายตัวหนา คำอธิบายน้ำหนักปกติ
   - ไม่แต่งคำตัดสินสรุปที่ไม่มีในตำรา
   - ตัดป้ายวันหล่มหลวงและวันมหามัจจุออก แสดงวันมัจจุพร้อมคำอธิบาย
   - เกณฑ์วันดีตามกฎที่ถอดจากรายการสรุปปฏิทิน มช. ที่ผู้ใช้ยอมรับ
   - ชื่อผีตามวงจรฉบับวัดพระธาตุลำปางหลวงเป็นมาตรฐานเดียว
   - คำอธิบายเฉพาะข้อความที่มีที่มา
   ============================================================ */

const toArabicDigits = (value: string | number) =>
  value
    .toString()
    .replace(/[๐-๙]/g, (char) => String('๐๑๒๓๔๕๖๗๘๙'.indexOf(char)));

const THAI_DAYS = ['อาทิตย์', 'จันทร์', 'อังคาร', 'พุธ', 'พฤหัสบดี', 'ศุกร์', 'เสาร์'];
const THAI_DAYS_SHORT = ['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส'];
const THAI_MONTHS = [
  'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
  'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม',
];

const sameDay = (a: Date, b: Date) =>
  a.getDate() === b.getDate() && a.getMonth() === b.getMonth() && a.getFullYear() === b.getFullYear();

/* พจนานุกรมคำอธิบายชุดเดียวกับสาขา dispatch-design */
const DITHI_DESC: Record<string, string> = {
  'นันทาดิถี': 'ควรสร้างบ้านเรือนวิหาร ศาลา ขุดสระน้ำ หล่อพระพุทธรูปสร้างพระธาตุ ออกเดินทางไปค้าขายยกยอมหาเถระสังฆราช ราชาภิเษกพระมหากษัตริย์ ตัดช่อและตุงไชยดีมาก',
  'ภัทราดิถี': 'คนส่งศุภสารการทูตส่งบ่าวสาวแต่งงาน ดำหัว ล้างทำความสะอาดเครื่องประดับ ย้ายที่อยู่ แกะสลักเขียนภาพ ตัดไม้ทำเรือนเข้าอยู่บ้าน ตั้งชื่อยศนามศักดิ์ ดีมาก',
  'ภัททราดิถี': 'คนส่งศุภสารการทูตส่งบ่าวสาวแต่งงาน ดำหัว ล้างทำความสะอาดเครื่องประดับ ย้ายที่อยู่ แกะสลักเขียนภาพ ตัดไม้ทำเรือนเข้าอยู่บ้าน ตั้งชื่อยศนามศักดิ์ ดีมาก',
  'ไชยาดิถี': 'ควรเริ่มสร้างอาวุธยกทัพ เจรจาความเมือง เลี้ยงหมู่ทหาร เรียนศิลปศาสตร์วิชาคุณก่อสร้างเมืองใหม่ ทำความสะอาดอาวุธ ทำรั้ว',
  'ปุณณาดิถี': 'ควรนำเข้าใหม่ขึ้นสู่ยุ้งฉาง นำคนใช้มาอยู่บ้าน พระสงฆ์เริ่มเรียนพระธรรมคัมภีร์ต่าง ๆ สร้างเวียงวัง เพิ่มนาม แต่งตั้งอำมาตย์ข้าราชการ เริ่มเรียนเวทมนต์คาถา',
  'ริตตาดิถี': 'ควรสร้างสวนทำไร่นา ปลูกต้นไม้ สร้างถนนหนทาง ทำแก้วแหวนมิ่งมงคล ตัดเสื้อผ้าทำขวัญสู่ขวัญตัดผมเข้าเฝ้าเจ้านาย',
  'ริทธาดิถี': 'ควรสร้างสวนทำไร่นา ปลูกต้นไม้ สร้างถนนหนทาง ทำแก้วแหวนมิ่งมงคล ตัดเสื้อผ้าทำขวัญสู่ขวัญตัดผมเข้าเฝ้าเจ้านาย',
};

const SITTHI_DESC: Record<string, string> = {
  'อมฤตโชค': 'ให้ผลดีมหาศาล มีความอุดมสมบูรณ์ และอายุยืนยาว เหมาะสำหรับงานมงคลทุกชนิด โดยเฉพาะการทำพิธีเพื่อความยั่งยืน',
  'อมริสสโชค': 'ให้ผลดีมหาศาล มีความอุดมสมบูรณ์ และอายุยืนยาว เหมาะสำหรับงานมงคลทุกชนิด โดยเฉพาะการทำพิธีเพื่อความยั่งยืน',
  'มหาสิทธิโชค': 'ให้ผลดีมหาศาล เหมาะสำหรับงานมงคลทุกประการ การเริ่มต้นใหม่ การเปิดกิจการ หรือการทำพิธีใหญ่',
  'สิทธิโชค': 'ให้ผลสำเร็จสมปรารถนา เหมาะสำหรับงานมงคลทั่วไป การติดต่อเจรจา และการทำงานที่ต้องการความราบรื่น',
  'ชัยโชค': 'ให้ผลทางชัยชนะ การแข่งขัน การเอาชนะอุปสรรค เหมาะสำหรับงานที่ต้องใช้ความกล้าหาญหรือการชิงชัย',
  'ไชยโชค': 'ให้ผลทางชัยชนะ การแข่งขัน การเอาชนะอุปสรรค เหมาะสำหรับงานที่ต้องใช้ความกล้าหาญหรือการชิงชัย',
  'ราชาโชค': 'ให้ผลทางบารมี เกียรติยศ การได้รับการอุปถัมภ์จากผู้ใหญ่ เหมาะสำหรับงานที่เกี่ยวกับยศถาบรรดาศักดิ์',
};

function fahMeaning(fah: number): string {
  if ([2, 4, 5, 6].includes(fah)) return 'ทำการสิ่งใดจักได้ดี อยู่ดีมีสุข พรั่งพร้อมด้วยยศสมบัติ';
  if (fah === 3 || fah === 7) return 'ระวัง ไฟจักไหม้หรือประสบอุบัติเหตุ เสียทรัพย์สิน';
  return 'ไม่เป็นมงคล อย่าทำพิธีหรือกิจกรรมสำคัญ';
}

/* กฎวันดีตามรายการสรุปปฏิทิน มช. ที่ผู้ใช้ยอมรับ (26 พ.ย. 2569) ชุดเดียวกับสาขา dispatch:
   วันดี = ไม่ใช่วันร้าย (วันเสีย วันไหม้ วันมัจจุ วันวอดวาย) และมีสิทธิโชค
   หรือดิถีตรงดิถีประจำวันในสัปดาห์ หรือเป็นวันพญาวัน */
const DOW_DITHI: Record<number, string> = {
  2: 'ไชยาดิถี',
  3: 'ภัททราดิถี',
  4: 'ปุณณาดิถี',
  5: 'นันทาดิถี',
  6: 'ริทธาดิถี',
};
function isWanDee(r: LannaCalcResult): boolean {
  if (r.isSia || r.isMai || r.isMachu || r.isWodwai) return false;
  if (r.sitthiList.length > 0) return true;
  if (r.isPhayaWan) return true;
  const want = DOW_DITHI[r.date.getDay()];
  return want !== undefined && r.panjaDithi === want;
}

/* ขั้นมาตรวัด: 0 วันเสีย 1 วันปกติ 2 วันดี วันเสียมาก่อนเสมอ */
function gaugeStep(r: LannaCalcResult): number {
  if (r.isSia) return 0;
  if (isWanDee(r)) return 2;
  return 1;
}

/* ตารางผีกินมาตรฐานเดียวตามคำสั่งผู้ใช้: ยึดฉบับวัดพระธาตุลำปางหลวง
   (ปฏิทินล้านนา โหรา-ปากเล้ม พ.ศ. 2569 ศูนย์วัฒนธรรมศึกษา มทร.ล้านนา)
   วงจรสัตว์ 10 ชนิดเรียงตามดิถี ผี คน ไก่ เป็ด หมา หมู วัว ควาย ม้า ช้าง
   ข้อความประกอบเป็นข้อความเดิมของสัตว์ชนิดนั้นจากตารางผีกิ๋นเดิมของแอพ
   เลือกข้อความของข้างเดียวกัน ส่วนวัวมีข้อความเดียวใช้ทั้งสองข้าง
   ชุดเดียวกับสาขา dispatch-design ไม่มีการแต่งข้อความใหม่ */
const PHI_KIN_ANIMAL: Record<'ออก' | 'แรม', string[]> = {
  'ออก': ['', 'ผี', 'คน', 'ไก่', 'เป็ด', 'หมา', 'หมู', 'วัว', 'ควาย', 'ม้า', 'ช้าง', 'ผี', 'คน', 'ไก่', 'เป็ด', 'หมา'],
  'แรม': ['', 'หมู', 'วัว', 'ควาย', 'ม้า', 'ช้าง', 'ผี', 'คน', 'ไก่', 'เป็ด', 'หมา', 'หมู', 'วัว', 'ควาย', 'ม้า', 'ช้าง'],
};
const PHI_KIN_TEXT: Record<'ออก' | 'แรม', Record<string, string>> = {
  'ออก': {
    'ผี': 'ผีกิ๋นผี: บ่ดีเสียผี',
    'คน': 'ผีกิ๋นคน: บ่ดีฮับเอาคนเข้าบ้าน',
    'ไก่': 'ผีกิ๋นไก่: บ่ดีซื้อไก่ บ่ดีกิ๋นไก่',
    'เป็ด': 'ผีกิ๋นเป็ด: บ่ดีซื้อเป็ด บ่ดีกิ๋นเป็ด',
    'หมา': 'ผีกิ๋นหมา: บ่ดีเอาหมาเข้าบ้าน',
    'หมู': 'ผีกิ๋นหมู: บ่ดีซื้อหมูมาเลี้ยง บ่ดีกิ๋นจิ๊นหมู',
    'วัว': 'ผีกิ๋นงัว: บ่ดีซื้องัวมาเลี้ยง บ่ดีกิ๋นจิ๊นงัว',
    'ควาย': 'ผีกิ๋นควาย: บ่ดีซื้อควาย บ่ดีกิ๋นเนื้อควาย',
    'ม้า': 'ผีกิ๋นม้า: บ่ดีซื้อม้ามาขี่มาเลี้ยง',
    'ช้าง': 'ผีกิ๋นจ๊าง: บ่ดีซื้อจ๊าง',
  },
  'แรม': {
    'ผี': 'ผีกิ๋นผี: บ่ดีเสียผี เอาศพไปเสีย',
    'คน': 'ผีกิ๋นคน: บ่ดีฮับเอาคนเข้าบ้าน',
    'ไก่': 'ผีกิ๋นไก่: บ่ดีซื้อไก่ กิ๋นจิ๊นไก่',
    'เป็ด': 'ผีกิ๋นเป็ด: บ่ดีซื้อเป็ด กิ๋นจิ๊นเป็ด',
    'หมา': 'ผีกิ๋นหมา: บ่ดีเอาหมาเข้าบ้าน',
    'หมู': 'ผีกิ๋นหมู: บ่ดีซื้อหมู กิ๋นจิ๊นหมู',
    'วัว': 'ผีกิ๋นงัว: บ่ดีซื้องัวมาเลี้ยง บ่ดีกิ๋นจิ๊นงัว',
    'ควาย': 'ผีกิ๋นควาย: บ่ดีซื้อควายและกิ๋นจิ๊นควาย',
    'ม้า': 'ผีกิ๋นม้า: บ่ดีซื้อม้าเข้าบ้าน มาขี่',
    'ช้าง': 'ผีกิ๋นจ๊าง: ผีกิ๋นจ๊างเข้าบ้าน',
  },
};

const UBAKONG_GRID = [
  [4, 0, -1, 0, 1],
  [1, 4, 0, -1, 0],
  [0, 1, 4, 0, -1],
  [-1, 0, 1, 4, 0],
  [0, -1, 0, 1, 4],
  [4, 0, -1, 0, 1],
  [1, 4, 0, -1, 0],
];
const UBAKONG_LABELS = ['เช้า', 'สาย', 'เที่ยง', 'บ่าย', 'เย็น'];

const ritualIsBad = (description: string) =>
  ['ไม่', 'ห้าม', 'เสีย', 'ภัย', 'ศัตรู', 'ฉิบหาย', 'ทุกข์', 'ตาย'].some((t) => description.includes(t));

const chipColor = (kind: string) =>
  kind === 'sin'
    ? 'var(--el-sin-strong)'
    : kind === 'bad'
      ? 'var(--el-bad-strong)'
      : kind === 'good'
        ? 'var(--el-good-strong)'
        : 'var(--el-neutral-strong)';

/* ขนาดตัวอักษร: ฐาน 18px ค่าเริ่มต้นขยาย 1.1 เท่า ปรับได้ 0.9 ถึง 1.6 เท่า
   บันทึกใน localStorage เปิดใหม่คงขนาดเดิม */
const FONT_KEY = 'lanna-elder-font-scale';
const FONT_MIN = 0.9;
const FONT_MAX = 1.6;
const FONT_STEP = 0.1;
function loadFontScale(): number {
  try {
    const raw = window.localStorage.getItem(FONT_KEY);
    const value = raw ? parseFloat(raw) : NaN;
    if (Number.isFinite(value)) return Math.min(FONT_MAX, Math.max(FONT_MIN, value));
  } catch {
    /* localStorage ใช้ไม่ได้ ใช้ค่าเริ่มต้น */
  }
  return 1.1;
}

export default function ElderApp() {
  const today = useMemo(() => {
    const t = new Date();
    return new Date(t.getFullYear(), t.getMonth(), t.getDate());
  }, []);
  /* เปิดครั้งแรกเลือกวันปัจจุบันเสมอ */
  const [selectedDate, setSelectedDate] = useState<Date>(today);
  const [fontScale, setFontScale] = useState<number>(() => loadFontScale());
  const topRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(FONT_KEY, String(fontScale));
    } catch {
      /* บันทึกไม่ได้ ไม่กระทบการใช้งาน */
    }
  }, [fontScale]);

  const info = useMemo(() => getLannaDate(selectedDate), [selectedDate]);
  const kalaYoks = useMemo(() => (info ? flagKalaYoks(info) : []), [info]);
  /* ป้ายประจำวันและคำอธิบายที่มีที่มา ชุดเดียวกับสาขา dispatch:
     หัวเรียงหมอนจากตำราบทที่ 14 หน้า 33 ไหม้/วอดวาย/มัจจุจากหมายเหตุท้าย
     ปฏิทินล้านนา 2569 ฉบับ มช. วันมหามัจจุและวันหล่มหลวงไม่แสดงตามคำสั่งผู้ใช้ */
  const flagLabels = useMemo(() => {
    if (!info) return [] as { text: string; kind: string; desc?: string }[];
    const out: { text: string; kind: string; desc?: string }[] = [];
    if (info.isMai)
      out.push({ text: 'วันไหม้', kind: 'bad', desc: 'เป็นวันแห่งความหายนะ ไม่เหมาะกับงานมงคลใดๆ' });
    if (info.isWodwai)
      out.push({ text: 'วันวอดวาย', kind: 'bad', desc: 'เป็นวันแห่งความหายนะ ไม่เหมาะกับงานมงคลใดๆ' });
    if (info.isMahaMachu || info.isMachu)
      out.push({ text: 'วันมัจจุ', kind: 'bad', desc: 'เป็นวันแห่งความตาย ไม่เหมาะกับงานมงคลใดๆ' });
    if (info.isHuaRiangMon)
      out.push({
        text: 'หัวเรียงหมอน',
        kind: 'neutral',
        desc: 'แต่งงานสมรสดีนักแล ต้องเลือกให้ได้ในวันหัวเรียงหมอน จึงจะอยู่ด้วยกันยืนยาวนานและราบรื่น',
      });
    return out;
  }, [info]);
  const directions = useMemo(() => getDirections(selectedDate.getDay()), [selectedDate]);
  const rituals = useMemo(() => getDailyRituals(selectedDate.getDay()), [selectedDate]);

  const monthCells = useMemo(() => {
    const y = selectedDate.getFullYear();
    const m = selectedDate.getMonth();
    const daysInMonth = new Date(y, m + 1, 0).getDate();
    const firstDow = new Date(y, m, 1).getDay();
    const cells: ({ date: Date; info: LannaCalcResult | null } | null)[] = [];
    for (let i = 0; i < firstDow; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      const date = new Date(y, m, d);
      cells.push({ date, info: getLannaDate(date) });
    }
    while (cells.length % 7 !== 0) cells.push(null);
    return cells;
  }, [selectedDate]);

  const stepMonth = (n: number) => {
    setSelectedDate(new Date(selectedDate.getFullYear(), selectedDate.getMonth() + n, 1));
  };
  const stepDay = (n: number) => {
    setSelectedDate(new Date(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate() + n));
  };
  const selectDay = (date: Date) => {
    setSelectedDate(date);
    requestAnimationFrame(() => {
      topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };
  const goToday = () => selectDay(today);

  const isToday = sameDay(selectedDate, today);
  const monthTitle = `${THAI_MONTHS[selectedDate.getMonth()]} ${selectedDate.getFullYear() + 543}`;
  const headerYear = info
    ? toArabicDigits(`ปี${info.lannaYear.zodiacLanna} (ปี${info.lannaYear.zodiacThai}) จ.ศ. ${info.cs}`)
    : '';
  /* บรรทัดวันที่เต็มตามภาพจำลอง ไม่มีเครื่องหมายทวิภาค */
  const dateLine = toArabicDigits(
    `${isToday ? 'วันนี้ ' : ''}วัน${THAI_DAYS[selectedDate.getDay()]}ที่ ${selectedDate.getDate()} ${THAI_MONTHS[selectedDate.getMonth()]} พ.ศ. ${selectedDate.getFullYear() + 543}`,
  );

  /* คำทำนาย: แยกหัวข้อออกจากข้อความที่ตัวคั่นแรก หัวข้อตัวหนา ไม่มีทวิภาค
     ตัดวงเล็บออกจากหัวข้อตอนแสดงผล ชื่อสัตว์ยึดวงจรลำปางหลวงมาตรฐานเดียว
     ชุดเดียวกับสาขา dispatch-design */
  const fortuneLines = useMemo(() => {
    if (!info) return [] as { head: string; rest: string }[];
    const out: { head: string; rest: string }[] = [];
    const splitHead = (text: string) => {
      const i = text.indexOf(':');
      if (i < 0) return { head: text.replace(/[()]/g, ''), rest: '' };
      return { head: text.slice(0, i).replace(/[()]/g, ''), rest: text.slice(i + 1).trimStart() };
    };
    const animal = PHI_KIN_ANIMAL[info.phase]?.[info.lunarDay];
    if (info.wanMuai) {
      const muai = animal
        ? info.wanMuai.replace(/\(ผีกิน[^)]+\)/, `(ผีกิน${animal})`)
        : info.wanMuai;
      out.push(splitHead(`วัน${muai}`));
    }
    const phiKinText = animal ? PHI_KIN_TEXT[info.phase]?.[animal] : undefined;
    if (phiKinText) out.push(splitHead(phiKinText));
    else if (info.wanPhiKin) out.push(splitHead(info.wanPhiKin));
    return out;
  }, [info]);

  const step = info ? gaugeStep(info) : 1;
  const gaugeLabels = ['วันเสีย', 'วันปกติ', 'วันดี'];

  return (
    <div className="el-root" style={{ fontSize: `${18 * fontScale}px` }}>
      <header className="el-header">
        <div className="el-header-title">ปฏิทินล้านนา</div>
        <div className="el-header-sub">ฉบับผู้สูงอายุ</div>
      </header>

      <main className="el-paper" ref={topRef}>
        {/* แถบเดือน: ชื่อเดือนและบรรทัดปี ไม่มีลูกศรเลื่อนเดือนตามคำสั่งเดิมของผู้ใช้ */}
        <div className="el-monthbar">
          <div className="el-monthbar-title">{toArabicDigits(monthTitle)}</div>
          <div className="el-monthbar-year">{headerYear}</div>
        </div>

        {info && (
          <>
            {/* ลูกศรเลื่อนวันขนาบบรรทัดวันที่และบรรทัดจันทรคติ เลื่อนทีละ 1 วันข้ามเดือนได้ */}
            <div className="el-daynav">
              <button className="el-daynav-btn" onClick={() => stepDay(-1)} aria-label="วันก่อนหน้า">&lt;</button>
              <div className="el-daynav-center">
                <div className="el-dateline">{dateLine}</div>
                <div className="el-lunarline">
                  <span style={{ whiteSpace: 'nowrap' }}>{toArabicDigits(`${info.phase} ${info.lunarDay} ค่ำ`)}</span>{' '}
                  <span style={{ whiteSpace: 'nowrap' }}>{toArabicDigits(`เดือน${info.lannaMonthName}${info.isSin ? ' วันศีล' : ''}`)}</span>
                </div>
              </div>
              <button className="el-daynav-btn" onClick={() => stepDay(1)} aria-label="วันถัดไป">&gt;</button>
            </div>

            {/* มาตรวัดสามขั้นแบบแถบสี ขั้นที่ตรงกับวันนี้เน้นชัด */}
            <div className="el-gauge" aria-label={`มาตรวัดวันนี้ ${gaugeLabels[step]}`}>
              {gaugeLabels.map((label, i) => (
                <div key={label} className={`el-gauge-cell step-${i}${i === step ? ' active' : ''}`}>
                  <div className="el-gauge-label">{label}</div>
                  <div className="el-gauge-bar" />
                </div>
              ))}
            </div>

            <section className="el-section">
              <h2 className="el-section-title">ชื่อวันและกิจกรรมประจำวัน</h2>
              <div className="el-rituals">
                {rituals.map((r, i) => (
                  <div key={i} className="el-ritual-row">
                    <span>{toArabicDigits(r.title)}</span>
                    <b style={{ color: ritualIsBad(r.description) ? 'var(--el-bad-strong)' : 'var(--el-good-strong)' }}>
                      {toArabicDigits(r.description)}
                    </b>
                  </div>
                ))}
              </div>
            </section>

            <section className="el-section">
              <h2 className="el-section-title">ข้อมูลประจำวัน</h2>
              <div className="el-topics">
                <div className="el-topic" style={{ color: '#1d4ed8', background: '#e3edfd' }}>
                  <b>วันไท</b>{' '}
                  <span style={{ whiteSpace: 'nowrap' }}>{toArabicDigits(`วัน${info.wanThai}`)}</span>
                  {info.wanThaiDesc && info.wanThaiDesc !== '-' ? <> {toArabicDigits(info.wanThaiDesc)}</> : null}
                </div>
                <div className="el-topic" style={{ color: '#7e22ce', background: '#f1e6fd' }}>
                  <b>เก้ากอง</b>{' '}
                  <span style={{ whiteSpace: 'nowrap' }}>{toArabicDigits(info.kaoKong)}</span>
                  {info.kaoKongDesc && info.kaoKongDesc !== '-' ? <> {toArabicDigits(info.kaoKongDesc)}</> : null}
                </div>
                <div className="el-topic" style={{ color: '#0f766e', background: '#dcf2ec' }}>
                  <b>ดิถี</b>{' '}
                  <span style={{ whiteSpace: 'nowrap' }}>{toArabicDigits(info.panjaDithi)}</span>
                  {DITHI_DESC[info.panjaDithi] ? <> {DITHI_DESC[info.panjaDithi]}</> : null}
                </div>
                <div className="el-topic" style={{ color: '#8a5a00', background: '#fdf0d3' }}>
                  <b>ฟ้าตีแส่ง</b>{' '}
                  <span style={{ whiteSpace: 'nowrap' }}>{toArabicDigits(`เศษ ${info.fahTeeSang}`)}</span>{' '}
                  {fahMeaning(info.fahTeeSang)}
                </div>
              </div>
            </section>

            <section className="el-section">
              <h2 className="el-section-title">โชคและฤกษ์</h2>
              {kalaYoks.map((ky, i) => (
                <p key={i} className="el-entry" style={{ color: ky.isGood ? 'var(--el-good-strong)' : 'var(--el-bad-strong)' }}>
                  <b>{toArabicDigits(ky.name)}</b> {toArabicDigits(ky.meaning)}
                </p>
              ))}
              {flagLabels.map((f) => (
                <p key={f.text} className="el-entry" style={{ color: chipColor(f.kind) }}>
                  <b>{toArabicDigits(f.text)}</b>
                  {f.desc && <span style={{ fontWeight: 400 }}> {toArabicDigits(f.desc)}</span>}
                </p>
              ))}
              {info.sitthiList.map((s) =>
                SITTHI_DESC[s] ? (
                  <p key={s} className="el-entry" style={{ color: 'var(--el-good-strong)' }}>
                    <b>{toArabicDigits(`วัน${s}`)}</b> {toArabicDigits(SITTHI_DESC[s])}
                  </p>
                ) : null,
              )}
              <div className="el-dirboxes">
                <div className="el-dirbox good">
                  ทิศศรี (มงคล)<br />
                  <b>{toArabicDigits(directions.sri)}</b>
                </div>
                <div className="el-dirbox bad">
                  กาลกิณี (ห้าม)<br />
                  <b>{toArabicDigits(directions.ka)}</b>
                </div>
              </div>
            </section>

            <section className="el-section">
              <h2 className="el-section-title">ฤกษ์เดินทาง อุบากอง</h2>
              <div className="el-ubakong">
                {UBAKONG_LABELS.map((label, i) => {
                  const score = UBAKONG_GRID[selectedDate.getDay()][i];
                  const cls = score === 4 ? 'good' : score === 1 || score === -1 ? 'bad' : 'normal';
                  const sym = score === 4 ? '••••' : score === 1 ? '•' : score === -1 ? '×' : '๐';
                  const color = score === 4 ? 'var(--el-good-strong)' : score === 1 || score === -1 ? 'var(--el-bad-strong)' : 'var(--el-neutral-strong)';
                  return (
                    <div key={i} className={`el-ubakong-cell ${cls}`}>
                      {label}
                      <br />
                      <span className="el-ubakong-sym" style={{ color }}>{sym}</span>
                    </div>
                  );
                })}
              </div>
              <div className="el-ubakong-legend">
                <span>•••• = ดีมาก</span>
                <span>• = ดี/รีบไป</span>
                <span>๐ = ปกติ</span>
                <span>× = ห้ามไป</span>
              </div>
            </section>

            {fortuneLines.length > 0 && (
              <section className="el-section">
                <h2 className="el-section-title">คำทำนาย</h2>
                {fortuneLines.map((line, i) => (
                  <p key={i} className="el-entry">
                    <b>{toArabicDigits(line.head)}</b>
                    {line.rest ? <> {toArabicDigits(line.rest)}</> : null}
                  </p>
                ))}
              </section>
            )}

            {/* ตารางเดือน: หัวตารางสีน้ำเงินเข้ม ลูกศรเลื่อนเดือนและปุ่มวันนี้ */}
            <section className="el-section">
              <div className="el-gridbar">
                <button className="el-gridbar-btn" onClick={() => stepMonth(-1)} aria-label="เดือนก่อนหน้า">&lt;</button>
                <div className="el-gridbar-title">{toArabicDigits(monthTitle)}</div>
                <button className="el-gridbar-btn" onClick={() => stepMonth(1)} aria-label="เดือนถัดไป">&gt;</button>
              </div>
              {!isToday && (
                <button className="el-today-btn" onClick={goToday}>กลับไปวันนี้</button>
              )}
              <div className="el-monthgrid">
                {THAI_DAYS_SHORT.map((label, i) => (
                  <div key={i} className="el-monthgrid-head">{label}</div>
                ))}
                {monthCells.map((cell, idx) => {
                  if (!cell || !cell.info) return <div key={idx} className="el-cell-empty" />;
                  const { date, info: ci } = cell;
                  const cellToday = sameDay(date, today);
                  const cellSelected = sameDay(date, selectedDate);
                  /* monthChips เป็นฟังก์ชันร่วมกับแอพหลัก ห้ามแก้ที่ต้นทาง:
                     สาขานี้ไม่แสดงวันหล่มหลวงและวันมหามัจจุ และตัดสินวันดีด้วยกฎ มช.
                     จึงแทนค่าเฉพาะตอนขอป้ายของสาขานี้ แบบเดียวกับสาขา dispatch */
                  const chips = monthChips({
                    ...ci,
                    isLomLuang: false,
                    isMachu: ci.isMachu || ci.isMahaMachu,
                    isMahaMachu: false,
                  }).filter((c) => c.text !== 'วันดี');
                  if (isWanDee(ci)) chips.push({ text: 'วันดี', kind: 'good' });
                  const festival = getSongkranLabel(date);
                  return (
                    <button
                      key={idx}
                      className={`el-cell${cellSelected ? ' selected' : ''}`}
                      onClick={() => selectDay(date)}
                      aria-label={toArabicDigits(`วันที่ ${date.getDate()}${cellToday ? ' วันนี้' : ''}`)}
                      aria-pressed={cellSelected}
                    >
                      <span className={`el-cell-num${cellToday ? ' today' : ''}`}>
                        {toArabicDigits(date.getDate())}
                      </span>
                      {chips.map((c, i) => (
                        <span key={i} className="el-cell-label" style={{ color: chipColor(c.kind) }}>
                          {c.text}
                        </span>
                      ))}
                      {festival && (
                        <span className="el-cell-label" style={{ color: 'var(--el-neutral-strong)' }}>
                          {festival}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
              <div className="el-colophon">
                ข้อมูลคำนวณจากสูตรปฏิทินล้านนา ฉบับวัดธาตุคำและมหาวิทยาลัยเชียงใหม่
              </div>
            </section>
          </>
        )}
      </main>

      {/* แถบล่างคงที่: ลดขนาดตัวอักษร วันนี้ เพิ่มขนาดตัวอักษร */}
      <nav className="el-bottombar" aria-label="แถบเครื่องมือ">
        <button
          className="el-bottom-btn"
          onClick={() => setFontScale((s) => Math.max(FONT_MIN, Math.round((s - FONT_STEP) * 10) / 10))}
          disabled={fontScale <= FONT_MIN}
          aria-label="ลดขนาดตัวอักษร"
        >
          <span className="el-bottom-btn-big">ก-</span>
          <span>ลดขนาด</span>
        </button>
        <button className="el-bottom-btn" onClick={goToday} aria-label="กลับไปวันนี้">
          <span className="el-bottom-btn-big">วันนี้</span>
          <span>หน้าแรก</span>
        </button>
        <button
          className="el-bottom-btn"
          onClick={() => setFontScale((s) => Math.min(FONT_MAX, Math.round((s + FONT_STEP) * 10) / 10))}
          disabled={fontScale >= FONT_MAX}
          aria-label="เพิ่มขนาดตัวอักษร"
        >
          <span className="el-bottom-btn-big">ก+</span>
          <span>เพิ่มขนาด</span>
        </button>
      </nav>
    </div>
  );
}
