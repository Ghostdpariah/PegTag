"use client";
// Dev: B2B — VAT source, invoice flow + generate from lock, bulk/wholesale (full chain).
import Link from "next/link";
import { useState } from "react";
import { FileText, Package, ChevronDown, Info, Loader2 } from "lucide-react";
import { getInvoiceForLockAction } from "@/app/actions/invoice";

const MOCK_TIERS = [
  { min_qty: 1, max_qty: 9, unit_price_peg: 1500, label: "1 – 9 units", ngnPerUnit: 245000 },
  { min_qty: 10, max_qty: 49, unit_price_peg: 1425, label: "10 – 49 units", ngnPerUnit: 232750 },
  { min_qty: 50, max_qty: null, unit_price_peg: 1350, label: "50+ units", ngnPerUnit: 220500 },
];

export default function DevB2BPage() {
  const [showVat, setShowVat] = useState(true);
  const [showInvoice, setShowInvoice] = useState(true);
  const [showBulk, setShowBulk] = useState(true);
  const [lockIdInput, setLockIdInput] = useState("");
  const [invoiceData, setInvoiceData] = useState<Awaited<ReturnType<typeof getInvoiceForLockAction>>["data"]>(null);
  const [invoiceError, setInvoiceError] = useState<string | null>(null);
  const [loadingInvoice, setLoadingInvoice] = useState(false);

  const handleGenerateInvoice = async () => {
    const id = lockIdInput.trim();
    if (!id) return;
    setLoadingInvoice(true);
    setInvoiceError(null);
    setInvoiceData(null);
    const result = await getInvoiceForLockAction(id);
    setLoadingInvoice(false);
    if (result.success && result.data) setInvoiceData(result.data);
    else setInvoiceError(result.message ?? "Failed");
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="sticky top-0 z-50 border-b border-amber-200 bg-amber-50 px-4 py-2 flex items-center justify-between gap-2">
        <span className="text-xs font-bold text-amber-800">Phase 6 · B2B (dev)</span>
        <Link href="/dev/pro-phase6" className="text-xs text-amber-700 hover:underline">← Phase 6</Link>
      </div>

      <div className="max-w-2xl mx-auto px-4 py-8 space-y-8">
        <div>
          <h1 className="text-lg font-bold text-slate-900">B2B features (Growth only)</h1>
          <p className="text-sm text-slate-500 mt-1">VAT source, invoice flow, bulk/wholesale. Restricted to Growth tier in production.</p>
        </div>

        {/* 1. Where VAT number comes from */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <button
            type="button"
            onClick={() => setShowVat(!showVat)}
            className="flex w-full items-center justify-between gap-2 text-left"
          >
            <h2 className="text-xs font-black uppercase text-slate-500 tracking-widest flex items-center gap-2">
              <Info className="w-4 h-4" /> Where does the VAT number come from?
            </h2>
            <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${showVat ? "rotate-180" : ""}`} />
          </button>
          {showVat && (
            <div className="mt-4 space-y-3">
              <p className="text-sm text-slate-700">
                The <strong>VAT number</strong> (and optional <strong>business address</strong>) come from{" "}
                <strong>Brand Settings → B2B / Invoices</strong>. Merchants set them once; they are used on generated invoices.
              </p>
              <p className="text-xs text-slate-500">
                Schema: <code className="bg-slate-100 px-1 rounded">merchants.vat_number</code>,{" "}
                <code className="bg-slate-100 px-1 rounded">merchants.business_address</code> (migration{" "}
                <code className="bg-slate-100 px-1 rounded">20250230000004_merchant_b2b_vat.sql</code>).
              </p>
              <a href="/dashboard" className="text-xs font-medium text-orange-600 hover:underline">
                Open Dashboard → Brand Settings to set VAT / address
              </a>
            </div>
          )}
        </section>

        {/* 2. Invoice — how merchant uses it + generate */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <button
            type="button"
            onClick={() => setShowInvoice(!showInvoice)}
            className="flex w-full items-center justify-between gap-2 text-left"
          >
            <h2 className="text-xs font-black uppercase text-slate-500 tracking-widest flex items-center gap-2">
              <FileText className="w-4 h-4" /> Invoice — how does the merchant use it?
            </h2>
            <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${showInvoice ? "rotate-180" : ""}`} />
          </button>
          {showInvoice && (
            <div className="mt-4 space-y-4">
              <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4">
                <p className="text-sm font-medium text-slate-800 mb-2">Flow</p>
                <ol className="text-sm text-slate-700 list-decimal list-inside space-y-1">
                  <li>After a buyer pays, the merchant (or buyer) can generate an invoice for that transaction.</li>
                  <li>From <strong>Dashboard</strong> (or tag/history), open the <strong>PAID</strong> lock.</li>
                  <li>Click <strong>Download invoice</strong> (or Generate invoice).</li>
                  <li>Invoice uses: merchant name, VAT number, address from Brand Settings; product name and amount from the lock (and tag).</li>
                </ol>
              </div>
              <div className="rounded-xl border border-slate-200 p-4">
                <p className="text-xs font-bold uppercase text-slate-500 mb-2">Generate invoice (dev)</p>
                <p className="text-xs text-slate-500 mb-2">Enter one of your lock IDs (must be yours) to preview the invoice.</p>
                <div className="flex gap-2 flex-wrap">
                  <input
                    type="text"
                    placeholder="Lock ID (e.g. abc123...)"
                    value={lockIdInput}
                    onChange={(e) => setLockIdInput(e.target.value)}
                    className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono flex-1 min-w-[200px]"
                  />
                  <button
                    type="button"
                    onClick={handleGenerateInvoice}
                    disabled={loadingInvoice || !lockIdInput.trim()}
                    className="rounded-lg bg-orange-600 text-white px-4 py-2 text-sm font-semibold hover:bg-orange-700 disabled:opacity-50 flex items-center gap-2"
                  >
                    {loadingInvoice ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                    Generate
                  </button>
                </div>
                {invoiceError && <p className="text-sm text-red-600 mt-2">{invoiceError}</p>}
                {invoiceData && (
                  <div className="mt-4 border border-slate-200 rounded-xl bg-white p-5 space-y-4 print:border-0" id="invoice-print">
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="font-bold text-slate-900">{invoiceData.merchant.name}</p>
                        {invoiceData.merchant.address && <p className="text-xs text-slate-500">{invoiceData.merchant.address}</p>}
                        {invoiceData.merchant.vatNumber && <p className="text-[10px] text-slate-400 mt-1">VAT: {invoiceData.merchant.vatNumber}</p>}
                      </div>
                      <div className="text-right">
                        <p className="text-[10px] font-bold uppercase text-slate-400">Invoice</p>
                        <p className="text-xs text-slate-600">{invoiceData.invoiceNumber}</p>
                        <p className="text-[10px] text-slate-500 mt-1">{invoiceData.date}</p>
                      </div>
                    </div>
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-slate-200 text-left text-[10px] font-bold uppercase text-slate-500">
                          <th className="pb-2 pr-2">Description</th>
                          <th className="pb-2 pr-2 text-right w-16">Qty</th>
                          <th className="pb-2 pr-2 text-right w-28">Unit (₦)</th>
                          <th className="pb-2 text-right w-32">Amount (₦)</th>
                        </tr>
                      </thead>
                      <tbody>
                        {invoiceData.lines.map((line, i) => (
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
                      <div className="flex justify-end gap-8 w-64">
                        <span className="text-slate-500">Subtotal</span>
                        <span className="tabular-nums font-medium">₦{invoiceData.subtotal.toLocaleString()}</span>
                      </div>
                      {invoiceData.vat > 0 && (
                        <div className="flex justify-end gap-8 w-64">
                          <span className="text-slate-500">VAT (7.5%)</span>
                          <span className="tabular-nums font-medium">₦{invoiceData.vat.toLocaleString()}</span>
                        </div>
                      )}
                      <div className="flex justify-end gap-8 w-64 border-t border-slate-200 pt-2 mt-1 font-bold">
                        <span className="text-slate-700">Total</span>
                        <span className="tabular-nums">₦{invoiceData.total.toLocaleString()}</span>
                      </div>
                    </div>
                    <button type="button" onClick={() => window.print()} className="text-xs font-medium text-orange-600 hover:underline">
                      Print / Save as PDF
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </section>

        {/* 3. Bulk / wholesale — how it works, schema, calculator + tag + verify */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <button
            type="button"
            onClick={() => setShowBulk(!showBulk)}
            className="flex w-full items-center justify-between gap-2 text-left"
          >
            <h2 className="text-xs font-black uppercase text-slate-500 tracking-widest flex items-center gap-2">
              <Package className="w-4 h-4" /> Bulk / wholesale — how does it work?
            </h2>
            <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${showBulk ? "rotate-180" : ""}`} />
          </button>
          {showBulk && (
            <div className="mt-4 space-y-4">
              <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 space-y-3">
                <p className="text-sm font-medium text-slate-800">1. Calculator</p>
                <p className="text-xs text-slate-700">
                  In <strong>Advanced</strong> (or a dedicated B2B block), merchant can <strong>Enable bulk pricing</strong> and add <strong>quantity tiers</strong>: e.g. 1–9 at ₦245,000/unit, 10–49 at ₦232,750/unit, 50+ at ₦220,500/unit. Each tier has <code className="bg-slate-200 px-1 rounded">min_qty</code>, <code className="bg-slate-200 px-1 rounded">max_qty</code> (null = no cap), and <code className="bg-slate-200 px-1 rounded">unit_price_peg</code> (in tag peg currency). Calculator is extended to pass <code className="bg-slate-200 px-1 rounded">quantityTiers</code> when creating the tag.
                </p>
                <p className="text-sm font-medium text-slate-800 mt-3">2. Tag</p>
                <p className="text-xs text-slate-700">
                  <code className="bg-slate-200 px-1 rounded">tags.quantity_tiers</code> (JSONB) stores the tier array. Migration: <code className="bg-slate-100 px-1 rounded">20250230000005_tags_quantity_tiers.sql</code>. If null, tag is single-price (current behaviour).
                </p>
                <p className="text-sm font-medium text-slate-800 mt-3">3. Verify (buyer flow)</p>
                <p className="text-xs text-slate-700">
                  When the buyer opens the verify page for a tag that has <code className="bg-slate-200 px-1 rounded">quantity_tiers</code>, they see a <strong>quantity selector</strong>. The displayed total updates from the selected tier. When they lock & pay, the lock is created (or updated) with <code className="bg-slate-200 px-1 rounded">quantity</code> and <code className="bg-slate-200 px-1 rounded">final_price</code> = qty × unit_price_peg × rate (and buffer if FX protected). <code className="bg-slate-200 px-1 rounded">price_locks.quantity</code> stores the order quantity.
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 p-4 space-y-3">
                <p className="text-xs font-bold uppercase text-slate-500">Example tiers (stored on tag)</p>
                {MOCK_TIERS.map((t, i) => (
                  <div key={i} className="flex items-center justify-between gap-4 py-2 border-b border-slate-100 last:border-0">
                    <span className="text-sm text-slate-700">{t.label}</span>
                    <span className="text-sm font-bold tabular-nums">₦{t.ngnPerUnit.toLocaleString()}/unit</span>
                  </div>
                ))}
                <p className="text-[10px] text-slate-500">
                  Create-tag action accepts optional <code className="bg-slate-100 px-1 rounded">quantityTiers</code>; verify page will show quantity dropdown and call <code className="bg-slate-100 px-1 rounded">updateLockQuantity</code> when buyer changes qty before paying.
                </p>
              </div>
              <p className="text-xs text-slate-500">
                Implemented: migrations, Brand Settings (VAT + address), tag insert + Calculator bulk toggle (1–9 retail, 10+ at 5% off), Verify quantity selector, updateLockQuantityAction, invoice from lock.
              </p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
