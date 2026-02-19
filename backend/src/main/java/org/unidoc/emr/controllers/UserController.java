package org.unidoc.emr.controllers;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.time.Period;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import org.springframework.data.domain.Page;
import java.util.Map;
import java.util.Objects;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.http.ResponseEntity;
import org.unidoc.emr.services.PdfGenerationService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestAttribute;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.unidoc.emr.controllers.PdfController.Medication;
import org.unidoc.emr.controllers.PdfController.PdfGenerationRequest;
import org.unidoc.emr.models.Admission;
import org.unidoc.emr.models.Appointment;
import org.unidoc.emr.models.ConsultationNote;
import org.unidoc.emr.models.DoctorProfile;
import org.unidoc.emr.models.Investigation;
import org.unidoc.emr.models.PatientAiSummary;
import org.unidoc.emr.models.Tenant;
import org.unidoc.emr.models.User;
import org.unidoc.emr.payloads.request.EncryptedRequest;
import org.unidoc.emr.payloads.request.LongId;
import org.unidoc.emr.payloads.request.OmniReport;
import org.unidoc.emr.payloads.request.PatientsDropdown;
import org.unidoc.emr.payloads.response.CreateNotePdfResponse;
import org.unidoc.emr.payloads.response.EncryptedResponse;
import org.unidoc.emr.repositories.AdmissionRepository;
import org.unidoc.emr.repositories.AppointmentRepository;
import org.unidoc.emr.repositories.BedRepository;
import org.unidoc.emr.repositories.BranchRepository;
import org.unidoc.emr.repositories.ConsultationNoteRepository;
import org.unidoc.emr.repositories.InvestigationRepository;
import org.unidoc.emr.repositories.IpdTemplateRepository;
import org.unidoc.emr.repositories.MedicineRepository;
import org.unidoc.emr.repositories.PatientAiSummaryRepository;
import org.unidoc.emr.repositories.PatientProfileRepository;
import org.unidoc.emr.repositories.TenantPatientRepository;
import org.unidoc.emr.repositories.RolesRepository;
import org.unidoc.emr.repositories.TemplateMasterRepository;
import org.unidoc.emr.repositories.TenantRepository;
import org.unidoc.emr.repositories.UserRepository;
import org.unidoc.emr.repositories.PatientVaccinationRepository;
import org.unidoc.emr.repositories.PatientVaccinationSummaryRepository;
import org.unidoc.emr.repositories.VaccinationMasterRepository;
import org.unidoc.emr.repositories.VaccinationCategoryRepository;
import org.unidoc.emr.models.VaccinationMaster;

import org.unidoc.emr.models.PatientProfile;
import org.unidoc.emr.models.PatientVaccination;
import org.unidoc.emr.models.PatientVaccinationSummary;
import org.unidoc.emr.models.TenantPatient;
import org.unidoc.emr.models.Branch;
import org.unidoc.emr.models.Roles;
import java.util.Set;
import java.util.HashSet;
import java.util.Optional;
import org.unidoc.emr.services.AiSummaryService;
import org.unidoc.emr.services.HtmlTemplateService;
import org.unidoc.emr.services.OpenAiService;
import org.unidoc.emr.services.TwilioService;
import org.unidoc.emr.utils.DischargeSummaryBuilder.ConsultationDetail;
import org.unidoc.emr.utils.DischargeSummaryBuilder.DischargeSummaryRequest;
import org.unidoc.emr.utils.DischargeSummaryBuilder.HomeMedication;
import org.unidoc.emr.utils.DischargeSummaryBuilder.InvestigationHistory;
import org.unidoc.emr.utils.DischargeSummaryBuilder.MedicationHistory;
import org.unidoc.emr.utils.EncryptionUtil;
import org.unidoc.emr.utils.Json;
import org.unidoc.emr.controllers.PdfController.Vitals;
import org.unidoc.emr.controllers.PdfController.PhysicalExamination;
import java.io.ByteArrayOutputStream;

import com.fasterxml.jackson.annotation.JsonAlias;
import com.fasterxml.jackson.annotation.JsonProperty;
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
import java.util.Arrays;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.transaction.Transactional;
import jakarta.validation.Valid;

import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.unidoc.emr.services.TwilioService;

@RestController
@RequestMapping("/user")
public class UserController {
  @Value("${app.environment}")
  private String environment;
  @Value("${app.frontend_url}")
  private String frontEndUrl;
  @Autowired
  private UserRepository userRepo;

  @Autowired
  private TenantRepository tenantRepository;

  @Autowired
  private BranchRepository branchRepository;

  @Autowired
  private PatientAiSummaryRepository patientAiSummaryRepository;

  @Autowired
  private IpdTemplateRepository ipdTemplateRepository;

  @Autowired
  private AdmissionRepository admissionRepository;

  @Autowired
  private PdfGenerationService pdfGenerationService;

  @Autowired
  private BedRepository bedRepository;

  @Autowired
  private PatientProfileRepository patientProfileRepository;

  @Autowired
  private TenantPatientRepository tenantPatientRepository;

  @Autowired
  private VaccinationCategoryRepository vaccinationCategoryRepository;

  @Autowired
  private PatientVaccinationRepository patientVaccinationRepository;

  @Autowired
  private PatientVaccinationSummaryRepository patientVaccinationSummaryRepository;

  @Autowired
  private VaccinationMasterRepository vaccinationMasterRepository;

  @Autowired
  private RolesRepository rolesRepository;

  @Autowired
  private HtmlTemplateService htmlTemplateService;

  @Autowired
  private TemplateMasterRepository templateMasterRepository;

  @Autowired
  private TwilioService twilioService;
  @Value("${openai.api.key}")
  private String openAiApiKey;

  @Value("${backend.api.url}")
  private String backendApiUrl;

  @Transactional
  @PostMapping("/generate-uuid")
  public <json> EncryptedResponse generateUuid(HttpServletRequest request)
      throws Exception {
    User user = (User) request.getAttribute("user");
    return new EncryptedResponse(generateUuid(user.getId()));
  }

  public String generateUuid(Long userId) {
    var uuid = UUID.randomUUID().toString();
    userRepo.updateUuid(userId, uuid);
    return uuid;
  }

  @PostMapping("/sign-out")
  public EncryptedResponse logout(HttpServletRequest request, @AuthenticationPrincipal User user) throws Exception {

    user.setJwtTimestamp(null);

    userRepo.save(user);
    return new EncryptedResponse("logged out!");
  }

  @PostMapping("/patients")
  public EncryptedResponse getPatients(
      @Valid @RequestBody EncryptedRequest req,
      HttpServletRequest request)
      throws Exception {
    User loggedInUser = (User) request.getAttribute("user");
    var body = Json.deserialize(PatientsDropdown.class, req.data());

    // Get tenant ID from logged-in user
    Long tenantId = loggedInUser.getTenant() != null ? loggedInUser.getTenant().getId() : null;

    if (tenantId == null) {
      return new EncryptedResponse(
          Map.of("success", 0, "message", "User does not belong to any tenant", "data", List.of()));
    }

    return new EncryptedResponse(Map.of("success", 1, "data", userRepo.getPatients(body.keywords(), tenantId)));
  }

  /**
   * Search for an existing patient by phone or email.
   * Used to check if a patient exists before registering in a new tenant.
   */
  public record SearchPatientRequest(String phone, String email) {
  }

  @PostMapping("/search-existing-patient")
  public EncryptedResponse searchExistingPatient(
      @Valid @RequestBody EncryptedRequest req,
      HttpServletRequest request) throws Exception {
    try {
      User loggedInUser = (User) request.getAttribute("user");
      if (loggedInUser == null) {
        throw new IllegalArgumentException("User not authenticated");
      }

      SearchPatientRequest body = Json.deserialize(SearchPatientRequest.class, req.data());

      if ((body.phone() == null || body.phone().isEmpty()) &&
          (body.email() == null || body.email().isEmpty())) {
        return new EncryptedResponse(Map.of(
            "success", false,
            "message", "Please provide phone or email to search"));
      }

      // Get tenant from logged-in user
      Tenant tenant = loggedInUser.getTenant();
      if (tenant == null) {
        throw new IllegalArgumentException("Logged-in user does not belong to any tenant");
      }

      Long tenantId = tenant.getId();

      // Search for existing user by email or phone
      User existingUser = null;
      if (body.email() != null && !body.email().isEmpty()) {
        existingUser = userRepo.findByEmail(body.email()).orElse(null);
      }
      if (existingUser == null && body.phone() != null && !body.phone().isEmpty()) {
        existingUser = userRepo.findByMobile(body.phone()).orElse(null);
      }

      if (existingUser == null) {
        return new EncryptedResponse(Map.of(
            "success", true,
            "found", false,
            "message", "No existing patient found. You can register a new patient."));
      }

      // Check if patient is already registered in this tenant
      boolean alreadyInTenant = tenantPatientRepository.existsByTenantIdAndUserId(tenantId, existingUser.getId());

      if (alreadyInTenant) {
        Optional<TenantPatient> existingTp = tenantPatientRepository.findByTenantIdAndUserId(tenantId,
            existingUser.getId());
        return new EncryptedResponse(Map.of(
            "success", true,
            "found", true,
            "alreadyInTenant", true,
            "message", "Patient is already registered in this tenant",
            "patientNumber", existingTp.map(TenantPatient::getPatientNumber).orElse(""),
            "userId", existingUser.getId()));
      }

      // Patient exists but not in this tenant - return patient details for auto-fill
      Map<String, Object> patientData = new HashMap<>();
      patientData.put("success", true);
      patientData.put("found", true);
      patientData.put("alreadyInTenant", false);
      patientData.put("message", "Existing patient found! Details will be auto-filled.");
      patientData.put("userId", existingUser.getId());
      patientData.put("firstName", existingUser.getFirstName());
      patientData.put("lastName", existingUser.getLastName());
      patientData.put("email", existingUser.getEmail());
      patientData.put("phone", existingUser.getMobile());
      patientData.put("gender", existingUser.getGender());
      patientData.put("dateOfBirth",
          existingUser.getDateOfBirth() != null ? existingUser.getDateOfBirth().toString() : null);
      patientData.put("address", existingUser.getAddress());

      // Get PatientProfile info if exists
      Optional<PatientProfile> patientProfile = patientProfileRepository.findByUserId(existingUser.getId());
      if (patientProfile.isPresent()) {
        PatientProfile pp = patientProfile.get();
        patientData.put("bloodGroup", pp.getBloodGroup());
        patientData.put("emergencyContactName", pp.getEmergencyContactName());
        patientData.put("emergencyContact", pp.getEmergencyContactNumber());
        patientData.put("abhaNumber", pp.getAbhaNumber());
        patientData.put("abhaAddress", pp.getAbhaAddress());
        patientData.put("abhaLinked", pp.getAbhaLinked());
      }

      return new EncryptedResponse(patientData);

    } catch (Exception e) {
      e.printStackTrace();
      return new EncryptedResponse(Map.of(
          "success", false,
          "message", "Error searching patient: " + e.getMessage()));
    }
  }

  /**
   * Register a new patient using the logged-in user's tenant.
   * - If patient (by email/phone) already exists in users table:
   * - Check if already registered in this tenant -> show error
   * - If not in this tenant -> create TenantPatient entry only
   * - If patient doesn't exist -> create User, PatientProfile, and TenantPatient
   */
  public record RegisterPatientRequest(
      String role,
      String firstName,
      String lastName,
      String email,
      String phone,
      String gender,
      String dateOfBirth,
      String address,
      String bloodGroup,
      String emergencyContact,
      String emergencyContactName,
      String abhaNumber,
      String documentType,
      String abhaAddress,
      Boolean abhaLinked,
      Long branchId,
      Long assignedDoctorId,
      List<Map<String, String>> insuranceDetails // NEW FIELD
  ) {

    public LocalDate parseDateOfBirth() {
      if (dateOfBirth == null || dateOfBirth.isEmpty()) {
        return null;
      }
      return LocalDate.parse(dateOfBirth);
    }
  }

  @PostMapping("/register-patient")
  @Transactional
  public EncryptedResponse registerPatient(
      @Valid @RequestBody EncryptedRequest req,
      HttpServletRequest request) throws Exception {
    try {
      User loggedInUser = (User) request.getAttribute("user");
      if (loggedInUser == null) {
        throw new IllegalArgumentException("User not authenticated");
      }

      RegisterPatientRequest body = Json.deserialize(RegisterPatientRequest.class, req.data());

      // Get tenant from logged-in user
      Tenant tenant = loggedInUser.getTenant();
      if (tenant == null) {
        throw new IllegalArgumentException("Logged-in user does not belong to any tenant");
      }

      Long tenantId = tenant.getId();

      // Check if user already exists by email or phone
      User existingUser = null;
      if (body.email() != null && !body.email().isEmpty()) {
        existingUser = userRepo.findByEmail(body.email()).orElse(null);
      }
      if (existingUser == null && body.phone() != null && !body.phone().isEmpty()) {
        existingUser = userRepo.findByMobile(body.phone()).orElse(null);
      }

      if (existingUser != null) {
        // User exists - check if already registered in this tenant
        if (tenantPatientRepository.existsByTenantIdAndUserId(tenantId, existingUser.getId())) {
          Map<String, Object> errorResponse = new HashMap<>();
          errorResponse.put("success", false);
          errorResponse.put("message", "Patient is already registered in this tenant");
          errorResponse.put("existingPatient", true);

          // Get existing tenant patient info
          Optional<TenantPatient> existingTp = tenantPatientRepository.findByTenantIdAndUserId(tenantId,
              existingUser.getId());
          if (existingTp.isPresent()) {
            errorResponse.put("patientNumber", existingTp.get().getPatientNumber());
            errorResponse.put("userId", existingUser.getId());
          }

          return new EncryptedResponse(errorResponse);
        }

        // User exists but not in this tenant - create TenantPatient entry only
        TenantPatient tenantPatient = createTenantPatientEntry(existingUser, tenant, loggedInUser, body);

        Map<String, Object> response = new HashMap<>();
        response.put("success", true);
        response.put("message", "Existing patient registered in this tenant");
        response.put("userId", existingUser.getId());
        response.put("patientNumber", tenantPatient.getPatientNumber());
        response.put("tenantPatientId", tenantPatient.getId());
        response.put("tenantId", tenantId);
        response.put("tenantName", tenant.getName());
        response.put("isExistingUser", true);

        return new EncryptedResponse(response);
      }

      // New user - create User, PatientProfile, and TenantPatient
      User patient = new User();
      patient.setFirstName(body.firstName());
      patient.setLastName(body.lastName());
      patient.setEmail(body.email());
      patient.setMobile(body.phone());
      patient.setGender(body.gender());
      patient.setDateOfBirth(body.parseDateOfBirth());
      patient.setAddress(body.address());
      patient.setTenant(tenant);

      // Generate username from email or phone
      String username;
      if (body.email() != null && !body.email().isEmpty()) {
        username = body.email().split("@")[0] + "_" + System.currentTimeMillis();
      } else {
        username = "patient_" + body.phone() + "_" + System.currentTimeMillis();
      }
      patient.setUsername(username);

      // Generate random password
      String randomPassword = generateRandomPassword();
      patient.setPassword(passwordEncoder.encode(randomPassword));

      // Set branch if provided, otherwise use logged-in user's branch
      Branch branch = null;
      if (body.branchId() != null) {
        branch = branchRepository.findById(body.branchId())
            .orElseThrow(() -> new IllegalArgumentException("Branch not found"));
        patient.setBranch(branch);
      } else if (loggedInUser.getBranch() != null) {
        branch = loggedInUser.getBranch();
        patient.setBranch(branch);
      }

      // Set patient role
      Set<Roles> roles = new HashSet<>();
      Roles patientRole = rolesRepository.findByRole("PATIENT")
          .orElseThrow(() -> new IllegalArgumentException("PATIENT role not found"));
      roles.add(patientRole);
      patient.setRoles(roles);

      patient.setIsActive(true);
      patient.setIsDeleted(false);
      patient.setJwtTimestamp(System.currentTimeMillis());
      patient.setCreatedBy(loggedInUser.getId());

      User savedPatient = userRepo.save(patient);

      // Create PatientProfile
      PatientProfile patientProfile = new PatientProfile();
      patientProfile.setUser(savedPatient);
      patientProfile.setBloodGroup(body.bloodGroup() != null ? body.bloodGroup() : "");
      patientProfile.setEmergencyContactNumber(body.emergencyContact());
      patientProfile.setEmergencyContactName(body.emergencyContactName());
      patientProfile.setAbhaNumber(body.abhaNumber());
      patientProfile.setAbhaAddress(body.abhaAddress());
      patientProfile.setAbhaLinked(body.abhaLinked());

      if (body.assignedDoctorId() != null) {
        User primaryDoctor = userRepo.findById(body.assignedDoctorId())
            .orElseThrow(() -> new IllegalArgumentException("Primary doctor not found"));
        patientProfile.setPrimaryDoctor(primaryDoctor);
      }

      patientProfileRepository.save(patientProfile);

      // Create TenantPatient record
      TenantPatient tenantPatient = createTenantPatientEntry(savedPatient, tenant, loggedInUser, body);

      // Build response
      Map<String, Object> response = new HashMap<>();
      response.put("success", true);
      response.put("message", "Patient registered successfully");
      response.put("userId", savedPatient.getId());
      response.put("patientNumber", tenantPatient.getPatientNumber());
      response.put("tenantPatientId", tenantPatient.getId());
      response.put("tenantId", tenantId);
      response.put("tenantName", tenant.getName());
      response.put("isNewUser", true);

      return new EncryptedResponse(response);

    } catch (IllegalArgumentException e) {
      e.printStackTrace();
      Map<String, Object> errorResponse = new HashMap<>();
      errorResponse.put("success", false);
      errorResponse.put("message", e.getMessage());
      return new EncryptedResponse(errorResponse);
    } catch (Exception e) {
      e.printStackTrace();
      Map<String, Object> errorResponse = new HashMap<>();
      errorResponse.put("success", false);
      errorResponse.put("message", "Patient registration failed: " + e.getMessage());
      return new EncryptedResponse(errorResponse);
    }
  }

  /**
   * Creates a TenantPatient entry for a user in a tenant
   */
  public TenantPatient createTenantPatientEntry(User user, Tenant tenant, User loggedInUser,
      RegisterPatientRequest body) {
    TenantPatient tenantPatient = new TenantPatient();
    tenantPatient.setUser(user);
    tenantPatient.setTenant(tenant);
    tenantPatient.setPatientNumber(generatePatientNumber(tenant.getId()));
    tenantPatient.setBloodGroup(body.bloodGroup());
    tenantPatient.setEmergencyContactName(body.emergencyContactName());
    tenantPatient.setEmergencyContactNumber(body.emergencyContact());
    tenantPatient.setAbhaNumber(body.abhaNumber());
    tenantPatient.setAbhaAddress(body.abhaAddress());
    tenantPatient.setAbhaLinked(body.abhaLinked());
    tenantPatient.setIsActive(true);
    tenantPatient.setCreatedBy(loggedInUser.getId());

    // Set branch
    if (body.branchId() != null) {
      Branch branch = branchRepository.findById(body.branchId()).orElse(null);
      tenantPatient.setBranch(branch);
    } else if (loggedInUser.getBranch() != null) {
      tenantPatient.setBranch(loggedInUser.getBranch());
    }

    // Set primary doctor if provided
    if (body.assignedDoctorId() != null) {
      User primaryDoctor = userRepo.findById(body.assignedDoctorId()).orElse(null);
      tenantPatient.setPrimaryDoctor(primaryDoctor);
    }

    return tenantPatientRepository.save(tenantPatient);
  }

  /**
   * Generates a unique patient number for a tenant.
   * Format: PAT-{tenantId}-{sequentialNumber}
   */
  private String generatePatientNumber(Long tenantId) {
    Long count = tenantPatientRepository.countByTenantId(tenantId);
    return String.format("PAT-%d-%06d", tenantId, count + 1);
  }

  /**
   * Generates a random password for patient accounts.
   */
  private String generateRandomPassword() {
    String chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%";
    StringBuilder password = new StringBuilder();
    java.util.Random random = new java.util.Random();
    for (int i = 0; i < 10; i++) {
      password.append(chars.charAt(random.nextInt(chars.length())));
    }
    return password.toString();
  }

  public record PatientsWithAppointmentsRequest(
      String keywords,

      @JsonProperty("patient_type") // ← accept this name from JSON
      @JsonAlias({
          "patientType", "patient_type" }) // ← accept both if you want
      String patientType) {
  }

  @PostMapping("/patients-with-appointments")
  public EncryptedResponse getPatientsWithAppointments(
      @Valid @RequestBody EncryptedRequest req,
      HttpServletRequest request) throws Exception {

    User loggedInUser = (User) request.getAttribute("user");
    if (loggedInUser == null || loggedInUser.getTenant() == null) {
      throw new IllegalStateException("Invalid user or tenant context");
    }
    if (loggedInUser.getBranch() == null) {
      throw new IllegalStateException("Invalid user or branch context");
    }

    // Use the new specific DTO
    PatientsWithAppointmentsRequest body = Json.deserialize(PatientsWithAppointmentsRequest.class, req.data());

    Long userId = loggedInUser.getId();
    Long branchId = loggedInUser.getBranch().getId();

    List<Map<String, Object>> patients = userRepo.getPatientsWithAppointments(
        body.keywords(),
        userId,
        branchId,
        body.patientType() // clean access - no raw json parsing
    );

    return new EncryptedResponse(
        Map.of("success", 1, "data", patients));
  }

  @PostMapping("/doctors")
  public EncryptedResponse getDoctors(
      @Valid @RequestBody EncryptedRequest req, HttpServletRequest request)
      throws Exception {
    User user = (User) request.getAttribute("user");
    var tenantId = user.getTenant() != null ? user.getTenant().getId() : null;

    var body = Json.deserialize(PatientsDropdown.class, req.data());

    return new EncryptedResponse(Map.of("success", 1, "data", userRepo.getDoctors(body.keywords(), tenantId)));
  }

  @PostMapping("/tenants")
  public EncryptedResponse getTenants(
      @Valid @RequestBody EncryptedRequest req) throws Exception {

    var body = Json.deserialize(PatientsDropdown.class, req.data());
    String input = body.keywords();

    Long idFilter = null;
    String searchFilter = null;

    if (input != null && !input.trim().isEmpty()) {
      // Try to parse as ID first
      try {
        idFilter = Long.parseLong(input.trim());
      } catch (NumberFormatException e) {
        // Not a number → treat as search
        searchFilter = input;
      }
    }

    var tenants = tenantRepository.findByKeywordsOrId(searchFilter, idFilter);
    return new EncryptedResponse(Map.of("success", 1, "data", tenants));
  }

  public record BranchSearchRequest(String keywords, Long tenantId) {
  }

  @PostMapping("/branches")
  public EncryptedResponse getBranches(
      @Valid @RequestBody EncryptedRequest req) throws Exception {

    var body = Json.deserialize(BranchSearchRequest.class, req.data());
    String input = body.keywords();
    Long tenantId = body.tenantId();

    Long idFilter = null;
    String searchFilter = null;

    if (input != null && !input.trim().isEmpty()) {
      try {
        idFilter = Long.parseLong(input.trim());
      } catch (NumberFormatException e) {
        searchFilter = input;
      }
    }

    List<Map<String, Object>> branches;
    if (tenantId != null) {
      branches = branchRepository.findByKeywordsOrIdAndTenant(searchFilter, idFilter, tenantId);
    } else {
      branches = branchRepository.findByKeywordsOrIdAll(searchFilter, idFilter);
    }

    return new EncryptedResponse(Map.of("success", 1, "data", branches));
  }

  public record createAppointmentRequest(
      Long patientId,
      Long doctorId,
      String appointmentDate,
      String appointmentTime,
      Map<String, String> vitals) {
  }

  @Autowired
  private AppointmentRepository appointmentRepository;

  @Autowired
  private InvestigationRepository investigationRepository;

  @Autowired
  private MedicineRepository medicineRepository;

  @PostMapping("/investigations")
  public EncryptedResponse getInvestigations(
      @Valid @RequestBody EncryptedRequest req)
      throws Exception {
    var body = Json.deserialize(PatientsDropdown.class, req.data());

    // Default limit to 50 if not provided
    Integer limit = 50;

    List<Map<String, Object>> investigations;

    if (body.keywords() == null || body.keywords().trim().isEmpty()) {
      // Get first 50 investigations when no search term
      investigations = templateMasterRepository.searchInvestigationsWithRanking("", limit);
    } else {
      // Search with ranking when search term provided
      investigations = templateMasterRepository.searchInvestigationsWithRanking(
          body.keywords(),
          limit);
    }

    var response = investigations.stream()
        .map(inv -> {
          var map = new HashMap<String, Object>();
          map.put("value", inv.get("id"));
          map.put("label", inv.get("name"));
          map.put("code", inv.get("code") != null ? inv.get("code") : "");
          return map;
        })
        .toList();

    return new EncryptedResponse(Map.of("success", 1, "data", response));
  }

  @PostMapping("/medicines")
  public EncryptedResponse getMedicines(
      @Valid @RequestBody EncryptedRequest req)
      throws Exception {
    var body = Json.deserialize(PatientsDropdown.class, req.data());
    var medicines = medicineRepository.findByKeyword(body.keywords());
    var response = medicines.stream()
        .map(med -> Map.of(
            "value", med.getMedicineId(),
            "label", med.getMedicineName(),
            "form", med.getForm() != null ? med.getForm() : "",
            "manufacturer", med.getManufacturerName() != null ? med.getManufacturerName() : "",
            "composition", med.getShortComposition1() != null ? med.getShortComposition1() : ""))
        .toList();
    return new EncryptedResponse(Map.of("success", 1, "data", response));
  }

  @PostMapping("/save-appoinment")
  public EncryptedResponse createAppointment(@RequestBody EncryptedRequest req, HttpServletRequest request)
      throws Exception {
    User user = (User) request.getAttribute("user");
    var body = Json.deserialize(createAppointmentRequest.class, req.data());
    Appointment appointment = new Appointment();

    Long patientId = body.patientId();
    Long doctorId = body.doctorId();

    userRepo.findById(patientId)
        .orElseThrow(() -> new RuntimeException("Patient not found"));
    User doctor = userRepo.findById(doctorId)
        .orElseThrow(() -> new RuntimeException("Doctor not found"));

    appointment.setPatientId(patientId);
    appointment.setDoctorId(doctorId);
    appointment.setTenantId(doctor.getTenant() != null ? doctor.getTenant().getId() : null);
    appointment.setBranchId(doctor.getBranch() != null ? doctor.getBranch().getId() : null);
    appointment.setCreatedBy(user.getId());
    appointment.setCreatedAt(LocalDateTime.now());
    appointment.setUpdatedAt(LocalDateTime.now());
    appointment.setAppointmentDate(LocalDate.parse(body.appointmentDate()));
    if (body.appointmentTime() != null && !body.appointmentTime().isEmpty()) {
      appointment.setAppointmentTime(java.time.LocalTime.parse(body.appointmentTime()));
    }

    Map<String, String> vitals = body.vitals();

    appointment = appointmentRepository.save(appointment);

    if (vitals != null && !vitals.isEmpty()) {
      ConsultationNote note = new ConsultationNote();
      note.setPatientId(patientId);
      note.setAppointmentId(appointment.getId());
      note.setDoctorId(doctorId);
      note.setCreatedAt(LocalDateTime.now());
      note.setUpdatedAt(LocalDateTime.now());

      String timestamp = new java.text.SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'")
          .format(new java.util.Date());
      String createdBy = String.valueOf(user != null ? user.getId() : doctorId);
      String userRole = user != null ? user.getRoles().stream()
          .map(role -> role.getRole())
          .findFirst()
          .orElse("UNKNOWN") : "UNKNOWN";

      String createdByName = "";
      if (user != null) {
        createdByName = ((user.getFirstName() != null ? user.getFirstName() : "") +
            " " + (user.getLastName() != null ? user.getLastName() : "")).trim();
      }

      Map<String, Object> noteContent = new java.util.HashMap<>();

      List<Map<String, Object>> vitalsHistory = new java.util.ArrayList<>();
      Map<String, Object> vitalsEntry = new java.util.HashMap<>();
      vitalsEntry.put("bloodPressure", vitals.get("bp"));
      vitalsEntry.put("pulseRate", vitals.get("pulseRate"));
      vitalsEntry.put("spo2", vitals.get("spo2"));
      vitalsEntry.put("weight", vitals.get("weight"));
      vitalsEntry.put("temperature", vitals.get("temperature"));
      vitalsEntry.put("respiratoryRate", vitals.get("respiratoryRate"));
      vitalsEntry.put("bloodSugar", vitals.get("rbs"));
      vitalsEntry.put("height", vitals.get("height"));
      vitalsEntry.put("timestamp", timestamp);
      vitalsEntry.put("createdBy", createdBy);
      vitalsEntry.put("createdByName", createdByName);
      vitalsEntry.put("role", userRole);
      vitalsEntry.put("id", "vital-" + java.util.UUID.randomUUID().toString());
      vitalsHistory.add(vitalsEntry);

      noteContent.put("vitalsHistory", vitalsHistory);

      note.setNoteContent(noteContent);
      consultationNoteRepository.save(note);
    }
    if (!Set.of("staging", "local").contains(this.environment.toLowerCase())) {
      try {

        Tenant tenant = user.getTenant();

        String doctorName = (doctor.getFirstName() != null ? doctor.getFirstName() : "") + " " +
            (doctor.getLastName() != null ? doctor.getLastName() : "");
        String tenantName = tenant.getName() != null ? tenant.getName() : "Our Clinic";

        User patient = userRepo.findById(body.patientId())
            .orElseThrow(() -> new RuntimeException("Patient not found"));
        twilioService.sendAppointmentBookingNotification(
            patient.getMobile(),
            doctorName.trim(),
            appointment.getAppointmentDate(),
            appointment.getAppointmentTime(),
            tenantName);
      } catch (Exception e) {
        System.err.println("WhatsApp notification failed: " + e.getMessage());
      }
    }
    return new EncryptedResponse(Map.of("success", true, "data", appointment));

  }

  public record RescheduleAppointmentRequest(
      Long appointmentId,
      String appointmentDate,
      String appointmentTime) {
  }

  @PostMapping("/reschedule-appointment")
  public EncryptedResponse rescheduleAppointment(@RequestBody EncryptedRequest req, HttpServletRequest request)
      throws Exception {
    User user = (User) request.getAttribute("user");
    var body = Json.deserialize(RescheduleAppointmentRequest.class, req.data());

    if (body.appointmentId() == null) {
      return new EncryptedResponse(Map.of("success", false, "message", "Appointment ID is required"));
    }

    try {

      Appointment appointment = appointmentRepository.findById(body.appointmentId())
          .orElseThrow(() -> new RuntimeException("Appointment not found"));

      if (!"SCHEDULED".equals(appointment.getStatus())) {
        return new EncryptedResponse(Map.of(
            "success", false,
            "message", "Only scheduled appointments can be rescheduled"));
      }

      if (body.appointmentDate() != null && !body.appointmentDate().isEmpty()) {
        appointment.setAppointmentDate(LocalDate.parse(body.appointmentDate()));
      }

      if (body.appointmentTime() != null && !body.appointmentTime().isEmpty()) {
        appointment.setAppointmentTime(java.time.LocalTime.parse(body.appointmentTime()));
      }

      appointment.setUpdatedAt(LocalDateTime.now());
      appointment = appointmentRepository.save(appointment);

      return new EncryptedResponse(Map.of(
          "success", true,
          "message", "Appointment rescheduled successfully",
          "data", appointment));

    } catch (Exception e) {
      return new EncryptedResponse(Map.of(
          "success", false,
          "message", "Failed to reschedule appointment: " + e.getMessage()));
    }
  }

  @PostMapping("/patient-report")
  public EncryptedResponse getPatientReport(
      @Valid @RequestBody EncryptedRequest req,
      HttpServletRequest request)
      throws Exception {
    User loggedInUser = (User) request.getAttribute("user");
    var body = Json.deserialize(OmniReport.class, req.data());

    var pageable = body.pageable();
    var search = body.search();

    // Get tenant ID from logged-in user
    Long tenantId = loggedInUser.getTenant() != null ? loggedInUser.getTenant().getId() : null;

    if (tenantId == null) {
      return new EncryptedResponse(Map.of("success", 0, "message", "User does not belong to any tenant"));
    }

    var res = userRepo.getPatientReport(search, tenantId, pageable);

    return new EncryptedResponse(res);
  }

  @PostMapping("/download-patient-report")
  public ResponseEntity<byte[]> downloadPatientReport(
      @Valid @RequestBody EncryptedRequest req,
      HttpServletRequest request)
      throws Exception {
    User loggedInUser = (User) request.getAttribute("user");
    var body = Json.deserialize(OmniReport.class, req.data());

    var search = body.search();
    Long tenantId = loggedInUser.getTenant() != null ? loggedInUser.getTenant().getId() : null;

    if (tenantId == null) {
      throw new IllegalStateException("User does not belong to any tenant");
    }

    // Create new pageable with large size from existing sort, or default
    Pageable pageable = org.springframework.data.domain.PageRequest.of(0, 10000, 
        body.pageable().getSort() != null ? body.pageable().getSort() : org.springframework.data.domain.Sort.unsorted());

    var page = userRepo.getPatientReport(search, tenantId, pageable);
    List<Map<String, Object>> patients = page.getContent();

    try (org.apache.poi.xssf.usermodel.XSSFWorkbook workbook = new org.apache.poi.xssf.usermodel.XSSFWorkbook()) {
      var sheet = workbook.createSheet("Patients");
      
      // Header
      var headerRow = sheet.createRow(0);
      String[] columns = {"Patient No.", "First Name", "Last Name", "Mobile", "Email", "Gender", "Date of Birth", "Blood Group", "Address"};
      for (int i = 0; i < columns.length; i++) {
        var cell = headerRow.createCell(i);
        cell.setCellValue(columns[i]);
        var style = workbook.createCellStyle();
        var font = workbook.createFont();
        font.setBold(true);
        style.setFont(font);
        cell.setCellStyle(style);
      }

      // Data
      int rowIdx = 1;
      for (Map<String, Object> p : patients) {
        var row = sheet.createRow(rowIdx++);
        row.createCell(0).setCellValue(Objects.toString(p.get("patient_number"), ""));
        row.createCell(1).setCellValue(Objects.toString(p.get("first_name"), ""));
        row.createCell(2).setCellValue(Objects.toString(p.get("last_name"), ""));
        row.createCell(3).setCellValue(Objects.toString(p.get("mobile"), ""));
        row.createCell(4).setCellValue(Objects.toString(p.get("email"), ""));
        row.createCell(5).setCellValue(Objects.toString(p.get("gender"), ""));
        row.createCell(6).setCellValue(formatDate(p.get("date_of_birth")));
        row.createCell(7).setCellValue(Objects.toString(p.get("blood_group"), ""));
        row.createCell(8).setCellValue(Objects.toString(p.get("address"), ""));
      }
      
      // Auto-size columns
      for (int i = 0; i < columns.length; i++) {
        sheet.autoSizeColumn(i);
      }

      java.io.ByteArrayOutputStream out = new java.io.ByteArrayOutputStream();
      workbook.write(out);

      return ResponseEntity.ok()
          .header(org.springframework.http.HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=patients_report.xlsx")
          .contentType(org.springframework.http.MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"))
          .body(out.toByteArray());
    }
  }

  private String formatDate(Object dateObj) {
      if (dateObj == null) return "";
      try {
          if (dateObj instanceof java.sql.Date) {
              return ((java.sql.Date) dateObj).toLocalDate().format(java.time.format.DateTimeFormatter.ofPattern("dd-MM-yyyy"));
          } else if (dateObj instanceof java.sql.Timestamp) {
              return ((java.sql.Timestamp) dateObj).toLocalDateTime().format(java.time.format.DateTimeFormatter.ofPattern("dd-MM-yyyy"));
          }
           else if (dateObj instanceof java.time.LocalDate) {
              return ((java.time.LocalDate) dateObj).format(java.time.format.DateTimeFormatter.ofPattern("dd-MM-yyyy"));
          }
          return dateObj.toString();
      } catch (Exception e) {
          return dateObj.toString();
      }
  }

  @PostMapping("/appoinment-report")
  public EncryptedResponse getAppoinmentReport(
      @Valid @RequestBody EncryptedRequest req,
      HttpServletRequest request) throws Exception {

    var body = Json.deserialize(OmniReport.class, req.data());
    User user = (User) request.getAttribute("user");

    var custom = body.custom();
    String search = body.search();
    String status = custom.get("status") != null ? custom.get("status").toString() : null;

    // Date filters
    LocalDate appointmentFrom = null;
    LocalDate appointmentTo = null;

    if (custom.get("appointmentFrom") != null) {
      String fromDate = custom.get("appointmentFrom").toString().trim();
      if (!fromDate.isEmpty() && !fromDate.equals("null")) {
        try {
          appointmentFrom = LocalDate.parse(fromDate);
        } catch (Exception e) {
          appointmentFrom = null;
        }
      }
    }

    if (custom.get("appointmentTo") != null) {
      String toDate = custom.get("appointmentTo").toString().trim();
      if (!toDate.isEmpty() && !toDate.equals("null")) {
        try {
          appointmentTo = LocalDate.parse(toDate);
        } catch (Exception e) {
          appointmentTo = null;
        }
      }
    }

    // Extract sort parameters
    String sortColumn = "appointmentDate";
    String sortDirection = "DESC";

    var sortData = body.sort();
    if (sortData != null) {
      String requestedColumn = sortData.column();

      if ("patientName".equals(requestedColumn)) {
        sortColumn = "patientName";
      } else if ("patientMobile".equals(requestedColumn)) {
        sortColumn = "patientMobile";
      } else if ("doctorName".equals(requestedColumn)) {
        sortColumn = "doctorName";
      } else if ("appointmentDate".equals(requestedColumn)) {
        sortColumn = "appointmentDate";
      }

      int direction = sortData.direction();
      sortDirection = (direction == 1) ? "DESC" : "ASC";
    }

    // ADD THIS DEBUG LOG
    System.out.println("Sort Column: " + sortColumn + ", Direction: " + sortDirection);

    Pageable pageable = PageRequest.of(
        body.pagination().page(),
        body.pagination().size());

    Long userId = user != null ? user.getId() : null;
    Long branchId = user != null && user.getBranch() != null ? user.getBranch().getId() : null;

    var res = appointmentRepository.getAppointmentReport(
        search,
        status,
        userId,
        appointmentFrom,
        appointmentTo,
        branchId,
        sortColumn,
        sortDirection,
        pageable);
    return new EncryptedResponse(res);
  }

  public record CalendarAppointmentsRequest(
      Long doctorId,
      String startDate,
      String endDate) {
  }

  @PostMapping("/calendar-appointments")
  public EncryptedResponse getCalendarAppointments(
      @Valid @RequestBody EncryptedRequest req, HttpServletRequest request)
      throws Exception {
    var body = Json.deserialize(CalendarAppointmentsRequest.class, req.data());
    User user = (User) request.getAttribute("user");

    Long doctorId = body.doctorId();
    if (doctorId == null) {
      doctorId = user.getId();
    }

    LocalDate startDate = LocalDate.parse(body.startDate());
    LocalDate endDate = LocalDate.parse(body.endDate());

    var appointments = appointmentRepository.getCalendarAppointments(doctorId, startDate, endDate);

    return new EncryptedResponse(Map.of("success", true, "data", appointments));
  }

  @PostMapping("/patient-info")
  public EncryptedResponse getPatientInfo(
      @Valid @RequestBody EncryptedRequest req)
      throws Exception {
    var body = Json.deserialize(LongId.class, req.data());

    return new EncryptedResponse(Map.of("success", 1, "data", userRepo.getPatientInfo(body.id())));
  }

  public record NoteRequest(
      Long patientId,
      Long appointmentId,
      Long admissionId,
      Map<String, Object> noteContent) {
  }

  public record IpdNoteRequest(
      Long patientId,
      Long admissionId,
      Map<String, Object> noteContent) {
  }

  public record CreateNoteWithPdfRequest(
      Long patientId,
      Long appointmentId,
      Long admissionId,
      Map<String, Object> noteContent,
      Boolean isDownload // Optional, defaults to true
  ) {
  }

  public record AppointmentDetailsWithPdfRequest(
      Long patientId,
      Long appointmentId,
      Long admissionId,
      Map<String, Object> noteContent,
      Boolean isDownload // Optional, defaults to true
  ) {
  }

  public record AddIpdVitalsRequest(
      Long patientId,
      Long admissionId,
      Map<String, Object> vitals) {
  }

  @Autowired
  private ConsultationNoteRepository consultationNoteRepository;

  public record GetNotesByAppointmentRequest(Long appointmentId) {
  }

  public record GetNotesByPatientRequest(Long patientId) {
  }

  @PostMapping("/get-notes-by-appointment")
  public EncryptedResponse getNotesByAppointment(
      @Valid @RequestBody EncryptedRequest req)
      throws Exception {
    var body = Json.deserialize(GetNotesByAppointmentRequest.class, req.data());
    var notes = consultationNoteRepository.findByAppointmentId(body.appointmentId());
    return new EncryptedResponse(Map.of("success", 1, "data", notes));
  }

  @PostMapping("/get-notes-by-patient")
  public EncryptedResponse getNotesByPatient(
      @Valid @RequestBody EncryptedRequest req)
      throws Exception {
    var body = Json.deserialize(GetNotesByPatientRequest.class, req.data());
    var notes = consultationNoteRepository.findByPatientIdOrderByUpdatedAtDesc(body.patientId());
    return new EncryptedResponse(Map.of("success", 1, "data", notes));
  }

  @Transactional
  @PostMapping("/create-note")
  public EncryptedResponse createNote(
      @Valid @RequestBody EncryptedRequest req,
      HttpServletRequest request) throws Exception {
    try {
      // CHANGED: Use new request class
      var body = Json.deserialize(CreateNoteWithPdfRequest.class, req.data());
      User user = (User) request.getAttribute("user");

      // ADDED: isDownload handling
      boolean isDownload = body.isDownload() != null ? body.isDownload() : true;

      ConsultationNote note = consultationNoteRepository.findByAppointmentId(body.appointmentId())
          .stream()
          .findFirst()
          .orElse(new ConsultationNote());
      boolean isEdit = note.getId() != null;
      Map<String, Object> previousNoteContent = null;
      if (isEdit) {
        previousNoteContent = note.getNoteContent() != null
            ? new java.util.HashMap<>(note.getNoteContent())
            : null;
      }
      note.setPatientId(body.patientId());
      note.setAppointmentId(body.appointmentId());
      note.setDoctorId(user.getId());
      note.setConsultationType("opd");
      Map<String, Object> noteContent = note.getNoteContent() != null
          ? new java.util.HashMap<>(note.getNoteContent())
          : new java.util.HashMap<>();
      if (body.noteContent().containsKey("chiefComplaint")) {
        noteContent.put("chiefComplaint", body.noteContent().get("chiefComplaint"));
      }
      if (body.noteContent().containsKey("clinicalSummary")) {
        noteContent.put("clinicalSummary", body.noteContent().get("clinicalSummary"));
      }
      if (body.noteContent().containsKey("language")) {
        noteContent.put("language", body.noteContent().get("language"));
      }
      String timestamp = new java.text.SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'")
          .format(new java.util.Date());
      String createdBy = String.valueOf(user.getId());
      String userRole = user.getRoles().stream()
          .map(role -> role.getRole())
          .findFirst()
          .orElse("UNKNOWN");
      final String createdByName = ((user.getFirstName() != null ? user.getFirstName() : "") +
          " " + (user.getLastName() != null ? user.getLastName() : "")).trim();
      java.util.function.BiConsumer<String, Object> addToHistory = (historyKey, data) -> {
        @SuppressWarnings("unchecked")
        List<Map<String, Object>> history = (List<Map<String, Object>>) noteContent.computeIfAbsent(historyKey,
            k -> new java.util.ArrayList<>());
        Map<String, Object> entry = new java.util.HashMap<>();
        entry.put("timestamp", timestamp);
        entry.put("createdBy", createdBy);
        entry.put("createdByName", createdByName);
        entry.put("role", userRole);
        entry.put("id", java.util.UUID.randomUUID().toString());
        if (historyKey.equals("vitalsHistory")) {
          @SuppressWarnings("unchecked")
          Map<String, Object> vitalsData = (Map<String, Object>) data;
          entry.putAll(vitalsData);
        } else if (historyKey.equals("physicalExaminationHistory")) {
          entry.put("physicalExamination", data);
        } else if (historyKey.equals("investigationsHistory")) {
          @SuppressWarnings("unchecked")
          List<Map<String, Object>> investigations = (List<Map<String, Object>>) data;
          List<Map<String, Object>> investigationsWithIds = new java.util.ArrayList<>();
          for (Map<String, Object> inv : investigations) {
            Map<String, Object> invWithId = new java.util.HashMap<>(inv);
            investigationsWithIds.add(invWithId);
          }
          entry.put("investigations", investigationsWithIds);
        } else if (historyKey.equals("medicationsHistory")) {
          @SuppressWarnings("unchecked")
          List<Map<String, Object>> medications = (List<Map<String, Object>>) data;
          List<Map<String, Object>> medicationsWithIds = new java.util.ArrayList<>();
          for (Map<String, Object> med : medications) {
            Map<String, Object> medWithId = new java.util.HashMap<>(med);
            medWithId.put("id", java.util.UUID.randomUUID().toString());
            medicationsWithIds.add(medWithId);
          }
          entry.put("medications", medicationsWithIds);
        } else if (historyKey.equals("adviceHistory")) {
          entry.put("advice", data);
        } else if (historyKey.equals("followUpPlanHistory")) {
          entry.put("followUpPlan", data);
        } else if (historyKey.equals("referralPlanHistory")) {
          entry.put("referralPlan", data);
        }
        history.add(entry);
      };
      if (body.noteContent().containsKey("vitals")) {
        addToHistory.accept("vitalsHistory", body.noteContent().get("vitals"));
      }
      if (body.noteContent().containsKey("physicalExamination")) {
        addToHistory.accept("physicalExaminationHistory", body.noteContent().get("physicalExamination"));
      }
      if (body.noteContent().containsKey("managementPlan")) {
        @SuppressWarnings("unchecked")
        Map<String, Object> managementPlan = (Map<String, Object>) body.noteContent().get("managementPlan");
        if (managementPlan.containsKey("investigations")) {
          addToHistory.accept("investigationsHistory", managementPlan.get("investigations"));
        }
        if (managementPlan.containsKey("medications")) {
          addToHistory.accept("medicationsHistory", managementPlan.get("medications"));
        }
        if (managementPlan.containsKey("advice")) {
          addToHistory.accept("adviceHistory", managementPlan.get("advice"));
        }
        if (managementPlan.containsKey("followUpPlan")) {
          addToHistory.accept("followUpPlanHistory", managementPlan.get("followUpPlan"));
        }
        if (managementPlan.containsKey("referralPlan")) {
          addToHistory.accept("referralPlanHistory", managementPlan.get("referralPlan"));
        }
      }
      if (isEdit && previousNoteContent != null) {
        @SuppressWarnings("unchecked")
        List<Map<String, Object>> versionHistory = (List<Map<String, Object>>) noteContent.computeIfAbsent(
            "versionHistory",
            k -> new java.util.ArrayList<>());
        for (Map<String, Object> version : versionHistory) {
          if (version.get("isAbandoned") == null || !(Boolean) version.get("isAbandoned")) {
            version.put("isAbandoned", true);
            version.put("abandonedAt", timestamp);
            version.put("abandonedBy", createdBy);
            version.put("abandonedByName", createdByName);
          }
        }
        previousNoteContent.remove("versionHistory");
        previousNoteContent.remove("auditLog");
        Map<String, Object> versionEntry = new java.util.HashMap<>();
        versionEntry.put("versionId", java.util.UUID.randomUUID().toString());
        versionEntry.put("timestamp", timestamp);
        versionEntry.put("editedBy", createdBy);
        versionEntry.put("editedByName", createdByName);
        versionEntry.put("editedRole", userRole);
        versionEntry.put("isAbandoned", false);
        versionEntry.put("previousContent", previousNoteContent);
        versionHistory.add(versionEntry);
        @SuppressWarnings("unchecked")
        List<Map<String, Object>> auditLog = (List<Map<String, Object>>) noteContent.computeIfAbsent("auditLog",
            k -> new java.util.ArrayList<>());
        Map<String, Object> auditEntry = new java.util.HashMap<>();
        auditEntry.put("action", "EDIT");
        auditEntry.put("timestamp", timestamp);
        auditEntry.put("userId", createdBy);
        auditEntry.put("userName", createdByName);
        auditEntry.put("userRole", userRole);
        auditEntry.put("description", "Consultation note edited");
        auditLog.add(auditEntry);
      } else {
        @SuppressWarnings("unchecked")
        List<Map<String, Object>> auditLog = (List<Map<String, Object>>) noteContent.computeIfAbsent("auditLog",
            k -> new java.util.ArrayList<>());
        Map<String, Object> auditEntry = new java.util.HashMap<>();
        auditEntry.put("action", "CREATE");
        auditEntry.put("timestamp", timestamp);
        auditEntry.put("userId", createdBy);
        auditEntry.put("userName", createdByName);
        auditEntry.put("userRole", userRole);
        auditEntry.put("description", "Consultation note created");
        auditLog.add(auditEntry);
      }
      note.setNoteContent(noteContent);
      note.setUpdatedAt(LocalDateTime.now());
      if (note.getCreatedAt() == null) {
        note.setCreatedAt(LocalDateTime.now());
      }
      note = consultationNoteRepository.save(note);

      System.out.println(body.appointmentId() + " - " + (isEdit ? "Note edited" : "Note created"));
      Appointment appointment = appointmentRepository.findById(body.appointmentId())
          .orElseThrow(() -> new RuntimeException("Appointment not found"));
      appointment.setStatus("COMPLETED");
      appointment.setUpdatedAt(LocalDateTime.now());
      appointmentRepository.save(appointment);

      // Delegate PDF generation and notification to getAppointmentDetails
      return getAppointmentDetails(body.appointmentId(), request, "create");

    } catch (NullPointerException e) {
      e.printStackTrace();
      Map<String, Object> error = new HashMap<>();
      error.put("success", false);
      error.put("message", "A required value was missing: " + e.getMessage());
      return new EncryptedResponse(error);
    } catch (Exception e) {
      e.printStackTrace();
      Map<String, Object> error = new HashMap<>();
      error.put("success", false);
      error.put("message", "Failed to create note: " + e.getMessage());
      return new EncryptedResponse(error);
    }
  }

  private PdfGenerationRequest buildPdfRequest(ConsultationNote note, User doctor, CreateNoteWithPdfRequest body,
      Appointment appointment, List<PatientVaccination> vaccinationList,
      PatientVaccinationSummary vaccinationSummary, Map<Long, String> vaccineNameMap) {
    PdfGenerationRequest req = new PdfGenerationRequest();

    req.setMilestoneHistory(note.getMilestoneHistoryContent());

    // Fallback: If current note has no milestones, check other notes for this
    // patient
    if (req.getMilestoneHistory() == null || req.getMilestoneHistory().isEmpty()) {
      try {
        List<ConsultationNote> patientNotes = consultationNoteRepository
            .findByPatientIdOrderByUpdatedAtDesc(note.getPatientId());
        for (ConsultationNote n : patientNotes) {
          Map<String, Object> mh = n.getMilestoneHistoryContent();
          if (mh != null && !mh.isEmpty()) {
            // Check if it has real data (not just metadata)
            boolean hasData = false;
            if (mh.containsKey("milestones")) {
              hasData = true;
            } else {
              for (String key : mh.keySet()) {
                if (!"update_date_history".equals(key)) {
                  hasData = true;
                  break;
                }
              }
            }

            if (hasData) {
              System.out.println("DEBUG: Found milestone history in another note (ID: " + n.getId() + ")");
              req.setMilestoneHistory(mh);
              break;
            }
          }
        }
      } catch (Exception e) {
        System.err.println("Error fetching fallback milestones: " + e.getMessage());
      }
    }

    req.setVaccinationList(vaccinationList);
    req.setVaccinationSummary(vaccinationSummary);
    req.setVaccineNameMap(vaccineNameMap);

    // Build Categorized Vaccination List
    if (vaccinationList != null && !vaccinationList.isEmpty()) {
      List<PdfController.DisplayVaccination> displayList = new java.util.ArrayList<>();
      for (PatientVaccination pv : vaccinationList) {
        try {
          java.util.Optional<org.unidoc.emr.models.VaccinationMaster> vmOpt = vaccinationMasterRepository
              .findById(pv.getVaccinationId());
          if (vmOpt.isPresent()) {
            org.unidoc.emr.models.VaccinationMaster vm = vmOpt.get();
            java.util.Optional<org.unidoc.emr.models.VaccinationCategory> vcOpt = vaccinationCategoryRepository
                .findById(vm.getCategoryId());

            String categoryName = vcOpt.map(org.unidoc.emr.models.VaccinationCategory::getCategoryName).orElse("Other");
            Integer sortOrder = vcOpt.map(org.unidoc.emr.models.VaccinationCategory::getSortOrder).orElse(999);
            String vaccineName = vm.getVaccineName();
            String vaccinationDateStr = "";

            if (pv.getVaccinationDate() != null) {
              java.time.format.DateTimeFormatter formatter = java.time.format.DateTimeFormatter.ofPattern("dd-MM-yyyy");
              vaccinationDateStr = pv.getVaccinationDate().format(formatter);
            }

            displayList
                .add(new PdfController.DisplayVaccination(categoryName, vaccineName, vaccinationDateStr, sortOrder));
          }
        } catch (Exception e) {
          System.err.println("Error mapping vaccination to category: " + e.getMessage());
        }
      }

      // Sort by sortOrder
      displayList.sort(java.util.Comparator.comparing(PdfController.DisplayVaccination::getSortOrder,
          java.util.Comparator.nullsLast(java.util.Comparator.naturalOrder())));

      req.setDisplayVaccinations(displayList);
    }

    // Fetch patient details using the custom query
    Map<String, Object> patientDetails = patientProfileRepository
        .getPatientDetailsForAiSummary(note.getPatientId());

    if (patientDetails == null || patientDetails.isEmpty()) {
      // Logic for Unknown patient name or error is handled, checking next lines...
      // Avoid throwing exception for now, just log and use defaults to prevent
      // crashing PDF
      System.err.println("Warning: Patient details not found for patientId: " + note.getPatientId());
      patientDetails = new HashMap<>(); // prevents NPE below
    }

    // Patient Name
    String firstName = (String) patientDetails.getOrDefault("firstName", "");
    String lastName = (String) patientDetails.getOrDefault("lastName", "");
    String fullName = ((firstName != null ? firstName : "") + " " + (lastName != null ? lastName : "")).trim();
    req.setName(fullName.isEmpty() ? "Unknown Patient" : fullName);

    // Age calculation
    String age = "";
    Object dobObj = patientDetails.get("dateOfBirth");

    if (dobObj != null) {
      LocalDate dob = null;

      if (dobObj instanceof java.sql.Date sqlDate) {
        dob = sqlDate.toLocalDate();
      } else if (dobObj instanceof LocalDate localDate) {
        dob = localDate;
      }

      if (dob != null) {
        Period period = Period.between(dob, LocalDate.now());

        if (period.getYears() > 0) {
          age = period.getYears() + " Y";
        } else if (period.getMonths() > 0) {
          age = period.getMonths() + " M";
        } else {
          age = period.getDays() + " D";
        }
      }
    }

    req.setAge(age);

    req.setGender(getString(patientDetails, "gender"));
    req.setMobNo(getString(patientDetails, "mobile"));
    req.setMrn(getString(patientDetails, "userId"));
    req.setDate(LocalDate.now().format(DateTimeFormatter.ofPattern("dd-MM-yyyy")));

    // Doctor info - using DoctorProfile
    String rawName = (doctor.getFirstName() != null ? doctor.getFirstName().trim() : "") + " " +
        (doctor.getLastName() != null ? doctor.getLastName().trim() : "");

    rawName = rawName.trim();

    String doctorName;
    if (rawName.matches("(?i)^dr\\.?\\s+.*")) {
      // Already starts with Dr or Dr.
      doctorName = rawName;
    } else {
      doctorName = "Dr. " + rawName;
    }
    req.setDoctorName(doctorName.isEmpty() ? "Doctor" : doctorName);

    String registration = "";
    String specialty = "General Physician";

    try {
      DoctorProfile docProfile = doctor.getDoctorProfile();
      if (docProfile != null) {
        registration = docProfile.getLicenseNumber() != null ? docProfile.getLicenseNumber().trim() : "";
        specialty = docProfile.getSpecialization() != null && !docProfile.getSpecialization().isEmpty()
            ? docProfile.getSpecialization()
            : specialty;
      }
    } catch (Exception e) {
      // Log and continue with defaults if DoctorProfile causes lazy loading issues
      System.err.println("Warning: Could not load DoctorProfile: " + e.getMessage());
    }

    req.setDoctorRegistration(registration);
    req.setDoctorSpecialty(specialty);
    req.setDoctorContact(doctor.getMobile() != null ? doctor.getMobile() : "");
    req.setDoctorEmail(doctor.getEmail() != null ? doctor.getEmail() : "");

    // Note content
    Map<String, Object> content = note.getNoteContent() != null ? note.getNoteContent() : new HashMap<>();
    String language = getStringFromMap(content, "language");
    System.out.println("Building PDF request in language: " + language);
    req.setChiefComplaint(getStringFromMap(content, "chiefComplaint"));
    req.setClinicalSummary(getStringFromMap(content, "clinicalSummary"));
    req.setVitals(extractLatestVitals(content));
    req.setPhysicalExamination(extractLatestPhysicalExamination(content));
    req.setInvestigation(extractLatestInvestigations(content));
    List<Medication> medications = extractLatestMedications(content, language);
    System.out.println("Setting medications in PDF request. Count: " + medications.size());
    req.setMedication(medications);
    req.setAdvice(extractLatestAdvice(content, language));
    req.setFollowUp(extractLatestFollowUp(content));

    // Diagnosis (optional - if you have it in noteContent)
    req.setDiagnose(getStringFromMap(content, "diagnosis")); // or leave empty if not available
    System.out.println("Generating PDF for req..." + req);

    return req;
  }

  // Helper methods
  private String getString(Map<String, Object> map, String key) {
    Object value = map.get(key);
    return value != null ? value.toString() : "";
  }

  private String getStringFromMap(Map<String, Object> map, String key) {
    return map.containsKey(key) ? String.valueOf(map.get(key)) : "";
  }

  private Vitals extractLatestVitals(Map<String, Object> content) {
    Vitals vitals = new Vitals();
    if (content.containsKey("vitalsHistory")) {
      @SuppressWarnings("unchecked")
      List<Map<String, Object>> history = (List<Map<String, Object>>) content.get("vitalsHistory");
      if (history != null && !history.isEmpty()) { // Added null check
        Map<String, Object> latest = history.get(history.size() - 1);
        // Handle both naming conventions (camelCase from storage and short names)
        vitals.setBp(getStringWithFallback(latest, "bloodPressure", "bp"));
        vitals.setPr(getStringWithFallback(latest, "pulseRate", "pr"));
        vitals.setRbs(getStringWithFallback(latest, "bloodSugar", "rbs"));
        vitals.setSpo2(getString(latest, "spo2"));
        vitals.setRr(getStringWithFallback(latest, "respiratoryRate", "rr"));
        vitals.setTemp(getStringWithFallback(latest, "temperature", "temp"));
        vitals.setHeight(getString(latest, "height"));
        vitals.setWeight(getString(latest, "weight"));
      }
    }
    return vitals;
  }

  // Add this new helper method after extractLatestVitals
  private String getStringWithFallback(Map<String, Object> map, String primaryKey, String fallbackKey) {
    String value = getString(map, primaryKey);
    if (value == null || value.isEmpty()) {
      value = getString(map, fallbackKey);
    }
    return value;
  }

  private PhysicalExamination extractLatestPhysicalExamination(Map<String, Object> content) {
    PhysicalExamination pe = new PhysicalExamination();
    List<String> normal = new ArrayList<>();
    List<String> abnormal = new ArrayList<>();

    if (content.containsKey("physicalExaminationHistory")) {
      @SuppressWarnings("unchecked")
      List<Map<String, Object>> history = (List<Map<String, Object>>) content.get("physicalExaminationHistory");
      if (!history.isEmpty()) {
        Object peObj = history.get(history.size() - 1).get("physicalExamination");

        if (peObj instanceof Map) {
          @SuppressWarnings("unchecked")
          Map<String, Object> peMap = (Map<String, Object>) peObj;

          for (Map.Entry<String, Object> systemEntry : peMap.entrySet()) {
            String systemName = systemEntry.getKey();
            Object systemDataObj = systemEntry.getValue();

            if (systemDataObj instanceof Map) {
              @SuppressWarnings("unchecked")
              Map<String, Object> systemData = (Map<String, Object>) systemDataObj;

              if (systemData.containsKey("findings")) {
                Object findingsObj = systemData.get("findings");
                if (findingsObj instanceof Map) {
                  @SuppressWarnings("unchecked")
                  Map<String, Object> findings = (Map<String, Object>) findingsObj;

                  for (Map.Entry<String, Object> findingEntry : findings.entrySet()) {
                    String findingName = findingEntry.getKey();
                    Object statusObj = findingEntry.getValue();
                    String status = String.valueOf(statusObj);

                    String formattedFinding = capitalize(systemName) + ": " + findingName;

                    if ("normal".equalsIgnoreCase(status)) {
                      normal.add(formattedFinding);
                    } else if ("abnormal".equalsIgnoreCase(status)) {
                      abnormal.add(formattedFinding);
                    }
                  }
                }
              }
            }
          }
        } else if (peObj instanceof String) {
          String text = (String) peObj;
          if (!text.isEmpty()) {
            abnormal.add(text);
          }
        }
      }
    }

    pe.setNormalFindings(normal);
    pe.setAbnormalFindings(abnormal);
    return pe;
  }

  private String capitalize(String str) {
    if (str == null || str.isEmpty())
      return str;
    return str.substring(0, 1).toUpperCase() + str.substring(1);
  }

  private String extractLatestInvestigations(Map<String, Object> content) {
    if (content.containsKey("investigationsHistory")) {
      @SuppressWarnings("unchecked")
      List<Map<String, Object>> history = (List<Map<String, Object>>) content.get("investigationsHistory");
      if (history != null && !history.isEmpty()) {
        Object investigationsObj = history.get(history.size() - 1).get("investigations");
        if (investigationsObj instanceof List) {
          @SuppressWarnings("unchecked")
          List<Object> investigations = (List<Object>) investigationsObj;
          return investigations.stream()
              .map(inv -> {
                if (inv instanceof Map) {
                  @SuppressWarnings("unchecked")
                  Map<String, Object> invMap = (Map<String, Object>) inv;
                  String name = getString(invMap, "investigationName");
                  String notes = getString(invMap, "notes");
                  if (notes != null && !notes.isEmpty()) {
                    name += " (" + notes + ")";
                  }
                  return name;
                } else if (inv instanceof String) {
                  return (String) inv;
                }
                return "";
              })
              .filter(name -> !name.isEmpty())
              .collect(Collectors.joining(" | ")); // This creates "Item1 | Item2 | Item3"
        }
      }
    }
    return "";
  }

  private static final Map<String, Map<String, Map<String, String>>> TRANSLATIONS = Map.of(
      "gu", Map.of(
          "when", Map.of(
              "Before Food", "જમ્યા પહેલાં",
              "After Food", "જમ્યા પછી",
              "Empty Stomach", "ખાલી પેટ"),
          "duration", Map.of(
              "Day", "દિવસ",
              "Week", "અઠવાડિયું",
              "Month", "મહિનો")
      // "form", Map.of( --no need to use but keep
      // "Tablet", "ટેબ્લેટ",
      // "Syrup", "સિરપ",
      // "Capsule", "કેપ્સ્યુલ")
      ));

  private List<Medication> extractLatestMedications(Map<String, Object> content, String language) {
    List<Medication> meds = new ArrayList<>();
    if (content.containsKey("medicationsHistory")) {
      @SuppressWarnings("unchecked")
      List<Map<String, Object>> history = (List<Map<String, Object>>) content.get("medicationsHistory");
      if (history != null && !history.isEmpty()) {
        Object medicationsObj = history.get(history.size() - 1).get("medications");
        if (medicationsObj instanceof List) {
          @SuppressWarnings("unchecked")
          List<Map<String, Object>> medications = (List<Map<String, Object>>) medicationsObj;
          Map<String, String> whenTrans = new HashMap<>();
          Map<String, String> durTrans = new HashMap<>();
          Map<String, String> formTrans = new HashMap<>();
          if (TRANSLATIONS.containsKey(language.toLowerCase())) {
            Map<String, Map<String, String>> langTrans = TRANSLATIONS.get(language.toLowerCase());
            whenTrans = langTrans.getOrDefault("when", Map.of());
            durTrans = langTrans.getOrDefault("duration", Map.of());
            formTrans = langTrans.getOrDefault("form", Map.of());
          }
          for (Map<String, Object> m : medications) {
            Medication med = new Medication();

            // Robust name extraction
            String name = getString(m, "name");
            if (name.isEmpty())
              name = getString(m, "medicineName");
            if (name.isEmpty())
              name = getString(m, "drugName");
            med.setName(name);

            med.setDescription(getString(m, "genericName"));
            med.setDosage(getString(m, "dosage"));
            med.setDuration(getString(m, "duration"));
            med.setComposition_display(getString(m, "composition_display"));

            // Extract food timing - check multiple possible field names
            String foodTiming = getString(m, "whenToTake");
            if (foodTiming.isEmpty()) {
              foodTiming = getString(m, "when");
            }
            if (foodTiming.isEmpty()) {
              foodTiming = getString(m, "foodTiming");
            }
            if (foodTiming.isEmpty()) {
              foodTiming = getString(m, "timing");
            }
            med.setFoodTiming(foodTiming);

            // Apply translations if applicable
            if (!whenTrans.isEmpty() || !durTrans.isEmpty() || !formTrans.isEmpty()) {
              // When (exact replace)
              String when = med.getFoodTiming();
              med.setFoodTiming(whenTrans.getOrDefault(when, when));

              // Duration (string replace)
              String dur = med.getDuration();
              for (Map.Entry<String, String> e : durTrans.entrySet()) {
                dur = dur.replaceAll("\\b" + e.getKey() + "\\b", e.getValue());
              }
              med.setDuration(dur);

              // Form in name (string replace)
              String medName = med.getName();
              for (Map.Entry<String, String> e : formTrans.entrySet()) {
                medName = medName.replaceAll("\\b" + e.getKey() + "\\b", e.getValue());
              }
              med.setName(medName);
            }

            meds.add(med);
          }
        }
      }
    }
    return meds;
  }

  // Updated extractLatestAdvice to handle custom logic: replace " / " with " | "
  private String extractLatestAdvice(Map<String, Object> content, String language) {
    if (content.containsKey("adviceHistory")) {
      @SuppressWarnings("unchecked")
      List<Map<String, Object>> history = (List<Map<String, Object>>) content.get("adviceHistory");
      if (history != null && !history.isEmpty()) {
        Object adviceObj = history.get(history.size() - 1).get("advice");
        if (adviceObj instanceof List) {
          @SuppressWarnings("unchecked")
          List<Object> list = (List<Object>) adviceObj;
          return list.stream()
              .map(item -> {
                if (item instanceof Map) {
                  @SuppressWarnings("unchecked")
                  Map<String, Object> m = (Map<String, Object>) item;
                  String val = getString(m, "adviceText");
                  if (val.isEmpty())
                    val = getString(m, "advice");
                  if (val.isEmpty())
                    val = getString(m, "name");
                  if (val.isEmpty())
                    val = getString(m, "value");
                  return val.replace(" / ", " | ");
                } else if (item instanceof String) {
                  return ((String) item).replace(" / ", " | ");
                }
                return "";
              })
              .filter(s -> !s.isEmpty())
              .collect(Collectors.joining(" | ")); // Single line, separated by " | "
        } else if (adviceObj instanceof String) {
          return ((String) adviceObj).replace(" / ", " | ");
        }
      }
    }
    return "";
  }

  private String extractLatestFollowUp(Map<String, Object> content) {
    if (content.containsKey("followUpPlanHistory")) {
      @SuppressWarnings("unchecked")
      List<Map<String, Object>> history = (List<Map<String, Object>>) content.get("followUpPlanHistory");
      if (!history.isEmpty()) {
        Object planObj = history.get(history.size() - 1).get("followUpPlan");

        if (planObj instanceof Map) {
          @SuppressWarnings("unchecked")
          Map<String, Object> plan = (Map<String, Object>) planObj;
          String duration = getString(plan, "duration");
          String unit = getString(plan, "durationUnit"); // e.g., "Days"
          // If "duration" already contains the unit (e.g. "5 Days"), don't duplicate.
          // But based on user image: duration="5 Days", durationUnit="Days".
          // So we might get "5 Days Days" if we aren't careful?
          // Actually image shows duration="5 Days". So we can probably just use duration.

          String method = getString(plan, "consultationMethod"); // e.g., "Telehealth"

          StringBuilder sb = new StringBuilder();
          if (!duration.isEmpty()) {
            sb.append(duration);
          }
          if (!method.isEmpty()) {
            if (sb.length() > 0)
              sb.append(" - ");
            sb.append(method);
          }
          return sb.toString();
        } else {
          return getString(history.get(history.size() - 1), "followUpPlan");
        }
      }
    }
    return "";
  }

  @PostMapping("/create-ipd-note")
  public EncryptedResponse createIpdNote(
      @RequestBody NoteRequest body, HttpServletRequest request)
      throws Exception {
    User user = (User) request.getAttribute("user");

    ConsultationNote note = new ConsultationNote();
    if (body.admissionId() != null) {
      note = consultationNoteRepository.findByAdmissionId(body.admissionId())
          .stream().findFirst().orElse(new ConsultationNote());
    }

    note.setPatientId(body.patientId());
    note.setAdmissionId(body.admissionId());
    note.setDoctorId(user.getId());
    note.setConsultationType("ipd");

    Map<String, Object> noteContent = note.getNoteContent() != null
        ? new java.util.HashMap<>(note.getNoteContent())
        : new java.util.HashMap<>();

    if (body.noteContent().containsKey("chiefComplaint")) {
      noteContent.put("chiefComplaint", body.noteContent().get("chiefComplaint"));
    }
    if (body.noteContent().containsKey("clinicalSummary")) {
      noteContent.put("clinicalSummary", body.noteContent().get("clinicalSummary"));
    }

    String timestamp = new java.text.SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'")
        .format(new java.util.Date());
    String createdBy = String.valueOf(user.getId());
    String userRole = user.getRoles().stream()
        .map(role -> role.getRole())
        .findFirst()
        .orElse("UNKNOWN");
    final String createdByName = ((user.getFirstName() != null ? user.getFirstName() : "") +
        " " + (user.getLastName() != null ? user.getLastName() : "")).trim();

    java.util.function.BiConsumer<String, Object> addToHistory = (historyKey, data) -> {
      @SuppressWarnings("unchecked")
      List<Map<String, Object>> history = (List<Map<String, Object>>) noteContent.computeIfAbsent(historyKey,
          k -> new java.util.ArrayList<>());

      Map<String, Object> entry = new java.util.HashMap<>();
      entry.put("timestamp", timestamp);
      entry.put("createdBy", createdBy);
      entry.put("createdByName", createdByName);
      entry.put("role", userRole);
      entry.put("id", java.util.UUID.randomUUID().toString());

      if (historyKey.equals("vitalsHistory")) {
        @SuppressWarnings("unchecked")
        Map<String, Object> vitalsData = (Map<String, Object>) data;
        entry.putAll(vitalsData);
      } else if (historyKey.equals("physicalExaminationHistory")) {
        entry.put("physicalExamination", data);
      } else if (historyKey.equals("investigationsHistory")) {
        @SuppressWarnings("unchecked")
        List<Map<String, Object>> investigations = (List<Map<String, Object>>) data;

        List<Map<String, Object>> investigationsWithIds = new java.util.ArrayList<>();
        for (Map<String, Object> inv : investigations) {
          Map<String, Object> invWithId = new java.util.HashMap<>(inv);
          invWithId.put("id", java.util.UUID.randomUUID().toString());
          investigationsWithIds.add(invWithId);
        }
        entry.put("investigations", investigationsWithIds);
      } else if (historyKey.equals("medicationsHistory")) {
        @SuppressWarnings("unchecked")
        List<Map<String, Object>> medications = (List<Map<String, Object>>) data;

        List<Map<String, Object>> medicationsWithIds = new java.util.ArrayList<>();
        for (Map<String, Object> med : medications) {
          Map<String, Object> medWithId = new java.util.HashMap<>(med);
          medWithId.put("id", java.util.UUID.randomUUID().toString());
          medicationsWithIds.add(medWithId);
        }
        entry.put("medications", medicationsWithIds);
      } else if (historyKey.equals("adviceHistory")) {
        entry.put("advice", data);
      } else if (historyKey.equals("followUpPlanHistory")) {
        entry.put("followUpPlan", data);
      } else if (historyKey.equals("referralPlanHistory")) {
        entry.put("referralPlan", data);
      }

      history.add(entry);
    };

    if (body.noteContent().containsKey("vitals")) {
      addToHistory.accept("vitalsHistory", body.noteContent().get("vitals"));
    }

    if (body.noteContent().containsKey("physicalExamination")) {
      addToHistory.accept("physicalExaminationHistory", body.noteContent().get("physicalExamination"));
    }

    if (body.noteContent().containsKey("managementPlan")) {
      @SuppressWarnings("unchecked")
      Map<String, Object> managementPlan = (Map<String, Object>) body.noteContent().get("managementPlan");

      if (managementPlan.containsKey("investigations")) {
        addToHistory.accept("investigationsHistory", managementPlan.get("investigations"));
      }
      if (managementPlan.containsKey("medications")) {
        addToHistory.accept("medicationsHistory", managementPlan.get("medications"));
      }
      if (managementPlan.containsKey("advice")) {
        addToHistory.accept("adviceHistory", managementPlan.get("advice"));
      }
      if (managementPlan.containsKey("followUpPlan")) {
        addToHistory.accept("followUpPlanHistory", managementPlan.get("followUpPlan"));
      }
      if (managementPlan.containsKey("referralPlan")) {
        addToHistory.accept("referralPlanHistory", managementPlan.get("referralPlan"));
      }
    }

    note.setNoteContent(noteContent);
    note.setUpdatedAt(LocalDateTime.now());

    if (note.getCreatedAt() == null) {
      note.setCreatedAt(LocalDateTime.now());
    }

    note = consultationNoteRepository.save(note);

    return new EncryptedResponse(Map.of("success", 1, "data", note));
  }

  @PostMapping("/add-ipd-vitals")
  public EncryptedResponse addIpdVitals(
      @Valid @RequestBody EncryptedRequest req, HttpServletRequest request)
      throws Exception {
    var body = Json.deserialize(AddIpdVitalsRequest.class, req.data());
    User user = (User) request.getAttribute("user");

    ConsultationNote note = consultationNoteRepository.findByAdmissionId(body.admissionId())
        .stream()
        .findFirst()
        .orElse(new ConsultationNote());

    note.setPatientId(body.patientId());
    note.setAdmissionId(body.admissionId());
    note.setDoctorId(user.getId());
    note.setConsultationType("ipd");

    Map<String, Object> noteContent = note.getNoteContent() != null
        ? new java.util.HashMap<>(note.getNoteContent())
        : new java.util.HashMap<>();

    String timestamp = new java.text.SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'")
        .format(new java.util.Date());
    String createdBy = String.valueOf(user.getId());
    String userRole = user.getRoles().stream()
        .map(role -> role.getRole())
        .findFirst()
        .orElse("UNKNOWN");
    String createdByName = ((user.getFirstName() != null ? user.getFirstName() : "") +
        " " + (user.getLastName() != null ? user.getLastName() : "")).trim();

    @SuppressWarnings("unchecked")
    List<Map<String, Object>> vitalsHistory = (List<Map<String, Object>>) noteContent.computeIfAbsent("vitalsHistory",
        k -> new java.util.ArrayList<>());

    Map<String, Object> vitalsEntry = new java.util.HashMap<>(body.vitals());
    vitalsEntry.put("timestamp", timestamp);
    vitalsEntry.put("createdBy", createdBy);
    vitalsEntry.put("createdByName", createdByName);
    vitalsEntry.put("role", userRole);
    vitalsEntry.put("id", java.util.UUID.randomUUID().toString());

    vitalsHistory.add(vitalsEntry);
    noteContent.put("vitalsHistory", vitalsHistory);

    note.setNoteContent(noteContent);
    note.setUpdatedAt(LocalDateTime.now());

    if (note.getCreatedAt() == null) {
      note.setCreatedAt(LocalDateTime.now());
    }

    note = consultationNoteRepository.save(note);

    return new EncryptedResponse(Map.of(
        "success", true,
        "message", "Vitals added successfully",
        "data", vitalsEntry));
  }

  public record AddIpdNoteRequest(
      Long patientId,
      Long admissionId,
      String templateId,
      String templateName,
      String templateContent,
      Map<String, Object> formData) {
  }

  @PostMapping("/add-ipd-note")
  public EncryptedResponse addIpdNote(
      @Valid @RequestBody EncryptedRequest req, HttpServletRequest request)
      throws Exception {
    try {
      var body = Json.deserialize(AddIpdNoteRequest.class, req.data());
      User user = (User) request.getAttribute("user");

      ConsultationNote note = consultationNoteRepository.findByAdmissionId(body.admissionId())
          .stream()
          .findFirst()
          .orElse(new ConsultationNote());

      note.setPatientId(body.patientId());
      note.setAdmissionId(body.admissionId());
      note.setDoctorId(user.getId());
      note.setConsultationType("ipd");

      Map<String, Object> noteContent = note.getNoteContent() != null
          ? new java.util.HashMap<>(note.getNoteContent())
          : new java.util.HashMap<>();

      String timestamp = new java.text.SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'")
          .format(new java.util.Date());
      String createdBy = String.valueOf(user.getId());
      String userRole = user.getRoles().stream()
          .map(role -> role.getRole())
          .findFirst()
          .orElse("UNKNOWN");
      String createdByName = ((user.getFirstName() != null ? user.getFirstName() : "") +
          " " + (user.getLastName() != null ? user.getLastName() : "")).trim();

      @SuppressWarnings("unchecked")
      List<Map<String, Object>> notesHistory = (List<Map<String, Object>>) noteContent
          .computeIfAbsent("notesHistory", k -> new java.util.ArrayList<>());

      Map<String, Object> noteEntry = new java.util.HashMap<>();
      noteEntry.put("timestamp", timestamp);
      noteEntry.put("createdBy", createdBy);
      noteEntry.put("createdByName", createdByName);
      noteEntry.put("role", userRole);
      noteEntry.put("id", java.util.UUID.randomUUID().toString());
      noteEntry.put("templateId", body.templateId());
      noteEntry.put("templateName", body.templateName());
      noteEntry.put("templateContent", body.templateContent());
      noteEntry.put("formData", body.formData());

      notesHistory.add(noteEntry);
      noteContent.put("notesHistory", notesHistory);

      note.setNoteContent(noteContent);
      note.setUpdatedAt(LocalDateTime.now());

      if (note.getCreatedAt() == null) {
        note.setCreatedAt(LocalDateTime.now());
      }

      note = consultationNoteRepository.save(note);

      return new EncryptedResponse(Map.of(
          "success", true,
          "message", "Note added successfully",
          "data", noteEntry));
    } catch (Exception e) {
      return new EncryptedResponse(Map.of(
          "success", false,
          "message", "Failed to add note: " + e.getMessage()));
    }
  }

  public record AddIpdMedicationRequest(
      Long patientId,
      Long admissionId,
      Map<String, Object> medication) {
  }

  @PostMapping("/add-ipd-medication")
  public EncryptedResponse addIpdMedication(
      @Valid @RequestBody EncryptedRequest req, HttpServletRequest request)
      throws Exception {
    var body = Json.deserialize(AddIpdMedicationRequest.class, req.data());
    User user = (User) request.getAttribute("user");

    ConsultationNote note = consultationNoteRepository.findByAdmissionId(body.admissionId())
        .stream()
        .findFirst()
        .orElse(new ConsultationNote());

    note.setPatientId(body.patientId());
    note.setAdmissionId(body.admissionId());
    note.setDoctorId(user.getId());
    note.setConsultationType("ipd");

    Map<String, Object> noteContent = note.getNoteContent() != null
        ? new java.util.HashMap<>(note.getNoteContent())
        : new java.util.HashMap<>();

    String timestamp = new java.text.SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'")
        .format(new java.util.Date());
    String createdBy = String.valueOf(user.getId());
    String userRole = user.getRoles().stream()
        .map(role -> role.getRole())
        .findFirst()
        .orElse("UNKNOWN");
    String createdByName = ((user.getFirstName() != null ? user.getFirstName() : "") +
        " " + (user.getLastName() != null ? user.getLastName() : "")).trim();

    @SuppressWarnings("unchecked")
    List<Map<String, Object>> medicationsHistory = (List<Map<String, Object>>) noteContent
        .computeIfAbsent("medicationsHistory", k -> new java.util.ArrayList<>());

    Map<String, Object> historyEntry = new java.util.HashMap<>();
    historyEntry.put("timestamp", timestamp);
    historyEntry.put("createdBy", createdBy);
    historyEntry.put("createdByName", createdByName);
    historyEntry.put("role", userRole);
    historyEntry.put("id", java.util.UUID.randomUUID().toString());

    List<Map<String, Object>> medicationsArray = new java.util.ArrayList<>();
    Map<String, Object> medicationWithId = new java.util.HashMap<>(body.medication());
    medicationWithId.put("id", java.util.UUID.randomUUID().toString());
    medicationsArray.add(medicationWithId);
    historyEntry.put("medications", medicationsArray);

    medicationsHistory.add(historyEntry);
    noteContent.put("medicationsHistory", medicationsHistory);

    note.setNoteContent(noteContent);
    note.setUpdatedAt(LocalDateTime.now());

    if (note.getCreatedAt() == null) {
      note.setCreatedAt(LocalDateTime.now());
    }

    note = consultationNoteRepository.save(note);

    return new EncryptedResponse(Map.of(
        "success", true,
        "message", "Medication added successfully",
        "data", historyEntry));
  }

  public record AddIpdInvestigationRequest(
      Long patientId,
      Long admissionId,
      Map<String, Object> investigation) {
  }

  @PostMapping("/add-ipd-investigation")
  public EncryptedResponse addIpdInvestigation(
      @Valid @RequestBody EncryptedRequest req, HttpServletRequest request)
      throws Exception {
    var body = Json.deserialize(AddIpdInvestigationRequest.class, req.data());
    User user = (User) request.getAttribute("user");

    ConsultationNote note = consultationNoteRepository.findByAdmissionId(body.admissionId())
        .stream()
        .findFirst()
        .orElse(new ConsultationNote());

    note.setPatientId(body.patientId());
    note.setAdmissionId(body.admissionId());
    note.setDoctorId(user.getId());
    note.setConsultationType("ipd");

    Map<String, Object> noteContent = note.getNoteContent() != null
        ? new java.util.HashMap<>(note.getNoteContent())
        : new java.util.HashMap<>();

    String timestamp = new java.text.SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'")
        .format(new java.util.Date());
    String createdBy = String.valueOf(user.getId());
    String userRole = user.getRoles().stream()
        .map(role -> role.getRole())
        .findFirst()
        .orElse("UNKNOWN");
    String createdByName = ((user.getFirstName() != null ? user.getFirstName() : "") +
        " " + (user.getLastName() != null ? user.getLastName() : "")).trim();

    @SuppressWarnings("unchecked")
    List<Map<String, Object>> investigationsHistory = (List<Map<String, Object>>) noteContent
        .computeIfAbsent("investigationsHistory", k -> new java.util.ArrayList<>());

    Map<String, Object> historyEntry = new java.util.HashMap<>();
    historyEntry.put("timestamp", timestamp);
    historyEntry.put("createdBy", createdBy);
    historyEntry.put("createdByName", createdByName);
    historyEntry.put("role", userRole);
    historyEntry.put("id", java.util.UUID.randomUUID().toString());

    List<Map<String, Object>> investigationsArray = new java.util.ArrayList<>();
    Map<String, Object> investigationWithId = new java.util.HashMap<>(body.investigation());
    investigationWithId.put("id", java.util.UUID.randomUUID().toString());
    investigationsArray.add(investigationWithId);
    historyEntry.put("investigations", investigationsArray);

    investigationsHistory.add(historyEntry);
    noteContent.put("investigationsHistory", investigationsHistory);

    note.setNoteContent(noteContent);
    note.setUpdatedAt(LocalDateTime.now());

    if (note.getCreatedAt() == null) {
      note.setCreatedAt(LocalDateTime.now());
    }

    note = consultationNoteRepository.save(note);

    return new EncryptedResponse(Map.of(
        "success", true,
        "message", "Investigation added successfully",
        "data", historyEntry));
  }

  @PostMapping("/vitals-report")
  public EncryptedResponse getVitalsReport(
      @Valid @RequestBody EncryptedRequest req)
      throws Exception {
    var body = Json.deserialize(OmniReport.class, req.data());

    var pageable = body.pageable();
    var search = body.search();
    Long patientId = null;

    if (body.custom() != null && body.custom().containsKey("patientId")) {
      patientId = ((Number) body.custom().get("patientId")).longValue();
    }

    var data = consultationNoteRepository.getVitalsReportData(search, patientId, pageable);
    var totalElements = consultationNoteRepository.getVitalsReportCount(search, patientId);
    var totalPages = (int) Math.ceil((double) totalElements / pageable.getPageSize());

    var response = Map.of(
        "content", data,
        "totalElements", totalElements,
        "totalPages", totalPages);

    return new EncryptedResponse(response);
  }

  @PostMapping("/investigations-report")
  public EncryptedResponse getInvestigationsReport(
      @Valid @RequestBody EncryptedRequest req)
      throws Exception {
    var body = Json.deserialize(OmniReport.class, req.data());

    var pageable = body.pageable();
    var search = body.search();
    Long patientId = null;

    if (body.custom() != null && body.custom().containsKey("patientId")) {
      patientId = ((Number) body.custom().get("patientId")).longValue();
    }

    var data = consultationNoteRepository.getInvestigationsReportData(search, patientId, pageable);
    var totalElements = consultationNoteRepository.getInvestigationsReportCount(search, patientId);
    var totalPages = (int) Math.ceil((double) totalElements / pageable.getPageSize());

    var response = Map.of(
        "content", data,
        "totalElements", totalElements,
        "totalPages", totalPages);

    return new EncryptedResponse(response);
  }

  @PostMapping("/followups-report")
  public EncryptedResponse getFollowupsReport(
      @Valid @RequestBody EncryptedRequest req)
      throws Exception {
    var body = Json.deserialize(OmniReport.class, req.data());

    var pageable = body.pageable();
    var search = body.search();
    Long patientId = null;

    if (body.custom() != null && body.custom().containsKey("patientId")) {
      patientId = ((Number) body.custom().get("patientId")).longValue();
    }

    var data = consultationNoteRepository.getFollowupsReportData(search, patientId, pageable);
    var totalElements = consultationNoteRepository.getFollowupsReportCount(search, patientId);
    var totalPages = (int) Math.ceil((double) totalElements / pageable.getPageSize());

    var response = Map.of(
        "content", data,
        "totalElements", totalElements,
        "totalPages", totalPages);

    return new EncryptedResponse(response);
  }

  @PostMapping("/medications-report")
  public EncryptedResponse getMedicationsReport(
      @Valid @RequestBody EncryptedRequest req) throws Exception {

    var body = Json.deserialize(OmniReport.class, req.data());

    var pageable = body.pageable();
    var search = body.search();
    Long admissionId = null;
    Long appointmentId = null;
    Long patientId = null;

    if (body.custom() != null) {
      if (body.custom().containsKey("patientId")) {
        patientId = ((Number) body.custom().get("patientId")).longValue();
      }
      if (body.custom().containsKey("admissionId")) {
        admissionId = ((Number) body.custom().get("admissionId")).longValue();
      }
      if (body.custom().containsKey("appointmentId")) {
        appointmentId = ((Number) body.custom().get("appointmentId")).longValue();
      }
    }

    var data = consultationNoteRepository.getMedicationsReportData(
        search, patientId, admissionId, appointmentId, pageable);
    var totalElements = consultationNoteRepository.getMedicationsReportCount(
        search, patientId, admissionId, appointmentId);

    var totalPages = (int) Math.ceil((double) totalElements / pageable.getPageSize());

    var response = Map.of(
        "content", data,
        "totalElements", totalElements,
        "totalPages", totalPages);

    return new EncryptedResponse(response);
  }

  public record SaveDoctorScheduleRequest(Long doctorId, Map<String, Object> schedule) {
  }

  @PostMapping("/save-doctor-schedule")
  public EncryptedResponse saveDoctorSchedule(
      @Valid @RequestBody EncryptedRequest req)
      throws Exception {
    var body = Json.deserialize(SaveDoctorScheduleRequest.class, req.data());

    var doctor = userRepo.findById(body.doctorId())
        .orElseThrow(() -> new RuntimeException("Doctor not found"));

    Map<String, Object> currentSchedule = doctor.getSchedule();
    List<Map<String, Object>> schedules;

    if (currentSchedule != null && currentSchedule.containsKey("schedules")) {
      @SuppressWarnings("unchecked")
      List<Map<String, Object>> existingSchedules = (List<Map<String, Object>>) currentSchedule.get("schedules");
      schedules = new java.util.ArrayList<>(existingSchedules);
    } else {
      schedules = new java.util.ArrayList<>();
    }

    @SuppressWarnings("unchecked")
    List<String> days = (List<String>) body.schedule().get("days");

    List<Map<String, Object>> newSchedules = new java.util.ArrayList<>();

    for (String day : days) {
      Map<String, Object> newSchedule = new java.util.HashMap<>(body.schedule());
      newSchedule.remove("days");
      newSchedule.put("day", day);
      newSchedule.put("id", java.util.UUID.randomUUID().toString());
      newSchedule.put("createdAt", LocalDateTime.now().toString());
      schedules.add(newSchedule);
      newSchedules.add(newSchedule);
    }

    Map<String, Object> updatedSchedule = new java.util.HashMap<>();
    updatedSchedule.put("schedules", schedules);
    doctor.setSchedule(updatedSchedule);
    userRepo.save(doctor);

    return new EncryptedResponse(Map.of(
        "success", true,
        "message", "Schedule saved successfully",
        "data", newSchedules));
  }

  public record GetDoctorScheduleRequest(Long doctorId) {
  }

  public record DeleteDoctorScheduleRequest(Long doctorId, String scheduleId) {
  }

  @PostMapping("/delete-doctor-schedule")
  public EncryptedResponse deleteDoctorSchedule(
      @Valid @RequestBody EncryptedRequest req)
      throws Exception {
    var body = Json.deserialize(DeleteDoctorScheduleRequest.class, req.data());

    var doctor = userRepo.findById(body.doctorId())
        .orElseThrow(() -> new RuntimeException("Doctor not found"));

    Map<String, Object> currentSchedule = doctor.getSchedule();
    if (currentSchedule != null && currentSchedule.containsKey("schedules")) {
      @SuppressWarnings("unchecked")
      List<Map<String, Object>> schedules = (List<Map<String, Object>>) currentSchedule.get("schedules");

      schedules.removeIf(s -> body.scheduleId().equals(s.get("id")));

      Map<String, Object> updatedSchedule = new java.util.HashMap<>();
      updatedSchedule.put("schedules", schedules);
      doctor.setSchedule(updatedSchedule);
      userRepo.save(doctor);
    }

    return new EncryptedResponse(Map.of("success", true, "message", "Schedule deleted successfully"));
  }

  public record GetDoctorTimeSlotsRequest(Long doctorId, String appointmentDate) {
  }

  @PostMapping("/get-doctor-timeslots")
  public EncryptedResponse getDoctorTimeSlots(@Valid @RequestBody EncryptedRequest req) throws Exception {
    var body = Json.deserialize(GetDoctorTimeSlotsRequest.class, req.data());
    var scheduleData = userRepo.getDoctorSchedule(body.doctorId());

    if (scheduleData == null || scheduleData.isEmpty()) {
      return new EncryptedResponse(Map.of("success", true, "data", List.of()));
    }

    Object scheduleObj = scheduleData.get("schedule");
    if (scheduleObj == null) {
      return new EncryptedResponse(Map.of("success", true, "data", List.of()));
    }

    Map<String, Object> schedule;
    if (scheduleObj instanceof String) {

      @SuppressWarnings("unchecked")
      Map<String, Object> parsed = new com.fasterxml.jackson.databind.ObjectMapper()
          .readValue((String) scheduleObj, Map.class);
      schedule = parsed;
    } else {
      @SuppressWarnings("unchecked")
      Map<String, Object> casted = (Map<String, Object>) scheduleObj;
      schedule = casted;
    }

    if (schedule == null || schedule.isEmpty()) {
      return new EncryptedResponse(Map.of("success", true, "data", List.of()));
    }

    LocalDate date = LocalDate.parse(body.appointmentDate());
    String dayOfWeek = date.getDayOfWeek().toString();
    String capitalizedDay = dayOfWeek.charAt(0) + dayOfWeek.substring(1).toLowerCase();
    java.util.Set<String> allTimeSlots = new java.util.TreeSet<>();

    if (schedule.containsKey("schedules")) {
      @SuppressWarnings("unchecked")
      List<Map<String, Object>> schedulesList = (List<Map<String, Object>>) schedule.get("schedules");

      for (Map<String, Object> sched : schedulesList) {
        Object activeObj = sched.get("active");
        boolean isActive = activeObj == null || (activeObj instanceof Boolean && (Boolean) activeObj);

        if (!isActive)
          continue;

        String scheduleDay = (String) sched.get("day");
        if (scheduleDay != null
            && (scheduleDay.equalsIgnoreCase(dayOfWeek) || scheduleDay.equalsIgnoreCase(capitalizedDay))) {
          if (sched.containsKey("startTime") && sched.containsKey("endTime")) {
            String startTime = (String) sched.get("startTime");
            String endTime = (String) sched.get("endTime");
            Object slotDurationObj = sched.get("slotDuration");

            int slotDuration = 30;
            if (slotDurationObj != null) {
              if (slotDurationObj instanceof String) {
                slotDuration = Integer.parseInt((String) slotDurationObj);
              } else if (slotDurationObj instanceof Number) {
                slotDuration = ((Number) slotDurationObj).intValue();
              }
            }

            List<String> slots = generateTimeSlots(startTime, endTime, slotDuration);
            allTimeSlots.addAll(slots);
          }
        }
      }
    }

    return new EncryptedResponse(Map.of("success", true, "data", new java.util.ArrayList<>(allTimeSlots)));
  }

  @PostMapping("/doctor-schedules-report")
  public EncryptedResponse getDoctorSchedulesReport(
      @Valid @RequestBody EncryptedRequest req, HttpServletRequest request)
      throws Exception {
    var body = Json.deserialize(OmniReport.class, req.data());
    User user = (User) request.getAttribute("user");

    var pageable = body.pageable();
    var search = body.search();
    Long doctorId = user.getId();

    List<Map<String, Object>> allSchedules = new java.util.ArrayList<>();

    if (doctorId != null) {
      var doctor = userRepo.findById(doctorId).orElse(null);
      if (doctor != null) {
        allSchedules.addAll(extractSchedulesForReport(doctor));
      }
    }

    if (search != null && !search.isEmpty()) {
      String searchLower = search.toLowerCase();
      allSchedules = allSchedules.stream()
          .filter(s -> {
            String doctorName = (String) s.get("doctorName");
            String day = s.get("day") != null ? s.get("day").toString() : "";
            return (doctorName != null && doctorName.toLowerCase().contains(searchLower)) ||
                day.toLowerCase().contains(searchLower);
          })
          .collect(java.util.stream.Collectors.toList());
    }

    int start = pageable.getPageNumber() * pageable.getPageSize();
    int end = Math.min(start + pageable.getPageSize(), allSchedules.size());
    List<Map<String, Object>> paginatedSchedules = allSchedules.subList(
        Math.min(start, allSchedules.size()),
        end);

    long totalElements = allSchedules.size();
    int totalPages = (int) Math.ceil((double) totalElements / pageable.getPageSize());

    var response = Map.of(
        "content", paginatedSchedules,
        "totalElements", totalElements,
        "totalPages", totalPages);

    return new EncryptedResponse(response);
  }

  private List<Map<String, Object>> extractSchedulesForReport(User doctor) {
    List<Map<String, Object>> schedules = new java.util.ArrayList<>();

    Map<String, Object> schedule = doctor.getSchedule();
    if (schedule != null && schedule.containsKey("schedules")) {
      @SuppressWarnings("unchecked")
      List<Map<String, Object>> doctorSchedules = (List<Map<String, Object>>) schedule.get("schedules");

      for (Map<String, Object> sched : doctorSchedules) {
        Map<String, Object> reportEntry = new java.util.HashMap<>();
        reportEntry.put("scheduleId", sched.get("id"));
        reportEntry.put("doctorId", doctor.getId());
        reportEntry.put("doctorName",
            doctor.getFirstName() + " " + (doctor.getLastName() != null ? doctor.getLastName() : ""));
        reportEntry.put("day", sched.get("day"));
        reportEntry.put("startTime", sched.get("startTime"));
        reportEntry.put("endTime", sched.get("endTime"));
        reportEntry.put("slotDuration", sched.get("slotDuration"));
        reportEntry.put("active", sched.get("active"));
        reportEntry.put("createdAt", sched.get("createdAt"));
        schedules.add(reportEntry);
      }
    }

    return schedules;
  }

  private List<String> generateTimeSlots(String startTime, String endTime, int slotDuration) {
    List<String> slots = new java.util.ArrayList<>();

    try {
      String[] startParts = startTime.split(":");
      String[] endParts = endTime.split(":");

      int startHour = Integer.parseInt(startParts[0]);
      int startMinute = Integer.parseInt(startParts[1]);
      int endHour = Integer.parseInt(endParts[0]);
      int endMinute = Integer.parseInt(endParts[1]);

      int currentHour = startHour;
      int currentMinute = startMinute;

      while (currentHour < endHour || (currentHour == endHour && currentMinute < endMinute)) {
        slots.add(String.format("%02d:%02d", currentHour, currentMinute));

        currentMinute += slotDuration;
        if (currentMinute >= 60) {
          currentHour += currentMinute / 60;
          currentMinute = currentMinute % 60;
        }
      }
    } catch (Exception e) {

    }

    return slots;
  }

  @PostMapping("/speech-to-text")
  public EncryptedResponse speechToText(@Valid @RequestBody EncryptedRequest req) throws Exception {
    var body = Json.deserialize(SpeechToTextRequest.class, req.data());

    try {

      if (openAiApiKey == null || openAiApiKey.isEmpty()) {
        throw new RuntimeException("OpenAI API key not configured in application.properties");
      }

      byte[] audioBytes = java.util.Base64.getDecoder().decode(body.audioBase64());

      org.springframework.http.HttpHeaders headers = new org.springframework.http.HttpHeaders();
      headers.setContentType(org.springframework.http.MediaType.MULTIPART_FORM_DATA);
      headers.setBearerAuth(openAiApiKey);

      org.springframework.util.MultiValueMap<String, Object> bodyMap = new org.springframework.util.LinkedMultiValueMap<>();
      bodyMap.add("file", new org.springframework.core.io.ByteArrayResource(audioBytes) {
        @Override
        public String getFilename() {
          return "speech.wav";
        }
      });
      bodyMap.add("model", "whisper-1");

      org.springframework.http.HttpEntity<org.springframework.util.MultiValueMap<String, Object>> requestEntity = new org.springframework.http.HttpEntity<>(
          bodyMap, headers);

      org.springframework.web.client.RestTemplate restTemplate = new org.springframework.web.client.RestTemplate();

      org.springframework.http.ResponseEntity<Map> response = restTemplate.postForEntity(
          "https://api.openai.com/v1/audio/translations",
          requestEntity,
          Map.class);

      if (response.getStatusCode().is2xxSuccessful() && response.getBody() != null) {
        String text = (String) response.getBody().get("text");
        return new EncryptedResponse(Map.of("success", true, "text", text != null ? text : ""));
      } else {
        return new EncryptedResponse(Map.of("success", false, "message", "Transcription failed"));
      }

    } catch (Exception e) {
      return new EncryptedResponse(Map.of(
          "success", false,
          "message", "Transcription failed: " + e.getMessage()));
    }
  }

  public record SpeechToTextRequest(String audioBase64) {
  }

  @PostMapping("/transcription-bifurcate")
  public EncryptedResponse transcriptionBifurcate(@Valid @RequestBody EncryptedRequest req, HttpServletRequest request)
      throws Exception {
    var body = Json.deserialize(TranscriptionBifurcateRequest.class, req.data());

    try {

      String pythonApiUrl = "https://dev.unidoc.in:8000";

      javax.net.ssl.TrustManager[] trustAllCerts = new javax.net.ssl.TrustManager[] {
          new javax.net.ssl.X509TrustManager() {
            public java.security.cert.X509Certificate[] getAcceptedIssuers() {
              return null;
            }

            public void checkClientTrusted(java.security.cert.X509Certificate[] certs, String authType) {
            }

            public void checkServerTrusted(java.security.cert.X509Certificate[] certs, String authType) {
            }
          }
      };

      javax.net.ssl.SSLContext sslContext = javax.net.ssl.SSLContext.getInstance("TLS");
      sslContext.init(null, trustAllCerts, new java.security.SecureRandom());

      javax.net.ssl.HttpsURLConnection.setDefaultSSLSocketFactory(sslContext.getSocketFactory());
      javax.net.ssl.HttpsURLConnection.setDefaultHostnameVerifier((hostname, session) -> true);

      org.springframework.http.client.SimpleClientHttpRequestFactory factory = new org.springframework.http.client.SimpleClientHttpRequestFactory();
      factory.setConnectTimeout(30000);
      factory.setReadTimeout(30000);

      org.springframework.web.client.RestTemplate restTemplate = new org.springframework.web.client.RestTemplate(
          factory);

      org.springframework.http.HttpHeaders headers = new org.springframework.http.HttpHeaders();
      headers.setContentType(org.springframework.http.MediaType.APPLICATION_JSON);
      headers.set("Accept", "application/json");
      User loggedInUser = (User) request.getAttribute("user");
      if (loggedInUser == null) {
        throw new IllegalArgumentException("User not authenticated");
      }

      Long tenantId = loggedInUser.getTenant() != null ? loggedInUser.getTenant().getId() : null;

      if (tenantId == null) {
        return new EncryptedResponse(
            Map.of("success", 0, "message", "User does not belong to any tenant", "data", List.of()));
      }

      Long branchId = loggedInUser != null && loggedInUser.getBranch() != null
          ? loggedInUser.getBranch().getId()
          : null;

      if (branchId == null || branchId < 0) {
        throw new IllegalArgumentException("Branch Not found");
      }
      System.out.println("tenant_id" + tenantId);
      System.out.println("branchId" + branchId);
      Map<String, Object> requestBody = Map.of(
          "transcription_text", body.transcriptionText(),
          "tenant_id", tenantId,
          "branch_id", branchId);
      org.springframework.http.HttpEntity<Map<String, Object>> requestEntity = new org.springframework.http.HttpEntity<>(
          requestBody, headers);

      String url = pythonApiUrl + "/api/transcription/bifurcate";
      System.out.println("Calling Python AI service: " + url);

      org.springframework.http.ResponseEntity<Map> response = restTemplate.postForEntity(
          url,
          requestEntity,
          Map.class);

      if (response.getStatusCode().is2xxSuccessful() && response.getBody() != null) {
        Map<String, Object> result = response.getBody();
        return new EncryptedResponse(Map.of("success", true, "data", result));
      } else {
        return new EncryptedResponse(Map.of(
            "success", false,
            "message", "Bifurcation failed with status: " + response.getStatusCode()));
      }

    } catch (org.springframework.web.client.ResourceAccessException e) {
      System.err.println("Python API connection error: " + e.getMessage());
      e.printStackTrace();
      return new EncryptedResponse(Map.of(
          "success", false,
          "message",
          "Python AI service is not available. Please check if the Python server is running at https://dev.unidoc.in:8000"));
    } catch (Exception e) {
      e.printStackTrace();
      return new EncryptedResponse(Map.of(
          "success", false,
          "message", "Bifurcation failed: " + e.getMessage()));
    }
  }

  public record TranscriptionBifurcateRequest(String transcriptionText) {
  }

  public record GetAiSummaryRequest(Long patientUserId) {
  }

  @Autowired
  private AiSummaryService aiSummaryService;

  @Autowired
  private OpenAiService openAiService;

  @PostMapping("/get-ai-summary")
  public EncryptedResponse getAiSummary(@Valid @RequestBody EncryptedRequest req) throws Exception {
    GetAiSummaryRequest body = Json.deserialize(GetAiSummaryRequest.class, req.data());
    Long patientUserId = body.patientUserId();

    if (patientUserId == null) {
      return new EncryptedResponse(Map.of(
          "success", false,
          "message", "Patient user ID is required"));
    }

    try {

      String generatedSummary = aiSummaryService.generateAiSummaryForPatient(patientUserId);

      PatientAiSummary newSummary = new PatientAiSummary();
      newSummary.setPatientUserId(patientUserId);
      newSummary.setSummary(generatedSummary);
      patientAiSummaryRepository.save(newSummary);

      return new EncryptedResponse(Map.of(
          "success", true,
          "message", "AI summary generated successfully",
          "summary", generatedSummary));
    } catch (Exception e) {
      return new EncryptedResponse(Map.of(
          "success", false,
          "message", "Failed to generate AI summary: " + e.getMessage()));
    }
  }

  public record ClinicalChatRequest(Long patientUserId, String query) {
  }

  @PostMapping("/clinical-chat")
  public EncryptedResponse clinicalChat(@Valid @RequestBody EncryptedRequest req) throws Exception {
    ClinicalChatRequest body = Json.deserialize(ClinicalChatRequest.class, req.data());
    Long patientUserId = body.patientUserId();
    String doctorQuery = body.query();

    if (patientUserId == null || doctorQuery == null || doctorQuery.trim().isEmpty()) {
      return new EncryptedResponse(Map.of(
          "success", false,
          "message", "Patient user ID and query are required"));
    }

    try {
      String summaryText = "";

      var patientAiSummary = patientAiSummaryRepository
          .findFirstByPatientUserIdOrderByCreatedAtDesc(patientUserId);

      if (patientAiSummary.isEmpty()) {

        try {
          summaryText = aiSummaryService.generateAiSummaryForPatient(patientUserId);

          PatientAiSummary newSummary = new PatientAiSummary();
          newSummary.setPatientUserId(patientUserId);
          newSummary.setSummary(summaryText);
          patientAiSummaryRepository.save(newSummary);

          patientAiSummary = java.util.Optional.of(newSummary);
        } catch (Exception e) {

          summaryText = "";
        }
      } else {
        summaryText = patientAiSummary.get().getSummary();
      }

      String prompt;
      if (summaryText != null && !summaryText.isEmpty()) {
        prompt = "Patient Summary:\n\n" + summaryText + "\n\nDoctor's Question: " + doctorQuery;
      } else {
        prompt = "Doctor's Question: " + doctorQuery;
      }

      Map<String, Object> aiResponse = openAiService.ask(prompt);

      @SuppressWarnings("unchecked")
      List<Map<String, Object>> choices = (List<Map<String, Object>>) aiResponse.get("choices");
      String aiReply = "No response from AI.";

      if (choices != null && !choices.isEmpty()) {
        @SuppressWarnings("unchecked")
        Map<String, Object> message = (Map<String, Object>) choices.get(0).get("message");
        aiReply = (String) message.get("content");
      }

      if (patientAiSummary.isPresent()) {
        PatientAiSummary summary = patientAiSummary.get();
        summary.setClinicalQuery(doctorQuery);

        Map<String, String> chatMessage = Map.of(
            "query", doctorQuery,
            "response", aiReply);
        summary.setChatMessages(Json.serialize(chatMessage));
        patientAiSummaryRepository.save(summary);
      }

      return new EncryptedResponse(Map.of(
          "status", true,
          "query", doctorQuery,
          "response", aiReply));
    } catch (Exception e) {
      return new EncryptedResponse(Map.of(
          "status", false,
          "message", "Clinical chat failed: " + e.getMessage()));
    }
  }

  public record GetIpdOrdersRequest(Long patientId, Long admissionId) {
  }

  @PostMapping("/get-ipd-orders")
  public EncryptedResponse getIpdOrders(@Valid @RequestBody EncryptedRequest req) throws Exception {
    var body = Json.deserialize(GetIpdOrdersRequest.class, req.data());

    try {

      ConsultationNote note = consultationNoteRepository.findByAdmissionId(body.admissionId())
          .stream()
          .findFirst()
          .orElse(null);

      List<Map<String, Object>> orders = new ArrayList<>();

      if (note != null && note.getNoteContent() != null) {
        Map<String, Object> noteContent = note.getNoteContent();

        @SuppressWarnings("unchecked")
        List<Map<String, Object>> investigationsHistory = (List<Map<String, Object>>) noteContent
            .get("investigationsHistory");

        if (investigationsHistory != null) {
          for (Map<String, Object> historyEntry : investigationsHistory) {
            @SuppressWarnings("unchecked")
            List<Map<String, Object>> investigations = (List<Map<String, Object>>) historyEntry.get("investigations");

            if (investigations != null) {
              for (Map<String, Object> investigation : investigations) {
                Map<String, Object> order = new HashMap<>();
                order.put("id", investigation.get("id"));
                order.put("type", "investigation");
                order.put("investigationName", investigation.get("investigationName"));
                order.put("frequency", investigation.get("frequency"));
                order.put("duration", investigation.get("duration"));
                order.put("durationUnit", investigation.get("durationUnit"));
                order.put("startDate", investigation.get("startDate"));
                order.put("endDate", investigation.get("endDate"));
                order.put("timestamp", historyEntry.get("timestamp"));
                order.put("createdBy", historyEntry.get("createdBy"));
                order.put("createdByName", historyEntry.get("createdByName"));

                order.put("stoppedDate", investigation.get("stoppedDate"));
                order.put("stoppedDays", investigation.get("stoppedDays"));
                order.put("discontinuedDate", investigation.get("discontinuedDate"));
                order.put("discontinuedReason", investigation.get("discontinuedReason"));
                order.put("role", historyEntry.get("role"));
                orders.add(order);
              }
            }
          }
        }

        @SuppressWarnings("unchecked")
        List<Map<String, Object>> medicationsHistory = (List<Map<String, Object>>) noteContent
            .get("medicationsHistory");

        if (medicationsHistory != null) {
          for (Map<String, Object> historyEntry : medicationsHistory) {
            @SuppressWarnings("unchecked")
            List<Map<String, Object>> medications = (List<Map<String, Object>>) historyEntry.get("medications");

            if (medications != null) {
              for (Map<String, Object> medication : medications) {
                Map<String, Object> order = new HashMap<>();
                order.put("id", medication.get("id"));
                order.put("type", "medication");
                order.put("medicineName", medication.get("medicineName"));
                order.put("dosage", medication.get("dosage"));
                order.put("whenToTake", medication.get("whenToTake"));
                order.put("duration", medication.get("duration"));
                order.put("startDate", medication.get("startDate"));
                order.put("endDate", medication.get("endDate"));
                order.put("remark", medication.get("remark"));
                order.put("timestamp", historyEntry.get("timestamp"));
                order.put("createdBy", historyEntry.get("createdBy"));
                order.put("createdByName", historyEntry.get("createdByName"));
                order.put("role", historyEntry.get("role"));

                order.put("stoppedDate", medication.get("stoppedDate"));
                order.put("stoppedDays", medication.get("stoppedDays"));
                order.put("discontinuedDate", medication.get("discontinuedDate"));
                order.put("discontinuedReason", medication.get("discontinuedReason"));
                orders.add(order);
              }
            }
          }
        }

        @SuppressWarnings("unchecked")
        List<Map<String, Object>> consultationHistory = (List<Map<String, Object>>) noteContent
            .get("consultationHistory");

        if (consultationHistory != null) {
          for (Map<String, Object> historyEntry : consultationHistory) {
            @SuppressWarnings("unchecked")
            Map<String, Object> consultation = (Map<String, Object>) historyEntry.get("consultation");

            if (consultation != null) {
              Map<String, Object> order = new HashMap<>();
              order.put("id", consultation.get("id"));
              order.put("type", "consultation");
              order.put("consultationType", consultation.get("consultationType"));
              order.put("reason", consultation.get("reason"));
              order.put("urgency", consultation.get("urgency"));
              order.put("consultingProvider", consultation.get("consultingProvider"));
              order.put("consultingProviderId", consultation.get("consultingProviderId"));
              order.put("notes", consultation.get("notes"));
              order.put("startDate", consultation.get("startDate"));
              order.put("timestamp", historyEntry.get("timestamp"));
              order.put("createdBy", historyEntry.get("createdBy"));
              order.put("createdByName", historyEntry.get("createdByName"));
              order.put("role", historyEntry.get("role"));
              orders.add(order);
            }
          }
        }

        String[] carePlanTypes = { "diet_nutrition", "nursing_care", "transfer", "discharge" };
        for (String carePlanType : carePlanTypes) {
          String historyKey = carePlanType + "History";
          @SuppressWarnings("unchecked")
          List<Map<String, Object>> carePlanHistory = (List<Map<String, Object>>) noteContent
              .get(historyKey);

          if (carePlanHistory != null) {
            for (Map<String, Object> historyEntry : carePlanHistory) {
              @SuppressWarnings("unchecked")
              Map<String, Object> carePlan = (Map<String, Object>) historyEntry.get("carePlan");

              if (carePlan != null) {
                Map<String, Object> order = new HashMap<>();
                order.put("id", carePlan.get("id"));
                order.put("type", carePlanType);
                order.put("orderType", carePlan.get("type"));

                carePlan.forEach((key, value) -> {
                  if (!key.equals("id") && !key.equals("type")) {
                    order.put(key, value);
                  }
                });
                order.put("timestamp", historyEntry.get("timestamp"));
                order.put("createdBy", historyEntry.get("createdBy"));
                order.put("createdByName", historyEntry.get("createdByName"));
                order.put("role", historyEntry.get("role"));
                orders.add(order);
              }
            }
          }
        }
      }

      return new EncryptedResponse(Map.of("success", true, "data", orders));
    } catch (Exception e) {
      return new EncryptedResponse(Map.of("success", false, "message", "Failed to fetch orders: " + e.getMessage()));
    }
  }

  public record GetIpdMedicationsRequest(Long patientId, Long admissionId, String date) {
  }

  @PostMapping("/get-ipd-medications")
  public EncryptedResponse getIpdMedications(@Valid @RequestBody EncryptedRequest req) throws Exception {
    var body = Json.deserialize(GetIpdMedicationsRequest.class, req.data());

    try {
      List<Map<String, Object>> medications = consultationNoteRepository.getIpdMedicationsForDate(
          body.patientId(),
          body.admissionId(),
          body.date());

      return new EncryptedResponse(Map.of("success", true, "data", medications));
    } catch (Exception e) {
      return new EncryptedResponse(
          Map.of("success", false, "message", "Failed to fetch medications: " + e.getMessage()));
    }
  }

  public record GetIpdMarRequest(Long patientId, Long admissionId) {
  }

  @PostMapping("/get-ipd-mar")
  public EncryptedResponse getIpdMar(@Valid @RequestBody EncryptedRequest req) throws Exception {
    var body = Json.deserialize(GetIpdMarRequest.class, req.data());

    try {
      ConsultationNote note = consultationNoteRepository
          .findByPatientIdAndAdmissionId(body.patientId(), body.admissionId())
          .orElse(null);
      System.out.println("note get-ipd-mar" + note);
      if (note == null || note.getNoteContent() == null) {
        return new EncryptedResponse(Map.of(
            "success", true,
            "data", Map.of(
                "medicationsHistory", new ArrayList<>(),
                "availableDates", new ArrayList<>())));
      }

      Map<String, Object> noteContent = note.getNoteContent();

      @SuppressWarnings("unchecked")
      List<Map<String, Object>> medicationsHistory = (List<Map<String, Object>>) noteContent
          .getOrDefault("medicationsHistory", new ArrayList<>());

      java.util.Set<String> availableDates = new java.util.TreeSet<>();

      for (Map<String, Object> history : medicationsHistory) {
        @SuppressWarnings("unchecked")
        List<Map<String, Object>> medications = (List<Map<String, Object>>) history.get("medications");

        if (medications != null) {
          for (Map<String, Object> med : medications) {
            String startDate = (String) med.get("startDate");
            String endDate = (String) med.get("endDate");

            if (startDate != null && endDate != null) {
              try {
                LocalDate start = LocalDate.parse(startDate);
                LocalDate end = LocalDate.parse(endDate);
                LocalDate current = start;

                while (!current.isAfter(end)) {
                  availableDates.add(current.toString());
                  current = current.plusDays(1);
                }
              } catch (Exception e) {

              }
            }
          }
        }
      }

      return new EncryptedResponse(Map.of(
          "success", true,
          "data", Map.of(
              "medicationsHistory", medicationsHistory,
              "availableDates", new ArrayList<>(availableDates))));
    } catch (Exception e) {
      return new EncryptedResponse(
          Map.of("success", false, "message", "Failed to fetch e-MAR data: " + e.getMessage()));
    }
  }

  public record AddIpdEmarRequest(Long patientId, Long admissionId, Map<String, Object> emarRecord) {
  }

  @PostMapping("/add-ipd-emar")
  public EncryptedResponse addIpdEmar(@Valid @RequestBody EncryptedRequest req, @RequestAttribute("user") User user)
      throws Exception {
    var body = Json.deserialize(AddIpdEmarRequest.class, req.data());

    try {
      LocalDateTime timestamp = LocalDateTime.now();
      Long userId = user.getId();
      String userName = user.getFirstName() + " " + user.getLastName();
      String role = user.getRoles().iterator().next().getRole();

      ConsultationNote note = consultationNoteRepository
          .findByPatientIdAndAdmissionId(body.patientId(), body.admissionId())
          .orElseThrow(() -> new RuntimeException("Consultation note not found"));

      Map<String, Object> noteContent = note.getNoteContent();

      @SuppressWarnings("unchecked")
      List<Map<String, Object>> medicationsHistory = (List<Map<String, Object>>) noteContent.get("medicationsHistory");

      if (medicationsHistory == null) {
        throw new RuntimeException("No medications found for this patient");
      }

      Map<String, Object> emarRecord = body.emarRecord();
      String historyId = (String) emarRecord.get("historyId");
      Integer medicationIndex = (Integer) emarRecord.get("medicationIndex");

      boolean found = false;
      for (Map<String, Object> medHistory : medicationsHistory) {
        if (historyId.equals(medHistory.get("id"))) {
          @SuppressWarnings("unchecked")
          List<Map<String, Object>> medications = (List<Map<String, Object>>) medHistory.get("medications");

          if (medications != null && medicationIndex < medications.size()) {
            Map<String, Object> medication = medications.get(medicationIndex);

            @SuppressWarnings("unchecked")
            List<Map<String, Object>> adminHistory = (List<Map<String, Object>>) medication
                .computeIfAbsent("administrationHistory", k -> new ArrayList<>());

            Map<String, Object> adminRecord = new HashMap<>();
            adminRecord.put("timestamp", timestamp.toString());
            adminRecord.put("administeredBy", userId);
            adminRecord.put("administeredByName", userName);
            adminRecord.put("role", role);
            adminRecord.put("administrationDate", emarRecord.get("administrationDate"));
            adminRecord.put("administrationStatus", emarRecord.get("administrationStatus"));
            adminRecord.put("remark", emarRecord.get("remark"));
            adminRecord.put("id", UUID.randomUUID().toString());

            adminHistory.add(adminRecord);
            medication.put("administrationHistory", adminHistory);

            found = true;
            break;
          }
        }
      }

      if (!found) {
        throw new RuntimeException("Medication not found");
      }

      note.setNoteContent(noteContent);
      note.setUpdatedAt(timestamp);
      consultationNoteRepository.save(note);

      return new EncryptedResponse(Map.of("success", true, "message", "e-MAR record added successfully"));
    } catch (Exception e) {
      return new EncryptedResponse(
          Map.of("success", false, "message", "Failed to add e-MAR record: " + e.getMessage()));
    }
  }

  public record AddIpdEmarBatchRequest(Long patientId, Long admissionId, List<Map<String, Object>> emarRecords) {
  }

  @PostMapping("/add-ipd-emar-batch")
  public EncryptedResponse addIpdEmarBatch(@Valid @RequestBody EncryptedRequest req,
      @RequestAttribute("user") User user) throws Exception {
    var body = Json.deserialize(AddIpdEmarBatchRequest.class, req.data());

    try {
      LocalDateTime timestamp = LocalDateTime.now();
      Long userId = user.getId();
      String userName = user.getFirstName() + " " + user.getLastName();
      String role = user.getRoles().iterator().next().getRole();

      ConsultationNote note = consultationNoteRepository
          .findByPatientIdAndAdmissionId(body.patientId(), body.admissionId())
          .orElseThrow(() -> new RuntimeException("Consultation note not found"));

      Map<String, Object> noteContent = note.getNoteContent();

      @SuppressWarnings("unchecked")
      List<Map<String, Object>> medicationsHistory = (List<Map<String, Object>>) noteContent.get("medicationsHistory");

      if (medicationsHistory == null) {
        throw new RuntimeException("No medications found for this patient");
      }

      int recordsAdded = 0;

      for (Map<String, Object> emarRecord : body.emarRecords()) {
        String historyId = (String) emarRecord.get("historyId");
        Integer medicationIndex = (Integer) emarRecord.get("medicationIndex");

        for (Map<String, Object> medHistory : medicationsHistory) {
          if (historyId.equals(medHistory.get("id"))) {
            @SuppressWarnings("unchecked")
            List<Map<String, Object>> medications = (List<Map<String, Object>>) medHistory.get("medications");

            if (medications != null && medicationIndex < medications.size()) {
              Map<String, Object> medication = medications.get(medicationIndex);

              @SuppressWarnings("unchecked")
              List<Map<String, Object>> adminHistory = (List<Map<String, Object>>) medication
                  .computeIfAbsent("administrationHistory", k -> new ArrayList<>());

              Map<String, Object> adminRecord = new HashMap<>();
              adminRecord.put("timestamp", timestamp.toString());
              adminRecord.put("administeredBy", userId);
              adminRecord.put("administeredByName", userName);
              adminRecord.put("role", role);
              adminRecord.put("administrationDate", emarRecord.get("administrationDate"));
              adminRecord.put("administrationStatus", emarRecord.get("administrationStatus"));
              adminRecord.put("remark", emarRecord.get("remark"));
              adminRecord.put("id", UUID.randomUUID().toString());

              adminHistory.add(adminRecord);
              medication.put("administrationHistory", adminHistory);

              recordsAdded++;
              break;
            }
          }
        }
      }

      note.setNoteContent(noteContent);
      note.setUpdatedAt(timestamp);
      consultationNoteRepository.save(note);

      return new EncryptedResponse(
          Map.of("success", true, "message", recordsAdded + " e-MAR record(s) added successfully"));
    } catch (Exception e) {
      return new EncryptedResponse(
          Map.of("success", false, "message", "Failed to add e-MAR records: " + e.getMessage()));
    }
  }

  public record GetIpdInvestigationsRequest(Long patientId, Long admissionId, String date) {
  }

  @PostMapping("/get-ipd-investigations")
  public EncryptedResponse getIpdInvestigations(@Valid @RequestBody EncryptedRequest req) throws Exception {
    var body = Json.deserialize(GetIpdInvestigationsRequest.class, req.data());

    try {
      List<Map<String, Object>> investigations = consultationNoteRepository.getIpdInvestigationsForDate(
          body.patientId(),
          body.admissionId(),
          body.date());

      return new EncryptedResponse(Map.of("success", true, "data", investigations));
    } catch (Exception e) {
      return new EncryptedResponse(
          Map.of("success", false, "message", "Failed to fetch investigations: " + e.getMessage()));
    }
  }

  public record AddIpdLabReportRequest(Long patientId, Long admissionId, Map<String, Object> labReport) {
  }

  @PostMapping("/add-ipd-lab-report")
  public EncryptedResponse addIpdLabReport(@Valid @RequestBody EncryptedRequest req,
      @RequestAttribute("user") User user) throws Exception {
    var body = Json.deserialize(AddIpdLabReportRequest.class, req.data());

    try {
      LocalDateTime timestamp = LocalDateTime.now();
      Long userId = user.getId();
      String userName = user.getFirstName() + " " + user.getLastName();
      String role = user.getRoles().iterator().next().getRole();

      ConsultationNote note = consultationNoteRepository
          .findByPatientIdAndAdmissionId(body.patientId(), body.admissionId())
          .orElseThrow(() -> new RuntimeException("Consultation note not found"));

      Map<String, Object> noteContent = note.getNoteContent();

      @SuppressWarnings("unchecked")
      List<Map<String, Object>> investigationsHistory = (List<Map<String, Object>>) noteContent
          .get("investigationsHistory");

      if (investigationsHistory == null) {
        return new EncryptedResponse(Map.of("success", false, "message", "No investigations history found"));
      }

      Map<String, Object> labReport = body.labReport();
      String historyId = (String) labReport.get("historyId");
      Integer investigationIndex = (Integer) labReport.get("investigationIndex");

      boolean found = false;
      for (Map<String, Object> invHistory : investigationsHistory) {
        if (historyId.equals(invHistory.get("id"))) {
          @SuppressWarnings("unchecked")
          List<Map<String, Object>> investigations = (List<Map<String, Object>>) invHistory.get("investigations");

          if (investigations != null && investigationIndex < investigations.size()) {
            Map<String, Object> investigation = investigations.get(investigationIndex);

            @SuppressWarnings("unchecked")
            List<Map<String, Object>> labReportHistory = (List<Map<String, Object>>) investigation
                .computeIfAbsent("labReportHistory", k -> new ArrayList<>());

            Map<String, Object> reportRecord = new HashMap<>();
            reportRecord.put("id", UUID.randomUUID().toString());
            reportRecord.put("timestamp", timestamp.toString());
            reportRecord.put("collectedBy", userId.toString());
            reportRecord.put("collectedByName", userName);
            reportRecord.put("role", role);
            reportRecord.put("collectionDate", labReport.get("collectionDate"));
            reportRecord.put("reportStatus", labReport.get("reportStatus"));
            reportRecord.put("resultValue", labReport.get("resultValue"));
            reportRecord.put("referenceRange", labReport.get("referenceRange"));
            reportRecord.put("collectionNotes", labReport.get("collectionNotes"));

            labReportHistory.add(reportRecord);
            found = true;
            break;
          }
        }
      }

      if (!found) {
        return new EncryptedResponse(Map.of("success", false, "message", "Investigation not found"));
      }

      note.setNoteContent(noteContent);
      note.setUpdatedAt(timestamp);
      consultationNoteRepository.save(note);

      return new EncryptedResponse(Map.of("success", true, "message", "Lab report saved successfully"));
    } catch (Exception e) {
      return new EncryptedResponse(Map.of("success", false, "message", "Failed to add lab report: " + e.getMessage()));
    }
  }

  public record AddIpdLabReportBatchRequest(Long patientId, Long admissionId, List<Map<String, Object>> labReports) {
  }

  @PostMapping("/add-ipd-lab-report-batch")
  public EncryptedResponse addIpdLabReportBatch(@Valid @RequestBody EncryptedRequest req,
      @RequestAttribute("user") User user) throws Exception {
    var body = Json.deserialize(AddIpdLabReportBatchRequest.class, req.data());

    try {
      LocalDateTime timestamp = LocalDateTime.now();
      Long userId = user.getId();
      String userName = user.getFirstName() + " " + user.getLastName();
      String role = user.getRoles().iterator().next().getRole();

      ConsultationNote note = consultationNoteRepository
          .findByPatientIdAndAdmissionId(body.patientId(), body.admissionId())
          .orElseThrow(() -> new RuntimeException("Consultation note not found"));

      Map<String, Object> noteContent = note.getNoteContent();

      @SuppressWarnings("unchecked")
      List<Map<String, Object>> investigationsHistory = (List<Map<String, Object>>) noteContent
          .get("investigationsHistory");

      if (investigationsHistory == null) {
        return new EncryptedResponse(Map.of("success", false, "message", "No investigations history found"));
      }

      for (Map<String, Object> labReport : body.labReports()) {
        String historyId = (String) labReport.get("historyId");
        Integer investigationIndex = (Integer) labReport.get("investigationIndex");

        for (Map<String, Object> invHistory : investigationsHistory) {
          if (historyId.equals(invHistory.get("id"))) {
            @SuppressWarnings("unchecked")
            List<Map<String, Object>> investigations = (List<Map<String, Object>>) invHistory.get("investigations");

            if (investigations != null && investigationIndex < investigations.size()) {
              Map<String, Object> investigation = investigations.get(investigationIndex);

              @SuppressWarnings("unchecked")
              List<Map<String, Object>> labReportHistory = (List<Map<String, Object>>) investigation
                  .computeIfAbsent("labReportHistory", k -> new ArrayList<>());

              Map<String, Object> reportRecord = new HashMap<>();
              reportRecord.put("id", UUID.randomUUID().toString());
              reportRecord.put("timestamp", timestamp.toString());
              reportRecord.put("collectedBy", userId.toString());
              reportRecord.put("collectedByName", userName);
              reportRecord.put("role", role);
              reportRecord.put("collectionDate", labReport.get("collectionDate"));
              reportRecord.put("reportStatus", labReport.get("reportStatus"));
              reportRecord.put("resultValue", labReport.get("resultValue"));
              reportRecord.put("referenceRange", labReport.get("referenceRange"));
              reportRecord.put("collectionNotes", labReport.get("collectionNotes"));

              labReportHistory.add(reportRecord);
              break;
            }
          }
        }
      }

      note.setNoteContent(noteContent);
      note.setUpdatedAt(timestamp);
      consultationNoteRepository.save(note);

      return new EncryptedResponse(
          Map.of("success", true, "message", "Lab reports saved successfully", "count", body.labReports().size()));
    } catch (Exception e) {
      return new EncryptedResponse(Map.of("success", false, "message", "Failed to add lab reports: " + e.getMessage()));
    }
  }

  public record AddDischargeNoteRequest(
      Long patientId,
      Long admissionId,
      Map<String, Object> dischargeNote) {
  }

  @PostMapping("/add-discharge-note")
  public EncryptedResponse addDischargeNote(
      @Valid @RequestBody EncryptedRequest req, HttpServletRequest request)
      throws Exception {
    try {
      var body = Json.deserialize(AddDischargeNoteRequest.class, req.data());
      User user = (User) request.getAttribute("user");

      ConsultationNote note = consultationNoteRepository.findByAdmissionId(body.admissionId())
          .stream()
          .findFirst()
          .orElse(new ConsultationNote());

      note.setPatientId(body.patientId());
      note.setAdmissionId(body.admissionId());
      note.setDoctorId(user.getId());
      note.setConsultationType("ipd");

      Map<String, Object> noteContent = note.getNoteContent() != null
          ? new java.util.HashMap<>(note.getNoteContent())
          : new java.util.HashMap<>();

      String timestamp = new java.text.SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'")
          .format(new java.util.Date());
      String createdBy = String.valueOf(user.getId());
      String userRole = user.getRoles().stream()
          .map(role -> role.getRole())
          .findFirst()
          .orElse("UNKNOWN");
      String createdByName = ((user.getFirstName() != null ? user.getFirstName() : "") +
          " " + (user.getLastName() != null ? user.getLastName() : "")).trim();

      @SuppressWarnings("unchecked")
      List<Map<String, Object>> dischargeHistory = (List<Map<String, Object>>) noteContent
          .computeIfAbsent("dischargeHistory", k -> new java.util.ArrayList<>());

      Map<String, Object> historyEntry = new java.util.HashMap<>();
      historyEntry.put("timestamp", timestamp);
      historyEntry.put("createdBy", createdBy);
      historyEntry.put("createdByName", createdByName);
      historyEntry.put("role", userRole);
      historyEntry.put("id", java.util.UUID.randomUUID().toString());

      Map<String, Object> dischargeNoteData = new java.util.HashMap<>(body.dischargeNote());

      Map<String, Object> hospitalCourse = new java.util.HashMap<>();
      hospitalCourse.put("dischargeService", dischargeNoteData.get("dischargeService"));
      hospitalCourse.put("primaryDiagnosis", dischargeNoteData.get("primaryDiagnosis"));
      hospitalCourse.put("indicationForAdmission", dischargeNoteData.get("indicationForAdmission"));
      hospitalCourse.put("hospitalCourse", dischargeNoteData.get("hospitalCourse"));
      hospitalCourse.put("consults", dischargeNoteData.get("consults"));
      hospitalCourse.put("investigations", dischargeNoteData.get("investigations"));
      hospitalCourse.put("diagnosticStudies", dischargeNoteData.get("diagnosticStudies"));
      hospitalCourse.put("procedures", dischargeNoteData.get("procedures"));
      hospitalCourse.put("treatmentDuringAdmission", dischargeNoteData.get("treatmentDuringAdmission"));

      Map<String, Object> dischargePlan = new java.util.HashMap<>();
      dischargePlan.put("physicalExam", dischargeNoteData.get("physicalExam"));
      dischargePlan.put("disposition", dischargeNoteData.get("disposition"));
      dischargePlan.put("conditionAtDischarge", dischargeNoteData.get("conditionAtDischarge"));
      dischargePlan.put("showVitalsAtDischarge", dischargeNoteData.get("showVitalsAtDischarge"));
      dischargePlan.put("linesAndTubesRemoved", dischargeNoteData.get("linesAndTubesRemoved"));
      dischargePlan.put("dischargeDate", dischargeNoteData.get("dischargeDate"));

      Map<String, Object> followUp = new java.util.HashMap<>();
      followUp.put("followUpDate", dischargeNoteData.get("followUpDate"));
      followUp.put("followUpType", dischargeNoteData.get("followUpType"));
      followUp.put("followUpDoctor", dischargeNoteData.get("followUpDoctor"));
      followUp.put("homeMedications", dischargeNoteData.get("homeMedications"));
      followUp.put("patientInstructions", dischargeNoteData.get("patientInstructions"));

      Map<String, Object> completeDischargeNote = new java.util.HashMap<>();
      completeDischargeNote.put("id", java.util.UUID.randomUUID().toString());
      completeDischargeNote.put("hospitalCourse", hospitalCourse);
      completeDischargeNote.put("dischargePlan", dischargePlan);
      completeDischargeNote.put("followUp", followUp);

      historyEntry.put("dischargeNote", completeDischargeNote);

      dischargeHistory.add(historyEntry);
      noteContent.put("dischargeHistory", dischargeHistory);

      note.setNoteContent(noteContent);
      note.setUpdatedAt(LocalDateTime.now());

      if (note.getCreatedAt() == null) {
        note.setCreatedAt(LocalDateTime.now());
      }

      note = consultationNoteRepository.save(note);

      Admission admission = admissionRepository.findAdmissionById(body.admissionId());
      if (admission != null) {
        admission.setStatus("DISCHARGED");
        admission.setUpdatedAt(LocalDateTime.now());

        if (admission.getBed() != null) {
          admission.getBed().setIsOccupied(false);
          bedRepository.save(admission.getBed());
        }

        admissionRepository.save(admission);
      }

      return new EncryptedResponse(Map.of(
          "success", true,
          "message", "Discharge note saved successfully",
          "data", historyEntry));
    } catch (Exception e) {
      return new EncryptedResponse(Map.of(
          "success", false,
          "message", "Failed to save discharge note: " + e.getMessage()));
    }
  }

  @PostMapping("/discharge-report")
  public EncryptedResponse getDischargeReport(
      @Valid @RequestBody EncryptedRequest req)
      throws Exception {
    var body = Json.deserialize(OmniReport.class, req.data());

    var pageable = body.pageable();
    var search = body.search();
    Long patientId = null;

    if (body.custom() != null && body.custom().containsKey("patientId")) {
      patientId = ((Number) body.custom().get("patientId")).longValue();
    }

    var data = consultationNoteRepository.getDischargeReportData(search, patientId, pageable);
    var totalElements = consultationNoteRepository.getDischargeReportCount(search, patientId);
    var totalPages = (int) Math.ceil((double) totalElements / pageable.getPageSize());

    var response = Map.of(
        "content", data,
        "totalElements", totalElements,
        "totalPages", totalPages);

    return new EncryptedResponse(response);
  }

  public record GenerateDischargePdfRequest(Long patientId, Long admissionId) {
  }

  public record GetDischargeSummaryDataRequest(Long patientId, Long admissionId) {
  }

  private byte[] generateDischargeSummaryPdf(
      Map<String, Object> patientData,
      Map<String, Object> admissionData,
      Map<String, Object> doctorData,
      Map<String, Object> latestDischargeNote,
      Map<String, Object> noteContent) throws Exception {

    try (ByteArrayOutputStream baos = new ByteArrayOutputStream()) {
      PdfWriter writer = new PdfWriter(baos);
      PdfDocument pdf = new PdfDocument(writer);
      Document document = new Document(pdf);

      PdfFont helveticaBold = PdfFontFactory
          .createFont(com.itextpdf.io.font.constants.StandardFonts.HELVETICA_BOLD);

      // --- HEADER ---
      document.add(new Paragraph("DISCHARGE SUMMARY")
          .setFont(helveticaBold)
          .setFontSize(16)
          .setTextAlignment(com.itextpdf.layout.properties.TextAlignment.CENTER)
          .setFontColor(new DeviceRgb(27, 106, 82)));

      document.add(new Paragraph("\n"));

      // --- PATIENT INFORMATION ---
      Table patientTable = new Table(UnitValue.createPercentArray(new float[] { 1, 2 }));
      patientTable.setWidth(UnitValue.createPercentValue(100));

      addInfoRow(patientTable, "Patient Name:",
          getStringValue(patientData, "firstName") + " " + getStringValue(patientData, "lastName"));
      addInfoRow(patientTable, "Patient ID:", getStringValue(patientData, "patientId"));
      addInfoRow(patientTable, "Date of Birth:", getStringValue(patientData, "dateOfBirth"));
      addInfoRow(patientTable, "Gender:", getStringValue(patientData, "gender"));
      addInfoRow(patientTable, "Mobile:", getStringValue(patientData, "mobile"));
      addInfoRow(patientTable, "Admission Date:", getStringValue(admissionData, "admissionDate"));
      addInfoRow(patientTable, "Admission ID:", getStringValue(admissionData, "admissionId"));

      if (doctorData != null && !doctorData.isEmpty()) {
        addInfoRow(patientTable, "Attending Doctor:",
            getStringValue(doctorData, "firstName") + " " + getStringValue(doctorData, "lastName"));
      }

      document.add(patientTable);
      document.add(new Paragraph("\n"));

      // --- DISCHARGE DETAILS ---
      if (latestDischargeNote != null && !latestDischargeNote.isEmpty()) {
        document.add(new Paragraph("Discharge Details")
            .setFont(helveticaBold)
            .setFontSize(12)
            .setFontColor(new DeviceRgb(27, 106, 82)));

        Table dischargeTable = new Table(UnitValue.createPercentArray(new float[] { 1, 2 }));
        dischargeTable.setWidth(UnitValue.createPercentValue(100));

        addInfoRow(dischargeTable, "Discharge Date:",
            getStringValue(latestDischargeNote, "dischargeDate"));
        addInfoRow(dischargeTable, "Final Diagnosis:",
            getStringValue(latestDischargeNote, "finalDiagnosis"));
        addInfoRow(dischargeTable, "Treatment Summary:",
            getStringValue(latestDischargeNote, "treatmentSummary"));
        addInfoRow(dischargeTable, "Discharge Condition:",
            getStringValue(latestDischargeNote, "dischargeCondition"));
        addInfoRow(dischargeTable, "Follow-up Instructions:",
            getStringValue(latestDischargeNote, "followupInstructions"));

        document.add(dischargeTable);
        document.add(new Paragraph("\n"));
      }

      // --- HISTORY SECTIONS ---
      addHistorySection(document, "Notes History",
          (List<?>) noteContent.getOrDefault("notesHistory", new ArrayList<>()));
      addHistorySection(document, "Vitals History",
          (List<?>) noteContent.getOrDefault("vitalsHistory", new ArrayList<>()));
      addHistorySection(document, "Medications History",
          (List<?>) noteContent.getOrDefault("medicationsHistory", new ArrayList<>()));
      addHistorySection(document, "Investigations History",
          (List<?>) noteContent.getOrDefault("investigationsHistory", new ArrayList<>()));
      addHistorySection(document, "Consultation History",
          (List<?>) noteContent.getOrDefault("consultationHistory", new ArrayList<>()));
      addHistorySection(document, "Follow-up History",
          (List<?>) noteContent.getOrDefault("followupHistory", new ArrayList<>()));
      addHistorySection(document, "Transfer History",
          (List<?>) noteContent.getOrDefault("transferHistory", new ArrayList<>()));
      addHistorySection(document, "Nursing Care History",
          (List<?>) noteContent.getOrDefault("nursing_careHistory", new ArrayList<>()));

      // --- FOOTER ---
      document.add(new Paragraph("\n"));
      document.add(new Paragraph("Generated on: " + java.time.LocalDateTime.now())
          .setFontSize(8)
          .setTextAlignment(com.itextpdf.layout.properties.TextAlignment.RIGHT));

      document.close();
      return baos.toByteArray();
    }
  }

  private void addInfoRow(Table table, String label, String value) {
    Cell labelCell = new Cell()
        .add(new Paragraph(label).setBold().setFontSize(9))
        .setBorder(Border.NO_BORDER)
        .setPaddingBottom(3);

    Cell valueCell = new Cell()
        .add(new Paragraph(value != null && !value.isEmpty() ? value : "N/A").setFontSize(9))
        .setBorder(Border.NO_BORDER)
        .setPaddingBottom(3);

    table.addCell(labelCell);
    table.addCell(valueCell);
  }

  private void addHistorySection(Document document, String title, List<?> historyList) {
    if (historyList != null && !historyList.isEmpty()) {
      PdfFont helveticaBold = null;
      try {
        helveticaBold = PdfFontFactory
            .createFont(com.itextpdf.io.font.constants.StandardFonts.HELVETICA_BOLD);
      } catch (Exception e) {
        e.printStackTrace();
      }

      document.add(new Paragraph(title)
          .setFont(helveticaBold)
          .setFontSize(11)
          .setFontColor(new DeviceRgb(27, 106, 82))
          .setMarginTop(10));

      for (Object item : historyList) {
        if (item instanceof Map) {
          @SuppressWarnings("unchecked")
          Map<String, Object> historyItem = (Map<String, Object>) item;

          Paragraph itemPara = new Paragraph();
          historyItem.forEach((key, value) -> {
            itemPara.add(new com.itextpdf.layout.element.Text(key + ": ").setBold().setFontSize(8));
            itemPara.add(new com.itextpdf.layout.element.Text(String.valueOf(value) + " ").setFontSize(8));
          });

          document.add(itemPara.setMarginLeft(10).setMarginBottom(5));
        }
      }
      document.add(new Paragraph("\n"));
    }
  }

  private String getStringValue(Map<String, Object> map, String key) {
    if (map == null || !map.containsKey(key)) {
      return "N/A";
    }
    Object value = map.get(key);
    return value != null ? String.valueOf(value) : "N/A";
  }

  @PostMapping("/generate-discharge-pdf")
  public org.springframework.http.ResponseEntity<byte[]> generateDischargePdf(
      @Valid @RequestBody EncryptedRequest req, HttpServletRequest request)
      throws Exception {
    try {
      var body = Json.deserialize(GenerateDischargePdfRequest.class, req.data());

      User patient = userRepo.findById(body.patientId()).orElseThrow(() -> new RuntimeException("Patient not found"));

      Admission admission = admissionRepository.findAdmissionById(body.admissionId());
      if (admission == null) {
        throw new RuntimeException("Admission not found");
      }

      User doctor = userRepo.findById(admission.getDoctorId()).orElse(null);

      ConsultationNote note = consultationNoteRepository.findByAdmissionId(body.admissionId())
          .stream()
          .findFirst()
          .orElseThrow(() -> new RuntimeException("Discharge note not found"));

      Map<String, Object> noteContent = note.getNoteContent();
      @SuppressWarnings("unchecked")
      List<Map<String, Object>> dischargeHistory = (List<Map<String, Object>>) noteContent.get("dischargeHistory");

      if (dischargeHistory == null || dischargeHistory.isEmpty()) {
        throw new RuntimeException("No discharge note found");
      }

      Map<String, Object> latestDischarge = dischargeHistory.get(dischargeHistory.size() - 1);
      @SuppressWarnings("unchecked")
      Map<String, Object> dischargeNote = (Map<String, Object>) latestDischarge.get("dischargeNote");

      byte[] pdfBytes = generateDischargeSummaryPdf(patient, admission, doctor, dischargeNote, latestDischarge);

      org.springframework.http.HttpHeaders headers = new org.springframework.http.HttpHeaders();
      headers.setContentType(org.springframework.http.MediaType.APPLICATION_PDF);
      headers.setContentDisposition(
          org.springframework.http.ContentDisposition.builder("attachment")
              .filename("discharge-summary-" + patient.getFirstName() + "-" + patient.getLastName() + ".pdf")
              .build());

      return org.springframework.http.ResponseEntity.ok()
          .headers(headers)
          .body(pdfBytes);

    } catch (Exception e) {
      e.printStackTrace();
      throw new RuntimeException("Failed to generate discharge PDF: " + e.getMessage());
    }
  }

  private byte[] generateDischargeSummaryPdf(User patient, Admission admission, User doctor,
      Map<String, Object> dischargeNote, Map<String, Object> latestDischarge) throws Exception {

    org.apache.pdfbox.pdmodel.PDDocument document = new org.apache.pdfbox.pdmodel.PDDocument();
    org.apache.pdfbox.pdmodel.PDPage page = new org.apache.pdfbox.pdmodel.PDPage(
        org.apache.pdfbox.pdmodel.common.PDRectangle.A4);
    document.addPage(page);

    org.apache.pdfbox.pdmodel.PDPageContentStream contentStream = new org.apache.pdfbox.pdmodel.PDPageContentStream(
        document, page);

    float margin = 50;
    float yPosition = page.getMediaBox().getHeight() - margin;
    float leading = 14.5f;

    contentStream.beginText();
    // contentStream.setFont(org.apache.pdfbox.pdmodel.font.PDType1Font.HELVETICA_BOLD,
    // 18);
    contentStream.newLineAtOffset(margin, yPosition);
    contentStream.showText("DISCHARGE SUMMARY");
    contentStream.endText();
    yPosition -= 30;

    contentStream.beginText();
    // contentStream.setFont(org.apache.pdfbox.pdmodel.font.PDType1Font.HELVETICA_BOLD,
    // 12);
    contentStream.newLineAtOffset(margin, yPosition);
    contentStream.showText("Patient Information");
    contentStream.endText();
    yPosition -= 20;

    contentStream.beginText();
    // contentStream.setFont(org.apache.pdfbox.pdmodel.font.PDType1Font.HELVETICA,
    // 10);
    contentStream.newLineAtOffset(margin, yPosition);
    contentStream.showText("Name: " + patient.getFirstName() + " " + patient.getLastName());
    contentStream.endText();
    yPosition -= leading;

    contentStream.beginText();
    contentStream.newLineAtOffset(margin, yPosition);
    contentStream.showText("Age: " + (patient.getDateOfBirth() != null ? calculateAge(patient.getDateOfBirth()) : "N/A")
        + " | Gender: " + (patient.getGender() != null ? patient.getGender() : "N/A"));
    contentStream.endText();
    yPosition -= leading;

    contentStream.beginText();
    contentStream.newLineAtOffset(margin, yPosition);
    contentStream.showText("Mobile: " + (patient.getMobile() != null ? patient.getMobile() : "N/A"));
    contentStream.endText();
    yPosition -= leading;

    contentStream.beginText();
    contentStream.newLineAtOffset(margin, yPosition);
    contentStream.showText(
        "Admission Date: " + (admission.getAdmissionDate() != null ? admission.getAdmissionDate().toString() : "N/A"));
    contentStream.endText();
    yPosition -= 25;

    @SuppressWarnings("unchecked")
    Map<String, Object> hospitalCourse = (Map<String, Object>) dischargeNote.get("hospitalCourse");
    if (hospitalCourse != null) {
      yPosition = addSection(contentStream, "Hospital Course", hospitalCourse, margin, yPosition, leading, page,
          document);
    }

    @SuppressWarnings("unchecked")
    Map<String, Object> dischargePlan = (Map<String, Object>) dischargeNote.get("dischargePlan");
    if (dischargePlan != null) {
      yPosition = addSection(contentStream, "Discharge Plan", dischargePlan, margin, yPosition, leading, page,
          document);
    }

    @SuppressWarnings("unchecked")
    Map<String, Object> followUp = (Map<String, Object>) dischargeNote.get("followUp");
    if (followUp != null) {
      yPosition = addSection(contentStream, "Follow-up Plan", followUp, margin, yPosition, leading, page, document);
    }

    yPosition -= 30;
    if (yPosition < 100) {
      contentStream.close();
      page = new org.apache.pdfbox.pdmodel.PDPage(org.apache.pdfbox.pdmodel.common.PDRectangle.A4);
      document.addPage(page);
      contentStream = new org.apache.pdfbox.pdmodel.PDPageContentStream(document, page);
      yPosition = page.getMediaBox().getHeight() - margin;
    }

    contentStream.beginText();
    // contentStream.setFont(org.apache.pdfbox.pdmodel.font.PDType1Font.HELVETICA_BOLD,
    // 10);
    contentStream.newLineAtOffset(margin, yPosition);
    contentStream.showText("Attending Physician:");
    contentStream.endText();
    yPosition -= 15;

    contentStream.beginText();
    // contentStream.setFont(org.apache.pdfbox.pdmodel.font.PDType1Font.HELVETICA,
    // 10);
    contentStream.newLineAtOffset(margin, yPosition);
    contentStream.showText(doctor != null
        ? "Dr. " + doctor.getFirstName() + " " + doctor.getLastName()
        : "N/A");
    contentStream.endText();

    contentStream.close();

    java.io.ByteArrayOutputStream baos = new java.io.ByteArrayOutputStream();
    document.save(baos);
    document.close();

    return baos.toByteArray();
  }

  private float addSection(org.apache.pdfbox.pdmodel.PDPageContentStream contentStream, String title,
      Map<String, Object> data, float margin, float yPosition, float leading,
      org.apache.pdfbox.pdmodel.PDPage page, org.apache.pdfbox.pdmodel.PDDocument document) throws Exception {

    if (yPosition < 100) {
      contentStream.close();
      page = new org.apache.pdfbox.pdmodel.PDPage(org.apache.pdfbox.pdmodel.common.PDRectangle.A4);
      document.addPage(page);
      contentStream = new org.apache.pdfbox.pdmodel.PDPageContentStream(document, page);
      yPosition = page.getMediaBox().getHeight() - margin;
    }

    contentStream.beginText();
    // contentStream.setFont(org.apache.pdfbox.pdmodel.font.PDType1Font.HELVETICA_BOLD,
    // 12);
    contentStream.newLineAtOffset(margin, yPosition);
    contentStream.showText(title);
    contentStream.endText();
    yPosition -= 20;

    // contentStream.setFont(org.apache.pdfbox.pdmodel.font.PDType1Font.HELVETICA,
    // 10);
    for (Map.Entry<String, Object> entry : data.entrySet()) {
      if (entry.getValue() != null) {
        String key = formatKey(entry.getKey());
        String value = formatValue(entry.getValue());

        if (yPosition < 50) {
          contentStream.close();
          page = new org.apache.pdfbox.pdmodel.PDPage(org.apache.pdfbox.pdmodel.common.PDRectangle.A4);
          document.addPage(page);
          contentStream = new org.apache.pdfbox.pdmodel.PDPageContentStream(document, page);
          yPosition = page.getMediaBox().getHeight() - margin;
        }

        contentStream.beginText();
        contentStream.newLineAtOffset(margin, yPosition);
        contentStream.showText(key + ": " + value);
        contentStream.endText();
        yPosition -= leading;
      }
    }

    yPosition -= 15;
    return yPosition;
  }

  private String formatKey(String key) {

    return key.replaceAll("([A-Z])", " $1")
        .substring(0, 1).toUpperCase() + key.replaceAll("([A-Z])", " $1").substring(1);
  }

  private String formatValue(Object value) {
    if (value instanceof List) {
      @SuppressWarnings("unchecked")
      List<Object> list = (List<Object>) value;
      return list.isEmpty() ? "None" : String.join(", ", list.stream().map(Object::toString).toList());
    } else if (value instanceof Map) {
      @SuppressWarnings("unchecked")
      Map<String, Object> map = (Map<String, Object>) value;
      return map.toString();
    }
    return value.toString();
  }

  private int calculateAge(LocalDate dateOfBirth) {
    try {
      if (dateOfBirth == null) {
        return 0;
      }
      return java.time.Period.between(dateOfBirth, LocalDate.now()).getYears();
    } catch (Exception e) {
      return 0;
    }
  }

  public record AddFollowupNoteRequest(
      Long patientId,
      Long admissionId,
      Map<String, Object> followupNote) {
  }

  @PostMapping("/add-followup-note")
  public EncryptedResponse addFollowupNote(
      @Valid @RequestBody EncryptedRequest req, HttpServletRequest request)
      throws Exception {
    try {
      var body = Json.deserialize(AddFollowupNoteRequest.class, req.data());
      User user = (User) request.getAttribute("user");

      ConsultationNote note = consultationNoteRepository.findByAdmissionId(body.admissionId())
          .stream()
          .findFirst()
          .orElse(new ConsultationNote());

      note.setPatientId(body.patientId());
      note.setAdmissionId(body.admissionId());
      note.setDoctorId(user.getId());
      note.setConsultationType("ipd");

      Map<String, Object> noteContent = note.getNoteContent() != null
          ? new java.util.HashMap<>(note.getNoteContent())
          : new java.util.HashMap<>();

      String timestamp = new java.text.SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'")
          .format(new java.util.Date());
      String createdBy = String.valueOf(user.getId());
      String userRole = user.getRoles().stream()
          .map(role -> role.getRole())
          .findFirst()
          .orElse("UNKNOWN");
      String createdByName = ((user.getFirstName() != null ? user.getFirstName() : "") +
          " " + (user.getLastName() != null ? user.getLastName() : "")).trim();

      @SuppressWarnings("unchecked")
      List<Map<String, Object>> followupHistory = (List<Map<String, Object>>) noteContent
          .computeIfAbsent("followupHistory", k -> new java.util.ArrayList<>());

      Map<String, Object> historyEntry = new java.util.HashMap<>();
      historyEntry.put("timestamp", timestamp);
      historyEntry.put("createdBy", createdBy);
      historyEntry.put("createdByName", createdByName);
      historyEntry.put("role", userRole);
      historyEntry.put("id", java.util.UUID.randomUUID().toString());

      Map<String, Object> followupNoteWithId = new java.util.HashMap<>(body.followupNote());
      followupNoteWithId.put("id", java.util.UUID.randomUUID().toString());
      historyEntry.put("followupNote", followupNoteWithId);

      followupHistory.add(historyEntry);
      noteContent.put("followupHistory", followupHistory);

      note.setNoteContent(noteContent);
      note.setUpdatedAt(LocalDateTime.now());

      if (note.getCreatedAt() == null) {
        note.setCreatedAt(LocalDateTime.now());
      }

      note = consultationNoteRepository.save(note);

      return new EncryptedResponse(Map.of(
          "success", true,
          "message", "Follow-up note saved successfully",
          "data", historyEntry));
    } catch (Exception e) {
      return new EncryptedResponse(Map.of(
          "success", false,
          "message", "Failed to save follow-up note: " + e.getMessage()));
    }
  }

  @PostMapping("/get-ipd-templates")
  public EncryptedResponse getIpdTemplates(HttpServletRequest request)
      throws Exception {
    try {
      List<Object[]> templatesRaw = ipdTemplateRepository.findAllTemplates();

      List<Map<String, Object>> templates = new ArrayList<>();
      for (Object[] row : templatesRaw) {
        Map<String, Object> template = new HashMap<>();
        template.put("id", row[0]);
        template.put("templateName", row[1]);
        template.put("templateContent", row[2]);
        templates.add(template);
      }

      return new EncryptedResponse(Map.of(
          "success", true,
          "data", templates));
    } catch (Exception e) {
      return new EncryptedResponse(Map.of(
          "success", false,
          "message", "Failed to fetch IPD templates: " + e.getMessage()));
    }
  }

  @PostMapping("/get-profile")
  public EncryptedResponse getProfile(HttpServletRequest request) throws Exception {
    User user = (User) request.getAttribute("user");

    Map<String, Object> profile = new HashMap<>();
    profile.put("id", user.getId());
    profile.put("username", user.getUsername());
    profile.put("email", user.getEmail());
    profile.put("firstName", user.getFirstName());
    profile.put("lastName", user.getLastName());
    profile.put("mobile", user.getMobile());
    profile.put("dateOfBirth", user.getDateOfBirth());
    profile.put("gender", user.getGender());
    profile.put("address", user.getAddress());

    // Newly added letterhead fields
    profile.put("isLetterHead", user.getIsLetterHead());
    profile.put("letterHeadTopMargin", user.getLetterHeadTopMargin());
    profile.put("letterHeadBottomMargin", user.getLetterHeadBottomMargin());

    return new EncryptedResponse(Map.of("success", true, "data", profile));
  }

  public record UpdateProfileRequest(
      String firstName,
      String lastName,
      String mobile,
      String email,
      String dateOfBirth,
      String gender,
      String address,

      // Newly added letterhead fields
      Boolean isLetterHead,
      Integer letterHeadTopMargin,
      Integer letterHeadBottomMargin) {
  }

  @PostMapping("/update-profile")
  public EncryptedResponse updateProfile(@Valid @RequestBody EncryptedRequest req, HttpServletRequest request)
      throws Exception {
    User user = (User) request.getAttribute("user");
    var body = Json.deserialize(UpdateProfileRequest.class, req.data());

    if (body.firstName() != null) {
      user.setFirstName(body.firstName());
    }
    if (body.lastName() != null) {
      user.setLastName(body.lastName());
    }
    if (body.mobile() != null) {
      user.setMobile(body.mobile());
    }
    if (body.email() != null) {
      user.setEmail(body.email());
    }
    if (body.dateOfBirth() != null) {
      user.setDateOfBirth(LocalDate.parse(body.dateOfBirth()));
    }
    if (body.gender() != null) {
      user.setGender(body.gender());
    }
    if (body.address() != null) {
      user.setAddress(body.address());
    }

    // ── Newly added letterhead fields ───────────────────────────────
    if (body.isLetterHead() != null) {
      user.setIsLetterHead(body.isLetterHead());
    }
    if (body.letterHeadTopMargin() != null) {
      user.setLetterHeadTopMargin(body.letterHeadTopMargin());
    }
    if (body.letterHeadBottomMargin() != null) {
      user.setLetterHeadBottomMargin(body.letterHeadBottomMargin());
    }
    // ────────────────────────────────────────────────────────────────

    user = userRepo.save(user);

    return new EncryptedResponse(Map.of("success", true, "message", "Profile updated successfully"));
  }

  public record ChangePasswordRequest(String newPassword) {
  }

  @Autowired
  private org.springframework.security.crypto.password.PasswordEncoder passwordEncoder;

  @PostMapping("/change-password")
  public EncryptedResponse changePassword(@Valid @RequestBody EncryptedRequest req, HttpServletRequest request)
      throws Exception {
    User user = (User) request.getAttribute("user");
    var body = Json.deserialize(ChangePasswordRequest.class, req.data());

    if (body.newPassword() == null || body.newPassword().length() < 8) {
      return new EncryptedResponse(Map.of("success", false, "message", "Password must be at least 8 characters"));
    }

    user.setPassword(passwordEncoder.encode(body.newPassword()));
    user.setJwtTimestamp(null);
    userRepo.save(user);

    return new EncryptedResponse(Map.of("success", true, "message", "Password changed successfully"));
  }

  public record MarkAppointmentNoShowRequest(Long appointmentId) {
  }

  @PostMapping("/mark-appointment-no-show")
  public EncryptedResponse markAppointmentNoShow(
      @RequestBody EncryptedRequest req,
      HttpServletRequest request) throws Exception {
    User user = (User) request.getAttribute("user");
    var body = Json.deserialize(MarkAppointmentNoShowRequest.class, req.data());

    if (body.appointmentId() == null) {
      return new EncryptedResponse(Map.of(
          "success", false,
          "message", "Appointment ID is required"));
    }

    try {
      Appointment appointment = appointmentRepository.findById(body.appointmentId())
          .orElseThrow(() -> new RuntimeException("Appointment not found"));

      if (!"SCHEDULED".equals(appointment.getStatus())) {
        return new EncryptedResponse(Map.of(
            "success", false,
            "message", "Only scheduled appointments can be marked as No Show"));
      }

      appointment.setStatus("CANCELLED");
      appointment.setUpdatedAt(LocalDateTime.now());
      appointment = appointmentRepository.save(appointment);

      return new EncryptedResponse(Map.of(
          "success", true,
          "message", "Appointment marked as No Show successfully",
          "data", appointment));

    } catch (Exception e) {
      return new EncryptedResponse(Map.of(
          "success", false,
          "message", "Failed to mark appointment as No Show: " + e.getMessage()));
    }
  }

  public record GetAppointmentDetailsRequest(Long appointmentId) {
  }

  @PostMapping("/stop-order")
  public EncryptedResponse stopOrder(@Valid @RequestBody EncryptedRequest req) throws Exception {
    var body = Json.deserialize(StopOrderRequest.class, req.data());

    try {
      ConsultationNote note = consultationNoteRepository.findByAdmissionId(body.admissionId())
          .stream()
          .findFirst()
          .orElseThrow(() -> new Exception("Consultation note not found"));

      Map<String, Object> noteContent = note.getNoteContent();
      boolean orderFound = false;

      if ("investigation".equals(body.orderType())) {
        @SuppressWarnings("unchecked")
        List<Map<String, Object>> investigationsHistory = (List<Map<String, Object>>) noteContent
            .get("investigationsHistory");

        if (investigationsHistory != null) {
          for (Map<String, Object> historyEntry : investigationsHistory) {
            @SuppressWarnings("unchecked")
            List<Map<String, Object>> investigations = (List<Map<String, Object>>) historyEntry.get("investigations");

            if (investigations != null) {
              for (Map<String, Object> investigation : investigations) {
                if (body.orderId().equals(investigation.get("id"))) {
                  investigation.put("stoppedDate", body.stoppedDate());
                  investigation.put("stoppedDays", body.stoppedDays());
                  orderFound = true;
                  break;
                }
              }
            }
            if (orderFound)
              break;
          }
        }
      }

      if ("medication".equals(body.orderType())) {
        @SuppressWarnings("unchecked")
        List<Map<String, Object>> medicationsHistory = (List<Map<String, Object>>) noteContent
            .get("medicationsHistory");

        if (medicationsHistory != null) {
          for (Map<String, Object> historyEntry : medicationsHistory) {
            @SuppressWarnings("unchecked")
            List<Map<String, Object>> medications = (List<Map<String, Object>>) historyEntry.get("medications");

            if (medications != null) {
              for (Map<String, Object> medication : medications) {
                if (body.orderId().equals(medication.get("id"))) {
                  medication.put("stoppedDate", body.stoppedDate());
                  medication.put("stoppedDays", body.stoppedDays());
                  orderFound = true;
                  break;
                }
              }
            }
            if (orderFound)
              break;
          }
        }
      }

      if (!orderFound) {
        return new EncryptedResponse(
            Map.of("success", false, "message", "Order not found"));
      }

      note.setNoteContent(noteContent);
      note.setUpdatedAt(LocalDateTime.now());
      consultationNoteRepository.save(note);

      return new EncryptedResponse(
          Map.of("success", true, "message", "Order stopped successfully"));

    } catch (Exception e) {
      return new EncryptedResponse(
          Map.of("success", false, "message", "Failed to stop order: " + e.getMessage()));
    }
  }

  @PostMapping("/discontinue-order")
  public EncryptedResponse discontinueOrder(@Valid @RequestBody EncryptedRequest req) throws Exception {
    var body = Json.deserialize(DiscontinueOrderRequest.class, req.data());

    try {
      ConsultationNote note = consultationNoteRepository.findByAdmissionId(body.admissionId())
          .stream()
          .findFirst()
          .orElseThrow(() -> new Exception("Consultation note not found"));

      Map<String, Object> noteContent = note.getNoteContent();
      boolean orderFound = false;

      if ("investigation".equals(body.orderType())) {
        @SuppressWarnings("unchecked")
        List<Map<String, Object>> investigationsHistory = (List<Map<String, Object>>) noteContent
            .get("investigationsHistory");

        if (investigationsHistory != null) {
          for (Map<String, Object> historyEntry : investigationsHistory) {
            @SuppressWarnings("unchecked")
            List<Map<String, Object>> investigations = (List<Map<String, Object>>) historyEntry.get("investigations");

            if (investigations != null) {
              for (Map<String, Object> investigation : investigations) {
                if (body.orderId().equals(investigation.get("id"))) {
                  investigation.put("discontinuedDate", body.discontinuedDate());
                  if (body.discontinuedReason() != null) {
                    investigation.put("discontinuedReason", body.discontinuedReason());
                  }
                  orderFound = true;
                  break;
                }
              }
            }
            if (orderFound)
              break;
          }
        }
      }

      if ("medication".equals(body.orderType())) {
        @SuppressWarnings("unchecked")
        List<Map<String, Object>> medicationsHistory = (List<Map<String, Object>>) noteContent
            .get("medicationsHistory");

        if (medicationsHistory != null) {
          for (Map<String, Object> historyEntry : medicationsHistory) {
            @SuppressWarnings("unchecked")
            List<Map<String, Object>> medications = (List<Map<String, Object>>) historyEntry.get("medications");

            if (medications != null) {
              for (Map<String, Object> medication : medications) {
                if (body.orderId().equals(medication.get("id"))) {
                  medication.put("discontinuedDate", body.discontinuedDate());
                  if (body.discontinuedReason() != null) {
                    medication.put("discontinuedReason", body.discontinuedReason());
                  }
                  orderFound = true;
                  break;
                }
              }
            }
            if (orderFound)
              break;
          }
        }
      }

      if (!orderFound) {
        return new EncryptedResponse(
            Map.of("success", false, "message", "Order not found"));
      }

      note.setNoteContent(noteContent);
      note.setUpdatedAt(LocalDateTime.now());
      consultationNoteRepository.save(note);

      return new EncryptedResponse(
          Map.of("success", true, "message", "Order discontinued successfully"));

    } catch (Exception e) {
      return new EncryptedResponse(
          Map.of("success", false, "message", "Failed to discontinue order: " + e.getMessage()));
    }
  }

  public record StopOrderRequest(
      String orderId,
      String orderType,
      String stoppedDate,
      Integer stoppedDays,
      Long patientId,
      Long admissionId) {
  }

  public record DiscontinueOrderRequest(
      String orderId,
      String orderType,
      String discontinuedDate,
      String discontinuedReason,
      Long patientId,
      Long admissionId) {
  }

  public record AddIpdConsultationRequest(
      Long patientId,
      Long admissionId,
      String consultationType,
      String reason,
      String urgency,
      String consultingProvider,
      Long consultingProviderId,
      String notes,
      String startDate) {
  }

  @PostMapping("/add-ipd-consultation")
  public EncryptedResponse addIpdConsultation(
      @Valid @RequestBody EncryptedRequest req, HttpServletRequest request)
      throws Exception {
    try {
      var body = Json.deserialize(AddIpdConsultationRequest.class, req.data());
      User user = (User) request.getAttribute("user");

      ConsultationNote note = consultationNoteRepository.findByAdmissionId(body.admissionId())
          .stream()
          .findFirst()
          .orElse(new ConsultationNote());

      note.setPatientId(body.patientId());
      note.setAdmissionId(body.admissionId());
      note.setDoctorId(user.getId());
      note.setConsultationType("ipd");

      Map<String, Object> noteContent = note.getNoteContent() != null
          ? new java.util.HashMap<>(note.getNoteContent())
          : new java.util.HashMap<>();

      String timestamp = new java.text.SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'")
          .format(new java.util.Date());
      String createdBy = String.valueOf(user.getId());
      String userRole = user.getRoles().stream()
          .map(role -> role.getRole())
          .findFirst()
          .orElse("UNKNOWN");
      String createdByName = ((user.getFirstName() != null ? user.getFirstName() : "") +
          " " + (user.getLastName() != null ? user.getLastName() : "")).trim();

      @SuppressWarnings("unchecked")
      List<Map<String, Object>> consultationHistory = (List<Map<String, Object>>) noteContent
          .computeIfAbsent("consultationHistory", k -> new java.util.ArrayList<>());

      Map<String, Object> historyEntry = new java.util.HashMap<>();
      historyEntry.put("timestamp", timestamp);
      historyEntry.put("createdBy", createdBy);
      historyEntry.put("createdByName", createdByName);
      historyEntry.put("role", userRole);
      historyEntry.put("id", java.util.UUID.randomUUID().toString());

      Map<String, Object> consultationData = new java.util.HashMap<>();
      consultationData.put("consultationType", body.consultationType());
      consultationData.put("reason", body.reason());
      consultationData.put("urgency", body.urgency());
      consultationData.put("consultingProvider", body.consultingProvider());
      consultationData.put("consultingProviderId", body.consultingProviderId());
      consultationData.put("notes", body.notes());
      consultationData.put("startDate", body.startDate());
      consultationData.put("id", java.util.UUID.randomUUID().toString());

      historyEntry.put("consultation", consultationData);
      consultationHistory.add(historyEntry);
      noteContent.put("consultationHistory", consultationHistory);

      note.setNoteContent(noteContent);
      note.setUpdatedAt(LocalDateTime.now());

      if (note.getCreatedAt() == null) {
        note.setCreatedAt(LocalDateTime.now());
      }

      note = consultationNoteRepository.save(note);

      return new EncryptedResponse(Map.of(
          "success", true,
          "message", "Consultation order added successfully",
          "data", historyEntry));
    } catch (Exception e) {
      e.printStackTrace();
      return new EncryptedResponse(Map.of(
          "success", false,
          "message", "Failed to add consultation: " + e.getMessage()));
    }
  }

  public record AddIpdCarePlanRequest(
      Long patientId,
      Long admissionId,
      String orderType,
      Map<String, Object> orderData) {
  }

  @PostMapping("/add-ipd-care-plan")
  public EncryptedResponse addIpdCarePlan(
      @Valid @RequestBody EncryptedRequest req, HttpServletRequest request)
      throws Exception {
    try {
      var body = Json.deserialize(AddIpdCarePlanRequest.class, req.data());
      User user = (User) request.getAttribute("user");

      ConsultationNote note = consultationNoteRepository.findByAdmissionId(body.admissionId())
          .stream()
          .findFirst()
          .orElse(new ConsultationNote());

      note.setPatientId(body.patientId());
      note.setAdmissionId(body.admissionId());
      note.setDoctorId(user.getId());
      note.setConsultationType("ipd");

      Map<String, Object> noteContent = note.getNoteContent() != null
          ? new java.util.HashMap<>(note.getNoteContent())
          : new java.util.HashMap<>();

      String timestamp = new java.text.SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'")
          .format(new java.util.Date());
      String createdBy = String.valueOf(user.getId());
      String userRole = user.getRoles().stream()
          .map(role -> role.getRole())
          .findFirst()
          .orElse("UNKNOWN");
      String createdByName = ((user.getFirstName() != null ? user.getFirstName() : "") +
          " " + (user.getLastName() != null ? user.getLastName() : "")).trim();

      String historyKey = body.orderType() + "History";
      @SuppressWarnings("unchecked")
      List<Map<String, Object>> careHistory = (List<Map<String, Object>>) noteContent
          .computeIfAbsent(historyKey, k -> new java.util.ArrayList<>());

      Map<String, Object> historyEntry = new java.util.HashMap<>();
      historyEntry.put("timestamp", timestamp);
      historyEntry.put("createdBy", createdBy);
      historyEntry.put("createdByName", createdByName);
      historyEntry.put("role", userRole);
      historyEntry.put("id", java.util.UUID.randomUUID().toString());

      Map<String, Object> carePlanData = new java.util.HashMap<>(body.orderData());
      carePlanData.put("id", java.util.UUID.randomUUID().toString());
      carePlanData.put("type", body.orderType());

      historyEntry.put("carePlan", carePlanData);
      careHistory.add(historyEntry);
      noteContent.put(historyKey, careHistory);

      note.setNoteContent(noteContent);
      note.setUpdatedAt(LocalDateTime.now());

      if (note.getCreatedAt() == null) {
        note.setCreatedAt(LocalDateTime.now());
      }

      note = consultationNoteRepository.save(note);

      return new EncryptedResponse(Map.of(
          "success", true,
          "message", "Care plan order added successfully",
          "data", historyEntry));
    } catch (Exception e) {
      e.printStackTrace();
      return new EncryptedResponse(Map.of(
          "success", false,
          "message", "Failed to add care plan order: " + e.getMessage()));
    }
  }

  public record SaveHistoryAndPhysicalRequest(
      Long patientId,
      Long appointmentId,
      Long admissionId,
      Map<String, Object> handp) {
  }

  @PostMapping("/save-history-physical")
  public EncryptedResponse saveHistoryAndPhysical(
      @Valid @RequestBody EncryptedRequest req, HttpServletRequest request)
      throws Exception {
    try {
      User user = (User) request.getAttribute("user");
      var body = Json.deserialize(SaveHistoryAndPhysicalRequest.class, req.data());

      // Validate required fields
      if (body.patientId() == null) {
        return new EncryptedResponse(Map.of(
            "success", false,
            "message", "Patient ID is required"));
      }

      if (body.handp() == null || body.handp().isEmpty()) {
        return new EncryptedResponse(Map.of(
            "success", false,
            "message", "History and Physical data is required"));
      }

      // Check if patient exists
      User patient = userRepo.findById(body.patientId())
          .orElseThrow(() -> new RuntimeException("Patient not found"));

      // Check if appointment exists (if provided)
      Appointment appointment = null;
      if (body.appointmentId() != null) {
        appointment = appointmentRepository.findById(body.appointmentId())
            .orElseThrow(() -> new RuntimeException("Appointment not found"));
      }

      // Check if admission exists (if provided)
      Admission admission = null;
      if (body.admissionId() != null) {
        admission = admissionRepository.findById(body.admissionId())
            .orElseThrow(() -> new RuntimeException("Admission not found"));
      }

      // Create or update consultation note
      ConsultationNote note = null;

      // Try to find existing H&P note for this patient/appointment/admission
      if (body.appointmentId() != null) {
        var existingNotes = consultationNoteRepository.findByAppointmentId(body.appointmentId());
        note = existingNotes.stream()
            .filter(n -> n.getNoteContent() != null && n.getNoteContent().containsKey("handp"))
            .findFirst()
            .orElse(null);
      } else if (body.admissionId() != null) {
        var existingNotes = consultationNoteRepository.findByPatientIdOrderByUpdatedAtDesc(body.patientId());
        note = existingNotes.stream()
            .filter(n -> n.getAdmissionId() != null &&
                n.getAdmissionId().equals(body.admissionId()) &&
                n.getNoteContent() != null &&
                n.getNoteContent().containsKey("handp"))
            .findFirst()
            .orElse(null);
      }

      // Create new note if not found
      if (note == null) {
        note = new ConsultationNote();
        note.setPatientId(body.patientId());
        note.setAppointmentId(body.appointmentId());
        note.setAdmissionId(body.admissionId());
        note.setDoctorId(user.getId());
        note.setConsultationType(body.admissionId() != null ? "ipd" : "opd");
        note.setCreatedAt(LocalDateTime.now());

        // Initialize note content
        Map<String, Object> noteContent = new HashMap<>();
        noteContent.put("handp", body.handp());
        note.setNoteContent(noteContent);
      } else {
        // Update existing note
        Map<String, Object> noteContent = note.getNoteContent();
        if (noteContent == null) {
          noteContent = new HashMap<>();
        }
        noteContent.put("handp", body.handp());
        note.setNoteContent(noteContent);
      }

      note.setUpdatedAt(LocalDateTime.now());

      // Save the note
      note = consultationNoteRepository.save(note);

      Map<String, Object> responseData = new HashMap<>();
      responseData.put("noteId", note.getId());
      responseData.put("patientId", note.getPatientId());
      responseData.put("appointmentId", note.getAppointmentId());
      responseData.put("admissionId", note.getAdmissionId());
      responseData.put("handp", body.handp());

      return new EncryptedResponse(Map.of(
          "success", true,
          "message", "History and Physical saved successfully",
          "data", responseData));

    } catch (Exception e) {
      e.printStackTrace();
      return new EncryptedResponse(Map.of(
          "success", false,
          "message", "Failed to save History and Physical: " + e.getMessage()));
    }
  }

  public record GetHistoryAndPhysicalRequest(
      Long patientId,
      Long appointmentId,
      Long admissionId) {
  }

  @PostMapping("/get-history-physical")
  public EncryptedResponse getHistoryAndPhysical(
      @Valid @RequestBody EncryptedRequest req)
      throws Exception {
    try {
      var body = Json.deserialize(GetHistoryAndPhysicalRequest.class, req.data());

      if (body.patientId() == null) {
        return new EncryptedResponse(Map.of(
            "success", false,
            "message", "Patient ID is required"));
      }

      ConsultationNote note = null;

      // Search by appointment ID first
      if (body.appointmentId() != null) {
        var notes = consultationNoteRepository.findByAppointmentId(body.appointmentId());
        note = notes.stream()
            .filter(n -> n.getNoteContent() != null && n.getNoteContent().containsKey("handp"))
            .findFirst()
            .orElse(null);
      }

      // If not found and admission ID provided, search by admission
      if (note == null && body.admissionId() != null) {
        var notes = consultationNoteRepository.findByPatientIdOrderByUpdatedAtDesc(body.patientId());
        note = notes.stream()
            .filter(n -> n.getAdmissionId() != null &&
                n.getAdmissionId().equals(body.admissionId()) &&
                n.getNoteContent() != null &&
                n.getNoteContent().containsKey("handp"))
            .findFirst()
            .orElse(null);
      }

      // If still not found, get the latest H&P for the patient
      if (note == null) {
        var notes = consultationNoteRepository.findByPatientIdOrderByUpdatedAtDesc(body.patientId());
        note = notes.stream()
            .filter(n -> n.getNoteContent() != null && n.getNoteContent().containsKey("handp"))
            .findFirst()
            .orElse(null);
      }

      if (note == null) {
        return new EncryptedResponse(Map.of(
            "success", true,
            "message", "No History and Physical found",
            "data", null));
      }

      Map<String, Object> handpData = (Map<String, Object>) note.getNoteContent().get("handp");

      Map<String, Object> responseData = new HashMap<>();
      responseData.put("noteId", note.getId());
      responseData.put("patientId", note.getPatientId());
      responseData.put("appointmentId", note.getAppointmentId());
      responseData.put("admissionId", note.getAdmissionId());
      responseData.put("handp", handpData);
      responseData.put("createdAt", note.getCreatedAt().toString());
      responseData.put("updatedAt", note.getUpdatedAt().toString());

      return new EncryptedResponse(Map.of(
          "success", true,
          "message", "History and Physical retrieved successfully",
          "data", responseData));

    } catch (Exception e) {
      e.printStackTrace();
      return new EncryptedResponse(Map.of(
          "success", false,
          "message", "Failed to retrieve History and Physical: " + e.getMessage()));
    }
  }

  public record GetAllHistoryAndPhysicalRequest(Long patientId) {
  }

  @PostMapping("/get-all-history-physical")
  public EncryptedResponse getAllHistoryAndPhysical(
      @Valid @RequestBody EncryptedRequest req)
      throws Exception {
    try {
      var body = Json.deserialize(GetAllHistoryAndPhysicalRequest.class, req.data());

      if (body.patientId() == null) {
        return new EncryptedResponse(Map.of(
            "success", false,
            "message", "Patient ID is required"));
      }

      // Get all notes for the patient that contain H&P data
      var allNotes = consultationNoteRepository.findByPatientIdOrderByUpdatedAtDesc(body.patientId());

      List<Map<String, Object>> handpRecords = allNotes.stream()
          .filter(n -> n.getNoteContent() != null && n.getNoteContent().containsKey("handp"))
          .map(note -> {
            Map<String, Object> handpData = (Map<String, Object>) note.getNoteContent().get("handp");
            Map<String, Object> record = new HashMap<>();
            record.put("noteId", note.getId());
            record.put("patientId", note.getPatientId());
            record.put("appointmentId", note.getAppointmentId());
            record.put("admissionId", note.getAdmissionId());
            record.put("handp", handpData);
            record.put("createdAt", note.getCreatedAt().toString());
            record.put("updatedAt", note.getUpdatedAt().toString());
            return record;
          })
          .collect(Collectors.toList());

      return new EncryptedResponse(Map.of(
          "success", true,
          "message", "History and Physical records retrieved successfully",
          "count", handpRecords.size(),
          "data", handpRecords));

    } catch (Exception e) {
      e.printStackTrace();
      return new EncryptedResponse(Map.of(
          "success", false,
          "message", "Failed to retrieve History and Physical records: " + e.getMessage()));
    }
  }

  public record DeleteHistoryAndPhysicalRequest(Long noteId) {
  }

  @PostMapping("/delete-history-physical")
  public EncryptedResponse deleteHistoryAndPhysical(
      @Valid @RequestBody EncryptedRequest req, HttpServletRequest request)
      throws Exception {
    try {
      User user = (User) request.getAttribute("user");
      var body = Json.deserialize(DeleteHistoryAndPhysicalRequest.class, req.data());

      if (body.noteId() == null) {
        return new EncryptedResponse(Map.of(
            "success", false,
            "message", "Note ID is required"));
      }

      ConsultationNote note = consultationNoteRepository.findById(body.noteId())
          .orElseThrow(() -> new RuntimeException("Note not found"));

      // Check if note contains H&P data
      if (note.getNoteContent() == null || !note.getNoteContent().containsKey("handp")) {
        return new EncryptedResponse(Map.of(
            "success", false,
            "message", "This note does not contain History and Physical data"));
      }

      // If note only contains H&P, delete the entire note
      if (note.getNoteContent().size() == 1) {
        consultationNoteRepository.delete(note);
        return new EncryptedResponse(Map.of(
            "success", true,
            "message", "History and Physical deleted successfully"));
      }

      // If note contains other data, just remove the H&P section
      Map<String, Object> noteContent = note.getNoteContent();
      noteContent.remove("handp");
      note.setNoteContent(noteContent);
      note.setUpdatedAt(LocalDateTime.now());
      consultationNoteRepository.save(note);

      return new EncryptedResponse(Map.of(
          "success", true,
          "message", "History and Physical removed successfully"));

    } catch (Exception e) {
      e.printStackTrace();
      return new EncryptedResponse(Map.of(
          "success", false,
          "message", "Failed to delete History and Physical: " + e.getMessage()));
    }
  }

  @Transactional
  @PostMapping("/save-milestone-history")
  public EncryptedResponse saveMilestoneHistory(
      @Valid @RequestBody EncryptedRequest req,
      HttpServletRequest request) throws Exception {

    User user = (User) request.getAttribute("user");
    var body = Json.deserialize(MilestoneHistoryRequest.class, req.data());

    if (body.patientId() == null || body.milestoneHistory() == null) {
      return new EncryptedResponse(Map.of(
          "success", 0,
          "message", "Patient ID and milestone history are required"));
    }

    List<String> expectedFields = Arrays.asList(
        "socialSmile",
        "recognizingMother",
        "headHolding",
        "satUpWithoutHelp",
        "spokeFirstWord",
        "walkWithoutHelp",
        "spokeSentences",
        "stayedDryAllNight");

    // Prepare milestones data
    Map<String, Object> milestonesData = new HashMap<>();
    for (String field : expectedFields) {
      milestonesData.put(field, body.milestoneHistory().getOrDefault(field, ""));
    }

    // Find existing consultation note for this patient
    List<ConsultationNote> consultationNotes = consultationNoteRepository
        .findByPatientId(body.patientId());

    ConsultationNote consultationNote = consultationNotes.isEmpty() ? null : consultationNotes.get(0);

    Map<String, Object> milestoneHistoryContent = new HashMap<>();
    List<Map<String, Object>> updateDateHistory = new ArrayList<>();

    if (consultationNote != null) {
      // Get existing data
      Map<String, Object> existingContent = consultationNote.getMilestoneHistoryContent();

      if (existingContent != null && existingContent.containsKey("update_date_history")) {
        Object historyObj = existingContent.get("update_date_history");
        if (historyObj instanceof List) {
          updateDateHistory = (List<Map<String, Object>>) historyObj;
        }
      }

      // Add new update date at the beginning
      Map<String, Object> newUpdate = new HashMap<>();
      newUpdate.put("updated_at", LocalDateTime.now().toString());
      updateDateHistory.add(0, newUpdate);

      // Update milestone data
      milestoneHistoryContent.put("milestones", milestonesData);
      milestoneHistoryContent.put("update_date_history", updateDateHistory);

      consultationNote.setMilestoneHistoryContent(milestoneHistoryContent);
      consultationNote.setUpdatedAt(LocalDateTime.now());
    } else {
      // Create new consultation note
      Map<String, Object> newUpdate = new HashMap<>();
      newUpdate.put("updated_at", LocalDateTime.now().toString());
      updateDateHistory.add(newUpdate);

      milestoneHistoryContent.put("milestones", milestonesData);
      milestoneHistoryContent.put("update_date_history", updateDateHistory);

      consultationNote = new ConsultationNote();
      consultationNote.setPatientId(body.patientId());
      consultationNote.setAppointmentId(body.appointmentId());
      consultationNote.setDoctorId(user.getId());
      consultationNote.setConsultationType(body.consultationType() != null ? body.consultationType() : "opd");
      consultationNote.setAdmissionId(body.admissionId());
      consultationNote.setMilestoneHistoryContent(milestoneHistoryContent);
      consultationNote.setCreatedAt(LocalDateTime.now());
      consultationNote.setUpdatedAt(LocalDateTime.now());
    }

    consultationNoteRepository.save(consultationNote);

    return new EncryptedResponse(Map.of(
        "success", 1,
        "message", "Milestone history saved successfully",
        "consultationNoteId", consultationNote.getId()));
  }

  // GET Milestone History API - POST method
  @PostMapping("/get-milestone-history")
  public EncryptedResponse getMilestoneHistory(
      @Valid @RequestBody EncryptedRequest req,
      HttpServletRequest request) throws Exception {

    User user = (User) request.getAttribute("user");
    var body = Json.deserialize(GetMilestoneHistoryRequest.class, req.data());

    if (body.patientId() == null) {
      return new EncryptedResponse(Map.of(
          "success", 0,
          "message", "Patient ID is required"));
    }

    List<ConsultationNote> consultationNotes = consultationNoteRepository
        .findByPatientId(body.patientId());

    ConsultationNote consultationNote = consultationNotes.isEmpty() ? null : consultationNotes.get(0);

    if (consultationNote == null || consultationNote.getMilestoneHistoryContent() == null) {
      // Return empty structure
      Map<String, Object> emptyMilestones = new HashMap<>();
      emptyMilestones.put("socialSmile", "");
      emptyMilestones.put("recognizingMother", "");
      emptyMilestones.put("headHolding", "");
      emptyMilestones.put("satUpWithoutHelp", "");
      emptyMilestones.put("spokeFirstWord", "");
      emptyMilestones.put("walkWithoutHelp", "");
      emptyMilestones.put("spokeSentences", "");
      emptyMilestones.put("stayedDryAllNight", "");

      Map<String, Object> responseData = new HashMap<>();
      responseData.put("milestones", emptyMilestones);
      responseData.put("update_date_history", new ArrayList<>());

      return new EncryptedResponse(Map.of(
          "success", 1,
          "data", responseData,
          "filledCount", 0,
          "totalCount", 8));
    }

    Map<String, Object> milestoneHistoryContent = consultationNote.getMilestoneHistoryContent();

    Map<String, Object> milestonesData = (Map<String, Object>) milestoneHistoryContent.getOrDefault("milestones",
        new HashMap<>());
    List<Map<String, Object>> updateDateHistory = (List<Map<String, Object>>) milestoneHistoryContent
        .getOrDefault("update_date_history", new ArrayList<>());

    // Count filled fields
    long filledCount = milestonesData.values().stream()
        .filter(value -> value != null && !value.toString().trim().isEmpty())
        .count();

    Map<String, Object> responseData = new HashMap<>();
    responseData.put("milestones", milestonesData);
    responseData.put("update_date_history", updateDateHistory);

    return new EncryptedResponse(Map.of(
        "success", 1,
        "data", responseData,
        "filledCount", filledCount,
        "totalCount", milestonesData.size()));
  }

  public record MilestoneHistoryRequest(
      Long patientId,
      Long appointmentId,
      Map<String, String> milestoneHistory,
      String consultationType,
      Long admissionId) {
  }

  public record GetMilestoneHistoryRequest(
      Long patientId) {
  }

  @PostMapping("/get-patient-growth-chart")
  public EncryptedResponse getPatientGrowthChart(
      @Valid @RequestBody EncryptedRequest req,
      HttpServletRequest request) throws Exception {

    User loggedInUser = (User) request.getAttribute("user");
    var body = Json.deserialize(GetPatientGrowthChartRequest.class, req.data());

    if (body.patientId() == null) {
      return new EncryptedResponse(Map.of(
          "success", 0,
          "message", "Patient ID is required"));
    }

    // ✅ DOB must come from PATIENT's User record (NOT logged-in doctor)
    User patientUser = userRepo.findById(body.patientId()).orElse(null);
    if (patientUser == null) {
      return new EncryptedResponse(Map.of(
          "success", 1,
          "data", Map.of("heightData", new ArrayList<>(), "weightData", new ArrayList<>()),
          "message", "Patient user not found"));
    }

    LocalDate dob = patientUser.getDateOfBirth(); // ✅ LocalDate in your entity
    if (dob == null) {
      return new EncryptedResponse(Map.of(
          "success", 1,
          "data", Map.of("heightData", new ArrayList<>(), "weightData", new ArrayList<>()),
          "message", "Patient date of birth not found"));
    }

    // Notes for that patient
    List<ConsultationNote> notes = consultationNoteRepository.findByPatientId(body.patientId());
    if (notes == null || notes.isEmpty()) {
      return new EncryptedResponse(Map.of(
          "success", 1,
          "data", Map.of("heightData", new ArrayList<>(), "weightData", new ArrayList<>()),
          "message", "No consultation note found"));
    }

    // -------- helpers --------
    java.util.function.Function<Object, LocalDate> toLocalDate = (tsObj) -> {
      if (tsObj == null)
        return null;
      String ts = String.valueOf(tsObj).trim();
      if (ts.isEmpty())
        return null;

      try {
        // "2026-01-10T20:57:26.360Z"
        return java.time.OffsetDateTime.parse(ts).toLocalDate();
      } catch (Exception ignored) {
      }

      try {
        if (ts.length() >= 10)
          return LocalDate.parse(ts.substring(0, 10));
      } catch (Exception ignored) {
      }

      return null;
    };

    java.util.function.Function<Object, Double> parseDouble = (obj) -> {
      if (obj == null)
        return null;
      if (obj instanceof Number n)
        return n.doubleValue();

      String s = String.valueOf(obj).trim();
      if (s.isEmpty())
        return null;

      s = s.replaceAll("[^0-9.\\-]", "");
      if (s.isEmpty())
        return null;

      try {
        double v = Double.parseDouble(s);
        return v == 0 ? null : v;
      } catch (Exception e) {
        return null;
      }
    };

    // 1 point per "appointment"/note: latest vitals entry inside each note's
    // vitalsHistory
    List<Map<String, Object>> latestVitalsPerAppointment = new ArrayList<>();

    for (ConsultationNote note : notes) {
      if (note == null || note.getNoteContent() == null)
        continue;

      Object vhObj = note.getNoteContent().get("vitalsHistory");
      if (!(vhObj instanceof List<?> vhList) || vhList.isEmpty())
        continue;

      Map<String, Object> best = null;
      LocalDate bestDate = null;
      String bestTs = null;

      for (Object item : vhList) {
        if (!(item instanceof Map<?, ?> raw))
          continue;

        Map<String, Object> v = new HashMap<>();
        for (var e : raw.entrySet()) {
          if (e.getKey() != null)
            v.put(String.valueOf(e.getKey()), e.getValue());
        }

        Object tsObj = v.get("timestamp");
        LocalDate d = toLocalDate.apply(tsObj);
        if (d == null)
          continue;

        String ts = tsObj == null ? "" : String.valueOf(tsObj);

        if (best == null) {
          best = v;
          bestDate = d;
          bestTs = ts;
        } else {
          boolean newerDate = d.isAfter(bestDate);
          boolean sameDateNewerTime = d.isEqual(bestDate) && ts.compareTo(bestTs) > 0;
          if (newerDate || sameDateNewerTime) {
            best = v;
            bestDate = d;
            bestTs = ts;
          }
        }
      }

      if (best != null)
        latestVitalsPerAppointment.add(best);
    }

    if (latestVitalsPerAppointment.isEmpty()) {
      return new EncryptedResponse(Map.of(
          "success", 1,
          "data", Map.of("heightData", new ArrayList<>(), "weightData", new ArrayList<>()),
          "message", "No vitals history found"));
    }

    // Sort points by visit date
    latestVitalsPerAppointment.sort((a, b) -> {
      LocalDate d1 = toLocalDate.apply(a.get("timestamp"));
      LocalDate d2 = toLocalDate.apply(b.get("timestamp"));
      if (d1 == null && d2 == null)
        return 0;
      if (d1 == null)
        return 1;
      if (d2 == null)
        return -1;
      return d1.compareTo(d2);
    });

    List<Map<String, Object>> heightData = new ArrayList<>();
    List<Map<String, Object>> weightData = new ArrayList<>();

    // DOB-based age (completed years)
    for (Map<String, Object> vital : latestVitalsPerAppointment) {
      LocalDate visitDate = toLocalDate.apply(vital.get("timestamp"));
      if (visitDate == null)
        continue;

      int ageYears = java.time.Period.between(dob, visitDate).getYears();
      if (ageYears < 0)
        continue;

      Double height = parseDouble.apply(vital.get("height"));
      if (height != null) {
        heightData.add(Map.of("age", ageYears, "value", height));
      }

      Double weight = parseDouble.apply(vital.get("weight"));
      if (weight != null) {
        weightData.add(Map.of("age", ageYears, "value", weight));
      }
    }

    Map<String, Object> responseData = new HashMap<>();
    responseData.put("heightData", heightData);
    responseData.put("weightData", weightData);

    return new EncryptedResponse(Map.of(
        "success", 1,
        "data", responseData,
        "dataPointsCount", heightData.size()));
  }

  public record GetPatientGrowthChartRequest(
      Long patientId) { // Changed from String to Long
  }

  @PostMapping("/appointment-details")
  public EncryptedResponse getAppointmentDetailsEndpoint(
      @Valid @RequestBody EncryptedRequest req,
      HttpServletRequest request) throws Exception {

    var body = Json.deserialize(AppointmentDetailsWithPdfRequest.class, req.data());
    return getAppointmentDetails(body.appointmentId(), request, "view");
  }

  public EncryptedResponse getAppointmentDetails(
      Long appointmentId,
      HttpServletRequest request,
      String action) throws Exception {

    try {
      if (appointmentId == null) {
        return new EncryptedResponse(Map.of(
            "success", false,
            "message", "Appointment ID is required"));
      }

      // ── Fetch all required data from database ──
      Appointment appointment = appointmentRepository.findById(appointmentId)
          .orElseThrow(() -> new RuntimeException("Appointment not found"));

      User patient = userRepo.findById(appointment.getPatientId())
          .orElseThrow(() -> new RuntimeException("Patient not found"));

      User doctor = userRepo.findById(appointment.getDoctorId())
          .orElseThrow(() -> new RuntimeException("Doctor not found"));

      // Get the latest consultation note for this appointment
      ConsultationNote note = consultationNoteRepository
          .findByPatientIdAndAppointmentId(appointment.getPatientId(), appointmentId)
          .orElseThrow(() -> new RuntimeException("Consultation note not found for this appointment"));

      // Fetch vaccination data
      List<PatientVaccination> vaccinationList = patientVaccinationRepository
          .findByPatientId(appointment.getPatientId());
      PatientVaccinationSummary vaccinationSummary = patientVaccinationSummaryRepository
          .findByPatientId(appointment.getPatientId())
          .orElse(null);

      // Fetch all vaccines to map IDs to names
      List<VaccinationMaster> allVaccines = vaccinationMasterRepository.findAll();
      Map<Long, String> vaccineNameMap = allVaccines.stream()
          .collect(Collectors.toMap(VaccinationMaster::getId, VaccinationMaster::getVaccineName));

      // ── Build the SAME PdfGenerationRequest structure as in create-note ──
      PdfGenerationRequest pdfRequest = buildPdfRequest(note, doctor, null, appointment, vaccinationList,
          vaccinationSummary, vaccineNameMap);

      // ── Generate PDF using EXACT same service call as create-note ──
      User loggedInUser = (User) request.getAttribute("user");
      if (loggedInUser == null) {
        throw new IllegalArgumentException("User not authenticated");
      }
      String base64Pdf = htmlTemplateService.generateConsultationNotePdfBase64(
          pdfRequest,
          loggedInUser.getIsLetterHead() != null && loggedInUser.getIsLetterHead(), // isLetterHeadAvailable - now
                                                                                    // dynamic
          loggedInUser.getLetterHeadTopMargin() != null ? loggedInUser.getLetterHeadTopMargin() : 20, // dynamic top
                                                                                                      // margin
          loggedInUser.getLetterHeadBottomMargin() != null ? loggedInUser.getLetterHeadBottomMargin() : 10, // dynamic
                                                                                                            // bottom
                                                                                                            // margin
          null, // logo (not yet implemented in this version)
          null // customDesignPreference (show all sections)
      );

      // Clean base64 (safety against whitespace/newlines)
      String cleanBase64 = base64Pdf
          .replaceAll("\\s+", "")
          .replaceAll("[^A-Za-z0-9+/=]", "");

      // Generate filename (same style as create-note)
      String fileName;
      if ("create".equalsIgnoreCase(action)) {
        fileName = "consultation_note_" + pdfRequest.getMrn() + ".pdf";
      } else {
        fileName = "visit_" + appointment.getId() + "_" + pdfRequest.getMrn() + ".pdf";
      }

      // Generate encrypted link for public PDF view
      String branchId = patient.getTenant() != null
          ? String.valueOf(patient.getTenant().getId())
          : "";
      String encryptedData = EncryptionUtil.encrypt(
          branchId + "|" + patient.getId() + "|" + appointmentId);
      String publicViewLink = "public-pdf?data=" + encryptedData;

      if ("create".equalsIgnoreCase(action) && !"staging".equalsIgnoreCase(this.environment)) {
        try {
          if (patient != null && patient.getMobile() != null) {
            String patientName = (patient.getFirstName() != null ? patient.getFirstName() : "") + " " +
                (patient.getLastName() != null ? patient.getLastName() : "");

            // Use doctor from appointment, which is 'doctor' variable here
            String rawName = (doctor.getFirstName() != null ? doctor.getFirstName().trim() : "") + " " +
                (doctor.getLastName() != null ? doctor.getLastName().trim() : "");

            rawName = rawName.trim();

            String doctorName;
            if (rawName.matches("(?i)^dr\\.?\\s+.*")) {
              // Already starts with Dr or Dr.
              doctorName = rawName;
            } else {
              doctorName = "Dr. " + rawName;
            }
            String tenantName = patient.getTenant() != null && patient.getTenant().getName() != null
                ? patient.getTenant().getName()
                : "Our Clinic";

            System.out.println("publicViewLink" + publicViewLink);
            twilioService.sendConsultationCompleteNotification(
                patient.getMobile(),
                patientName.trim(),
                doctorName.trim(),
                pdfRequest.getMrn(),
                appointment.getAppointmentDate(),
                tenantName,
                publicViewLink);
          }
        } catch (Exception e) {
          System.err.println("WhatsApp notification failed: " + e.getMessage());
        }
      }

      // ── Return EXACT same structure as create-note ──
      CreateNotePdfResponse payload = new CreateNotePdfResponse(cleanBase64, fileName, publicViewLink);

      return new EncryptedResponse(payload);

    } catch (Exception e) {
      e.printStackTrace();
      return new EncryptedResponse(Map.of(
          "success", false,
          "message", "Failed to fetch appointment details: " + e.getMessage()));
    }
  }

  @PostMapping("/update-patient")
  @Transactional
  public EncryptedResponse updatePatient(
      @Valid @RequestBody EncryptedRequest req,
      HttpServletRequest request) throws Exception {

    try {
      User loggedInUser = (User) request.getAttribute("user");
      if (loggedInUser == null) {
        throw new IllegalArgumentException("User not authenticated");
      }
      UpdatePatientRequest body = Json.deserialize(UpdatePatientRequest.class, req.data());
      LocalDate dob = LocalDate.parse(body.dateOfBirth()); // ISO format yyyy-MM-dd

      // Required: patientId (this is userId of patient)
      if (body.patientId() == null) {
        throw new IllegalArgumentException("patientId is required");
      }

      User patient = userRepo.findById(body.patientId())
          .orElseThrow(() -> new IllegalArgumentException("Patient not found"));

      Tenant tenant = loggedInUser.getTenant();
      if (tenant == null || !tenantPatientRepository.existsByTenantIdAndUserId(tenant.getId(), patient.getId())) {
        throw new IllegalArgumentException("Patient does not belong to your tenant");
      }

      // Conflict check - email & mobile (skip if same as current)
      if (body.email() != null && !body.email().isEmpty() &&
          !body.email().equals(patient.getEmail())) {
        if (userRepo.existsByEmailAndIdNot(body.email(), patient.getId())) {
          Map<String, Object> error = new HashMap<>();
          error.put("success", false);
          error.put("message", "Email is already in use by another user");
          error.put("field", "email");
          error.put("code", "EMAIL_ALREADY_EXISTS");
          return new EncryptedResponse(error);
        }
      }

      if (body.phone() != null && !body.phone().isEmpty() &&
          !body.phone().equals(patient.getMobile())) {
        if (userRepo.existsByMobileAndIdNot(body.phone(), patient.getId())) {
          Map<String, Object> error = new HashMap<>();
          error.put("success", false);
          error.put("message", "Mobile number is already in use by another user");
          error.put("field", "mobile");
          error.put("code", "MOBILE_ALREADY_EXISTS");
          return new EncryptedResponse(error);
        }
      }

      // Update basic user fields (only if provided)
      if (body.firstName() != null)
        patient.setFirstName(body.firstName());
      if (body.lastName() != null)
        patient.setLastName(body.lastName());
      if (body.email() != null)
        patient.setEmail(body.email());
      if (body.phone() != null)
        patient.setMobile(body.phone());
      if (body.gender() != null)
        patient.setGender(body.gender());
      if (body.dateOfBirth() != null)
        patient.setDateOfBirth(dob);
      if (body.address() != null)
        patient.setAddress(body.address());

      // Optional: change branch
      if (body.branchId() != null) {
        Branch branch = branchRepository.findById(body.branchId())
            .orElseThrow(() -> new IllegalArgumentException("Branch not found"));
        patient.setBranch(branch);
      }

      userRepo.save(patient);

      // Update PatientProfile
      PatientProfile profile = patientProfileRepository.findByUserId(patient.getId())
          .orElseThrow(() -> new RuntimeException("Patient profile not found"));

      if (body.bloodGroup() != null)
        profile.setBloodGroup(body.bloodGroup());
      if (body.emergencyContact() != null)
        profile.setEmergencyContactNumber(body.emergencyContact());
      if (body.emergencyContactName() != null)
        profile.setEmergencyContactName(body.emergencyContactName());
      if (body.abhaNumber() != null)
        profile.setAbhaNumber(body.abhaNumber());
      if (body.abhaAddress() != null)
        profile.setAbhaAddress(body.abhaAddress());
      if (body.abhaLinked() != null)
        profile.setAbhaLinked(body.abhaLinked());

      if (body.assignedDoctorId() != null) {
        User doctor = userRepo.findById(body.assignedDoctorId())
            .orElseThrow(() -> new IllegalArgumentException("Doctor not found"));
        profile.setPrimaryDoctor(doctor);
      }

      patientProfileRepository.save(profile);

      // Optional: update TenantPatient extra fields if your model has them
      TenantPatient tp = tenantPatientRepository.findByTenantIdAndUserId(tenant.getId(), patient.getId())
          .orElseThrow(() -> new RuntimeException("TenantPatient record not found"));

      // Example: if you have more fields like category, insurance etc.
      // tp.setSomeField(body.someField());

      tenantPatientRepository.save(tp);

      Map<String, Object> response = new HashMap<>();
      response.put("success", true);
      response.put("message", "Patient updated successfully");
      response.put("userId", patient.getId());
      response.put("patientNumber", tp.getPatientNumber());

      return new EncryptedResponse(response);

    } catch (IllegalArgumentException e) {
      Map<String, Object> error = new HashMap<>();
      error.put("success", false);
      error.put("message", e.getMessage());
      return new EncryptedResponse(error);
    } catch (Exception e) {
      e.printStackTrace();
      Map<String, Object> error = new HashMap<>();
      error.put("success", false);
      error.put("message", "Failed to update patient: " + e.getMessage());
      return new EncryptedResponse(error);
    }
  }

  @PostMapping("/get-patient-detail")
  public EncryptedResponse getPatientDetail(
      @RequestBody EncryptedRequest req,
      HttpServletRequest request) throws Exception {

    try {
      User loggedInUser = (User) request.getAttribute("user");
      if (loggedInUser == null) {
        throw new IllegalArgumentException("User not authenticated");
      }

      GetPatientDetailRequest body = Json.deserialize(GetPatientDetailRequest.class, req.data());

      if (body.patientId() == null) {
        throw new IllegalArgumentException("patientId is required");
      }

      User patient = userRepo.findById(body.patientId())
          .orElseThrow(() -> new IllegalArgumentException("Patient not found"));

      // Security: must belong to same tenant
      Tenant tenant = loggedInUser.getTenant();
      if (tenant == null || !tenantPatientRepository.existsByTenantIdAndUserId(tenant.getId(), patient.getId())) {
        throw new IllegalArgumentException("You don't have access to this patient");
      }

      PatientProfile profile = patientProfileRepository.findByUserId(patient.getId())
          .orElse(null);

      TenantPatient tp = tenantPatientRepository.findByTenantIdAndUserId(tenant.getId(), patient.getId())
          .orElse(null);

      Map<String, Object> data = new HashMap<>();
      data.put("userId", patient.getId());
      data.put("firstName", patient.getFirstName());
      data.put("lastName", patient.getLastName());
      data.put("email", patient.getEmail());
      data.put("mobile", patient.getMobile());
      data.put("gender", patient.getGender());
      data.put("dateOfBirth", patient.getDateOfBirth());
      data.put("address", patient.getAddress());
      data.put("patientNumber", tp != null ? tp.getPatientNumber() : null);
      data.put("tenantPatientId", tp != null ? tp.getId() : null);

      if (profile != null) {
        data.put("bloodGroup", profile.getBloodGroup());
        data.put("emergencyContact", profile.getEmergencyContactNumber());
        data.put("emergencyContactName", profile.getEmergencyContactName());
        data.put("abhaNumber", profile.getAbhaNumber());
        data.put("abhaAddress", profile.getAbhaAddress());
        data.put("abhaLinked", profile.getAbhaLinked());
        data.put("primaryDoctorId", profile.getPrimaryDoctor() != null ? profile.getPrimaryDoctor().getId() : null);
      }

      Map<String, Object> response = new HashMap<>();
      response.put("success", true);
      response.put("data", data);

      return new EncryptedResponse(response);

    } catch (IllegalArgumentException e) {
      Map<String, Object> error = new HashMap<>();
      error.put("success", false);
      error.put("message", e.getMessage());
      return new EncryptedResponse(error);
    } catch (Exception e) {
      Map<String, Object> error = new HashMap<>();
      error.put("success", false);
      error.put("message", "Failed to fetch patient details");
      return new EncryptedResponse(error);
    }
  }

  @PostMapping("/invetigation-create")
  public EncryptedResponse create(@RequestBody EncryptedRequest req, HttpServletRequest request)
      throws Exception {

    Map<String, Object> body = Json.deserialize(Map.class, req.data());
    String name = (String) body.get("name");

    // 1. Prevent duplicate data by checking name first
    Optional<Investigation> existing = investigationRepository.findByNameIgnoreCase(name);

    if (existing.isPresent()) {
      return new EncryptedResponse(Map.of(
          "success", true,
          "data", existing.get(),
          "message", "Investigation already exists"));
    }

    // 2. Create new if not found
    Investigation inv = new Investigation();
    inv.setName(name);
    inv.setIsActive(true);

    // JPA will automatically handle the ID generation
    investigationRepository.save(inv);

    return new EncryptedResponse(Map.of(
        "success", true,
        "message", "Investigation created successfully",
        "data", inv));
  }

  @PostMapping("/update-ipd-medication")
  public EncryptedResponse updateIpdMedication(
      @Valid @RequestBody EncryptedRequest req, HttpServletRequest request) throws Exception {

    var body = Json.deserialize(UpdateIpdMedicationRequest.class, req.data());
    User user = (User) request.getAttribute("user");

    // Find the note
    ConsultationNote note = consultationNoteRepository.findByAdmissionId(body.admissionId())
        .stream()
        .findFirst()
        .orElseThrow(() -> new RuntimeException("Consultation note not found"));

    @SuppressWarnings("unchecked")
    List<Map<String, Object>> medicationsHistory = (List<Map<String, Object>>) note.getNoteContent()
        .getOrDefault("medicationsHistory", new ArrayList<>());

    boolean updated = false;

    for (Map<String, Object> historyEntry : medicationsHistory) {
      @SuppressWarnings("unchecked")
      List<Map<String, Object>> medications = (List<Map<String, Object>>) historyEntry.get("medications");

      for (Map<String, Object> med : medications) {
        if (med.get("id").equals(body.medicationId())) {
          // Update fields
          med.putAll(body.medication()); // overwrite with new values
          med.put("updatedAt", LocalDateTime.now().toString());
          med.put("updatedBy", String.valueOf(user.getId()));
          updated = true;
          break;
        }
      }
      if (updated)
        break;
    }

    if (!updated) {
      return new EncryptedResponse(Map.of("success", false, "message", "Medication not found"));
    }

    note.setUpdatedAt(LocalDateTime.now());
    consultationNoteRepository.save(note);

    return new EncryptedResponse(Map.of(
        "success", true,
        "message", "Medication updated successfully"));
  }

  public record UpdatePatientRequest(
      Long patientId,
      String firstName,
      String lastName,
      String email,
      String phone,
      String gender,
      String dateOfBirth,
      String address,
      String bloodGroup,
      String emergencyContact,
      String emergencyContactName,
      String abhaNumber,
      String abhaAddress,
      Boolean abhaLinked,
      Long assignedDoctorId,
      Long branchId,
      String documentType,
      List<Map<String, String>> insuranceDetails // NEW FIELD
  ) {
  }

  public record GetPatientDetailRequest(Long patientId) {
  }

  public record UpdateIpdMedicationRequest(
      Long patientId,
      Long admissionId,
      String medicationId, // UUID string of the medication to update
      Map<String, Object> medication // new fields
  ) {
  }

  @PostMapping("/get-discharge-summary-data")
  public EncryptedResponse getDischargeSummaryData(
      @Valid @RequestBody EncryptedRequest req,
      HttpServletRequest request) throws Exception {

    var body = Json.deserialize(GetDischargeSummaryDataRequest.class, req.data());
    return getDischargeSummary(body.patientId(), body.admissionId(), request);
  }

  public EncryptedResponse getDischargeSummary(
      Long patientId,
      Long admissionId,
      HttpServletRequest request) throws Exception {

    try {
      if (patientId == null || admissionId == null) {
        return new EncryptedResponse(Map.of(
            "success", false,
            "message", "Patient ID and Admission ID are required"));
      }

      // ── Fetch all required data from database ──
      User patient = userRepo.findById(patientId)
          .orElseThrow(() -> new RuntimeException("Patient not found"));

      Admission admission = admissionRepository.findAdmissionById(admissionId);
      if (admission == null) {
        throw new RuntimeException("Admission not found");
      }

      User doctor = userRepo.findById(admission.getDoctorId())
          .orElseThrow(() -> new RuntimeException("Doctor not found"));

      ConsultationNote note = consultationNoteRepository.findByAdmissionId(admissionId)
          .stream()
          .findFirst()
          .orElse(null);

      // ── Build the DischargeSummaryRequest structure ──
      DischargeSummaryRequest dischargeSummaryRequest = buildDischargeSummaryRequest(
          note, patient, doctor, admission);

      User loggedInUser = (User) request.getAttribute("user");
      if (loggedInUser == null) {
        throw new IllegalArgumentException("User not authenticated");
      }
      String base64Pdf = htmlTemplateService.generateDischargeSummaryPdfBase64(dischargeSummaryRequest,
          loggedInUser.getIsLetterHead() != null && loggedInUser.getIsLetterHead(),
          loggedInUser.getLetterHeadTopMargin() != null ? loggedInUser.getLetterHeadTopMargin() : 20,
          loggedInUser.getLetterHeadBottomMargin() != null ? loggedInUser.getLetterHeadBottomMargin() : 10,
          null);

      // Clean base64
      String cleanBase64 = base64Pdf
          .replaceAll("\\s+", "")
          .replaceAll("[^A-Za-z0-9+/=]", "");

      // Generate filename
      String fileName = "discharge_summary_" + admission.getId() + "_" + patient.getId() + ".pdf";

      // Generate encrypted link for public PDF view
      String branchId = patient.getTenant() != null
          ? String.valueOf(patient.getTenant().getId())
          : "";
      String encryptedData = EncryptionUtil.encrypt(
          branchId + "|" + patient.getId() + "|" + admissionId);
      String publicViewLink = "public-discharge-pdf?data=" + encryptedData;

      // ── Return EXACT same structure as create-note ──
      CreateNotePdfResponse payload = new CreateNotePdfResponse(cleanBase64, fileName, publicViewLink);

      return new EncryptedResponse(payload);

    } catch (Exception e) {
      e.printStackTrace();
      return new EncryptedResponse(Map.of(
          "success", false,
          "message", "Failed to fetch discharge summary: " + e.getMessage()));
    }
  }

  private DischargeSummaryRequest buildDischargeSummaryRequest(
      ConsultationNote note,
      User patient,
      User doctor,
      Admission admission) {

    DischargeSummaryRequest req = new DischargeSummaryRequest();

    // Patient Name
    String firstName = patient.getFirstName() != null ? patient.getFirstName() : "";
    String lastName = patient.getLastName() != null ? patient.getLastName() : "";
    String fullName = (firstName + " " + lastName).trim();
    req.setPatientName(fullName.isEmpty() ? "Unknown Patient" : fullName);

    // Age calculation
    String age = "";
    LocalDate dob = patient.getDateOfBirth();
    if (dob != null) {
      Period period = Period.between(dob, LocalDate.now());
      if (period.getYears() > 0) {
        age = period.getYears() + " Y";
      } else if (period.getMonths() > 0) {
        age = period.getMonths() + " M";
      } else {
        age = period.getDays() + " D";
      }
    }
    req.setAge(age);

    req.setGender(patient.getGender() != null ? patient.getGender() : "");
    req.setMobile(patient.getMobile() != null ? patient.getMobile() : "");
    req.setMrn(patient.getId());

    // Admission details
    req.setAdmissionDate(admission.getAdmissionDate() != null
        ? admission.getAdmissionDate().format(DateTimeFormatter.ofPattern("dd-MM-yyyy"))
        : "");
    req.setAdmissionId(String.valueOf(admission.getId()));

    // Doctor info
    String rawName = (doctor.getFirstName() != null ? doctor.getFirstName().trim() : "") + " " +
        (doctor.getLastName() != null ? doctor.getLastName().trim() : "");
    rawName = rawName.trim();

    String doctorName;
    if (rawName.matches("(?i)^dr\\.?\\s+.*")) {
      doctorName = rawName;
    } else {
      doctorName = "Dr. " + rawName;
    }
    req.setDoctorName(doctorName.isEmpty() ? "Doctor" : doctorName);

    String registration = "";
    String specialty = "General Physician";

    try {
      DoctorProfile docProfile = doctor.getDoctorProfile();
      if (docProfile != null) {
        registration = docProfile.getLicenseNumber() != null ? docProfile.getLicenseNumber().trim() : "";
        specialty = docProfile.getSpecialization() != null && !docProfile.getSpecialization().isEmpty()
            ? docProfile.getSpecialization()
            : specialty;
      }
    } catch (Exception e) {
      System.err.println("Warning: Could not load DoctorProfile: " + e.getMessage());
    }

    req.setDoctorRegistration(registration);
    req.setDoctorSpecialty(specialty);
    req.setDoctorContact(doctor.getMobile() != null ? doctor.getMobile() : "");
    req.setDoctorEmail(doctor.getEmail() != null ? doctor.getEmail() : "");

    // Note content
    Map<String, Object> content = note != null && note.getNoteContent() != null
        ? note.getNoteContent()
        : new HashMap<>();

    // Extract discharge history
    @SuppressWarnings("unchecked")
    List<Map<String, Object>> dischargeHistory = (List<Map<String, Object>>) content.get("dischargeHistory");
    Map<String, Object> latestDischargeNote = null;
    if (dischargeHistory != null && !dischargeHistory.isEmpty()) {
      latestDischargeNote = dischargeHistory.get(dischargeHistory.size() - 1);
    }

    if (latestDischargeNote != null) {
      @SuppressWarnings("unchecked")
      Map<String, Object> dischargeNoteData = (Map<String, Object>) latestDischargeNote.get("dischargeNote");

      if (dischargeNoteData != null) {
        // Hospital Course
        @SuppressWarnings("unchecked")
        Map<String, Object> hospitalCourse = (Map<String, Object>) dischargeNoteData.get("hospitalCourse");
        if (hospitalCourse != null) {
          req.setPrimaryDiagnosis(getStringFromMap(hospitalCourse, "primaryDiagnosis"));
          req.setIndicationForAdmission(getStringFromMap(hospitalCourse, "indicationForAdmission"));
          req.setHospitalCourse(getStringFromMap(hospitalCourse, "hospitalCourse"));
          req.setTreatmentDuringAdmission(getStringFromMap(hospitalCourse, "treatmentDuringAdmission"));
          req.setDiagnosticStudies(getStringFromMap(hospitalCourse, "diagnosticStudies"));
          req.setDischargeService(getStringFromMap(hospitalCourse, "dischargeService"));

          // Procedures
          @SuppressWarnings("unchecked")
          List<Object> procedures = (List<Object>) hospitalCourse.get("procedures");
          req.setProcedures(extractStringList(procedures));

          // Consults
          @SuppressWarnings("unchecked")
          List<Object> consults = (List<Object>) hospitalCourse.get("consults");
          req.setConsults(extractStringList(consults));
        }

        // Discharge Plan
        @SuppressWarnings("unchecked")
        Map<String, Object> dischargePlan = (Map<String, Object>) dischargeNoteData.get("dischargePlan");
        if (dischargePlan != null) {
          req.setDischargeDate(getStringFromMap(dischargePlan, "dischargeDate"));
          req.setDisposition(getStringFromMap(dischargePlan, "disposition"));
          req.setConditionAtDischarge(getStringFromMap(dischargePlan, "conditionAtDischarge"));

          Object showVitals = dischargePlan.get("showVitalsAtDischarge");
          req.setShowVitalsAtDischarge(showVitals != null && (Boolean) showVitals);

          @SuppressWarnings("unchecked")
          List<Object> physicalExam = (List<Object>) dischargePlan.get("physicalExam");
          req.setPhysicalExam(extractStringList(physicalExam));
        }

        // Follow Up
        @SuppressWarnings("unchecked")
        Map<String, Object> followUp = (Map<String, Object>) dischargeNoteData.get("followUp");
        if (followUp != null) {
          req.setFollowUpDate(getStringFromMap(followUp, "followUpDate"));
          req.setFollowUpType(getStringFromMap(followUp, "followUpType"));
          req.setPatientInstructions(getStringFromMap(followUp, "patientInstructions"));

          @SuppressWarnings("unchecked")
          Map<String, Object> followUpDoctor = (Map<String, Object>) followUp.get("followUpDoctor");
          if (followUpDoctor != null) {
            req.setFollowUpDoctorName(getStringFromMap(followUpDoctor, "name"));
          }

          @SuppressWarnings("unchecked")
          List<Map<String, Object>> homeMedications = (List<Map<String, Object>>) followUp.get("homeMedications");
          req.setHomeMedications(extractHomeMedications(homeMedications));
        }
      }
    }

    // Extract H&P data
    @SuppressWarnings("unchecked")
    Map<String, Object> handp = (Map<String, Object>) content.get("handp");
    if (handp != null) {
      // Management and Plans - Vitals
      @SuppressWarnings("unchecked")
      Map<String, Object> managementPlans = (Map<String, Object>) handp.get("management_and_plans");
      if (managementPlans != null && req.isShowVitalsAtDischarge()) {
        @SuppressWarnings("unchecked")
        Map<String, Object> vitalsMap = (Map<String, Object>) managementPlans.get("vitals");
        req.setVitalsAtDischarge(extractVitalsFromMap(vitalsMap));
      }
    }

    // Extract medications history (latest entry)
    @SuppressWarnings("unchecked")
    List<Map<String, Object>> medicationsHistory = (List<Map<String, Object>>) content.get("medicationsHistory");
    req.setMedicationsDuringStay(extractLatestMedicationsHistory(medicationsHistory));

    // Extract investigations history
    @SuppressWarnings("unchecked")
    List<Map<String, Object>> investigationsHistory = (List<Map<String, Object>>) content
        .get("investigationsHistory");
    req.setInvestigations(extractInvestigationsHistory(investigationsHistory));

    // Extract consultations history
    @SuppressWarnings("unchecked")
    List<Map<String, Object>> consultationHistory = (List<Map<String, Object>>) content.get("consultationHistory");
    req.setConsultationDetails(extractConsultationHistory(consultationHistory));

    System.out.println("Generating Discharge Summary PDF for req..." + req);

    return req;
  }

  // Helper methods for discharge summary
  private List<String> extractStringList(List<Object> list) {
    if (list == null || list.isEmpty())
      return new ArrayList<>();
    return list.stream()
        .filter(item -> item != null)
        .map(Object::toString)
        .filter(s -> !s.isEmpty())
        .collect(Collectors.toList());
  }

  private List<HomeMedication> extractHomeMedications(List<Map<String, Object>> homeMedications) {
    if (homeMedications == null || homeMedications.isEmpty())
      return new ArrayList<>();

    return homeMedications.stream()
        .map(med -> {
          HomeMedication hm = new HomeMedication();
          hm.setMedicineName(getStringFromMap(med, "medicineName"));
          hm.setDosage(getStringFromMap(med, "dosage"));
          hm.setDuration(getStringFromMap(med, "duration"));
          hm.setWhenToTake(getStringFromMap(med, "whenToTake"));
          return hm;
        })
        .collect(Collectors.toList());
  }

  private org.unidoc.emr.utils.DischargeSummaryBuilder.Vitals extractVitalsFromMap(Map<String, Object> vitalsMap) {
    org.unidoc.emr.utils.DischargeSummaryBuilder.Vitals vitals = new org.unidoc.emr.utils.DischargeSummaryBuilder.Vitals();
    if (vitalsMap == null)
      return vitals;

    vitals.setBp(getStringFromMap(vitalsMap, "bloodPressure"));
    vitals.setPr(getStringFromMap(vitalsMap, "pulseRate"));
    vitals.setRbs(getStringFromMap(vitalsMap, "bloodSugar"));
    vitals.setSpo2(getStringFromMap(vitalsMap, "spo2"));
    vitals.setRr(getStringFromMap(vitalsMap, "respiratoryRate"));
    vitals.setTemp(getStringFromMap(vitalsMap, "temperature"));
    vitals.setHeight(getStringFromMap(vitalsMap, "height"));
    vitals.setWeight(getStringFromMap(vitalsMap, "weight"));

    return vitals;
  }

  private List<MedicationHistory> extractLatestMedicationsHistory(List<Map<String, Object>> medicationsHistory) {
    List<MedicationHistory> allMeds = new ArrayList<>();
    if (medicationsHistory == null || medicationsHistory.isEmpty())
      return allMeds;

    for (Map<String, Object> entry : medicationsHistory) {
      @SuppressWarnings("unchecked")
      List<Map<String, Object>> medications = (List<Map<String, Object>>) entry.get("medications");
      if (medications != null) {
        for (Map<String, Object> med : medications) {
          MedicationHistory mh = new MedicationHistory();
          mh.setMedicineName(getStringFromMap(med, "medicineName"));
          mh.setDosage(getStringFromMap(med, "dosage"));
          mh.setDuration(getStringFromMap(med, "duration"));
          mh.setStartDate(getStringFromMap(med, "startDate"));
          mh.setEndDate(getStringFromMap(med, "endDate"));
          allMeds.add(mh);
        }
      }
    }
    return allMeds;
  }

  private List<InvestigationHistory> extractInvestigationsHistory(List<Map<String, Object>> investigationsHistory) {
    List<InvestigationHistory> allInv = new ArrayList<>();
    if (investigationsHistory == null || investigationsHistory.isEmpty())
      return allInv;

    for (Map<String, Object> entry : investigationsHistory) {
      @SuppressWarnings("unchecked")
      List<Map<String, Object>> investigations = (List<Map<String, Object>>) entry.get("investigations");
      if (investigations != null) {
        for (Map<String, Object> inv : investigations) {
          InvestigationHistory ih = new InvestigationHistory();
          ih.setInvestigationName(getStringFromMap(inv, "investigationName"));
          ih.setFrequency(getStringFromMap(inv, "frequency"));
          ih.setStartDate(getStringFromMap(inv, "startDate"));
          allInv.add(ih);
        }
      }
    }
    return allInv;
  }

  private List<ConsultationDetail> extractConsultationHistory(List<Map<String, Object>> consultationHistory) {
    List<ConsultationDetail> allConsults = new ArrayList<>();
    if (consultationHistory == null || consultationHistory.isEmpty())
      return allConsults;

    for (Map<String, Object> entry : consultationHistory) {
      @SuppressWarnings("unchecked")
      Map<String, Object> consultation = (Map<String, Object>) entry.get("consultation");
      if (consultation != null) {
        ConsultationDetail cd = new ConsultationDetail();
        cd.setConsultationType(getStringFromMap(consultation, "consultationType"));
        cd.setReason(getStringFromMap(consultation, "reason"));
        cd.setConsultingProvider(getStringFromMap(consultation, "consultingProvider"));
        cd.setStartDate(getStringFromMap(consultation, "startDate"));
        allConsults.add(cd);
      }
    }
    return allConsults;
  }

  @PostMapping("/custome-doctors")
  public EncryptedResponse getDoctorsForSuperAdmin(
      @Valid @RequestBody EncryptedRequest req,
      HttpServletRequest request) throws Exception {

    @SuppressWarnings("unchecked")
    Map<String, Object> body = Json.deserialize(Map.class, req.data());

    Long tenantId = body.get("tenantId") instanceof Number
        ? ((Number) body.get("tenantId")).longValue()
        : null;
    Long branchId = body.get("branchId") instanceof Number
        ? ((Number) body.get("branchId")).longValue()
        : null;

    List<DoctorSummary> doctors = userRepo.getDoctorsByTenantAndBranch(tenantId, branchId);

    return new EncryptedResponse(Map.of("success", true, "data", doctors));
  }

  // In your controller or dto package
  public interface DoctorSummary {
    Long getId();

    String getName();

    Long getTenantId();

    Long getBranchId();
  }

  @PostMapping("/appointment-count")
  public EncryptedResponse getAppointmentCount(
      @Valid @RequestBody EncryptedRequest req,
      HttpServletRequest request) throws Exception {

    var body = Json.deserialize(DateFilterRequest.class, req.data());
    User user = (User) request.getAttribute("user");

    LocalDate startDate = body.startDate() != null ? body.startDate() : LocalDate.now();
    LocalDate endDate = body.endDate() != null ? body.endDate() : LocalDate.now();

    Long userId = user != null ? user.getId() : null;
    Long branchId = user != null && user.getBranch() != null ? user.getBranch().getId() : null;

    var counts = appointmentRepository.getAppointmentCounts(
        startDate,
        endDate,
        userId,
        branchId);

    return new EncryptedResponse(counts);
  }

  public record DateFilterRequest(LocalDate startDate, LocalDate endDate) {
  }

  @PostMapping("/get-followup-medications")
  public EncryptedResponse getFollowupMedications(@Valid @RequestBody EncryptedRequest req) throws Exception {
    var body = Json.deserialize(GetFollowupMedicationsRequest.class, req.data());

    Long patientId = body.patientId();
    Long admissionId = body.admissionId();

    if (patientId == null || admissionId == null) {
      return new EncryptedResponse(Map.of("success", false, "message", "patientId and admissionId are required"));
    }

    List<Map<String, Object>> allMeds = new ArrayList<>();
    LocalDate today = LocalDate.now();

    // --- 1. Fetch H&P (HOME_MEDICATION) ---
    GetHistoryAndPhysicalRequest hpReq = new GetHistoryAndPhysicalRequest(patientId, null, admissionId);
    EncryptedResponse hpRaw = getHistoryAndPhysical(new EncryptedRequest(Json.serialize(hpReq)));

    // ✅ FIX: Deserialize the JSON string from .getMessage()
    String hpJson = hpRaw.getMessage();
    @SuppressWarnings("unchecked")
    Map<String, Object> hpResponse = Json.deserialize(HashMap.class, hpJson);

    if ((Boolean) hpResponse.getOrDefault("success", false)) {
      Map<String, Object> data = (Map<String, Object>) hpResponse.get("data");
      if (data != null && data.containsKey("handp")) {
        Map<String, Object> handp = (Map<String, Object>) data.get("handp");

        List<Map<String, Object>> rawMeds = new ArrayList<>();

        // Try top-level current_medications
        if (handp.containsKey("current_medications")) {
          rawMeds = (List<Map<String, Object>>) handp.get("current_medications");
        }
        // Try active_problems_collection[0].current_medications
        else if (handp.containsKey("active_problems_collection")) {
          @SuppressWarnings("unchecked")
          List<Map<String, Object>> problems = (List<Map<String, Object>>) handp.get("active_problems_collection");
          if (!problems.isEmpty() && problems.get(0).containsKey("current_medications")) {
            rawMeds = (List<Map<String, Object>>) problems.get(0).get("current_medications");
          }
        }

        for (Map<String, Object> med : rawMeds) {
          if (med.get("discontinuedDate") != null)
            continue;

          Map<String, Object> normalized = new HashMap<>(med);
          normalized.put("id",
              "handp-" + (med.get("id") != null ? med.get("id") : java.util.UUID.randomUUID().toString()));
          normalized.put("source", "HANDP");
          normalized.put("type", "HOME_MEDICATION");
          normalized.putIfAbsent("medicineName", med.get("medicineName"));
          normalized.putIfAbsent("dosage", med.get("dosage"));
          normalized.putIfAbsent("whenToTake", med.get("whenToTake"));
          normalized.putIfAbsent("duration", med.get("duration"));
          normalized.putIfAbsent("startDate", med.get("startDate"));
          normalized.putIfAbsent("endDate", med.get("endDate"));
          normalized.putIfAbsent("remark", med.get("remark"));
          normalized.putIfAbsent("stoppedDate", med.get("stoppedDate"));
          normalized.putIfAbsent("stoppedDays", med.get("stoppedDays"));
          normalized.putIfAbsent("discontinuedDate", med.get("discontinuedDate"));
          normalized.putIfAbsent("discontinuedReason", med.get("discontinuedReason"));
          normalized.putIfAbsent("timestamp", null);
          normalized.putIfAbsent("createdBy", null);
          normalized.putIfAbsent("createdByName", null);
          normalized.putIfAbsent("role", null);
          allMeds.add(normalized);
        }
      }
    }

    // --- 2. Fetch IPD Orders (IPD_MEDICATION) ---
    GetIpdOrdersRequest ipdReq = new GetIpdOrdersRequest(patientId, admissionId);
    EncryptedResponse ipdRaw = getIpdOrders(new EncryptedRequest(Json.serialize(ipdReq)));

    // ✅ FIX: Deserialize the JSON string
    String ipdJson = ipdRaw.getMessage();
    @SuppressWarnings("unchecked")
    Map<String, Object> ipdResponse = Json.deserialize(HashMap.class, ipdJson);

    if ((Boolean) ipdResponse.getOrDefault("success", false)) {
      @SuppressWarnings("unchecked")
      List<Map<String, Object>> ipdOrders = (List<Map<String, Object>>) ipdResponse.get("data");

      for (Map<String, Object> order : ipdOrders) {
        if (!"medication".equals(order.get("type")))
          continue;
        if (order.get("discontinuedDate") != null)
          continue;

        boolean isStopped = false;
        if (order.get("stoppedDate") != null && order.get("stoppedDays") != null) {
          try {
            String stoppedDateStr = order.get("stoppedDate").toString();
            int stoppedDays = Integer.parseInt(order.get("stoppedDays").toString());
            LocalDate stoppedDate = LocalDate.parse(stoppedDateStr.split("T")[0]);
            LocalDate resumeDate = stoppedDate.plusDays(stoppedDays);
            if (today.isBefore(resumeDate)) {
              isStopped = true;
            }
          } catch (Exception ignored) {
          }
        }
        if (isStopped)
          continue;

        if (order.get("endDate") != null && !order.get("endDate").toString().isEmpty()) {
          try {
            LocalDate endDate = LocalDate.parse(order.get("endDate").toString());
            if (today.isAfter(endDate))
              continue;
          } catch (Exception ignored) {
          }
        }

        Map<String, Object> normalized = new HashMap<>();
        normalized.put("id", order.get("id"));
        normalized.put("source", "IPD_ORDER");
        normalized.put("type", "IPD_MEDICATION");
        normalized.put("medicineName", order.get("medicineName"));
        normalized.put("dosage", order.get("dosage"));
        normalized.put("whenToTake", order.get("whenToTake"));
        normalized.put("duration", order.get("duration"));
        normalized.put("startDate", order.get("startDate"));
        normalized.put("endDate", order.get("endDate"));
        normalized.put("remark", order.get("remark"));
        normalized.put("stoppedDate", order.get("stoppedDate"));
        normalized.put("stoppedDays", order.get("stoppedDays"));
        normalized.put("discontinuedDate", order.get("discontinuedDate"));
        normalized.put("discontinuedReason", order.get("discontinuedReason"));
        normalized.put("timestamp", order.get("timestamp"));
        normalized.put("createdBy", order.get("createdBy"));
        normalized.put("createdByName", order.get("createdByName"));
        normalized.put("role", order.get("role"));
        allMeds.add(normalized);
      }
    }

    return new EncryptedResponse(Map.of(
        "success", true,
        "data", Map.of("medications", allMeds)));
  }

  public record GetFollowupMedicationsRequest(Long patientId, Long admissionId) {
  }

  @PostMapping("/update-order")
  public EncryptedResponse updateOrder(@Valid @RequestBody EncryptedRequest req) throws Exception {
    var body = Json.deserialize(UpdateOrderRequest.class, req.data());

    String orderId = body.orderId();
    String orderType = body.orderType();
    Long admissionId = body.admissionId();
    Map<String, Object> updates = body.updates();

    if (!"medication".equals(orderType)) {
      return new EncryptedResponse(Map.of("success", false, "message", "Only 'medication' order type is supported"));
    }

    ConsultationNote note = consultationNoteRepository.findByAdmissionId(admissionId)
        .stream()
        .findFirst()
        .orElseThrow(() -> new RuntimeException("Consultation note not found for admission"));

    Map<String, Object> noteContent = note.getNoteContent();
    if (noteContent == null) {
      noteContent = new HashMap<>();
    }

    @SuppressWarnings("unchecked")
    List<Map<String, Object>> medicationsHistory = (List<Map<String, Object>>) noteContent
        .getOrDefault("medicationsHistory", new ArrayList<>());

    boolean updated = false;
    for (Map<String, Object> historyEntry : medicationsHistory) {
      @SuppressWarnings("unchecked")
      List<Map<String, Object>> medications = (List<Map<String, Object>>) historyEntry.getOrDefault("medications",
          new ArrayList<>());
      for (Map<String, Object> med : medications) {
        if (orderId.equals(med.get("id"))) {
          // Apply updates
          for (Map.Entry<String, Object> entry : updates.entrySet()) {
            med.put(entry.getKey(), entry.getValue());
          }
          updated = true;
          break;
        }
      }
      if (updated)
        break;
    }

    if (!updated) {
      return new EncryptedResponse(Map.of("success", false, "message", "Medication not found"));
    }

    note.setNoteContent(noteContent);
    note.setUpdatedAt(LocalDateTime.now());
    consultationNoteRepository.save(note);

    return new EncryptedResponse(Map.of("success", true, "message", "Medication updated successfully"));
  }

  public record UpdateOrderRequest(
      Long admissionId,
      String orderType,
      String orderId,
      Map<String, Object> updates) {
  }

  @PostMapping("/master/patient-list")
  public EncryptedResponse getPatientList(
      @Valid @RequestBody EncryptedRequest req,
      HttpServletRequest request) throws Exception {

    var body = Json.deserialize(OmniReport.class, req.data());
    User user = (User) request.getAttribute("user");

    var custom = body.custom();
    String search = body.search();

    Long tenantId = null;
    if (custom.get("tenantId") != null) {
      String tidStr = custom.get("tenantId").toString().trim();
      if (!tidStr.isEmpty() && !tidStr.equals("null")) {
        try {
          tenantId = Long.parseLong(tidStr);
        } catch (Exception e) {
          tenantId = null;
        }
      }
    }

    Long branchId = null;
    if (custom.get("branchId") != null) {
      String bidStr = custom.get("branchId").toString().trim();
      if (!bidStr.isEmpty() && !bidStr.equals("null")) {
        try {
          branchId = Long.parseLong(bidStr);
        } catch (Exception e) {
          branchId = null;
        }
      }
    }

    // Extract sort parameters
    String sortColumn = "firstName";
    String sortDirection = "DESC";

    var sortData = body.sort();
    if (sortData != null) {
      String requestedColumn = sortData.column();

      if ("firstName".equals(requestedColumn)) {
        sortColumn = "firstName";
      } else if ("lastName".equals(requestedColumn)) {
        sortColumn = "lastName";
      } else if ("email".equals(requestedColumn)) {
        sortColumn = "email";
      } else if ("mobile".equals(requestedColumn)) {
        sortColumn = "mobile";
      } else if ("username".equals(requestedColumn)) {
        sortColumn = "username";
      }

      int direction = sortData.direction();
      sortDirection = (direction == 1) ? "DESC" : "ASC";
    }

    // ADD THIS DEBUG LOG
    System.out.println("Sort Column: " + sortColumn + ", Direction: " + sortDirection);

    Pageable pageable = PageRequest.of(
        body.pagination().page(),
        body.pagination().size());

    var res = userRepo.getPatientList(
        search,
        tenantId,
        branchId,
        sortColumn,
        sortDirection,
        pageable);
    return new EncryptedResponse(res);
  }

  // @PostMapping("/master/doctor-list")
  // public EncryptedResponse getDoctorList(
  // @Valid @RequestBody EncryptedRequest req,
  // HttpServletRequest request) throws Exception {

  // var body = Json.deserialize(OmniReport.class, req.data());
  // User user = (User) request.getAttribute("user");

  // var custom = body.custom();
  // String search = body.search();

  // Long tenantId = null;
  // if (custom.get("tenantId") != null) {
  // String tidStr = custom.get("tenantId").toString().trim();
  // if (!tidStr.isEmpty() && !tidStr.equals("null")) {
  // try {
  // tenantId = Long.parseLong(tidStr);
  // } catch (Exception e) {
  // tenantId = null;
  // }
  // }
  // }

  // Long branchId = null;
  // if (custom.get("branchId") != null) {
  // String bidStr = custom.get("branchId").toString().trim();
  // if (!bidStr.isEmpty() && !bidStr.equals("null")) {
  // try {
  // branchId = Long.parseLong(bidStr);
  // } catch (Exception e) {
  // branchId = null;
  // }
  // }
  // }

  // // Extract sort parameters
  // String sortColumn = "firstName";
  // String sortDirection = "DESC";

  // var sortData = body.sort();
  // if (sortData != null) {
  // String requestedColumn = sortData.column();

  // if ("firstName".equals(requestedColumn)) {
  // sortColumn = "firstName";
  // } else if ("lastName".equals(requestedColumn)) {
  // sortColumn = "lastName";
  // } else if ("email".equals(requestedColumn)) {
  // sortColumn = "email";
  // } else if ("mobile".equals(requestedColumn)) {
  // sortColumn = "mobile";
  // } else if ("username".equals(requestedColumn)) {
  // sortColumn = "username";
  // }

  // int direction = sortData.direction();
  // sortDirection = (direction == 1) ? "DESC" : "ASC";
  // }

  // // ADD THIS DEBUG LOG
  // System.out.println("Sort Column: " + sortColumn + ", Direction: " +
  // sortDirection);

  // Pageable pageable = PageRequest.of(
  // body.pagination().page(),
  // body.pagination().size());

  // var res = userRepo.getDoctorList(
  // search,
  // tenantId,
  // branchId,
  // sortColumn,
  // sortDirection,
  // pageable);
  // return new EncryptedResponse(res);
  // }

  @PostMapping("/master/doctor-list")
  public EncryptedResponse getDoctorList(
      @Valid @RequestBody EncryptedRequest req,
      HttpServletRequest request) throws Exception {

    var body = Json.deserialize(OmniReport.class, req.data());
    User user = (User) request.getAttribute("user");

    var custom = body.custom();
    String search = body.search();

    Long tenantId = null;
    if (custom.get("tenantId") != null) {
      String tidStr = custom.get("tenantId").toString().trim();
      if (!tidStr.isEmpty() && !tidStr.equals("null")) {
        try {
          tenantId = Long.parseLong(tidStr);
        } catch (Exception e) {
          tenantId = null;
        }
      }
    }

    Long branchId = null;
    if (custom.get("branchId") != null) {
      String bidStr = custom.get("branchId").toString().trim();
      if (!bidStr.isEmpty() && !bidStr.equals("null")) {
        try {
          branchId = Long.parseLong(bidStr);
        } catch (Exception e) {
          branchId = null;
        }
      }
    }

    // Extract sort parameters
    String sortColumn = "firstName";
    String sortDirection = "DESC";

    var sortData = body.sort();
    if (sortData != null) {
      String requestedColumn = sortData.column();

      if ("firstName".equals(requestedColumn)) {
        sortColumn = "firstName";
      } else if ("lastName".equals(requestedColumn)) {
        sortColumn = "lastName";
      } else if ("email".equals(requestedColumn)) {
        sortColumn = "email";
      } else if ("mobile".equals(requestedColumn)) {
        sortColumn = "mobile";
      } else if ("username".equals(requestedColumn)) {
        sortColumn = "username";
      }

      int direction = sortData.direction();
      sortDirection = (direction == 1) ? "DESC" : "ASC";
    }

    // ADD THIS DEBUG LOG
    System.out.println("Sort Column: " + sortColumn + ", Direction: " + sortDirection);

    Pageable pageable = PageRequest.of(body.pagination().page(), body.pagination().size());

    // Get base doctor list
    Page<Map<String, Object>> basePage = userRepo.getDoctorListBase(
        search, tenantId, branchId, sortColumn, sortDirection, pageable);

    // Extract doctor IDs
    List<Long> doctorIds = basePage.getContent().stream()
        .map(row -> ((Number) row.get("id")).longValue())
        .collect(Collectors.toList());

    // Convert to comma-separated string
    String doctorIdsStr = doctorIds.isEmpty() ? ""
        : doctorIds.stream().map(String::valueOf).collect(Collectors.joining(","));

    Map<Long, Long> opdMap = new HashMap<>();
    Map<Long, Long> ipdMap = new HashMap<>();

    if (!doctorIdsStr.isEmpty()) {
      // OPD
      var opdList = userRepo.getActiveOpdCounts(doctorIdsStr, tenantId, branchId);
      for (var item : opdList) {
        opdMap.put(((Number) item.get("doctorId")).longValue(), ((Number) item.get("count")).longValue());
      }

      // Direct IPD
      var directIpdList = userRepo.getDirectIpdCounts(doctorIdsStr, tenantId, branchId);
      for (var item : directIpdList) {
        Long id = ((Number) item.get("doctorId")).longValue();
        ipdMap.merge(id, ((Number) item.get("directCount")).longValue(), Long::sum);
      }

      // Care IPD
      var careIpdList = userRepo.getCareIpdCounts(doctorIdsStr, tenantId, branchId);
      for (var item : careIpdList) {
        Long id = ((Number) item.get("doctorId")).longValue();
        ipdMap.merge(id, ((Number) item.get("careCount")).longValue(), Long::sum);
      }
    }
    // Enrich results
    List<Map<String, Object>> enriched = basePage.getContent().stream().map(row -> {
      Long id = ((Number) row.get("id")).longValue();
      Map<String, Object> newRow = new HashMap<>(row);
      newRow.put("activeOpdPatients", opdMap.getOrDefault(id, 0L));
      newRow.put("activeIpdPatients", ipdMap.getOrDefault(id, 0L));
      return newRow;
    }).collect(Collectors.toList());

    // Rebuild page
    Page<Map<String, Object>> resultPage = new PageImpl<>(
        enriched, pageable, basePage.getTotalElements());

    return new EncryptedResponse(resultPage);
  }

  @PostMapping("/master/nurse-list")
  public EncryptedResponse getNurseList(
      @Valid @RequestBody EncryptedRequest req,
      HttpServletRequest request) throws Exception {

    var body = Json.deserialize(OmniReport.class, req.data());
    User user = (User) request.getAttribute("user");

    var custom = body.custom();
    String search = body.search();

    Long tenantId = null;
    if (custom.get("tenantId") != null) {
      String tidStr = custom.get("tenantId").toString().trim();
      if (!tidStr.isEmpty() && !tidStr.equals("null")) {
        try {
          tenantId = Long.parseLong(tidStr);
        } catch (Exception e) {
          tenantId = null;
        }
      }
    }

    Long branchId = null;
    if (custom.get("branchId") != null) {
      String bidStr = custom.get("branchId").toString().trim();
      if (!bidStr.isEmpty() && !bidStr.equals("null")) {
        try {
          branchId = Long.parseLong(bidStr);
        } catch (Exception e) {
          branchId = null;
        }
      }
    }

    // Extract sort parameters
    String sortColumn = "firstName";
    String sortDirection = "DESC";

    var sortData = body.sort();
    if (sortData != null) {
      String requestedColumn = sortData.column();

      if ("firstName".equals(requestedColumn)) {
        sortColumn = "firstName";
      } else if ("lastName".equals(requestedColumn)) {
        sortColumn = "lastName";
      } else if ("email".equals(requestedColumn)) {
        sortColumn = "email";
      } else if ("mobile".equals(requestedColumn)) {
        sortColumn = "mobile";
      } else if ("username".equals(requestedColumn)) {
        sortColumn = "username";
      }

      int direction = sortData.direction();
      sortDirection = (direction == 1) ? "DESC" : "ASC";
    }

    // ADD THIS DEBUG LOG
    System.out.println("Sort Column: " + sortColumn + ", Direction: " + sortDirection);

    Pageable pageable = PageRequest.of(
        body.pagination().page(),
        body.pagination().size());

    var res = userRepo.getNurseList(
        search,
        tenantId,
        branchId,
        sortColumn,
        sortDirection,
        pageable);
    return new EncryptedResponse(res);
  }

  @PostMapping("/master/receptionist-list")
  public EncryptedResponse getReceptionistList(
      @Valid @RequestBody EncryptedRequest req,
      HttpServletRequest request) throws Exception {

    var body = Json.deserialize(OmniReport.class, req.data());
    User user = (User) request.getAttribute("user");

    var custom = body.custom();
    String search = body.search();

    Long tenantId = null;
    if (custom.get("tenantId") != null) {
      String tidStr = custom.get("tenantId").toString().trim();
      if (!tidStr.isEmpty() && !tidStr.equals("null")) {
        try {
          tenantId = Long.parseLong(tidStr);
        } catch (Exception e) {
          tenantId = null;
        }
      }
    }

    Long branchId = null;
    if (custom.get("branchId") != null) {
      String bidStr = custom.get("branchId").toString().trim();
      if (!bidStr.isEmpty() && !bidStr.equals("null")) {
        try {
          branchId = Long.parseLong(bidStr);
        } catch (Exception e) {
          branchId = null;
        }
      }
    }

    // Extract sort parameters
    String sortColumn = "firstName";
    String sortDirection = "DESC";

    var sortData = body.sort();
    if (sortData != null) {
      String requestedColumn = sortData.column();

      if ("firstName".equals(requestedColumn)) {
        sortColumn = "firstName";
      } else if ("lastName".equals(requestedColumn)) {
        sortColumn = "lastName";
      } else if ("email".equals(requestedColumn)) {
        sortColumn = "email";
      } else if ("mobile".equals(requestedColumn)) {
        sortColumn = "mobile";
      } else if ("username".equals(requestedColumn)) {
        sortColumn = "username";
      }

      int direction = sortData.direction();
      sortDirection = (direction == 1) ? "DESC" : "ASC";
    }

    // ADD THIS DEBUG LOG
    System.out.println("Sort Column: " + sortColumn + ", Direction: " + sortDirection);

    Pageable pageable = PageRequest.of(
        body.pagination().page(),
        body.pagination().size());

    var res = userRepo.getReceptionistList(
        search,
        tenantId,
        branchId,
        sortColumn,
        sortDirection,
        pageable);
    return new EncryptedResponse(res);
  }

}