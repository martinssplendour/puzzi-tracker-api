export interface ChatMessage {
  id: string;
  userId: string;
  role: "user" | "assistant";
  text: string;
  createdAt: string;
}

export type CycleStage = "menstrual" | "follicular" | "ovulation" | "luteal";

export interface CompanionNotification {
  id: string;
  userId: string;
  title: string;
  body: string;
  kind: "checkin" | "reminder";
  stage: CycleStage;
  dueAt: string;
  createdAt: string;
  delivered: boolean;
}
