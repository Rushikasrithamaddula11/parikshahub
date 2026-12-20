import { z } from 'zod';
import { paginationQuerySchema } from '@parikshahub/shared';

export const genderSchema = z.enum(['MALE', 'FEMALE', 'OTHER', 'UNDISCLOSED']);
export const categorySchema = z.enum(['GENERAL', 'OBC_NCL', 'SC', 'ST', 'EWS']);
export const applicationStatusSchema = z.enum([
  'DRAFT',
  'SUBMITTED',
  'PAYMENT_PENDING',
  'APPROVED',
  'REJECTED',
  'CANCELLED',
]);

export const createCandidateSchema = z.object({
  email: z.string().trim().email().max(180),
  phone: z
    .string()
    .trim()
    .regex(/^[0-9+()\-\s]{10,16}$/, 'Enter a valid phone number'),
  profile: z.object({
    fullName: z.string().trim().min(2).max(120),
    fatherOrGuardian: z.string().trim().max(120).optional(),
    dateOfBirth: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'dateOfBirth must be YYYY-MM-DD'),
    gender: genderSchema.default('UNDISCLOSED'),
    category: categorySchema.default('GENERAL'),
    nationality: z.string().trim().min(2).max(60).default('Indian'),
    addressLine1: z.string().trim().min(3).max(200),
    addressLine2: z.string().trim().max(200).optional(),
    city: z.string().trim().min(2).max(80),
    state: z.string().trim().min(2).max(80),
    postalCode: z.string().trim().regex(/^[0-9]{6}$/, 'Postal code must be 6 digits'),
  }),
});

export const updateCandidateSchema = z
  .object({
    phone: z
      .string()
      .trim()
      .regex(/^[0-9+()\-\s]{10,16}$/)
      .optional(),
    profile: z
      .object({
        fullName: z.string().trim().min(2).max(120).optional(),
        fatherOrGuardian: z.string().trim().max(120).optional(),
        gender: genderSchema.optional(),
        addressLine1: z.string().trim().min(3).max(200).optional(),
        addressLine2: z.string().trim().max(200).optional(),
        city: z.string().trim().min(2).max(80).optional(),
        state: z.string().trim().min(2).max(80).optional(),
        postalCode: z
          .string()
          .trim()
          .regex(/^[0-9]{6}$/)
          .optional(),
      })
      .optional(),
  })
  .refine((data) => Boolean(data.phone || data.profile), {
    message: 'At least one field must be provided for update',
  });

const districtPreferenceSchema = z.object({
  preferenceOrder: z.number().int().min(1).max(3),
  districtCode: z.string().trim().min(2).max(32).toUpperCase(),
  districtName: z.string().trim().min(2).max(100),
});

export const createApplicationSchema = z.object({
  candidateId: z.string().uuid(),
  examCycleCode: z.string().trim().min(3).max(40).toUpperCase(),
  preferences: z
    .array(districtPreferenceSchema)
    .length(3, 'Exactly 3 district preferences are required')
    .superRefine((prefs, ctx) => {
      const orders = new Set(prefs.map((p) => p.preferenceOrder));
      const districts = new Set(prefs.map((p) => p.districtCode));
      if (orders.size !== 3 || !orders.has(1) || !orders.has(2) || !orders.has(3)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'preferenceOrder values must be exactly 1, 2, and 3',
        });
      }
      if (districts.size !== 3) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'All three district preferences must be distinct',
        });
      }
    }),
  accessibility: z
    .object({
      isPwbd: z.boolean().default(false),
      requiresGroundFloor: z.boolean().default(false),
      requiresScribe: z.boolean().default(false),
      requiresExtraTime: z.boolean().default(false),
      accommodationNotes: z.string().trim().max(500).optional(),
    })
    .optional(),
  feeWaiver: z
    .object({
      reason: z.string().trim().min(3).max(200),
      waiverCode: z.string().trim().min(3).max(50).toUpperCase(),
    })
    .optional(),
});

export const listApplicationsQuerySchema = paginationQuerySchema.extend({
  examCycleCode: z.string().trim().max(40).optional(),
  status: applicationStatusSchema.optional(),
  candidateId: z.string().uuid().optional(),
});

export const initiatePaymentSchema = z.object({
  applicationId: z.string().uuid(),
  idempotencyKey: z.string().trim().min(8).max(128),
  gatewayProvider: z.string().trim().min(2).max(40).default('MOCK_GATEWAY'),
});

export const paymentWebhookSchema = z.object({
  gatewayProvider: z.string().trim().min(2).max(40).default('MOCK_GATEWAY'),
  gatewayEventId: z.string().trim().min(4).max(128),
  gatewayOrderId: z.string().trim().min(4).max(128),
  gatewayPaymentId: z.string().trim().min(4).max(128).optional(),
  eventType: z.enum(['payment.succeeded', 'payment.failed']),
  amountInMinorUnits: z.number().int().nonnegative(),
  currency: z.literal('INR').default('INR'),
  failureReason: z.string().trim().max(300).optional(),
  signature: z.string().trim().min(1).optional(),
});

export const presignUploadSchema = z.object({
  candidateId: z.string().uuid(),
  bucket: z.enum(['candidate-photos', 'candidate-documents']),
  documentType: z.enum([
    'PHOTO',
    'SIGNATURE',
    'ID_PROOF',
    'CATEGORY_CERT',
    'DISABILITY_CERT',
    'FEE_WAIVER_CERT',
  ]),
  mimeType: z.string().trim().min(3).max(100),
  sizeBytes: z.number().int().positive(),
});

export const uuidParamSchema = z.object({
  id: z.string().uuid(),
});
