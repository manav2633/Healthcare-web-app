import { fetcher } from "./fetcher";



export interface AbhaProfile {
  abhaNumber: string;
  abhaAddress: string;
  name?: string;
  gender?: string;
  yearOfBirth?: string;
  mobile?: string;
  isNew?: boolean;
  message?: string;
}

export interface AbhaOtpResponse {
  success: boolean;
  txnId?: string;
  message?: string;
  error?: string;
}

export interface AbhaVerifyResponse {
  success: boolean;
  abhaNumber?: string;
  abhaAddress?: string;
  txnId?: string; // For multi-step flow (e.g., Aadhaar OTP verified, need Mobile OTP)
  name?: string;
  gender?: string;
  yearOfBirth?: string;
  mobile?: string;
  isNew?: boolean;
  message?: string;
  error?: string;
}

export const abhaService = {
  // ======================= CREATE NEW ABHA =======================

  /**
   * Step 1: Generate Aadhaar OTP
   * @param aadhaarNumber 12-digit Aadhaar number
   * @returns Transaction ID for OTP verification
   */
  generateAadhaarOtp: async (aadhaarNumber: string): Promise<AbhaOtpResponse> => {
    const response = await fetcher(
      { path: "/abha/aadhaar/generate-otp" },
      { json: { aadhaarNumber } }
    );
    return response as AbhaOtpResponse;
  },

  /**
   * Step 2: Verify Aadhaar OTP and Create/Get ABHA
   * @param txnId Transaction ID from OTP generation
   * @param otp OTP received on Aadhaar-linked mobile
   * @param mobile Mobile number to link with ABHA
   * @returns ABHA profile with number and address
   */
  verifyAadhaarOtp: async (
    txnId: string,
    otp: string,
    mobile: string
  ): Promise<AbhaVerifyResponse> => {
    const response = await fetcher(
      { path: "/abha/aadhaar/verify-otp" },
      { json: { txnId, otp, mobile } }
    );
    return response as AbhaVerifyResponse;
  },

  // ======================= MOBILE VERIFICATION (OPTIONAL) =======================

  /**
   * Generate Mobile OTP (if mobile needs separate verification)
   */
  generateMobileOtp: async (txnId: string, mobile: string): Promise<AbhaOtpResponse> => {
    const response = await fetcher(
      { path: "/abha/mobile/generate-otp" },
      { json: { txnId, mobile } }
    );
    return response as AbhaOtpResponse;
  },

  /**
   * Verify Mobile OTP
   */
  verifyMobileOtp: async (txnId: string, otp: string): Promise<AbhaVerifyResponse> => {
    const response = await fetcher(
      { path: "/abha/mobile/verify-otp" },
      { json: { txnId, otp } }
    );
    return response as AbhaVerifyResponse;
  },

  // ======================= LINK EXISTING ABHA =======================

  /**
   * Search existing ABHA and send OTP
   * @param abhaAddress ABHA address (e.g., name@abdm)
   * @returns Transaction ID for OTP verification
   */
  searchAbha: async (abhaAddress: string): Promise<AbhaOtpResponse> => {
    const response = await fetcher(
      { path: "/abha/link/search" },
      { json: { abhaAddress } }
    );
    return response as AbhaOtpResponse;
  },

  /**
   * Verify OTP and get ABHA profile for linking
   * @param txnId Transaction ID from search
   * @param otp OTP received on ABHA-linked mobile
   * @returns ABHA profile with number and address
   */
  verifyAbhaLink: async (txnId: string, otp: string): Promise<AbhaVerifyResponse> => {
    const response = await fetcher(
      { path: "/abha/link/verify" },
      { json: { txnId, otp } }
    );
    return response as AbhaVerifyResponse;
  },

  // ======================= SAVE TO PATIENT =======================

  /**
   * Save ABHA details to patient record
   * @param tenantPatientId Patient's tenant-specific ID
   * @param abhaNumber ABHA number (e.g., 12-3456-7890-1234)
   * @param abhaAddress ABHA address (e.g., name@abdm)
   */
  saveAbhaToPatient: async (
    tenantPatientId: number,
    abhaNumber: string,
    abhaAddress: string
  ): Promise<{ success: boolean; message?: string; error?: string }> => {
    const response = await fetcher(
      { path: "/abha/save" },
      { json: { tenantPatientId, abhaNumber, abhaAddress } }
    );
    return response as { success: boolean; message?: string; error?: string };
  },
};

