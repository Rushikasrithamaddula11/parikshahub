export const transitions: Record<string, string[]> = {
  OPEN: ['ASSIGNED', 'IN_PROGRESS', 'ESCALATED', 'CLOSED'],
  ASSIGNED: ['IN_PROGRESS', 'WAITING_FOR_CANDIDATE', 'ESCALATED', 'RESOLVED', 'OPEN'],
  IN_PROGRESS: ['WAITING_FOR_CANDIDATE', 'ESCALATED', 'RESOLVED', 'ASSIGNED'],
  WAITING_FOR_CANDIDATE: ['IN_PROGRESS', 'RESOLVED', 'CLOSED'],
  ESCALATED: ['IN_PROGRESS', 'ASSIGNED', 'RESOLVED'],
  RESOLVED: ['REOPENED', 'CLOSED'],
  CLOSED: [],
  REOPENED: ['ASSIGNED', 'IN_PROGRESS', 'ESCALATED'],
};
export function canTransition(from: string, to: string): boolean { return transitions[from]?.includes(to) ?? false; }
export function addMinutes(date: Date, minutes: number): Date { return new Date(date.getTime() + minutes * 60_000); }
export function isOverdue(now: Date, dueAt: Date | null, terminal: boolean): boolean { return !terminal && Boolean(dueAt && dueAt.getTime() < now.getTime()); }
export function reopenAllowed(now: Date, resolvedAt: Date | null, windowDays = 14): boolean {
  return Boolean(resolvedAt && now.getTime() <= resolvedAt.getTime() + windowDays * 86_400_000);
}
