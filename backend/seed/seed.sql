-- ============================================================
-- Seed data for GWRT
-- NOTE: demo user accounts are seeded separately by src/config/runSeed.js
-- (which runs BEFORE this file) because their password hashes must be
-- generated with real bcrypt at seed-time, not hardcoded here.
-- ============================================================

INSERT INTO locations (county, sub_county, ward, village) VALUES
    ('Garissa', 'Garissa Township', 'Waberi', 'Waberi Centre'),
    ('Garissa', 'Garissa Township', 'Galbet', 'Galbet Village'),
    ('Garissa', 'Balambala', 'Balambala', 'Balambala Centre'),
    ('Garissa', 'Dadaab', 'Dadaab', 'Dadaab Town'),
    ('Garissa', 'Fafi', 'Bura', 'Bura Village'),
    ('Garissa', 'Ijara', 'Ijara', 'Ijara Centre');

INSERT INTO water_points (name, location_id, latitude, longitude, type, status, water_level_percent, capacity_liters, current_availability, owner, description, created_by) VALUES
('Waberi Borehole 1', 1, -0.4536, 39.6461, 'Borehole', 'Functional', 85, 50000, 'Available', 'County Government', 'Main community borehole serving Waberi ward.', (SELECT user_id FROM users WHERE email='admin@gwrt.go.ke')),
('Galbet Water Kiosk', 2, -0.4601, 39.6522, 'Water Kiosk', 'Functional', 60, 10000, 'Available', 'NGO - WaterAid', 'Kiosk providing metered water to residents.', (SELECT user_id FROM users WHERE email='admin@gwrt.go.ke')),
('Balambala Water Pan', 3, -0.6833, 39.9667, 'Water Pan', 'Dry', 5, 200000, 'Unavailable', 'County Government', 'Seasonal water pan, currently dry due to drought.', (SELECT user_id FROM users WHERE email='admin@gwrt.go.ke')),
('Dadaab Pipeline Point', 4, 0.0500, 40.3167, 'Pipeline', 'Damaged', 0, 30000, 'Unavailable', 'UNHCR', 'Pipeline damaged, awaiting repair.', (SELECT user_id FROM users WHERE email='admin@gwrt.go.ke')),
('Bura River Point', 5, -0.9500, 40.1167, 'River', 'Functional', 70, NULL, 'Available', 'Community', 'Seasonal river access point.', (SELECT user_id FROM users WHERE email='admin@gwrt.go.ke'));

INSERT INTO announcements (title, content, created_by) VALUES
('Welcome to GWRT', 'The Garissa Water Resource Tracker is now live for public use.', (SELECT user_id FROM users WHERE email='admin@gwrt.go.ke'));
