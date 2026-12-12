import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useLocale } from '../context/LocaleContext.js';
import type { EventItem } from '../types/index.js';

const keyFor = (date: Date) => `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;

export function OpportunityCalendar({ events }: { events: EventItem[] }) {
  const { locale, t } = useLocale();
  const language = locale === 'mr' ? 'mr-IN' : 'en-IN';
  const monthFormat = new Intl.DateTimeFormat(language, { month: 'long', year: 'numeric' });
  const weekdayFormat = new Intl.DateTimeFormat(language, { weekday: 'short' });
  const fullDate = new Intl.DateTimeFormat(language, { dateStyle: 'full' });
  const [cursor, setCursor] = useState(() => {
    const first = [...events].sort((a, b) => Date.parse(a.startDate) - Date.parse(b.startDate))[0];
    const date = first ? new Date(first.startDate) : new Date();
    return new Date(date.getFullYear(), date.getMonth(), 1);
  });
  const [selected, select] = useState<Date>();
  const days = useMemo(() => {
    const grouped = new Map<string, EventItem[]>();
    for (const event of events) {
      const key = keyFor(new Date(event.startDate));
      grouped.set(key, [...(grouped.get(key) ?? []), event]);
    }
    return grouped;
  }, [events]);
  const weekday = cursor.getDay();
  const monthDays = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0).getDate();
  const selectedEvents = selected ? days.get(keyFor(selected)) ?? [] : [];
  const shift = (amount: number) => {
    setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + amount, 1));
    select(undefined);
  };
  return <section className="civic-submission opportunity-calendar" aria-labelledby="calendar-current-month">
    <header className="civic-section-heading">
      <h2 id="calendar-current-month" aria-live="polite">{monthFormat.format(cursor)}</h2>
      <div className="civic-actions">
        <button className="civic-icon-button" type="button" onClick={() => shift(-1)} aria-label={t('Previous month', 'मागील महिना')}><ChevronLeft size={20} /></button>
        <button className="civic-icon-button" type="button" onClick={() => shift(1)} aria-label={t('Next month', 'पुढील महिना')}><ChevronRight size={20} /></button>
      </div>
    </header>
    <div className="calendar-grid">
      {Array.from({ length: 7 }, (_, day) => <span key={day} className="civic-kicker" aria-hidden="true">
        {weekdayFormat.format(new Date(2026, 0, 4 + day))}
      </span>)}
      {Array.from({ length: weekday }, (_, index) => <span key={`empty-${index}`} aria-hidden="true" />)}
      {Array.from({ length: monthDays }, (_, index) => {
        const date = new Date(cursor.getFullYear(), cursor.getMonth(), index + 1);
        const key = keyFor(date);
        const count = days.get(key)?.length ?? 0;
        return <button type="button" className="calendar-day" key={key} aria-pressed={Boolean(selected && keyFor(selected) === key)}
          aria-label={`${fullDate.format(date)} · ${count} ${t('opportunities', 'संधी')}`} onClick={() => select(date)}>
          <span>{index + 1}</span>{count > 0 && <small>{count}</small>}
        </button>;
      })}
    </div>
    {selected && <div>
      <h3>{fullDate.format(selected)}</h3>
      {selectedEvents.length ? <ul className="civic-evaluation-list">{selectedEvents.map((event) => <li key={event._id}>
        <Link className="civic-text-link" to={`/${event.eventType === 'hackathon' ? 'hackathons' : 'events'}/${event.slug || event._id}`}>{event.title}</Link>
        <span>{event.venueName}</span>
      </li>)}</ul> : <p>{t('No matching opportunities on this day.', 'या दिवशी जुळणाऱ्या संधी नाहीत.')}</p>}
    </div>}
  </section>;
}
