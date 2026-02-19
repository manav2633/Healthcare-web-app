package org.unidoc.emr.repositories;

import org.springframework.data.repository.CrudRepository;
import org.unidoc.emr.models.InvoiceItem;

import java.util.List;

public interface InvoiceItemRepository extends CrudRepository<InvoiceItem, Long> {
    List<InvoiceItem> findByInvoiceId(Long invoiceId);
}