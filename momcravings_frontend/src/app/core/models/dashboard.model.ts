export interface DashboardSummary {
  todaysOrders: number;
  totalRevenue: number;
  pendingOrders: number;
  activeSubscriptions: number;
  totalCustomers: number;
  completedDeliveries: number;
}

export interface ChartPoint {
  label: string;
  value: number;
}

export interface ChartSeries {
  name: string;
  points: ChartPoint[];
}

export type ReportType =
  | 'DAILY_SALES'
  | 'WEEKLY_SALES'
  | 'MONTHLY_SALES'
  | 'LUNCH_SALES'
  | 'DINNER_SALES'
  | 'SUBSCRIPTION_REVENUE'
  | 'COD_COLLECTION'
  | 'ONLINE_COLLECTION';

export interface ReportRow {
  [column: string]: string | number;
}

export interface Report {
  type: ReportType;
  title: string;
  columns: string[];
  rows: ReportRow[];
  total: number;
}
