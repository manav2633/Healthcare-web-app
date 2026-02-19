import { create } from "zustand";
import { createSelectors } from "./create-selectors";
import { persist, createJSONStorage } from "zustand/middleware";

interface Patient {
  id: number;
  name: string;
  patientId: number;
  consultationType?: "opd" | "ipd";
  admissionId?: number;
}

interface ConsultationTab {
  id: number;
  patient: Patient;
}

interface ConsultationState {
  tabs: ConsultationTab[];
  activeTabIndex: number;
  consultData: Record<number, any>;
  activeModule: "opd" | "ipd";

  addTab: (patient: Patient) => void;
  closeTab: (index: number) => void;
  setActiveTabIndex: (index: number) => void;
  updateConsultData: (tabId: number, field: string, value: any) => void;
  showCds: boolean;
  setShowCds: (show: boolean) => void;
  setActiveModule: (module: "opd" | "ipd") => void;
}

const useConsultationStoreBase = create<ConsultationState>()(
  persist(
    (set, get) => ({
      tabs: [],
      activeTabIndex: 0,
      consultData: {},
      activeModule: "opd",
      showCds: false,
      addTab: (patient) =>
        set((state) => ({
          tabs: [...state.tabs, { id: Date.now(), patient }],
          activeTabIndex: state.tabs.length,
          activeModule: patient.consultationType || "opd",
        })),

      closeTab: (index) =>
        set((state) => {
          const newTabs = state.tabs.filter((_, i) => i !== index);
          const newActiveIndex =
            state.activeTabIndex >= newTabs.length
              ? Math.max(0, newTabs.length - 1)
              : state.activeTabIndex;
          return { tabs: newTabs, activeTabIndex: newActiveIndex };
        }),

      setActiveTabIndex: (index) => set({ activeTabIndex: index }),

      updateConsultData: (tabId, field, value) =>
        set((state) => ({
          consultData: {
            ...state.consultData,
            [tabId]: {
              ...(state.consultData[tabId] || {}),
              [field]: value,
            },
          },
        })),
      setShowCds: (show) => set({ showCds: show }),
      setActiveModule: (module) => set({ activeModule: module }),
    }),
    {
      name: "consultation-store",
      storage: createJSONStorage(() => localStorage),
    }
  )
);

export const useConsultationStore = createSelectors(useConsultationStoreBase);
