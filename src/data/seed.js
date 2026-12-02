import { format, subDays, subMonths } from 'date-fns'
import { mockTests } from './mockTests.js'
import { mockPatients } from './mockPatients.js'
import { mockLabs, mockBranches, mockPlans, mockSubscriptions } from './mockLabs.js'
import { bookingTotal } from '../utils/format.js'

const date = (n) => format(subDays(new Date(), n), 'yyyy-MM-dd')
const doctorNames = [
  'Dr. Neha Desai',
  'Dr. Rajesh Shah',
  'Dr. Anita Rao',
  'Dr. Sameer Joshi',
  'Dr. Pooja Nair',
  'Dr. Vikram Reddy',
  'Dr. Kavita Iyer',
  'Dr. Arvind Gupta',
  'Dr. Meera Patel',
  'Dr. Kunal Kapoor',
  'Dr. Sanya Mehta',
  'Dr. Rishi Verma',
  'Dr. Asha Menon',
  'Dr. Nitin Kulkarni',
  'Dr. Divya Jain',
]
const roles = [
  'Lab Admin',
  'Receptionist',
  'Technician',
  'Pathologist',
  'Accountant',
  'Collection Staff',
]
export const staffRoles = roles

export function createSeed() {
  const tests = structuredClone(mockTests)
  const patients = structuredClone(mockPatients)
  const labs = structuredClone(mockLabs)
  const doctors = doctorNames.map((name, i) => ({
    id: `DOC-${1001 + i}`,
    name,
    qualification: i % 3 ? 'MBBS, MD' : 'MBBS, DNB',
    specialization: [
      'General Medicine',
      'Cardiology',
      'Endocrinology',
      'Pediatrics',
      'Internal Medicine',
    ][i % 5],
    phone: `+91 90004 ${10000 + i}`,
    email: `doctor.${i + 1}@clinic.example`,
    clinic: ['Harmony Clinic', 'Lotus Care', 'Wellness Centre', 'LifeCare Clinic'][i % 4],
    city: 'Mumbai',
    status: 'Active',
    date: date(i * 5),
  }))
  const staff = Array.from({ length: 10 }, (_, i) => ({
    id: `EMP-${1001 + i}`,
    name: [
      'Dr. Arjun Mehta',
      'Anjali Sharma',
      'Ravi Kumar',
      'Dr. Neha Desai',
      'Suresh Patel',
      'Deepa Nair',
      'Amit Joshi',
      'Nisha Rao',
      'Kiran Shah',
      'Sunita Reddy',
    ][i],
    email: `staff.${i + 1}@citylab.example`,
    phone: `+91 90005 ${10000 + i}`,
    role: roles[i % 6],
    department: [
      'Administration',
      'Front Office',
      'Hematology',
      'Pathology',
      'Finance',
      'Sample Collection',
    ][i % 6],
    date: date(120 + i * 7),
    status: 'Active',
  }))
  const bookings = Array.from({ length: 50 }, (_, i) => {
    const testIds = [tests[i % 20].id, ...(i % 3 === 0 ? [tests[(i + 5) % 20].id] : [])]
    const pricing = bookingTotal(testIds, tests, i % 4 === 0 ? 50 : 0)
    const status =
      i < 21
        ? 'Completed'
        : i < 35
          ? 'Processing'
          : i < 43
            ? 'Sample Collected'
            : i === 48
              ? 'Cancelled'
              : 'Booked'
    const bookingDate = date(i < 12 ? 0 : i < 20 ? 1 : (i - 20) % 14)
    if (patients[i].date > bookingDate) patients[i].date = bookingDate
    return {
      id: `BK-${1001 + i}`,
      patientId: patients[i].id,
      doctorId: doctors[i % 15].id,
      testIds,
      ...pricing,
      date: bookingDate,
      collectionDate: bookingDate,
      collectionTime: `${String(8 + (i % 3)).padStart(2, '0')}:00`,
      collectionType: i % 5 ? 'In laboratory' : 'Home collection',
      paymentStatus: i % 4 === 0 ? 'Pending' : i % 7 === 0 ? 'Partial' : 'Paid',
      status,
      notes: '',
      gst: 0,
    }
  })
  const stages = ['Pending Collection', 'Collected', 'Received', 'Processing', 'Completed']
  const samples = bookings.map((booking, i) => {
    const status =
      i < 21
        ? 'Completed'
        : i < 35
          ? 'Processing'
          : i < 40
            ? 'Received'
            : i < 43
              ? 'Collected'
              : i === 48
                ? 'Rejected'
                : 'Pending Collection'
    const step = status === 'Rejected' ? 0 : stages.indexOf(status)
    return {
      id: `SMP-${1001 + i}`,
      bookingId: booking.id,
      patientId: booking.patientId,
      sampleType: tests.find((t) => t.id === booking.testIds[0]).sampleType,
      barcode: `PL${String(100001 + i)}`,
      date: booking.date,
      time: booking.collectionTime,
      collectedBy: 'EMP-1006',
      status,
      history: [
        ...stages.slice(0, step + 1).map((s, j) => ({
          status: s,
          date: `${booking.date}T${String(7 + (i % 3) + j).padStart(2, '0')}:00:00`,
          by: 'Deepa Nair',
        })),
        ...(status === 'Rejected'
          ? [{ status, date: `${booking.date}T10:00:00`, by: 'Deepa Nair' }]
          : []),
      ],
    }
  })
  const reports = bookings.slice(0, 40).map((booking, i) => {
    const status =
      i < 12
        ? 'Delivered'
        : i < 21
          ? 'Approved'
          : i < 31
            ? 'Pending Verification'
            : i < 36
              ? 'Processing'
              : 'Draft'
    const results = booking.testIds.flatMap((id) =>
      tests
        .find((t) => t.id === id)
        .parameters.map((p, j) => ({
          ...p,
          testId: id,
          value:
            p.resultType === 'Text'
              ? p.normal
              : Number((((p.min + p.max) / 2) * (i % 9 === 0 && j === 0 ? 1.8 : 1)).toFixed(2)),
        })),
    )
    return {
      id: `RPT-${1001 + i}`,
      patientId: booking.patientId,
      bookingId: booking.id,
      sampleId: samples[i].id,
      date: booking.date,
      pathologistId: 'EMP-1004',
      status,
      results,
      observations: 'Illustrative values for demonstration only.',
      remarks: 'DEMO DATA — not valid for medical diagnosis.',
      history: [
        { status: 'Draft', date: `${booking.date}T09:00:00`, by: 'Ravi Kumar' },
        ...(status !== 'Draft'
          ? [
              {
                status,
                date: `${booking.date}T12:30:00`,
                by:
                  status === 'Approved' || status === 'Delivered'
                    ? 'Dr. Neha Desai (demo)'
                    : 'Ravi Kumar',
              },
            ]
          : []),
      ],
    }
  })
  const invoices = bookings.slice(0, 30).map((b, i) => ({
    id: `INV-${1001 + i}`,
    bookingId: b.id,
    patientId: b.patientId,
    testIds: b.testIds,
    lineItems: b.testIds.map((id) => {
      const t = tests.find((t) => t.id === id)
      return { id, name: t.name, price: t.price }
    }),
    subtotal: b.subtotal,
    discount: b.discount,
    gst: 0,
    tax: 0,
    total: b.total,
    paid:
      b.paymentStatus === 'Paid'
        ? b.total
        : b.paymentStatus === 'Partial'
          ? Math.floor(b.total / 2)
          : 0,
    paymentMethod: ['UPI', 'Cash', 'Card', 'Bank Transfer'][i % 4],
    status: b.paymentStatus,
    date: b.date,
  }))
  const payments = Array.from({ length: 24 }, (_, i) => ({
    id: `TXN-${1001 + i}`,
    invoiceId: `SAAS-${2001 + i}`,
    labId: labs[i % 4].id,
    plan: labs[i % 4].plan,
    amount: [3499, 7999, 1499, 3499][i % 4],
    paymentMethod: ['UPI', 'Card', 'Bank Transfer'][i % 3],
    status: i % 7 === 0 ? 'Pending' : i === 9 ? 'Failed' : 'Paid',
    date: i < 12 ? date(i * 2) : format(subMonths(new Date(), 1 + (i % 5)), 'yyyy-MM-dd'),
  }))
  return {
    version: 1,
    labs,
    branches: structuredClone(mockBranches),
    plans: structuredClone(mockPlans),
    subscriptions: structuredClone(mockSubscriptions),
    patients,
    tests,
    bookings,
    samples,
    reports,
    invoices,
    doctors,
    staff,
    payments,
    referrals: bookings
      .filter((_, i) => i % 3 === 0)
      .map((b, i) => ({
        id: `REF-${1001 + i}`,
        doctorId: b.doctorId,
        patientId: b.patientId,
        bookingId: b.id,
        date: b.date,
        commission: Math.round(b.total * 0.1),
        status: i % 3 ? 'Paid' : 'Pending',
      })),
    inventory: [
      'EDTA Collection Tubes',
      'Sterile Urine Containers',
      'Latex-free Gloves',
      'Serum Collection Tubes',
      'CBC Reagent Kit',
      'Microscope Slides',
      'Alcohol Swabs',
      'Fluoride Tubes',
    ].map((name, i) => ({
      id: `ITM-${1001 + i}`,
      name,
      category: i === 4 ? 'Reagents' : 'Consumables',
      quantity: [450, 200, 38, 320, 12, 600, 900, 65][i],
      unit: i === 4 ? 'kits' : 'pieces',
      reorderLevel: i === 4 ? 20 : 100,
      supplier: 'MedSupply Demo',
      date: date(i),
      expiry: format(subDays(new Date(), -100 - i * 10), 'yyyy-MM-dd'),
      status: [2, 4, 7].includes(i) ? 'Low Stock' : 'In Stock',
    })),
    centres: [
      'Andheri Collection Centre',
      'Bandra Collection Centre',
      'Powai Collection Centre',
    ].map((name, i) => ({
      id: `CC-${1001 + i}`,
      name,
      address: `${20 + i}, MG Road`,
      city: 'Mumbai',
      manager: ['Deepa Nair', 'Amit Joshi', 'Nisha Rao'][i],
      phone: `+91 90006 1000${i}`,
      status: 'Active',
      date: date(60 + i),
    })),
    users: labs.map((lab, i) => ({
      id: `USR-${1001 + i}`,
      name: lab.owner,
      email: lab.email,
      labId: lab.id,
      role: 'Lab Admin',
      date: lab.date,
      status: lab.status,
    })),
    demoRequests: ['CarePlus Diagnostics', 'Horizon Pathology', 'Medica Lab'].map((name, i) => ({
      id: `DEMO-${1001 + i}`,
      name,
      contact: ['Anil Verma', 'Shreya Rao', 'Dev Patel'][i],
      email: `enquiry.${i}@lab.example`,
      phone: `+91 90007 1000${i}`,
      city: ['Delhi', 'Pune', 'Chennai'][i],
      date: date(i),
      status: ['New', 'Contacted', 'Scheduled'][i],
      notes: 'Interested in the Professional plan.',
    })),
    tickets: [
      {
        id: 'TKT-1001',
        labId: 'LAB-1001',
        subject: 'Help customizing report header',
        priority: 'Medium',
        status: 'Open',
        date: date(0),
        notes: 'Please help us update the fictional laboratory address.',
      },
      {
        id: 'TKT-1002',
        labId: 'LAB-1002',
        subject: 'Add a new collection branch',
        priority: 'Low',
        status: 'In Progress',
        date: date(1),
        notes: 'We are adding a new demo branch.',
      },
      {
        id: 'TKT-1003',
        labId: 'LAB-1003',
        subject: 'Invoice export question',
        priority: 'High',
        status: 'Resolved',
        date: date(3),
        notes: 'CSV exports are available on all transaction tables.',
      },
    ],
    notifications: [
      {
        id: 'NTF-1001',
        title: 'Reports ready for verification',
        message: 'Review the reports awaiting a demo pathologist’s approval.',
        type: 'Reports',
        date: date(0),
        read: false,
        scope: 'admin',
        link: '/admin/reports',
      },
      {
        id: 'NTF-1002',
        title: 'Inventory needs attention',
        message: 'Three items are below their reorder level.',
        type: 'Inventory',
        date: date(0),
        read: false,
        scope: 'admin',
        link: '/admin/inventory',
      },
      {
        id: 'NTF-1003',
        title: 'A productive day at the lab',
        message: 'Your latest bookings are ready to review.',
        type: 'Bookings',
        date: date(1),
        read: false,
        scope: 'admin',
        link: '/admin/bookings',
      },
      {
        id: 'NTF-1004',
        title: 'Subscription renewal reminder',
        message: 'Review upcoming laboratory renewals.',
        type: 'Subscriptions',
        date: date(0),
        read: false,
        scope: 'super-admin',
        link: '/super-admin/subscriptions',
      },
      {
        id: 'NTF-1005',
        title: 'New demo requests',
        message: 'Three laboratories are interested in Plabs.',
        type: 'Platform',
        date: date(0),
        read: false,
        scope: 'super-admin',
        link: '/super-admin/demo-requests',
      },
    ],
    activity: [
      {
        id: 'ACT-1001',
        title: 'Priya Patel registered as a patient',
        detail: 'Patient registration',
        date: `${date(0)}T10:42:00`,
        type: 'patient',
        by: 'Anjali Sharma',
      },
      {
        id: 'ACT-1002',
        title: 'CBC report approved by Dr. Neha Desai',
        detail: 'Report approval · Demo',
        date: `${date(0)}T10:30:00`,
        type: 'report',
        by: 'Dr. Neha Desai',
      },
      {
        id: 'ACT-1003',
        title: 'Payment received for INV-1002',
        detail: 'Billing & payments',
        date: `${date(0)}T10:16:00`,
        type: 'payment',
        by: 'Suresh Patel',
      },
      {
        id: 'ACT-1004',
        title: 'City Pathology Lab renewed Professional',
        detail: 'Platform subscription',
        date: `${date(0)}T09:50:00`,
        type: 'platform',
        by: 'Platform Admin',
      },
    ],
    settings: {
      name: 'City Pathology Lab',
      address: '24, Health Avenue, Andheri West, Mumbai, Maharashtra 400058',
      phone: '+91 90000 00000',
      email: 'hello@citylab.example',
      registration: 'DEMO-MH-2026-001',
      currency: 'INR',
      reportFooter: 'DEMO DATA — not valid for medical diagnosis.',
      emailNotifications: true,
      lowStockAlerts: true,
      bookingReminders: true,
      platformName: 'Plabs',
      gst: 0,
    },
  }
}
