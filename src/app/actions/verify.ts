// src/app/actions/verify.ts
"use server";

import { supabaseAdmin } from "@/lib/supabase-admin";
import crypto from "crypto";
import { logSecurityEvent } from "@/lib/security-log";
import { getProofUploadLimiter, checkRateLimit, getClientIdentifier } from "@/lib/rate-limit";
import { lockIdSchema, proofUploadSchema } from "@/lib/validations";

export async function uploadManualProofAction(formData: FormData) {
  try {
    const limiter = getProofUploadLimiter();
    const identifier = await getClientIdentifier();
    const limitResult = await checkRateLimit(limiter, identifier);
    if (!limitResult.success) {
      await logSecurityEvent({ eventType: "proof_upload", outcome: "blocked", metadata: { reason: "rate_limit" } });
      return { success: false, message: limitResult.message };
    }

    const file = formData.get("receipt") as File;
    const lockId = String(formData.get("lockId") || "").trim();
    if (!file || !lockId) throw new Error("Missing data");

    const lockIdResult = lockIdSchema.safeParse(lockId);
    if (!lockIdResult.success) {
      await logSecurityEvent({ eventType: "proof_upload", outcome: "blocked", resource: lockId, metadata: { reason: "invalid_format" } });
      return { success: false, message: lockIdResult.error.issues[0]?.message ?? "Invalid lock ID format." };
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const fileSizeResult = proofUploadSchema.pick({ fileSize: true }).safeParse({ fileSize: buffer.length });
    if (!fileSizeResult.success) {
      await logSecurityEvent({ eventType: "proof_upload", outcome: "blocked", resource: lockId, metadata: { reason: "file_size", size: buffer.length } });
      return { success: false, message: fileSizeResult.error.issues[0]?.message ?? "Invalid file size." };
    }

    const { data: lock } = await supabaseAdmin
      .from("price_locks")
      .select("id, status")
      .eq("id", lockId)
      .single();

    if (!lock) {
      await logSecurityEvent({ eventType: "proof_upload", outcome: "failed", resource: lockId, metadata: { reason: "lock_not_found" } });
      return { success: false, message: "Lock not found." };
    }
    if (lock.status !== "ACTIVE") {
      await logSecurityEvent({ eventType: "proof_upload", outcome: "blocked", resource: lockId, metadata: { reason: "lock_not_active", status: lock.status } });
      return {
        success: false,
        message: "This lock is no longer accepting proof uploads.",
      };
    }

    // 1. Anti-Griefing: Generate SHA-256 Hash of the file buffer
    const hash = crypto.createHash("sha256").update(buffer).digest("hex");

    // 2. The Sentinel Check
    const { data: existingHash } = await supabaseAdmin
      .from("proof_hashes")
      .select("file_hash")
      .eq("file_hash", hash)
      .single();

    if (existingHash) {
      await logSecurityEvent({ eventType: "proof_upload", outcome: "blocked", resource: lockId, metadata: { reason: "duplicate_hash" } });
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
