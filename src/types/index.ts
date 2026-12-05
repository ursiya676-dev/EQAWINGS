export type ServiceCategory = 'finance' | 'digital' | 'learning' | 'publishing';

export interface ServiceItem {
  id: string;
  category: ServiceCategory;
  categoryLabel: string;
  shortTitle: string;
  title: string;
  tagline: string;
  icon: 'trending-up' | 'megaphone' | 'graduation-cap' | 'book-open';
  image: string;
  summary: string;
  description: string;
  offerings: string[];
  idealFor: string[];
}

export interface LocalInquiry {
  id: string;
  service: string;
  name: string;
  gmail: string;
  mobile: string;
  note?: string;
  createdAt: string;
  status?: LeadStatus;
  source?: string;
}

export type AppRole = 'super_admin' | 'manager' | 'employee';

export type CustomerStatus = 'active' | 'inactive' | 'vip';

export interface CustomerRecord {
  id: string;
  name: string;
  email: string;
  phone: string;
  company?: string;
  vertical: string;
  status: CustomerStatus;
  notes?: string;
  createdAt: string;
}

export type LeadStatus = 'new' | 'contacted' | 'qualified' | 'proposal' | 'won' | 'lost';

export interface LeadRecord {
  id: string;
  name: string;
  email: string;
  phone: string;
  service: string;
  source: string;
  status: LeadStatus;
  followUpDate?: string;
  notes?: string;
  createdAt: string;
}

export type ProjectStatus = 'planning' | 'in_progress' | 'review' | 'completed' | 'on_hold';
export type PriorityLevel = 'low' | 'medium' | 'high' | 'urgent';

export interface ProjectRecord {
  id: string;
  title: string;
  clientName?: string;
  vertical: string;
  status: ProjectStatus;
  priority: PriorityLevel;
  progress: number;
  deadline?: string;
  assignee?: string;
}

export type TransactionType = 'income' | 'expense';

export interface TransactionRecord {
  id: string;
  type: TransactionType;
  category: string;
  amount: number;
  description: string;
  date: string;
  paymentMethod?: string;
}

export interface InvoiceRecord {
  id: string;
  invoiceNumber: string;
  customerName: string;
  amount: number;
  status: 'draft' | 'sent' | 'paid' | 'overdue';
  dueDate: string;
}
