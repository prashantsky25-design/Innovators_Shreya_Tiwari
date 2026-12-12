import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../services/api.js';

interface RosterEntry {
  externalId: string;
  displayName: string;
  course: string;
  region: string;
}

export function UniversityIntegration() {
  const [roster, setRoster] = useState<RosterEntry[]>();
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    api.getDemoUniversityRoster().then((result) => { if (active) setRoster(result.records); })
      .catch((error: Error) => { if (active) setStatus(error.message); });
    return () => { active = false; };
  }, []);

  async function importRoster() {
    setBusy(true);
    setStatus('');
    try {
      const result = await api.importDemoUniversityRoster();
      const list = await api.getDemoUniversityRoster();
      setRoster(list.records);
      setStatus(result.imported ? `Imported ${result.imported} synthetic records.` : 'All synthetic records were already imported.');
    } catch (error) { setStatus((error as Error).message); }
    finally { setBusy(false); }
  }

  return <div className="civic-container civic-workspace">
    <Link to="/organizer/dashboard" className="civic-text-link">Organizer dashboard</Link>
    <h1>University integration</h1>
    <p>Import a synthetic roster from the NexusGate demo university. The import saves records to your workspace for the demonstration.</p>
    <div className="civic-actions"><button className="civic-button civic-button-primary" disabled={busy} onClick={() => void importRoster()}>Import demo roster</button></div>
    {status && <p className="civic-status" role="status">{status}</p>}
    {roster && (roster.length ? <ul className="civic-evaluation-list">{roster.map((record) => <li key={record.externalId}>
      <div><strong>{record.displayName}</strong><p>{record.course} · {record.region}</p></div><span className="civic-kicker">{record.externalId}</span>
    </li>)}</ul> : <p className="civic-status">No imported records yet.</p>)}
  </div>;
}
