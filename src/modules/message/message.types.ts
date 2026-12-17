export interface Message {
  id: string;
  chatId: string;
  senderId: string;
  /** null once the message has been deleted */
  text: string | null;
  createdAt: Date;
  editedAt: Date | null;
  isDeleted: boolean;
  /** userId -> time the user read the message */
  readBy: Record<string, Date>;
}

export interface ReadReceipt {
  chatId: string;
  messageId: string;
  userId: string;
  readAt: Date;
}

export interface LastSeen {
  chatId: string;
  userId: string;
  messageId: string;
  messageCreatedAt: Date;
}
