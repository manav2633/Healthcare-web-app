import { KeyboardEvent } from "react";
import { BACKEND_API_URL } from "./constants";
import { e } from "./crypto";

export const clsx = (...classes: (string | false | null | undefined)[]) => {
  return classes.filter((cls): cls is string => !!cls).join(" ");
};

export const isNotBlank = (val: any): val is string =>
  !!val && typeof val === "string" && val.trim().length > 0;

export const isBlank = (val: any) => !isNotBlank(val);

export const truncateText = (text: string, length: number) =>
  !!text && typeof text === "string" && text.length > length
    ? text.slice(0, length) + "..."
    : text;

export const preventDecimals = (evt: KeyboardEvent<HTMLInputElement>) => {
  const key = evt.key;
  if (key == "." || key == "e" || key == "-") {
    evt.preventDefault();
  }
};

const dateTimeFormatter = new Intl.DateTimeFormat("en-CA", {
  dateStyle: "long",
  timeStyle: "short",
  hour12: false,
});
export const readableDateTimeFrom = (timestamp: Date | number | string) =>
  timestamp ? dateTimeFormatter.format(new Date(timestamp)) : "";

export const readableDateFrom = (timestamp: Date | number | string) =>
  timestamp
    ? new Date(timestamp).toLocaleDateString("en-IN", {
        timeZone: "Asia/Kolkata",
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "";

const validFileExtensions: any = {
  image: ["jpg", "png", "jpeg"],
  pdf: ["pdf"],
  "image/pdf": ["jpg", "png", "jpeg", "pdf"],
};

const dateTimeSecFormatter = new Intl.DateTimeFormat("en-CA", {
  dateStyle: "long",
  timeStyle: "medium",
  hour12: false,
});

export const readableDateTimeSecFrom = (timestamp: Date | number | string) =>
  timestamp ? dateTimeSecFormatter.format(new Date(timestamp)) : "";

export const isValidFileType = (fileName: any, fileType: any) => {
  let result;

  if (fileName && fileType === "image") {
    result =
      fileName.split(".").length < 3 &&
      validFileExtensions[fileType].indexOf(fileName.split(".").pop()) > -1;
  } else if (fileName && fileType === "pdf") {
    result =
      fileName.split(".").length < 3 &&
      validFileExtensions[fileType].indexOf(fileName.split(".").pop()) > -1;
  } else if (fileName && fileType === "image/pdf") {
    result =
      fileName.split(".").length < 3 &&
      validFileExtensions[fileType].indexOf(fileName.split(".").pop()) > -1;
  }
  return result;
};

export const TEXT_INPUT_REGEX =
  /^(?!.*String\.fromCharCode.*|.*eval\(.*\).*|.*prompt\(.*\).*)(\w[–-\w.,'’"()?!&\s:%/]{0,250})$/i;

export const WORD_REGEX = /^[a-zA-Z]+(?: [a-zA-Z]+)*$/;
export const VILLAGE_REGEX = /^[a-zA-Z]+(?: [a-zA-Z0-9()]+)*$/;
export const SPACE_REGEX =
  /^(?!.*  )[A-Za-z0-9!@#$%^&*()_+={}\[\]:;"',.?/~`|\- ]+$/;
export const NO_SPACE = /^[^\s]+$/;

export const NAME_REGEX = /^[a-zA-Z.,]+(?: [a-zA-Z.,]+){0,249}$/;

export const SEARCH_INPUT_REGEX = /^[\w\s.,-]{0,}$/;

export const TEXTAREA_REGEX_LIMITLESS =
  /^(?!.*String\.fromCharCode.*|.*eval\(.*\).*|.*prompt\(.*\).*)(\w[–-\w.,'’"()?!&\s:%/]*?)$/i;

export const TEXTAREA_REGEX =
  /^(?!.*String\.fromCharCode.*|.*eval\(.*\).*|.*prompt\(.*\).*)(\w[–-\w.,'’"()?!&\s:%/]{0,1000})$/i;

export const TEXTAREAA_REGEX =
  /^(?!.*String\.fromCharCode.*|.*eval\(.*\).*|.*prompt\(.*\).*)(\w[–-\w.,'’"()?!&\s:@/]{0,1000})$/i;
export const MOBILE_REGEX = /^(\+91|0)?[6789]\d{9}$/;
export const MOBILE_REGEX_10_DIGIT = /^[6789]\d{9}$/;
export const MAX_NAME_SIZE = 250;

export const MAX_DOC_SIZE = 102400 * 20; //1mb // new 3MB
export const MAX_IMAGE_SIZE = 500; //500 kb

export const encodeFilePath = async (filePath: string | null | undefined) => {
  if (
    !filePath ||
    typeof filePath !== "string" ||
    filePath.trim().length === 0
  ) {
    return "";
  }
  const path = await e(filePath);
  return `${BACKEND_API_URL}/files/get-file-by-path?path=${encodeURIComponent(
    path
  )}`;
};
