import React from "react";
import {
  Card,
  CardBody,
  FormControl,
  FormLabel,
  Textarea,
  FormErrorMessage,
} from "@chakra-ui/react";
import { Controller, Control, FieldErrors } from "react-hook-form";

interface ChiefComplaintSectionProps {
  control: Control<any>;
  errors: FieldErrors;
  onDataChange: (field: string, value: string) => void;
  isWideLayout?: boolean;
}

export const ChiefComplaintSection: React.FC<ChiefComplaintSectionProps> = ({
  control,
  errors,
  onDataChange,
  isWideLayout = false,
}) => {
  return (
    <Card
      boxShadow="sm"
      display={isWideLayout ? "flex" : undefined}
      flexDirection={isWideLayout ? "column" : undefined}
      gap={isWideLayout ? 3 : undefined}
      p={isWideLayout ? 1 : undefined}
    >
      <FormControl
        flex={isWideLayout ? "1" : undefined}
        display={isWideLayout ? "flex" : undefined}
        flexDirection={isWideLayout ? "column" : undefined}
        isInvalid={!!errors.chiefComplaint}
      >
        <CardBody padding={isWideLayout ? undefined : '12px'}>
          <FormLabel
            fontWeight="bold"
            color="gray.700"
            fontSize={isWideLayout ? "sm" : "md"}
            mb={2}
          >
            Chief Complaint
          </FormLabel>
          <Controller
            name="chiefComplaint"
            control={control}
            render={({ field }) => (
              <Textarea
                {...field}
                placeholder="Patient's main concern and symptoms..."
                rows={isWideLayout ? undefined : 2}
                flex={isWideLayout ? "1" : undefined}
                resize={isWideLayout ? "none" : "vertical"}
                bg="white"
                borderColor="gray.300"
                fontSize="sm"
                _focus={{
                  borderColor: "teal.500",
                  boxShadow: "0 0 0 1px teal.500",
                }}
                onChange={(e) => {
                  field.onChange(e);
                  onDataChange("chiefComplaint", e.target.value);
                }}
              />
            )}
          />
          <FormErrorMessage>{errors.chiefComplaint?.message as string}</FormErrorMessage>
        </CardBody>
      </FormControl>
    </Card>
  );
};