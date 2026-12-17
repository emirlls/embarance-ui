export interface ClaimNote {
  id: string;
  claimFileId: string;
  text: string;
  creatorId: string | null;
  creationTime: string;
}

export interface ClaimTask {
  id: string;
  claimFileId: string;
  claimNumber: string;
  title: string;
  description: string | null;
  assignedUserId: string | null;
  dueAt: string | null;
  status: number;
  isOverdue: boolean;
  closedByUserId: string | null;
  closedAt: string | null;
  creatorId: string | null;
  creationTime: string;
}

export interface TaskInput {
  title: string;
  description: string | null;
  assignedUserId: string | null;
  dueAt: string | null;
}
