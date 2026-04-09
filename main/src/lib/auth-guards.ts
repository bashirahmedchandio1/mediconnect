import { auth } from "@/lib/auth";
import { headers } from "next/headers";

export async function requireAdmin() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return null;
  if (session.user.role !== "admin") return null;
  return session;
}

export async function requireDoctor() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return null;
  if (session.user.userType !== "doctor") return null;
  return session;
}

export async function requirePatient() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return null;
  if (session.user.userType !== "patient") return null;
  return session;
}

export async function requireAuth() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return null;
  return session;
}
