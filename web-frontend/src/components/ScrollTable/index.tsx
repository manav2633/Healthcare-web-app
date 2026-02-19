import {
  useState,
  ChangeEvent,
  ReactNode,
  PropsWithChildren,
  useEffect,
  useRef,
} from "react";
import scss from "./ScrollTable.module.scss";
import {
  ColumnDef,
  VisibilityState,
  flexRender,
  getCoreRowModel,
  useReactTable,
} from "@tanstack/react-table";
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
  Switch,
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
} from "@chakra-ui/react";
import { RiArrowUpSLine, RiPushpinFill, RiUnpinFill } from "react-icons/ri";
import {
  clsx,
  readableDateFrom,
  readableDateTimeFrom,
  SEARCH_INPUT_REGEX,
} from "@/utils/string";
import { PiFileCsv, PiMicrosoftExcelLogo } from "react-icons/pi";
import { FiSearch } from "react-icons/fi";
import useScrollTable from "./useScrollTable";
import { FaFileExport } from "react-icons/fa6";
import { TbArrowsSort, TbTableColumn } from "react-icons/tb";
import { IoCalendarSharp } from "react-icons/io5";
import { toast } from "react-toastify";

type ScrollTableProps = {
  dataTest?: any;
  title?: string;
  columns: ColumnDef<any, any>[];
  state: ReturnType<typeof useScrollTable>;
  children?: ReactNode;
  children1?: ReactNode;
  canSearch?: boolean;
  canFilterByDate?: boolean;
  canFilterColumns?: boolean;
  canExport?: boolean;
  tableColor?: any;
  showTotalRecords?: boolean;
  columnsVisbility?: VisibilityState;
  fixSize?: boolean;
};

const ScrollTable = ({
  title,
  columns,
  state,
  children = null,
  children1 = null,
  canSearch = false,
  canFilterByDate = false,
  canFilterColumns = true,
  canExport = false,
  tableColor = null,
  showTotalRecords = true,
  columnsVisbility,
  fixSize = false,
}: ScrollTableProps) => {
  const [shouldCondense, setCondense] = useState(false);
  const [visibleCols, setVisibleCols] = useState<VisibilityState>({});
  const tableContainerRef = useRef<HTMLDivElement>(null);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  useEffect(() => {
    if (!!columnsVisbility) {
      setVisibleCols(columnsVisbility);
    }
  }, [columnsVisbility]);

  const handleStartDateChange = (evt: ChangeEvent<HTMLInputElement>) => {
    state.setStartDate(evt.target.value);
    state.setEndDate("");
  };

  const handleEndDateChange = (evt: ChangeEvent<HTMLInputElement>) => {
    state.setEndDate(evt.target.value);
  };

  const table = useReactTable({
    data: state.data,
    columns,
    getCoreRowModel: getCoreRowModel(),

    state: { columnVisibility: visibleCols },
    onColumnVisibilityChange: setVisibleCols,
    columnResizeMode: "onChange",
    manualPagination: true,
    manualSorting: true,
  });

  const toggleCondensedView = () => setCondense((prev) => !prev);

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
      const { scrollTop, scrollHeight, clientHeight } = container;
      const distanceFromBottom = scrollHeight - scrollTop - clientHeight;

      
      if (distanceFromBottom < 200 && state.hasMore && !state.isLoading && !isLoadingMore) {
        setIsLoadingMore(true);
        state.loadMore();
        
        
        setTimeout(() => {
          setIsLoadingMore(false);
        }, 500);
      }
    };

    container.addEventListener("scroll", handleScroll);
    return () => {
      container.removeEventListener("scroll", handleScroll);
    };
  }, [state.hasMore, state.isLoading, isLoadingMore, state.loadMore]);

  const fetchRecordsToExport = async (fromPage: number, toPage: number) => {
    const batches = await Promise.all(
      Array.from({ length: toPage - fromPage + 1 }, (_, i) => i + fromPage).map(
        async (page) => {
          const json = {
            sort: state.sort,
            pagination: { page, size: EXPORT_CONSTANTS.PAGE_SIZE },
            search: state.query.trim() || null,
            startDate: state.startDate.trim() || null,
            endDate: state.endDate.trim() || null,
            custom: state.apiParams,
          };
          const res = await fetcher(
            { path: state.apiPath! },
            { json, timeout: false }
          );
          if (!Array.isArray(res?.content)) {
            return [];
          }
          const processedRows = preprocess(res.content, title);
          return processedRows;
        }
      )
    );
    const allRecords = batches.reduce((acc, next) => {
      acc.push(...next);
      return acc;
    }, []);
    return allRecords;
  };

  const exportExcel = async () => {
    const schema = table
      .getAllLeafColumns()
      .filter((col) => !!col.accessorFn)
      .map((col) => ({
        column: col.columnDef.header,
        value: (row: Record<string, any>) => row[col.id],
        align: "center",
        alignVertical: "center",
        height: 20,
        wrap: true,
        width: 20,
      })) as any;
    const writeXlsxFile = (await import("write-excel-file")).default;
    const toastId = toast.info(EXPORT_CONSTANTS.TOAST_MESSAGE, {
      autoClose: false,
      isLoading: true,
    });
    const pages = Math.ceil(state.totalRecords / EXPORT_CONSTANTS.PAGE_SIZE);
    const files = Math.ceil(pages / EXPORT_CONSTANTS.PAGES_PER_FILE);
    for (let fileCount = 0; fileCount < files; ++fileCount) {
      const allRecords = await fetchRecordsToExport(
        fileCount * EXPORT_CONSTANTS.PAGES_PER_FILE,
        Math.min(
          pages - 1,
          fileCount * EXPORT_CONSTANTS.PAGES_PER_FILE +
            EXPORT_CONSTANTS.PAGES_PER_FILE -
            1
        )
      );
      const blob = (await writeXlsxFile(allRecords, {
        schema,
      })) as unknown as Blob;
      const blobUrl = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = blobUrl;
      anchor.download = `${title}-${new Date()
        .toLocaleString("sv")
        .replace(/\s|-|:/g, "")}.xlsx`;
      anchor.style.visibility = "hidden";
      document.body.appendChild(anchor);
      anchor.click();
      URL.revokeObjectURL(blobUrl);
      anchor.remove();
    }
    toast.update(toastId, {
      render: "Exported successfully.",
      type: "success",
      isLoading: false,
      autoClose: 5000,
    });
  };

  const exportCsv = async () => {
    const columnHeaders = table
      .getAllLeafColumns()
      .filter((col) => !!col.accessorFn)
      .map((col) => ({
        key: col.id,
        displayLabel: col.columnDef.header as string,
      }));
    const { mkConfig, generateCsv, download } = await import("export-to-csv");
    const toastId = toast.info(EXPORT_CONSTANTS.TOAST_MESSAGE, {
      autoClose: false,
      isLoading: true,
    });
    const pages = Math.ceil(state.totalRecords / EXPORT_CONSTANTS.PAGE_SIZE);
    const files = Math.ceil(pages / EXPORT_CONSTANTS.PAGES_PER_FILE);
    for (let fileCount = 0; fileCount < files; ++fileCount) {
      const allRecords = await fetchRecordsToExport(
        fileCount * EXPORT_CONSTANTS.PAGES_PER_FILE,
        Math.min(
          pages - 1,
          fileCount * EXPORT_CONSTANTS.PAGES_PER_FILE +
            EXPORT_CONSTANTS.PAGES_PER_FILE -
            1
        )
      );
      const config = mkConfig({
        columnHeaders,
        filename: `${title}-${new Date()
          .toLocaleString("sv")
          .replace(/\s|-|:/g, "")}`,
      });
      const csv = generateCsv(config)(allRecords);
      download(config)(csv);
    }
    toast.update(toastId, {
      render: "Exported successfully.",
      type: "success",
      isLoading: false,
      autoClose: 5000,
    });
  };

  return (
    <div
      className="d-flex flex-column flex-grow-1 w-100 min-h-0 overflow-y-hidden h-100 px-3 pt-2 z-[1]"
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

          {canFilterColumns && (
            <Popover placement="bottom-end">
              <DarkMode>
                <PopoverTrigger>
                
                  <div>
                    <Tooltip
                      hasArrow
                      bgColor="#fff"
                      color="teal.700"
                      label="Columns"
                    >
                      <IconButton
                        icon={<TbTableColumn size={22} />}
                        bgColor="transparent"
                        color="black"
                        aria-label="columns"
                      />
                    </Tooltip>
                  </div>
                </PopoverTrigger>
              </DarkMode>
              <PopoverContent>
                <PopoverArrow />
                <PopoverCloseButton />
                <PopoverHeader>Show/Hide columns</PopoverHeader>
                <PopoverBody
                  style={{ maxHeight: "300px", overflowY: "scroll" }}
                >
                  <div className="d-flex flex-column p-1 gap-2">
                    {table.getAllLeafColumns().map((column) => (
                      <div
                        key={column.id}
                        className="d-flex align-items-center gap-2"
                      >
                        <Switch
                          colorScheme="teal"
                          {...{
                            type: "checkbox",
                            isChecked: column.getIsVisible(),
                            onChange: column.getToggleVisibilityHandler(),
                          }}
                        />
                        <label>{column.columnDef.header?.toString()}</label>
                      </div>
                    ))}
                  </div>
                </PopoverBody>
              </PopoverContent>
            </Popover>
          )}

          {canExport && (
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

          {!!children1 && <div className="d-flex">{children1}</div>}
        </div>
      </div>

      <div className={clsx(scss.tableContainer)}>
        <TableContainer
          ref={tableContainerRef}
          className="flex-grow-1"
          overflowY="auto"
          sx={{
            scrollBehavior: "smooth",
            "&::-webkit-scrollbar": {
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
            size={shouldCondense ? "sm" : "md"}
            className={clsx(scss.table, tableColor ? `${tableColor}` : "")}
            colorScheme="teal"
            style={{ width: `max(100%, ${table.getCenterTotalSize()}px)` }}
          >
            <Thead>
              {table.getHeaderGroups().map((headerGroup) => (
                <Tr key={headerGroup.id}>
                  {headerGroup.headers.map((header) => (
                    <Th
                      key={header.id}
                      colSpan={header.colSpan}
                      style={{
                        width:
                          fixSize && header.id == "2"
                            ? "80%"
                            : header.getSize(),
                      }}
                      bgColor="teal.100"
                      color="teal.900"
                    >
                      {!header.isPlaceholder && (
                        <div className="d-flex align-items-center gap-2">
                          {flexRender(
                            header.column.columnDef.header,
                            header.getContext()
                          )}
                          <div className={scss.colActions}>
                            {header.column.getCanPin() && (
                              <IconButton
                                minWidth="20px"
                                height="20px"
                                aria-label="pin column"
                                variant="unstyled"
                                color="teal.200"
                                icon={
                                  header.column.getIsPinned() ? (
                                    <RiUnpinFill size={17} />
                                  ) : (
                                    <RiPushpinFill size={17} />
                                  )
                                }
                                onClick={() =>
                                  header.column.getIsPinned()
                                    ? header.column.pin(false)
                                    : header.column.pin("left")
                                }
                              />
                            )}
                            {!!header.column.columnDef.enableSorting && (
                              <IconButton
                                size="sm"
                                aria-label="sort column"
                                variant="unstyled"
                                color="green.200"
                                icon={<TbArrowsSort size={17} />}
                                onClick={() =>
                                  state.setSort((prev) => ({
                                    column: header.column.id,
                                    direction:
                                      prev?.column === header.column.id
                                        ? 1 - prev.direction
                                        : 0,
                                  }))
                                }
                              />
                            )}
                          </div>
                        </div>
                      )}
                      <div
                        className={clsx(
                          scss.resizer,
                          header.column.getIsResizing() && scss.isResizing
                        )}
                        onMouseDown={header.getResizeHandler()}
                        onTouchStart={header.getResizeHandler()}
                      />
                    </Th>
                  ))}
                </Tr>
              ))}
            </Thead>
            <Tbody>
              {state.data.length === 0 && !state.isLoading ? (
                <Tr>
                  <Td colSpan={columns.length} textAlign="center" py={8}>
                    <Text fontSize="sm" color="gray.500">
                      No data available
                    </Text>
                  </Td>
                </Tr>
              ) : (
                <>
                  {table.getRowModel().rows.map((row) => (
                    <Tr key={row.id}>
                      {row.getVisibleCells().map((cell) => (
                        <Td key={cell.id}>
                          {flexRender(
                            cell.column.columnDef.cell,
                            cell.getContext()
                          )}
                        </Td>
                      ))}
                    </Tr>
                  ))}
                  
                  {state.isLoading && state.hasMore && (
                    <Tr>
                      <Td colSpan={columns.length} textAlign="center" py={4}>
                        <Flex justify="center" align="center" gap={2}>
                          <Spinner size="sm" color="teal.500" />
                          <Text fontSize="xs" color="gray.500">
                            Loading more...
                          </Text>
                        </Flex>
                      </Td>
                    </Tr>
                  )}
                  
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
                      (showing {state.data.length})
                    </Text>
                  </>
                )}
              </>
            )}
          </div>
         
        </div>
      </div>
    </div>
  );
};

const preprocess = (
  dataRows: Array<Record<string, any>>,
  reportTitle?: string
) =>
  dataRows.map((it) => {
    if (it.hasOwnProperty("created_on")) {
          it.created_on = readableDateTimeFrom(it.created_on * 1000);
        }
        if (it.hasOwnProperty("created_at")) {
          it.created_at = readableDateTimeFrom(it.created_at * 1000);
        }
       
        if (it.hasOwnProperty("created_date_time")) {
          it.created_date_time = readableDateTimeFrom(it.created_date_time * 1000);
        }
        if (it.hasOwnProperty("created_date")) {
          it.created_date = readableDateTimeFrom(it.created_date * 1000);
        }
        if (it.hasOwnProperty("updated_date")) {
          it.updated_date = readableDateTimeFrom(it.updated_date * 1000);
        }
       
        if (it.hasOwnProperty("updated_on")) {
          it.updated_on = readableDateTimeFrom(it.updated_on * 1000);
        }
    
        
    
      
       
    
      
      
        
        
    
       
       

    return it;
  });

ScrollTable.Buttons = ({ children }: PropsWithChildren) => {
  return children;
};

const EXPORT_CONSTANTS = {
  PAGE_SIZE: 15000,
  PAGES_PER_FILE: 3,
  TOAST_MESSAGE:
    "Downloading data and building file(s). Do not perform any actions on this page.",
};

export default ScrollTable;
