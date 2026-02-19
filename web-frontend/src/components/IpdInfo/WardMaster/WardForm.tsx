import React from "react";
import {
  Button,
  FormControl,
  FormErrorMessage,
  FormLabel,
  HStack,
  Input,
  Select,
  VStack,
} from "@chakra-ui/react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { fetcher } from "@/services/fetcher";
import { toast } from "react-toastify";

const wardSchema = z.object({
  id: z.number().optional(),
  name: z.string().min(1, "Ward name is required"),
  wardType: z.string().min(1, "Ward type is required"),
  floor: z.string().min(1, "Floor is required"),
  department: z.string().min(1, "Department is required"),
  isActive: z.boolean(),
});

type WardFormData = z.infer<typeof wardSchema>;

interface Props {
  data?: any;
  onClose: () => void;
  onSave: () => void;
}

export default function WardForm({ data, onClose, onSave }: Props) {
  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<WardFormData>({
    resolver: zodResolver(wardSchema),
    defaultValues: {
      id: data?.id,
      name: data?.name || "",
      wardType: data?.wardType || "",
      floor: data?.floor || "",
      department: data?.department || "",
      isActive: data?.isActive ?? true,
    },
  });

  const onSubmit = async (formData: WardFormData) => {
    try {
      const response = await fetcher(
        { path: "/ipd/wards/save" },
        { json: formData }
      );

      if (response?.success) {
        toast.success(
          data ? "Ward updated successfully" : "Ward added successfully"
        );
        reset();
        onSave();
      } else {
        throw new Error(response.message || "Failed to save ward");
      }
    } catch (error: any) {
      toast.error(error.message || "Error saving ward");
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <VStack spacing={4} align="stretch">
        <FormControl isInvalid={!!errors.name}>
          <FormLabel>Ward Name *</FormLabel>
          <Input {...register("name")} placeholder="Enter ward name" />
          <FormErrorMessage>{errors.name?.message}</FormErrorMessage>
        </FormControl>

        <FormControl isInvalid={!!errors.wardType}>
          <FormLabel>Ward Type *</FormLabel>
          <Select {...register("wardType")} placeholder="Select ward type">
            <option value="GENERAL">General</option>
            <option value="PRIVATE">Private</option>
            <option value="ICU">ICU</option>
            <option value="EMERGENCY">Emergency</option>
            <option value="SPECIAL">Special</option>
          </Select>
          <FormErrorMessage>{errors.wardType?.message}</FormErrorMessage>
        </FormControl>

        <FormControl isInvalid={!!errors.floor}>
          <FormLabel>Floor *</FormLabel>
          <Input {...register("floor")} placeholder="Enter floor" />
          <FormErrorMessage>{errors.floor?.message}</FormErrorMessage>
        </FormControl>

        <FormControl isInvalid={!!errors.department}>
          <FormLabel>Department *</FormLabel>
          <Input {...register("department")} placeholder="Enter department" />
          <FormErrorMessage>{errors.department?.message}</FormErrorMessage>
        </FormControl>

        <FormControl isInvalid={!!errors.isActive}>
          <FormLabel>Status</FormLabel>
          <Select {...register("isActive")}>
            <option value="true">Active</option>
            <option value="false">Inactive</option>
          </Select>
          <FormErrorMessage>{errors.isActive?.message}</FormErrorMessage>
        </FormControl>

        <HStack justify="flex-end" pt={4}>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" colorScheme="teal">
            {data ? "Update" : "Save"}
          </Button>
        </HStack>
      </VStack>
    </form>
  );
}
