This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## Ontik section

Open `/ontik` using your existing Daily Life login. The Vercel frontend uses `NEXT_PUBLIC_API_URL` to forward the automation endpoints to Express. On the Express host, set `INGEST_TOKEN` and `ONTIK_OWNER_USER_ID` for the private workspace. See the backend README for setup, a full ingest example, and curl commands.

### QA Process Flow acceptance tests

Install dependencies in both repositories. Install Playwright's Chromium with `npx playwright install chromium` from `frontend/`, or set `QA_FLOW_BROWSER_PATH` to a local Chromium-based browser. Set `ONTIK_QA_TEST_DATABASE_URL` to a disposable local PostgreSQL database whose name ends in `_test`, then run `npm run test:qa-flow` from `frontend/`. The suite applies migrations and seeds the framework before starting both local servers.
