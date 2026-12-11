import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api.js';
import { EventItem, HackathonSubmissionItem, JudgeVerdict } from '../types/index.js';
import { useAuth } from '../context/AuthContext.js';
import {
  Code2,
  ExternalLink,
  FileText,
  Upload,
  CheckCircle2,
  Clock,
  Sparkles,
  Trophy,
  Send,
} from 'lucide-react';

const VERDICT_STYLES: Record<JudgeVerdict, { label: string; bg: string; text: string; border: string }> = {
  ACCEPTED: {
    label: 'ACCEPTED (AC)',
    bg: 'bg-emerald-50 dark:bg-emerald-950/40',
    text: 'text-emerald-700 dark:text-emerald-300',
    border: 'border-emerald-300 dark:border-emerald-700',
  },
  WRONG_ANSWER: {
    label: 'NOT ACCEPTED (WA)',
    bg: 'bg-red-50 dark:bg-red-950/40',
    text: 'text-red-700 dark:text-red-300',
    border: 'border-red-300 dark:border-red-700',
  },
  COMPILATION_ERROR: {
    label: 'REPO ISSUE (CE)',
    bg: 'bg-amber-50 dark:bg-amber-950/40',
    text: 'text-amber-800 dark:text-amber-300',
    border: 'border-amber-300 dark:border-amber-700',
  },
  PRESENTATION_ERROR: {
    label: 'PPT ISSUE (PE)',
    bg: 'bg-orange-50 dark:bg-orange-950/40',
    text: 'text-orange-700 dark:text-orange-300',
    border: 'border-orange-300 dark:border-orange-700',
  },
  TIME_LIMIT_EXCEEDED: {
    label: 'DEADLINE EXCEEDED (TLE)',
    bg: 'bg-red-50 dark:bg-red-950/40',
    text: 'text-red-700 dark:text-red-300',
    border: 'border-red-300 dark:border-red-700',
  },
  DISQUALIFIED: {
    label: 'REJECTED',
    bg: 'bg-red-100 dark:bg-red-950/60',
    text: 'text-red-800 dark:text-red-200',
    border: 'border-red-400 dark:border-red-700',
  },
  PENDING: {
    label: 'UNDER REVIEW',
    bg: 'bg-slate-100 dark:bg-slate-800',
    text: 'text-slate-700 dark:text-slate-300',
    border: 'border-slate-300 dark:border-slate-700',
  },
  RUNNING: {
    label: 'UNDER REVIEW',
    bg: 'bg-sky-50 dark:bg-sky-950/40',
    text: 'text-sky-700 dark:text-sky-300',
    border: 'border-sky-300 dark:border-sky-700',
  },
};

export const HackathonSubmissionPanel: React.FC<{
  event: EventItem;
  onRequestRegister?: () => void;
}> = ({ event, onRequestRegister }) => {
  const { user } = useAuth();
  const tracks = event.hackathonDetails?.tracks?.length
    ? event.hackathonDetails.tracks
    : ['Open Innovation', 'AI Agents', 'Web & Cloud'];

  const [isRegistered, setIsRegistered] = useState(false);
  const [checkingReg, setCheckingReg] = useState(false);

  const [teamName, setTeamName] = useState(user?.name ? `${user.name.split(' ')[0]}'s Team` : 'Solo Builder');
  const [track, setTrack] = useState(tracks[0]);
  const [projectTitle, setProjectTitle] = useState('');
  const [techStack, setTechStack] = useState('React, TypeScript, Node.js, MongoDB');
  const [description, setDescription] = useState('');
  const [githubUrl, setGithubUrl] = useState('');
  const [prototypeUrl, setPrototypeUrl] = useState('');
  const [pptUrl, setPptUrl] = useState('');
  const [pptFileName, setPptFileName] = useState('');

  const [uploadingPpt, setUploadingPpt] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [savedNotice, setSavedNotice] = useState('');
  const [error, setError] = useState('');
  const [submission, setSubmission] = useState<HackathonSubmissionItem | null>(null);

  useEffect(() => {
    if (!user || !event._id) return;
    const loadExisting = async () => {
      setCheckingReg(true);
      try {
        const res = await api.getMySubmissionForEvent(event._id);
        if (res.success) {
          setIsRegistered(Boolean(res.isRegistered));
          if (res.submission) {
            const s: HackathonSubmissionItem = res.submission;
            setSubmission(s);
            setTeamName(s.teamName || '');
            setTrack(s.track || tracks[0]);
            setProjectTitle(s.projectTitle || '');
            setTechStack(Array.isArray(s.techStack) ? s.techStack.join(', ') : '');
            setDescription(s.description || '');
            setGithubUrl(s.githubUrl || '');
            setPrototypeUrl(s.prototypeUrl || '');
            setPptUrl(s.pptUrl || '');
            setPptFileName(s.pptFileName || '');
          }
        }
      } catch {
      } finally {
        setCheckingReg(false);
      }
    };
    loadExisting();
  }, [user, event._id]);

  const handlePptFileChange = async (file: File | null) => {
    if (!file) return;
    setUploadingPpt(true);
    setError('');
    try {
      const formData = new FormData();
      formData.append('ppt', file);
      const res = await api.uploadSubmissionPpt(formData);
      if (res.success) {
        setPptUrl(res.pptUrl);
        setPptFileName(res.pptFileName);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to upload PPT/PDF deck');
    } finally {
      setUploadingPpt(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    setSavedNotice('');
    try {
      const res = await api.submitHackathonProject({
        eventId: event._id,
        teamName,
        track,
        projectTitle,
        description,
        techStack,
        githubUrl,
        prototypeUrl,
        pptUrl,
        pptFileName,
      });
      if (res.success && res.submission) {
        setSubmission(res.submission);
        setSavedNotice(res.message);
      }
    } catch (err: any) {
      setError(err.message || 'Submission failed');
    } finally {
      setSubmitting(false);
    }
  };

  const resultsPublished = Boolean(submission?.resultsPublished);
  const verdictStyle = submission ? VERDICT_STYLES[submission.verdict] || VERDICT_STYLES.PENDING : null;

  return (
    <div className="bg-white dark:bg-slate-900 p-6 sm:p-7 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#F2BC79]/25 text-[#11468C] dark:text-[#F2BC79] text-[10px] font-extrabold uppercase tracking-wider">
            <Send className="w-3.5 h-3.5" />
            Project Submission Portal
          </div>
          <h2 className="text-lg sm:text-xl font-extrabold text-[#11468C] dark:text-white flex items-center gap-2">
            Submit or Update Prototype, PPT &amp; GitHub Link
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Upload your pitch deck (.ppt/.pptx/.pdf) and attach your GitHub repository &amp; live prototype. Official results are published once the organizer completes all reviews.
          </p>
        </div>
      </div>

      {!user ? (
        <div className="p-6 rounded-2xl bg-[#FDF7F4] dark:bg-slate-800/60 border border-[#F2C4B3]/60 dark:border-slate-700 text-center space-y-3">
          <Trophy className="w-8 h-8 text-[#0F528C] dark:text-[#F2BC79] mx-auto" />
          <div className="text-sm font-bold text-[#11468C] dark:text-white">
            Sign in to submit your hackathon project
          </div>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Upload your PPT/PDF deck and attach your GitHub repository and live prototype link.
          </p>
          <Link
            to={`/login?redirect=${encodeURIComponent(window.location.pathname)}`}
            className="inline-block px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#11468C] to-[#0F528C] text-white text-xs font-bold shadow-md"
          >
            Sign In to Submit
          </Link>
        </div>
      ) : checkingReg ? (
        <div className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-800/50 animate-pulse text-xs text-slate-500 text-center">
          Checking your hackathon registration status...
        </div>
      ) : !isRegistered ? (
        <div className="p-6 rounded-2xl bg-[#FDF7F4] dark:bg-slate-800/60 border border-[#F2C4B3]/70 dark:border-slate-700 text-center space-y-3">
          <Trophy className="w-8 h-8 text-[#0F528C] dark:text-[#F2BC79] mx-auto" />
          <div className="text-sm font-bold text-[#11468C] dark:text-white">
            Register First to Unlock Project Submission
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-300 max-w-md mx-auto">
            Only registered hackathon participants can submit or update their PPT, prototype, and GitHub repository.
          </p>
          {onRequestRegister && (
            <button
              type="button"
              onClick={onRequestRegister}
              className="inline-block px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#11468C] to-[#0F528C] hover:from-[#0F528C] hover:to-[#0798F2] text-white text-xs font-bold shadow-md transition-all"
            >
              Register for Hackathon Now
            </button>
          )}
        </div>
      ) : (
        <>
          {/* Submission Status: Only show judging result AFTER organizer publishes results */}
          {submission && !resultsPublished && (
            <div className="p-4 rounded-2xl bg-[#FDF7F4] dark:bg-slate-800/70 border border-[#F2C4B3] dark:border-[#0F528C]/50 flex items-start gap-3">
              <Clock className="w-5 h-5 text-[#11468C] dark:text-[#F2BC79] shrink-0 mt-0.5" />
              <div className="space-y-1 text-xs">
                <div className="font-extrabold text-[#11468C] dark:text-[#F2BC79]">
                  Submission Received — Pending Organizer Review
                </div>
                <p className="text-slate-600 dark:text-slate-300">
                  {savedNotice ||
                    'Your PPT, live prototype, and GitHub link are saved. You can update them anytime below before the organizer publishes official results.'}
                </p>
              </div>
            </div>
          )}

          {submission && resultsPublished && verdictStyle && (
            <div className={`p-5 rounded-2xl border-2 ${verdictStyle.bg} ${verdictStyle.border} space-y-3`}>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <span className={`font-mono text-sm sm:text-base font-black ${verdictStyle.text}`}>
                  PUBLISHED RESULT: {verdictStyle.label}
                </span>
                <span className="px-3 py-1 rounded-full bg-white/90 dark:bg-slate-900 text-[#11468C] dark:text-white text-xs font-extrabold border border-slate-200 dark:border-slate-700">
                  Final Score: {submission.score} / 100
                </span>
              </div>
              <p className={`text-xs font-medium ${verdictStyle.text}`}>{submission.judgeSummary}</p>
            </div>
          )}

          {error && (
            <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 text-xs font-medium">
              {error}
            </div>
          )}

          {/* Submission Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Project Title *</label>
                <input
                  type="text"
                  required
                  value={projectTitle}
                  onChange={(e) => setProjectTitle(e.target.value)}
                  placeholder="e.g. CivicPulse AI"
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs dark:text-white focus:ring-2 focus:ring-[#0798F2] focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Team Name *</label>
                <input
                  type="text"
                  required
                  value={teamName}
                  onChange={(e) => setTeamName(e.target.value)}
                  placeholder="e.g. Team Quantum"
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs dark:text-white focus:ring-2 focus:ring-[#0798F2] focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Hackathon Track *</label>
                <select
                  value={track}
                  onChange={(e) => setTrack(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs dark:text-white focus:ring-2 focus:ring-[#0798F2] focus:outline-none"
                >
                  {tracks.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                  <Code2 className="w-3.5 h-3.5 text-[#0798F2]" />
                  GitHub Repository URL *
                </label>
                <input
                  type="url"
                  required
                  value={githubUrl}
                  onChange={(e) => setGithubUrl(e.target.value)}
                  placeholder="https://github.com/username/project-repo"
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs dark:text-white focus:ring-2 focus:ring-[#0798F2] focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                  <ExternalLink className="w-3.5 h-3.5 text-emerald-500" />
                  Live Prototype / Demo URL *
                </label>
                <input
                  type="url"
                  required
                  value={prototypeUrl}
                  onChange={(e) => setPrototypeUrl(e.target.value)}
                  placeholder="https://your-prototype.vercel.app"
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs dark:text-white focus:ring-2 focus:ring-[#0798F2] focus:outline-none"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                <FileText className="w-3.5 h-3.5 text-[#E5A353]" />
                PPT / Pitch Deck (.ppt, .pptx, .pdf or Slides URL) *
              </label>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  required
                  value={pptUrl}
                  onChange={(e) => setPptUrl(e.target.value)}
                  placeholder="Paste Google Slides / Canva / PDF URL or upload file ->"
                  className="flex-1 px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs dark:text-white focus:ring-2 focus:ring-[#0798F2] focus:outline-none"
                />
                <label className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#FDF7F4] dark:bg-slate-800 border border-[#F2C4B3] dark:border-slate-700 text-[#11468C] dark:text-[#F2BC79] text-xs font-bold cursor-pointer hover:brightness-95 shrink-0">
                  <Upload className="w-3.5 h-3.5" />
                  {uploadingPpt ? 'Uploading...' : pptFileName ? `Uploaded: ${pptFileName.slice(0, 18)}` : 'Upload PPT / PDF'}
                  <input
                    type="file"
                    accept=".ppt,.pptx,.pdf"
                    className="hidden"
                    onChange={(e) => handlePptFileChange(e.target.files?.[0] || null)}
                  />
                </label>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Tech Stack</label>
                <input
                  type="text"
                  value={techStack}
                  onChange={(e) => setTechStack(e.target.value)}
                  placeholder="React, TypeScript, Python, Gemini"
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs dark:text-white focus:ring-2 focus:ring-[#0798F2] focus:outline-none"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Project Summary *
                </label>
                <textarea
                  rows={2}
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe the problem solved, your architecture, and how your prototype works..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs dark:text-white focus:ring-2 focus:ring-[#0798F2] focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting || uploadingPpt}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-[#11468C] to-[#0F528C] hover:from-[#0F528C] hover:to-[#0798F2] disabled:opacity-60 text-white text-xs font-bold shadow-md transition-all"
            >
              <CheckCircle2 className="w-4 h-4" />
              {submitting
                ? 'Saving Submission...'
                : submission
                ? 'Update PPT, Prototype & GitHub Link'
                : 'Submit Project'}
            </button>
          </form>
        </>
      )}
    </div>
  );
};
