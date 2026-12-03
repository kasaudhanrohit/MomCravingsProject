export interface ContactMessage {
  name: string;
  email: string;
  mobile: string;
  subject: 'GENERAL' | 'BULK_ORDER' | 'SUBSCRIPTION' | 'FEEDBACK';
  message: string;
}
