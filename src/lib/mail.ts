import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY);

// ✅ CONFIG: Professional Sender Addresses
const SENDERS = {
  SUPPORT: "PegTag Support <support@pegtag.com.ng>",
  AUTH: "PegTag Security <auth@pegtag.com.ng>", // Use this in Supabase SMTP settings
  ALERTS: "PegTag Alerts <noreply@pegtag.com.ng>",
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
    const { data, error } = await resend.emails.send({
      from: SENDERS.SUPPORT, // ✅ Uses support@pegtag.com.ng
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
              <a href="https://pegtag.com.ng/dashboard" style="background-color: #ea580c; color: #ffffff; padding: 14px 28px; text-decoration: none; border-radius: 8px; font-weight: bold; display: inline-block;">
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
