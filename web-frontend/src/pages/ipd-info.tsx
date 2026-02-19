import WardMaster from "@/components/IpdInfo/WardMaster";
import RoomMaster from "@/components/IpdInfo/RoomMaster";
import BedMaster from "@/components/IpdInfo/BedMaster";
import {
  Box,
  Tabs,
  TabList,
  TabPanels,
  Tab,
  TabPanel,
  Text,
} from "@chakra-ui/react";
import clsx from "clsx";

export default function IpdInfoPage() {
  return (
    <Box className="w-full h-full bg-gray-50 rounded-lg shadow-sm">
      <Tabs
        isFitted
        variant="enclosed"
        className="w-full h-full flex flex-col"
        colorScheme="green"
        isLazy
      >
        <TabList
          className={clsx(
            "rounded-xl border border-gray-200 bg-white shadow-sm overflow-hidden"
          )}
        >
          <Tab
            _selected={{
              color: "white",
              bg: "green.500",
            }}
            className="font-semibold text-gray-600"
          >
            Ward Master
          </Tab>
          <Tab
            _selected={{
              color: "white",
              bg: "green.500",
            }}
            className="font-semibold text-gray-600"
          >
            Room Master
          </Tab>
          <Tab
            _selected={{
              color: "white",
              bg: "green.500",
            }}
            className="font-semibold text-gray-600"
          >
            Bed Master
          </Tab>
        </TabList>

        <TabPanels className="flex-1 w-full">
          <TabPanel className="w-full h-full">
            <Box className="bg-white w-full h-full rounded-xl shadow-sm border border-gray-100">
              <WardMaster />
            </Box>
          </TabPanel>

          <TabPanel className="w-full h-full">
            <Box className="bg-white w-full h-full rounded-xl shadow-sm border border-gray-100">
              <RoomMaster />
            </Box>
          </TabPanel>

          <TabPanel className="w-full h-full">
            <Box className="bg-white w-full h-full rounded-xl shadow-sm border border-gray-100">
              <BedMaster />
            </Box>
          </TabPanel>
        </TabPanels>
      </Tabs>
    </Box>
  );
}