"use client";

import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { Search } from "lucide-react";
import { useState, useEffect } from "react";
import styles from "./TransactionControls.module.css";

export function TransactionControls({ placeholder = "Cari..." }: { placeholder?: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const pathname = usePathname();
  
  const currentQuery = searchParams.get("q") || "";
  const currentStatus = searchParams.get("status") || "all";
  const currentType = searchParams.get("type") || "all";

  const [query, setQuery] = useState(currentQuery);

  // Sync state with URL if URL changes externally
  useEffect(() => {
    setQuery(currentQuery);
  }, [currentQuery]);

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      if (query !== currentQuery) {
        updateParams({ q: query, page: "1" });
      }
    }, 500);
    return () => clearTimeout(timer);
  }, [query, currentQuery, pathname, searchParams]);

  const updateParams = (updates: Record<string, string>) => {
    const params = new URLSearchParams(searchParams.toString());
    Object.entries(updates).forEach(([key, value]) => {
      if (value && value !== "all") {
        params.set(key, value);
      } else {
        params.delete(key);
      }
    });
    router.replace(`${pathname}?${params.toString()}`);
  };

  return (
    <div className={styles.controlsContainer}>
      <div className={styles.searchBox}>
        <Search className={styles.searchIcon} size={18} />
        <input 
          type="text" 
          placeholder={placeholder}  
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className={styles.searchInput}
        />
      </div>
      
      <div className={styles.filters}>
        <select 
          value={currentStatus} 
          onChange={(e) => updateParams({ status: e.target.value, page: "1" })}
          className={styles.select}
        >
          <option value="all">Semua Status</option>
          <option value="paid">Berhasil (Paid)</option>
          <option value="pending">Menunggu (Pending)</option>
          <option value="failed">Gagal (Failed)</option>
        </select>
        
        <select 
          value={currentType} 
          onChange={(e) => updateParams({ type: e.target.value, page: "1" })}
          className={styles.select}
        >
          <option value="all">Semua Event</option>
          <option value="voting">Voting</option>
          <option value="ticket">Tiket</option>
        </select>
      </div>
    </div>
  );
}
