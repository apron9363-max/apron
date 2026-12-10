"use server";

import { z } from "zod";
import {
  createDeposit,
  getSettings,
  getUser,
  listDepositsByUser,
} from "@/lib/firestore";
import { verifySessionCookie } from "@/lib/server/session";
import { resolveDepositPackages } from "@/lib/constants";
import { depositRequestSchema } from "@/lib/validations/schemas";
import type { DepositDoc, SettingsDoc } from "@/types";

export type DepositConfig = {
  packages: Array<{ id: string; label: string; priceNgn: number; coins: number }>;
  bank: { bankName: string; accountNumber: string; accountName: string };
};

/** Platform bank details + fixed packages shown on the Buy coins page. */
export async function getDepositConfigAction(): Promise<
  { ok: true; config: DepositConfig } | { ok: false; error: string }
> {
  const session = await verifySessionCookie();
  if (!session) return { ok: false, error: "Unauthenticated" };
  const s = (await getSettings()) as SettingsDoc;
  return {
    ok: true,
    config: {
      packages: resolveDepositPackages(s.depositPackages),
      bank: {
        bankName: s.depositBankName ?? "",
        accountNumber: s.depositBankAccountNumber ?? "",
        accountName: s.depositBankAccountName ?? "",
      },
    },
  };
}

export async function requestDepositAction(
  input: z.infer<typeof depositRequestSchema>,
) {
  const session = await verifySessionCookie();
  if (!session) return { ok: false, error: "Unauthenticated" };
  if (session.status === "banned") return { ok: false, error: "Banned" };

  const parsed = depositRequestSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid input",
    };
  }

  const pkg = resolveDepositPackages(
    ((await getSettings()) as SettingsDoc).depositPackages,
  ).find((p) => p.id === parsed.data.packageId);
  if (!pkg) return { ok: false, error: "Unknown package" };

  const user = await getUser(session.uid);
  if (!user) return { ok: false, error: "No user" };

  const now = Date.now();
  const created = await createDeposit({
    userId: session.uid,
    packageId: pkg.id,
    amountNgn: pkg.priceNgn,
    coins: pkg.coins,
    status: "pending",
    reference: parsed.data.reference.trim(),
    proof: parsed.data.proof?.trim() || undefined,
    createdAt: now,
  });

  return { ok: true, depositId: created.id, deposit: created };
}

export async function listMyDepositsAction(): Promise<{
  ok: boolean;
  deposits: DepositDoc[];
  error?: string;
}> {
  const session = await verifySessionCookie();
  if (!session) return { ok: false, error: "Unauthenticated", deposits: [] };
  const list = await listDepositsByUser(session.uid, 50);
  return { ok: true, deposits: list };
}
