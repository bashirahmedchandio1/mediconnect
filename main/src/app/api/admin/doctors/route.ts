import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { user, doctorProfiles } from "@/lib/db/schema";
import { eq, desc } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";

export async function GET() {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session || session.user.role !== "admin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const doctors = await db
      .select({
        userId: user.id,
        name: user.name,
        email: user.email,
        avatarUrl: user.image,
        banned: user.banned,
        createdAt: user.createdAt,
        specialty: doctorProfiles.specialty,
        licenseNumber: doctorProfiles.licenseNumber,
        yearsExperience: doctorProfiles.yearsExperience,
        consultationFee: doctorProfiles.consultationFee,
        rating: doctorProfiles.rating,
        reviewCount: doctorProfiles.reviewCount,
        totalConsultations: doctorProfiles.totalConsultations,
        isAcceptingPatients: doctorProfiles.isAcceptingPatients,
        verificationStatus: doctorProfiles.verificationStatus,
      })
      .from(user)
      .leftJoin(doctorProfiles, eq(user.id, doctorProfiles.userId))
      .where(eq(user.userType, "doctor"))
      .orderBy(desc(user.createdAt));

    return NextResponse.json(doctors);
  } catch (err: any) {
    console.error("Error fetching doctors:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
