import React, { useState } from "react";
import {
  Button,
  FormControl,
  FormErrorMessage,
  FormLabel,
  HStack,
  Input,
  Select,
  VStack,
  NumberInput,
  NumberInputField,
  NumberInputStepper,
  NumberIncrementStepper,
  NumberDecrementStepper,
} from "@chakra-ui/react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import AsyncSelect from "react-select/async";
import { z } from "zod";
import { fetcher } from "@/services/fetcher";
import { toast } from "react-toastify";

const roomInputSchema = z.object({
  id: z.number().optional(),
  roomNumber: z.string().min(1, "Room number is required"),
  wardId: z.string().min(1, "Ward is required"),
  roomType: z.string().min(1, "Room type is required"),
  totalBeds: z.string().min(1, "Total beds is required"),
  isActive: z.string(),
});

const roomSchema = roomInputSchema
  .transform((data) => ({
    ...data,
    totalBeds: parseInt(data.totalBeds, 10),
    isActive: data.isActive === "true",
  }))
  .refine((data) => !isNaN(data.totalBeds), {
    message: "Total beds must be a valid number",
    path: ["totalBeds"],
  })
  .refine((data) => data.totalBeds >= 1, {
    message: "Total beds must be at least 1",
    path: ["totalBeds"],
  });

type RoomFormInput = z.infer<typeof roomInputSchema>;
type RoomFormData = z.infer<typeof roomSchema>;

interface Props {
  data?: any;
  onClose: () => void;
  onSave: () => void;
}

export default function RoomForm({ data, onClose, onSave }: Props) {
  const [selectedWard, setSelectedWard] = useState<any>(null);

  const {
    register,
    handleSubmit,
    control,
    setValue,
    formState: { errors },
    reset,
  } = useForm<RoomFormInput>({
    resolver: zodResolver(roomInputSchema),
    defaultValues: {
      id: data?.id,
      roomNumber: data?.roomNumber || "",
      wardId: data?.ward?.id?.toString() || "",
      roomType: data?.roomType || "",
      totalBeds: data?.totalBeds?.toString() || "1",
      isActive: (data?.isActive ?? true).toString(),
    },
  });

  const findWards = async (inputText: string) => {
    try {
      const res = await fetcher(
        { path: "/admission/wards" },
        { json: { keywords: inputText } }
      );
      if (res?.success && res.data?.length > 0) {
        return res.data.map((ward: any) => ({
          value: ward.id,
          label: `${ward.name} (${ward.wardType})`,
        }));
      }
      return [];
    } catch (error) {
      console.error("Error fetching wards:", error);
      return [];
    }
  };

  const handleWardChange = (ward: any) => {
    setSelectedWard(ward);
    setValue("wardId", ward?.value?.toString() || "");
  };

  const onSubmit = async (input: RoomFormInput) => {
    try {
      const parsed = roomSchema.parse(input);
      const response = await fetcher(
        { path: "/ipd/rooms/save" },
        { json: parsed }
      );

      if (response?.success) {
        toast.success(
          data ? "Room updated successfully" : "Room added successfully"
        );
        reset();
        onSave();
      } else {
        throw new Error(response.message || "Failed to save room");
      }
    } catch (error: any) {
      toast.error(error.message || "Error saving room");
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <VStack spacing={4} align="stretch">
        <FormControl isInvalid={!!errors.roomNumber}>
          <FormLabel>Room Number *</FormLabel>
          <Input {...register("roomNumber")} placeholder="Enter room number" />
          <FormErrorMessage>{errors.roomNumber?.message}</FormErrorMessage>
        </FormControl>

        <FormControl isInvalid={!!errors.wardId}>
          <FormLabel>Ward *</FormLabel>
          <AsyncSelect
            placeholder="Type ward name"
            isClearable
            loadOptions={findWards}
            onChange={handleWardChange}
            value={selectedWard}
            defaultValue={
              data?.ward
                ? {
                    value: data.ward.id,
                    label: `${data.ward.name} (${data.ward.wardType})`,
                  }
                : null
            }
          />
          <FormErrorMessage>{errors.wardId?.message}</FormErrorMessage>
        </FormControl>

        <FormControl isInvalid={!!errors.roomType}>
          <FormLabel>Room Type *</FormLabel>
          <Select {...register("roomType")} placeholder="Select room type">
            <option value="GENERAL">General</option>
            <option value="PRIVATE">Private</option>
            <option value="SEMI_PRIVATE">Semi Private</option>
            <option value="ICU">ICU</option>
            <option value="SPECIAL">Special</option>
          </Select>
          <FormErrorMessage>{errors.roomType?.message}</FormErrorMessage>
        </FormControl>

        <FormControl isInvalid={!!errors.totalBeds}>
          <FormLabel>Total Beds *</FormLabel>
          <Controller
            name="totalBeds"
            control={control}
            render={({ field }) => (
              <NumberInput {...field} min={1}>
                <NumberInputField />
                <NumberInputStepper>
                  <NumberIncrementStepper />
                  <NumberDecrementStepper />
                </NumberInputStepper>
              </NumberInput>
            )}
          />
          <FormErrorMessage>{errors.totalBeds?.message}</FormErrorMessage>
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
