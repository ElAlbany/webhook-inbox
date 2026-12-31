"use client";

import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";

import { getCsrfToken, getCurrentUser } from "./api";
import { authKeys } from "./queries";
import { ApiError } from "@/lib/api/client";

export function AuthInitializer({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient();
  const [isReady, setIsReady] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function initialize() {
      try {
        await getCsrfToken();

        try {
          await queryClient.query({
            queryKey: authKeys.currentUser(),
            queryFn: getCurrentUser,
            retry: false,
          });
        } catch (err) {
          if (!(err instanceof ApiError) || err.status !== 401) {
            throw err;
          }
        }

        if (!cancelled) {
          setIsReady(true);
        }
      } catch {
        if (!cancelled) {
          setError(true);
        }
      }
    }

    initialize();

    return () => {
      cancelled = true;
    };
  }, [queryClient]);

  if (error) {
    return <p>Unable to connect to the server. Please refresh the page.</p>;
  }

  if (!isReady) {
    return <p>Initializing application...</p>;
  }

  return children;
}
