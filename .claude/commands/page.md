Add a new Astro page: "$ARGUMENTS".

Parse the argument to determine:
- **Route path** — derive from the name (e.g. "user profile" → `frontend/src/pages/profile/index.astro`)
- **Protected or public** — if the name contains words like "dashboard", "settings", "profile", "account", "admin", treat it as protected; otherwise ask

## Protected page template

If protected, model after `frontend/src/pages/dashboard/index.astro`:
1. Fetch session from the backend at `${PUBLIC_API_URL}/api/auth/session`
2. If session is null or invalid, `return Astro.redirect('/login')`
3. Pass user data as props to child components

```astro
---
import Layout from '../../layouts/Layout.astro';

const apiUrl = import.meta.env.PUBLIC_API_URL;
const sessionRes = await fetch(`${apiUrl}/api/auth/session`, {
  headers: { cookie: Astro.request.headers.get('cookie') ?? '' },
});
const session = await sessionRes.json();
if (!session?.user) return Astro.redirect('/login');
const { user } = session;
---
<Layout title="Page Title">
  <!-- page content -->
</Layout>
```

## Public page template

If public, model after `frontend/src/pages/index.astro`: use `Layout.astro`, no session fetch.

## Design requirements

Apply the brutalist design system from CLAUDE.md:
- Page containers: `border-2 border-black bg-white p-6`
- Headings: `font-black uppercase text-4xl`
- Use `<Card>` and `<Button>` components from `frontend/src/components/ui/`
- Hard shadows on interactive elements: `shadow-[4px_4px_0px_0px_#000]`
- No `rounded-*` classes anywhere

## After creating the page

Print the full file path created and the URL where it will be accessible.
