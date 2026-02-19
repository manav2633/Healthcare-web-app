package org.unidoc.emr.controllers;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Map;
import java.util.HashMap;
import java.util.List;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Page;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.PageRequest;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.unidoc.emr.models.Admission;
import org.unidoc.emr.models.Bed;
import org.unidoc.emr.models.User;
import org.unidoc.emr.payloads.request.EncryptedRequest;
import org.unidoc.emr.payloads.request.OmniReport;
import org.unidoc.emr.payloads.response.EncryptedResponse;
import org.unidoc.emr.repositories.AdmissionRepository;
import org.unidoc.emr.repositories.BedRepository;
import org.unidoc.emr.repositories.RoomRepository;
import org.unidoc.emr.repositories.UserRepository;
import org.unidoc.emr.repositories.WardRepository;
import org.unidoc.emr.utils.Json;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.core.type.TypeReference;

@RestController
@RequestMapping("/admission")
public class AdmissionController {

        @Autowired
        private WardRepository wardRepo;

        @Autowired
        private BedRepository bedRepo;

        @Autowired
        private AdmissionRepository admissionRepo;

        @Autowired
        private UserRepository userRepo;

        @Autowired
        private RoomRepository roomRepo;

        public record WardSearchRequest(String keywords) {
        }

        public record BedSearchRequest(Long roomId, String keywords) {
        }

        public record RoomSearchRequest(Long wardId, String keywords) {
        }

        @PostMapping("/wards")
        public EncryptedResponse getWards(@Valid @RequestBody EncryptedRequest req) throws Exception {
                var body = Json.deserialize(WardSearchRequest.class, req.data());
                var wards = wardRepo.findActiveByKeyword(body.keywords());
                return new EncryptedResponse(Map.of("success", 1, "data", wards));
        }

        public record AdmissionListRequest(Long wardId, String status, Long excludeUserId) {
        }

        @PostMapping("/list")
        public EncryptedResponse getAdmissionList(@Valid @RequestBody EncryptedRequest req,
                        HttpServletRequest request) throws Exception {
                var body = Json.deserialize(AdmissionListRequest.class, req.data());
                User loggedInUser = (User) request.getAttribute("user");
                if (loggedInUser == null) {
                        throw new IllegalArgumentException("User not authenticated");
                }
                Long branchId = loggedInUser != null && loggedInUser.getBranch() != null
                                ? loggedInUser.getBranch().getId()
                                : null;
                if (branchId == null || branchId < 0) {
                        throw new IllegalArgumentException("Branch Not found");
                }
                var admissions = admissionRepo.findAdmissionsByWardAndStatus(body.wardId(), body.status(),
                                branchId);
                return new EncryptedResponse(Map.of("success", true, "data", admissions));
        }

        @PostMapping("/rooms")
        public EncryptedResponse getRooms(@Valid @RequestBody EncryptedRequest req) throws Exception {
                var body = Json.deserialize(RoomSearchRequest.class, req.data());
                var rooms = body.wardId() != null
                                ? roomRepo.findRoomsByWardId(body.wardId())
                                : roomRepo.findAvailableByKeyword(body.keywords());
                return new EncryptedResponse(Map.of("success", 1, "data", rooms));
        }

        @PostMapping("/beds")
        public EncryptedResponse getBeds(@Valid @RequestBody EncryptedRequest req) throws Exception {
                var body = Json.deserialize(BedSearchRequest.class, req.data());

                List<Bed> beds;
                if (body.roomId() != null) {
                        beds = bedRepo.findByRoomIdOrderByIsOccupiedAsc(body.roomId()); // Available (false) first
                } else {
                        beds = bedRepo.findAvailableByKeyword(body.keywords());
                        // For global search, we can't sort by room, so leave as-is or add custom logic
                }

                return new EncryptedResponse(Map.of("success", 1, "data", beds));
        }

        @JsonIgnoreProperties(ignoreUnknown = true)
        public record SaveAdmissionRequest(
                        Long id,
                        Long patientId,
                        Long doctorId,
                        Long wardId,
                        Long roomId,
                        Long bedId,
                        String admissionDate,
                        String expectedDischargeDate,
                        String admissionType,
                        String admissionReason,
                        String admissionNotes,
                        Boolean isSubmitted,
                        String ipdPayments,
                        Map<String, Object> vitals // ← Add this
        ) {
        }

        @PostMapping("/save")
        public EncryptedResponse saveAdmission(@Valid @RequestBody EncryptedRequest req,
                        jakarta.servlet.http.HttpServletRequest request) throws Exception {
                var body = Json.deserialize(SaveAdmissionRequest.class, req.data());
                org.unidoc.emr.models.User user = (org.unidoc.emr.models.User) request.getAttribute("user");

                Admission admission;
                if (body.id() != null) {
                        admission = admissionRepo.findById(body.id())
                                        .orElseThrow(() -> new RuntimeException("Admission not found"));

                        if (!"DRAFT".equals(admission.getStatus())) {
                                throw new RuntimeException("Only draft admissions can be edited");
                        }
                } else {
                        admission = new Admission();
                }

                // Validate bed
                var newBed = bedRepo.findById(body.bedId())
                                .orElseThrow(() -> new RuntimeException("Bed not found"));

                boolean isSameBed = admission.getBed() != null &&
                                admission.getBed().getId().equals(newBed.getId());

                if (newBed.getIsOccupied() && !isSameBed) {
                        throw new RuntimeException("Selected bed is already occupied");
                }

                // Validate patient and doctor
                userRepo.findById(body.patientId())
                                .orElseThrow(() -> new RuntimeException("Patient not found"));
                org.unidoc.emr.models.User doctor = userRepo.findById(body.doctorId())
                                .orElseThrow(() -> new RuntimeException("Doctor not found"));

                // Free previous bed if changed
                if (!isSameBed && admission.getBed() != null) {
                        admission.getBed().setIsOccupied(false);
                        bedRepo.save(admission.getBed());
                }

                // Set core admission fields
                admission.setPatientId(body.patientId());
                admission.setDoctorId(body.doctorId());
                admission.setWardId(body.wardId());
                admission.setRoomId(body.roomId());
                admission.setBed(newBed);
                admission.setAdmissionDate(LocalDateTime.parse(body.admissionDate()));
                admission.setExpectedDischargeDate(LocalDateTime.parse(body.expectedDischargeDate()));
                admission.setAdmissionReason(body.admissionReason());
                admission.setAdmissionNotes(body.admissionNotes());
                admission.setAdmissionType(body.admissionType());
                boolean isSubmitted = body.isSubmitted() != null ? body.isSubmitted() : true;
                admission.setIsSubmitted(isSubmitted);
                admission.setStatus(isSubmitted ? "ADMITTED" : "DRAFT");

                // Set tenant & branch
                admission.setBranchId(
                                doctor.getBranch() != null ? doctor.getBranch().getId()
                                                : (user != null && user.getBranch() != null ? user.getBranch().getId()
                                                                : null));
                admission.setTenantId(
                                doctor.getTenant() != null ? doctor.getTenant().getId()
                                                : (user != null && user.getTenant() != null ? user.getTenant().getId()
                                                                : null));

                // Audit fields
                if (admission.getCreatedAt() == null) {
                        admission.setCreatedAt(LocalDateTime.now());
                }
                admission.setCreatedBy(user.getId());
                admission.setUpdatedAt(LocalDateTime.now());

                // ➕ Parse and set admissionData (including ipdPayments)
                Map<String, Object> admissionData = new HashMap<>();

                if (body.ipdPayments() != null && !body.ipdPayments().trim().isEmpty()) {
                        try {
                                ObjectMapper mapper = new ObjectMapper();
                                List<Map<String, Object>> payments = mapper.readValue(
                                                body.ipdPayments(),
                                                new TypeReference<List<Map<String, Object>>>() {
                                                });
                                admissionData.put("ipdPayments", payments);
                        } catch (Exception e) {
                                throw new RuntimeException("Invalid ipdPayments JSON format", e);
                        }
                }

                // Optional: preserve other existing keys in admissionData if editing?
                // For now, we fully replace it with what's sent.
                admission.setAdmissionData(admissionData);

                // Save admission first (to get ID if new)
                admission = admissionRepo.save(admission);

                // Update bed occupancy
                newBed.setIsOccupied(true);
                bedRepo.save(newBed);

                return new EncryptedResponse(Map.of("success", true, "data", admission));
        }

        @PostMapping("/report")
        public EncryptedResponse getAdmissionReport(
                        @Valid @RequestBody EncryptedRequest req,
                        HttpServletRequest request) throws Exception {

                var body = Json.deserialize(OmniReport.class, req.data());
                User user = (User) request.getAttribute("user");

                var custom = body.custom();
                String search = body.search();
                String status = custom.get("status") != null ? custom.get("status").toString() : null;

                // Parse date filters
                LocalDate admissionFrom = parseLocalDate(custom.get("admissionFrom"));
                LocalDate admissionTo = parseLocalDate(custom.get("admissionTo"));

                // Sort logic
                String sortColumn = "admissionDate";
                String sortDirection = "DESC";
                var sortData = body.sort();
                if (sortData != null) {
                        String col = sortData.column();
                        if ("patientName".equals(col))
                                sortColumn = "patientName";
                        else if ("patientMobile".equals(col))
                                sortColumn = "patientMobile";
                        else if ("doctorName".equals(col))
                                sortColumn = "doctorName";
                        else if ("admissionDate".equals(col))
                                sortColumn = "admissionDate";
                        else if ("wardName".equals(col))
                                sortColumn = "wardName";
                        else if ("dischargeDate".equals(col))
                                sortColumn = "dischargeDate";

                        sortDirection = (sortData.direction() == 1) ? "DESC" : "ASC";
                }

                // Create UNSORTED Pageable
                Pageable pageable = PageRequest.of(
                                body.pagination().page(),
                                body.pagination().size());

                Long userId = user != null ? user.getId() : null;
                Long branchId = user != null && user.getBranch() != null ? user.getBranch().getId() : null;

                // Call repository methods
                Page<Map<String, Object>> data = admissionRepo.getAdmissionReportData(
                                search, status, userId, branchId,
                                admissionFrom, admissionTo,
                                sortColumn, sortDirection,
                                pageable);

                long total = admissionRepo.getAdmissionReportCount(
                                search, status, userId, branchId,
                                admissionFrom, admissionTo);

                int totalPages = (int) Math.ceil((double) total / pageable.getPageSize());

                return new EncryptedResponse(Map.of(
                                "content", data.getContent(),
                                "totalElements", total,
                                "totalPages", totalPages));
        }

        // Helper method
        private LocalDate parseLocalDate(Object obj) {
                if (obj == null)
                        return null;
                String str = obj.toString().trim();
                if (str.isEmpty() || "null".equals(str))
                        return null;
                try {
                        return LocalDate.parse(str);
                } catch (Exception e) {
                        return null;
                }
        }

        public record AddTakingCareRequest(
                        Long admissionId,
                        Long userId,
                        String userType,
                        String userName) {
        }

        @PostMapping("/add-taking-care")
        public EncryptedResponse addTakingCare(
                        @Valid @RequestBody EncryptedRequest req)
                        throws Exception {
                var body = Json.deserialize(AddTakingCareRequest.class, req.data());

                var admission = admissionRepo.findById(body.admissionId())
                                .orElseThrow(() -> new RuntimeException("Admission not found"));

                Map<String, Object> takingCare = admission.getTakingCare();
                if (takingCare == null) {
                        takingCare = new java.util.HashMap<>();
                }

                @SuppressWarnings("unchecked")
                java.util.List<Map<String, Object>> caregivers = (java.util.List<Map<String, Object>>) takingCare
                                .computeIfAbsent("caregivers", k -> new java.util.ArrayList<>());

                boolean exists = caregivers.stream()
                                .anyMatch(c -> body.userId().equals(((Number) c.get("userId")).longValue()));

                if (!exists) {
                        Map<String, Object> caregiver = new java.util.HashMap<>();
                        caregiver.put("userId", body.userId());
                        caregiver.put("userType", body.userType());
                        caregiver.put("userName", body.userName());

                        LocalDateTime now = LocalDateTime.now();
                        caregiver.put("addedAt", now.withNano(now.getNano() / 1000000 * 1000000).toString());
                        caregivers.add(caregiver);

                        admission.setTakingCare(takingCare);
                        admission.setUpdatedAt(LocalDateTime.now());
                        admissionRepo.save(admission);
                }

                return new EncryptedResponse(Map.of("success", true, "data", admission));
        }

        public record RemoveTakingCareRequest(
                        Long admissionId,
                        Long userId) {
        }

        @PostMapping("/remove-taking-care")
        public EncryptedResponse removeTakingCare(
                        @Valid @RequestBody EncryptedRequest req)
                        throws Exception {
                var body = Json.deserialize(RemoveTakingCareRequest.class, req.data());

                var admission = admissionRepo.findById(body.admissionId())
                                .orElseThrow(() -> new RuntimeException("Admission not found"));

                Map<String, Object> takingCare = admission.getTakingCare();
                if (takingCare != null && takingCare.containsKey("caregivers")) {
                        @SuppressWarnings("unchecked")
                        java.util.List<Map<String, Object>> caregivers = (java.util.List<Map<String, Object>>) takingCare
                                        .get("caregivers");

                        caregivers.removeIf(c -> body.userId().equals(((Number) c.get("userId")).longValue()));

                        admission.setTakingCare(takingCare);
                        admission.setUpdatedAt(LocalDateTime.now());
                        admissionRepo.save(admission);
                }

                return new EncryptedResponse(Map.of("success", true, "data", admission));
        }

        public record AdmissionByIdRequest(Long admissionId) {
        }

        @PostMapping("/get-by-id")
        public EncryptedResponse getAdmissionById(
                        @Valid @RequestBody EncryptedRequest req,
                        HttpServletRequest request) throws Exception {

                var body = Json.deserialize(AdmissionByIdRequest.class, req.data());

                User loggedInUser = (User) request.getAttribute("user");
                if (loggedInUser == null) {
                        throw new IllegalArgumentException("User not authenticated");
                }

                if (body.admissionId() == null) {
                        throw new IllegalArgumentException("admissionId is required");
                }

                Long userId = loggedInUser.getId();

                Admission admission = admissionRepo.findAdmissionByIdAndUserAccess(body.admissionId(), userId);

                if (admission == null) {
                        throw new RuntimeException("Admission not found or not authorized");
                }

                return new EncryptedResponse(Map.of(
                                "success", true,
                                "data", admission));
        }

}