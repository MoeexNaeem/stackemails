"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Logo } from "@/components/Logo";
import { Icon, Spinner } from "@/components/ui/Icon";
import { currentPlanAction, startPaddleUpgradeAction } from "@/app/(app)/billing-actions";
import { usePaddle, type PaddleCheckoutData, type PaddleConfig } from "@/components/settings/usePaddle";

export type CheckoutPlan = { id: string; slug: string; name: string; price: number; features: string[] };

const FRAME = "se-checkout-frame";
type Phase = "loading" | "ready" | "error" | "processing" | "done" | "slow";

function money(n: number | undefined, currency = "USD") {
  if (n === undefined || !Number.isFinite(n)) return null;
  return new Intl.NumberFormat("en-US", { style: "currency", currency, minimumFractionDigits: 2 }).format(n);
}

export function CheckoutView({
  paddle,
  plans,
  initialSlug,
  teamName,
  currentPlan,
  canPay,
}: {
  paddle: PaddleConfig;
  plans: CheckoutPlan[];
  initialSlug: string;
  teamName: string;
  currentPlan: string;
  canPay: boolean;
}) {
  const [slug, setSlug] = useState(initialSlug);
  const [phase, setPhase] = useState<Phase>("loading");
  const [error, setError] = useState<string | null>(null);
  const [totals, setTotals] = useState<PaddleCheckoutData | null>(null);
  const opened = useRef(false);
  const plan = plans.find((p) => p.slug === slug) ?? plans[0];

  const { ready, openInline, switchItem } = usePaddle(canPay ? paddle : null, (e) => {
    if (e.name === "checkout.loaded") setPhase((p) => (p === "loading" ? "ready" : p));
    // loaded / updated / items.updated / customer.updated / discount.applied all carry fresh totals.
    if (e.name?.startsWith("checkout.") && e.data?.totals) setTotals(e.data);
    if (e.name === "checkout.completed") setPhase("processing");
    if (e.name === "checkout.error") {
      setError("The payment form couldn't load. Refresh the page or contact support@stackemails.com.");
      setPhase("error");
    }
  });

  // Open the embedded payment form once Paddle.js is ready.
  useEffect(() => {
    if (!ready || !canPay || opened.current) return;
    opened.current = true;
    (async () => {
      const r = await startPaddleUpgradeAction(plan.id);
      if (!r.ok) { setError(r.error); setPhase("error"); return; }
      if (r.mode !== "checkout") { window.location.href = "/settings/billing"; return; }
      // Always Paddle's light mode: our brand colours are set there (Paddle > Checkout settings > Styling),
      // and the payment card below stays white on both dashboard themes.
      openInline({ priceId: r.priceId, email: r.email, workspaceId: r.workspaceId, frameClass: FRAME, theme: "light" });
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, canPay]);

  async function choose(next: CheckoutPlan) {
    if (next.slug === slug || phase === "processing" || phase === "done") return;
    setSlug(next.slug);
    setTotals(null);
    window.history.replaceState(null, "", `/checkout?plan=${next.slug}`);
    const r = await startPaddleUpgradeAction(next.id);
    if (!r.ok) { setError(r.error); setPhase("error"); return; }
    if (r.mode === "checkout" && !switchItem(r.priceId)) window.location.reload();
  }

  // After payment Paddle tells our server by webhook; wait until the plan has switched.
  useEffect(() => {
    if (phase !== "processing") return;
    let stop = false;
    const started = Date.now();
    const tick = async () => {
      if (stop) return;
      const { plan: now } = await currentPlanAction().catch(() => ({ plan: currentPlan }));
      if (now === slug) return setPhase("done");
      if (Date.now() - started > 45_000) return setPhase("slow");
      setTimeout(tick, 2000);
    };
    tick();
    return () => { stop = true; };
  }, [phase, slug, currentPlan]);

  const currency = totals?.currency_code ?? "USD";
  const subtotal = money(totals?.totals?.subtotal, currency) ?? money(plan.price, currency)!;
  const discount = totals?.totals?.discount ? money(-totals.totals.discount, currency) : null;
  const tax = money(totals?.totals?.tax, currency);
  const total = money(totals?.totals?.total, currency) ?? money(plan.price, currency)!;
  const paid = phase === "processing" || phase === "done" || phase === "slow";

  return (
    <div className="min-h-screen" style={{ background: "var(--bg)" }}>
      <header className="border-b" style={{ borderColor: "var(--border)", background: "var(--bg-elevated)" }}>
        <div className="mx-auto flex h-16 max-w-[1080px] items-center justify-between px-5">
          <Link href="/" aria-label="Stack Emails home"><Logo size={28} /></Link>
          <div className="flex items-center gap-5 text-sm">
            <span className="hidden items-center gap-1.5 text-fg-muted sm:flex"><Icon name="lock" size={15} /> Secure checkout</span>
            <Link href="/settings/billing" className="flex items-center gap-1.5 text-fg-muted hover:text-fg"><Icon name="arrow-left" size={15} /> Back to billing</Link>
          </div>
        </div>
      </header>

      {paid ? (
        <main className="mx-auto max-w-[560px] px-5 py-20 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full" style={{ background: "color-mix(in srgb, var(--success) 16%, transparent)", color: "var(--success)" }}>
            {phase === "processing" ? <Spinner /> : <Icon name="check" size={30} strokeWidth={2.4} />}
          </div>
          <h1 className="mt-6 text-[28px] font-medium tracking-[-0.02em]">
            {phase === "done" ? `You're on ${plan.name}` : "Payment received"}
          </h1>
          <p className="mx-auto mt-3 max-w-[420px] text-fg-muted">
            {phase === "done"
              ? `${teamName} now has the ${plan.name} limits. A receipt from Paddle is on its way to your inbox.`
              : phase === "slow"
                ? "Thanks! Your plan is switching on and should be active in a minute or two. You'll get a receipt by email."
                : `Thanks! Switching ${teamName} to ${plan.name}…`}
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href="/overview" className="btn btn-primary">Go to dashboard</Link>
            <Link href="/settings/billing" className="btn btn-secondary">View billing</Link>
          </div>
        </main>
      ) : (
        <main className="mx-auto grid max-w-[1080px] gap-8 px-5 py-10 md:grid-cols-[minmax(0,1fr)_minmax(0,1.08fr)] md:py-14">
          {/* Order summary */}
          <section>
            <p className="text-sm text-fg-subtle">Upgrade <span className="text-fg-muted">{teamName}</span></p>
            <h1 className="mt-2 text-[30px] font-medium leading-tight tracking-[-0.02em]">Stack Emails {plan.name}</h1>

            {plans.length > 1 && (
              <div className="mt-6 inline-flex rounded-full border p-1" style={{ borderColor: "var(--border)", background: "var(--bg-card)" }} role="radiogroup" aria-label="Plan">
                {plans.map((p) => {
                  const on = p.slug === slug;
                  return (
                    <button
                      key={p.slug}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      onClick={() => choose(p)}
                      disabled={p.slug === currentPlan}
                      className="rounded-full px-4 py-1.5 text-sm transition-colors disabled:opacity-40"
                      style={on ? { background: "var(--primary)", color: "var(--primary-fg)" } : { color: "var(--fg-muted)" }}
                    >
                      {p.name} · ${p.price}
                    </button>
                  );
                })}
              </div>
            )}

            <p className="mt-7 flex items-baseline gap-1.5">
              <span className="text-[44px] font-medium leading-none tracking-[-0.03em]">${plan.price}</span>
              <span className="text-fg-muted">per month</span>
            </p>

            <ul className="mt-7 space-y-3 text-[15px]">
              {plan.features.map((f) => (
                <li key={f} className="flex items-start gap-2.5">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full" style={{ background: "color-mix(in srgb, var(--violet) 18%, transparent)", color: "var(--violet)" }}>
                    <Icon name="check" size={13} strokeWidth={2.6} />
                  </span>
                  <span className="text-fg-muted">{f}</span>
                </li>
              ))}
            </ul>

            <div className="card mt-8 p-5 text-sm">
              <div className="flex justify-between py-1.5"><span className="text-fg-muted">{plan.name} plan, monthly</span><span>{subtotal}</span></div>
              {discount && <div className="flex justify-between py-1.5"><span className="text-fg-muted">Discount</span><span style={{ color: "var(--success)" }}>{discount}</span></div>}
              <div className="flex justify-between py-1.5"><span className="text-fg-muted">Tax</span><span className={tax ? "" : "text-fg-subtle"}>{tax ?? "Calculated from your country"}</span></div>
              <div className="mt-2 flex justify-between border-t pt-3.5 text-base font-medium" style={{ borderColor: "var(--border)" }}><span>Due today</span><span>{total}</span></div>
              <p className="mt-3 text-xs text-fg-subtle">Renews every month. Cancel any time from Settings › Billing; refunds within 14 days.</p>
            </div>

            <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-xs text-fg-subtle">
              <span className="flex items-center gap-1.5"><Icon name="lock" size={13} /> Encrypted payment</span>
              <span>Card or PayPal</span>
              <span>VAT &amp; sales tax handled by Paddle</span>
            </div>
          </section>

          {/* Payment */}
          <section
            className="relative rounded-2xl border p-5 sm:p-7"
            style={{ minHeight: 520, background: "#ffffff", color: "#17171a", borderColor: "#e7e7ec", boxShadow: "0 18px 40px -24px rgba(0,0,0,.35)" }}
          >
            <p className="text-base font-medium">Payment details</p>
            <p className="mt-1 text-sm" style={{ color: "#71717a" }}>Processed securely by Paddle, our reseller and merchant of record.</p>
            {!canPay ? (
              <p className="mt-8 text-sm" style={{ color: "#55555f" }}>Only team owners and admins can change the plan. Ask an owner of <b>{teamName}</b> to upgrade, or switch teams from the dashboard.</p>
            ) : (
              <>
                {phase === "error" && (
                  <p className="mt-6 rounded-lg p-3 text-sm" style={{ background: "color-mix(in srgb, var(--danger) 12%, transparent)", color: "var(--danger)" }}>{error}</p>
                )}
                {phase === "loading" && (
                  <div className="absolute inset-x-0 top-28 flex flex-col items-center gap-3 text-sm" style={{ color: "#71717a" }}>
                    <Spinner /> Loading secure payment form…
                  </div>
                )}
                <div className={`${FRAME} mt-5`} />
              </>
            )}
          </section>
        </main>
      )}
    </div>
  );
}
