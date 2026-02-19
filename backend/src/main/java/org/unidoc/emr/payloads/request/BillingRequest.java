package org.unidoc.emr.payloads.request;


import java.util.List;

public class BillingRequest {
    private Long id; // for update/view
    private Long tenantId;
    private Long branchId;
    private Long patientId;
    private Long appointmentId;
    private Long admissionId;
    private String payerType;
    private Long payerId;
    private String invoiceNo;
    private String status;
    private List<InvoiceItemDto> items;
    private String notes;
    private Long createdBy;

    // Getters & Setters
}

// Nested DTO for items
class InvoiceItemDto {
    private Long serviceMasterId;
    private Long serviceTypeId;
    private java.math.BigDecimal quantity;
    private java.math.BigDecimal discountAmount;
    private java.math.BigDecimal totalAmount;
    // Getters & Setters
}