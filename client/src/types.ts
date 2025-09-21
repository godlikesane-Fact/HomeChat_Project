export interface Message {
  id: number;
  parentId: number | null;
  content: string;
  createdAt: string;
  replies: Message[];
}
