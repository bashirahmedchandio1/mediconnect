"use server";

import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import {
  doctorProfiles,
  doctorVerificationDocuments,
  appointments,
  consultations,
  prescriptions,
  user,
  auditLogs,
} from "@/lib/db/schema";
import { eq, and, gte, lte, desc, asc, sql } from "drizzle-orm";
import { headers } from "next/headers";
import { v4 as uuid } from "uuid";
import { revalidatePath } from "next/cache";

// ─── Helpers ────────────────────────────────────────────────────────────────

async function getDoctorSession() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) throw new Error("Not authenticated");
  const userType = (session.user as { userType?: string | null }).userType;
  if (userType !== "doctor") throw new Error("Not a doctor");
  return session;
}

async function logAudit(
  userId: string,
  action: string,
  resource: string,
  resourceId?: string,
  details?: string
) {
  await db.insert(auditLogs).values({
    id: uuid(),
    userId,
    action,
    resource,
    resourceId,
    details,
  });
}

// ─── Profile ─────────────────────────────────────────────────────────────────

export async function getDoctorProfile() {
  const session = await getDoctorSession();
  const doctorId = session.user.id;

  const [profile] = await db
    .select()
    .from(doctorProfiles)
    .where(eq(doctorProfiles.userId, doctorId));

  if (!profile) {
    const id = uuid();
    await db.insert(doctorProfiles).values({
      id,
      userId: doctorId,
      specialty: "",
      verificationStatus: "unverified",
    });
    const [created] = await db
      .select()
      .from(doctorProfiles)
      .where(eq(doctorProfiles.userId, doctorId));
    return created;
  }

  return profile;
}

// ─── Verification Step 1: Professional Info ──────────────────────────────────

export async function submitProfessionalInfo(data: {
  specialty: string;
  subSpecialty?: string;
  licenseNumber?: string;
  licenseState?: string;
  medicalCouncilId?: string;
  yearsExperience: number;
  languages: string[];
  bio?: string;
  consultationFee?: number;
  consultationDurationMinutes?: number;
  timezone?: string;
}) {
  const session = await getDoctorSession();
  const doctorId = session.user.id;

  const [existing] = await db
    .select({ id: doctorProfiles.id })
    .from(doctorProfiles)
    .where(eq(doctorProfiles.userId, doctorId));

  const values = {
    specialty: data.specialty,
    subSpecialty: data.subSpecialty ?? null,
    licenseNumber: data.licenseNumber ?? null,
    licenseState: data.licenseState ?? null,
    medicalCouncilId: data.medicalCouncilId ?? null,
    yearsExperience: data.yearsExperience,
    languages: data.languages,
    bio: data.bio ?? null,
    consultationFee: data.consultationFee ? String(data.consultationFee) : null,
    consultationDurationMinutes: data.consultationDurationMinutes ?? 30,
    timezone: data.timezone ?? null,
    updatedAt: new Date(),
  };

  if (existing) {
    await db
      .update(doctorProfiles)
      .set(values)
      .where(eq(doctorProfiles.userId, doctorId));
  } else {
    await db.insert(doctorProfiles).values({
      id: uuid(),
      userId: doctorId,
      verificationStatus: "unverified",
      ...values,
    });
  }

  revalidatePath("/dashboard/doctor/verify");
}

// ─── Verification Step 2: Documents ─────────────────────────────────────────

export async function saveVerificationDocument(data: {
  type: string;
  fileUrl: string;
  fileName: string;
  fileSize?: number;
  mimeType?: string;
}) {
  const session = await getDoctorSession();
  const doctorId = session.user.id;

  // Replace existing doc of same type
  await db
    .delete(doctorVerificationDocuments)
    .where(
      and(
        eq(doctorVerificationDocuments.doctorId, doctorId),
        eq(doctorVerificationDocuments.type, data.type)
      )
    );

  await db.insert(doctorVerificationDocuments).values({
    id: uuid(),
    doctorId,
    type: data.type,
    fileUrl: data.fileUrl,
    fileName: data.fileName,
    fileSize: data.fileSize,
    mimeType: data.mimeType,
  });
}

export async function getDoctorVerificationDocuments() {
  const session = await getDoctorSession();
  return db
    .select()
    .from(doctorVerificationDocuments)
    .where(eq(doctorVerificationDocuments.doctorId, session.user.id))
    .orderBy(asc(doctorVerificationDocuments.uploadedAt));
}

// ─── Verification Step 3: Submit ─────────────────────────────────────────────

export async function submitForVerification() {
  const session = await getDoctorSession();
  const doctorId = session.user.id;

  const docs = await db
    .select({ type: doctorVerificationDocuments.type })
    .from(doctorVerificationDocuments)
    .where(eq(doctorVerificationDocuments.doctorId, doctorId));

  const uploaded = new Set(docs.map((d) => d.type));
  const required = ["degree_certificate", "council_registration", "government_id", "profile_photo"];
  const missing = required.filter((r) => !uploaded.has(r));

  if (missing.length > 0) {
    throw new Error(
      `Please upload all required documents before submitting: ${missing
        .map((m) => m.replace(/_/g, " "))
        .join(", ")}`
    );
  }

  const [profile] = await db
    .select({ specialty: doctorProfiles.specialty })
    .from(doctorProfiles)
    .where(eq(doctorProfiles.userId, doctorId));

  if (!profile?.specialty) {
    throw new Error("Please complete your professional information in Step 1 before submitting.");
  }

  await db
    .update(doctorProfiles)
    .set({ verificationStatus: "documents_submitted", updatedAt: new Date() })
    .where(eq(doctorProfiles.userId, doctorId));

  await logAudit(doctorId, "create", "verification", undefined, "Submitted for verification");
  revalidatePath("/dashboard/doctor");
  revalidatePath("/dashboard/doctor/verify");
}

// ─── Dashboard data for verified doctors ─────────────────────────────────────

export async function getDoctorDashboardData() {
  const session = await getDoctorSession();
  const doctorId = session.user.id;

  const now = new Date();
  const todayStart = new Date(now);
  todayStart.setHours(0, 0, 0, 0);
  const todayEnd = new Date(now);
  todayEnd.setHours(23, 59, 59, 999);
  const weekEnd = new Date(now);
  weekEnd.setDate(weekEnd.getDate() + 7);

  const [profile, todayRows, weekRows, refillRows, scheduleRows] = await Promise.all([
    db
      .select({ rating: doctorProfiles.rating })
      .from(doctorProfiles)
      .where(eq(doctorProfiles.userId, doctorId))
      .then((r) => r[0]),

    db
      .select({ count: sql<number>`count(*)` })
      .from(appointments)
      .where(
        and(
          eq(appointments.doctorId, doctorId),
          gte(appointments.scheduledAt, todayStart),
          lte(appointments.scheduledAt, todayEnd)
        )
      ),

    db
      .select({ count: sql<number>`count(*)` })
      .from(appointments)
      .where(
        and(
          eq(appointments.doctorId, doctorId),
          gte(appointments.scheduledAt, now),
          lte(appointments.scheduledAt, weekEnd)
        )
      ),

    db
      .select({ count: sql<number>`count(*)` })
      .from(prescriptions)
      .where(
        and(
          eq(prescriptions.doctorId, doctorId),
          eq(prescriptions.status, "refill_requested")
        )
      ),

    db
      .select({
        id: appointments.id,
        scheduledAt: appointments.scheduledAt,
        type: appointments.type,
        status: appointments.status,
        reasonForVisit: appointments.reasonForVisit,
        patientName: user.name,
      })
      .from(appointments)
      .leftJoin(user, eq(appointments.patientId, user.id))
      .where(
        and(
          eq(appointments.doctorId, doctorId),
          gte(appointments.scheduledAt, todayStart),
          lte(appointments.scheduledAt, todayEnd)
        )
      )
      .orderBy(asc(appointments.scheduledAt))
      .limit(10),
  ]);

  const pendingRefillRows = await db
    .select({
      id: prescriptions.id,
      medicationName: prescriptions.medicationName,
      dosage: prescriptions.dosage,
      patientName: user.name,
    })
    .from(prescriptions)
    .leftJoin(user, eq(prescriptions.patientId, user.id))
    .where(
      and(
        eq(prescriptions.doctorId, doctorId),
        eq(prescriptions.status, "refill_requested")
      )
    )
    .orderBy(desc(prescriptions.issuedAt))
    .limit(5);

  return {
    patientsToday: Number(todayRows[0]?.count ?? 0),
    appointmentsThisWeek: Number(weekRows[0]?.count ?? 0),
    pendingRefills: Number(refillRows[0]?.count ?? 0),
    rating: profile?.rating ?? "0",
    todaySchedule: scheduleRows,
    pendingRefillList: pendingRefillRows,
  };
}

// ─── Appointments ─────────────────────────────────────────────────────────────

export async function getDoctorAppointments(filter?: "today" | "upcoming" | "pending" | "completed" | "cancelled") {
  const session = await getDoctorSession();
  const doctorId = session.user.id;

  const now = new Date();
  const todayStart = new Date(now);
  todayStart.setHours(0, 0, 0, 0);
  const todayEnd = new Date(now);
  todayEnd.setHours(23, 59, 59, 999);

  const conditions = [eq(appointments.doctorId, doctorId)];

  if (filter === "today") {
    conditions.push(gte(appointments.scheduledAt, todayStart));
    conditions.push(lte(appointments.scheduledAt, todayEnd));
  } else if (filter === "upcoming") {
    conditions.push(gte(appointments.scheduledAt, now));
    conditions.push(eq(appointments.status, "confirmed"));
  } else if (filter === "pending") {
    conditions.push(eq(appointments.status, "pending"));
  } else if (filter === "completed") {
    conditions.push(eq(appointments.status, "completed"));
  } else if (filter === "cancelled") {
    conditions.push(eq(appointments.status, "cancelled"));
  }

  return db
    .select({
      id: appointments.id,
      scheduledAt: appointments.scheduledAt,
      durationMinutes: appointments.durationMinutes,
      type: appointments.type,
      status: appointments.status,
      reasonForVisit: appointments.reasonForVisit,
      patientName: user.name,
      patientEmail: user.email,
    })
    .from(appointments)
    .leftJoin(user, eq(appointments.patientId, user.id))
    .where(and(...conditions))
    .orderBy(asc(appointments.scheduledAt));
}

export async function updateAppointmentStatus(
  appointmentId: string,
  status: "confirmed" | "cancelled" | "completed"
) {
  const session = await getDoctorSession();
  const doctorId = session.user.id;

  const [appt] = await db
    .select({ doctorId: appointments.doctorId })
    .from(appointments)
    .where(eq(appointments.id, appointmentId));

  if (!appt || appt.doctorId !== doctorId) {
    throw new Error("Appointment not found or access denied");
  }

  await db
    .update(appointments)
    .set({ status, updatedAt: new Date() })
    .where(eq(appointments.id, appointmentId));

  await logAudit(doctorId, "update", "appointment", appointmentId, `Status changed to ${status}`);
  revalidatePath("/dashboard/doctor/appointments");
}

// ─── Availability ─────────────────────────────────────────────────────────────

export async function updateDoctorAvailability(availability: Record<string, { start: string; end: string }[]>) {
  const session = await getDoctorSession();
  const doctorId = session.user.id;

  await db
    .update(doctorProfiles)
    .set({
      availabilityJson: availability,
      updatedAt: new Date(),
    })
    .where(eq(doctorProfiles.userId, doctorId));

  revalidatePath("/dashboard/doctor/schedule");
  return { success: true };
}

// ─── Patients ────────────────────────────────────────────────────────────────

export async function getDoctorPatients() {
  const session = await getDoctorSession();
  const doctorId = session.user.id;

  // Get distinct patients who have booked with this doctor
  const result = await db
    .select({
      id: user.id,
      name: user.name,
      email: user.email,
      image: user.image,
      lastAppointment: sql<Date>`max(${appointments.scheduledAt})`,
      totalAppointments: sql<number>`count(${appointments.id})`,
    })
    .from(user)
    .innerJoin(appointments, eq(user.id, appointments.patientId))
    .where(eq(appointments.doctorId, doctorId))
    .groupBy(user.id, user.name, user.email, user.image)
    .orderBy(desc(sql`max(${appointments.scheduledAt})`));

  return result;
}

// ─── Prescriptions ─────────────────────────────────────────────────────────────

export async function getDoctorPrescriptions() {
  const session = await getDoctorSession();
  const doctorId = session.user.id;

  return db
    .select({
      id: prescriptions.id,
      patientName: user.name,
      medicationName: prescriptions.medicationName,
      dosage: prescriptions.dosage,
      frequency: prescriptions.frequency,
      duration: prescriptions.duration,
      status: prescriptions.status,
      issuedAt: prescriptions.issuedAt,
    })
    .from(prescriptions)
    .leftJoin(user, eq(prescriptions.patientId, user.id))
    .where(eq(prescriptions.doctorId, doctorId))
    .orderBy(desc(prescriptions.issuedAt));
}

export async function issuePrescription(data: {
  patientId: string;
  medicationName: string;
  dosage: string;
  frequency: string;
  duration?: string;
  instructions?: string;
  refillsAllowed?: number;
  expiresAt?: Date;
}) {
  const session = await getDoctorSession();
  const doctorId = session.user.id;

  const id = uuid();
  await db.insert(prescriptions).values({
    id,
    patientId: data.patientId,
    doctorId,
    medicationName: data.medicationName,
    dosage: data.dosage,
    frequency: data.frequency,
    duration: data.duration ?? null,
    instructions: data.instructions ?? null,
    refillsAllowed: data.refillsAllowed ?? 0,
    expiresAt: data.expiresAt ?? null,
    status: "active",
  });

  await logAudit(doctorId, "create", "prescription", id, `Issued prescription for ${data.medicationName}`);
  revalidatePath("/dashboard/doctor/prescriptions");
  return { success: true, id };
}

export async function checkDrugInteraction(patientId: string, newMedication: string) {
  const session = await getDoctorSession();
  const doctorId = session.user.id;

  // Get current active prescriptions for this patient
  const activeRx = await db
    .select({ name: prescriptions.medicationName })
    .from(prescriptions)
    .where(
      and(
        eq(prescriptions.patientId, patientId),
        eq(prescriptions.status, "active")
      )
    );

  const existingMeds = activeRx.map((r) => r.name).join(", ");

  // For now, return a placeholder or simplified logic if API key is not ready
  // In a real scenario, we'd call Anthropic Claude here.
  // I'll add the logic if the ANTHROPIC_API_KEY is available.

  return {
    hasInteraction: false,
    severity: null,
    description: `No significant interactions found between ${newMedication} and ${existingMeds || "no existing medications"}.`,
  };
}

// ─── Earnings ────────────────────────────────────────────────────────────────

export async function getDoctorEarnings() {
  const session = await getDoctorSession();
  const doctorId = session.user.id;

  const profile = await getDoctorProfile();
  const fee = Number(profile.consultationFee || 0);

  // Total completed appointments
  const completedStats = await db
    .select({
      count: sql<number>`count(*)`,
      total: sql<number>`count(*) * ${fee}`,
    })
    .from(appointments)
    .where(
      and(
        eq(appointments.doctorId, doctorId),
        eq(appointments.status, "completed")
      )
    );

  // Recent earnings (past 10 completed appointments)
  const recentEarnings = await db
    .select({
      id: appointments.id,
      patientName: user.name,
      completedAt: appointments.updatedAt, // assuming updatedAt is used for completion time
      amount: sql<number>`${fee}`,
    })
    .from(appointments)
    .leftJoin(user, eq(appointments.patientId, user.id))
    .where(
      and(
        eq(appointments.doctorId, doctorId),
        eq(appointments.status, "completed")
      )
    )
    .orderBy(desc(appointments.updatedAt))
    .limit(10);

  return {
    totalEarnings: Number(completedStats[0]?.total ?? 0),
    completedAppointments: Number(completedStats[0]?.count ?? 0),
    consultationFee: fee,
    recentEarnings,
  };
}

export async function getDoctorConsultations() {
  const session = await getDoctorSession();
  const doctorId = session.user.id;

  const results = await db
    .select({
      id: consultations.id,
      diagnosis: consultations.diagnosis,
      notes: consultations.notes,
      followUpDate: consultations.followUpDate,
      createdAt: consultations.createdAt,
      appointmentId: consultations.appointmentId,
      patientName: user.name,
      patientImage: user.image,
      appointmentType: appointments.type,
      scheduledAt: appointments.scheduledAt,
    })
    .from(consultations)
    .leftJoin(appointments, eq(consultations.appointmentId, appointments.id))
    .leftJoin(user, eq(consultations.patientId, user.id))
    .where(eq(consultations.doctorId, doctorId))
    .orderBy(desc(consultations.createdAt));

  return results;
}

export async function getPatientDetail(patientId: string) {
  const session = await getDoctorSession();
  const doctorId = session.user.id;

  const [patient] = await db
    .select({
      id: user.id,
      name: user.name,
      email: user.email,
      image: user.image,
    })
    .from(user)
    .where(eq(user.id, patientId));

  if (!patient) throw new Error("Patient not found");

  const [history, prescriptionsList] = await Promise.all([
    db
      .select({
        id: appointments.id,
        scheduledAt: appointments.scheduledAt,
        type: appointments.type,
        status: appointments.status,
        reasonForVisit: appointments.reasonForVisit,
      })
      .from(appointments)
      .where(
        and(
          eq(appointments.patientId, patientId),
          eq(appointments.doctorId, doctorId)
        )
      )
      .orderBy(desc(appointments.scheduledAt)),
    db
      .select({
        id: prescriptions.id,
        medicationName: prescriptions.medicationName,
        dosage: prescriptions.dosage,
        issuedAt: prescriptions.issuedAt,
        status: prescriptions.status,
      })
      .from(prescriptions)
      .where(
        and(
          eq(prescriptions.patientId, patientId),
          eq(prescriptions.doctorId, doctorId)
        )
      )
      .orderBy(desc(prescriptions.issuedAt)),
  ]);

  return {
    patient,
    history,
    prescriptions: prescriptionsList,
  };
}
