import { BASE_PATH } from "@/utils/constants";
import { d, e } from "@/utils/crypto";
import { getToken } from "@/utils/token";
import ky, { HTTPError } from "ky";
import { getFingerprint } from "@/services/fingerprint";
import nProgress from "nprogress";
import { toast } from "react-toastify";

/* -------------------------------------------------------------------------- */
/*                            BACKEND CONFIGURATION                            */
/* -------------------------------------------------------------------------- */

export type BackendType = "python" | "java" | "node";

const BACKEND_API_MAP: Record<BackendType, string> = {
  python: process.env.NEXT_PUBLIC_PYTHON_API_URL!,
  java: process.env.NEXT_PUBLIC_JAVA_API_URL!,
  node: process.env.NEXT_PUBLIC_NODE_API_URL!,
};

/* -------------------------------------------------------------------------- */
/*                                   TYPES                                    */
/* -------------------------------------------------------------------------- */

interface FetcherProps {
  path: string;
  backendType?: BackendType;
  encryptionAvailable?: boolean;
  shouldShowLoader?: boolean;
  responseType?: "json" | "blob";
}

interface JsonResult {
  message: string;
}

/* -------------------------------------------------------------------------- */
/*                              BASE FETCHER                                  */
/* -------------------------------------------------------------------------- */

const baseFetcher = async (
  method: "GET" | "POST" | "PUT" | "DELETE",
  {
    path,
    backendType = "java",
    encryptionAvailable = true,
    shouldShowLoader = true,
    responseType = "json",
  }: FetcherProps,
  kyOptions?: Parameters<typeof ky>[1]
) => {
  const BASE_API_URL = BACKEND_API_MAP[backendType];

  /* ------------------------------ ENCRYPTION ------------------------------ */

  if (encryptionAvailable && kyOptions?.json) {
    kyOptions.json = {
      data: await e(kyOptions.json as object),
    };
  }

  const request = ky(`${BASE_API_URL}${path}`, {
    method,
    headers: {
      ...kyOptions?.headers,
      Authorization: `Bearer ${getToken()}`,
      fp: getFingerprint(),
    },
    timeout: 30000,
    ...kyOptions,
  });

  /* ------------------------------- BLOB FLOW ------------------------------ */

  if (responseType === "blob") {
    try {
      if (shouldShowLoader) nProgress.start();
      return await request.blob();
    } catch (err) {
      handleError(err, kyOptions);
      toast.error("Failed to download file");
      return null;
    } finally {
      if (shouldShowLoader) nProgress.done();
    }
  }

  /* ------------------------------- JSON FLOW ------------------------------ */

  let json: JsonResult | any;

  try {
    if (shouldShowLoader) nProgress.start();
    json = await request.json<JsonResult>();
  } catch (err) {
    return await handleError(err, kyOptions);
  } finally {
    if (shouldShowLoader) nProgress.done();
  }

  /* ------------------------------ DECRYPTION ------------------------------ */

  if (!encryptionAvailable) return json;

  const encJsonString = json?.message;
  const decJsonString = await d(encJsonString);
  return JSON.parse(decJsonString);
};

/* -------------------------------------------------------------------------- */
/*                             ERROR HANDLER                                  */
/* -------------------------------------------------------------------------- */

const handleError = async (err: unknown, kyOptions?: any) => {
  if (kyOptions?.signal?.aborted) return null;

  if (err instanceof HTTPError) {
    const { response } = err;

    if (response.status === 401) {
      localStorage.clear();
      sessionStorage.clear();
      window.open(`${BASE_PATH}/login`, "_self");
      return null;
    }

    if (response.status >= 400 && response.status <= 500) {
      return await response.json();
    }

    return {};
  }

  if (err instanceof TypeError && err.message === "Failed to fetch") {
    toast.error(
      "Could not connect to server. Please check your internet connection."
    );
    return {};
  }

  return {};
};

/* -------------------------------------------------------------------------- */
/*                              PUBLIC API                                    */
/* -------------------------------------------------------------------------- */

export const commonFetcher = {
  get: (props: FetcherProps, options?: Parameters<typeof ky>[1]) =>
    baseFetcher("GET", props, options),

  post: (props: FetcherProps, options?: Parameters<typeof ky>[1]) =>
    baseFetcher("POST", props, options),

  put: (props: FetcherProps, options?: Parameters<typeof ky>[1]) =>
    baseFetcher("PUT", props, options),

  delete: (props: FetcherProps, options?: Parameters<typeof ky>[1]) =>
    baseFetcher("DELETE", props, options),
};
