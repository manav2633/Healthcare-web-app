import useDebounce from "@/hooks/useDebounce";
import { fetcher } from "@/services/fetcher";
import { isBlank } from "@/utils/string";
import { useEffect, useState, useCallback } from "react";
import { useUpdateEffect } from "@chakra-ui/react";

const useScrollTable = ({ apiPath }: HookProps) => {
  const [data, setData] = useState<Array<Record<string, any>>>([]);
  const [allData, setAllData] = useState<Array<Record<string, any>>>([]);
  const [currentPage, setCurrentPage] = useState(0);
  const [pageSize] = useState(10); // Load 10 items at a time
  const [totalPages, setTotalPages] = useState(-1);
  const [totalRecords, setTotalRecords] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");
  const debouncedQuery = useDebounce(searchQuery, 600);
  const [searchError, setSearchError] = useState<string>();
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [sort, setSort] = useState<Sort>();
  const [apiParams, setApiParams] = useState<Record<string, any>>({});
  const [isLoading, setIsLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);

  const fetchPage = useCallback(
    async (page: number, append: boolean = true) => {
      if (!apiPath) return;
      
      setIsLoading(true);
      const controller = new AbortController();
      const { signal } = controller;
      
      const json = {
        sort,
        pagination: {
          page,
          size: pageSize,
        },
        search: debouncedQuery.trim() || null,
        startDate: startDate.trim() || null,
        endDate: endDate.trim() || null,
        custom: apiParams,
      };

      try {
        const res: ReportApiResponse = await fetcher(
          { path: apiPath },
          { json, signal }
        );

        if (append) {
          setData((prev) => [...prev, ...res.content]);
          setAllData((prev) => [...prev, ...res.content]);
        } else {
          setData(res.content);
          setAllData(res.content);
        }
        
        setTotalPages(res.totalPages);
        setTotalRecords(res.totalElements);
        setHasMore(page < res.totalPages - 1);
        setCurrentPage(page);
      } catch (error) {
        console.error("Error fetching data:", error);
      } finally {
        setIsLoading(false);
      }
    },
    [apiPath, sort, debouncedQuery, startDate, endDate, apiParams, pageSize]
  );

  // Initial load
  useEffect(() => {
    setCurrentPage(0);
    setData([]);
    setAllData([]);
    setHasMore(true);
    fetchPage(0, false);
  }, [apiPath, sort, debouncedQuery, startDate, endDate, apiParams]);

  // Load more function for scroll
  const loadMore = useCallback(() => {
    if (hasMore && !isLoading) {
      fetchPage(currentPage + 1, true);
    }
  }, [hasMore, isLoading, currentPage, fetchPage]);

  useUpdateEffect(() => {
    if (!apiPath || searchError) return;
    const queryLen = debouncedQuery?.trim().length ?? 0;
    if (queryLen > 0 && queryLen < 3) {
      return;
    }
    if (!isValidDateRange(startDate, endDate)) {
      return;
    }
    // Reset to first page when filters change
    setCurrentPage(0);
    setData([]);
    setAllData([]);
    setHasMore(true);
    fetchPage(0, false);
  }, [debouncedQuery, startDate, endDate, sort, apiParams]);

  return {
    apiPath,
    data,
    allData,
    setData,
    totalPages,
    setTotalPages,
    totalRecords,
    setTotalRecords,
    searchQuery,
    setSearchQuery,
    query: debouncedQuery,
    searchError,
    setSearchError,
    apiParams,
    setApiParams,
    startDate,
    setStartDate,
    endDate,
    setEndDate,
    sort,
    setSort,
    isLoading,
    hasMore,
    loadMore,
  };
};

const isValidDateRange = (startDate: string, endDate: string): boolean => {
  try {
    return (
      (isBlank(startDate) && isBlank(endDate)) ||
      new Date(startDate) <= new Date(endDate)
    );
  } catch (err) {
    return false;
  }
};

export type Sort = {
  column: string;
  direction: number; // 0 -> ASC, 1 -> DESC
};

type ReportApiResponse = {
  content: Array<Record<string, any>>;
  totalElements: number;
  totalPages: number;
};

type HookProps = {
  apiPath?: string;
};

export default useScrollTable;
