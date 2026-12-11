import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api, resolveAssetUrl } from '../../services/api.js';
import { HackathonSubmissionItem } from '../../types/index.js';
import {
  Users,
  Search,
  Download,
  CheckCircle2,
  Clock,
  ArrowLeft,
  Mail,
  QrCode,
  Building,
  Calendar,
  Copy,
  Check,
  Code2,
  ExternalLink,
  FileText,
  Terminal,
} from 'lucide-react';

export const ManageRegistrationsPage: React.FC = () => {
  const { eventId } = useParams<{ eventId: string }>();
  const [registrations, setRegistrations] = useState<any[]>([]);
  const [submissionsByUser, setSubmissionsByUser] = useState<Record<string, HackathonSubmissionItem>>({});
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const fetchRegistrations = async () => {
    if (!eventId) return;
    try {
      const [regRes, subRes] = await Promise.all([
        api.getEventRegistrations(eventId),
        api.getEventSubmissions(eventId).catch(() => ({ success: false, submissions: [] })),
      ]);
      if (regRes.success) {
        setRegistrations(regRes.registrations || []);
      }
      if (subRes.success && Array.isArray(subRes.submissions)) {
        const map: Record<string, HackathonSubmissionItem> = {};
        for (const s of subRes.submissions) {
          const uid = typeof s.userId === 'object' ? s.userId?._id : s.userId;
          if (uid) map[String(uid)] = s;
        }
        setSubmissionsByUser(map);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRegistrations();
  }, [eventId]);

  const filteredRegistrations = registrations.filter((reg) => {
    const term = search.toLowerCase();
    const name = reg.userId?.name?.toLowerCase() || '';
    const email = reg.userId?.email?.toLowerCase() || '';
    const code = reg.ticket?.ticketCode?.toLowerCase() || '';
    return name.includes(term) || email.includes(term) || code.includes(term);
  });

  const exportCSV = () => {
    const headers = ['Name', 'Email', 'Organization', 'Ticket Code', 'Status', 'Registered At'];
    const rows = filteredRegistrations.map((r) => [
      r.userId?.name || '',
      r.userId?.email || '',
      r.userId?.organization || '',
      r.ticket?.ticketCode || '',
      r.status,
      new Date(r.registeredAt).toLocaleString(),
    ]);

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((e) => e.map((x) => `"${x}"`).join(','))].join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `attendees_${eventId}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleManualCheckIn = async (ticketCode: string) => {
    if (!ticketCode) return;
    try {
      await api.scanTicket({ tokenOrCode: ticketCode, eventId });
      fetchRegistrations();
    } catch (err: any) {
      alert(err.message || 'Check-in failed');
    }
  };

  const copyTicketCode = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <Link
        to="/organizer/dashboard"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-indigo-600 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Dashboard
      </Link>

      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Attendee Registrations
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Total {registrations.length} registered participants
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <Link
            to={`/organizer/events/${eventId}/submissions`}
            className="flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#F2BC79]/25 hover:bg-[#F2BC79]/40 border border-[#F2BC79]/50 text-[#11468C] dark:text-[#F2BC79] font-bold text-xs shadow-sm transition-all cursor-pointer"
          >
            <Terminal className="w-4 h-4" />
            AI Judge &amp; Submissions
          </Link>
          <Link
            to="/organizer/scanner"
            className="flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-emerald-600 text-white font-bold text-xs shadow-sm hover:bg-emerald-700 transition-all cursor-pointer"
          >
            <QrCode className="w-4 h-4" />
            Open Scanner
          </Link>
          <button
            onClick={exportCSV}
            className="flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:border-indigo-500 text-slate-700 dark:text-slate-300 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Export CSV
          </button>
        </div>
      </div>

      {/* Search Input */}
      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          placeholder="Filter attendees by name, email, or ticket code..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-none dark:text-white"
        />
      </div>

      {/* Mobile Card List (md:hidden) */}
      <div className="block md:hidden space-y-3">
        {loading ? (
          <div className="space-y-3 animate-pulse">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-28 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl" />
            ))}
          </div>
        ) : filteredRegistrations.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">
            No attendees matching your query.
          </div>
        ) : (
          filteredRegistrations.map((reg) => {
            const isCheckedIn = reg.ticket?.status === 'checked_in';
            const uid = typeof reg.userId === 'object' ? reg.userId?._id : reg.userId;
            const sub = uid ? submissionsByUser[String(uid)] : undefined;
            return (
              <div
                key={reg._id}
                className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                      {reg.userId?.name}
                    </h3>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      {reg.userId?.email}
                    </div>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold ${
                      isCheckedIn
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                        : 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300'
                    }`}
                  >
                    {isCheckedIn ? <CheckCircle2 className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                    {isCheckedIn ? 'Attended' : 'Registered'}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs text-slate-500 pt-2 border-t border-slate-100 dark:border-slate-800/80">
                  <div className="flex items-center gap-1.5">
                    <Building className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="truncate">{reg.userId?.organization || 'Individual'}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>{new Date(reg.registeredAt).toLocaleDateString()}</span>
                  </div>
                </div>

                {sub && (
                  <div className="p-2.5 rounded-xl bg-[#FDF7F4] dark:bg-slate-800/70 border border-[#F2C4B3]/60 dark:border-slate-700 space-y-1.5">
                    <div className="text-[11px] font-bold text-[#11468C] dark:text-[#F2BC79] truncate">
                      Project: {sub.projectTitle}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <a
                        href={sub.githubUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[11px] font-bold text-slate-700 dark:text-slate-200"
                      >
                        <Code2 className="w-3 h-3" /> GitHub
                      </a>
                      <a
                        href={sub.prototypeUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[11px] font-bold text-[#0F528C] dark:text-[#0798F2]"
                      >
                        <ExternalLink className="w-3 h-3" /> Prototype
                      </a>
                      <a
                        href={resolveAssetUrl(sub.pptUrl)}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[11px] font-bold text-[#11468C] dark:text-[#F2BC79]"
                      >
                        <FileText className="w-3 h-3" /> PPT
                      </a>
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800/80">
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono text-xs font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/60 px-2 py-1 rounded-lg">
                      {reg.ticket?.ticketCode || '—'}
                    </span>
                    {reg.ticket?.ticketCode && (
                      <button
                        type="button"
                        onClick={() => copyTicketCode(reg.ticket.ticketCode)}
                        className="p-1 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 cursor-pointer"
                        title="Copy ticket code"
                      >
                        {copiedCode === reg.ticket.ticketCode ? (
                          <Check className="w-3.5 h-3.5 text-emerald-500" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    )}
                  </div>

                  {!isCheckedIn && reg.ticket?.ticketCode && (
                    <button
                      onClick={() => handleManualCheckIn(reg.ticket.ticketCode)}
                      className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-xs cursor-pointer"
                    >
                      Verify Check-in
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Desktop/Tablet Table (hidden md:block) */}
      <div className="hidden md:block bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-md overflow-hidden">
        {loading ? (
          <div className="p-8 space-y-3 animate-pulse">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-10 bg-slate-100 dark:bg-slate-800 rounded-lg" />
            ))}
          </div>
        ) : filteredRegistrations.length === 0 ? (
          <div className="p-12 text-center text-xs text-slate-500">
            No attendees matching your query.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 uppercase tracking-wider text-[10px] border-b border-slate-100 dark:border-slate-800">
                <tr>
                  <th className="px-6 py-3.5">Participant</th>
                  <th className="px-6 py-3.5">Organization</th>
                  <th className="px-6 py-3.5">Project, GitHub &amp; PPT</th>
                  <th className="px-6 py-3.5">Ticket Code</th>
                  <th className="px-6 py-3.5">Status</th>
                  <th className="px-6 py-3.5">Registration Date</th>
                  <th className="px-6 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
                {filteredRegistrations.map((reg) => {
                  const isCheckedIn = reg.ticket?.status === 'checked_in';
                  const uid = typeof reg.userId === 'object' ? reg.userId?._id : reg.userId;
                  const sub = uid ? submissionsByUser[String(uid)] : undefined;
                  return (
                    <tr key={reg._id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40">
                      <td className="px-6 py-4 font-semibold text-slate-900 dark:text-white">
                        {reg.userId?.name}
                        <div className="text-[11px] text-slate-400 font-normal">{reg.userId?.email}</div>
                      </td>
                      <td className="px-6 py-4 text-slate-500">{reg.userId?.organization || '—'}</td>
                      <td className="px-6 py-4">
                        {sub ? (
                          <div className="space-y-1">
                            <div className="font-bold text-[#11468C] dark:text-[#F2BC79] text-xs">
                              {sub.projectTitle}
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                              <a
                                href={sub.githubUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-[11px] font-bold"
                              >
                                <Code2 className="w-3 h-3" /> GitHub
                              </a>
                              <a
                                href={sub.prototypeUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-sky-50 dark:bg-sky-950/40 text-[#0F528C] dark:text-[#0798F2] text-[11px] font-bold"
                              >
                                <ExternalLink className="w-3 h-3" /> Prototype
                              </a>
                              <a
                                href={resolveAssetUrl(sub.pptUrl)}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#FDF7F4] dark:bg-slate-800 text-[#11468C] dark:text-[#F2BC79] text-[11px] font-bold border border-[#F2C4B3]/60 dark:border-slate-700"
                              >
                                <FileText className="w-3 h-3" /> PPT
                              </a>
                            </div>
                          </div>
                        ) : (
                          <span className="text-slate-400 text-[11px]">No submission yet</span>
                        )}
                      </td>
                      <td className="px-6 py-4 font-mono font-bold text-slate-600 dark:text-slate-400">
                        {reg.ticket?.ticketCode || '—'}
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold ${
                            isCheckedIn
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                              : 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300'
                          }`}
                        >
                          {isCheckedIn ? <CheckCircle2 className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                          {isCheckedIn ? 'Attended' : 'Registered'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-slate-500">
                        {new Date(reg.registeredAt).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4 text-right">
                        {!isCheckedIn && reg.ticket?.ticketCode && (
                          <button
                            onClick={() => handleManualCheckIn(reg.ticket.ticketCode)}
                            className="px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-100 font-bold text-[11px] cursor-pointer"
                          >
                            Verify Check-in
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
