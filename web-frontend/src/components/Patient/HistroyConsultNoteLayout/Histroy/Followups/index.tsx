import React, { useEffect } from "react";
import OmniTable from "@/components/OmniTable";
import useOmniTable from "@/components/OmniTable/useOmniTable";
import { createColumnHelper } from "@tanstack/react-table";
import { Badge, Text, HStack, VStack } from "@chakra-ui/react";
import { format } from "date-fns";
import { useConsultationStore } from "@/stores/consultation-store";
import ModifiedOmniTable from "@/components/ModifiedOmnitable";

const cols = createColumnHelper<any>();

export const FollowupsTable: React.FC = () => {
  const activeTabIndex = useConsultationStore.use.activeTabIndex();
  const tabs = useConsultationStore.use.tabs();
  const activePatient = tabs[activeTabIndex]?.patient;

  const tableState = useOmniTable({
    apiPath: "/user/followups-report",
  });

  useEffect(() => {
    if (activePatient?.patientId) {
      tableState.setApiParams({ patientId: activePatient.patientId });
    }
  }, [activePatient?.patientId]);

  const columns = [
    cols.display({
      header: "Scheduled By & Date",
      size: 200,
      cell: ({ row }) => {
        const date = row.original.scheduledDate;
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
    cols.display({
      header: "Follow-up Duration",
      size: 180,
      cell: ({ row }) => {
        const duration = row.original.duration;
        const customDuration = row.original.customDuration;
        const durationUnit = row.original.durationUnit;
        
        let displayText = "-";
        if (duration && duration !== "Custom") {
          displayText = duration;
        } else if (customDuration && durationUnit) {
          displayText = `${customDuration} ${durationUnit}`;
        }
        
        return displayText !== "-" ? (
          <Badge colorScheme="teal" variant="subtle" fontSize="sm" px={3} py={1}>
            {displayText}
          </Badge>
        ) : (
          <Text fontSize="xs" color="gray.400">-</Text>
        );
      },
    }),
    cols.accessor("consultationMethod", {
      header: "Method",
      size: 140,
      cell: ({ getValue }) => {
        const value = getValue();
        const colorScheme = value === "In Person" ? "green" : value === "Telehealth" ? "blue" : "gray";
        
        return value ? (
          <Badge colorScheme={colorScheme} variant="outline" fontSize="sm" px={3} py={1}>
            {value}
          </Badge>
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
