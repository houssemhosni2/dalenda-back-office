"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useAuth } from "@/components/providers/auth-provider";
import { useIdleTimeout } from "@/hooks/use-idle-timeout";
import { useLocalePath } from "@/hooks/use-locale";
import {
  IDLE_TIMEOUT_MINUTES,
  IDLE_WARNING_BEFORE_LOGOUT_SECONDS,
} from "@/lib/constants";

/**
 * Auto-logout after IDLE_TIMEOUT_MINUTES of user inactivity. Mounted
 * once inside the (auth) layout — only effective for logged-in users.
 * Shows a sonner warning toast with a "Stay logged in" action a minute
 * before logout, so a user briefly away from keyboard can recover.
 */
export function IdleLogout() {
  const { isAuthenticated, logout } = useAuth();
  const router = useRouter();
  const localePath = useLocalePath();
  const warningToastIdRef = useRef<string | number | null>(null);

  const { warningCountdown, reset } = useIdleTimeout({
    timeoutMs: IDLE_TIMEOUT_MINUTES * 60 * 1000,
    warnBeforeMs: IDLE_WARNING_BEFORE_LOGOUT_SECONDS * 1000,
    enabled: isAuthenticated,
    onIdle: async () => {
      // Dismiss any lingering warning before showing the final notice
      if (warningToastIdRef.current !== null) {
        toast.dismiss(warningToastIdRef.current);
        warningToastIdRef.current = null;
      }
      await logout();
      router.replace(localePath("/dashboard/admin-login"));
      toast.info("Session expirée pour inactivité", {
        description: `Tu as été déconnecté après ${IDLE_TIMEOUT_MINUTES} minutes sans activité. Reconnecte-toi pour continuer.`,
        duration: 8000,
      });
    },
  });

  // Show / update the warning toast as the countdown ticks
  useEffect(() => {
    if (warningCountdown === null) {
      if (warningToastIdRef.current !== null) {
        toast.dismiss(warningToastIdRef.current);
        warningToastIdRef.current = null;
      }
      return;
    }

    const message = `Déconnexion automatique dans ${warningCountdown}s`;
    const description = "Tu vas être déconnecté pour inactivité. Clique \"Rester connecté\" pour continuer.";

    if (warningToastIdRef.current === null) {
      warningToastIdRef.current = toast.warning(message, {
        description,
        duration: Infinity,
        action: {
          label: "Rester connecté",
          onClick: () => {
            reset();
          },
        },
      });
    } else {
      // Update countdown in place — sonner doesn't have a true "update"
      // API, so we recreate with the same id-style approach.
      toast.warning(message, {
        id: warningToastIdRef.current,
        description,
        duration: Infinity,
        action: {
          label: "Rester connecté",
          onClick: () => {
            reset();
          },
        },
      });
    }
  }, [warningCountdown, reset]);

  return null;
}
