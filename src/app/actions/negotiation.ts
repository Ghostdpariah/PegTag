"use server";

import { supabaseAdmin } from "@/lib/supabase-admin";
import { formatNaira } from "@/lib/pegtag";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { sendNegotiationAcceptedEmail, sendNegotiationRejectedEmail, sendMerchantPriceRequestEmail } from "@/lib/mail";

const LOCK_ID_PATTERN = /^LOCK-[A-Z0-9]{6,12}$/;
const MAX_NOTE_LEN = 500;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_PROPOSED_PRICE_MULTIPLIER = 3; // Proposed price cannot exceed current price × 3
const RATE_LIMIT_COUNT = 5;
const RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000; // 1 hour

/** Public: buyer checks if merchant has responded to their negotiation. */
export async function getNegotiationStatusAction(lockId: string): Promise<
  | { status: "PENDING"; currentPrice: number }
  | { status: "ACCEPTED"; currentPrice: number }
  | { status: "REJECTED"; currentPrice: number }
  | { status: null }
> {
  try {
    const id = String(lockId || "").trim();
    if (!LOCK_ID_PATTERN.test(id)) return { status: null };

    const { data: neg } = await supabaseAdmin
      .from("price_negotiations")
      .select("status")
      .eq("lock_id", id)
      .single();

    const { data: lock } = await supabaseAdmin
      .from("price_locks")
      .select("final_price")
      .eq("id", id)
      .single();

    if (!neg || !lock) return { status: null };
    const currentPrice = Number(lock.final_price ?? 0);
    return { status: neg.status as "PENDING" | "ACCEPTED" | "REJECTED", currentPrice };
  } catch {
    return { status: null };
  }
}

/** Buyer submits a price request. Only when lock is negotiable and validity not started. Requires email so we can notify when merchant responds. */
export async function submitPriceRequestAction(data: {
  lockId: string;
  proposedPrice: number;
  buyerEmail: string;
  note?: string;
}): Promise<{ success: true } | { success: false; message: string }> {
  try {
    const lockId = String(data.lockId || "").trim();
    if (!LOCK_ID_PATTERN.test(lockId)) {
      return { success: false, message: "Invalid lock ID." };
    }
    const buyerEmail = String(data.buyerEmail || "").trim().toLowerCase();
    if (!buyerEmail) {
      return { success: false, message: "Email is required so we can notify you when the merchant responds." };
    }
    if (!EMAIL_REGEX.test(buyerEmail)) {
      return { success: false, message: "Please enter a valid email address." };
    }
    const proposedPrice = Number(data.proposedPrice);
    if (!Number.isFinite(proposedPrice) || proposedPrice <= 0) {
      return { success: false, message: "Proposed price must be greater than 0." };
    }
    const note = data.note?.trim();
    if (note != null && note.length > MAX_NOTE_LEN) {
      return { success: false, message: `Note must be at most ${MAX_NOTE_LEN} characters.` };
    }

    const { data: lock, error: lockError } = await supabaseAdmin
      .from("price_locks")
      .select("id, merchant_id, price_negotiable, valid_until, status, final_price")
      .eq("id", lockId)
      .single();

    if (lockError || !lock) {
      return { success: false, message: "Price tag not found." };
    }

    if (!lock.price_negotiable) {
      return { success: false, message: "This price is not negotiable." };
    }

    const currentPrice = Number(lock.final_price ?? 0);
    if (proposedPrice > currentPrice * MAX_PROPOSED_PRICE_MULTIPLIER) {
      return {
        success: false,
        message: `Proposed price cannot exceed ${formatNaira(currentPrice * MAX_PROPOSED_PRICE_MULTIPLIER)} (${MAX_PROPOSED_PRICE_MULTIPLIER}× current price).`,
      };
    }

    // Rate limit: max RATE_LIMIT_COUNT submissions per lock per hour
    try {
      const windowStart = new Date(Date.now() - RATE_LIMIT_WINDOW_MS).toISOString();
      const { count } = await supabaseAdmin
        .from("negotiation_submissions")
        .select("*", { count: "exact", head: true })
        .eq("lock_id", lockId)
        .gte("created_at", windowStart);
      if ((count ?? 0) >= RATE_LIMIT_COUNT) {
        return {
          success: false,
          message: `Too many requests. Try again in an hour.`,
        };
      }
    } catch {
      // Table may not exist yet
    }

    const validUntil = new Date(lock.valid_until);
    const ONE_YEAR_MS = 365 * 24 * 60 * 60 * 1000;
    const validityNotStarted = validUntil.getTime() - Date.now() > ONE_YEAR_MS;
    if (!validityNotStarted) {
      return { success: false, message: "Cannot negotiate after payment window has started." };
    }

    if (lock.status !== "ACTIVE") {
      return { success: false, message: "This tag is no longer active." };
    }

    // Don't overwrite an existing PENDING negotiation — another buyer might have submitted.
    const { data: existing } = await supabaseAdmin
      .from("price_negotiations")
      .select("status")
      .eq("lock_id", lockId)
      .single();

    if (existing?.status === "PENDING") {
      return {
        success: false,
        message: "A price negotiation is already in progress for this tag. You can lock at the current price or check back later.",
      };
    }

    // Clear any resolved (ACCEPTED/REJECTED) request so a new one can be submitted.
    await supabaseAdmin.from("price_negotiations").delete().eq("lock_id", lockId);

    const { error: insertError } = await supabaseAdmin.from("price_negotiations").insert({
      lock_id: lockId,
      merchant_id: lock.merchant_id,
      proposed_price: proposedPrice,
      buyer_email: buyerEmail,
      note: note || null,
      status: "PENDING",
    });

    // Record submission for rate limiting
    try {
      await supabaseAdmin.from("negotiation_submissions").insert({ lock_id: lockId });
    } catch {
      // Table may not exist
    }

    if (insertError) {
      if (insertError.code === "23505") {
        return { success: false, message: "A price request is already pending for this tag." };
      }
      throw insertError;
    }

    // Notify merchant: in-app notification + email
    let productNameForNotify: string | null = null;
    try {
      const { data: tag } = await supabaseAdmin
        .from("price_locks")
        .select("tags(product_name)")
        .eq("id", lockId)
        .single();
      const tagsData = tag?.tags as { product_name?: string } | { product_name?: string }[] | null;
      productNameForNotify =
        (Array.isArray(tagsData) ? tagsData[0]?.product_name : tagsData?.product_name) ?? null;
      await supabaseAdmin.from("merchant_notifications").insert({
        merchant_id: lock.merchant_id,
        type: "PRICE_REQUEST",
        lock_id: lockId,
        product_name: productNameForNotify,
        final_price: proposedPrice,
      });
    } catch {
      // merchant_notifications may not exist or have different schema
    }
    supabaseAdmin.auth.admin.getUserById(lock.merchant_id).then(({ data: authUser }) => {
      const email = authUser?.user?.email;
      if (email) {
        sendMerchantPriceRequestEmail(email, {
          productName: productNameForNotify ?? "Product",
          proposedPrice,
          lockId,
        }).catch((e) => console.warn("Merchant price request email failed:", e));
      }
    });

    revalidatePath(`/verify/${lockId}`);
    revalidatePath("/dashboard");
    return { success: true };
  } catch (err) {
    console.error("Submit price request failed:", err);
    return { success: false, message: "Something went wrong. Please try again." };
  }
}

/** Merchant accepts a price request → updates lock price. */
export async function acceptPriceRequestAction(negotiationId: string): Promise<
  { success: true } | { success: false; message: string }
> {
  try {
    const cookieStore = await cookies();
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      { cookies: { getAll: () => cookieStore.getAll() } },
    );
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return { success: false, message: "Session expired. Please sign in again." };

    const { data: neg, error: negError } = await supabaseAdmin
      .from("price_negotiations")
      .select("id, lock_id, merchant_id, proposed_price, buyer_email, status")
      .eq("id", negotiationId)
      .single();

    if (negError || !neg || neg.merchant_id !== user.id) {
      return { success: false, message: "Request not found or access denied." };
    }
    if (neg.status !== "PENDING") {
      return { success: false, message: "This request was already responded to." };
    }

    const { data: lock } = await supabaseAdmin
      .from("price_locks")
      .select("valid_until, status")
      .eq("id", neg.lock_id)
      .single();

    if (!lock || lock.status !== "ACTIVE") {
      return { success: false, message: "This tag is no longer active." };
    }

    const ONE_YEAR_MS = 365 * 24 * 60 * 60 * 1000;
    const validityNotStarted = new Date(lock.valid_until).getTime() - Date.now() > ONE_YEAR_MS;
    if (!validityNotStarted) {
      return { success: false, message: "Cannot update price after buyer has started the payment window." };
    }

    await supabaseAdmin.from("price_locks").update({ final_price: neg.proposed_price }).eq("id", neg.lock_id);
    await supabaseAdmin
      .from("price_negotiations")
      .update({ status: "ACCEPTED", responded_at: new Date().toISOString() })
      .eq("id", negotiationId);

    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "https://pegtag.io";
    const verifyUrl = `${baseUrl}/verify/${neg.lock_id}`;
    const { data: lockRow } = await supabaseAdmin
      .from("price_locks")
      .select("tags(product_name)")
      .eq("id", neg.lock_id)
      .single();
    const tagsData = lockRow?.tags as { product_name?: string } | { product_name?: string }[] | null;
    const productName =
      (Array.isArray(tagsData) ? tagsData[0]?.product_name : tagsData?.product_name) ?? "Product";
    if (neg.buyer_email) {
      sendNegotiationAcceptedEmail(neg.buyer_email, {
        productName: String(productName),
        newPrice: Number(neg.proposed_price),
        verifyUrl,
      }).catch((e) => console.error("Negotiation accepted email failed:", e));
    }

    revalidatePath("/dashboard");
    revalidatePath(`/verify/${neg.lock_id}`);
    return { success: true };
  } catch (err) {
    console.error("Accept price request failed:", err);
    return { success: false, message: "Something went wrong. Please try again." };
  }
}

/** Merchant rejects a price request. */
export async function rejectPriceRequestAction(negotiationId: string): Promise<
  { success: true } | { success: false; message: string }
> {
  try {
    const cookieStore = await cookies();
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      { cookies: { getAll: () => cookieStore.getAll() } },
    );
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return { success: false, message: "Session expired. Please sign in again." };

    const { data: neg, error: negError } = await supabaseAdmin
      .from("price_negotiations")
      .select("id, lock_id, merchant_id, buyer_email, status")
      .eq("id", negotiationId)
      .single();

    if (negError || !neg || neg.merchant_id !== user.id) {
      return { success: false, message: "Request not found or access denied." };
    }
    if (neg.status !== "PENDING") {
      return { success: false, message: "This request was already responded to." };
    }

    await supabaseAdmin
      .from("price_negotiations")
      .update({ status: "REJECTED", responded_at: new Date().toISOString() })
      .eq("id", negotiationId);

    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "https://pegtag.io";
    const verifyUrl = `${baseUrl}/verify/${neg.lock_id}`;
    const { data: lockRowRej } = await supabaseAdmin
      .from("price_locks")
      .select("tags(product_name)")
      .eq("id", neg.lock_id)
      .single();
    const tagsDataRej = lockRowRej?.tags as { product_name?: string } | { product_name?: string }[] | null;
    const productNameRej =
      (Array.isArray(tagsDataRej) ? tagsDataRej[0]?.product_name : tagsDataRej?.product_name) ?? "Product";
    if (neg.buyer_email) {
      sendNegotiationRejectedEmail(neg.buyer_email, {
        productName: String(productNameRej),
        verifyUrl,
      }).catch((e) => console.error("Negotiation rejected email failed:", e));
    }

    revalidatePath("/dashboard");
    return { success: true };
  } catch (err) {
    console.error("Reject price request failed:", err);
    return { success: false, message: "Something went wrong. Please try again." };
  }
}
