import React, { useState, useMemo, type ReactNode } from "react";
import {
  ChevronUp,
  ChevronDown,
  ChevronsUpDown,
  Search,
  ChevronLeft,
  ChevronRight,
  Inbox,
} from "lucide-react";
import EmptyState from "./EmptyState";

export interface ColumnDef<T> {
  key: string;
  header: string;
  accessor?: (item: T) => string | number | boolean | null | undefined;
  render?: (item: T, index: number) => ReactNode;
  sortable?: boolean;
  align?: "left" | "center" | "right";
  className?: string;
  headerClassName?: string;
}

export type PageSizeOption = 10 | 25 | 50 | "all";

export interface DataTableProps<T> {
  data: T[];
  columns: ColumnDef<T>[];
  keyExtractor: (item: T, index: number) => string;
  searchable?: boolean;
  searchPlaceholder?: string;
  searchFilter?: (item: T, query: string) => boolean;
  initialSortKey?: string;
  initialSortDir?: "asc" | "desc";
  pageSizeOptions?: PageSizeOption[];
  initialPageSize?: PageSizeOption;
  onRowClick?: (item: T) => void;
  emptyState?: ReactNode;
  emptyTitle?: string;
  emptyMessage?: string;
  renderMobileCard?: (item: T, index: number) => ReactNode;
  className?: string;
  tableClassName?: string;
  toolbarExtra?: ReactNode;
}

export default function DataTable<T>({
  data,
  columns,
  keyExtractor,
  searchable = true,
  searchPlaceholder = "Search records...",
  searchFilter,
  initialSortKey,
  initialSortDir = "asc",
  pageSizeOptions = [10, 25, 50, "all"],
  initialPageSize = 10,
  onRowClick,
  emptyState,
  emptyTitle = "No records found",
  emptyMessage = "No data matches your current search or filters.",
  renderMobileCard,
  className = "",
  tableClassName = "",
  toolbarExtra,
}: DataTableProps<T>) {
  const [searchQuery, setSearchQuery] = useState("");
  const [sortKey, setSortKey] = useState<string | undefined>(initialSortKey);
  const [sortDir, setSortDir] = useState<"asc" | "desc">(initialSortDir);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState<PageSizeOption>(initialPageSize);

  // 1. Filter
  const filteredData = useMemo(() => {
    if (!searchQuery.trim()) return data;
    const query = searchQuery.toLowerCase().trim();

    if (searchFilter) {
      return data.filter((item) => searchFilter(item, query));
    }

    return data.filter((item) => {
      return columns.some((col) => {
        let val: any;
        if (col.accessor) {
          val = col.accessor(item);
        } else {
          val = (item as any)[col.key];
        }
        if (val == null) return false;
        return String(val).toLowerCase().includes(query);
      });
    });
  }, [data, searchQuery, searchFilter, columns]);

  // 2. Sort
  const sortedData = useMemo(() => {
    if (!sortKey) return filteredData;
    const col = columns.find((c) => c.key === sortKey);
    if (!col) return filteredData;

    return [...filteredData].sort((a, b) => {
      let valA: any = col.accessor ? col.accessor(a) : (a as any)[sortKey];
      let valB: any = col.accessor ? col.accessor(b) : (b as any)[sortKey];

      if (valA == null && valB == null) return 0;
      if (valA == null) return 1;
      if (valB == null) return -1;

      if (typeof valA === "number" && typeof valB === "number") {
        return sortDir === "asc" ? valA - valB : valB - valA;
      }

      const strA = String(valA).toLowerCase();
      const strB = String(valB).toLowerCase();
      const cmp = strA.localeCompare(strB);
      return sortDir === "asc" ? cmp : -cmp;
    });
  }, [filteredData, sortKey, sortDir, columns]);

  // 3. Paginate
  const totalItems = sortedData.length;
  const effectivePageSize = pageSize === "all" ? totalItems : pageSize;
  const totalPages =
    pageSize === "all" || effectivePageSize === 0
      ? 1
      : Math.ceil(totalItems / effectivePageSize);

  const paginatedData = useMemo(() => {
    if (pageSize === "all") return sortedData;
    const start = (currentPage - 1) * effectivePageSize;
    return sortedData.slice(start, start + effectivePageSize);
  }, [sortedData, currentPage, pageSize, effectivePageSize]);

  const handleSort = (key: string, sortable?: boolean) => {
    if (!sortable) return;
    if (sortKey === key) {
      if (sortDir === "asc") {
        setSortDir("desc");
      } else {
        setSortKey(undefined);
        setSortDir("asc");
      }
    } else {
      setSortKey(key);
      setSortDir("asc");
    }
    setCurrentPage(1);
  };

  const startRecord =
    totalItems === 0
      ? 0
      : pageSize === "all"
        ? 1
        : (currentPage - 1) * effectivePageSize + 1;
  const endRecord =
    pageSize === "all"
      ? totalItems
      : Math.min(currentPage * (pageSize as number), totalItems);

  return (
    <div className={`space-y-3.5 ${className}`}>
      {/* Toolbar */}
      {(searchable || toolbarExtra) && (
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          {searchable && (
            <div className="relative flex-grow max-w-sm">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder={searchPlaceholder}
                className="w-full h-10 pl-9 pr-4 bg-white/5 border border-white/10 rounded-xl text-xs sm:text-sm text-white placeholder-gray-500 outline-none focus:border-brand-blue/50 focus-visible:ring-2 focus-visible:ring-brand-blue transition-all"
              />
            </div>
          )}

          {toolbarExtra && <div className="flex items-center gap-2">{toolbarExtra}</div>}
        </div>
      )}

      {/* Main Content */}
      {paginatedData.length === 0 ? (
        emptyState ?? (
          <EmptyState
            icon={<Inbox className="w-8 h-8" />}
            title={emptyTitle}
            message={emptyMessage}
          />
        )
      ) : (
        <>
          {/* Mobile Stacked Cards (below 768px if renderMobileCard provided) */}
          {renderMobileCard && (
            <div className="md:hidden space-y-3">
              {paginatedData.map((item, index) => (
                <div
                  key={keyExtractor(item, index)}
                  onClick={() => onRowClick?.(item)}
                  className={onRowClick ? "cursor-pointer" : ""}
                >
                  {renderMobileCard(item, index)}
                </div>
              ))}
            </div>
          )}

          {/* Table Container (visible on desktop or if no mobile card renderer) */}
          <div
            className={`rounded-2xl border border-white/10 glass overflow-hidden ${
              renderMobileCard ? "hidden md:block" : "block"
            }`}
          >
            <div className="overflow-x-auto custom-scrollbar">
              <table className={`w-full text-left text-xs sm:text-sm ${tableClassName}`}>
                <thead className="bg-neutral-950/90 backdrop-blur-md sticky top-0 z-10 border-b border-white/10 text-[11px] font-bold uppercase tracking-wider text-gray-400">
                  <tr>
                    {columns.map((col) => {
                      const isSorted = sortKey === col.key;
                      const alignClass =
                        col.align === "right"
                          ? "text-right"
                          : col.align === "center"
                            ? "text-center"
                            : "text-left";

                      return (
                        <th
                          key={col.key}
                          scope="col"
                          aria-sort={
                            isSorted
                              ? sortDir === "asc"
                                ? "ascending"
                                : "descending"
                              : "none"
                          }
                          onClick={() => handleSort(col.key, col.sortable)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              handleSort(col.key, col.sortable);
                            }
                          }}
                          tabIndex={col.sortable ? 0 : undefined}
                          className={`px-4 py-3 font-semibold select-none ${alignClass} ${
                            col.sortable
                              ? "cursor-pointer hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
                              : ""
                          } ${col.headerClassName ?? ""}`}
                        >
                          <div
                            className={`inline-flex items-center gap-1.5 ${
                              col.align === "right"
                                ? "flex-row-reverse"
                                : col.align === "center"
                                  ? "justify-center"
                                  : ""
                            }`}
                          >
                            <span>{col.header}</span>
                            {col.sortable && (
                              <span className="shrink-0 text-gray-500">
                                {isSorted ? (
                                  sortDir === "asc" ? (
                                    <ChevronUp className="w-3.5 h-3.5 text-brand-blue" />
                                  ) : (
                                    <ChevronDown className="w-3.5 h-3.5 text-brand-blue" />
                                  )
                                ) : (
                                  <ChevronsUpDown className="w-3 h-3 opacity-50" />
                                )}
                              </span>
                            )}
                          </div>
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {paginatedData.map((item, index) => {
                    const key = keyExtractor(item, index);
                    return (
                      <tr
                        key={key}
                        onClick={() => onRowClick?.(item)}
                        onKeyDown={(e) => {
                          if (onRowClick && (e.key === "Enter" || e.key === " ")) {
                            e.preventDefault();
                            onRowClick(item);
                          }
                        }}
                        tabIndex={onRowClick ? 0 : undefined}
                        className={`transition-colors ${
                          onRowClick
                            ? "cursor-pointer hover:bg-white/[0.04] focus-visible:outline-none focus-visible:bg-white/[0.04]"
                            : "hover:bg-white/[0.02]"
                        }`}
                      >
                        {columns.map((col) => {
                          const alignClass =
                            col.align === "right"
                              ? "text-right"
                              : col.align === "center"
                                ? "text-center"
                                : "text-left";

                          let cellContent: ReactNode;
                          if (col.render) {
                            cellContent = col.render(item, index);
                          } else if (col.accessor) {
                            cellContent = String(col.accessor(item) ?? "");
                          } else {
                            cellContent = String((item as any)[col.key] ?? "");
                          }

                          return (
                            <td
                              key={col.key}
                              className={`px-4 py-3 text-gray-300 font-mono text-xs ${alignClass} ${col.className ?? ""}`}
                            >
                              {cellContent}
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Pagination Controls */}
      {totalItems > 0 && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-1 py-1 text-xs text-gray-400">
          <div className="flex items-center gap-2">
            <span>
              Showing <span className="font-semibold text-white">{startRecord}</span> to{" "}
              <span className="font-semibold text-white">{endRecord}</span> of{" "}
              <span className="font-semibold text-white">{totalItems}</span> records
            </span>
          </div>

          <div className="flex items-center gap-3">
            {/* Rows Per Page */}
            <div className="flex items-center gap-1.5">
              <span>Rows:</span>
              <select
                aria-label="Rows per page"
                value={pageSize}
                onChange={(e) => {
                  const val = e.target.value === "all" ? "all" : Number(e.target.value);
                  setPageSize(val as PageSizeOption);
                  setCurrentPage(1);
                }}
                className="h-8 px-2 bg-white/5 border border-white/10 rounded-lg text-white font-mono text-xs outline-none focus:border-brand-blue/50 focus-visible:ring-2 focus-visible:ring-brand-blue cursor-pointer"
              >
                {pageSizeOptions.map((opt) => (
                  <option key={String(opt)} value={opt} className="bg-neutral-900 text-white">
                    {opt === "all" ? "All" : opt}
                  </option>
                ))}
              </select>
            </div>

            {/* Prev / Next Page */}
            {pageSize !== "all" && totalPages > 1 && (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage <= 1}
                  className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed border border-white/10 flex items-center justify-center text-white transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
                  aria-label="Previous Page"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="font-mono text-xs px-2 text-gray-300">
                  {currentPage} / {totalPages}
                </span>
                <button
                  type="button"
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  disabled={currentPage >= totalPages}
                  className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed border border-white/10 flex items-center justify-center text-white transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
                  aria-label="Next Page"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

