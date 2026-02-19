package org.unidoc.emr.models;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;

@Entity(name = "user_roles")
public class Roles {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Integer roleId;

  @Column(nullable = false, length = 45)
  private String role;

  public Integer getRoleId() {
    return roleId;
  }

  public void setRoleId(Integer roleId) {
    this.roleId = roleId;
  }

  public String getRole() {
    return role;
  }

  public void setRole(String role) {
    this.role = role;
  }

  public Roles() {
  }

  public Roles(String role) {
    this.role = role;
  }

  public Roles(Integer id, String role) {
    this.roleId = id;
    this.role = role;
  }

  public Roles(Integer id) {
    this.roleId = id;
  }
}
