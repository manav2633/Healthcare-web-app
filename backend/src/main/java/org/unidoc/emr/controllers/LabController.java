package org.unidoc.emr.controllers;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.transaction.Transactional;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import org.unidoc.emr.crypto.Crypto;
import org.unidoc.emr.models.*;
import org.unidoc.emr.payloads.response.EncryptedResponse;
import org.unidoc.emr.repositories.*;
import org.unidoc.emr.services.R2Service;
import org.unidoc.emr.utils.Json;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/lab")
public class LabController {

    @Autowired
    private LabTestRepository labTestRepository;

    @Autowired
    private LabTestDocumentRepository labTestDocumentRepository;

    @Autowired
    private ConsultationNoteRepository consultationNoteRepository;

    @Autowired
    private R2Service r2Service;

    // ========================
    // 1. GET LAB LIST
    // ========================
    @PostMapping("/get-lab-list")
    public EncryptedResponse getLabList(
            @RequestBody org.unidoc.emr.payloads.request.EncryptedRequest req,
            HttpServletRequest request) throws Exception {

        var body = Json.deserialize(org.unidoc.emr.payloads.request.OmniReport.class, req.data());
        User user = (User) request.getAttribute("user");

        if (user == null) {
            throw new IllegalArgumentException("User not authenticated");
        }

        var custom = body.custom();
        String search = body.search();
        String status = custom.get("status") != null ? custom.get("status").toString() : "";
        String consultationType = custom.get("consultationType") != null ? custom.get("consultationType").toString()
                : "";

        String fromDate = custom.get("fromDate") != null ? custom.get("fromDate").toString() : "";
        String toDate = custom.get("toDate") != null ? custom.get("toDate").toString() : "";

        String sortColumn = "createdAt";
        String sortDirection = "DESC";

        var sortData = body.sort();
        if (sortData != null) {
            String col = sortData.column();
            if ("patientName".equals(col))
                sortColumn = "patientName";
            else if ("consultationType".equals(col))
                sortColumn = "consultationType";
            else if ("status".equals(col))
                sortColumn = "status";
            else if ("createdAt".equals(col))
                sortColumn = "createdAt";
            sortDirection = (sortData.direction() == 1) ? "DESC" : "ASC";
        }

        Pageable pageable = PageRequest.of(body.pagination().page(), body.pagination().size());

        Long tenantId = user.getTenant().getId();

        Page<Map<String, Object>> data = labTestRepository.getLabTestReportData(
                search, status, consultationType, tenantId,
                fromDate, toDate, sortColumn, sortDirection, pageable);

        long total = labTestRepository.getLabTestReportCount(
                search, status, consultationType, tenantId,
                fromDate, toDate);

        int totalPages = (int) Math.ceil((double) total / pageable.getPageSize());

        return new EncryptedResponse(Map.of(
                "content", data.getContent(),
                "totalElements", total,
                "totalPages", totalPages));
    }

    // ========================
    // 2. UPDATE STATUS
    // ========================
    @PostMapping("/update-status")
    public EncryptedResponse updateStatus(
            @RequestParam("data") String data,
            HttpServletRequest request) throws Exception {

        String decrypted = Crypto.decryptStatic(data);
        UpdateStatusRequest body = Json.deserializeWithoutDecryption(UpdateStatusRequest.class, decrypted);
        User user = (User) request.getAttribute("user");

        Optional<LabTest> opt = labTestRepository.findById(body.labTestId);
        if (opt.isEmpty()) {
            return new EncryptedResponse(Map.of("success", false, "message", "Lab test not found"));
        }

        LabTest labTest = opt.get();

        // Validate status
        if ("COMPLETED".equals(labTest.getStatus())) {
            // From COMPLETED, can only go to CANCELLED
            if (!"CANCELLED".equals(body.status)) {
                return new EncryptedResponse(Map.of("success", false,
                        "message", "From COMPLETED status, you can only change to CANCELLED"));
            }
        }

        // Validate status
        List<String> validStatuses = Arrays.asList("PENDING", "SAMPLE_COLLECTED", "COMPLETED", "CANCELLED");
        if (!validStatuses.contains(body.status)) {
            return new EncryptedResponse(Map.of("success", false, "message", "Invalid status"));
        }

        labTest.setStatus(body.status);
        labTest.setUpdatedBy(user.getId());
        labTest.setUpdatedAt(LocalDateTime.now());
        labTestRepository.save(labTest);

        return new EncryptedResponse(Map.of("success", true, "message", "Status updated"));
    }
    // ========================
    // 3. UPLOAD LAB TESTS
    // ========================

    @PostMapping("/upload-lab-tests")
    @Transactional
    public EncryptedResponse uploadLabTests(
            @RequestParam("data") String data,
            @RequestParam(value = "files", required = false) MultipartFile[] files,
            HttpServletRequest request) throws Exception {

        String decrypted = Crypto.decryptStatic(data);
        UploadLabRequest body = Json.deserializeWithoutDecryption(UploadLabRequest.class, decrypted);
        User user = (User) request.getAttribute("user");

        LabTest labTest = labTestRepository.findById(body.labTestId)
                .orElseThrow(() -> new RuntimeException("Lab test not found"));

        List<Map<String, Object>> uploadedDocs = new ArrayList<>();

        if (files != null && files.length > 0) {
            String folderPath = "lab-reports/" + labTest.getPatientId() + "/";

            List<Map<String, Object>> uploadResults = r2Service.uploadMultiple(
                    files,
                    folderPath,
                    Arrays.asList("image/jpeg", "image/png", "image/jpg", "application/pdf"),
                    10 * 1024 * 1024,
                    10);

            // Prepare investigation IDs JSON
            String investigationIdsJson = "[]";
            if (body.investigationIds != null && !body.investigationIds.isEmpty()) {
                investigationIdsJson = "[" + body.investigationIds.stream()
                        .map(String::valueOf)
                        .collect(java.util.stream.Collectors.joining(",")) + "]";
            }

            // Save documents
            for (Map<String, Object> result : uploadResults) {
                LabTestDocument doc = new LabTestDocument();
                doc.setLabType("LAB_REPORT");
                doc.setLabTestId(labTest.getId()); // SET LAB TEST ID
                doc.setFilename((String) result.get("filename"));
                doc.setFileUrl((String) result.get("fileUrl"));
                doc.setThumbnailUrl(
                        ((String) result.get("mimeType")).startsWith("image/")
                                ? (String) result.get("fileUrl")
                                : null);
                doc.setMimeType((String) result.get("mimeType"));
                doc.setFileSize((Long) result.get("fileSize"));
                doc.setFileHash((String) result.get("fileHash"));
                doc.setPatientId(labTest.getPatientId());
                doc.setTenantId(user.getTenant().getId());
                doc.setCreatedBy(user.getId());
                doc.setCreatedAt(LocalDateTime.now());
                doc.setIsDeleted(false);
                doc.setDownloadCount(0);
                doc.setInvestigationIds(investigationIdsJson);
                doc.setOrderBy(1);

                labTestDocumentRepository.save(doc);

                uploadedDocs.add(Map.of(
                        "id", doc.getId(),
                        "fileUrl", r2Service.getPresignedUrl(doc.getFileUrl()), // Add presigned URL
                        "filename", doc.getFilename(),
                        "mimeType", doc.getMimeType(),
                        "fileSize", doc.getFileSize(),
                        "investigationIds", investigationIdsJson));

            }

            // Update lab test
            labTest.setIsLabRepoUploaded(true);
            labTest.setUpdatedBy(user.getId());
            labTest.setUpdatedAt(LocalDateTime.now());
            labTestRepository.save(labTest);

            // Update consultation note investigations
            if (labTest.getAppointmentId() != null && body.investigationIds != null
                    && !body.investigationIds.isEmpty()) {
                try {
                    List<ConsultationNote> notes = consultationNoteRepository
                            .findByAppointmentIdOrderByCreatedAtDesc(labTest.getAppointmentId());

                    if (!notes.isEmpty()) {
                        ConsultationNote latestNote = notes.get(0);
                        Map<String, Object> noteContent = latestNote.getNoteContent();

                        if (noteContent != null && noteContent.containsKey("investigationsHistory")) {
                            @SuppressWarnings("unchecked")
                            List<Map<String, Object>> history = (List<Map<String, Object>>) noteContent
                                    .get("investigationsHistory");

                            if (!history.isEmpty()) {
                                Map<String, Object> latestEntry = history.get(history.size() - 1);

                                if (latestEntry.containsKey("investigations")) {
                                    @SuppressWarnings("unchecked")
                                    List<Map<String, Object>> investigations = (List<Map<String, Object>>) latestEntry
                                            .get("investigations");

                                    boolean updated = false;

                                    for (Map<String, Object> inv : investigations) {
                                        Object idObj = inv.get("id");
                                        Long invId = null;

                                        if (idObj instanceof Number) {
                                            invId = ((Number) idObj).longValue();
                                        } else if (idObj instanceof String) {
                                            try {
                                                invId = Long.parseLong((String) idObj);
                                            } catch (Exception ignored) {
                                            }
                                        }

                                        if (invId != null && body.investigationIds.contains(invId)) {
                                            inv.put("lab_test_request_generated_for_this", true);
                                            inv.put("lab_test_status", labTest.getStatus());
                                            updated = true;
                                        }
                                    }

                                    if (updated) {
                                        latestEntry.put("investigations", investigations);
                                        history.set(history.size() - 1, latestEntry);
                                        noteContent.put("investigationsHistory", history);
                                        latestNote.setNoteContent(noteContent);
                                        consultationNoteRepository.save(latestNote);
                                    }
                                }
                            }
                        }
                    }
                } catch (Exception e) {
                    System.err.println("Error updating consultation note: " + e.getMessage());
                    e.printStackTrace();
                }
            }
        }

        return new EncryptedResponse(Map.of(
                "success", true,
                "uploaded", uploadedDocs));
    }

    // ========================
    // 4. CREATE LAB TEST
    // ========================
    @PostMapping("/create-lab-test")
    public EncryptedResponse createLabTest(
            @RequestParam("data") String data,
            HttpServletRequest request) throws Exception {

        String decrypted = Crypto.decryptStatic(data);
        CreateLabTestRequest body = Json.deserializeWithoutDecryption(CreateLabTestRequest.class, decrypted);
        User user = (User) request.getAttribute("user");

        List<ConsultationNote> notes = consultationNoteRepository
                .findByAppointmentIdOrderByCreatedAtDesc(body.appointmentId);
        String investigationIdsJson = "[]";
        String consultationType = "opd";

        if (!notes.isEmpty()) {
            ConsultationNote latestNote = notes.get(0);
            consultationType = latestNote.getConsultationType() != null ? latestNote.getConsultationType() : "opd";

            Map<String, Object> noteContent = latestNote.getNoteContent();
            if (noteContent != null && noteContent.containsKey("investigationsHistory")) {
                @SuppressWarnings("unchecked")
                List<Map<String, Object>> history = (List<Map<String, Object>>) noteContent
                        .get("investigationsHistory");
                if (!history.isEmpty()) {
                    Map<String, Object> latestEntry = history.get(history.size() - 1);
                    if (latestEntry.containsKey("investigations")) {
                        @SuppressWarnings("unchecked")
                        List<Map<String, Object>> investigations = (List<Map<String, Object>>) latestEntry
                                .get("investigations");
                        List<Long> ids = investigations.stream()
                                .map(inv -> {
                                    Object idObj = inv.get("id");
                                    if (idObj instanceof Number)
                                        return ((Number) idObj).longValue();
                                    else if (idObj instanceof String) {
                                        try {
                                            return Long.parseLong((String) idObj);
                                        } catch (Exception ignored) {
                                        }
                                    }
                                    return null;
                                })
                                .filter(Objects::nonNull)
                                .collect(Collectors.toList());
                        investigationIdsJson = Json.serialize(ids);
                    }
                }
            }
        }

        if (body.consultationType != null && !body.consultationType.trim().isEmpty()) {
            consultationType = body.consultationType.trim();
        }

        // Check for duplicate lab test
        long existingCount = labTestRepository.countByAppointmentIdAndPatientId(body.appointmentId, body.patientId);
        if (existingCount > 0) {
            return new EncryptedResponse(Map.of(
                    "success", true,
                    "alreadyExists", true,
                    "message", "Lab test already created for this appointment"));
        }

        LabTest labTest = new LabTest();
        labTest.setAdmissionId(body.admissionId);
        labTest.setAppointmentId(body.appointmentId);
        labTest.setPatientId(body.patientId);
        labTest.setRemark(body.remark);
        labTest.setStatus("PENDING");
        labTest.setIsLabRepoUploaded(false);
        labTest.setConsultationType(consultationType);

        labTest.setCreatedBy(user.getId());
        labTest.setUpdatedBy(user.getId());
        labTest.setCreatedAt(LocalDateTime.now());
        labTest.setUpdatedAt(LocalDateTime.now());

        labTest = labTestRepository.save(labTest);

        return new EncryptedResponse(Map.of(
                "success", true,
                "labTestId", labTest.getId(),
                "investigationIds", investigationIdsJson));
    }

    // ========================
    // 6. INACTIVE UPLOADED LAB TESTS
    // ========================
    @PostMapping("/inactive-uploaded-lab-tests")
    public EncryptedResponse inactiveUploadedLabTests(
            @RequestParam("data") String data,
            HttpServletRequest request) throws Exception {

        String decrypted = Crypto.decryptStatic(data);
        InactiveLabDocsRequest body = Json.deserializeWithoutDecryption(InactiveLabDocsRequest.class, decrypted);
        User user = (User) request.getAttribute("user");

        if (body.documentIds == null || body.documentIds.isEmpty()) {
            return new EncryptedResponse(Map.of("success", false, "message", "No document IDs provided"));
        }

        List<LabTestDocument> docs = labTestDocumentRepository.findByIdIn(body.documentIds);
        for (LabTestDocument doc : docs) {
            if (!Boolean.TRUE.equals(doc.getIsDeleted())) {
                doc.setIsDeleted(true);
                doc.setUpdatedBy(user.getId());
                doc.setUpdatedAt(LocalDateTime.now());
            }
        }
        labTestDocumentRepository.saveAll(docs);

        return new EncryptedResponse(Map.of("success", true, "message", "Documents marked as inactive"));
    }

    @PostMapping("/get-lab-test-investigations")
    public EncryptedResponse getLabTestInvestigations(
            @RequestParam("data") String data,
            HttpServletRequest request) throws Exception {

        String decrypted = Crypto.decryptStatic(data);
        GetLabInvestigationsRequest body = Json.deserializeWithoutDecryption(GetLabInvestigationsRequest.class,
                decrypted);
        User user = (User) request.getAttribute("user");

        LabTest labTest = labTestRepository.findById(body.labTestId)
                .orElseThrow(() -> new RuntimeException("Lab test not found"));

        List<Map<String, Object>> investigationsList = new ArrayList<>();
        Set<Long> uploadedInvestigationIds = new HashSet<>();

        // Get already uploaded documents for this lab test (active ones only)
        List<LabTestDocument> existingDocs = labTestDocumentRepository
                .findByLabTestIdAndIsDeletedFalse(labTest.getId());

        // Extract investigation IDs from uploaded documents
        for (LabTestDocument doc : existingDocs) {
            if (doc.getInvestigationIds() != null && !doc.getInvestigationIds().isEmpty()) {
                try {
                    // Parse the JSON array string manually
                    String idsJson = doc.getInvestigationIds();
                    if (idsJson.startsWith("[") && idsJson.endsWith("]")) {
                        String content = idsJson.substring(1, idsJson.length() - 1).trim();
                        if (!content.isEmpty()) {
                            String[] parts = content.split(",");
                            for (String part : parts) {
                                try {
                                    uploadedInvestigationIds.add(Long.parseLong(part.trim()));
                                } catch (NumberFormatException ignored) {
                                }
                            }
                        }
                    }
                } catch (Exception e) {
                    System.err.println("Error parsing investigation IDs from document: " + e.getMessage());
                }
            }
        }

        // for (LabTestDocument doc : existingDocs) {
        // if (doc.getInvestigationIds() != null &&
        // !doc.getInvestigationIds().isEmpty()) {
        // try {
        // // Parse the JSON array string manually
        // String idsJson = doc.getInvestigationIds();
        // // Remove brackets and split
        // if (idsJson.startsWith("[") && idsJson.endsWith("]")) {
        // String content = idsJson.substring(1, idsJson.length() - 1).trim();
        // if (!content.isEmpty()) {
        // String[] parts = content.split(",");
        // for (String part : parts) {
        // try {
        // uploadedInvestigationIds.add(Long.parseLong(part.trim()));
        // } catch (NumberFormatException ignored) {
        // }
        // }
        // }
        // }
        // } catch (Exception e) {
        // System.err.println("Error parsing investigation IDs from document: " +
        // e.getMessage());
        // }
        // }
        // }

        if (labTest.getAppointmentId() != null) {
            List<ConsultationNote> notes = consultationNoteRepository
                    .findByAppointmentIdOrderByCreatedAtDesc(labTest.getAppointmentId());

            if (!notes.isEmpty()) {
                ConsultationNote latestNote = notes.get(0);
                Map<String, Object> noteContent = latestNote.getNoteContent();

                if (noteContent != null && noteContent.containsKey("investigationsHistory")) {
                    @SuppressWarnings("unchecked")
                    List<Map<String, Object>> history = (List<Map<String, Object>>) noteContent
                            .get("investigationsHistory");

                    if (!history.isEmpty()) {
                        Map<String, Object> latestEntry = history.get(history.size() - 1);

                        if (latestEntry.containsKey("investigations")) {
                            @SuppressWarnings("unchecked")
                            List<Map<String, Object>> investigations = (List<Map<String, Object>>) latestEntry
                                    .get("investigations");

                            for (Map<String, Object> inv : investigations) {
                                Map<String, Object> invData = new HashMap<>();

                                Object idObj = inv.get("id");
                                Long invId = null;

                                if (idObj instanceof Number) {
                                    invId = ((Number) idObj).longValue();
                                } else if (idObj instanceof String) {
                                    try {
                                        invId = Long.parseLong((String) idObj);
                                    } catch (Exception ignored) {
                                    }
                                }

                                invData.put("id", invId);
                                invData.put("name", inv.get("name"));
                                invData.put("code", inv.get("code"));

                                // Mark if already uploaded
                                boolean isUploaded = invId != null && uploadedInvestigationIds.contains(invId);
                                invData.put("isAlreadyUploaded", isUploaded);

                                investigationsList.add(invData);
                            }
                        }
                    }
                }
            }
        }

        return new EncryptedResponse(Map.of(
                "success", true,
                "data", investigationsList));
    }

    @PostMapping("/get-uploaded-documents")
    public EncryptedResponse getUploadedDocuments(
            @RequestParam("data") String data,
            HttpServletRequest request) throws Exception {

        String decrypted = Crypto.decryptStatic(data);
        GetLabInvestigationsRequest body = Json.deserializeWithoutDecryption(GetLabInvestigationsRequest.class,
                decrypted);

        List<LabTestDocument> docs = labTestDocumentRepository
                .findByLabTestIdAndIsDeletedFalse(body.labTestId);

        List<Map<String, Object>> docsList = docs.stream().map(doc -> {
            Map<String, Object> docMap = new HashMap<>();
            docMap.put("id", doc.getId());
            docMap.put("filename", doc.getFilename());
            docMap.put("fileUrl", r2Service.getPresignedUrl(doc.getFileUrl())); // Add presigned URL
            docMap.put("mimeType", doc.getMimeType());
            docMap.put("fileSize", doc.getFileSize());
            docMap.put("investigationIds", doc.getInvestigationIds());
            return docMap;
        }).collect(Collectors.toList());

        return new EncryptedResponse(Map.of(
                "success", true,
                "data", docsList));
    }

    // Add request class
    public static class GetLabInvestigationsRequest {
        public Long labTestId;
    }

    // ✅ USE PUBLIC FIELDS (not records) to match your deserializer
    public static class UpdateStatusRequest {
        public Long labTestId;
        public String status;
    }

    public static class UploadLabRequest {
        public Long labTestId;
        public List<Long> investigationIds;
    }

    public static class CreateLabTestRequest {
        public Long admissionId;
        public Long appointmentId;
        public Long patientId;
        public String remark;
        public String consultationType;
    }

    public static class InactiveLabDocsRequest {
        public List<Integer> documentIds;
    }
}