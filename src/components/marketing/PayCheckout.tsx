"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePaddle, type PaddleConfig } from "@/components/settings/usePaddle";

export function PayCheckout({ config }: { config: PaddleConfig | null }) {
  const [hasTxn, setHasTxn] = useState<boolean | null>(null);
  const [done, setDone] = useState(false);
  useEffect(() => setHasTxn(new URLSearchParams(window.location.search).has("_ptxn")), []);
  // Initialising Paddle.js opens the ?_ptxn checkout automatically.
  usePaddle(hasTxn ? config : null, (e) => {
    if (e.name === "checkout.completed") setDone(true);
  });

  const heading = done ? "Payment received." : hasTxn && config ? "Opening secure checkout…" : "Nothing to pay here.";
  const lead = done
    ? "Thanks! Your plan updates within a minute. You can close this page or go to your dashboard."
    : hasTxn && config
      ? "Your payment window should open in a moment. Payments are processed by Paddle, our reseller, who handles tax and sends your invoice."
      : "This page opens payment links from our billing emails. To choose or change a plan, go to Settings > Billing in your dashboard.";

  return (
    <section className="m-container py-32 text-center">
      <p className="m-eyebrow">Checkout</p>
      <h1 className="m-display mt-5 text-[40px] sm:text-[56px]">{heading}</h1>
      <p className="m-lead mx-auto mt-5 max-w-[520px]">{lead}</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/settings/billing" className="m-btn m-btn-ink">Go to billing</Link>
        <Link href="/contact" className="m-btn m-btn-light">Contact support</Link>
      </div>
    </section>
  );
}
