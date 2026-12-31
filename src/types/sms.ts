export type UserRole =
  | 'super_admin'
  | 'admin'
  | 'accountant'
  | 'teacher'
  | 'student'
  | 'parent';

export interface AppUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatar?: string;
  linkedTeacherId?: string;
  linkedStudentId?: string;
  linkedGuardianId?: string;
}

export interface AcademicSession {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  isCurrent: boolean;
}

export interface Department {
  id: string;
  name: string;
  code: string;
  headTeacherId?: string;
}

export interface SchoolClass {
  id: string;
  name: string;
  numericLevel: number;
  departmentId: string;
  monthlyFee: number;
}

export interface Section {
  id: string;
  classId: string;
  name: string;
  capacity: number;
  classTeacherId?: string;
  roomId?: string;
}

export interface Subject {
  id: string;
  name: string;
  code: string;
  classId: string;
  type: 'Theory' | 'Practical' | 'Combined';
  fullMarks: number;
  passMarks: number;
  writtenMax: number;
  mcqMax: number;
  practicalMax: number;
}

export interface Room {
  id: string;
  name: string;
  building: string;
  capacity: number;
  type: 'Classroom' | 'Lab' | 'Hall' | 'Library';
}

export interface Guardian {
  id: string;
  name: string;
  relation: 'Father' | 'Mother' | 'Guardian';
  phone: string;
  email: string;
  occupation: string;
  address: string;
}

export interface StudentDocument {
  id: string;
  title: string;
  category: 'Birth Certificate' | 'Transfer Certificate' | 'ID Proof' | 'Medical' | 'Other';
  fileName: string;
  uploadedAt: string;
  dataUrl?: string;
}

export interface Student {
  id: string;
  studentCode: string; // WK-2026-0001
  admissionNumber: string; // ADM-2026-001
  admissionDate: string;
  rollNumber: number;
  firstName: string;
  lastName: string;
  gender: 'Male' | 'Female' | 'Other';
  dob: string;
  bloodGroup: string;
  phone: string;
  email: string;
  address: string;
  previousSchool: string;
  emergencyContact: string;
  photo?: string;
  sessionId: string;
  classId: string;
  sectionId: string;
  guardianId: string;
  status: 'active' | 'inactive' | 'graduated' | 'transferred';
  scholarshipPercent: number;
  documents: StudentDocument[];
  createdAt: string;
}

export interface Teacher {
  id: string;
  employeeCode: string;
  name: string;
  email: string;
  phone: string;
  gender: 'Male' | 'Female' | 'Other';
  designation: string;
  departmentId: string;
  qualification: string;
  joiningDate: string;
  salary: number;
  address: string;
  photo?: string;
  assignedClassIds: string[];
  assignedSubjectIds: string[];
  accountEmail: string;
  status: 'active' | 'inactive';
}

export type AttendanceStatus = 'present' | 'absent' | 'late' | 'leave';

export interface AttendanceRecord {
  id: string;
  studentId: string;
  classId: string;
  sectionId: string;
  date: string; // YYYY-MM-DD
  status: AttendanceStatus;
  remarks?: string;
  markedByUserId: string;
  updatedAt: string;
}

export interface TeacherAttendanceRecord {
  id: string;
  teacherId: string;
  date: string;
  status: AttendanceStatus;
  remarks?: string;
  markedByUserId: string;
}

export type FeeCategory =
  | 'Admission Fee'
  | 'Monthly Tuition Fee'
  | 'Examination Fee'
  | 'Registration Fee'
  | 'Other Fees';

export interface FeeStructure {
  id: string;
  title: string;
  category: FeeCategory;
  classId: string;
  sessionId: string;
  amount: number;
  dueDayOfMonth: number;
  isRecurring: boolean;
}

export interface Invoice {
  id: string;
  invoiceNumber: string; // INV-2026-0001
  studentId: string;
  classId: string;
  feeStructureId?: string;
  category: FeeCategory;
  title: string;
  monthLabel: string; // e.g., "December 2026"
  issueDate: string;
  dueDate: string;
  subtotal: number;
  discount: number;
  totalAmount: number;
  paidAmount: number; // Strictly sum of VERIFIED payments
  status: 'unpaid' | 'partial' | 'paid' | 'overdue';
}

export type PaymentMethod = 'Cash' | 'bKash' | 'Nagad' | 'Bank Transfer' | 'Other';
export type PaymentVerificationStatus = 'pending_verification' | 'verified' | 'rejected';

export interface Payment {
  id: string;
  receiptNumber: string; // RCP-2026-0001
  invoiceId: string;
  studentId: string;
  amount: number;
  method: PaymentMethod;
  transactionId: string;
  paymentDate: string;
  submittedByUserId: string;
  submittedByRole: UserRole;
  verificationStatus: PaymentVerificationStatus;
  verifiedByUserId?: string;
  verifiedAt?: string;
  rejectionReason?: string;
  notes?: string;
}

export interface GradingRule {
  id: string;
  grade: string;
  minPercent: number;
  maxPercent: number;
  gpa: number;
  remark: string;
}

export interface Examination {
  id: string;
  name: string;
  sessionId: string;
  classIds: string[];
  startDate: string;
  endDate: string;
  isPublished: boolean;
  publishedAt?: string;
}

export interface ExamMark {
  id: string;
  examId: string;
  studentId: string;
  classId: string;
  subjectId: string;
  written: number;
  mcq: number;
  practical: number;
  total: number;
  enteredByUserId: string;
  updatedAt: string;
}

export interface TimetableEntry {
  id: string;
  classId: string;
  sectionId: string;
  dayOfWeek: 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday';
  startTime: string;
  endTime: string;
  subjectId: string;
  teacherId: string;
  roomId: string;
}

export type NoticeAudience = 'all' | 'teachers' | 'class' | 'student';

export interface Notice {
  id: string;
  title: string;
  body: string;
  audience: NoticeAudience;
  targetClassId?: string;
  targetStudentId?: string;
  priority: 'normal' | 'important' | 'urgent';
  publishDate: string;
  expiryDate: string;
  createdByUserId: string;
  createdByName: string;
  channels: ('portal' | 'email' | 'sms')[];
  createdAt: string;
}

export interface ActivityLog {
  id: string;
  actorId: string;
  actorName: string;
  actorRole: UserRole;
  action: string;
  entity: string;
  entityId?: string;
  summary: string;
  timestamp: string;
}

export interface InstituteSettings {
  name: string;
  tagline: string;
  address: string;
  phone: string;
  email: string;
  website: string;
  principalName: string;
  currencySymbol: string;
  currencyCode: string;
  emailNotificationsEnabled: boolean;
  smsNotificationsEnabled: boolean;
  smsGatewaySenderId: string;
}

export interface StoreProduct {
  id: string;
  sku: string;
  name: string;
  category: string;
  price: number;
  stock: number;
  status: 'active' | 'draft';
}

export interface StoreOrder {
  id: string;
  orderNumber: string;
  customerName: string;
  itemsSummary: string;
  total: number;
  status: 'processing' | 'shipped' | 'delivered' | 'cancelled';
  createdAt: string;
}

export type NavSection =
  | 'overview'
  | 'students'
  | 'admissions'
  | 'teachers'
  | 'academics'
  | 'subjects'
  | 'attendance'
  | 'fees'
  | 'exams'
  | 'results'
  | 'routine'
  | 'notices'
  | 'id-cards'
  | 'reports'
  | 'parent-portal'
  | 'settings'
  | 'ecommerce'
  | 'coaching-overview'
  | 'coaching-students'
  | 'coaching-batches'
  | 'coaching-payments'
  | 'coaching-dues'
  | 'coaching-finance'
  | 'coaching-subscription'
  | 'coaching-support'
  | 'coaching-reports'
  | 'coaching-settings';

export interface SmsDatabase {
  users: AppUser[];
  sessions: AcademicSession[];
  departments: Department[];
  classes: SchoolClass[];
  sections: Section[];
  subjects: Subject[];
  rooms: Room[];
  guardians: Guardian[];
  students: Student[];
  teachers: Teacher[];
  attendance: AttendanceRecord[];
  teacherAttendance: TeacherAttendanceRecord[];
  feeStructures: FeeStructure[];
  invoices: Invoice[];
  payments: Payment[];
  gradingRules: GradingRule[];
  exams: Examination[];
  marks: ExamMark[];
  timetables: TimetableEntry[];
  notices: Notice[];
  activityLogs: ActivityLog[];
  settings: InstituteSettings;
  storeProducts: StoreProduct[];
  storeOrders: StoreOrder[];
  counters: {
    student: number;
    admission: number;
    invoice: number;
    receipt: number;
    teacher: number;
  };
}
