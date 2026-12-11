import { PrismaClient } from '@prisma/client';
import { env } from '../src/config/env';
import { hashPassword } from '../src/lib/auth';

const prisma = new PrismaClient();

async function main() {
  const adminPasswordHash = await hashPassword(env.admin.password);

  await prisma.user.upsert({
    where: { email: env.admin.email },
    update: {
      name: env.admin.name,
      phone: env.admin.phone,
      passwordHash: adminPasswordHash,
      role: 'ADMIN',
      emailVerified: true,
      emailVerifiedAt: new Date(),
      accountStatus: 'ACTIVE'
    },
    create: {
      role: 'ADMIN',
      name: env.admin.name,
      email: env.admin.email,
      phone: env.admin.phone,
      passwordHash: adminPasswordHash,
      emailVerified: true,
      emailVerifiedAt: new Date(),
      accountStatus: 'ACTIVE',
      whatsappNumber: env.admin.phone
    }
  });

  const demoPasswordHash = await hashPassword('Demo1234!');

  const hospitalUser = await prisma.user.upsert({
    where: { email: 'hospital@mazezha.demo' },
    update: { emailVerified: true },
    create: {
      role: 'HOSPITAL',
      name: 'St. Gabriel Hospital',
      email: 'hospital@mazezha.demo',
      phone: '+251911000101',
      passwordHash: demoPasswordHash,
      emailVerified: true,
      emailVerifiedAt: new Date(),
      accountStatus: 'ACTIVE',
      whatsappNumber: '+251911000101'
    }
  });

  const hospital = await prisma.hospitalProfile.upsert({
    where: { userId: hospitalUser.id },
    update: {},
    create: {
      userId: hospitalUser.id,
      name: 'St. Gabriel Hospital',
      licenseNumber: 'ETH-HSP-00142',
      address: 'Bole Road, Addis Ababa',
      city: 'Addis Ababa',
      contactName: 'Dr. Dawit Bekele',
      phone: '+251911000101',
      email: 'hospital@mazezha.demo',
      verificationStatus: 'VERIFIED',
      verifiedAt: new Date()
    }
  });

  const doctorUser = await prisma.user.upsert({
    where: { email: 'doctor@mazezha.demo' },
    update: { emailVerified: true },
    create: {
      role: 'DOCTOR',
      name: 'Dr. Hana Tesfaye',
      email: 'doctor@mazezha.demo',
      phone: '+251911000103',
      passwordHash: demoPasswordHash,
      emailVerified: true,
      emailVerifiedAt: new Date(),
      accountStatus: 'ACTIVE',
      whatsappNumber: '+251911000103'
    }
  });

  const doctor = await prisma.doctorProfile.upsert({
    where: { userId: doctorUser.id },
    update: {},
    create: {
      userId: doctorUser.id,
      hospitalId: hospital.id,
      licenseNumber: 'ETH-MD-04821',
      specialty: 'General Practice',
      verificationStatus: 'VERIFIED',
      isAuthorized: true,
      verifiedAt: new Date()
    }
  });

  const pharmacyUser = await prisma.user.upsert({
    where: { email: 'pharmacy@mazezha.demo' },
    update: { emailVerified: true },
    create: {
      role: 'PHARMACY',
      name: 'Blue Nile Pharmacy',
      email: 'pharmacy@mazezha.demo',
      phone: '+251911000102',
      passwordHash: demoPasswordHash,
      emailVerified: true,
      emailVerifiedAt: new Date(),
      accountStatus: 'ACTIVE',
      whatsappNumber: '+251911000102'
    }
  });

  const pharmacy = await prisma.pharmacyProfile.upsert({
    where: { userId: pharmacyUser.id },
    update: {},
    create: {
      userId: pharmacyUser.id,
      name: 'Blue Nile Pharmacy',
      licenseNumber: 'ETH-PHM-00918',
      address: 'Bole Medhanialem, Addis Ababa',
      city: 'Addis Ababa',
      contactName: 'Tigist Alemu',
      phone: '+251911000102',
      email: 'pharmacy@mazezha.demo',
      verificationStatus: 'VERIFIED',
      verifiedAt: new Date()
    }
  });

  const patientUser = await prisma.user.upsert({
    where: { email: 'patient@mazezha.demo' },
    update: { emailVerified: true },
    create: {
      role: 'PATIENT',
      name: 'Selamawit Bekele',
      email: 'patient@mazezha.demo',
      phone: '+251911000104',
      passwordHash: demoPasswordHash,
      emailVerified: true,
      emailVerifiedAt: new Date(),
      accountStatus: 'ACTIVE',
      whatsappNumber: '+251911000104',
      whatsappOptIn: true
    }
  });

  const patient = await prisma.patientProfile.upsert({
    where: { userId: patientUser.id },
    update: {},
    create: {
      userId: patientUser.id,
      hospitalId: hospital.id,
      city: 'Addis Ababa',
      address: 'Kirkos Subcity, Addis Ababa'
    }
  });

  const invCount = await prisma.medicineInventory.count({ where: { pharmacyId: pharmacy.id } });
  if (invCount === 0) {
    await prisma.medicineInventory.createMany({
      data: [
        {
          pharmacyId: pharmacy.id,
          medicineName: 'Amoxicillin',
          genericName: 'Amoxicillin Trihydrate',
          dosageForm: 'Capsules',
          strength: '500 mg',
          quantity: 28,
          price: 185,
          currency: 'ETB',
          isAvailable: true
        },
        {
          pharmacyId: pharmacy.id,
          medicineName: 'Paracetamol',
          genericName: 'Acetaminophen',
          dosageForm: 'Tablets',
          strength: '500 mg',
          quantity: 120,
          price: 65,
          currency: 'ETB',
          isAvailable: true
        }
      ]
    });
  }

  const pharmacy2User = await prisma.user.upsert({
    where: { email: 'pharmacy2@mazezha.demo' },
    update: { emailVerified: true },
    create: {
      role: 'PHARMACY',
      name: 'Lideta Community Pharmacy',
      email: 'pharmacy2@mazezha.demo',
      phone: '+251911000106',
      passwordHash: demoPasswordHash,
      emailVerified: true,
      emailVerifiedAt: new Date(),
      accountStatus: 'ACTIVE',
      whatsappNumber: '+251911000106'
    }
  });

  const pharmacy2 = await prisma.pharmacyProfile.upsert({
    where: { userId: pharmacy2User.id },
    update: {},
    create: {
      userId: pharmacy2User.id,
      name: 'Lideta Community Pharmacy',
      licenseNumber: 'ETH-PHM-00945',
      address: 'Lideta Square, Addis Ababa',
      city: 'Addis Ababa',
      contactName: 'Mekdes Tadesse',
      phone: '+251911000106',
      email: 'pharmacy2@mazezha.demo',
      verificationStatus: 'VERIFIED',
      verifiedAt: new Date()
    }
  });

  const inv2Count = await prisma.medicineInventory.count({ where: { pharmacyId: pharmacy2.id } });
  if (inv2Count === 0) {
    await prisma.medicineInventory.createMany({
      data: [
        {
          pharmacyId: pharmacy2.id,
          medicineName: 'Amoxicillin',
          genericName: 'Amoxicillin Trihydrate',
          dosageForm: 'Capsules',
          strength: '500 mg',
          quantity: 45,
          price: 175,
          currency: 'ETB',
          isAvailable: true
        },
        {
          pharmacyId: pharmacy2.id,
          medicineName: 'Azithromycin',
          genericName: 'Azithromycin Dihydrate',
          dosageForm: 'Tablets',
          strength: '250 mg',
          quantity: 32,
          price: 290,
          currency: 'ETB',
          isAvailable: true
        }
      ]
    });
  }

  const patient2User = await prisma.user.upsert({
    where: { email: 'patient2@mazezha.demo' },
    update: { emailVerified: true },
    create: {
      role: 'PATIENT',
      name: 'Dawit Mengistu',
      email: 'patient2@mazezha.demo',
      phone: '+251911000107',
      passwordHash: demoPasswordHash,
      emailVerified: true,
      emailVerifiedAt: new Date(),
      accountStatus: 'ACTIVE',
      whatsappNumber: '+251911000107',
      whatsappOptIn: true
    }
  });

  await prisma.patientProfile.upsert({
    where: { userId: patient2User.id },
    update: {},
    create: {
      userId: patient2User.id,
      hospitalId: hospital.id,
      city: 'Addis Ababa',
      address: 'Yeka Subcity, Addis Ababa'
    }
  });

  const existingRx = await prisma.prescription.findUnique({ where: { prescriptionCode: 'RX-1048' } });
  if (!existingRx) {
    const rx = await prisma.prescription.create({
      data: {
        prescriptionCode: 'RX-1048',
        doctorId: doctor.id,
        hospitalId: hospital.id,
        patientId: patient.id,
        diagnosis: 'Upper respiratory tract infection',
        notes: 'Take after meals with water.',
        status: 'VERIFIED',
        items: {
          create: [
            {
              medicineName: 'Amoxicillin',
              strength: '500 mg',
              dosageInstructions: '1 capsule every 8 hours',
              durationDays: 7,
              quantity: 21
            }
          ]
        }
      }
    });

    await prisma.prescriptionShare.create({
      data: {
        prescriptionId: rx.id,
        patientId: patient.id,
        pharmacyId: pharmacy.id,
        status: 'AVAILABLE',
        pharmacyResponse: 'In stock and ready for pickup at Blue Nile Pharmacy.',
        verifiedAt: new Date(),
        respondedAt: new Date()
      }
    });
  }

  console.log('Mazezha database seeded successfully.');
  console.log(`Seeded Administrator: ${env.admin.email}`);
}

main()
  .catch(err => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
