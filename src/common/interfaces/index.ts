export interface JoinRoomPayload {
  roomId: string;
  userId: string;
}

export interface LeaveRoomPayload {
  roomId: string;
  userId: string;
}

export interface SendMessagePayload {
  roomId: string;
  senderId: string;
  content: string;
  timestamp: number;
}

export interface EditMessagePayload {
  messageId: string;
  content: string;
  editorId: string;
}

export interface DeleteMessagePayload {
  messageId: string;
  deleterId: string;
}

export interface TypingPayload {
  roomId: string;
  userId: string;
}

export interface PresenceUpdatePayload {
  roomId: string;
  onlineUsers: string[];
}

export interface AuthenticatedSocket {
  userId: string;
  username: string;
}
