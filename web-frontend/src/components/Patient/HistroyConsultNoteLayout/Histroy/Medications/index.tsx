import React, { useEffect } from "react";
import OmniTable from "@/components/OmniTable";
import useOmniTable from "@/components/OmniTable/useOmniTable";
import { createColumnHelper } from "@tanstack/react-table";
import { Badge, Text, VStack, HStack, Tooltip } from "@chakra-ui/react";
import { format } from "date-fns";
import { useConsultationStore } from "@/stores/consultation-store";
import ModifiedOmniTable from "@/components/ModifiedOmnitable";

const cols = createColumnHelper<any>();

export const MedicationsTable: React.FC = () => {
  const activeTabIndex = useConsultationStore.use.activeTabIndex();
  const tabs = useConsultationStore.use.tabs();
  const activePatient = tabs[activeTabIndex]?.patient;

  const tableState = useOmniTable({
    apiPath: "/user/medications-report",
  });

  useEffect(() => {
    if (activePatient?.patientId) {
      tableState.setApiParams({ patientId: activePatient.patientId });
    }
  }, [activePatient?.patientId]);

  const columns = [
    cols.display({
      header: "Prescribed By & Date",
      size: 200,
      cell: ({ row }) => {
        const date = row.original.prescribedDate;
        const createdByName = row.original.createdByName;
        const role = row.original.role;
        
        return (
          <VStack spacing={0} align="flex-start">
            {createdByName && (
              <Badge colorScheme="blue" fontSize="2xs" mb={1}>
                {createdByName} {role && `(${role})`}
              </Badge>
            )}
            <Text fontSize="sm" fontWeight="medium">
              {date ? format(new Date(date), "MMM d, yyyy h:mm a") : "-"}
            </Text>
          </VStack>
        );
      },
    }),
    cols.accessor("medicineName", {
      header: "Medicine",
      size: 200,
      cell: ({ getValue }) => {
        const value = getValue();
        return value ? (
          <Badge colorScheme="purple" variant="subtle" fontSize="sm" px={3} py={1.5}>
            {value}
          </Badge>
        ) : (
          <Text fontSize="xs" color="gray.400">-</Text>
        );
      },
    }),
    cols.accessor("dosage", {
      header: "Dosage",
      size: 100,
      cell: ({ getValue }) => {
        const value = getValue();
        return value ? (
          <Badge colorScheme="blue" variant="outline" fontSize="sm">
            {value}
          </Badge>
        ) : (
          <Text fontSize="xs" color="gray.400">-</Text>
        );
      },
    }),
    cols.accessor("duration", {
      header: "Duration",
      size: 110,
      cell: ({ getValue }) => {
        const value = getValue();
        return value ? (
          <Badge colorScheme="green" variant="subtle" fontSize="sm">
            {value}
          </Badge>
        ) : (
          <Text fontSize="xs" color="gray.400">-</Text>
        );
      },
    }),
    cols.accessor("whenToTake", {
      header: "When to Take",
      size: 130,
      cell: ({ getValue }) => {
        const value = getValue();
        const colorScheme = value === "Before Food" ? "orange" : value === "After Food" ? "cyan" : "gray";
        
        return value ? (
          <Badge colorScheme={colorScheme} variant="outline" fontSize="sm">
            {value}
          </Badge>
        ) : (
          <Text fontSize="xs" color="gray.400">-</Text>
        );
      },
    }),
    cols.accessor("remark", {
      header: "Remark",
      size: 150,
      cell: ({ getValue }) => {
        const value = getValue();
        return value ? (
          <Tooltip label={value} placement="top" hasArrow>
            <Text fontSize="sm" color="gray.600" noOfLines={1}>
              {value}
            </Text>
          </Tooltip>
        ) : (
          <Text fontSize="xs" color="gray.400">-</Text>
        );
      },
    }),
    
  ];

  return (
    <ModifiedOmniTable
      title=""
      columns={columns}
      state={tableState}
      canSearch
    />
  );
};
