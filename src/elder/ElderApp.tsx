import React, { useEffect, useMemo, useState } from 'react';
import {
  getLannaDate,
  getDirections,
  getDailyRituals,
  getSongkranLabel,
  LannaCalcResult,
} from '../utils/lannaCalc';
import { flagKalaYoks } from '../utils/dayLabels';
import './elder.css';

/* ============================================================
   ปฏิทินล้านนา ฉบับผู้สูงอายุ (สาขา elder-ui เท่านั้น)
   โครงหน้าตามต้นแบบ v2 ที่ผู้ใช้อนุมัติ 27 ธ.ค. 2569
   ตารางเดือนอยู่ล่างสุด ส่วนรายละเอียดพับเก็บกดเปิดทีละหัวข้อ
   ข้อมูลและกฎเนื้อหาชุดเดียวกับสาขา dispatch-design ทุกประการ
   ใช้คำว่าวันศีล ไม่มีจุลภาคและไม่มีทวิภาคคั่นป้ายกับคำอธิบาย
   ไม่แต่งคำตัดสินสรุปและไม่แต่งคำอธิบาย
   ตัดป้ายวันหล่มหลวงและวันมหามัจจุออก แสดงวันมัจจุพร้อมคำอธิบาย
   เกณฑ์วันดีตามกฎที่ถอดจากรายการสรุปปฏิทิน มช. ที่ผู้ใช้ยอมรับ
   ชื่อผีตามวงจรฉบับวัดพระธาตุลำปางหลวงเป็นมาตรฐานเดียว
   ============================================================ */

const toArabicDigits = (value: string | number) =>
  value
    .toString()
    .replace(/[๐-๙]/g, (char) => String('๐๑๒๓๔๕๖๗๘๙'.indexOf(char)));

/* แสดงผลโดยไม่มีจุลภาคและไม่มีทวิภาคคั่นป้ายกับคำอธิบาย */
const cleanText = (value: string | number) =>
  toArabicDigits(value).replace(/[,]/g, ' ').replace(/\s+/g, ' ').trim();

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

/* กฎวันดีตามรายการสรุปปฏิทิน มช. ที่ผู้ใช้ยอมรับ (26 พ.ย. 2569) ชุดเดียวกับสาขา dispatch
   วันดีคือไม่ใช่วันร้ายและมีสิทธิโชค หรือดิถีตรงดิถีประจำวันในสัปดาห์ หรือเป็นวันพญาวัน */
const DOW_DITHI: Record<number, string> = {
  2: 'ไชยาดิถี',
  3: 'ภัททราดิถี',
  4: 'ปุณณาดิถี',
  5: 'นันทาดิถี',
  6: 'ริทธาดิถี',
};

function badDayLabels(r: LannaCalcResult): string[] {
  const out: string[] = [];
  if (r.isSia) out.push('วันเสีย');
  if (r.isMai) out.push('วันไหม้');
  if (r.isWodwai) out.push('วันวอดวาย');
  if (r.isMahaMachu || r.isMachu) out.push('วันมัจจุ');
  return out;
}

function wanDeeReasons(r: LannaCalcResult): string[] {
  const out: string[] = [];
  if (r.sitthiList.length > 0) {
    out.push(`มี${r.sitthiList.map((name) => `วัน${name}`).join(' และ ')}`);
  }
  const want = DOW_DITHI[r.date.getDay()];
  if (want !== undefined && r.panjaDithi === want) {
    out.push(`ดิถีตรงดิถีประจำวัน${THAI_DAYS[r.date.getDay()]}คือ${r.panjaDithi}`);
  }
  if (r.isPhayaWan) out.push('เป็นวันพญาวัน');
  return out;
}

function isWanDee(r: LannaCalcResult): boolean {
  return badDayLabels(r).length === 0 && wanDeeReasons(r).length > 0;
}

/* ขั้นมาตรวัด 0 วันเสีย 1 วันปกติ 2 วันดี วันเสียมาก่อนเสมอ */
function gaugeStep(r: LannaCalcResult): number {
  if (r.isSia) return 0;
  if (isWanDee(r)) return 2;
  return 1;
}

/* ตารางผีกินมาตรฐานเดียวตามคำสั่งผู้ใช้ ยึดฉบับวัดพระธาตุลำปางหลวง
   ปฏิทินล้านนา โหรา-ปากเล้ม พ.ศ. 2569 ศูนย์วัฒนธรรมศึกษา มทร.ล้านนา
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

const CheckCircleIcon = () => (
  <svg viewBox="0 0 24 24" width="1.45em" height="1.45em" aria-hidden="true">
    <circle cx="12" cy="12" r="10" fill="#1d9e4b" />
    <path d="m7.5 12.6 3 3 6-6.4" stroke="#ffffff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
  </svg>
);
const CrossCircleIcon = () => (
  <svg viewBox="0 0 24 24" width="1.45em" height="1.45em" aria-hidden="true">
    <circle cx="12" cy="12" r="10" fill="#d92b3a" />
    <path d="m8.2 8.2 7.6 7.6M15.8 8.2l-7.6 7.6" stroke="#ffffff" strokeWidth="2.6" strokeLinecap="round" fill="none" />
  </svg>
);

/* ขนาดตัวอักษรฐาน 16px ตามต้นแบบ v2 ปรับได้ 0.9 ถึง 1.6 เท่า
   บันทึกใน localStorage เปิดใหม่คงขนาดเดิม */
const FONT_KEY = 'lanna-scale';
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
  return 1;
}

interface FortuneEntry {
  label: string;
  desc?: string;
  good: boolean;
}

function Accordion({
  title,
  className,
  children,
}: {
  title: string;
  className: string;
  children: React.ReactNode;
}) {
  return (
    <details className={`el-accordion ${className}`}>
      <summary>{title}</summary>
      <div className="el-accordion-body">{children}</div>
    </details>
  );
}

export default function ElderApp() {
  const today = useMemo(() => {
    const t = new Date();
    return new Date(t.getFullYear(), t.getMonth(), t.getDate());
  }, []);
  /* เปิดครั้งแรกเลือกวันปัจจุบันเสมอ */
  const [selectedDate, setSelectedDate] = useState<Date>(today);
  const [fontScale, setFontScale] = useState<number>(() => loadFontScale());
  const [settingsOpen, setSettingsOpen] = useState(false);

  useEffect(() => {
    try {
      window.localStorage.setItem(FONT_KEY, String(fontScale));
    } catch {
      /* บันทึกไม่ได้ ไม่กระทบการใช้งาน */
    }
  }, [fontScale]);

  const info = useMemo(() => getLannaDate(selectedDate), [selectedDate]);
  const kalaYoks = useMemo(() => (info ? flagKalaYoks(info) : []), [info]);
  const directions = useMemo(() => getDirections(selectedDate.getDay()), [selectedDate]);
  const rituals = useMemo(() => getDailyRituals(selectedDate.getDay()), [selectedDate]);
  const specialDay = useMemo(() => getSongkranLabel(selectedDate), [selectedDate]);

  /* กาลโยคและโชคเด่นของวันนั้นแสดงเปิดอยู่เฉพาะรายการที่มีจริง
     หัวเรียงหมอนจากตำราบทที่ 14 หน้า 33
     วันไหม้ วันวอดวาย วันมัจจุจากหมายเหตุท้ายปฏิทินล้านนา 2569 ฉบับ มช.
     วันมหามัจจุและวันหล่มหลวงไม่แสดงตามคำสั่งผู้ใช้ */
  const fortuneEntries = useMemo<FortuneEntry[]>(() => {
    if (!info) return [];
    const out: FortuneEntry[] = kalaYoks.map((ky) => ({
      label: ky.name,
      desc: ky.meaning,
      good: ky.isGood,
    }));
    if (info.isMai) {
      out.push({ label: 'วันไหม้', desc: 'เป็นวันแห่งความหายนะ ไม่เหมาะกับงานมงคลใดๆ', good: false });
    }
    if (info.isWodwai) {
      out.push({ label: 'วันวอดวาย', desc: 'เป็นวันแห่งความหายนะ ไม่เหมาะกับงานมงคลใดๆ', good: false });
    }
    if (info.isMahaMachu || info.isMachu) {
      out.push({ label: 'วันมัจจุ', desc: 'เป็นวันแห่งความตาย ไม่เหมาะกับงานมงคลใดๆ', good: false });
    }
    if (info.isHuaRiangMon) {
      out.push({
        label: 'หัวเรียงหมอน',
        desc: 'แต่งงานสมรสดีนักแล ต้องเลือกให้ได้ในวันหัวเรียงหมอน จึงจะอยู่ด้วยกันยืนยาวนานและราบรื่น',
        good: true,
      });
    }
    for (const name of info.sitthiList) {
      out.push({ label: `วัน${name}`, desc: SITTHI_DESC[name], good: true });
    }
    return out;
  }, [info, kalaYoks]);

  /* คำทำนายแยกหัวข้อออกจากข้อความที่ตัวคั่นแรก หัวข้อตัวหนา ไม่มีทวิภาค
     ตัดวงเล็บออกจากหัวข้อตอนแสดงผล ชื่อสัตว์ยึดวงจรลำปางหลวงมาตรฐานเดียว */
  const fortuneLines = useMemo(() => {
    if (!info) return [] as { head: string; rest: string }[];
    const out: { head: string; rest: string }[] = [];
    const splitHead = (text: string) => {
      const i = text.indexOf(':');
      if (i < 0) return { head: cleanText(text.replace(/[()]/g, '')), rest: '' };
      return {
        head: cleanText(text.slice(0, i).replace(/[()]/g, '')),
        rest: cleanText(text.slice(i + 1)),
      };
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

  const monthCells = useMemo(() => {
    const y = selectedDate.getFullYear();
    const m = selectedDate.getMonth();
    const daysInMonth = new Date(y, m + 1, 0).getDate();
    const firstDow = new Date(y, m, 1).getDay();
    const cells: (Date | null)[] = [];
    for (let i = 0; i < firstDow; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(new Date(y, m, d));
    while (cells.length % 7 !== 0) cells.push(null);
    return cells;
  }, [selectedDate]);

  const stepMonth = (n: number) => {
    const y = selectedDate.getFullYear();
    const m = selectedDate.getMonth() + n;
    const lastDay = new Date(y, m + 1, 0).getDate();
    setSelectedDate(new Date(y, m, Math.min(selectedDate.getDate(), lastDay)));
  };
  const selectDay = (date: Date) => {
    setSelectedDate(date);
    requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: 'smooth' }));
  };
  const goToday = () => {
    setSelectedDate(today);
    requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: 'smooth' }));
  };
  const changeFont = (delta: number) =>
    setFontScale((s) =>
      Math.min(FONT_MAX, Math.max(FONT_MIN, Math.round((s + delta) * 10) / 10)),
    );

  const isToday = sameDay(selectedDate, today);
  const monthTitle = cleanText(`${THAI_MONTHS[selectedDate.getMonth()]} ${selectedDate.getFullYear() + 543}`);
  const yearLine = info
    ? cleanText(`ปี${info.lannaYear.zodiacThai} (${info.lannaYear.zodiacLanna}) จ.ศ. ${info.cs}`)
    : '';
  const dateLine = cleanText(
    `${isToday ? 'วันนี้ ' : ''}วัน${THAI_DAYS[selectedDate.getDay()]}ที่ ${selectedDate.getDate()} ${THAI_MONTHS[selectedDate.getMonth()]} พ.ศ. ${selectedDate.getFullYear() + 543}`,
  );
  const lunarLine = info
    ? cleanText(
        `${info.phase} ${info.lunarDay} ค่ำ เดือน${info.lannaMonthName}${info.isSin ? ' วันศีล' : ''}${specialDay ? ` ${specialDay}` : ''}`,
      )
    : '';

  const step = info ? gaugeStep(info) : 1;
  const gaugeLabels = ['วันเสีย', 'วันปกติ', 'วันดี'];
  const badLabels = info ? badDayLabels(info) : [];
  const deeReasons = info ? wanDeeReasons(info) : [];
  const wanDee = info ? isWanDee(info) : false;

  return (
    <div className="el-root" style={{ fontSize: `${16 * fontScale}px` }}>
      <header className="el-header">
        <div className="el-header-title">
          ปฏิทินล้านนา
          <span>ฉบับผู้สูงอายุ</span>
        </div>
        <button
          className="el-settings-button"
          type="button"
          onClick={() => setSettingsOpen((v) => !v)}
          aria-controls="el-settings"
          aria-expanded={settingsOpen}
        >
          ตั้งค่า
        </button>
      </header>

      {settingsOpen && (
        <section className="el-settings" id="el-settings" aria-label="ตั้งค่าขนาดตัวอักษร">
          <p>
            ขนาดตัวอักษร <span aria-live="polite">{cleanText(Math.round(fontScale * 100))}%</span>
          </p>
          <button type="button" onClick={() => changeFont(-FONT_STEP)} disabled={fontScale <= FONT_MIN}>
            ลดขนาด
          </button>
          <button type="button" onClick={() => changeFont(FONT_STEP)} disabled={fontScale >= FONT_MAX}>
            เพิ่มขนาด
          </button>
        </section>
      )}

      <main className="el-main">
        {info && (
          <>
            <section className="el-panel el-summary" aria-live="polite">
              <div className="el-date-line">{dateLine}</div>
              <div className="el-lunar-line">{lunarLine}</div>
              <div className="el-gauge" aria-label={`มาตรวัดวันนี้ ${gaugeLabels[step]}`}>
                {gaugeLabels.map((label, i) => (
                  <div key={label} className={`el-gauge-cell step-${i}${i === step ? ' active' : ''}`}>
                    <div className="el-gauge-label">{label}</div>
                    <div className="el-gauge-bar" />
                  </div>
                ))}
              </div>
            </section>

            <section className="el-panel">
              <h2 className="el-section-title">กิจกรรมประจำวัน</h2>
              <div className="el-rituals">
                {rituals.map((r, i) => (
                  <div key={i} className="el-ritual-row">
                    <strong>{cleanText(r.title)}</strong>
                    <strong className={ritualIsBad(r.description) ? 'el-bad-text' : 'el-good-text'}>
                      {cleanText(r.description)}
                    </strong>
                  </div>
                ))}
              </div>
            </section>

            <section className="el-directions" aria-label="ทิศศรีและกาลกิณี">
              <div className="el-direction good">
                <CheckCircleIcon />
                <div>
                  ทิศศรี (มงคล)
                  <strong>{cleanText(directions.sri)}</strong>
                </div>
              </div>
              <div className="el-direction bad">
                <CrossCircleIcon />
                <div>
                  กาลกิณี (ห้าม)
                  <strong>{cleanText(directions.ka)}</strong>
                </div>
              </div>
            </section>

            {fortuneEntries.length > 0 && (
              <section className="el-panel el-fortune">
                <h2 className="el-section-title">กาลโยคและโชคประจำวัน</h2>
                {fortuneEntries.map((entry) => (
                  <p key={entry.label} className="el-fortune-entry">
                    <strong className={entry.good ? 'el-good-text' : 'el-bad-text'}>
                      {cleanText(entry.label)}
                    </strong>
                    {entry.desc ? <> {cleanText(entry.desc)}</> : null}
                  </p>
                ))}
              </section>
            )}

            <Accordion title="วันดีและวันเสีย" className="yellow">
              <p>
                <strong>{info.isSia ? 'วันเสีย' : wanDee ? 'วันดี' : 'วันปกติ'}</strong>
              </p>
              {info.isSia && <p>วันนี้เป็นวันเสียตามเกณฑ์ปฏิทินล้านนา</p>}
              {badLabels.filter((label) => label !== 'วันเสีย').length > 0 && (
                <p>วันนี้เป็น{badLabels.filter((label) => label !== 'วันเสีย').join(' และ ')}</p>
              )}
              {deeReasons.map((reason) => (
                <p key={reason}>{cleanText(reason)}</p>
              ))}
              {wanDee && <p>ไม่เป็นวันร้ายตามเกณฑ์วันดี</p>}
              {!wanDee && deeReasons.length > 0 && badLabels.length > 0 && (
                <p>จึงไม่นับเป็นวันดีตามเกณฑ์</p>
              )}
              {!info.isSia && !wanDee && deeReasons.length === 0 && (
                <p>ไม่มีสิทธิโชค ดิถีไม่ตรงดิถีประจำวัน และไม่เป็นวันพญาวัน</p>
              )}
            </Accordion>

            <Accordion title="วันศีล" className="green">
              {info.isSin ? (
                <p>
                  <strong>วันศีล</strong> {cleanText(`${info.phase} ${info.lunarDay} ค่ำ เดือน${info.lannaMonthName}`)}
                </p>
              ) : (
                <p>วันนี้ไม่ใช่วันศีล</p>
              )}
            </Accordion>

            <Accordion title="วันไท" className="blue">
              <p>
                <strong>{cleanText(`วัน${info.wanThai}`)}</strong>
                {info.wanThaiDesc && info.wanThaiDesc !== '-' ? <> {cleanText(info.wanThaiDesc)}</> : null}
              </p>
            </Accordion>

            <Accordion title="เก้ากอง" className="purple">
              <p>
                <strong>{cleanText(info.kaoKong)}</strong>
                {info.kaoKongDesc && info.kaoKongDesc !== '-' ? <> {cleanText(info.kaoKongDesc)}</> : null}
              </p>
            </Accordion>

            <Accordion title="ดิถี" className="teal">
              <p>
                <strong>{cleanText(info.panjaDithi)}</strong>
                {DITHI_DESC[info.panjaDithi] ? <> {cleanText(DITHI_DESC[info.panjaDithi])}</> : null}
              </p>
            </Accordion>

            <Accordion title="ฟ้าตีแส่ง" className="amber">
              <p>
                <strong>{cleanText(`เศษ ${info.fahTeeSang}`)}</strong> {cleanText(fahMeaning(info.fahTeeSang))}
              </p>
            </Accordion>

            <Accordion title="ฤกษ์เดินทางอุบากอง" className="neutral">
              <div className="el-ubakong">
                {UBAKONG_LABELS.map((label, i) => {
                  const score = UBAKONG_GRID[selectedDate.getDay()][i];
                  const cls = score === 4 ? 'good' : score === 1 || score === -1 ? 'bad' : 'normal';
                  const sym = score === 4 ? '••••' : score === 1 ? '•' : score === -1 ? '×' : '๐';
                  return (
                    <div key={label} className={`el-ubakong-cell ${cls}`}>
                      {label}
                      <span>{sym}</span>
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
            </Accordion>

            <Accordion title="คำทำนายวันม้วยและผีกิ๋น" className="pink">
              {fortuneLines.length > 0 ? (
                fortuneLines.map((line, i) => (
                  <p key={i}>
                    <strong>{line.head}</strong>
                    {line.rest ? <> {line.rest}</> : null}
                  </p>
                ))
              ) : (
                <p>ไม่มีในวันนี้</p>
              )}
            </Accordion>

            <section className="el-panel el-calendar" aria-label="ตารางเดือน">
              <div className="el-calendar-nav">
                <button type="button" onClick={() => stepMonth(-1)} aria-label="เดือนก่อนหน้า">
                  ‹
                </button>
                <div>
                  <h2>{monthTitle}</h2>
                  <div className="el-year-line">{yearLine}</div>
                </div>
                <button type="button" onClick={() => stepMonth(1)} aria-label="เดือนถัดไป">
                  ›
                </button>
              </div>
              <div className="el-weekdays" aria-hidden="true">
                {THAI_DAYS_SHORT.map((label) => (
                  <div key={label}>{label}</div>
                ))}
              </div>
              <div className="el-days" aria-label="เลือกวันที่">
                {monthCells.map((date, idx) => {
                  if (!date) return <div key={idx} className="el-day-empty" aria-hidden="true" />;
                  const cellToday = sameDay(date, today);
                  const cellSelected = sameDay(date, selectedDate);
                  const dow = date.getDay();
                  return (
                    <button
                      key={idx}
                      type="button"
                      className={[
                        dow === 0 ? 'sun' : '',
                        dow === 6 ? 'sat' : '',
                        cellSelected ? 'selected' : '',
                        cellToday ? 'today' : '',
                      ].filter(Boolean).join(' ')}
                      onClick={() => selectDay(date)}
                      aria-label={cleanText(
                        `วันที่ ${date.getDate()} ${THAI_MONTHS[date.getMonth()]} พ.ศ. ${date.getFullYear() + 543}${cellToday ? ' วันนี้' : ''}`,
                      )}
                      aria-pressed={cellSelected}
                      aria-current={cellToday ? 'date' : undefined}
                    >
                      <span className="el-day-num">{cleanText(date.getDate())}</span>
                    </button>
                  );
                })}
              </div>
            </section>
          </>
        )}
      </main>

      <footer className="el-footer">
        <button type="button" onClick={goToday}>กลับมาวันนี้</button>
      </footer>
    </div>
  );
}
