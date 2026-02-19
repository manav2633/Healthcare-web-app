import Advice from "@/components/Templates/Advice";
import Investigation from "@/components/Templates/Investigation";
import Medicine from "@/components/Templates/Medicine";
import {
  Box,
  Tabs,
  TabList,
  TabPanels,
  Tab,
  TabPanel,
  Text,
  Flex,
} from "@chakra-ui/react";
import clsx from "clsx";

export default function TemplatesPage() {
  return (
    <Box className="w-full h-full bg-gray-50 rounded-lg shadow-sm box-sizing-border p-2">
      <Tabs
        isFitted
        variant="enclosed"
        className="w-full h-full flex flex-col"
        colorScheme="green"
        isLazy
      >
        <TabList
          className={clsx(
            "rounded-xl border border-gray-200 bg-white shadow-sm  overflow-hidden h-[5%] mx-2.5"
          )}
        >
          <Tab
            _selected={{
              color: "white",
              bg: "green.500",
            }}
            className="font-semibold text-gray-600"
          >
            Investigation
          </Tab>
          <Tab
            _selected={{
              color: "white",
              bg: "green.500",
            }}
            className="font-semibold text-gray-600"
          >
            Medicine
          </Tab>
          <Tab
            _selected={{
              color: "white",
              bg: "green.500",
            }}
            className="font-semibold text-gray-600"
          >
            Advice
          </Tab>
        </TabList>

        <TabPanels className="flex-1 w-[100%] h-[95%] ">
          <TabPanel className="w-full h-[100%]">

            <Investigation />

          </TabPanel>

          <TabPanel className="w-full h-full">
            {/* <Box className="bg-white w-full h-full rounded-xl shadow-sm border border-gray-100">
              <Text className="text-gray-500 text-center"> */}
            <Medicine />
            {/* </Text>
            </Box> */}
          </TabPanel>

          <TabPanel className="w-full h-full">
            {/* <Box className="bg-white w-full h-full rounded-xl shadow-sm border border-gray-100">
              <Text className="text-gray-500 text-center"> */}
            <Advice />
            {/* </Text>
            </Box> */}
          </TabPanel>
        </TabPanels>
      </Tabs>
    </Box>
  );
}
