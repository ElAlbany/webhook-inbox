"use client";

import { useSyncExternalStore } from "react";
import { usePathname, useRouter } from "next/navigation";
import { LogOut, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";

import { useCurrentUser, useLogout } from "@/features/auth/hooks";

const pageTitles: Record<string, string> = {
  "/dashboard": "Dashboard",
  "/endpoints": "Endpoints",
  "/events": "Events",
  "/settings": "Settings",
};

export function AppHeader() {
  const pathname = usePathname();
  const router = useRouter();

  const { theme, setTheme } = useTheme();
  const { data } = useCurrentUser();
  const logoutMutation = useLogout();

  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const pageTitle = pathname.startsWith("/events/")
    ? "Event details"
    : (pageTitles[pathname] ?? "Webhook Inbox");

  async function handleLogout() {
    try {
      await logoutMutation.mutateAsync();
      router.replace("/login");
    } catch {
      // Keep the user on the current page if logout fails.
    }
  }

  return (
    <header className="flex h-16 items-center justify-between border-b border-border bg-background px-6">
      <h1 className="text-lg font-semibold">{pageTitle}</h1>

      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          disabled={!mounted}
          aria-label={
            theme === "dark" ? "Switch to light theme" : "Switch to dark theme"
          }
          title={
            theme === "dark" ? "Switch to light theme" : "Switch to dark theme"
          }
          className="rounded-md p-2 text-muted-foreground transition-colors hover:bg-surface hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring disabled:opacity-50"
        >
          {mounted && theme === "dark" ? (
            <Sun className="size-4" />
          ) : (
            <Moon className="size-4" />
          )}
        </button>

        <div className="hidden text-sm text-muted-foreground sm:block">
          {data?.user.email}
        </div>

        <button
          type="button"
          onClick={handleLogout}
          disabled={logoutMutation.isPending}
          className="flex items-center gap-2 rounded-md px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-surface hover:text-danger disabled:opacity-50"
        >
          <LogOut className="size-4" />
          <span className="hidden sm:inline">
            {logoutMutation.isPending ? "Logging out..." : "Logout"}
          </span>
        </button>
      </div>
    </header>
  );
}
