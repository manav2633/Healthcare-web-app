package org.unidoc.emr.payloads.request;

import java.util.Map;

public record Filter(Map<String, Object> filter) {

  public void setBlankToNull() {
    if (filter != null)
      for (Map.Entry<String, Object> entry : filter.entrySet()) {
        Object value = entry.getValue();
        if (value != null && value instanceof String && ((String) value).isBlank()) {
          filter.put(entry.getKey(), null);
        }
      }
  }
}
