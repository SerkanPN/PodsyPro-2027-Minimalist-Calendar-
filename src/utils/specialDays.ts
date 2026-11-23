import type { CustomSpecialDay } from '../types/studio';

export const SPECIAL_DAYS_STORAGE_KEY = 'podsypro_custom_special_days_v1';

export interface SpecialDayTemplate {
  id: string;
  category: 'Birthday' | 'Anniversary' | 'Global' | 'Personal';
  label: string;
  defaultTitle: string;
  emoji: string;
  color: string;
  isAnnual: boolean;
  defaultMonth?: number;
  defaultDay?: number;
  stickerId?: string;
}

export const SPECIAL_DAY_TEMPLATES: SpecialDayTemplate[] = [
  {
    id: 'tpl-birthday-mom',
    category: 'Birthday',
    label: '🎂 Family Birthday',
    defaultTitle: 'Mom’s Birthday',
    emoji: '🎂',
    color: '#ec4899',
    isAnnual: true,
    stickerId: 'birthday-cake',
  },
  {
    id: 'tpl-birthday-friend',
    category: 'Birthday',
    label: '🎈 Best Friend Birthday',
    defaultTitle: 'Birthday Celebration',
    emoji: '🎈',
    color: '#8b5cf6',
    isAnnual: true,
    stickerId: 'party-popper',
  },
  {
    id: 'tpl-anniversary-wedding',
    category: 'Anniversary',
    label: '💍 Wedding Anniversary',
    defaultTitle: 'Wedding Anniversary',
    emoji: '💍',
    color: '#f43f5e',
    isAnnual: true,
    stickerId: 'wedding-rings',
  },
  {
    id: 'tpl-anniversary-work',
    category: 'Anniversary',
    label: '🏆 Work / Studio Milestone',
    defaultTitle: 'Business Anniversary',
    emoji: '🏆',
    color: '#f59e0b',
    isAnnual: true,
    stickerId: 'trophy',
  },
  {
    id: 'tpl-global-boxing',
    category: 'Global',
    label: '🎁 Boxing Day (UK/CA/AU)',
    defaultTitle: 'Boxing Day',
    emoji: '🎁',
    color: '#10b981',
    isAnnual: true,
    defaultMonth: 11,
    defaultDay: 26,
  },
  {
    id: 'tpl-global-bastille',
    category: 'Global',
    label: '🎆 Bastille Day (FR)',
    defaultTitle: 'Bastille Day',
    emoji: '🎆',
    color: '#3b82f6',
    isAnnual: true,
    defaultMonth: 6,
    defaultDay: 14,
  },
  {
    id: 'tpl-global-canada',
    category: 'Global',
    label: '🍁 Canada Day (CA)',
    defaultTitle: 'Canada Day',
    emoji: '🍁',
    color: '#ef4444',
    isAnnual: true,
    defaultMonth: 6,
    defaultDay: 1,
  },
  {
    id: 'tpl-global-anzac',
    category: 'Global',
    label: '🌺 ANZAC Day (AU/NZ)',
    defaultTitle: 'ANZAC Day',
    emoji: '🌺',
    color: '#dc2626',
    isAnnual: true,
    defaultMonth: 3,
    defaultDay: 25,
  },
  {
    id: 'tpl-personal-vacation',
    category: 'Personal',
    label: '✈️ Vacation / Trip',
    defaultTitle: 'Family Vacation',
    emoji: '✈️',
    color: '#06b6d4',
    isAnnual: false,
    stickerId: 'airplane',
  },
];

export const SPECIAL_DAY_EMOJIS = [
  '🎂', '💍', '🎉', '❤️', '⭐', '🌸', '✈️', '🏆', '🎓', '🎁', '🐾', '🏡', '☀️', '🌙', '🎵', '📌',
];

export function loadSpecialDaysFromStorage(): CustomSpecialDay[] {
  if (typeof window === 'undefined' || !window.localStorage) return [];
  try {
    const raw = window.localStorage.getItem(SPECIAL_DAYS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (d) =>
        d &&
        typeof d.id === 'string' &&
        typeof d.month === 'number' &&
        typeof d.day === 'number' &&
        typeof d.title === 'string'
    );
  } catch {
    return [];
  }
}

export function saveSpecialDaysToStorage(days: CustomSpecialDay[]): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(SPECIAL_DAYS_STORAGE_KEY, JSON.stringify(days));
  } catch {
    // ignore storage quota errors
  }
}

export function bulkUpdateSpecialDays(
  days: CustomSpecialDay[],
  selectedIds: string[],
  patch: Partial<Pick<CustomSpecialDay, 'color' | 'isAnnual' | 'emoji' | 'stickerId' | 'month'>>
): CustomSpecialDay[] {
  const idSet = new Set(selectedIds);
  return days.map((d) => (idSet.has(d.id) ? { ...d, ...patch } : d));
}

export function bulkDeleteSpecialDays(
  days: CustomSpecialDay[],
  selectedIds: string[]
): CustomSpecialDay[] {
  const idSet = new Set(selectedIds);
  return days.filter((d) => !idSet.has(d.id));
}

export function exportSpecialDaysJson(days: CustomSpecialDay[]): string {
  return JSON.stringify(days, null, 2);
}

export function importSpecialDaysJson(raw: string): CustomSpecialDay[] {
  const parsed = JSON.parse(raw);
  if (!Array.isArray(parsed)) {
    throw new Error('JSON must contain an array of special day objects.');
  }
  return parsed
    .filter((item) => item && typeof item.title === 'string')
    .map((item, idx) => ({
      id: typeof item.id === 'string' ? item.id : `imp-json-${Date.now()}-${idx}`,
      month: Math.max(0, Math.min(11, Number(item.month) || 0)),
      day: Math.max(1, Math.min(31, Number(item.day) || 1)),
      title: String(item.title).trim(),
      emoji: typeof item.emoji === 'string' ? item.emoji : undefined,
      color: typeof item.color === 'string' ? item.color : '#ef4444',
      stickerId: typeof item.stickerId === 'string' ? item.stickerId : undefined,
      isAnnual: item.isAnnual !== false,
    }));
}

function escapeCsvCell(val: string): string {
  if (/[",\n\r]/.test(val)) {
    return `"${val.replace(/"/g, '""')}"`;
  }
  return val;
}

export function exportSpecialDaysCsv(days: CustomSpecialDay[]): string {
  const header = ['month(1-12)', 'day(1-31)', 'title', 'emoji', 'color', 'repeat_every_year', 'sticker_id'];
  const rows = days.map((d) =>
    [
      String(d.month + 1),
      String(d.day),
      escapeCsvCell(d.title),
      escapeCsvCell(d.emoji || ''),
      escapeCsvCell(d.color || '#ef4444'),
      d.isAnnual !== false ? 'true' : 'false',
      escapeCsvCell(d.stickerId || ''),
    ].join(',')
  );
  return [header.join(','), ...rows].join('\n');
}

export function importSpecialDaysCsv(raw: string): CustomSpecialDay[] {
  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 0) return [];

  const result: CustomSpecialDay[] = [];
  const startIdx = lines[0].toLowerCase().includes('title') ? 1 : 0;

  for (let i = startIdx; i < lines.length; i++) {
    const cells: string[] = [];
    let current = '';
    let inQuotes = false;
    const line = lines[i];

    for (let c = 0; c < line.length; c++) {
      const ch = line[c];
      if (ch === '"') {
        if (inQuotes && line[c + 1] === '"') {
          current += '"';
          c++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === ',' && !inQuotes) {
        cells.push(current.trim());
        current = '';
      } else {
        current += ch;
      }
    }
    cells.push(current.trim());

    if (cells.length >= 3 && cells[2]) {
      const monthRaw = Number(cells[0]);
      const month = Math.max(0, Math.min(11, (Number.isFinite(monthRaw) ? monthRaw : 1) - 1));
      const dayRaw = Number(cells[1]);
      const day = Math.max(1, Math.min(31, Number.isFinite(dayRaw) ? dayRaw : 1));
      const title = cells[2];
      const emoji = cells[3] || undefined;
      const color = /^#[0-9a-f]{6}$/i.test(cells[4] || '') ? cells[4] : '#ef4444';
      const isAnnual = cells[5] ? cells[5].toLowerCase() !== 'false' && cells[5] !== '0' : true;
      const stickerId = cells[6] || undefined;

      result.push({
        id: `imp-csv-${Date.now()}-${i}`,
        month,
        day,
        title,
        emoji,
        color,
        isAnnual,
        stickerId,
      });
    }
  }
  return result;
}

export function exportSpecialDaysIcs(days: CustomSpecialDay[], year: number): string {
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//PodsyPro//2027 Calendar Minimal//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
  ];

  const stamp = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';

  for (const d of days) {
    const mm = String(d.month + 1).padStart(2, '0');
    const dd = String(d.day).padStart(2, '0');
    const dtStart = `${year}${mm}${dd}`;
    const summaryText = d.emoji ? `${d.emoji} ${d.title}` : d.title;

    lines.push('BEGIN:VEVENT');
    lines.push(`UID:${d.id}@musicposter.shop`);
    lines.push(`DTSTAMP:${stamp}`);
    lines.push(`DTSTART;VALUE=DATE:${dtStart}`);
    if (d.isAnnual !== false) {
      lines.push('RRULE:FREQ=YEARLY');
    }
    lines.push(`SUMMARY:${summaryText.replace(/[\r\n,;]/g, ' ')}`);
    lines.push('END:VEVENT');
  }

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}
