import { lazy, Suspense, useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { OpportunityCalendar } from '../../components/OpportunityCalendar.js';
import { useAuth } from '../../context/AuthContext.js';
import { useLocale } from '../../context/LocaleContext.js';
import { api, resolveAssetUrl } from '../../services/api.js';
import type { EventItem, DomainItem } from '../../types/index.js';

const EventMap = lazy(() => import('../../components/EventMap.js').then((module) => ({ default: module.EventMap })));
const cacheKey = 'nexusgate-public-opportunities-v1';
const languageNames: Record<string, string> = { en: 'English', mr: 'मराठी', hi: 'हिन्दी', or: 'ଓଡ଼ିଆ' };
const initialFilters = { search: '', domain: 'All', dateFilter: 'upcoming', priceType: 'all', mode: '', language: '', accessibility: '', eligibility: '', sort: 'soonest' };

function readSaved(key: string): string[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(key) ?? '[]');
    return Array.isArray(saved) ? saved.filter((value) => typeof value === 'string') : [];
  } catch { return []; }
}

function readCache(type: 'all' | 'event' | 'hackathon'): EventItem[] | undefined {
  try {
    const cached = JSON.parse(localStorage.getItem(cacheKey) ?? '{}') as Record<string, EventItem[]>;
    return cached[type];
  } catch { return undefined; }
}

interface ExploreEventsProps {
  defaultType?: 'all' | 'event' | 'hackathon';
}

export function ExploreEvents({ defaultType = 'all' }: ExploreEventsProps) {
  const { t, locale } = useLocale();
  const { user } = useAuth();
  const savedKey = `nexusgate-saved-opportunities-${user?.id || 'local'}`;
  const [savedOnly, setSavedOnly] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [saved, setSaved] = useState(readSaved(savedKey));
  const [events, setEvents] = useState<EventItem[]>([]);
  const [domains, setDomains] = useState<DomainItem[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'offline' | 'error'>('loading');
  const [locationError, setLocationError] = useState(false);
  const [filters, setFilters] = useState(initialFilters);
  const [search, setSearch] = useState('');
  const [eligibility, setEligibility] = useState('');
  const [type, setType] = useState(defaultType);
  const [view, setView] = useState<'list' | 'grid' | 'calendar' | 'map'>('list');
  const [geo, setGeo] = useState<[number, number] | null>(null);
  const [radiusKm, setRadius] = useState(25);
  const [refresh, setRefresh] = useState(0);
  const dateFormat = new Intl.DateTimeFormat(locale === 'mr' ? 'mr-IN' : 'en-IN', { dateStyle: 'medium' });
  const modeLabels = {
    online: t('Online', 'ऑनलाइन'),
    'in-person': t('In person', 'प्रत्यक्ष'),
    hybrid: t('Hybrid', 'मिश्र'),
  };
  const visible = savedOnly ? events.filter((event) => saved.includes(event._id)) : events;
  const changed = (key: keyof typeof initialFilters, value: string) => setFilters((current) => ({ ...current, [key]: value }));

  useEffect(() => setType(defaultType), [defaultType]);
  useEffect(() => setSaved(readSaved(savedKey)), [savedKey]);
  useEffect(() => {
    let active = true;
    api.getDomains().then((result) => { if (active && result.success) setDomains(result.domains); }).catch(() => {});
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    setStatus('loading');
    api.getEvents({ ...filters, eventType: type, ...(geo && { lat: geo[0], lng: geo[1], radiusKm }) })
      .then((result) => {
        if (!active) return;
        if (!result.success) throw new Error('Catalog unavailable');
        setEvents(result.events);
        setStatus('ready');
        const unfiltered = !geo && Object.entries(filters).every(([key, value]) => value === initialFilters[key as keyof typeof initialFilters]);
        if (unfiltered) {
          try {
            const cached = JSON.parse(localStorage.getItem(cacheKey) ?? '{}');
            cached[type] = (result.events as EventItem[]).map((event) => ({
              _id: event._id, slug: event.slug, eventType: event.eventType, title: event.title, description: event.description?.slice(0, 240),
              venueName: event.venueName, address: event.address, startDate: event.startDate,
              registrationDeadline: event.registrationDeadline, eligibility: event.eligibility, price: event.price,
              participationMode: event.participationMode, participationLanguages: event.participationLanguages,
              accessibilityNotes: event.accessibilityNotes, location: event.location, coverImage: event.coverImage,
            }));
            localStorage.setItem(cacheKey, JSON.stringify(cached));
          } catch { /* Browsing can continue if storage is unavailable. */ }
        }
      }).catch(() => {
        if (!active) return;
        const cached = readCache(type);
        setEvents(cached ?? []);
        setStatus(cached ? 'offline' : 'error');
      });
    return () => { active = false; };
  }, [filters, geo, radiusKm, refresh, type]);

  function searchCatalog(event: FormEvent) {
    event.preventDefault();
    setFilters({ ...filters, search: search.trim(), eligibility: eligibility.trim() });
  }

  function saveOpportunity(id: string) {
    setSaved((previous) => {
      const next = previous.includes(id) ? previous.filter((value) => value !== id) : [...previous, id];
      try { localStorage.setItem(savedKey, JSON.stringify(next)); } catch { /* Keep the selection in this tab. */ }
      return next;
    });
  }

  function locate() {
    setLocationError(false);
    if (!navigator.geolocation) { setLocationError(true); return; }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => setGeo([coords.latitude, coords.longitude]),
      () => setLocationError(true),
      { timeout: 10000 },
    );
  }

  function select(key: 'dateFilter' | 'priceType' | 'domain' | 'mode' | 'language' | 'accessibility' | 'sort', title: string, options: [string, string][]) {
    return <label className="civic-field"><span>{title}</span><select value={filters[key]} onChange={(event) => changed(key, event.target.value)}>
      {options.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
    </select></label>;
  }

  return <div className="civic-container civic-workspace">
    <header className="page-heading">
      <h1>{defaultType === 'hackathon' ? t('Find a hackathon', 'हॅकाथॉन शोधा') : t('Find an event', 'कार्यक्रम शोधा')}</h1>
    </header>
    <form id="catalog-search" className="catalog-search" onSubmit={searchCatalog}>
      <label className="civic-field"><span>{t('Search by name or topic', 'नाव किंवा विषय शोधा')}</span>
        <input type="search" maxLength={150} value={search} onChange={(event) => setSearch(event.target.value)} />
      </label>
      <button className="civic-button civic-button-primary">{t('Search', 'शोधा')}</button>
    </form>
    <button type="button" className="civic-button catalog-filter-toggle" aria-expanded={filtersOpen} aria-controls="catalog-filters" onClick={() => setFiltersOpen(!filtersOpen)}>
      {filtersOpen ? t('Hide filters', 'फिल्टर लपवा') : t('Show filters', 'फिल्टर दाखवा')}
    </button>
    <div className="catalog-layout">
      <aside id="catalog-filters" className="catalog-filters" data-open={filtersOpen}>
        <div className="civic-section-heading"><h2>{t('Filters', 'फिल्टर')}</h2>
          <button type="button" className="civic-text-link" onClick={() => {
            setFilters(initialFilters); setSearch(''); setEligibility(''); setGeo(null); setSavedOnly(false);
          }}>{t('Clear', 'साफ करा')}</button>
        </div>
        <label className="civic-field"><span>{t('Eligibility keywords', 'पात्रतेचे कीवर्ड')}</span>
          <input form="catalog-search" maxLength={150} value={eligibility} onChange={(event) => setEligibility(event.target.value)} />
        </label>
        <label className="civic-field"><span>{t('Opportunity type', 'संधीचा प्रकार')}</span><select value={type}
          onChange={(event) => setType(event.target.value as typeof type)}>
          <option value="all">{t('All opportunities', 'सर्व संधी')}</option><option value="event">{t('Events', 'कार्यक्रम')}</option><option value="hackathon">{t('Hackathons', 'हॅकाथॉन')}</option>
        </select></label>
        {select('domain', t('Category', 'श्रेणी'), [['All', t('All categories', 'सर्व श्रेणी')], ...domains.map((domain): [string, string] => [domain.name, domain.name])])}
        {select('dateFilter', t('When', 'कधी'), [['upcoming', t('Upcoming', 'आगामी')], ['today', t('Today', 'आज')], ['this_week', t('Next seven days', 'पुढील सात दिवस')], ['all', t('All dates', 'सर्व तारखा')]])}
        {select('priceType', t('Entry fee', 'प्रवेश शुल्क'), [['all', t('Any price', 'कोणतेही शुल्क')], ['free', t('Free', 'मोफत')], ['paid', t('Paid', 'सशुल्क')]])}
        {select('mode', t('Participation format', 'सहभागाचा प्रकार'), [['', t('Any format', 'कोणताही प्रकार')], ...Object.entries(modeLabels)])}
        {select('language', t('Event language', 'कार्यक्रमाची भाषा'), [['', t('Any language', 'कोणतीही भाषा')], ...Object.entries(languageNames)])}
        {select('accessibility', t('Accessibility', 'प्रवेशयोग्यता'), [['', t('All opportunities', 'सर्व संधी')], ['true', t('With accessibility information', 'प्रवेशयोग्यता माहिती असलेल्या संधी')]])}
        {select('sort', t('Sort by', 'क्रम लावा'), [['soonest', t('Start date', 'प्रारंभ तारीख')], ['newest', t('Recently added', 'अलीकडे जोडलेले')], ['deadline', t('Registration deadline', 'नोंदणीची अंतिम तारीख')]])}
        <button className="civic-button" type="submit" form="catalog-search">{t('Apply search filters', 'शोध फिल्टर लागू करा')}</button>
      </aside>
      <section className="catalog-results" aria-label={t('Results', 'निकाल')}>
        <div className="catalog-toolbar civic-actions">
          <button className="civic-button" type="button" onClick={geo ? () => setGeo(null) : locate}>{geo ? t('Clear location filter', 'स्थान फिल्टर काढा') : t('Near me', 'जवळपास')}</button>
          {geo && <label className="civic-field">{t('Radius', 'अंतर')} · {radiusKm} km<input type="range" min={5} max={50} step={5}
            value={radiusKm} onChange={(event) => setRadius(Number(event.target.value))} /></label>}
          <button className="civic-button" type="button" aria-pressed={savedOnly} onClick={() => setSavedOnly(!savedOnly)}>{t('Saved opportunities', 'जतन केलेल्या संधी')}</button>
          <div className="section-tabs" role="group" aria-label={t('Display', 'दृश्य')}>
            {([['list', t('List', 'यादी')], ['grid', t('Grid', 'चौकटी')], ['calendar', t('Calendar', 'दिनदर्शिका')], ['map', t('Map', 'नकाशा')]] as const).map(([mode, label]) =>
              <button type="button"
                key={mode} aria-pressed={view === mode} onClick={() => setView(mode)}>{label}</button>)}
          </div>
        </div>
        {locationError && <p role="status">{t('Location was unavailable.', 'स्थान उपलब्ध नव्हते.')}</p>}
        {status === 'loading' && <p role="status">{t('Loading opportunities…', 'संधी लोड होत आहेत…')}</p>}
        {status === 'offline' && <p className="civic-status" role="status">{t('Showing the last saved catalog. Live filters need a connection.', 'शेवटची जतन केलेली यादी दिसत आहे. फिल्टरसाठी इंटरनेट आवश्यक आहे.')}</p>}
        {status === 'error' && <div className="civic-status"><p role="status">{t('The catalog could not be loaded.', 'यादी लोड करता आली नाही.')}</p>
          <button className="civic-button" onClick={() => setRefresh((value) => value + 1)}>{t('Try again', 'पुन्हा प्रयत्न करा')}</button>
        </div>}
        {(status === 'ready' || status === 'offline') && (visible.length ? view === 'calendar' ? <OpportunityCalendar events={visible} /> : view === 'map' && status === 'ready'
          ? <Suspense fallback={<p role="status">{t('Loading map…', 'नकाशा लोड होत आहे…')}</p>}>
            <EventMap events={visible} userLocation={geo} radiusKm={radiusKm} height="560px" />
          </Suspense>
          : <ul className={view === 'grid' && status === 'ready' ? 'civic-event-grid' : 'civic-evaluation-list'}>
            {visible.map((event) => <li key={event._id} className={view === 'grid' && status === 'ready' ? 'civic-submission' : ''}>
              {view === 'grid' && status === 'ready' && event.coverImage && <img className="aspect-video w-full object-cover" loading="lazy" src={resolveAssetUrl(event.coverImage)} alt="" />}
              <div>
                <Link className="civic-text-link" to={`/${event.eventType === 'hackathon' ? 'hackathons' : 'events'}/${event.slug || event._id}`}>{event.title}</Link>
                <p>{dateFormat.format(new Date(event.startDate))} · {event.venueName} · {event.price ? `₹${event.price}` : t('Free', 'मोफत')}</p>
                <p>{[event.eligibility, event.participationMode && modeLabels[event.participationMode], event.participationLanguages?.map((language) => languageNames[language] ?? language).join(', ')].filter(Boolean).join(' · ')}</p>
                {event.accessibilityNotes && <p>{event.accessibilityNotes}</p>}
              </div>
              <button className="civic-button" type="button" onClick={() => saveOpportunity(event._id)} aria-pressed={saved.includes(event._id)}>
                {saved.includes(event._id) ? t('Remove saved', 'जतनातून काढा') : t('Save', 'जतन करा')}
              </button>
            </li>)}
          </ul>
          : <p className="civic-status">{t('No matching opportunities.', 'जुळणाऱ्या संधी आढळल्या नाहीत.')}</p>)}
      </section>
    </div>
  </div>;
}
