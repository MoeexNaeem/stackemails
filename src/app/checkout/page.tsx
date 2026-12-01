import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { getActiveWorkspace, roleIn } from "@/lib/auth/workspace";
import { connectToDatabase } from "@/lib/db/connect";
import { Plan, Subscription } from "@/lib/db/models";
import { paddlePublicConfig, paddlePriceFor } from "@/lib/billing/paddle";
import { MARKETING_ENABLED } from "@/lib/features";
import { PLAN_LIMITS, fmtLimit, type PlanKey } from "@/lib/plans";
import { checkoutPath } from "@/lib/safe-next";
import { CheckoutView, type CheckoutPlan } from "@/components/checkout/CheckoutView";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Checkout", robots: { index: false, follow: false } };

const PAID = ["pro", "scale"] as const;

/**
 * Branded checkout: our own order summary next to Paddle's payment form,
 * embedded inline. Every paid-plan button (pricing page, billing page) lands
 * here; logged-out visitors are sent through signup/login and back.
 */
export default async function CheckoutPage({ searchParams }: { searchParams: Promise<{ plan?: string }> }) {
  const sp = await searchParams;
  const slug = PAID.includes(sp.plan as (typeof PAID)[number]) ? (sp.plan as (typeof PAID)[number]) : "pro";

  const user = await getCurrentUser();
  if (!user) redirect(`/signup?next=${encodeURIComponent(checkoutPath(slug))}`);
  const workspace = await getActiveWorkspace(user);
  if (!workspace) redirect(`/login?next=${encodeURIComponent(checkoutPath(slug))}`);

  const paddle = paddlePublicConfig();
  // Card payments off: the billing page offers bank transfer / a plan request instead.
  if (!paddle) redirect("/settings/billing");

  await connectToDatabase();
  const [rows, sub, role] = await Promise.all([
    Plan.find({ slug: { $in: [...PAID] }, isActive: true }).sort({ priceMonthly: 1 }).lean(),
    Subscription.findOne({ workspaceId: workspace._id }).lean(),
    roleIn(user._id, workspace._id),
  ]);
  // Already paying by card: plan switches are prorated on the existing subscription (billing page).
  const onPaddle = sub?.provider === "paddle" && sub.paddleSubscriptionId && (sub.status === "active" || sub.status === "past_due") && workspace.plan !== "free";
  if (onPaddle || workspace.plan === slug) redirect("/settings/billing");

  const plans: CheckoutPlan[] = rows
    .filter((p) => paddlePriceFor(p.slug))
    .map((p) => {
      const domains = PLAN_LIMITS[p.slug as PlanKey]?.domains ?? 1;
      const features = [
        `${p.monthlyQuota.toLocaleString()} emails / month`,
        `${p.dailyQuota.toLocaleString()} emails / day`,
        ...(MARKETING_ENABLED ? [`${p.contactsQuota.toLocaleString()} contacts`] : []),
        `${fmtLimit(domains)} domain${domains === 1 ? "" : "s"}`,
        ...(p.features ?? []).filter((f) => !/emails\s*\/\s*month|domain|contacts|dedicated ip/i.test(f)),
      ];
      return { id: String(p._id), slug: p.slug, name: p.name, price: p.priceMonthly, features };
    });
  if (!plans.length) redirect("/settings/billing");

  return (
    <CheckoutView
      paddle={paddle}
      plans={plans}
      initialSlug={plans.some((p) => p.slug === slug) ? slug : plans[0].slug}
      teamName={workspace.name}
      currentPlan={workspace.plan ?? "free"}
      canPay={role === "owner" || role === "admin"}
    />
  );
}
