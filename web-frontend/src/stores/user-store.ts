import { create } from "zustand";
import { createSelectors } from "./create-selectors";

export enum ROLE {
  SUPER_ADMIN = "SUPER_ADMIN",
  LAB_ADMIN = "LAB_ADMIN",
  TENANT_ADMIN = "TENANT_ADMIN",
  BRANCH_ADMIN = "BRANCH_ADMIN",
  DOCTOR = "DOCTOR",
  PEDIATRIC_DOCTOR = "PEDIATRIC_DOCTOR",
  ASSISTANT_DOCTOR = "ASSISTANT_DOCTOR",
  NURSE = "NURSE",
  RECEPTIONIST = "RECEPTIONIST",
  PATIENT = "PATIENT",
}
export const PATIENT_TYPES = {
  OPD: "OPD",
  IPD: "IPD",
};
type UserState = {
  user: any;
  setUser: (user: any) => void;

  uuid: string;
  setUuid: (uuid: string) => void;
};

const useUserStoreBase = create<UserState>()((set) => ({
  user: {},
  setUser: (user: any) => set({ user }),

  uuid: "",
  setUuid: (uuid) => set({ uuid }),
}));

export const useUserStore = createSelectors(useUserStoreBase);
