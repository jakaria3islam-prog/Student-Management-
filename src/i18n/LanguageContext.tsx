import React, { createContext, useContext, useEffect, useState } from 'react';

export type Language = 'bn' | 'en';

const STORAGE_KEY = 'webkino_lang_v1';

const DICT = {
  // Navigation & Shell
  platform: { bn: 'প্ল্যাটফর্ম', en: 'Platform' },
  storefront: { bn: 'স্টোরফ্রন্ট', en: 'Storefront' },
  coachingManagement: { bn: 'কোচিং ম্যানেজমেন্ট', en: 'Coaching Management' },
  navOverview: { bn: 'ওভারভিউ', en: 'Overview' },
  navStudents: { bn: 'শিক্ষার্থী', en: 'Students' },
  navBatches: { bn: 'ব্যাচ', en: 'Batches' },
  navPayments: { bn: 'পেমেন্ট', en: 'Payments' },
  navDueFees: { bn: 'বকেয়া ফি', en: 'Due Fees' },
  navFinance: { bn: 'আয় ও ব্যয়', en: 'Income & Expenses' },
  activeAccount: { bn: 'সক্রিয় অ্যাকাউন্ট', en: 'Active Account' },
  openMenu: { bn: 'মেনু খুলুন', en: 'Open menu' },
  closeMenu: { bn: 'মেনু বন্ধ করুন', en: 'Close menu' },

  // Common Buttons & Actions
  cancel: { bn: 'বাতিল', en: 'Cancel' },
  saveChanges: { bn: 'পরিবর্তন সংরক্ষণ করুন', en: 'Save Changes' },
  confirmDelete: { bn: 'মুছে ফেলা নিশ্চিত করুন', en: 'Confirm Delete' },
  delete: { bn: 'মুছুন', en: 'Delete' },
  edit: { bn: 'সম্পাদনা', en: 'Edit' },
  view: { bn: 'দেখুন', en: 'View' },
  add: { bn: 'যোগ করুন', en: 'Add' },
  done: { bn: 'সম্পন্ন', en: 'Done' },
  print: { bn: 'প্রিন্ট', en: 'Print' },
  downloadPdf: { bn: 'PDF ডাউনলোড', en: 'Download PDF' },
  receipt: { bn: 'রসিদ', en: 'Receipt' },
  actions: { bn: 'অ্যাকশন', en: 'Actions' },
  status: { bn: 'অবস্থা', en: 'Status' },
  active: { bn: 'সক্রিয়', en: 'Active' },
  inactive: { bn: 'নিষ্ক্রিয়', en: 'Inactive' },
  paid: { bn: 'পরিশোধিত', en: 'Paid' },
  partial: { bn: 'আংশিক', en: 'Partial' },
  unpaid: { bn: 'অপরিশোধিত', en: 'Unpaid' },
  allMonths: { bn: 'সব মাস', en: 'All Months' },
  allBatches: { bn: 'সব ব্যাচ', en: 'All Batches' },
  allClasses: { bn: 'সব শ্রেণি', en: 'All Classes' },
  date: { bn: 'তারিখ', en: 'Date' },
  month: { bn: 'মাস', en: 'Month' },
  amount: { bn: 'পরিমাণ', en: 'Amount' },
  method: { bn: 'মাধ্যম', en: 'Method' },
  notesOptional: { bn: 'নোট (ঐচ্ছিক)', en: 'Notes (Optional)' },
  trxIdOptional: { bn: 'ট্রানজেকশন আইডি (ঐচ্ছিক)', en: 'Transaction ID (Optional)' },
  phone: { bn: 'ফোন নম্বর', en: 'Phone Number' },
  address: { bn: 'ঠিকানা', en: 'Address' },
  classLabel: { bn: 'শ্রেণি', en: 'Class' },
  subject: { bn: 'বিষয়', en: 'Subject' },
  batch: { bn: 'ব্যাচ', en: 'Batch' },
  student: { bn: 'শিক্ষার্থী', en: 'Student' },
  perMonth: { bn: '/মাস', en: '/mo' },
  unassigned: { bn: 'নির্ধারিত নয়', en: 'Unassigned' },
  pageOf: { bn: 'পৃষ্ঠা', en: 'Page' },
  of: { bn: 'এর মধ্যে', en: 'of' },

  // Overview
  overviewSubtitle: {
    bn: 'সহজ শিক্ষার্থী তালিকা এবং মাসিক টিউশন ফি ট্র্যাকিং ড্যাশবোর্ড।',
    en: 'Simple student records and monthly tuition fee tracking.',
  },
  generateFees: { bn: 'ফি তৈরি করুন', en: 'Generate Fees' },
  viewUnpaid: { bn: 'বকেয়া দেখুন', en: 'View Unpaid' },
  addStudent: { bn: 'শিক্ষার্থী যোগ করুন', en: 'Add Student' },
  totalStudents: { bn: 'মোট শিক্ষার্থী', en: 'Total Students' },
  activeBatchesSub: { bn: 'টি সক্রিয় ব্যাচ', en: 'active batches' },
  activeStudents: { bn: 'সক্রিয় শিক্ষার্থী', en: 'Active Students' },
  newThisMonth: { bn: 'এই মাসে নতুন', en: 'New This Month' },
  currentMonthIntake: { bn: 'চলতি মাসের ভর্তি', en: 'Current month intake' },
  totalMonthlyFees: { bn: 'মোট মাসিক ফি', en: 'Total Monthly Fees' },
  expectedTuition: { bn: 'প্রত্যাশিত টিউশন ফি', en: 'Expected tuition' },
  collectedThisMonth: { bn: 'এই মাসে আদায়', en: 'Collected This Month' },
  paymentMethodsSub: { bn: 'নগদ, বিকাশ, নগদ অ্যাপ, ব্যাংক', en: 'Cash, bKash, Nagad, Bank' },
  outstandingDues: { bn: 'মোট বকেয়া', en: 'Outstanding Dues' },
  unpaidPartialSub: { bn: 'অপরিশোধিত ও আংশিক বাকি', en: 'Unpaid & partial balance' },
  paidStudents: { bn: 'পরিশোধিত শিক্ষার্থী', en: 'Paid Students' },
  settledCurrentMonth: { bn: 'চলতি মাসে পরিশোধিত', en: 'Current month settled' },
  unpaidPartialStudents: { bn: 'বকেয়া / আংশিক', en: 'Unpaid / Partial' },
  followUpRequired: { bn: 'তাগাদা প্রয়োজন', en: 'Follow up required' },
  monthlyCollection: { bn: 'মাসিক ফি আদায়', en: 'Monthly Collection' },
  actualPaymentsReceived: { bn: 'প্রাপ্ত প্রকৃত টিউশন ফি', en: 'Actual tuition payments received' },
  allPayments: { bn: 'সব পেমেন্ট', en: 'All Payments' },
  pendingPayments: { bn: 'বকেয়া পেমেন্ট', en: 'Pending Payments' },
  seeAll: { bn: 'সব দেখুন', en: 'See all' },
  pay: { bn: 'পেমেন্ট', en: 'Pay' },
  allFeesSettled: { bn: 'সব শিক্ষার্থীর ফি পরিশোধিত রয়েছে।', en: 'All student fees are settled.' },
  recentPayments: { bn: 'সাম্প্রতিক পেমেন্ট', en: 'Recent Payments' },
  paymentsLedger: { bn: 'পেমেন্ট খাতা', en: 'Payments Ledger' },
  recentlyAddedStudents: { bn: 'সম্প্রতি ভর্তি শিক্ষার্থী', en: 'Recently Added Students' },
  allStudents: { bn: 'সব শিক্ষার্থী', en: 'All Students' },

  // Students
  coachingStudents: { bn: 'কোচিং শিক্ষার্থী তালিকা', en: 'Coaching Students' },
  studentsFound: { bn: 'জন শিক্ষার্থী পাওয়া গেছে', en: 'student(s) found' },
  searchStudentPlaceholder: { bn: 'নাম, আইডি বা ফোন দিয়ে খুঁজুন...', en: 'Search by name, ID or phone...' },
  noStudentsFound: { bn: 'কোনো শিক্ষার্থী পাওয়া যায়নি', en: 'No coaching students found' },
  noStudentsDesc: { bn: 'সার্চ পরিবর্তন করুন অথবা নতুন শিক্ষার্থী যোগ করুন।', en: 'Adjust your search filters or add your first coaching student.' },
  idAndPhone: { bn: 'আইডি ও ফোন', en: 'ID & Phone' },
  monthlyFee: { bn: 'মাসিক ফি', en: 'Monthly Fee' },
  totalDue: { bn: 'মোট বকেয়া', en: 'Total Due' },
  totalPaid: { bn: 'মোট পরিশোধ', en: 'Total Paid' },
  addNewStudentTitle: { bn: 'নতুন শিক্ষার্থী যোগ করুন', en: 'Add New Coaching Student' },
  editStudentTitle: { bn: 'শিক্ষার্থীর তথ্য সম্পাদনা', en: 'Edit Student' },
  autoStudentIdNote: { bn: 'সংরক্ষণের পর স্বয়ংক্রিয়ভাবে শিক্ষার্থী আইডি তৈরি হবে।', en: 'Student ID is auto-generated on save.' },
  photoOptional: { bn: 'ছবি (ঐচ্ছিক)', en: 'Photo (Optional)' },
  studentName: { bn: 'শিক্ষার্থীর নাম', en: 'Student Name' },
  guardianName: { bn: 'অভিভাবকের নাম', en: 'Guardian Name' },
  guardianPhone: { bn: 'অভিভাবকের ফোন', en: 'Guardian Phone' },
  schoolOptional: { bn: 'স্কুল / কলেজ (ঐচ্ছিক)', en: 'School / College (Optional)' },
  admissionDate: { bn: 'ভর্তির তারিখ', en: 'Admission Date' },
  noBatchAssigned: { bn: 'কোনো ব্যাচ নির্ধারিত নেই', en: 'No batch assigned' },
  monthlyFeeStatus: { bn: 'মাসিক ফি-এর অবস্থা', en: 'Monthly Fee Status' },
  transactionHistory: { bn: 'সম্পূর্ণ পেমেন্ট ইতিহাস', en: 'Complete Transaction History' },
  recordPayment: { bn: 'পেমেন্ট নিন', en: 'Record Payment' },
  deleteStudentTitle: { bn: 'শিক্ষার্থী মুছে ফেলবেন?', en: 'Delete Coaching Student?' },

  // Batches
  batchManagement: { bn: 'ব্যাচ ব্যবস্থাপনা', en: 'Batch Management' },
  createBatch: { bn: 'নতুন ব্যাচ তৈরি করুন', en: 'Create Batch' },
  editBatch: { bn: 'ব্যাচ সম্পাদনা', en: 'Edit Batch' },
  batchName: { bn: 'ব্যাচের নাম', en: 'Batch Name' },
  assignedTeacher: { bn: 'শিক্ষক (ঐচ্ছিক)', en: 'Assigned Teacher (Optional)' },
  schedule: { bn: 'সময়সূচি (ঐচ্ছিক)', en: 'Schedule (Optional)' },
  teacher: { bn: 'শিক্ষক', en: 'Teacher' },
  enrolledStudents: { bn: 'জন ভর্তি', en: 'enrolled' },
  manageStudents: { bn: 'শিক্ষার্থী পরিচালনা', en: 'Manage Students' },
  selectStudentToAdd: { bn: 'যোগ করতে শিক্ষার্থী নির্বাচন করুন...', en: 'Select student to add...' },
  remove: { bn: 'সরান', en: 'Remove' },
  deleteBatchTitle: { bn: 'ব্যাচ মুছে ফেলবেন?', en: 'Delete Batch?' },
  noStudentsInBatch: { bn: 'এই ব্যাচে এখনো কোনো শিক্ষার্থী নেই।', en: 'No students assigned to this batch yet.' },

  // Payments & Dues
  pendingDueFees: { bn: 'বকেয়া ও অসম্পূর্ণ ফি', en: 'Pending & Due Fees' },
  monthlyPaymentsTitle: { bn: 'মাসিক পেমেন্ট ব্যবস্থাপনা', en: 'Monthly Payments Management' },
  paymentsSubtitle: {
    bn: 'আংশিক পেমেন্টগুলো আগের রসিদ না মুছেই আলাদাভাবে সংরক্ষিত থাকে।',
    en: 'Multiple partial payments are tracked permanently without overwriting prior receipts.',
  },
  recordNewPayment: { bn: 'নতুন পেমেন্ট এন্ট্রি', en: 'Record New Payment' },
  tabPendingDues: { bn: 'বকেয়া ফি', en: 'Pending Dues' },
  tabUnpaid: { bn: 'অপরিশোধিত', en: 'Unpaid' },
  tabPartial: { bn: 'আংশিক', en: 'Partial' },
  tabPaid: { bn: 'পরিশোধিত', en: 'Paid' },
  tabAllTransactions: { bn: 'সব লেনদেন', en: 'All Transactions' },
  showingDueTotal: { bn: 'মোট বকেয়া:', en: 'Showing due total:' },
  searchPaymentPlaceholder: { bn: 'নাম, আইডি বা রসিদ নম্বর দিয়ে খুঁজুন...', en: 'Search student name, ID, receipt...' },
  fee: { bn: 'ফি', en: 'Fee' },
  due: { bn: 'বাকি', en: 'Due' },
  partialPayBtn: { bn: 'আংশিক / পেমেন্ট', en: 'Partial / Pay' },
  markPaidBtn: { bn: 'পরিশোধিত', en: 'Mark Paid' },
  alreadyPaid: { bn: 'আগে পরিশোধ', en: 'Already Paid' },
  currentDue: { bn: 'বর্তমান বকেয়া', en: 'Current Due' },
  amountPaying: { bn: 'প্রদত্ত পরিমাণ', en: 'Amount Paying' },
  paymentDate: { bn: 'পেমেন্টের তারিখ', en: 'Payment Date' },
  afterPayment: { bn: 'পেমেন্টের পর অবস্থা:', en: 'After payment:' },
  paidInFull: { bn: 'সম্পূর্ণ পরিশোধিত', en: 'PAID IN FULL' },
  confirmMarkPaid: { bn: 'নিশ্চিত ও পরিশোধিত করুন', en: 'Confirm & Mark Paid' },
  recordPartialBtn: { bn: 'আংশিক পেমেন্ট সংরক্ষণ করুন', en: 'Record Partial Payment' },
  saveAndIssueReceipt: { bn: 'সংরক্ষণ ও রসিদ তৈরি করুন', en: 'Save & Issue Receipt' },
  receiptIssued: { bn: 'রসিদ তৈরি হয়েছে', en: 'Receipt Issued' },
  paidNow: { bn: 'এখন পরিশোধিত', en: 'Paid Now' },
  remainingDue: { bn: 'অবশিষ্ট বকেয়া', en: 'Remaining Due' },
  noPaymentMatches: { bn: 'কোনো লেনদেন পাওয়া যায়নি।', en: 'No payment transactions match your filters.' },
  noFeeMatches: { bn: 'কোনো মাসিক ফি রেকর্ড পাওয়া যায়নি।', en: 'No monthly fee records match your filters.' },

  // Finance (Income & Expenses)
  incomeExpenses: { bn: 'আয় ও ব্যয়', en: 'Income & Expenses' },
  financeSubtitle: {
    bn: 'মোট টিউশন আয় এবং কোচিং সেন্টারের পরিচালন ব্যয়ের হিসাব।',
    en: 'Live tuition income paired with coaching center operating expenses.',
  },
  totalIncome: { bn: 'মোট আয়', en: 'Total Income' },
  monthlyIncome: { bn: 'মাসিক আয়', en: 'Monthly Income' },
  dailyCollection: { bn: 'আজকের আদায়', en: 'Daily Collection' },
  totalExpenses: { bn: 'মোট ব্যয়', en: 'Total Expenses' },
  netIncome: { bn: 'নিট আয়', en: 'Net Income' },
  expenseHistory: { bn: 'ব্যয়ের তালিকা', en: 'Expense History' },
  expenseTitle: { bn: 'ব্যয়ের বিবরণ', en: 'Expense Title' },
  category: { bn: 'খাত / ক্যাটাগরি', en: 'Category' },
  expensesByCategory: { bn: 'খাতভিত্তিক ব্যয়', en: 'Expenses by Category' },
  recordNewExpense: { bn: 'নতুন ব্যয় যোগ করুন', en: 'Record New Expense' },
  addExpense: { bn: 'ব্যয় সংরক্ষণ করুন', en: 'Add Expense' },
  noExpensesYet: { bn: 'এখনো কোনো ব্যয় যোগ করা হয়নি।', en: 'No expenses recorded yet.' },

  // Storefront (Ecommerce)
  storefrontTitle: { bn: 'স্টোরফ্রন্ট', en: 'Storefront' },
  storefrontSubtitle: {
    bn: 'কোচিং ম্যানেজমেন্টের পাশাপাশি চালু থাকা ই-কমার্স পণ্য ও অর্ডার।',
    en: 'E-commerce catalog and orders running alongside Coaching Management.',
  },
  storeRevenue: { bn: 'স্টোর বিক্রি', en: 'Store Revenue' },
  activeProducts: { bn: 'সক্রিয় পণ্য', en: 'Active Products' },
  orders: { bn: 'অর্ডার', en: 'Orders' },
  recentOrders: { bn: 'সাম্প্রতিক অর্ডার', en: 'Recent Orders' },
  catalogProducts: { bn: 'পণ্যের তালিকা', en: 'Catalog Products' },
  addStoreProduct: { bn: 'নতুন পণ্য যোগ করুন', en: 'Add Store Product' },
  productName: { bn: 'পণ্যের নাম', en: 'Product Name' },
  price: { bn: 'মূল্য', en: 'Price' },
  stock: { bn: 'স্টক', en: 'Stock' },
  inStock: { bn: 'স্টকে আছে', en: 'In Stock' },
  outOfStock: { bn: 'স্টক শেষ', en: 'Out of Stock' },
  customer: { bn: 'ক্রেতা', en: 'Customer' },
  items: { bn: 'পণ্যসমূহ', en: 'Items' },
  total: { bn: 'মোট', en: 'Total' },
  addProductBtn: { bn: 'পণ্য যোগ করুন', en: 'Add Product' },
  order: { bn: 'অর্ডার নং', en: 'Order' },
  sku: { bn: 'SKU', en: 'SKU' },
  processing: { bn: 'প্রক্রিয়াধীন', en: 'Processing' },
  shipped: { bn: 'পাঠানো হয়েছে', en: 'Shipped' },
  delivered: { bn: 'ডেলিভার্ড', en: 'Delivered' },
  cancelled: { bn: 'বাতিল', en: 'Cancelled' },
  closeModal: { bn: 'মোডাল বন্ধ করুন', en: 'Close modal' },
  dismissNotification: { bn: 'বিজ্ঞপ্তি বন্ধ করুন', en: 'Dismiss notification' },
  noMonthlyFeesYet: { bn: 'এখনো কোনো মাসিক ফি তৈরি করা হয়নি।', en: 'No monthly fees generated yet.' },
  noPaymentsRecordedYet: { bn: 'এখনো কোনো পেমেন্ট এন্ট্রি করা হয়নি।', en: 'No payments recorded yet.' },
  latestReceipt: { bn: 'সর্বশেষ রসিদ', en: 'Latest receipt' },
  noteLabel: { bn: 'নোট', en: 'Note' },
  batchesCount: { bn: 'টি কোচিং ব্যাচ', en: 'coaching batch(es)' },
  recordsCount: { bn: 'টি রেকর্ড', en: 'record(s)' },
  feeMonth: { bn: 'ফি মাস', en: 'Fee Month' },
  methodAndTrx: { bn: 'মাধ্যম ও TrxID', en: 'Method & TrxID' },
  collectedLabel: { bn: 'আদায়', en: 'Collected' },
  viewProfileAria: { bn: 'প্রোফাইল দেখুন', en: 'View profile' },
  editStudentAria: { bn: 'শিক্ষার্থী সম্পাদনা করুন', en: 'Edit student' },
  deleteStudentAria: { bn: 'শিক্ষার্থী মুছে ফেলুন', en: 'Delete student' },
  editBatchAria: { bn: 'ব্যাচ সম্পাদনা করুন', en: 'Edit batch' },
  deleteBatchAria: { bn: 'ব্যাচ মুছে ফেলুন', en: 'Delete batch' },
  deleteExpenseAria: { bn: 'ব্যয় মুছে ফেলুন', en: 'Delete expense' },
  studentIdLabel: { bn: 'শিক্ষার্থী আইডি', en: 'Student ID' },
  feeGeneratedLabel: { bn: 'ফি তৈরি', en: 'Generate' },

  // Photo Upload (1 MB max)
  photoMaxHint: { bn: 'সর্বোচ্চ ১ এমবি (JPG, PNG, WebP)', en: 'Max 1 MB (JPG, PNG, WebP)' },
  photoSizeError: {
    bn: 'ছবির আকার সর্বোচ্চ ১ এমবি (1 MB) হতে পারবে। অনুগ্রহ করে ছোট ছবি নির্বাচন করুন।',
    en: 'Student image must be 1 MB or smaller. Please choose a smaller image.',
  },
  photoTypeError: {
    bn: 'অনুগ্রহ করে একটি বৈধ ছবি ফাইল (JPG, PNG, WebP বা GIF) নির্বাচন করুন।',
    en: 'Please select a valid image file (JPG, PNG, WebP, or GIF).',
  },

  // Auth (ONLY Google & Email/Password)
  authTitleLogin: { bn: 'লগইন করুন', en: 'Log in to your account' },
  authTitleSignup: { bn: 'নতুন অ্যাকাউন্ট তৈরি করুন', en: 'Create your account' },
  authSubtitle: {
    bn: '১৫ দিনের ফ্রি ট্রায়াল শুরু করুন। Google অথবা Email ও Password দিয়ে প্রবেশ করুন।',
    en: 'Start your 15-day free trial. Sign in with Google or Email & Password.',
  },
  tabLogin: { bn: 'লগইন', en: 'Log In' },
  tabSignup: { bn: 'সাইন আপ', en: 'Sign Up' },
  continueWithGoogle: { bn: 'Google দিয়ে চালিয়ে যান', en: 'Continue with Google' },
  orUseEmail: { bn: 'অথবা ইমেইল ব্যবহার করুন', en: 'or use email' },
  fullName: { bn: 'পূর্ণ নাম', en: 'Full Name' },
  emailLabel: { bn: 'ইমেইল ঠিকানা', en: 'Email Address' },
  passwordLabel: { bn: 'পাসওয়ার্ড', en: 'Password' },
  passwordHint: { bn: 'কমপক্ষে ৬ অক্ষরের পাসওয়ার্ড দিন', en: 'Minimum 6 characters' },
  loginBtn: { bn: 'লগইন করুন', en: 'Log In' },
  signupBtn: { bn: '১৫ দিনের ফ্রি ট্রায়াল শুরু করুন', en: 'Start 15-Day Free Trial' },
  googleNotConfigured: {
    bn: 'Google লগইন চালু করতে সিস্টেম সেটিংসে GOOGLE_CLIENT_ID সেট করুন। এখনই Email ও Password দিয়ে সাইন আপ বা লগইন করতে পারবেন।',
    en: 'Set GOOGLE_CLIENT_ID in environment secrets to enable Google Sign-In. You can sign up or log in with Email & Password right now.',
  },
  pleaseWait: { bn: 'অপেক্ষা করুন...', en: 'Please wait...' },
  signOut: { bn: 'লগ আউট', en: 'Sign Out' },
  authTrialNote: {
    bn: 'সাইন আপের সাথে সাথেই ১৫ দিন সম্পূর্ণ ফ্রি। এরপর চালিয়ে যেতে মাসিক সাবস্ক্রিপশন প্রয়োজন হবে।',
    en: 'Get 15 days completely free after sign up. A monthly subscription is required afterwards.',
  },

  // Subscription & Trial Lock
  navSubscription: { bn: 'সাবস্ক্রিপশন', en: 'Subscription' },
  navSupportChat: { bn: 'WhatsApp সাপোর্ট', en: 'WhatsApp Support' },
  freeTrialActive: { bn: 'ফ্রি ট্রায়াল চলছে', en: 'Free Trial Active' },
  subscriptionActive: { bn: 'সাবস্ক্রিপশন বাকি', en: 'Subscription Left' },
  trialExpiredTitle: { bn: 'সাবস্ক্রিপশন শেষ হয়ে গেছে', en: 'Your Subscription Has Ended' },
  trialExpiredDesc: {
    bn: 'আপনার সাবস্ক্রিপশন শেষ হয়েছে, সব ফিচার ব্যবহার করতে আপনাকে সাবস্ক্রিপশন নিতে হবে। আপনার সকল শিক্ষার্থী, ব্যাচ ও পেমেন্ট তথ্য নিরাপদে সংরক্ষিত আছে।',
    en: 'Your subscription has ended. You need to subscribe to continue using all features. All your students, batches, and payment records remain safely saved.',
  },
  daysLeftLabel: { bn: 'দিন বাকি', en: 'days left' },
  upgradeNow: { bn: 'প্ল্যান নিন', en: 'Subscribe' },
  choosePlan: { bn: 'সাবস্ক্রিপশন প্ল্যান নির্বাচন করুন', en: 'Choose a Subscription Plan' },
  planMonthly: { bn: 'মাসিক প্ল্যান', en: 'Monthly Plan' },
  planQuarterly: { bn: '৬ মাসের প্ল্যান', en: '6-Month Plan' },
  planYearly: { bn: 'বার্ষিক প্ল্যান', en: 'Yearly Plan' },
  daysAccess: { bn: 'দিনের পূর্ণ অ্যাক্সেস', en: 'days full access' },
  bestValue: { bn: 'জনপ্রিয়', en: 'Popular' },
  saveMost: { bn: 'সর্বোচ্চ সাশ্রয়', en: 'Best Value' },
  payerPhone: { bn: 'যে নম্বর দিয়ে টাকা পাঠিয়েছেন', en: 'Number You Sent Money From' },
  activateSubscriptionBtn: { bn: 'সাবস্ক্রিপশন চালু করুন', en: 'Activate Subscription' },
  subscriptionActivatedMsg: {
    bn: 'সাবস্ক্রিপশন সফলভাবে চালু হয়েছে! এখন সব ফিচার ব্যবহার করতে পারবেন।',
    en: 'Subscription activated! All features are now unlocked.',
  },
  subscriptionHistory: { bn: 'সাবস্ক্রিপশন পেমেন্ট ইতিহাস', en: 'Subscription Payment History' },
  noSubscriptionPayments: { bn: 'এখনো কোনো সাবস্ক্রিপশন পেমেন্ট নেই।', en: 'No subscription payments yet.' },
  expiresOn: { bn: 'মেয়াদ শেষ', en: 'Expires on' },
  subscriptionLockedBadge: { bn: 'মেয়াদোত্তীর্ণ — লকড', en: 'Expired — Locked' },
  cardMethod: { bn: 'কার্ড', en: 'Card' },
  paymentInstructions: {
    bn: 'পছন্দের প্ল্যান নির্বাচন করে পেমেন্ট সম্পন্ন করুন এবং ট্রানজেকশন আইডি (TrxID) লিখে চালু করুন।',
    en: 'Select a plan, complete payment, and enter your Transaction ID (TrxID) to unlock access.',
  },
  subscriptionSubtitle: {
    bn: 'আপনার ১৫ দিনের ফ্রি ট্রায়াল এবং মাসিক সাবস্ক্রিপশন পরিচালনা করুন।',
    en: 'Manage your 15-day free trial and monthly subscription.',
  },
} as const;

export type TranslationKey = keyof typeof DICT;

export function translateMethod(method: string, lang: Language): string {
  if (lang === 'en') return method;
  const map: Record<string, string> = {
    Cash: 'নগদ',
    bKash: 'বিকাশ',
    Nagad: 'নগদ অ্যাপ',
    Bank: 'ব্যাংক',
  };
  return map[method] || method;
}

export function translateExpenseCategory(cat: string, lang: Language): string {
  if (lang === 'en') return cat;
  const map: Record<string, string> = {
    Rent: 'ভাড়া',
    'Utility Bills': 'ইউটিলিটি বিল',
    'Teacher Honorarium': 'শিক্ষক সম্মানী',
    'Printing & Sheets': 'প্রিন্টিং ও শিট',
    Marketing: 'মার্কেটিং',
    Equipment: 'সরঞ্জাম',
    Other: 'অন্যান্য',
  };
  return map[cat] || cat;
}

interface LanguageContextValue {
  lang: Language;
  setLang: (lang: Language) => void;
  t: (key: TranslationKey) => string;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Language>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === 'en' || saved === 'bn') return saved;
    } catch {
      // Ignore storage error
    }
    return 'bn'; // Default language: Bangla
  });

  useEffect(() => {
    document.documentElement.lang = lang;
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      // Ignore storage error
    }
  }, [lang]);

  const t = (key: TranslationKey): string => DICT[key][lang];

  return (
    <LanguageContext.Provider value={{ lang, setLang: setLangState, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used inside LanguageProvider');
  return ctx;
}
