import { http } from '@/shared/api/http';
import { pageOf, type ListResult, type PagedResult } from '@/shared/api/paging';
import type { ClaimNote, ClaimTask, TaskInput } from './types';

export const workApi = {
  notes: async (claimId: string) => (await http.get<ListResult<ClaimNote>>(`/api/app/claims/${claimId}/notes`)).data.items,
  addNote: async (claimId: string, text: string) => (await http.post<ClaimNote>(`/api/app/claims/${claimId}/notes`, { text })).data,
  deleteNote: async (id: string) => {
    await http.delete(`/api/app/notes/${id}`);
  },
  tasks: async (claimId: string) => (await http.get<ListResult<ClaimTask>>(`/api/app/claims/${claimId}/tasks`)).data.items,
  myTasks: async (status: number | undefined, page: number) =>
    (await http.get<PagedResult<ClaimTask>>('/api/app/tasks', { params: { status, ...pageOf(page) } })).data,
  createTask: async (claimId: string, input: TaskInput) => (await http.post<ClaimTask>(`/api/app/claims/${claimId}/tasks`, input)).data,
  updateTask: async (id: string, input: TaskInput) => (await http.put<ClaimTask>(`/api/app/tasks/${id}`, input)).data,
  completeTask: async (id: string) => (await http.post<ClaimTask>(`/api/app/tasks/${id}/complete`)).data,
  cancelTask: async (id: string) => (await http.post<ClaimTask>(`/api/app/tasks/${id}/cancel`)).data,
};
