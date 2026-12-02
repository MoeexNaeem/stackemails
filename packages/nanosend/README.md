# stackemails

The official TypeScript/JavaScript SDK for [Stack Emails](https://stackemails.com), the transactional email API for developers, built on Amazon SES.

- Free plan: 3,000 emails a month. Pro: $17/month for 150,000. Scale: $85/month for 1.5 million.
- Verified domains with DKIM, SPF and DMARC, signed webhooks, idempotent sends and inbound email.

## Install

```bash
npm install stackemails
```

Works in Node.js 18+, Bun, Deno and edge runtimes (it uses `fetch`).

## Send your first email

1. [Create a free account](https://stackemails.com/signup) and verify your sending domain.
2. Create an API key in the dashboard and set it as `STACKEMAILS_API_KEY`.

```ts
import { StackEmails } from "stackemails";

const stack = new StackEmails(process.env.STACKEMAILS_API_KEY);

const { id } = await stack.emails.send({
  from: "Acme <hello@yourdomain.com>",
  to: "user@example.com",
  subject: "Welcome to Acme",
  html: "<p>Thanks for signing up!</p>",
});

console.log("Queued email", id);
```

### Safe retries

Pass an idempotency key so a retried request never sends twice:

```ts
await stack.emails.send({ from, to, subject, html, idempotencyKey: `welcome/${user.id}` });
```

### React Email

Install `react` and `@react-email/render`, then pass a component:

```tsx
await stack.emails.send({ from, to, subject: "Welcome", react: <WelcomeEmail name="Ada" /> });
```

## Documentation

- [Quickstart and API reference](https://stackemails.com/docs)
- [Send email with Node.js](https://stackemails.com/send-email/nodejs)
- [Pricing](https://stackemails.com/pricing)

## Support

Questions or problems: support@stackemails.com

## License

MIT
