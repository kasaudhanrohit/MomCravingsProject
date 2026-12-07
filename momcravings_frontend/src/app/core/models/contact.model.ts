export interface ContactMessage {
  name: string;
  email: string;
  mobile: string;
  subject: 'GENERAL' | 'BULK_ORDER' | 'SUBSCRIPTION' | 'FEEDBACK';
  message: string;
}

/** A stored contact message as the admin sees it (GET /contact-messages). */
export interface ContactMessageRecord extends ContactMessage {
  id: string;
  /** e.g. ENQ-20261207-4821. */
  reference: string;
  createdAt: string;
}
