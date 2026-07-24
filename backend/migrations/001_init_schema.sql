-- ============================================================
-- Garissa Water Resource Tracker (GWRT) - Database Schema
-- PostgreSQL
-- ============================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ------------------------------------------------------------
-- ROLES
-- ------------------------------------------------------------
CREATE TABLE roles (
    role_id         SERIAL PRIMARY KEY,
    role_name       VARCHAR(30) NOT NULL UNIQUE, -- admin, field_officer, public_user
    description     TEXT
);

INSERT INTO roles (role_name, description) VALUES
    ('admin', 'System administrator with full access'),
    ('field_officer', 'Field staff who update water point status and maintenance'),
    ('public_user', 'General public who report issues and view information');

-- ------------------------------------------------------------
-- LOCATIONS (administrative hierarchy for Garissa County)
-- ------------------------------------------------------------
CREATE TABLE locations (
    location_id     SERIAL PRIMARY KEY,
    county          VARCHAR(100) NOT NULL DEFAULT 'Garissa',
    sub_county      VARCHAR(100) NOT NULL,
    ward            VARCHAR(100) NOT NULL,
    village         VARCHAR(100),
    UNIQUE (sub_county, ward, village)
);

-- ------------------------------------------------------------
-- USERS
-- ------------------------------------------------------------
CREATE TABLE users (
    user_id             UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    full_name           VARCHAR(150) NOT NULL,
    email               VARCHAR(150) NOT NULL UNIQUE,
    phone               VARCHAR(20) UNIQUE,
    password_hash       VARCHAR(255) NOT NULL,
    role_id             INTEGER NOT NULL REFERENCES roles(role_id),
    is_active           BOOLEAN NOT NULL DEFAULT TRUE,
    is_approved         BOOLEAN NOT NULL DEFAULT FALSE, -- admin/field officer require approval
    is_email_verified   BOOLEAN NOT NULL DEFAULT FALSE,
    profile_image_url   TEXT,
    reset_password_token        VARCHAR(255),
    reset_password_expires      TIMESTAMPTZ,
    email_verification_token    VARCHAR(255),
    last_login_at       TIMESTAMPTZ,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_users_role ON users(role_id);
CREATE INDEX idx_users_email ON users(email);

-- ------------------------------------------------------------
-- WATER POINTS
-- ------------------------------------------------------------
CREATE TYPE water_point_type AS ENUM
    ('Borehole', 'Well', 'Dam', 'River', 'Pipeline', 'Water Kiosk', 'Water Pan');

CREATE TYPE water_point_status AS ENUM
    ('Functional', 'Dry', 'Damaged', 'Under Maintenance');

CREATE TABLE water_points (
    water_point_id      UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name                 VARCHAR(150) NOT NULL,
    location_id           INTEGER NOT NULL REFERENCES locations(location_id),
    latitude              DECIMAL(10, 7) NOT NULL,
    longitude             DECIMAL(10, 7) NOT NULL,
    type                  water_point_type NOT NULL,
    status                water_point_status NOT NULL DEFAULT 'Functional',
    water_level_percent   SMALLINT CHECK (water_level_percent BETWEEN 0 AND 100),
    capacity_liters       NUMERIC(12,2),
    current_availability  VARCHAR(50), -- e.g. Available, Low, Unavailable
    owner                 VARCHAR(150), -- e.g. County Government, NGO, Community
    description           TEXT,
    assigned_officer_id   UUID REFERENCES users(user_id) ON DELETE SET NULL,
    created_by             UUID REFERENCES users(user_id),
    created_at             TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at             TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_wp_location ON water_points(location_id);
CREATE INDEX idx_wp_status ON water_points(status);
CREATE INDEX idx_wp_type ON water_points(type);
CREATE INDEX idx_wp_officer ON water_points(assigned_officer_id);
CREATE INDEX idx_wp_geo ON water_points(latitude, longitude);

-- ------------------------------------------------------------
-- IMAGES (polymorphic: attach to water points or complaints)
-- ------------------------------------------------------------
CREATE TABLE images (
    image_id        UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    entity_type     VARCHAR(30) NOT NULL, -- 'water_point' | 'complaint' | 'maintenance' | 'user'
    entity_id       UUID NOT NULL,
    file_url        TEXT NOT NULL,
    uploaded_by     UUID REFERENCES users(user_id),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_images_entity ON images(entity_type, entity_id);

-- ------------------------------------------------------------
-- COMPLAINTS / REPORTS FROM PUBLIC
-- ------------------------------------------------------------
CREATE TYPE complaint_type AS ENUM
    ('Broken Pump', 'No Water', 'Dirty Water', 'Leakage', 'Low Pressure', 'Illegal Connection', 'Other');

CREATE TYPE complaint_status AS ENUM
    ('Pending', 'In Progress', 'Resolved', 'Rejected');

CREATE TABLE complaints (
    complaint_id       UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    reference_number    VARCHAR(20) NOT NULL UNIQUE,
    reporter_id          UUID NOT NULL REFERENCES users(user_id),
    water_point_id       UUID REFERENCES water_points(water_point_id) ON DELETE SET NULL,
    type                 complaint_type NOT NULL,
    description          TEXT NOT NULL,
    location_id           INTEGER REFERENCES locations(location_id),
    latitude              DECIMAL(10,7),
    longitude             DECIMAL(10,7),
    status                complaint_status NOT NULL DEFAULT 'Pending',
    assigned_officer_id   UUID REFERENCES users(user_id) ON DELETE SET NULL,
    resolution_notes      TEXT,
    resolved_at            TIMESTAMPTZ,
    created_at             TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at             TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_complaints_status ON complaints(status);
CREATE INDEX idx_complaints_reporter ON complaints(reporter_id);
CREATE INDEX idx_complaints_officer ON complaints(assigned_officer_id);
CREATE INDEX idx_complaints_wp ON complaints(water_point_id);

-- Auto-generate reference numbers like GWRT-2026-000001
CREATE SEQUENCE complaint_ref_seq START 1;

CREATE OR REPLACE FUNCTION generate_complaint_reference()
RETURNS TRIGGER AS $$
BEGIN
    NEW.reference_number := 'GWRT-' || TO_CHAR(NOW(), 'YYYY') || '-' ||
                             LPAD(NEXTVAL('complaint_ref_seq')::TEXT, 6, '0');
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_complaint_reference
BEFORE INSERT ON complaints
FOR EACH ROW
WHEN (NEW.reference_number IS NULL)
EXECUTE FUNCTION generate_complaint_reference();

-- ------------------------------------------------------------
-- MAINTENANCE RECORDS
-- ------------------------------------------------------------
CREATE TYPE maintenance_status AS ENUM ('Scheduled', 'In Progress', 'Completed', 'Cancelled');

CREATE TABLE maintenance (
    maintenance_id      UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    water_point_id        UUID NOT NULL REFERENCES water_points(water_point_id) ON DELETE CASCADE,
    performed_by            UUID REFERENCES users(user_id),
    complaint_id            UUID REFERENCES complaints(complaint_id) ON DELETE SET NULL,
    status                   maintenance_status NOT NULL DEFAULT 'Scheduled',
    description              TEXT NOT NULL,
    cost                     NUMERIC(12,2),
    scheduled_date            DATE,
    completed_date            DATE,
    created_at                TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at                TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_maintenance_wp ON maintenance(water_point_id);
CREATE INDEX idx_maintenance_status ON maintenance(status);

-- ------------------------------------------------------------
-- NOTIFICATIONS
-- ------------------------------------------------------------
CREATE TABLE notifications (
    notification_id   UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id             UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    title               VARCHAR(150) NOT NULL,
    message             TEXT NOT NULL,
    type                VARCHAR(30) NOT NULL DEFAULT 'info', -- info, warning, success, error
    is_read             BOOLEAN NOT NULL DEFAULT FALSE,
    related_entity_type VARCHAR(30),
    related_entity_id   UUID,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_notifications_user ON notifications(user_id, is_read);

-- ------------------------------------------------------------
-- ANNOUNCEMENTS
-- ------------------------------------------------------------
CREATE TABLE announcements (
    announcement_id  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title             VARCHAR(200) NOT NULL,
    content           TEXT NOT NULL,
    created_by         UUID REFERENCES users(user_id),
    is_active          BOOLEAN NOT NULL DEFAULT TRUE,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ------------------------------------------------------------
-- REPORTS (generated report metadata / export log)
-- ------------------------------------------------------------
CREATE TABLE reports (
    report_id     UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    generated_by    UUID REFERENCES users(user_id),
    report_type     VARCHAR(30) NOT NULL, -- daily, weekly, monthly, yearly, water_usage, complaint, maintenance
    format          VARCHAR(10) NOT NULL, -- pdf, excel, csv
    file_url        TEXT,
    parameters      JSONB,
    created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ------------------------------------------------------------
-- AUDIT LOGS
-- ------------------------------------------------------------
CREATE TABLE audit_logs (
    audit_id      UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id         UUID REFERENCES users(user_id) ON DELETE SET NULL,
    action           VARCHAR(100) NOT NULL, -- e.g. 'CREATE_WATER_POINT', 'LOGIN', 'DELETE_USER'
    entity_type      VARCHAR(30),
    entity_id        UUID,
    details          JSONB,
    ip_address        VARCHAR(45),
    created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_audit_user ON audit_logs(user_id);
CREATE INDEX idx_audit_action ON audit_logs(action);

-- ------------------------------------------------------------
-- updated_at auto-touch trigger (generic)
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION touch_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_users_updated BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION touch_updated_at();
CREATE TRIGGER trg_wp_updated BEFORE UPDATE ON water_points FOR EACH ROW EXECUTE FUNCTION touch_updated_at();
CREATE TRIGGER trg_complaints_updated BEFORE UPDATE ON complaints FOR EACH ROW EXECUTE FUNCTION touch_updated_at();
CREATE TRIGGER trg_maintenance_updated BEFORE UPDATE ON maintenance FOR EACH ROW EXECUTE FUNCTION touch_updated_at();
CREATE TRIGGER trg_announcements_updated BEFORE UPDATE ON announcements FOR EACH ROW EXECUTE FUNCTION touch_updated_at();
