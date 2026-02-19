import { useUserStore } from "@/stores/user-store";
import {
  Avatar,
  Box,
  Button,
  HStack,
  Icon,
  IconButton,
  Menu,
  MenuButton,
  MenuDivider,
  MenuItem,
  MenuList,
  Text,
  Tooltip,
  useColorModeValue,
  useDisclosure,
  VStack,
} from "@chakra-ui/react";
import classNames from "classnames";
import { useRouter } from "next/router";
import { FiLogOut } from "react-icons/fi";
import { HiMenu } from "react-icons/hi";
import { RiMic2Line } from "react-icons/ri";
import { MdKeyboardArrowDown } from "react-icons/md";
import { RiLockPasswordLine, RiUserLine } from "react-icons/ri";
import { toast } from "react-toastify";
import EditDoctorProfileModal from "../Modals/DoctorProfile";
import ChangePasswordModal from "../Modals/ChangePassword";
import scss from "./Header.module.scss";
import PatientTabs from "./PatientTabs";
import { useConsultationStore } from "@/stores/consultation-store";
import { BASE_PATH } from "@/utils/constants";
import { useEffect, useState } from "react";
import VoiceInputModal from "../Modals/VoiceInput/VoiceInputModal";
import { fetcher } from "@/services/fetcher";

interface HeaderProps {
  isSidebarCollapsed?: boolean;
  onToggleSidebar?: () => void;
  showSidebarToggle?: boolean;
  activeModule: "opd" | "ipd";
  onModuleSwitch: (module: "opd" | "ipd") => void;
  isPatientConsultation?: boolean;
}
const PATIENT_TYPE = {
  OPD: "OPD",
  IPD: "IPD",
};
export const samplePatients = [
  {
    id: 1,
    name: "John Doe",
    age: 45,
    gender: "Male",
    contact: "+1234567890",
    type: PATIENT_TYPE.OPD,
    dob: "1979-01-15",
    bed: null,
  },
  {
    id: 2,
    name: "Jane Smith",
    age: 32,
    gender: "Female",
    contact: "+1234567891",
    type: PATIENT_TYPE.IPD,
    dob: "1992-05-20",
    bed: "Ward A - Bed 12",
  },
  {
    id: 3,
    name: "Bob Johnson",
    age: 58,
    gender: "Male",
    contact: "+1234567892",
    type: PATIENT_TYPE.OPD,
    dob: "1966-08-10",
    bed: null,
  },
  {
    id: 4,
    name: "Alice Brown",
    age: 28,
    gender: "Female",
    contact: "+1234567893",
    type: PATIENT_TYPE.IPD,
    dob: "1996-12-25",
    bed: "Ward B - Bed 5",
  },
];

const Header = ({
  isSidebarCollapsed = true,
  onToggleSidebar,
  showSidebarToggle = true,
  activeModule,
  onModuleSwitch,
  isPatientConsultation = false,
}: HeaderProps) => {
  const tabs = useConsultationStore?.use?.tabs();
  const activeTabIndex = useConsultationStore?.use?.activeTabIndex();

  const shouldShowPatientTabs = tabs.length > 0 && activeTabIndex >= 0;

  const bgColor = useColorModeValue("white", "gray.800");
  const borderColor = useColorModeValue("gray.200", "gray.600");
  const router = useRouter();
  const user = useUserStore.use.user();
  console.log(user, "called");

  const drProfileDisc = useDisclosure();
  const changePasswordDisc = useDisclosure();

  const handleLogout = () => {
    localStorage.clear();
    sessionStorage.clear();
    window.open(`${BASE_PATH}/`, "_self");
  };

  const [profileData, setProfileData] = useState<any>(null);
  const [isLoadingProfile, setIsLoadingProfile] = useState(false);

  const fetchProfile = async () => {
    setIsLoadingProfile(true);
    try {
      const result = await fetcher(
        { path: "/user/get-profile" },
        { json: {} }
      );

      if (result && result.success) {
        setProfileData(result.data);
      }
    } catch (error) {
      console.error("Failed to fetch profile:", error);
    } finally {
      setIsLoadingProfile(false);
    }
  };

  const handleUpdate = async (data: any) => {
    try {
      const result = await fetcher(
        { path: "/user/update-profile" },
        { json: data }
      );

      if (result && result.success) {
        toast.success("Profile updated successfully");
        fetchProfile();
      } else {
        toast.error(result?.message || "Failed to update profile");
      }
    } catch (error: any) {
      console.error("Update error:", error);
      toast.error(error?.message || "Failed to update profile");
    }
  };

  const handleChangePassword = async (data: any) => {
    try {
      const result = await fetcher(
        { path: "/user/change-password" },
        { json: { newPassword: data.newPassword } }
      );

      if (result && result.success) {
        toast.success("Password changed successfully. Please login again.");
        setTimeout(() => {
          handleLogout();
        }, 2000);
      } else {
        toast.error(result?.message || "Failed to change password");
      }
    } catch (error: any) {
      console.error("Change password error:", error);
      toast.error(error?.message || "Failed to change password");
    }
  };

  useEffect(() => {
    if (drProfileDisc.isOpen && !profileData) {
      fetchProfile();
    }
  }, [drProfileDisc.isOpen]);

  const [isVoiceInputOpen, setIsVoiceInputOpen] = useState(false);
  const [lastFocusedElement, setLastFocusedElement] =
    useState<HTMLElement | null>(null);

  const handleVoiceInput = (text: string) => {
    const activeElement = lastFocusedElement;

    if (
      activeElement &&
      (activeElement.tagName === "INPUT" ||
        activeElement.tagName === "TEXTAREA")
    ) {
      const inputElement = activeElement as
        | HTMLInputElement
        | HTMLTextAreaElement;

      try {
        const fiber = Object.keys(inputElement).find((key) =>
          key.startsWith("__reactProps$")
        );
        if (fiber) {
          const props = (inputElement as any)[fiber];
          if (props.onChange) {
            const cursorPosition = inputElement.selectionStart || 0;
            const currentValue = inputElement.value;
            const newValue =
              currentValue.substring(0, cursorPosition) +
              text +
              currentValue.substring(
                inputElement.selectionEnd || cursorPosition
              );

            const syntheticEvent = {
              target: { value: newValue },
              currentTarget: { value: newValue },
              preventDefault: () => { },
              stopPropagation: () => { },
            };

            props.onChange(syntheticEvent);

            setTimeout(() => {
              const newPosition = cursorPosition + text.length;
              inputElement.setSelectionRange(newPosition, newPosition);
              inputElement.focus();
            }, 0);
          }
        }
      } catch (error) {
        console.error("Error updating input value:", error);
      }
    }
  };

  return (
    <>
      <header className={classNames(scss.header, {
        [scss.withHorizontalSidebar]: isPatientConsultation,
      })}>
        <div style={{ display: "flex", alignItems: "center" }}>
          {showSidebarToggle && (
            <IconButton
              icon={<HiMenu />}
              variant="ghost"
              onClick={onToggleSidebar}
              aria-label="Toggle sidebar"
            />
          )}
        </div>{" "}
        {!isPatientConsultation && <div className={scss.moduleSwitch}>
          <Box
            as="button"
            className={classNames(scss.switchOption, {
              [scss.active]: activeModule === "opd",
            })}
            onClick={() => onModuleSwitch("opd")}
          >
            OPD
          </Box>
          <Box
            as="button"
            className={classNames(scss.switchOption, {
              [scss.active]: activeModule === "ipd",
            })}
            onClick={() => onModuleSwitch("ipd")}
          >
            IPD
          </Box>
        </div>}
        {shouldShowPatientTabs && <PatientTabs />}
        <div className={scss.rightSection}>
          <Box
            display={{ base: "none", lg: "flex" }}
            gap={2}
            alignItems="center"
          >
            <Menu>
              <MenuButton
                as={Button}
                maxW="200px"
                variant="ghost"
                className="border px-2"
                rightIcon={<MdKeyboardArrowDown size={20} />}
                h="40px"
                minH="40px"
                bg="white"
                _hover={{ bg: "gray.50" }}
              >
                <HStack spacing={2} w="full" maxW="160px">
                  <Avatar
                    size="xs"
                    name={user?.username}
                    bg="white"
                    border="1.5px solid"
                    borderColor="blue.500"
                    color="blue.500"
                    flexShrink={0}
                  />
                  <VStack
                    spacing={0}
                    align="center"
                    w="full"
                    h="full"
                    overflow="hidden"
                    justify="center"
                  >
                    <Text
                      fontSize="13px"
                      fontWeight="semibold"
                      color="blue.900"
                      mb={0}
                      noOfLines={1}
                      w="full"
                    >
                      {user?.username}
                    </Text>
                  </VStack>
                </HStack>
              </MenuButton>

              <MenuList
                bg={bgColor}
                borderColor={borderColor}
                shadow="lg"
                minW="296px"
                zIndex={50}
              >
                <MenuItem
                  icon={<Icon as={RiUserLine} />}
                  _hover={{ bg: "gray.50" }}
                  onClick={drProfileDisc.onOpen}
                >
                  Profile
                </MenuItem>

                <MenuItem
                  icon={<Icon as={RiLockPasswordLine} />}
                  _hover={{ bg: "gray.50" }}
                  onClick={changePasswordDisc.onOpen}
                >
                  Change Password
                </MenuItem>

                <MenuDivider />

                <MenuItem
                  onClick={handleLogout}
                  color="red.600"
                  _hover={{ bg: "red.50" }}
                  icon={<Icon as={FiLogOut} />}
                >
                  Log Out
                </MenuItem>
              </MenuList>
            </Menu>
          </Box>
        </div>
      </header>

      <EditDoctorProfileModal
        isOpen={drProfileDisc.isOpen}
        onClose={drProfileDisc.onClose}
        doctorData={profileData}
        onUpdate={handleUpdate}
        isLoading={isLoadingProfile}
      />

      <ChangePasswordModal
        isOpen={changePasswordDisc.isOpen}
        onClose={changePasswordDisc.onClose}
        email={user?.email || profileData?.email || ""}
        onChangePassword={handleChangePassword}
      />

      <VoiceInputModal
        isOpen={isVoiceInputOpen}
        onClose={() => setIsVoiceInputOpen(false)}
        onInsertText={handleVoiceInput}
      />
    </>
  );
};

export default Header;