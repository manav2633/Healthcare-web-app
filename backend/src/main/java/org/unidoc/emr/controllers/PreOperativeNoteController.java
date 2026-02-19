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
import org.unidoc.emr.models.PreOperativeNote;
import org.unidoc.emr.payloads.request.EncryptedRequest;
import org.unidoc.emr.payloads.response.EncryptedResponse;
import org.unidoc.emr.repositories.PreOperativeNoteRepository;
import org.unidoc.emr.utils.Json;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/pre-operative-note")
public class PreOperativeNoteController {

    @Autowired
    private PreOperativeNoteRepository repository;

    public record SavePreOperativeNoteRequest(
            Long id,
            Long patientId,
            Long doctorId,
            Long admissionId,
            String date,
            String name,
            Integer age,
            String sex,
            String ipd,
            String category,
            String surgeon,
            String operationProposed,
            String previousHistoryAllergies,
            String drugTherapy,
            String weight,
            String temp,
            String pulse,
            String bp,
            String spo2,
            String cvs,
            String rs,
            String abd,
            String neuro,
            String airway,
            String neckMovement,
            String teeth,
            String spine,
            String tmJoint,
            String dentures,
            String bloodHb,
            String hct,
            String glucose,
            String bun,
            String creatinine,
            String test,
            String electrolytes,
            String lft,
            String xRayChest,
            String ecg2dEcho,
            String ctScanMriUltrasound,
            String others,
            String asaStatus,
            String anyContraindication,
            String anaesthesiaPlan,
            Boolean reEvaluationDone,
            String reEvaluationDr,
            String reEvaluationSign,
            String reEvaluationDate,
            String reEvaluationTime,
            Boolean specialNotesPremedication,
            Boolean specialNotesNilByMouth,
            Boolean specialNotesConsent,
            Boolean specialNotesHighRiskConsent,
            Boolean specialNotesDeposit,
            String doctorName,
            String signature) {
    }

    @PostMapping("/save")
    public org.springframework.http.ResponseEntity<Map<String, Object>> savePreOperativeNote(
            @Valid @RequestBody SavePreOperativeNoteRequest body) throws Exception {

        PreOperativeNote note;
        if (body.id() != null) {
            note = repository.findById(body.id())
                    .orElseThrow(() -> new RuntimeException("Pre-operative note not found"));
        } else {
            note = new PreOperativeNote();
            note.setCreatedAt(LocalDateTime.now());
        }

        // Patient and Doctor Information
        if (body.patientId() != null)
            note.setPatientId(body.patientId());
        if (body.doctorId() != null)
            note.setDoctorId(body.doctorId());
        if (body.admissionId() != null)
            note.setAdmissionId(body.admissionId());

        // Basic Information
        if (body.date() != null)
            note.setDate(LocalDateTime.parse(body.date()));
        if (body.name() != null)
            note.setName(body.name());
        if (body.age() != null)
            note.setAge(body.age());
        if (body.sex() != null)
            note.setSex(body.sex());
        if (body.ipd() != null)
            note.setIpd(body.ipd());
        if (body.category() != null)
            note.setCategory(body.category());
        if (body.surgeon() != null)
            note.setSurgeon(body.surgeon());
        if (body.operationProposed() != null)
            note.setOperationProposed(body.operationProposed());
        if (body.previousHistoryAllergies() != null)
            note.setPreviousHistoryAllergies(body.previousHistoryAllergies());
        if (body.drugTherapy() != null)
            note.setDrugTherapy(body.drugTherapy());
        if (body.weight() != null)
            note.setWeight(body.weight());

        // Vital Signs
        if (body.temp() != null)
            note.setTemp(body.temp());
        if (body.pulse() != null)
            note.setPulse(body.pulse());
        if (body.bp() != null)
            note.setBp(body.bp());
        if (body.spo2() != null)
            note.setSpo2(body.spo2());
        if (body.cvs() != null)
            note.setCvs(body.cvs());
        if (body.rs() != null)
            note.setRs(body.rs());
        if (body.abd() != null)
            note.setAbd(body.abd());
        if (body.neuro() != null)
            note.setNeuro(body.neuro());
        if (body.airway() != null)
            note.setAirway(body.airway());
        if (body.neckMovement() != null)
            note.setNeckMovement(body.neckMovement());
        if (body.teeth() != null)
            note.setTeeth(body.teeth());
        if (body.spine() != null)
            note.setSpine(body.spine());
        if (body.tmJoint() != null)
            note.setTmJoint(body.tmJoint());
        if (body.dentures() != null)
            note.setDentures(body.dentures());

        // Investigations
        if (body.bloodHb() != null)
            note.setBloodHb(body.bloodHb());
        if (body.hct() != null)
            note.setHct(body.hct());
        if (body.glucose() != null)
            note.setGlucose(body.glucose());
        if (body.bun() != null)
            note.setBun(body.bun());
        if (body.creatinine() != null)
            note.setCreatinine(body.creatinine());
        if (body.test() != null)
            note.setTest(body.test());
        if (body.electrolytes() != null)
            note.setElectrolytes(body.electrolytes());
        if (body.lft() != null)
            note.setLft(body.lft());
        if (body.xRayChest() != null)
            note.setxRayChest(body.xRayChest());
        if (body.ecg2dEcho() != null)
            note.setEcg2dEcho(body.ecg2dEcho());
        if (body.ctScanMriUltrasound() != null)
            note.setCtScanMriUltrasound(body.ctScanMriUltrasound());
        if (body.others() != null)
            note.setOthers(body.others());

        // ASA Status and Anaesthesia
        if (body.asaStatus() != null)
            note.setAsaStatus(body.asaStatus());
        if (body.anyContraindication() != null)
            note.setAnyContraindication(body.anyContraindication());
        if (body.anaesthesiaPlan() != null)
            note.setAnaesthesiaPlan(body.anaesthesiaPlan());

        // Re-evaluation
        if (body.reEvaluationDone() != null)
            note.setReEvaluationDone(body.reEvaluationDone());
        if (body.reEvaluationDr() != null)
            note.setReEvaluationDr(body.reEvaluationDr());
        if (body.reEvaluationSign() != null)
            note.setReEvaluationSign(body.reEvaluationSign());
        if (body.reEvaluationDate() != null)
            note.setReEvaluationDate(LocalDateTime.parse(body.reEvaluationDate()));
        if (body.reEvaluationTime() != null)
            note.setReEvaluationTime(body.reEvaluationTime());

        // Special Notes
        if (body.specialNotesPremedication() != null)
            note.setSpecialNotesPremedication(body.specialNotesPremedication());
        if (body.specialNotesNilByMouth() != null)
            note.setSpecialNotesNilByMouth(body.specialNotesNilByMouth());
        if (body.specialNotesConsent() != null)
            note.setSpecialNotesConsent(body.specialNotesConsent());
        if (body.specialNotesHighRiskConsent() != null)
            note.setSpecialNotesHighRiskConsent(body.specialNotesHighRiskConsent());
        if (body.specialNotesDeposit() != null)
            note.setSpecialNotesDeposit(body.specialNotesDeposit());

        // Doctor Information
        if (body.doctorName() != null)
            note.setDoctorName(body.doctorName());
        if (body.signature() != null)
            note.setSignature(body.signature());

        note.setUpdatedAt(LocalDateTime.now());
        note = repository.save(note);

        return org.springframework.http.ResponseEntity.ok(Map.of("success", true, "data", note));
    }

    public record GetPreOperativeNoteRequest(Long id) {
    }

    @PostMapping("/get")
    public EncryptedResponse getPreOperativeNote(@Valid @RequestBody EncryptedRequest req) throws Exception {
        var body = Json.deserialize(GetPreOperativeNoteRequest.class, req.data());

        PreOperativeNote note = repository.findById(body.id())
                .orElseThrow(() -> new RuntimeException("Pre-operative note not found"));

        return new EncryptedResponse(Map.of("success", true, "data", note));
    }

    public record GetByPatientRequest(Long patientId) {
    }

    @PostMapping("/get-by-patient")
    public EncryptedResponse getPreOperativeNotesByPatient(@Valid @RequestBody EncryptedRequest req)
            throws Exception {
        var body = Json.deserialize(GetByPatientRequest.class, req.data());

        List<PreOperativeNote> notes = repository.findByPatientIdOrderByCreatedAtDesc(body.patientId());

        return new EncryptedResponse(Map.of("success", true, "data", notes));
    }

    public record GetByAdmissionRequest(Long admissionId) {
    }

    @PostMapping("/get-by-admission")
    public EncryptedResponse getPreOperativeNotesByAdmission(@Valid @RequestBody EncryptedRequest req)
            throws Exception {
        var body = Json.deserialize(GetByAdmissionRequest.class, req.data());

        List<PreOperativeNote> notes = repository.findByAdmissionIdOrderByCreatedAtDesc(body.admissionId());

        return new EncryptedResponse(Map.of("success", true, "data", notes));
    }

    public record DeletePreOperativeNoteRequest(Long id) {
    }

    @PostMapping("/delete")
    public EncryptedResponse deletePreOperativeNote(@Valid @RequestBody EncryptedRequest req) throws Exception {
        var body = Json.deserialize(DeletePreOperativeNoteRequest.class, req.data());

        PreOperativeNote note = repository.findById(body.id())
                .orElseThrow(() -> new RuntimeException("Pre-operative note not found"));

        repository.delete(note);

        return new EncryptedResponse(Map.of("success", true, "message", "Pre-operative note deleted successfully"));
    }

    public record GeneratePdfRequest(Long id) {
    }

    @PostMapping("/generate-pdf")
    public org.springframework.http.ResponseEntity<byte[]> generatePreOperativeNotePdf(
            @Valid @RequestBody GeneratePdfRequest body) throws Exception {

        PreOperativeNote note = repository.findById(body.id())
                .orElseThrow(() -> new RuntimeException("Pre-operative note not found"));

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

            // Title with underline
            com.itextpdf.layout.element.Paragraph title = new com.itextpdf.layout.element.Paragraph(
                    "PRE-OPERATIVE ANAESTHETIC ASSESSMENT")
                    .setFont(helveticaBold)
                    .setFontSize(12)
                    .setCharacterSpacing(1.5f)
                    .setTextAlignment(com.itextpdf.layout.properties.TextAlignment.CENTER)
                    .setBold()
                    .setMarginTop(45)
                    .setMarginBottom(15);
            document.add(title);

            // Add line separator
            // com.itextpdf.layout.element.LineSeparator ls = new
            // com.itextpdf.layout.element.LineSeparator(
            // new com.itextpdf.kernel.pdf.canvas.draw.SolidLine());
            // document.add(ls);
            // document.add(new
            // com.itextpdf.layout.element.Paragraph("\n").setMarginTop(0).setMarginBottom(5));

            // Patient Information - Row 1: NAME and DATE
            com.itextpdf.layout.element.Table row1 = new com.itextpdf.layout.element.Table(
                    com.itextpdf.layout.properties.UnitValue.createPercentArray(new float[] { 1, 1 }));
            row1.setWidth(com.itextpdf.layout.properties.UnitValue.createPercentValue(100));
            addUnderlinedFieldWith3Spaces(row1, "NAME:", getText(note.getName()), helvetica, helveticaBold);
            addUnderlinedFieldWith10Spaces(row1, "DATE:", formatDate(note.getDate()), helvetica, helveticaBold);
            document.add(row1);

            // Patient Information - Row 2: AGE/SEX and IPD (IPD under DATE)
            com.itextpdf.layout.element.Table row2 = new com.itextpdf.layout.element.Table(
                    com.itextpdf.layout.properties.UnitValue.createPercentArray(new float[] { 1, 1 }));
            row2.setWidth(com.itextpdf.layout.properties.UnitValue.createPercentValue(100));
            String ageSexValue = getText(note.getAge()) + "/" + getText(note.getSex());
            addUnderlinedFieldWith2Spaces(row2, "AGE/SEX", ageSexValue, helvetica, helveticaBold);
            addUnderlinedFieldWith15Spaces(row2, "IPD", getText(note.getIpd()), helvetica, helveticaBold);
            document.add(row2);

            // Row 3: SURGEON and CATEGORY (aligned together)
            com.itextpdf.layout.element.Table row3 = new com.itextpdf.layout.element.Table(
                    com.itextpdf.layout.properties.UnitValue.createPercentArray(new float[] { 1, 1 }));
            row3.setWidth(com.itextpdf.layout.properties.UnitValue.createPercentValue(100));
            addUnderlinedField(row3, "SURGEON:", getText(note.getSurgeon()), helvetica, helveticaBold);
            addUnderlinedField(row3, "CATEGORY:", getText(note.getCategory()), helvetica, helveticaBold);
            document.add(row3);

            // Row 4: OPERATION/PROPOSED (full width)
            com.itextpdf.layout.element.Table row4 = new com.itextpdf.layout.element.Table(1);
            row4.setWidth(com.itextpdf.layout.properties.UnitValue.createPercentValue(100));
            addUnderlinedField(row4, "OPERATION/PROPOSED:", getText(note.getOperationProposed()), helvetica,
                    helveticaBold);
            document.add(row4);

            // Previous History/Allergies (3 lines)
            addMultilineFieldWithLines(document, "PREVIOUS HISTORY/ALLERGIES:",
                    getText(note.getPreviousHistoryAllergies()), helvetica, helveticaBold, 3);

            // Drug Therapy (Full Width)
            com.itextpdf.layout.element.Table drugRow = new com.itextpdf.layout.element.Table(1);
            drugRow.setWidth(com.itextpdf.layout.properties.UnitValue.createPercentValue(100));
            addUnderlinedField(drugRow, "DRUG THERAPY:", getText(note.getDrugTherapy()), helvetica, helveticaBold);
            document.add(drugRow);

            // Vital Signs - inline with values
            com.itextpdf.layout.element.Table vitals1 = new com.itextpdf.layout.element.Table(
                    com.itextpdf.layout.properties.UnitValue.createPercentArray(new float[] { 1.5f, 1, 1, 1, 1, 1 }));
            vitals1.setWidth(com.itextpdf.layout.properties.UnitValue.createPercentValue(100));

            // Add VITAL SIGNS label as first cell
            addUnderlinedField(vitals1, "VITAL SIGNS:", getText(note.getTemp()), helvetica, helveticaBold);
            addUnderlinedField(vitals1, "TEMP:", getText(note.getTemp()), helvetica, helveticaBold);
            addUnderlinedField(vitals1, "PULSE:", getText(note.getPulse()), helvetica, helveticaBold);
            addUnderlinedField(vitals1, "BP:", getText(note.getBp()), helvetica, helveticaBold);
            addUnderlinedField(vitals1, "SPO2:", getText(note.getSpo2()), helvetica, helveticaBold);
            addUnderlinedField(vitals1, "WEIGHT:", getText(note.getWeight()), helvetica, helveticaBold);
            document.add(vitals1);

            // CVS - separate line
            com.itextpdf.layout.element.Table cvsRow = new com.itextpdf.layout.element.Table(1);
            cvsRow.setWidth(com.itextpdf.layout.properties.UnitValue.createPercentValue(100));
            addUnderlinedField(cvsRow, "CVS:", getText(note.getCvs()), helvetica, helveticaBold);
            document.add(cvsRow);

            // RS - separate line
            com.itextpdf.layout.element.Table rsRow = new com.itextpdf.layout.element.Table(1);
            rsRow.setWidth(com.itextpdf.layout.properties.UnitValue.createPercentValue(100));
            addUnderlinedField(rsRow, "RS:", getText(note.getRs()), helvetica, helveticaBold);
            document.add(rsRow);

            // Abd - separate line
            com.itextpdf.layout.element.Table abdRow = new com.itextpdf.layout.element.Table(1);
            abdRow.setWidth(com.itextpdf.layout.properties.UnitValue.createPercentValue(100));
            addUnderlinedField(abdRow, "Abd:", getText(note.getAbd()), helvetica, helveticaBold);
            document.add(abdRow);

            // Physical Examination Row 1: NEURO, SPINE, TM JOINT
            com.itextpdf.layout.element.Table physical1 = new com.itextpdf.layout.element.Table(
                    com.itextpdf.layout.properties.UnitValue.createPercentArray(new float[] { 1, 1, 1 }));
            physical1.setWidth(com.itextpdf.layout.properties.UnitValue.createPercentValue(100));
            addUnderlinedField(physical1, "NEURO:", getText(note.getNeuro()), helvetica, helveticaBold);
            addUnderlinedField(physical1, "SPINE:", getText(note.getSpine()), helvetica, helveticaBold);
            addUnderlinedField(physical1, "", "", helvetica, helveticaBold); // Empty cell
            document.add(physical1);

            // Physical Examination Row 2: AIRWAY, NECK MOVEMENT (under SPINE)
            com.itextpdf.layout.element.Table physical2Row = new com.itextpdf.layout.element.Table(
                    com.itextpdf.layout.properties.UnitValue.createPercentArray(new float[] { 1, 1, 1 }));
            physical2Row.setWidth(com.itextpdf.layout.properties.UnitValue.createPercentValue(100));
            addUnderlinedField(physical2Row, "AIRWAY:", getText(note.getAirway()), helvetica, helveticaBold);
            addUnderlinedField(physical2Row, "NECK MOVEMENT:", getText(note.getNeckMovement()), helvetica,
                    helveticaBold);
            addUnderlinedField(physical2Row, "TM JOINT:", getText(note.getTmJoint()), helvetica, helveticaBold);
            document.add(physical2Row);

            // Physical Examination Row 3: TEETH, DENTURES (under NECK MOVEMENT)
            com.itextpdf.layout.element.Table physical3 = new com.itextpdf.layout.element.Table(
                    com.itextpdf.layout.properties.UnitValue.createPercentArray(new float[] { 1, 1, 1 }));
            physical3.setWidth(com.itextpdf.layout.properties.UnitValue.createPercentValue(100));
            addUnderlinedField(physical3, "TEETH:", getText(note.getTeeth()), helvetica, helveticaBold);
            addUnderlinedField(physical3, "DENTURES:", getText(note.getDentures()), helvetica, helveticaBold);
            addUnderlinedField(physical3, "", "", helvetica, helveticaBold); // Empty cell
            document.add(physical3);

            // INVESTIGATIONS Header (Centered)
            document.add(new com.itextpdf.layout.element.Paragraph("INVESTIGATIONS")
                    .setFont(helveticaBold)
                    .setFontSize(8)
                    .setCharacterSpacing(1f)
                    .setBold()
                    .setTextAlignment(com.itextpdf.layout.properties.TextAlignment.CENTER)
                    .setMarginTop(10)
                    .setMarginBottom(5));

            // Investigations Row 1: BLOOD HB, HCT, GLUCOSE, BUN, CREATININE
            com.itextpdf.layout.element.Table inv1 = new com.itextpdf.layout.element.Table(
                    com.itextpdf.layout.properties.UnitValue.createPercentArray(new float[] { 1, 1, 1, 1, 1 }));
            inv1.setWidth(com.itextpdf.layout.properties.UnitValue.createPercentValue(100));
            addUnderlinedField(inv1, "BLOOD HB:", getText(note.getBloodHb()), helvetica, helveticaBold);
            addUnderlinedField(inv1, "HCT:", getText(note.getHct()), helvetica, helveticaBold);
            addUnderlinedField(inv1, "GLUCOSE:", getText(note.getGlucose()), helvetica, helveticaBold);
            addUnderlinedField(inv1, "BUN:", getText(note.getBun()), helvetica, helveticaBold);
            addUnderlinedField(inv1, "CREATININE:", getText(note.getCreatinine()), helvetica, helveticaBold);
            document.add(inv1);

            // Investigations Row 2: TEST (full width)
            com.itextpdf.layout.element.Table inv2 = new com.itextpdf.layout.element.Table(1);
            inv2.setWidth(com.itextpdf.layout.properties.UnitValue.createPercentValue(100));
            addUnderlinedField(inv2, "TEST:", getText(note.getTest()), helvetica, helveticaBold);
            document.add(inv2);

            // Investigations Row 3: ELECTROLYTES, LFT
            com.itextpdf.layout.element.Table inv2b = new com.itextpdf.layout.element.Table(
                    com.itextpdf.layout.properties.UnitValue.createPercentArray(new float[] { 1, 1 }));
            inv2b.setWidth(com.itextpdf.layout.properties.UnitValue.createPercentValue(100));
            addUnderlinedField(inv2b, "ELECTROLYTES:", getText(note.getElectrolytes()), helvetica, helveticaBold);
            addUnderlinedField(inv2b, "LFT:", getText(note.getLft()), helvetica, helveticaBold);
            document.add(inv2b);

            // Investigations Row 4: X-RAY CHEST (full width)
            com.itextpdf.layout.element.Table inv3 = new com.itextpdf.layout.element.Table(1);
            inv3.setWidth(com.itextpdf.layout.properties.UnitValue.createPercentValue(100));
            addUnderlinedField(inv3, "X-RAY CHEST:", getText(note.getxRayChest()), helvetica, helveticaBold);
            document.add(inv3);

            // Investigations Row 5: ECG/2D/ECHO (full width)
            com.itextpdf.layout.element.Table inv3b = new com.itextpdf.layout.element.Table(1);
            inv3b.setWidth(com.itextpdf.layout.properties.UnitValue.createPercentValue(100));
            addUnderlinedField(inv3b, "ECG/2D/ECHO:", getText(note.getEcg2dEcho()), helvetica, helveticaBold);
            document.add(inv3b);

            // Investigations Row 6: CT SCAN/MRI/ULTRASOUND (full width)
            com.itextpdf.layout.element.Table inv4 = new com.itextpdf.layout.element.Table(1);
            inv4.setWidth(com.itextpdf.layout.properties.UnitValue.createPercentValue(100));
            addUnderlinedField(inv4, "CT SCAN/ MRI/ ULTRASOUND:", getText(note.getCtScanMriUltrasound()), helvetica,
                    helveticaBold);
            document.add(inv4);

            // Investigations Row 7: OTHERS (2 lines)
            addMultilineFieldWithLines(document, "OTHERS:", getText(note.getOthers()), helvetica, helveticaBold, 2);

            // ASA Status
            com.itextpdf.layout.element.Table asaRow = new com.itextpdf.layout.element.Table(1);
            asaRow.setWidth(com.itextpdf.layout.properties.UnitValue.createPercentValue(100));
            asaRow.setMarginTop(0);
            addUnderlinedField(asaRow, "ASA STATUS - 1 2 3 4 5 E:", getText(note.getAsaStatus()), helvetica,
                    helveticaBold);
            document.add(asaRow);

            // Contraindication
            addMultilineField(document, "ANY CONTRAINDICATION?:", getText(note.getAnyContraindication()), helvetica,
                    helveticaBold);

            // Anaesthesia Plan
            com.itextpdf.layout.element.Table anaesthesiaRow = new com.itextpdf.layout.element.Table(1);
            anaesthesiaRow.setWidth(com.itextpdf.layout.properties.UnitValue.createPercentValue(100));
            addUnderlinedField(anaesthesiaRow,
                    "ANAESTHESIA PLAN (GENERAL/ SPINAL/ EPIDURAL/ LOCAL/ BLOCK/ SEDATION/ MAC):",
                    getText(note.getAnaesthesiaPlan()), helvetica, helveticaBold);
            document.add(anaesthesiaRow);

            // Bottom Section - Using nested table approach for independent heights
            // Create outer wrapper table
            com.itextpdf.layout.element.Table wrapperTable = new com.itextpdf.layout.element.Table(
                    com.itextpdf.layout.properties.UnitValue.createPercentArray(new float[] { 1, 3 }));
            wrapperTable.setWidth(com.itextpdf.layout.properties.UnitValue.createPercentValue(100));
            wrapperTable.setMarginTop(15);

            // LEFT CELL - Re-evaluation Section
            com.itextpdf.layout.element.Cell leftWrapperCell = new com.itextpdf.layout.element.Cell();
            leftWrapperCell.setBorder(com.itextpdf.layout.borders.Border.NO_BORDER);
            leftWrapperCell.setPadding(0);

            // Create Re-evaluation box as a separate table
            com.itextpdf.layout.element.Table reEvalTable = new com.itextpdf.layout.element.Table(1);
            reEvalTable.setWidth(com.itextpdf.layout.properties.UnitValue.createPercentValue(100));

            com.itextpdf.layout.element.Cell reEvalCell = new com.itextpdf.layout.element.Cell();
            reEvalCell.setBorder(new com.itextpdf.layout.borders.SolidBorder(1));
            reEvalCell.setPadding(5);
            reEvalCell.setPaddingBottom(3);
            reEvalCell.setHeight(95); // Fixed height
            reEvalCell.add(new com.itextpdf.layout.element.Paragraph("Re-Evaluation done")
                    .setFont(helveticaBold)
                    .setFontSize(9)
                    .setPaddingBottom(5)
                    .setMarginBottom(0)
                    .setBold());
            reEvalCell.add(new com.itextpdf.layout.element.Paragraph("Dr:")
                    .setFont(helvetica)
                    .setPaddingBottom(5)
                    .setMarginBottom(0)
                    .setFontSize(9));
            reEvalCell.add(new com.itextpdf.layout.element.Paragraph("Sign:")
                    .setFont(helvetica)
                    .setPaddingBottom(5)
                    .setMarginBottom(0)
                    .setFontSize(9));
            reEvalCell.add(new com.itextpdf.layout.element.Paragraph("Date:        Time:")
                    .setFont(helvetica)
                    .setFontSize(9)
                    .setMarginBottom(0)
                    .setPaddingBottom(0));
            reEvalTable.addCell(reEvalCell);
            leftWrapperCell.add(reEvalTable);
            wrapperTable.addCell(leftWrapperCell);

            // RIGHT CELL - Special Notes Section
            com.itextpdf.layout.element.Cell rightWrapperCell = new com.itextpdf.layout.element.Cell();
            rightWrapperCell.setBorder(com.itextpdf.layout.borders.Border.NO_BORDER);
            rightWrapperCell.setPadding(0);
            rightWrapperCell.setPaddingLeft(30);
            rightWrapperCell.setPaddingTop(10);
            rightWrapperCell.setVerticalAlignment(com.itextpdf.layout.properties.VerticalAlignment.TOP);

            rightWrapperCell.add(new com.itextpdf.layout.element.Paragraph("SPECIAL NOTES")
                    .setFont(helvetica)
                    .setFontSize(9));
            rightWrapperCell.add(new com.itextpdf.layout.element.Paragraph(
                    getCheckbox(note.getSpecialNotesPremedication()) + " PREMEDICATION")
                    .setFont(helvetica)
                    .setFontSize(9));
            rightWrapperCell.add(new com.itextpdf.layout.element.Paragraph(
                    getCheckbox(note.getSpecialNotesNilByMouth()) + " NIL BY MOUTH")
                    .setFont(helvetica)
                    .setFontSize(9));
            rightWrapperCell.add(new com.itextpdf.layout.element.Paragraph(
                    getCheckbox(note.getSpecialNotesConsent()) + " CONSENT/ HIGH RISK CONSENT")
                    .setFont(helvetica)
                    .setFontSize(9));
            rightWrapperCell.add(new com.itextpdf.layout.element.Paragraph(
                    getCheckbox(note.getSpecialNotesDeposit()) + " DEPOSIT")
                    .setFont(helvetica)
                    .setFontSize(9));

            // Add Dr's Name and Signature with underlines above
            com.itextpdf.layout.element.Table signatureInnerTable = new com.itextpdf.layout.element.Table(
                    com.itextpdf.layout.properties.UnitValue.createPercentArray(new float[] { 1, 0.2f, 1 }));
            signatureInnerTable.setWidth(com.itextpdf.layout.properties.UnitValue.createPercentValue(100));
            signatureInnerTable.setMarginTop(25);

            // Dr's Name column
            com.itextpdf.layout.element.Cell drNameCell = new com.itextpdf.layout.element.Cell();
            drNameCell.setBorder(com.itextpdf.layout.borders.Border.NO_BORDER);
            drNameCell.setBorderTop(new com.itextpdf.layout.borders.SolidBorder(0.5f));
            drNameCell.setPadding(2);
            drNameCell.add(new com.itextpdf.layout.element.Paragraph("Dr's Name")
                    .setFont(helvetica)
                    .setBold()
                    .setFontSize(9)
                    .setTextAlignment(com.itextpdf.layout.properties.TextAlignment.CENTER));
            signatureInnerTable.addCell(drNameCell);

            // Spacer column (no border)
            com.itextpdf.layout.element.Cell spacerCell = new com.itextpdf.layout.element.Cell();
            spacerCell.setBorder(com.itextpdf.layout.borders.Border.NO_BORDER);
            signatureInnerTable.addCell(spacerCell);

            // Signature column
            com.itextpdf.layout.element.Cell signatureCell = new com.itextpdf.layout.element.Cell();
            signatureCell.setBorder(com.itextpdf.layout.borders.Border.NO_BORDER);
            signatureCell.setBorderTop(new com.itextpdf.layout.borders.SolidBorder(0.5f));
            signatureCell.setPadding(2);
            signatureCell.add(new com.itextpdf.layout.element.Paragraph("Signature")
                    .setFont(helvetica)
                    .setFontSize(9)
                    .setBold()
                    .setTextAlignment(com.itextpdf.layout.properties.TextAlignment.CENTER));
            signatureInnerTable.addCell(signatureCell);

            rightWrapperCell.add(signatureInnerTable);
            wrapperTable.addCell(rightWrapperCell);

            document.add(wrapperTable);

            document.close();

            return org.springframework.http.ResponseEntity.ok()
                    .header(org.springframework.http.HttpHeaders.CONTENT_DISPOSITION,
                            "attachment; filename=pre_operative_anaesthetic_assessment.pdf")
                    .contentType(org.springframework.http.MediaType.APPLICATION_PDF)
                    .body(baos.toByteArray());

        } catch (Exception e) {
            e.printStackTrace();
            throw new RuntimeException("Failed to generate PDF: " + e.getMessage());
        }
    }

    // Helper methods for PDF generation
    private void addUnderlinedField(com.itextpdf.layout.element.Table table, String label, String value,
            com.itextpdf.kernel.font.PdfFont regularFont, com.itextpdf.kernel.font.PdfFont boldFont) {
        com.itextpdf.layout.element.Cell cell = new com.itextpdf.layout.element.Cell();
        cell.setBorder(com.itextpdf.layout.borders.Border.NO_BORDER);
        cell.setPadding(2);
        cell.setKeepTogether(false); // Allow content to wrap if needed

        com.itextpdf.layout.element.Paragraph para = new com.itextpdf.layout.element.Paragraph();
        // Remove colon from label if present
        String labelText = label.endsWith(":") ? label.substring(0, label.length() - 1) : label;
        para.add(new com.itextpdf.layout.element.Text(labelText).setFont(boldFont).setBold().setFontSize(8)
                .setCharacterSpacing(0.5f));
        // Add colon in regular font if original label had it
        if (label.endsWith(":")) {
            para.add(new com.itextpdf.layout.element.Text(":").setFont(regularFont).setFontSize(8)
                    .setCharacterSpacing(0.5f));
        }
        para.add(new com.itextpdf.layout.element.Text(" " + value).setFont(regularFont).setFontSize(8)
                .setCharacterSpacing(0.5f));
        para.setKeepTogether(false); // Allow text to wrap to next line
        cell.add(para);
        table.addCell(cell);
    }

    // Helper method with 2 spaces between label and value
    private void addUnderlinedFieldWith2Spaces(com.itextpdf.layout.element.Table table, String label, String value,
            com.itextpdf.kernel.font.PdfFont regularFont, com.itextpdf.kernel.font.PdfFont boldFont) {
        com.itextpdf.layout.element.Cell cell = new com.itextpdf.layout.element.Cell();
        cell.setBorder(com.itextpdf.layout.borders.Border.NO_BORDER);
        cell.setPadding(2);
        cell.setKeepTogether(false); // Allow content to wrap if needed

        com.itextpdf.layout.element.Paragraph para = new com.itextpdf.layout.element.Paragraph();
        para.add(new com.itextpdf.layout.element.Text(label).setFont(boldFont).setBold().setFontSize(8)
                .setCharacterSpacing(0.5f));
        // Colon in regular font
        para.add(new com.itextpdf.layout.element.Text(" : ").setFont(regularFont).setFontSize(8)
                .setCharacterSpacing(0.5f));
        para.add(new com.itextpdf.layout.element.Text(value).setFont(regularFont).setFontSize(8)
                .setCharacterSpacing(0.5f));
        para.setKeepTogether(false); // Allow text to wrap to next line
        cell.add(para);
        table.addCell(cell);
    }

    // Helper method with 3 spaces between label and value
    private void addUnderlinedFieldWith3Spaces(com.itextpdf.layout.element.Table table, String label, String value,
            com.itextpdf.kernel.font.PdfFont regularFont, com.itextpdf.kernel.font.PdfFont boldFont) {
        com.itextpdf.layout.element.Cell cell = new com.itextpdf.layout.element.Cell();
        cell.setBorder(com.itextpdf.layout.borders.Border.NO_BORDER);
        cell.setPadding(2);
        cell.setKeepTogether(false); // Allow content to wrap if needed

        com.itextpdf.layout.element.Paragraph para = new com.itextpdf.layout.element.Paragraph();
        // Remove colon from label if present
        String labelText = label.endsWith(":") ? label.substring(0, label.length() - 1) : label;
        para.add(new com.itextpdf.layout.element.Text(labelText).setFont(boldFont).setBold().setFontSize(8)
                .setCharacterSpacing(0.5f));
        // Colon in regular font
        para.add(new com.itextpdf.layout.element.Text("      : ").setFont(regularFont).setFontSize(8)
                .setCharacterSpacing(0.5f));
        para.add(new com.itextpdf.layout.element.Text(value).setFont(regularFont).setFontSize(8)
                .setCharacterSpacing(0.5f));
        para.setKeepTogether(false); // Allow text to wrap to next line
        cell.add(para);
        table.addCell(cell);
    }

    // Helper method with 10 spaces between label and value
    private void addUnderlinedFieldWith10Spaces(com.itextpdf.layout.element.Table table, String label, String value,
            com.itextpdf.kernel.font.PdfFont regularFont, com.itextpdf.kernel.font.PdfFont boldFont) {
        com.itextpdf.layout.element.Cell cell = new com.itextpdf.layout.element.Cell();
        cell.setBorder(com.itextpdf.layout.borders.Border.NO_BORDER);
        cell.setPadding(2);
        cell.setKeepTogether(false); // Allow content to wrap if needed

        com.itextpdf.layout.element.Paragraph para = new com.itextpdf.layout.element.Paragraph();
        // Remove colon from label if present
        String labelText = label.endsWith(":") ? label.substring(0, label.length() - 1) : label;
        para.add(new com.itextpdf.layout.element.Text(labelText).setFont(boldFont).setBold().setFontSize(8)
                .setCharacterSpacing(0.5f));
        // Colon in regular font
        para.add(new com.itextpdf.layout.element.Text("        : ").setFont(regularFont).setFontSize(8)
                .setCharacterSpacing(0.5f));
        para.add(new com.itextpdf.layout.element.Text(value).setFont(regularFont).setFontSize(8)
                .setCharacterSpacing(0.5f));
        para.setKeepTogether(false); // Allow text to wrap to next line
        cell.add(para);
        table.addCell(cell);
    }

    // Helper method with 15 spaces between label and value
    private void addUnderlinedFieldWith15Spaces(com.itextpdf.layout.element.Table table, String label, String value,
            com.itextpdf.kernel.font.PdfFont regularFont, com.itextpdf.kernel.font.PdfFont boldFont) {
        com.itextpdf.layout.element.Cell cell = new com.itextpdf.layout.element.Cell();
        cell.setBorder(com.itextpdf.layout.borders.Border.NO_BORDER);
        cell.setPadding(2);
        cell.setKeepTogether(false); // Allow content to wrap if needed

        com.itextpdf.layout.element.Paragraph para = new com.itextpdf.layout.element.Paragraph();
        para.add(new com.itextpdf.layout.element.Text(label).setFont(boldFont).setBold().setFontSize(8)
                .setCharacterSpacing(0.5f));
        // Colon in regular font
        para.add(new com.itextpdf.layout.element.Text("             :  ").setFont(regularFont).setFontSize(8)
                .setCharacterSpacing(0.5f));
        para.add(new com.itextpdf.layout.element.Text(value).setFont(regularFont).setFontSize(8)
                .setCharacterSpacing(0.5f));
        para.setKeepTogether(false); // Allow text to wrap to next line
        cell.add(para);
        table.addCell(cell);
    }

    private void addMultilineField(com.itextpdf.layout.Document document, String label, String value,
            com.itextpdf.kernel.font.PdfFont regularFont, com.itextpdf.kernel.font.PdfFont boldFont) {
        com.itextpdf.layout.element.Paragraph para = new com.itextpdf.layout.element.Paragraph();
        // Remove colon from label if present
        String labelText = label.endsWith(":") ? label.substring(0, label.length() - 1) : label;
        para.add(new com.itextpdf.layout.element.Text(labelText).setFont(boldFont).setBold().setFontSize(8)
                .setCharacterSpacing(0.5f));
        // Add colon in regular font if original label had it
        if (label.endsWith(":")) {
            para.add(new com.itextpdf.layout.element.Text(":").setFont(regularFont).setFontSize(8)
                    .setCharacterSpacing(0.5f));
        }
        para.add(new com.itextpdf.layout.element.Text(" " + value).setFont(regularFont).setFontSize(8)
                .setCharacterSpacing(0.5f));
        para.setMarginBottom(5);
        para.setMarginLeft(1.9f); // Add left margin to shift to the right
        para.setKeepTogether(false); // Allow text to wrap to next line
        document.add(para);
    }

    private void addMultilineFieldWithLines(com.itextpdf.layout.Document document, String label, String value,
            com.itextpdf.kernel.font.PdfFont regularFont, com.itextpdf.kernel.font.PdfFont boldFont, int numLines) {
        // Add label
        com.itextpdf.layout.element.Paragraph labelPara = new com.itextpdf.layout.element.Paragraph();
        // Remove colon from label if present
        String labelText = label.endsWith(":") ? label.substring(0, label.length() - 1) : label;
        labelPara.add(new com.itextpdf.layout.element.Text(labelText).setFont(boldFont).setBold().setFontSize(8)
                .setCharacterSpacing(0.5f));
        // Add colon in regular font if original label had it
        if (label.endsWith(":")) {
            labelPara.add(new com.itextpdf.layout.element.Text(":").setFont(regularFont).setFontSize(8)
                    .setCharacterSpacing(0.5f));
        }
        labelPara.add(new com.itextpdf.layout.element.Text(" " + value).setFont(regularFont).setFontSize(8)
                .setCharacterSpacing(0.5f));
        labelPara.setMarginBottom(0);
        labelPara.setMarginTop(0);
        labelPara.setMarginLeft(1.9f); // Add left margin to shift to the right
        labelPara.setKeepTogether(false); // Allow text to wrap to next line
        document.add(labelPara);

        // Add additional blank lines with minimal spacing
        for (int i = 1; i < numLines; i++) {
            com.itextpdf.layout.element.Paragraph blankLine = new com.itextpdf.layout.element.Paragraph(" ");
            blankLine.setMarginBottom(0);
            blankLine.setMarginTop(0);
            blankLine.setMinHeight(10);
            blankLine.setKeepTogether(false);
            document.add(blankLine);
        }
    }

    private String formatDate(Object dateObj) {
        if (dateObj == null)
            return "";
        if (dateObj instanceof LocalDateTime) {
            LocalDateTime date = (LocalDateTime) dateObj;
            return date.format(java.time.format.DateTimeFormatter.ofPattern("dd/MM/yyyy"));
        }
        return dateObj.toString();
    }

    private String getCheckbox(Boolean value) {
        return (value != null && value) ? "☑" : "☐";
    }

    private void addFormField(com.itextpdf.layout.element.Table table, String label, String value,
            com.itextpdf.kernel.font.PdfFont font) {
        com.itextpdf.layout.element.Cell cell = new com.itextpdf.layout.element.Cell();
        cell.setBorder(com.itextpdf.layout.borders.Border.NO_BORDER);
        cell.setPadding(2);
        cell.setKeepTogether(false); // Allow content to wrap if needed

        com.itextpdf.layout.element.Paragraph para = new com.itextpdf.layout.element.Paragraph();
        // Remove colon from label if present
        String labelText = label.endsWith(":") ? label.substring(0, label.length() - 1) : label;
        para.add(new com.itextpdf.layout.element.Text(labelText).setFont(font).setBold().setFontSize(8)
                .setCharacterSpacing(0.5f));
        // Add colon in regular font if original label had it
        if (label.endsWith(":")) {
            para.add(new com.itextpdf.layout.element.Text(":").setFont(font).setFontSize(8)
                    .setCharacterSpacing(0.5f));
        }
        para.add(new com.itextpdf.layout.element.Text(" " + value).setFontSize(8).setCharacterSpacing(0.5f));
        para.setKeepTogether(false); // Allow text to wrap to next line
        cell.add(para);
        table.addCell(cell);
    }

    private void addLabelValueRow(com.itextpdf.layout.Document document, String label, String value,
            com.itextpdf.kernel.font.PdfFont font) {
        com.itextpdf.layout.element.Paragraph para = new com.itextpdf.layout.element.Paragraph();
        // Remove colon from label if present
        String labelText = label.endsWith(":") ? label.substring(0, label.length() - 1) : label;
        para.add(new com.itextpdf.layout.element.Text(labelText).setFont(font).setBold().setFontSize(8)
                .setCharacterSpacing(0.5f));
        // Add colon in regular font if original label had it
        if (label.endsWith(":")) {
            para.add(new com.itextpdf.layout.element.Text(":").setFont(font).setFontSize(8)
                    .setCharacterSpacing(0.5f));
        }
        para.add(new com.itextpdf.layout.element.Text(" " + value).setFontSize(8).setCharacterSpacing(0.5f));
        para.setKeepTogether(false); // Allow text to wrap to next line
        document.add(para);
    }

    private String getText(Object value) {
        return value != null ? value.toString() : "";
    }

    // ===== TEST ENDPOINT (NO ENCRYPTION) - FOR DEVELOPMENT ONLY =====
    @PostMapping("/test/save")
    public org.springframework.http.ResponseEntity<Map<String, Object>> testSavePreOperativeNote(
            @RequestBody SavePreOperativeNoteRequest request) throws Exception {

        PreOperativeNote note;
        if (request.id() != null) {
            note = repository.findById(request.id())
                    .orElseThrow(() -> new RuntimeException("Pre-operative note not found"));
        } else {
            note = new PreOperativeNote();
            note.setCreatedAt(LocalDateTime.now());
        }

        // Map all fields
        if (request.patientId() != null)
            note.setPatientId(request.patientId());
        if (request.doctorId() != null)
            note.setDoctorId(request.doctorId());
        if (request.admissionId() != null)
            note.setAdmissionId(request.admissionId());
        if (request.date() != null)
            note.setDate(LocalDateTime.parse(request.date()));
        if (request.name() != null)
            note.setName(request.name());
        if (request.age() != null)
            note.setAge(request.age());
        if (request.sex() != null)
            note.setSex(request.sex());
        if (request.ipd() != null)
            note.setIpd(request.ipd());
        if (request.category() != null)
            note.setCategory(request.category());
        if (request.surgeon() != null)
            note.setSurgeon(request.surgeon());
        if (request.operationProposed() != null)
            note.setOperationProposed(request.operationProposed());
        if (request.previousHistoryAllergies() != null)
            note.setPreviousHistoryAllergies(request.previousHistoryAllergies());
        if (request.drugTherapy() != null)
            note.setDrugTherapy(request.drugTherapy());
        if (request.weight() != null)
            note.setWeight(request.weight());
        if (request.temp() != null)
            note.setTemp(request.temp());
        if (request.pulse() != null)
            note.setPulse(request.pulse());
        if (request.bp() != null)
            note.setBp(request.bp());
        if (request.spo2() != null)
            note.setSpo2(request.spo2());
        if (request.cvs() != null)
            note.setCvs(request.cvs());
        if (request.rs() != null)
            note.setRs(request.rs());
        if (request.abd() != null)
            note.setAbd(request.abd());
        if (request.neuro() != null)
            note.setNeuro(request.neuro());
        if (request.airway() != null)
            note.setAirway(request.airway());
        if (request.neckMovement() != null)
            note.setNeckMovement(request.neckMovement());
        if (request.teeth() != null)
            note.setTeeth(request.teeth());
        if (request.spine() != null)
            note.setSpine(request.spine());
        if (request.tmJoint() != null)
            note.setTmJoint(request.tmJoint());
        if (request.dentures() != null)
            note.setDentures(request.dentures());
        if (request.bloodHb() != null)
            note.setBloodHb(request.bloodHb());
        if (request.hct() != null)
            note.setHct(request.hct());
        if (request.glucose() != null)
            note.setGlucose(request.glucose());
        if (request.bun() != null)
            note.setBun(request.bun());
        if (request.creatinine() != null)
            note.setCreatinine(request.creatinine());
        if (request.test() != null)
            note.setTest(request.test());
        if (request.electrolytes() != null)
            note.setElectrolytes(request.electrolytes());
        if (request.lft() != null)
            note.setLft(request.lft());
        if (request.xRayChest() != null)
            note.setxRayChest(request.xRayChest());
        if (request.ecg2dEcho() != null)
            note.setEcg2dEcho(request.ecg2dEcho());
        if (request.ctScanMriUltrasound() != null)
            note.setCtScanMriUltrasound(request.ctScanMriUltrasound());
        if (request.others() != null)
            note.setOthers(request.others());
        if (request.asaStatus() != null)
            note.setAsaStatus(request.asaStatus());
        if (request.anyContraindication() != null)
            note.setAnyContraindication(request.anyContraindication());
        if (request.anaesthesiaPlan() != null)
            note.setAnaesthesiaPlan(request.anaesthesiaPlan());
        if (request.reEvaluationDone() != null)
            note.setReEvaluationDone(request.reEvaluationDone());
        if (request.reEvaluationDr() != null)
            note.setReEvaluationDr(request.reEvaluationDr());
        if (request.reEvaluationSign() != null)
            note.setReEvaluationSign(request.reEvaluationSign());
        if (request.reEvaluationDate() != null)
            note.setReEvaluationDate(LocalDateTime.parse(request.reEvaluationDate()));
        if (request.reEvaluationTime() != null)
            note.setReEvaluationTime(request.reEvaluationTime());
        if (request.specialNotesPremedication() != null)
            note.setSpecialNotesPremedication(request.specialNotesPremedication());
        if (request.specialNotesNilByMouth() != null)
            note.setSpecialNotesNilByMouth(request.specialNotesNilByMouth());
        if (request.specialNotesConsent() != null)
            note.setSpecialNotesConsent(request.specialNotesConsent());
        if (request.specialNotesHighRiskConsent() != null)
            note.setSpecialNotesHighRiskConsent(request.specialNotesHighRiskConsent());
        if (request.specialNotesDeposit() != null)
            note.setSpecialNotesDeposit(request.specialNotesDeposit());
        if (request.doctorName() != null)
            note.setDoctorName(request.doctorName());
        if (request.signature() != null)
            note.setSignature(request.signature());

        note.setUpdatedAt(LocalDateTime.now());
        note = repository.save(note);

        return org.springframework.http.ResponseEntity.ok(Map.of("success", true, "data", note));
    }

    @PostMapping("/test/generate-pdf/{id}")
    public org.springframework.http.ResponseEntity<byte[]> testGeneratePdf(@PathVariable Long id) throws Exception {
        PreOperativeNote note = repository.findById(id)
                .orElseThrow(() -> new RuntimeException("Pre-operative note not found"));

        // Use the same PDF generation logic as the main endpoint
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

            // Title with underline
            com.itextpdf.layout.element.Paragraph title = new com.itextpdf.layout.element.Paragraph(
                    "PRE-OPERATIVE ANAESTHETIC ASSESSMENT")
                    .setFont(helveticaBold)
                    .setFontSize(12)
                    .setTextAlignment(com.itextpdf.layout.properties.TextAlignment.CENTER)
                    .setBold()
                    .setMarginBottom(5);
            document.add(title);

            // Add line separator
            com.itextpdf.layout.element.LineSeparator ls = new com.itextpdf.layout.element.LineSeparator(
                    new com.itextpdf.kernel.pdf.canvas.draw.SolidLine());
            document.add(ls);
            document.add(new com.itextpdf.layout.element.Paragraph("\n").setMarginTop(0).setMarginBottom(5));

            // Patient Information - Row 1
            com.itextpdf.layout.element.Table row1 = new com.itextpdf.layout.element.Table(
                    com.itextpdf.layout.properties.UnitValue.createPercentArray(new float[] { 3, 1.5f, 1, 1.5f }));
            row1.setWidth(com.itextpdf.layout.properties.UnitValue.createPercentValue(100));
            addUnderlinedField(row1, "NAME", getText(note.getName()), helvetica, helveticaBold);
            addUnderlinedField(row1, "DATE", formatDate(note.getDate()), helvetica, helveticaBold);
            addUnderlinedField(row1, "IPD", getText(note.getIpd()), helvetica, helveticaBold);
            addUnderlinedField(row1, "CATEGORY", getText(note.getCategory()), helvetica, helveticaBold);
            document.add(row1);

            // Patient Information - Row 2
            com.itextpdf.layout.element.Table row2 = new com.itextpdf.layout.element.Table(
                    com.itextpdf.layout.properties.UnitValue.createPercentArray(new float[] { 1, 1, 3 }));
            row2.setWidth(com.itextpdf.layout.properties.UnitValue.createPercentValue(100));
            addUnderlinedField(row2, "AGE", getText(note.getAge()), helvetica, helveticaBold);
            addUnderlinedField(row2, "SEX", getText(note.getSex()), helvetica, helveticaBold);
            addUnderlinedField(row2, "OPERATION/PROPOSED:", getText(note.getOperationProposed()), helvetica,
                    helveticaBold);
            document.add(row2);

            // Surgeon
            com.itextpdf.layout.element.Table surgeonRow = new com.itextpdf.layout.element.Table(1);
            surgeonRow.setWidth(com.itextpdf.layout.properties.UnitValue.createPercentValue(100));
            addUnderlinedField(surgeonRow, "SURGEON:", getText(note.getSurgeon()), helvetica, helveticaBold);
            document.add(surgeonRow);

            // Previous History/Allergies
            addMultilineField(document, "PREVIOUS HISTORY/ALLERGIES:", getText(note.getPreviousHistoryAllergies()),
                    helvetica, helveticaBold);

            // Drug Therapy and Weight
            com.itextpdf.layout.element.Table drugWeightRow = new com.itextpdf.layout.element.Table(
                    com.itextpdf.layout.properties.UnitValue.createPercentArray(new float[] { 3, 1 }));

            drugWeightRow.setWidth(com.itextpdf.layout.properties.UnitValue.createPercentValue(100));
            addUnderlinedField(drugWeightRow, "DRUG THERAPY:", getText(note.getDrugTherapy()), helvetica,
                    helveticaBold);
            addUnderlinedField(drugWeightRow, "WEIGHT:", getText(note.getWeight()), helvetica, helveticaBold);
            document.add(drugWeightRow);

            // VITAL SIGNS Header
            document.add(new com.itextpdf.layout.element.Paragraph("VITAL SIGNS")
                    .setFont(helveticaBold)
                    .setFontSize(10)
                    .setBold()
                    .setMarginTop(10)
                    .setMarginBottom(3));

            // Vital Signs Row 1
            com.itextpdf.layout.element.Table vitals1 = new com.itextpdf.layout.element.Table(
                    com.itextpdf.layout.properties.UnitValue.createPercentArray(new float[] { 1, 1, 1, 1, 1 }));
            vitals1.setWidth(com.itextpdf.layout.properties.UnitValue.createPercentValue(100));
            addUnderlinedField(vitals1, "TEMP:", getText(note.getTemp()), helvetica, helveticaBold);
            addUnderlinedField(vitals1, "PULSE:", getText(note.getPulse()), helvetica, helveticaBold);
            addUnderlinedField(vitals1, "BP:", getText(note.getBp()), helvetica, helveticaBold);
            addUnderlinedField(vitals1, "SPO2:", getText(note.getSpo2()), helvetica, helveticaBold);
            addUnderlinedField(vitals1, "WEIGHT:", getText(note.getWeight()), helvetica, helveticaBold);
            document.add(vitals1);

            // Vital Signs Row 2
            com.itextpdf.layout.element.Table vitals2 = new com.itextpdf.layout.element.Table(
                    com.itextpdf.layout.properties.UnitValue.createPercentArray(new float[] { 1, 1, 1, 1 }));
            vitals2.setWidth(com.itextpdf.layout.properties.UnitValue.createPercentValue(100));
            addUnderlinedField(vitals2, "CVS:", getText(note.getCvs()), helvetica, helveticaBold);
            addUnderlinedField(vitals2, "RS:", getText(note.getRs()), helvetica, helveticaBold);
            addUnderlinedField(vitals2, "Abd:", getText(note.getAbd()), helvetica, helveticaBold);
            addUnderlinedField(vitals2, "NEURO:", getText(note.getNeuro()), helvetica, helveticaBold);
            document.add(vitals2);

            // Physical Examination Row 1
            com.itextpdf.layout.element.Table physical1 = new com.itextpdf.layout.element.Table(
                    com.itextpdf.layout.properties.UnitValue.createPercentArray(new float[] { 1, 1.5f, 1, 1 }));
            physical1.setWidth(com.itextpdf.layout.properties.UnitValue.createPercentValue(100));
            addUnderlinedField(physical1, "AIRWAY:", getText(note.getAirway()), helvetica, helveticaBold);
            addUnderlinedField(physical1, "NECK MOVEMENT:", getText(note.getNeckMovement()), helvetica, helveticaBold);
            addUnderlinedField(physical1, "TEETH:", getText(note.getTeeth()), helvetica, helveticaBold);
            addUnderlinedField(physical1, "SPINE:", getText(note.getSpine()), helvetica, helveticaBold);
            document.add(physical1);

            // Physical Examination Row 2
            com.itextpdf.layout.element.Table physical2 = new com.itextpdf.layout.element.Table(
                    com.itextpdf.layout.properties.UnitValue.createPercentArray(new float[] { 1, 1 }));
            physical2.setWidth(com.itextpdf.layout.properties.UnitValue.createPercentValue(100));
            addUnderlinedField(physical2, "TM JOINT:", getText(note.getTmJoint()), helvetica, helveticaBold);
            addUnderlinedField(physical2, "DENTURES:", getText(note.getDentures()), helvetica, helveticaBold);
            document.add(physical2);

            // INVESTIGATIONS Header
            document.add(new com.itextpdf.layout.element.Paragraph("INVESTIGATIONS")
                    .setFont(helveticaBold)
                    .setFontSize(10)
                    .setBold()
                    .setMarginTop(10)
                    .setMarginBottom(3));

            // Investigations Row 1
            com.itextpdf.layout.element.Table inv1 = new com.itextpdf.layout.element.Table(
                    com.itextpdf.layout.properties.UnitValue.createPercentArray(new float[] { 1, 1, 1, 1 }));
            inv1.setWidth(com.itextpdf.layout.properties.UnitValue.createPercentValue(100));
            addUnderlinedField(inv1, "BLOOD HB:", getText(note.getBloodHb()), helvetica, helveticaBold);
            addUnderlinedField(inv1, "HCT:", getText(note.getHct()), helvetica, helveticaBold);
            addUnderlinedField(inv1, "GLUCOSE:", getText(note.getGlucose()), helvetica, helveticaBold);
            addUnderlinedField(inv1, "BUN:", getText(note.getBun()), helvetica, helveticaBold);
            document.add(inv1);

            // Investigations Row 2
            com.itextpdf.layout.element.Table inv2 = new com.itextpdf.layout.element.Table(
                    com.itextpdf.layout.properties.UnitValue.createPercentArray(new float[] { 1, 1, 1, 1 }));
            inv2.setWidth(com.itextpdf.layout.properties.UnitValue.createPercentValue(100));
            addUnderlinedField(inv2, "CREATININE:", getText(note.getCreatinine()), helvetica, helveticaBold);
            addUnderlinedField(inv2, "TEST:", getText(note.getTest()), helvetica, helveticaBold);
            addUnderlinedField(inv2, "ELECTROLYTES:", getText(note.getElectrolytes()), helvetica, helveticaBold);
            addUnderlinedField(inv2, "LFT:", getText(note.getLft()), helvetica, helveticaBold);
            document.add(inv2);

            // Investigations Row 3
            com.itextpdf.layout.element.Table inv3 = new com.itextpdf.layout.element.Table(
                    com.itextpdf.layout.properties.UnitValue.createPercentArray(new float[] { 1, 1 }));
            inv3.setWidth(com.itextpdf.layout.properties.UnitValue.createPercentValue(100));
            addUnderlinedField(inv3, "X-RAY CHEST:", getText(note.getxRayChest()), helvetica, helveticaBold);
            addUnderlinedField(inv3, "ECG/2D/ECHO:", getText(note.getEcg2dEcho()), helvetica, helveticaBold);
            document.add(inv3);

            // Investigations Row 4
            com.itextpdf.layout.element.Table inv4 = new com.itextpdf.layout.element.Table(
                    com.itextpdf.layout.properties.UnitValue.createPercentArray(new float[] { 1, 1 }));
            inv4.setWidth(com.itextpdf.layout.properties.UnitValue.createPercentValue(100));
            addUnderlinedField(inv4, "CT SCAN/ MRI/ ULTRASOUND:", getText(note.getCtScanMriUltrasound()), helvetica,
                    helveticaBold);
            addUnderlinedField(inv4, "OTHERS:", getText(note.getOthers()), helvetica, helveticaBold);
            document.add(inv4);

            // ASA Status
            com.itextpdf.layout.element.Table asaRow = new com.itextpdf.layout.element.Table(1);
            asaRow.setWidth(com.itextpdf.layout.properties.UnitValue.createPercentValue(100));
            asaRow.setMarginTop(10);
            addUnderlinedField(asaRow, "ASA STATUS - 1 2 3 4 5 E:", getText(note.getAsaStatus()), helvetica,
                    helveticaBold);
            document.add(asaRow);

            // Contraindication
            addMultilineField(document, "ANY CONTRAINDICATION?:", getText(note.getAnyContraindication()), helvetica,
                    helveticaBold);

            // Anaesthesia Plan
            com.itextpdf.layout.element.Table anaesthesiaRow = new com.itextpdf.layout.element.Table(1);
            anaesthesiaRow.setWidth(com.itextpdf.layout.properties.UnitValue.createPercentValue(100));
            addUnderlinedField(anaesthesiaRow,
                    "ANAESTHESIA PLAN (GENERAL/ SPINAL/ EPIDURAL/ LOCAL/ BLOCK/ SEDATION/ MAC):",
                    getText(note.getAnaesthesiaPlan()), helvetica, helveticaBold);
            document.add(anaesthesiaRow);

            // Bottom Section - Re-evaluation and Special Notes
            com.itextpdf.layout.element.Table bottomTable = new com.itextpdf.layout.element.Table(
                    com.itextpdf.layout.properties.UnitValue.createPercentArray(new float[] { 1, 1 }));
            bottomTable.setWidth(com.itextpdf.layout.properties.UnitValue.createPercentValue(100));
            bottomTable.setMarginTop(15);

            // Re-evaluation Section
            com.itextpdf.layout.element.Cell reEvalCell = new com.itextpdf.layout.element.Cell();
            reEvalCell.setBorder(new com.itextpdf.layout.borders.SolidBorder(1));
            reEvalCell.setPadding(8);
            reEvalCell.add(new com.itextpdf.layout.element.Paragraph("Re-Evaluation done")
                    .setFont(helveticaBold)
                    .setFontSize(9)
                    .setBold()
                    .setMarginBottom(5));
            reEvalCell.add(new com.itextpdf.layout.element.Paragraph("Dr: " + getText(note.getReEvaluationDr()))
                    .setFont(helvetica)
                    .setFontSize(8));
            reEvalCell.add(new com.itextpdf.layout.element.Paragraph("Sign: " + getText(note.getReEvaluationSign()))
                    .setFont(helvetica)
                    .setFontSize(8));
            reEvalCell.add(new com.itextpdf.layout.element.Paragraph(
                    "Date: " + formatDate(note.getReEvaluationDate()) + "    Time: "
                            + getText(note.getReEvaluationTime()))
                    .setFont(helvetica)
                    .setFontSize(8));
            bottomTable.addCell(reEvalCell);

            // Special Notes Section
            com.itextpdf.layout.element.Cell specialNotesCell = new com.itextpdf.layout.element.Cell();
            specialNotesCell.setBorder(new com.itextpdf.layout.borders.SolidBorder(1));
            specialNotesCell.setPadding(8);
            specialNotesCell.add(new com.itextpdf.layout.element.Paragraph("SPECIAL NOTES")
                    .setFont(helveticaBold)
                    .setFontSize(9)
                    .setBold()
                    .setMarginBottom(5));
            specialNotesCell.add(new com.itextpdf.layout.element.Paragraph(
                    getCheckbox(note.getSpecialNotesPremedication()) + " PREMEDICATION")
                    .setFont(helvetica)
                    .setFontSize(8));
            specialNotesCell.add(new com.itextpdf.layout.element.Paragraph(
                    getCheckbox(note.getSpecialNotesNilByMouth()) + " NIL BY MOUTH")
                    .setFont(helvetica)
                    .setFontSize(8));
            specialNotesCell.add(new com.itextpdf.layout.element.Paragraph(
                    getCheckbox(note.getSpecialNotesConsent()) + " CONSENT/ HIGH RISK CONSENT")
                    .setFont(helvetica)
                    .setFontSize(8));
            specialNotesCell.add(new com.itextpdf.layout.element.Paragraph(
                    getCheckbox(note.getSpecialNotesDeposit()) + " DEPOSIT")
                    .setFont(helvetica)
                    .setFontSize(8));
            bottomTable.addCell(specialNotesCell);

            document.add(bottomTable);

            // Signature Section
            com.itextpdf.layout.element.Table signatureTable = new com.itextpdf.layout.element.Table(
                    com.itextpdf.layout.properties.UnitValue.createPercentArray(new float[] { 1, 1 }));
            signatureTable.setWidth(com.itextpdf.layout.properties.UnitValue.createPercentValue(100));
            signatureTable.setMarginTop(20);
            addUnderlinedField(signatureTable, "Dr's Name:", getText(note.getDoctorName()), helvetica, helveticaBold);
            addUnderlinedField(signatureTable, "Signature:", getText(note.getSignature()), helvetica, helveticaBold);
            document.add(signatureTable);

            document.close();

            return org.springframework.http.ResponseEntity.ok()
                    .header(org.springframework.http.HttpHeaders.CONTENT_DISPOSITION,
                            "attachment; filename=pre_operative_anaesthetic_assessment.pdf")
                    .contentType(org.springframework.http.MediaType.APPLICATION_PDF)
                    .body(baos.toByteArray());
        }
    }
}
