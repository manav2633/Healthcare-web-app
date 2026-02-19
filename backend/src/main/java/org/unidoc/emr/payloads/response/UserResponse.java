package org.unidoc.emr.payloads.response;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Set;
import java.util.stream.Collectors;

import org.unidoc.emr.models.User;

public class UserResponse {
    private Long id;
    private String username;
    private String firstName;
    private String lastName;
    private String email;
    private String mobile;
    private String gender;
    private LocalDate dateOfBirth;
    private String address;
    private String profileImage;
    private Set<String> roles;
    private LocalDateTime lastLogin;
    private LocalDateTime createdAt;
    private Boolean isActive;
    private Boolean isDeleted;
    private Long tenantId;
    private String tenantName;
    private Long branchId;
    private String branchName;
    private String branchCode;

    
    public UserResponse(User user) {
        this.id = user.getId();
        this.username = user.getUsername();
        this.firstName = user.getFirstName();
        this.lastName = user.getLastName();
        this.email = user.getEmail();
        this.mobile = user.getMobile();
        this.gender = user.getGender();
        this.dateOfBirth = user.getDateOfBirth();
        this.address = user.getAddress();
        this.profileImage = user.getProfileImage();
        this.lastLogin = user.getLastLogin();
        this.createdAt = user.getCreatedAt();
        this.isActive = user.getIsActive();
        this.isDeleted = user.getIsDeleted();

        
        try {
            if (user.getRoles() != null && !user.getRoles().isEmpty()) {
                this.roles = user.getRoles().stream()
                        .map(role -> role.getRole())
                        .collect(Collectors.toSet());
            }
        } catch (Exception e) {
            
            this.roles = null;
        }

        
        try {
            if (user.getTenant() != null) {
                this.tenantId = user.getTenant().getId();
                this.tenantName = user.getTenant().getName();
            }
        } catch (Exception e) {
            
            this.tenantId = null;
            this.tenantName = null;
        }

        
        try {
            if (user.getBranch() != null) {
                this.branchId = user.getBranch().getId();
                this.branchName = user.getBranch().getName();
                this.branchCode = user.getBranch().getCode();
            }
        } catch (Exception e) {
            
            this.branchId = null;
            this.branchName = null;
            this.branchCode = null;
        }
    }

    
    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getUsername() {
        return username;
    }

    public void setUsername(String username) {
        this.username = username;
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

    public String getMobile() {
        return mobile;
    }

    public void setMobile(String mobile) {
        this.mobile = mobile;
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

    public Set<String> getRoles() {
        return roles;
    }

    public void setRoles(Set<String> roles) {
        this.roles = roles;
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

    public Long getTenantId() {
        return tenantId;
    }

    public void setTenantId(Long tenantId) {
        this.tenantId = tenantId;
    }

    public String getTenantName() {
        return tenantName;
    }

    public void setTenantName(String tenantName) {
        this.tenantName = tenantName;
    }

    public Long getBranchId() {
        return branchId;
    }

    public void setBranchId(Long branchId) {
        this.branchId = branchId;
    }

    public String getBranchName() {
        return branchName;
    }

    public void setBranchName(String branchName) {
        this.branchName = branchName;
    }

    public String getBranchCode() {
        return branchCode;
    }

    public void setBranchCode(String branchCode) {
        this.branchCode = branchCode;
    }
}