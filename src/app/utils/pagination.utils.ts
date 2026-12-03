import { PaginationItem } from '../types/cuisine-view.types';

/** Builds visible page numbers and inserts gap markers. */
export function buildPageNumbers(total: number, current: number): PaginationItem[] {
  return insertPageGaps(getVisiblePages(total, current));
}

/** Selects valid page numbers around the active page and list boundaries. */
function getVisiblePages(total: number, current: number): number[] {
  const pages = new Set([1, total, current - 1, current, current + 1]);
  addBoundaryPages(pages, total, current);
  return [...pages]
    .filter((page) => page >= 1 && page <= total)
    .sort((first, second) => first - second);
}

/** Adds extra page links near the beginning and end of pagination. */
function addBoundaryPages(pages: Set<number>, total: number, current: number): void {
  if (current <= 3) {
    pages.add(2);
    pages.add(3);
  }
  if (current >= total - 2) {
    pages.add(total - 2);
    pages.add(total - 1);
  }
}

/** Inserts an ellipsis wherever consecutive page numbers have a gap. */
function insertPageGaps(pages: number[]): PaginationItem[] {
  return pages.flatMap((page, index) =>
    index > 0 && page - pages[index - 1] > 1 ? ['ellipsis', page] : [page],
  );
}
