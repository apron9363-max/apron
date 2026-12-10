"use server";

import { z } from "zod";
import {
  listNotificationsByUser,
  markAllNotificationsRead,
  markNotificationRead,
} from "@/lib/firestore";
import { verifySessionCookie } from "@/lib/server/session";
import type { NotificationDoc } from "@/types";

export type NotificationsPayload = {
  ok: boolean;
  notifications: NotificationDoc[];
  unread: number;
  error?: string;
};

export async function listMyNotificationsAction(): Promise<NotificationsPayload> {
  const session = await verifySessionCookie();
  if (!session) return { ok: false, notifications: [], unread: 0, error: "Unauthenticated" };
  const list = await listNotificationsByUser(session.uid, 30);
  return {
    ok: true,
    notifications: list,
    unread: list.filter((n) => !n.read).length,
  };
}

export async function markNotificationReadAction(input: { id: string }) {
  const session = await verifySessionCookie();
  if (!session) return { ok: false, error: "Unauthenticated" };
  const parsed = z.object({ id: z.string().min(1) }).safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid input" };
  await markNotificationRead(session.uid, parsed.data.id);
  return { ok: true };
}

export async function markAllNotificationsReadAction() {
  const session = await verifySessionCookie();
  if (!session) return { ok: false, error: "Unauthenticated" };
  await markAllNotificationsRead(session.uid);
  return { ok: true };
}
