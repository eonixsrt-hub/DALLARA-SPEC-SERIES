import { D2Round } from '../data/d2Data';
import { RaceRound } from '../types/league';

export const CALENDAR_FEED_PATH = '/dallara-spec-series-s1.ics';
export const D2_CALENDAR_FEED_PATH = '/dallara-spec-series-dss2-s1.ics';
export const RACE_START_UTC = '160000Z';
export const RACE_END_UTC = '173000Z';

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,');
}

function toCompactDate(isoDate: string): string {
  return isoDate.replace(/-/g, '');
}

interface IcsEventSpec {
  uid: string;
  summary: string;
  description: string;
  location: string;
  startISO: string;
}

function roundToEvents(round: RaceRound): IcsEventSpec[] {
  const events: IcsEventSpec[] = [];
  const location = `${round.circuit}, ${round.city}, ${round.country}`;

  if (round.isSprintWeekend && round.sprintDateISO) {
    events.push({
      uid: `${round.id}-sprint@dallaraspecseries`,
      summary: `DSS1 R${round.roundNumber} Sprint — ${round.shortName}`,
      description: [
        `Dallara Spec Series (DSS1) · Season 1 · Round ${round.roundNumber} Sprint`,
        `${round.name} — ${round.circuit}`,
        `Start time: 4:00 PM GMT`,
        `Distance: ${round.sprintLaps ?? 16} laps · Circuit length: ${round.lengthKm} km`,
        'GT7 Super Formula SF23 League',
      ].join('\n'),
      location,
      startISO: round.sprintDateISO,
    });
  }

  const label = round.isSeasonFinale
    ? 'Season Finale'
    : round.isSprintWeekend
      ? 'Feature Race'
      : round.name;

  events.push({
    uid: `${round.id}-race@dallaraspecseries`,
    summary: `DSS1 R${round.roundNumber} — ${round.shortName}${round.isSeasonFinale ? ' (Finale)' : ''}`,
    description: [
      `Dallara Spec Series (DSS1) · Season 1 · Round ${round.roundNumber} (${label})`,
      `${round.name} — ${round.circuit}`,
      `Start time: 4:00 PM GMT`,
      `Distance: ${round.laps} laps (${round.distanceKm} km) · ${round.turns} turns`,
      'GT7 Super Formula SF23 League',
    ].join('\n'),
    location,
    startISO: round.dateISO,
  });

  return events;
}

function d2RoundToEvent(round: D2Round): IcsEventSpec {
  const location = `${round.circuit}, ${round.city}, ${round.country}`;
  const label = round.isSeasonFinale ? 'Season Finale' : round.name;

  return {
    uid: `${round.id}-race@dallaraspecseries`,
    summary: `DSS2 R${round.roundNumber} — ${round.shortName}${round.isSeasonFinale ? ' (Finale)' : ''}`,
    description: [
      `Dallara Spec Series (DSS2) · Season 1 · Round ${round.roundNumber} (${label})`,
      `${round.name} — ${round.circuit}`,
      `Start time: Saturday 4:00 PM GMT`,
      `Circuit length: ${round.lengthKm} km · ${round.turns} turns`,
      'GT7 Super Formula SF23 League',
    ].join('\n'),
    location,
    startISO: round.dateISO,
  };
}

function serializeIcs(events: IcsEventSpec[], calName: string, calDesc: string): string {
  const dtStamp = '20261220T000000Z';
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Dallara Spec Series//Season 1 Calendar//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeIcsText(calName)}`,
    `X-WR-CALDESC:${escapeIcsText(calDesc)}`,
  ];

  for (const ev of events) {
    const day = toCompactDate(ev.startISO);
    lines.push(
      'BEGIN:VEVENT',
      `UID:${ev.uid}`,
      `DTSTAMP:${dtStamp}`,
      `DTSTART:${day}T${RACE_START_UTC}`,
      `DTEND:${day}T${RACE_END_UTC}`,
      `SUMMARY:${escapeIcsText(ev.summary)}`,
      `DESCRIPTION:${escapeIcsText(ev.description)}`,
      `LOCATION:${escapeIcsText(ev.location)}`,
      'STATUS:CONFIRMED',
      'TRANSP:OPAQUE',
      'END:VEVENT',
    );
  }

  lines.push('END:VCALENDAR');
  return `${lines.join('\r\n')}\r\n`;
}

export function buildCalendarIcs(rounds: RaceRound[], calName: string): string {
  const events = rounds.flatMap(roundToEvents);
  return serializeIcs(
    events,
    calName,
    'GT7 Super Formula SF23 League — DSS1 Season 1 Schedule (4:00 PM GMT)',
  );
}

export function buildD2CalendarIcs(rounds: D2Round[], calName: string): string {
  const events = rounds.map(d2RoundToEvent);
  return serializeIcs(
    events,
    calName,
    'GT7 Super Formula SF23 League — DSS2 Season 1 Schedule (Saturdays 4:00 PM GMT)',
  );
}

export function downloadIcsFile(content: string, filename: string): void {
  const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function getCalendarFeedUrl(path: string = CALENDAR_FEED_PATH): string {
  if (typeof window === 'undefined') return path;
  return `${window.location.origin}${path}`;
}

export function getWebcalUrl(path: string = CALENDAR_FEED_PATH): string {
  const httpUrl = getCalendarFeedUrl(path);
  return httpUrl.replace(/^https?:\/\//i, 'webcal://');
}

export function getGoogleCalendarUrl(round: RaceRound): string {
  const day = toCompactDate(round.dateISO);
  const title = `DSS1 R${round.roundNumber} — ${round.shortName}${round.isSeasonFinale ? ' (Season Finale)' : ''}`;
  const details = [
    `Dallara Spec Series (DSS1) · Season 1 · Round ${round.roundNumber}`,
    `${round.name} — ${round.circuit}`,
    `Start time: 4:00 PM GMT`,
    `${round.laps} laps (${round.distanceKm} km) · ${round.turns} turns`,
    'GT7 Super Formula SF23 League',
  ].join('\n');
  const location = `${round.circuit}, ${round.city}, ${round.country}`;

  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: title,
    dates: `${day}T${RACE_START_UTC}/${day}T${RACE_END_UTC}`,
    details,
    location,
  });

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function getD2GoogleCalendarUrl(round: D2Round): string {
  const day = toCompactDate(round.dateISO);
  const title = `DSS2 R${round.roundNumber} — ${round.shortName}${round.isSeasonFinale ? ' (Season Finale)' : ''}`;
  const details = [
    `Dallara Spec Series (DSS2) · Season 1 · Round ${round.roundNumber}`,
    `${round.name} — ${round.circuit}`,
    `Start time: Saturday 4:00 PM GMT`,
    `${round.lengthKm} km · ${round.turns} turns`,
    'GT7 Super Formula SF23 League',
  ].join('\n');
  const location = `${round.circuit}, ${round.city}, ${round.country}`;

  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: title,
    dates: `${day}T${RACE_START_UTC}/${day}T${RACE_END_UTC}`,
    details,
    location,
  });

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}
