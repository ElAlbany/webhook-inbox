"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

import { useCurrentUser } from "./hooks";
import { ApiError } from "@/lib/api/client";

interface RouteGuardProps {
  children: React.ReactNode;
  requireAuth: boolean;
}

export function RouteGuard({ children, requireAuth }: RouteGuardProps) {
  const router = useRouter();
  const { data, error, isPending, isError, refetch } = useCurrentUser();

  const isUnauthorized = error instanceof ApiError && error.status === 401;

  const isAuthenticated = Boolean(data?.user);

  useEffect(() => {
    if (isPending) return;

    if (requireAuth && isUnauthorized) {
      router.replace("/login");
    }

    if (!requireAuth && isAuthenticated) {
      router.replace("/dashboard");
    }
  }, [requireAuth, isPending, isUnauthorized, isAuthenticated, router]);

  if (isPending) {
    return <p>Checking authentication...</p>;
  }

  if (isError && !isUnauthorized) {
    return (
      <div>
        <p>Unable to verify your session. Please try again.</p>
        <button onClick={() => refetch()}>Retry</button>
      </div>
    );
  }

  if (requireAuth) {
    return isAuthenticated ? children : <p>Redirecting...</p>;
  }

  return isAuthenticated ? <p>Redirecting...</p> : children;
}
