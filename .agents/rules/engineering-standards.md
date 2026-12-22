## Engineering rules
- Server Components by default; add "use client" only for interactivity.
- Supabase: every table has RLS enabled and policies written in the same migration.
  Browser client from `@supabase/ssr` only in client components; server client in server code.
  Never expose the service-role key to the client.
- Pure domain logic (mileage, cost per km, service due) lives in `src/lib/os/` with unit tests.
- Components: Base UI primitives + cva variants + `cn()` helper. No new UI library without asking.
- Accessibility and mobile-first (360px) are acceptance criteria, not extras.