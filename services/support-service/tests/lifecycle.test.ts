import { describe, expect, it } from 'vitest';
import { addMinutes, canTransition, isOverdue, reopenAllowed } from '../src/lifecycle';

describe('support ticket lifecycle and SLA helpers', () => {
  it('allows only defined state transitions', () => { expect(canTransition('OPEN','ASSIGNED')).toBe(true); expect(canTransition('CLOSED','IN_PROGRESS')).toBe(false); });
  it('requires a supported path to resolution', () => { expect(canTransition('IN_PROGRESS','RESOLVED')).toBe(true); expect(canTransition('OPEN','RESOLVED')).toBe(false); });
  it('calculates deadlines in minutes', () => { expect(addMinutes(new Date('2026-01-01T00:00:00Z'),15).toISOString()).toBe('2026-01-01T00:15:00.000Z'); });
  it('detects overdue non-terminal tickets', () => { const due=new Date('2026-01-01T00:15:00Z'); expect(isOverdue(new Date(due.getTime()+1),due,false)).toBe(true); });
  it('does not mark terminal tickets overdue', () => { const due=new Date('2026-01-01T00:15:00Z'); expect(isOverdue(new Date(due.getTime()+1),due,true)).toBe(false); });
  it('reopens only inside configured window', () => { const resolved=new Date('2026-01-01T00:00:00Z'); expect(reopenAllowed(new Date('2026-01-10T00:00:00Z'),resolved,14)).toBe(true); expect(reopenAllowed(new Date('2026-01-20T00:00:00Z'),resolved,14)).toBe(false); });
});
