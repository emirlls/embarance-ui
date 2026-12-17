import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { workApi } from './api';
import type { TaskInput } from './types';

export const workKeys = {
  notes: (claimId: string) => ['work', 'notes', claimId] as const,
  tasks: (claimId: string) => ['work', 'tasks', claimId] as const,
  myTasks: (status: number | undefined, page: number) => ['work', 'mine', status, page] as const,
};

export const useNotes = (claimId: string) => useQuery({ queryKey: workKeys.notes(claimId), queryFn: () => workApi.notes(claimId) });
export const useTasks = (claimId: string) => useQuery({ queryKey: workKeys.tasks(claimId), queryFn: () => workApi.tasks(claimId) });
export const useMyTasks = (status: number | undefined, page: number) =>
  useQuery({ queryKey: workKeys.myTasks(status, page), queryFn: () => workApi.myTasks(status, page), placeholderData: keepPreviousData });

/** Notes and tasks also show on the claim's timeline. */
const useWorkChanged = () => {
  const queryClient = useQueryClient();
  return () => {
    void queryClient.invalidateQueries({ queryKey: ['work'] });
    void queryClient.invalidateQueries({ queryKey: ['claims', 'timeline'] });
  };
};

export const useAddNote = (claimId: string) => {
  const changed = useWorkChanged();
  return useMutation({ mutationFn: (text: string) => workApi.addNote(claimId, text), onSuccess: changed });
};

export const useDeleteNote = () => {
  const changed = useWorkChanged();
  return useMutation({ mutationFn: workApi.deleteNote, onSuccess: changed });
};

export const useSaveTask = (claimId: string) => {
  const changed = useWorkChanged();
  return useMutation({
    mutationFn: ({ id, input }: { id?: string; input: TaskInput }) => (id ? workApi.updateTask(id, input) : workApi.createTask(claimId, input)),
    onSuccess: changed,
  });
};

export const useCloseTask = () => {
  const changed = useWorkChanged();
  return useMutation({
    mutationFn: ({ id, complete }: { id: string; complete: boolean }) => (complete ? workApi.completeTask(id) : workApi.cancelTask(id)),
    onSuccess: changed,
  });
};
