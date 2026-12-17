import { redirect } from "next/navigation";

// Old sign-in address: the sign-in screen now lives at the front door
export default async function LoginPage({ searchParams }: { searchParams: Promise<{ mode?: string }> }) {
  const { mode } = await searchParams;
  redirect(mode === "signin" ? "/?mode=signin" : "/");
}
