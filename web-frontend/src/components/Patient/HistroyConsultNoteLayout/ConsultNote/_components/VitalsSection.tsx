import React from "react";
import {
  Box,
  Card,
  CardBody,
  Flex,
  Text,
  FormControl,
  FormLabel,
  FormErrorMessage,
  Input,
  Spinner,
  Center,
} from "@chakra-ui/react";
import { Controller, Control } from "react-hook-form";

interface VitalMapping {
  key: string;
  label: string;
  field: string;
  formField: string;
  placeholder: string;
  unit?: string;
}

interface VitalsSectionProps {
  control: Control<any>;
  activeVitals: VitalMapping[];
  onDataChange: (field: string, value: string) => void;
  errors?: Record<string, any>;
  isLoading?: boolean;
  isWideLayout?: boolean;
}

export const VitalsSection: React.FC<VitalsSectionProps> = ({
  control,
  activeVitals,
  onDataChange,
  errors,
  isLoading = false,
  isWideLayout = false,
}) => {
  if (isLoading) {
    return (
      <Card boxShadow="sm">
        <CardBody>
          <Center h="200px">
            <Spinner size="lg" color="teal.500" />
          </Center>
        </CardBody>
      </Card>
    );
  }

  if (activeVitals.length === 0) {
    return null;
  }

  const handleBPChange = (e: React.ChangeEvent<HTMLInputElement>, fieldOnChange: (val: string) => void) => {
    let value = e.target.value.replace(/[^\d]/g, ""); // Keep only digits
    if (value.length > 3) {
      const systolic = value.slice(0, 3);
      const diastolic = value.slice(3, 6);
      value = `${systolic}/${diastolic}`;
    }
    fieldOnChange(value);
    onDataChange("bloodPressure", value);
  };

  return (
    <Card boxShadow="sm">
      <CardBody display="flex" flexDirection="column" padding={isWideLayout ? 2 : "12px"}>
        <Flex justify="space-between" align="center" mb={isWideLayout ? 3 : 0}>
          <Text fontWeight="bold" color="gray.700" mb={1} fontSize={isWideLayout ? "sm" : "md"}>
            Vitals
          </Text>
        </Flex>
        <Box
          flex="1"
          overflowY={activeVitals.length > 9 ? "auto" : "visible"}
          pr={1}
        >
          <Box
            display="grid"
            gridTemplateColumns={
              isWideLayout
                ? "repeat(3, 1fr)"
                : "repeat(auto-fit, minmax(200px, 1fr))"
            }
            gap={isWideLayout ? 3 : 4}
          >
            {activeVitals.map((vital) => {
              const error = errors?.vitals?.[vital.key] || errors?.vitals?.[vital.field];
              return (
                <FormControl key={vital.field} size={isWideLayout ? "sm" : "md"} isInvalid={!!error}>
                  <FormLabel fontSize={isWideLayout ? "xs" : "sm"} mb={1}>
                    {vital.label} {vital.unit && `(${vital.unit})`}
                  </FormLabel>
                  <Controller
                    name={vital.formField}
                    control={control}
                    render={({ field }) => (
                      <Input
                        {...field}
                        placeholder={vital.placeholder}
                        bg="white"
                        size={isWideLayout ? "sm" : "sm"}
                        fontSize={isWideLayout ? "xs" : "sm"}
                        onChange={(e) => {
                          if (vital.key === "bloodPressure" || vital.field === "bloodPressure") {
                            handleBPChange(e, field.onChange);
                          } else {
                            field.onChange(e);
                            onDataChange(vital.field, e.target.value);
                          }
                        }}
                      />
                    )}
                  />
                  {error && (
                    <FormErrorMessage fontSize={isWideLayout ? "xs" : "sm"}>
                      {error.message}
                    </FormErrorMessage>
                  )}
                </FormControl>
              );
            })}
          </Box>
        </Box>
      </CardBody>
    </Card>
  );
};