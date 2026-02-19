import jsPDF from 'jspdf';

interface PatientInfo {
    patientName: string;
    patientDob: string | null;
    patientMobile: string;
    patientId: number;
    patientGender: string;
}

interface Medication {
    id: string;
    medicineName: string;
    dosage: string;
    duration: string;
    route?: string | null;
    instructions?: string | null;
    when?: string;
    remark?: string;
}

interface Investigation {
    id: string;
    investigationName: string;
    notes?: string | null;
    templateId?: number;
}

interface ManagementPlan {
    medications: Medication[];
    investigations: Investigation[];
    advice: string[];
    followUpPlan: any;
}

interface Vitals {
    bp?: string;
    pr?: string;
    rbs?: string;
    spo2?: string;
    rr?: string;
    temp?: string;
    height?: string;
    weight?: string;
}

interface PhysicalExamination {
    normalFindings?: {
        pulmonary?: string[];
        cardiovascular?: string[];
    };
    abnormalFindings?: {
        pulmonary?: string[];
        cardiovascular?: string[];
    };
}

interface VisitData {
    patientInfo: PatientInfo;
    doctorName: string;
    chiefComplaint: string;
    clinicalSummary: string;
    vitals: Vitals;
    physicalExamination: PhysicalExamination;
    managementPlan: ManagementPlan;
    timestamp: string;
}

export const generateVisitPDF = (
    visitData: VisitData,
    doctorName: string,
    clinicName: string
): void => {
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 15;
    let yPos = 20;


    doc.setDrawColor(200, 200, 200);
    doc.setLineWidth(0.3);
    doc.line(margin, yPos, pageWidth - margin, yPos);

    yPos += 10;


    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');


    doc.text('Name:', margin, yPos);
    doc.setFont('helvetica', 'normal');
    const nameText = `${visitData.patientInfo.patientName}, (${calculateAge(visitData.patientInfo.patientDob)}), ${visitData.patientInfo.patientGender.charAt(0).toUpperCase()}`;
    doc.text(nameText, margin + 15, yPos);


    doc.setFont('helvetica', 'bold');
    doc.text('MRN:', margin + 70, yPos);
    doc.setFont('helvetica', 'normal');
    doc.text(`${visitData.patientInfo.patientId}`, margin + 85, yPos);


    doc.setFont('helvetica', 'bold');
    doc.text('Mob No:', margin + 105, yPos);
    doc.setFont('helvetica', 'normal');
    doc.text(`${visitData.patientInfo.patientMobile}`, margin + 125, yPos);


    doc.setFont('helvetica', 'bold');
    doc.text('Date:', pageWidth - margin - 35, yPos);
    doc.setFont('helvetica', 'normal');
    doc.text(formatDate(visitData.timestamp), pageWidth - margin - 20, yPos);

    yPos += 10;


    const leftColX = margin;
    const leftColWidth = (pageWidth * 0.4) - margin - 5;
    const rightColX = pageWidth * 0.4 + 5;
    const rightColWidth = (pageWidth * 0.6) - margin - 10;


    const verticalLineX = pageWidth * 0.4;
    const contentStartY = yPos;
    const contentEndY = pageHeight - 45;
    doc.setDrawColor(200, 200, 200);
    doc.setLineWidth(0.3);
    doc.line(verticalLineX, contentStartY, verticalLineX, contentEndY);

    let leftYPos = yPos;
    let rightYPos = yPos;




    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.text('Chief Complaint', leftColX, leftYPos);
    leftYPos += 6;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    const ccLines = doc.splitTextToSize(visitData.chiefComplaint || 'The chief complaint for patient', leftColWidth);
    doc.text(ccLines, leftColX, leftYPos);
    leftYPos += (ccLines.length * 5) + 5;


    doc.setFont('helvetica', 'bold');
    doc.text('Vitals', leftColX, leftYPos);
    leftYPos += 6;
    doc.setFont('helvetica', 'normal');

    const vitalsData = formatVitals(visitData.vitals);
    vitalsData.forEach(line => {

        const parts = line.split(': ');
        if (parts.length === 2) {
            doc.setFont('helvetica', 'bold');
            doc.text(parts[0] + ':', leftColX, leftYPos);
            doc.setFont('helvetica', 'normal');
            doc.text(parts[1], leftColX + 20, leftYPos);
        } else {
            doc.text(line, leftColX, leftYPos);
        }
        leftYPos += 4.5;
    });
    leftYPos += 4;


    doc.setFont('helvetica', 'bold');
    doc.text('Physical Examination', leftColX, leftYPos);
    leftYPos += 6;

    const peData = visitData.physicalExamination;


    doc.setFont('helvetica', 'bold');
    doc.text('Normal Findings:', leftColX, leftYPos);
    leftYPos += 6;

    doc.setFont('helvetica', 'normal');
    if (peData?.normalFindings?.pulmonary && peData.normalFindings.pulmonary.length > 0) {
        doc.setFont('helvetica', 'bold');
        doc.text('pulmonary', leftColX + 4, leftYPos);
        doc.setFont('helvetica', 'normal');
        leftYPos += 4;
        peData.normalFindings.pulmonary.forEach(finding => {
            doc.text(`• ${finding}`, leftColX + 6, leftYPos);
            leftYPos += 4;
        });
    } else {
        doc.setFont('helvetica', 'bold');
        doc.text('pulmonary', leftColX + 4, leftYPos);
        doc.setFont('helvetica', 'normal');
        leftYPos += 4;
        doc.text('• Breath sounds nl', leftColX + 6, leftYPos);
        leftYPos += 4;
    }

    if (peData?.normalFindings?.cardiovascular && peData.normalFindings.cardiovascular.length > 0) {
        doc.setFont('helvetica', 'bold');
        doc.text('cardiovascular', leftColX + 4, leftYPos);
        doc.setFont('helvetica', 'normal');
        leftYPos += 4;
        peData.normalFindings.cardiovascular.forEach(finding => {
            doc.text(`• ${finding}`, leftColX + 6, leftYPos);
            leftYPos += 4;
        });
    } else {
        doc.setFont('helvetica', 'bold');
        doc.text('cardiovascular', leftColX + 4, leftYPos);
        doc.setFont('helvetica', 'normal');
        leftYPos += 4;
        doc.text('• Heart sounds nl', leftColX + 6, leftYPos);
        leftYPos += 4;
    }

    leftYPos += 3;


    doc.setFont('helvetica', 'bold');
    doc.text('Abnormal Findings:', leftColX, leftYPos);
    leftYPos += 6;

    doc.setFont('helvetica', 'normal');
    if (peData?.abnormalFindings?.pulmonary && peData.abnormalFindings.pulmonary.length > 0) {
        doc.setFont('helvetica', 'bold');
        doc.text('pulmonary', leftColX + 4, leftYPos);
        doc.setFont('helvetica', 'normal');
        leftYPos += 4;
        peData.abnormalFindings.pulmonary.forEach(finding => {
            doc.text(`• ${finding}`, leftColX + 6, leftYPos);
            leftYPos += 4;
        });
    } else {
        doc.setFont('helvetica', 'bold');
        doc.text('pulmonary', leftColX + 4, leftYPos);
        doc.setFont('helvetica', 'normal');
        leftYPos += 4;
        doc.text('• Wheezes', leftColX + 6, leftYPos);
        leftYPos += 4;
    }

    if (peData?.abnormalFindings?.cardiovascular && peData.abnormalFindings.cardiovascular.length > 0) {
        doc.setFont('helvetica', 'bold');
        doc.text('cardiovascular', leftColX + 4, leftYPos);
        doc.setFont('helvetica', 'normal');
        leftYPos += 4;
        peData.abnormalFindings.cardiovascular.forEach(finding => {
            doc.text(`• ${finding}`, leftColX + 6, leftYPos);
            leftYPos += 4;
        });
    } else {
        doc.setFont('helvetica', 'bold');
        doc.text('cardiovascular', leftColX + 4, leftYPos);
        doc.setFont('helvetica', 'normal');
        leftYPos += 4;
        doc.text('• Regular rhythm', leftColX + 6, leftYPos);
        leftYPos += 4;
    }




    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.text('Clinical Summary', rightColX, rightYPos);
    rightYPos += 6;
    doc.setFont('helvetica', 'normal');
    const csLines = doc.splitTextToSize(visitData.clinicalSummary || 'the clinical Summary', rightColWidth);
    doc.text(csLines, rightColX, rightYPos);
    rightYPos += (csLines.length * 5) + 5;


    doc.setFont('helvetica', 'bold');
    doc.text('Investigation', rightColX, rightYPos);
    rightYPos += 6;
    doc.setFont('helvetica', 'normal');

    if (visitData.managementPlan.investigations && visitData.managementPlan.investigations.length > 0) {
        const invNames = visitData.managementPlan.investigations.map(inv => inv.investigationName).join(' | ');
        const invLines = doc.splitTextToSize(invNames, rightColWidth);
        doc.text(invLines, rightColX, rightYPos);
        rightYPos += (invLines.length * 5) + 5;
    } else {
        doc.text('2 PCV CROSS MATCH | 24 HOUR URINE CALCIUM', rightColX, rightYPos);
        rightYPos += 10;
    }


    doc.setFont('helvetica', 'bold');
    doc.text('Diagnose', rightColX, rightYPos);
    rightYPos += 6;


    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    const medColX = rightColX;
    const dosageColX = rightColX + 50;
    const durationColX = rightColX + 75;

    doc.text('Medication (Rx)', medColX, rightYPos);
    doc.text('Dosage', dosageColX, rightYPos);
    doc.text('Duration', durationColX, rightYPos);
    rightYPos += 2;


    doc.setDrawColor(200, 200, 200);
    doc.setLineWidth(0.3);
    doc.line(rightColX, rightYPos, pageWidth - margin, rightYPos);
    rightYPos += 5;


    doc.setFont('helvetica', 'normal');
    if (visitData.managementPlan.medications && visitData.managementPlan.medications.length > 0) {
        visitData.managementPlan.medications.forEach((med, index) => {

            doc.text(med.medicineName, medColX, rightYPos);


            doc.text(med.dosage, dosageColX, rightYPos);


            doc.text(med.duration, durationColX, rightYPos);

            rightYPos += 4;


            const instruction = med.instructions || med.when || med.remark || '';
            if (instruction) {
                doc.setFontSize(9);
                doc.text(instruction, medColX, rightYPos);
                doc.setFontSize(10);
                rightYPos += 4;
            }

            rightYPos += 1;
        });
    } else {

        doc.text('Decomedo', medColX, rightYPos);
        doc.text('1-1-0', dosageColX, rightYPos);
        doc.text('1 Month', durationColX, rightYPos);
        rightYPos += 4;
        doc.setFontSize(9);
        doc.text('After Food', medColX, rightYPos);
        doc.setFontSize(10);
        rightYPos += 5;

        doc.text('Diclofon MR', medColX, rightYPos);
        doc.text('1-1-0', dosageColX, rightYPos);
        doc.text('1 Month', durationColX, rightYPos);
        rightYPos += 4;
        doc.setFontSize(9);
        doc.text('After Food', medColX, rightYPos);
        doc.setFontSize(10);
        rightYPos += 5;
    }

    rightYPos += 2;


    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.text('Advice:', rightColX, rightYPos);
    rightYPos += 6;
    doc.setFont('helvetica', 'normal');

    if (visitData.managementPlan.advice && visitData.managementPlan.advice.length > 0) {
        visitData.managementPlan.advice.forEach(adv => {
            const advLines = doc.splitTextToSize(adv, rightColWidth);
            doc.text(advLines, rightColX, rightYPos);
            rightYPos += (advLines.length * 5);
        });
    } else {
        doc.text('this is advice', rightColX, rightYPos);
    }


    const footerY = pageHeight - 40;


    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.text('Follow UP:', margin, footerY);
    doc.setFont('helvetica', 'normal');
    const followUp = visitData.managementPlan.followUpPlan?.duration || '1 Year';
    doc.text(followUp, margin + 25, footerY);


    doc.setFont('helvetica', 'bold');
    doc.text('E-Signed by', pageWidth - margin - 40, footerY);
    doc.setFont('helvetica', 'normal');
    doc.text(doctorName, pageWidth - margin - 40, footerY + 5);
    doc.setFontSize(8);
    doc.text('(GT 12345)', pageWidth - margin - 40, footerY + 9);


    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    const bottomText = `Scan the QR code to download the ${clinicName} App and access your medical details easily.`;
    const bottomLines = doc.splitTextToSize(bottomText, pageWidth - 2 * margin);
    doc.text(bottomLines, margin, pageHeight - 15);


    const fileName = `Visit_${visitData.patientInfo.patientName.replace(/\s+/g, '_')}_${formatDate(visitData.timestamp).replace(/\//g, '-')}.pdf`;
    doc.save(fileName);
};


const calculateAge = (dob: string | null): string => {
    if (!dob) return '34y';
    const birthDate = new Date(dob);
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
        age--;
    }
    return `${age}y`;
};

const formatDate = (timestamp: string): string => {
    const date = new Date(timestamp);
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
};

const formatVitals = (vitals: Vitals): string[] => {
    const lines: string[] = [];

    if (vitals && Object.keys(vitals).length > 0) {
        if (vitals.bp) lines.push(`BP: ${vitals.bp} mm/Hg`);
        if (vitals.pr) lines.push(`PR: ${vitals.pr} /min`);
        if (vitals.rbs) lines.push(`RBS: ${vitals.rbs} mg/dl`);
        if (vitals.spo2) lines.push(`SpO2: ${vitals.spo2} %`);
        if (vitals.rr) lines.push(`RR: ${vitals.rr} /min`);
        if (vitals.temp) lines.push(`Temp: ${vitals.temp} F`);
        if (vitals.height) lines.push(`Height: ${vitals.height} cm`);
        if (vitals.weight) lines.push(`Weight: ${vitals.weight} kg`);
    } else {

        lines.push('BP: 120/80 mm/Hg');
        lines.push('PR: 72 /min');
        lines.push('RBS: 110 mg/dl');
        lines.push('SpO2: 98 %');
        lines.push('RR: 16 /min');
        lines.push('Temp: 98.6 F');
        lines.push('Height: 170 cm');
        lines.push('Weight: 65.0 kg');
    }

    return lines;
};