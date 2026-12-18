# My Vault frontend

This is the frontend for My Vault. It uses Next.js 16, React 19, TypeScript, Tailwind CSS, and shadcn/ui.

## Run locally

```powershell
npm install
npm run dev
```

Open http://localhost:3000. The root path opens the dashboard.

## Configuration

Set `NEXT_PUBLIC_SITE_URL` to the deployed site URL when deploying. It defaults to `http://localhost:3000` for local development.

The dashboard still includes sample screens and data from the template. Replace those with application data as features are implemented.

See [plan.md](./plan.md) for the feature roadmap and [backend setup](./docs/backend-setup.md) for the Supabase foundation and connection steps.

The original MIT license is included in [LICENSE](./LICENSE).
# my-vault
