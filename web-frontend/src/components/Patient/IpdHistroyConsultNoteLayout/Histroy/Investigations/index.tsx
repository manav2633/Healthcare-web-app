import React, { useState, useEffect } from "react";
import HorizontalScrollTable from "@/components/HorizontalScrollTable";
import {
  Box,
  Tabs,
  TabList,
  Tab,
  TabPanels,
  TabPanel,
  Card,
  CardHeader,
  CardBody,
  Spinner,
  Grid,
  GridItem,
  HStack,
  VStack,
  Text,
  IconButton,
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalCloseButton,
  Button,
  Center,
  Image,
  Heading,
} from "@chakra-ui/react";
import { format, parseISO } from "date-fns";
import { useConsultationStore } from "@/stores/consultation-store";
import { FileText, Download, Eye, FileImage } from "lucide-react";

interface FileDocument {
  id: string;
  file_url: string;
  file_type: string; // e.g., "application/pdf", "image/jpeg"
  file_name: string;
  upload_date: string; // ISO date string
  thumbnail_url?: string; // optional thumbnail for images
}

interface InvestigationsTableProps {
  refreshTrigger?: number;
}

export const InvestigationsTable: React.FC<InvestigationsTableProps> = ({
  refreshTrigger,
}) => {
  const [isLoadingTable, setIsLoadingTable] = useState(false);
  const [isLoadingDocs, setIsLoadingDocs] = useState(false);
  const [structuredDocs, setStructuredDocs] = useState<any[]>([]); // for Table tab
  const [fileDocs, setFileDocs] = useState<FileDocument[]>([]); // for Documents tab
  const [selectedFile, setSelectedFile] = useState<FileDocument | null>(null);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"table" | "documents">("table");

  const activeTabIndex = useConsultationStore.use.activeTabIndex();
  const tabs = useConsultationStore.use.tabs();
  const activePatient = tabs[activeTabIndex]?.patient;

  // === Fetch Structured Data for Table Tab (always on mount or patient change) ===
  useEffect(() => {
    if (!activePatient?.patientId) {
      setStructuredDocs([]);
      return;
    }

    const fetchStructuredData = async () => {
      setIsLoadingTable(true);
      try {
        // TODO: Replace with your actual structured investigation reports API
        // const res = await fetcher({ path: "/user/investigation-structured-reports" }, { ... });

        // Mock data - same as before
        setStructuredDocs([
          {
            "age": "52 Years",
            "patient_name": "Ms. Hemlataben Dayma",
            "patient_user_id": null,
            "report_date": "17-July-2024",
            "report_id": null,
            "sex": "Female",
            "test_data": [
              {
                "interpretation": "NORMAL",
                "range": "0.52 - 1.04",
                "range_max": 1.04,
                "range_min": 0.52,
                "range_type": "numeric",
                "testname": "CREATININE",
                "value": "0.69 mg/dL",
                "value_clean": 0.69,
                "value_operator": "=",
                "value_qual": null
              },
              {
                "interpretation": "NORMAL",
                "range": "15.0 - 48.5",
                "range_max": 48.5,
                "range_min": 15.0,
                "range_type": "numeric",
                "testname": "UREA",
                "value": "30.4 mg/dL",
                "value_clean": 30.4,
                "value_operator": "=",
                "value_qual": null
              },
              {
                "interpretation": "HIGH",
                "range": "2.5 - 6.2",
                "range_max": 6.2,
                "range_min": 2.5,
                "range_type": "numeric",
                "testname": "URIC ACID",
                "value": "8.0 mg/dL",
                "value_clean": 8.0,
                "value_operator": "=",
                "value_qual": null
              },
              {
                "interpretation": "NORMAL",
                "range": "137 - 145",
                "range_max": 145.0,
                "range_min": 137.0,
                "range_type": "numeric",
                "testname": "SODIUM (Na+)",
                "value": "140 mmol/L",
                "value_clean": 140.0,
                "value_operator": "=",
                "value_qual": null
              },
              {
                "interpretation": "NORMAL",
                "range": "3.5 - 5.1",
                "range_max": 5.1,
                "range_min": 3.5,
                "range_type": "numeric",
                "testname": "POTASSIUM (K+)",
                "value": "4.08 mmol/L",
                "value_clean": 4.08,
                "value_operator": "=",
                "value_qual": null
              },
              {
                "interpretation": "NORMAL",
                "range": "98 - 107",
                "range_max": 107.0,
                "range_min": 98.0,
                "range_type": "numeric",
                "testname": "CHLORIDE",
                "value": "100 mmol/L",
                "value_clean": 100.0,
                "value_operator": "=",
                "value_qual": null
              },
              {
                "interpretation": "NORMAL",
                "range": "2.5 - 4.5",
                "range_max": 4.5,
                "range_min": 2.5,
                "range_type": "numeric",
                "testname": "PHOSPHOROUS",
                "value": "4.2 mg/dL",
                "value_clean": 4.2,
                "value_operator": "=",
                "value_qual": null
              },
              {
                "interpretation": "NORMAL",
                "range": "8.4 - 10.2",
                "range_max": 10.2,
                "range_min": 8.4,
                "range_type": "numeric",
                "testname": "CALCIUM",
                "value": "8.7 mg/dL",
                "value_clean": 8.7,
                "value_operator": "=",
                "value_qual": null
              },
              {
                "interpretation": "HIGH",
                "range": "30 - 135",
                "range_max": 135,
                "range_min": 30,
                "range_type": "numeric",
                "testname": "CREATINE PHOSPHOKINASE TOTAL(CPK-TOTAL)",
                "value": "140 U/L",
                "value_clean": 140,
                "value_operator": "=",
                "value_qual": null
              },
              {
                "interpretation": "LOW",
                "range": "Deficiency :\u003c10 Insufficiency : 10 - 30 Sufficiency : 30 - 100 Toxicity : \u003e100",
                "range_max": 100,
                "range_min": 30,
                "range_type": "numeric",
                "testname": "25 HYDROXY VITAMIN D3",
                "value": "24.1 ng/mL",
                "value_clean": 24.1,
                "value_operator": "=",
                "value_qual": null
              },
              {
                "interpretation": "NORMAL",
                "range": "\u003c 1.0 : Nonreactive \u003e= 1.0 : Reactive",
                "range_max": null,
                "range_min": null,
                "range_type": "qualitative",
                "testname": "HBsAg",
                "value": "0.29 S/Co",
                "value_clean": 0.29,
                "value_operator": "=",
                "value_qual": null
              }
            ]
          },
          {
            "age": "52 Years",
            "patient_name": "Ms. Hemlataben Dayma",
            "patient_user_id": null,
            "report_date": "24-Dec-2025",
            "report_id": null,
            "sex": "Female",
            "test_data": [
              {
                "interpretation": "NORMAL",
                "range": "0.52 - 1.04",
                "range_max": 1.04,
                "range_min": 0.52,
                "range_type": "numeric",
                "testname": "CREATININE",
                "value": "0.69 mg/dL",
                "value_clean": 0.69,
                "value_operator": "=",
                "value_qual": null
              },
              {
                "interpretation": "NORMAL",
                "range": "15.0 - 48.5",
                "range_max": 48.5,
                "range_min": 15.0,
                "range_type": "numeric",
                "testname": "UREA",
                "value": "30.4 mg/dL",
                "value_clean": 30.4,
                "value_operator": "=",
                "value_qual": null
              },
              {
                "interpretation": "HIGH",
                "range": "2.5 - 6.2",
                "range_max": 6.2,
                "range_min": 2.5,
                "range_type": "numeric",
                "testname": "URIC ACID",
                "value": "8.0 mg/dL",
                "value_clean": 8.0,
                "value_operator": "=",
                "value_qual": null
              },
              {
                "interpretation": "NORMAL",
                "range": "98 - 107",
                "range_max": 107.0,
                "range_min": 98.0,
                "range_type": "numeric",
                "testname": "CHLORIDE",
                "value": "100 mmol/L",
                "value_clean": 100.0,
                "value_operator": "=",
                "value_qual": null
              },
              {
                "interpretation": "NORMAL",
                "range": "2.5 - 4.5",
                "range_max": 4.5,
                "range_min": 2.5,
                "range_type": "numeric",
                "testname": "PHOSPHOROUS",
                "value": "",
                "value_clean": 4.2,
                "value_operator": "=",
                "value_qual": null
              },
              {
                "interpretation": "NORMAL",
                "range": "8.4 - 10.2",
                "range_max": 10.2,
                "range_min": 8.4,
                "range_type": "numeric",
                "testname": "CALCIUM",
                "value": "8.7 mg/dL",
                "value_clean": 8.7,
                "value_operator": "=",
                "value_qual": null
              },
              {
                "interpretation": "HIGH",
                "range": "30 - 135",
                "range_max": 135,
                "range_min": 30,
                "range_type": "numeric",
                "testname": "CREATINE PHOSPHOKINASE TOTAL(CPK-TOTAL)",
                "value": "140 U/L",
                "value_clean": 140,
                "value_operator": "=",
                "value_qual": null
              },
              {
                "interpretation": "LOW",
                "range": "Deficiency :\u003c10 Insufficiency : 10 - 30 Sufficiency : 30 - 100 Toxicity : \u003e100",
                "range_max": 100,
                "range_min": 30,
                "range_type": "numeric",
                "testname": "25 HYDROXY VITAMIN D3",
                "value": "24.1 ng/mL",
                "value_clean": 24.1,
                "value_operator": "=",
                "value_qual": null
              },
            ]
          },
          {
            "age": "52 Years",
            "patient_name": "Ms. Hemlataben Dayma",
            "patient_user_id": null,
            "report_date": "07-Dec-2023",
            "report_id": null,
            "sex": "Female",
            "test_data": [
              {
                "interpretation": "NORMAL",
                "range": "0.52 - 1.04",
                "range_max": 1.04,
                "range_min": 0.52,
                "range_type": "numeric",
                "testname": "CREATININE",
                "value": "0.69 mg/dL",
                "value_clean": 0.69,
                "value_operator": "=",
                "value_qual": null
              },
              {
                "interpretation": "NORMAL",
                "range": "15.0 - 48.5",
                "range_max": 48.5,
                "range_min": 15.0,
                "range_type": "numeric",
                "testname": "UREA",
                "value": "30.4 mg/dL",
                "value_clean": 30.4,
                "value_operator": "=",
                "value_qual": null
              },
              {
                "interpretation": "HIGH",
                "range": "2.5 - 6.2",
                "range_max": 6.2,
                "range_min": 2.5,
                "range_type": "numeric",
                "testname": "URIC ACID",
                "value": "8.0 mg/dL",
                "value_clean": 8.0,
                "value_operator": "=",
                "value_qual": null
              },
              {
                "interpretation": "NORMAL",
                "range": "137 - 145",
                "range_max": 145.0,
                "range_min": 137.0,
                "range_type": "numeric",
                "testname": "SODIUM (Na+)",
                "value": "140 mmol/L",
                "value_clean": 140.0,
                "value_operator": "=",
                "value_qual": null
              },
              {
                "interpretation": "NORMAL",
                "range": "3.5 - 5.1",
                "range_max": 5.1,
                "range_min": 3.5,
                "range_type": "numeric",
                "testname": "POTASSIUM (K+)",
                "value": "4.08 mmol/L",
                "value_clean": 4.08,
                "value_operator": "=",
                "value_qual": null
              },
              {
                "interpretation": "NORMAL",
                "range": "98 - 107",
                "range_max": 107.0,
                "range_min": 98.0,
                "range_type": "numeric",
                "testname": "CHLORIDE",
                "value": "100 mmol/L",
                "value_clean": 100.0,
                "value_operator": "=",
                "value_qual": null
              },
              {
                "interpretation": "NORMAL",
                "range": "2.5 - 4.5",
                "range_max": 4.5,
                "range_min": 2.5,
                "range_type": "numeric",
                "testname": "PHOSPHOROUS",
                "value": "",
                "value_clean": 4.2,
                "value_operator": "=",
                "value_qual": null
              },
              {
                "interpretation": "NORMAL",
                "range": "8.4 - 10.2",
                "range_max": 10.2,
                "range_min": 8.4,
                "range_type": "numeric",
                "testname": "CALCIUM",
                "value": "8.7 mg/dL",
                "value_clean": 8.7,
                "value_operator": "=",
                "value_qual": null
              },
              {
                "interpretation": "HIGH",
                "range": "30 - 135",
                "range_max": 135,
                "range_min": 30,
                "range_type": "numeric",
                "testname": "CREATINE PHOSPHOKINASE TOTAL(CPK-TOTAL)",
                "value": "140 U/L",
                "value_clean": 140,
                "value_operator": "=",
                "value_qual": null
              },
              {
                "interpretation": "LOW",
                "range": "Deficiency :\u003c10 Insufficiency : 10 - 30 Sufficiency : 30 - 100 Toxicity : \u003e100",
                "range_max": 100,
                "range_min": 30,
                "range_type": "numeric",
                "testname": "25 HYDROXY VITAMIN D3",
                "value": "24.1 ng/mL",
                "value_clean": 24.1,
                "value_operator": "=",
                "value_qual": null
              },
              {
                "interpretation": "NORMAL",
                "range": "\u003c 1.0 : Nonreactive \u003e= 1.0 : Reactive",
                "range_max": null,
                "range_min": null,
                "range_type": "qualitative",
                "testname": "HBsAg",
                "value": "0.29 S/Co",
                "value_clean": 0.29,
                "value_operator": "=",
                "value_qual": null
              }
            ]
          },

          {
            "age": "52 Years",
            "patient_name": "Ms. Hemlataben Dayma",
            "patient_user_id": null,
            "report_date": "8-Sep-2024",
            "report_id": null,
            "sex": "Female",
            "test_data": [
              {
                "interpretation": "NORMAL",
                "range": "0.52 - 1.04",
                "range_max": 1.04,
                "range_min": 0.52,
                "range_type": "numeric",
                "testname": "CREATININE",
                "value": "0.69 mg/dL",
                "value_clean": 0.69,
                "value_operator": "=",
                "value_qual": null
              },
              {
                "interpretation": "NORMAL",
                "range": "15.0 - 48.5",
                "range_max": 48.5,
                "range_min": 15.0,
                "range_type": "numeric",
                "testname": "UREA",
                "value": "30.4 mg/dL",
                "value_clean": 30.4,
                "value_operator": "=",
                "value_qual": null
              },
              {
                "interpretation": "HIGH",
                "range": "2.5 - 6.2",
                "range_max": 6.2,
                "range_min": 2.5,
                "range_type": "numeric",
                "testname": "URIC ACID",
                "value": "8.0 mg/dL",
                "value_clean": 8.0,
                "value_operator": "=",
                "value_qual": null
              },
              {
                "interpretation": "NORMAL",
                "range": "137 - 145",
                "range_max": 145.0,
                "range_min": 137.0,
                "range_type": "numeric",
                "testname": "SODIUM (Na+)",
                "value": "140 mmol/L",
                "value_clean": 140.0,
                "value_operator": "=",
                "value_qual": null
              },
              {
                "interpretation": "NORMAL",
                "range": "3.5 - 5.1",
                "range_max": 5.1,
                "range_min": 3.5,
                "range_type": "numeric",
                "testname": "POTASSIUM (K+)",
                "value": "4.08 mmol/L",
                "value_clean": 4.08,
                "value_operator": "=",
                "value_qual": null
              },
              {
                "interpretation": "NORMAL",
                "range": "98 - 107",
                "range_max": 107.0,
                "range_min": 98.0,
                "range_type": "numeric",
                "testname": "CHLORIDE",
                "value": "100 mmol/L",
                "value_clean": 100.0,
                "value_operator": "=",
                "value_qual": null
              },
              {
                "interpretation": "NORMAL",
                "range": "2.5 - 4.5",
                "range_max": 4.5,
                "range_min": 2.5,
                "range_type": "numeric",
                "testname": "PHOSPHOROUS",
                "value": "4.2 mg/dL",
                "value_clean": 4.2,
                "value_operator": "=",
                "value_qual": null
              },
              {
                "interpretation": "NORMAL",
                "range": "8.4 - 10.2",
                "range_max": 10.2,
                "range_min": 8.4,
                "range_type": "numeric",
                "testname": "CALCIUM",
                "value": "8.7 mg/dL",
                "value_clean": 8.7,
                "value_operator": "=",
                "value_qual": null
              },
              {
                "interpretation": "HIGH",
                "range": "30 - 135",
                "range_max": 135,
                "range_min": 30,
                "range_type": "numeric",
                "testname": "CREATINE PHOSPHOKINASE TOTAL(CPK-TOTAL)",
                "value": "",
                "value_clean": 140,
                "value_operator": "=",
                "value_qual": null
              },
              {
                "interpretation": "LOW",
                "range": "Deficiency :\u003c10 Insufficiency : 10 - 30 Sufficiency : 30 - 100 Toxicity : \u003e100",
                "range_max": 100,
                "range_min": 30,
                "range_type": "numeric",
                "testname": "25 HYDROXY VITAMIN D3",
                "value": "24.1 ng/mL",
                "value_clean": 24.1,
                "value_operator": "=",
                "value_qual": null
              },
              {
                "interpretation": "NORMAL",
                "range": "\u003c 1.0 : Nonreactive \u003e= 1.0 : Reactive",
                "range_max": null,
                "range_min": null,
                "range_type": "qualitative",
                "testname": "",
                "value": "0.29 S/Co",
                "value_clean": 0.29,
                "value_operator": "=",
                "value_qual": null
              }
            ]
          },
          {
            "age": "52 Years",
            "patient_name": "Ms. Hemlataben Dayma",
            "patient_user_id": null,
            "report_date": "19-Jan-2025",
            "report_id": null,
            "sex": "Female",
            "test_data": [
              {
                "interpretation": "NORMAL",
                "range": "0.52 - 1.04",
                "range_max": 1.04,
                "range_min": 0.52,
                "range_type": "numeric",
                "testname": "CREATININE",
                "value": "0.69 mg/dL",
                "value_clean": 0.69,
                "value_operator": "=",
                "value_qual": null
              },
              {
                "interpretation": "NORMAL",
                "range": "15.0 - 48.5",
                "range_max": 48.5,
                "range_min": 15.0,
                "range_type": "numeric",
                "testname": "UREA",
                "value": "30.4 mg/dL",
                "value_clean": 30.4,
                "value_operator": "=",
                "value_qual": null
              },
              {
                "interpretation": "HIGH",
                "range": "2.5 - 6.2",
                "range_max": 6.2,
                "range_min": 2.5,
                "range_type": "numeric",
                "testname": "URIC ACID",
                "value": "8.0 mg/dL",
                "value_clean": 8.0,
                "value_operator": "=",
                "value_qual": null
              },
              {
                "interpretation": "NORMAL",
                "range": "137 - 145",
                "range_max": 145.0,
                "range_min": 137.0,
                "range_type": "numeric",
                "testname": "SODIUM (Na+)",
                "value": "",
                "value_clean": 140.0,
                "value_operator": "=",
                "value_qual": null
              },
              {
                "interpretation": "NORMAL",
                "range": "3.5 - 5.1",
                "range_max": 5.1,
                "range_min": 3.5,
                "range_type": "numeric",
                "testname": "POTASSIUM (K+)",
                "value": "4.08 mmol/L",
                "value_clean": 4.08,
                "value_operator": "=",
                "value_qual": null
              },
              {
                "interpretation": "NORMAL",
                "range": "98 - 107",
                "range_max": 107.0,
                "range_min": 98.0,
                "range_type": "numeric",
                "testname": "CHLORIDE",
                "value": "100 mmol/L",
                "value_clean": 100.0,
                "value_operator": "=",
                "value_qual": null
              },
              {
                "interpretation": "NORMAL",
                "range": "2.5 - 4.5",
                "range_max": 4.5,
                "range_min": 2.5,
                "range_type": "numeric",
                "testname": "PHOSPHOROUS",
                "value": "4.2 mg/dL",
                "value_clean": 4.2,
                "value_operator": "=",
                "value_qual": null
              },
              {
                "interpretation": "NORMAL",
                "range": "8.4 - 10.2",
                "range_max": 10.2,
                "range_min": 8.4,
                "range_type": "numeric",
                "testname": "CALCIUM",
                "value": "8.7 mg/dL",
                "value_clean": 8.7,
                "value_operator": "=",
                "value_qual": null
              },
              {
                "interpretation": "HIGH",
                "range": "30 - 135",
                "range_max": 135,
                "range_min": 30,
                "range_type": "numeric",
                "testname": "CREATINE PHOSPHOKINASE TOTAL(CPK-TOTAL)",
                "value": "140 U/L",
                "value_clean": 140,
                "value_operator": "=",
                "value_qual": null
              },
              {
                "interpretation": "LOW",
                "range": "Deficiency :\u003c10 Insufficiency : 10 - 30 Sufficiency : 30 - 100 Toxicity : \u003e100",
                "range_max": 100,
                "range_min": 30,
                "range_type": "numeric",
                "testname": "25 HYDROXY VITAMIN D3",
                "value": "24.1 ng/mL",
                "value_clean": 24.1,
                "value_operator": "=",
                "value_qual": null
              },
              {
                "interpretation": "NORMAL",
                "range": "\u003c 1.0 : Nonreactive \u003e= 1.0 : Reactive",
                "range_max": null,
                "range_min": null,
                "range_type": "qualitative",
                "testname": "HBsAg",
                "value": "0.29 S/Co",
                "value_clean": 0.29,
                "value_operator": "=",
                "value_qual": null
              }
            ]
          },
        ]);
      } catch (error) {
        console.error("Error fetching structured reports:", error);
        setStructuredDocs([]);
      } finally {
        setIsLoadingTable(false);
      }
    };

    fetchStructuredData();
  }, [activePatient?.patientId, refreshTrigger]);

  // === Fetch File Documents ONLY when Documents tab is clicked ===
  const fetchFileDocuments = async () => {
    if (!activePatient?.patientId) {
      setFileDocs([]);
      return;
    }

    setIsLoadingDocs(true);
    try {
      // TODO: This is your separate documents/files API
      // const res = await fetcher({ path: "/user/investigation-files" }, { json: { patientId: activePatient.patientId } });

      // Mock file data
      const mockFiles: FileDocument[] = [
        {
          id: "1",
          file_url: "https://www.orimi.com/pdf-test.pdf",
          file_type: "application/pdf",
          file_name: "Blood_Test_Report.pdf",
          upload_date: "2025-12-24T10:30:00Z",
        },
        {
          id: "2",
          file_url: "https://unidoc.in/assets/images/blogstitle-3.png",
          thumbnail_url: "https://unidoc.in/assets/images/blogstitle-3.png",
          file_type: "image/png",
          file_name: "blogstitle-3.png",
          upload_date: "2025-12-24T14:20:00Z",
        },
        {
          id: "3",
          file_url: "https://www.africau.edu/images/default/sample.pdf",
          file_type: "application/pdf",
          file_name: "Urine_Analysis.pdf",
          upload_date: "2025-10-16T09:15:00Z",
        },
        {
          id: "4",
          file_url: "https://upload.wikimedia.org/wikipedia/commons/9/9e/Normal_ECG.png",
          thumbnail_url: "https://upload.wikimedia.org/wikipedia/commons/thumb/9/9e/Normal_ECG.png/400px-Normal_ECG.png",
          file_type: "image/png",
          file_name: "ECG_Report.png",
          upload_date: "2025-10-16T11:45:00Z",
        },
      ];


      setFileDocs(mockFiles);
    } catch (error) {
      console.error("Error fetching file documents:", error);
      setFileDocs([]);
    } finally {
      setIsLoadingDocs(false);
    }
  };

  // Trigger file fetch only when switching to Documents tab
  const handleTabChange = (index: number) => {
    const newTab = index === 0 ? "table" : "documents";
    setActiveTab(newTab);
    if (newTab === "documents") {
      fetchFileDocuments();
    }
  };

  // === TABLE TAB LOGIC (same as before) ===
  const sortedDates = structuredDocs
    .map((doc) => doc.report_date)
    .sort((a, b) => new Date(b).getTime() - new Date(a).getTime());

  const allTestNames = Array.from(
    new Set(structuredDocs.flatMap((doc) => doc.test_data.map((t: any) => t.testname)))
  );

  const tableRowData = sortedDates.map((date) => {
    const row: any = { report_date: date };
    const report = structuredDocs.find((d) => d.report_date === date);
    const testMap = report
      ? report.test_data.reduce((acc: any, t: any) => {
        acc[t.testname] = { value: t.value, interpretation: t.interpretation };
        return acc;
      }, {})
      : {};

    allTestNames.forEach((testname) => {
      const data = testMap[testname];
      row[testname] = data
        ? { value: data.value, interpretation: data.interpretation }
        : { value: "-", interpretation: null };
    });
    return row;
  });
  const tableRows = [
    {
      label: "Date",
      render: (item: any) => (
        <VStack spacing={0} align="center">
          <Text fontWeight="semibold" marginBottom={'0px'} lineHeight={'1'} padding={'4px'} fontSize="sm" textAlign="center">
            {format(new Date(item.report_date), "dd/MM/yyyy")}
          </Text>
        </VStack>
      ),
    },
    ...allTestNames.map((testname) => ({
      label: testname,
      render: (item: any) => {
        const cell = item[testname];
        const color =
          cell.interpretation === "HIGH"
            ? "red.600"
            : cell.interpretation === "LOW"
              ? "orange.600"
              : "gray.700";

        return (
          <VStack spacing={0} align="center" >
            <Text fontSize="xs" marginBottom={'0px'} lineHeight={'1'} padding={'0px'} textAlign="center" color="gray.700">
              {cell.value}
            </Text>
            {/* {cell.interpretation && cell.interpretation !== "NORMAL" && (
              <Text fontSize="xs" marginBottom={'0px'} color={color} lineHeight={'1'}   textAlign="center" >
                {cell.interpretation}
              </Text>
            )} */}
          </VStack>
        );
      },
    })),
  ];

  const tableState = {
    data: tableRowData,
    isLoading: isLoadingTable,
    hasMore: false,
    totalRecords: tableRowData.length,
    loadMore: async () => { },
  } as any;

  // === Group files by date ===
  const groupedFiles = fileDocs
    .sort((a, b) => new Date(b.upload_date).getTime() - new Date(a.upload_date).getTime())
    .reduce((groups: any, file) => {
      const date = format(parseISO(file.upload_date), "dd MMM yyyy");
      if (!groups[date]) groups[date] = [];
      groups[date].push(file);
      return groups;
    }, {});

  const openPreview = (file: FileDocument) => {
    setSelectedFile(file);
    setIsPreviewOpen(true);
  };

  const downloadFile = (file: FileDocument) => {
    const link = document.createElement("a");
    link.href = file.file_url;
    link.download = file.file_name;
    link.click();
  };

  const getFileIcon = (type: string) =>
    type.startsWith("image/") ? <FileImage size={28} /> : <FileText size={28} />;

  return (
    <>
      <Tabs
        colorScheme="teal"
        h="100%"
        isLazy
        variant="enclosed"
        onChange={handleTabChange}
      >
        <TabList px={4} pt={2} bg="gray.50">
          <Tab fontSize="sm" fontWeight="medium">Documents</Tab>
          <Tab fontSize="sm" fontWeight="medium">Table</Tab>
        </TabList>

        <TabPanels h="calc(100% - 48px)" overflowY="auto">
          {/* TABLE TAB */}
          <TabPanel p={6} h="100%">
            {isLoadingDocs ? (
              <Center h="300px"><Spinner size="lg" /></Center>
            ) : Object.keys(groupedFiles).length === 0 ? (
              <Center h="300px">
                <VStack spacing={3}>
                  <FileText size={48} color="gray" />
                  <Text color="gray.500">No documents uploaded</Text>
                </VStack>
              </Center>
            ) : (
              <VStack align="stretch" spacing={8}>
                {Object.entries(groupedFiles).map(([date, files]: [string, any]) => (
                  <Box key={date}>
                    <Heading size="sm" mb={4} color="teal.600">
                      {date} ({(files as FileDocument[]).length} file{(files as FileDocument[]).length > 1 ? "s" : ""})
                    </Heading>
                    <Grid templateColumns="repeat(auto-fill, minmax(280px, 1fr))" gap={5}>
                      {(files as FileDocument[]).map((file: FileDocument) => (
                        <GridItem key={file.id}>
                          <Card
                            variant="outline"
                            _hover={{ shadow: "md", borderColor: "teal.400" }}
                            cursor="pointer"
                            onClick={() => openPreview(file)}
                          >
                            <CardHeader pb={3}>
                              <HStack justify="space-between">
                                <VStack align="start" spacing={1}>
                                  <Text fontSize="sm" fontWeight="semibold" noOfLines={2}>
                                    {file.file_name}
                                  </Text>
                                  <Text fontSize="xs" color="gray.500">
                                    {format(parseISO(file.upload_date), "hh:mm a")}
                                  </Text>
                                </VStack>
                                {getFileIcon(file.file_type)}
                              </HStack>
                            </CardHeader>
                            {file.thumbnail_url && file.file_type.startsWith("image/") && (
                              <Box px={4} pb={3}>
                                <Image
                                  src={file.thumbnail_url}
                                  alt={file.file_name}
                                  borderRadius="md"
                                  maxH="120px"
                                  objectFit="cover"
                                  w="full"
                                />
                              </Box>
                            )}
                            <CardBody pt={2}>
                              <HStack justify="flex-end">
                                <IconButton
                                  aria-label="View"
                                  icon={<Eye size={16} />}
                                  size="sm"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    openPreview(file);
                                  }}
                                />
                                <IconButton
                                  aria-label="Download"
                                  icon={<Download size={16} />}
                                  size="sm"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    downloadFile(file);
                                  }}
                                />
                              </HStack>
                            </CardBody>
                          </Card>
                        </GridItem>
                      ))}
                    </Grid>
                  </Box>
                ))}
              </VStack>
            )}
          </TabPanel>
          <TabPanel p={0} h="100%">
            {isLoadingTable ? (
              <Center h="300px"><Spinner size="lg" /></Center>
            ) : structuredDocs.length === 0 ? (
              <Center h="300px">
                <VStack spacing={3}>
                  <FileText size={48} color="gray" />
                  <Text color="gray.500">No reports found</Text>
                </VStack>
              </Center>
            ) : (

              <HorizontalScrollTable
                title="Result Review"
                rows={tableRows}
                state={tableState}
                canSearch={false}
                minColumnWidth="20px"
                maxColumnWidth="40px"
                minHeaderWidth="50px"
                maxHeaderWidth="50px"
              />
            )}
          </TabPanel>

          {/* DOCUMENTS TAB - Grouped by Date */}

        </TabPanels>
      </Tabs>

      {/* Preview Modal */}
      <Modal isOpen={isPreviewOpen} onClose={() => setIsPreviewOpen(false)} size="full" isCentered>
        <ModalOverlay />
        <ModalContent maxW="95vw" maxH="95vh" m={4}>
          <ModalHeader>
            <HStack justify="space-between">
              <Text fontSize="lg">{selectedFile?.file_name}</Text>
              <Button
                leftIcon={<Download size={16} />}
                onClick={() => selectedFile && downloadFile(selectedFile)}
              >
                Download
              </Button>
            </HStack>
          </ModalHeader>
          <ModalCloseButton />
          <ModalBody p={0}>
            {selectedFile?.file_type.startsWith("image/") ? (
              <Center h="full">
                <Image
                  src={selectedFile.file_url}
                  alt={selectedFile.file_name}
                  maxH="100%"
                  maxW="100%"
                  objectFit="contain"
                />
              </Center>
            ) : selectedFile?.file_type === "application/pdf" ? (
              <iframe
                src={selectedFile.file_url}
                width="100%"
                height="100%"
                title="PDF Preview"
                style={{ border: "none" }}
              />
            ) : (
              <Center h="full">
                <Text>Preview not supported</Text>
              </Center>
            )}
          </ModalBody>
        </ModalContent>
      </Modal>
    </>
  );
};


// import React, { useEffect } from "react";
// import HorizontalScrollTable from "@/components/HorizontalScrollTable";
// import useHorizontalScrollTable from "@/components/HorizontalScrollTable/useHorizontalScrollTable";
// import { Badge, Button, Text, VStack } from "@chakra-ui/react";
// import { format } from "date-fns";
// import { useConsultationStore } from "@/stores/consultation-store";
// import { ROLE, useUserStore } from "@/stores/user-store";

// interface InvestigationsTableProps {
//   onOpenAddForm?: () => void;
//   onOpenLabReportForm?: () => void;
//   refreshTrigger?: number;
// }

// export const InvestigationsTable: React.FC<InvestigationsTableProps> = ({
//   onOpenAddForm,
//   onOpenLabReportForm,
//   refreshTrigger
// }) => {
//   const user = useUserStore?.use?.user();
//   const activeTabIndex = useConsultationStore.use.activeTabIndex();
//   const tabs = useConsultationStore.use.tabs();
//   const activePatient = tabs[activeTabIndex]?.patient;

//   const tableState = useHorizontalScrollTable({
//     apiPath: "/user/investigations-report",
//   });

//   useEffect(() => {
//     if (activePatient?.patientId) {
//       tableState.setApiParams({ patientId: activePatient.patientId });
//     }
//   }, [activePatient?.patientId]);

//   useEffect(() => {
//     if (refreshTrigger !== undefined && refreshTrigger > 0) {
//       tableState.refetchCurrentPage();
//     }
//   }, [refreshTrigger]);

//   const rows = [
//     {
//       label: "Date",
//       render: (item: any) => (
//         <VStack spacing={0} align="flex-start" maxW="100%">
//           {item.createdByName && (
//             <Text fontSize="9px" fontWeight="bold" color="blue.600" whiteSpace="normal" lineHeight="1.1">
//               {item.createdByName} {item.role && `(${item.role})`}
//             </Text>
//           )}
//           <Text fontSize="9px" fontWeight="bold" whiteSpace="normal" wordBreak="break-word" lineHeight="1.2">
//             {item.orderedDate ? format(new Date(item.orderedDate), "MMM d, yyyy h:mm a") : "-"}
//           </Text>
//         </VStack>
//       ),
//     },
//     {
//       label: "Investigation",
//       render: (item: any) => (
//         item.investigationName ? (
//           <Badge colorScheme="blue" variant="subtle" fontSize="9px" whiteSpace="normal" px={1} py={0.5}>
//             {item.investigationName}
//           </Badge>
//         ) : (
//           <Text fontSize="9px" color="gray.400">-</Text>
//         )
//       ),
//     },
//     {
//       label: "Frequency",
//       render: (item: any) => (
//         item.frequency ? (
//           <Badge colorScheme="teal" variant="solid" fontSize="9px" whiteSpace="normal" px={1} py={0.5}>
//             {item.frequency}
//           </Badge>
//         ) : (
//           <Text fontSize="9px" color="gray.400">-</Text>
//         )
//       ),
//     },
//     {
//       label: "Duration",
//       render: (item: any) => (
//         item.duration && item.durationUnit ? (
//           <Text fontSize="9px" fontWeight="bold" whiteSpace="normal" wordBreak="break-word">
//             {item.duration} {item.durationUnit}
//           </Text>
//         ) : (
//           <Text fontSize="9px" color="gray.400">-</Text>
//         )
//       ),
//     },
//     {
//       label: "Period",
//       render: (item: any) => {
//         if (!item.startDate || !item.endDate) {
//           return <Text fontSize="9px" color="gray.400">-</Text>;
//         }
//         const start = format(new Date(item.startDate), "MMM d, yyyy");
//         const end = format(new Date(item.endDate), "MMM d, yyyy");
//         return (
//           <VStack spacing={0} align="flex-start" maxW="100%">
//             <Text fontSize="9px" color="gray.800" whiteSpace="normal" wordBreak="break-word" lineHeight="1.2" fontWeight="bold">
//               {start} - {end}
//             </Text>
//           </VStack>
//         );
//       },
//     },
//   ];

//   return (
//     <HorizontalScrollTable
//       title=""
//       rows={rows}
//       state={tableState}
//       canSearch
//       minColumnWidth="80px"
//       maxColumnWidth="110px"
//       minHeaderWidth="100px"
//       maxHeaderWidth="150px"
//     >
//       {user?.roles === ROLE.DOCTOR && (
//         <Button
//           colorScheme="teal"
//           size="sm"
//           onClick={onOpenAddForm}
//         >
//           Add Investigation
//         </Button>
//       )}
//       {user?.roles === ROLE.NURSE && (
//         <Button
//           colorScheme="blue"
//           size="sm"
//           onClick={onOpenLabReportForm}
//           ml={2}
//         >
//           Add Lab Report
//         </Button>
//       )}
//     </HorizontalScrollTable>
//   );
// };
