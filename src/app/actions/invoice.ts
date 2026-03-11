"use server";

import { supabaseAdmin } from "@/lib/supabase-admin";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

/** B2B: Get invoice data for a PAID (or any) lock. Merchant must own the lock. */
export async function getInvoiceForLockAction(lockId: string) {
  try {
    const cookieStore = await cookies();
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      { cookies: { getAll: () => cookieStore.getAll() } },
    );
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return { success: false, message: "Unauthorized", data: null };

    const { data: lock, error: lockError } = await supabaseAdmin
      .from("price_locks")
      .select("*")
      .eq("id", lockId)
      .eq("merchant_id", user.id)
      .single();

    if (lockError || !lock) return { success: false, message: "Lock not found", data: null };

    const { data: tag } = await supabaseAdmin
      .from("tags")
      .select("product_name, peg_currency")
      .eq("id", lock.tag_id)
      .single();

    const { data: merchant } = await supabaseAdmin
      .from("merchants")
      .select("business_name, subscription_tier")
      .eq("id", user.id)
      .single();

    if (merchant?.subscription_tier !== "growth") {
      return { success: false, message: "B2B invoices are available on Growth plan.", data: null };
    }

    const { data: merchantB2B } = await supabaseAdmin
      .from("merchants")
      .select("vat_number, business_address")
      .eq("id", user.id)
      .single()
      .then((r) => (r.error ? { data: null } : r));

    const qty = (lock.quantity ?? 1) as number;
    const unitPrice = qty > 0 ? (lock.final_price as number) / qty : lock.final_price as number;
    const subtotal = qty * unitPrice;
    const vatRate = (lock.includes_vat as boolean) ? 0.075 : 0;
    const vat = subtotal * vatRate;
    const total = subtotal + vat;

    return {
      success: true,
      data: {
        lockId: lock.id,
        invoiceNumber: `INV-${lock.id.slice(-8).toUpperCase()}`,
        date: (lock.created_at ? String(lock.created_at).slice(0, 10) : new Date().toISOString().slice(0, 10)),
        merchant: {
          name: (merchant?.business_name as string) || "Merchant",
          vatNumber: (merchantB2B?.vat_number as string) || null,
          address: (merchantB2B?.business_address as string) || null,
        },
        buyer: { name: "Buyer", address: null },
        lines: [
          {
            description: (tag?.product_name as string) || "Product",
            qty,
            unitPrice: Math.round(unitPrice),
            amount: Math.round(qty * unitPrice),
          },
        ],
        subtotal: Math.round(subtotal),
        vat: Math.round(vat),
        total: Math.round(total),
        currency: "NGN",
      },
    };
  } catch (e) {
    console.error("getInvoiceForLock", e);
    return { success: false, message: "Failed to load invoice", data: null };
  }
}
