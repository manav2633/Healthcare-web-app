import React, { useEffect } from "react";
import useOmniTable from "@/components/OmniTable/useOmniTable";
import { createColumnHelper } from "@tanstack/react-table";
import { Badge, Text, HStack, VStack, Button } from "@chakra-ui/react";
import { format } from "date-fns";
import { useConsultationStore } from "@/stores/consultation-store";
import ModifiedOmniTable from "@/components/ModifiedOmnitable";
import { ROLE, useUserStore } from "@/stores/user-store";

const cols = createColumnHelper<any>();

interface FollowupsTableProps {
  onOpenAddForm?: () => void;
  refreshTrigger?: number;
}

export const FollowupsTable: React.FC<FollowupsTableProps> = ({
  onOpenAddForm,
  refreshTrigger,
}) => {
  const user = useUserStore?.use?.user();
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

  useEffect(() => {
    if (refreshTrigger !== undefined && refreshTrigger > 0) {
      tableState.refetchCurrentPage();
    }
  }, [refreshTrigger]);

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
      header: "Follow-up Date",
      size: 150,
      cell: ({ row }) => {
        const followupDate = row.original.followupDate;

        return followupDate ? (
          <Text fontSize="sm" fontWeight="medium">
            {format(new Date(followupDate), "MMM d, yyyy")}
          </Text>
        ) : (
          <Text fontSize="xs" color="gray.400">-</Text>
        );
      },
    }),
    cols.accessor("followupType", {
      header: "Type",
      size: 120,
      cell: ({ getValue }) => {
        const value = getValue();
        const colorScheme = value === "In person" ? "green" : value === "Tele" ? "blue" : "gray";

        return value ? (
          <Badge colorScheme={colorScheme} variant="outline" fontSize="sm" px={3} py={1}>
            {value}
          </Badge>
        ) : (
          <Text fontSize="xs" color="gray.400">-</Text>
        );
      },
    }),

    cols.accessor("doctorName", {
      header: "Doctor",
      size: 180,
      cell: ({ getValue }) => {
        const value = getValue();
        return value ? (
          <Text fontSize="sm" fontWeight="medium">
            {value}
          </Text>
        ) : (
          <Text fontSize="xs" color="gray.400">-</Text>
        );
      },
    }),
    cols.display({
      header: "Home Medications",
      size: 200,
      cell: ({ row }) => {
        let medications = row.original.homeMedications;


        if (typeof medications === 'string') {
          try {
            medications = JSON.parse(medications);
          } catch (e) {
            medications = null;
          }
        }

        if (!medications || !Array.isArray(medications) || medications.length === 0) {
          return <Text fontSize="xs" color="gray.400">No medications</Text>;
        }

        return (
          <VStack spacing={0} align="flex-start">
            {medications.slice(0, 2).map((med: any, index: number) => (
              <Text key={index} fontSize="xs">
                • {med.medicineName}
              </Text>
            ))}
            {medications.length > 2 && (
              <Badge colorScheme="blue" fontSize="2xs" mt={1}>
                +{medications.length - 2} more
              </Badge>
            )}
          </VStack>
        );
      },
    }),
    cols.accessor("patientInstructions", {
      header: "Instructions",
      size: 250,
      cell: ({ getValue }) => {
        const value = getValue();
        return value ? (
          <Text
            fontSize="xs"
            noOfLines={2}
            color="gray.700"
            title={value}
          >
            {value}
          </Text>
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
    >
      {user?.roles === ROLE.DOCTOR && (<Button
        colorScheme="teal"
        size="sm"
        onClick={onOpenAddForm}
      >
        Add Follow-up Plan
      </Button>)}
    </ModifiedOmniTable>
  );
};
