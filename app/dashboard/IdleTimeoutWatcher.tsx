"use client";

import { useEffect, useRef } from "react";
import { signOut } from "next-auth/react";

export default function IdleTimeoutWatcher({
  idleMinutes = 15,
}: {
  idleMinutes?: number;
}) {
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    const timeoutMs = idleMinutes * 60 * 1000;

    const resetTimer = () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        signOut({ callbackUrl: "/login?reason=idle" });
      }, timeoutMs);
    };

    const activityEvents = [
      "mousedown",
      "mousemove",
      "keydown",
      "scroll",
      "touchstart",
      "click",
    ];

    resetTimer();
    activityEvents.forEach((evt) =>
      window.addEventListener(evt, resetTimer, { passive: true })
    );

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      activityEvents.forEach((evt) =>
        window.removeEventListener(evt, resetTimer)
      );
    };
  }, [idleMinutes]);

  return null;
}
