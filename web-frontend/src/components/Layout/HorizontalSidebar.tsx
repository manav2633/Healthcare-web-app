import { Box, Icon, Tooltip } from "@chakra-ui/react";
import classNames from "classnames";
import { useRouter } from "next/router";
import {
  HiCalendar,
  HiClipboardCheck,
  HiClipboardList,
  HiDocumentText,
  HiHeart,
  HiOutlineClipboardList,
  HiTemplate,
  HiUsers,
  HiShieldCheck,
} from "react-icons/hi";
import scss from "./HorizontalSidebar.module.scss";

interface HorizontalSidebarProps {
  onOpenVaccination: () => void;
  onOpenMedication: () => void;
  onOpenMilestone: () => void;
}

const HorizontalSidebar = ({
  onOpenVaccination,
  onOpenMedication,
  onOpenMilestone,
}: HorizontalSidebarProps) => {
  const router = useRouter();

  const menuItems = [
    { icon: HiOutlineClipboardList, label: "Visits", path: "/visits", color: "#4299E1" },
    { icon: HiUsers, label: "Patients", path: "/patients", color: "#48BB78" },
    { icon: HiClipboardList, label: "Schedule", path: "/doctor-schedule", color: "#9F7AEA" },
    { icon: HiCalendar, label: "Send Notification", path: "/send-notification", color: "#F6AD55" },
    { icon: HiTemplate, label: "Templates", path: "/templates", color: "#ED8936" },
    { icon: HiDocumentText, label: "Super Templates", path: "/supper-templates", color: "#ECC94B" },
    {
      icon: HiHeart,
      label: "Vitals",
      path: "/vitals",
      color: "#E53E3E",
    },
    { icon: HiClipboardCheck, label: "Milestone", action: onOpenMilestone, color: "#68D391" },
    { icon: HiShieldCheck, label: "Vaccination", action: onOpenVaccination, color: "#38A169" },
  ];

  const handleClick = (item: any) => {
    if (item.action) {
      item.action();
    } else if (item.path) {
      router.push(item.path);
    }
  };

  return (
    <nav className={scss.horizontalSidebar}>
      <div className={scss.menuContainer}>
        {menuItems.map((item) => (
          <Tooltip key={item.label} label={item.label} placement="bottom">
            <Box
              className={classNames(scss.menuItem, {
                [scss.active]: item.path && router.pathname === item.path,
              })}
              onClick={() => handleClick(item)}
              role="button"
              tabIndex={0}
            >
              <Icon as={item.icon} boxSize={5} color={item.color} />
            </Box>
          </Tooltip>
        ))}
      </div>
    </nav>
  );
};

export default HorizontalSidebar;
