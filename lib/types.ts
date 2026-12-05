import type { ObjectId } from "mongodb";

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

export interface User {
  _id?: ObjectId | string;
  firebaseUid?: string;
  email: string;
  name?: string;
  image?: string;
  settings?: UserSettings;
  createdAt?: Date | string;
  updatedAt?: Date | string;
}

export interface Category {
  _id?: ObjectId | string;
  userId: string;
  name: string;
  type: TransactionType;
  color?: string;
  icon?: string;
  isDefault?: boolean;
  createdAt?: Date | string;
  updatedAt?: Date | string;
}

export interface Transaction {
  _id?: ObjectId | string;
  userId: string;
  type: TransactionType;
  amount: number;
  categoryId?: ObjectId | string;
  category?: string;
  description?: string;
  notes?: string;
  date: Date | string;
  source?: string;
  batchId?: string;
  createdAt?: Date | string;
  updatedAt?: Date | string;
}

export interface Budget {
  _id?: ObjectId | string;
  userId: string;
  categoryId?: ObjectId | string | null;
  category?: string;
  amount: number;
  createdAt?: Date | string;
  updatedAt?: Date | string;
}

export interface BudgetWithStats extends Budget {
  _id: string;
  category: string;
  spent: number;
  percentage: number;
}

export interface Goal {
  _id?: ObjectId | string;
  userId: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
  category?: string;
  deadline?: string;
  createdAt?: Date | string;
  updatedAt?: Date | string;
}

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  timestamp?: Date | string;
}

export interface ChatConversation {
  _id?: ObjectId | string;
  userId: string;
  title: string;
  messages: ChatMessage[];
  createdAt?: Date | string;
  updatedAt?: Date | string;
}

export interface DashboardData {
  totalBalance: number;
  monthlyIncome: number;
  monthlyExpense: number;
  netSavings: number;
  expenseBreakdown: Array<{ name: string; value: number; color: string }>;
  recentTransactions: Array<{
    _id: string;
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
    _id: string;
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
