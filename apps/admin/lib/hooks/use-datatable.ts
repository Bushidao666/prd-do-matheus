import { useState, useMemo, type Dispatch, type SetStateAction } from 'react';
import { useQuery } from '@tanstack/react-query';

// Re-export React types for convenience
export type { Dispatch, SetStateAction };

export interface DataTableFilters {
  [key: string]: string | undefined;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: {
    total: number;
    page: number;
    pageSize: number;
    totalPages: number;
  };
}

export interface UseDataTableOptions {
  initialPageSize?: number;
  initialFilters?: DataTableFilters;
}

export interface UseDataTableReturn<T> {
  data: T[];
  meta: {
    total: number;
    page: number;
    pageSize: number;
    totalPages: number;
  };
  isLoading: boolean;
  isFetching: boolean;
  searchTerm: string;
  setSearchTerm: React.Dispatch<React.SetStateAction<string>>;
  filters: DataTableFilters;
  setFilters: React.Dispatch<React.SetStateAction<DataTableFilters>>;
  currentPage: number;
  setCurrentPage: React.Dispatch<React.SetStateAction<number>>;
  pageSize: number;
  setPageSize: React.Dispatch<React.SetStateAction<number>>;
}

export function useDataTable<T>(
  fetchFn: (params: {
    page: number;
    pageSize: number;
    search?: string;
    filters?: DataTableFilters;
  }) => Promise<PaginatedResponse<T>>,
  options?: UseDataTableOptions
): UseDataTableReturn<T> {
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(options?.initialPageSize || 10);
  const [searchTerm, setSearchTerm] = useState('');
  const [filters, setFilters] = useState<DataTableFilters>(options?.initialFilters || {});

  const queryParams = useMemo(
    () => ({
      page: currentPage,
      pageSize,
      search: searchTerm || undefined,
      filters: Object.keys(filters).length > 0 ? filters : undefined,
    }),
    [currentPage, pageSize, searchTerm, filters]
  );

  const { data, isLoading, isFetching } = useQuery({
    queryKey: ['datatable', queryParams],
    queryFn: () => fetchFn(queryParams),
    placeholderData: (previousData) => previousData,
  });

  return {
    data: data?.data || [],
    meta: data?.meta || {
      total: 0,
      page: currentPage,
      pageSize,
      totalPages: 0,
    },
    isLoading,
    isFetching,
    searchTerm,
    setSearchTerm,
    filters,
    setFilters,
    currentPage,
    setCurrentPage,
    pageSize,
    setPageSize,
  };
}
