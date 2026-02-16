// src/app/actions/upgrade.ts
"use server";

import { supabaseAdmin } from "@/lib/supabase-admin";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { PRICING_TIERS, type SubscriptionTier } from "@/lib/tiers";
import { isSubscriptionReference } from "@/lib/payment-architecture";

/**
 * 💳 UPGRADE SUBSCRIPTION ACTION
 * Verifies Paystack transaction and upgrades the user's Tier.
 * Reference must be subscription format (SUB-*) — never lock ID (LOCK-*).
 */
export async function verifySubscriptionUpgradeAction(
  reference: string,
  targetTier: SubscriptionTier,
) {
  const cookieStore = await cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { cookies: { getAll: () => cookieStore.getAll() } },
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { success: false, message: "User not logged in" };

  // 1. Validate Tier Config
  const tierConfig = PRICING_TIERS[targetTier];
  if (!tierConfig || tierConfig.price <= 0) {
    return { success: false, message: "Invalid tier selection" };
  }

  if (!isSubscriptionReference(reference)) {
    return { success: false, message: "Invalid subscription reference" };
  }

  try {
    // 2. Verify with Paystack Server
    const verifyRes = await fetch(
      `https://api.paystack.co/transaction/verify/${reference}`,
      {
        headers: { Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}` },
        cache: "no-store",
      },
    );

    const verifyData = await verifyRes.json();

    if (!verifyData.status || verifyData.data.status !== "success") {
      return { success: false, message: "Payment verification failed" };
    }

    // 3. Verify Amount Paid Matches Tier Price
    // Paystack returns amount in Kobo (Naira * 100)
    const paidAmount = verifyData.data.amount / 100;
    if (paidAmount < tierConfig.price) {
      return {
        success: false,
        message: `Insufficient payment. Expected ₦${tierConfig.price}, received ₦${paidAmount}`,
      };
    }

    // 4. Update Merchant Subscription in Ledger
    const { error } = await supabaseAdmin
      .from("merchants")
      .update({
        subscription_tier: targetTier,
        billing_cycle_reset: new Date(
          Date.now() + 30 * 24 * 60 * 60 * 1000,
        ).toISOString(), // +30 Days
        monthly_locks_used: 0, // Reset usage for new tier
        overage_bill: 0,
      })
      .eq("id", user.id);

    if (error) {
      console.error("Upgrade Ledger Error:", error);
      return {
        success: false,
        message:
          "Payment successful, but ledger update failed. Contact Support.",
      };
    }

    revalidatePath("/dashboard");
    revalidatePath("/create");
    return { success: true };
  } catch (error) {
    console.error("Upgrade Exception:", error);
    return { success: false, message: "System error during verification" };
  }
}
