import {
  pgTable,
  text,
  timestamp,
  boolean,
  integer,
  numeric,
  json,
} from "drizzle-orm/pg-core";

// ─── Stripe payment tables are defined at the bottom of this file ─────────────

// ─── better-auth required tables ─────────────────────────────────────────────

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),

  // better-auth admin plugin fields
  role: text("role").default("user"), // "admin" | "user"
  banned: boolean("banned").default(false),
  banReason: text("ban_reason"),
  banExpires: integer("ban_expires"),

  // Custom RBAC field for telemedicine app
  userType: text("user_type"), // "doctor" | "patient" | null

  // Stripe — shared across doctor (subscription) and patient (consultation payment)
  stripeCustomerId: text("stripe_customer_id").unique(),
});

export const session = pgTable("session", {
  id: text("id").primaryKey(),
  expiresAt: timestamp("expires_at").notNull(),
  token: text("token").notNull().unique(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),

  // better-auth admin plugin field
  impersonatedBy: text("impersonated_by"),
});

export const account = pgTable("account", {
  id: text("id").primaryKey(),
  accountId: text("account_id").notNull(),
  providerId: text("provider_id").notNull(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  idToken: text("id_token"),
  accessTokenExpiresAt: timestamp("access_token_expires_at"),
  refreshTokenExpiresAt: timestamp("refresh_token_expires_at"),
  scope: text("scope"),
  password: text("password"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const verification = pgTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// ─── Doctor profiles ────────────────────────────────────────────────────────

export const doctorProfiles = pgTable("doctor_profile", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),

  // Verification
  verificationStatus: text("verification_status").notNull().default("unverified"),
  // "unverified" | "documents_submitted" | "under_review" | "verified" | "rejected"
  rejectionReason: text("rejection_reason"),
  verifiedAt: timestamp("verified_at"),
  verifiedBy: text("verified_by"),

  // Professional info
  specialty: text("specialty").notNull().default(""),
  subSpecialty: text("sub_specialty"),
  licenseNumber: text("license_number"),
  licenseState: text("license_state"),
  medicalCouncilId: text("medical_council_id"),
  bio: text("bio"),
  yearsExperience: integer("years_experience").default(0),
  languages: json("languages").$type<string[]>().default([]),
  consultationFee: numeric("consultation_fee", { precision: 10, scale: 2 }),
  consultationDurationMinutes: integer("consultation_duration_minutes").default(30),
  availabilityJson: json("availability_json").$type<Record<string, { start: string; end: string }[]>>(),
  timezone: text("timezone"),

  // Stats
  rating: numeric("rating", { precision: 3, scale: 2 }).default("0"),
  reviewCount: integer("review_count").default(0),
  totalConsultations: integer("total_consultations").default(0),
  isAcceptingPatients: boolean("is_accepting_patients").default(true),
  profilePhotoUrl: text("profile_photo_url"),

  // Stripe — cached subscription status for fast-path gating (updated by webhooks)
  subscriptionStatus: text("subscription_status"),
  // "trialing" | "active" | "past_due" | "suspended" | null

  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// ─── Doctor verification documents ──────────────────────────────────────────

export const doctorVerificationDocuments = pgTable("doctor_verification_document", {
  id: text("id").primaryKey(),
  doctorId: text("doctor_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  // "degree_certificate" | "council_registration" | "government_id" |
  // "profile_photo" | "specialty_certificate" | "malpractice_insurance" | "affiliation_letter"
  type: text("type").notNull(),
  fileUrl: text("file_url").notNull(),
  fileName: text("file_name").notNull(),
  fileSize: integer("file_size"),
  mimeType: text("mime_type"),
  uploadedAt: timestamp("uploaded_at").notNull().defaultNow(),
  reviewedAt: timestamp("reviewed_at"),
  reviewNote: text("review_note"),
  status: text("status").notNull().default("pending"), // "pending" | "accepted" | "rejected"
});

// ─── Appointments ───────────────────────────────────────────────────────────

export const appointments = pgTable("appointment", {
  id: text("id").primaryKey(),
  patientId: text("patient_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  doctorId: text("doctor_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  scheduledAt: timestamp("scheduled_at").notNull(),
  durationMinutes: integer("duration_minutes").notNull().default(30),
  type: text("type").notNull().default("video"), // "video" | "chat" | "in-person"
  status: text("status").notNull().default("pending"), // "pending" | "confirmed" | "cancelled" | "completed"
  reasonForVisit: text("reason_for_visit"),
  notes: text("notes"),
  meetingUrl: text("meeting_url"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// ─── Consultations (completed appointment sessions) ─────────────────────────

export const consultations = pgTable("consultation", {
  id: text("id").primaryKey(),
  appointmentId: text("appointment_id")
    .notNull()
    .references(() => appointments.id, { onDelete: "cascade" }),
  patientId: text("patient_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  doctorId: text("doctor_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  diagnosis: text("diagnosis"),
  notes: text("notes"),
  followUpDate: timestamp("follow_up_date"),
  recordingUrl: text("recording_url"),
  transcriptUrl: text("transcript_url"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// ─── Prescriptions ──────────────────────────────────────────────────────────

export const prescriptions = pgTable("prescription", {
  id: text("id").primaryKey(),
  patientId: text("patient_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  doctorId: text("doctor_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  consultationId: text("consultation_id")
    .references(() => consultations.id),
  medicationName: text("medication_name").notNull(),
  dosage: text("dosage").notNull(),
  frequency: text("frequency").notNull(),
  duration: text("duration"),
  instructions: text("instructions"),
  refillsAllowed: integer("refills_allowed").default(0),
  refillsUsed: integer("refills_used").default(0),
  issuedAt: timestamp("issued_at").notNull().defaultNow(),
  expiresAt: timestamp("expires_at"),
  status: text("status").notNull().default("active"), // "active" | "expired" | "refill_requested"
});

// ─── Health records ─────────────────────────────────────────────────────────

export const healthRecords = pgTable("health_record", {
  id: text("id").primaryKey(),
  patientId: text("patient_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  uploadedBy: text("uploaded_by")
    .notNull()
    .references(() => user.id),
  type: text("type").notNull(), // "lab" | "imaging" | "report" | "prescription" | "other"
  title: text("title").notNull(),
  description: text("description"),
  fileUrl: text("file_url").notNull(),
  fileSize: integer("file_size"),
  mimeType: text("mime_type"),
  recordDate: timestamp("record_date"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// ─── AI Insights ────────────────────────────────────────────────────────────

export const aiInsights = pgTable("ai_insight", {
  id: text("id").primaryKey(),
  patientId: text("patient_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  type: text("type").notNull(), // "reminder" | "summary" | "alert" | "prep"
  title: text("title").notNull(),
  content: text("content").notNull(),
  actionUrl: text("action_url"),
  priority: text("priority").notNull().default("medium"), // "low" | "medium" | "high"
  dismissed: boolean("dismissed").default(false),
  generatedAt: timestamp("generated_at").notNull().defaultNow(),
  expiresAt: timestamp("expires_at"),
});

// ─── Audit log (HIPAA compliance) ───────────────────────────────────────────

export const auditLogs = pgTable("audit_log", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  action: text("action").notNull(), // "view" | "create" | "update" | "delete" | "export" | "download"
  resource: text("resource").notNull(), // "health_record" | "prescription" | "appointment" | "consultation"
  resourceId: text("resource_id"),
  details: text("details"),
  ipAddress: text("ip_address"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// ─── CRM Leads ───────────────────────────────────────────────────────────────
export const crmLeads = pgTable("crm_lead", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email"),
  phone: text("phone"),
  company: text("company"),
  source: text("source").notNull().default("organic"), // "referral"|"ads"|"organic"|"demo"
  status: text("status").notNull().default("new"),     // "new"|"contacted"|"qualified"|"converted"|"lost"
  notes: text("notes"),
  assignedTo: text("assigned_to").references(() => user.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// ─── CRM Notes ───────────────────────────────────────────────────────────────
export const crmNotes = pgTable("crm_note", {
  id: text("id").primaryKey(),
  entityType: text("entity_type").notNull(), // "lead" | "user"
  entityId: text("entity_id").notNull(),
  authorId: text("author_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  content: text("content").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// ─── Support Tickets ─────────────────────────────────────────────────────────
export const supportTickets = pgTable("support_ticket", {
  id: text("id").primaryKey(),
  ticketNumber: text("ticket_number").notNull().unique(),
  submittedBy: text("submitted_by").notNull().references(() => user.id, { onDelete: "cascade" }),
  assignedTo: text("assigned_to").references(() => user.id, { onDelete: "set null" }),
  category: text("category").notNull().default("other"), // "complaint"|"report"|"billing"|"technical"|"other"
  priority: text("priority").notNull().default("medium"), // "low"|"medium"|"high"|"urgent"
  status: text("status").notNull().default("open"),       // "open"|"in_progress"|"resolved"|"closed"
  subject: text("subject").notNull(),
  description: text("description").notNull(),
  attachmentUrls: json("attachment_urls").$type<string[]>().default([]),
  relatedEntityType: text("related_entity_type"), // "appointment"|"doctor"|"prescription"|null
  relatedEntityId: text("related_entity_id"),
  resolvedAt: timestamp("resolved_at"),
  resolution: text("resolution"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// ─── Support Ticket Messages ──────────────────────────────────────────────────
export const supportTicketMessages = pgTable("support_ticket_message", {
  id: text("id").primaryKey(),
  ticketId: text("ticket_id").notNull().references(() => supportTickets.id, { onDelete: "cascade" }),
  authorId: text("author_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  content: text("content").notNull(),
  isInternal: boolean("is_internal").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// ─── Inferred TypeScript types ──────────────────────────────────────────────

export type User = typeof user.$inferSelect;
export type NewUser = typeof user.$inferInsert;
export type Session = typeof session.$inferSelect;
export type DoctorProfile = typeof doctorProfiles.$inferSelect;
export type DoctorVerificationDocument = typeof doctorVerificationDocuments.$inferSelect;
export type Appointment = typeof appointments.$inferSelect;
export type Consultation = typeof consultations.$inferSelect;
export type Prescription = typeof prescriptions.$inferSelect;
export type HealthRecord = typeof healthRecords.$inferSelect;
export type AiInsight = typeof aiInsights.$inferSelect;
export type AuditLog = typeof auditLogs.$inferSelect;
export type CrmLead = typeof crmLeads.$inferSelect;
export type NewCrmLead = typeof crmLeads.$inferInsert;
export type CrmNote = typeof crmNotes.$inferSelect;
export type NewCrmNote = typeof crmNotes.$inferInsert;
export type SupportTicket = typeof supportTickets.$inferSelect;
export type NewSupportTicket = typeof supportTickets.$inferInsert;
export type SupportTicketMessage = typeof supportTicketMessages.$inferSelect;
export type NewSupportTicketMessage = typeof supportTicketMessages.$inferInsert;

// ─── Doctor Subscriptions (Stripe) ───────────────────────────────────────────

export const doctorSubscriptions = pgTable("doctor_subscription", {
  id: text("id").primaryKey(),
  doctorId: text("doctor_id")
    .notNull()
    .unique()
    .references(() => user.id, { onDelete: "cascade" }),
  stripeCustomerId: text("stripe_customer_id").notNull().unique(),
  stripeSubscriptionId: text("stripe_subscription_id").notNull().unique(),
  stripePriceId: text("stripe_price_id").notNull(),
  planInterval: text("plan_interval").notNull(), // "monthly" | "annual"
  status: text("status").notNull(),
  // "trialing" | "active" | "past_due" | "cancelled" | "unpaid"
  trialEndsAt: timestamp("trial_ends_at"),
  currentPeriodStart: timestamp("current_period_start"),
  currentPeriodEnd: timestamp("current_period_end"),
  cancelAtPeriodEnd: boolean("cancel_at_period_end").notNull().default(false),
  cancelledAt: timestamp("cancelled_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// ─── Consultation Payments (Stripe) ──────────────────────────────────────────

export const consultationPayments = pgTable("consultation_payment", {
  id: text("id").primaryKey(),
  appointmentId: text("appointment_id")
    .notNull()
    .unique()
    .references(() => appointments.id, { onDelete: "cascade" }),
  patientId: text("patient_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  stripeCustomerId: text("stripe_customer_id").notNull(),
  stripeCheckoutSessionId: text("stripe_checkout_session_id").unique(),
  stripePaymentIntentId: text("stripe_payment_intent_id").unique(),
  amount: numeric("amount", { precision: 10, scale: 2 }).notNull(),
  currency: text("currency").notNull().default("usd"),
  status: text("status").notNull().default("pending"),
  // "pending" | "succeeded" | "failed" | "refunded"
  refundAmount: numeric("refund_amount", { precision: 10, scale: 2 }),
  refundReason: text("refund_reason"),
  // "doctor_cancelled" | "patient_cancelled" | "admin_override"
  stripeRefundId: text("stripe_refund_id").unique(),
  refundedAt: timestamp("refunded_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// ─── Stripe inferred types ────────────────────────────────────────────────────

export type DoctorSubscription = typeof doctorSubscriptions.$inferSelect;
export type NewDoctorSubscription = typeof doctorSubscriptions.$inferInsert;
export type ConsultationPayment = typeof consultationPayments.$inferSelect;
export type NewConsultationPayment = typeof consultationPayments.$inferInsert;
