package org.unidoc.emr.controllers;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.unidoc.emr.models.OtNote;
import org.unidoc.emr.repositories.OtNoteRepository;
import org.unidoc.emr.utils.Json;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/ot-note")
public class OtNoteController {

        @Autowired
        private OtNoteRepository repository;

        public record SaveOtNoteRequest(
                        Long id,
                        Long patientId,
                        Long doctorId,
                        Long admissionId,
                        String name,
                        Integer age,
                        String sex,
                        String ipdNo,
                        String doo,
                        String doa,
                        String date,
                        String durationOfSurgery,
                        String inTime,
                        String outTime,
                        String diagnosis,
                        String surgery,
                        String surgeonName,
                        String assistantSurgeon,
                        String anaestheticName,
                        String typeOfAnaesthesia,
                        String position,
                        String tourniquet,
                        String nursingAssistant,
                        String nursingRunners,
                        String underCArmGuidance,
                        String steps) {
        }

        @PostMapping("/save")
        public org.springframework.http.ResponseEntity<Map<String, Object>> saveOtNote(
                        @Valid @RequestBody SaveOtNoteRequest body) throws Exception {

                OtNote note;
                if (body.id() != null) {
                        note = repository.findById(body.id())
                                        .orElseThrow(() -> new RuntimeException("OT note not found"));
                } else {
                        note = new OtNote();
                        note.setCreatedAt(LocalDateTime.now());
                }

                // Patient and Doctor Information
                if (body.patientId() != null)
                        note.setPatientId(body.patientId());
                if (body.doctorId() != null)
                        note.setDoctorId(body.doctorId());
                if (body.admissionId() != null)
                        note.setAdmissionId(body.admissionId());

                // Patient Information
                if (body.name() != null)
                        note.setName(body.name());
                if (body.age() != null)
                        note.setAge(body.age());
                if (body.sex() != null)
                        note.setSex(body.sex());
                if (body.ipdNo() != null)
                        note.setIpdNo(body.ipdNo());
                if (body.doo() != null)
                        note.setDoo(body.doo());
                if (body.doa() != null)
                        note.setDoa(body.doa());
                if (body.date() != null)
                        note.setDate(LocalDateTime.parse(body.date()));
                if (body.durationOfSurgery() != null)
                        note.setDurationOfSurgery(body.durationOfSurgery());
                if (body.inTime() != null)
                        note.setInTime(body.inTime());
                if (body.outTime() != null)
                        note.setOutTime(body.outTime());
                if (body.diagnosis() != null)
                        note.setDiagnosis(body.diagnosis());

                // Surgery Information
                if (body.surgery() != null)
                        note.setSurgery(body.surgery());
                if (body.surgeonName() != null)
                        note.setSurgeonName(body.surgeonName());
                if (body.assistantSurgeon() != null)
                        note.setAssistantSurgeon(body.assistantSurgeon());
                if (body.anaestheticName() != null)
                        note.setAnaestheticName(body.anaestheticName());
                if (body.typeOfAnaesthesia() != null)
                        note.setTypeOfAnaesthesia(body.typeOfAnaesthesia());
                if (body.position() != null)
                        note.setPosition(body.position());
                if (body.tourniquet() != null)
                        note.setTourniquet(body.tourniquet());
                if (body.nursingAssistant() != null)
                        note.setNursingAssistant(body.nursingAssistant());
                if (body.nursingRunners() != null)
                        note.setNursingRunners(body.nursingRunners());
                if (body.underCArmGuidance() != null)
                        note.setUnderCArmGuidance(body.underCArmGuidance());
                if (body.steps() != null)
                        note.setSteps(body.steps());

                note.setUpdatedAt(LocalDateTime.now());
                note = repository.save(note);

                return org.springframework.http.ResponseEntity.ok(Map.of("success", true, "data", note));
        }

        public record GetOtNoteRequest(Long id) {
        }

        @PostMapping("/get")
        public org.springframework.http.ResponseEntity<Map<String, Object>> getOtNote(
                        @Valid @RequestBody GetOtNoteRequest body) throws Exception {

                OtNote note = repository.findById(body.id())
                                .orElseThrow(() -> new RuntimeException("OT note not found"));

                return org.springframework.http.ResponseEntity.ok(Map.of("success", true, "data", note));
        }

        public record GetByPatientRequest(Long patientId) {
        }

        @PostMapping("/get-by-patient")
        public org.springframework.http.ResponseEntity<Map<String, Object>> getOtNotesByPatient(
                        @Valid @RequestBody GetByPatientRequest body) throws Exception {

                List<OtNote> notes = repository.findByPatientIdOrderByCreatedAtDesc(body.patientId());

                return org.springframework.http.ResponseEntity.ok(Map.of("success", true, "data", notes));
        }

        public record GetByAdmissionRequest(Long admissionId) {
        }

        @PostMapping("/get-by-admission")
        public org.springframework.http.ResponseEntity<Map<String, Object>> getOtNotesByAdmission(
                        @Valid @RequestBody GetByAdmissionRequest body) throws Exception {

                List<OtNote> notes = repository.findByAdmissionIdOrderByCreatedAtDesc(body.admissionId());

                return org.springframework.http.ResponseEntity.ok(Map.of("success", true, "data", notes));
        }

        public record DeleteOtNoteRequest(Long id) {
        }

        @PostMapping("/delete")
        public org.springframework.http.ResponseEntity<Map<String, Object>> deleteOtNote(
                        @Valid @RequestBody DeleteOtNoteRequest body) throws Exception {

                OtNote note = repository.findById(body.id())
                                .orElseThrow(() -> new RuntimeException("OT note not found"));

                repository.delete(note);

                return org.springframework.http.ResponseEntity
                                .ok(Map.of("success", true, "message", "OT note deleted successfully"));
        }

        public record GeneratePdfRequest(Long id) {
        }

        @PostMapping("/generate-pdf")
        public org.springframework.http.ResponseEntity<byte[]> generateOtNotePdf(
                        @Valid @RequestBody GeneratePdfRequest body) throws Exception {

                OtNote note = repository.findById(body.id())
                                .orElseThrow(() -> new RuntimeException("OT note not found"));

                try (java.io.ByteArrayOutputStream baos = new java.io.ByteArrayOutputStream()) {
                        com.itextpdf.kernel.pdf.PdfWriter writer = new com.itextpdf.kernel.pdf.PdfWriter(baos);
                        com.itextpdf.kernel.pdf.PdfDocument pdf = new com.itextpdf.kernel.pdf.PdfDocument(writer);
                        com.itextpdf.layout.Document document = new com.itextpdf.layout.Document(pdf,
                                        com.itextpdf.kernel.geom.PageSize.A4);
                        document.setMargins(30, 30, 30, 30);

                        // Set up fonts
                        com.itextpdf.kernel.font.PdfFont helvetica = com.itextpdf.kernel.font.PdfFontFactory
                                        .createFont(com.itextpdf.io.font.constants.StandardFonts.HELVETICA);
                        com.itextpdf.kernel.font.PdfFont helveticaBold = com.itextpdf.kernel.font.PdfFontFactory
                                        .createFont(com.itextpdf.io.font.constants.StandardFonts.HELVETICA_BOLD);

                        // Title
                        com.itextpdf.layout.element.Paragraph title = new com.itextpdf.layout.element.Paragraph(
                                        "OT NOTE")
                                        .setFont(helveticaBold)
                                        .setFontSize(10)
                                        .setCharacterSpacing(1.5f)
                                        .setTextAlignment(com.itextpdf.layout.properties.TextAlignment.CENTER)
                                        .setBold()
                                        .setMarginTop(45)
                                        .setMarginBottom(8);
                        document.add(title);

                        // Patient Information - Row 1: NAME, DATE (centered)
                        com.itextpdf.layout.element.Table row1 = new com.itextpdf.layout.element.Table(
                                        com.itextpdf.layout.properties.UnitValue
                                                        .createPercentArray(new float[] { 2, 3, 2 }));
                        row1.setWidth(com.itextpdf.layout.properties.UnitValue.createPercentValue(100));
                        addField(row1, "NAME       :", getText(note.getName()), helvetica, helveticaBold);
                        // DATE with right padding
                        com.itextpdf.layout.element.Cell dateCell = new com.itextpdf.layout.element.Cell();
                        dateCell.setBorder(com.itextpdf.layout.borders.Border.NO_BORDER);
                        dateCell.setPadding(2);
                        dateCell.setPaddingLeft(75); // Add left spacing to move right
                        dateCell.setKeepTogether(false);
                        dateCell.setVerticalAlignment(com.itextpdf.layout.properties.VerticalAlignment.TOP);
                        com.itextpdf.layout.element.Paragraph datePara = new com.itextpdf.layout.element.Paragraph();
                        datePara.add(new com.itextpdf.layout.element.Text("DATE").setFont(helveticaBold).setBold()
                                        .setFontSize(8)
                                        .setCharacterSpacing(0.5f));
                        datePara.add(new com.itextpdf.layout.element.Text("       :").setFont(helvetica).setFontSize(8)
                                        .setCharacterSpacing(-0.5f));
                        datePara.add(new com.itextpdf.layout.element.Text(" " + formatDate(note.getDate()))
                                        .setFont(helvetica)
                                        .setFontSize(8)
                                        .setCharacterSpacing(0.5f));
                        datePara.setKeepTogether(false);
                        datePara.setMargin(0);
                        dateCell.add(datePara);
                        row1.addCell(dateCell);

                        // Empty cell for balance
                        com.itextpdf.layout.element.Cell emptyCell1 = new com.itextpdf.layout.element.Cell();
                        emptyCell1.setBorder(com.itextpdf.layout.borders.Border.NO_BORDER);
                        row1.addCell(emptyCell1);
                        document.add(row1);

                        // Patient Information - Row 2: AGE/SEX, IPD NO (centered)
                        com.itextpdf.layout.element.Table row2 = new com.itextpdf.layout.element.Table(
                                        com.itextpdf.layout.properties.UnitValue
                                                        .createPercentArray(new float[] { 1, 2, 1 }));
                        row2.setWidth(com.itextpdf.layout.properties.UnitValue.createPercentValue(100));
                        String ageSexValue = getText(note.getAge()) + "year/" + getText(note.getSex());
                        addField(row2, "AGE/ SEX :", ageSexValue, helvetica, helveticaBold);
                        addFieldIpdAligned(row2, "IPD NO  :", getText(note.getIpdNo()), helvetica, helveticaBold);
                        // Empty cell for balance
                        com.itextpdf.layout.element.Cell emptyCell2 = new com.itextpdf.layout.element.Cell();
                        emptyCell2.setBorder(com.itextpdf.layout.borders.Border.NO_BORDER);
                        row2.addCell(emptyCell2);
                        document.add(row2);

                        // Row 3: DOA, DOO (centered), and spacing
                        com.itextpdf.layout.element.Table row3 = new com.itextpdf.layout.element.Table(
                                        com.itextpdf.layout.properties.UnitValue
                                                        .createPercentArray(new float[] { 1, 2, 1 }));
                        row3.setWidth(com.itextpdf.layout.properties.UnitValue.createPercentValue(100));
                        // DOA with colon close to value
                        com.itextpdf.layout.element.Cell doaCell = new com.itextpdf.layout.element.Cell();
                        doaCell.setBorder(com.itextpdf.layout.borders.Border.NO_BORDER);
                        doaCell.setPadding(2);
                        doaCell.setKeepTogether(false);
                        doaCell.setVerticalAlignment(com.itextpdf.layout.properties.VerticalAlignment.TOP);
                        com.itextpdf.layout.element.Paragraph doaPara = new com.itextpdf.layout.element.Paragraph();
                        doaPara.add(new com.itextpdf.layout.element.Text("DOA").setFont(helveticaBold).setBold()
                                        .setFontSize(8)
                                        .setCharacterSpacing(0.5f));
                        doaPara.add(new com.itextpdf.layout.element.Text("               :").setFont(helvetica)
                                        .setFontSize(8)
                                        .setCharacterSpacing(-0.5f));
                        doaPara.add(new com.itextpdf.layout.element.Text(" " + getText(note.getDoa()))
                                        .setFont(helvetica)
                                        .setFontSize(8)
                                        .setCharacterSpacing(0.5f));
                        doaPara.setKeepTogether(false);
                        doaPara.setMargin(0);
                        doaCell.add(doaPara);
                        row3.addCell(doaCell);
                        // DOO with right margin
                        com.itextpdf.layout.element.Cell dooCell = new com.itextpdf.layout.element.Cell();
                        dooCell.setBorder(com.itextpdf.layout.borders.Border.NO_BORDER);
                        dooCell.setPadding(2);
                        dooCell.setPaddingRight(50); // Add right margin
                        dooCell.setCharacterSpacing(1);
                        dooCell.setKeepTogether(false);
                        dooCell.setVerticalAlignment(com.itextpdf.layout.properties.VerticalAlignment.TOP);
                        com.itextpdf.layout.element.Paragraph dooPara = new com.itextpdf.layout.element.Paragraph();
                        dooPara.add(new com.itextpdf.layout.element.Text("DOO").setFont(helveticaBold).setBold()
                                        .setFontSize(8)
                                        .setCharacterSpacing(0.5f));
                        dooPara.add(new com.itextpdf.layout.element.Text("         :").setFont(helvetica).setFontSize(8)
                                        .setCharacterSpacing(-0.5f));
                        dooPara.add(
                                        new com.itextpdf.layout.element.Text(" " + getText(note.getDoo()))
                                                        .setFont(helvetica).setFontSize(8)
                                                        .setCharacterSpacing(0.5f));
                        dooPara.setKeepTogether(false);
                        dooPara.setMargin(0);
                        dooPara.setPaddingLeft(93); // Add right margin
                        dooCell.add(dooPara);
                        row3.addCell(dooCell);
                        // Empty cell for balance
                        com.itextpdf.layout.element.Cell emptyCell = new com.itextpdf.layout.element.Cell();
                        emptyCell.setBorder(com.itextpdf.layout.borders.Border.NO_BORDER);
                        row3.addCell(emptyCell);
                        document.add(row3);

                        // Row 4: DURATION OF SURGERY, IN TIME (centered under DOO), OUT TIME
                        com.itextpdf.layout.element.Table row4Time = new com.itextpdf.layout.element.Table(
                                        com.itextpdf.layout.properties.UnitValue
                                                        .createPercentArray(new float[] { 2, 2, 1 }));
                        row4Time.setWidth(com.itextpdf.layout.properties.UnitValue.createPercentValue(100));
                        addField(row4Time, "DURATION OF SURGERY :", getText(note.getDurationOfSurgery()), helvetica,
                                        helveticaBold);
                        addFieldInTimeAligned(row4Time, "IN TIME:", getText(note.getInTime()), helvetica,
                                        helveticaBold);
                        addField(row4Time, "OUT TIME :", getText(note.getOutTime()), helvetica, helveticaBold);
                        document.add(row4Time);

                        // Row 5: DIAGNOSIS (full width)
                        com.itextpdf.layout.element.Table row4 = new com.itextpdf.layout.element.Table(1);
                        row4.setWidth(com.itextpdf.layout.properties.UnitValue.createPercentValue(100));
                        addField(row4, "DIAGNOSIS :", getText(note.getDiagnosis()), helvetica, helveticaBold);
                        document.add(row4);

                        // Surgery Section
                        com.itextpdf.layout.element.Table surgeryTable = new com.itextpdf.layout.element.Table(1);
                        surgeryTable.setWidth(com.itextpdf.layout.properties.UnitValue.createPercentValue(100));
                        surgeryTable.setMarginTop(15);
                        addFieldWithFixedLabel(surgeryTable, "SURGERY :", getText(note.getSurgery()),
                                        helvetica, helveticaBold,
                                        115);
                        document.add(surgeryTable);

                        // Surgery Team Information
                        com.itextpdf.layout.element.Table teamRow1 = new com.itextpdf.layout.element.Table(1);
                        teamRow1.setWidth(com.itextpdf.layout.properties.UnitValue.createPercentValue(100));
                        addFieldWithFixedLabel(teamRow1, "SURGEON NAME :", getText(note.getSurgeonName()),
                                        helvetica, helveticaBold,
                                        115);
                        document.add(teamRow1);

                        com.itextpdf.layout.element.Table teamRow2 = new com.itextpdf.layout.element.Table(1);
                        teamRow2.setWidth(com.itextpdf.layout.properties.UnitValue.createPercentValue(100));
                        addFieldWithFixedLabel(teamRow2, "ASSISTANT SURGEON :", getText(note.getAssistantSurgeon()),
                                        helvetica,
                                        helveticaBold, 115);
                        document.add(teamRow2);

                        com.itextpdf.layout.element.Table teamRow3 = new com.itextpdf.layout.element.Table(1);
                        teamRow3.setWidth(com.itextpdf.layout.properties.UnitValue.createPercentValue(100));
                        addFieldWithFixedLabel(teamRow3, "ANAESTHETIC NAME :", getText(note.getAnaestheticName()),
                                        helvetica,
                                        helveticaBold, 115);
                        document.add(teamRow3);

                        com.itextpdf.layout.element.Table teamRow4 = new com.itextpdf.layout.element.Table(1);
                        teamRow4.setWidth(com.itextpdf.layout.properties.UnitValue.createPercentValue(100));
                        addFieldWithFixedLabel(teamRow4, "TYPE OF ANAESTHESIA :", getText(note.getTypeOfAnaesthesia()),
                                        helvetica,
                                        helveticaBold, 115);
                        document.add(teamRow4);

                        com.itextpdf.layout.element.Table teamRow5 = new com.itextpdf.layout.element.Table(1);
                        teamRow5.setWidth(com.itextpdf.layout.properties.UnitValue.createPercentValue(100));
                        addFieldWithFixedLabel(teamRow5, "POSITION :", getText(note.getPosition()),
                                        helvetica, helveticaBold, 115);
                        document.add(teamRow5);

                        com.itextpdf.layout.element.Table teamRow6 = new com.itextpdf.layout.element.Table(1);
                        teamRow6.setWidth(com.itextpdf.layout.properties.UnitValue.createPercentValue(100));
                        addFieldWithFixedLabel(teamRow6, "TOURNIQUET :", getText(note.getTourniquet()),
                                        helvetica, helveticaBold,
                                        115);
                        document.add(teamRow6);

                        com.itextpdf.layout.element.Table teamRow7 = new com.itextpdf.layout.element.Table(1);
                        teamRow7.setWidth(com.itextpdf.layout.properties.UnitValue.createPercentValue(100));
                        addFieldWithFixedLabel(teamRow7, "NURSING ASSISTANT :", getText(note.getNursingAssistant()),
                                        helvetica,
                                        helveticaBold, 115);
                        document.add(teamRow7);

                        com.itextpdf.layout.element.Table teamRow8 = new com.itextpdf.layout.element.Table(1);
                        teamRow8.setWidth(com.itextpdf.layout.properties.UnitValue.createPercentValue(100));
                        addFieldWithFixedLabel(teamRow8, "NURSING RUNNERS :", getText(note.getNursingRunners()),
                                        helvetica,
                                        helveticaBold, 115);
                        document.add(teamRow8);

                        com.itextpdf.layout.element.Table teamRow9 = new com.itextpdf.layout.element.Table(1);
                        teamRow9.setWidth(com.itextpdf.layout.properties.UnitValue.createPercentValue(100));
                        teamRow9.setMarginTop(10); // Add spacing above UNDER C ARM GUIDANCE
                        addFieldWithFixedLabel(teamRow9, "UNDER C ARM GUIDANCE  :",
                                        getText(note.getUnderCArmGuidance()),
                                        helvetica,
                                        helveticaBold, 115);
                        document.add(teamRow9);

                        // Steps Section
                        com.itextpdf.layout.element.Paragraph stepsHeader = new com.itextpdf.layout.element.Paragraph(
                                        "STEPS ")
                                        .setFont(helveticaBold)
                                        .setFontSize(8)
                                        .setBold()
                                        .setMarginTop(15)
                                        .setMarginBottom(5);
                        document.add(stepsHeader);

                        // Steps details (multiline text area)
                        com.itextpdf.layout.element.Paragraph stepsDetails = new com.itextpdf.layout.element.Paragraph(
                                        getText(note.getSteps()))
                                        .setFont(helvetica)
                                        .setFontSize(8)
                                        .setMarginBottom(10);
                        document.add(stepsDetails);

                        document.close();

                        return org.springframework.http.ResponseEntity.ok()
                                        .header(org.springframework.http.HttpHeaders.CONTENT_DISPOSITION,
                                                        "attachment; filename=ot_note.pdf")
                                        .contentType(org.springframework.http.MediaType.APPLICATION_PDF)
                                        .body(baos.toByteArray());

                } catch (Exception e) {
                        e.printStackTrace();
                        throw new RuntimeException("Failed to generate PDF: " + e.getMessage());
                }
        }

        // Helper methods for PDF generation
        private void addField(com.itextpdf.layout.element.Table table, String label, String value,
                        com.itextpdf.kernel.font.PdfFont regularFont, com.itextpdf.kernel.font.PdfFont boldFont) {
                com.itextpdf.layout.element.Cell cell = new com.itextpdf.layout.element.Cell();
                cell.setBorder(com.itextpdf.layout.borders.Border.NO_BORDER);
                cell.setPadding(2);
                cell.setKeepTogether(false);
                cell.setVerticalAlignment(com.itextpdf.layout.properties.VerticalAlignment.TOP);

                com.itextpdf.layout.element.Paragraph para = new com.itextpdf.layout.element.Paragraph();
                String labelText = label.endsWith(":") ? label.substring(0, label.length() - 1) : label;
                para.add(new com.itextpdf.layout.element.Text(labelText).setFont(boldFont).setBold().setFontSize(8)
                                .setCharacterSpacing(0.5f));
                if (label.endsWith(":")) {
                        para.add(new com.itextpdf.layout.element.Text(":").setFont(regularFont).setFontSize(8)
                                        .setCharacterSpacing(-0.5f));
                }
                para.add(new com.itextpdf.layout.element.Text(" " + value).setFont(regularFont).setFontSize(8)
                                .setCharacterSpacing(0.5f));
                para.setKeepTogether(false);
                para.setMargin(0);
                cell.add(para);
                table.addCell(cell);
        }

        private void addFieldCentered(com.itextpdf.layout.element.Table table, String label, String value,
                        com.itextpdf.kernel.font.PdfFont regularFont, com.itextpdf.kernel.font.PdfFont boldFont) {
                com.itextpdf.layout.element.Cell cell = new com.itextpdf.layout.element.Cell();
                cell.setBorder(com.itextpdf.layout.borders.Border.NO_BORDER);
                cell.setPadding(2);
                cell.setKeepTogether(false);
                cell.setTextAlignment(com.itextpdf.layout.properties.TextAlignment.CENTER);
                cell.setVerticalAlignment(com.itextpdf.layout.properties.VerticalAlignment.TOP);

                com.itextpdf.layout.element.Paragraph para = new com.itextpdf.layout.element.Paragraph();
                String labelText = label.endsWith(":") ? label.substring(0, label.length() - 1) : label;
                para.add(new com.itextpdf.layout.element.Text(labelText).setFont(boldFont).setBold().setFontSize(8)
                                .setCharacterSpacing(0.5f));
                if (label.endsWith(":")) {
                        para.add(new com.itextpdf.layout.element.Text(":").setFont(regularFont).setFontSize(8)
                                        .setCharacterSpacing(0.5f));
                }
                para.add(new com.itextpdf.layout.element.Text(" " + value).setFont(regularFont).setFontSize(8)
                                .setCharacterSpacing(0.5f));
                para.setKeepTogether(false);
                para.setMargin(0);
                cell.add(para);
                table.addCell(cell);
        }

        private void addFieldRightAligned(com.itextpdf.layout.element.Table table, String label, String value,
                        com.itextpdf.kernel.font.PdfFont regularFont, com.itextpdf.kernel.font.PdfFont boldFont) {
                com.itextpdf.layout.element.Cell cell = new com.itextpdf.layout.element.Cell();
                cell.setBorder(com.itextpdf.layout.borders.Border.NO_BORDER);
                cell.setPadding(2);
                cell.setPaddingLeft(94); // Add left padding to shift content to the right
                cell.setKeepTogether(false);
                cell.setVerticalAlignment(com.itextpdf.layout.properties.VerticalAlignment.TOP);

                com.itextpdf.layout.element.Paragraph para = new com.itextpdf.layout.element.Paragraph();
                String labelText = label.endsWith(":") ? label.substring(0, label.length() - 1) : label;
                para.add(new com.itextpdf.layout.element.Text(labelText).setFont(boldFont).setBold().setFontSize(8)
                                .setCharacterSpacing(0.5f));
                if (label.endsWith(":")) {
                        para.add(new com.itextpdf.layout.element.Text(":").setFont(regularFont).setFontSize(8)
                                        .setCharacterSpacing(0.5f));
                }
                para.add(new com.itextpdf.layout.element.Text(" " + value).setFont(regularFont).setFontSize(8)
                                .setCharacterSpacing(0.5f));
                para.setKeepTogether(false);
                para.setMargin(0);
                cell.add(para);
                table.addCell(cell);
        }

        private void addFieldIpdAligned(com.itextpdf.layout.element.Table table, String label, String value,
                        com.itextpdf.kernel.font.PdfFont regularFont, com.itextpdf.kernel.font.PdfFont boldFont) {
                com.itextpdf.layout.element.Cell cell = new com.itextpdf.layout.element.Cell();
                cell.setBorder(com.itextpdf.layout.borders.Border.NO_BORDER);
                cell.setPadding(2);
                cell.setPaddingLeft(94); // IPD specific padding
                cell.setKeepTogether(false);
                cell.setVerticalAlignment(com.itextpdf.layout.properties.VerticalAlignment.TOP);

                com.itextpdf.layout.element.Paragraph para = new com.itextpdf.layout.element.Paragraph();
                String labelText = label.endsWith(":") ? label.substring(0, label.length() - 1) : label;
                para.add(new com.itextpdf.layout.element.Text(labelText).setFont(boldFont).setBold().setFontSize(8)
                                .setCharacterSpacing(0.5f));
                if (label.endsWith(":")) {
                        para.add(new com.itextpdf.layout.element.Text(":").setFont(regularFont).setFontSize(8)
                                        .setCharacterSpacing(0.5f));
                }
                para.add(new com.itextpdf.layout.element.Text(" " + value).setFont(regularFont).setFontSize(8)
                                .setCharacterSpacing(0.5f));
                para.setKeepTogether(false);
                para.setMargin(0);
                cell.add(para);
                table.addCell(cell);
        }

        private void addFieldInTimeAligned(com.itextpdf.layout.element.Table table, String label, String value,
                        com.itextpdf.kernel.font.PdfFont regularFont, com.itextpdf.kernel.font.PdfFont boldFont) {
                com.itextpdf.layout.element.Cell cell = new com.itextpdf.layout.element.Cell();
                cell.setBorder(com.itextpdf.layout.borders.Border.NO_BORDER);
                cell.setPadding(2);
                cell.setPaddingLeft(14); // IN TIME specific padding
                cell.setKeepTogether(false);
                cell.setVerticalAlignment(com.itextpdf.layout.properties.VerticalAlignment.TOP);

                com.itextpdf.layout.element.Paragraph para = new com.itextpdf.layout.element.Paragraph();
                String labelText = label.endsWith(":") ? label.substring(0, label.length() - 1) : label;
                para.add(new com.itextpdf.layout.element.Text(labelText).setFont(boldFont).setBold().setFontSize(8)
                                .setCharacterSpacing(0.5f));
                if (label.endsWith(":")) {
                        para.add(new com.itextpdf.layout.element.Text(" :").setFont(regularFont).setFontSize(8)
                                        .setCharacterSpacing(0.5f));
                }
                para.add(new com.itextpdf.layout.element.Text(" " + value).setFont(regularFont).setFontSize(8)
                                .setCharacterSpacing(0.5f));
                para.setKeepTogether(false);
                para.setMargin(0);
                cell.add(para);
                table.addCell(cell);
        }

        private void addFieldCenteredWithPadding(com.itextpdf.layout.element.Table table, String label, String value,
                        com.itextpdf.kernel.font.PdfFont regularFont, com.itextpdf.kernel.font.PdfFont boldFont,
                        float leftPadding) {
                com.itextpdf.layout.element.Cell cell = new com.itextpdf.layout.element.Cell();
                cell.setBorder(com.itextpdf.layout.borders.Border.NO_BORDER);
                cell.setPadding(2);
                cell.setPaddingLeft(leftPadding);
                cell.setKeepTogether(false);
                cell.setTextAlignment(com.itextpdf.layout.properties.TextAlignment.CENTER);
                cell.setVerticalAlignment(com.itextpdf.layout.properties.VerticalAlignment.TOP);

                com.itextpdf.layout.element.Paragraph para = new com.itextpdf.layout.element.Paragraph();
                String labelText = label.endsWith(":") ? label.substring(0, label.length() - 1) : label;
                para.add(new com.itextpdf.layout.element.Text(labelText).setFont(boldFont).setBold().setFontSize(8)
                                .setCharacterSpacing(0.5f));
                if (label.endsWith(":")) {
                        para.add(new com.itextpdf.layout.element.Text(":").setFont(regularFont).setFontSize(8)
                                        .setCharacterSpacing(-0.5f));
                }
                para.add(new com.itextpdf.layout.element.Text(" " + value).setFont(regularFont).setFontSize(8)
                                .setCharacterSpacing(0.5f));
                para.setKeepTogether(false);
                para.setMargin(0);
                cell.add(para);
                table.addCell(cell);
        }

        private String getText(Object value) {
                return value != null ? value.toString() : "";
        }

        private String formatDate(LocalDateTime date) {
                if (date == null)
                        return "";
                return date.format(java.time.format.DateTimeFormatter.ofPattern("dd-MM-yyyy"));
        }

        // Helper method for fields with fixed-width labels to align values
        private void addFieldWithFixedLabel(com.itextpdf.layout.element.Table table, String label, String value,
                        com.itextpdf.kernel.font.PdfFont regularFont, com.itextpdf.kernel.font.PdfFont boldFont,
                        float labelWidth) {
                com.itextpdf.layout.element.Cell cell = new com.itextpdf.layout.element.Cell();
                cell.setBorder(com.itextpdf.layout.borders.Border.NO_BORDER);
                cell.setPadding(2);
                cell.setKeepTogether(false);

                // Create a nested table with fixed label width
                com.itextpdf.layout.element.Table nestedTable = new com.itextpdf.layout.element.Table(
                                new float[] { labelWidth, 1 });
                nestedTable.setWidth(com.itextpdf.layout.properties.UnitValue.createPercentValue(100));
                nestedTable.setBorder(com.itextpdf.layout.borders.Border.NO_BORDER); // Remove table borders

                // Label cell (WITHOUT colon)
                com.itextpdf.layout.element.Cell labelCell = new com.itextpdf.layout.element.Cell();
                labelCell.setBorder(com.itextpdf.layout.borders.Border.NO_BORDER);
                labelCell.setPadding(0);
                labelCell.setVerticalAlignment(com.itextpdf.layout.properties.VerticalAlignment.TOP);
                com.itextpdf.layout.element.Paragraph labelPara = new com.itextpdf.layout.element.Paragraph();
                String labelText = label.endsWith(":") ? label.substring(0, label.length() - 1) : label;
                labelPara.add(new com.itextpdf.layout.element.Text(labelText).setFont(boldFont).setBold().setFontSize(8)
                                .setCharacterSpacing(0.5f));
                labelPara.setMargin(0);
                labelCell.add(labelPara);
                nestedTable.addCell(labelCell);

                // Value cell (WITH colon at the start)
                com.itextpdf.layout.element.Cell valueCell = new com.itextpdf.layout.element.Cell();
                valueCell.setBorder(com.itextpdf.layout.borders.Border.NO_BORDER);
                valueCell.setPadding(0);
                valueCell.setPaddingLeft(2);
                valueCell.setVerticalAlignment(com.itextpdf.layout.properties.VerticalAlignment.TOP);
                valueCell.setKeepTogether(false);
                com.itextpdf.layout.element.Paragraph valuePara = new com.itextpdf.layout.element.Paragraph();
                if (label.endsWith(":")) {
                        valuePara.add(new com.itextpdf.layout.element.Text(":").setFont(regularFont).setFontSize(8)
                                        .setCharacterSpacing(-0.5f));
                }
                valuePara.add(new com.itextpdf.layout.element.Text(" " + value).setFont(regularFont).setFontSize(8)
                                .setCharacterSpacing(0.5f));
                valuePara.setMargin(0);
                valuePara.setKeepTogether(false);
                valueCell.add(valuePara);
                nestedTable.addCell(valueCell);

                cell.add(nestedTable);
                table.addCell(cell);
        }

        // ===== HELPER ENDPOINTS FOR TESTING ENCRYPTED APIS =====
        @Autowired
        private org.unidoc.emr.crypto.Crypto crypto;

        @PostMapping("/test/encrypt")
        public org.springframework.http.ResponseEntity<Map<String, Object>> testEncrypt(
                        @RequestBody Map<String, Object> data) throws Exception {
                String jsonData = Json.serialize(data);
                String encrypted = crypto.encrypt(jsonData);
                return org.springframework.http.ResponseEntity.ok(
                                Map.of("encrypted", encrypted, "original", data));
        }

        @PostMapping("/test/decrypt")
        public org.springframework.http.ResponseEntity<Map<String, Object>> testDecrypt(
                        @RequestBody Map<String, String> request) throws Exception {
                String decrypted = crypto.decrypt(request.get("data"));
                return org.springframework.http.ResponseEntity.ok(
                                Map.of("decrypted", decrypted));
        }

        // ===== TEST ENDPOINT (NO ENCRYPTION) - FOR DEVELOPMENT ONLY =====
        @PostMapping("/test/save")
        public org.springframework.http.ResponseEntity<Map<String, Object>> testSaveOtNote(
                        @RequestBody SaveOtNoteRequest request) throws Exception {
                return saveOtNote(request);
        }

        @PostMapping("/test/generate-pdf/{id}")
        public org.springframework.http.ResponseEntity<byte[]> testGeneratePdf(@PathVariable Long id) throws Exception {
                return generateOtNotePdf(new GeneratePdfRequest(id));
        }

        // GET endpoint for easy browser preview
        @org.springframework.web.bind.annotation.GetMapping("/generate-pdf/{id}")
        public org.springframework.http.ResponseEntity<byte[]> generateOtNotePdfGet(@PathVariable Long id)
                        throws Exception {
                return generateOtNotePdf(new GeneratePdfRequest(id));
        }
}
