import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { doctorProfiles, user } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { headers } from "next/headers";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;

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
    .where(eq(doctorProfiles.userId, id));

  if (!result) return Response.json({ error: "Not found" }, { status: 404 });
  return Response.json(result);
}
