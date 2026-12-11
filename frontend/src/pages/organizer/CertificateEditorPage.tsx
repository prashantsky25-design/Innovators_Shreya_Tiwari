import React, { useEffect, useState } from 'react';
import { api } from '../../services/api.js';
import { EventItem, SponsorItem, AgentDecisionItem } from '../../types/index.js';
import {
  Award,
  QrCode,
  Check,
  Eye,
  Sparkles,
  Plus,
  Trash2,
  ShieldCheck,
  XCircle,
  FileText,
  Upload,
  Type,
  Palette,
} from 'lucide-react';

const getCssFont = (fontFamily: string) => {
  switch (fontFamily) {
    case 'Times-Roman':
      return 'Georgia, "Times New Roman", Times, serif';
    case 'Courier':
      return '"JetBrains Mono", "Courier New", Courier, monospace';
    case 'Helvetica':
    default:
      return 'Inter, system-ui, -apple-system, sans-serif';
  }
};

export const CertificateEditorPage: React.FC = () => {
  const [myEvents, setMyEvents] = useState<EventItem[]>([]);
  const [selectedEventId, setSelectedEventId] = useState<string>('');
  const [customPrompt, setCustomPrompt] = useState('');

  // Template Fields
  const [name, setName] = useState('Elevate Official Certificate Template');
  const [themeName, setThemeName] = useState('Royal Indigo & Gold');
  const [title, setTitle] = useState('CERTIFICATE OF EXCELLENCE');
  const [subtitle, setSubtitle] = useState('THIS IS PROUDLY PRESENTED TO');
  const [bodyText, setBodyText] = useState(
    'for demonstrated technical excellence, active engagement, and verified attendance at'
  );
  const [signatureName, setSignatureName] = useState('Marcus Vance');
  const [signatureTitle, setSignatureTitle] = useState('Lead Convener & Program Director');
  const [primaryColor, setPrimaryColor] = useState('#4338ca');
  const [accentColor, setAccentColor] = useState('#d97706');
  const [backgroundColor, setBackgroundColor] = useState('#fafafa');
  const [textColor, setTextColor] = useState('#0f172a');
  const [fontFamily, setFontFamily] = useState<'Helvetica' | 'Times-Roman' | 'Courier'>('Helvetica');
  const [borderStyle, setBorderStyle] = useState<'classic' | 'modern' | 'minimal' | 'golden' | 'cyber'>('golden');
  const [showQr, setShowQr] = useState(true);
  const [sponsors, setSponsors] = useState<SponsorItem[]>([
    { name: 'CloudScale AI', tier: 'Title', logoUrl: '' },
  ]);

  // Agent & HITL states
  const [agentLoading, setAgentLoading] = useState(false);
  const [pendingDecision, setPendingDecision] = useState<AgentDecisionItem | null>(null);
  const [humanFeedback, setHumanFeedback] = useState('');
  const [resolving, setResolving] = useState(false);
  const [saving, setSaving] = useState(false);
  const [previewPdfUrl, setPreviewPdfUrl] = useState('');
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'info' | 'error'; text: string } | null>(null);

  useEffect(() => {
    const loadEvents = async () => {
      try {
        const res = await api.getOrganizerEvents();
        if (res.success && Array.isArray(res.events)) {
          setMyEvents(res.events);
          if (res.events.length > 0) {
            const first = res.events[0];
            setSelectedEventId(first._id);
            if (Array.isArray(first.sponsors) && first.sponsors.length > 0) {
              setSponsors(first.sponsors);
            }
          }
        }
      } catch (e) {}
    };
    loadEvents();
  }, []);

  const selectedEvent = myEvents.find((e) => e._id === selectedEventId);

  const handleEventChange = (id: string) => {
    setSelectedEventId(id);
    setPendingDecision(null);
    setPreviewPdfUrl('');
    const ev = myEvents.find((e) => e._id === id);
    if (ev && Array.isArray(ev.sponsors) && ev.sponsors.length > 0) {
      setSponsors(ev.sponsors);
    }
  };

  const applyProposalToPreview = (p: Record<string, any>) => {
    if (p.name) setName(p.name);
    if (p.themeName) setThemeName(p.themeName);
    if (p.title) setTitle(p.title);
    if (p.subtitle) setSubtitle(p.subtitle);
    if (p.bodyText) setBodyText(p.bodyText);
    if (p.signatureName) setSignatureName(p.signatureName);
    if (p.signatureTitle) setSignatureTitle(p.signatureTitle);
    if (p.primaryColor) setPrimaryColor(p.primaryColor);
    if (p.accentColor) setAccentColor(p.accentColor);
    if (p.backgroundColor) setBackgroundColor(p.backgroundColor);
    if (p.textColor) setTextColor(p.textColor);
    if (p.fontFamily) setFontFamily(p.fontFamily);
    if (p.borderStyle) setBorderStyle(p.borderStyle);
    if (typeof p.showQr === 'boolean') setShowQr(p.showQr);
    if (Array.isArray(p.sponsors)) setSponsors(p.sponsors);
  };

  const handleRunCertificateAgent = async () => {
    if (!selectedEventId) {
      setStatusMessage({ type: 'error', text: 'Please select an Event or Hackathon first.' });
      return;
    }
    setAgentLoading(true);
    setStatusMessage(null);
    setPreviewPdfUrl('');

    try {
      const cleanSponsors = sponsors.filter((s) => s.name.trim().length > 0);
      const res = await api.proposeCertificateDesign({
        eventId: selectedEventId,
        sponsors: cleanSponsors,
        customPrompt,
      });

      if (res.success && res.decision) {
        setPendingDecision(res.decision);
        applyProposalToPreview(res.decision.proposedPayload);
        setStatusMessage({
          type: 'info',
          text: 'Independent Certificate Agent generated a custom theme, unified font, sponsor layout & QR seal. Review and explicitly Approve or Reject below.',
        });
      }
    } catch (err: any) {
      setStatusMessage({ type: 'error', text: err.message || 'Agent failed to generate proposal' });
    } finally {
      setAgentLoading(false);
    }
  };

  const handleResolveHitl = async (action: 'approve' | 'modify_approve' | 'reject') => {
    if (!pendingDecision) return;
    setResolving(true);
    setStatusMessage(null);
    try {
      const cleanSponsors = sponsors.filter((s) => s.name.trim().length > 0);
      const res = await api.resolveAgentDecision(pendingDecision._id, {
        action,
        humanFeedback,
        humanEdits:
          action === 'modify_approve'
            ? {
                name,
                themeName,
                title,
                subtitle,
                bodyText,
                signatureName,
                signatureTitle,
                primaryColor,
                accentColor,
                backgroundColor,
                textColor,
                fontFamily,
                borderStyle,
                showQr,
                sponsors: cleanSponsors,
              }
            : undefined,
      });

      if (res.success) {
        setPendingDecision(null);
        setHumanFeedback('');
        setStatusMessage({
          type: action === 'reject' ? 'info' : 'success',
          text:
            action === 'reject'
              ? 'Proposal rejected. You can adjust sponsors or prompt and re-run the agent.'
              : 'Human-in-the-Loop decision approved! Custom certificate template with sponsor logos & QR is now active for this event.',
        });
      }
    } catch (err: any) {
      setStatusMessage({ type: 'error', text: err.message || 'Failed to resolve decision' });
    } finally {
      setResolving(false);
    }
  };

  const handleSponsorLogoUpload = (index: number, file: File | null) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const next = [...sponsors];
      next[index] = { ...next[index], logoUrl: String(reader.result || '') };
      setSponsors(next);
    };
    reader.readAsDataURL(file);
  };

  const handleSaveManual = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setStatusMessage(null);

    try {
      const cleanSponsors = sponsors.filter((s) => s.name.trim().length > 0);
      const res = await api.saveCertificateTemplate({
        eventId: selectedEventId || undefined,
        name,
        themeName,
        title,
        subtitle,
        bodyText,
        signatureName,
        signatureTitle,
        primaryColor,
        accentColor,
        backgroundColor,
        textColor,
        fontFamily,
        borderStyle,
        showQr,
        sponsors: cleanSponsors,
        isDefault: !selectedEventId,
      });

      if (res.success) {
        setStatusMessage({
          type: 'success',
          text: 'Certificate template saved with unified font, theme, sponsor logos & verification QR!',
        });
      }
    } catch (err: any) {
      setStatusMessage({ type: 'error', text: err.message || 'Failed to save template' });
    } finally {
      setSaving(false);
    }
  };

  const handleGenerateRealPdfPreview = async () => {
    try {
      const cleanSponsors = sponsors.filter((s) => s.name.trim().length > 0);
      const res = await api.previewCertificatePdf({
        eventTitle: selectedEvent?.title || 'Elevate AI & Cloud Hackathon 2026',
        eventType: selectedEvent?.eventType || 'hackathon',
        template: {
          title,
          subtitle,
          bodyText,
          signatureName,
          signatureTitle,
          primaryColor,
          accentColor,
          backgroundColor,
          textColor,
          fontFamily,
          themeName,
          borderStyle,
          showQr,
          sponsors: cleanSponsors,
        },
      });
      if (res.success && res.pdfPath) {
        const envApiUrl = (import.meta as any).env?.VITE_API_URL?.replace(/\/+$/, '') || '';
        setPreviewPdfUrl(`${envApiUrl}${res.pdfPath}`);
      }
    } catch (err: any) {
      setStatusMessage({ type: 'error', text: err.message || 'Could not generate PDF preview' });
    }
  };

  const isDarkPreview = backgroundColor.toLowerCase() === '#0f172a' || backgroundColor.toLowerCase() === '#111827';
  const cssFont = getCssFont(fontFamily);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 text-xs font-bold">
            <Sparkles className="w-3.5 h-3.5" />
            Independent Certificate Design Agent + HITL
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Custom Certificate Studio
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Cohesive theme & unified typography across the entire certificate, sponsor logos, Human-in-the-Loop sign-off, and bottom verification QR.
          </p>
        </div>

        <button
          type="button"
          onClick={handleGenerateRealPdfPreview}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-bold shadow-md hover:opacity-90 transition-all self-start"
        >
          <FileText className="w-4 h-4" />
          Render Real Vector PDF
        </button>
      </div>

      {statusMessage && (
        <div
          className={`p-4 rounded-2xl border text-xs font-medium flex items-center gap-2.5 ${
            statusMessage.type === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
              : statusMessage.type === 'error'
              ? 'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-800 text-red-700 dark:text-red-300'
              : 'bg-purple-50 dark:bg-purple-950/40 border-purple-200 dark:border-purple-800 text-purple-700 dark:text-purple-300'
          }`}
        >
          <ShieldCheck className="w-4 h-4 shrink-0" />
          <span>{statusMessage.text}</span>
        </div>
      )}

      {previewPdfUrl && (
        <div className="p-4 rounded-2xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 flex items-center justify-between gap-4 text-xs">
          <span className="font-semibold text-indigo-800 dark:text-indigo-200">
            Real A4 PDF rendered with your sponsor logos, unified "{fontFamily}" font, and end QR code!
          </span>
          <a
            href={previewPdfUrl}
            target="_blank"
            rel="noreferrer"
            className="px-4 py-2 rounded-lg bg-indigo-600 text-white font-bold hover:bg-indigo-700 shrink-0"
          >
            Open Rendered PDF ↗
          </a>
        </div>
      )}

      {/* Independent AI Agent Launcher */}
      <div className="p-6 rounded-3xl bg-gradient-to-br from-indigo-50 via-white to-purple-50 dark:from-slate-900 dark:via-slate-900 dark:to-purple-950/30 border border-indigo-200 dark:border-purple-800/60 shadow-sm space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-end gap-4">
          <div className="flex-1 space-y-1">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
              Target Event or Hackathon
            </label>
            <select
              value={selectedEventId}
              onChange={(e) => handleEventChange(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium dark:text-white"
            >
              <option value="">Default Organizer Template</option>
              {myEvents.map((ev) => (
                <option key={ev._id} value={ev._id}>
                  [{ev.eventType === 'hackathon' ? 'Hackathon' : 'Event'}] {ev.title}
                </option>
              ))}
            </select>
          </div>

          <div className="flex-1 space-y-1">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
              Agent Styling Direction (Optional)
            </label>
            <input
              type="text"
              value={customPrompt}
              onChange={(e) => setCustomPrompt(e.target.value)}
              placeholder="e.g., Dark cyber hackathon theme with monospace font, or classic ivory serif"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs dark:text-white"
            />
          </div>

          <button
            type="button"
            onClick={handleRunCertificateAgent}
            disabled={agentLoading || !selectedEventId}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 disabled:opacity-50 text-white text-xs font-bold shadow-md transition-all shrink-0"
          >
            <Sparkles className="w-4 h-4" />
            {agentLoading ? 'Agent Designing...' : 'Run Independent AI Agent'}
          </button>
        </div>

        {/* Human-in-the-Loop Approval Gate */}
        {pendingDecision && (
          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border-2 border-amber-400 dark:border-amber-500 shadow-lg space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-1 rounded-full bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 text-[10px] font-extrabold uppercase">
                  Human-in-the-Loop Approval Required
                </span>
                <span className="text-xs font-bold text-slate-500">
                  Confidence: {pendingDecision.confidenceScore}%
                </span>
              </div>
              <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                Theme: {themeName} • Font: {fontFamily}
              </span>
            </div>

            <div className="space-y-1.5">
              <div className="text-xs font-bold text-slate-800 dark:text-slate-200">Agent Reasoning:</div>
              <ul className="list-disc list-inside space-y-1 text-xs text-slate-600 dark:text-slate-400">
                {pendingDecision.reasoning.map((r, i) => (
                  <li key={i}>{r}</li>
                ))}
              </ul>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
              <input
                type="text"
                value={humanFeedback}
                onChange={(e) => setHumanFeedback(e.target.value)}
                placeholder="Optional human review note before approving or rejecting..."
                className="flex-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs dark:text-white"
              />
              <button
                type="button"
                disabled={resolving}
                onClick={() => handleResolveHitl('approve')}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
              >
                <Check className="w-3.5 h-3.5" />
                Approve Proposal
              </button>
              <button
                type="button"
                disabled={resolving}
                onClick={() => handleResolveHitl('modify_approve')}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold"
              >
                <Award className="w-3.5 h-3.5" />
                Tweak & Approve
              </button>
              <button
                type="button"
                disabled={resolving}
                onClick={() => handleResolveHitl('reject')}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-800 text-xs font-bold"
              >
                <XCircle className="w-3.5 h-3.5" />
                Reject
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Editor Controls Form */}
        <form
          onSubmit={handleSaveManual}
          className="lg:col-span-5 p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-md space-y-4"
        >
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                <Type className="w-3.5 h-3.5 text-indigo-500" />
                Unified Font (Entire Cert)
              </label>
              <select
                value={fontFamily}
                onChange={(e) => setFontFamily(e.target.value as any)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs dark:text-white"
              >
                <option value="Helvetica">Helvetica (Clean Modern Sans)</option>
                <option value="Times-Roman">Times-Roman (Classic Serif)</option>
                <option value="Courier">Courier (Hackathon Monospace)</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                <Palette className="w-3.5 h-3.5 text-amber-500" />
                Border Style
              </label>
              <select
                value={borderStyle}
                onChange={(e) => setBorderStyle(e.target.value as any)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs dark:text-white"
              >
                <option value="golden">Golden Ornamental</option>
                <option value="cyber">Cyber Hackathon</option>
                <option value="modern">Modern Accent Bar</option>
                <option value="classic">Classic Academic</option>
                <option value="minimal">Minimal Frame</option>
              </select>
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Certificate Header Title</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs dark:text-white"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Subtitle</label>
            <input
              type="text"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs dark:text-white"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Body Text</label>
            <textarea
              rows={2}
              value={bodyText}
              onChange={(e) => setBodyText(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs dark:text-white"
            />
          </div>

          {/* Colors */}
          <div className="grid grid-cols-4 gap-2">
            <div className="space-y-1">
              <label className="text-[10px] font-semibold text-slate-500">Primary</label>
              <input
                type="color"
                value={primaryColor}
                onChange={(e) => setPrimaryColor(e.target.value)}
                className="w-full h-8 rounded border border-slate-200 dark:border-slate-700 cursor-pointer"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-semibold text-slate-500">Accent</label>
              <input
                type="color"
                value={accentColor}
                onChange={(e) => setAccentColor(e.target.value)}
                className="w-full h-8 rounded border border-slate-200 dark:border-slate-700 cursor-pointer"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-semibold text-slate-500">Background</label>
              <input
                type="color"
                value={backgroundColor}
                onChange={(e) => setBackgroundColor(e.target.value)}
                className="w-full h-8 rounded border border-slate-200 dark:border-slate-700 cursor-pointer"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-semibold text-slate-500">Text</label>
              <input
                type="color"
                value={textColor}
                onChange={(e) => setTextColor(e.target.value)}
                className="w-full h-8 rounded border border-slate-200 dark:border-slate-700 cursor-pointer"
              />
            </div>
          </div>

          {/* Sponsors & Logos */}
          <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Sponsors & Logos (up to 4)
              </label>
              {sponsors.length < 4 && (
                <button
                  type="button"
                  onClick={() => setSponsors([...sponsors, { name: '', tier: 'Partner', logoUrl: '' }])}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-600 dark:text-indigo-400"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Sponsor
                </button>
              )}
            </div>

            <div className="space-y-2">
              {sponsors.map((sp, idx) => (
                <div key={idx} className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-2">
                  <div className="flex gap-2 items-center">
                    <input
                      type="text"
                      placeholder="Sponsor Name"
                      value={sp.name}
                      onChange={(e) => {
                        const next = [...sponsors];
                        next[idx] = { ...next[idx], name: e.target.value };
                        setSponsors(next);
                      }}
                      className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs dark:text-white"
                    />
                    <select
                      value={sp.tier || 'Partner'}
                      onChange={(e) => {
                        const next = [...sponsors];
                        next[idx] = { ...next[idx], tier: e.target.value };
                        setSponsors(next);
                      }}
                      className="px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs dark:text-white"
                    >
                      <option value="Title">Title</option>
                      <option value="Gold">Gold</option>
                      <option value="Silver">Silver</option>
                      <option value="Partner">Partner</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => setSponsors(sponsors.filter((_, i) => i !== idx))}
                      className="p-1.5 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-lg"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="flex gap-2 items-center">
                    <input
                      type="url"
                      placeholder="Logo PNG/JPG URL (or upload file ->)"
                      value={sp.logoUrl?.startsWith('data:') ? 'Uploaded image file' : sp.logoUrl || ''}
                      onChange={(e) => {
                        const next = [...sponsors];
                        next[idx] = { ...next[idx], logoUrl: e.target.value };
                        setSponsors(next);
                      }}
                      className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px] dark:text-white"
                    />
                    <label className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-300 text-[11px] font-bold cursor-pointer shrink-0">
                      <Upload className="w-3 h-3" />
                      Upload
                      <input
                        type="file"
                        accept="image/png,image/jpeg"
                        className="hidden"
                        onChange={(e) => handleSponsorLogoUpload(idx, e.target.files?.[0] || null)}
                      />
                    </label>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Signer Name</label>
              <input
                type="text"
                value={signatureName}
                onChange={(e) => setSignatureName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs dark:text-white"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Signer Title</label>
              <input
                type="text"
                value={signatureTitle}
                onChange={(e) => setSignatureTitle(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs dark:text-white"
              />
            </div>
          </div>

          <div className="pt-2 flex items-center justify-between border-t border-slate-100 dark:border-slate-800">
            <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Embed Validity Verification QR at End
            </div>
            <input
              type="checkbox"
              checked={showQr}
              onChange={(e) => setShowQr(e.target.checked)}
              className="w-5 h-5 accent-indigo-600 rounded cursor-pointer"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-md transition-all"
          >
            {saving ? 'Saving...' : 'Save Template Manually'}
          </button>
        </form>

        {/* Real-time Visual Template Preview */}
        <div className="lg:col-span-7 space-y-2">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase tracking-wider">
            <span className="flex items-center gap-1.5">
              <Eye className="w-4 h-4 text-indigo-500" />
              Live Certificate Preview ({themeName})
            </span>
            <span className="font-mono text-[10px] text-indigo-500">Font: {fontFamily}</span>
          </div>

          <div
            className="w-full aspect-[1.414/1] rounded-3xl p-5 sm:p-8 flex flex-col justify-between text-center shadow-2xl relative overflow-hidden transition-all"
            style={{
              backgroundColor,
              color: textColor,
              fontFamily: cssFont,
              border: `4px solid ${accentColor}`,
            }}
          >
            {/* Inner border */}
            <div
              className="absolute inset-3 rounded-2xl pointer-events-none"
              style={{ border: `1.5px solid ${primaryColor}` }}
            />

            {/* Header */}
            <div className="relative space-y-1 pt-1">
              <div
                className="w-8 h-8 rounded-full mx-auto flex items-center justify-center text-white font-bold text-xs"
                style={{ backgroundColor: primaryColor }}
              >
                NG
              </div>
              <h2
                className="text-base sm:text-xl font-extrabold tracking-wide"
                style={{ color: primaryColor }}
              >
                {title}
              </h2>
              <p
                className="text-[9px] sm:text-[10px] font-bold tracking-widest uppercase"
                style={{ color: isDarkPreview ? '#cbd5e1' : '#64748b' }}
              >
                {subtitle}
              </p>
            </div>

            {/* Recipient */}
            <div className="relative space-y-1 my-1">
              <div className="text-lg sm:text-2xl font-black" style={{ color: textColor }}>
                Aarav Sharma
              </div>
              <div className="w-36 h-0.5 mx-auto rounded" style={{ backgroundColor: accentColor }} />
              <p
                className="text-[10px] sm:text-[11px] max-w-md mx-auto leading-relaxed pt-1"
                style={{ color: isDarkPreview ? '#cbd5e1' : '#475569' }}
              >
                {bodyText}
              </p>
              <div className="font-bold text-xs sm:text-sm pt-0.5" style={{ color: primaryColor }}>
                "{selectedEvent?.title || 'Hyperlocal AI & Cloud Hackathon 2026'}"
              </div>
            </div>

            {/* Sponsor Strip */}
            {sponsors.filter((s) => s.name.trim()).length > 0 && (
              <div className="relative space-y-1">
                <div
                  className="text-[8px] font-bold uppercase tracking-widest"
                  style={{ color: isDarkPreview ? '#94a3b8' : '#64748b' }}
                >
                  Supported & Sponsored By
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  {sponsors
                    .filter((s) => s.name.trim())
                    .slice(0, 4)
                    .map((sp, i) => (
                      <div
                        key={i}
                        className="px-2.5 py-1 rounded-lg flex items-center gap-1.5 border"
                        style={{
                          backgroundColor: isDarkPreview ? '#1e293b' : '#ffffff',
                          borderColor: accentColor,
                        }}
                      >
                        {sp.logoUrl && (
                          <img
                            src={sp.logoUrl}
                            alt={sp.name}
                            className="h-4 w-auto object-contain rounded-xs"
                          />
                        )}
                        <div className="text-left leading-tight">
                          <div className="text-[9px] font-bold" style={{ color: textColor }}>
                            {sp.name}
                          </div>
                          <div
                            className="text-[7px]"
                            style={{ color: isDarkPreview ? '#94a3b8' : '#64748b' }}
                          >
                            {sp.tier || 'Partner'}
                          </div>
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            )}

            {/* Footer: Signature Left, Serial Center, Verification QR at End (Right) */}
            <div className="relative flex items-end justify-between pt-2 px-2 text-left">
              <div className="text-left space-y-0.5">
                <div className="w-28 h-0.5" style={{ backgroundColor: accentColor }} />
                <div className="text-[11px] font-bold" style={{ color: textColor }}>
                  {signatureName}
                </div>
                <div
                  className="text-[9px]"
                  style={{ color: isDarkPreview ? '#cbd5e1' : '#64748b' }}
                >
                  {signatureTitle}
                </div>
              </div>

              <div className="hidden sm:block text-center pb-1">
                <div
                  className="text-[8px] font-bold"
                  style={{ color: isDarkPreview ? '#94a3b8' : '#64748b' }}
                >
                  CERT-2026-VERIFY
                </div>
              </div>

              {showQr ? (
                <div className="flex flex-col items-center bg-white p-1.5 rounded-lg shadow-sm border border-slate-200">
                  <QrCode className="w-10 h-10 text-slate-900" />
                  <span className="text-[7px] font-extrabold text-slate-900 tracking-tighter mt-0.5">
                    SCAN TO VERIFY
                  </span>
                </div>
              ) : (
                <div />
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
