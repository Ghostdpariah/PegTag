import { describe, it, expect } from "vitest";
import {
  getPaymentMethod,
  getCreateTagBlockers,
  type MerchantForCreate,
} from "@/lib/create-tag-rules";

describe("getPaymentMethod", () => {
  it("returns MANUAL for free tier regardless of uiMode", () => {
    expect(getPaymentMethod("free", "manual")).toBe("MANUAL");
    expect(getPaymentMethod("free", "protected")).toBe("MANUAL");
  });

  it("returns PAYSTACK for starter/growth/business when uiMode is protected", () => {
    expect(getPaymentMethod("starter", "protected")).toBe("PAYSTACK");
    expect(getPaymentMethod("growth", "protected")).toBe("PAYSTACK");
    expect(getPaymentMethod("business", "protected")).toBe("PAYSTACK");
  });

  it("returns MANUAL for starter/growth/business when uiMode is manual", () => {
    expect(getPaymentMethod("starter", "manual")).toBe("MANUAL");
    expect(getPaymentMethod("growth", "manual")).toBe("MANUAL");
    expect(getPaymentMethod("business", "manual")).toBe("MANUAL");
  });
});

function merchant(overrides: Partial<MerchantForCreate> = {}): MerchantForCreate {
  return {
    subscription_tier: "starter",
    integrity_status: "GOOD",
    paystack_public_key: null,
    bank_name: "GTBank",
    bank_account_number: "0123456789",
    bank_account_name: "Acme Ltd",
    ...overrides,
  };
}

describe("getCreateTagBlockers", () => {
  it("returns no blocker when merchant is valid and manual with bank details", () => {
    expect(getCreateTagBlockers(merchant(), "manual")).toEqual({ blocked: false });
  });

  it("returns no blocker when starter + protected and Paystack configured", () => {
    expect(
      getCreateTagBlockers(merchant({ paystack_public_key: "pk_xxx" }), "protected"),
    ).toEqual({ blocked: false });
  });

  it("blocks when Paystack selected but Paystack not configured", () => {
    const result = getCreateTagBlockers(merchant({ paystack_public_key: null }), "protected");
    expect(result.blocked).toBe(true);
    expect((result as { message: string }).message).toContain("Configure Paystack");
  });

  it("allows FX protected + manual transfer when bank details present", () => {
    expect(
      getCreateTagBlockers(merchant(), "protected", "MANUAL"),
    ).toEqual({ blocked: false });
  });

  it("blocks MANUAL when merchant has no bank details", () => {
    const result = getCreateTagBlockers(
      merchant({ bank_name: null, bank_account_number: null, bank_account_name: null }),
      "manual",
    );
    expect(result.blocked).toBe(true);
    expect((result as { message: string }).message).toContain("bank details");
  });

  describe("RESTRICTED merchant", () => {
    it("blocks manual tag creation with clear message", () => {
      const result = getCreateTagBlockers(
        merchant({
          integrity_status: "RESTRICTED",
          paystack_public_key: "pk_xxx",
        }),
        "manual",
      );
      expect(result.blocked).toBe(true);
      expect((result as { message: string }).message).toContain(
        "Manual verification is disabled",
      );
    });

    it("blocks when RESTRICTED and no Paystack connected", () => {
      const result = getCreateTagBlockers(
        merchant({
          integrity_status: "RESTRICTED",
          paystack_public_key: null,
        }),
        "protected",
      );
      expect(result.blocked).toBe(true);
      expect((result as { message: string }).message).toContain(
        "Connect Paystack",
      );
    });

    it("allows when RESTRICTED + Paystack connected + protected", () => {
      const result = getCreateTagBlockers(
        merchant({
          integrity_status: "RESTRICTED",
          paystack_public_key: "pk_live_xxx",
        }),
        "protected",
      );
      expect(result).toEqual({ blocked: false });
    });
  });

  it("returns no blocker when merchant is null (caller may handle)", () => {
    expect(getCreateTagBlockers(null, "manual")).toEqual({ blocked: false });
  });
});
