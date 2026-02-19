package org.unidoc.emr.models;

import java.io.Serializable;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;

import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.annotations.UpdateTimestamp;
import org.hibernate.type.SqlTypes;

import com.fasterxml.jackson.annotation.JsonIgnore;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.JoinTable;
import jakarta.persistence.ManyToMany;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;

@Entity
@Table(name = "users")
public class User implements Serializable {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private long id;
  @Column(unique = true)
  private String username;

  private String firstName;

  private String lastName;

  @Column(name = "email", unique = true, nullable = false)
  private String email;

  @Column(name = "password")
  private String password;

  @Column(name = "mobile", unique = true, nullable = false)
  private String mobile;

  private String gender;

  private LocalDate dateOfBirth;

  @Column(columnDefinition = "TEXT")
  private String address;

  private String profileImage;

  @ManyToOne(fetch = FetchType.LAZY)
  @JsonIgnore
  @JoinColumn(name = "tenant_id")
  private Tenant tenant;

  @ManyToOne(fetch = FetchType.LAZY)
  @JoinColumn(name = "branch_id")
  private Branch branch;

  @ManyToMany(fetch = FetchType.EAGER)
  @JoinTable(name = "user_role_mapping", joinColumns = @JoinColumn(name = "id"), inverseJoinColumns = @JoinColumn(name = "role_id"))
  private Set<Roles> roles = new HashSet<>();

  @OneToOne(mappedBy = "user", cascade = CascadeType.ALL, fetch = FetchType.LAZY)
  @JsonIgnore
  private DoctorProfile doctorProfile;

  @OneToOne(mappedBy = "user", cascade = CascadeType.ALL, fetch = FetchType.LAZY)
  @JsonIgnore
  private NurseProfile nurseProfile;

  @OneToOne(mappedBy = "user", cascade = CascadeType.ALL, fetch = FetchType.LAZY)
  @JsonIgnore
  private ReceptionistProfile receptionistProfile;

  @OneToOne(mappedBy = "user", cascade = CascadeType.ALL, fetch = FetchType.LAZY)
  @JsonIgnore
  private PatientProfile patientProfile;

  private LocalDateTime lastLogin;

  @CreationTimestamp
  @Column(name = "created_at", nullable = false, updatable = false)
  private LocalDateTime createdAt;

  @UpdateTimestamp
  @Column(name = "updated_at")
  private LocalDateTime updatedAt;

  @Column(name = "created_by")
  private Long createdBy;

  @Column(name = "updated_by")
  private Long updatedBy;

  @Column(name = "is_active")
  private Boolean isActive = true;

  @Column(name = "is_deleted")
  private Boolean isDeleted = false;

  @JsonIgnore
  public Long jwtTimestamp;

  String uuid;

  @JdbcTypeCode(SqlTypes.JSON)
  @Column(name = "schedule", columnDefinition = "jsonb")
  private Map<String, Object> schedule;

  @JdbcTypeCode(SqlTypes.JSON)
  @Column(name = "vitals_config", columnDefinition = "jsonb")
  private Map<String, Object> vitalsConfig;

  // ── Newly added fields ───────────────────────────────
  @Column(name = "is_letter_head")
  private Boolean isLetterHead = false;

  @Column(name = "letter_head_top_margin")
  private Integer letterHeadTopMargin;

  @Column(name = "letter_head_bottom_margin")
  private Integer letterHeadBottomMargin;
  // ──────────────────────────────────────────────────────

  public Map<String, Object> getSchedule() {
    return schedule;
  }

  public void setSchedule(Map<String, Object> schedule) {
    this.schedule = schedule;
  }

  public Map<String, Object> getVitalsConfig() {
    return vitalsConfig;
  }

  public void setVitalsConfig(Map<String, Object> vitalsConfig) {
    this.vitalsConfig = vitalsConfig;
  }

  public String getUuid() {
    return uuid;
  }

  public void setUuid(String uuid) {
    this.uuid = uuid;
  }

  public Long getJwtTimestamp() {
    return jwtTimestamp;
  }

  public void setJwtTimestamp(Long jwtTimestamp) {
    this.jwtTimestamp = jwtTimestamp;
  }

  public String getFirstName() {
    return firstName;
  }

  public void setFirstName(String firstName) {
    this.firstName = firstName;
  }

  public String getLastName() {
    return lastName;
  }

  public void setLastName(String lastName) {
    this.lastName = lastName;
  }

  public String getEmail() {
    return email;
  }

  public void setEmail(String email) {
    this.email = email;
  }

  public String getPassword() {
    return password;
  }

  public void setPassword(String password) {
    this.password = password;
  }

  public String getGender() {
    return gender;
  }

  public void setGender(String gender) {
    this.gender = gender;
  }

  public LocalDate getDateOfBirth() {
    return dateOfBirth;
  }

  public void setDateOfBirth(LocalDate dateOfBirth) {
    this.dateOfBirth = dateOfBirth;
  }

  public String getAddress() {
    return address;
  }

  public void setAddress(String address) {
    this.address = address;
  }

  public String getProfileImage() {
    return profileImage;
  }

  public void setProfileImage(String profileImage) {
    this.profileImage = profileImage;
  }

  public Tenant getTenant() {
    return tenant;
  }

  public void setTenant(Tenant tenant) {
    this.tenant = tenant;
  }

  public Branch getBranch() {
    return branch;
  }

  public void setBranch(Branch branch) {
    this.branch = branch;
  }

  public Set<Roles> getRoles() {
    return roles;
  }

  public void setRoles(Set<Roles> roles) {
    this.roles = roles;
  }

  public DoctorProfile getDoctorProfile() {
    return doctorProfile;
  }

  public void setDoctorProfile(DoctorProfile doctorProfile) {
    this.doctorProfile = doctorProfile;
  }

  public NurseProfile getNurseProfile() {
    return nurseProfile;
  }

  public void setNurseProfile(NurseProfile nurseProfile) {
    this.nurseProfile = nurseProfile;
  }

  public ReceptionistProfile getReceptionistProfile() {
    return receptionistProfile;
  }

  public void setReceptionistProfile(ReceptionistProfile receptionistProfile) {
    this.receptionistProfile = receptionistProfile;
  }

  public PatientProfile getPatientProfile() {
    return patientProfile;
  }

  public void setPatientProfile(PatientProfile patientProfile) {
    this.patientProfile = patientProfile;
  }

  public LocalDateTime getLastLogin() {
    return lastLogin;
  }

  public void setLastLogin(LocalDateTime lastLogin) {
    this.lastLogin = lastLogin;
  }

  public LocalDateTime getCreatedAt() {
    return createdAt;
  }

  public void setCreatedAt(LocalDateTime createdAt) {
    this.createdAt = createdAt;
  }

  public LocalDateTime getUpdatedAt() {
    return updatedAt;
  }

  public void setUpdatedAt(LocalDateTime updatedAt) {
    this.updatedAt = updatedAt;
  }

  public Long getCreatedBy() {
    return createdBy;
  }

  public void setCreatedBy(Long createdBy) {
    this.createdBy = createdBy;
  }

  public Long getUpdatedBy() {
    return updatedBy;
  }

  public void setUpdatedBy(Long updatedBy) {
    this.updatedBy = updatedBy;
  }

  public Boolean getIsActive() {
    return isActive;
  }

  public void setIsActive(Boolean isActive) {
    this.isActive = isActive;
  }

  public Boolean getIsDeleted() {
    return isDeleted;
  }

  public void setIsDeleted(Boolean isDeleted) {
    this.isDeleted = isDeleted;
  }

  public long getId() {
    return id;
  }

  public void setId(long id) {
    this.id = id;
  }

  public String getUsername() {
    return username;
  }

  public void setUsername(String username) {
    this.username = username;
  }

  public String getMobile() {
    return mobile;
  }

  public void setMobile(String mobile) {
    this.mobile = mobile;
  }

  // New getters & setters for letterhead fields
  public Boolean getIsLetterHead() {
    return isLetterHead;
  }

  public void setIsLetterHead(Boolean isLetterHead) {
    this.isLetterHead = isLetterHead;
  }

  public Integer getLetterHeadTopMargin() {
    return letterHeadTopMargin;
  }

  public void setLetterHeadTopMargin(Integer letterHeadTopMargin) {
    this.letterHeadTopMargin = letterHeadTopMargin;
  }

  public Integer getLetterHeadBottomMargin() {
    return letterHeadBottomMargin;
  }

  public void setLetterHeadBottomMargin(Integer letterHeadBottomMargin) {
    this.letterHeadBottomMargin = letterHeadBottomMargin;
  }

}