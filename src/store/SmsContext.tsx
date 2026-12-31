import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type {
  AcademicSession,
  AppUser,
  AttendanceRecord,
  AttendanceStatus,
  Department,
  ExamMark,
  Examination,
  FeeStructure,
  GradingRule,
  Guardian,
  InstituteSettings,
  Invoice,
  Notice,
  Payment,
  PaymentMethod,
  Room,
  SchoolClass,
  Section,
  SmsDatabase,
  StoreOrder,
  StoreProduct,
  Student,
  StudentDocument,
  Subject,
  Teacher,
  TimetableEntry,
} from '../types/sms';
import { hasPermission, type PermissionAction } from '../utils/permissions';

const STORAGE_KEY = 'webkino_sms_db_v2';
const USER_KEY = 'webkino_sms_active_user_v2';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}

interface ActionResult {
  ok: boolean;
  error?: string;
}

interface SmsContextValue {
  db: SmsDatabase;
  currentUser: AppUser;
  switchUser: (userId: string) => void;
  can: (action: PermissionAction) => boolean;
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
  toast: (message: string, type?: ToastMessage['type']) => void;
  resetDemoData: () => void;

  // Students & Admissions
  addStudent: (
    payload: Omit<Student, 'id' | 'studentCode' | 'admissionNumber' | 'guardianId' | 'createdAt' | 'documents'>,
    guardian: Omit<Guardian, 'id'>,
    initialDocument?: Omit<StudentDocument, 'id' | 'uploadedAt'>
  ) => ActionResult;
  updateStudent: (id: string, updates: Partial<Student>, guardianUpdates?: Partial<Guardian>) => ActionResult;
  deleteStudent: (id: string) => ActionResult;
  addStudentDocument: (studentId: string, doc: Omit<StudentDocument, 'id' | 'uploadedAt'>) => ActionResult;
  removeStudentDocument: (studentId: string, docId: string) => ActionResult;
  promoteStudents: (studentIds: string[], targetSessionId: string, targetClassId: string, targetSectionId: string) => ActionResult;

  // Teachers
  addTeacher: (payload: Omit<Teacher, 'id' | 'employeeCode'>) => ActionResult;
  updateTeacher: (id: string, updates: Partial<Teacher>) => ActionResult;
  deleteTeacher: (id: string) => ActionResult;
  markTeacherAttendance: (entries: { teacherId: string; status: AttendanceStatus; remarks?: string }[], date: string) => ActionResult;

  // Academics
  addSession: (session: Omit<AcademicSession, 'id'>) => ActionResult;
  setCurrentSession: (sessionId: string) => ActionResult;
  addDepartment: (dept: Omit<Department, 'id'>) => ActionResult;
  addClass: (cls: Omit<SchoolClass, 'id'>) => ActionResult;
  addSection: (sec: Omit<Section, 'id'>) => ActionResult;
  updateSectionTeacher: (sectionId: string, teacherId: string) => ActionResult;
  addSubject: (sub: Omit<Subject, 'id'>) => ActionResult;
  deleteSubject: (id: string) => ActionResult;
  addRoom: (room: Omit<Room, 'id'>) => ActionResult;

  // Attendance
  saveBulkAttendance: (
    classId: string,
    sectionId: string,
    date: string,
    entries: { studentId: string; status: AttendanceStatus; remarks?: string }[]
  ) => ActionResult;

  // Fees & Payments
  addFeeStructure: (fs: Omit<FeeStructure, 'id'>) => ActionResult;
  generateClassInvoices: (feeStructureId: string, monthLabel: string, dueDate: string) => ActionResult;
  createStudentInvoice: (payload: {
    studentId: string;
    category: Invoice['category'];
    title: string;
    monthLabel: string;
    dueDate: string;
    subtotal: number;
    discount: number;
  }) => ActionResult;
  submitPayment: (payload: {
    invoiceId: string;
    amount: number;
    method: PaymentMethod;
    transactionId: string;
    paymentDate: string;
    notes?: string;
    verifyImmediately?: boolean;
  }) => ActionResult;
  verifyPayment: (paymentId: string, status: 'verified' | 'rejected', rejectionReason?: string) => ActionResult;

  // Exams & Results
  addExamination: (exam: Omit<Examination, 'id' | 'isPublished'>) => ActionResult;
  togglePublishExam: (examId: string) => ActionResult;
  saveMarksBatch: (
    examId: string,
    classId: string,
    subjectId: string,
    entries: { studentId: string; written: number; mcq: number; practical: number }[]
  ) => ActionResult;
  updateGradingRules: (rules: GradingRule[]) => ActionResult;

  // Timetable
  addTimetableEntry: (entry: Omit<TimetableEntry, 'id'>) => ActionResult;
  deleteTimetableEntry: (id: string) => ActionResult;

  // Notices
  addNotice: (notice: Omit<Notice, 'id' | 'createdByUserId' | 'createdByName' | 'createdAt'>) => ActionResult;
  deleteNotice: (id: string) => ActionResult;

  // Settings
  updateSettings: (settings: Partial<InstituteSettings>) => ActionResult;

  // Preserved E-Commerce
  addStoreProduct: (product: Omit<StoreProduct, 'id'>) => ActionResult;
  updateStoreProductStock: (id: string, stock: number) => ActionResult;
  updateStoreOrderStatus: (id: string, status: StoreOrder['status']) => ActionResult;

  // Scoped selectors enforcing RBAC
  getVisibleStudents: () => Student[];
  getLinkedChildrenIds: () => string[];
}

const SmsContext = createContext<SmsContextValue | null>(null);

function recomputeInvoice(inv: Invoice, allPayments: Payment[]): Invoice {
  const verifiedTotal = allPayments
    .filter((p) => p.invoiceId === inv.id && p.verificationStatus === 'verified')
    .reduce((sum, p) => sum + p.amount, 0);

  let status: Invoice['status'] = 'unpaid';
  if (verifiedTotal >= inv.totalAmount) status = 'paid';
  else if (verifiedTotal > 0) status = 'partial';
  else if (new Date(inv.dueDate) < new Date(new Date().toISOString().slice(0, 10))) status = 'overdue';

  return { ...inv, paidAmount: verifiedTotal, status };
}

function createEmptySmsDatabase(): SmsDatabase {
  return {
    users: [
      {
        id: 'usr-super',
        name: 'Administrator',
        email: 'admin@studentms.local',
        role: 'super_admin',
      },
    ],
    sessions: [],
    departments: [],
    classes: [],
    sections: [],
    subjects: [],
    rooms: [],
    guardians: [],
    students: [],
    teachers: [],
    attendance: [],
    teacherAttendance: [],
    feeStructures: [],
    invoices: [],
    payments: [],
    gradingRules: [],
    exams: [],
    marks: [],
    timetables: [],
    notices: [],
    activityLogs: [],
    settings: {
      name: 'Coaching Center',
      tagline: 'Student Management System',
      address: '',
      phone: '',
      email: '',
      website: '',
      principalName: '',
      currencySymbol: '৳',
      currencyCode: 'BDT',
      emailNotificationsEnabled: false,
      smsNotificationsEnabled: false,
      smsGatewaySenderId: '',
    },
    storeProducts: [],
    storeOrders: [],
    counters: {
      student: 1,
      admission: 1,
      invoice: 1,
      receipt: 1,
      teacher: 1,
    },
  };
}

function loadDatabase(): SmsDatabase {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as SmsDatabase;
      if (parsed && Array.isArray(parsed.students) && Array.isArray(parsed.users) && parsed.users.length > 0) {
        return parsed;
      }
    }
  } catch {
    // Fallback to empty database
  }
  return createEmptySmsDatabase();
}

function uid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function SmsProvider({ children }: { children: React.ReactNode }) {
  const [db, setDb] = useState<SmsDatabase>(() => loadDatabase());
  const [activeUserId, setActiveUserId] = useState<string>(() => {
    try {
      return localStorage.getItem(USER_KEY) || 'usr-super';
    } catch {
      return 'usr-super';
    }
  });
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    } catch {
      // Ignore quota errors
    }
  }, [db]);

  useEffect(() => {
    try {
      localStorage.setItem(USER_KEY, activeUserId);
    } catch {
      // Ignore storage errors
    }
  }, [activeUserId]);

  const currentUser = useMemo(
    () => db.users.find((u) => u.id === activeUserId) || db.users[0],
    [db.users, activeUserId]
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const toast = useCallback((message: string, type: ToastMessage['type'] = 'success') => {
    const id = uid('toast');
    setToasts((prev) => [...prev.slice(-3), { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const can = useCallback((action: PermissionAction) => hasPermission(currentUser.role, action), [currentUser.role]);

  const appendLog = useCallback(
    (prev: SmsDatabase, action: string, entity: string, summary: string, entityId?: string): SmsDatabase['activityLogs'] => [
      {
        id: uid('log'),
        actorId: currentUser.id,
        actorName: currentUser.name,
        actorRole: currentUser.role,
        action,
        entity,
        entityId,
        summary,
        timestamp: new Date().toISOString(),
      },
      ...prev.activityLogs.slice(0, 149),
    ],
    [currentUser]
  );

  const deny = useCallback(
    (message = 'You do not have permission to perform this action.'): ActionResult => {
      toast(message, 'error');
      return { ok: false, error: message };
    },
    [toast]
  );

  const switchUser = useCallback(
    (userId: string) => {
      const target = db.users.find((u) => u.id === userId);
      if (target) {
        setActiveUserId(target.id);
        toast(`Switched view to ${target.name} (${target.role.replace('_', ' ')})`, 'info');
      }
    },
    [db.users, toast]
  );

  const resetDemoData = useCallback(() => {
    if (currentUser.role !== 'super_admin') {
      deny('Only Super Admin can reset system records.');
      return;
    }
    const fresh = createEmptySmsDatabase();
    setDb(fresh);
    toast('All local records cleared.', 'info');
  }, [currentUser.role, deny, toast]);

  const getLinkedChildrenIds = useCallback((): string[] => {
    if (currentUser.role === 'parent' && currentUser.linkedGuardianId) {
      return db.students.filter((s) => s.guardianId === currentUser.linkedGuardianId).map((s) => s.id);
    }
    if (currentUser.role === 'student' && currentUser.linkedStudentId) {
      return [currentUser.linkedStudentId];
    }
    return [];
  }, [currentUser, db.students]);

  const getVisibleStudents = useCallback((): Student[] => {
    if (currentUser.role === 'parent' || currentUser.role === 'student') {
      const allowed = new Set(getLinkedChildrenIds());
      return db.students.filter((s) => allowed.has(s.id));
    }
    if (currentUser.role === 'teacher' && currentUser.linkedTeacherId) {
      const teacher = db.teachers.find((t) => t.id === currentUser.linkedTeacherId);
      if (teacher) {
        return db.students.filter((s) => teacher.assignedClassIds.includes(s.classId));
      }
    }
    return db.students;
  }, [currentUser, db.students, db.teachers, getLinkedChildrenIds]);

  const addStudent: SmsContextValue['addStudent'] = (payload, guardianInput, initialDoc) => {
    if (!can('students:write') && !can('admissions:write')) return deny();
    setDb((prev) => {
      const nextStuNum = prev.counters.student + 1;
      const nextAdmNum = prev.counters.admission + 1;
      const guardianId = uid('grd');
      const studentId = uid('stu');
      const newGuardian: Guardian = { id: guardianId, ...guardianInput };
      const year = new Date().getFullYear();
      const studentCode = `WK-${year}-${String(nextStuNum).padStart(4, '0')}`;
      const admissionNumber = `ADM-${year}-${String(nextAdmNum).padStart(3, '0')}`;
      const newStudent: Student = {
        ...payload,
        id: studentId,
        studentCode,
        admissionNumber,
        guardianId,
        documents: initialDoc
          ? [{ id: uid('doc'), ...initialDoc, uploadedAt: new Date().toISOString().slice(0, 10) }]
          : [],
        createdAt: new Date().toISOString().slice(0, 10),
      };
      return {
        ...prev,
        guardians: [...prev.guardians, newGuardian],
        students: [newStudent, ...prev.students],
        counters: { ...prev.counters, student: nextStuNum, admission: nextAdmNum },
        activityLogs: appendLog(
          prev,
          'STUDENT_CREATED',
          'Student',
          `Enrolled ${newStudent.firstName} ${newStudent.lastName} (${studentCode})`,
          studentId
        ),
      };
    });
    toast('Student enrolled successfully.');
    return { ok: true };
  };

  const updateStudent: SmsContextValue['updateStudent'] = (id, updates, guardianUpdates) => {
    if (!can('students:write')) return deny();
    setDb((prev) => {
      const existing = prev.students.find((s) => s.id === id);
      if (!existing) return prev;
      return {
        ...prev,
        students: prev.students.map((s) => (s.id === id ? { ...s, ...updates } : s)),
        guardians: guardianUpdates
          ? prev.guardians.map((g) => (g.id === existing.guardianId ? { ...g, ...guardianUpdates } : g))
          : prev.guardians,
        activityLogs: appendLog(
          prev,
          'STUDENT_UPDATED',
          'Student',
          `Updated profile for ${existing.firstName} ${existing.lastName}`,
          id
        ),
      };
    });
    toast('Student record updated.');
    return { ok: true };
  };

  const deleteStudent: SmsContextValue['deleteStudent'] = (id) => {
    if (!can('students:delete')) return deny();
    setDb((prev) => {
      const target = prev.students.find((s) => s.id === id);
      if (!target) return prev;
      return {
        ...prev,
        students: prev.students.filter((s) => s.id !== id),
        attendance: prev.attendance.filter((a) => a.studentId !== id),
        invoices: prev.invoices.filter((i) => i.studentId !== id),
        payments: prev.payments.filter((p) => p.studentId !== id),
        marks: prev.marks.filter((m) => m.studentId !== id),
        activityLogs: appendLog(
          prev,
          'STUDENT_DELETED',
          'Student',
          `Deleted student ${target.firstName} ${target.lastName} (${target.studentCode})`,
          id
        ),
      };
    });
    toast('Student record removed.');
    return { ok: true };
  };

  const addStudentDocument: SmsContextValue['addStudentDocument'] = (studentId, docInput) => {
    if (!can('students:write')) return deny();
    setDb((prev) => ({
      ...prev,
      students: prev.students.map((s) =>
        s.id === studentId
          ? {
              ...s,
              documents: [
                ...s.documents,
                { id: uid('doc'), ...docInput, uploadedAt: new Date().toISOString().slice(0, 10) },
              ],
            }
          : s
      ),
      activityLogs: appendLog(prev, 'DOCUMENT_UPLOADED', 'Student', `Added document "${docInput.title}"`, studentId),
    }));
    toast('Document attached.');
    return { ok: true };
  };

  const removeStudentDocument: SmsContextValue['removeStudentDocument'] = (studentId, docId) => {
    if (!can('students:write')) return deny();
    setDb((prev) => ({
      ...prev,
      students: prev.students.map((s) =>
        s.id === studentId ? { ...s, documents: s.documents.filter((d) => d.id !== docId) } : s
      ),
    }));
    toast('Document removed.');
    return { ok: true };
  };

  const promoteStudents: SmsContextValue['promoteStudents'] = (studentIds, targetSessionId, targetClassId, targetSectionId) => {
    if (!can('academics:write') && !can('students:write')) return deny();
    if (studentIds.length === 0) return { ok: false, error: 'Select at least one student.' };
    setDb((prev) => {
      const cls = prev.classes.find((c) => c.id === targetClassId);
      let rollOffset = prev.students.filter((s) => s.classId === targetClassId && s.sectionId === targetSectionId).length;
      const updatedStudents = prev.students.map((s) => {
        if (!studentIds.includes(s.id)) return s;
        rollOffset += 1;
        return { ...s, sessionId: targetSessionId, classId: targetClassId, sectionId: targetSectionId, rollNumber: rollOffset };
      });
      return {
        ...prev,
        students: updatedStudents,
        activityLogs: appendLog(
          prev,
          'STUDENTS_PROMOTED',
          'Student',
          `Promoted ${studentIds.length} student(s) to ${cls?.name || targetClassId}`
        ),
      };
    });
    toast(`Promoted ${studentIds.length} student(s).`);
    return { ok: true };
  };

  const addTeacher: SmsContextValue['addTeacher'] = (payload) => {
    if (!can('teachers:write')) return deny();
    setDb((prev) => {
      const num = prev.counters.teacher + 1;
      const newTeacher: Teacher = { ...payload, id: uid('tch'), employeeCode: `EMP-${num}` };
      return {
        ...prev,
        teachers: [newTeacher, ...prev.teachers],
        counters: { ...prev.counters, teacher: num },
        activityLogs: appendLog(prev, 'TEACHER_CREATED', 'Teacher', `Added faculty member ${newTeacher.name}`, newTeacher.id),
      };
    });
    toast('Teacher added successfully.');
    return { ok: true };
  };

  const updateTeacher: SmsContextValue['updateTeacher'] = (id, updates) => {
    if (!can('teachers:write')) return deny();
    setDb((prev) => ({
      ...prev,
      teachers: prev.teachers.map((t) => (t.id === id ? { ...t, ...updates } : t)),
      activityLogs: appendLog(prev, 'TEACHER_UPDATED', 'Teacher', `Updated teacher profile`, id),
    }));
    toast('Teacher profile updated.');
    return { ok: true };
  };

  const deleteTeacher: SmsContextValue['deleteTeacher'] = (id) => {
    if (!can('teachers:delete')) return deny('Only Super Admin can delete teacher accounts.');
    setDb((prev) => {
      const target = prev.teachers.find((t) => t.id === id);
      return {
        ...prev,
        teachers: prev.teachers.filter((t) => t.id !== id),
        activityLogs: appendLog(prev, 'TEACHER_DELETED', 'Teacher', `Removed teacher ${target?.name || id}`, id),
      };
    });
    toast('Teacher removed.');
    return { ok: true };
  };

  const markTeacherAttendance: SmsContextValue['markTeacherAttendance'] = (entries, date) => {
    if (!can('teachers:write')) return deny();
    setDb((prev) => {
      const next = [...prev.teacherAttendance];
      entries.forEach((entry) => {
        const idx = next.findIndex((r) => r.teacherId === entry.teacherId && r.date === date);
        const rec = {
          id: idx >= 0 ? next[idx].id : `tatt-${entry.teacherId}-${date}`,
          teacherId: entry.teacherId,
          date,
          status: entry.status,
          remarks: entry.remarks || '',
          markedByUserId: currentUser.id,
        };
        if (idx >= 0) next[idx] = rec;
        else next.push(rec);
      });
      return {
        ...prev,
        teacherAttendance: next,
        activityLogs: appendLog(prev, 'TEACHER_ATTENDANCE', 'Teacher', `Marked teacher attendance for ${date}`),
      };
    });
    toast(`Saved teacher attendance for ${date}.`);
    return { ok: true };
  };

  const addSession: SmsContextValue['addSession'] = (session) => {
    if (!can('academics:write')) return deny();
    setDb((prev) => {
      const id = uid('ses');
      const existing = session.isCurrent ? prev.sessions.map((s) => ({ ...s, isCurrent: false })) : prev.sessions;
      return {
        ...prev,
        sessions: [...existing, { ...session, id }],
        activityLogs: appendLog(prev, 'SESSION_CREATED', 'Session', `Created academic session ${session.name}`, id),
      };
    });
    toast('Academic session added.');
    return { ok: true };
  };

  const setCurrentSession: SmsContextValue['setCurrentSession'] = (sessionId) => {
    if (!can('academics:write')) return deny();
    setDb((prev) => ({
      ...prev,
      sessions: prev.sessions.map((s) => ({ ...s, isCurrent: s.id === sessionId })),
      activityLogs: appendLog(prev, 'SESSION_ACTIVATED', 'Session', `Set active academic session`, sessionId),
    }));
    toast('Active academic session updated.');
    return { ok: true };
  };

  const addDepartment: SmsContextValue['addDepartment'] = (dept) => {
    if (!can('academics:write')) return deny();
    setDb((prev) => ({
      ...prev,
      departments: [...prev.departments, { ...dept, id: uid('dep') }],
    }));
    toast('Department added.');
    return { ok: true };
  };

  const addClass: SmsContextValue['addClass'] = (cls) => {
    if (!can('academics:write')) return deny();
    setDb((prev) => ({
      ...prev,
      classes: [...prev.classes, { ...cls, id: uid('cls') }],
      activityLogs: appendLog(prev, 'CLASS_CREATED', 'Class', `Created class ${cls.name}`),
    }));
    toast(`Class ${cls.name} added.`);
    return { ok: true };
  };

  const addSection: SmsContextValue['addSection'] = (sec) => {
    if (!can('academics:write')) return deny();
    setDb((prev) => ({
      ...prev,
      sections: [...prev.sections, { ...sec, id: uid('sec') }],
      activityLogs: appendLog(prev, 'SECTION_CREATED', 'Section', `Added ${sec.name}`),
    }));
    toast(`${sec.name} created.`);
    return { ok: true };
  };

  const updateSectionTeacher: SmsContextValue['updateSectionTeacher'] = (sectionId, teacherId) => {
    if (!can('academics:write')) return deny();
    setDb((prev) => ({
      ...prev,
      sections: prev.sections.map((s) => (s.id === sectionId ? { ...s, classTeacherId: teacherId } : s)),
    }));
    toast('Class teacher assigned.');
    return { ok: true };
  };

  const addSubject: SmsContextValue['addSubject'] = (sub) => {
    if (!can('academics:write')) return deny();
    setDb((prev) => ({
      ...prev,
      subjects: [...prev.subjects, { ...sub, id: uid('sub') }],
      activityLogs: appendLog(prev, 'SUBJECT_CREATED', 'Subject', `Added subject ${sub.name} (${sub.code})`),
    }));
    toast(`Subject ${sub.name} added.`);
    return { ok: true };
  };

  const deleteSubject: SmsContextValue['deleteSubject'] = (id) => {
    if (!can('academics:write')) return deny();
    setDb((prev) => ({ ...prev, subjects: prev.subjects.filter((s) => s.id !== id) }));
    toast('Subject deleted.');
    return { ok: true };
  };

  const addRoom: SmsContextValue['addRoom'] = (room) => {
    if (!can('academics:write')) return deny();
    setDb((prev) => ({ ...prev, rooms: [...prev.rooms, { ...room, id: uid('rm') }] }));
    toast(`Room ${room.name} created.`);
    return { ok: true };
  };

  const saveBulkAttendance: SmsContextValue['saveBulkAttendance'] = (classId, sectionId, date, entries) => {
    if (!can('attendance:mark')) return deny();
    if (currentUser.role === 'teacher' && currentUser.linkedTeacherId) {
      const teacher = db.teachers.find((t) => t.id === currentUser.linkedTeacherId);
      if (teacher && !teacher.assignedClassIds.includes(classId)) {
        return deny('Teachers can only mark attendance for their assigned classes.');
      }
    }
    setDb((prev) => {
      // Unique composite key (studentId + date) strictly prevents duplicate records!
      const map = new Map<string, AttendanceRecord>();
      prev.attendance.forEach((rec) => map.set(`${rec.studentId}__${rec.date}`, rec));
      const nowIso = new Date().toISOString();
      entries.forEach((e) => {
        const key = `${e.studentId}__${date}`;
        const existing = map.get(key);
        map.set(key, {
          id: existing ? existing.id : `att-${e.studentId}-${date}`,
          studentId: e.studentId,
          classId,
          sectionId,
          date,
          status: e.status,
          remarks: e.remarks || '',
          markedByUserId: currentUser.id,
          updatedAt: nowIso,
        });
      });
      const cls = prev.classes.find((c) => c.id === classId);
      const sec = prev.sections.find((s) => s.id === sectionId);
      return {
        ...prev,
        attendance: Array.from(map.values()),
        activityLogs: appendLog(
          prev,
          'ATTENDANCE_MARKED',
          'Attendance',
          `Marked ${entries.length} records for ${cls?.name || ''} · ${sec?.name || ''} on ${date}`
        ),
      };
    });
    toast(`Attendance saved for ${date} (duplicate records prevented).`);
    return { ok: true };
  };

  const addFeeStructure: SmsContextValue['addFeeStructure'] = (fs) => {
    if (!can('fees:manage')) return deny();
    setDb((prev) => ({
      ...prev,
      feeStructures: [...prev.feeStructures, { ...fs, id: uid('fs') }],
      activityLogs: appendLog(prev, 'FEE_STRUCTURE_CREATED', 'FeeStructure', `Created ${fs.title}`),
    }));
    toast('Fee structure saved.');
    return { ok: true };
  };

  const generateClassInvoices: SmsContextValue['generateClassInvoices'] = (feeStructureId, monthLabel, dueDate) => {
    if (!can('fees:manage')) return deny();
    const fs = db.feeStructures.find((f) => f.id === feeStructureId);
    if (!fs) return { ok: false, error: 'Fee structure not found.' };
    const activeStudents = db.students.filter((s) => s.classId === fs.classId && s.status === 'active');
    if (activeStudents.length === 0) return { ok: false, error: 'No active students in this class.' };

    let createdCount = 0;
    setDb((prev) => {
      let invNum = prev.counters.invoice;
      const newInvoices: Invoice[] = [];
      const today = new Date().toISOString().slice(0, 10);
      activeStudents.forEach((stu) => {
        const alreadyExists = prev.invoices.some(
          (i) => i.studentId === stu.id && i.feeStructureId === feeStructureId && i.monthLabel === monthLabel
        );
        if (alreadyExists) return;
        invNum += 1;
        createdCount += 1;
        const discount = Math.round((fs.amount * (stu.scholarshipPercent || 0)) / 100);
        const total = Math.max(0, fs.amount - discount);
        newInvoices.push({
          id: uid('inv'),
          invoiceNumber: `INV-${new Date().getFullYear()}-${String(invNum).padStart(4, '0')}`,
          studentId: stu.id,
          classId: stu.classId,
          feeStructureId: fs.id,
          category: fs.category,
          title: `${fs.title} — ${monthLabel}`,
          monthLabel,
          issueDate: today,
          dueDate,
          subtotal: fs.amount,
          discount,
          totalAmount: total,
          paidAmount: 0,
          status: total === 0 ? 'paid' : 'unpaid',
        });
      });
      return {
        ...prev,
        invoices: [...newInvoices, ...prev.invoices],
        counters: { ...prev.counters, invoice: invNum },
        activityLogs: appendLog(
          prev,
          'INVOICES_GENERATED',
          'Invoice',
          `Generated ${createdCount} invoice(s) for ${fs.title} (${monthLabel})`
        ),
      };
    });
    toast(createdCount > 0 ? `Generated ${createdCount} invoice(s).` : 'Invoices already exist for that period.');
    return { ok: true };
  };

  const createStudentInvoice: SmsContextValue['createStudentInvoice'] = (payload) => {
    if (!can('fees:manage')) return deny();
    setDb((prev) => {
      const stu = prev.students.find((s) => s.id === payload.studentId);
      if (!stu) return prev;
      const invNum = prev.counters.invoice + 1;
      const total = Math.max(0, payload.subtotal - payload.discount);
      const invoice: Invoice = {
        id: uid('inv'),
        invoiceNumber: `INV-${new Date().getFullYear()}-${String(invNum).padStart(4, '0')}`,
        studentId: stu.id,
        classId: stu.classId,
        category: payload.category,
        title: payload.title,
        monthLabel: payload.monthLabel,
        issueDate: new Date().toISOString().slice(0, 10),
        dueDate: payload.dueDate,
        subtotal: payload.subtotal,
        discount: payload.discount,
        totalAmount: total,
        paidAmount: 0,
        status: total === 0 ? 'paid' : 'unpaid',
      };
      return {
        ...prev,
        invoices: [invoice, ...prev.invoices],
        counters: { ...prev.counters, invoice: invNum },
        activityLogs: appendLog(
          prev,
          'INVOICE_CREATED',
          'Invoice',
          `Created ${invoice.invoiceNumber} (${prev.settings.currencySymbol}${total.toLocaleString()}) for ${stu.firstName} ${stu.lastName}`,
          invoice.id
        ),
      };
    });
    toast('Student invoice created.');
    return { ok: true };
  };

  const submitPayment: SmsContextValue['submitPayment'] = (payload) => {
    if (!can('fees:submit') && !can('fees:manage')) return deny();
    const inv = db.invoices.find((i) => i.id === payload.invoiceId);
    if (!inv) return { ok: false, error: 'Invoice not found.' };

    // Security check: parent/student can only submit payments for linked children!
    if (currentUser.role === 'parent' || currentUser.role === 'student') {
      const allowed = getLinkedChildrenIds();
      if (!allowed.includes(inv.studentId)) {
        return deny('You can only submit payments for your linked student account.');
      }
    }

    // Security check: NEVER auto-verify a payment from student/parent or unprivileged role!
    const canVerifyNow = Boolean(payload.verifyImmediately && can('fees:verify'));

    setDb((prev) => {
      const rcpNum = prev.counters.receipt + 1;
      const receiptNumber = `RCP-${new Date().getFullYear()}-${String(rcpNum).padStart(4, '0')}`;
      const payment: Payment = {
        id: uid('pay'),
        receiptNumber,
        invoiceId: inv.id,
        studentId: inv.studentId,
        amount: payload.amount,
        method: payload.method,
        transactionId: payload.transactionId.trim() || `${payload.method.slice(0, 3).toUpperCase()}-${rcpNum}`,
        paymentDate: payload.paymentDate,
        submittedByUserId: currentUser.id,
        submittedByRole: currentUser.role,
        verificationStatus: canVerifyNow ? 'verified' : 'pending_verification',
        verifiedByUserId: canVerifyNow ? currentUser.id : undefined,
        verifiedAt: canVerifyNow ? new Date().toISOString() : undefined,
        notes: payload.notes,
      };
      const allPayments = [payment, ...prev.payments];
      const nextInvoices = prev.invoices.map((i) => (i.id === inv.id ? recomputeInvoice(i, allPayments) : i));
      const stu = prev.students.find((s) => s.id === inv.studentId);
      return {
        ...prev,
        payments: allPayments,
        invoices: nextInvoices,
        counters: { ...prev.counters, receipt: rcpNum },
        activityLogs: appendLog(
          prev,
          canVerifyNow ? 'PAYMENT_RECORDED_VERIFIED' : 'PAYMENT_SUBMITTED',
          'Payment',
          `${canVerifyNow ? 'Recorded & verified' : 'Submitted (pending verification)'} ${receiptNumber} · ${prev.settings.currencySymbol}${payload.amount.toLocaleString()} for ${stu?.firstName || 'Student'}`,
          payment.id
        ),
      };
    });
    toast(
      canVerifyNow
        ? 'Payment recorded and verified.'
        : 'Payment submitted with status Pending Verification. An accountant must verify it before dues update.',
      canVerifyNow ? 'success' : 'info'
    );
    return { ok: true };
  };

  const verifyPayment: SmsContextValue['verifyPayment'] = (paymentId, status, rejectionReason) => {
    if (!can('fees:verify')) return deny('Only Accountants or Admins can verify payments.');
    setDb((prev) => {
      const target = prev.payments.find((p) => p.id === paymentId);
      if (!target) return prev;
      const updatedPayments = prev.payments.map((p) =>
        p.id === paymentId
          ? {
              ...p,
              verificationStatus: status,
              verifiedByUserId: currentUser.id,
              verifiedAt: new Date().toISOString(),
              rejectionReason: status === 'rejected' ? rejectionReason || 'Transaction ID could not be matched.' : undefined,
            }
          : p
      );
      const updatedInvoices = prev.invoices.map((i) => (i.id === target.invoiceId ? recomputeInvoice(i, updatedPayments) : i));
      return {
        ...prev,
        payments: updatedPayments,
        invoices: updatedInvoices,
        activityLogs: appendLog(
          prev,
          status === 'verified' ? 'PAYMENT_VERIFIED' : 'PAYMENT_REJECTED',
          'Payment',
          `${status === 'verified' ? 'Verified' : 'Rejected'} receipt ${target.receiptNumber} (${target.transactionId})`,
          paymentId
        ),
      };
    });
    toast(status === 'verified' ? 'Payment verified and invoice updated.' : 'Payment marked rejected.', status === 'verified' ? 'success' : 'info');
    return { ok: true };
  };

  const addExamination: SmsContextValue['addExamination'] = (exam) => {
    if (!can('exams:manage')) return deny();
    setDb((prev) => ({
      ...prev,
      exams: [{ ...exam, id: uid('exm'), isPublished: false }, ...prev.exams],
      activityLogs: appendLog(prev, 'EXAM_CREATED', 'Examination', `Created examination: ${exam.name}`),
    }));
    toast('Examination created.');
    return { ok: true };
  };

  const togglePublishExam: SmsContextValue['togglePublishExam'] = (examId) => {
    if (!can('exams:publish')) return deny('Only Admins can publish or unpublish results.');
    setDb((prev) => {
      const exam = prev.exams.find((e) => e.id === examId);
      if (!exam) return prev;
      const nextPub = !exam.isPublished;
      return {
        ...prev,
        exams: prev.exams.map((e) =>
          e.id === examId
            ? { ...e, isPublished: nextPub, publishedAt: nextPub ? new Date().toISOString().slice(0, 10) : undefined }
            : e
        ),
        activityLogs: appendLog(
          prev,
          nextPub ? 'RESULT_PUBLISHED' : 'RESULT_UNPUBLISHED',
          'Examination',
          `${nextPub ? 'Published' : 'Unpublished'} results for ${exam.name}`,
          examId
        ),
      };
    });
    toast('Examination publication status updated.');
    return { ok: true };
  };

  const saveMarksBatch: SmsContextValue['saveMarksBatch'] = (examId, classId, subjectId, entries) => {
    if (!can('exams:marks')) return deny();
    if (currentUser.role === 'teacher' && currentUser.linkedTeacherId) {
      const teacher = db.teachers.find((t) => t.id === currentUser.linkedTeacherId);
      if (teacher && !teacher.assignedClassIds.includes(classId)) {
        return deny('Teachers can only enter marks for assigned classes.');
      }
    }
    setDb((prev) => {
      const map = new Map<string, ExamMark>();
      prev.marks.forEach((m) => map.set(`${m.examId}__${m.studentId}__${m.subjectId}`, m));
      const today = new Date().toISOString().slice(0, 10);
      entries.forEach((e) => {
        const key = `${examId}__${e.studentId}__${subjectId}`;
        const existing = map.get(key);
        const total = Math.max(0, e.written) + Math.max(0, e.mcq) + Math.max(0, e.practical);
        map.set(key, {
          id: existing ? existing.id : uid('mk'),
          examId,
          studentId: e.studentId,
          classId,
          subjectId,
          written: e.written,
          mcq: e.mcq,
          practical: e.practical,
          total,
          enteredByUserId: currentUser.id,
          updatedAt: today,
        });
      });
      const sub = prev.subjects.find((s) => s.id === subjectId);
      return {
        ...prev,
        marks: Array.from(map.values()),
        activityLogs: appendLog(
          prev,
          'MARKS_SAVED',
          'Marks',
          `Saved ${entries.length} marks entries for ${sub?.name || subjectId}`
        ),
      };
    });
    toast('Marks saved and grades recalculated.');
    return { ok: true };
  };

  const updateGradingRules: SmsContextValue['updateGradingRules'] = (rules) => {
    if (!can('settings:manage')) return deny();
    setDb((prev) => ({
      ...prev,
      gradingRules: rules,
      activityLogs: appendLog(prev, 'GRADING_RULES_UPDATED', 'Settings', 'Updated grading scale & GPA rules'),
    }));
    toast('Grading rules updated.');
    return { ok: true };
  };

  const addTimetableEntry: SmsContextValue['addTimetableEntry'] = (entry) => {
    if (!can('routine:write')) return deny();
    const conflict = db.timetables.find(
      (t) =>
        t.dayOfWeek === entry.dayOfWeek &&
        t.startTime === entry.startTime &&
        (t.teacherId === entry.teacherId || t.roomId === entry.roomId)
    );
    if (conflict) {
      const msg = conflict.teacherId === entry.teacherId
        ? 'Teacher already has a scheduled class at this slot.'
        : 'Room is already occupied at this slot.';
      toast(msg, 'error');
      return { ok: false, error: msg };
    }
    setDb((prev) => ({
      ...prev,
      timetables: [...prev.timetables, { ...entry, id: uid('tt') }],
      activityLogs: appendLog(prev, 'ROUTINE_ADDED', 'Timetable', `Added ${entry.dayOfWeek} ${entry.startTime} class period`),
    }));
    toast('Routine slot added.');
    return { ok: true };
  };

  const deleteTimetableEntry: SmsContextValue['deleteTimetableEntry'] = (id) => {
    if (!can('routine:write')) return deny();
    setDb((prev) => ({ ...prev, timetables: prev.timetables.filter((t) => t.id !== id) }));
    toast('Routine slot removed.');
    return { ok: true };
  };

  const addNotice: SmsContextValue['addNotice'] = (notice) => {
    if (!can('notices:write')) return deny();
    setDb((prev) => ({
      ...prev,
      notices: [
        {
          ...notice,
          id: uid('ntc'),
          createdByUserId: currentUser.id,
          createdByName: currentUser.name,
          createdAt: new Date().toISOString(),
        },
        ...prev.notices,
      ],
      activityLogs: appendLog(prev, 'NOTICE_PUBLISHED', 'Notice', `Published notice: ${notice.title}`),
    }));
    toast('Notice published.');
    return { ok: true };
  };

  const deleteNotice: SmsContextValue['deleteNotice'] = (id) => {
    if (!can('notices:write')) return deny();
    setDb((prev) => ({ ...prev, notices: prev.notices.filter((n) => n.id !== id) }));
    toast('Notice deleted.');
    return { ok: true };
  };

  const updateSettings: SmsContextValue['updateSettings'] = (settings) => {
    if (!can('settings:manage')) return deny();
    setDb((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...settings },
      activityLogs: appendLog(prev, 'SETTINGS_UPDATED', 'Settings', 'Updated institute configuration'),
    }));
    toast('Settings saved.');
    return { ok: true };
  };

  const addStoreProduct: SmsContextValue['addStoreProduct'] = (product) => {
    if (!can('ecommerce:manage')) return deny();
    setDb((prev) => ({ ...prev, storeProducts: [{ ...product, id: uid('prd') }, ...prev.storeProducts] }));
    toast('Product added to WebKino Store.');
    return { ok: true };
  };

  const updateStoreProductStock: SmsContextValue['updateStoreProductStock'] = (id, stock) => {
    if (!can('ecommerce:manage')) return deny();
    setDb((prev) => ({
      ...prev,
      storeProducts: prev.storeProducts.map((p) => (p.id === id ? { ...p, stock: Math.max(0, stock) } : p)),
    }));
    toast('Inventory updated.');
    return { ok: true };
  };

  const updateStoreOrderStatus: SmsContextValue['updateStoreOrderStatus'] = (id, status) => {
    if (!can('ecommerce:manage')) return deny();
    setDb((prev) => ({
      ...prev,
      storeOrders: prev.storeOrders.map((o) => (o.id === id ? { ...o, status } : o)),
    }));
    toast(`Order marked ${status}.`);
    return { ok: true };
  };

  return (
    <SmsContext.Provider
      value={{
        db,
        currentUser,
        switchUser,
        can,
        toasts,
        dismissToast,
        toast,
        resetDemoData,
        addStudent,
        updateStudent,
        deleteStudent,
        addStudentDocument,
        removeStudentDocument,
        promoteStudents,
        addTeacher,
        updateTeacher,
        deleteTeacher,
        markTeacherAttendance,
        addSession,
        setCurrentSession,
        addDepartment,
        addClass,
        addSection,
        updateSectionTeacher,
        addSubject,
        deleteSubject,
        addRoom,
        saveBulkAttendance,
        addFeeStructure,
        generateClassInvoices,
        createStudentInvoice,
        submitPayment,
        verifyPayment,
        addExamination,
        togglePublishExam,
        saveMarksBatch,
        updateGradingRules,
        addTimetableEntry,
        deleteTimetableEntry,
        addNotice,
        deleteNotice,
        updateSettings,
        addStoreProduct,
        updateStoreProductStock,
        updateStoreOrderStatus,
        getVisibleStudents,
        getLinkedChildrenIds,
      }}
    >
      {children}
    </SmsContext.Provider>
  );
}

export function useSms() {
  const ctx = useContext(SmsContext);
  if (!ctx) throw new Error('useSms must be used inside SmsProvider');
  return ctx;
}
