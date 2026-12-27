const MONTH_SHORT_ID = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
];

const DAY_SHORT_ID = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];

export function formatRupiah(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `Rp ${safe.toLocaleString("id-ID")}`;
}

export function formatRupiahCompact(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  if (Math.abs(safe) >= 1_000_000) {
    const jt = (safe / 1_000_000).toFixed(2).replace(/\.?0+$/, "");
    return `Rp ${jt.replace(".", ",")}jt`;
  }
  if (Math.abs(safe) >= 1_000) {
    return `Rp ${Math.round(safe / 1_000)}rb`;
  }
  return formatRupiah(safe);
}

export function parseLocalDate(isoDate: string): Date {
  const parts = isoDate.split("-").map((p) => Number(p));
  if (parts.length === 3 && parts.every((n) => Number.isFinite(n))) {
    return new Date(parts[0], parts[1] - 1, parts[2]);
  }
  return new Date(2026, 11, 18);
}

export function addDays(isoDate: string, days: number): Date {
  const d = parseLocalDate(isoDate);
  d.setDate(d.getDate() + days);
  return d;
}

export function formatDateRangeId(isoStart: string, totalDays: number): string {
  const start = parseLocalDate(isoStart);
  const end = addDays(isoStart, Math.max(0, totalDays - 1));
  const sameMonth =
    start.getMonth() === end.getMonth() &&
    start.getFullYear() === end.getFullYear();

  if (totalDays <= 1) {
    return `${start.getDate()} ${MONTH_SHORT_ID[start.getMonth()]} ${start.getFullYear()}`;
  }
  if (sameMonth) {
    return `${start.getDate()} - ${end.getDate()} ${MONTH_SHORT_ID[end.getMonth()]} ${end.getFullYear()}`;
  }
  return `${start.getDate()} ${MONTH_SHORT_ID[start.getMonth()]} - ${end.getDate()} ${MONTH_SHORT_ID[end.getMonth()]} ${end.getFullYear()}`;
}

export function formatShortDateId(date: Date): {
  dayName: string;
  dayNum: string;
  monthShort: string;
  year: number;
} {
  return {
    dayName: DAY_SHORT_ID[date.getDay()],
    dayNum: String(date.getDate()),
    monthShort: MONTH_SHORT_ID[date.getMonth()],
    year: date.getFullYear(),
  };
}

export function getTimeGreeting(): string {
  const hour = new Date().getHours();
  if (hour >= 4 && hour < 11) return "Selamat Pagi";
  if (hour >= 11 && hour < 15) return "Selamat Siang";
  if (hour >= 15 && hour < 18) return "Selamat Sore";
  return "Selamat Malam";
}

export function makeInitials(name: string, fallbackIndex: number): string {
  const cleaned = name.trim();
  if (!cleaned) return `A${fallbackIndex + 1}`;
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}
