"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface Props {
  totalPages: number;
}

export function TransactionPagination({ totalPages }: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const currentPage = Number(searchParams.get("page")) || 1;

  if (totalPages <= 1) return null;

  const goToPage = (page: number) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("page", page.toString());
    router.push(`?${params.toString()}`);
  };

  return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '1rem', marginTop: '2rem' }}>
      <Button 
        variant="secondary" 
        size="sm"
        disabled={currentPage <= 1} 
        onClick={() => goToPage(currentPage - 1)}
      >
        <ChevronLeft size={16} style={{ marginRight: '4px' }} />
        Sebelumnya
      </Button>
      
      <span style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', fontWeight: 500 }}>
        Halaman {currentPage} dari {totalPages}
      </span>
      
      <Button 
        variant="secondary" 
        size="sm"
        disabled={currentPage >= totalPages} 
        onClick={() => goToPage(currentPage + 1)}
      >
        Selanjutnya
        <ChevronRight size={16} style={{ marginLeft: '4px' }} />
      </Button>
    </div>
  );
}
