package org.unidoc.emr.payloads.request;

public record CustomPagination(String search, Long limit, Long offset, Long page) {
}
