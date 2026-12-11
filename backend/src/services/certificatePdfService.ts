import PDFDocument from 'pdfkit';
import fs from 'fs';
import path from 'path';
import QRCode from 'qrcode';
import { config } from '../config/env.js';

export interface CertificateSponsor {
  name: string;
  logoUrl?: string;
  tier?: string;
}

export interface CertificateData {
  certificateId: string;
  participantName: string;
  eventTitle: string;
  eventType?: 'event' | 'hackathon';
  eventDate: string;
  organizerName: string;
  organizerRole: string;
  verificationUrl: string;
  template?: {
    title?: string;
    subtitle?: string;
    bodyText?: string;
    primaryColor?: string;
    accentColor?: string;
    backgroundColor?: string;
    textColor?: string;
    fontFamily?: 'Helvetica' | 'Times-Roman' | 'Courier';
    themeName?: string;
    borderStyle?: string;
    showQr?: boolean;
    sponsors?: CertificateSponsor[];
  };
}

const getFontPair = (fontFamily?: string): { regular: string; bold: string } => {
  switch (fontFamily) {
    case 'Times-Roman':
      return { regular: 'Times-Roman', bold: 'Times-Bold' };
    case 'Courier':
      return { regular: 'Courier', bold: 'Courier-Bold' };
    case 'Helvetica':
    default:
      return { regular: 'Helvetica', bold: 'Helvetica-Bold' };
  }
};

const loadImageBuffer = async (url?: string): Promise<Buffer | null> => {
  if (!url) return null;
  try {
    if (url.startsWith('data:image/png;base64,') || url.startsWith('data:image/jpeg;base64,') || url.startsWith('data:image/jpg;base64,')) {
      const base64Data = url.split(',')[1];
      return Buffer.from(base64Data, 'base64');
    }
    if (url.startsWith('/uploads/')) {
      const localPath = path.resolve(process.cwd(), url.replace(/^\/+/, ''));
      if (fs.existsSync(localPath)) {
        const ext = path.extname(localPath).toLowerCase();
        if (ext === '.png' || ext === '.jpg' || ext === '.jpeg') {
          return fs.readFileSync(localPath);
        }
      }
      return null;
    }
    if (url.startsWith('http://') || url.startsWith('https://')) {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 3500);
      const res = await fetch(url, { signal: controller.signal });
      clearTimeout(timeout);
      if (!res.ok) return null;
      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('png') && !contentType.includes('jpeg') && !contentType.includes('jpg')) {
        return null;
      }
      const arrBuf = await res.arrayBuffer();
      return Buffer.from(arrBuf);
    }
  } catch {
    return null;
  }
  return null;
};

export const generateCertificatePdf = async (data: CertificateData): Promise<string> => {
  const certificatesDir = path.join(config.uploadDir, 'certificates');
  if (!fs.existsSync(certificatesDir)) {
    fs.mkdirSync(certificatesDir, { recursive: true });
  }

  const filename = `cert_${data.certificateId}.pdf`;
  const filePath = path.join(certificatesDir, filename);

  const primaryColor = data.template?.primaryColor || '#4338ca';
  const accentColor = data.template?.accentColor || '#d97706';
  const backgroundColor = data.template?.backgroundColor || '#fafafa';
  const textColor = data.template?.textColor || '#0f172a';
  const isDarkBg = backgroundColor.toLowerCase() === '#0f172a' || backgroundColor.toLowerCase() === '#111827';
  const mutedTextColor = isDarkBg ? '#cbd5e1' : '#64748b';
  const subtleColor = isDarkBg ? '#94a3b8' : '#475569';
  const borderStyle = data.template?.borderStyle || 'golden';
  const fonts = getFontPair(data.template?.fontFamily);
  const sponsors = (data.template?.sponsors || []).slice(0, 4);

  // Pre-load sponsor logo buffers safely
  const resolvedSponsors = await Promise.all(
    sponsors.map(async (s) => ({
      ...s,
      buffer: await loadImageBuffer(s.logoUrl),
    }))
  );

  // Pre-generate QR Code buffer for end-of-certificate validity verification
  let qrBuffer: Buffer | null = null;
  if (data.template?.showQr !== false) {
    qrBuffer = await QRCode.toBuffer(data.verificationUrl, {
      margin: 1,
      width: 110,
      color: { dark: '#0f172a', light: '#ffffff' },
    });
  }

  return new Promise((resolve, reject) => {
    // Landscape A4 certificate: 841.89 x 595.28 pt
    const doc = new PDFDocument({
      size: 'A4',
      layout: 'landscape',
      margins: { top: 36, bottom: 36, left: 36, right: 36 },
    });

    const stream = fs.createWriteStream(filePath);
    doc.pipe(stream);

    const width = doc.page.width;
    const height = doc.page.height;

    // 1. Theme Background
    doc.rect(0, 0, width, height).fill(backgroundColor);

    // 2. Theme-matched Border Geometry
    if (borderStyle === 'cyber') {
      doc.rect(18, 18, width - 36, height - 36).lineWidth(2.5).stroke(accentColor);
      doc.rect(28, 28, width - 56, height - 56).lineWidth(1).stroke(primaryColor);
      // Tech corner brackets
      doc.rect(18, 18, 40, 6).fill(accentColor);
      doc.rect(width - 58, 18, 40, 6).fill(accentColor);
      doc.rect(18, height - 24, 40, 6).fill(accentColor);
      doc.rect(width - 58, height - 24, 40, 6).fill(accentColor);
    } else if (borderStyle === 'minimal') {
      doc.rect(28, 28, width - 56, height - 56).lineWidth(1.5).stroke(primaryColor);
    } else if (borderStyle === 'modern') {
      doc.rect(0, 0, 14, height).fill(primaryColor);
      doc.rect(14, 0, 6, height).fill(accentColor);
      doc.rect(28, 20, width - 48, height - 40).lineWidth(1).stroke(primaryColor);
    } else {
      // classic / golden
      doc.rect(20, 20, width - 40, height - 40).lineWidth(3).stroke(accentColor);
      doc.rect(28, 28, width - 56, height - 56).lineWidth(1).stroke(primaryColor);
      const cornerSize = 24;
      doc.polygon([28, 28], [28 + cornerSize, 28], [28, 28 + cornerSize]).fill(accentColor);
      doc.polygon([width - 28, 28], [width - 28 - cornerSize, 28], [width - 28, 28 + cornerSize]).fill(accentColor);
      doc.polygon([28, height - 28], [28 + cornerSize, height - 28], [28, height - 28 - cornerSize]).fill(accentColor);
      doc.polygon([width - 28, height - 28], [width - 28 - cornerSize, height - 28], [width - 28, height - 28 - cornerSize]).fill(accentColor);
    }

    // 3. Header Seal (NexusGate)
    doc.circle(width / 2, 62, 18).fill(primaryColor);
    doc.fillColor('#ffffff').fontSize(12).font(fonts.bold)
      .text('NG', width / 2 - 12, 56, { width: 24, align: 'center' });

    // 4. Certificate Title & Subtitle (Unified Font Family)
    const defaultTitle =
      data.eventType === 'hackathon' ? 'CERTIFICATE OF HACKATHON EXCELLENCE' : 'CERTIFICATE OF PARTICIPATION';
    const certTitle = data.template?.title || defaultTitle;
    doc.fillColor(primaryColor).fontSize(24).font(fonts.bold)
      .text(certTitle, 40, 92, { width: width - 80, align: 'center' });

    const certSubtitle = data.template?.subtitle || 'THIS IS PROUDLY PRESENTED TO';
    doc.fillColor(mutedTextColor).fontSize(11).font(fonts.bold)
      .text(certSubtitle, 40, 126, { width: width - 80, align: 'center', characterSpacing: 1.5 });

    // 5. Recipient Name
    doc.fillColor(textColor).fontSize(31).font(fonts.bold)
      .text(data.participantName, 40, 156, { width: width - 80, align: 'center' });

    doc.moveTo(width / 2 - 180, 198).lineTo(width / 2 + 180, 198)
      .lineWidth(2).stroke(accentColor);

    // 6. Body Text & Event/Hackathon Title
    const bodyDesc =
      data.template?.bodyText ||
      (data.eventType === 'hackathon'
        ? 'for outstanding innovation, teamwork, and verified participation at the hackathon'
        : 'for active participation and verified attendance at');
    doc.fillColor(subtleColor).fontSize(12.5).font(fonts.regular)
      .text(bodyDesc, 80, 214, { width: width - 160, align: 'center', lineGap: 3 });

    doc.fillColor(primaryColor).fontSize(19).font(fonts.bold)
      .text(`"${data.eventTitle}"`, 70, 248, { width: width - 140, align: 'center' });

    const kindLabel = data.eventType === 'hackathon' ? 'Hackathon' : 'Event';
    doc.fillColor(mutedTextColor).fontSize(10.5).font(fonts.regular)
      .text(`Conducted on ${data.eventDate} • NexusGate Verified ${kindLabel}`, 40, 282, {
        width: width - 80,
        align: 'center',
      });

    // 7. Sponsor Logos Strip (Centered above footer)
    if (resolvedSponsors.length > 0) {
      doc.fillColor(mutedTextColor).fontSize(8.5).font(fonts.bold)
        .text('SUPPORTED & SPONSORED BY', 40, 318, {
          width: width - 80,
          align: 'center',
          characterSpacing: 1.2,
        });

      const slotWidth = 145;
      const gap = 16;
      const totalStripWidth = resolvedSponsors.length * slotWidth + (resolvedSponsors.length - 1) * gap;
      let startX = (width - totalStripWidth) / 2;
      const stripY = 335;

      for (const sponsor of resolvedSponsors) {
        // Subtle card for sponsor
        doc.roundedRect(startX, stripY, slotWidth, 52, 8)
          .lineWidth(1)
          .fillAndStroke(isDarkBg ? '#1e293b' : '#ffffff', accentColor);

        if (sponsor.buffer) {
          try {
            doc.image(sponsor.buffer, startX + 10, stripY + 6, {
              fit: [slotWidth - 20, 24],
              align: 'center',
              valign: 'center',
            });
            doc.fillColor(textColor).fontSize(8.5).font(fonts.bold)
              .text(sponsor.name, startX + 6, stripY + 34, { width: slotWidth - 12, align: 'center', ellipsis: true });
          } catch {
            doc.fillColor(textColor).fontSize(10).font(fonts.bold)
              .text(sponsor.name, startX + 6, stripY + 14, { width: slotWidth - 12, align: 'center', ellipsis: true });
            doc.fillColor(mutedTextColor).fontSize(7.5).font(fonts.regular)
              .text(`${sponsor.tier || 'Partner'} Sponsor`, startX + 6, stripY + 30, { width: slotWidth - 12, align: 'center' });
          }
        } else {
          doc.fillColor(textColor).fontSize(10).font(fonts.bold)
            .text(sponsor.name, startX + 6, stripY + 14, { width: slotWidth - 12, align: 'center', ellipsis: true });
          doc.fillColor(mutedTextColor).fontSize(7.5).font(fonts.regular)
            .text(`${sponsor.tier || 'Partner'} Sponsor`, startX + 6, stripY + 30, { width: slotWidth - 12, align: 'center' });
        }

        startX += slotWidth + gap;
      }
    }

    // 8. Footer: Signature (Bottom Left), Certificate ID (Bottom Center), QR Verification (Bottom Right / End)
    const sigX = 64;
    const sigY = height - 108;
    doc.moveTo(sigX, sigY).lineTo(sigX + 190, sigY).lineWidth(1).stroke(accentColor);
    doc.fillColor(textColor).fontSize(11.5).font(fonts.bold)
      .text(data.organizerName || 'Authorized Organizer', sigX, sigY + 8, { width: 190, align: 'center' });
    doc.fillColor(mutedTextColor).fontSize(9.5).font(fonts.regular)
      .text(data.organizerRole || 'NexusGate Program Committee', sigX, sigY + 24, { width: 190, align: 'center' });

    // Certificate Serial & Theme Seal (Bottom Center)
    doc.fillColor(mutedTextColor).fontSize(9).font(fonts.bold)
      .text(`CERTIFICATE ID: ${data.certificateId}`, 0, height - 96, { align: 'center' });
    doc.fillColor(subtleColor).fontSize(8).font(fonts.regular)
      .text(
        `Theme: ${data.template?.themeName || 'NexusGate Standard'} • Cryptographically Verifiable`,
        0,
        height - 82,
        { align: 'center' }
      );

    // Verification QR Code at the End (Bottom Right)
    if (qrBuffer) {
      const qrBoxX = width - 152;
      const qrBoxY = height - 150;
      doc.roundedRect(qrBoxX - 6, qrBoxY - 6, 96, 108, 8).fill('#ffffff');
      doc.image(qrBuffer, qrBoxX, qrBoxY, { width: 84 });
      doc.fillColor('#0f172a').fontSize(7.5).font(fonts.bold)
        .text('SCAN TO VERIFY', qrBoxX - 4, qrBoxY + 88, { width: 92, align: 'center' });
    }

    doc.end();

    stream.on('finish', () => resolve(`/uploads/certificates/${filename}`));
    stream.on('error', (err) => reject(err));
  });
};
