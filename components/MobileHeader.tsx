"use client";

import { Hexagon } from "lucide-react";
import styles from "./MobileHeader.module.css";
import { NotificationBell } from "./NotificationBell";

export function MobileHeader({ title }: { title?: string }) {
  return (
    <header className={styles.mobileHeader}>
      <div className={styles.logo}>
        <Hexagon fill="var(--text-primary)" color="var(--text-primary)" size={20} />
        <span style={{ fontWeight: 800 }}>Votara</span>
      </div>
      {title && <span className={styles.title}>{title}</span>}
      <div style={{ marginLeft: "auto" }}>
        <NotificationBell />
      </div>
    </header>
  );
}
