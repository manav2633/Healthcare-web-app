import React, { useEffect } from "react";
import HorizontalScrollTable from "@/components/HorizontalScrollTable";
import useHorizontalScrollTable from "@/components/HorizontalScrollTable/useHorizontalScrollTable";
import { Badge, Button, Text, VStack } from "@chakra-ui/react";
import { format } from "date-fns";
import { useConsultationStore } from "@/stores/consultation-store";

interface VitalsTableProps {
  onOpenAddForm?: () => void;
  refreshTrigger?: number;
}

export const VitalsTable: React.FC<VitalsTableProps> = ({
  onOpenAddForm,
  refreshTrigger,
}) => {
  const activeTabIndex = useConsultationStore.use.activeTabIndex();
  const tabs = useConsultationStore.use.tabs();
  const activePatient = tabs[activeTabIndex]?.patient;

  const tableState = useHorizontalScrollTable({
    apiPath: "/user/vitals-report",
  });

  useEffect(() => {
    if (activePatient?.patientId) {
      tableState.setApiParams({ patientId: activePatient.patientId });
    }
  }, [activePatient?.patientId]);

  useEffect(() => {
    if (refreshTrigger !== undefined && refreshTrigger > 0) {
      tableState.refetchCurrentPage();
    }
  }, [refreshTrigger]);

  const rows = [
    {
      label: "Date",
      render: (item: any) => (
        <VStack spacing={0} align="flex-start" maxW="100%">
          <Text fontSize="10px" fontWeight="medium" whiteSpace="normal" wordBreak="break-word" lineHeight="1.2">
            {item.recordedDate ? format(new Date(item.recordedDate), "dd/mm/yyyy h:mm a") : "-"}
          </Text>
          {item.createdByName && (
            <Text fontSize="9px" fontWeight="bold" color="blue.600" whiteSpace="normal" lineHeight="1.1">
              {item.createdByName} {item.role && `(${item.role})`}
            </Text>
          )}
        </VStack>
      ),
    },
    {
      label: "BP",
      render: (item: any) => (
        item.bloodPressure ? (
          <Badge colorScheme="blue" variant="subtle" fontSize="9px" whiteSpace="normal" px={1} py={0.5}>
            {item.bloodPressure} mm/Hg
          </Badge>
        ) : (
          <Text fontSize="9px" color="gray.400">-</Text>
        )
      ),
    },
    {
      label: "Pulse",
      render: (item: any) => (
        item.pulseRate ? (
          <Badge colorScheme="green" variant="subtle" fontSize="9px" whiteSpace="normal" px={1} py={0.5}>
            {item.pulseRate} bpm
          </Badge>
        ) : (
          <Text fontSize="9px" color="gray.400">-</Text>
        )
      ),
    },
    {
      label: "SpO₂",
      render: (item: any) => (
        item.spo2 ? (
          <Badge colorScheme="cyan" variant="subtle" fontSize="9px" whiteSpace="normal" px={1} py={0.5}>
            {item.spo2}%
          </Badge>
        ) : (
          <Text fontSize="9px" color="gray.400">-</Text>
        )
      ),
    },
    {
      label: "Temp",
      render: (item: any) => (
        item.temperature ? (
          <Badge colorScheme="orange" variant="subtle" fontSize="9px" whiteSpace="normal" px={1} py={0.5}>
            {item.temperature}°F
          </Badge>
        ) : (
          <Text fontSize="9px" color="gray.400">-</Text>
        )
      ),
    },
    {
      label: "Sugar",
      render: (item: any) => (
        item.bloodSugar ? (
          <Badge colorScheme="purple" variant="subtle" fontSize="9px" whiteSpace="normal" px={1} py={0.5}>
            {item.bloodSugar} mg/dL
          </Badge>
        ) : (
          <Text fontSize="9px" color="gray.400">-</Text>
        )
      ),
    },
    {
      label: "Ht",
      render: (item: any) => (
        item.height ? (
          <Badge colorScheme="teal" variant="subtle" fontSize="9px" whiteSpace="normal" px={1} py={0.5}>
            {item.height} cm
          </Badge>
        ) : (
          <Text fontSize="9px" color="gray.400">-</Text>
        )
      ),
    },
    {
      label: "Wt",
      render: (item: any) => (
        item.weight ? (
          <Badge colorScheme="pink" variant="subtle" fontSize="9px" whiteSpace="normal" px={1} py={0.5}>
            {item.weight} kg
          </Badge>
        ) : (
          <Text fontSize="9px" color="gray.400">-</Text>
        )
      ),
    },
    {
      label: "RR",
      render: (item: any) => (
        item.respiratoryRate ? (
          <Badge colorScheme="yellow" variant="subtle" fontSize="9px" whiteSpace="normal" px={1} py={0.5}>
            {item.respiratoryRate}/min
          </Badge>
        ) : (
          <Text fontSize="9px" color="gray.400">-</Text>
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
      minColumnWidth="80px"
      maxColumnWidth="110px"
      minHeaderWidth="80px"
      maxHeaderWidth="100px"
    >
      <Button
        colorScheme="teal"
        variant="solid"
        onClick={onOpenAddForm}
      >
        Add Vitals
      </Button>
    </HorizontalScrollTable>
  );
};
