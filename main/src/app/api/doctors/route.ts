import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { doctorProfiles, user } from "@/lib/db/schema";
import { eq, and, gte, ilike, or, desc } from "drizzle-orm";
import { headers } from "next/headers";

export async function GET(request: Request) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const specialty = searchParams.get("specialty");
  const search = searchParams.get("search");
  const minRating = searchParams.get("minRating");

  // Only show doctors with an active or trialing subscription
  const conditions = [
    or(
      eq(doctorProfiles.subscriptionStatus, "active"),
      eq(doctorProfiles.subscriptionStatus, "trialing")
    )!,
  ];
  if (specialty) conditions.push(eq(doctorProfiles.specialty, specialty));
  if (search) {
    conditions.push(
      or(
        ilike(user.name, `%${search}%`),
        ilike(doctorProfiles.specialty, `%${search}%`)
      )!
    );
  }
  if (minRating) conditions.push(gte(doctorProfiles.rating, minRating));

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

  return Response.json(results);
}
