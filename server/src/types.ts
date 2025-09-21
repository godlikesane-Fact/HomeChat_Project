export interface MessageRecord {
  id: number;
  parentId: number | null;
  content: string;
  createdAt: string;
}

export interface MessageNode extends MessageRecord {
  replies: MessageNode[];
}
