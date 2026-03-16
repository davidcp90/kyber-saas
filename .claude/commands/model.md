Add a new Prisma database model for "$ARGUMENTS".

## Step 1 — Design the model

Read `backend/prisma/schema.prisma` to understand existing models and follow the same patterns:
- Use `@id @default(cuid())` for primary keys
- Include `createdAt DateTime @default(now())` and `updatedAt DateTime @updatedAt`
- Name models in PascalCase, fields in camelCase
- Use `@relation` for foreign keys with `onDelete: Cascade` where appropriate
- Add `@@map("snake_case_table_name")` for the table name

Based on the feature name "$ARGUMENTS", infer appropriate fields. If the name is ambiguous, define a sensible default schema and note assumptions at the end.

## Step 2 — Add to schema

Append the new model to `backend/prisma/schema.prisma`. If it relates to an existing model (especially `User`), add the reverse relation field on that model too.

## Step 3 — Migrate

Run the migration inside the running Docker container:
```bash
docker compose exec backend npx prisma migrate dev --name add_$ARGUMENTS
```

If Docker is not running, print the migration command for the developer to run manually.

## Step 4 — Regenerate client

```bash
docker compose exec backend npx prisma generate
```

## After completing

Print:
1. The full Prisma model that was added
2. Any relation fields added to existing models
3. The migration name created
4. A reminder to restart the backend container if it's running in watch mode
