"use server";

import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import {
  doctorProfiles,
  doctorVerificationDocuments,
  user,
  auditLogs,
  crmLeads,
  crmNotes,
  supportTickets,
  supportTicketMessages,
  appointments,
  prescriptions,
  healthRecords,
} from "@/lib/db/schema";
import { eq, ne, desc, and, count, sql, gte, asc } from "drizzle-orm";
import { headers } from "next/headers";
import { v4 as uuid } from "uuid";
import { revalidatePath } from "next/cache";

// ─── Helpers ────────────────────────────────────────────────────────────────

async function getAdminSession() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) throw new Error("Not authenticated");
  if (session.user.role !== "admin") throw new Error("Not authorized");
  return session;
}

// ─── Verification queue ──────────────────────────────────────────────────────

export async function getPendingVerifications() {
  await getAdminSession();

  return db
    .select({
      profileId: doctorProfiles.id,
      userId: doctorProfiles.userId,
      specialty: doctorProfiles.specialty,
      licenseNumber: doctorProfiles.licenseNumber,
      verificationStatus: doctorProfiles.verificationStatus,
      rejectionReason: doctorProfiles.rejectionReason,
      updatedAt: doctorProfiles.updatedAt,
      createdAt: doctorProfiles.createdAt,
      name: user.name,
      email: user.email,
    })
    .from(doctorProfiles)
    .leftJoin(user, eq(doctorProfiles.userId, user.id))
    .where(ne(doctorProfiles.verificationStatus, "verified"))
    .orderBy(desc(doctorProfiles.updatedAt));
}

export async function getAllVerifications() {
  await getAdminSession();

  return db
    .select({
      profileId: doctorProfiles.id,
      userId: doctorProfiles.userId,
      specialty: doctorProfiles.specialty,
      licenseNumber: doctorProfiles.licenseNumber,
      verificationStatus: doctorProfiles.verificationStatus,
      rejectionReason: doctorProfiles.rejectionReason,
      verifiedAt: doctorProfiles.verifiedAt,
      updatedAt: doctorProfiles.updatedAt,
      createdAt: doctorProfiles.createdAt,
      name: user.name,
      email: user.email,
    })
    .from(doctorProfiles)
    .leftJoin(user, eq(doctorProfiles.userId, user.id))
    .orderBy(desc(doctorProfiles.updatedAt));
}

export async function getDoctorVerificationDetail(doctorUserId: string) {
  await getAdminSession();

  const [profile] = await db
    .select({
      profileId: doctorProfiles.id,
      userId: doctorProfiles.userId,
      specialty: doctorProfiles.specialty,
      subSpecialty: doctorProfiles.subSpecialty,
      licenseNumber: doctorProfiles.licenseNumber,
      licenseState: doctorProfiles.licenseState,
      medicalCouncilId: doctorProfiles.medicalCouncilId,
      yearsExperience: doctorProfiles.yearsExperience,
      bio: doctorProfiles.bio,
      languages: doctorProfiles.languages,
      consultationFee: doctorProfiles.consultationFee,
      verificationStatus: doctorProfiles.verificationStatus,
      rejectionReason: doctorProfiles.rejectionReason,
      verifiedAt: doctorProfiles.verifiedAt,
      createdAt: doctorProfiles.createdAt,
      updatedAt: doctorProfiles.updatedAt,
      name: user.name,
      email: user.email,
    })
    .from(doctorProfiles)
    .leftJoin(user, eq(doctorProfiles.userId, user.id))
    .where(eq(doctorProfiles.userId, doctorUserId));

  const documents = await db
    .select()
    .from(doctorVerificationDocuments)
    .where(eq(doctorVerificationDocuments.doctorId, doctorUserId))
    .orderBy(desc(doctorVerificationDocuments.uploadedAt));

  return { profile, documents };
}

// ─── Admin actions ───────────────────────────────────────────────────────────

export async function approveVerification(doctorUserId: string) {
  const session = await getAdminSession();

  await db
    .update(doctorProfiles)
    .set({
      verificationStatus: "verified",
      verifiedAt: new Date(),
      verifiedBy: session.user.id,
      rejectionReason: null,
      updatedAt: new Date(),
    })
    .where(eq(doctorProfiles.userId, doctorUserId));

  await db.insert(auditLogs).values({
    id: uuid(),
    userId: session.user.id,
    action: "update",
    resource: "doctor_verification",
    resourceId: doctorUserId,
    details: "Approved verification",
  });

  revalidatePath("/dashboard/admin/verifications");
  revalidatePath(`/dashboard/admin/verifications/${doctorUserId}`);
}

export async function rejectVerification(doctorUserId: string, reason: string) {
  const session = await getAdminSession();

  await db
    .update(doctorProfiles)
    .set({
      verificationStatus: "rejected",
      rejectionReason: reason,
      updatedAt: new Date(),
    })
    .where(eq(doctorProfiles.userId, doctorUserId));

  await db.insert(auditLogs).values({
    id: uuid(),
    userId: session.user.id,
    action: "update",
    resource: "doctor_verification",
    resourceId: doctorUserId,
    details: `Rejected: ${reason}`,
  });

  revalidatePath("/dashboard/admin/verifications");
  revalidatePath(`/dashboard/admin/verifications/${doctorUserId}`);
}

export async function requestMoreInfo(doctorUserId: string, message: string) {
  const session = await getAdminSession();

  await db
    .update(doctorProfiles)
    .set({
      verificationStatus: "under_review",
      rejectionReason: message,
      updatedAt: new Date(),
    })
    .where(eq(doctorProfiles.userId, doctorUserId));

  await db.insert(auditLogs).values({
    id: uuid(),
    userId: session.user.id,
    action: "update",
    resource: "doctor_verification",
    resourceId: doctorUserId,
    details: `Requested more info: ${message}`,
  });

  revalidatePath("/dashboard/admin/verifications");
  revalidatePath(`/dashboard/admin/verifications/${doctorUserId}`);
}

// ─── Doctor directory ────────────────────────────────────────────────────────

export async function getAllDoctors() {
  await getAdminSession();

  return db
    .select({
      // from user
      userId: user.id,
      name: user.name,
      email: user.email,
      image: user.image,
      banned: user.banned,
      createdAt: user.createdAt,
      // from doctorProfiles
      profileId: doctorProfiles.id,
      specialty: doctorProfiles.specialty,
      subSpecialty: doctorProfiles.subSpecialty,
      licenseNumber: doctorProfiles.licenseNumber,
      bio: doctorProfiles.bio,
      yearsExperience: doctorProfiles.yearsExperience,
      languages: doctorProfiles.languages,
      consultationFee: doctorProfiles.consultationFee,
      rating: doctorProfiles.rating,
      reviewCount: doctorProfiles.reviewCount,
      totalConsultations: doctorProfiles.totalConsultations,
      isAcceptingPatients: doctorProfiles.isAcceptingPatients,
      profilePhotoUrl: doctorProfiles.profilePhotoUrl,
      verificationStatus: doctorProfiles.verificationStatus,
    })
    .from(doctorProfiles)
    .innerJoin(user, eq(doctorProfiles.userId, user.id))
    .where(eq(user.userType, "doctor"))
    .orderBy(desc(doctorProfiles.createdAt));
}

export type DoctorDirectoryRow = Awaited<ReturnType<typeof getAllDoctors>>[number];

export async function suspendDoctor(doctorUserId: string) {
  const session = await getAdminSession();

  const [targetUser] = await db.select({ userType: user.userType }).from(user).where(eq(user.id, doctorUserId));
  if (!targetUser || targetUser.userType !== "doctor") throw new Error("Target user is not a doctor");

  await db
    .update(user)
    .set({ banned: true, updatedAt: new Date() })
    .where(eq(user.id, doctorUserId));

  await db.insert(auditLogs).values({
    id: uuid(),
    userId: session.user.id,
    action: "update",
    resource: "doctor_account",
    resourceId: doctorUserId,
    details: "Suspended doctor account",
  });

  revalidatePath("/dashboard/admin/doctors");
}

export async function reactivateDoctor(doctorUserId: string) {
  const session = await getAdminSession();

  const [targetUser] = await db.select({ userType: user.userType }).from(user).where(eq(user.id, doctorUserId));
  if (!targetUser || targetUser.userType !== "doctor") throw new Error("Target user is not a doctor");

  await db
    .update(user)
    .set({ banned: false, updatedAt: new Date() })
    .where(eq(user.id, doctorUserId));

  await db.insert(auditLogs).values({
    id: uuid(),
    userId: session.user.id,
    action: "update",
    resource: "doctor_account",
    resourceId: doctorUserId,
    details: "Reactivated doctor account",
  });

  revalidatePath("/dashboard/admin/doctors");
}

// ─── Patient directory ───────────────────────────────────────────────────────

export async function getAllPatients() {
  await getAdminSession();

  return db
    .select({
      userId: user.id,
      name: user.name,
      email: user.email,
      image: user.image,
      banned: user.banned,
      createdAt: user.createdAt,
      lastAppointmentDate: sql<Date | null>`MAX(${appointments.scheduledAt})`,
      totalAppointments: sql<number>`CAST(COUNT(DISTINCT ${appointments.id}) AS INT)`,
      activePrescriptionsCount: sql<number>`CAST(COUNT(DISTINCT CASE WHEN ${prescriptions.status} = 'active' THEN ${prescriptions.id} ELSE NULL END) AS INT)`,
      healthRecordsCount: sql<number>`CAST(COUNT(DISTINCT ${healthRecords.id}) AS INT)`,
    })
    .from(user)
    .leftJoin(appointments, eq(appointments.patientId, user.id))
    .leftJoin(prescriptions, eq(prescriptions.patientId, user.id))
    .leftJoin(healthRecords, eq(healthRecords.patientId, user.id))
    .where(eq(user.userType, "patient"))
    .groupBy(user.id)
    .orderBy(desc(user.createdAt));
}

export type PatientDirectoryRow = Awaited<ReturnType<typeof getAllPatients>>[number];

export async function banPatient(patientId: string) {
  const session = await getAdminSession();

  const [targetUser] = await db.select({ userType: user.userType }).from(user).where(eq(user.id, patientId));
  if (!targetUser || targetUser.userType !== "patient") throw new Error("Target user is not a patient");

  await db
    .update(user)
    .set({ banned: true, updatedAt: new Date() })
    .where(eq(user.id, patientId));

  await db.insert(auditLogs).values({
    id: uuid(),
    userId: session.user.id,
    action: "update",
    resource: "patient_account",
    resourceId: patientId,
    details: "Banned patient account",
  });

  revalidatePath("/dashboard/admin/patients");
}

export async function unbanPatient(patientId: string) {
  const session = await getAdminSession();

  const [targetUser] = await db.select({ userType: user.userType }).from(user).where(eq(user.id, patientId));
  if (!targetUser || targetUser.userType !== "patient") throw new Error("Target user is not a patient");

  await db
    .update(user)
    .set({ banned: false, updatedAt: new Date() })
    .where(eq(user.id, patientId));

  await db.insert(auditLogs).values({
    id: uuid(),
    userId: session.user.id,
    action: "update",
    resource: "patient_account",
    resourceId: patientId,
    details: "Unbanned patient account",
  });

  revalidatePath("/dashboard/admin/patients");
}

// ─── CRM ───────────────────────────────────────────────────────────────────

export async function getCRMLeads() {
  await getAdminSession();

  return db.select().from(crmLeads).orderBy(desc(crmLeads.createdAt));
}

export async function getCRMStats() {
  await getAdminSession();

  const [leadStats, revenueStats] = await Promise.all([
    db
      .select({
        status: crmLeads.status,
        count: count(),
      })
      .from(crmLeads)
      .groupBy(crmLeads.status),

    db
      .select({
        totalRevenue: sql<number>`SUM(CAST(${doctorProfiles.consultationFee} AS DECIMAL))`,
      })
      .from(appointments)
      .innerJoin(doctorProfiles, eq(appointments.doctorId, doctorProfiles.userId))
      .where(eq(appointments.status, "completed")),
  ]);

  return {
    leads: leadStats,
    totalRevenue: Number(revenueStats[0]?.totalRevenue ?? 0),
  };
}

export async function updateLeadStatus(leadId: string, status: string) {
  await getAdminSession();

  await db
    .update(crmLeads)
    .set({ status, updatedAt: new Date() })
    .where(eq(crmLeads.id, leadId));

  revalidatePath("/dashboard/admin/crm");
}

// ─── Support ────────────────────────────────────────────────────────────────

export async function getSupportTickets() {
  await getAdminSession();

  return db
    .select({
      id: supportTickets.id,
      ticketNumber: supportTickets.ticketNumber,
      subject: supportTickets.subject,
      category: supportTickets.category,
      priority: supportTickets.priority,
      status: supportTickets.status,
      createdAt: supportTickets.createdAt,
      submittedByName: user.name,
    })
    .from(supportTickets)
    .leftJoin(user, eq(supportTickets.submittedBy, user.id))
    .orderBy(desc(supportTickets.createdAt));
}

export async function updateTicketStatus(ticketId: string, status: string) {
  await getAdminSession();

  await db
    .update(supportTickets)
    .set({ status, updatedAt: new Date() })
    .where(eq(supportTickets.id, ticketId));

  revalidatePath("/dashboard/admin/support");
}

// ─── Analytics ──────────────────────────────────────────────────────────────

export async function getAnalyticsOverview() {
  await getAdminSession();

  const [patientsCount, doctorsCount, apptsCount, consultationCount, leadCount] = await Promise.all([
    db.select({ count: count() }).from(user).where(eq(user.userType, "patient")),
    db.select({ count: count() }).from(user).where(eq(user.userType, "doctor")),
    db.select({ count: count() }).from(appointments),
    db.select({ count: count() }).from(appointments).where(eq(appointments.status, "completed")),
    db.select({ count: count() }).from(crmLeads).where(ne(crmLeads.status, "converted")),
  ]);

  return {
    patients: Number(patientsCount[0]?.count ?? 0),
    doctors: Number(doctorsCount[0]?.count ?? 0),
    appointments: Number(apptsCount[0]?.count ?? 0),
    consultations: Number(consultationCount[0]?.count ?? 0),
    activeLeads: Number(leadCount[0]?.count ?? 0),
  };
}

export async function getAppointmentVolumeData(range: string = "30d") {
  await getAdminSession();

  const days = range === "7d" ? 7 : range === "90d" ? 90 : 30;
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);

  // Group by date
  // This is a simplified version, real SQL grouping is better
  const results = await db
    .select({
      date: sql<string>`DATE(${appointments.scheduledAt})`,
      count: count(),
    })
    .from(appointments)
    .where(gte(appointments.scheduledAt, startDate))
    .groupBy(sql`DATE(${appointments.scheduledAt})`)
    .orderBy(asc(sql`DATE(${appointments.scheduledAt})`));

  return results.map((r) => ({
    name: new Date(r.date).toLocaleDateString("en-US", { month: "short", day: "numeric" }),
    volume: Number(r.count),
  }));
}

export async function getUserGrowthData(range: string = "30d") {
  await getAdminSession();

  const days = range === "7d" ? 7 : range === "90d" ? 90 : 30;
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);

  const results = await db
    .select({
      date: sql<string>`DATE(${user.createdAt})`,
      patients: sql<number>`COUNT(CASE WHEN ${user.userType} = 'patient' THEN 1 END)`,
      doctors: sql<number>`COUNT(CASE WHEN ${user.userType} = 'doctor' THEN 1 END)`,
    })
    .from(user)
    .where(gte(user.createdAt, startDate))
    .groupBy(sql`DATE(${user.createdAt})`)
    .orderBy(asc(sql`DATE(${user.createdAt})`));

  return results.map((r) => ({
    name: new Date(r.date).toLocaleDateString("en-US", { month: "short", day: "numeric" }),
    patients: Number(r.patients),
    doctors: Number(r.doctors),
  }));
}

export async function getAnalyticsKPIs() {
  await getAdminSession();

  const [
    totalAppts,
    completedAppts,
    totalTickets,
    resolvedTickets,
    revenueRows,
    specialtyRows,
  ] = await Promise.all([
    db.select({ count: count() }).from(appointments),
    db.select({ count: count() }).from(appointments).where(eq(appointments.status, "completed")),
    db.select({ count: count() }).from(supportTickets),
    db.select({ count: count() }).from(supportTickets).where(eq(supportTickets.status, "resolved")),
    db
      .select({ total: sql<number>`COALESCE(SUM(CAST(${doctorProfiles.consultationFee} AS DECIMAL)), 0)` })
      .from(appointments)
      .innerJoin(doctorProfiles, eq(appointments.doctorId, doctorProfiles.userId))
      .where(eq(appointments.status, "completed")),
    db
      .select({ specialty: doctorProfiles.specialty, count: count() })
      .from(doctorProfiles)
      .groupBy(doctorProfiles.specialty),
  ]);

  const total = Number(totalAppts[0]?.count ?? 0);
  const completed = Number(completedAppts[0]?.count ?? 0);
  const tickets = Number(totalTickets[0]?.count ?? 0);
  const resolved = Number(resolvedTickets[0]?.count ?? 0);

  return {
    appointmentCompletionRate: total > 0 ? Math.round((completed / total) * 100) : 0,
    totalRevenueThisMonth: Number(revenueRows[0]?.total ?? 0),
    ticketResolutionRate: tickets > 0 ? Math.round((resolved / tickets) * 100) : 0,
    specialtyDistribution: specialtyRows
      .filter((r) => r.specialty)
      .map((r) => ({ name: r.specialty, value: Number(r.count) })),
  };
}

export async function getTicketMetrics() {
  await getAdminSession();

  const [byCategory, byStatus] = await Promise.all([
    db.select({ category: supportTickets.category, count: count() }).from(supportTickets).groupBy(supportTickets.category),
    db.select({ status: supportTickets.status, count: count() }).from(supportTickets).groupBy(supportTickets.status),
  ]);

  return {
    byCategory: byCategory.map((r) => ({ name: r.category, count: Number(r.count) })),
    byStatus: byStatus.map((r) => ({ name: r.status, count: Number(r.count) })),
  };
}
