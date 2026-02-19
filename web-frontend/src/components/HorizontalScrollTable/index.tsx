import {
  useState,
  ChangeEvent,
  ReactNode,
  useEffect,
  useRef,
  ReactElement,
} from "react";
import scss from "./HorizontalScrollTable.module.scss";
import { fetcher } from "@/services/fetcher";
import {
  Button,
  Table as ChakraTable,
  DarkMode,
  FormControl,
  FormErrorMessage,
  FormLabel,
  IconButton,
  Input,
  InputGroup,
  InputLeftElement,
  Menu,
  MenuButton,
  MenuItem,
  MenuList,
  Popover,
  PopoverArrow,
  PopoverBody,
  PopoverCloseButton,
  PopoverContent,
  PopoverHeader,
  PopoverTrigger,
  TableContainer,
  Tbody,
  Td,
  Th,
  Thead,
  Tooltip,
  Tr,
  Spinner,
  Flex,
  Text,
  Box,
} from "@chakra-ui/react";
import {
  clsx,
  SEARCH_INPUT_REGEX,
} from "@/utils/string";
import { PiFileCsv, PiMicrosoftExcelLogo } from "react-icons/pi";
import { FiSearch, FiChevronLeft, FiChevronRight } from "react-icons/fi";
import useHorizontalScrollTable from "./useHorizontalScrollTable";
import { FaFileExport } from "react-icons/fa6";
import { IoCalendarSharp } from "react-icons/io5";
import { toast } from "react-toastify";

type RowConfig = {
  label: string;
  render: (item: Record<string, any>) => ReactElement | string | number;
};

type HorizontalScrollTableProps = {
  title?: string;
  rows: RowConfig[];
  state: ReturnType<typeof useHorizontalScrollTable>;
  children?: ReactNode;
  canSearch?: boolean;
  canFilterByDate?: boolean;
  canExport?: boolean;
  showTotalRecords?: boolean;
  minColumnWidth?: string;
  maxColumnWidth?: string;
  minHeaderWidth?: string;
  maxHeaderWidth?: string;
};

const HorizontalScrollTable = ({
  title,
  rows,
  state,
  children = null,
  canSearch = false,
  canFilterByDate = false,
  canExport = false,
  showTotalRecords = true,
  minColumnWidth = "200px",
  maxColumnWidth = "300px",
  minHeaderWidth,
  maxHeaderWidth,
}: HorizontalScrollTableProps) => {
  const tableContainerRef = useRef<HTMLDivElement>(null);
  const isLoadingMoreRef = useRef(false);

  const handleStartDateChange = (evt: ChangeEvent<HTMLInputElement>) => {
    state.setStartDate(evt.target.value);
    state.setEndDate("");
  };

  const handleEndDateChange = (evt: ChangeEvent<HTMLInputElement>) => {
    state.setEndDate(evt.target.value);
  };

  const handleSearchChange = (evt: ChangeEvent<HTMLInputElement>) => {
    state.setSearchQuery(evt.target.value);
    if (SEARCH_INPUT_REGEX.test(evt.target.value)) {
      state.setSearchError(undefined);
    } else {
      state.setSearchError("Only alphanumeric characters allowed");
    }
  };


  useEffect(() => {
    const container = tableContainerRef.current;
    if (!container) return;

    const handleScroll = () => {
      const { scrollLeft, scrollWidth, clientWidth } = container;
      const scrollPercentage = ((scrollLeft + clientWidth) / scrollWidth) * 100;


      if (scrollPercentage > 80 && state.hasMore && !state.isLoading && !isLoadingMoreRef.current) {
        console.log("[HorizontalScrollTable] Scroll triggered loadMore");
        isLoadingMoreRef.current = true;

        state.loadMore().finally(() => {
          isLoadingMoreRef.current = false;
        });
      }
    };

    container.addEventListener("scroll", handleScroll);
    return () => {
      container.removeEventListener("scroll", handleScroll);
    };
  }, [state.hasMore, state.isLoading, state.loadMore]);

  const exportExcel = async () => {

    toast.info("Export functionality coming soon");
  };

  const exportCsv = async () => {

    toast.info("Export functionality coming soon");
  };

  return (
    <div
      className="d-flex flex-column flex-grow-1 w-[100%] min-h-0 min-w-[100%] overflow-y-hidden h-100 px-3 pt-2 z-[1]"
      style={{ paddingBlock: "0.2rem" }}
    >
      <div className={scss.header}>
        <header className="fs-5">{title || ""}</header>

        <div className="d-flex align-items-center gap-3">
          {!!children && <div className="d-flex">{children}</div>}
          {!!canSearch && (
            <div>
              <FormControl isInvalid={!!state.searchError}>
                <InputGroup>
                  <InputLeftElement pointerEvents="none">
                    <FiSearch color="gray.300" />
                  </InputLeftElement>
                  <Input
                    style={{ borderRadius: "1.2rem" }}
                    _focus={{ backgroundColor: "white", color: "black" }}
                    variant="filled"
                    placeholder="Search..."
                    value={state.searchQuery}
                    onChange={handleSearchChange}
                  />
                </InputGroup>
                <FormErrorMessage>{state.searchError}</FormErrorMessage>
              </FormControl>
            </div>
          )}

          {canFilterByDate && (
            <Popover placement="bottom-end">
              <DarkMode>
                <PopoverTrigger>
                  <div>
                    <Tooltip
                      hasArrow
                      bgColor="#fff"
                      color="teal.700"
                      label="Date Filter"
                    >
                      <IconButton
                        icon={<IoCalendarSharp size={22} />}
                        bgColor="transparent"
                        color="black"
                        aria-label="date filter"
                      />
                    </Tooltip>
                  </div>
                </PopoverTrigger>
              </DarkMode>
              <PopoverContent>
                <PopoverArrow />
                <PopoverCloseButton />
                <PopoverHeader>Filter by date</PopoverHeader>
                <PopoverBody>
                  <div className="d-flex flex-column mb-2 gap-2">
                    <FormControl>
                      <FormLabel>From</FormLabel>
                      <Input
                        placeholder="Select start date"
                        name="startDate"
                        type="date"
                        onChange={handleStartDateChange}
                        value={state.startDate}
                      />
                    </FormControl>
                    <FormControl>
                      <FormLabel>To</FormLabel>
                      <Input
                        placeholder="Select end date"
                        name="endDate"
                        type="date"
                        onChange={handleEndDateChange}
                        value={state.endDate}
                      />
                    </FormControl>
                  </div>
                </PopoverBody>
              </PopoverContent>
            </Popover>
          )}

          {canExport && false && (
            <Menu>
              <DarkMode>
                <MenuButton
                  as={IconButton}
                  icon={<FaFileExport />}
                  bgColor="transparent"
                  color="black"
                  aria-label="export"
                />
              </DarkMode>
              <MenuList>
                <MenuItem
                  icon={<PiMicrosoftExcelLogo size={22} />}
                  onClick={exportExcel}
                >
                  Excel
                </MenuItem>
                <MenuItem icon={<PiFileCsv size={22} />} onClick={exportCsv}>
                  CSV
                </MenuItem>
              </MenuList>
            </Menu>
          )}
        </div>
      </div>

      <div className={clsx(scss.tableContainer)}>
        <TableContainer
          ref={tableContainerRef}
          className="flex-grow-1"
          overflowX="scroll"
          overflowY="auto"
          minWidth="100%"
          sx={{
            scrollBehavior: "smooth",
            // minWidth: '900px',
            "&::-webkit-scrollbar": {
              height: "8px",
              width: "8px",
            },
            "&::-webkit-scrollbar-track": {
              background: "#f1f1f1",
            },
            "&::-webkit-scrollbar-thumb": {
              background: "#888",
              borderRadius: "4px",
            },
            "&::-webkit-scrollbar-thumb:hover": {
              background: "#555",
            },
          }}
        >
          <ChakraTable
            size="md"
            className={clsx(scss.table)}
            colorScheme="teal"
            style={{ minWidth: "100%" }}
          >
            <Tbody>
              {state.data.length === 0 && !state.isLoading ? (
                <Tr>
                  <Td colSpan={100} textAlign="center" py={8}>
                    <Text fontSize="sm" color="gray.500">
                      No data available
                    </Text>
                  </Td>
                </Tr>
              ) : (
                <>
                  {rows.map((row, rowIndex) => (
                    <Tr key={rowIndex}>

                      <Th
                        style={minHeaderWidth || maxHeaderWidth ? { minWidth: minHeaderWidth, maxWidth: maxHeaderWidth, whiteSpace: 'normal', wordBreak: 'break-word' } : { whiteSpace: 'normal', wordBreak: 'break-word' }}
                      >
                        {row.label}
                      </Th>


                      {state.data.map((item, colIndex) => (
                        <Td
                          key={colIndex}
                          style={{
                            minWidth: minColumnWidth,
                            maxWidth: maxColumnWidth,
                          }}
                        >
                          {row.render(item)}
                        </Td>
                      ))}


                      {state.isLoading && state.hasMore && rowIndex === 0 && (
                        <Td textAlign="center" py={4} colSpan={1}>
                          <Flex justify="center" align="center" gap={2}>
                            <Spinner size="sm" color="teal.500" />
                            <Text fontSize="xs" color="gray.500">Loading...</Text>
                          </Flex>
                        </Td>
                      )}
                    </Tr>
                  ))}
                </>
              )}
            </Tbody>
          </ChakraTable>
        </TableContainer>

        <div
          className={clsx(
            scss.footer,
            "d-flex py-2 px-4 justify-content-between align-items-center gap-3"
          )}
        >
          <div>
            {state.totalRecords !== undefined && !!showTotalRecords && (
              <>
                <strong>{state.totalRecords}</strong>&nbsp;records
                {state.data.length > 0 && (
                  <>
                    {" "}
                    <Text as="span" fontSize="sm" color="gray.600">
                      (loaded {state.data.length})
                    </Text>
                  </>
                )}
              </>
            )}
          </div>
          <div className="d-flex align-items-center gap-4">
            <Text fontSize="sm" color="gray.600">
              {state.hasMore ? "Scroll right to load more →" : "All records loaded"}
            </Text>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HorizontalScrollTable;
