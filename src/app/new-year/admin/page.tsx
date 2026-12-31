import { requireAdmin } from "@/features/new-year/auth";
import { RequestError } from "@/lib/serverAuth";
import { redirect } from "next/navigation";
import Dashboard from "@/features/new-year/Dashboard";
import StudioAuthProvider from "@/components/auth/StudioAuthProvider";
import { SignOutButton } from "@clerk/nextjs";
export const dynamic = "force-dynamic";
export default async function Admin() {
  try {
    await requireAdmin();
  } catch (e) {
    if (e instanceof RequestError && e.status === 401) redirect("/sign-in?redirect_url=%2Fnew-year%2Fadmin");
    return (
      <main className="p-10">
        <h1>Friendship OS · Private studio</h1>
        <p>{e instanceof RequestError ? e.message : "Could not verify access. Please retry."}</p>
        {e instanceof RequestError && e.status === 403 ? (
          <StudioAuthProvider>
            <SignOutButton redirectUrl="/new-year/admin">
              <button className="underline">Sign out to switch Google accounts</button>
            </SignOutButton>
          </StudioAuthProvider>
        ) : (
          <a className="underline" href="/new-year/admin">
            Retry
          </a>
        )}
      </main>
    );
  }
  return <Dashboard />;
}
