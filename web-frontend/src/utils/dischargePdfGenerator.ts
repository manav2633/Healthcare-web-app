import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

interface PatientInfo {
    name: string;
    age: number;
    gender: string;
    mobile: string;
    patientId: number;
    admissionDate: string;
    dischargeDate: string;
}

interface DischargeData {
    hospitalCourse: {
        dischargeService: string;
        primaryDiagnosis: string;
        indicationForAdmission: string;
        hospitalCourse: string;
        consults: string[];
        investigations: string;
        diagnosticStudies: string;
        procedures: string[];
        treatmentDuringAdmission: string;
    };
    dischargePlan: {
        physicalExam: any;
        disposition: string;
        conditionAtDischarge: string;
        showVitalsAtDischarge: boolean;
        vitals?: any;
        linesAndTubesRemoved: boolean;
        dischargeDate: string;
    };
    followUp: {
        followUpDate: string;
        followUpType: string;
        followUpDoctor: { id: number; name: string };
        homeMedications: any[];
        patientInstructions: string;
    };
}

interface HistoryData {
    notesHistory?: any[];
    vitalsHistory?: any[];
    medicationsHistory?: any[];
    investigationsHistory?: any[];
    consultationHistory?: any[];
    followupHistory?: any[];
}


const parseDate = (dateInput: any): Date => {
    if (!dateInput) return new Date();
    if (dateInput instanceof Date) return dateInput;
    if (Array.isArray(dateInput) && dateInput.length >= 3) {
        return new Date(dateInput[0], dateInput[1] - 1, dateInput[2]);
    }
    const parsed = new Date(dateInput);
    if (!isNaN(parsed.getTime())) return parsed;
    return new Date();
};


const formatDate = (dateInput: any): string => {
    const date = parseDate(dateInput);
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
};

export const generateDischargePDF = (
    patientInfo: PatientInfo,
    dischargeData: DischargeData,
    historyData: HistoryData,
    doctorName: string
) => {
    const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
    });

    let yPos = 0;
    const pageWidth = doc.internal.pageSize.width;
    const pageHeight = doc.internal.pageSize.height;
    const margin = 20;
    const contentWidth = pageWidth - 2 * margin;


    const checkPageBreak = (requiredSpace: number) => {
        if (yPos + requiredSpace > pageHeight - 25) {
            doc.addPage();
            yPos = 20;
            return true;
        }
        return false;
    };


    const addSectionHeading = (text: string) => {
        checkPageBreak(15);
        doc.setFontSize(11);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(0, 0, 0);
        doc.text(text, margin, yPos);
        yPos += 7;
    };


    const addBodyText = (text: string, leftMargin: number = margin) => {
        doc.setFontSize(10);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(40, 40, 40);
        const lines = doc.splitTextToSize(text, contentWidth - (leftMargin - margin));

        lines.forEach((line: string) => {
            checkPageBreak(7);
            doc.text(line, leftMargin, yPos);
            yPos += 5;
        });
    };


    yPos = 25;
    doc.setFontSize(18);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(0, 0, 0);
    doc.text('DISCHARGE SUMMARY', pageWidth / 2, yPos, { align: 'center' });
    yPos += 15;


    addSectionHeading('DISCHARGE SERVICE');
    addBodyText(dischargeData.hospitalCourse.dischargeService || 'Not Specified');
    yPos += 5;


    addSectionHeading('PRIMARY DIAGNOSIS');
    addBodyText(dischargeData.hospitalCourse.primaryDiagnosis || 'Not Specified');
    yPos += 5;


    addSectionHeading('INDICATION FOR ADMISSION');
    addBodyText(dischargeData.hospitalCourse.indicationForAdmission || 'Not Documented');
    yPos += 5;


    addSectionHeading('HOSPITAL COURSE');
    addBodyText(dischargeData.hospitalCourse.hospitalCourse || 'Not Documented');
    yPos += 5;


    addSectionHeading('CONSULTS');
    if (dischargeData.hospitalCourse.consults && dischargeData.hospitalCourse.consults.length > 0) {
        dischargeData.hospitalCourse.consults.forEach(consult => {
            checkPageBreak(7);
            doc.setFontSize(10);
            doc.setFont('helvetica', 'normal');
            doc.setTextColor(40, 40, 40);
            doc.text(`- ${consult}`, margin + 3, yPos);
            yPos += 5;
        });
    } else {
        addBodyText('None requested');
    }
    yPos += 5;


    addSectionHeading('INVESTIGATIONS');
    addBodyText(dischargeData.hospitalCourse.investigations || 'None documented');
    yPos += 5;


    addSectionHeading('DIAGNOSTIC STUDIES');
    addBodyText(dischargeData.hospitalCourse.diagnosticStudies || 'None documented');
    yPos += 5;


    addSectionHeading('PROCEDURES');
    if (dischargeData.hospitalCourse.procedures && dischargeData.hospitalCourse.procedures.length > 0) {
        dischargeData.hospitalCourse.procedures.forEach(procedure => {
            checkPageBreak(7);
            doc.setFontSize(10);
            doc.setFont('helvetica', 'normal');
            doc.setTextColor(40, 40, 40);
            doc.text(`- ${procedure}`, margin + 3, yPos);
            yPos += 5;
        });
    } else {
        addBodyText('None performed');
    }
    yPos += 5;


    addSectionHeading('TREATMENT DURING ADMISSION');
    addBodyText(dischargeData.hospitalCourse.treatmentDuringAdmission || 'Not documented');
    yPos += 5;


    addSectionHeading('DISCHARGE PLAN');
    yPos += 2;


    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(0, 0, 0);
    checkPageBreak(7);
    doc.text('Disposition:', margin + 3, yPos);
    yPos += 6;
    addBodyText(dischargeData.dischargePlan.disposition || 'Not specified', margin + 3);


    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(0, 0, 0);
    checkPageBreak(7);
    doc.text('Condition at Discharge:', margin + 3, yPos);
    yPos += 6;
    addBodyText(dischargeData.dischargePlan.conditionAtDischarge || 'Not documented', margin + 3);


    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(0, 0, 0);
    checkPageBreak(7);
    doc.text('Discharge Date:', margin + 3, yPos);
    yPos += 6;
    addBodyText(formatDate(dischargeData.dischargePlan.dischargeDate), margin + 3);


    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(0, 0, 0);
    checkPageBreak(7);
    doc.text('Lines/Tubes Removed:', margin + 3, yPos);
    yPos += 6;
    addBodyText(dischargeData.dischargePlan.linesAndTubesRemoved ? 'Yes' : 'No', margin + 3);
    yPos += 5;


    addSectionHeading('FOLLOW-UP CARE');
    yPos += 2;


    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(0, 0, 0);
    checkPageBreak(7);
    doc.text('Follow-Up Doctor:', margin + 3, yPos);
    yPos += 6;
    addBodyText(dischargeData.followUp.followUpDoctor?.name ? `Dr. ${dischargeData.followUp.followUpDoctor.name}` : 'To be determined', margin + 3);


    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(0, 0, 0);
    checkPageBreak(7);
    doc.text('Follow-Up Date:', margin + 3, yPos);
    yPos += 6;
    addBodyText(dischargeData.followUp.followUpDate ? formatDate(dischargeData.followUp.followUpDate) : 'To be scheduled', margin + 3);
    yPos += 3;


    if (dischargeData.followUp.homeMedications && dischargeData.followUp.homeMedications.length > 0) {
        checkPageBreak(40);
        doc.setFontSize(10);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(0, 0, 0);
        doc.text('Home Medications:', margin + 3, yPos);
        yPos += 7;

        const medicationData = dischargeData.followUp.homeMedications.map((med: any) => [
            med.medicineName || 'Not Specified',
            med.dosage || 'N/A',
            med.duration || 'N/A',
            med.whenToTake || 'N/A'
        ]);

        autoTable(doc, {
            startY: yPos,
            head: [['Medication', 'Dose', 'Duration', 'When']],
            body: medicationData,
            theme: 'grid',
            headStyles: {
                fillColor: [255, 255, 255],
                textColor: [0, 0, 0],
                fontSize: 10,
                fontStyle: 'bold',
                lineWidth: 0.1,
                lineColor: [0, 0, 0]
            },
            bodyStyles: {
                fontSize: 10,
                textColor: [40, 40, 40]
            },
            styles: {
                cellPadding: 3,
                lineColor: [0, 0, 0],
                lineWidth: 0.1
            },
            margin: { left: margin + 3, right: margin }
        });

        yPos = (doc as any).lastAutoTable.finalY + 8;
    }


    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(0, 0, 0);
    checkPageBreak(10);
    doc.text('Patient Instructions:', margin + 3, yPos);
    yPos += 6;
    addBodyText(dischargeData.followUp.patientInstructions || 'Standard post-discharge care instructions apply.', margin + 3);
    yPos += 10;


    checkPageBreak(30);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(0, 0, 0);
    doc.text('Electronically Signed By:', margin, yPos);
    yPos += 6;

    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(40, 40, 40);
    doc.text(doctorName, margin, yPos);
    yPos += 6;

    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(0, 0, 0);
    doc.text('Date:', margin, yPos);
    yPos += 6;

    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(40, 40, 40);
    doc.text(formatDate(new Date()), margin, yPos);


    doc.save(`discharge-summary-${patientInfo.name.replace(/\s+/g, '-')}-${patientInfo.patientId}.pdf`);
};