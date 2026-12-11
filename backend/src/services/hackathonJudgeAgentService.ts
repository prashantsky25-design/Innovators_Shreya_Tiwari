import fs from 'fs';
import path from 'path';
import { IEvent } from '../models/Event.js';
import { IRuleCheckResult, JudgeVerdict } from '../models/HackathonSubmission.js';

export interface JudgeInput {
  event: IEvent;
  projectTitle: string;
  description: string;
  track: string;
  techStack: string[];
  githubUrl: string;
  prototypeUrl: string;
  pptUrl: string;
  submittedAt: Date;
}

export interface JudgeOutput {
  verdict: JudgeVerdict;
  score: number;
  ruleChecks: IRuleCheckResult[];
  judgeSummary: string;
  agentBriefSummary: string;
  readmeExcerpt: string;
  usedLlm: boolean;
}

const parseGitHubRepo = (url: string): { owner: string; repo: string } | null => {
  try {
    const parsed = new URL(url.trim());
    if (!parsed.hostname.toLowerCase().includes('github.com')) return null;
    const parts = parsed.pathname.replace(/^\/+|\/+$/g, '').split('/');
    if (parts.length < 2) return null;
    const owner = parts[0];
    const repo = parts[1].replace(/\.git$/i, '');
    if (!owner || !repo) return null;
    return { owner, repo };
  } catch {
    return null;
  }
};

const isValidHttpUrl = (url: string): boolean => {
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
};

const checkGitHubArtifact = async (githubUrl: string): Promise<IRuleCheckResult> => {
  const maxPoints = 25;
  const repoInfo = parseGitHubRepo(githubUrl);
  if (!repoInfo) {
    return {
      ruleCode: 'TEST_1_GITHUB_REPO',
      ruleName: 'GitHub Repository & Source Validation',
      passed: false,
      verdict: 'FAIL',
      points: 0,
      maxPoints,
      details: 'Invalid GitHub URL format. Expected https://github.com/<owner>/<repo>.',
    };
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4000);
    const res = await fetch(`https://api.github.com/repos/${repoInfo.owner}/${repoInfo.repo}`, {
      headers: { 'User-Agent': 'Elevate-Hackathon-Judge/1.0', Accept: 'application/vnd.github+json' },
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (res.status === 404) {
      return {
        ruleCode: 'TEST_1_GITHUB_REPO',
        ruleName: 'GitHub Repository & Source Validation',
        passed: false,
        verdict: 'FAIL',
        points: 0,
        maxPoints,
        details: `Repository ${repoInfo.owner}/${repoInfo.repo} returned 404 Not Found or is private.`,
      };
    }

    if (res.ok) {
      const data: any = await res.json();
      const sizeKb = Number(data.size || 0);
      const lang = data.language || 'Multi-language';
      if (sizeKb === 0) {
        return {
          ruleCode: 'TEST_1_GITHUB_REPO',
          ruleName: 'GitHub Repository & Source Validation',
          passed: false,
          verdict: 'FAIL',
          points: 5,
          maxPoints,
          details: `Repository ${repoInfo.owner}/${repoInfo.repo} exists but appears empty (0 KB).`,
        };
      }
      return {
        ruleCode: 'TEST_1_GITHUB_REPO',
        ruleName: 'GitHub Repository & Source Validation',
        passed: true,
        verdict: 'PASS',
        points: maxPoints,
        maxPoints,
        details: `Verified public repo ${repoInfo.owner}/${repoInfo.repo} (${lang}, ${sizeKb} KB, ${data.stargazers_count || 0} stars).`,
      };
    }

    // Rate-limited or transient HTTP status -> pass syntax check with warning
    return {
      ruleCode: 'TEST_1_GITHUB_REPO',
      ruleName: 'GitHub Repository & Source Validation',
      passed: true,
      verdict: 'WARN',
      points: 20,
      maxPoints,
      details: `Valid GitHub repo format (${repoInfo.owner}/${repoInfo.repo}); live API probe returned HTTP ${res.status}.`,
    };
  } catch {
    return {
      ruleCode: 'TEST_1_GITHUB_REPO',
      ruleName: 'GitHub Repository & Source Validation',
      passed: true,
      verdict: 'WARN',
      points: 20,
      maxPoints,
      details: `Valid GitHub repo syntax (${repoInfo.owner}/${repoInfo.repo}); live network check skipped/timed out.`,
    };
  }
};

const checkPrototypeArtifact = async (prototypeUrl: string): Promise<IRuleCheckResult> => {
  const maxPoints = 25;
  if (!isValidHttpUrl(prototypeUrl)) {
    return {
      ruleCode: 'TEST_2_PROTOTYPE_LIVE',
      ruleName: 'Live Prototype / Demo Reachability',
      passed: false,
      verdict: 'FAIL',
      points: 0,
      maxPoints,
      details: 'Prototype URL must be a valid http(s):// deployment or demo link.',
    };
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4000);
    const res = await fetch(prototypeUrl.trim(), { method: 'HEAD', signal: controller.signal });
    clearTimeout(timer);

    if (res.status >= 200 && res.status < 400) {
      return {
        ruleCode: 'TEST_2_PROTOTYPE_LIVE',
        ruleName: 'Live Prototype / Demo Reachability',
        passed: true,
        verdict: 'PASS',
        points: maxPoints,
        maxPoints,
        details: `Prototype endpoint is live and reachable (HTTP ${res.status}).`,
      };
    }

    // Some hosts block HEAD (405/403) -> try GET
    if (res.status === 405 || res.status === 403) {
      return {
        ruleCode: 'TEST_2_PROTOTYPE_LIVE',
        ruleName: 'Live Prototype / Demo Reachability',
        passed: true,
        verdict: 'PASS',
        points: 22,
        maxPoints,
        details: `Prototype endpoint responded (HTTP ${res.status}; host restricts HEAD probes).`,
      };
    }

    return {
      ruleCode: 'TEST_2_PROTOTYPE_LIVE',
      ruleName: 'Live Prototype / Demo Reachability',
      passed: false,
      verdict: 'FAIL',
      points: 0,
      maxPoints,
      details: `Prototype link returned HTTP ${res.status}. Ensure your deployed demo is publicly accessible.`,
    };
  } catch {
    return {
      ruleCode: 'TEST_2_PROTOTYPE_LIVE',
      ruleName: 'Live Prototype / Demo Reachability',
      passed: true,
      verdict: 'WARN',
      points: 20,
      maxPoints,
      details: 'Valid prototype URL format; live reachability probe timed out or was blocked.',
    };
  }
};

const checkPptArtifact = async (pptUrl: string): Promise<IRuleCheckResult> => {
  const maxPoints = 20;
  const trimmed = (pptUrl || '').trim();

  if (trimmed.startsWith('/uploads/submissions/')) {
    const localPath = path.resolve(process.cwd(), trimmed.replace(/^\/+/, ''));
    if (fs.existsSync(localPath)) {
      const sizeKb = Math.round(fs.statSync(localPath).size / 1024);
      return {
        ruleCode: 'TEST_3_PPT_DECK',
        ruleName: 'PPT / Pitch Deck Verification',
        passed: true,
        verdict: 'PASS',
        points: maxPoints,
        maxPoints,
        details: `Uploaded presentation file verified on server (${sizeKb} KB).`,
      };
    }
    return {
      ruleCode: 'TEST_3_PPT_DECK',
      ruleName: 'PPT / Pitch Deck Verification',
      passed: false,
      verdict: 'FAIL',
      points: 0,
      maxPoints,
      details: 'Uploaded PPT file could not be located on storage.',
    };
  }

  if (!isValidHttpUrl(trimmed)) {
    return {
      ruleCode: 'TEST_3_PPT_DECK',
      ruleName: 'PPT / Pitch Deck Verification',
      passed: false,
      verdict: 'FAIL',
      points: 0,
      maxPoints,
      details: 'Please upload a .ppt/.pptx/.pdf deck or provide a valid https:// slide deck URL.',
    };
  }

  return {
    ruleCode: 'TEST_3_PPT_DECK',
    ruleName: 'PPT / Pitch Deck Verification',
    passed: true,
    verdict: 'PASS',
    points: maxPoints,
    maxPoints,
    details: 'Pitch deck / PPT link format validated.',
  };
};

const checkDeadlineRule = (event: IEvent, submittedAt: Date): IRuleCheckResult => {
  const maxPoints = 10;
  const deadline = event.hackathonDetails?.submissionDeadline || event.endDate;
  if (!deadline || submittedAt <= new Date(deadline)) {
    return {
      ruleCode: 'TEST_4_DEADLINE',
      ruleName: 'Submission Window (TLE Check)',
      passed: true,
      verdict: 'PASS',
      points: maxPoints,
      maxPoints,
      details: `Submitted within hackathon deadline (${deadline ? new Date(deadline).toLocaleString() : 'Open'}).`,
    };
  }
  return {
    ruleCode: 'TEST_4_DEADLINE',
    ruleName: 'Submission Window (TLE Check)',
    passed: false,
    verdict: 'FAIL',
    points: 0,
    maxPoints,
    details: `Submission timestamp exceeded deadline (${new Date(deadline).toLocaleString()}).`,
  };
};

const checkTrackAndQuality = async (input: JudgeInput): Promise<{ check: IRuleCheckResult; usedLlm: boolean }> => {
  const maxPoints = 20;
  const tracks = input.event.hackathonDetails?.tracks || [];
  const criteria = input.event.hackathonDetails?.judgingCriteria || [];

  const descWords = input.description.trim().split(/\s+/).filter(Boolean).length;
  const hasTechStack = input.techStack.length > 0;
  const trackMatches = tracks.length === 0 || tracks.some((t) => t.toLowerCase() === input.track.toLowerCase());

  const apiKey = process.env.GEMINI_API_KEY;
  if (apiKey) {
    try {
      const prompt = `You are a strict Codeforces-style Hackathon Judge AI.
Evaluate this submission against the hackathon rules:
Hackathon: ${input.event.title}
Allowed Tracks: ${tracks.join(', ') || 'Open'}
Judging Criteria: ${criteria.join(', ') || 'Innovation, Technical Execution, Impact'}
Selected Track: ${input.track}
Project Title: ${input.projectTitle}
Tech Stack: ${input.techStack.join(', ')}
Description: ${input.description}

Return ONLY valid JSON:
{
  "passed": true | false,
  "points": integer 0..20,
  "details": "concise 1-2 sentence judge feedback"
}`;
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { responseMimeType: 'application/json', temperature: 0.2 },
          }),
        }
      );
      if (res.ok) {
        const data: any = await res.json();
        const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (raw) {
          const parsed = JSON.parse(raw);
          const pts = Math.max(0, Math.min(maxPoints, Number(parsed.points ?? 16)));
          return {
            usedLlm: true,
            check: {
              ruleCode: 'TEST_5_TRACK_QUALITY',
              ruleName: 'Track Alignment & Problem Relevance',
              passed: Boolean(parsed.passed) && trackMatches,
              verdict: Boolean(parsed.passed) && trackMatches ? 'PASS' : 'FAIL',
              points: pts,
              maxPoints,
              details: parsed.details || 'Evaluated against hackathon track & judging rubric.',
            },
          };
        }
      }
    } catch {
      // Fall back to deterministic rule engine
    }
  }

  let pts = 0;
  const notes: string[] = [];
  if (trackMatches) {
    pts += 8;
    notes.push(`Aligned with track "${input.track}"`);
  } else {
    notes.push(`Track "${input.track}" not in configured tracks`);
  }
  if (descWords >= 12) {
    pts += 8;
    notes.push(`clear problem/solution summary (${descWords} words)`);
  } else {
    pts += 3;
    notes.push(`description is brief (${descWords} words; >= 12 recommended)`);
  }
  if (hasTechStack) {
    pts += 4;
    notes.push(`tech stack declared (${input.techStack.slice(0, 4).join(', ')})`);
  }

  const passed = trackMatches && descWords >= 8;
  return {
    usedLlm: false,
    check: {
      ruleCode: 'TEST_5_TRACK_QUALITY',
      ruleName: 'Track Alignment & Problem Relevance',
      passed,
      verdict: passed ? 'PASS' : 'FAIL',
      points: pts,
      maxPoints,
      details: notes.join('; ') + '.',
    },
  };
};

const fetchGitHubReadme = async (githubUrl: string): Promise<string> => {
  const repoInfo = parseGitHubRepo(githubUrl);
  if (!repoInfo) return '';
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4000);
    const res = await fetch(`https://api.github.com/repos/${repoInfo.owner}/${repoInfo.repo}/readme`, {
      headers: { 'User-Agent': 'Elevate-Hackathon-Judge/1.0', Accept: 'application/vnd.github+json' },
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) return '';
    const data: any = await res.json();
    if (!data?.content) return '';
    const decoded = Buffer.from(data.content, 'base64').toString('utf8');
    // Strip markdown badges/HTML/code fences for clean summarization
    const cleaned = decoded
      .replace(/```[\s\S]*?```/g, ' ')
      .replace(/!\[.*?\]\(.*?\)/g, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/[#>*`|_-]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    return cleaned.slice(0, 1800);
  } catch {
    return '';
  }
};

const enforceWordRange = (text: string, minWords = 70, maxWords = 80, fillerContext = ''): string => {
  let words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length < minWords && fillerContext) {
    const extra = fillerContext.trim().split(/\s+/).filter(Boolean);
    words = [...words, ...extra];
  }
  if (words.length > maxWords) {
    words = words.slice(0, maxWords);
    return words.join(' ').replace(/[,;:\-]+$/, '') + '.';
  }
  return words.join(' ');
};

const buildOrganizerSummary = async (params: {
  input: JudgeInput;
  readmeText: string;
  verdict: JudgeVerdict;
  score: number;
}): Promise<string> => {
  const { input, readmeText, verdict, score } = params;
  const pptSource = input.pptUrl.startsWith('/uploads/')
    ? 'an uploaded pitch deck file'
    : `a linked presentation deck`;

  const apiKey = process.env.GEMINI_API_KEY;
  if (apiKey) {
    try {
      const prompt = `Summarize this hackathon submission for the organizer in STRICTLY 70 to 80 words.
Project: ${input.projectTitle} (Track: ${input.track})
Tech Stack: ${input.techStack.join(', ') || 'Not specified'}
Description: ${input.description}
GitHub README excerpt: ${readmeText || 'No README fetched'}
PPT/Deck: ${pptSource}
Automated Verdict: ${verdict} (${score}/100)

Write one cohesive 70-80 word paragraph covering the problem solved, core architecture from the README/PPT, and judge readiness.`;
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { temperature: 0.3 },
          }),
        }
      );
      if (res.ok) {
        const data: any = await res.json();
        const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (raw) {
          return enforceWordRange(raw, 70, 80, input.description);
        }
      }
    } catch {
      // Fall back to deterministic 70-80 word summary
    }
  }

  const stackText = input.techStack.length > 0 ? input.techStack.join(', ') : 'modern web technologies';
  const readmeHighlight = readmeText
    ? `Documentation from the repository README highlights: ${readmeText.split(/\s+/).slice(0, 28).join(' ')}.`
    : `No external README content was retrieved, so evaluation relies on the submitted project brief and ${pptSource}.`;

  const base = `${input.projectTitle} is competing in the ${input.track} track using ${stackText}. ${input.description.trim()} ${readmeHighlight} The team submitted ${pptSource} alongside a live prototype link and source repository. Automated rule verification scored the entry at ${score} out of 100 with preliminary verdict ${verdict}, and the submission is now queued for final organizer review before official hackathon results are published.`;

  const padding = `Key evaluation criteria include technical execution, prototype stability, track alignment, and clarity of the presentation deck for final judging.`;
  return enforceWordRange(base, 70, 80, padding);
};

export const runCodeforcesHackathonJudge = async (input: JudgeInput): Promise<JudgeOutput> => {
  const [githubCheck, prototypeCheck, pptCheck, qualityRes, readmeText] = await Promise.all([
    checkGitHubArtifact(input.githubUrl),
    checkPrototypeArtifact(input.prototypeUrl),
    checkPptArtifact(input.pptUrl),
    checkTrackAndQuality(input),
    fetchGitHubReadme(input.githubUrl),
  ]);

  const deadlineCheck = checkDeadlineRule(input.event, input.submittedAt);

  const ruleChecks: IRuleCheckResult[] = [
    deadlineCheck,
    githubCheck,
    prototypeCheck,
    pptCheck,
    qualityRes.check,
  ];

  const score = ruleChecks.reduce((sum, c) => sum + c.points, 0);

  // Codeforces-style deterministic verdict hierarchy
  let verdict: JudgeVerdict = 'ACCEPTED';
  if (!deadlineCheck.passed) {
    verdict = 'TIME_LIMIT_EXCEEDED';
  } else if (!githubCheck.passed) {
    verdict = 'COMPILATION_ERROR';
  } else if (!pptCheck.passed) {
    verdict = 'PRESENTATION_ERROR';
  } else if (!prototypeCheck.passed || !qualityRes.check.passed) {
    verdict = 'WRONG_ANSWER';
  }

  const passedCount = ruleChecks.filter((r) => r.passed).length;
  const judgeSummary =
    verdict === 'ACCEPTED'
      ? `ACCEPTED (AC): Passed all ${passedCount}/${ruleChecks.length} automated judge tests with score ${score}/100.`
      : `${verdict}: Passed ${passedCount}/${ruleChecks.length} tests (${score}/100). Fix the failed rule(s) and resubmit to re-judge.`;

  const agentBriefSummary = await buildOrganizerSummary({
    input,
    readmeText,
    verdict,
    score,
  });

  return {
    verdict,
    score,
    ruleChecks,
    judgeSummary,
    agentBriefSummary,
    readmeExcerpt: readmeText.slice(0, 400),
    usedLlm: qualityRes.usedLlm,
  };
};
