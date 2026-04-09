import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { user, doctorProfiles, appointments } from "@/lib/db/schema";
import { eq, sql } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session || session.user.role !== "admin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const { id } = await context.params;

    const [doctor] = await db
      .select({
        userId: user.id,
        name: user.name,
        email: user.email,
        avatarUrl: user.image,
        banned: user.banned,
        banReason: user.banReason,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
        specialty: doctorProfiles.specialty,
        subSpecialty: doctorProfiles.subSpecialty,
        licenseNumber: doctorProfiles.licenseNumber,
        licenseState: doctorProfiles.licenseState,
        medicalCouncilId: doctorProfiles.medicalCouncilId,
        bio: doctorProfiles.bio,
        yearsExperience: doctorProfiles.yearsExperience,
        languages: doctorProfiles.languages,
        consultationFee: doctorProfiles.consultationFee,
        consultationDurationMinutes: doctorProfiles.consultationDurationMinutes,
        timezone: doctorProfiles.timezone,
        rating: doctorProfiles.rating,
        reviewCount: doctorProfiles.reviewCount,
        totalConsultations: doctorProfiles.totalConsultations,
        isAcceptingPatients: doctorProfiles.isAcceptingPatients,
        verificationStatus: doctorProfiles.verificationStatus,
        rejectionReason: doctorProfiles.rejectionReason,
        verifiedAt: doctorProfiles.verifiedAt,
        profilePhotoUrl: doctorProfiles.profilePhotoUrl,
      })
      .from(user)
      .leftJoin(doctorProfiles, eq(user.id, doctorProfiles.userId))
      .where(eq(user.id, id));

    if (!doctor) {
      return NextResponse.json({ error: "Doctor not found" }, { status: 404 });
    }

    // Fetch appointment counts
    const [appointmentStats] = await db
      .select({
        totalAppointments: sql<number>`CAST(COUNT(*) AS INT)`,
        completedAppointments: sql<number>`CAST(SUM(CASE WHEN ${appointments.status} = 'completed' THEN 1 ELSE 0 END) AS INT)`,
        pendingAppointments: sql<number>`CAST(SUM(CASE WHEN ${appointments.status} = 'pending' THEN 1 ELSE 0 END) AS INT)`,
        cancelledAppointments: sql<number>`CAST(SUM(CASE WHEN ${appointments.status} = 'cancelled' THEN 1 ELSE 0 END) AS INT)`,
      })
      .from(appointments)
      .where(eq(appointments.doctorId, id));

    return NextResponse.json({
      ...doctor,
      totalAppointments: appointmentStats?.totalAppointments ?? 0,
      completedAppointments: appointmentStats?.completedAppointments ?? 0,
      pendingAppointments: appointmentStats?.pendingAppointments ?? 0,
      cancelledAppointments: appointmentStats?.cancelledAppointments ?? 0,
    });
  } catch (err: any) {
    console.error("Error fetching doctor detail:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
