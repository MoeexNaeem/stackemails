import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/AuthForm";
import { getCurrentUser } from "@/lib/auth/session";
import { googleEnabled } from "@/lib/auth/google";
import { safeNext } from "@/lib/safe-next";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to your Stack Emails dashboard to manage domains, API keys, emails and analytics.",
  alternates: { canonical: "/login" },
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  if (await getCurrentUser()) redirect(safeNext((await searchParams).next) ?? "/overview");
  return (
    <Suspense>
      <AuthForm mode="login" google={googleEnabled()} />
    </Suspense>
  );
}
