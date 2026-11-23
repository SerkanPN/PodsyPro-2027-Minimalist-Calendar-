import type {
  CalendarLanguage,
  HolidayPreset,
  WeekStart,
  WeekdayFormat,
} from '../types/studio';

export const MIN_CALENDAR_YEAR = 1900;
export const MAX_CALENDAR_YEAR = 2500;

export function clampCalendarYear(y: number): number {
  if (!Number.isFinite(y)) return 2027;
  return Math.max(MIN_CALENDAR_YEAR, Math.min(MAX_CALENDAR_YEAR, Math.round(y)));
}

export interface LanguageOption {
  code: CalendarLanguage;
  label: string;
  nativeName: string;
  rtl?: boolean;
}

export const CALENDAR_LANGUAGES: LanguageOption[] = [
  { code: 'en', label: 'English (US)', nativeName: 'English' },
  { code: 'ja', label: 'Japanese', nativeName: '日本語' },
  { code: 'ru', label: 'Russian', nativeName: 'Русский' },
  { code: 'ko', label: 'Korean', nativeName: '한국어' },
  { code: 'zh', label: 'Chinese', nativeName: '中文' },
  { code: 'th', label: 'Thai', nativeName: 'ไทย' },
  { code: 'id', label: 'Indonesian', nativeName: 'Bahasa Indonesia' },
  { code: 'hi', label: 'Hindi', nativeName: 'हिन्दी' },
  { code: 'tr', label: 'Turkish', nativeName: 'Türkçe' },
  { code: 'es', label: 'Spanish', nativeName: 'Español' },
  { code: 'fr', label: 'French', nativeName: 'Français' },
  { code: 'de', label: 'German', nativeName: 'Deutsch' },
  { code: 'it', label: 'Italian', nativeName: 'Italiano' },
  { code: 'pt', label: 'Portuguese', nativeName: 'Português' },
  { code: 'ar', label: 'Arabic', nativeName: 'العربية', rtl: true },
  { code: 'el', label: 'Greek', nativeName: 'Ελληνικά' },
  { code: 'he', label: 'Hebrew', nativeName: 'עברית', rtl: true },
  { code: 'vi', label: 'Vietnamese', nativeName: 'Tiếng Việt' },
  { code: 'bn', label: 'Bengali', nativeName: 'বাংলা' },
  { code: 'uk', label: 'Ukrainian', nativeName: 'Українська' },
];

export const MONTH_NAMES: Record<
  CalendarLanguage,
  { short: string[]; full: string[] }
> = {
  en: {
    short: ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'],
    full: [
      'JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE',
      'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER',
    ],
  },
  ja: {
    short: ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'],
    full: ['一月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '十一月', '十二月'],
  },
  ru: {
    short: ['ЯНВ', 'ФЕВ', 'МАР', 'АПР', 'МАЙ', 'ИЮН', 'ИЮЛ', 'АВГ', 'СЕН', 'ОКТ', 'НОЯ', 'ДЕК'],
    full: [
      'ЯНВАРЬ', 'ФЕВРАЛЬ', 'МАРТ', 'АПРЕЛЬ', 'МАЙ', 'ИЮНЬ',
      'ИЮЛЬ', 'АВГУСТ', 'СЕНТЯБРЬ', 'ОКТЯБРЬ', 'НОЯБРЬ', 'ДЕКАБРЬ',
    ],
  },
  ko: {
    short: ['1월', '2월', '3월', '4월', '5월', '6월', '7월', '8월', '9월', '10월', '11월', '12월'],
    full: ['일월', '이월', '삼월', '사월', '오월', '유월', '칠월', '팔월', '구월', '시월', '십일월', '십이월'],
  },
  zh: {
    short: ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'],
    full: ['一月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '十一月', '十二月'],
  },
  th: {
    short: ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'],
    full: [
      'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
      'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม',
    ],
  },
  id: {
    short: ['JAN', 'FEB', 'MAR', 'APR', 'MEI', 'JUN', 'JUL', 'AGU', 'SEP', 'OKT', 'NOV', 'DES'],
    full: [
      'JANUARI', 'FEBRUARI', 'MARET', 'APRIL', 'MEI', 'JUNI',
      'JULI', 'AGUSTUS', 'SEPTEMBER', 'OKTOBER', 'NOVEMBER', 'DESEMBER',
    ],
  },
  hi: {
    short: ['जन', 'फ़र', 'मार्च', 'अप्रै', 'मई', 'जून', 'जुल', 'अग', 'सित', 'अक्टू', 'नव', 'दिस'],
    full: [
      'जनवरी', 'फ़रवरी', 'मार्च', 'अप्रैल', 'मई', 'जून',
      'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर',
    ],
  },
  tr: {
    short: ['OCA', 'ŞUB', 'MAR', 'NİS', 'MAY', 'HAZ', 'TEM', 'AĞU', 'EYL', 'EKİ', 'KAS', 'ARA'],
    full: [
      'OCAK', 'ŞUBAT', 'MART', 'NİSAN', 'MAYIS', 'HAZİRAN',
      'TEMMUZ', 'AĞUSTOS', 'EYLÜL', 'EKİM', 'KASIM', 'ARALIK',
    ],
  },
  es: {
    short: ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'],
    full: [
      'ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO',
      'JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE',
    ],
  },
  fr: {
    short: ['JAN', 'FÉV', 'MAR', 'AVR', 'MAI', 'JUN', 'JUL', 'AOÛ', 'SEP', 'OCT', 'NOV', 'DÉC'],
    full: [
      'JANVIER', 'FÉVRIER', 'MARS', 'AVRIL', 'MAI', 'JUIN',
      'JUILLET', 'AOÛT', 'SEPTEMBRE', 'OCTOBRE', 'NOVEMBRE', 'DÉCEMBRE',
    ],
  },
  de: {
    short: ['JAN', 'FEB', 'MÄR', 'APR', 'MAI', 'JUN', 'JUL', 'AUG', 'SEP', 'OKT', 'NOV', 'DEZ'],
    full: [
      'JANUAR', 'FEBRUAR', 'MÄRZ', 'APRIL', 'MAI', 'JUNI',
      'JULI', 'AUGUST', 'SEPTEMBER', 'OKTOBER', 'NOVEMBER', 'DEZEMBER',
    ],
  },
  it: {
    short: ['GEN', 'FEB', 'MAR', 'APR', 'MAG', 'GIU', 'LUG', 'AGO', 'SET', 'OTT', 'NOV', 'DIC'],
    full: [
      'GENNAIO', 'FEBBRAIO', 'MARZO', 'APRILE', 'MAGGIO', 'GIUGNO',
      'LUGLIO', 'AGOSTO', 'SETTEMBRE', 'OTTOBRE', 'NOVEMBRE', 'DICEMBRE',
    ],
  },
  pt: {
    short: ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'],
    full: [
      'JANEIRO', 'FEVEREIRO', 'MARÇO', 'ABRIL', 'MAIO', 'JUNHO',
      'JULHO', 'AGOSTO', 'SETEMBRO', 'OUTUBRO', 'NOVEMBRO', 'DEZEMBRO',
    ],
  },
  ar: {
    short: ['ينا', 'فبر', 'مار', 'أبر', 'ماي', 'يون', 'يول', 'أغس', 'سبت', 'أكت', 'نوف', 'ديس'],
    full: [
      'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
      'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر',
    ],
  },
  el: {
    short: ['ΙΑΝ', 'ΦΕΒ', 'ΜΑΡ', 'ΑΠΡ', 'ΜΑΪ', 'ΙΟΥΝ', 'ΙΟΥΛ', 'ΑΥΓ', 'ΣΕΠ', 'ΟΚΤ', 'ΝΟΕ', 'ΔΕΚ'],
    full: [
      'ΙΑΝΟΥΑΡΙΟΣ', 'ΦΕΒΡΟΥΑΡΙΟΣ', 'ΜΑΡΤΙΟΣ', 'ΑΠΡΙΛΙΟΣ', 'ΜΑΪΟΣ', 'ΙΟΥΝΙΟΣ',
      'ΙΟΥΛΙΟΣ', 'ΑΥΓΟΥΣΤΟΣ', 'ΣΕΠΤΕΜΒΡΙΟΣ', 'ΟΚΤΩΒΡΙΟΣ', 'ΝΟΕΜΒΡΙΟΣ', 'ΔΕΚΕΜΒΡΙΟΣ',
    ],
  },
  he: {
    short: ['ינו׳', 'פבר׳', 'מרץ', 'אפר׳', 'מאי', 'יוני', 'יולי', 'אוג׳', 'ספט׳', 'אוק׳', 'נוב׳', 'דצמ׳'],
    full: [
      'ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני',
      'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר',
    ],
  },
  vi: {
    short: ['THG 1', 'THG 2', 'THG 3', 'THG 4', 'THG 5', 'THG 6', 'THG 7', 'THG 8', 'THG 9', 'THG 10', 'THG 11', 'THG 12'],
    full: [
      'THÁNG MỘT', 'THÁNG HAI', 'THÁNG BA', 'THÁNG TƯ', 'THÁNG NĂM', 'THÁNG SÁU',
      'THÁNG BẢY', 'THÁNG TÁM', 'THÁNG CHÍN', 'THÁNG MƯỜI', 'THÁNG MƯỜI MỘT', 'THÁNG MƯỜI HAI',
    ],
  },
  bn: {
    short: ['জানু', 'ফেব্রু', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টে', 'অক্টো', 'নভে', 'ডিসে'],
    full: [
      'জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন',
      'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর',
    ],
  },
  uk: {
    short: ['СІЧ', 'ЛЮТ', 'БЕР', 'КВІ', 'ТРА', 'ЧЕР', 'ЛИП', 'СЕР', 'ВЕР', 'ЖОВ', 'ЛИС', 'ГРУ'],
    full: [
      'СІЧЕНЬ', 'ЛЮТИЙ', 'БЕРЕЗЕНЬ', 'КВІТЕНЬ', 'ТРАВЕНЬ', 'ЧЕРВЕНЬ',
      'ЛИПЕНЬ', 'СЕРПЕНЬ', 'ВЕРЕСЕНЬ', 'ЖОВТЕНЬ', 'ЛИСТОПАД', 'ГРУДЕНЬ',
    ],
  },
};

export const UI_MONTH_NAMES_EN = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const WEEKDAY_NAMES: Record<
  CalendarLanguage,
  { short: string[]; letter: string[]; full: string[] }
> = {
  en: {
    short: ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'],
    letter: ['S', 'M', 'T', 'W', 'T', 'F', 'S'],
    full: ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'],
  },
  ja: {
    short: ['日', '月', '火', '水', '木', '金', '土'],
    letter: ['日', '月', '火', '水', '木', '金', '土'],
    full: ['日曜日', '月曜日', '火曜日', '水曜日', '木曜日', '金曜日', '土曜日'],
  },
  ru: {
    short: ['ВС', 'ПН', 'ВТ', 'СР', 'ЧТ', 'ПТ', 'СБ'],
    letter: ['В', 'П', 'В', 'С', 'Ч', 'П', 'С'],
    full: ['ВОСКРЕСЕНЬЕ', 'ПОНЕДЕЛЬНИК', 'ВТОРНИК', 'СРЕДА', 'ЧЕТВЕРГ', 'ПЯТНИЦА', 'СУББОТА'],
  },
  ko: {
    short: ['일', '월', '화', '수', '목', '금', '토'],
    letter: ['일', '월', '화', '수', '목', '금', '토'],
    full: ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'],
  },
  zh: {
    short: ['周日', '周一', '周二', '周三', '周四', '周五', '周六'],
    letter: ['日', '一', '二', '三', '四', '五', '六'],
    full: ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'],
  },
  th: {
    short: ['อา.', 'จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.'],
    letter: ['อ', 'จ', 'อ', 'พ', 'พ', 'ศ', 'ส'],
    full: ['วันอาทิตย์', 'วันจันทร์', 'วันอังคาร', 'วันพุธ', 'วันพฤหัสบดี', 'วันศุกร์', 'วันเสาร์'],
  },
  id: {
    short: ['MIN', 'SEN', 'SEL', 'RAB', 'KAM', 'JUM', 'SAB'],
    letter: ['M', 'S', 'S', 'R', 'K', 'J', 'S'],
    full: ['MINGGU', 'SENIN', 'SELASA', 'RABU', 'KAMIS', 'JUMAT', 'SABTU'],
  },
  hi: {
    short: ['रवि', 'सोम', 'मंगल', 'बुध', 'गुरु', 'शुक्र', 'शनि'],
    letter: ['र', 'सो', 'मं', 'बु', 'गु', 'शु', 'श'],
    full: ['रविवार', 'सोमवार', 'मंगलवार', 'बुधवार', 'गुरुवार', 'शुक्रवार', 'शनिवार'],
  },
  tr: {
    short: ['PAZ', 'PZT', 'SAL', 'ÇAR', 'PER', 'CUM', 'CMT'],
    letter: ['P', 'P', 'S', 'Ç', 'P', 'C', 'C'],
    full: ['PAZAR', 'PAZARTESİ', 'SALI', 'ÇARŞAMBA', 'PERŞEMBE', 'CUMA', 'CUMARTESİ'],
  },
  es: {
    short: ['DOM', 'LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB'],
    letter: ['D', 'L', 'M', 'X', 'J', 'V', 'S'],
    full: ['DOMINGO', 'LUNES', 'MARTES', 'MIÉRCOLES', 'JUEVES', 'VIERNES', 'SÁBADO'],
  },
  fr: {
    short: ['DIM', 'LUN', 'MAR', 'MER', 'JEU', 'VEN', 'SAM'],
    letter: ['D', 'L', 'M', 'M', 'J', 'V', 'S'],
    full: ['DIMANCHE', 'LUNDI', 'MARDI', 'MERCREDI', 'JEUDI', 'VENDREDI', 'SAMEDI'],
  },
  de: {
    short: ['SO', 'MO', 'DI', 'MI', 'DO', 'FR', 'SA'],
    letter: ['S', 'M', 'D', 'M', 'D', 'F', 'S'],
    full: ['SONNTAG', 'MONTAG', 'DIENSTAG', 'MITTWOCH', 'DONNERSTAG', 'FREITAG', 'SAMSTAG'],
  },
  it: {
    short: ['DOM', 'LUN', 'MAR', 'MER', 'GIO', 'VEN', 'SAB'],
    letter: ['D', 'L', 'M', 'M', 'G', 'V', 'S'],
    full: ['DOMENICA', 'LUNEDÌ', 'MARTEDÌ', 'MERCOLEDÌ', 'GIOVEDÌ', 'VENERDÌ', 'SABATO'],
  },
  pt: {
    short: ['DOM', 'SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SÁB'],
    letter: ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'],
    full: ['DOMINGO', 'SEGUNDA', 'TERÇA', 'QUARTA', 'QUINTA', 'SEXTA', 'SÁBADO'],
  },
  ar: {
    short: ['أحد', 'إثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'],
    letter: ['ح', 'ن', 'ث', 'ر', 'خ', 'ج', 'س'],
    full: ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'],
  },
  el: {
    short: ['ΚΥΡ', 'ΔΕΥ', 'ΤΡΙ', 'ΤΕΤ', 'ΠΕΜ', 'ΠΑΡ', 'ΣΑΒ'],
    letter: ['Κ', 'Δ', 'Τ', 'Τ', 'Π', 'Π', 'Σ'],
    full: ['ΚΥΡΙΑΚΗ', 'ΔΕΥΤΕΡΑ', 'ΤΡΙΤΗ', 'ΤΕΤΑΡΤΗ', 'ΠΕΜΠΤΗ', 'ΠΑΡΑΣΚΕΥΗ', 'ΣΑΒΒΑΤΟ'],
  },
  he: {
    short: ['א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳', 'ו׳', 'ש׳'],
    letter: ['א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ש'],
    full: ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'],
  },
  vi: {
    short: ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'],
    letter: ['C', '2', '3', '4', '5', '6', '7'],
    full: ['CHỦ NHẬT', 'THỨ HAI', 'THỨ BA', 'THỨ TƯ', 'THỨ NĂM', 'THỨ SÁU', 'THỨ BẢY'],
  },
  bn: {
    short: ['রবি', 'সোম', 'মঙ্গল', 'বুধ', 'বৃহঃ', 'শুক্র', 'শনি'],
    letter: ['র', 'সো', 'ম', 'বু', 'বৃ', 'শু', 'শ'],
    full: ['রবিবার', 'সোমবার', 'মঙ্গলবার', 'বুধবার', 'বৃহস্পতিবার', 'শুক্রবার', 'শনিবার'],
  },
  uk: {
    short: ['НД', 'ПН', 'ВТ', 'СР', 'ЧТ', 'ПТ', 'СБ'],
    letter: ['Н', 'П', 'В', 'С', 'Ч', 'П', 'С'],
    full: ['НЕДІЛЯ', 'ПОНЕДІЛОК', 'ВІВТОРОК', 'СЕРЕДА', 'ЧЕТВЕР', 'П’ЯТНИЦЯ', 'СУБОТА'],
  },
};

export function getWeekdayLabels(
  language: CalendarLanguage,
  weekStart: WeekStart,
  format: WeekdayFormat
): string[] {
  const base = WEEKDAY_NAMES[language][format];
  if (weekStart === 0) return base;
  return [...base.slice(1), base[0]];
}

export function getDaysInMonth(year: number, month: number): number {
  return new Date(year, month + 1, 0).getDate();
}

export function getFirstColumnOffset(
  year: number,
  month: number,
  weekStart: WeekStart
): number {
  const jsDay = new Date(year, month, 1).getDay(); // 0=Sun..6=Sat
  return (jsDay - weekStart + 7) % 7;
}

export function getCalendarRowCount(
  year: number,
  month: number,
  weekStart: WeekStart
): number {
  const offset = getFirstColumnOffset(year, month, weekStart);
  const days = getDaysInMonth(year, month);
  return Math.ceil((offset + days) / 7);
}

const nthWeekdayOfMonth = (
  y: number,
  m: number,
  weekday: number,
  n: number
): number => 1 + ((weekday - new Date(y, m, 1).getDay() + 7) % 7) + (n - 1) * 7;

const lastWeekdayOfMonth = (y: number, m: number, weekday: number): number => {
  const last = new Date(y, m + 1, 0);
  return last.getDate() - ((last.getDay() - weekday + 7) % 7);
};

export function computeEaster(y: number): [number, number] {
  const a = y % 19;
  const b = Math.floor(y / 100);
  const c = y % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  return [
    Math.floor((h + l - 7 * m + 114) / 31) - 1,
    ((h + l - 7 * m + 114) % 31) + 1,
  ];
}

export function getHolidaysForYear(
  year: number,
  preset: HolidayPreset
): Record<string, string> {
  if (preset === 'none') return {};
  const map: Record<string, string> = {};
  const set = (m: number, d: number, title: string) => {
    map[`${m}-${d}`] = title;
  };

  if (preset === 'us') {
    const [em, ed] = computeEaster(year);
    set(0, 1, 'New Year’s Day');
    set(0, nthWeekdayOfMonth(year, 0, 1, 3), 'Martin Luther King Jr. Day');
    set(1, 14, 'Valentine’s Day');
    set(1, nthWeekdayOfMonth(year, 1, 1, 3), 'Presidents’ Day');
    set(2, 8, 'International Women’s Day');
    set(em, ed, 'Easter');
    set(3, 22, 'Earth Day');
    set(4, 1, 'International Workers’ Day');
    set(4, nthWeekdayOfMonth(year, 4, 0, 2), 'Mother’s Day');
    set(4, lastWeekdayOfMonth(year, 4, 1), 'Memorial Day');
    set(5, 19, 'Juneteenth');
    set(5, nthWeekdayOfMonth(year, 5, 0, 3), 'Father’s Day');
    set(6, 4, 'Independence Day');
    set(8, nthWeekdayOfMonth(year, 8, 1, 1), 'Labor Day');
    set(9, nthWeekdayOfMonth(year, 9, 1, 2), 'Indigenous Peoples’ Day');
    set(9, 31, 'Halloween');
    set(10, 11, 'Veterans Day');
    set(10, nthWeekdayOfMonth(year, 10, 4, 4), 'Thanksgiving');
    set(11, 25, 'Christmas Day');
    set(11, 31, 'New Year’s Eve');
    return map;
  }

  return map;
}

/**
 * Computes ISO 8601 week number (1-53) for a given calendar date.
 */
export function getISOWeekNumber(year: number, month: number, day: number): number {
  const target = new Date(Date.UTC(year, month, day));
  const dayNr = (target.getUTCDay() + 6) % 7;
  target.setUTCDate(target.getUTCDate() - dayNr + 3);
  const firstThursday = target.valueOf();
  target.setUTCMonth(0, 1);
  if (target.getUTCDay() !== 4) {
    target.setUTCMonth(0, 1 + ((4 - target.getUTCDay() + 7) % 7));
  }
  return 1 + Math.ceil((firstThursday - target.valueOf()) / 604800000);
}

const quarterIndex = (y: number, m: number, d: number): number =>
  Math.floor(
    ((Date.UTC(y, m, d, 12) - Date.UTC(2000, 0, 6, 18, 14)) /
      864e5 /
      29.530588853) *
      4
  );

export function getMoonPhaseAt(y: number, m: number, d: number): number {
  const cur = quarterIndex(y, m, d);
  const prev = quarterIndex(y, m, d - 1);
  return cur !== prev ? ((cur % 4) + 4) % 4 : -1;
}

export function getOffsetMonthYear(
  year: number,
  month: number,
  offset: number
): { year: number; month: number } {
  const total = year * 12 + month + offset;
  const targetYear = Math.floor(total / 12);
  const targetMonth = ((total % 12) + 12) % 12;
  return { year: targetYear, month: targetMonth };
}
