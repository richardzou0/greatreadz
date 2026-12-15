import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { summariseTesters, type RawTester } from "@/lib/results";
import { ADMIN_EMAIL } from "@/lib/supabase";

// Reads every tester's events, so it runs on the server only and only for the admin account.
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publishable = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!url || !publishable) return NextResponse.json({ error: "Supabase isn't configured." }, { status: 500 });

  // Who's asking? Check their sign-in token with Supabase.
  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  const { data: who } = await createClient(url, publishable).auth.getUser(token);
  if (who.user?.email?.toLowerCase() !== ADMIN_EMAIL) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }

  if (!secret) {
    return NextResponse.json({ error: "SUPABASE_SECRET_KEY isn't set in this environment." }, { status: 500 });
  }
  const admin = createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await admin.rpc("admin_results", { admin_email: ADMIN_EMAIL });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json(summariseTesters((data ?? []) as RawTester[]), {
    headers: { "Cache-Control": "no-store" },
  });
}
