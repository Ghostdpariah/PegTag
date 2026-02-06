"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export async function verifyPaymentAction(reference: string) {
  const supabase = await createClient();
  const PAYSTACK_SECRET = process.env.PAYSTACK_SECRET_KEY;

  try {
    // 1. Verify transaction with Paystack
    const res = await fetch(
      `https://api.paystack.co/transaction/verify/${reference}`,
      {
        headers: {
          Authorization: `Bearer ${PAYSTACK_SECRET}`,
        },
        cache: "no-store", // Don't cache verification results
      },
    );

    const data = await res.json();

    if (!data.status || data.data.status !== "success") {
      return { success: false, message: "Invalid transaction" };
    }

    // 2. Identify the User
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { success: false, message: "User not found" };

    // 3. Update 'credits' Table
    // First, check if they already have a balance
    const { data: currentCredit, error: fetchError } = await supabase
      .from("credits")
      .select("balance")
      .eq("user_id", user.id)
      .single();

    // Calculate new balance (Default to 0 if no row exists)
    const currentBalance = currentCredit?.balance || 0;
    const newBalance = currentBalance + 50;

    // Upsert (Insert or Update) the new balance
    const { error: updateError } = await supabase.from("credits").upsert(
      {
        user_id: user.id,
        balance: newBalance,
        last_updated: new Date().toISOString(),
      },
      { onConflict: "user_id" },
    );

    if (updateError) {
      console.error("Database Error:", updateError);
      return { success: false, message: "Failed to credit account" };
    }

    // 4. Refresh UI data
    revalidatePath("/dashboard");
    revalidatePath("/create");

    return { success: true };
  } catch (error) {
    console.error("Payment Exception:", error);
    return { success: false, message: "Server connection failed" };
  }
}
