# Security Policy

## Reporting a Vulnerability
If you discover a security issue in **Shifa Arabisch**, please open a private security advisory in GitHub (**Security → Advisories → Report a vulnerability**) rather than posting it in a public issue.

## Security Architecture
Shifa Arabisch runs as a static React application on GitHub Pages backed by **Supabase** (Auth, Postgres with Row Level Security, and Realtime):

- **Real Authentication (Supabase Auth):** Learners and admins authenticate with email and password. Sessions auto-refresh securely and no hardcoded PINs exist in the frontend code.
- **Row Level Security (RLS):**
  - `public.profiles` stores each user's authorization `role` (`'learner'` or `'admin'`). Users can only update their own `display_name` (column-level grant prevents role escalation).
  - `public.learner_progress` is strictly scoped so learners can only read/write their own row (`(select auth.uid()) = user_id`), while only server-verified admins (`private.is_admin()`) can view all learners, quiz history, mistakes logs, and live activity.
  - `anon` role has zero table privileges.
- **Publishable Key Only:** Only the safe client-side publishable key (`sb_publishable_...`) is used in the browser — never a `service_role` or secret key.
- **Hardened Build:** Production builds inject a strict `Content-Security-Policy` (allowing only `'self'`, Google Fonts, and `https://*.supabase.co` / `wss://*.supabase.co`) and `referrer: no-referrer`.
- **Supply Chain & CI:** Pinned `@supabase/supabase-js` version, committed `package-lock.json`, Dependabot weekly updates, least-privilege GitHub Actions, and `npm audit --audit-level=high`.
