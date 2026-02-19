import useDebounce from "@/hooks/useDebounce";
import { fetcher } from "@/services/fetcher";
import { isBlank } from "@/utils/string";
import { useEffect, useReducer, useState } from "react";
import { PaginationActions, paginationReducer } from "./Pagination";
import { useUpdateEffect } from "@chakra-ui/react";

const useOmniTable = ({ apiPath }: HookProps) => {
  const [data, setData] = useState<Array<Record<string, any>>>([]);
  const [paginationState, setPaginationState] = useReducer(paginationReducer, {
    activePage: 0,
    pageSize: 10,
  });
  const [totalPages, setTotalPages] = useState(-1);
  const [totalRecords, setTotalRecords] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");
  const debouncedQuery = useDebounce(searchQuery, 600);
  const [searchError, setSearchError] = useState<string>();
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [sort, setSort] = useState<Sort>();
  const [apiParams, setApiParams] = useState<Record<string, any>>({});

  useEffect(() => {
    let shouldIgnore = false;
    if (!apiPath) return;
    const controller = new AbortController();
    const { signal } = controller;
    const json = {
      sort,
      pagination: {

        page: paginationState.activePage,
        size: paginationState.pageSize,
      },
      search: debouncedQuery.trim() || null,
      startDate: startDate.trim() || null,
      endDate: endDate.trim() || null,
      custom: apiParams,
    };
    fetcher({ path: apiPath }, { json, signal }).then(
      (res: ReportApiResponse) => {
        if (shouldIgnore) {
          return;
        }
        setData(res.content);
        setTotalPages(res.totalPages);
        setTotalRecords(res.totalElements);
      }
    );

    return () => {
      shouldIgnore = true;
      controller.abort();
    };
  }, [paginationState]);

  useUpdateEffect(() => {
    if (!apiPath || searchError) return;
    const queryLen = debouncedQuery?.trim().length ?? 0;
    if (queryLen > 0 && queryLen < 3) {
      return;
    }
    if (!isValidDateRange(startDate, endDate)) {
      return;
    }
    setPaginationState({ type: PaginationActions.RESET });
  }, [debouncedQuery, startDate, endDate, sort, apiParams]);

  const refetchCurrentPage = () => {
    setPaginationState({ type: PaginationActions.REFETCH });
  };

  const resetToFirstPage = () => {
    setPaginationState({ type: PaginationActions.RESET });
  };

  return {
    apiPath,
    data,
    setData,
    paginationState,
    setPaginationState,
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
    refetchCurrentPage,
    resetToFirstPage,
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
  // apiParams?: Record<string, any>;
};

export default useOmniTable;
