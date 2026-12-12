import type { AuthenticatedUser } from "@/lib/server/auth";
import { query } from "@/lib/server/db";

export async function ensureUserRow(
  user: AuthenticatedUser,
  explicitName?: string,
  explicitImage?: string,
): Promise<void> {
  const email = user.email || `${user.uid}@firebase.local`;
  const name = explicitName ?? user.name ?? "";
  const image = explicitImage ?? "";

  await query(
    `
      INSERT INTO users (uid, email, name, image)
      VALUES ($1, $2, $3, $4)
      ON CONFLICT (uid) DO UPDATE SET
        email = EXCLUDED.email,
        name = CASE WHEN users.name = '' AND EXCLUDED.name <> '' THEN EXCLUDED.name ELSE users.name END,
        image = CASE WHEN users.image = '' AND EXCLUDED.image <> '' THEN EXCLUDED.image ELSE users.image END,
        updated_at = NOW()
    `,
    [user.uid, email, name, image],
  );
}
