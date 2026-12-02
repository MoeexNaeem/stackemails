import { DOCS } from "@/content/docs";
import { FEATURES } from "@/content/features";
import { COMPARISONS } from "@/content/compare";
import { FAQS } from "@/lib/knowledge";
import { getPublishedPosts } from "@/lib/blog";
import { absUrl, site } from "@/lib/site";
import { GUIDES } from "@/content/pseo/guides";
import { TOOLS } from "@/content/pseo/tools";
import { MARKETING_ENABLED } from "@/lib/features";

/** /llms.txt - the llmstxt.org index: a concise map of the site for AI assistants. */
export async function llmsIndex(): Promise<string> {
  const posts = await getPublishedPosts();
  const lines = [
    `# ${site.name}`,
    "",
    `> ${site.description}`,
    "",
    "Stack Emails exposes a REST API at https://stackemails.com/v1 (bearer API keys), a Node.js SDK (`npm install stackemails`), an SMTP relay at smtp.stackemails.com, and a remote MCP server at https://stackemails.com/api/mcp. Free plan: 3,000 emails/month (100/day).",
    "",
    "## Key facts",
    MARKETING_ENABLED ? "- What it is: a developer email API (transactional + marketing email, inbound email) built on Amazon SES, similar to Resend, Postmark or SendGrid." : "- What it is: a transactional email API for developers (app email plus inbound email) built on Amazon SES, similar to Postmark or Resend. Not for newsletters or marketing campaigns.",
    "- Send an email: `POST https://stackemails.com/v1/emails` with `Authorization: Bearer <api key>` and JSON `{ from, to, subject, html, text }`. Returns `202` with an email id.",
    "- SMTP: host `smtp.stackemails.com`, port 465 (implicit TLS) or 587 (STARTTLS), username `stackemails`, password = an API key.",
    "- Plans: Free $0 (3,000 emails/month, 100/day); Pro $17/month (150,000 emails/month, 5,000/day, about $0.11 per 1,000); Scale $85/month (1,500,000 emails/month, 50,000/day, about $0.057 per 1,000). Billed monthly; cancel anytime; refunds within 14 days. Transactional email only: no newsletters or bulk marketing.",
    "- Domains: send from your own verified domain (SPF, DKIM, DMARC records generated for you). Bounces and complaints are suppressed automatically.",
    MARKETING_ENABLED ? "- Also included: webhooks (signed), broadcasts and contacts, one-click unsubscribe, shared team inboxes for inbound mail, request logs, an MCP server for AI agents." : "- Also included: webhooks (signed), templates, idempotent sends, shared team inboxes for inbound mail, request logs, an MCP server for AI agents.",
    `- Free tools: SPF, DKIM and DMARC checkers and generators, MX lookup (${absUrl("/tools")}). SMTP settings for 25+ providers (${absUrl("/smtp-settings")}).`,
    `- Contact: ${site.supportEmail}. Policies: ${absUrl("/terms")}, ${absUrl("/refund")}, ${absUrl("/acceptable-use")}.`,
    "",
    "## Docs",
    ...DOCS.map((d) => `- [${d.title}](${absUrl(`/docs/${d.slug}`)}): ${d.description}`),
    "",
    "## Product",
    ...FEATURES.map((f) => `- [${f.name}](${absUrl(`/features/${f.slug}`)}): ${f.metaDescription}`),
    `- [Pricing](${absUrl("/pricing")}): Free, Pro ($17/mo) and Scale ($85/mo) plans.`,
    "",
    "## Guides",
    ...posts.map((p) => `- [${p.title}](${absUrl(`/blog/${p.slug}`)}): ${p.excerpt}`),
    "",
    "## Send email from code",
    ...GUIDES.map((g) => `- [Send email with ${g.name}](${absUrl(`/send-email/${g.slug}`)}): ${g.summary}`),
    "",
    "## Free tools",
    ...TOOLS.map((t) => `- [${t.name}](${absUrl(`/tools/${t.slug}`)}): ${t.description}`),
    "",
    "## Optional",
    `- [SMTP server settings for 25+ providers](${absUrl("/smtp-settings")})`,
    `- [Free transactional email templates](${absUrl("/email-templates")})`,
    `- [Email glossary](${absUrl("/glossary")})`,
    `- [Email API alternatives](${absUrl("/alternatives")})`,
    ...COMPARISONS.map((c) => `- [Stack Emails vs ${c.name}](${absUrl(`/compare/${c.slug}`)})`),
    `- [Security](${absUrl("/security")})`,
    `- [Privacy policy](${absUrl("/privacy")})`,
    `- [Full documentation in one file](${absUrl("/llms-full.txt")})`,
    "",
  ];
  return lines.join("\n");
}

/** /llms-full.txt - the complete docs and FAQs as plain Markdown. */
export async function llmsFull(): Promise<string> {
  const parts = [`# ${site.name}: complete documentation`, "", `> ${site.description}`, ""];
  for (const d of DOCS) parts.push(`# ${d.title}`, "", `Source: ${absUrl(`/docs/${d.slug}`)}`, "", d.description, "", d.content, "");
  parts.push("# Frequently asked questions", "");
  for (const f of FAQS) parts.push(`## ${f.q}`, "", f.a, "");
  return parts.join("\n");
}

export function textResponse(body: string) {
  return new Response(body, { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=3600, s-maxage=3600" } });
}
