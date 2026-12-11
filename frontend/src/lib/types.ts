export type UserRole = 'HOSPITAL' | 'DOCTOR' | 'PHARMACY' | 'PATIENT' | 'ADMIN';
export type AccountStatus = 'PENDING' | 'ACTIVE' | 'SUSPENDED' | 'DEACTIVATED';
export type VerificationStatus = 'PENDING' | 'VERIFIED' | 'REJECTED';
export type PrescriptionStatus = 'PENDING' | 'VERIFIED' | 'AVAILABLE' | 'UNAVAILABLE' | 'COMPLETED';

export interface HospitalProfile {
  id: string;
  userId: string;
  name: string;
  licenseNumber: string;
  address: string;
  city: string;
  contactName: string;
  phone: string;
  email: string;
  verificationStatus: VerificationStatus;
}

export interface DoctorProfile {
  id: string;
  userId: string;
  hospitalId?: string | null;
  hospital?: { id: string; name: string } | null;
  licenseNumber: string;
  specialty: string;
  verificationStatus: VerificationStatus;
  isAuthorized: boolean;
}

export interface PharmacyProfile {
  id: string;
  userId: string;
  name: string;
  licenseNumber: string;
  address: string;
  city: string;
  contactName: string;
  phone: string;
  email: string;
  verificationStatus: VerificationStatus;
  inventory?: MedicineInventoryItem[];
}

export interface PatientProfile {
  id: string;
  userId: string;
  hospitalId?: string | null;
  address?: string | null;
  city?: string | null;
}

export interface AuthUser {
  id: string;
  role: UserRole;
  name: string;
  email: string | null;
  phone: string;
  accountStatus: AccountStatus;
  whatsappNumber?: string | null;
  whatsappOptIn?: boolean;
  notifyPrescriptionUpdates?: boolean;
  notifyAvailability?: boolean;
  notifyPickupReminders?: boolean;
  notifyAnnouncements?: boolean;
  hospitalProfile?: HospitalProfile | null;
  doctorProfile?: DoctorProfile | null;
  pharmacyProfile?: PharmacyProfile | null;
  patientProfile?: PatientProfile | null;
}

export interface MedicineInventoryItem {
  id: string;
  pharmacyId: string;
  medicineName: string;
  genericName?: string | null;
  dosageForm: string;
  strength: string;
  quantity: number;
  price: number;
  currency: string;
  isAvailable: boolean;
  pharmacy?: { id: string; name: string; city: string; address: string; phone: string };
}

export interface PrescriptionItem {
  id: string;
  medicineName: string;
  strength: string;
  dosageInstructions: string;
  durationDays: number;
  quantity: number;
}

export interface PrescriptionShare {
  id: string;
  prescriptionId: string;
  pharmacyId: string;
  status: PrescriptionStatus;
  pharmacyResponse?: string | null;
  createdAt: string;
  updatedAt: string;
  pharmacy?: { id: string; name: string; city: string; address?: string; phone?: string };
  patient?: { user: { id: string; name: string; phone: string } };
  prescription?: Prescription;
}

export interface Prescription {
  id: string;
  prescriptionCode: string;
  diagnosis?: string | null;
  notes?: string | null;
  status: PrescriptionStatus;
  attachmentId?: string | null;
  createdAt: string;
  doctor?: { user: { name: string; email?: string } };
  hospital?: { id?: string; name: string; city?: string } | null;
  patient?: { user: { id: string; name: string; phone: string } };
  items: PrescriptionItem[];
  shares?: PrescriptionShare[];
}

export interface NotificationItem {
  id: string;
  channel: 'IN_APP' | 'WHATSAPP';
  title: string;
  message: string;
  status: string;
  createdAt: string;
}
