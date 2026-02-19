package org.unidoc.emr.services;

import com.itextpdf.io.font.PdfEncodings;
import com.itextpdf.io.image.ImageDataFactory;
import com.itextpdf.kernel.colors.ColorConstants;
import com.itextpdf.kernel.colors.DeviceRgb;
import com.itextpdf.kernel.font.PdfFont;
import com.itextpdf.kernel.font.PdfFontFactory;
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
import com.itextpdf.layout.properties.UnitValue;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Component;
import org.unidoc.emr.controllers.PdfController.Medication;
import org.unidoc.emr.controllers.PdfController.PdfGenerationRequest;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;

import org.springframework.beans.factory.InitializingBean;

@Component
public class PdfGenerationService implements InitializingBean {

    private byte[] gujaratiFontBytes;
    private byte[] hindiFontBytes;
    private byte[] qrImageBytes;

    @Override
    public void afterPropertiesSet() throws Exception {
        try {
            // Try loading from current class classloader
            InputStream gujaratiStream = getClass().getResourceAsStream("/fonts/NotoSansGujarati.ttf");
            if (gujaratiStream == null) {
                // Try context classloader
                gujaratiStream = Thread.currentThread().getContextClassLoader()
                        .getResourceAsStream("fonts/NotoSansGujarati.ttf");
            }

            if (gujaratiStream != null) {
                this.gujaratiFontBytes = gujaratiStream.readAllBytes();
                System.out.println("Successfully loaded Gujarati font. Bytes: " + this.gujaratiFontBytes.length);
            } else {
                System.err.println("Warning: NotoSansGujarati.ttf not found in classpath");
            }
        } catch (Exception e) {
            System.err.println("Failed to load Gujarati font: " + e.getMessage());
        }

        try {
            InputStream hindiStream = getClass().getResourceAsStream("/fonts/NotoSansDevanagari.ttf");
            if (hindiStream == null) {
                hindiStream = Thread.currentThread().getContextClassLoader()
                        .getResourceAsStream("fonts/NotoSansDevanagari.ttf");
            }

            if (hindiStream != null) {
                this.hindiFontBytes = hindiStream.readAllBytes();
                System.out.println("Successfully loaded Hindi font. Bytes: " + this.hindiFontBytes.length);
            } else {
                System.err.println("Warning: NotoSansDevanagari.ttf not found in classpath");
            }
        } catch (Exception e) {
            System.err.println("Failed to load Hindi font: " + e.getMessage());
        }

        try {
            InputStream qrStream = getClass().getResourceAsStream("/images/qr-code.png");
            if (qrStream != null) {
                this.qrImageBytes = qrStream.readAllBytes();
            }
        } catch (Exception e) {
            System.err.println("Failed to load QR code image: " + e.getMessage());
        }
    }

    public ResponseEntity<byte[]> generatePdfResponse(PdfGenerationRequest request) {
        System.out.println("Starting PDF generation for MRN: " + request.getMrn());
        try (ByteArrayOutputStream baos = new ByteArrayOutputStream()) {
            PdfWriter writer = new PdfWriter(baos);
            PdfDocument pdf = new PdfDocument(writer);
            Document document = new Document(pdf);

            // Set up fonts
            PdfFont helvetica = PdfFontFactory.createFont(com.itextpdf.io.font.constants.StandardFonts.HELVETICA);
            PdfFont helveticaBold = PdfFontFactory
                    .createFont(com.itextpdf.io.font.constants.StandardFonts.HELVETICA_BOLD);

            // Try to load Gujarati and Hindi fonts
            PdfFont gujaratiFont = null;
            PdfFont hindiFont = null;

            if (gujaratiFontBytes != null && gujaratiFontBytes.length > 0) {
                try {
                    gujaratiFont = PdfFontFactory.createFont(gujaratiFontBytes, PdfEncodings.IDENTITY_H,
                            PdfFontFactory.EmbeddingStrategy.FORCE_EMBEDDED);
                    System.out.println("SUCCESS: Gujarati font loaded (" + gujaratiFontBytes.length + " bytes)");
                } catch (Exception e) {
                    System.err.println("Warning: Could not create Gujarati font: " + e.getMessage());
                }
            } else {
                System.out.println("INFO: Gujarati font bytes not available");
            }

            if (hindiFontBytes != null && hindiFontBytes.length > 0) {
                try {
                    hindiFont = PdfFontFactory.createFont(hindiFontBytes, PdfEncodings.IDENTITY_H,
                            PdfFontFactory.EmbeddingStrategy.FORCE_EMBEDDED);
                    System.out.println("SUCCESS: Hindi font loaded (" + hindiFontBytes.length + " bytes)");
                } catch (Exception e) {
                    System.err.println("Warning: Could not create Hindi font: " + e.getMessage());
                }
            } else {
                System.out.println("INFO: Hindi font bytes not available");
            }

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
            leftCell.add(createLocalizedParagraph(getText(request.getChiefComplaint()), gujaratiFont, hindiFont, 8));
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
                    Paragraph findingPara = createLocalizedParagraph("  - " + finding, gujaratiFont, hindiFont, 8);
                    findingPara.setMarginLeft(5);
                    leftCell.add(findingPara);
                }
            }

            leftCell.add(new Paragraph("Abnormal Findings:").setBold().setFontSize(8).setMarginTop(5)
                    .setCharacterSpacing(0.9f));
            if (request.getPhysicalExamination() != null
                    && request.getPhysicalExamination().getAbnormalFindings() != null) {
                for (String finding : request.getPhysicalExamination().getAbnormalFindings()) {
                    Paragraph findingPara = createLocalizedParagraph("  - " + finding, gujaratiFont, hindiFont, 9);
                    findingPara.setMarginLeft(5);
                    leftCell.add(findingPara);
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
            rightCell.add(createLocalizedParagraph(getText(request.getClinicalSummary()), gujaratiFont, hindiFont, 8));
            rightCell.add(new Paragraph("\n"));

            // Investigation
            rightCell.add(new Paragraph("Investigation:").setBold().setFontSize(8).setCharacterSpacing(0.9f));

            // Parse investigation and make | bold
            String investigationText = getText(request.getInvestigation());
            Paragraph investigationPara = new Paragraph();
            if (investigationText.contains("|")) {
                String[] parts = investigationText.split("\\|");
                for (int i = 0; i < parts.length; i++) {
                    com.itextpdf.layout.element.Text t = getLocalizedText(parts[i].trim(), gujaratiFont, hindiFont, 8);
                    investigationPara.add(t);
                    if (i < parts.length - 1) {
                        investigationPara.add(new com.itextpdf.layout.element.Text("  |  ").setBold().setFontSize(11));
                    }
                }
            } else {
                investigationPara.add(getLocalizedText(investigationText, gujaratiFont, hindiFont, 10));
            }
            rightCell.add(investigationPara);
            rightCell.add(new Paragraph("\n"));

            // Diagnose
            rightCell.add(new Paragraph("Diagnose:").setBold().setFontSize(8).setCharacterSpacing(0.9f));
            rightCell.add(createLocalizedParagraph(getText(request.getDiagnose()), gujaratiFont, hindiFont, 8));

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

                        // Use full dosage value
                        numericDosage = dosageValue;

                        // ROW 1: Brand name, numeric dosage, duration
                        Cell brandCell = new Cell();
                        brandCell.setBorder(Border.NO_BORDER);
                        brandCell.setPaddingBottom(0); // Reduce spacing to next row

                        // Add brand name
                        brandCell.add(createLocalizedParagraph(medName, gujaratiFont, hindiFont, 8).setBold()
                                .setCharacterSpacing(0.5f));

                        medTable.addCell(brandCell);

                        Cell numericDosageCell = new Cell()
                                .add(createLocalizedParagraph(numericDosage, gujaratiFont, hindiFont, 8).setBold());
                        numericDosageCell.setTextAlignment(com.itextpdf.layout.properties.TextAlignment.LEFT);
                        numericDosageCell.setBorder(Border.NO_BORDER);
                        numericDosageCell.setPaddingBottom(0); // Reduce spacing to next row
                        medTable.addCell(numericDosageCell);

                        Cell durationCell = new Cell()
                                .add(createLocalizedParagraph(durationValue, gujaratiFont, hindiFont, 9));
                        durationCell.setBorder(Border.NO_BORDER);
                        durationCell.setPaddingBottom(0); // Reduce spacing to next row
                        medTable.addCell(durationCell);

                        // ROW 2: Generic name/description, instruction, empty
                        Cell descriptionCell = new Cell()
                                .add(createLocalizedParagraph(description, gujaratiFont, hindiFont, 7)
                                        .setFontColor(ColorConstants.DARK_GRAY)
                                        .setCharacterSpacing(0.5f));
                        descriptionCell.setBorder(Border.NO_BORDER);
                        descriptionCell.setPaddingTop(0.01f); // Reduce spacing from previous row
                        medTable.addCell(descriptionCell);

                        Cell instructionCell = new Cell()
                                .add(createLocalizedParagraph(instruction, gujaratiFont, hindiFont, 8));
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
                        medCell.add(createLocalizedParagraph(medName, gujaratiFont, hindiFont, 8).setBold()
                                .setCharacterSpacing(0.5f));

                        medTable.addCell(medCell);

                        Paragraph dosagePara = new Paragraph();
                        boolean isNumeric = dosageValue.matches(".*\\d+.*");
                        com.itextpdf.layout.element.Text t = getLocalizedText(dosageValue, gujaratiFont, hindiFont, 8);
                        if (isNumeric)
                            t.setBold();
                        dosagePara.add(t);

                        Cell dosageCell = new Cell().add(dosagePara);
                        dosageCell.setTextAlignment(com.itextpdf.layout.properties.TextAlignment.LEFT);
                        dosageCell.setBorder(Border.NO_BORDER);
                        medTable.addCell(dosageCell);

                        Cell durationCell = new Cell()
                                .add(createLocalizedParagraph(durationValue, gujaratiFont, hindiFont, 9));
                        durationCell.setBorder(Border.NO_BORDER);
                        medTable.addCell(durationCell);

                        // Add food timing in a new row if present
                        String foodTiming = getText(med.getFoodTiming());
                        if (foodTiming != null && !foodTiming.isEmpty()) {
                            Cell foodTimingCell = new Cell(1, 3); // Span all 3 columns
                            foodTimingCell.setBorder(Border.NO_BORDER);
                            foodTimingCell.setPaddingBottom(1);
                            foodTimingCell.setPaddingTop(-6); // No top padding - closer to medication
                            foodTimingCell.add(new Paragraph(foodTiming).setFontSize(7)
                                    .setFontColor(ColorConstants.DARK_GRAY));
                            medTable.addCell(foodTimingCell);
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
                        adviceParagraph.add(getLocalizedText(part, gujaratiFont, hindiFont, 9));
                        // Add pipe separator if not the last item
                        if (i < parts.length - 1) {
                            adviceParagraph
                                    .add(new com.itextpdf.layout.element.Text("  |  ").setBold().setFontSize(12));
                        }
                    }
                }
            } else {
                adviceParagraph.add(getLocalizedText(adviceText, gujaratiFont, hindiFont, 9));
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
            followUpPara.add(getLocalizedText(getText(request.getFollowUp()), gujaratiFont, hindiFont, 9));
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
                if (this.qrImageBytes != null) {
                    Image qrImage = new Image(ImageDataFactory.create(this.qrImageBytes));
                    qrImage.setWidth(20);
                    qrImage.setHeight(20);
                    qrImageCell.add(qrImage);
                } else {
                    qrImageCell.add(new Paragraph("[QR]").setFontSize(10));
                }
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
                    .header(HttpHeaders.CONTENT_DISPOSITION,
                            "attachment; filename=consultation_note_" + request.getMrn() + ".pdf")
                    .contentType(MediaType.APPLICATION_PDF)
                    .body(baos.toByteArray());

        } catch (Exception e) {
            System.err.println("Critical Error generating PDF for MRN " + request.getMrn() + ": ");
            e.printStackTrace();
            return ResponseEntity.internalServerError().build();
        }
    }

    private String getText(String text) {
        return text != null ? text : "";
    }

    // Helper to create localized text
    private com.itextpdf.layout.element.Text getLocalizedText(String text, PdfFont gujaratiFont, PdfFont hindiFont,
            float size) {
        com.itextpdf.layout.element.Text textElement = new com.itextpdf.layout.element.Text(text).setFontSize(size);
        if (text == null || text.isEmpty())
            return textElement;

        // Simple detection of Gujarati script unicode range (0A80–0AFF)
        boolean isGujarati = text.chars().anyMatch(c -> c >= 0x0A80 && c <= 0x0AFF);
        if (isGujarati && gujaratiFont != null) {
            textElement.setFont(gujaratiFont);
            return textElement;
        }

        // Simple detection of Devanagari script unicode range (0900–097F)
        boolean isHindi = text.chars().anyMatch(c -> c >= 0x0900 && c <= 0x097F);
        if (isHindi && hindiFont != null) {
            textElement.setFont(hindiFont);
            return textElement;
        }

        return textElement;
    }

    // Helper to create paragraph with localized text
    private Paragraph createLocalizedParagraph(String text, PdfFont gujaratiFont, PdfFont hindiFont, float size) {
        Paragraph p = new Paragraph();
        p.add(getLocalizedText(text, gujaratiFont, hindiFont, size));
        return p;
    }

    private void addVitalRow(Table table, String label, String value) {
        if (value != null && !value.isEmpty()) {
            Cell cell = new Cell();
            cell.setBorder(Border.NO_BORDER);
            cell.setPaddingTop(0);
            cell.setPaddingBottom(1); // Minimal spacing between rows
            Paragraph para = new Paragraph();
            para.add(new com.itextpdf.layout.element.Text(label).setBold().setFontSize(7).setCharacterSpacing(0.9f)); // Vitals
            para.add(new com.itextpdf.layout.element.Text(" " + getText(value)).setFontSize(8));
            cell.add(para);
            table.addCell(cell);
        }
    }

}
