import React, { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { api, resolveAssetUrl } from '../../services/api.js';
import { ArrowLeft, ArrowRight, CalendarDays, Check, ChevronDown, MapPin, Plus, Trophy } from 'lucide-react';
import './event-editor.css';

const MapPinPicker = lazy(() => import('../../components/MapPinPicker.js').then((module) => ({ default: module.MapPinPicker })));

const DOMAIN_OPTIONS = [
  'AI/ML',
  'Web Development',
  'Software Development',
  'Data Science',
  'Cybersecurity',
  'Blockchain',
  'Hackathons',
  'Startups & Pitch',
  'Workshops & Bootcamps',
  'Seminars',
  'Sports',
  'Cultural & Arts',
  'Community Meetups',
];

// Helper to format ISO date to datetime-local input value
const formatToDatetimeLocal = (isoString?: string) => {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (isNaN(date.getTime())) return '';
  const pad = (n: number) => (n < 10 ? '0' + n : n);
  const YYYY = date.getFullYear();
  const MM = pad(date.getMonth() + 1);
  const DD = pad(date.getDate());
  const hh = pad(date.getHours());
  const mm = pad(date.getMinutes());
  return `${YYYY}-${MM}-${DD}T${hh}:${mm}`;
};

const STEPS = ['Details', 'Schedule', 'Location', 'Registration'] as const;
const SPONSOR_TIERS = ['Title', 'Gold', 'Silver', 'Partner'];
type Sponsor = { editorId: string; name: string; tier: string; logoUrl: string };

function imageAddress(input: string) {
  try {
    const url = new URL(input);
    if (url.hostname === 'www.google.com' || url.hostname === 'google.com') {
      return url.searchParams.get('imgurl') || url.searchParams.get('url') || input;
    }
  } catch { /* Let organizers finish pasting the address. */ }
  return input;
}

export function CreateEditEventPage() {
  const { id } = useParams<{ id?: string }>();
  return <EventEditor key={id ?? 'create'} id={id} />;
}

function EventEditor({ id }: { id?: string }) {
  const isEditMode = Boolean(id);
  const navigate = useNavigate();

  const [currentStep, setCurrentStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(isEditMode);
  const [error, setError] = useState('');
  const [loadError, setLoadError] = useState('');
  const [furthestStep, setFurthestStep] = useState(1);
  const stepHeading = useRef<HTMLHeadingElement>(null);

  // Form States
  const [eventType, setEventType] = useState<'event' | 'hackathon'>('event');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [domain, setDomain] = useState('');
  const [tags, setTags] = useState('');
  const [coverImage, setCoverImage] = useState('');
  const [eligibility, setEligibility] = useState('Open to All');
  const [participationMode, setParticipationMode] = useState('');
  const [participationLanguages, setParticipationLanguages] = useState<string[]>([]);
  const [accessibilityNotes, setAccessibilityNotes] = useState('');

  // Hackathon & Sponsor States
  const [prizePool, setPrizePool] = useState('');
  const [teamSizeMin, setTeamSizeMin] = useState('1');
  const [teamSizeMax, setTeamSizeMax] = useState('4');
  const [tracksInput, setTracksInput] = useState('');
  const [judgingInput, setJudgingInput] = useState('');
  const [sponsors, setSponsors] = useState<Sponsor[]>([]);

  // Step 2
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [registrationDeadline, setRegistrationDeadline] = useState('');
  const [timezone, setTimezone] = useState(() => Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kolkata');

  // Step 3 (Venue & Map)
  const [venueName, setVenueName] = useState('');
  const [address, setAddress] = useState('');
  const [showMap, setShowMap] = useState(false);
  const [coords, setCoords] = useState<{ lat: number; lng: number }>({
    lat: 28.628,
    lng: 77.3621,
  });

  // Step 4 (Capacity & Pricing)
  const [capacity, setCapacity] = useState('100');
  const [price, setPrice] = useState('0');
  const [instructions, setInstructions] = useState('');

  // Step 5 (Settings)
  const [certificateEnabled, setCertificateEnabled] = useState(true);
  const [galleryEnabled, setGalleryEnabled] = useState(true);

  // Pre-load event if in Edit Mode
  useEffect(() => {
    if (!id) return;

    let active = true;
    const loadEventData = async () => {
      setFetching(true);
      try {
        const res = await api.getEvent(id);
        if (!active) return;
        if (res.success && res.event) {
          const ev = res.event;
          setEventType(ev.eventType === 'hackathon' || ev.domain === 'Hackathons' ? 'hackathon' : 'event');
          setTitle(ev.title || '');
          setDescription(ev.description || '');
          setDomain(ev.domain || 'AI/ML');
          setTags(Array.isArray(ev.tags) ? ev.tags.join(', ') : '');
          setCoverImage(ev.coverImage || '');
          setEligibility(ev.eligibility || 'Open to All');
          setParticipationMode(ev.participationMode || '');
          setParticipationLanguages(ev.participationLanguages || []);
          setAccessibilityNotes(ev.accessibilityNotes || '');
          if (Array.isArray(ev.sponsors)) setSponsors(ev.sponsors.map(({ name, tier, logoUrl }: Sponsor) => ({ editorId: crypto.randomUUID(), name, tier: tier || 'Partner', logoUrl: logoUrl || '' })));
          if (ev.hackathonDetails) {
            setPrizePool(ev.hackathonDetails.prizePool || '');
            setTeamSizeMin(String(ev.hackathonDetails.teamSizeMin || 1));
            setTeamSizeMax(String(ev.hackathonDetails.teamSizeMax || 4));
            if (Array.isArray(ev.hackathonDetails.tracks)) setTracksInput(ev.hackathonDetails.tracks.join(', '));
            if (Array.isArray(ev.hackathonDetails.judgingCriteria)) setJudgingInput(ev.hackathonDetails.judgingCriteria.join(', '));
          }

          setStartDate(formatToDatetimeLocal(ev.startDate));
          setEndDate(formatToDatetimeLocal(ev.endDate));
          setRegistrationDeadline(formatToDatetimeLocal(ev.registrationDeadline));
          setTimezone(ev.timezone || 'Asia/Kolkata');

          setVenueName(ev.venueName || '');
          setAddress(ev.address || '');
          if (ev.location?.coordinates && ev.location.coordinates.length === 2) {
            setCoords({
              lat: ev.location.coordinates[1],
              lng: ev.location.coordinates[0],
            });
          }

          setCapacity(String(ev.capacity || 100));
          setPrice(String(ev.price || 0));
          setInstructions(ev.instructions || '');
          setCertificateEnabled(ev.certificateEnabled !== false);
          setGalleryEnabled(ev.galleryEnabled !== false);
        } else {
          setLoadError('This event could not be loaded.');
        }
      } catch (err: any) {
        if (active) setLoadError(err.message || 'This event could not be loaded.');
      } finally {
        if (active) setFetching(false);
      }
    };

    void loadEventData();
    return () => { active = false; };
  }, [id]);

  function changeStep(step: number) {
    setError('');
    setCurrentStep(step);
    setFurthestStep((previous) => Math.max(previous, step));
    requestAnimationFrame(() => stepHeading.current?.focus());
  }

  function validateStep(step: number) {
    if (step === 1) {
      if (!title.trim() || !domain || !description.trim()) return 'Enter a name, category and description.';
      if (eventType === 'hackathon' && (
        !Number.isInteger(Number(teamSizeMin)) || !Number.isInteger(Number(teamSizeMax)) ||
        Number(teamSizeMin) < 1 || Number(teamSizeMax) < Number(teamSizeMin)
      )) return 'Enter a valid team size range.';
    }
    if (step === 2) {
      if (!startDate || !endDate) return 'Enter the start and end times.';
      if (endDate <= startDate) return 'The event must end after it starts.';
      if (registrationDeadline && registrationDeadline > endDate) return 'Registration must close by the end of the event.';
      try {
        new Intl.DateTimeFormat('en', { timeZone: timezone.trim() });
      } catch {
        return 'Enter a time zone such as Asia/Kolkata.';
      }
    }
    if (step === 3 && (!venueName.trim() || !address.trim())) return 'Enter the venue and address or joining details.';
    if (step === 4 && (!Number.isInteger(Number(capacity)) || Number(capacity) < 1 || Number(price) < 0)) {
      return 'Enter at least one seat and a ticket price of zero or more.';
    }
    return '';
  }

  function updateSponsor(editorId: string, changes: Partial<Sponsor>) {
    setSponsors((previous) => previous.map((sponsor) => sponsor.editorId === editorId ? { ...sponsor, ...changes } : sponsor));
  }

  function readImage(file: File | undefined, save: (url: string) => void) {
    if (!file) return;
    if (!file.type.startsWith('image/') || file.size > 2 * 1024 * 1024) {
      setError('Choose an image no larger than 2 MB.');
      return;
    }
    setError('');
    const reader = new FileReader();
    reader.onload = () => save(String(reader.result));
    reader.onerror = () => setError('The image could not be read.');
    reader.readAsDataURL(file);
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;
    const last = currentStep === STEPS.length;
    for (let step = 1; step <= currentStep; step += 1) {
      const problem = validateStep(step);
      if (problem) {
        if (step !== currentStep) changeStep(step);
        setError(problem);
        return;
      }
    }
    if (!last) {
      changeStep(currentStep + 1);
      return;
    }
    setLoading(true);
    setError('');

    const payload = {
      eventType,
      title: title.trim(),
      description: description.trim(),
      domain,
      tags: tags.split(',').map((tag) => tag.trim()).filter(Boolean),
      coverImage,
      eligibility,
      participationMode,
      participationLanguages,
      accessibilityNotes,
      startDate: new Date(startDate).toISOString(),
      endDate: new Date(endDate).toISOString(),
      registrationDeadline: new Date(registrationDeadline || startDate).toISOString(),
      timezone: timezone.trim(),
      venueName: venueName.trim(),
      address: address.trim(),
      latitude: coords.lat,
      longitude: coords.lng,
      capacity: Number(capacity),
      price: Number(price),
      instructions,
      certificateEnabled,
      galleryEnabled,
      sponsors: sponsors.filter((sponsor) => sponsor.name.trim()).map(({ name, tier, logoUrl }) => ({ name: name.trim(), tier, logoUrl })),
      ...(eventType === 'hackathon' && {
        hackathonDetails: {
          prizePool,
          teamSizeMin: Number(teamSizeMin),
          teamSizeMax: Number(teamSizeMax),
          tracks: tracksInput.split(',').map((track) => track.trim()).filter(Boolean),
          judgingCriteria: judgingInput.split(',').map((criterion) => criterion.trim()).filter(Boolean),
        },
      }),
    };

    try {
      const result = id ? await api.updateEvent(id, payload) : await api.createEvent({ ...payload, status: 'published' });
      if (!result.success) throw new Error('The event could not be saved.');
      navigate('/organizer/dashboard');
    } catch (error) {
      setError(error instanceof Error ? error.message : 'The event could not be saved.');
    } finally {
      setLoading(false);
    }
  }

  const eventLabel = eventType === 'hackathon' ? 'hackathon' : 'event';
  const coverPreview = resolveAssetUrl(coverImage);
  const day = startDate ? new Date(startDate).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : '';

  return (
    <div className="civic-container civic-workspace event-editor">
      <header className="event-editor-header">
        <Link to="/organizer/dashboard" className="civic-text-link">
          <ArrowLeft size={16} aria-hidden="true" /> Dashboard
        </Link>
        <h1>{isEditMode ? `Edit ${eventLabel}` : eventType === 'hackathon' ? 'Create a hackathon' : 'Create an event'}</h1>
      </header>
      {fetching ? <p role="status">Loading event…</p> : loadError ? <p role="alert" className="civic-status">{loadError}</p> : (
        <div className="event-editor-layout">
          <aside className="event-editor-sidebar" data-review={currentStep === 4 || undefined}>
            <nav aria-label="Event setup">
              <ol className="event-editor-steps">
                {STEPS.map((label, index) => {
                  const step = index + 1;
                  return <li key={label}><button type="button" disabled={loading || step > furthestStep}
                    aria-current={currentStep === step ? 'step' : undefined} onClick={() => changeStep(step)}>
                    <span className="event-editor-step-number" aria-hidden="true">
                      {step < currentStep ? <Check size={15} /> : step}
                    </span>
                    {label}
                  </button></li>;
                })}
              </ol>
            </nav>
            <section className="event-editor-summary" aria-label="Listing summary">
              {coverPreview && <img src={coverPreview} alt="" className="event-editor-cover" />}
              <div className="event-editor-summary-copy">
                <p className="event-editor-meta">{eventType === 'hackathon' ? 'Hackathon' : domain || 'Community event'}</p>
                <h2>{title.trim() || 'Untitled ' + eventLabel}</h2>
                {day && <p><CalendarDays size={16} aria-hidden="true" />{day}</p>}
                {venueName.trim() && <p><MapPin size={16} aria-hidden="true" />{venueName.trim()}</p>}
                {currentStep === 4 && <p>{capacity || '0'} seats · {Number(price) > 0 ? `₹${price}` : 'Free entry'}</p>}
              </div>
            </section>
          </aside>

          <form className="event-editor-form" onSubmit={handleSubmit}>
            <header className="event-editor-section-heading">
              <h2 ref={stepHeading} tabIndex={-1}>{STEPS[currentStep - 1]}</h2>
              {currentStep === 1 && <p>What are you hosting?</p>}
              {currentStep === 2 && <p>Enter times in your device’s time zone.</p>}
              {currentStep === 4 && <p>Set the ticket price and what attendees receive.</p>}
            </header>
            <fieldset className="event-editor-fields" disabled={loading}>
              <legend className="sr-only">{STEPS[currentStep - 1]} fields</legend>
              {currentStep === 1 && <>
                <fieldset className="event-editor-types">
                  <legend className="sr-only">Event type</legend>
                  {([{ value: 'event', label: 'Community event', detail: 'Workshops, talks and meetups', Icon: CalendarDays },
                    { value: 'hackathon', label: 'Hackathon', detail: 'Team projects, tracks and judging', Icon: Trophy }] as const)
                    .map(({ value, label, detail, Icon }) => (
                      <label className="event-editor-type" key={value}>
                        <input type="radio" name="event-type" value={value} checked={eventType === value} onChange={() => {
                          setEventType(value);
                          if (value === 'hackathon' && !domain) setDomain('Hackathons');
                          if (value === 'event' && domain === 'Hackathons') setDomain('');
                        }} />
                        <Icon size={21} aria-hidden="true" />
                        <span><strong>{label}</strong><small>{detail}</small></span>
                      </label>
                    ))}
                </fieldset>
                <div className="event-editor-pair event-editor-identity">
                  <label className="civic-field"><span>{eventType === 'hackathon' ? 'Hackathon name' : 'Event name'}</span>
                    <input required value={title} onChange={(event) => setTitle(event.target.value)}
                      placeholder={eventType === 'hackathon' ? 'e.g. Campus Build Weekend' : 'e.g. Design Club Open House'} />
                  </label>
                  <label className="civic-field"><span>Category</span>
                    <select required value={domain} onChange={(event) => setDomain(event.target.value)}>
                      <option value="" disabled>Choose a category</option>
                      {[...new Set([...DOMAIN_OPTIONS, domain].filter((item) => item && (eventType === 'hackathon' || item !== 'Hackathons')))]
                        .map((item) => <option key={item}>{item}</option>)}
                    </select>
                  </label>
                </div>
                <label className="civic-field"><span>Description</span>
                  <textarea required rows={4} value={description} onChange={(event) => setDescription(event.target.value)}
                    placeholder="Tell attendees what they’ll do and who the event is for." />
                </label>
                {eventType === 'hackathon' && (
                  <section className="event-editor-group" aria-labelledby="hackathon-settings">
                    <h3 id="hackathon-settings">Hackathon settings</h3>
                    <div className="event-editor-pair">
                      <label className="civic-field"><span>Minimum team size</span>
                        <input type="number" required min={1} value={teamSizeMin} onChange={(event) => setTeamSizeMin(event.target.value)} />
                      </label>
                      <label className="civic-field"><span>Maximum team size</span>
                        <input type="number" required min={teamSizeMin || 1} value={teamSizeMax} onChange={(event) => setTeamSizeMax(event.target.value)} />
                      </label>
                    </div>
                    <label className="civic-field"><span>Prize pool (optional)</span>
                      <input value={prizePool} onChange={(event) => setPrizePool(event.target.value)} placeholder="e.g. ₹25,000" />
                    </label>
                    <label className="civic-field"><span>Tracks (optional)</span>
                      <input value={tracksInput} onChange={(event) => setTracksInput(event.target.value)} placeholder="Water Systems, Energy, Open Innovation" />
                      <small>Separate tracks with commas. Add Open Innovation if you want a catch-all track for every round.</small>
                    </label>
                    <label className="civic-field"><span>Judging criteria (optional)</span>
                      <input value={judgingInput} onChange={(event) => setJudgingInput(event.target.value)} />
                      <small>Separate criteria with commas. Configure round rubrics in Round Builder after publishing.</small>
                    </label>
                  </section>
                )}
                <details className="event-editor-options">
                  <summary>More options <ChevronDown size={18} aria-hidden="true" /></summary>
                  <div className="event-editor-extras">
                    <details>
                      <summary>Participation and accessibility <ChevronDown size={18} aria-hidden="true" /></summary>
                      <div className="event-editor-group">
                        <div className="event-editor-pair">
                          <label className="civic-field"><span>Eligibility</span>
                            <input value={eligibility} onChange={(event) => setEligibility(event.target.value)} />
                          </label>
                          <label className="civic-field"><span>Participation format</span>
                            <select value={participationMode} onChange={(event) => setParticipationMode(event.target.value)}>
                              <option value="">Unspecified</option><option value="online">Online</option>
                              <option value="in-person">In person</option><option value="hybrid">Hybrid</option>
                            </select>
                          </label>
                        </div>
                        <label className="civic-field"><span>Accessibility information</span>
                          <textarea rows={2} maxLength={2000} value={accessibilityNotes} onChange={(event) => setAccessibilityNotes(event.target.value)} />
                        </label>
                        <fieldset>
                          <legend>Event languages</legend>
                          <div className="event-editor-languages">
                            {Object.entries({ en: 'English', mr: 'मराठी', hi: 'हिन्दी', or: 'ଓଡ଼ିଆ' }).map(([code, name]) => (
                              <label key={code}>
                                <input type="checkbox" checked={participationLanguages.includes(code)} onChange={(event) =>
                                  setParticipationLanguages(event.target.checked ? [...participationLanguages, code] : participationLanguages.filter((language) => language !== code))} />
                                {name}
                              </label>
                            ))}
                          </div>
                        </fieldset>
                      </div>
                    </details>
                    <details>
                      <summary>Cover image and tags <ChevronDown size={18} aria-hidden="true" /></summary>
                      <div className="event-editor-group">
                        <label className="civic-field"><span>Cover image URL</span>
                          <input value={coverImage.startsWith('data:') ? '' : coverImage} placeholder="https://example.com/cover.jpg"
                            onChange={(event) => setCoverImage(imageAddress(event.target.value))} />
                        </label>
                        <label className="civic-field"><span>Or upload a cover image</span>
                          <input type="file" accept="image/*" onChange={(event) => readImage(event.target.files?.[0], setCoverImage)} />
                          <small>Up to 2 MB.</small>
                        </label>
                        {coverImage && <div><button className="civic-button" type="button" onClick={() => setCoverImage('')}>Remove cover</button></div>}
                        <label className="civic-field"><span>Tags</span>
                          <input value={tags} onChange={(event) => setTags(event.target.value)} placeholder="Design, Networking" />
                        </label>
                      </div>
                    </details>
                    <details>
                      <summary>Sponsors <ChevronDown size={18} aria-hidden="true" /></summary>
                      <div className="event-editor-group">
                        {sponsors.map((sponsor) => (
                          <section className="event-editor-sponsor" key={sponsor.editorId}>
                            <div className="event-editor-pair">
                              <label className="civic-field"><span>Sponsor name</span>
                                <input value={sponsor.name} onChange={(event) => updateSponsor(sponsor.editorId, { name: event.target.value })} />
                              </label>
                              <label className="civic-field"><span>Tier</span>
                                <select value={sponsor.tier} onChange={(event) => updateSponsor(sponsor.editorId, { tier: event.target.value })}>
                                  {SPONSOR_TIERS.map((tier) => <option key={tier}>{tier}</option>)}
                                </select>
                              </label>
                            </div>
                            <label className="civic-field"><span>Logo URL</span>
                              <input value={sponsor.logoUrl.startsWith('data:') ? '' : sponsor.logoUrl}
                                onChange={(event) => updateSponsor(sponsor.editorId, { logoUrl: event.target.value })} />
                            </label>
                            <label className="civic-field"><span>Or upload a logo</span>
                              <input type="file" accept="image/png,image/jpeg" onChange={(event) =>
                                readImage(event.target.files?.[0], (logoUrl) => updateSponsor(sponsor.editorId, { logoUrl }))} />
                            </label>
                            <div><button className="civic-button" type="button"
                              onClick={() => setSponsors((previous) => previous.filter((item) => item.editorId !== sponsor.editorId))}>Remove sponsor</button></div>
                          </section>
                        ))}
                        {sponsors.length < 4 && <div><button className="civic-button" type="button" onClick={() =>
                          setSponsors((previous) => [...previous, { editorId: crypto.randomUUID(), name: '', tier: 'Partner', logoUrl: '' }])}>
                          <Plus size={16} aria-hidden="true" /> Add sponsor
                        </button></div>}
                      </div>
                    </details>
                  </div>
                </details>
              </>}

              {currentStep === 2 && <>
                <div className="event-editor-pair">
                  <label className="civic-field"><span>Starts</span>
                    <input type="datetime-local" required value={startDate} onChange={(event) => setStartDate(event.target.value)} />
                  </label>
                  <label className="civic-field"><span>Ends</span>
                    <input type="datetime-local" required min={startDate || undefined} value={endDate} onChange={(event) => setEndDate(event.target.value)} />
                  </label>
                </div>
                <label className="civic-field"><span>Registration closes (optional)</span>
                  <input type="datetime-local" max={endDate || undefined} value={registrationDeadline} onChange={(event) => setRegistrationDeadline(event.target.value)} />
                  <small>Defaults to the start of the event.</small>
                </label>
                <label className="civic-field"><span>Event time zone</span>
                  <input required value={timezone} onChange={(event) => setTimezone(event.target.value)} placeholder="Asia/Kolkata" />
                </label>
              </>}

              {currentStep === 3 && <>
                <label className="civic-field"><span>{participationMode === 'online' ? 'Online venue' : 'Venue name'}</span>
                  <input required value={venueName} onChange={(event) => setVenueName(event.target.value)}
                    placeholder={participationMode === 'online' ? 'e.g. Zoom' : 'e.g. Main Campus Auditorium'} />
                </label>
                <label className="civic-field"><span>{participationMode === 'online' ? 'Joining details' : 'Address'}</span>
                  <input required value={address} onChange={(event) => setAddress(event.target.value)} />
                </label>
                {participationMode !== 'online' && (
                  <details className="event-editor-location" open={showMap} onToggle={(event) => setShowMap(event.currentTarget.open)}>
                    <summary>Set the venue pin <ChevronDown size={18} aria-hidden="true" /></summary>
                    <div className="event-editor-group">
                      {showMap && <Suspense fallback={<p role="status">Loading map…</p>}>
                        <MapPinPicker lat={coords.lat} lng={coords.lng} onChange={setCoords} height="260px" />
                      </Suspense>}
                    </div>
                  </details>
                )}
              </>}

              {currentStep === 4 && <>
                <div className="event-editor-pair">
                  <label className="civic-field"><span>Available seats</span>
                    <input type="number" min={1} required value={capacity} onChange={(event) => setCapacity(event.target.value)} />
                  </label>
                  <label className="civic-field"><span>Ticket price (₹)</span>
                    <input type="number" min={0} step="0.01" value={price} onChange={(event) => setPrice(event.target.value)} />
                    <small>Enter 0 for free entry.</small>
                  </label>
                </div>
                <label className="civic-field"><span>Instructions for attendees (optional)</span>
                  <textarea rows={3} value={instructions} onChange={(event) => setInstructions(event.target.value)} />
                </label>
                <label className="event-editor-check">
                  <input type="checkbox" checked={certificateEnabled} onChange={(event) => setCertificateEnabled(event.target.checked)} />
                  <span><strong>Attendance certificates</strong><small>Issue a verifiable certificate after check-in.</small></span>
                </label>
                <label className="event-editor-check">
                  <input type="checkbox" checked={galleryEnabled} onChange={(event) => setGalleryEnabled(event.target.checked)} />
                  <span><strong>Photo gallery</strong><small>Show a gallery link on the event page.</small></span>
                </label>
              </>}
            </fieldset>
            {error && <p className="event-editor-error" role="alert">{error}</p>}
            <footer className="event-editor-actions">
              {currentStep > 1 ? <button className="civic-button" type="button" disabled={loading} onClick={() => changeStep(currentStep - 1)}>
                <ArrowLeft size={16} aria-hidden="true" /> Back
              </button> : <Link className="civic-text-link" to="/organizer/dashboard">Cancel</Link>}
              <button className="civic-button civic-button-primary" type="submit" disabled={loading}>
                {currentStep < STEPS.length ? <>Continue <ArrowRight size={16} aria-hidden="true" /></> :
                  loading ? 'Saving…' : isEditMode ? 'Save changes' : `Publish ${eventLabel}`}
              </button>
            </footer>
          </form>
        </div>
      )}
    </div>
  );
}
