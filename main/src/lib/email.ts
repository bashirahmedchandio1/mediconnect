import { Resend } from "resend";

const resend = process.env.RESEND_API_KEY
  ? new Resend(process.env.RESEND_API_KEY)
  : null;

const FROM_EMAIL = "noreply@mediconnect.health";

export async function sendTicketCreatedEmail(opts: {
  to: string;
  ticketNumber: string;
  subject: string;
}) {
  if (!resend) return; // silently skip in dev without key
  try {
    await resend.emails.send({
      from: FROM_EMAIL,
      to: opts.to,
      subject: `[${opts.ticketNumber}] Your support ticket has been received`,
      html: `
        <h2>Support Ticket Received</h2>
        <p>Your ticket <strong>${opts.ticketNumber}</strong> — "${opts.subject}" has been submitted successfully.</p>
        <p>Our team will review it and respond within 1–2 business days.</p>
        <p>You can track your ticket status in your dashboard.</p>
      `,
    });
  } catch (err) {
    console.error("Failed to send ticket created email:", err);
    // Never throw — email failure must not block ticket creation
  }
}

export async function sendTicketReplyEmail(opts: {
  to: string;
  ticketNumber: string;
  subject: string;
  replierName: string;
}) {
  if (!resend) return;
  try {
    await resend.emails.send({
      from: FROM_EMAIL,
      to: opts.to,
      subject: `[${opts.ticketNumber}] New reply on your support ticket`,
      html: `
        <h2>New Reply on Your Ticket</h2>
        <p><strong>${opts.replierName}</strong> has replied to your ticket <strong>${opts.ticketNumber}</strong> — "${opts.subject}".</p>
        <p>Log in to your dashboard to view the reply and respond.</p>
      `,
    });
  } catch (err) {
    console.error("Failed to send ticket reply email:", err);
  }
}

export async function sendTicketResolvedEmail(opts: {
  to: string;
  ticketNumber: string;
  subject: string;
  resolution: string;
}) {
  if (!resend) return;
  try {
    await resend.emails.send({
      from: FROM_EMAIL,
      to: opts.to,
      subject: `[${opts.ticketNumber}] Your support ticket has been resolved`,
      html: `
        <h2>Ticket Resolved</h2>
        <p>Your ticket <strong>${opts.ticketNumber}</strong> — "${opts.subject}" has been resolved.</p>
        <p><strong>Resolution:</strong> ${opts.resolution || "Issue resolved by support team."}</p>
        <p>If you need further assistance, please open a new ticket.</p>
      `,
    });
  } catch (err) {
    console.error("Failed to send ticket resolved email:", err);
  }
}

export async function sendTicketAssignedEmail(opts: {
  to: string;
  ticketNumber: string;
  subject: string;
  assigneeName: string;
}) {
  if (!resend) return;
  try {
    await resend.emails.send({
      from: FROM_EMAIL,
      to: opts.to,
      subject: `[${opts.ticketNumber}] Support ticket assigned`,
      html: `
        <h2>Ticket Assigned</h2>
        <p>Ticket <strong>${opts.ticketNumber}</strong> — "${opts.subject}" has been assigned to <strong>${opts.assigneeName}</strong>.</p>
      `,
    });
  } catch (err) {
    console.error("Failed to send ticket assigned email:", err);
  }
}

// ─── Billing & Subscription Emails ───────────────────────────────────────────

export async function sendPaymentFailureEmail(opts: { to: string; name: string }) {
  if (!resend) return;
  try {
    await resend.emails.send({
      from: FROM_EMAIL,
      to: opts.to,
      subject: "Action required: Your MediConnect payment failed",
      html: `
        <h2>Payment Failed</h2>
        <p>Hi ${opts.name},</p>
        <p>We were unable to process your MediConnect subscription payment. Please update your payment method to avoid service interruption.</p>
        <p><a href="${process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"}/dashboard/doctor/billing">Manage Billing</a></p>
      `,
    });
  } catch (err) {
    console.error("Failed to send payment failure email:", err);
  }
}

export async function sendTrialEndingEmail(opts: { to: string; name: string }) {
  if (!resend) return;
  try {
    await resend.emails.send({
      from: FROM_EMAIL,
      to: opts.to,
      subject: "Your MediConnect trial ends in 3 days",
      html: `
        <h2>Trial Ending Soon</h2>
        <p>Hi ${opts.name},</p>
        <p>Your 14-day free trial ends in 3 days. After that, your subscription will automatically continue at your chosen plan rate.</p>
        <p>No action needed — you'll be billed automatically. To manage or cancel, visit your billing page.</p>
        <p><a href="${process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"}/dashboard/doctor/billing">Manage Billing</a></p>
      `,
    });
  } catch (err) {
    console.error("Failed to send trial ending email:", err);
  }
}

export async function sendSubscriptionCancelledEmail(opts: { to: string; name: string }) {
  if (!resend) return;
  try {
    await resend.emails.send({
      from: FROM_EMAIL,
      to: opts.to,
      subject: "Your MediConnect subscription has been cancelled",
      html: `
        <h2>Subscription Cancelled</h2>
        <p>Hi ${opts.name},</p>
        <p>Your MediConnect subscription has been cancelled. You will no longer appear in patient search results.</p>
        <p>You can reactivate at any time from your billing page.</p>
        <p><a href="${process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"}/dashboard/doctor/billing">Reactivate Subscription</a></p>
      `,
    });
  } catch (err) {
    console.error("Failed to send subscription cancelled email:", err);
  }
}

// ─── Consultation Payment Emails ──────────────────────────────────────────────

export async function sendConsultationPaymentReceiptEmail(opts: {
  to: string;
  patientName: string;
  appointmentId: string;
  scheduledAt: Date;
  amount: number;
  currency: string;
}) {
  if (!resend) return;
  try {
    const dateStr = opts.scheduledAt.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" });
    const timeStr = opts.scheduledAt.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
    const amountStr = new Intl.NumberFormat("en-US", { style: "currency", currency: opts.currency.toUpperCase() }).format(opts.amount);

    await resend.emails.send({
      from: FROM_EMAIL,
      to: opts.to,
      subject: "Payment confirmed — Your appointment is booked",
      html: `
        <h2>Appointment Confirmed</h2>
        <p>Hi ${opts.patientName},</p>
        <p>Your payment of <strong>${amountStr}</strong> has been received. Your appointment on <strong>${dateStr} at ${timeStr}</strong> is confirmed.</p>
        <p><a href="${process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"}/dashboard/patient/appointments">View Appointment</a></p>
      `,
    });
  } catch (err) {
    console.error("Failed to send payment receipt email:", err);
  }
}

export async function sendAppointmentConfirmedEmailToDoctor(opts: {
  to: string;
  doctorName: string;
  patientName: string;
  appointmentId: string;
  scheduledAt: Date;
  appointmentType: string;
}) {
  if (!resend) return;
  try {
    const dateStr = opts.scheduledAt.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" });
    const timeStr = opts.scheduledAt.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
    const typeLabel = opts.appointmentType === "video" ? "Video Call" : opts.appointmentType === "chat" ? "Chat" : "In-Person";

    await resend.emails.send({
      from: FROM_EMAIL,
      to: opts.to,
      subject: `New appointment confirmed — ${dateStr} at ${timeStr}`,
      html: `
        <h2>New Appointment Confirmed</h2>
        <p>Hi Dr. ${opts.doctorName},</p>
        <p><strong>${opts.patientName}</strong> has booked and paid for a <strong>${typeLabel}</strong> appointment with you.</p>
        <table style="border-collapse:collapse;margin-top:12px;">
          <tr><td style="padding:4px 12px 4px 0;color:#6b7280;">Date</td><td style="padding:4px 0;font-weight:600;">${dateStr}</td></tr>
          <tr><td style="padding:4px 12px 4px 0;color:#6b7280;">Time</td><td style="padding:4px 0;font-weight:600;">${timeStr}</td></tr>
          <tr><td style="padding:4px 12px 4px 0;color:#6b7280;">Type</td><td style="padding:4px 0;font-weight:600;">${typeLabel}</td></tr>
        </table>
        <p style="margin-top:16px;"><a href="${process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"}/dashboard/doctor/appointments" style="background:#0d9488;color:#fff;padding:10px 20px;border-radius:8px;text-decoration:none;font-weight:600;">View Appointments</a></p>
      `,
    });
  } catch (err) {
    console.error("Failed to send appointment confirmed email to doctor:", err);
  }
}

// ─── Refund Emails ────────────────────────────────────────────────────────────

export async function sendRefundConfirmationEmail(opts: {
  to: string;
  patientName: string;
  appointmentId: string;
  scheduledAt: Date;
  refundAmount: number;
  currency: string;
}) {
  if (!resend) return;
  try {
    const amountStr = new Intl.NumberFormat("en-US", { style: "currency", currency: opts.currency.toUpperCase() }).format(opts.refundAmount);
    await resend.emails.send({
      from: FROM_EMAIL,
      to: opts.to,
      subject: "Refund processed for your MediConnect appointment",
      html: `
        <h2>Refund Confirmed</h2>
        <p>Hi ${opts.patientName},</p>
        <p>A refund of <strong>${amountStr}</strong> has been processed for your cancelled appointment. It will appear in your account within 5–10 business days.</p>
      `,
    });
  } catch (err) {
    console.error("Failed to send refund confirmation email:", err);
  }
}

export async function sendDoctorCancellationNotificationEmail(opts: {
  to: string;
  doctorName: string;
  patientName: string;
  scheduledAt: Date;
}) {
  if (!resend) return;
  try {
    const dateStr = opts.scheduledAt.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" });
    const timeStr = opts.scheduledAt.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
    await resend.emails.send({
      from: FROM_EMAIL,
      to: opts.to,
      subject: "Appointment cancellation confirmation",
      html: `
        <h2>Appointment Cancelled</h2>
        <p>Hi Dr. ${opts.doctorName},</p>
        <p>Your appointment with <strong>${opts.patientName}</strong> on ${dateStr} at ${timeStr} has been cancelled. The patient will be automatically refunded.</p>
      `,
    });
  } catch (err) {
    console.error("Failed to send doctor cancellation notification email:", err);
  }
}
