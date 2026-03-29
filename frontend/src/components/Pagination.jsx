import React from 'react';
import { Button } from './ui/button';
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';

const Pagination = ({ total, skip, limit, onPageChange }) => {
  const currentPage = Math.floor(skip / limit) + 1;
  const totalPages = Math.ceil(total / limit);
  const from = skip + 1;
  const to = Math.min(skip + limit, total);

  if (totalPages <= 1) return null;

  const goTo = (page) => {
    const newSkip = (page - 1) * limit;
    onPageChange(newSkip);
  };

  const pageButtons = [];
  const maxVisible = 5;
  let start = Math.max(1, currentPage - Math.floor(maxVisible / 2));
  let end = Math.min(totalPages, start + maxVisible - 1);
  if (end - start + 1 < maxVisible) start = Math.max(1, end - maxVisible + 1);

  for (let i = start; i <= end; i++) {
    pageButtons.push(i);
  }

  return (
    <div className="flex items-center justify-between py-3 px-1" data-testid="pagination">
      <p className="text-sm text-muted-foreground">
        {from}-{to} de {total.toLocaleString()}
      </p>
      <div className="flex items-center gap-1">
        <Button variant="outline" size="sm" onClick={() => goTo(1)} disabled={currentPage === 1} className="h-8 w-8 p-0">
          <ChevronsLeft className="w-4 h-4" />
        </Button>
        <Button variant="outline" size="sm" onClick={() => goTo(currentPage - 1)} disabled={currentPage === 1} className="h-8 w-8 p-0" data-testid="prev-page">
          <ChevronLeft className="w-4 h-4" />
        </Button>
        {start > 1 && <span className="text-xs text-muted-foreground px-1">...</span>}
        {pageButtons.map(p => (
          <Button
            key={p}
            variant={p === currentPage ? 'default' : 'outline'}
            size="sm"
            onClick={() => goTo(p)}
            className={`h-8 w-8 p-0 text-xs ${p === currentPage ? 'bg-[hsl(217,91%,60%)]' : ''}`}
            data-testid={`page-${p}`}
          >
            {p}
          </Button>
        ))}
        {end < totalPages && <span className="text-xs text-muted-foreground px-1">...</span>}
        <Button variant="outline" size="sm" onClick={() => goTo(currentPage + 1)} disabled={currentPage === totalPages} className="h-8 w-8 p-0" data-testid="next-page">
          <ChevronRight className="w-4 h-4" />
        </Button>
        <Button variant="outline" size="sm" onClick={() => goTo(totalPages)} disabled={currentPage === totalPages} className="h-8 w-8 p-0">
          <ChevronsRight className="w-4 h-4" />
        </Button>
      </div>
    </div>
  );
};

export default Pagination;
