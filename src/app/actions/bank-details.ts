"use server";

import { supabaseAdmin } from "@/lib/supabase-admin";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";

/**
 * Update bank account details for manual payments.
 * Free, Starter, Growth, and Business can set bank details. Shown on verify page when lock uses manual payment.
 */
export async function updateBankDetailsAction(formData: FormData) {
  const cookieStore = await cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { cookies: { getAll: () => cookieStore.getAll() } },
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { success: false, message: "Unauthorized" };

  const { data: merchant } = await supabaseAdmin
    .from("merchants")
    .select("subscription_tier")
    .eq("id", user.id)
    .single();

  // Free, Starter, Growth, and Business can set bank details (for manual payment display)
  const allowedTiers = ["free", "starter", "growth", "business"];
  if (!merchant || !allowedTiers.includes(merchant.subscription_tier)) {
    return {
      success: false,
      message: "Bank details are for Free, Starter, Growth, and Business plans.",
    };
  }

  const bankName = (formData.get("bankName") as string)?.trim() || null;
  const bankAccountNumber = (formData.get("bankAccountNumber") as string)?.trim() || null;
  const bankAccountName = (formData.get("bankAccountName") as string)?.trim() || null;

  // Allow clearing all (null) or require all three when setting
  const hasAny = bankName || bankAccountNumber || bankAccountName;
  const hasAll = bankName && bankAccountNumber && bankAccountName;

  if (hasAny && !hasAll) {
    return {
      success: false,
      message: "Please fill in Bank Name, Account Number, and Account Name together, or clear all.",
    };
  }

  if (bankAccountNumber && !/^\d{10}$/.test(bankAccountNumber)) {
    return {
      success: false,
      message: "Nigerian bank account numbers must be 10 digits.",
    };
  }

  try {
    const { error } = await supabaseAdmin
      .from("merchants")
      .update({
        bank_name: bankName,
        bank_account_number: bankAccountNumber,
        bank_account_name: bankAccountName,
      })
      .eq("id", user.id);

    if (error) {
      console.error("Bank Details DB Error:", error);
      return { success: false, message: error.message ?? "Update failed" };
    }

    revalidatePath("/dashboard");
    revalidatePath("/verify/[id]", "page");
    return { success: true };
  } catch (err: unknown) {
    console.error("Bank Details Error:", err);
    return {
      success: false,
      message: err instanceof Error ? err.message : "Update failed",
    };
  }
}
