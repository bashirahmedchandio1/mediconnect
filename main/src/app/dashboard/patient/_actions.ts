"use server";

import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import {
  appointments,
  consultations,
  prescriptions,
  healthRecords,
  doctorProfiles,
  aiInsights,
  auditLogs,
  user,
} from "@/lib/db/schema";
import { eq, and, desc, gte, lte, or, ilike, sql, asc } from "drizzle-orm";
import { headers } from "next/headers";
import { v4 as uuid } from "uuid";
import { revalidatePath } from "next/cache";

// ─── Helpers ────────────────────────────────────────────────────────────────

async function getPatientSession() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) throw new Error("Not authenticated");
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

// ─── Dashboard overview data ────────────────────────────────────────────────

export async function getPatientOverview() {
  const session = await getPatientSession();
  const patientId = session.user.id;

  const now = new Date();

  const [
    totalConsultations,
    upcomingAppointments,
    activePrescriptions,
    recentAppointments,
    recentRx,
    suggestedDocs,
    insights,
  ] = await Promise.all([
    db
      .select({ count: sql<number>`count(*)` })
      .from(consultations)
      .where(eq(consultations.patientId, patientId)),
    db
      .select({ count: sql<number>`count(*)` })
      .from(appointments)
      .where(
        and(
          eq(appointments.patientId, patientId),
          gte(appointments.scheduledAt, now),
          or(
            eq(appointments.status, "pending"),
            eq(appointments.status, "confirmed")
          )
        )
      ),
    db
      .select({ count: sql<number>`count(*)` })
      .from(prescriptions)
      .where(
        and(
          eq(prescriptions.patientId, patientId),
          eq(prescriptions.status, "active")
        )
      ),
    // Next 3 upcoming appointments with doctor info
    db
      .select({
        id: appointments.id,
        scheduledAt: appointments.scheduledAt,
        durationMinutes: appointments.durationMinutes,
        type: appointments.type,
        status: appointments.status,
        reasonForVisit: appointments.reasonForVisit,
        doctorName: user.name,
        doctorImage: user.image,
        specialty: doctorProfiles.specialty,
      })
      .from(appointments)
      .leftJoin(user, eq(appointments.doctorId, user.id))
      .leftJoin(doctorProfiles, eq(appointments.doctorId, doctorProfiles.userId))
      .where(
        and(
          eq(appointments.patientId, patientId),
          gte(appointments.scheduledAt, now),
          or(
            eq(appointments.status, "pending"),
            eq(appointments.status, "confirmed")
          )
        )
      )
      .orderBy(asc(appointments.scheduledAt))
      .limit(3),
    // Recent prescriptions
    db
      .select({
        id: prescriptions.id,
        medicationName: prescriptions.medicationName,
        dosage: prescriptions.dosage,
        frequency: prescriptions.frequency,
        status: prescriptions.status,
        refillsAllowed: prescriptions.refillsAllowed,
        refillsUsed: prescriptions.refillsUsed,
        issuedAt: prescriptions.issuedAt,
        expiresAt: prescriptions.expiresAt,
        doctorName: user.name,
      })
      .from(prescriptions)
      .leftJoin(user, eq(prescriptions.doctorId, user.id))
      .where(eq(prescriptions.patientId, patientId))
      .orderBy(desc(prescriptions.issuedAt))
      .limit(3),
    // Suggested doctors (top rated, available)
    db
      .select({
        userId: doctorProfiles.userId,
        specialty: doctorProfiles.specialty,
        rating: doctorProfiles.rating,
        reviewCount: doctorProfiles.reviewCount,
        consultationFee: doctorProfiles.consultationFee,
        name: user.name,
        image: user.image,
      })
      .from(doctorProfiles)
      .leftJoin(user, eq(doctorProfiles.userId, user.id))
      .orderBy(desc(doctorProfiles.rating))
      .limit(3),
    // Active AI insights
    db
      .select()
      .from(aiInsights)
      .where(
        and(
          eq(aiInsights.patientId, patientId),
          eq(aiInsights.dismissed, false)
        )
      )
      .orderBy(desc(aiInsights.generatedAt))
      .limit(3),
  ]);

  return {
    stats: {
      totalConsultations: Number(totalConsultations[0]?.count ?? 0),
      upcomingAppointments: Number(upcomingAppointments[0]?.count ?? 0),
      activePrescriptions: Number(activePrescriptions[0]?.count ?? 0),
    },
    recentAppointments,
    recentPrescriptions: recentRx,
    suggestedDoctors: suggestedDocs,
    insights,
  };
}

// ─── Appointments ───────────────────────────────────────────────────────────

export async function getPatientAppointments(
  status?: string,
  upcoming?: boolean
) {
  const session = await getPatientSession();
  const patientId = session.user.id;
  const now = new Date();

  const conditions = [eq(appointments.patientId, patientId)];
  if (status) conditions.push(eq(appointments.status, status));
  if (upcoming) conditions.push(gte(appointments.scheduledAt, now));

  const results = await db
    .select({
      id: appointments.id,
      scheduledAt: appointments.scheduledAt,
      durationMinutes: appointments.durationMinutes,
      type: appointments.type,
      status: appointments.status,
      reasonForVisit: appointments.reasonForVisit,
      notes: appointments.notes,
      meetingUrl: appointments.meetingUrl,
      doctorName: user.name,
      doctorImage: user.image,
      specialty: doctorProfiles.specialty,
      createdAt: appointments.createdAt,
    })
    .from(appointments)
    .leftJoin(user, eq(appointments.doctorId, user.id))
    .leftJoin(doctorProfiles, eq(appointments.doctorId, doctorProfiles.userId))
    .where(and(...conditions))
    .orderBy(desc(appointments.scheduledAt));

  return results;
}

export async function getAppointmentById(id: string) {
  const session = await getPatientSession();

  const [result] = await db
    .select({
      id: appointments.id,
      scheduledAt: appointments.scheduledAt,
      durationMinutes: appointments.durationMinutes,
      type: appointments.type,
      status: appointments.status,
      reasonForVisit: appointments.reasonForVisit,
      notes: appointments.notes,
      meetingUrl: appointments.meetingUrl,
      doctorId: appointments.doctorId,
      doctorName: user.name,
      doctorImage: user.image,
      specialty: doctorProfiles.specialty,
      createdAt: appointments.createdAt,
    })
    .from(appointments)
    .leftJoin(user, eq(appointments.doctorId, user.id))
    .leftJoin(doctorProfiles, eq(appointments.doctorId, doctorProfiles.userId))
    .where(
      and(
        eq(appointments.id, id),
        eq(appointments.patientId, session.user.id)
      )
    );

  if (result) {
    await logAudit(session.user.id, "view", "appointment", id);
  }
  return result ?? null;
}

export async function createAppointment(data: {
  doctorId: string;
  scheduledAt: Date;
  type: "video" | "chat" | "in-person";
  reasonForVisit?: string;
  durationMinutes?: number;
}) {
  const session = await getPatientSession();
  const id = uuid();

  await db.insert(appointments).values({
    id,
    patientId: session.user.id,
    doctorId: data.doctorId,
    scheduledAt: data.scheduledAt,
    type: data.type,
    reasonForVisit: data.reasonForVisit,
    durationMinutes: data.durationMinutes ?? 30,
    status: "pending_payment",
  });

  await logAudit(session.user.id, "create", "appointment", id);
  revalidatePath("/dashboard/patient");
  revalidatePath("/dashboard/patient/appointments");
  return id;
}

export async function cancelAppointment(id: string) {
  const session = await getPatientSession();

  await db
    .update(appointments)
    .set({ status: "cancelled", updatedAt: new Date() })
    .where(
      and(eq(appointments.id, id), eq(appointments.patientId, session.user.id))
    );

  await logAudit(session.user.id, "update", "appointment", id, "cancelled");
  revalidatePath("/dashboard/patient");
  revalidatePath("/dashboard/patient/appointments");
}

export async function rescheduleAppointment(
  id: string,
  newScheduledAt: Date
) {
  const session = await getPatientSession();

  await db
    .update(appointments)
    .set({ scheduledAt: newScheduledAt, status: "pending", updatedAt: new Date() })
    .where(
      and(eq(appointments.id, id), eq(appointments.patientId, session.user.id))
    );

  await logAudit(session.user.id, "update", "appointment", id, "rescheduled");
  revalidatePath("/dashboard/patient");
  revalidatePath("/dashboard/patient/appointments");
}

// ─── Doctors ────────────────────────────────────────────────────────────────

export async function searchDoctors(filters?: {
  specialty?: string;
  search?: string;
  minRating?: number;
}) {
  const conditions = [];

  if (filters?.specialty) {
    conditions.push(eq(doctorProfiles.specialty, filters.specialty));
  }
  if (filters?.search) {
    conditions.push(
      or(
        ilike(user.name, `%${filters.search}%`),
        ilike(doctorProfiles.specialty, `%${filters.search}%`)
      )!
    );
  }
  if (filters?.minRating) {
    conditions.push(
      gte(doctorProfiles.rating, String(filters.minRating))
    );
  }

  const results = await db
    .select({
      userId: doctorProfiles.userId,
      specialty: doctorProfiles.specialty,
      bio: doctorProfiles.bio,
      yearsExperience: doctorProfiles.yearsExperience,
      languages: doctorProfiles.languages,
      consultationFee: doctorProfiles.consultationFee,
      rating: doctorProfiles.rating,
      reviewCount: doctorProfiles.reviewCount,
      availabilityJson: doctorProfiles.availabilityJson,
      name: user.name,
      image: user.image,
    })
    .from(doctorProfiles)
    .leftJoin(user, eq(doctorProfiles.userId, user.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(doctorProfiles.rating));

  return results;
}

export async function getDoctorProfile(doctorUserId: string) {
  const [result] = await db
    .select({
      userId: doctorProfiles.userId,
      specialty: doctorProfiles.specialty,
      bio: doctorProfiles.bio,
      yearsExperience: doctorProfiles.yearsExperience,
      languages: doctorProfiles.languages,
      consultationFee: doctorProfiles.consultationFee,
      rating: doctorProfiles.rating,
      reviewCount: doctorProfiles.reviewCount,
      availabilityJson: doctorProfiles.availabilityJson,
      name: user.name,
      image: user.image,
      email: user.email,
    })
    .from(doctorProfiles)
    .leftJoin(user, eq(doctorProfiles.userId, user.id))
    .where(eq(doctorProfiles.userId, doctorUserId));

  return result ?? null;
}

export async function getDoctorSpecialties() {
  const results = await db
    .selectDistinct({ specialty: doctorProfiles.specialty })
    .from(doctorProfiles)
    .orderBy(doctorProfiles.specialty);

  return results.map((r) => r.specialty);
}

// ─── Prescriptions ──────────────────────────────────────────────────────────

export async function getPatientPrescriptions(status?: string) {
  const session = await getPatientSession();
  const conditions = [eq(prescriptions.patientId, session.user.id)];
  if (status) conditions.push(eq(prescriptions.status, status));

  const results = await db
    .select({
      id: prescriptions.id,
      medicationName: prescriptions.medicationName,
      dosage: prescriptions.dosage,
      frequency: prescriptions.frequency,
      duration: prescriptions.duration,
      instructions: prescriptions.instructions,
      refillsAllowed: prescriptions.refillsAllowed,
      refillsUsed: prescriptions.refillsUsed,
      issuedAt: prescriptions.issuedAt,
      expiresAt: prescriptions.expiresAt,
      status: prescriptions.status,
      doctorName: user.name,
    })
    .from(prescriptions)
    .leftJoin(user, eq(prescriptions.doctorId, user.id))
    .where(and(...conditions))
    .orderBy(desc(prescriptions.issuedAt));

  return results;
}

export async function requestRefill(prescriptionId: string) {
  const session = await getPatientSession();

  const [rx] = await db
    .select()
    .from(prescriptions)
    .where(
      and(
        eq(prescriptions.id, prescriptionId),
        eq(prescriptions.patientId, session.user.id)
      )
    );

  if (!rx) throw new Error("Prescription not found");
  if ((rx.refillsUsed ?? 0) >= (rx.refillsAllowed ?? 0)) {
    throw new Error("No refills remaining");
  }

  await db
    .update(prescriptions)
    .set({ status: "refill_requested" })
    .where(eq(prescriptions.id, prescriptionId));

  await logAudit(
    session.user.id,
    "update",
    "prescription",
    prescriptionId,
    "refill_requested"
  );
  revalidatePath("/dashboard/patient/prescriptions");
}

// ─── Health Records ─────────────────────────────────────────────────────────

export async function getPatientHealthRecords(type?: string) {
  const session = await getPatientSession();
  const conditions = [eq(healthRecords.patientId, session.user.id)];
  if (type) conditions.push(eq(healthRecords.type, type));

  const results = await db
    .select()
    .from(healthRecords)
    .where(and(...conditions))
    .orderBy(desc(healthRecords.createdAt));

  await logAudit(session.user.id, "view", "health_record");
  return results;
}

export async function createHealthRecord(data: {
  type: string;
  title: string;
  description?: string;
  fileUrl: string;
  fileSize?: number;
  mimeType?: string;
  recordDate?: Date;
}) {
  const session = await getPatientSession();
  const id = uuid();

  await db.insert(healthRecords).values({
    id,
    patientId: session.user.id,
    uploadedBy: session.user.id,
    type: data.type,
    title: data.title,
    description: data.description,
    fileUrl: data.fileUrl,
    fileSize: data.fileSize,
    mimeType: data.mimeType,
    recordDate: data.recordDate,
  });

  await logAudit(session.user.id, "create", "health_record", id);
  revalidatePath("/dashboard/patient/health-records");
  return id;
}

export async function deleteHealthRecord(id: string) {
  const session = await getPatientSession();

  await db
    .delete(healthRecords)
    .where(
      and(
        eq(healthRecords.id, id),
        eq(healthRecords.patientId, session.user.id)
      )
    );

  await logAudit(session.user.id, "delete", "health_record", id);
  revalidatePath("/dashboard/patient/health-records");
}

// ─── Consultations ──────────────────────────────────────────────────────────

export async function getPatientConsultations() {
  const session = await getPatientSession();

  const results = await db
    .select({
      id: consultations.id,
      diagnosis: consultations.diagnosis,
      notes: consultations.notes,
      followUpDate: consultations.followUpDate,
      createdAt: consultations.createdAt,
      appointmentId: consultations.appointmentId,
      doctorName: user.name,
      doctorImage: user.image,
      specialty: doctorProfiles.specialty,
      appointmentType: appointments.type,
      scheduledAt: appointments.scheduledAt,
    })
    .from(consultations)
    .leftJoin(user, eq(consultations.doctorId, user.id))
    .leftJoin(doctorProfiles, eq(consultations.doctorId, doctorProfiles.userId))
    .leftJoin(appointments, eq(consultations.appointmentId, appointments.id))
    .where(eq(consultations.patientId, session.user.id))
    .orderBy(desc(consultations.createdAt));

  return results;
}

export async function getConsultationById(id: string) {
  const session = await getPatientSession();

  const [result] = await db
    .select({
      id: consultations.id,
      diagnosis: consultations.diagnosis,
      notes: consultations.notes,
      followUpDate: consultations.followUpDate,
      recordingUrl: consultations.recordingUrl,
      transcriptUrl: consultations.transcriptUrl,
      createdAt: consultations.createdAt,
      doctorName: user.name,
      doctorImage: user.image,
      specialty: doctorProfiles.specialty,
      appointmentType: appointments.type,
      scheduledAt: appointments.scheduledAt,
      reasonForVisit: appointments.reasonForVisit,
    })
    .from(consultations)
    .leftJoin(user, eq(consultations.doctorId, user.id))
    .leftJoin(doctorProfiles, eq(consultations.doctorId, doctorProfiles.userId))
    .leftJoin(appointments, eq(consultations.appointmentId, appointments.id))
    .where(
      and(
        eq(consultations.id, id),
        eq(consultations.patientId, session.user.id)
      )
    );

  if (result) {
    await logAudit(session.user.id, "view", "consultation", id);
  }
  return result ?? null;
}

// ─── AI Insights ────────────────────────────────────────────────────────────

export async function getPatientInsights() {
  const session = await getPatientSession();

  return db
    .select()
    .from(aiInsights)
    .where(
      and(
        eq(aiInsights.patientId, session.user.id),
        eq(aiInsights.dismissed, false)
      )
    )
    .orderBy(desc(aiInsights.generatedAt));
}

export async function dismissInsight(id: string) {
  const session = await getPatientSession();

  await db
    .update(aiInsights)
    .set({ dismissed: true })
    .where(
      and(
        eq(aiInsights.id, id),
        eq(aiInsights.patientId, session.user.id)
      )
    );

  revalidatePath("/dashboard/patient");
}

// ─── Profile / Data Export ──────────────────────────────────────────────────

export async function getPatientProfile() {
  const session = await getPatientSession();

  const [profile] = await db
    .select()
    .from(user)
    .where(eq(user.id, session.user.id));

  return profile ?? null;
}

export async function exportPatientData() {
  const session = await getPatientSession();
  const patientId = session.user.id;

  const [profile, appts, rxs, records, consults, insights] =
    await Promise.all([
      db.select().from(user).where(eq(user.id, patientId)),
      db
        .select()
        .from(appointments)
        .where(eq(appointments.patientId, patientId)),
      db
        .select()
        .from(prescriptions)
        .where(eq(prescriptions.patientId, patientId)),
      db
        .select()
        .from(healthRecords)
        .where(eq(healthRecords.patientId, patientId)),
      db
        .select()
        .from(consultations)
        .where(eq(consultations.patientId, patientId)),
      db
        .select()
        .from(aiInsights)
        .where(eq(aiInsights.patientId, patientId)),
    ]);

  await logAudit(patientId, "export", "patient_data");

  return {
    exportedAt: new Date().toISOString(),
    profile: profile[0],
    appointments: appts,
    prescriptions: rxs,
    healthRecords: records,
    consultations: consults,
    aiInsights: insights,
  };
}
