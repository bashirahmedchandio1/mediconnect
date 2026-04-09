"use server";

import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { user } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";

export async function setUserRole(role: "doctor" | "patient") {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    throw new Error("You must be signed in to complete onboarding.");
  }

  await db
    .update(user)
    .set({ userType: role })
    .where(eq(user.id, session.user.id));

  // Clear the better-auth cookie cache so the next request reads fresh user data from DB
  const cookieStore = await cookies();
  cookieStore.delete("better-auth.session_data");

  redirect(`/dashboard/${role}`);
}
