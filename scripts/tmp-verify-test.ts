import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });

import { initializeApp, cert, getApps } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";

async function main() {
  const projectId = process.env.FIREBASE_ADMIN_PROJECT_ID!;
  const clientEmail = process.env.FIREBASE_ADMIN_CLIENT_EMAIL!;
  const privateKey = process.env.FIREBASE_ADMIN_PRIVATE_KEY!.replace(/\\n/g, "\n");

  if (!getApps()[0]) {
    initializeApp({ credential: cert({ projectId, clientEmail, privateKey }), projectId });
  }
  const auth = getAuth();
  const list = await auth.listUsers(1);
  const email = list.users[0].email!;
  console.log("email:", email);

  const cases: { label: string; opts?: any }[] = [
    { label: "no url" },
    { label: "firebaseapp.com", opts: { url: "https://apron-c8bd8.firebaseapp.com/verify", handleCodeInApp: false } },
    { label: "localhost", opts: { url: "http://localhost:3000/verify", handleCodeInApp: false } },
    { label: "sherryblossom.com", opts: { url: "https://sherryblossom.com/verify", handleCodeInApp: false } },
  ];

  for (const c of cases) {
    await new Promise((r) => setTimeout(r, 1500));
    try {
      const link = await auth.generateEmailVerificationLink(email, c.opts);
      console.log(`[OK]   ${c.label}:`, link.slice(0, 100));
    } catch (e: any) {
      console.log(`[FAIL] ${c.label}:`, e?.message?.slice(0, 160));
    }
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
