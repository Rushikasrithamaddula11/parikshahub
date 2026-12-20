import { addMinutes, canTransition, isOverdue, reopenAllowed } from './lifecycle';
const start=new Date('2026-01-01T00:00:00.000Z');
const due=addMinutes(start,15);
const checks=[
  ['valid status transition',canTransition('OPEN','ASSIGNED')],
  ['invalid status transition rejected',!canTransition('CLOSED','IN_PROGRESS')],
  ['SLA deadline calculation',due.toISOString()==='2026-01-01T00:15:00.000Z'],
  ['overdue open ticket detected',isOverdue(new Date(due.getTime()+1),due,false)],
  ['terminal ticket excluded from overdue',!isOverdue(new Date(due.getTime()+1),due,true)],
  ['resolved ticket can reopen inside window',reopenAllowed(new Date('2026-01-05T00:00:00.000Z'),start,14)],
  ['resolved ticket cannot reopen outside window',!reopenAllowed(new Date('2026-02-01T00:00:00.000Z'),start,14)],
] as const;
let failed=0; for(const [name,ok] of checks){console.log(`${ok?'PASS':'FAIL'} ${name}`);if(!ok)failed++;}
console.log(`${checks.length-failed}/${checks.length} lifecycle assertions passed`); if(failed)process.exitCode=1;
