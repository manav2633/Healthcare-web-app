import { fetcher } from "@/services/fetcher";
import { useUserStore } from "@/stores/user-store";

export const getToken = () => {
  if (typeof window === "undefined") {
    return null;
  }
  const token = window.sessionStorage.getItem("-__-");
  return token && token.trim().length > 0 && token;
};

export const generateUuid = async () => {
  const res = await fetcher({ path: "/user/generate-uuid" });
  if (typeof res === "string") {
    useUserStore.getState().setUuid(res);
  }
};
