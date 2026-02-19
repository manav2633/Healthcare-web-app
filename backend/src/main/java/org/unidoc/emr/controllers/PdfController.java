package org.unidoc.emr.controllers;

import com.itextpdf.kernel.colors.ColorConstants;
import com.itextpdf.kernel.colors.DeviceRgb;
import com.itextpdf.kernel.geom.PageSize;
import com.itextpdf.kernel.pdf.PdfDocument;

import com.itextpdf.kernel.pdf.PdfWriter;

import com.itextpdf.layout.Document;
import com.itextpdf.layout.borders.Border;
import com.itextpdf.layout.borders.SolidBorder;
import com.itextpdf.layout.element.Cell;
import com.itextpdf.layout.element.Image;
import com.itextpdf.layout.element.Paragraph;
import com.itextpdf.layout.element.Table;
import com.itextpdf.io.image.ImageDataFactory;

import com.itextpdf.layout.properties.UnitValue;
import com.itextpdf.io.font.PdfEncodings;
import com.itextpdf.kernel.font.PdfFont;
import com.itextpdf.kernel.font.PdfFontFactory;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.io.ByteArrayOutputStream;
import java.util.List;
import java.util.Map;
import org.unidoc.emr.models.PatientVaccination;
import org.unidoc.emr.models.PatientVaccinationSummary;

@RestController
@RequestMapping("/api/pdf")
@CrossOrigin(origins = "*", allowedHeaders = "*")
public class PdfController {

    @PostMapping("/generate")
    public ResponseEntity<byte[]> generatePdf(@RequestBody PdfGenerationRequest request) {
        try (ByteArrayOutputStream baos = new ByteArrayOutputStream()) {
            PdfWriter writer = new PdfWriter(baos);
            PdfDocument pdf = new PdfDocument(writer);
            Document document = new Document(pdf);

            // Set up Helvetica font for English text
            PdfFont helvetica = PdfFontFactory.createFont(com.itextpdf.io.font.constants.StandardFonts.HELVETICA);
            PdfFont helveticaBold = PdfFontFactory
                    .createFont(com.itextpdf.io.font.constants.StandardFonts.HELVETICA_BOLD);

            // Doctor Header Section
            Table doctorHeader = new Table(UnitValue.createPercentArray(new float[] { 75, 25 }));
            doctorHeader.setWidth(UnitValue.createPercentValue(100));

            // Left side - Doctor Info
            Cell doctorInfoCell = new Cell();
            doctorInfoCell.setBorder(Border.NO_BORDER);
            doctorInfoCell.add(new Paragraph(getText(request.getDoctorName()))
                    .setBold()
                    .setFontSize(13)
                    .setFontColor(new DeviceRgb(27, 106, 82))); // #1b6a52
            doctorInfoCell.add(new Paragraph(getText(request.getDoctorSpecialty()))
                    .setFontSize(9));
            doctorInfoCell.add(new Paragraph("Contact: " + getText(request.getDoctorContact()))
                    .setFontSize(8));
            doctorInfoCell.add(new Paragraph("Email: " + getText(request.getDoctorEmail()))
                    .setFontSize(9));
            doctorHeader.addCell(doctorInfoCell);

            // Right side - Logo placeholder
            Cell logoCell = new Cell();
            logoCell.setBorder(Border.NO_BORDER);
            logoCell.setTextAlignment(com.itextpdf.layout.properties.TextAlignment.RIGHT);
            logoCell.add(new Paragraph("[LOGO]")
                    .setFontSize(11)
                    .setBold());
            doctorHeader.addCell(logoCell);

            document.add(doctorHeader);

            // Separator line
            document.add(
                    new com.itextpdf.layout.element.LineSeparator(new com.itextpdf.kernel.pdf.canvas.draw.SolidLine()));

            // Patient Header Section
            Table headerTable = new Table(4); // 4 columns with auto width
            headerTable.setWidth(UnitValue.createPercentValue(100));
            headerTable.setMarginTop(5); // Small spacing from separator line
            headerTable.setAutoLayout(); // Enable auto-sizing based on content

            // Row 1: Name, MRN, Mob No, Date
            // Name cell with bold label and regular value
            Cell nameCell = new Cell();
            nameCell.setBorder(Border.NO_BORDER);
            Paragraph namePara = new Paragraph();
            namePara.add(
                    new com.itextpdf.layout.element.Text("Name: ").setBold().setFontSize(9).setCharacterSpacing(0.9f));
            namePara.add(new com.itextpdf.layout.element.Text(getText(request.getName()) +
                    ", (" + getText(request.getAge()) + "), " + getText(request.getGender())).setFontSize(9));
            nameCell.add(namePara);
            headerTable.addCell(nameCell);

            // MRN cell
            Cell mrnCell = new Cell();
            mrnCell.setBorder(Border.NO_BORDER);
            Paragraph mrnPara = new Paragraph();
            mrnPara.add(
                    new com.itextpdf.layout.element.Text("MRN: ").setBold().setFontSize(9).setCharacterSpacing(0.9f));
            mrnPara.add(new com.itextpdf.layout.element.Text(getText(request.getMrn())).setFontSize(9));
            mrnCell.add(mrnPara);
            headerTable.addCell(mrnCell);

            // Mob No cell
            Cell mobCell = new Cell();
            mobCell.setBorder(Border.NO_BORDER);
            Paragraph mobPara = new Paragraph();
            mobPara.add(new com.itextpdf.layout.element.Text("Mob No: ").setBold().setFontSize(9)
                    .setCharacterSpacing(0.9f));
            mobPara.add(new com.itextpdf.layout.element.Text(getText(request.getMobNo())).setFontSize(9));
            mobCell.add(mobPara);
            headerTable.addCell(mobCell);

            // Date cell
            Cell dateCell = new Cell();
            dateCell.setBorder(Border.NO_BORDER);
            dateCell.setTextAlignment(com.itextpdf.layout.properties.TextAlignment.CENTER);
            Paragraph datePara = new Paragraph();
            datePara.add(
                    new com.itextpdf.layout.element.Text("Date: ").setBold().setFontSize(9).setCharacterSpacing(0.9f));
            datePara.add(new com.itextpdf.layout.element.Text(getText(request.getDate())).setFontSize(9));
            dateCell.add(datePara);
            headerTable.addCell(dateCell);

            document.add(headerTable);
            document.add(new Paragraph("\n"));

            // 2. Main Content (2 Columns) middle line
            Table mainTable = new Table(UnitValue.createPercentArray(new float[] { 35, 65 }));
            mainTable.setWidth(UnitValue.createPercentValue(100));

            // --- Left Column ---
            Cell leftCell = new Cell();
            leftCell.setBorder(Border.NO_BORDER);
            leftCell.setPaddingRight(20);

            // Chief Complaint
            leftCell.add(new Paragraph("Chief Complaint").setBold().setFontSize(8).setCharacterSpacing(0.9f));
            leftCell.add(new Paragraph(getText(request.getChiefComplaint())).setFontSize(8));
            leftCell.add(new Paragraph("\n"));

            // Vitals
            leftCell.add(new Paragraph("Vitals").setBold().setFontSize(8).setMarginTop(10).setCharacterSpacing(0.9f));
            Table vitalsTable = new Table(UnitValue.createPercentArray(new float[] { 100 }));
            vitalsTable.setWidth(UnitValue.createPercentValue(100));
            // vitalsTable.setMarginTop(-5); // Bring closer to Vitals heading

            if (request.getVitals() != null) {
                addVitalRow(vitalsTable, "BP:", request.getVitals().getBp());
                addVitalRow(vitalsTable, "PR:", request.getVitals().getPr());
                addVitalRow(vitalsTable, "RBS:", request.getVitals().getRbs());
                addVitalRow(vitalsTable, "SpO2:", request.getVitals().getSpo2());
                addVitalRow(vitalsTable, "RR:", request.getVitals().getRr());
                addVitalRow(vitalsTable, "Temp:", request.getVitals().getTemp());
                addVitalRow(vitalsTable, "Height:", request.getVitals().getHeight());
                addVitalRow(vitalsTable, "Weight:", request.getVitals().getWeight());
            }
            leftCell.add(vitalsTable);
            leftCell.add(new Paragraph("\n"));

            // Physical Examination
            leftCell.add(new Paragraph("Physical Examination").setBold().setFontSize(8).setMarginTop(5)
                    .setCharacterSpacing(0.9f));

            leftCell.add(new Paragraph("Normal Findings:").setBold().setFontSize(8).setCharacterSpacing(0.9f));
            if (request.getPhysicalExamination() != null
                    && request.getPhysicalExamination().getNormalFindings() != null) {
                for (String finding : request.getPhysicalExamination().getNormalFindings()) {
                    leftCell.add(new Paragraph("  - " + finding).setFontSize(8).setMarginLeft(5));
                }
            }

            leftCell.add(new Paragraph("Abnormal Findings:").setBold().setFontSize(8).setMarginTop(5)
                    .setCharacterSpacing(0.9f));
            if (request.getPhysicalExamination() != null
                    && request.getPhysicalExamination().getAbnormalFindings() != null) {
                for (String finding : request.getPhysicalExamination().getAbnormalFindings()) {
                    leftCell.add(new Paragraph("  - " + finding).setFontSize(9).setMarginLeft(5));
                }
            }

            mainTable.addCell(leftCell);

            // --- Right Column ---
            Cell rightCell = new Cell();
            rightCell.setBorder(Border.NO_BORDER);
            rightCell.setBorderLeft(new SolidBorder(0.5f)); // Separator line
            rightCell.setPaddingLeft(10);

            // Clinical Summary
            rightCell.add(new Paragraph("Clinical Summary:").setBold().setFontSize(8).setCharacterSpacing(0.9f));
            rightCell.add(new Paragraph(getText(request.getClinicalSummary())).setFontSize(8));
            rightCell.add(new Paragraph("\n"));

            // Investigation
            rightCell.add(new Paragraph("Investigation:").setBold().setFontSize(8).setCharacterSpacing(0.9f));

            // Parse investigation and make | bold
            String investigationText = getText(request.getInvestigation());
            Paragraph investigationPara = new Paragraph();
            if (investigationText.contains("|")) {
                String[] parts = investigationText.split("\\|");
                for (int i = 0; i < parts.length; i++) {
                    investigationPara.add(new com.itextpdf.layout.element.Text(parts[i].trim()).setFontSize(8));
                    if (i < parts.length - 1) {
                        investigationPara.add(new com.itextpdf.layout.element.Text("  |  ").setBold().setFontSize(11));
                    }
                }
            } else {
                investigationPara.add(new com.itextpdf.layout.element.Text(investigationText).setFontSize(10));
            }
            rightCell.add(investigationPara);
            rightCell.add(new Paragraph("\n"));

            // Diagnose
            rightCell.add(new Paragraph("Diagnose:").setBold().setFontSize(8).setCharacterSpacing(0.9f));

            // Medication
            Table medTable = new Table(UnitValue.createPercentArray(new float[] { 50, 33, 17 }));
            medTable.setWidth(UnitValue.createPercentValue(100));

            // Med Headers with borders
            Cell headerCell1 = new Cell()
                    .add(new Paragraph("Medication(Rx)").setBold().setFontSize(8).setCharacterSpacing(0.9f));
            headerCell1.setBorderTop(new SolidBorder(ColorConstants.BLACK, 1));
            headerCell1.setBorderBottom(new SolidBorder(ColorConstants.BLACK, 1));
            headerCell1.setBorderLeft(Border.NO_BORDER);
            headerCell1.setBorderRight(Border.NO_BORDER);
            medTable.addCell(headerCell1);

            Cell headerCell2 = new Cell().add(new Paragraph("Dosage")
                    .setBold()
                    .setFontSize(8)
                    .setCharacterSpacing(0.9f)
                    .setTextAlignment(com.itextpdf.layout.properties.TextAlignment.LEFT));
            headerCell2.setHorizontalAlignment(com.itextpdf.layout.properties.HorizontalAlignment.LEFT);
            headerCell2.setBorderTop(new SolidBorder(ColorConstants.BLACK, 1));
            headerCell2.setBorderBottom(new SolidBorder(ColorConstants.BLACK, 1));
            headerCell2.setBorderLeft(Border.NO_BORDER);
            headerCell2.setBorderRight(Border.NO_BORDER);
            medTable.addCell(headerCell2);

            Cell headerCell3 = new Cell()
                    .add(new Paragraph("Duration").setBold().setFontSize(8).setCharacterSpacing(0.9f));
            headerCell3.setBorderTop(new SolidBorder(ColorConstants.BLACK, 1));
            headerCell3.setBorderBottom(new SolidBorder(ColorConstants.BLACK, 1));
            headerCell3.setBorderLeft(Border.NO_BORDER);
            headerCell3.setBorderRight(Border.NO_BORDER);
            medTable.addCell(headerCell3);

            if (request.getMedication() != null) {
                for (Medication med : request.getMedication()) {
                    String medName = getText(med.getName());
                    String description = getText(med.getDescription());
                    String dosageValue = getText(med.getDosage());
                    String durationValue = getText(med.getDuration());

                    // Check if medication has description (generic name)
                    if (description != null && !description.isEmpty()) {
                        // Check if dosage has multi-line (numeric + instruction)
                        String numericDosage = "";
                        String instruction = "";

                        if (dosageValue.contains("\n")) {
                            String[] dosageParts = dosageValue.split("\n", 2);
                            numericDosage = dosageParts[0].trim();
                            instruction = dosageParts.length > 1 ? dosageParts[1].trim() : "";
                        } else {
                            // Determine if it's numeric or text
                            if (dosageValue.matches(".*\\d+.*")) {
                                numericDosage = dosageValue;
                            } else {
                                instruction = dosageValue;
                            }
                        }

                        // ROW 1: Brand name, numeric dosage, duration
                        Cell brandCell = new Cell();
                        brandCell.setBorder(Border.NO_BORDER);
                        brandCell.setPaddingBottom(0); // Reduce spacing to next row

                        // Add medication name
                        Paragraph brandPara = new Paragraph(medName).setFontSize(8).setBold().setCharacterSpacing(0.5f);
                        brandCell.add(brandPara);

                        medTable.addCell(brandCell);

                        Cell numericDosageCell = new Cell().add(new Paragraph(numericDosage).setFontSize(8).setBold());
                        numericDosageCell.setTextAlignment(com.itextpdf.layout.properties.TextAlignment.LEFT);
                        numericDosageCell.setBorder(Border.NO_BORDER);
                        numericDosageCell.setPaddingBottom(0); // Reduce spacing to next row
                        medTable.addCell(numericDosageCell);

                        Cell durationCell = new Cell().add(new Paragraph(durationValue).setFontSize(9));
                        durationCell.setBorder(Border.NO_BORDER);
                        durationCell.setPaddingBottom(0); // Reduce spacing to next row
                        medTable.addCell(durationCell);

                        // ROW 2: Generic name/description, instruction + food timing, empty
                        Cell descriptionCell = new Cell().add(new Paragraph(description)
                                .setFontSize(7)
                                .setFontColor(ColorConstants.DARK_GRAY)
                                .setCharacterSpacing(0.5f));
                        descriptionCell.setBorder(Border.NO_BORDER);
                        descriptionCell.setPaddingTop(0.01f); // Reduce spacing from previous row
                        medTable.addCell(descriptionCell);

                        // Combine instruction with food timing
                        String foodTiming = getText(med.getFoodTiming());
                        String combinedInstruction = instruction;
                        if (foodTiming != null && !foodTiming.isEmpty()) {
                            combinedInstruction = instruction.isEmpty() ? foodTiming : instruction + " - " + foodTiming;
                        }

                        Cell instructionCell = new Cell().add(new Paragraph(combinedInstruction).setFontSize(8));
                        instructionCell.setTextAlignment(com.itextpdf.layout.properties.TextAlignment.LEFT);
                        instructionCell.setBorder(Border.NO_BORDER);
                        instructionCell.setPaddingTop(0); // Reduce spacing from previous row
                        medTable.addCell(instructionCell);

                        Cell emptyCell = new Cell().add(new Paragraph(""));
                        emptyCell.setBorder(Border.NO_BORDER);
                        emptyCell.setPaddingTop(0); // Reduce spacing from previous row
                        medTable.addCell(emptyCell);

                    } else {
                        // Single-line medication (no description)
                        Cell medCell = new Cell();
                        medCell.setBorder(Border.NO_BORDER);

                        // Add medication name
                        medCell.add(new Paragraph(medName).setFontSize(8).setBold().setCharacterSpacing(0.5f));

                        medTable.addCell(medCell);

                        Paragraph dosagePara = new Paragraph();
                        if (dosageValue.matches(".*\\d+.*")) {
                            dosagePara.add(new com.itextpdf.layout.element.Text(dosageValue).setFontSize(8).setBold());
                        } else {
                            dosagePara.add(new com.itextpdf.layout.element.Text(dosageValue).setFontSize(8));
                        }

                        Cell dosageCell = new Cell().add(dosagePara);
                        dosageCell.setTextAlignment(com.itextpdf.layout.properties.TextAlignment.LEFT);
                        dosageCell.setBorder(Border.NO_BORDER);
                        medTable.addCell(dosageCell);

                        Cell durationCell = new Cell().add(new Paragraph(durationValue).setFontSize(9));
                        durationCell.setBorder(Border.NO_BORDER);
                        medTable.addCell(durationCell);

                        // Add food timing in a new row if present
                        String foodTiming = getText(med.getFoodTiming());
                        System.out.println("PDF Generation - Food Timing for " + med.getName() + ": " + foodTiming);
                        if (foodTiming != null && !foodTiming.isEmpty()) {
                            Cell foodTimingCell = new Cell(1, 3); // Span all 3 columns
                            foodTimingCell.setBorder(Border.NO_BORDER);
                            foodTimingCell.setPaddingTop(0);
                            foodTimingCell.add(new Paragraph(foodTiming).setFontSize(8)
                                    .setFontColor(ColorConstants.DARK_GRAY));
                            medTable.addCell(foodTimingCell);
                            System.out.println("Added food timing cell to PDF");
                        } else {
                            System.out.println("Food timing is null or empty, not adding to PDF");
                        }
                    }
                }
            }
            rightCell.add(medTable);
            rightCell.add(new Paragraph("\n"));

            // Advice
            rightCell.add(new Paragraph("Advice:").setBold().setFontSize(9).setCharacterSpacing(0.9f));

            // Parse advice and replace periods with pipe separators
            String adviceText = getText(request.getAdvice());
            Paragraph adviceParagraph = new Paragraph();

            // Split by period and add pipe separators
            if (adviceText.contains(".")) {
                String[] parts = adviceText.split("\\.");
                for (int i = 0; i < parts.length; i++) {
                    String part = parts[i].trim();
                    if (!part.isEmpty()) {
                        com.itextpdf.layout.element.Text textElement = new com.itextpdf.layout.element.Text(part)
                                .setFontSize(9);

                        // Try to apply Gujarati font
                        try {
                            byte[] fontBytes = getClass().getResourceAsStream("/fonts/NotoSansGujarati.ttf")
                                    .readAllBytes();
                            PdfFont gujaratiFont = PdfFontFactory.createFont(fontBytes, PdfEncodings.IDENTITY_H);
                            textElement.setFont(gujaratiFont);
                        } catch (Exception e) {
                            System.err.println("Gujarati font not found, using default: " + e.getMessage());
                        }

                        adviceParagraph.add(textElement);

                        // Add pipe separator if not the last item
                        if (i < parts.length - 1) {
                            adviceParagraph
                                    .add(new com.itextpdf.layout.element.Text("  |  ").setBold().setFontSize(12));
                        }
                    }
                }
            } else {
                // No periods found, just add the text as is
                com.itextpdf.layout.element.Text textElement = new com.itextpdf.layout.element.Text(adviceText)
                        .setFontSize(9);
                try {
                    byte[] fontBytes = getClass().getResourceAsStream("/fonts/NotoSansGujarati.ttf").readAllBytes();
                    PdfFont gujaratiFont = PdfFontFactory.createFont(fontBytes, PdfEncodings.IDENTITY_H);
                    textElement.setFont(gujaratiFont);
                } catch (Exception e) {
                    System.err.println("Gujarati font not found, using default: " + e.getMessage());
                }
                adviceParagraph.add(textElement);
            }

            rightCell.add(adviceParagraph);

            mainTable.addCell(rightCell);

            document.add(mainTable);

            // Footer Section - flows with content
            document.add(new Paragraph("\n"));

            Table footerTable = new Table(UnitValue.createPercentArray(new float[] { 50, 50 }));
            footerTable.setWidth(UnitValue.createPercentValue(100));

            // Left: Follow UP
            Cell followUpCell = new Cell();
            followUpCell.setBorder(Border.NO_BORDER);
            Paragraph followUpPara = new Paragraph();
            followUpPara.add(new com.itextpdf.layout.element.Text("Follow UP: ").setBold().setFontSize(9)
                    .setCharacterSpacing(0.9f));
            followUpPara.add(new com.itextpdf.layout.element.Text(getText(request.getFollowUp())).setFontSize(9));
            followUpCell.add(followUpPara);
            footerTable.addCell(followUpCell);

            // Right: E-Signed by
            Cell signatureCell = new Cell();
            signatureCell.setBorder(Border.NO_BORDER);
            signatureCell.setTextAlignment(com.itextpdf.layout.properties.TextAlignment.RIGHT);

            // E-Signed by header
            signatureCell.add(new Paragraph("E-Signed by").setBold().setFontSize(8).setCharacterSpacing(0.9f));

            // Doctor name on next line
            signatureCell.add(new Paragraph(getText(request.getDoctorName())).setFontSize(10));

            // Registration number under doctor name - slightly left with margin
            signatureCell.add(new Paragraph("(" + getText(request.getDoctorRegistration()) + ")")
                    .setFontSize(9)
                    .setMarginRight(10));
            footerTable.addCell(signatureCell);
            document.add(footerTable);

            // Add QR code and message at bottom of page using fixed positioning
            int lastPage = pdf.getNumberOfPages();

            // Create a table for QR code and message
            Table qrTable = new Table(2); // 2 columns with auto width
            qrTable.setWidth(UnitValue.createPercentValue(100));
            qrTable.setFixedPosition(lastPage, 100, 20, PageSize.A4.getWidth() - 150);
            qrTable.setAutoLayout(); // Auto-size based on content

            // QR Code image cell
            Cell qrImageCell = new Cell();
            qrImageCell.setBorder(Border.NO_BORDER);
            qrImageCell.setPaddingRight(5); // Small spacing between QR and text
            try {
                // Load QR code image from resources or use the uploaded image
                byte[] qrImageBytes = getClass().getResourceAsStream("/images/qr-code.png").readAllBytes();
                Image qrImage = new Image(ImageDataFactory.create(qrImageBytes));
                qrImage.setWidth(20);
                qrImage.setHeight(20);
                qrImageCell.add(qrImage);
            } catch (Exception e) {
                // If image not found, add placeholder
                qrImageCell.add(new Paragraph("[QR]").setFontSize(10));
            }
            qrTable.addCell(qrImageCell);

            // Message cell
            Cell qrMessageCell = new Cell();
            qrMessageCell.setBorder(Border.NO_BORDER);
            qrMessageCell.setVerticalAlignment(com.itextpdf.layout.properties.VerticalAlignment.MIDDLE);
            qrMessageCell.add(new Paragraph(
                    "Scan the QR code to download the UNIDOC Healthcare App and access your medical details easily.")
                    .setFontSize(7));
            qrTable.addCell(qrMessageCell);

            document.add(qrTable);

            document.close();

            return ResponseEntity.ok()
                    .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=medical_report.pdf")
                    .contentType(MediaType.APPLICATION_PDF)
                    .body(baos.toByteArray());

        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.internalServerError().build();
        }
    }

    // Helper Methods
    private Cell createBorderlessCell(String text, boolean bold) {
        return createBorderlessCell(text, bold, 10); // Default 10pt
    }

    private Cell createBorderlessCell(String text, boolean bold, int fontSize) {
        Paragraph p = new Paragraph(text).setFontSize(fontSize);
        if (bold) {
            p.setBold();
        }
        Cell cell = new Cell().add(p);
        cell.setBorder(Border.NO_BORDER);
        return cell;
    }

    private Cell createBorderlessCell(String text) {
        return createBorderlessCell(text, false, 10);
    }

    private Cell createUnderlinedCell(String text) {
        Cell cell = new Cell().add(new Paragraph(text).setBold());
        cell.setBorder(Border.NO_BORDER);
        cell.setBorderBottom(new SolidBorder(0.5f));
        return cell;
    }

    private void addVitalRow(Table table, String label, String value) {
        if (value != null && !value.isEmpty()) {
            Cell cell = new Cell();
            cell.setBorder(Border.NO_BORDER);
            cell.setPaddingTop(0);
            cell.setPaddingBottom(1); // Minimal spacing between rows
            Paragraph para = new Paragraph();
            para.add(new com.itextpdf.layout.element.Text(label).setBold().setFontSize(7).setCharacterSpacing(0.9f)); // Vitals
                                                                                                                      // header
                                                                                                                      // values
            para.add(new com.itextpdf.layout.element.Text(" " + getText(value)).setFontSize(8));
            cell.add(para);
            table.addCell(cell);
        }
    }

    private String getText(String text) {
        return text != null ? text : "";
    }

    // --- Inner DTO Classes ---
    public static class PdfGenerationRequest {
        private String name;
        private String age;
        private String gender;
        private String language;
        private String mrn;
        private String mobNo;
        private String date;
        private String chiefComplaint;
        private String clinicalSummary;
        private Vitals vitals;
        private String investigation;
        private String diagnose;
        private List<Medication> medication;
        private String advice;
        private PhysicalExamination physicalExamination;
        private String doctorName;
        private String doctorRegistration;
        private String followUp;
        private String doctorSpecialty;
        private String doctorContact;
        private String doctorEmail;
        private java.util.Map<String, Object> milestoneHistory;
        private java.util.List<org.unidoc.emr.models.PatientVaccination> vaccinationList;
        private org.unidoc.emr.models.PatientVaccinationSummary vaccinationSummary;
        private java.util.Map<Long, String> vaccineNameMap;
        private List<DisplayVaccination> displayVaccinations;

        public void setMilestoneHistory(java.util.Map<String, Object> milestoneHistory) {
            this.milestoneHistory = milestoneHistory;
        }

        public java.util.Map<Long, String> getVaccineNameMap() {
            return vaccineNameMap;
        }

        public void setVaccineNameMap(java.util.Map<Long, String> vaccineNameMap) {
            this.vaccineNameMap = vaccineNameMap;
        }

        public java.util.List<org.unidoc.emr.models.PatientVaccination> getVaccinationList() {
            return vaccinationList;
        }

        public void setVaccinationList(java.util.List<org.unidoc.emr.models.PatientVaccination> vaccinationList) {
            this.vaccinationList = vaccinationList;
        }

        public org.unidoc.emr.models.PatientVaccinationSummary getVaccinationSummary() {
            return vaccinationSummary;
        }

        public void setVaccinationSummary(org.unidoc.emr.models.PatientVaccinationSummary vaccinationSummary) {
            this.vaccinationSummary = vaccinationSummary;
        }

        public java.util.Map<String, Object> getMilestoneHistory() {
            return milestoneHistory;
        }

        public List<DisplayVaccination> getDisplayVaccinations() {
            return displayVaccinations;
        }

        public void setDisplayVaccinations(List<DisplayVaccination> displayVaccinations) {
            this.displayVaccinations = displayVaccinations;
        }

        public String getName() {
            return name;
        }

        public void setName(String name) {
            this.name = name;
        }

        public String getAge() {
            return age;
        }

        public void setAge(String age) {
            this.age = age;
        }

        public String getGender() {
            return gender;
        }

        public void setGender(String gender) {
            this.gender = gender;
        }

        public String getMrn() {
            return mrn;
        }

        public void setMrn(String mrn) {
            this.mrn = mrn;
        }

        public String getMobNo() {
            return mobNo;
        }

        public void setMobNo(String mobNo) {
            this.mobNo = mobNo;
        }

        public String getDate() {
            return date;
        }

        public void setDate(String date) {
            this.date = date;
        }

        public String getChiefComplaint() {
            return chiefComplaint;
        }

        public void setChiefComplaint(String chiefComplaint) {
            this.chiefComplaint = chiefComplaint;
        }

        public String getClinicalSummary() {
            return clinicalSummary;
        }

        public void setClinicalSummary(String clinicalSummary) {
            this.clinicalSummary = clinicalSummary;
        }

        public Vitals getVitals() {
            return vitals;
        }

        public void setVitals(Vitals vitals) {
            this.vitals = vitals;
        }

        public String getInvestigation() {
            return investigation;
        }

        public void setInvestigation(String investigation) {
            this.investigation = investigation;
        }

        public String getDiagnose() {
            return diagnose;
        }

        public void setDiagnose(String diagnose) {
            this.diagnose = diagnose;
        }

        public List<Medication> getMedication() {
            return medication;
        }

        public void setMedication(List<Medication> medication) {
            this.medication = medication;
        }

        public String getAdvice() {
            return advice;
        }

        public void setAdvice(String advice) {
            this.advice = advice;
        }

        public PhysicalExamination getPhysicalExamination() {
            return physicalExamination;
        }

        public void setPhysicalExamination(PhysicalExamination physicalExamination) {
            this.physicalExamination = physicalExamination;
        }

        public String getDoctorName() {
            return doctorName;
        }

        public void setDoctorName(String doctorName) {
            this.doctorName = doctorName;
        }

        public String getDoctorRegistration() {
            return doctorRegistration;
        }

        public void setDoctorRegistration(String doctorRegistration) {
            this.doctorRegistration = doctorRegistration;
        }

        public String getFollowUp() {
            return followUp;
        }

        public void setFollowUp(String followUp) {
            this.followUp = followUp;
        }

        public String getDoctorSpecialty() {
            return doctorSpecialty;
        }

        public void setDoctorSpecialty(String doctorSpecialty) {
            this.doctorSpecialty = doctorSpecialty;
        }

        public String getDoctorContact() {
            return doctorContact;
        }

        public void setDoctorContact(String doctorContact) {
            this.doctorContact = doctorContact;
        }

        public String getDoctorEmail() {
            return doctorEmail;
        }

        public void setDoctorEmail(String doctorEmail) {
            this.doctorEmail = doctorEmail;
        }

        public String getLanguage() {
            return language;
        }

        public void setLanguage(String language) {
            this.language = language;
        }
    }

    public static class Vitals {
        private String bp;
        private String pr;
        private String rbs;
        private String spo2;
        private String rr;
        private String temp;
        private String height;
        private String weight;

        public String getBp() {
            return bp;
        }

        public void setBp(String bp) {
            this.bp = bp;
        }

        public String getPr() {
            return pr;
        }

        public void setPr(String pr) {
            this.pr = pr;
        }

        public String getRbs() {
            return rbs;
        }

        public void setRbs(String rbs) {
            this.rbs = rbs;
        }

        public String getSpo2() {
            return spo2;
        }

        public void setSpo2(String spo2) {
            this.spo2 = spo2;
        }

        public String getRr() {
            return rr;
        }

        public void setRr(String rr) {
            this.rr = rr;
        }

        public String getTemp() {
            return temp;
        }

        public void setTemp(String temp) {
            this.temp = temp;
        }

        public String getHeight() {
            return height;
        }

        public void setHeight(String height) {
            this.height = height;
        }

        public String getWeight() {
            return weight;
        }

        public void setWeight(String weight) {
            this.weight = weight;
        }
    }

    public static class Medication {
        private String name;
        private String description; // Generic name or description
        private String composition_display; // Generic name or description
        private String dosage;
        private String duration;
        private String foodTiming; // Before Food or After Food

        public String getName() {
            return name;
        }

        public void setName(String name) {
            this.name = name;
        }

        public String getDescription() {
            return description;
        }

        public void setDescription(String description) {
            this.description = description;
        }

        public String getDosage() {
            return dosage;
        }

        public void setDosage(String dosage) {
            this.dosage = dosage;
        }

        public String getDuration() {
            return duration;
        }

        public void setDuration(String duration) {
            this.duration = duration;
        }

        public String getFoodTiming() {
            return foodTiming;
        }

        public void setFoodTiming(String foodTiming) {
            this.foodTiming = foodTiming;
        }

        public String getComposition_display() {
            return composition_display;
        }

        public void setComposition_display(String composition_display) {
            this.composition_display = composition_display;
        }
    }

    public static class PhysicalExamination {
        private java.util.List<String> normalFindings;
        private java.util.List<String> abnormalFindings;

        public java.util.List<String> getNormalFindings() {
            return normalFindings;
        }

        public void setNormalFindings(java.util.List<String> normalFindings) {
            this.normalFindings = normalFindings;
        }

        public java.util.List<String> getAbnormalFindings() {
            return abnormalFindings;
        }

        public void setAbnormalFindings(java.util.List<String> abnormalFindings) {
            this.abnormalFindings = abnormalFindings;
        }
    }

    public static class DisplayVaccination {
        private String categoryName;
        private String vaccineName;
        private String vaccinationDate;
        private Integer sortOrder;

        public DisplayVaccination() {
        }

        public DisplayVaccination(String categoryName, String vaccineName, String vaccinationDate, Integer sortOrder) {
            this.categoryName = categoryName;
            this.vaccineName = vaccineName;
            this.vaccinationDate = vaccinationDate;
            this.sortOrder = sortOrder;
        }

        public String getCategoryName() {
            return categoryName;
        }

        public void setCategoryName(String categoryName) {
            this.categoryName = categoryName;
        }

        public String getVaccineName() {
            return vaccineName;
        }

        public void setVaccineName(String vaccineName) {
            this.vaccineName = vaccineName;
        }

        public String getVaccinationDate() {
            return vaccinationDate;
        }

        public void setVaccinationDate(String vaccinationDate) {
            this.vaccinationDate = vaccinationDate;
        }

        public Integer getSortOrder() {
            return sortOrder;
        }

        public void setSortOrder(Integer sortOrder) {
            this.sortOrder = sortOrder;
        }
    }
}