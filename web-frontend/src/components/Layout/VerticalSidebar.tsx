import { BASE_PATH } from "@/utils/constants";
import { Box, Icon, Tooltip, Collapse } from "@chakra-ui/react";
import classNames from "classnames";
import Image from "next/image";
import { useRouter } from "next/router";
import { useState, useEffect, useMemo } from "react";
import {
  HiCalendar,
  HiClipboardCheck,
  HiClipboardList,
  HiCog,
  HiDocumentText,
  HiHeart,
  HiOutlineClipboardList,
  HiTemplate,
  HiUsers,
  HiCurrencyDollar,
  HiChevronDown,
  HiChevronRight,
} from "react-icons/hi";
import scss from "./VerticalSidebar.module.scss";
import { ROLE, useUserStore } from "@/stores/user-store";

// ─── ACCESS CONTROL ───────────────────────────────────────
const MASTER_DATA_ROLES = [ROLE.DOCTOR, ROLE.TENANT_ADMIN, ROLE.SUPER_ADMIN] as const;
const OPD_DOCTOR_ROLES = [ROLE.DOCTOR] as const;

// ─── MENU CONFIGURATION (Declarative & Maintainable) ─────
interface MenuItem {
  label: string;
  path: string;
  icon: any;
  roles?: readonly ROLE[]; // if omitted → visible to all authenticated roles
  modules?: ("opd" | "ipd")[];
  devOnly?: boolean;
  children?: MenuItem[];
}

const MENU_CONFIG: MenuItem[] = [
  // ── Top-level navigation ───────────────────────────────
  {
    label: "Admission",
    path: "/admission",
    icon: HiClipboardList,
    modules: ["ipd"],
  },
  {
    label: "IPD Infrastructure",
    path: "/ipd-info",
    icon: HiCog,
    roles: [ROLE.DOCTOR, ROLE.TENANT_ADMIN, ROLE.BRANCH_ADMIN],
    modules: ["ipd"],
  },
  {
    label: "Visits",
    path: "/visits",
    icon: HiOutlineClipboardList,
    modules: ["opd"],
  },
  {
    label: "Billing",
    path: "/billing",
    icon: HiCurrencyDollar,
  },
  {
    label: "Lab Test",
    path: "/lab-test",
    icon: HiCurrencyDollar,
    // Visible to all roles (including LAB_ADMIN)
  },
  {
    label: "Patients",
    path: "/patients",
    icon: HiUsers,
  },

  // ── Manage Notes (OPD Doctors only) ────────────────────
  {
    label: "Manage Notes",
    path: "/manage-notes-group", // dummy path for grouping
    icon: HiDocumentText,
    roles: OPD_DOCTOR_ROLES,
    modules: ["opd"],
    children: [
      { label: "Templates", path: "/templates", icon: HiTemplate },
      { label: "Notes", path: "/notes", icon: HiDocumentText },
      { label: "Master Templates", path: "/master-templates", icon: HiTemplate },
      { label: "Supper Templates", path: "/supper-templates", icon: HiDocumentText },
      { label: "Physical Examination", path: "/physical-examination", icon: HiClipboardCheck },
      { label: "Vitals", path: "/vitals", icon: HiHeart },
      {
        label: "API Tester",
        path: "/api-tester",
        icon: HiHeart,
        devOnly: true,
      },
    ],
  },

  // ── My Account (with role-scoped children) ─────────────
  {
    label: "My Account",
    path: "/my-account-group", // dummy
    icon: HiUsers,
    children: [
      // OPD Doctor tools
      { label: "Schedule", path: "/doctor-schedule", icon: HiCalendar, roles: OPD_DOCTOR_ROLES, modules: ["opd"] },
      { label: "Send Notification", path: "/send-notification", icon: HiOutlineClipboardList, roles: OPD_DOCTOR_ROLES, modules: ["opd"] },
      { label: "Doctor Calendar", path: "/doctor-calendar", icon: HiCalendar, roles: OPD_DOCTOR_ROLES, modules: ["opd"] },

      // Master data – restricted
      { label: "User Management", path: "/user-management", icon: HiUsers, roles: MASTER_DATA_ROLES },
      { label: "Vaccination Category", path: "/vaccination-category", icon: HiUsers, roles: MASTER_DATA_ROLES },
      { label: "Vaccination Master", path: "/vaccination-master", icon: HiUsers, roles: MASTER_DATA_ROLES },
      { label: "Patient Master", path: "/patient-master", icon: HiUsers, roles: MASTER_DATA_ROLES },
      { label: "Doctor Master", path: "/doctor-master", icon: HiUsers, roles: MASTER_DATA_ROLES },
      { label: "Nurse Master", path: "/nurse-master", icon: HiUsers, roles: MASTER_DATA_ROLES },
      { label: "Receptionist Master", path: "/receptionist-master", icon: HiUsers, roles: MASTER_DATA_ROLES },

      // Super Admin only
      { label: "Tenant Master", path: "/tenant-master", icon: HiCog, roles: [ROLE.SUPER_ADMIN] },
      { label: "Branch Master", path: "/branch-master", icon: HiCog, roles: [ROLE.SUPER_ADMIN] },
      { label: "CMS Pages", path: "/cms", icon: HiCog, roles: [ROLE.SUPER_ADMIN] },
    ],
  },
];

// ─── FILTER LOGIC ─────────────────────────────────────────
const filterMenu = (
  items: MenuItem[],
  userRole: ROLE | null,
  activeModule: string,
  isDevMode: boolean
): MenuItem[] => {
  return items
    .map((item) => {
      // Recursively filter children
      const filteredChildren = item.children
        ? filterMenu(item.children, userRole, activeModule, isDevMode)
        : undefined;

      // Role check
      if (item.roles && (!userRole || !item.roles.includes(userRole))) return null;

      // Module check
      if (item.modules && !item.modules.includes(activeModule as any)) return null;

      // Dev-only
      if (item.devOnly && !isDevMode) return null;

      return {
        ...item,
        children: filteredChildren?.length ? filteredChildren : undefined,
      };
    })
    .filter(Boolean) as MenuItem[];
};

// ─── COMPONENT ───────────────────────────────────────────
const VerticalSidebar = ({
  isCollapsed,
  activeModule,
  onToggleSidebar,
}: {
  isCollapsed: boolean;
  activeModule: string;
  onToggleSidebar: () => void;
}) => {
  const user = useUserStore.use.user();
  const router = useRouter();
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});

  const isDevMode =
    process.env.NEXT_PUBLIC_APP_MODE === "LOCAL" ||
    process.env.NEXT_PUBLIC_APP_MODE === "STAGING";

  // 🔒 Special case: LAB_ADMIN sees ONLY Lab Test
  if (user?.roles === ROLE.LAB_ADMIN) {
    return (
      <aside className={classNames(scss.sidebar, { [scss.collapsed]: isCollapsed })}>
        <LogoSection isCollapsed={isCollapsed} />
        <nav>
          <MenuItemComponent
            item={{ label: "Lab Test", path: "/lab-test", icon: HiCurrencyDollar }}
            isCollapsed={isCollapsed}
            isActive={router.pathname === "/lab-test"}
            onClick={() => {
              router.push("/lab-test");
              if (isCollapsed) onToggleSidebar();
            }}
          />
        </nav>
      </aside>
    );
  }

  // Normal users
  const visibleMenu = useMemo(
    () => filterMenu(MENU_CONFIG, user?.roles || null, activeModule, isDevMode),
    [user?.roles, activeModule, isDevMode]
  );

  // Auto-expand groups containing active route
  useEffect(() => {
    const newOpen: Record<string, boolean> = {};
    const walk = (items: MenuItem[]) => {
      items.forEach((item) => {
        if (item.children) {
          const isActive = item.children.some((child) => child.path === router.pathname);
          if (isActive) newOpen[item.path] = true;
          walk(item.children);
        }
      });
    };
    walk(visibleMenu);
    setOpenGroups(newOpen);
  }, [router.pathname, visibleMenu]);

  const toggleGroup = (path: string) => {
    setOpenGroups((prev) => ({ ...prev, [path]: !prev[path] }));
  };

  return (
    <aside className={classNames(scss.sidebar, { [scss.collapsed]: isCollapsed })}>
      <LogoSection isCollapsed={isCollapsed} />
      <nav>
        {visibleMenu.map((item) => (
          <MenuRenderer
            key={item.path}
            item={item}
            isCollapsed={isCollapsed}
            isOpen={!!openGroups[item.path]}
            onToggle={() => toggleGroup(item.path)}
            onNavigate={(path) => {
              router.push(path);
              if (isCollapsed) onToggleSidebar();
            }}
          />
        ))}
      </nav>
    </aside>
  );
};

// ─── SUB-COMPONENTS ──────────────────────────────────────
const LogoSection = ({ isCollapsed }: { isCollapsed: boolean }) => (
  <div className={scss.logo}>
    <Image
      src={`${BASE_PATH}/assets/logo.png`}
      alt="Logo"
      width={isCollapsed ? 32 : 40}
      height={isCollapsed ? 32 : 40}
      priority
      style={{
        objectFit: "contain",
        width: isCollapsed ? "32px" : "40px",
        height: isCollapsed ? "32px" : "40px",
        transition: "all 0.3s ease",
      }}
    />
    {!isCollapsed && (
      <div className={scss.brandText}>
        <span className={scss.productName}>UNIDOC</span>
        <span className={scss.productType}>EMR System</span>
      </div>
    )}
  </div>
);

const MenuItemComponent = ({
  item,
  isCollapsed,
  isActive,
  onClick,
  isSubItem = false,
}: {
  item: MenuItem;
  isCollapsed: boolean;
  isActive: boolean;
  onClick: () => void;
  isSubItem?: boolean;
}) => (
  <Tooltip label={isCollapsed ? item.label : ""} placement="right">
    <Box
      className={classNames(scss.menuItem, {
        [scss.active]: isActive,
        [scss.subMenuItem]: isSubItem,
      })}
      onClick={onClick}
      role="button"
      tabIndex={0}
      style={isSubItem ? { paddingLeft: "2.5rem" } : {}}
    >
      <Icon
        as={item.icon}
        boxSize={isSubItem ? 4 : 5}
        color="white"
        style={{
          filter: isActive ? "brightness(1.2)" : "none",
          transition: "all 0.2s ease",
        }}
      />
      {!isCollapsed && (
        <>
          <div style={{ flex: 1 }}>{item.label}</div>
          {item.children && (
            <Icon
              as={isActive ? HiChevronDown : HiChevronRight}
              boxSize={4}
              color="white"
              style={{ transition: "all 0.2s ease" }}
            />
          )}
        </>
      )}
    </Box>
  </Tooltip>
);

const MenuRenderer = ({
  item,
  isCollapsed,
  isOpen,
  onToggle,
  onNavigate,
}: {
  item: MenuItem;
  isCollapsed: boolean;
  isOpen: boolean;
  onToggle: () => void;
  onNavigate: (path: string) => void;
}) => {
  const router = useRouter();
  const hasChildren = !!item.children;
  const isDirectActive = router.pathname === item.path;
  const isChildActive = hasChildren
    ? item.children!.some((child) => router.pathname === child.path)
    : false;
  const isActive = isDirectActive || isChildActive;

  if (hasChildren) {
    return (
      <>
        <MenuItemComponent
          item={item}
          isCollapsed={isCollapsed}
          isActive={isChildActive}
          onClick={() => (isCollapsed ? onNavigate(item.path) : onToggle())}
        />
        {!isCollapsed && (
          <Collapse in={isOpen} animateOpacity>
            {item.children!.map((child) => (
              <MenuItemComponent
                key={child.path}
                item={child}
                isCollapsed={isCollapsed}
                isActive={router.pathname === child.path}
                onClick={() => onNavigate(child.path)}
                isSubItem
              />
            ))}
          </Collapse>
        )}
      </>
    );
  }

  return (
    <MenuItemComponent
      item={item}
      isCollapsed={isCollapsed}
      isActive={isActive}
      onClick={() => onNavigate(item.path)}
    />
  );
};

export default VerticalSidebar;