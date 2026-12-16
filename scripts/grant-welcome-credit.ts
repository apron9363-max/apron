import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });

import { FieldValue } from "firebase-admin/firestore";
import { appendBalanceEditLog, getAdminDb } from "@/lib/firestore";
import { COLLECTIONS, SIGNUP_BALANCE_CREDIT } from "@/lib/constants";
import type { UserDoc } from "@/types";

/**
 * One-off migration: add the welcome credit to every existing member's
 * Available Balance. Members are the `users` documents that are neither coach
 * mirrors (`isCoach`) nor admins; coaches are intentionally excluded.
 *
 * Idempotent: each credited member is stamped with `welcomeCreditAt`, and the
 * script skips anyone already stamped, so re-running never double-credits.
 *
 * Usage:
 *   npx tsx scripts/grant-welcome-credit.ts          # apply
 *   npx tsx scripts/grant-welcome-credit.ts --dry    # preview only
 */
const DRY_RUN = process.argv.includes("--dry");
const PAGE_SIZE = 300;

async function main() {
  if (
    !process.env.FIREBASE_ADMIN_PROJECT_ID ||
    !process.env.FIREBASE_ADMIN_CLIENT_EMAIL ||
    !process.env.FIREBASE_ADMIN_PRIVATE_KEY
  ) {
    console.log("== grant-welcome-credit ==");
    console.log(
      "[SKIP] Firebase admin env vars (FIREBASE_ADMIN_PROJECT_ID / CLIENT_EMAIL / PRIVATE_KEY) are not configured in .env.local",
    );
    process.exit(0);
  }

  const db = getAdminDb();
  const credit = SIGNUP_BALANCE_CREDIT;
  const now = Date.now();

  console.log("== grant-welcome-credit ==");
  console.log(`mode=${DRY_RUN ? "dry-run" : "apply"}  credit=${credit}`);
  console.log();

  let scanned = 0;
  let credited = 0;
  let skipped = 0;
  let last: FirebaseFirestore.QueryDocumentSnapshot | null = null;

  for (;;) {
    let query = db.collection(COLLECTIONS.users).limit(PAGE_SIZE);
    if (last) query = query.startAfter(last);
    const page = await query.get();
    if (page.empty) break;
    last = page.docs[page.docs.length - 1];

    for (const doc of page.docs) {
      scanned++;
      const data = doc.data() as UserDoc;

      if (data.role !== "user" || data.isCoach === true) {
        skipped++;
        continue;
      }
      if (typeof data.welcomeCreditAt === "number" && data.welcomeCreditAt > 0) {
        skipped++;
        continue;
      }

      const oldBalance = data.balance ?? 0;
      const newBalance = oldBalance + credit;

      if (!DRY_RUN) {
        // Atomic increment keeps concurrent writes safe; the stamp prevents a
        // second grant on any later run.
        await doc.ref.set(
          {
            balance: FieldValue.increment(credit),
            welcomeCreditAt: now,
            updatedAt: now,
          },
          { merge: true },
        );
        await appendBalanceEditLog({
          targetUid: doc.id,
          actorUid: "system",
          actorName: "Welcome credit migration",
          delta: credit,
          oldBalance,
          newBalance,
          oldTaskBalance: data.taskBalance ?? 0,
          newTaskBalance: data.taskBalance ?? 0,
          reason: `Welcome credit (SIGNUP_BALANCE_CREDIT=${credit})`,
        });
      }

      credited++;
      console.log(
        `  ${DRY_RUN ? "[dry] " : ""}${doc.id}  ${data.email ?? "-"}  ${oldBalance} → ${newBalance}`,
      );
    }

    if (page.size < PAGE_SIZE) break;
  }

  console.log();
  console.log(
    `scanned=${scanned}  credited=${credited}  skipped=${skipped}  total_credited=${credited * credit}`,
  );
  if (DRY_RUN) console.log("(dry-run: no writes were made)");
  process.exit(0);
}

main().catch((e) => {
  console.error("Unhandled grant-welcome-credit error:", e);
  process.exit(1);
});
