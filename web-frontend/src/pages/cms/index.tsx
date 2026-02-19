// pages/cms/index.tsx  ← URL: /cms

import OmniTable from "@/components/OmniTable";
import useOmniTable from "@/components/OmniTable/useOmniTable";
import { createColumnHelper } from "@tanstack/react-table";
import {
  Button,
  HStack,
  Select,
  IconButton,
  Text,
  Badge,
  AlertDialog,
  AlertDialogBody,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogContent,
  AlertDialogOverlay,
  useDisclosure,
  Input,
} from "@chakra-ui/react";
import { useRouter } from "next/router";
import { useEffect, useRef, useState } from "react";
import { FiPlus, FiEdit2, FiTrash2 } from "react-icons/fi";
import { fetcher } from "@/services/fetcher";
import { toast } from "react-toastify";

const cols = createColumnHelper<any>();

const CmsPagesListPage = () => {
  const router = useRouter();
  const [selectedPage, setSelectedPage] = useState<any>(null);
  const deleteDisclosure = useDisclosure();
  const cancelRef = useRef<HTMLButtonElement>(null);

  // Filters state
  const [platformType, setPlatformType] = useState<"" | "1" | "2" | "3">("");
  const [isActive, setIsActive] = useState<"" | "true" | "false">("");

  // TEMP get-by-code states
  const [codeToTest, setCodeToTest] = useState("");
  const [isTesting, setIsTesting] = useState(false);

  // TODO: Replace with your real encryption helper (same one you use elsewhere)
  const encryptPayload = async (payload: any) => {
    // return await encrypt(JSON.stringify(payload));
    return JSON.stringify(payload); // TEMP (will fail if backend strictly requires encrypted string)
  };

  // TODO: Replace with your real decryption helper if needed
  const decryptResponse = async (resp: any) => {
    // return await decrypt(resp?.data);
    return resp; // TEMP
  };

  const handleTestGetByCode = async () => {
    const code = codeToTest?.trim();
    if (!code) {
      toast.error("Code is required");
      return;
    }

    setIsTesting(true);
    try {

      const resp = await fetcher(
        { path: "/cms/get-by-code" },
        { json: { code } }
      );

      const parsed = await decryptResponse(resp);

      const page = parsed?.cmsPage || parsed?.data?.cmsPage;

      toast.success(
        page
          ? `Found: ${page?.name || "-"} (${page?.code || code})`
          : "Success"
      );

      console.log("get-by-code response:", parsed);
    } catch (err: any) {
      toast.error(err?.message || "Failed to fetch CMS page by code");
    } finally {
      setIsTesting(false);
    }
  };

  const tableState = useOmniTable({
    apiPath: "/cms/list", // ← CORRECT PATH
    //@ts-ignore
    initialSort: { column: "updatedAt", direction: 1 },
  });

  // Correct: useEffect, not useState
  useEffect(() => {
    tableState.setApiParams((prev) => ({
      ...prev,
      custom: {
        platformType: platformType || null,
        isActive:
          isActive === "true"
            ? true
            : isActive === "false"
              ? false
              : null,
      },
    }));
  }, [platformType, isActive]); // Remove tableState from dependencies

  // Delete handler
  const handleDelete = async () => {
    if (!selectedPage) return;

    try {
      await fetcher({ path: "/cms/delete" }, { json: { id: selectedPage.id } });
      toast.success("CMS page deleted successfully");
      tableState.refetchCurrentPage();
      deleteDisclosure.onClose();
      setSelectedPage(null);
    } catch (err: any) {
      toast.error(err?.message || "Failed to delete page");
    }
  };

  const columns = [
    cols.accessor("name", {
      header: "Page Name",
      size: 300,
      enableSorting: true,
      cell: ({ row }) => (
        <div>
          <Text fontWeight="semibold" color="gray.800">
            {row.original.name}
          </Text>
          {row.original.description && (
            <Text fontSize="sm" color="gray.600" noOfLines={1}>
              {row.original.description}
            </Text>
          )}
        </div>
      ),
    }),

    cols.accessor("code", {
      header: "Code",
      size: 150,
      enableSorting: true,
      cell: ({ row }) => (
        <Text fontFamily="mono" fontSize="sm" color="gray.700">
          {row.original.code}
        </Text>
      ),
    }),

    cols.accessor("platformType", {
      header: "Platform",
      size: 120,
      enableSorting: true,
      cell: ({ row }) => {
        const labels: Record<string, string> = {
          "1": "Web",
          "2": "Mobile",
          "3": "Both",
        };
        return (
          <Badge
            colorScheme={
              row.original.platformtype === "1"
                ? "blue"
                : row.original.platformtype === "2"
                  ? "purple"
                  : "green"
            }
          >
            {row.original.platformtypeview}
          </Badge>
        );
      },
    }),

    cols.accessor("isactive", {
      header: "Status",
      size: 100,
      enableSorting: true,
      cell: ({ row }) => (
        <Badge colorScheme={row.original.isactive ? "green" : "gray"}>
          {row.original.isactive ? "Active" : "Inactive"}
        </Badge>
      ),
    }),

    cols.accessor("updatedat", {
      header: "Last Updated",
      size: 140,
      enableSorting: true,
      cell: ({ row }) => (
        <Text fontSize="sm" color="gray.600">
          {row.original.updatedat
            ? new Date(row.original.updatedat).toLocaleDateString()
            : "-"}
        </Text>
      ),
    }),

    cols.display({
      header: "Actions",
      size: 120,
      enableSorting: false,
      cell: ({ row }) => (
        <HStack spacing={2}>
          <IconButton
            aria-label="Edit"
            icon={<FiEdit2 />}
            size="sm"
            colorScheme="blue"
            variant="outline"
            onClick={() => router.push(`/cms/update?id=${row.original.id}`)}
          />
          <IconButton
            aria-label="Delete"
            icon={<FiTrash2 />}
            size="sm"
            colorScheme="red"
            variant="outline"
            onClick={() => {
              setSelectedPage(row.original);
              deleteDisclosure.onOpen();
            }}
          />
        </HStack>
      ),
    }),
  ];

  return (
    <div className="w-full h-full ">
      <OmniTable title="CMS Pages" columns={columns} state={tableState} canSearch>
        <HStack spacing={4} align="start" flexWrap="wrap">
          {/* Platform Filter */}
          <Select
            placeholder="All Platforms"
            value={platformType}
            onChange={(e) => setPlatformType(e.target.value as any)}
            width="180px"
          >
            <option value="1">Web</option>
            <option value="2">Mobile</option>
            <option value="3">Both</option>
          </Select>

          {/* Status Filter */}
          <Select
            placeholder="All Status"
            value={isActive}
            onChange={(e) => setIsActive(e.target.value as any)}
            width="160px"
          >
            <option value="true">Active</option>
            <option value="false">Inactive</option>
          </Select>

          {/* Temp Get-By-Code Test */}
          <Input
            placeholder="Enter code"
            value={codeToTest}
            onChange={(e) => setCodeToTest(e.target.value)}
            width="220px"
          />

          <Button
            variant="outline"
            colorScheme="blue"
            onClick={handleTestGetByCode}
            isLoading={isTesting}
            loadingText="Testing"
          >
            Test Get-By-Code
          </Button>

          {/* New Page Button */}
          <Button
            leftIcon={<FiPlus />}
            colorScheme="teal"
            onClick={() => router.push("/cms/create")}
          >
            New Page
          </Button>
        </HStack>
      </OmniTable>

      {/* Delete Confirmation Dialog */}
      <AlertDialog
        isOpen={deleteDisclosure.isOpen}
        leastDestructiveRef={cancelRef}
        onClose={deleteDisclosure.onClose}
        isCentered
      >
        <AlertDialogOverlay>
          <AlertDialogContent>
            <AlertDialogHeader fontSize="lg" fontWeight="bold">
              Delete CMS Page
            </AlertDialogHeader>
            <AlertDialogBody>
              Are you sure you want to delete this page?
              <br />
              <br />
              <strong>Name:</strong> {selectedPage?.name}
              <br />
              <strong>Code:</strong> {selectedPage?.code}
            </AlertDialogBody>
            <AlertDialogFooter>
              <Button ref={cancelRef} onClick={deleteDisclosure.onClose}>
                Cancel
              </Button>
              <Button colorScheme="red" onClick={handleDelete} ml={3}>
                Delete
              </Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialogOverlay>
      </AlertDialog>
    </div>
  );
};

export default CmsPagesListPage;
