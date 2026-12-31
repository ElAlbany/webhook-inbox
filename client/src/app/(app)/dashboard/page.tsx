"use client";

import { useRouter } from "next/navigation";

import { useLogout } from "@/features/auth/hooks";

export default function DashboardPage() {
  const router = useRouter();
  const logoutMutation = useLogout();

  async function handleLogout() {
    try {
      await logoutMutation.mutateAsync();
      router.replace("/login");
    } catch {
      // Keep the user on the dashboard if logout fails.
    }
  }

  return (
    <main className="p-8">
      <h1 className="text-2xl font-semibold">Dashboard</h1>

      <button
        onClick={handleLogout}
        disabled={logoutMutation.isPending}
        className="mt-6 rounded-md bg-surface border border-border px-4 py-2 text-sm hover:bg-surface-elevated disabled:opacity-60"
      >
        {logoutMutation.isPending ? "Logging out..." : "Logout"}
      </button>
    </main>
  );
}
