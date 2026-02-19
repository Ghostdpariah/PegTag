import { describe, it, expect } from "vitest";
import { mapDatabaseToPegTag } from "@/lib/pegtag";

function lockRow(overrides: Record<string, unknown> = {}) {
  return {
    id: "LOCK-ABC123",
    tag_id: "TAG-XYZ789",
    final_price: 50000,
    valid_until: "2025-12-31T23:59:59Z",
    validity_minutes: 15,
    created_at: "2025-01-01T00:00:00Z",
    risk_score_snapshot: 10,
    fx_rate_snapshot: 1650,
    trust_score_snapshot: 85,
    includes_vat: false,
    use_branded_tag: true,
    price_negotiable: true,
    view_count: 0,
    status: "ACTIVE",
    payment_method: "MANUAL",
    ...overrides,
  };
}

function tagRow(overrides: Record<string, unknown> = {}) {
  return {
    product_name: "Test Product",
    input_cost: 40000,
    margin: 25,
    peg_currency: "USD",
    ...overrides,
  };
}

describe("mapDatabaseToPegTag", () => {
  it("maps lock + tag object to PegTagData with MANUAL protectionMode", () => {
    const lock = lockRow({ payment_method: "MANUAL" });
    const tag = tagRow();
    const result = mapDatabaseToPegTag(lock, tag);
    expect(result.id).toBe(lock.id);
    expect(result.tagId).toBe(lock.tag_id);
    expect(result.productName).toBe(tag.product_name);
    expect(result.finalPrice).toBe(50000);
    expect(result.protectionMode).toBe("manual");
    expect(result.validUntil).toBe(lock.valid_until);
    expect(result.validityMinutes).toBe(15);
    expect(result.includesVat).toBe(false);
    expect(result.useBrandedTag).toBe(true);
    expect(result.priceNegotiable).toBe(true);
    expect(result.viewCount).toBe(0);
    expect(result.status).toBe("ACTIVE");
  });

  it("maps PAYSTACK payment_method to protected protectionMode", () => {
    const lock = lockRow({ payment_method: "PAYSTACK" });
    const tag = tagRow();
    const result = mapDatabaseToPegTag(lock, tag);
    expect(result.protectionMode).toBe("protected");
  });

  it("defaults to manual when payment_method is missing or invalid", () => {
    const lock = lockRow({ payment_method: null });
    const tag = tagRow();
    expect(mapDatabaseToPegTag(lock, tag).protectionMode).toBe("manual");
    expect(
      mapDatabaseToPegTag(lockRow({ payment_method: undefined }), tag).protectionMode,
    ).toBe("manual");
  });

  it("accepts tagRow as array and uses first element", () => {
    const lock = lockRow();
    const tag = tagRow({ product_name: "From Array" });
    const result = mapDatabaseToPegTag(lock, [tag]);
    expect(result.productName).toBe("From Array");
    expect(result.protectionMode).toBe("manual");
  });

  it("throws when tagRow is null or undefined", () => {
    const lock = lockRow();
    expect(() => mapDatabaseToPegTag(lock, null)).toThrow("tag row is required");
    expect(() => mapDatabaseToPegTag(lock, undefined)).toThrow("tag row is required");
  });

  it("maps numeric and optional fields correctly", () => {
    const lock = lockRow({
      trust_score_snapshot: null,
      view_count: 5,
      validity_minutes: null,
    });
    const tag = tagRow();
    const result = mapDatabaseToPegTag(lock, tag);
    expect(result.trustScoreSnapshot).toBeUndefined();
    expect(result.viewCount).toBe(5);
    expect(result.validityMinutes).toBeNull();
  });
});
