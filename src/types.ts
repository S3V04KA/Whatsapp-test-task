export interface SendMessageCommand {
  action: "send";
  to: string;
  message: string;
}

export interface IncomingMessage {
  from: string;
  message: string;
  timestamp: number;
}
