-- Create templates table with versioning support
CREATE TABLE IF NOT EXISTS templates (
    id BIGSERIAL PRIMARY KEY NOT NULL,
    template_name VARCHAR(255) NOT NULL,
    template_description TEXT,
    template_type VARCHAR(100) NOT NULL,
    template_content JSONB,
    groups JSONB,
    version_history JSONB,
    status VARCHAR(50) NOT NULL,
    tenant_id BIGINT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by BIGINT NOT NULL,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_by BIGINT NOT NULL
);

-- Create indexes for better query performance
CREATE INDEX idx_templates_tenant_id ON templates(tenant_id);
CREATE INDEX idx_templates_status ON templates(status);
CREATE INDEX idx_templates_tenant_status ON templates(tenant_id, status);
CREATE INDEX idx_templates_template_type ON templates(template_type);

-- Add comment to table
COMMENT ON TABLE templates IS 'Stores clinical templates with versioning and tenant isolation';
