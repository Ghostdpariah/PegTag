// src/app/dashboard/disputes/client.tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { formatNaira, formatTagDate } from "@/lib/pegtag";
import {
  ShieldCheck,
  AlertTriangle,
  FileText,
  CheckCircle2,
  XOctagon,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import {
  rejectManualProofAction,
  approveManualProofAction,
} from "@/app/actions/integrity";
import { TRUST_BONUS_APPROVE, TRUST_PENALTY_REJECT } from "@/lib/trust-score";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

const TRUST_POLICY_COPY =
  "If the buyer uploads fake proof or never uploads proof, you are not penalized. Disputes only count when you reject a fair claim.";

export default function DisputesClient({
  locks,
  merchantId,
  disputesAwayFromRestricted = 0,
}: {
  locks: any[];
  merchantId: string;
  disputesAwayFromRestricted?: number;
}) {
  const router = useRouter();
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [rejectDialogLockId, setRejectDialogLockId] = useState<string | null>(null);

  const handleAction = async (
    lockId: string,
    action: "APPROVE" | "REJECT",
    rejectionReason?: "INVALID_PROOF" | "NO_PROOF" | "OTHER",
  ) => {
    if (action === "REJECT") setRejectDialogLockId(null);

    setProcessingId(lockId);
    try {
      const result =
        action === "APPROVE"
          ? await approveManualProofAction(lockId, merchantId)
          : await rejectManualProofAction(lockId, merchantId, rejectionReason ?? "OTHER");

      if (result.success) {
        router.refresh();
        const overridden = "overriddenToOther" in result && result.overriddenToOther;
        toast.success(
          action === "APPROVE"
            ? `Payment Verified (+${TRUST_BONUS_APPROVE} Trust)`
            : overridden
              ? `Proof Rejected (-${TRUST_PENALTY_REJECT} Trust). Credit Refunded. Counts as dispute — high invalid-proof rate.`
              : rejectionReason === "INVALID_PROOF"
                ? "Proof Rejected (invalid/fraudulent). Credit Refunded. No penalty."
                : rejectionReason === "NO_PROOF"
                  ? "Proof Rejected (buyer never uploaded). Credit Refunded. No penalty."
                  : `Proof Rejected (-${TRUST_PENALTY_REJECT} Trust). Credit Refunded.`,
        );
      } else {
        toast.error(result.message);
      }
    } catch (err) {
      toast.error("System error processing dispute.");
    } finally {
      setProcessingId(null);
    }
  };

  const pendingLocks = locks.filter((l) => l.status === "PENDING_VERIFICATION");

  return (
    <div className="container mx-auto px-4 md:px-6 py-8 space-y-8 pb-20 animate-in fade-in duration-300">
      <div>
        <h1 className="text-xl font-black text-slate-900 uppercase tracking-tight">
          Dispute Center
        </h1>
        <p className="text-sm text-slate-500 font-medium mt-1 max-w-xl">
          Manual transfers count as successful only when you approve. PegTag does not validate bank transfers — you confirm payment after verifying funds landed in your account. Approve only when you have received the payment.
        </p>
        {disputesAwayFromRestricted > 0 && disputesAwayFromRestricted <= 2 && (
          <div className="mt-3 flex items-center gap-2 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
            <p className="text-sm font-bold text-amber-800">
              You are {disputesAwayFromRestricted} dispute{disputesAwayFromRestricted === 1 ? "" : "s"} away from RESTRICTED status. A single rejection will reduce your Trust Score by {TRUST_PENALTY_REJECT}.
            </p>
          </div>
        )}
        {/* Phase 1: Trust policy strip */}
        <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50/80 px-4 py-3 flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" aria-hidden />
          <div>
            <p className="text-xs font-semibold text-emerald-900">Your protection</p>
            <p className="text-sm text-emerald-800 mt-0.5 leading-relaxed">
              {TRUST_POLICY_COPY}
            </p>
          </div>
        </div>
      </div>

      {pendingLocks.length === 0 ? (
        <div className="bg-slate-50/80 border-2 border-dashed border-slate-200 rounded-3xl p-16 text-center flex flex-col items-center">
          <div className="bg-emerald-50 p-4 rounded-2xl mb-4">
            <ShieldCheck className="h-12 w-12 text-emerald-500" />
          </div>
          <h3 className="text-xl font-black text-slate-900 uppercase tracking-tight">
            All Clear
          </h3>
          <p className="text-sm text-slate-500 font-medium mt-1">
            No pending manual verifications.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {pendingLocks.map((lock) => (
            <div
              key={lock.id}
              className="bg-white border border-slate-200/80 rounded-3xl p-6 shadow-sm hover:shadow-md transition-shadow flex flex-col lg:flex-row lg:items-center justify-between gap-6"
            >
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <span className="bg-amber-100 text-amber-700 text-[10px] font-black uppercase px-2 py-1 rounded">
                    Action Required
                  </span>
                  <span className="text-[10px] font-mono font-bold text-slate-400">
                    ID: {lock.id.split("-").pop()}
                  </span>
                </div>
                <h3 className="text-lg font-black text-slate-900 uppercase">
                  {lock.tags?.product_name ?? "Product"}
                </h3>
                <p className="text-2xl font-black text-orange-600 tabular-nums tracking-tight my-1">
                  {formatNaira(lock.final_price)}
                </p>
                <p className="text-xs font-medium text-slate-500">
                  {formatTagDate(lock.created_at)}
                </p>
              </div>

              <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 flex-1">
                <p className="text-[10px] font-black uppercase text-slate-400 mb-2 tracking-widest">
                  Buyer Evidence
                </p>
                {lock.proof_url ? (
                  <a
                    href={`${process.env.NEXT_PUBLIC_SUPABASE_URL ?? ""}/storage/v1/object/public/proofs/${lock.proof_url}`}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-2 text-sm font-bold text-blue-600 hover:text-blue-800 hover:underline transition-all duration-200"
                  >
                    <FileText className="w-4 h-4" /> View Uploaded Receipt
                  </a>
                ) : (
                  <span className="text-sm text-slate-500">No proof uploaded</span>
                )}
              </div>

              <div className="flex flex-col gap-2">
                <p className="text-[10px] font-medium text-slate-500 uppercase tracking-wider">
                  Confirm only after the payment has landed in your account
                </p>
                <div className="flex flex-col sm:flex-row gap-3">
                  <Button
                    onClick={() => handleAction(lock.id, "APPROVE")}
                    disabled={processingId === lock.id}
                    className="bg-emerald-600 hover:bg-emerald-700 hover:scale-[1.02] text-white font-bold h-12 px-6 rounded-xl flex items-center gap-2 transition-all duration-200"
                  >
                    {processingId === lock.id ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4" />
                    )}
                    Confirm Payment
                  </Button>
                <Button
                  onClick={() => setRejectDialogLockId(lock.id)}
                  disabled={processingId === lock.id}
                  variant="outline"
                  className="border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700 hover:border-red-300 font-bold h-12 px-6 rounded-xl flex items-center gap-2 transition-all duration-200"
                >
                  {processingId === lock.id ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <XOctagon className="w-4 h-4" />
                  )}
                  Reject Proof
                </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <AlertDialog
        open={!!rejectDialogLockId}
        onOpenChange={(open) => !open && setRejectDialogLockId(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Why are you rejecting this proof?</AlertDialogTitle>
            <AlertDialogDescription>
              Choose the reason so we can treat it fairly. Invalid/fraudulent proof or buyer never uploading proof — no penalty.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-col sm:flex-row gap-2">
            {rejectDialogLockId && !pendingLocks.find((l) => l.id === rejectDialogLockId)?.proof_url && (
              <AlertDialogAction
                onClick={() =>
                  rejectDialogLockId &&
                  handleAction(rejectDialogLockId, "REJECT", "NO_PROOF")
                }
                className="bg-amber-600 hover:bg-amber-700 w-full sm:w-auto"
              >
                Buyer never uploaded proof
              </AlertDialogAction>
            )}
            <AlertDialogAction
              onClick={() =>
                rejectDialogLockId &&
                handleAction(rejectDialogLockId, "REJECT", "INVALID_PROOF")
              }
              className="bg-emerald-600 hover:bg-emerald-700 w-full sm:w-auto"
            >
              Proof is invalid or fraudulent
            </AlertDialogAction>
            <AlertDialogAction
              onClick={() =>
                rejectDialogLockId &&
                handleAction(rejectDialogLockId, "REJECT", "OTHER")
              }
              className="bg-red-600 hover:bg-red-700 w-full sm:w-auto"
            >
              Payment not received / Other
            </AlertDialogAction>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
