// src/app/actions/verify.ts
"use server";

import { supabaseAdmin } from "@/lib/supabase-admin";
import crypto from "crypto";

export async function uploadManualProofAction(formData: FormData) {
  try {
    const file = formData.get("receipt") as File;
    const lockId = formData.get("lockId") as string;
    if (!file || !lockId) throw new Error("Missing data");

    // 1. Anti-Griefing: Generate SHA-256 Hash of the file buffer
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const hash = crypto.createHash("sha256").update(buffer).digest("hex");

    // 2. The Sentinel Check
    const { data: existingHash } = await supabaseAdmin
      .from("proof_hashes")
      .select("file_hash")
      .eq("file_hash", hash)
      .single();

    if (existingHash) {
      return {
        success: false,
        message:
          "Duplicate Proof Detected. This file has already been used in our ledger.",
      };
    }

    // 3. Upload to Storage (Make sure 'proofs' bucket exists in Supabase Dashboard!)
    const filePath = `receipts/${lockId}-${Date.now()}`;
    const { data: uploadData, error: uploadError } = await supabaseAdmin.storage
      .from("proofs")
      .upload(filePath, buffer, { contentType: file.type });

    if (uploadError) throw new Error("Storage failure");

    // 4. Update Ledger State
    await supabaseAdmin
      .from("price_locks")
      .update({
        status: "PENDING_VERIFICATION",
        proof_url: uploadData.path,
        payment_method: "MANUAL",
      })
      .eq("id", lockId);

    // 5. Write Immutable History (Telemetry + Hash)
    await Promise.all([
      supabaseAdmin
        .from("proof_hashes")
        .insert({ file_hash: hash, lock_id: lockId }),
      supabaseAdmin.from("lock_events").insert({
        lock_id: lockId,
        event_type: "PROOF_UPLOADED",
      }),
    ]);

    return { success: true };
  } catch (error) {
    console.error("Proof Sentinel Error:", error);
    return { success: false, message: "System error during verification." };
  }
}
