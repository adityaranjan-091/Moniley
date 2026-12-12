export type TransactionType = "income" | "expense";

export interface NotificationSettings {
  emailNotifications: boolean;
  pushNotifications: boolean;
  inAppNotifications: boolean;
  budgetAlerts: boolean;
  largeTransactionAlerts: boolean;
  lowBalanceAlerts: boolean;
  goalMilestones: boolean;
}

export interface GeneralSettings {
  currency?: string;
}

export interface UserSettings {
  notifications?: Partial<NotificationSettings>;
  general?: GeneralSettings;
}

export interface Category {
  id: string;
  name: string;
  type: TransactionType;
  color: string;
  icon: string;
  isDefault?: boolean;
  createdAt?: string;
}

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  categoryId?: string | null;
  category: string;
  description: string;
  notes?: string;
  date: string;
  source?: string;
  batchId?: string | null;
  createdAt?: string;
}

export interface BudgetWithStats {
  id: string;
  categoryId: string;
  category: string;
  categoryColor?: string;
  categoryIcon?: string;
  amount: number;
  spent: number;
  percentage: number;
}

export interface Goal {
  id: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
  category: string;
  deadline?: string | null;
  createdAt?: string;
}

export interface ChatMessage {
  id?: string;
  role: "user" | "assistant";
  content: string;
  createdAt?: string;
}

export interface ChatConversation {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
}

export interface DashboardData {
  totalBalance: number;
  monthlyIncome: number;
  monthlyExpense: number;
  netSavings: number;
  expenseBreakdown: Array<{ name: string; value: number; color: string }>;
  recentTransactions: Array<{
    id: string;
    description: string;
    amount: number;
    type: TransactionType;
    date: string;
    category: string;
  }>;
}

export interface ReportData {
  summary: { income: number; expense: number; net: number };
  comparison: { income: number; expense: number; net: number };
  chartData: Array<{ name: string; income: number; expense: number }>;
  categoryBreakdown: Array<{ name: string; value: number; color: string }>;
  incomeBreakdown: Array<{ name: string; value: number; color: string }>;
  topTransactions: Array<{
    id: string;
    description: string;
    category: string;
    amount: number;
    date: string;
  }>;
  insights: {
    savingsRate: number;
    dailyAverageExpense: number;
    dailyAverageIncome: number;
    highestSpendPeriod: { name: string; amount: number };
    totalTransactions: number;
    incomeTransactions: number;
    expenseTransactions: number;
  };
  period: { type: "monthly" | "yearly"; month: number; year: number };
}

export interface ParsedImportTransaction {
  _tempId: string;
  date: string;
  description: string;
  amount: number;
  type: TransactionType;
  category: string;
  selected: boolean;
}
