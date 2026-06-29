"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { LogOut, User, Settings } from "lucide-react";
import styles from "./UserProfileMenu.module.css";
import { useRouter } from "next/navigation";

interface UserProfileMenuProps {
  user: {
    fullName: string;
    email: string;
    role: string;
  };
}

export function UserProfileMenu({ user }: UserProfileMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/";
  };

  const userInitial = user.fullName ? user.fullName.charAt(0).toUpperCase() : "U";

  return (
    <div className={styles.container} ref={menuRef}>
      <button 
        className={styles.profileButton}
        onClick={() => setIsOpen(!isOpen)}
        aria-label="User menu"
      >
        <div className={styles.avatarMini}>{userInitial}</div>
      </button>

      {isOpen && (
        <div className={styles.dropdown}>
          <div className={styles.header}>
            <div className={styles.avatarLarge}>{userInitial}</div>
            <div className={styles.userInfo}>
              <p className={styles.userName}>{user.fullName}</p>
              <p className={styles.userEmail}>{user.email}</p>
            </div>
          </div>
          
          <div className={styles.actions}>
            <button 
              className={styles.actionBtn}
              onClick={() => {
                setIsOpen(false);
                router.push("/dashboard/profile/edit");
              }}
            >
              <User size={18} />
              <span>Edit Profil</span>
            </button>
            <button 
              className={`${styles.actionBtn} ${styles.logoutBtn}`}
              onClick={handleLogout}
            >
              <LogOut size={18} />
              <span>Log out</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
