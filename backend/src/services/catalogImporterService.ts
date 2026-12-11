import mongoose from 'mongoose';
import { Event } from '../models/Event.js';

export interface CuratedCatalogResult {
  importedCount: number;
  skippedCount: number;
  totalCatalog: number;
}

export const buildCuratedCatalog = (
  organizerId: mongoose.Types.ObjectId,
  defaultTemplateId?: mongoose.Types.ObjectId
) => {
  const now = new Date();
  const daysFromNow = (days: number, hours = 0) =>
    new Date(now.getTime() + days * 24 * 60 * 60 * 1000 + hours * 60 * 60 * 1000);

  return [
    // ================= HACKATHONS =================
    {
      title: 'Agentic AI & Autonomous Workflows Hackathon 2026',
      slug: 'agentic-ai-autonomous-workflows-hackathon-2026',
      description:
        'A 48-hour build sprint focused on Human-in-the-Loop AI agents, multi-step tool orchestration, and verifiable enterprise automation. Mentorship from senior AI architects, cloud GPU credits, and live demo judging.',
      eventType: 'hackathon' as const,
      organizerId,
      domain: 'Hackathons',
      tags: ['AI Agents', 'HITL', 'LLM', 'Hackathon'],
      coverImage:
        'https://images.unsplash.com/photo-1519389950473-47ba0277781c?auto=format&fit=crop&w=1200&q=80',
      eligibility: 'Teams of 2 to 4 builders',
      startDate: daysFromNow(4),
      endDate: daysFromNow(6),
      registrationDeadline: daysFromNow(3),
      timezone: 'Asia/Kolkata',
      venueName: 'AI Innovation Arena, Cyber Hub',
      address: 'DLF Cyber City, Phase II, Gurugram, NCR',
      location: { type: 'Point' as const, coordinates: [77.0888, 28.495] },
      capacity: 240,
      registeredCount: 142,
      verifiedAttendanceCount: 0,
      price: 0,
      instructions: 'Bring laptops, chargers, and GitHub accounts ready. Meals & coffee covered.',
      certificateEnabled: true,
      certificateTemplateId: defaultTemplateId,
      galleryEnabled: true,
      sponsors: [
        { name: 'Vertex Cloud', tier: 'Title' as const, logoUrl: '' },
        { name: 'NeuralForge AI', tier: 'Gold' as const, logoUrl: '' },
      ],
      hackathonDetails: {
        teamSizeMin: 2,
        teamSizeMax: 4,
        prizePool: '₹2,50,000 + $5,000 Cloud Credits',
        tracks: ['Human-in-the-Loop Agents', 'Developer Tooling', 'FinTech Automation', 'Open Innovation'],
        submissionDeadline: daysFromNow(6, -2),
        judgingCriteria: [
          'Agent Autonomy & Safety (30%)',
          'Technical Architecture (30%)',
          'UX & Live Demo (25%)',
          'Real-World Impact (15%)',
        ],
      },
      status: 'published' as const,
      isFeatured: true,
    },
    {
      title: 'FinTech & Zero-Trust Security Hack 2026',
      slug: 'fintech-zero-trust-security-hack-2026',
      description:
        'Build next-generation fraud detection, UPI-scale payment rails, and cryptographic identity verification systems in a high-intensity 36-hour hackathon.',
      eventType: 'hackathon' as const,
      organizerId,
      domain: 'Hackathons',
      tags: ['FinTech', 'Security', 'Cryptography', 'APIs'],
      coverImage:
        'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&w=1200&q=80',
      eligibility: 'Students & Working Engineers (1–4 per team)',
      startDate: daysFromNow(12),
      endDate: daysFromNow(14),
      registrationDeadline: daysFromNow(10),
      timezone: 'Asia/Kolkata',
      venueName: 'FinTech Tower Auditorium',
      address: 'Bandra Kurla Complex, Mumbai, Maharashtra',
      location: { type: 'Point' as const, coordinates: [72.8677, 19.0653] },
      capacity: 180,
      registeredCount: 96,
      verifiedAttendanceCount: 0,
      price: 0,
      instructions: 'Valid govt or college ID required for venue check-in.',
      certificateEnabled: true,
      certificateTemplateId: defaultTemplateId,
      galleryEnabled: true,
      sponsors: [
        { name: 'PayShield', tier: 'Title' as const, logoUrl: '' },
        { name: 'VaultCore', tier: 'Silver' as const, logoUrl: '' },
      ],
      hackathonDetails: {
        teamSizeMin: 1,
        teamSizeMax: 4,
        prizePool: '₹1,75,000 + Fast-Track Internships',
        tracks: ['Fraud Prevention', 'Digital Identity & QR Trust', 'Cross-Border Rails'],
        submissionDeadline: daysFromNow(14, -2),
        judgingCriteria: ['Security Rigor (35%)', 'Scalability (25%)', 'Innovation (25%)', 'Pitch (15%)'],
      },
      status: 'published' as const,
      isFeatured: true,
    },
    {
      title: 'GreenTech & Smart Cities Climate Hackathon',
      slug: 'greentech-smart-cities-climate-hackathon',
      description:
        'Tackle urban air quality, hyperlocal transit optimization, and renewable microgrid forecasting with open civic datasets and IoT hardware kits.',
      eventType: 'hackathon' as const,
      organizerId,
      domain: 'Hackathons',
      tags: ['ClimateTech', 'IoT', 'SmartCities', 'Sustainability'],
      coverImage:
        'https://images.unsplash.com/photo-1531482615713-2afd69097998?auto=format&fit=crop&w=1200&q=80',
      eligibility: 'Teams of 2 to 5 members',
      startDate: daysFromNow(16),
      endDate: daysFromNow(18),
      registrationDeadline: daysFromNow(14),
      timezone: 'Asia/Kolkata',
      venueName: 'Sustainability Innovation Hub',
      address: 'Indiranagar 100 Feet Road, Bengaluru, Karnataka',
      location: { type: 'Point' as const, coordinates: [77.6408, 12.9784] },
      capacity: 160,
      registeredCount: 74,
      verifiedAttendanceCount: 0,
      price: 0,
      instructions: 'Hardware kits provided on-site against team QR pass.',
      certificateEnabled: true,
      certificateTemplateId: defaultTemplateId,
      galleryEnabled: true,
      sponsors: [
        { name: 'EcoGrid Labs', tier: 'Title' as const, logoUrl: '' },
        { name: 'CivicPulse', tier: 'Partner' as const, logoUrl: '' },
      ],
      hackathonDetails: {
        teamSizeMin: 2,
        teamSizeMax: 5,
        prizePool: '₹1,25,000 + Seed Grant Mentorship',
        tracks: ['Clean Mobility', 'Energy Forecasting', 'Waste & Water Intelligence'],
        submissionDeadline: daysFromNow(18, -3),
        judgingCriteria: ['Sustainability Impact (35%)', 'Feasibility (25%)', 'Prototype Quality (25%)', 'Demo (15%)'],
      },
      status: 'published' as const,
      isFeatured: false,
    },
    {
      title: 'Web3 & Decentralized Identity Buildathon',
      slug: 'web3-decentralized-identity-buildathon',
      description:
        'Create verifiable credentials, privacy-preserving ZK proofs, and gasless onboarding experiences for everyday consumer apps.',
      eventType: 'hackathon' as const,
      organizerId,
      domain: 'Hackathons',
      tags: ['Web3', 'ZKProofs', 'Identity', 'TypeScript'],
      coverImage:
        'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&w=1200&q=80',
      eligibility: 'Open to Developers & Designers',
      startDate: daysFromNow(21),
      endDate: daysFromNow(23),
      registrationDeadline: daysFromNow(19),
      timezone: 'Asia/Kolkata',
      venueName: 'Builders Loft, Koramangala',
      address: '4th Block, Koramangala, Bengaluru, Karnataka',
      location: { type: 'Point' as const, coordinates: [77.6245, 12.9352] },
      capacity: 150,
      registeredCount: 58,
      verifiedAttendanceCount: 0,
      price: 0,
      instructions: 'Node.js 20+ and MetaMask/Wallet CLI recommended.',
      certificateEnabled: true,
      certificateTemplateId: defaultTemplateId,
      galleryEnabled: true,
      sponsors: [{ name: 'ChainVerify', tier: 'Gold' as const, logoUrl: '' }],
      hackathonDetails: {
        teamSizeMin: 1,
        teamSizeMax: 4,
        prizePool: '₹2,00,000 + Protocol Bounties',
        tracks: ['Verifiable Credentials', 'Consumer UX', 'DAO Governance'],
        submissionDeadline: daysFromNow(23, -2),
        judgingCriteria: ['Protocol Design (30%)', 'UX Simplicity (30%)', 'Completeness (25%)', 'Presentation (15%)'],
      },
      status: 'published' as const,
      isFeatured: false,
    },

    // ================= MEETUPS & COMMUNITY EVENTS =================
    {
      title: 'React, TypeScript & Edge Performance Meetup',
      slug: 'react-typescript-edge-performance-meetup',
      description:
        'Monthly hyperlocal developer meetup featuring lightning talks on React 19 concurrent rendering, Vite bundling, Tailwind design systems, and live Q&A with pizza & networking.',
      eventType: 'event' as const,
      organizerId,
      domain: 'Community Meetups',
      tags: ['Meetup', 'React', 'TypeScript', 'Networking'],
      coverImage:
        'https://images.unsplash.com/photo-1515187029135-18ee286d815b?auto=format&fit=crop&w=1200&q=80',
      eligibility: 'Open to All Frontend & Full-Stack Devs',
      startDate: daysFromNow(2),
      endDate: daysFromNow(2, 3),
      registrationDeadline: daysFromNow(2, -2),
      timezone: 'Asia/Kolkata',
      venueName: 'TechCommons Co-Work, Hauz Khas',
      address: 'Aurobindo Marg, Hauz Khas, New Delhi',
      location: { type: 'Point' as const, coordinates: [77.2066, 28.5494] },
      capacity: 90,
      registeredCount: 64,
      verifiedAttendanceCount: 0,
      price: 0,
      instructions: 'Doors open 30 mins early for open networking.',
      certificateEnabled: true,
      certificateTemplateId: defaultTemplateId,
      galleryEnabled: true,
      sponsors: [{ name: 'Frontend Guild', tier: 'Partner' as const, logoUrl: '' }],
      status: 'published' as const,
      isFeatured: true,
    },
    {
      title: 'Founders & Builders Coffee Meetup: Zero to One',
      slug: 'founders-builders-coffee-meetup-zero-to-one',
      description:
        'An informal Saturday morning meetup for indie hackers, early-stage founders, and product engineers to share product demos, find co-founders, and exchange candid feedback.',
      eventType: 'event' as const,
      organizerId,
      domain: 'Startups & Pitch',
      tags: ['Meetup', 'Startups', 'Founders', 'Product'],
      coverImage:
        'https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=1200&q=80',
      eligibility: 'Founders, Indie Hackers & Product Builders',
      startDate: daysFromNow(5),
      endDate: daysFromNow(5, 2.5),
      registrationDeadline: daysFromNow(4),
      timezone: 'Asia/Kolkata',
      venueName: 'Roastery Startup Lounge, Sector 18',
      address: 'Sector 18 Market, Noida, NCR',
      location: { type: 'Point' as const, coordinates: [77.326, 28.5708] },
      capacity: 60,
      registeredCount: 41,
      verifiedAttendanceCount: 0,
      price: 0,
      instructions: 'Optional 2-minute product demo slots available at check-in.',
      certificateEnabled: true,
      certificateTemplateId: defaultTemplateId,
      galleryEnabled: true,
      sponsors: [{ name: 'SeedLaunch Capital', tier: 'Gold' as const, logoUrl: '' }],
      status: 'published' as const,
      isFeatured: true,
    },
    {
      title: 'Hands-On LLM Agents & RAG Workshop',
      slug: 'hands-on-llm-agents-rag-workshop',
      description:
        'Practical 4-hour guided workshop covering vector search, tool calling, structured outputs, and Human-in-the-Loop approval patterns in production TypeScript & Python apps.',
      eventType: 'event' as const,
      organizerId,
      domain: 'Workshops & Bootcamps',
      tags: ['Workshop', 'AI/ML', 'RAG', 'Agents'],
      coverImage:
        'https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=1200&q=80',
      eligibility: 'Basic Python or TypeScript knowledge',
      startDate: daysFromNow(8),
      endDate: daysFromNow(8, 4),
      registrationDeadline: daysFromNow(7),
      timezone: 'Asia/Kolkata',
      venueName: 'ComputeLab Training Center',
      address: 'Cyber Park Tower B, Sector 62, Noida',
      location: { type: 'Point' as const, coordinates: [77.365, 28.6275] },
      capacity: 75,
      registeredCount: 52,
      verifiedAttendanceCount: 0,
      price: 149,
      instructions: 'Bring your laptop; starter repo link will be shared at the door.',
      certificateEnabled: true,
      certificateTemplateId: defaultTemplateId,
      galleryEnabled: true,
      sponsors: [{ name: 'VectorDB Cloud', tier: 'Gold' as const, logoUrl: '' }],
      status: 'published' as const,
      isFeatured: false,
    },
    {
      title: 'Open Source Contributors & Maintainers Meetup',
      slug: 'open-source-contributors-maintainers-meetup',
      description:
        'Connect with local open-source maintainers, make your first PR live with mentors, and learn how communities scale documentation, CI/CD, and governance.',
      eventType: 'event' as const,
      organizerId,
      domain: 'Community Meetups',
      tags: ['OpenSource', 'Meetup', 'Git', 'Community'],
      coverImage:
        'https://images.unsplash.com/photo-1528605248644-14dd04022da1?auto=format&fit=crop&w=1200&q=80',
      eligibility: 'Open to Students & Professionals',
      startDate: daysFromNow(11),
      endDate: daysFromNow(11, 3),
      registrationDeadline: daysFromNow(10),
      timezone: 'Asia/Kolkata',
      venueName: 'Civic Tech Commons',
      address: 'Lodhi Institutional Area, New Delhi',
      location: { type: 'Point' as const, coordinates: [77.227, 28.591] },
      capacity: 110,
      registeredCount: 48,
      verifiedAttendanceCount: 0,
      price: 0,
      instructions: 'Install Git and VS Code before arriving.',
      certificateEnabled: true,
      certificateTemplateId: defaultTemplateId,
      galleryEnabled: true,
      sponsors: [{ name: 'OpenForge', tier: 'Partner' as const, logoUrl: '' }],
      status: 'published' as const,
      isFeatured: false,
    },
    {
      title: 'UI/UX Design Systems & Accessibility Meetup',
      slug: 'ui-ux-design-systems-accessibility-meetup',
      description:
        'Explore mobile-first responsive layouts, WCAG contrast & keyboard accessibility, and interactive micro-animations with design engineers.',
      eventType: 'event' as const,
      organizerId,
      domain: 'Cultural & Arts',
      tags: ['Design', 'UX', 'Accessibility', 'Meetup'],
      coverImage:
        'https://images.unsplash.com/photo-1542744173-8e7e53415bb0?auto=format&fit=crop&w=1200&q=80',
      eligibility: 'Designers & Frontend Engineers',
      startDate: daysFromNow(15),
      endDate: daysFromNow(15, 2.5),
      registrationDeadline: daysFromNow(14),
      timezone: 'Asia/Kolkata',
      venueName: 'Studio 42, Shahpur Jat',
      address: 'Shahpur Jat Design District, New Delhi',
      location: { type: 'Point' as const, coordinates: [77.2145, 28.5485] },
      capacity: 65,
      registeredCount: 29,
      verifiedAttendanceCount: 0,
      price: 0,
      instructions: 'Feel free to bring a portfolio or Figma file for peer review.',
      certificateEnabled: true,
      certificateTemplateId: defaultTemplateId,
      galleryEnabled: true,
      sponsors: [{ name: 'PixelCraft', tier: 'Partner' as const, logoUrl: '' }],
      status: 'published' as const,
      isFeatured: false,
    },
  ];
};

export const importCuratedCatalog = async (
  organizerId: mongoose.Types.ObjectId,
  defaultTemplateId?: mongoose.Types.ObjectId
): Promise<CuratedCatalogResult> => {
  const catalog = buildCuratedCatalog(organizerId, defaultTemplateId);
  let importedCount = 0;
  let skippedCount = 0;

  for (const item of catalog) {
    const existing = await Event.findOne({ slug: item.slug });
    if (existing) {
      skippedCount++;
      continue;
    }
    await Event.create(item);
    importedCount++;
  }

  return {
    importedCount,
    skippedCount,
    totalCatalog: catalog.length,
  };
};
