package org.unidoc.emr.controllers;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import org.springframework.data.domain.Pageable;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.unidoc.emr.models.Invoice;
import org.unidoc.emr.models.InvoiceItem;
import org.unidoc.emr.payloads.request.EncryptedRequest;
import org.unidoc.emr.payloads.request.OmniReport;
import org.unidoc.emr.payloads.response.EncryptedResponse;
import org.unidoc.emr.repositories.InvoiceRepository;
import org.unidoc.emr.repositories.AdmissionRepository;
import org.unidoc.emr.repositories.AppointmentRepository;
import org.unidoc.emr.repositories.InvoiceItemRepository;
import org.unidoc.emr.utils.Json;
import org.unidoc.emr.models.User;
import org.springframework.data.domain.Page;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/billing-master")
public class BillingController {

    @Autowired
    private InvoiceRepository invoiceRepo;

    @Autowired
    private InvoiceItemRepository itemRepo;

    @Autowired
    private AppointmentRepository appointmentRepo;

    public record BillingRequest(
            Long id,
            Long tenantId,
            Long branchId,
            Long patientId,
            Long appointmentId,
            Long admissionId,
            String payerType,
            Long payerId,
            String invoiceNo,
            String status,
            String notes,
            List<Item> items) {
        public record Item(
                Long serviceMasterId,
                Long serviceTypeId,
                BigDecimal quantity,
                BigDecimal discountAmount,
                BigDecimal totalAmount) {
        }
    }

    public record ReadyToBillItem(
            Long id,
            String type, // "OPD" or "IPD"
            Long patientId,
            String patientName,
            String patientMobile,
            LocalDate visitDate,
            Long doctorId,
            String doctorName) {
    }

    @PostMapping("/create-billing")
    @Transactional
    public EncryptedResponse createBilling(@Valid @RequestBody EncryptedRequest req, HttpServletRequest request)
            throws Exception {
        var user = (org.unidoc.emr.models.User) request.getAttribute("user");
        BillingRequest body = Json.deserialize(BillingRequest.class, req.data());

        // Validate required fields
        if (body.tenantId() == null) {
            throw new IllegalArgumentException("tenantId is required");
        }
        if (body.patientId() == null) {
            throw new IllegalArgumentException("patientId is required");
        }

        // Auto-generate invoice number if not provided
        String invoiceNo = body.invoiceNo();
        if (invoiceNo == null || invoiceNo.trim().isEmpty()) {
            // Format: INV-{tenantId}-{timestamp}
            invoiceNo = "INV-" + body.tenantId() + "-" + System.currentTimeMillis();
        }

        Invoice inv = new Invoice();
        inv.setTenantId(body.tenantId());
        inv.setBranchId(
                body.branchId() != null
                        ? body.branchId()
                        : (user != null && user.getBranch() != null ? user.getBranch().getId() : null));
        inv.setPatientId(body.patientId());
        inv.setAppointmentId(body.appointmentId());
        inv.setAdmissionId(body.admissionId());
        inv.setPayerType(body.payerType() != null ? body.payerType() : "CASH");
        inv.setPayerId(body.payerId());
        inv.setInvoiceNo(invoiceNo); // ← Guaranteed non-null
        inv.setStatus(body.status() != null ? body.status() : "DRAFT");
        inv.setNotes(body.notes());
        inv.setCreatedBy(user != null ? user.getId() : null);

        // Calculate totals from items
        BigDecimal subtotal = BigDecimal.ZERO;
        for (var item : body.items()) {
            if (item.totalAmount() != null) {
                subtotal = subtotal.add(item.totalAmount());
            }
        }
        inv.setSubtotalAmount(subtotal);
        inv.setTotalAmount(subtotal); // extend later with tax logic
        inv.setPaidAmount(BigDecimal.ZERO);
        inv.setBalanceAmount(subtotal);

        inv = invoiceRepo.save(inv);

        // Save invoice items
        for (var itemData : body.items()) {
            InvoiceItem item = new InvoiceItem();
            item.setInvoiceId(inv.getId());
            item.setServiceMasterId(itemData.serviceMasterId());
            item.setServiceTypeId(itemData.serviceTypeId());
            item.setQuantity(itemData.quantity() != null ? itemData.quantity() : BigDecimal.ONE);
            item.setDiscountAmount(itemData.discountAmount() != null ? itemData.discountAmount() : BigDecimal.ZERO);
            item.setTotalAmount(itemData.totalAmount() != null ? itemData.totalAmount() : BigDecimal.ZERO);
            item.setCreatedBy(user != null ? user.getId() : null);
            itemRepo.save(item);
        }

        return new EncryptedResponse(Map.of(
                "success", 1,
                "invoiceId", inv.getId(),
                "invoiceNo", inv.getInvoiceNo()));
    }

    @PostMapping("/view-billing")
    public EncryptedResponse viewBilling(@Valid @RequestBody EncryptedRequest req, HttpServletRequest request)
            throws Exception {
        BillingRequest body = Json.deserialize(BillingRequest.class, req.data());
        if (body.id() == null)
            throw new IllegalArgumentException("ID required");

        var invoice = invoiceRepo.findById(body.id())
                .orElseThrow(() -> new RuntimeException("Invoice not found"));
        var items = itemRepo.findByInvoiceId(body.id());

        return new EncryptedResponse(Map.of("success", 1, "invoice", invoice, "items", items));
    }

    @PostMapping("/update-billing")
    @Transactional
    public EncryptedResponse updateBilling(@Valid @RequestBody EncryptedRequest req, HttpServletRequest request)
            throws Exception {
        var user = (org.unidoc.emr.models.User) request.getAttribute("user");
        BillingRequest body = Json.deserialize(BillingRequest.class, req.data());

        if (body.id() == null)
            throw new IllegalArgumentException("ID required");

        Invoice inv = invoiceRepo.findById(body.id())
                .orElseThrow(() -> new RuntimeException("Invoice not found"));

        inv.setPatientId(body.patientId());
        inv.setAppointmentId(body.appointmentId());
        inv.setAdmissionId(body.admissionId());
        inv.setPayerType(body.payerType());
        inv.setPayerId(body.payerId());
        inv.setInvoiceNo(body.invoiceNo());
        inv.setStatus(body.status());
        inv.setNotes(body.notes());
        inv.setUpdatedBy(user != null ? user.getId() : null);
        inv.setUpdatedAt(java.time.LocalDateTime.now());

        // Recalculate totals
        BigDecimal subtotal = BigDecimal.ZERO;
        for (var item : body.items()) {
            subtotal = subtotal.add(item.totalAmount());
        }
        inv.setSubtotalAmount(subtotal);
        inv.setTotalAmount(subtotal);
        inv.setBalanceAmount(subtotal.subtract(inv.getPaidAmount()));

        invoiceRepo.save(inv);

        // Delete old items and insert new
        itemRepo.deleteAll(itemRepo.findByInvoiceId(body.id()));
        for (var itemData : body.items()) {
            InvoiceItem item = new InvoiceItem();
            item.setInvoiceId(inv.getId());
            item.setServiceMasterId(itemData.serviceMasterId());
            item.setServiceTypeId(itemData.serviceTypeId());
            item.setQuantity(itemData.quantity() != null ? itemData.quantity() : BigDecimal.ONE);
            item.setDiscountAmount(itemData.discountAmount() != null ? itemData.discountAmount() : BigDecimal.ZERO);
            item.setTotalAmount(itemData.totalAmount() != null ? itemData.totalAmount() : BigDecimal.ZERO);
            item.setCreatedBy(user != null ? user.getId() : null);
            itemRepo.save(item);
        }

        return new EncryptedResponse(Map.of("success", 1, "message", "Billing updated"));
    }

    @PostMapping("/get-ready-to-create-bill")
    public EncryptedResponse getReadyToCreateBill(
            @Valid @RequestBody EncryptedRequest req,
            HttpServletRequest request) throws Exception {

        var body = Json.deserialize(OmniReport.class, req.data());
        User user = (User) request.getAttribute("user");

        String search = body.search();
        Long userId = user != null ? user.getId() : null;
        Long branchId = (user != null && user.getBranch() != null) ? user.getBranch().getId() : null;
        Long tenantId = (user != null && user.getTenant() != null) ? user.getTenant().getId() : null;

        if (user != null && "SUPER_ADMIN".equals(user.getRoles())) {
            tenantId = null;
        }

        // Extract sort parameters
        String sortColumn = "visitDate";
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
            } else if ("visitDate".equals(requestedColumn)) {
                sortColumn = "visitDate";
            } else if ("type".equals(requestedColumn)) {
                sortColumn = "type";
            }

            int direction = sortData.direction();
            sortDirection = (direction == 1) ? "DESC" : "ASC";
        }

        Pageable pageable = PageRequest.of(
                body.pagination().page(),
                body.pagination().size());

        var res = appointmentRepo.getReadyToCreateBillReport(
                search,
                tenantId,
                userId,
                branchId,
                sortColumn,
                sortDirection,
                pageable);

        return new EncryptedResponse(res);
    }

    @PostMapping("/list")
    public EncryptedResponse getBilledInvoices(
            @Valid @RequestBody EncryptedRequest req,
            HttpServletRequest request) throws Exception {

        var body = Json.deserialize(OmniReport.class, req.data());
        User user = (User) request.getAttribute("user");

        var custom = body.custom();
        String search = body.search();

        // Date filters
        LocalDate invoiceFrom = null;
        LocalDate invoiceTo = null;

        if (custom.get("invoiceFrom") != null) {
            String fromDate = custom.get("invoiceFrom").toString().trim();
            if (!fromDate.isEmpty() && !fromDate.equals("null")) {
                try {
                    invoiceFrom = LocalDate.parse(fromDate);
                } catch (Exception e) {
                    invoiceFrom = null;
                }
            }
        }

        if (custom.get("invoiceTo") != null) {
            String toDate = custom.get("invoiceTo").toString().trim();
            if (!toDate.isEmpty() && !toDate.equals("null")) {
                try {
                    invoiceTo = LocalDate.parse(toDate);
                } catch (Exception e) {
                    invoiceTo = null;
                }
            }
        }

        // Extract sort parameters
        String sortColumn = "createdAt";
        String sortDirection = "DESC";

        var sortData = body.sort();
        if (sortData != null) {
            String requestedColumn = sortData.column();

            if ("patientName".equals(requestedColumn)) {
                sortColumn = "patientName";
            } else if ("invoiceNo".equals(requestedColumn)) {
                sortColumn = "invoiceNo";
            } else if ("totalAmount".equals(requestedColumn)) {
                sortColumn = "totalAmount";
            } else if ("createdAt".equals(requestedColumn)) {
                sortColumn = "createdAt";
            }

            int direction = sortData.direction();
            sortDirection = (direction == 1) ? "DESC" : "ASC";
        }

        Pageable pageable = PageRequest.of(
                body.pagination().page(),
                body.pagination().size());

        Long userId = user != null ? user.getId() : null;
        Long branchId = (user != null && user.getBranch() != null) ? user.getBranch().getId() : null;
        Long tenantId = (user != null && user.getTenant() != null) ? user.getTenant().getId() : null;

        if (user != null && "SUPER_ADMIN".equals(user.getRoles())) {
            tenantId = null;
        }

        var res = invoiceRepo.getBilledInvoicesReport(
                search,
                tenantId,
                branchId,
                invoiceFrom,
                invoiceTo,
                sortColumn,
                sortDirection,
                pageable);

        return new EncryptedResponse(res);
    }

}