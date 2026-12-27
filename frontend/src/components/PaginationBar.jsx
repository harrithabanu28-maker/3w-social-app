import { ChevronLeft, ChevronRight } from 'lucide-react';

/**
 * Reusable pagination control bar displaying page numbers, Prev/Next buttons,
 * and total item count for efficient server-side pagination.
 */
export default function PaginationBar({ pagination, loading, onPageChange }) {
  const { page = 1, totalPages = 1, total = 0, limit = 5 } = pagination;
  if (total === 0) return null;

  const startItem = (page - 1) * limit + 1;
  const endItem = Math.min(page * limit, total);

  // Build compact page number list (up to 5 visible pages)
  const pages = [];
  const startPage = Math.max(1, page - 2);
  const endPage = Math.min(totalPages, startPage + 4);
  for (let p = startPage; p <= endPage; p += 1) {
    pages.push(p);
  }

  return (
    <div className="pagination-bar" aria-label="Feed Pagination">
      {totalPages > 1 && (
        <div className="pagination-controls">
          <button
            type="button"
            className="page-btn"
            disabled={loading || page <= 1}
            onClick={() => onPageChange(page - 1)}
            aria-label="Previous page"
          >
            <ChevronLeft size={16} />
          </button>

          {pages.map((p) => (
            <button
              key={p}
              type="button"
              className={`page-btn ${p === page ? 'page-btn--active' : ''}`}
              disabled={loading}
              onClick={() => onPageChange(p)}
            >
              {p}
            </button>
          ))}

          <button
            type="button"
            className="page-btn"
            disabled={loading || page >= totalPages}
            onClick={() => onPageChange(page + 1)}
            aria-label="Next page"
          >
            <ChevronRight size={16} />
          </button>
        </div>
      )}

      <span className="pagination-meta">
        Showing {startItem}–{endItem} of {total} posts (Page {page} of {totalPages})
      </span>
    </div>
  );
}
