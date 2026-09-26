export interface User {
  id: string;
  name: string;
  email: string;
}

export interface Category {
  id: string;
  name: string;
  userId: string;
  createdAt: string;
}

export interface Expense {
  id: string;
  amount: string;
  note: string | null;
  date: string;
  userId: string;
  categoryId: string;
  category?: Category;
  recurringExpenseId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ExpenseSummary {
  year: number;
  month: number;
  total: number;
  byCategory: { categoryId: string; categoryName: string; total: number }[];
}

export interface Item {
  id: string;
  name: string;
  unit: string | null;
  /** Optional catalog unit price; drives auto-fill of list-item prices. */
  price: string | null;
  userId: string;
  categoryId: string;
  category?: Category;
  createdAt: string;
}

export interface ShoppingListItem {
  id: string;
  name: string;
  isChecked: boolean;
  price: string | null;
  quantity: string | null;
  unit: string | null;
  shoppingListId: string;
  itemId: string;
  categoryId: string;
  category?: Category;
  expenseId: string | null;
  createdAt: string;
}

export interface ShoppingList {
  id: string;
  title: string;
  userId: string;
  items: ShoppingListItem[];
  createdAt: string;
}

export type ReminderType = "TASK" | "CALL";

export interface Reminder {
  id: string;
  title: string;
  notes: string | null;
  type: ReminderType;
  dueAt: string;
  notifyBefore: number;
  isCompleted: boolean;
  userId: string;
  createdAt: string;
  updatedAt: string;
}

export interface ApiErrorBody {
  message: string;
}

export interface Income {
  id: string;
  amount: string;
  source: string;
  note: string | null;
  date: string;
  userId: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateIncomePayload {
  amount: number;
  source: string;
  note?: string;
  date: string;
}

export type UpdateIncomePayload = Partial<CreateIncomePayload>;

export interface IncomeQuery {
  month?: number;
  year?: number;
}

export interface IncomeSummary {
  year: number;
  month: number;
  total: number;
  count: number;
  bySource: { source: string; total: number; count: number }[];
}

export interface AssistantMonthTotals {
  year: number;
  month: number;
  label: string;
  /** Expense total. */
  total: number;
  count: number;
  byCategory: { categoryName: string; total: number; count: number }[];
  income: number;
  net: number;
  savingsRatePercent: number | null;
}

export interface AssistantContext {
  currency: string;
  currencySymbol: string;
  thisMonth: AssistantMonthTotals;
  prevMonth: AssistantMonthTotals;
  monthOverMonth: { changeAmount: number; changePercent: number | null };
  incomeMonthOverMonth: { changeAmount: number; changePercent: number | null };
  trend: {
    year: number;
    month: number;
    label: string;
    total: number;
    income: number;
    net: number;
  }[];
  averageMonthlyTotal: number;
  averageMonthlyIncome: number;
  averageMonthlyNet: number;
  topCategoryThisMonth: { categoryName: string; total: number; count: number } | null;
  biggestExpenseThisMonth: { amount: number; categoryName: string; date: string } | null;
  topIncomeSourceThisMonth: { source: string; total: number; count: number } | null;
}

/** The `/insights` endpoint returns the same shape the assistant uses internally. */
export type InsightsBundle = AssistantContext;

export interface AssistantQuery {
  question: string;
  month: number;
  year: number;
}

export interface AssistantAnswer {
  answer: string;
  context: AssistantContext;
}

export interface AuthResponse {
  user: User;
  accessToken: string;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface CreateCategoryPayload {
  name: string;
}

export interface CreateExpensePayload {
  amount: number;
  note?: string;
  date: string;
  categoryId: string;
}

export type UpdateExpensePayload = Partial<CreateExpensePayload>;

export interface ExpenseQuery {
  month?: number;
  year?: number;
  categoryId?: string;
  search?: string;
  minAmount?: number;
  maxAmount?: number;
}

export interface CreateShoppingListPayload {
  title: string;
  itemIds?: string[];
}

export type BillPaymentStatus = "UPCOMING" | "PAID" | "OVERDUE";

export interface Bill {
  id: string;
  name: string;
  amount: string | null;
  isVariable: boolean;
  dueDay: number;
  notifyBefore: number;
  isActive: boolean;
  userId: string;
  categoryId: string;
  category?: Category;
  createdAt: string;
  updatedAt: string;
}

export interface BillPayment {
  id: string;
  billId: string;
  userId: string;
  month: number;
  year: number;
  dueDate: string;
  status: BillPaymentStatus;
  amountPaid: string | null;
  paidAt: string | null;
  notifiedAt: string | null;
  expenseId: string | null;
  createdAt: string;
  updatedAt: string;
  bill: Bill;
}

export interface CreateBillPayload {
  name: string;
  amount?: number;
  isVariable: boolean;
  dueDay: number;
  notifyBefore: number;
  isActive?: boolean;
  categoryId: string;
}

export type UpdateBillPayload = Partial<Omit<CreateBillPayload, "amount">> & {
  amount?: number | null;
};

export interface MarkBillPaidPayload {
  amountPaid: number;
  paidDate?: string;
}

export interface BillPeriodQuery {
  month?: number;
  year?: number;
}

export interface BillSummary {
  year: number;
  month: number;
  billed: number;
  paid: number;
  outstanding: number;
  count: number;
  byStatus: Record<BillPaymentStatus, number>;
}

export type AgendaKind =
  | "reminder"
  | "bill"
  | "recurring-expense"
  | "job-deadline"
  | "document"
  | "health";

export interface AgendaItem {
  id: string;
  kind: AgendaKind;
  title: string;
  subtitle: string | null;
  date: string;
  amount: number | null;
  status: string | null;
  href: string;
  overdue: boolean;
}

export interface AgendaResponse {
  days: number;
  count: number;
  overdueCount: number;
  totalAmount: number;
  items: AgendaItem[];
}

export interface CreateItemPayload {
  name: string;
  categoryId: string;
  unit?: string;
  price?: number;
}

export type UpdateItemPayload = Omit<Partial<CreateItemPayload>, "unit" | "price"> & {
  unit?: string | null;
  price?: number | null;
};

export interface AddShoppingListItemPayload {
  itemId: string;
  quantity?: number;
  price?: number;
}

export interface UpdateItemQuantityPayload {
  quantity: number | null;
}

export interface UpdateItemPricePayload {
  price: number | null;
}

export interface CompleteListPayload {
  items: { itemId: string; price?: number }[];
}

export interface CreateReminderPayload {
  title: string;
  notes?: string;
  type?: ReminderType;
  dueAt: string;
  notifyBefore?: number;
}

export type UpdateReminderPayload = Partial<CreateReminderPayload> & { isCompleted?: boolean };

export type RecurrenceFrequency = "DAILY" | "WEEKLY" | "MONTHLY" | "YEARLY";

export interface RecurringExpense {
  id: string;
  amount: string;
  note: string | null;
  categoryId: string;
  category?: Category;
  frequency: RecurrenceFrequency;
  startDate: string;
  nextRunDate: string;
  endDate: string | null;
  isActive: boolean;
  /** DAILY-only: skip occurrences that land on a day in weekendDays. */
  skipWeekends: boolean;
  /** Weekday numbers treated as weekend, 0 = Sunday … 6 = Saturday. */
  weekendDays: number[];
  createdAt: string;
  updatedAt: string;
}

export interface CreateRecurringExpensePayload {
  amount: number;
  note?: string;
  categoryId: string;
  frequency: RecurrenceFrequency;
  startDate: string;
  endDate?: string;
  skipWeekends?: boolean;
  weekendDays?: number[];
}

export interface UpdateRecurringExpensePayload {
  amount?: number;
  note?: string;
  categoryId?: string;
  endDate?: string | null;
  isActive?: boolean;
  skipWeekends?: boolean;
  weekendDays?: number[];
}

export interface PushSubscriptionPayload {
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
}

export type DebtDirection = "LENT" | "BORROWED";

export interface Debt {
  id: string;
  personName: string;
  direction: DebtDirection;
  amount: string;
  note: string | null;
  date: string;
  isSettled: boolean;
  settledAt: string | null;
  userId: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateDebtPayload {
  personName: string;
  direction: DebtDirection;
  amount: number;
  note?: string;
  date: string;
}

export type UpdateDebtPayload = Partial<CreateDebtPayload> & { isSettled?: boolean };

export interface DebtQuery {
  settled?: boolean;
  direction?: DebtDirection;
}

export interface DebtSummary {
  totalOwedToMe: number;
  totalIOwe: number;
  net: number;
  byPerson: { personName: string; net: number }[];
}

export type JournalMood = "GREAT" | "GOOD" | "OKAY" | "LOW" | "STRESSED";

export interface JournalEntry {
  id: string;
  title: string;
  content: string;
  mood: JournalMood | null;
  entryDate: string;
  userId: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateJournalEntryPayload {
  title: string;
  content: string;
  mood?: JournalMood;
  entryDate: string;
}

export type UpdateJournalEntryPayload = Partial<CreateJournalEntryPayload> & {
  mood?: JournalMood | null;
};

export interface JournalQuery {
  month?: number;
  year?: number;
}

export type HealthReminderType = "MEDICINE" | "DOCTOR" | "WATER" | "EXERCISE" | "OTHER";
export type HealthReminderFrequency = "ONCE" | "DAILY" | "WEEKLY" | "MONTHLY";

export interface HealthReminder {
  id: string;
  title: string;
  notes: string | null;
  type: HealthReminderType;
  frequency: HealthReminderFrequency;
  dueAt: string;
  notifyBefore: number;
  isCompleted: boolean;
  userId: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateHealthReminderPayload {
  title: string;
  notes?: string;
  type: HealthReminderType;
  frequency?: HealthReminderFrequency;
  dueAt: string;
  notifyBefore?: number;
}

export type UpdateHealthReminderPayload = Partial<CreateHealthReminderPayload> & {
  isCompleted?: boolean;
};

export type DocumentType =
  | "PASSPORT"
  | "NID"
  | "INSURANCE"
  | "WARRANTY"
  | "LICENSE"
  | "CERTIFICATE"
  | "OTHER";

export interface DocumentRecord {
  id: string;
  title: string;
  type: DocumentType;
  identifier: string | null;
  notes: string | null;
  issuer: string | null;
  issuedAt: string | null;
  expiresAt: string | null;
  reminderDate: string | null;
  storageLocation: string | null;
  userId: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateDocumentPayload {
  title: string;
  type: DocumentType;
  identifier?: string;
  notes?: string;
  issuer?: string;
  issuedAt?: string;
  expiresAt?: string;
  reminderDate?: string;
  storageLocation?: string;
}

export type JobApplicationStatus =
  | "NOT_APPLIED"
  | "APPLIED"
  | "ASSESSMENT"
  | "INTERVIEW"
  | "OFFER"
  | "REJECTED";

export type JobApplicationMethod = "EMAIL" | "FORM";

export interface JobApplication {
  id: string;
  companyName: string;
  role: string;
  jobUrl: string | null;
  /** Raw pasted job post — requirements, responsibilities, etc. */
  description: string | null;
  status: JobApplicationStatus;
  appliedDate: string;
  /** How the application was submitted; null when not applicable yet. */
  applicationMethod: JobApplicationMethod | null;
  /** Application deadline; null means N/A. */
  deadline: string | null;
  userId: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateJobApplicationPayload {
  companyName: string;
  role: string;
  jobUrl?: string;
  description?: string;
  status?: JobApplicationStatus;
  appliedDate?: string;
  applicationMethod?: JobApplicationMethod | null;
  deadline?: string | null;
}

export type UpdateJobApplicationPayload = Partial<
  Omit<CreateJobApplicationPayload, "jobUrl" | "description">
> & {
  jobUrl?: string | null;
  description?: string | null;
};

export interface JobApplicationQuery {
  status?: JobApplicationStatus;
}

export interface JobApplicationSummary {
  total: number;
  byStatus: Record<JobApplicationStatus, number>;
}

export type JobLeadStatus = "NEW" | "PROMOTED" | "DISMISSED" | "ARCHIVED";

export type JobLeadRelevance = "high" | "medium" | "low";

export interface JobLead {
  id: string;
  rawText: string;
  sourceUrl: string | null;
  isJobPost: boolean | null;
  title: string | null;
  companyName: string | null;
  location: string | null;
  deadline: string | null;
  relevance: JobLeadRelevance | null;
  summary: string | null;
  processedAt: string | null;
  processingError: string | null;
  status: JobLeadStatus;
  promotedApplicationId: string | null;
  promotedApplication?: JobApplication | null;
  capturedAt: string;
  updatedAt: string;
}

export interface CaptureJobLeadPayload {
  rawText: string;
  sourceUrl?: string;
}

export interface PromoteJobLeadPayload {
  companyName: string;
  role: string;
  jobUrl?: string;
  deadline?: string | null;
}

export interface JobLeadSummary {
  total: number;
  byStatus: Record<JobLeadStatus, number>;
}

export type UpdateDocumentPayload = Partial<CreateDocumentPayload> & {
  identifier?: string | null;
  notes?: string | null;
  issuer?: string | null;
  issuedAt?: string | null;
  expiresAt?: string | null;
  reminderDate?: string | null;
  storageLocation?: string | null;
};
