package org.unidoc.emr.payloads.request;

import java.util.List;
import java.util.Map;

import org.apache.commons.lang3.StringUtils;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort.Direction;
public record OmniReport(Pagination pagination, Pageable pageable, Sort sort,
    Long admissionId,
    Long appointmentId,
    String search, String startDate, String endDate, Map<String, Object> custom) {

  public OmniReport {
    pageable = sort == null ? PageRequest.of(pagination.page(), pagination.size())
        : PageRequest.of(pagination.page(), pagination.size(),
            org.springframework.data.domain.Sort.by(
                sort.direction() == 0 ? Direction.ASC : Direction.DESC,
                sort.column()));

    search = StringUtils.isNotBlank(search) ? "%" + search + "%" : null;
    startDate = StringUtils.isNotBlank(startDate) ? startDate : null;
    endDate = StringUtils.isNotBlank(endDate) ? endDate : null;

    if (custom == null) {
      custom = Map.of();
    } else {
      for (var entry : custom.entrySet()) {
        var v = entry.getValue();
        if (v == null) {
          continue;
        }
        if ((v instanceof String && StringUtils.isBlank((String) v))
            || (v instanceof List && ((List<?>) v).size() == 0)) {
          entry.setValue(null);
        }
      }
    }

  }

};
