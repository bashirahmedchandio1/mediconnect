import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { StreamChat } from "stream-chat";

export async function GET() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const apiKey = process.env.GET_STREAM_API_KEY;
  const secret = process.env.GET_STREAM_SECRET;

  if (!apiKey || !secret) {
    return Response.json({ error: "GetStream not configured" }, { status: 500 });
  }

  const serverClient = StreamChat.getInstance(apiKey, secret);

  // GetStream Video uses the same token as Chat
  const expiresAt = Math.floor(Date.now() / 1000) + 60 * 60; // 1 hour
  const token = serverClient.createToken(session.user.id, expiresAt);

  // Upsert the user so their name/avatar appear in the call
  await serverClient.upsertUser({
    id: session.user.id,
    name: session.user.name,
    image: session.user.image ?? undefined,
  });

  return Response.json({
    token,
    apiKey,
    userId: session.user.id,
    userName: session.user.name,
    userImage: session.user.image,
  });
}
