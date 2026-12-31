import "server-only";
import { auth, clerkClient } from "@clerk/nextjs/server";
import { RequestError } from "@/lib/serverAuth";

const owner = "ddgy1234a@gmail.com";
export async function requireAdmin() {
  if (
    process.env.NEXT_PUBLIC_CLERK_ENABLED === "false" ||
    !process.env.CLERK_SECRET_KEY ||
    !process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY?.startsWith("pk_")
  )
    throw new RequestError("Clerk is unavailable.", 503);
  const { userId, sessionId, actor } = await auth();
  if (!userId || !sessionId) throw new RequestError("Sign in with Google.", 401);
  const clerk = await clerkClient();
  const [user, session] = await Promise.all([
    clerk.users.getUser(userId),
    clerk.sessions.getSession(sessionId),
  ]);
  const email = user.primaryEmailAddress;
  const google = user.externalAccounts.filter((a) => a.provider === "oauth_google");
  if (
    actor ||
    session.status !== "active" ||
    session.userId !== userId ||
    email?.emailAddress.toLowerCase() !== owner ||
    email.verification?.status !== "verified" ||
    google.length !== 1 ||
    google[0].emailAddress.toLowerCase() !== owner ||
    google[0].verification?.status !== "verified"
  )
    throw new RequestError("Access denied.", 403);
  const client = await clerk.clients.getClient(session.clientId);
  if (
    client.lastAuthenticationStrategy !== "oauth_google" ||
    client.lastActiveSessionId !== sessionId ||
    client.sessions.some((s) => s.status === "active" && s.id !== sessionId)
  )
    throw new RequestError("Sign out and sign in with Google.", 403);
  return userId;
}
