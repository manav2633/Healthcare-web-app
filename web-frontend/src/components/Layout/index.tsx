import { useUserStore } from "@/stores/user-store";
import { useConsultationStore } from "@/stores/consultation-store";
import classNames from "classnames";
import { useRouter } from "next/router";
import { useState, useCallback } from "react";
import Header from "./Header";
import VerticalSidebar from "./VerticalSidebar";
import HorizontalSidebar from "./HorizontalSidebar";
import scss from "./Layout.module.scss";

interface LayoutProps {
  children: React.ReactNode;
}

const Layout = ({ children }: LayoutProps) => {
  const router = useRouter();
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(true);

  const activeModule = useConsultationStore.use.activeModule();
  const setActiveModule = useConsultationStore.use.setActiveModule();

  const isPatientConsultation = router.pathname === "/patient-consultation";

  const handleModuleSwitch = (module: "opd" | "ipd") => {
    setActiveModule(module);
  };

  // 🔹 CENTRAL QUERY CONTROLLER
  const updateQuery = useCallback(
    (tab?: string, mode?: string) => {
      router.replace(
        {
          pathname: router.pathname,
          query: {
            ...router.query,
            ...(tab ? { tab } : {}),
            ...(mode ? { mode } : {}),
          },
        },
        undefined,
        { shallow: true }
      );
    },
    [router]
  );

  return (
    <div
      className={classNames(scss.layout, {
        [scss.horizontalLayout]: isPatientConsultation,
      })}
    >
      {!isPatientConsultation && (
        <VerticalSidebar
          isCollapsed={isSidebarCollapsed}
          activeModule={activeModule}
          onToggleSidebar={() => setIsSidebarCollapsed(false)}
        />
      )}

      <div className={scss.main}>
        <Header
          isSidebarCollapsed={isSidebarCollapsed}
          onToggleSidebar={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
          showSidebarToggle={!isPatientConsultation}
          activeModule={activeModule}
          onModuleSwitch={handleModuleSwitch}
          isPatientConsultation={isPatientConsultation}
        />

        {isPatientConsultation && (
          <HorizontalSidebar
            onOpenVaccination={() => updateQuery("vaccination", "sidepanel")}
            onOpenMedication={() => updateQuery("medication", "sidepanel")}
            onOpenMilestone={() => updateQuery("milestone", "sidepanel")}
          />
        )}

        <main className={scss.content}>{children}</main>
      </div>
    </div>
  );
};

export default Layout;
