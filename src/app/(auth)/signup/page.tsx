import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/AuthForm";
import { turnstileSiteKey } from "@/lib/auth/turnstile";
import { getCurrentUser } from "@/lib/auth/session";
import { googleEnabled } from "@/lib/auth/google";
import { safeNext } from "@/lib/safe-next";

export const metadata: Metadata = {
  title: "Create your free account",
  description: "Start sending transactional and marketing email with Stack Emails. Free plan includes 3,000 emails a month. No credit card required.",
  alternates: { canonical: "/signup" },
};

export default async function SignupPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  // Already signed in: go where the link was headed (e.g. checkout), not always the dashboard.
  if (await getCurrentUser()) redirect(safeNext((await searchParams).next) ?? "/overview");
  return (
    <Suspense>
      <AuthForm mode="signup" google={googleEnabled()} turnstileSiteKey={turnstileSiteKey()} />
    </Suspense>
  );
}
