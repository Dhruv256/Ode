import { getGreeting } from "@/features/new-year/server";
import Experience from "@/features/new-year/Experience";
import { notFound } from "next/navigation";
export const dynamic = "force-dynamic";
export const metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_APP_URL?.startsWith("https://")
      ? process.env.NEXT_PUBLIC_APP_URL
      : "https://ode-flame.vercel.app",
  ),
  title: "Friendship OS · A 2027 surprise",
  description: "A New Year update from Dhruv is waiting for you.",
  openGraph: {
    title: "Your Friendship OS update is ready!",
    description: "Open your personal New Year surprise from Dhruv.",
    images: [{ url: "/new-year/cover", width: 1200, height: 630, alt: "Friendship OS 2027" }],
  },
};
export default async function Page({ params }: { params: { id: string } }) {
  const wish = await getGreeting(params.id);
  if (!wish) notFound();
  return <Experience wish={wish} />;
}
