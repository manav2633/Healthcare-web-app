import { fetcher } from "./fetcher";

// API request/response types
export interface NIHSSRequest {
    levelOfConsciousness: number;
    locQuestions: number;
    locCommands: number;
    bestGaze: number;
    visualFields: number;
    facialPalsy: number;
    leftArmMotor: number;
    rightArmMotor: number;
    leftLegMotor: number;
    rightLegMotor: number;
    limbAtaxia: number;
    sensory: number;
    language: number;
    dysarthria: number;
    extinctionInattention: number;
}

export interface GCSRequest {
    eyeOpening: number;
    verbalResponse: number;
    motorResponse: number;
}

export interface APGARRequest {
    timePoint: string;
    appearance: number;
    pulse: number;
    grimace: number;
    activity: number;
    respiration: number;
}

export interface CalculatorResponse {
    score: number | string;
    interpretation: string;
    category?: string;
    riskLevel?: string;
}

// Calculator API functions
export const calculateNIHSS = async (data: NIHSSRequest): Promise<CalculatorResponse> => {
    const response = await fetcher(
        {
            path: "/api/calculators/nihss",
            shouldEncrypt: false,
            shouldDecrypt: false,
            shouldShowLoader: true,
        },
        {
            method: "POST",
            json: data,
        }
    );
    return response;
};

export const calculateGCS = async (data: GCSRequest): Promise<CalculatorResponse> => {
    const response = await fetcher(
        {
            path: "/api/calculators/gcs",
            shouldEncrypt: false,
            shouldDecrypt: false,
            shouldShowLoader: true,
        },
        {
            method: "POST",
            json: data,
        }
    );
    return response;
};

export const calculateAPGAR = async (data: APGARRequest): Promise<CalculatorResponse> => {
    const response = await fetcher(
        {
            path: "/api/calculators/apgar",
            shouldEncrypt: false,
            shouldDecrypt: false,
            shouldShowLoader: true,
        },
        {
            method: "POST",
            json: data,
        }
    );
    return response;
};


// Add more calculator functions as needed
export const calculateCHA2DS2VASc = async (data: any): Promise<CalculatorResponse> => {
    const response = await fetcher(
        {
            path: "/api/calculators/cha2ds2-vasc",
            shouldEncrypt: false,
            shouldDecrypt: false,
            shouldShowLoader: true,
        },
        {
            method: "POST",
            json: data,
        }
    );
    return response;
};

export const calculateHASBLED = async (data: any): Promise<CalculatorResponse> => {
    const response = await fetcher(
        {
            path: "/api/calculators/has-bled",
            shouldEncrypt: false,
            shouldDecrypt: false,
            shouldShowLoader: true,
        },
        {
            method: "POST",
            json: data,
        }
    );
    return response;
};

export const calculateWellsDVT = async (data: any): Promise<CalculatorResponse> => {
    const response = await fetcher(
        {
            path: "/api/calculators/wells-dvt",
            shouldEncrypt: false,
            shouldDecrypt: false,
            shouldShowLoader: true,
        },
        {
            method: "POST",
            json: data,
        }
    );
    return response;
};

export const calculateQSOFA = async (data: any): Promise<CalculatorResponse> => {
    const response = await fetcher(
        {
            path: "/api/calculators/qsofa",
            shouldEncrypt: false,
            shouldDecrypt: false,
            shouldShowLoader: true,
        },
        {
            method: "POST",
            json: data,
        }
    );
    return response;
};

export const calculateCURB65 = async (data: any): Promise<CalculatorResponse> => {
    const response = await fetcher(
        {
            path: "/api/calculators/curb65",
            shouldEncrypt: false,
            shouldDecrypt: false,
            shouldShowLoader: true,
        },
        {
            method: "POST",
            json: data,
        }
    );
    return response;
};

export const calculateFramingham = async (data: any): Promise<CalculatorResponse> => {
    const response = await fetcher(
        {
            path: "/api/calculators/framingham",
            shouldEncrypt: false,
            shouldDecrypt: false,
            shouldShowLoader: true,
        },
        {
            method: "POST",
            json: data,
        }
    );
    return response;
};

export const calculatePERC = async (data: any): Promise<CalculatorResponse> => {
    const response = await fetcher(
        {
            path: "/api/calculators/perc",
            shouldEncrypt: false,
            shouldDecrypt: false,
            shouldShowLoader: true,
        },
        {
            method: "POST",
            json: data,
        }
    );
    return response;
};

export interface SOFARequest {
    pao2fio2Ratio: number;
    plateletCount: number;
    bilirubin: number;
    map: number;
    onVasopressor: boolean;
    creatinine: number;
    gcs: number;
}

export const calculateSOFA = async (data: SOFARequest): Promise<CalculatorResponse> => {
    const response = await fetcher(
        {
            path: "/api/calculators/sofa",
            shouldEncrypt: false,
            shouldDecrypt: false,
            shouldShowLoader: true,
        },
        {
            method: "POST",
            json: data,
        }
    );
    return response;
};
