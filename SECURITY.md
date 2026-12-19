# Security Policy

## Reporting a Vulnerability
If you discover a security issue in **Shifa Arabisch**, please open a private security advisory in GitHub (**Security → Advisories → Report a vulnerability**) rather than posting it in a public issue.

## Important Architecture Note (Static Hosting)
Shifa Arabisch is currently designed as a **static single-page application** deployed on GitHub Pages with client-side `localStorage` persistence:

- **No backend / no sensitive PII storage:** All learner progress stays inside the user's own browser (`localStorage`).
- **Client-side PIN gate:** Because static JavaScript files are delivered directly to the browser, the learner and admin PINs in `src/lib/storage.ts` provide convenience access control only — **not** cryptographic security against someone inspecting the repository or browser DevTools.
- **For strict authentication & remote admin monitoring:** Migrate the `StorageAdapter` in `src/lib/storage.ts` to a server-backed solution such as **Supabase Auth + Row Level Security** or **Firebase Auth + Firestore Security Rules**.

## Built-in Hardening
- Strict production `Content-Security-Policy` (CSP), `no-referrer`, and `X-Content-Type-Options: nosniff` injected at build time.
- Least-privilege GitHub Actions permissions (`persist-credentials: false`, explicit `permissions` blocks).
- Automated weekly dependency updates via Dependabot and `npm audit --audit-level=high` checks.
