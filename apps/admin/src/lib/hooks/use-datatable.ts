import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useDebounce } from './use-debounce';

export function useDataTable<T>(fetcher: (params: any) => Promise<{ data: T[], meta: any }>, initialPage = 1, initialPageSize = 20) {
  const [searchTerm, setSearchTerm] = useState('');
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [currentPage, setCurrentPage] = useState(initialPage);
  const [pageSize, setPageSize] = useState(initialPageSize);

  const debouncedSearchTerm = useDebounce(searchTerm, 300);

  const queryKey = ['datatable', { search: debouncedSearchTerm, filters, currentPage, pageSize }];

  const { data, isLoading, error, isFetching } = useQuery({
    queryKey,
    queryFn: () => fetcher({ 
      search: debouncedSearchTerm || undefined,
      page: currentPage,
      pageSize,
      ...filters
     }),
  });

  return {
    data: data?.data ?? [],
    meta: data?.meta,
    isLoading,
    isFetching,
    error,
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
