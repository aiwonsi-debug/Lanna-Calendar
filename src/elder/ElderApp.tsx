import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  getLannaDate,
  getDirections,
  getDailyRituals,
  LannaCalcResult,
} from '../utils/lannaCalc';
import { flagKalaYoks } from '../utils/dayLabels';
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

/* ไอคอนวาดด้วย SVG เส้นเรียบ ไม่ใช้อิโมจิ */
const MenuIcon = () => (
  <svg viewBox="0 0 24 24" width="1.8em" height="1.8em" aria-hidden="true">
    <path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" fill="none" />
  </svg>
);
const GearIcon = () => (
  <svg viewBox="-2 -2 28 28" width="1.9em" height="1.9em" aria-hidden="true">
    <path
      d="M12 8.2a3.8 3.8 0 1 0 0 7.6 3.8 3.8 0 0 0 0-7.6Zm8.4 5.1 1.9 1.5-1.8 3.1-2.3-.7a8.6 8.6 0 0 1-2.2 1.3L15.6 21h-3.6l-.4-2.5a8.6 8.6 0 0 1-2.2-1.3l-2.3.7-1.8-3.1 1.9-1.5a8.8 8.8 0 0 1 0-2.6L5.3 9.2l1.8-3.1 2.3.7a8.6 8.6 0 0 1 2.2-1.3L12 3h3.6l.4 2.5a8.6 8.6 0 0 1 2.2 1.3l2.3-.7 1.8 3.1-1.9 1.5a8.8 8.8 0 0 1 0 2.6Z"
      fill="currentColor"
      transform="translate(-1.8 -1.2) scale(1.15)"
    />
  </svg>
);
const HomeIcon = () => (
  <svg viewBox="0 0 24 24" width="1.35em" height="1.35em" aria-hidden="true">
    <path d="M12 3.2 21 11h-2.6v9.2h-4.9v-6h-3v6H5.6V11H3Z" fill="currentColor" />
  </svg>
);
const CheckCircleIcon = () => (
  <svg viewBox="0 0 24 24" width="1.5em" height="1.5em" aria-hidden="true">
    <circle cx="12" cy="12" r="10" fill="#1d9e4b" />
    <path d="m7.5 12.6 3 3 6-6.4" stroke="#ffffff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
  </svg>
);
const CrossCircleIcon = () => (
  <svg viewBox="0 0 24 24" width="1.5em" height="1.5em" aria-hidden="true">
    <circle cx="12" cy="12" r="10" fill="#d92b3a" />
    <path d="m8.2 8.2 7.6 7.6M15.8 8.2l-7.6 7.6" stroke="#ffffff" strokeWidth="2.6" strokeLinecap="round" fill="none" />
  </svg>
);
/* ลายดอกบัวข้างแถบล่างตามภาพจำลอง วาดเส้นเรียบด้วย SVG */
const LotusIcon = () => (
  <svg viewBox="0 0 48 36" width="2.3em" height="1.7em" aria-hidden="true">
    <g fill="#f6c453" stroke="#d98a1f" strokeWidth="1.6" strokeLinejoin="round">
      <path d="M24 4c3.4 4.6 3.4 10 0 15-3.4-5-3.4-10.4 0-15Z" />
      <path d="M10 10c5 1.6 8.6 5.4 10 11-5.4-.8-9.4-4.8-10-11Z" />
      <path d="M38 10c-.6 6.2-4.6 10.2-10 11 1.4-5.6 5-9.4 10-11Z" />
      <path d="M4 22c6.6 6 13.4 8.6 20 8.6S37.4 28 44 22c-2 7-9.6 11-20 11S6 29 4 22Z" fill="#f9d976" />
    </g>
  </svg>
);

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
  const [menuOpen, setMenuOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const topRef = useRef<HTMLDivElement>(null);
  const ritualsRef = useRef<HTMLElement>(null);
  const dailyRef = useRef<HTMLDivElement>(null);
  const fortuneRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLElement>(null);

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
  const selectDay = (date: Date) => {
    setSelectedDate(date);
    requestAnimationFrame(() => {
      topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };
  /* ปุ่มหน้าแรกและปุ่มวันนี้: กลับวันปัจจุบันและเลื่อนขึ้นบนสุด */
  const goToday = () => {
    setSelectedDate(today);
    requestAnimationFrame(() => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  };
  const scrollToSection = (ref: React.RefObject<HTMLElement | null>) => {
    setMenuOpen(false);
    requestAnimationFrame(() => {
      ref.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };
  const changeFont = (delta: number) =>
    setFontScale((s) =>
      Math.min(FONT_MAX, Math.max(FONT_MIN, Math.round((s + delta) * 10) / 10)),
    );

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
        <button
          className="el-header-btn"
          onClick={() => { setMenuOpen((v) => !v); setSettingsOpen(false); }}
          aria-label="เมนูลัดไปส่วนต่าง ๆ ของหน้า"
          aria-expanded={menuOpen}
        >
          <MenuIcon />
        </button>
        <div className="el-header-center">
          <div className="el-header-title">ปฏิทินล้านนา</div>
          <div className="el-header-sub">ฉบับผู้สูงอายุ</div>
        </div>
        <button
          className="el-header-btn"
          onClick={() => { setSettingsOpen((v) => !v); setMenuOpen(false); }}
          aria-label="ตั้งค่าขนาดตัวอักษร"
          aria-expanded={settingsOpen}
        >
          <GearIcon />
        </button>
      </header>

      {menuOpen && (
        <nav className="el-panel" aria-label="เมนูลัด">
          <button className="el-panel-btn" onClick={() => scrollToSection(ritualsRef)}>กิจกรรมประจำวัน</button>
          <button className="el-panel-btn" onClick={() => scrollToSection(dailyRef)}>ข้อมูลประจำวัน</button>
          <button className="el-panel-btn" onClick={() => scrollToSection(fortuneRef)}>โชคและฤกษ์</button>
          <button className="el-panel-btn" onClick={() => scrollToSection(gridRef)}>ตารางเดือน</button>
        </nav>
      )}
      {settingsOpen && (
        <div className="el-panel" aria-label="ตั้งค่าขนาดตัวอักษร">
          <div className="el-settings-row">
            <span>ขนาดตัวอักษรปัจจุบัน {toArabicDigits(Math.round(fontScale * 100))}%</span>
          </div>
          <div className="el-settings-row">
            <button
              className="el-panel-btn"
              onClick={() => changeFont(-FONT_STEP)}
              disabled={fontScale <= FONT_MIN}
              aria-label="ลดขนาดตัวอักษร"
            >
              A- ลดขนาด
            </button>
            <button
              className="el-panel-btn"
              onClick={() => changeFont(FONT_STEP)}
              disabled={fontScale >= FONT_MAX}
              aria-label="เพิ่มขนาดตัวอักษร"
            >
              A+ เพิ่มขนาด
            </button>
          </div>
        </div>
      )}

      <main className="el-paper" ref={topRef}>
        {/* แถบเดือนด้านบนมีลูกศรเลื่อนเดือนทั้งสองข้างตามภาพจำลอง
            คำสั่งใหม่ของผู้ใช้สำหรับฉบับนี้ */}
        <div className="el-monthbar">
          <button className="el-monthbar-btn" onClick={() => stepMonth(-1)} aria-label="เดือนก่อนหน้า">&lt;</button>
          <div className="el-monthbar-center">
            <div className="el-monthbar-title">{toArabicDigits(monthTitle)}</div>
            <div className="el-monthbar-year">{headerYear}</div>
          </div>
          <button className="el-monthbar-btn" onClick={() => stepMonth(1)} aria-label="เดือนถัดไป">&gt;</button>
        </div>

        {info && (
          <>
            {/* บรรทัดวันที่และจันทรคติจัดกลางตามภาพจำลอง ไม่มีลูกศรเลื่อนวัน
                เลื่อนวันด้วยการแตะตารางเดือน */}
            <div className="el-dateblock">
              <div className="el-dateline">{dateLine}</div>
              <div className="el-lunarline">
                <span style={{ whiteSpace: 'nowrap' }}>{toArabicDigits(`${info.phase} ${info.lunarDay} ค่ำ`)}</span>{' '}
                <span style={{ whiteSpace: 'nowrap' }}>{toArabicDigits(`เดือน${info.lannaMonthName}${info.isSin ? ' วันศีล' : ''}`)}</span>
              </div>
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

            <section className="el-section el-anchor" ref={ritualsRef}>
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

            {/* ข้อมูลประจำวันเป็นกล่องสีฟ้ากล่องเดียวมีวันไทอยู่ภายในตามภาพจำลอง
                จากนั้นกล่องเก้ากองสีม่วง กล่องดิถีสีเขียวและกล่องฟ้าตีแส่งสีเหลือง
                ป้ายอยู่คอลัมน์ซ้าย */}
            <div className="el-boxes el-anchor" ref={dailyRef}>
              <div className="el-box blue">
                <div className="el-box-heading">ข้อมูลประจำวัน</div>
                <div className="el-box-indent">
                  <b>วันไท</b>{' '}
                  <span style={{ whiteSpace: 'nowrap' }}>{toArabicDigits(`วัน${info.wanThai}`)}</span>
                  {info.wanThaiDesc && info.wanThaiDesc !== '-' ? <> {toArabicDigits(info.wanThaiDesc)}</> : null}
                </div>
              </div>
              <div className="el-box purple">
                <div className="el-box-heading">เก้ากอง</div>
                <div className="el-box-indent">
                  <span style={{ whiteSpace: 'nowrap' }}>{toArabicDigits(info.kaoKong)}</span>
                  {info.kaoKongDesc && info.kaoKongDesc !== '-' ? <> {toArabicDigits(info.kaoKongDesc)}</> : null}
                </div>
              </div>
              <div className="el-box green el-box-side">
                <div className="el-box-label">ดิถี</div>
                <div>
                  <span style={{ whiteSpace: 'nowrap' }}>{toArabicDigits(info.panjaDithi)}</span>
                  {DITHI_DESC[info.panjaDithi] ? <> {DITHI_DESC[info.panjaDithi]}</> : null}
                </div>
              </div>
              <div className="el-box yellow el-box-side">
                <div className="el-box-label">ฟ้าตีแส่ง</div>
                <div>
                  <span style={{ whiteSpace: 'nowrap' }}>{toArabicDigits(`เศษ ${info.fahTeeSang}`)}</span>{' '}
                  {fahMeaning(info.fahTeeSang)}
                </div>
              </div>
            </div>

            {/* โชคและฤกษ์เป็นกล่องสีตามกลุ่ม ป้ายอยู่คอลัมน์ซ้ายตามภาพจำลอง
                กาลโยคดีและสิทธิโชคและหัวเรียงหมอนสีเขียว
                กาลโยคร้ายและวันไหม้ วันวอดวาย วันมัจจุสีชมพู */}
            <div className="el-boxes el-anchor" ref={fortuneRef}>
              {kalaYoks.map((ky, i) => (
                <div key={i} className={`el-box el-box-side ${ky.isGood ? 'green' : 'pink'}`}>
                  <div className="el-box-label">{toArabicDigits(ky.name)}</div>
                  <div>{toArabicDigits(ky.meaning)}</div>
                </div>
              ))}
              {flagLabels.map((f) => (
                <div key={f.text} className={`el-box el-box-side ${f.kind === 'bad' ? 'pink' : 'green'}`}>
                  <div className="el-box-label">{toArabicDigits(f.text)}</div>
                  <div>{f.desc ? toArabicDigits(f.desc) : ''}</div>
                </div>
              ))}
              {info.sitthiList.map((s) =>
                SITTHI_DESC[s] ? (
                  <div key={s} className="el-box el-box-side green">
                    <div className="el-box-label">{toArabicDigits(`วัน${s}`)}</div>
                    <div>{toArabicDigits(SITTHI_DESC[s])}</div>
                  </div>
                ) : null,
              )}
              <div className="el-dirboxes">
                <div className="el-dirbox good">
                  <CheckCircleIcon />
                  <div>
                    ทิศศรี (มงคล)<br />
                    <b>{toArabicDigits(directions.sri)}</b>
                  </div>
                </div>
                <div className="el-dirbox bad">
                  <CrossCircleIcon />
                  <div>
                    กาลกิณี (ห้าม)<br />
                    <b>{toArabicDigits(directions.ka)}</b>
                  </div>
                </div>
              </div>
            </div>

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

            {/* ตารางเดือนตามภาพจำลอง: แถบหัวสีน้ำเงินมีลูกศรและชื่อเดือน
                ช่องวันเฉพาะเลขวัน วันอาทิตย์แดง วันเสาร์น้ำเงิน
                วันที่เลือกพื้นแดงทึบมุมมน วันนี้มีวงแหวนแยกจากวันที่เลือก */}
            <section className="el-section el-anchor" ref={gridRef}>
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
                  if (!cell) return <div key={idx} className="el-cell-empty" />;
                  const { date } = cell;
                  const cellToday = sameDay(date, today);
                  const cellSelected = sameDay(date, selectedDate);
                  const dow = date.getDay();
                  return (
                    <button
                      key={idx}
                      className={`el-cell${cellSelected ? ' selected' : ''}${dow === 0 ? ' sun' : ''}${dow === 6 ? ' sat' : ''}`}
                      onClick={() => selectDay(date)}
                      aria-label={toArabicDigits(`วันที่ ${date.getDate()}${cellToday ? ' วันนี้' : ''}`)}
                      aria-pressed={cellSelected}
                      aria-current={cellToday ? 'date' : undefined}
                    >
                      <span className={`el-cell-num${cellToday ? ' today' : ''}`}>
                        {toArabicDigits(date.getDate())}
                      </span>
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

      {/* แถบล่างสีน้ำเงินเข้มตามภาพจำลอง: A- ลดขนาด หน้าแรกไอคอนบ้าน A+ เพิ่มขนาด
          ตกแต่งข้างด้วยลายดอกบัว SVG */}
      <nav className="el-bottombar" aria-label="แถบเครื่องมือ">
        <span className="el-lotus" aria-hidden="true"><LotusIcon /></span>
        <button
          className="el-bottom-btn"
          onClick={() => changeFont(-FONT_STEP)}
          disabled={fontScale <= FONT_MIN}
          aria-label="ลดขนาดตัวอักษร"
        >
          <span className="el-bottom-btn-big">A-</span>
          <span>ลดขนาด</span>
        </button>
        <button className="el-bottom-btn" onClick={goToday} aria-label="หน้าแรก กลับวันปัจจุบัน">
          <HomeIcon />
          <span>หน้าแรก</span>
        </button>
        <button
          className="el-bottom-btn"
          onClick={() => changeFont(FONT_STEP)}
          disabled={fontScale >= FONT_MAX}
          aria-label="เพิ่มขนาดตัวอักษร"
        >
          <span className="el-bottom-btn-big">A+</span>
          <span>เพิ่มขนาด</span>
        </button>
        <span className="el-lotus" aria-hidden="true"><LotusIcon /></span>
      </nav>
    </div>
  );
}
