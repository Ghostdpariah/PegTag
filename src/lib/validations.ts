// src/lib/validations.ts
// Centralized Zod schemas for server-side input validation

import { z } from "zod";

const LOCK_ID_PATTERN = /^LOCK-[A-Z0-9]{6,12}$/;
const TAG_ID_PATTERN = /^TAG-[A-Z0-9]{6,12}$/;

export const lockIdSchema = z
  .string()
  .min(1, "Lock ID is required")
  .max(24)
  .regex(LOCK_ID_PATTERN, "Invalid lock ID format");

export const tagIdSchema = z
  .string()
  .min(1, "Tag ID is required")
  .max(24)
  .regex(TAG_ID_PATTERN, "Invalid tag ID format");

const VALID_CURRENCIES = ["USD", "GBP", "EUR", "CNY", "NGN"] as const;
const MAX_PRODUCT_NAME_LEN = 80;
const MAX_COST_INPUT = 50_000_000;

export const createTagSchema = z.object({
  productName: z
    .string()
    .trim()
    .min(1, "Product name is required")
    .max(MAX_PRODUCT_NAME_LEN)
    .refine((s) => !/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/.test(s), {
      message: "Product name contains invalid characters",
    }),
  costInput: z
    .number()
    .finite()
    .positive("Cost must be greater than 0")
    .max(MAX_COST_INPUT, `Cost must be at most ${MAX_COST_INPUT.toLocaleString()}`),
  margin: z
    .number()
    .finite()
    .min(0, "Margin cannot be negative"),
  marginMode: z.enum(["on_cost", "on_price"]).optional().default("on_cost"),
  validityMinutes: z
    .number()
    .int("Validity must be a whole number")
    .min(10, "Validity must be at least 10 minutes")
    .max(10080, "Validity must be at most 7 days"),
  uiMode: z.enum(["protected", "manual"]), // FX: protected = rate fixed for payment window, manual = rate at creation only
  paymentMethod: z.enum(["PAYSTACK", "MANUAL"]).optional(), // When provided (e.g. from modal), overrides derivation from uiMode
  currentRate: z.number().finite().nonnegative("Invalid exchange rate"),
  pegCurrency: z.enum(VALID_CURRENCIES),
  riskScore: z.number().finite().min(0).max(100),
  includeVat: z.boolean().optional(),
  useBrandedTag: z.boolean().optional(), // Starter+: true = branded, false = PegTag. Free tier always PegTag.
  priceNegotiable: z.boolean().optional().default(false), // If true, buyer can request different price before locking.
  // B2B: optional quantity tiers for bulk/wholesale. If set, initial lock uses first tier (qty 1).
  quantityTiers: z
    .array(
      z.object({
        min_qty: z.number().int().min(1),
        max_qty: z.number().int().min(1).nullable(),
        unit_price_peg: z.number().finite().positive(),
      })
    )
    .min(1)
    .optional(),
}).superRefine((data, ctx) => {
  if (data.marginMode === "on_price" && data.margin >= 100) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Margin on price must be less than 100%", path: ["margin"] });
  }
  if (data.marginMode === "on_cost" && data.margin > 100) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Margin on cost cannot exceed 100%", path: ["margin"] });
  }
});

export const proofUploadSchema = z.object({
  lockId: lockIdSchema,
  fileSize: z
    .number()
    .int()
    .min(100, "File is too small")
    .max(5 * 1024 * 1024, "File must be under 5MB"),
});

export const deleteLockSchema = z.object({ lockId: lockIdSchema });

export const approveRejectSchema = z.object({
  lockId: lockIdSchema,
  merchantId: z.string().uuid("Invalid merchant ID"),
});

/** Reason for rejecting proof. INVALID_PROOF = buyer uploaded fake/invalid proof; no penalty. NO_PROOF = buyer claimed paid but never uploaded receipt; no penalty. OTHER = counts as dispute. */
export const rejectProofReasonSchema = z.enum(["INVALID_PROOF", "NO_PROOF", "OTHER"]);
export type RejectProofReason = z.infer<typeof rejectProofReasonSchema>;

export type CreateTagInput = z.infer<typeof createTagSchema>;
export type ProofUploadInput = z.infer<typeof proofUploadSchema>;
