export const toBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (evt) => {
      resolve(evt.target?.result as string);
    };
    reader.readAsDataURL(file);
  });
};

export const toFileList = (filename: string, base64?: string | null) => {
  if (!base64) {
    return null;
  }
  var arr = base64.split(","),
    mime = arr?.[0]?.match(/:(.*?);/)?.[1],
    bstr = atob(arr[arr.length - 1]),
    n = bstr.length,
    u8arr = new Uint8Array(n);
  while (n--) {
    u8arr[n] = bstr.charCodeAt(n);
  }
  return [new File([u8arr], filename, { type: mime })];
};

export const processFile = async (obj?: File | string | null) => {
  if (obj instanceof File) {
    return await toBase64(obj);
  } else if (typeof obj === "string" && obj.trim().length > 0) {
    return obj;
  }
  return null;
};
