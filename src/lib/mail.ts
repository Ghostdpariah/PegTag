import { Resend } from "resend";

const RESEND_API_KEY = process.env.RESEND_API_KEY;
const resend = RESEND_API_KEY ? new Resend(RESEND_API_KEY) : null;

async function sendEmail(
  options: Parameters<InstanceType<typeof Resend>["emails"]["send"]>[0],
) {
  if (!resend) {
    console.warn("RESEND_API_KEY not set, skipping email");
    return { data: null, error: { message: "Email not configured" } };
  }
  return resend.emails.send(options);
}

// ✅ CONFIG: Professional Sender Addresses
const SENDERS = {
  SUPPORT: "PegTag Support <support@pegtag.io>",
  AUTH: "PegTag Security <auth@pegtag.io>", // Use this in Supabase SMTP settings
  ALERTS: "PegTag Alerts <noreply@pegtag.io>",
};

// ✅ HELPER: The Logo as pure HTML (Since emails can't read React components)
// I matched your orange primary color (#ea580c) and slate-900 (#0f172a)
const HTML_LOGO = `
  <div style="display: flex; align-items: center; gap: 8px; font-family: sans-serif;">
    <span style="font-size: 24px; font-weight: 800; letter-spacing: -0.05em; color: #0f172a;">
      Peg<span style="color: #ea580c;">Tag</span>
    </span>
    <div style="display: inline-block; width: 8px; height: 8px; background-color: #22c55e; border-radius: 50%; margin-left: 4px; vertical-align: middle;"></div>
  </div>
`;

/**
 * 📧 Send a Welcome Email
 */
export async function sendWelcomeEmail(userEmail: string, userName: string) {
  try {
    const { data, error } = await sendEmail({
      from: SENDERS.SUPPORT, // ✅ Uses support@pegtag.io
      to: [userEmail],
      subject: "Welcome to PegTag! 🚀",
      // ✅ Professional HTML Template
      html: `
        <div style="background-color: #f8fafc; padding: 40px 0; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;">
          <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; padding: 40px; border-radius: 16px; border: 1px solid #e2e8f0;">
            
            <div style="margin-bottom: 30px;">
              ${HTML_LOGO}
            </div>

            <h1 style="color: #0f172a; margin-top: 0; font-size: 24px;">Welcome, ${userName}!</h1>
            <p style="color: #475569; line-height: 1.6; font-size: 16px;">
              We are thrilled to have you on board. You have joined a community of merchants who refuse to lose money to volatility.
            </p>
            
            <p style="color: #475569; line-height: 1.6; font-size: 16px;">
              Your account is now active. You can start creating <strong>tamper-proof price tags</strong> immediately.
            </p>

            <div style="margin: 30px 0;">
              <a href="${(process.env.NEXT_PUBLIC_APP_URL || "https://pegtag.io")}/dashboard" style="background-color: #ea580c; color: #ffffff; padding: 14px 28px; text-decoration: none; border-radius: 8px; font-weight: bold; display: inline-block;">
                Go to Dashboard
              </a>
            </div>

            <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 30px 0;" />

            <p style="color: #94a3b8; font-size: 12px; margin: 0;">
              Use PegTag responsibly. Always verify rates before confirming sales.<br/>
              &copy; ${new Date().getFullYear()} PegTag Inc. Lagos, Nigeria.
            </p>

          </div>
        </div>
      `,
    });

    if (error) {
      console.error("❌ Resend API Error:", error);
      return { success: false, error };
    }

    console.log("✅ Email sent successfully ID:", data?.id);
    return { success: true, id: data?.id };
  } catch (error) {
    console.error("❌ System Error:", error);
    return { success: false, error };
  }
}

/** Sections for consolidated daily digest (one email per merchant) */
export interface DailyDigestSections {
  coach?: { locksCreated: number; locksPaid: number; blockedPercent: number };
  disputeWarning?: number; // disputes away from RESTRICTED
  staleRateCount?: number;
}

/**
 * 📧 Consolidated Daily Digest: Coach + Dispute Warning + Stale Rates in one email.
 * Reduces email overload when a merchant qualifies for multiple alerts.
 */
export async function sendMerchantDailyDigestEmail(
  userEmail: string,
  sections: DailyDigestSections,
) {
  const hasCoach = sections.coach != null && sections.coach.locksCreated > 0;
  const hasDispute = sections.disputeWarning != null && sections.disputeWarning > 0 && sections.disputeWarning <= 2;
  const hasStale = (sections.staleRateCount ?? 0) > 0;

  if (!hasCoach && !hasDispute && !hasStale) {
    return { success: true, id: null, skipped: true };
  }

  const captureRate = hasCoach && sections.coach!.locksCreated > 0
    ? Math.round((sections.coach!.locksPaid / sections.coach!.locksCreated) * 100)
    : 100;

  const subject = hasDispute
    ? `⚠️ PegTag Daily: ${sections.disputeWarning} dispute${sections.disputeWarning === 1 ? "" : "s"} from RESTRICTED`
    : hasStale
      ? `📉 PegTag Daily: ${sections.staleRateCount} tag${sections.staleRateCount === 1 ? "" : "s"} with stale rates`
      : `PegTag Daily: You captured ${captureRate}% of lock intent yesterday`;

  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "https://pegtag.io";

  const coachHtml = hasCoach
    ? `
      <div style="margin: 24px 0; padding: 20px; background: #f8fafc; border-radius: 12px; border-left: 4px solid #0f172a;">
        <h2 style="color: #0f172a; font-size: 18px; margin: 0 0 8px 0;">Yesterday&apos;s Performance</h2>
        <p style="color: #475569; line-height: 1.6; margin: 0;">
          You captured <strong>${captureRate}%</strong> of lock intent. ${sections.coach!.blockedPercent}% were blocked for your protection.
        </p>
        <ul style="color: #475569; line-height: 1.8; margin: 8px 0 0 0;">
          <li>Locks created: ${sections.coach!.locksCreated}</li>
          <li>Locks paid: ${sections.coach!.locksPaid}</li>
        </ul>
      </div>
    `
    : "";

  const disputeHtml = hasDispute
    ? `
      <div style="margin: 24px 0; padding: 20px; background: #fef2f2; border-radius: 12px; border-left: 4px solid #b91c1c;">
        <h2 style="color: #b91c1c; font-size: 18px; margin: 0 0 8px 0;">Trust Score Warning</h2>
        <p style="color: #475569; line-height: 1.6; margin: 0;">
          You are <strong>${sections.disputeWarning} dispute${sections.disputeWarning === 1 ? "" : "s"}</strong> away from RESTRICTED status. At 40% manual dispute rate, manual verification will be disabled and Paystack will be required.
        </p>
      </div>
    `
    : "";

  const staleHtml = hasStale
    ? `
      <div style="margin: 24px 0; padding: 20px; background: #fffbeb; border-radius: 12px; border-left: 4px solid #b45309;">
        <h2 style="color: #b45309; font-size: 18px; margin: 0 0 8px 0;">Rate Change Alert</h2>
        <p style="color: #475569; line-height: 1.6; margin: 0;">
          ${sections.staleRateCount} of your active tag${sections.staleRateCount === 1 ? "" : "s"} ${sections.staleRateCount === 1 ? "has" : "have"} a rate more than 3% from the current market. If auto-refresh rules are off or too conservative, turn them on or adjust them, or create new tag${sections.staleRateCount === 1 ? "" : "s"} so buyers see accurate prices.
        </p>
        <a href="${baseUrl}/create" style="display: inline-block; background: #b45309; color: #fff; padding: 10px 20px; border-radius: 8px; font-weight: bold; text-decoration: none; margin-top: 12px;">Create new tags</a>
      </div>
    `
    : "";

  const primaryCta = hasDispute
    ? `<a href="${baseUrl}/dashboard/disputes" style="display: inline-block; background: #ea580c; color: #fff; padding: 12px 24px; border-radius: 8px; font-weight: bold; text-decoration: none; margin-top: 16px;">Review Disputes</a>`
    : `<a href="${baseUrl}/dashboard" style="display: inline-block; background: #ea580c; color: #fff; padding: 12px 24px; border-radius: 8px; font-weight: bold; text-decoration: none; margin-top: 16px;">View Dashboard</a>`;

  try {
    const { data: res, error } = await sendEmail({
      from: SENDERS.ALERTS,
      to: [userEmail],
      subject,
      html: `
        <div style="background-color: #f8fafc; padding: 40px 0; font-family: sans-serif;">
          <div style="max-width: 600px; margin: 0 auto; background: #fff; padding: 40px; border-radius: 16px; border: 1px solid #e2e8f0;">
            <div style="margin-bottom: 24px;">${HTML_LOGO}</div>
            <h1 style="color: #0f172a; font-size: 22px; margin: 0;">Daily Digest</h1>
            ${coachHtml}
            ${disputeHtml}
            ${staleHtml}
            ${primaryCta}
            <p style="color: #94a3b8; font-size: 12px; margin-top: 24px;">&copy; ${new Date().getFullYear()} PegTag Inc.</p>
          </div>
        </div>
      `,
    });
    if (error) return { success: false, error };
    return { success: true, id: res?.id, skipped: false };
  } catch (error) {
    console.error("Daily digest email error:", error);
    return { success: false, error };
  }
}

/**
 * @deprecated Use sendMerchantDailyDigestEmail for consolidated digest.
 * 📧 The Coach: Daily digest - "Yesterday you captured X% of lock intent."
 */
export async function sendCoachDigestEmail(
  userEmail: string,
  data: {
    locksCreated: number;
    locksPaid: number;
    blockedPercent: number;
  },
) {
  const captureRate = data.locksCreated > 0
    ? Math.round((data.locksPaid / data.locksCreated) * 100)
    : 100;
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "https://pegtag.io";
  try {
    const { data: res, error } = await sendEmail({
      from: SENDERS.ALERTS,
      to: [userEmail],
      subject: `PegTag Daily: You captured ${captureRate}% of lock intent yesterday`,
      html: `
        <div style="background-color: #f8fafc; padding: 40px 0; font-family: sans-serif;">
          <div style="max-width: 600px; margin: 0 auto; background: #fff; padding: 40px; border-radius: 16px; border: 1px solid #e2e8f0;">
            <div style="margin-bottom: 24px;">${HTML_LOGO}</div>
            <h1 style="color: #0f172a; font-size: 22px;">Yesterday's Performance</h1>
            <p style="color: #475569; line-height: 1.6;">
              You captured <strong>${captureRate}%</strong> of lock intent. ${data.blockedPercent}% were blocked for your protection.
            </p>
            <ul style="color: #475569; line-height: 1.8;">
              <li>Locks created: ${data.locksCreated}</li>
              <li>Locks paid: ${data.locksPaid}</li>
            </ul>
            <a href="${baseUrl}/dashboard" style="display: inline-block; background: #ea580c; color: #fff; padding: 12px 24px; border-radius: 8px; font-weight: bold; text-decoration: none; margin-top: 16px;">View Dashboard</a>
            <p style="color: #94a3b8; font-size: 12px; margin-top: 24px;">&copy; ${new Date().getFullYear()} PegTag Inc.</p>
          </div>
        </div>
      `,
    });
    if (error) return { success: false, error };
    return { success: true, id: res?.id };
  } catch (error) {
    console.error("Coach digest error:", error);
    return { success: false, error };
  }
}

/**
 * @deprecated Use sendMerchantDailyDigestEmail for consolidated digest.
 * 📧 The Warning: "You are X disputes away from RESTRICTED status."
 */
export async function sendDisputeWarningEmail(
  userEmail: string,
  disputesAway: number,
) {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "https://pegtag.io";
  try {
    const { data: res, error } = await sendEmail({
      from: SENDERS.ALERTS,
      to: [userEmail],
      subject: `⚠️ PegTag: ${disputesAway} dispute${disputesAway === 1 ? "" : "s"} from RESTRICTED status`,
      html: `
        <div style="background-color: #f8fafc; padding: 40px 0; font-family: sans-serif;">
          <div style="max-width: 600px; margin: 0 auto; background: #fff; padding: 40px; border-radius: 16px; border: 1px solid #e2e8f0;">
            <div style="margin-bottom: 24px;">${HTML_LOGO}</div>
            <h1 style="color: #b91c1c; font-size: 22px;">Trust Score Warning</h1>
            <p style="color: #475569; line-height: 1.6;">
              You are <strong>${disputesAway} dispute${disputesAway === 1 ? "" : "s"}</strong> away from RESTRICTED status. At 40% manual dispute rate, manual verification will be disabled and Paystack will be required.
            </p>
            <a href="${baseUrl}/dashboard/disputes" style="display: inline-block; background: #ea580c; color: #fff; padding: 12px 24px; border-radius: 8px; font-weight: bold; text-decoration: none; margin-top: 16px;">Review Disputes</a>
            <p style="color: #94a3b8; font-size: 12px; margin-top: 24px;">&copy; ${new Date().getFullYear()} PegTag Inc.</p>
          </div>
        </div>
      `,
    });
    if (error) return { success: false, error };
    return { success: true, id: res?.id };
  } catch (error) {
    console.error("Warning email error:", error);
    return { success: false, error };
  }
}

/**
 * @deprecated Use sendMerchantDailyDigestEmail for consolidated digest.
 * 📧 Notify merchant when active tag(s) have rates >3% from current market.
 */
export async function sendStaleRateEmail(
  userEmail: string,
  staleRateCount: number,
) {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "https://pegtag.io";
  const dashboardUrl = `${baseUrl}/dashboard`;

  try {
    const { data: res, error } = await sendEmail({
      from: SENDERS.ALERTS,
      to: [userEmail],
      subject: `📉 PegTag: ${staleRateCount} tag${staleRateCount === 1 ? "" : "s"} with stale rates`,
      html: `
        <div style="background-color: #f8fafc; padding: 40px 0; font-family: sans-serif;">
          <div style="max-width: 600px; margin: 0 auto; background: #fff; padding: 40px; border-radius: 16px; border: 1px solid #e2e8f0;">
            <div style="margin-bottom: 24px;">${HTML_LOGO}</div>
            <h1 style="color: #b45309; font-size: 22px;">Rate Volatility Alert</h1>
            <p style="color: #475569; line-height: 1.6;">
              ${staleRateCount} of your active tag${staleRateCount === 1 ? "" : "s"} ${staleRateCount === 1 ? "has" : "have"} a rate more than 3% from the current market. Consider deleting and creating new tag${staleRateCount === 1 ? "" : "s"} so buyers see up-to-date pricing.
            </p>
            <a href="${dashboardUrl}" style="display: inline-block; background: #ea580c; color: #fff; padding: 12px 24px; border-radius: 8px; font-weight: bold; text-decoration: none; margin-top: 16px;">View Dashboard</a>
            <p style="color: #94a3b8; font-size: 12px; margin-top: 24px;">&copy; ${new Date().getFullYear()} PegTag Inc.</p>
          </div>
        </div>
      `,
    });
    if (error) return { success: false, error };
    return { success: true, id: res?.id };
  } catch (error) {
    console.error("Stale rate email error:", error);
    return { success: false, error };
  }
}

/**
 * 📧 Notify merchant when someone paid for an item (Paystack or manual confirmed).
 */
export async function sendPaymentReceivedMerchantEmail(
  merchantEmail: string,
  data: {
    productName: string;
    finalPrice: number;
    lockId: string;
    paymentMethod: "PAYSTACK" | "MANUAL";
  },
) {
  const { productName, finalPrice, lockId, paymentMethod } = data;
  const formattedPrice = new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(finalPrice);
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "https://pegtag.io";
  const dashboardUrl = `${baseUrl}/dashboard`;
  const methodLabel = paymentMethod === "PAYSTACK" ? "Paystack" : "Manual transfer";

  try {
    const { data: res, error } = await sendEmail({
      from: SENDERS.ALERTS,
      to: [merchantEmail],
      subject: `💰 Payment received: ${productName} — ${formattedPrice}`,
      html: `
        <div style="background-color: #f8fafc; padding: 40px 0; font-family: sans-serif;">
          <div style="max-width: 600px; margin: 0 auto; background: #fff; padding: 40px; border-radius: 16px; border: 1px solid #e2e8f0;">
            <div style="margin-bottom: 24px;">${HTML_LOGO}</div>
            <h1 style="color: #0f172a; font-size: 22px;">Payment received</h1>
            <p style="color: #475569; line-height: 1.6;">
              Someone paid for <strong>${productName}</strong> — <strong>${formattedPrice}</strong> (${methodLabel}).
            </p>
            <ul style="color: #475569; line-height: 1.8; margin: 20px 0;">
              <li><strong>Product:</strong> ${productName}</li>
              <li><strong>Amount:</strong> ${formattedPrice}</li>
              <li><strong>Lock ID:</strong> #${lockId.split("-").pop()}</li>
            </ul>
            <a href="${dashboardUrl}" style="display: inline-block; background: #ea580c; color: #fff; padding: 12px 24px; border-radius: 8px; font-weight: bold; text-decoration: none; margin-top: 16px;">View Dashboard</a>
            <p style="color: #94a3b8; font-size: 12px; margin-top: 24px;">&copy; ${new Date().getFullYear()} PegTag Inc.</p>
          </div>
        </div>
      `,
    });
    if (error) return { success: false, error };
    return { success: true, id: res?.id };
  } catch (error) {
    console.error("Payment received merchant email error:", error);
    return { success: false, error };
  }
}

/**
 * 📧 Notify merchant when a buyer uploaded payment proof (manual). So they can confirm they received the money.
 */
export async function sendManualProofUploadedMerchantEmail(
  merchantEmail: string,
  data: { productName: string; finalPrice: number; lockId: string },
) {
  const { productName, finalPrice, lockId } = data;
  const formattedPrice = new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(finalPrice);
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "https://pegtag.io";
  const disputesUrl = `${baseUrl}/dashboard/disputes`;

  try {
    const { data: res, error } = await sendEmail({
      from: SENDERS.ALERTS,
      to: [merchantEmail],
      subject: `📤 Payment proof uploaded: ${productName} — confirm you received the money`,
      html: `
        <div style="background-color: #f8fafc; padding: 40px 0; font-family: sans-serif;">
          <div style="max-width: 600px; margin: 0 auto; background: #fff; padding: 40px; border-radius: 16px; border: 1px solid #e2e8f0;">
            <div style="margin-bottom: 24px;">${HTML_LOGO}</div>
            <h1 style="color: #0f172a; font-size: 22px;">Payment proof uploaded</h1>
            <p style="color: #475569; line-height: 1.6;">
              A buyer uploaded payment proof for <strong>${productName}</strong> — <strong>${formattedPrice}</strong>.
            </p>
            <p style="color: #475569; line-height: 1.6;">
              Confirm you have received the money in your Dispute Center. Once confirmed, the tag will be marked as paid.
            </p>
            <ul style="color: #475569; line-height: 1.8; margin: 20px 0;">
              <li><strong>Product:</strong> ${productName}</li>
              <li><strong>Amount:</strong> ${formattedPrice}</li>
              <li><strong>Lock ID:</strong> #${lockId.split("-").pop()}</li>
            </ul>
            <a href="${disputesUrl}" style="display: inline-block; background: #ea580c; color: #fff; padding: 12px 24px; border-radius: 8px; font-weight: bold; text-decoration: none; margin-top: 16px;">Confirm in Dispute Center</a>
            <p style="color: #94a3b8; font-size: 12px; margin-top: 24px;">&copy; ${new Date().getFullYear()} PegTag Inc.</p>
          </div>
        </div>
      `,
    });
    if (error) return { success: false, error };
    return { success: true, id: res?.id };
  } catch (error) {
    console.error("Manual proof uploaded merchant email error:", error);
    return { success: false, error };
  }
}

/**
 * 📧 Notify merchant when a buyer locks a price (starts validity window).
 */
export async function sendBuyerLockedPriceEmail(
  merchantEmail: string,
  data: { productName: string; finalPrice: number; validityMinutes: number; lockId: string },
) {
  const { productName, finalPrice, validityMinutes, lockId } = data;
  const formattedPrice = new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(finalPrice);
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "https://pegtag.io";
  const dashboardUrl = `${baseUrl}/dashboard`;

  try {
    const { data: res, error } = await sendEmail({
      from: SENDERS.ALERTS,
      to: [merchantEmail],
      subject: `🔒 Buyer locked price: ${productName} — ${formattedPrice}`,
      html: `
        <div style="background-color: #f8fafc; padding: 40px 0; font-family: sans-serif;">
          <div style="max-width: 600px; margin: 0 auto; background: #fff; padding: 40px; border-radius: 16px; border: 1px solid #e2e8f0;">
            <div style="margin-bottom: 24px;">${HTML_LOGO}</div>
            <h1 style="color: #0f172a; font-size: 22px;">Buyer Ready to Pay</h1>
            <p style="color: #475569; line-height: 1.6;">
              A buyer has locked the price for <strong>${productName}</strong> — they have <strong>${validityMinutes} minutes</strong> to complete payment.
            </p>
            <ul style="color: #475569; line-height: 1.8; margin: 20px 0;">
              <li><strong>Product:</strong> ${productName}</li>
              <li><strong>Amount:</strong> ${formattedPrice}</li>
              <li><strong>Lock ID:</strong> #${lockId.split("-").pop()}</li>
            </ul>
            <a href="${dashboardUrl}" style="display: inline-block; background: #ea580c; color: #fff; padding: 12px 24px; border-radius: 8px; font-weight: bold; text-decoration: none; margin-top: 16px;">View Dashboard</a>
            <p style="color: #94a3b8; font-size: 12px; margin-top: 24px;">&copy; ${new Date().getFullYear()} PegTag Inc.</p>
          </div>
        </div>
      `,
    });
    if (error) return { success: false, error };
    return { success: true, id: res?.id };
  } catch (error) {
    console.error("Buyer locked price email error:", error);
    return { success: false, error };
  }
}

/**
 * 📧 Notify merchant when a buyer submits a price negotiation request.
 */
export async function sendMerchantPriceRequestEmail(
  merchantEmail: string,
  data: { productName: string; proposedPrice: number; lockId: string },
) {
  const { productName, proposedPrice, lockId } = data;
  const formattedPrice = new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(proposedPrice);
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "https://pegtag.io";
  const dashboardUrl = `${baseUrl}/dashboard`;

  try {
    const { data: res, error } = await sendEmail({
      from: SENDERS.ALERTS,
      to: [merchantEmail],
      subject: `📩 Price request: ${productName} — ${formattedPrice}`,
      html: `
        <div style="background-color: #f8fafc; padding: 40px 0; font-family: sans-serif;">
          <div style="max-width: 600px; margin: 0 auto; background: #fff; padding: 40px; border-radius: 16px; border: 1px solid #e2e8f0;">
            <div style="margin-bottom: 24px;">${HTML_LOGO}</div>
            <h1 style="color: #0f172a; font-size: 22px;">Price request</h1>
            <p style="color: #475569; line-height: 1.6;">
              A buyer has requested a different price for <strong>${productName}</strong>: <strong>${formattedPrice}</strong>.
            </p>
            <p style="color: #475569; line-height: 1.6;">
              Accept or reject in your dashboard. We'll notify the buyer by email when you respond.
            </p>
            <a href="${dashboardUrl}" style="display: inline-block; background: #ea580c; color: #fff; padding: 12px 24px; border-radius: 8px; font-weight: bold; text-decoration: none; margin-top: 16px;">View Dashboard</a>
            <p style="color: #94a3b8; font-size: 12px; margin-top: 24px;">&copy; ${new Date().getFullYear()} PegTag Inc.</p>
          </div>
        </div>
      `,
    });
    if (error) return { success: false, error };
    return { success: true, id: res?.id };
  } catch (error) {
    console.error("Merchant price request email error:", error);
    return { success: false, error };
  }
}

/**
 * 📧 Notify buyer when merchant accepts their price request.
 */
export async function sendNegotiationAcceptedEmail(
  buyerEmail: string,
  data: { productName: string; newPrice: number; verifyUrl: string },
) {
  const { productName, newPrice, verifyUrl } = data;
  const formattedPrice = new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(newPrice);

  try {
    const { data: res, error } = await sendEmail({
      from: SENDERS.ALERTS,
      to: [buyerEmail],
      subject: `✓ Your price was accepted — ${productName} at ${formattedPrice}`,
      html: `
        <div style="background-color: #f8fafc; padding: 40px 0; font-family: sans-serif;">
          <div style="max-width: 600px; margin: 0 auto; background: #fff; padding: 40px; border-radius: 16px; border: 1px solid #e2e8f0;">
            <div style="margin-bottom: 24px;">${HTML_LOGO}</div>
            <h1 style="color: #0f172a; font-size: 22px;">Price accepted</h1>
            <p style="color: #475569; line-height: 1.6;">
              The merchant accepted your offer for <strong>${productName}</strong> at <strong>${formattedPrice}</strong>.
            </p>
            <p style="color: #475569; line-height: 1.6;">
              You can start a lock (reserve the price) and complete payment at the link below.
            </p>
            <a href="${verifyUrl}" style="display: inline-block; background: #ea580c; color: #fff; padding: 12px 24px; border-radius: 8px; font-weight: bold; text-decoration: none; margin-top: 16px;">View tag & pay</a>
            <p style="color: #94a3b8; font-size: 12px; margin-top: 24px;">&copy; ${new Date().getFullYear()} PegTag Inc.</p>
          </div>
        </div>
      `,
    });
    if (error) return { success: false, error };
    return { success: true, id: res?.id };
  } catch (error) {
    console.error("Negotiation accepted email error:", error);
    return { success: false, error };
  }
}

/**
 * 📧 Notify buyer when merchant rejects their price request.
 */
export async function sendNegotiationRejectedEmail(
  buyerEmail: string,
  data: { productName: string; verifyUrl: string },
) {
  const { productName, verifyUrl } = data;

  try {
    const { data: res, error } = await sendEmail({
      from: SENDERS.ALERTS,
      to: [buyerEmail],
      subject: `Update on your price request — ${productName}`,
      html: `
        <div style="background-color: #f8fafc; padding: 40px 0; font-family: sans-serif;">
          <div style="max-width: 600px; margin: 0 auto; background: #fff; padding: 40px; border-radius: 16px; border: 1px solid #e2e8f0;">
            <div style="margin-bottom: 24px;">${HTML_LOGO}</div>
            <h1 style="color: #0f172a; font-size: 22px;">Price request update</h1>
            <p style="color: #475569; line-height: 1.6;">
              The merchant declined your offer for <strong>${productName}</strong>. You can still view the current price and lock to pay, or submit a new offer.
            </p>
            <a href="${verifyUrl}" style="display: inline-block; background: #ea580c; color: #fff; padding: 12px 24px; border-radius: 8px; font-weight: bold; text-decoration: none; margin-top: 16px;">View tag</a>
            <p style="color: #94a3b8; font-size: 12px; margin-top: 24px;">&copy; ${new Date().getFullYear()} PegTag Inc.</p>
          </div>
        </div>
      `,
    });
    if (error) return { success: false, error };
    return { success: true, id: res?.id };
  } catch (error) {
    console.error("Negotiation rejected email error:", error);
    return { success: false, error };
  }
}
