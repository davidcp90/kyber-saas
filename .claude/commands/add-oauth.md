Add OAuth authentication with the provider: "$ARGUMENTS".

Read `backend/src/auth/auth.ts` and `frontend/src/lib/auth-client.ts` before making changes.

## Step 1 — Backend: add social provider

In `backend/src/auth/auth.ts`, import and add the social plugin:

```typescript
import { betterAuth } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
// Add import for socialProviders if not present

export const auth = betterAuth({
  // ... existing config
  socialProviders: {
    $ARGUMENTS: {
      clientId: process.env.$ARGUMENTS_CLIENT_ID as string,
      clientSecret: process.env.$ARGUMENTS_CLIENT_SECRET as string,
    },
  },
});
```

Look up the exact Better Auth plugin name and config shape for "$ARGUMENTS" from the existing pattern in the file.

## Step 2 — Frontend: expose the provider

In `frontend/src/lib/auth-client.ts`, ensure the auth client is configured to expose social sign-in. Add a helper export if it simplifies usage in forms.

## Step 3 — Add sign-in button

Add an OAuth sign-in button to `frontend/src/components/features/auth/AuthForms.tsx`. Style it following the brutalist design system:
- `border-2 border-black rounded-none bg-white text-black font-bold uppercase`
- Hard shadow: `shadow-[4px_4px_0px_0px_#000]`
- On click: call `authClient.signIn.social({ provider: '$ARGUMENTS', callbackURL: '/dashboard' })`

## Step 4 — Environment variables

Add to `.env.example`:
```
$ARGUMENTS_CLIENT_ID=your-client-id-here
$ARGUMENTS_CLIENT_SECRET=your-client-secret-here
```

## Step 5 — Callback URL

Print the callback URL the developer must register in the $ARGUMENTS developer console:
```
http://localhost:3000/api/auth/callback/$ARGUMENTS
```

## After completing

Print a checklist of manual steps the developer needs to complete outside the codebase (OAuth app creation, redirect URI registration, etc.).
