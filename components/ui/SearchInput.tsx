"use client";

import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { useState, useEffect } from "react";
import { Search } from "lucide-react";
import { useDebounce } from "@/lib/hooks";

export function SearchInput({ placeholder = "Cari..." }: { placeholder?: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  
  const [term, setTerm] = useState(searchParams.get("q") || "");
  const debouncedTerm = useDebounce(term, 500);

  useEffect(() => {
    const params = new URLSearchParams(searchParams.toString());
    const currentQ = params.get("q") || "";

    if (debouncedTerm !== currentQ) {
      if (debouncedTerm) {
        params.set("q", debouncedTerm);
        // Reset page to 1 on new search if page param exists
        if (params.has("page")) params.set("page", "1");
      } else {
        params.delete("q");
      }
      router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    }
  }, [debouncedTerm, pathname, router, searchParams]);

  return (
    <div style={{ position: 'relative', width: '100%', maxWidth: '400px' }}>
      <Search 
        style={{ 
          position: 'absolute', 
          left: '0.75rem', 
          top: '50%', 
          transform: 'translateY(-50%)',
          color: 'var(--text-secondary)'
        }} 
        size={18} 
      />
      <input
        type="text"
        value={term}
        onChange={(e) => setTerm(e.target.value)}
        placeholder={placeholder}
        style={{
          width: '100%',
          padding: '0.625rem 1rem 0.625rem 2.5rem',
          borderRadius: '8px',
          border: '1px solid var(--border-color)',
          backgroundColor: 'var(--bg-primary)',
          color: 'var(--text-primary)',
          fontSize: '0.875rem'
        }}
      />
    </div>
  );
}
