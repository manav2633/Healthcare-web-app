import React, { useEffect } from "react";
import HorizontalScrollTable from "@/components/HorizontalScrollTable";
import useHorizontalScrollTable from "@/components/HorizontalScrollTable/useHorizontalScrollTable";
import { Badge, Text, VStack } from "@chakra-ui/react";
import { format } from "date-fns";
import { useConsultationStore } from "@/stores/consultation-store";

export const LabResultsTable: React.FC = () => {
  const activeTabIndex = useConsultationStore.use.activeTabIndex();
  const tabs = useConsultationStore.use.tabs();
  const activePatient = tabs[activeTabIndex]?.patient;

  const tableState = useHorizontalScrollTable({
    apiPath: "/user/investigations-report",
  });

  useEffect(() => {
    if (activePatient?.patientId) {
      tableState.setApiParams({ patientId: activePatient.patientId });
    }
  }, [activePatient?.patientId]);

  const rows = [
    {
      label: "Investigation Name",
      render: (item: any) => (
        item.investigationName ? (
          <Badge colorScheme="blue" variant="subtle" fontSize="sm" px={3} py={1}>
            {item.investigationName}
          </Badge>
        ) : (
          <Text fontSize="xs" color="gray.400">-</Text>
        )
      ),
    },
    {
      label: "Ordered Date",
      render: (item: any) => (
        <Text fontSize="sm" fontWeight="medium">
          {item.orderedDate ? format(new Date(item.orderedDate), "MMM d, yyyy h:mm a") : "-"}
        </Text>
      ),
    },
    {
      label: "Frequency",
      render: (item: any) => (
        item.frequency ? (
          <Badge colorScheme="teal" variant="solid" fontSize="xs">
            {item.frequency}
          </Badge>
        ) : (
          <Text fontSize="xs" color="gray.400">-</Text>
        )
      ),
    },
    {
      label: "Duration",
      render: (item: any) => (
        item.duration && item.durationUnit ? (
          <Text fontSize="sm" fontWeight="medium">
            {item.duration} {item.durationUnit}
          </Text>
        ) : (
          <Text fontSize="xs" color="gray.400">-</Text>
        )
      ),
    },
    {
      label: "Start Date",
      render: (item: any) => (
        <Text fontSize="xs" color="gray.600">
          {item.startDate ? format(new Date(item.startDate), "MMM d, yyyy") : "-"}
        </Text>
      ),
    },
    {
      label: "End Date",
      render: (item: any) => (
        <Text fontSize="xs" color="gray.600">
          {item.endDate ? format(new Date(item.endDate), "MMM d, yyyy") : "-"}
        </Text>
      ),
    },
    {
      label: "Ordered By",
      render: (item: any) => (
        item.createdByName ? (
          <Badge colorScheme="blue" fontSize="xs">
            {item.createdByName} {item.role && `(${item.role})`}
          </Badge>
        ) : (
          <Text fontSize="xs" color="gray.400">-</Text>
        )
      ),
    },
  ];

  return (
    <HorizontalScrollTable
      title=""
      rows={rows}
      state={tableState}
      canSearch
    />
  );
};
