import React from 'react';
import OmniTable from "@/components/OmniTable";
import {
  Button,
  HStack,
  IconButton,
  Tag,
  Tooltip,
  Wrap,
  WrapItem,
} from "@chakra-ui/react";
import { createColumnHelper } from "@tanstack/react-table";
import { MdDelete, MdEdit, MdVisibility } from "react-icons/md";

const cols = createColumnHelper<any>();

interface MedicineTemplatesTableProps {
  tableState: any;
  onView: (id: number) => void;
  onEdit: (id: number) => void;
  onDelete: (id: number) => void;
  onAdd: () => void;
}

const MedicineTemplatesTable: React.FC<MedicineTemplatesTableProps> = ({
  tableState,
  onView,
  onEdit,
  onDelete,
  onAdd,
}) => {
  const columns = [
    cols.accessor("name", {
      header: "Template Name",
      size: 180,
    }),
    cols.display({
      header: "Medications",
      size: 300,
      cell: ({ row }) => {
        const medications = row.original.medications || [];

        if (medications.length === 0) {
          return (
            <Tag size="sm" colorScheme="gray">
              No medications
            </Tag>
          );
        }

        return (
          <Wrap spacing={1}>
            {medications.map((med: any, index: number) => (
              <WrapItem key={index}>
                <Tooltip
                  label={`${med.medicineName} • ${med.dosage} • ${med.duration}`}
                  placement="top"
                  hasArrow
                >
                  <Tag size="sm" colorScheme="purple" variant="subtle">
                    {med.medicineName}
                  </Tag>
                </Tooltip>
              </WrapItem>
            ))}
          </Wrap>
        );
      },
    }),
    cols.display({
      header: "Actions",
      size: 120,
      cell: ({ row }) => (
        <HStack spacing={2}>
          <Tooltip label="View Template" placement="top" hasArrow>
            <IconButton
              size="sm"
              colorScheme="green"
              variant="outline"
              icon={<MdVisibility size="20px" />}
              aria-label="View template"
              onClick={() => onView(row.original.id)}
            />
          </Tooltip>
          <Tooltip label="Edit Template" placement="top" hasArrow>
            <IconButton
              size="sm"
              colorScheme="blue"
              variant="outline"
              icon={<MdEdit size="20px" />}
              aria-label="Edit template"
              onClick={() => onEdit(row.original.id)}
            />
          </Tooltip>
          <Tooltip label="Delete Template" placement="top" hasArrow>
            <IconButton
              size="sm"
              colorScheme="red"
              variant="outline"
              icon={<MdDelete size="20px" />}
              aria-label="Delete template"
              onClick={() => onDelete(row.original.id)}
            />
          </Tooltip>
        </HStack>
      ),
    }),
  ];

  return (
    <OmniTable
      title="Medicine Templates"
      columns={columns}
      state={tableState}
      canSearch
    >
      <Button colorScheme="teal" variant="outline" onClick={onAdd}>
        Add
      </Button>
    </OmniTable>
  );
};

export default MedicineTemplatesTable;