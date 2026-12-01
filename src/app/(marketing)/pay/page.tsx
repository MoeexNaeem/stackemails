import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { paddlePublicConfig } from "@/lib/billing/paddle";
import { PayCheckout } from "@/components/marketing/PayCheckout";

export const dynamic = "force-dynamic";

export const metadata: Metadata = pageMeta({
  title: "Secure checkout",
  description: "Complete a Stack Emails payment securely. Payments are processed by Paddle.",
  path: "/pay",
  noindex: true,
});

/**
 * Paddle's "default payment link". Links in Paddle's emails (pay an invoice,
 * update a payment method) point here with ?_ptxn=txn_..., and Paddle.js opens
 * that transaction's checkout by itself once initialised. It's public on
 * purpose: the dashboard billing page needs a login, and the login redirect
 * would drop the ?_ptxn parameter.
 */
export default function PayPage() {
  return <PayCheckout config={paddlePublicConfig()} />;
}
