import { describe, it, expect } from "vitest";
import {
  getVerifyPaymentFlags,
  normalizeLockPaymentMethod,
  type VerifyPaymentFlagsInput,
} from "@/lib/verify-payment-flags";

function merchant(overrides: Partial<VerifyPaymentFlagsInput["merchant"]> = {}) {
  return {
    integrity_status: "GOOD",
    paystack_public_key: null,
    bank_name: null,
    bank_account_number: null,
    bank_account_name: null,
    ...overrides,
  };
}

describe("normalizeLockPaymentMethod", () => {
  it("defaults to MANUAL when null/undefined", () => {
    expect(normalizeLockPaymentMethod(null)).toBe("MANUAL");
    expect(normalizeLockPaymentMethod(undefined)).toBe("MANUAL");
  });
  it("normalizes to uppercase", () => {
    expect(normalizeLockPaymentMethod("manual")).toBe("MANUAL");
    expect(normalizeLockPaymentMethod("paystack")).toBe("PAYSTACK");
  });
  it("treats unknown as MANUAL", () => {
    expect(normalizeLockPaymentMethod("")).toBe("MANUAL");
    expect(normalizeLockPaymentMethod("OTHER")).toBe("MANUAL");
  });
});

describe("getVerifyPaymentFlags", () => {
  describe("manual lock", () => {
    it("shows manual upload and bank details when merchant has bank details", () => {
      const flags = getVerifyPaymentFlags({
        lockPaymentMethod: "MANUAL",
        merchant: merchant({
          bank_name: "GTBank",
          bank_account_number: "0123456789",
          bank_account_name: "Acme Ltd",
        }),
      });
      expect(flags.showManualUpload).toBe(true);
      expect(flags.showPaystack).toBe(false);
      expect(flags.expectsPaystackButNotConnected).toBe(false);
      expect(flags.hasBankDetails).toBe(true);
      expect(flags.isRestricted).toBe(false);
    });

    it("does not show bank details when merchant has not set them", () => {
      const flags = getVerifyPaymentFlags({
        lockPaymentMethod: "MANUAL",
        merchant: merchant(),
      });
      expect(flags.showManualUpload).toBe(true);
      expect(flags.hasBankDetails).toBe(false);
      expect(flags.expectsPaystackButNotConnected).toBe(false);
    });

    it("manual tag with RESTRICTED merchant still shows manual flow (existing tag)", () => {
      const flags = getVerifyPaymentFlags({
        lockPaymentMethod: "MANUAL",
        merchant: merchant({
          integrity_status: "RESTRICTED",
          bank_name: "GTBank",
          bank_account_number: "0123456789",
          bank_account_name: "Acme",
        }),
      });
      expect(flags.showManualUpload).toBe(true);
      expect(flags.hasBankDetails).toBe(true);
      expect(flags.expectsPaystackButNotConnected).toBe(false);
    });
  });

  describe("Paystack lock", () => {
    it("shows Paystack when merchant has connected", () => {
      const flags = getVerifyPaymentFlags({
        lockPaymentMethod: "PAYSTACK",
        merchant: merchant({ paystack_public_key: "pk_live_xxx" }),
      });
      expect(flags.showPaystack).toBe(true);
      expect(flags.showManualUpload).toBe(false);
      expect(flags.expectsPaystackButNotConnected).toBe(false);
    });

    it("shows expectsPaystackButNotConnected when merchant has not connected and no bank details", () => {
      const flags = getVerifyPaymentFlags({
        lockPaymentMethod: "PAYSTACK",
        merchant: merchant(),
      });
      expect(flags.showPaystack).toBe(false);
      expect(flags.expectsPaystackButNotConnected).toBe(true);
      expect(flags.showManualUpload).toBe(false);
    });

    it("treats as manual when lock is PAYSTACK but merchant has no Paystack and has bank details (defensive; all tiers)", () => {
      const flags = getVerifyPaymentFlags({
        lockPaymentMethod: "PAYSTACK",
        merchant: merchant({
          bank_name: "GTBank",
          bank_account_number: "0123456789",
          bank_account_name: "Acme Ltd",
        }),
      });
      expect(flags.showManualUpload).toBe(true);
      expect(flags.expectsPaystackButNotConnected).toBe(false);
      expect(flags.hasBankDetails).toBe(true);
      expect(flags.showPaystack).toBe(false);
    });

    it("never shows requires Paystack when merchant has bank details (manual tag from any tier)", () => {
      // MANUAL lock + bank -> no "requires Paystack"
      expect(
        getVerifyPaymentFlags({
          lockPaymentMethod: "MANUAL",
          merchant: merchant({
            bank_name: "GTBank",
            bank_account_number: "0123456789",
            bank_account_name: "Acme",
          }),
        }).expectsPaystackButNotConnected,
      ).toBe(false);
    });

    it("RESTRICTED merchant with Paystack: shows Paystack", () => {
      const flags = getVerifyPaymentFlags({
        lockPaymentMethod: "PAYSTACK",
        merchant: merchant({
          integrity_status: "RESTRICTED",
          paystack_public_key: "pk_live_xxx",
        }),
      });
      expect(flags.showPaystack).toBe(true);
      expect(flags.expectsPaystackButNotConnected).toBe(false);
    });
  });

  describe("RESTRICTED merchant", () => {
    it("with Paystack connected: show Paystack", () => {
      const flags = getVerifyPaymentFlags({
        lockPaymentMethod: "MANUAL",
        merchant: merchant({
          integrity_status: "RESTRICTED",
          paystack_public_key: "pk_live_xxx",
        }),
      });
      expect(flags.isRestricted).toBe(true);
      expect(flags.showPaystack).toBe(true);
      expect(flags.showManualUpload).toBe(true);
    });

    it("with no Paystack: manual tag still shows manual upload", () => {
      const flags = getVerifyPaymentFlags({
        lockPaymentMethod: "MANUAL",
        merchant: merchant({ integrity_status: "RESTRICTED" }),
      });
      expect(flags.showManualUpload).toBe(true);
      expect(flags.showPaystack).toBe(false);
      expect(flags.expectsPaystackButNotConnected).toBe(false);
    });
  });
});
