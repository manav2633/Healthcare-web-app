import { Button, IconButton } from "@chakra-ui/react";
import {
  RiArrowLeftSLine,
  RiArrowRightSLine,
  RiSkipLeftLine,
  RiSkipRightLine,
} from "react-icons/ri";
import { Dispatch } from "react";

type PaginationProps = {
  paginationState: PaginationState;
  setPaginationState: Dispatch<PaginationAction>;
  totalPages: number;
  btnBgColor?: string;
};

const Pagination = ({
  paginationState,
  setPaginationState,
  totalPages,
  btnBgColor,
}: PaginationProps) => {
  const goFirst = () => setPaginationState({ type: PaginationActions.FIRST });
  const goBack = () =>
    setPaginationState({
      type: PaginationActions.PREV,
      payload: { totalPages },
    });
  const goNext = () =>
    setPaginationState({
      type: PaginationActions.NEXT,
      payload: { totalPages },
    });
  const goLast = () =>
    setPaginationState({
      type: PaginationActions.LAST,
      payload: { totalPages },
    });
  const goToPage = (page: number) =>
    page !== paginationState.activePage &&
    setPaginationState({
      type: PaginationActions.SET_PAGE,
      payload: { activePage: page },
    });

  return (
    <div className="d-flex align-items-center gap-2">
      <IconButton
        borderRadius="6px"
        size="sm"
        bgColor="teal.100"
        onClick={goFirst}
        icon={<RiSkipLeftLine size={22} />}
        aria-label="previous page"
        isDisabled={paginationState.activePage === 0}
      />
      <IconButton
        borderRadius="6px"
        size="sm"
        bgColor="teal.100"
        onClick={goBack}
        icon={<RiArrowLeftSLine size={22} />}
        aria-label="previous page"
        isDisabled={paginationState.activePage === 0}
      />
      {paginate(paginationState.activePage, totalPages).map((page) => (
        <Button
          key={page}
          size="sm"
          borderRadius="6px"
          onClick={() => goToPage(page)}
          bg={
            page === paginationState.activePage
              ? btnBgColor
                ? btnBgColor
                : "teal.500"
              : "gray.200"
          }
          color={page === paginationState.activePage ? "white" : "black"}
          _hover={{
            bg:
              page === paginationState.activePage
                ? btnBgColor
                  ? btnBgColor
                  : "teal.600"
                : "gray.300",
          }}
          _active={{
            bg:
              page === paginationState.activePage
                ? btnBgColor
                  ? btnBgColor
                  : "teal.700"
                : "gray.400",
          }}
          _focus={{ boxShadow: "outline" }}
        >
          {page + 1}
        </Button>
      ))}
      <IconButton
        borderRadius="6px"
        size="sm"
        bgColor="teal.100"
        onClick={goNext}
        icon={<RiArrowRightSLine size={22} />}
        aria-label="next page"
        isDisabled={paginationState.activePage === totalPages - 1}
      />
      <IconButton
        borderRadius="6px"
        size="sm"
        bgColor="teal.100"
        onClick={goLast}
        icon={<RiSkipRightLine size={22} />}
        aria-label="next page"
        isDisabled={paginationState.activePage === totalPages - 1}
      />
    </div>
  );
};

const paginate = (active: number, total: number, length = 5) => {
  if (length > total) length = total;
  const min = 0;
  const start = Math.min(
    Math.max(active - Math.floor(length / 2), min),
    min + total - length
  );
  return Array.from({ length }, (_, i) => start + i);
};

const activeButtonProps = { colorScheme: "teal" };
const otherButtonProps = { bgColor: "teal.100" };

export const paginationReducer = (
  prev: PaginationState,
  action: PaginationAction
): PaginationState => {
  const { activePage } = prev;
  const totalPages = action.payload?.totalPages!;
  switch (action.type) {
    case PaginationActions.FIRST: {
      return { ...prev, activePage: 0 };
    }
    case PaginationActions.PREV: {
      return {
        ...prev,
        activePage: (activePage + totalPages - 1) % totalPages,
      };
    }
    case PaginationActions.NEXT: {
      return {
        ...prev,
        activePage: (activePage + totalPages + 1) % totalPages,
      };
    }
    case PaginationActions.LAST: {
      return { ...prev, activePage: totalPages - 1 };
    }
    case PaginationActions.SET_PAGE: {
      return { ...prev, activePage: action.payload?.activePage! };
    }
    case PaginationActions.SET_PAGE_SIZE: {
      return { ...prev, activePage: 0, pageSize: action.payload?.pageSize! };
    }
    case PaginationActions.RESET: {
      return { ...prev, activePage: 0 };
    }
    case PaginationActions.REFETCH: {
      return { ...prev };
    }
  }
};

export type PaginationState = {
  activePage: number;
  pageSize: number;
};

export type PaginationAction = {
  type: PaginationActions;
  payload?: Partial<PaginationState> &
    Partial<{
      totalRecords: number;
      totalPages: number;
    }>;
};

export enum PaginationActions {
  PREV = 0,
  NEXT,
  FIRST,
  LAST,
  SET_PAGE,
  SET_PAGE_SIZE,
  RESET,
  REFETCH,
}

export default Pagination;
