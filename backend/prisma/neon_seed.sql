-- Idempotent seed SQL for Neon SQL Editor (works over HTTPS when port 5432 is blocked locally)
-- Passwords:
--   Admin: ChangeMeAdmin123!
--   Demo accounts: Demo1234!

INSERT INTO "User" ("id", "role", "name", "email", "phone", "passwordHash", "emailVerified", "emailVerifiedAt", "accountStatus", "whatsappNumber", "whatsappOptIn", "createdAt", "updatedAt")
VALUES
  ('seed_admin_1', 'ADMIN', 'Mazezha Administrator', 'admin@mazezha.local', '+251911000105', '$2a$12$Kq2C1gHADMuB.JaFwBBTc.PIzzHQw1Qm1MDIo4A0DcPJKWalnOeJG', true, NOW(), 'ACTIVE', '+251911000105', false, NOW(), NOW()),
  ('seed_hosp_1', 'HOSPITAL', 'St. Gabriel Hospital', 'hospital@mazezha.demo', '+251911000101', '$2a$12$Qt9JgKz7LA9i3iSCc88MDu8emvEFY2BEHF/yzFLa5FXU7W7ny9hgq', true, NOW(), 'ACTIVE', '+251911000101', false, NOW(), NOW()),
  ('seed_doc_1', 'DOCTOR', 'Dr. Hana Tesfaye', 'doctor@mazezha.demo', '+251911000103', '$2a$12$Qt9JgKz7LA9i3iSCc88MDu8emvEFY2BEHF/yzFLa5FXU7W7ny9hgq', true, NOW(), 'ACTIVE', '+251911000103', false, NOW(), NOW()),
  ('seed_pharm_1', 'PHARMACY', 'Blue Nile Pharmacy', 'pharmacy@mazezha.demo', '+251911000102', '$2a$12$Qt9JgKz7LA9i3iSCc88MDu8emvEFY2BEHF/yzFLa5FXU7W7ny9hgq', true, NOW(), 'ACTIVE', '+251911000102', false, NOW(), NOW()),
  ('seed_pharm_2', 'PHARMACY', 'Lideta Community Pharmacy', 'pharmacy2@mazezha.demo', '+251911000106', '$2a$12$Qt9JgKz7LA9i3iSCc88MDu8emvEFY2BEHF/yzFLa5FXU7W7ny9hgq', true, NOW(), 'ACTIVE', '+251911000106', false, NOW(), NOW()),
  ('seed_pat_1', 'PATIENT', 'Selamawit Bekele', 'patient@mazezha.demo', '+251911000104', '$2a$12$Qt9JgKz7LA9i3iSCc88MDu8emvEFY2BEHF/yzFLa5FXU7W7ny9hgq', true, NOW(), 'ACTIVE', '+251911000104', true, NOW(), NOW()),
  ('seed_pat_2', 'PATIENT', 'Dawit Mengistu', 'patient2@mazezha.demo', '+251911000107', '$2a$12$Qt9JgKz7LA9i3iSCc88MDu8emvEFY2BEHF/yzFLa5FXU7W7ny9hgq', true, NOW(), 'ACTIVE', '+251911000107', true, NOW(), NOW())
ON CONFLICT ("email") DO NOTHING;

INSERT INTO "HospitalProfile" ("id", "userId", "name", "licenseNumber", "address", "city", "contactName", "phone", "email", "verificationStatus", "verifiedAt", "createdAt", "updatedAt")
VALUES
  ('seed_hosp_prof_1', 'seed_hosp_1', 'St. Gabriel Hospital', 'ETH-HSP-00142', 'Bole Road, Addis Ababa', 'Addis Ababa', 'Dr. Dawit Bekele', '+251911000101', 'hospital@mazezha.demo', 'VERIFIED', NOW(), NOW(), NOW())
ON CONFLICT ("userId") DO NOTHING;

INSERT INTO "DoctorProfile" ("id", "userId", "hospitalId", "licenseNumber", "specialty", "verificationStatus", "isAuthorized", "verifiedAt", "createdAt", "updatedAt")
VALUES
  ('seed_doc_prof_1', 'seed_doc_1', 'seed_hosp_prof_1', 'ETH-MD-04821', 'General Practice', 'VERIFIED', true, NOW(), NOW(), NOW())
ON CONFLICT ("userId") DO NOTHING;

INSERT INTO "PharmacyProfile" ("id", "userId", "name", "licenseNumber", "address", "city", "contactName", "phone", "email", "verificationStatus", "verifiedAt", "createdAt", "updatedAt")
VALUES
  ('seed_pharm_prof_1', 'seed_pharm_1', 'Blue Nile Pharmacy', 'ETH-PHM-00918', 'Bole Medhanialem, Addis Ababa', 'Addis Ababa', 'Tigist Alemu', '+251911000102', 'pharmacy@mazezha.demo', 'VERIFIED', NOW(), NOW(), NOW()),
  ('seed_pharm_prof_2', 'seed_pharm_2', 'Lideta Community Pharmacy', 'ETH-PHM-00945', 'Lideta Square, Addis Ababa', 'Addis Ababa', 'Mekdes Tadesse', '+251911000106', 'pharmacy2@mazezha.demo', 'VERIFIED', NOW(), NOW(), NOW())
ON CONFLICT ("userId") DO NOTHING;

INSERT INTO "PatientProfile" ("id", "userId", "hospitalId", "address", "city", "createdAt", "updatedAt")
VALUES
  ('seed_pat_prof_1', 'seed_pat_1', 'seed_hosp_prof_1', 'Kirkos Subcity, Addis Ababa', 'Addis Ababa', NOW(), NOW()),
  ('seed_pat_prof_2', 'seed_pat_2', 'seed_hosp_prof_1', 'Yeka Subcity, Addis Ababa', 'Addis Ababa', NOW(), NOW())
ON CONFLICT ("userId") DO NOTHING;

INSERT INTO "MedicineInventory" ("id", "pharmacyId", "medicineName", "genericName", "dosageForm", "strength", "quantity", "price", "currency", "isAvailable", "createdAt", "updatedAt")
VALUES
  ('seed_inv_1', 'seed_pharm_prof_1', 'Amoxicillin', 'Amoxicillin Trihydrate', 'Capsules', '500 mg', 28, 185, 'ETB', true, NOW(), NOW()),
  ('seed_inv_2', 'seed_pharm_prof_1', 'Paracetamol', 'Acetaminophen', 'Tablets', '500 mg', 120, 65, 'ETB', true, NOW(), NOW()),
  ('seed_inv_3', 'seed_pharm_prof_2', 'Amoxicillin', 'Amoxicillin Trihydrate', 'Capsules', '500 mg', 45, 175, 'ETB', true, NOW(), NOW()),
  ('seed_inv_4', 'seed_pharm_prof_2', 'Azithromycin', 'Azithromycin Dihydrate', 'Tablets', '250 mg', 32, 290, 'ETB', true, NOW(), NOW())
ON CONFLICT ("id") DO NOTHING;
