import { useForm, Controller } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Box,
  Button,
  Flex,
  Grid,
  Switch,
  Text,
  Divider,
  Spinner,
  Center,
} from "@chakra-ui/react";
import { useEffect, useState } from "react";
import clsx from "clsx";
import { toast } from "react-toastify";
import { fetcher } from "@/services/fetcher";

const createVitalsSchema = (vitals: Record<string, boolean>) => {
  const schemaShape: Record<string, z.ZodBoolean> = {};
  Object.keys(vitals).forEach((key) => {
    schemaShape[key] = z.boolean();
  });
  return z.object(schemaShape);
};

type VitalsFormData = Record<string, boolean>;

export default function VitalsPage() {
  const [vitalsConfig, setVitalsConfig] = useState<VitalsFormData | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const { control, handleSubmit, setValue, reset } = useForm<VitalsFormData>({
    defaultValues: {},
  });

  useEffect(() => {
    const fetchVitals = async () => {
      try {
        setIsLoading(true);
        const res = await fetcher({ path: "/vitals/get" });
        console.log("Fetched vitals:", res);
        if (res) {
          setVitalsConfig(res);
          reset(res);
        }
      } catch (err) {
        console.error("Error fetching vitals:", err);
        toast.error("Failed to load vitals configuration");
      } finally {
        setIsLoading(false);
      }
    };
    fetchVitals();
  }, [reset]);

  const onSubmit = async (data: VitalsFormData) => {
    try {
      const res = await fetcher({ path: "/vitals/save" }, { json: data });

      toast.success(res?.message || "Vitals saved successfully");
    } catch (err) {
      console.error(err);
      toast.error("Failed to save vitals");
    }
  };

  if (isLoading) {
    return (
      <Box className="w-full h-full bg-gray-50 flex items-center justify-center">
        <Center h="400px">
          <Spinner size="xl" color="teal.500" />
        </Center>
      </Box>
    );
  }

  if (!vitalsConfig) {
    return (
      <Box className="w-full h-full bg-gray-50 p-6">
        <Text>No vitals configuration available</Text>
      </Box>
    );
  }

  return (
    <Box className="w-full h-full bg-gray-50 p-6 rounded-lg shadow-md">
      <form onSubmit={handleSubmit(onSubmit)}>
        <Grid
          templateColumns={{
            base: "repeat(1, 1fr)",
            sm: "repeat(2, 1fr)",
            md: "repeat(3, 1fr)",
            lg: "repeat(4, 1fr)",
          }}
          gap={5}
        >
          {Object.keys(vitalsConfig).map((key) => (
            <Controller
              key={key}
              name={key}
              control={control}
              render={({ field }) => (
                <Flex
                  align="center"
                  justify="space-between"
                  className={clsx(
                    "bg-white rounded-2xl px-4 py-3 shadow-sm border",
                    field.value && "border-green-400"
                  )}
                >
                  <Text className="capitalize font-medium text-gray-700">
                    {key.replace(/([A-Z])/g, " $1")}
                  </Text>
                  <Switch
                    colorScheme="green"
                    isChecked={field.value}
                    onChange={(e) => field.onChange(e.target.checked)}
                  />
                </Flex>
              )}
            />
          ))}
        </Grid>

        <Flex justify="center" mt={10}>
          <Button
            colorScheme="green"
            size="lg"
            px={10}
            type="submit"
            className="rounded-full shadow-md"
          >
            Save
          </Button>
        </Flex>
      </form>
    </Box>
  );
}
