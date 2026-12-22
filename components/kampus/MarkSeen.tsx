"use client";

import { useEffect } from "react";
import { markKampusSeen } from "@/app/panel/kampus/actions";

/** Bildirimler sayfası açılınca Kampüs rozetini sıfırlar */
export default function MarkSeen({ unread }: { unread: number }) {
  useEffect(() => {
    if (unread > 0) markKampusSeen();
  }, [unread]);
  return null;
}
