"use client";

import * as React from "react";
import Link from "next/link";
import { Menu, Bell, UserRound, Coins } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { SherryblossomIcon } from "@/components/icons/SherryblossomIcon";
import { CurrencySelector } from "./CurrencySelector";
import {
  listMyNotificationsAction,
  markAllNotificationsReadAction,
  markNotificationReadAction,
} from "@/server/actions/notificationActions";
import { formatDateTime, cn } from "@/lib/utils";
import type { NotificationDoc } from "@/types";

interface HeaderProps {
  onOpenMenu: () => void;
  title?: string;
}

export const Header = React.forwardRef<HTMLButtonElement, HeaderProps>(
  function Header({ onOpenMenu, title }, ref) {
    const [open, setOpen] = React.useState(false);
    const [items, setItems] = React.useState<NotificationDoc[]>([]);
    const [unread, setUnread] = React.useState(0);
    const [, startTx] = React.useTransition();

    const refresh = React.useCallback(() => {
      startTx(async () => {
        const res = await listMyNotificationsAction();
        if (res.ok) {
          setItems(res.notifications);
          setUnread(res.unread);
        }
      });
    }, []);

    React.useEffect(() => {
      refresh();
    }, [refresh]);

    function toggle() {
      setOpen((v) => {
        if (!v) refresh();
        return !v;
      });
    }

    function onOpenItem(n: NotificationDoc) {
      if (n.read) return;
      setItems((prev) => prev.map((x) => (x.id === n.id ? { ...x, read: true } : x)));
      setUnread((u) => Math.max(0, u - 1));
      startTx(async () => {
        await markNotificationReadAction({ id: n.id });
      });
    }

    function markAll() {
      setItems((prev) => prev.map((x) => ({ ...x, read: true })));
      setUnread(0);
      startTx(async () => {
        await markAllNotificationsReadAction();
      });
    }

    return (
      <header className="sticky top-0 z-20 px-4 pt-4">
        <div className="glass !p-3 flex items-center gap-3">
          <Button
            ref={ref}
            variant="ghost"
            size="icon"
            onClick={onOpenMenu}
            aria-label="Open menu"
            className="h-10 w-10"
          >
            <Menu size={18} />
          </Button>
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <SherryblossomIcon size={26} />
            {title ? (
              <div className="truncate text-base font-semibold text-white">
                {title}
              </div>
            ) : (
              <div className="flex flex-col leading-tight min-w-0">
                <span className="text-sm font-bold text-gradient-gold">
                  SHERRYBLOSSOM
                </span>
                <span className="text-[11px] text-white/60 truncate">
                  Earn SBC, daily
                </span>
              </div>
            )}
          </div>
          <CurrencySelector />
          <div className="relative">
            <Button
              variant="ghost"
              size="icon"
              className="h-10 w-10"
              aria-label="Notifications"
              onClick={toggle}
            >
              <Bell size={18} />
              {unread > 0 ? (
                <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-sherryblossom-pink px-1 text-[10px] font-bold text-white">
                  {unread > 9 ? "9+" : unread}
                </span>
              ) : null}
            </Button>

            {open ? (
              <>
                <div
                  className="fixed inset-0 z-30"
                  onClick={() => setOpen(false)}
                  aria-hidden
                />
                <div className="absolute right-0 top-full z-40 mt-2 w-80 max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-white/10 bg-[#1a1024] shadow-2xl">
                  <div className="flex items-center justify-between border-b border-white/10 px-3 py-2.5">
                    <span className="text-sm font-semibold text-white">
                      Notifications
                    </span>
                    {unread > 0 ? (
                      <button
                        onClick={markAll}
                        className="text-[11px] text-sherryblossom-gold hover:underline"
                      >
                        Mark all read
                      </button>
                    ) : null}
                  </div>
                  <div className="max-h-80 overflow-y-auto">
                    {items.length === 0 ? (
                      <div className="px-3 py-8 text-center text-xs text-white/50">
                        No notifications yet.
                      </div>
                    ) : (
                      items.map((n) => (
                        <button
                          key={n.id}
                          onClick={() => onOpenItem(n)}
                          className={cn(
                            "flex w-full items-start gap-2.5 border-b border-white/5 px-3 py-3 text-left transition hover:bg-white/5",
                            !n.read && "bg-sherryblossom-gold/[0.06]",
                          )}
                        >
                          <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-sherryblossom-gold">
                            <Coins size={13} />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="flex items-center gap-2">
                              <span className="truncate text-xs font-semibold text-white">
                                {n.title}
                              </span>
                              {!n.read ? (
                                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-sherryblossom-pink" />
                              ) : null}
                            </span>
                            <span className="mt-0.5 block text-[11px] leading-snug text-white/60">
                              {n.body}
                            </span>
                            <span className="mt-1 block text-[10px] text-white/40">
                              {formatDateTime(n.createdAt)}
                            </span>
                          </span>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              </>
            ) : null}
          </div>
          <Link
            href="/settings"
            aria-label="Account settings"
            title="Account settings"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/20 bg-white/5 text-white/80 transition hover:border-sherryblossom-gold/40 hover:bg-white/10 hover:text-white"
          >
            <UserRound size={18} />
          </Link>
        </div>
      </header>
    );
  },
);
