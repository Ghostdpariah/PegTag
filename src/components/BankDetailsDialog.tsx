"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, Save, Building2 } from "lucide-react";
import { toast } from "sonner";
import { updateBankDetailsAction } from "@/app/actions/bank-details";
import { NIGERIAN_BANKS } from "@/lib/nigerian-banks";

interface BankDetailsDialogProps {
  isOpen: boolean;
  onClose: () => void;
  currentBank?: {
    bank_name?: string | null;
    bank_account_number?: string | null;
    bank_account_name?: string | null;
  };
  /** Called after successful save. May be async (e.g. create tag). Use instead of reload when embedded in create flow. */
  onSuccess?: () => void | Promise<void>;
}

export function BankDetailsDialog({
  isOpen,
  onClose,
  currentBank = {},
  onSuccess,
}: BankDetailsDialogProps) {
  const router = useRouter();
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSaving(true);
    const formData = new FormData(e.currentTarget);
    const result = await updateBankDetailsAction(formData);
    if (result.success) {
      toast.success("Bank details saved");
      await onSuccess?.();
      onClose();
      if (!onSuccess) {
        router.refresh();
      }
    } else {
      toast.error(result.message);
    }
    setIsSaving(false);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md bg-white rounded-3xl border border-slate-100 p-8 shadow-2xl shadow-slate-200/50">
        <div className="flex items-center gap-2">
          <Building2 className="h-6 w-6 text-slate-600" />
          <DialogTitle className="text-xl font-black text-slate-900 uppercase">
            Bank Account
          </DialogTitle>
        </div>
        <p className="text-xs text-slate-500 mt-1">
          Shown to buyers when they choose to pay via transfer.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4 mt-6">
          <div className="space-y-1.5">
            <Label htmlFor="bankName" className="text-[10px] font-bold uppercase text-slate-400">
              Bank Name
            </Label>
            <select
              id="bankName"
              name="bankName"
              defaultValue={currentBank.bank_name || ""}
              className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium hover:border-slate-300 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-300 transition-colors"
            >
              <option value="">Select bank</option>
              {NIGERIAN_BANKS.map((bank) => (
                <option key={bank} value={bank}>
                  {bank}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="bankAccountNumber" className="text-[10px] font-bold uppercase text-slate-400">
              Account Number
            </Label>
            <Input
              id="bankAccountNumber"
              name="bankAccountNumber"
              type="text"
              inputMode="numeric"
              maxLength={10}
              placeholder="10 digits"
              defaultValue={currentBank.bank_account_number || ""}
              className="h-10 font-mono"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="bankAccountName" className="text-[10px] font-bold uppercase text-slate-400">
              Account Name
            </Label>
            <Input
              id="bankAccountName"
              name="bankAccountName"
              type="text"
              placeholder="As it appears on your account"
              defaultValue={currentBank.bank_account_name || ""}
              className="h-10"
            />
          </div>
          <Button
            type="submit"
            disabled={isSaving}
            className="w-full h-11 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl text-sm transition-colors"
          >
            {isSaving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <>
                <Save className="h-4 w-4 mr-2" /> Save Bank Details
              </>
            )}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
