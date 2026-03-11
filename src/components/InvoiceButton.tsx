"use client";

import { useState } from "react";
import { FileText, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import { getInvoiceForLockAction } from "@/app/actions/invoice";

interface InvoiceButtonProps {
  lockId: string;
  disabled?: boolean;
}

export function InvoiceButton({ lockId, disabled }: InvoiceButtonProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [invoice, setInvoice] = useState<Awaited<ReturnType<typeof getInvoiceForLockAction>>["data"]>(null);
  const [error, setError] = useState<string | null>(null);

  const handleOpen = async () => {
    setOpen(true);
    setLoading(true);
    setError(null);
    setInvoice(null);
    const result = await getInvoiceForLockAction(lockId);
    setLoading(false);
    if (result.success && result.data) {
      setInvoice(result.data);
    } else {
      setError(result.message ?? "Failed to load invoice");
    }
  };

  return (
    <>
      <Button
        variant="outline"
        className="flex-1 min-w-[140px] h-12 border-slate-200"
        onClick={handleOpen}
        disabled={disabled}
      >
        <FileText className="mr-2 h-4 w-4 shrink-0" /> Invoice
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto">
          <DialogTitle>B2B Invoice</DialogTitle>
          {loading && (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-8 h-8 animate-spin text-slate-400" />
            </div>
          )}
          {error && (
            <p className="text-sm text-red-600 py-4">{error}</p>
          )}
          {invoice && !loading && (
            <div className="space-y-4" id="invoice-content">
              <div className="flex justify-between items-start text-sm">
                <div>
                  <p className="font-bold text-slate-900">{invoice.merchant.name}</p>
                  {invoice.merchant.address && <p className="text-xs text-slate-500">{invoice.merchant.address}</p>}
                  {invoice.merchant.vatNumber && <p className="text-[10px] text-slate-400 mt-1">VAT: {invoice.merchant.vatNumber}</p>}
                </div>
                <div className="text-right">
                  <p className="text-[10px] font-bold uppercase text-slate-400">Invoice</p>
                  <p className="text-xs text-slate-600">{invoice.invoiceNumber}</p>
                  <p className="text-[10px] text-slate-500 mt-1">{invoice.date}</p>
                </div>
              </div>
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-left text-[10px] font-bold uppercase text-slate-500">
                    <th className="pb-2 pr-2">Description</th>
                    <th className="pb-2 pr-2 text-right w-12">Qty</th>
                    <th className="pb-2 pr-2 text-right w-24">Unit (₦)</th>
                    <th className="pb-2 text-right w-28">Amount (₦)</th>
                  </tr>
                </thead>
                <tbody>
                  {invoice.lines.map((line, i) => (
                    <tr key={i} className="border-b border-slate-100">
                      <td className="py-2 pr-2 text-slate-800">{line.description}</td>
                      <td className="py-2 pr-2 text-right tabular-nums">{line.qty}</td>
                      <td className="py-2 pr-2 text-right tabular-nums">{line.unitPrice.toLocaleString()}</td>
                      <td className="py-2 text-right tabular-nums font-medium">{line.amount.toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="flex flex-col items-end gap-1 text-sm">
                <div className="flex justify-end gap-8 w-48">
                  <span className="text-slate-500">Subtotal</span>
                  <span className="tabular-nums font-medium">₦{invoice.subtotal.toLocaleString()}</span>
                </div>
                {invoice.vat > 0 && (
                  <div className="flex justify-end gap-8 w-48">
                    <span className="text-slate-500">VAT (7.5%)</span>
                    <span className="tabular-nums font-medium">₦{invoice.vat.toLocaleString()}</span>
                  </div>
                )}
                <div className="flex justify-end gap-8 w-48 border-t border-slate-200 pt-2 mt-1 font-bold">
                  <span className="text-slate-700">Total</span>
                  <span className="tabular-nums">₦{invoice.total.toLocaleString()}</span>
                </div>
              </div>
              <Button variant="outline" size="sm" onClick={() => window.print()}>
                Print / Save as PDF
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
