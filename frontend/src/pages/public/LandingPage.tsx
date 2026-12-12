import { useEffect, useState } from 'react';
import { ArrowRight, ArrowUpRight, BookOpenCheck, CalendarDays, ClipboardCheck, Code2, GraduationCap, Network, ScanLine } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.js';
import { useLocale } from '../../context/LocaleContext.js';
import { api } from '../../services/api.js';
import type { EventItem } from '../../types/index.js';

const eventPath = (event: EventItem) =>
  `/${event.eventType === 'hackathon' ? 'hackathons' : 'events'}/${event.slug || event._id}`;

export function LandingPage() {
  const { locale, t } = useLocale();
  const { user } = useAuth();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [catalog, setCatalog] = useState<'loading' | 'ready' | 'error'>('loading');
  const [attempt, setAttempt] = useState(0);
  const hostPath = user?.role === 'organizer' || user?.role === 'admin'
    ? '/organizer/dashboard'
    : '/login?redirect=/organizer/dashboard';
  const dateFormat = new Intl.DateTimeFormat(locale === 'mr' ? 'mr-IN' : 'en-IN', {
    dateStyle: 'medium',
    timeZone: 'Asia/Kolkata',
  });

  useEffect(() => {
    let active = true;
    api.getEvents({ dateFilter: 'upcoming', sort: 'soonest' })
      .then((response) => {
        if (!active) return;
        if (!response.success || !Array.isArray(response.events)) {
          setCatalog('error');
          return;
        }
        setEvents(response.events.slice(0, 6));
        setCatalog('ready');
      })
      .catch(() => {
        if (active) setCatalog('error');
      });
    return () => { active = false; };
  }, [attempt]);

  const pillars = [
    { title: t('Students', 'विद्यार्थी'), detail: t('Choose a challenge and save a project draft while offline.', 'आव्हान निवडा आणि ऑफलाइन प्रकल्पाचा मसुदा जतन करा.'), Icon: GraduationCap },
    { title: t('Institutions', 'संस्था'), detail: t('Host campus events and set the rules for each competition stage.', 'महाविद्यालयीन कार्यक्रम आयोजित करा आणि प्रत्येक फेरीचे नियम ठरवा.'), Icon: Network },
    { title: t('Events', 'कार्यक्रम'), detail: t('Register for events and use a signed QR pass to check in.', 'कार्यक्रमांसाठी नोंदणी करा आणि प्रवेशासाठी QR पास वापरा.'), Icon: CalendarDays },
    { title: t('Hackathons', 'हॅकाथॉन'), detail: t('Submit the materials each round requires, from an idea pitch to a working prototype.', 'कल्पनेपासून कार्यरत प्रात्यक्षिकापर्यंत प्रत्येक फेरीसाठी आवश्यक सामग्री सादर करा.'), Icon: Code2 },
    { title: t('Evidence review', 'पुराव्यांचे परीक्षण'), detail: t('Give reviewers specific references to your submitted pitch or repository.', 'परीक्षकांना तुमच्या सादरीकरणाचे किंवा कोडचे नेमके संदर्भ द्या.'), Icon: BookOpenCheck },
    { title: t('Human decisions', 'मानवी निर्णय'), detail: t('Judges score independently and organizers approve who advances.', 'परीक्षक स्वतंत्र गुण देतात आणि पुढे कोण जाणार हे आयोजक मंजूर करतात.'), Icon: ClipboardCheck },
    { title: t('Credentials', 'प्रमाणपत्रे'), detail: t('Access your digital passes and verify issued certificates.', 'डिजिटल प्रवेशपत्रे मिळवा आणि जारी केलेली प्रमाणपत्रे पडताळा.'), Icon: ScanLine },
  ];
  const [activePillar, setActivePillar] = useState(0);
  const questions = [
    [t('What do I need to submit a project?', 'प्रकल्प सादर करण्यासाठी काय आवश्यक आहे?'), t('Register for the hackathon, then check the requirements for your round. An idea round may ask for a short description and pitch deck.', 'हॅकाथॉनसाठी नोंदणी करा, मग फेरीच्या सादरीकरणाच्या अटी तपासा. कल्पना फेरीत थोडक्यात वर्णन आणि सादरीकरण मागितले जाऊ शकते.')],
    [t('Who decides the results?', 'अधिकृत निकाल कोण ठरवतो?'), t('Judges score projects independently. The organizer reviews those assessments and publishes the results.', 'परीक्षक स्वतंत्रपणे गुण देतात. आयोजक परीक्षण पाहून निकाल प्रकाशित करतात.')],
    [t('How do I verify a certificate?', 'प्रमाणपत्र कसे पडताळायचे?'), t('Scan the QR code printed on the certificate to open its public verification page.', 'सार्वजनिक पडताळणीचे पान उघडण्यासाठी प्रमाणपत्रावरील QR कोड स्कॅन करा.')],
  ];

  return (
    <div className="civic-landing">
      <section className="civic-container civic-hero" aria-labelledby="landing-title">
        <div>
          <h1 id="landing-title">{t('Campus is where it starts.', 'सुरुवात कॅम्पसमधूनच होते.')}</h1>
          <p className="civic-intro">{t('Find events worth showing up for, meet your next teammate, and build something at a hackathon.', 'आवडीचे कार्यक्रम शोधा, तुमच्या पुढच्या संघसहकाऱ्याला भेटा आणि हॅकाथॉनमध्ये काहीतरी तयार करा.')}</p>
          <div className="civic-actions">
            <Link className="civic-button civic-button-primary" to="/hackathons">{t('Browse hackathons', 'हॅकाथॉन शोधा')} <ArrowRight size={18} aria-hidden="true" /></Link>
            <Link className="civic-text-link" to="/events">{t('See all events', 'सर्व कार्यक्रम पहा')}</Link>
          </div>
        </div>
        <figure className="innovation-network" aria-labelledby="network-title">
          <div className="network-heading">
            <h2 id="network-title">{t('How NexusGate connects people and projects', 'NexusGate लोकांना आणि प्रकल्पांना कसे जोडते')}</h2>
            <Network size={19} aria-hidden="true" />
          </div>
          <div className="network-map">
            {pillars.map(({ title, Icon }, index) => <button key={title} type="button" className={`network-node network-node-${index}`}
              aria-pressed={activePillar === index} onClick={() => setActivePillar(index)}>
              <Icon size={18} aria-hidden="true" /><span>{title}</span>
            </button>)}
          </div>
          <figcaption aria-live="polite"><strong>{pillars[activePillar].title}</strong><p>{pillars[activePillar].detail}</p></figcaption>
        </figure>
      </section>

      <section id="opportunities" className="civic-section" aria-labelledby="opportunities-title">
        <div className="civic-container landing-section">
          <h2 id="opportunities-title">{t('Upcoming events', 'आगामी कार्यक्रम')}</h2>
          <div>
            {catalog === 'loading' && <p role="status">{t('Loading events…', 'कार्यक्रम लोड होत आहेत…')}</p>}
            {catalog === 'error' && <div className="civic-status">
              <p role="status">{t('The event calendar is unavailable.', 'कार्यक्रमांची दिनदर्शिका उपलब्ध नाही.')}</p>
              <button className="civic-button" onClick={() => { setCatalog('loading'); setAttempt(attempt + 1); }}>{t('Try again', 'पुन्हा प्रयत्न करा')}</button>
            </div>}
            {catalog === 'ready' && (events.length ? (
              <ul className="event-schedule">
                {events.map((event) => (
                  <li key={event._id}>
                    <Link to={eventPath(event)}>
                      <time dateTime={event.startDate}>{dateFormat.format(new Date(event.startDate))}</time>
                      <div><h3>{event.title}</h3><p>{event.venueName}</p></div>
                      <ArrowUpRight size={17} aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>
            ) : <p>{t('There are no upcoming events listed.', 'आगामी कार्यक्रम अद्याप सूचीबद्ध नाहीत.')}</p>)}
          </div>
        </div>
      </section>

      <section className="civic-section" aria-labelledby="institutions-title">
        <div className="civic-container landing-section">
          <h2 id="institutions-title">{t('Hosting an event?', 'कार्यक्रम आयोजित करत आहात?')}</h2>
          <div>
            <p className="civic-intro">{t('Set up registration, issue QR passes, and manage submissions and judging from the organizer dashboard.', 'आयोजक डॅशबोर्डवर नोंदणी सुरू करा, QR पास जारी करा आणि सादरीकरण व परीक्षण सांभाळा.')}</p>
            <Link to={hostPath} className="civic-text-link">{t('Open organizer dashboard', 'आयोजक डॅशबोर्ड उघडा')} <ArrowUpRight size={17} aria-hidden="true" /></Link>
          </div>
        </div>
      </section>

      <section className="civic-section" aria-labelledby="questions-title">
        <div className="civic-container landing-section">
          <h2 id="questions-title">{t('Before you enter', 'सहभाग घेण्यापूर्वी')}</h2>
          <div className="civic-faq">
            {questions.map(([question, answer]) => <details key={question}><summary>{question}</summary><p>{answer}</p></details>)}
          </div>
        </div>
      </section>
    </div>
  );
}
