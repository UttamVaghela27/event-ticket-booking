export type VerifyTicketResultType =
  | 'ALLOWED'
  | 'ALREADY_USED'
  | 'CANCELLED'
  | 'INVALID'
  | 'NOT_FOUND';

export interface VerifyTicketResponse {
  result: VerifyTicketResultType;
  message: string;
  bookingId?: number;
  eventName?: string;
  eventCode?: string;
  attendeeName?: string;
  tickets?: number;
  checkedInAt?: string | null;
}
