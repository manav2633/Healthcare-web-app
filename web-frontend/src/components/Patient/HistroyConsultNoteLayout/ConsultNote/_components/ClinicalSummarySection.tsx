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

interface ClinicalSummarySectionProps {
  control: Control<any>;
  errors: FieldErrors;
  onDataChange: (field: string, value: string) => void;
  isWideLayout?: boolean;
  setValue?: (name: string, value: any, options?: any) => void; // Add this prop
}

export const ClinicalSummarySection: React.FC<ClinicalSummarySectionProps> = ({
  control,
  errors,
  onDataChange,
  isWideLayout = false,
  setValue, // Add this to props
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
        isInvalid={!!errors.clinicalSummary}
      >
        <CardBody padding={isWideLayout ? undefined : '12px'}>
          <FormLabel
            fontWeight="bold"
            color="gray.700"
            fontSize={isWideLayout ? "sm" : "md"}
            mb={2}
          >
            Clinical Summary
          </FormLabel>
          <Controller
            name="clinicalSummary"
            control={control}
            render={({ field }) => (
              <Textarea
                {...field}
                placeholder="Detailed clinical assessment and findings..."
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
                  onDataChange("clinicalSummary", e.target.value);
                  // Mark form as dirty
                  if (setValue) {
                    setValue("clinicalSummary", e.target.value, { shouldDirty: true });
                  }
                }}
              />
            )}
          />
          <FormErrorMessage>{errors.clinicalSummary?.message as string}</FormErrorMessage>
        </CardBody>
      </FormControl>
    </Card>
  );
};