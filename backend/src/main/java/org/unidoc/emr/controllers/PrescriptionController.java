package org.unidoc.emr.controllers;

import java.io.ByteArrayOutputStream;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.unidoc.emr.models.Appointment;
import org.unidoc.emr.models.ConsultationNote;
import org.unidoc.emr.models.User;
import org.unidoc.emr.payloads.request.EncryptedRequest;
import org.unidoc.emr.repositories.AppointmentRepository;
import org.unidoc.emr.repositories.ConsultationNoteRepository;
import org.unidoc.emr.repositories.UserRepository;
import org.unidoc.emr.utils.Json;

import com.itextpdf.kernel.colors.DeviceRgb;
import com.itextpdf.kernel.font.PdfFont;
import com.itextpdf.kernel.font.PdfFontFactory;
import com.itextpdf.kernel.pdf.PdfDocument;
import com.itextpdf.kernel.pdf.PdfWriter;
import com.itextpdf.layout.Document;
import com.itextpdf.layout.borders.Border;
import com.itextpdf.layout.element.Cell;
import com.itextpdf.layout.element.Paragraph;
import com.itextpdf.layout.element.Table;
import com.itextpdf.layout.properties.UnitValue;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/prescription")
public class PrescriptionController {

        @Autowired
        private UserRepository userRepo;

        @Autowired
        private AppointmentRepository appointmentRepository;

        @Autowired
        private ConsultationNoteRepository consultationNoteRepository;

        /**
         * Request DTO for OPD Print Preview
         */
        public record OpdPrintPreviewRequest(Long appointmentId) {
        }

        /**
         * Generate OPD Print Preview PDF (Encrypted - Primary endpoint)
         * 
         * @param req Encrypted request containing appointmentId
         * @return PDF file as byte array
         * @throws Exception if generation fails
         */
        @PostMapping("/opd-print-preview")
        public ResponseEntity<byte[]> getOpdPrintPreview(@Valid @RequestBody EncryptedRequest req)
                        throws Exception {
                try {
                        var body = Json.deserialize(OpdPrintPreviewRequest.class, req.data());

                        if (body.appointmentId() == null) {
                                throw new RuntimeException("Appointment ID is required");
                        }

                        // Fetch appointment details
                        Appointment appointment = appointmentRepository.findById(body.appointmentId())
                                        .orElseThrow(() -> new RuntimeException("Appointment not found"));

                        User patient = userRepo.findById(appointment.getPatientId())
                                        .orElseThrow(() -> new RuntimeException("Patient not found"));

                        User doctor = userRepo.findById(appointment.getDoctorId())
                                        .orElseThrow(() -> new RuntimeException("Doctor not found"));

                        // Fetch consultation note
                        ConsultationNote note = consultationNoteRepository
                                        .findByPatientIdAndAppointmentId(appointment.getPatientId(),
                                                        body.appointmentId())
                                        .orElse(null);

                        Map<String, Object> noteContent = note != null ? note.getNoteContent() : new HashMap<>();

                        // Generate PDF
                        byte[] pdfBytes = generateOpdPrintPreviewPdf(patient, doctor, appointment, noteContent);

                        // Return PDF
                        return ResponseEntity.ok()
                                        .header(HttpHeaders.CONTENT_DISPOSITION,
                                                        "attachment; filename=opd_prescription_" + patient.getId()
                                                                        + ".pdf")
                                        .contentType(MediaType.APPLICATION_PDF)
                                        .body(pdfBytes);

                } catch (Exception e) {
                        e.printStackTrace();
                        throw new RuntimeException("Failed to generate OPD print preview: " + e.getMessage());
                }
        }

        /**
         * Generate PDF document for OPD prescription
         */
        private byte[] generateOpdPrintPreviewPdf(
                        User patient,
                        User doctor,
                        Appointment appointment,
                        Map<String, Object> noteContent) throws Exception {

                try (ByteArrayOutputStream baos = new ByteArrayOutputStream()) {
                        PdfWriter writer = new PdfWriter(baos);
                        PdfDocument pdf = new PdfDocument(writer);
                        Document document = new Document(pdf);

                        PdfFont helvetica = PdfFontFactory
                                        .createFont(com.itextpdf.io.font.constants.StandardFonts.HELVETICA);
                        PdfFont helveticaBold = PdfFontFactory
                                        .createFont(com.itextpdf.io.font.constants.StandardFonts.HELVETICA_BOLD);

                        // --- HEADER SECTION ---
                        Table doctorHeader = new Table(UnitValue.createPercentArray(new float[] { 3, 1 }));
                        doctorHeader.setWidth(UnitValue.createPercentValue(100));

                        // Doctor Info
                        Cell doctorInfoCell = new Cell();
                        doctorInfoCell.setBorder(Border.NO_BORDER);
                        doctorInfoCell.add(new Paragraph("Dr. " + doctor.getFirstName() + " " + doctor.getLastName())
                                        .setFont(helveticaBold)
                                        .setFontSize(14)
                                        .setFontColor(new DeviceRgb(27, 106, 82)));

                        // Add doctor's specialty if available
                        if (doctor.getDoctorProfile() != null && doctor.getDoctorProfile().getSpecialization() != null
                                        && !doctor.getDoctorProfile().getSpecialization().isEmpty()) {
                                doctorInfoCell.add(new Paragraph(doctor.getDoctorProfile().getSpecialization())
                                                .setFont(helvetica)
                                                .setFontSize(10));
                        }

                        if (doctor.getMobile() != null) {
                                doctorInfoCell.add(new Paragraph("Contact: " + doctor.getMobile())
                                                .setFont(helvetica)
                                                .setFontSize(9));
                        }

                        if (doctor.getEmail() != null) {
                                doctorInfoCell.add(new Paragraph("Email: " + doctor.getEmail())
                                                .setFont(helvetica)
                                                .setFontSize(9));
                        }

                        doctorHeader.addCell(doctorInfoCell);

                        // Logo placeholder
                        Cell logoCell = new Cell();
                        logoCell.setBorder(Border.NO_BORDER);
                        logoCell.setTextAlignment(com.itextpdf.layout.properties.TextAlignment.RIGHT);
                        logoCell.add(new Paragraph("[CLINIC LOGO]")
                                        .setFont(helveticaBold)
                                        .setFontSize(11));
                        doctorHeader.addCell(logoCell);

                        document.add(doctorHeader);
                        document.add(new com.itextpdf.layout.element.LineSeparator(
                                        new com.itextpdf.kernel.pdf.canvas.draw.SolidLine()));

                        // --- PATIENT INFORMATION ---
                        Table patientTable = new Table(4);
                        patientTable.setWidth(UnitValue.createPercentValue(100));
                        patientTable.setMarginTop(10);
                        patientTable.setAutoLayout();

                        // Calculate age
                        int age = 0;
                        if (patient.getDateOfBirth() != null) {
                                age = java.time.Period.between(patient.getDateOfBirth(), LocalDate.now()).getYears();
                        }

                        // Patient Name
                        Cell nameCell = new Cell();
                        nameCell.setBorder(Border.NO_BORDER);
                        Paragraph namePara = new Paragraph();
                        namePara.add(new com.itextpdf.layout.element.Text("Name: ")
                                        .setFont(helveticaBold)
                                        .setFontSize(9));
                        namePara.add(new com.itextpdf.layout.element.Text(
                                        patient.getFirstName() + " " + patient.getLastName() + ", " + age + "Y, " +
                                                        (patient.getGender() != null ? patient.getGender() : "N/A"))
                                        .setFont(helvetica)
                                        .setFontSize(9));
                        nameCell.add(namePara);
                        patientTable.addCell(nameCell);

                        // Patient ID
                        Cell idCell = new Cell();
                        idCell.setBorder(Border.NO_BORDER);
                        Paragraph idPara = new Paragraph();
                        idPara.add(new com.itextpdf.layout.element.Text("Patient ID: ")
                                        .setFont(helveticaBold)
                                        .setFontSize(9));
                        idPara.add(new com.itextpdf.layout.element.Text(String.valueOf(patient.getId()))
                                        .setFont(helvetica)
                                        .setFontSize(9));
                        idCell.add(idPara);
                        patientTable.addCell(idCell);

                        // Mobile
                        Cell mobileCell = new Cell();
                        mobileCell.setBorder(Border.NO_BORDER);
                        Paragraph mobilePara = new Paragraph();
                        mobilePara.add(new com.itextpdf.layout.element.Text("Mobile: ")
                                        .setFont(helveticaBold)
                                        .setFontSize(9));
                        mobilePara.add(new com.itextpdf.layout.element.Text(
                                        patient.getMobile() != null ? patient.getMobile() : "N/A")
                                        .setFont(helvetica)
                                        .setFontSize(9));
                        mobileCell.add(mobilePara);
                        patientTable.addCell(mobileCell);

                        // Date
                        Cell dateCell = new Cell();
                        dateCell.setBorder(Border.NO_BORDER);
                        dateCell.setTextAlignment(com.itextpdf.layout.properties.TextAlignment.CENTER);
                        Paragraph datePara = new Paragraph();
                        datePara.add(new com.itextpdf.layout.element.Text("Date: ")
                                        .setFont(helveticaBold)
                                        .setFontSize(9));
                        datePara.add(new com.itextpdf.layout.element.Text(
                                        appointment.getAppointmentDate() != null
                                                        ? appointment.getAppointmentDate().toString()
                                                        : LocalDate.now().toString())
                                        .setFont(helvetica)
                                        .setFontSize(9));
                        dateCell.add(datePara);
                        patientTable.addCell(dateCell);

                        document.add(patientTable);
                        document.add(new Paragraph("\n"));

                        // --- MAIN CONTENT (2 Columns) ---
                        Table mainTable = new Table(UnitValue.createPercentArray(new float[] { 0.4f, 1 }));
                        mainTable.setWidth(UnitValue.createPercentValue(100));

                        // LEFT COLUMN
                        Cell leftCell = new Cell();
                        leftCell.setBorder(Border.NO_BORDER);
                        leftCell.setPaddingRight(20);

                        // Chief Complaint
                        leftCell.add(new Paragraph("Chief Complaint")
                                        .setFont(helveticaBold)
                                        .setFontSize(9));
                        leftCell.add(new Paragraph(
                                        noteContent.getOrDefault("chiefComplaint", "N/A").toString())
                                        .setFont(helvetica)
                                        .setFontSize(8));
                        leftCell.add(new Paragraph("\n"));

                        // Vitals
                        leftCell.add(new Paragraph("Vitals")
                                        .setFont(helveticaBold)
                                        .setFontSize(9)
                                        .setMarginTop(10));

                        Table vitalsTable = new Table(UnitValue.createPercentArray(new float[] { 1 }));
                        vitalsTable.setWidth(UnitValue.createPercentValue(100));

                        // Extract latest vitals
                        Map<String, Object> vitals = new HashMap<>();
                        if (noteContent.containsKey("vitalsHistory")) {
                                @SuppressWarnings("unchecked")
                                List<Map<String, Object>> vitalsHistory = (List<Map<String, Object>>) noteContent
                                                .get("vitalsHistory");
                                if (vitalsHistory != null && !vitalsHistory.isEmpty()) {
                                        vitals = vitalsHistory.get(vitalsHistory.size() - 1);
                                }
                        }

                        addVitalRowToPdf(vitalsTable, "BP:", getVitalValue(vitals, "bloodPressure"), helvetica,
                                        helveticaBold);
                        addVitalRowToPdf(vitalsTable, "PR:", getVitalValue(vitals, "pulseRate"), helvetica,
                                        helveticaBold);
                        addVitalRowToPdf(vitalsTable, "RBS:", getVitalValue(vitals, "bloodSugar"), helvetica,
                                        helveticaBold);
                        addVitalRowToPdf(vitalsTable, "SpO2:", getVitalValue(vitals, "spo2"), helvetica, helveticaBold);
                        addVitalRowToPdf(vitalsTable, "RR:", getVitalValue(vitals, "respiratoryRate"), helvetica,
                                        helveticaBold);
                        addVitalRowToPdf(vitalsTable, "Temp:", getVitalValue(vitals, "temperature"), helvetica,
                                        helveticaBold);
                        addVitalRowToPdf(vitalsTable, "Height:", getVitalValue(vitals, "height"), helvetica,
                                        helveticaBold);
                        addVitalRowToPdf(vitalsTable, "Weight:", getVitalValue(vitals, "weight"), helvetica,
                                        helveticaBold);

                        leftCell.add(vitalsTable);
                        leftCell.add(new Paragraph("\n"));

                        // Physical Examination
                        leftCell.add(new Paragraph("Physical Examination")
                                        .setFont(helveticaBold)
                                        .setFontSize(9)
                                        .setMarginTop(5));

                        if (noteContent.containsKey("physicalExaminationHistory")) {
                                @SuppressWarnings("unchecked")
                                List<Map<String, Object>> peHistory = (List<Map<String, Object>>) noteContent
                                                .get("physicalExaminationHistory");
                                if (peHistory != null && !peHistory.isEmpty()) {
                                        Map<String, Object> latestPE = peHistory.get(peHistory.size() - 1);
                                        Object peData = latestPE.get("physicalExamination");
                                        leftCell.add(new Paragraph(peData != null ? peData.toString() : "N/A")
                                                        .setFont(helvetica)
                                                        .setFontSize(8));
                                } else {
                                        leftCell.add(new Paragraph("N/A")
                                                        .setFont(helvetica)
                                                        .setFontSize(8));
                                }
                        } else {
                                leftCell.add(new Paragraph("N/A")
                                                .setFont(helvetica)
                                                .setFontSize(8));
                        }

                        mainTable.addCell(leftCell);

                        // RIGHT COLUMN
                        Cell rightCell = new Cell();
                        rightCell.setBorder(Border.NO_BORDER);
                        rightCell.setBorderLeft(new com.itextpdf.layout.borders.SolidBorder(0.5f));
                        rightCell.setPaddingLeft(10);

                        // Clinical Summary
                        rightCell.add(new Paragraph("Clinical Summary:")
                                        .setFont(helveticaBold)
                                        .setFontSize(9));
                        rightCell.add(new Paragraph(
                                        noteContent.getOrDefault("clinicalSummary", "N/A").toString())
                                        .setFont(helvetica)
                                        .setFontSize(8));
                        rightCell.add(new Paragraph("\n"));

                        // Investigations
                        rightCell.add(new Paragraph("Investigation:")
                                        .setFont(helveticaBold)
                                        .setFontSize(9));

                        List<Map<String, Object>> investigations = new ArrayList<>();
                        if (noteContent.containsKey("investigationsHistory")) {
                                @SuppressWarnings("unchecked")
                                List<Map<String, Object>> invHistory = (List<Map<String, Object>>) noteContent
                                                .get("investigationsHistory");
                                if (invHistory != null && !invHistory.isEmpty()) {
                                        for (Map<String, Object> entry : invHistory) {
                                                @SuppressWarnings("unchecked")
                                                List<Map<String, Object>> invList = (List<Map<String, Object>>) entry
                                                                .get("investigations");
                                                if (invList != null) {
                                                        investigations.addAll(invList);
                                                }
                                        }
                                }
                        }

                        if (!investigations.isEmpty()) {
                                for (Map<String, Object> inv : investigations) {
                                        rightCell.add(new Paragraph(
                                                        "  • " + inv.getOrDefault("investigationName", "N/A"))
                                                        .setFont(helvetica)
                                                        .setFontSize(8));
                                }
                        } else {
                                rightCell.add(new Paragraph("N/A")
                                                .setFont(helvetica)
                                                .setFontSize(8));
                        }
                        rightCell.add(new Paragraph("\n"));

                        // Medications (Rx)
                        rightCell.add(new Paragraph("Medication (Rx):")
                                        .setFont(helveticaBold)
                                        .setFontSize(9));

                        Table medTable = new Table(UnitValue.createPercentArray(new float[] { 3, 2, 1 }));
                        medTable.setWidth(UnitValue.createPercentValue(100));

                        // Headers
                        medTable.addCell(createHeaderCell("Medicine", helveticaBold));
                        medTable.addCell(createHeaderCell("Dosage", helveticaBold));
                        medTable.addCell(createHeaderCell("Duration", helveticaBold));

                        // Get medications
                        List<Map<String, Object>> medications = new ArrayList<>();
                        if (noteContent.containsKey("medicationsHistory")) {
                                @SuppressWarnings("unchecked")
                                List<Map<String, Object>> medHistory = (List<Map<String, Object>>) noteContent
                                                .get("medicationsHistory");
                                if (medHistory != null && !medHistory.isEmpty()) {
                                        for (Map<String, Object> entry : medHistory) {
                                                @SuppressWarnings("unchecked")
                                                List<Map<String, Object>> medList = (List<Map<String, Object>>) entry
                                                                .get("medications");
                                                if (medList != null) {
                                                        medications.addAll(medList);
                                                }
                                        }
                                }
                        }

                        if (!medications.isEmpty()) {
                                for (Map<String, Object> med : medications) {
                                        medTable.addCell(createDataCell(
                                                        med.getOrDefault("medicineName", "N/A").toString(), helvetica));
                                        medTable.addCell(createDataCell(
                                                        med.getOrDefault("dosage", "N/A").toString(), helvetica));
                                        medTable.addCell(createDataCell(
                                                        med.getOrDefault("duration", "N/A").toString(), helvetica));
                                }
                        } else {
                                Cell noMedCell = new Cell(1, 3);
                                noMedCell.setBorder(Border.NO_BORDER);
                                noMedCell.add(new Paragraph("No medications prescribed")
                                                .setFont(helvetica)
                                                .setFontSize(8));
                                medTable.addCell(noMedCell);
                        }

                        rightCell.add(medTable);
                        rightCell.add(new Paragraph("\n"));

                        // Advice
                        rightCell.add(new Paragraph("Advice:")
                                        .setFont(helveticaBold)
                                        .setFontSize(9));

                        if (noteContent.containsKey("adviceHistory")) {
                                @SuppressWarnings("unchecked")
                                List<Map<String, Object>> adviceHistory = (List<Map<String, Object>>) noteContent
                                                .get("adviceHistory");
                                if (adviceHistory != null && !adviceHistory.isEmpty()) {
                                        for (Map<String, Object> adviceEntry : adviceHistory) {
                                                Object advice = adviceEntry.get("advice");
                                                if (advice != null) {
                                                        rightCell.add(new Paragraph("  • " + advice.toString())
                                                                        .setFont(helvetica)
                                                                        .setFontSize(8));
                                                }
                                        }
                                } else {
                                        rightCell.add(new Paragraph("N/A")
                                                        .setFont(helvetica)
                                                        .setFontSize(8));
                                }
                        } else {
                                rightCell.add(new Paragraph("N/A")
                                                .setFont(helvetica)
                                                .setFontSize(8));
                        }

                        mainTable.addCell(rightCell);
                        document.add(mainTable);

                        // --- FOOTER ---
                        document.add(new Paragraph("\n"));

                        Table footerTable = new Table(UnitValue.createPercentArray(new float[] { 1, 1 }));
                        footerTable.setWidth(UnitValue.createPercentValue(100));

                        // Follow Up
                        Cell followUpCell = new Cell();
                        followUpCell.setBorder(Border.NO_BORDER);
                        Paragraph followUpPara = new Paragraph();
                        followUpPara.add(new com.itextpdf.layout.element.Text("Follow UP: ")
                                        .setFont(helveticaBold)
                                        .setFontSize(9));

                        String followUpText = "N/A";
                        if (noteContent.containsKey("followUpPlanHistory")) {
                                @SuppressWarnings("unchecked")
                                List<Map<String, Object>> followUpHistory = (List<Map<String, Object>>) noteContent
                                                .get("followUpPlanHistory");
                                if (followUpHistory != null && !followUpHistory.isEmpty()) {
                                        Map<String, Object> latestFollowUp = followUpHistory
                                                        .get(followUpHistory.size() - 1);
                                        Object followUpPlan = latestFollowUp.get("followUpPlan");
                                        if (followUpPlan != null) {
                                                followUpText = followUpPlan.toString();
                                        }
                                }
                        }

                        followUpPara.add(new com.itextpdf.layout.element.Text(followUpText)
                                        .setFont(helvetica)
                                        .setFontSize(9));
                        followUpCell.add(followUpPara);
                        footerTable.addCell(followUpCell);

                        // E-Signed by
                        Cell signatureCell = new Cell();
                        signatureCell.setBorder(Border.NO_BORDER);
                        signatureCell.setTextAlignment(com.itextpdf.layout.properties.TextAlignment.RIGHT);
                        signatureCell.add(new Paragraph("E-Signed by")
                                        .setFont(helveticaBold)
                                        .setFontSize(9));
                        signatureCell.add(new Paragraph("Dr. " + doctor.getFirstName() + " " + doctor.getLastName())
                                        .setFont(helvetica)
                                        .setFontSize(10));

                        if (doctor.getDoctorProfile() != null && doctor.getDoctorProfile().getLicenseNumber() != null) {
                                signatureCell.add(
                                                new Paragraph("(" + doctor.getDoctorProfile().getLicenseNumber() + ")")
                                                                .setFont(helvetica)
                                                                .setFontSize(9)
                                                                .setMarginRight(10));
                        }

                        footerTable.addCell(signatureCell);
                        document.add(footerTable);

                        document.close();
                        return baos.toByteArray();
                }
        }

        /**
         * Helper method to add vital row to PDF table
         */
        private void addVitalRowToPdf(Table table, String label, String value,
                        PdfFont helvetica, PdfFont helveticaBold) {
                if (value != null && !value.isEmpty() && !"N/A".equals(value)) {
                        Cell cell = new Cell();
                        cell.setBorder(Border.NO_BORDER);
                        cell.setPaddingTop(0);
                        cell.setPaddingBottom(1);
                        Paragraph para = new Paragraph();
                        para.add(new com.itextpdf.layout.element.Text(label)
                                        .setFont(helveticaBold)
                                        .setFontSize(7));
                        para.add(new com.itextpdf.layout.element.Text(" " + value)
                                        .setFont(helvetica)
                                        .setFontSize(8));
                        cell.add(para);
                        table.addCell(cell);
                }
        }

        /**
         * Helper method to get vital value from map
         */
        private String getVitalValue(Map<String, Object> vitals, String key) {
                if (vitals == null || !vitals.containsKey(key)) {
                        return "N/A";
                }
                Object value = vitals.get(key);
                return value != null ? value.toString() : "N/A";
        }

        /**
         * Helper method to create header cell for medication table
         */
        private Cell createHeaderCell(String text, PdfFont font) {
                Cell cell = new Cell();
                cell.add(new Paragraph(text)
                                .setFont(font)
                                .setFontSize(8));
                cell.setBorderTop(new com.itextpdf.layout.borders.SolidBorder(
                                com.itextpdf.kernel.colors.ColorConstants.BLACK, 1));
                cell.setBorderBottom(new com.itextpdf.layout.borders.SolidBorder(
                                com.itextpdf.kernel.colors.ColorConstants.BLACK, 1));
                cell.setBorderLeft(Border.NO_BORDER);
                cell.setBorderRight(Border.NO_BORDER);
                return cell;
        }

        /**
         * Helper method to create data cell for medication table
         */
        private Cell createDataCell(String text, PdfFont font) {
                Cell cell = new Cell();
                cell.add(new Paragraph(text)
                                .setFont(font)
                                .setFontSize(8));
                cell.setBorder(Border.NO_BORDER);
                return cell;
        }

}
