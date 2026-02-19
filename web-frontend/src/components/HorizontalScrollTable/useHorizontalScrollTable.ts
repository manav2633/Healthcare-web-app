import useDebounce from "@/hooks/useDebounce";
import { fetcher } from "@/services/fetcher";
import { isBlank } from "@/utils/string";
import { useEffect, useState, useCallback } from "react";
import { useUpdateEffect } from "@chakra-ui/react";

const PAGE_SIZE = 10;

const useHorizontalScrollTable = ({ apiPath }: HookProps) => {
  const [data, setData] = useState<Array<Record<string, any>>>([]);
  const [allData, setAllData] = useState<Array<Record<string, any>>>([]);
  const [currentPage, setCurrentPage] = useState(0);
  const [currentIndex, setCurrentIndex] = useState(0);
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


  useEffect(() => {
    let shouldIgnore = false;
    if (!apiPath) return;

    const controller = new AbortController();
    const { signal } = controller;

    const fetchInitialData = async () => {
      console.log("[HorizontalScrollTable] Initial fetch triggered");
      setIsLoading(true);
      setCurrentPage(0);
      setCurrentIndex(0);
      setData([]);
      setAllData([]);
      setHasMore(true);

      const json = {
        sort,
        pagination: {
          page: 0,
          size: PAGE_SIZE,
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

        if (shouldIgnore) {
          console.log("[HorizontalScrollTable] Ignoring stale response");
          return;
        }

        console.log("[HorizontalScrollTable] Initial data loaded:", res.content.length, "Total:", res.totalElements);
        setData(res.content);
        setAllData(res.content);
        setTotalPages(res.totalPages);
        setTotalRecords(res.totalElements);
        setHasMore(0 < res.totalPages - 1);
        setCurrentPage(0);
      } catch (error) {
        if (!shouldIgnore) {
          console.error("Error fetching data:", error);
        }
      } finally {
        if (!shouldIgnore) {
          setIsLoading(false);
        }
      }
    };

    fetchInitialData();

    return () => {
      shouldIgnore = true;
      controller.abort();
    };
  }, [apiPath, sort, debouncedQuery, startDate, endDate, apiParams]);


  const loadMore = useCallback(async () => {
    if (!hasMore || isLoading || !apiPath) return;

    console.log("[HorizontalScrollTable] LoadMore called, currentPage:", currentPage);
    setIsLoading(true);
    const nextPage = currentPage + 1;

    const json = {
      sort,
      pagination: {
        page: nextPage,
        size: PAGE_SIZE,
      },
      search: debouncedQuery.trim() || null,
      startDate: startDate.trim() || null,
      endDate: endDate.trim() || null,
      custom: apiParams,
    };

    try {
      const res: ReportApiResponse = await fetcher(
        { path: apiPath },
        { json }
      );

      console.log("[HorizontalScrollTable] LoadMore data received:", res.content.length, "Appending to:", data.length);
      setData((prev) => {
        const newData = [...prev, ...res.content];
        console.log("[HorizontalScrollTable] New total data length:", newData.length);
        return newData;
      });
      setAllData((prev) => [...prev, ...res.content]);
      setTotalPages(res.totalPages);
      setTotalRecords(res.totalElements);
      setHasMore(nextPage < res.totalPages - 1);
      setCurrentPage(nextPage);
    } catch (error) {
      console.error("Error loading more data:", error);
    } finally {
      setIsLoading(false);
    }
  }, [hasMore, isLoading, apiPath, currentPage, sort, debouncedQuery, startDate, endDate, apiParams, data.length]);


  const visibleData = data.slice(currentIndex, currentIndex + PAGE_SIZE);


  const scrollNext = useCallback(() => {
    if (currentIndex + PAGE_SIZE < data.length) {
      setCurrentIndex(currentIndex + 1);
    } else if (hasMore && !isLoading) {
      loadMore();
      setCurrentIndex(currentIndex + 1);
    }
  }, [currentIndex, data.length, hasMore, isLoading, loadMore]);

  const scrollPrev = useCallback(() => {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
    }
  }, [currentIndex]);

  const canScrollNext = currentIndex + PAGE_SIZE < data.length || hasMore;
  const canScrollPrev = currentIndex > 0;

  const refetchCurrentPage = useCallback(async () => {
    if (!apiPath) return;

    console.log("[HorizontalScrollTable] RefetchCurrentPage called");
    setIsLoading(true);

    const json = {
      sort,
      pagination: {
        page: 0,
        size: PAGE_SIZE,
      },
      search: debouncedQuery.trim() || null,
      startDate: startDate.trim() || null,
      endDate: endDate.trim() || null,
      custom: apiParams,
    };

    try {
      const res: ReportApiResponse = await fetcher(
        { path: apiPath },
        { json }
      );

      console.log("[HorizontalScrollTable] RefetchCurrentPage data loaded:", res.content.length);
      setData(res.content);
      setAllData(res.content);
      setTotalPages(res.totalPages);
      setTotalRecords(res.totalElements);
      setHasMore(0 < res.totalPages - 1);
      setCurrentPage(0);
      setCurrentIndex(0);
    } catch (error) {
      console.error("Error refetching data:", error);
    } finally {
      setIsLoading(false);
    }
  }, [apiPath, sort, debouncedQuery, startDate, endDate, apiParams]);

  return {
    apiPath,
    data,
    allData,
    visibleData,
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
    currentIndex,
    scrollNext,
    scrollPrev,
    canScrollNext,
    canScrollPrev,
    refetchCurrentPage,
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
  direction: number;
};

type ReportApiResponse = {
  content: Array<Record<string, any>>;
  totalElements: number;
  totalPages: number;
};

type HookProps = {
  apiPath?: string;
};

export default useHorizontalScrollTable;
