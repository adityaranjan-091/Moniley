export type LandingIconName =
  | "Zap"
  | "PieChart"
  | "Shield"
  | "Target"
  | "Wallet"
  | "MessageSquareText"
  | "BarChart3"
  | "Upload"
  | "Tag"
  | "TrendingUp";

export interface FeatureItem {
  iconName: LandingIconName;
  title: string;
  description: string;
}

export interface StepItem {
  number: string;
  title: string;
  description: string;
}

export interface TestimonialItem {
  name: string;
  role: string;
  content: string;
  rating: number;
}

export const FEATURES: FeatureItem[] = [
  {
    iconName: "Zap",
    title: "Lightning Fast",
    description:
      "Instantly view your financial data with a dashboard that loads in milliseconds, keeping you focused on what matters.",
  },
  {
    iconName: "PieChart",
    title: "Smart Analytics",
    description:
      "Visual breakdowns of your expenses help you understand exactly where your money goes with interactive charts.",
  },
  {
    iconName: "Shield",
    title: "Bank-grade Security",
    description:
      "Your financial data is encrypted and securely stored. We prioritize your privacy and never share your information.",
  },
  {
    iconName: "Target",
    title: "Savings Goals",
    description:
      "Set financial targets and track your progress with visual milestones. Stay motivated as you watch your savings grow.",
  },
  {
    iconName: "Wallet",
    title: "Budget Management",
    description:
      "Create custom budgets for every category. Get real-time alerts when you're approaching your spending limits.",
  },
  {
    iconName: "MessageSquareText",
    title: "AI Financial Assistant",
    description:
      "Chat with our AI-powered assistant to get personalized financial advice, spending insights, and smart recommendations.",
  },
];

export const EXTENDED_FEATURES: FeatureItem[] = [
  {
    iconName: "BarChart3",
    title: "Detailed Reports",
    description:
      "Generate comprehensive financial reports with beautiful visualizations. Export PDFs or share with your accountant.",
  },
  {
    iconName: "Upload",
    title: "Easy Import",
    description:
      "Import transactions from CSV, bank statements, or connect directly. Set up once and let the data flow automatically.",
  },
  {
    iconName: "Tag",
    title: "Smart Categories",
    description:
      "Auto-categorize your transactions with intelligent tagging. Create custom categories that match your lifestyle.",
  },
  {
    iconName: "TrendingUp",
    title: "Income Tracking",
    description:
      "Track multiple income streams, monitor growth trends, and forecast your future earnings with predictive analytics.",
  },
];

export const STEPS: StepItem[] = [
  {
    number: "01",
    title: "Create Your Account",
    description:
      "Sign up in seconds — no credit card required. Get instant access to your personal financial dashboard.",
  },
  {
    number: "02",
    title: "Add Your Transactions",
    description:
      "Import bank statements, manually add entries, or use our smart capture. AI auto-categorizes everything.",
  },
  {
    number: "03",
    title: "Watch Your Wealth Grow",
    description:
      "Set budgets, track goals, and get AI-powered insights. Make smarter financial decisions every day.",
  },
];

export const TESTIMONIALS: TestimonialItem[] = [
  {
    name: "Sarah Chen",
    role: "Freelance Designer",
    content:
      "Moniley completely transformed how I manage my freelance income. The AI insights helped me identify spending leaks I never knew existed.",
    rating: 5,
  },
  {
    name: "Marcus Johnson",
    role: "Small Business Owner",
    content:
      "Finally, a finance app that understands business owners. The automated categorization saves me hours every month during tax season.",
    rating: 5,
  },
  {
    name: "Elena Rodriguez",
    role: "Software Engineer",
    content:
      "I tried every budgeting app out there. Moniley is the only one that stuck. Clean, fast, and genuinely useful insights.",
    rating: 5,
  },
];

export const NAV_LINKS = [
  { href: "#features", label: "Features" },
  { href: "#how-it-works", label: "How it works" },
  { href: "#testimonials", label: "Testimonials" },
];
