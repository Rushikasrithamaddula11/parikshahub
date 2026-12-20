import crypto from 'node:crypto';
import PDFDocument from 'pdfkit';
import QRCode from 'qrcode';

export interface AdmitCardPdfInput {
  admitCardNumber: string;
  rollNumber: string;
  cardVersion: number;
  candidateName: string;
  registrationNo: string;
  applicationNo: string;
  examCycleCode: string;
  examDate: string;
  shiftLabel: string;
  reportingTime: string;
  examTime: string;
  centreName: string;
  centreCode: string;
  centreAddress: string;
  roomCode: string;
  seatNumber: string;
  requiresGroundFloor: boolean;
  requiresScribe: boolean;
  photoVersion: number;
  qrToken: string;
  verificationUrlBase?: string;
}

export interface GeneratedAdmitCardPdf {
  buffer: Buffer;
  checksumSha256: string;
  sizeBytes: number;
  qrDataUrl: string;
}

/**
 * Generates an opaque, cryptographically signed QR verification token.
 * Contains NO personal data (no email, phone, photo, or full address).
 */
export function createQrVerificationToken(params: {
  admitCardId: string;
  cardVersion: number;
  secret?: string;
}): string {
  const signingKey =
    params.secret ??
    process.env.QR_TOKEN_SIGNING_SECRET ??
    'dev-only-replace-with-env-qr-secret';
  const nonce = crypto.randomBytes(6).toString('hex');
  const rawPayload = `${params.admitCardId}:v${params.cardVersion}:${nonce}`;
  const sig = crypto
    .createHmac('sha256', signingKey)
    .update(rawPayload)
    .digest('base64url')
    .slice(0, 16);
  return `qr_${Buffer.from(rawPayload).toString('base64url')}_${sig}`;
}

/**
 * Masks candidate name for public QR verification responses.
 * Example: "Ananya Deshmukh" -> "An*** De***"
 */
export function maskCandidateName(fullName: string): string {
  return fullName
    .trim()
    .split(/\s+/)
    .map((part) => {
      if (part.length <= 2) return `${part[0] ?? '*'}*`;
      return `${part.slice(0, 2)}${'*'.repeat(Math.min(part.length - 2, 4))}`;
    })
    .join(' ');
}

/**
 * Generates a single branded PARIKSHAHUB Admit Card PDF buffer + SHA-256 checksum.
 * Never persists PDF binaries in PostgreSQL — callers upload `buffer` to private MinIO storage.
 */
export async function generateAdmitCardPdf(
  input: AdmitCardPdfInput
): Promise<GeneratedAdmitCardPdf> {
  const verifyUrl = `${input.verificationUrlBase ?? 'https://parikshahub.gov.in/verify'}/${input.qrToken}`;
  const qrDataUrl = await QRCode.toDataURL(verifyUrl, {
    errorCorrectionLevel: 'M',
    margin: 1,
    width: 140,
  });
  const qrPngBase64 = qrDataUrl.replace(/^data:image\/png;base64,/, '');
  const qrBuffer = Buffer.from(qrPngBase64, 'base64');

  const pdfBuffer = await new Promise<Buffer>((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'A4',
      margin: 40,
      info: {
        Title: `PARIKSHAHUB Admit Card - ${input.admitCardNumber} (v${input.cardVersion})`,
        Author: 'PARIKSHAHUB Examination Authority',
        Subject: `Examination Admit Card ${input.examCycleCode}`,
      },
    });

    const chunks: Buffer[] = [];
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    // Header band (Deep Navy #101828)
    doc.rect(40, 40, 515, 72).fill('#101828');
    doc.fillColor('#FFFFFF').font('Helvetica-Bold').fontSize(20).text('PARIKSHAHUB', 58, 54);
    doc
      .fillColor('#BFDBFE')
      .font('Helvetica')
      .fontSize(10)
      .text('GOVERNMENT EXAMINATION MANAGEMENT PLATFORM · OFFICIAL ADMIT CARD', 58, 80);

    // Revision badge
    doc.rect(448, 56, 90, 26).fill('#2563EB');
    doc
      .fillColor('#FFFFFF')
      .font('Helvetica-Bold')
      .fontSize(10)
      .text(`REV v${input.cardVersion}`, 448, 64, { width: 90, align: 'center' });

    // Admit card identifiers bar
    doc.rect(40, 122, 515, 36).fill('#F8FAFC').stroke('#CBD5E1');
    doc
      .fillColor('#344054')
      .font('Helvetica-Bold')
      .fontSize(9)
      .text('ADMIT CARD NO:', 52, 134)
      .font('Helvetica')
      .text(input.admitCardNumber, 135, 134)
      .font('Helvetica-Bold')
      .text('ROLL NUMBER:', 260, 134)
      .font('Helvetica')
      .text(input.rollNumber, 335, 134)
      .font('Helvetica-Bold')
      .text('CYCLE:', 445, 134)
      .font('Helvetica')
      .text(input.examCycleCode, 485, 134);

    // Candidate details box
    doc.fillColor('#101828').font('Helvetica-Bold').fontSize(12).text('Candidate Details', 40, 178);
    doc.moveTo(40, 196).lineTo(410, 196).stroke('#E2E8F0');

    const detailRows: Array<[string, string]> = [
      ['Candidate Name', input.candidateName],
      ['Registration No.', input.registrationNo],
      ['Application No.', input.applicationNo],
      ['Photo Version Used', `Photo v${input.photoVersion}`],
      [
        'Accessibility',
        [
          input.requiresGroundFloor ? 'Ground-Floor Seating' : null,
          input.requiresScribe ? 'Scribe Assistance Approved' : null,
        ]
          .filter(Boolean)
          .join(', ') || 'Standard Seating',
      ],
    ];

    let y = 208;
    for (const [label, value] of detailRows) {
      doc.fillColor('#667085').font('Helvetica-Bold').fontSize(9).text(label, 40, y, { width: 130 });
      doc.fillColor('#101828').font('Helvetica').fontSize(10).text(value, 175, y, { width: 230 });
      y += 22;
    }

    // Photo placeholder frame + QR verification box on the right
    doc.rect(430, 178, 125, 120).stroke('#94A3B8');
    doc
      .fillColor('#64748B')
      .font('Helvetica')
      .fontSize(8)
      .text(`PHOTO v${input.photoVersion}\n(MinIO Verified)`, 430, 224, {
        width: 125,
        align: 'center',
      });

    // Examination schedule & centre section
    doc.fillColor('#101828').font('Helvetica-Bold').fontSize(12).text('Examination Centre & Schedule', 40, 336);
    doc.moveTo(40, 354).lineTo(555, 354).stroke('#E2E8F0');

    const examRows: Array<[string, string]> = [
      ['Exam Date', input.examDate],
      ['Shift & Timing', `${input.shiftLabel} (${input.examTime})`],
      ['Reporting Time', input.reportingTime],
      ['Centre Name', `${input.centreName} (${input.centreCode})`],
      ['Centre Address', input.centreAddress],
      ['Room / Seat', `${input.roomCode} / ${input.seatNumber}`],
    ];

    let ey = 368;
    for (const [label, value] of examRows) {
      doc.fillColor('#667085').font('Helvetica-Bold').fontSize(9).text(label, 40, ey, { width: 130 });
      doc.fillColor('#101828').font('Helvetica').fontSize(10).text(value, 175, ey, { width: 375 });
      ey += label === 'Centre Address' ? 30 : 22;
    }

    // QR Code section
    doc.rect(40, 520, 515, 118).fill('#F8FAFC').stroke('#CBD5E1');
    doc.image(qrBuffer, 52, 530, { width: 98, height: 98 });
    doc
      .fillColor('#101828')
      .font('Helvetica-Bold')
      .fontSize(11)
      .text('Official QR Verification', 168, 538);
    doc
      .fillColor('#475467')
      .font('Helvetica')
      .fontSize(9)
      .text(
        'Exam invigilators may scan this QR code to verify card validity, revision number, and assigned shift in real time. Replaced or revoked cards automatically verify as INVALID.',
        168,
        558,
        { width: 370, lineGap: 3 }
      );
    doc
      .fillColor('#64748B')
      .font('Courier')
      .fontSize(7.5)
      .text(`Token: ${input.qrToken}`, 168, 608, { width: 370 });

    // Instructions
    doc.fillColor('#101828').font('Helvetica-Bold').fontSize(11).text('Important Examination Instructions', 40, 660);
    const instructions = [
      '1. Carry a printed copy of this admit card along with an original government-issued photo ID.',
      '2. Report to the examination centre at least 60 minutes prior to the scheduled shift start.',
      '3. Electronic gadgets, calculators, smart watches, and notes are strictly prohibited inside the hall.',
      '4. Only the latest revision of this admit card is valid; superseded cards are rejected at entry.',
    ];
    let iy = 680;
    for (const line of instructions) {
      doc.fillColor('#344054').font('Helvetica').fontSize(9).text(line, 40, iy, { width: 515 });
      iy += 16;
    }

    // Footer
    doc
      .fillColor('#94A3B8')
      .font('Helvetica')
      .fontSize(8)
      .text('Generated by PARIKSHAHUB allocation-worker · Verify authenticity via /api/admit-cards/verify/:token', 40, 775, {
        width: 515,
        align: 'center',
      });

    doc.end();
  });

  const checksumSha256 = crypto.createHash('sha256').update(pdfBuffer).digest('hex');

  return {
    buffer: pdfBuffer,
    checksumSha256,
    sizeBytes: pdfBuffer.length,
    qrDataUrl,
  };
}
