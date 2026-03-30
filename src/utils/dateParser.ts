import dayjs from 'dayjs';
import timezone from 'dayjs/plugin/timezone';
import utc from 'dayjs/plugin/utc';
import customParseFormat from 'dayjs/plugin/customParseFormat';

dayjs.extend(utc);
dayjs.extend(timezone);
dayjs.extend(customParseFormat);

export function parseEventDate(input: string): Date | null {
  const parsed = dayjs.tz(input, 'YYYY-MM-DD HH:mm', 'Asia/Seoul');
  if (!parsed.isValid()) return null;
  return parsed.toDate();
}

export function formatKST(date: Date): string {
  return dayjs(date).tz('Asia/Seoul').format('YYYY-MM-DD HH:mm');
}
