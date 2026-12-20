import 'dotenv/config';
import { PrismaClient } from './generated/prisma-client';
const prisma = new PrismaClient();
const categories = ['Payment Issue','Application Issue','Admit Card Issue','Candidate Photo Correction','Examination Centre Issue','Examination Shift Issue','Answer Sheet Issue','Answer Key Objection','Result / Marks Discrepancy','Merit List Issue','Selection Notification Issue','Account / Login Issue','Other'];
const sla: Record<string, [number, number]> = { CRITICAL:[15,240], HIGH:[30,480], MEDIUM:[240,2880], LOW:[480,7200] };
async function main() {
  for (const name of categories) {
    const category = await prisma.supportCategory.upsert({ where:{name}, update:{isActive:true}, create:{name,description:`Candidate support requests for ${name.toLowerCase()}.`,defaultPriority:name==='Payment Issue'?'HIGH':'MEDIUM'} });
    for (const [priority, [firstResponseMinutes,resolutionMinutes]] of Object.entries(sla)) await prisma.supportSLA.upsert({where:{categoryId_priority:{categoryId:category.id,priority:priority as 'LOW'|'MEDIUM'|'HIGH'|'CRITICAL'}},update:{firstResponseMinutes,resolutionMinutes,isActive:true},create:{categoryId:category.id,priority:priority as 'LOW'|'MEDIUM'|'HIGH'|'CRITICAL',firstResponseMinutes,resolutionMinutes}});
  }
}
main().finally(()=>prisma.$disconnect());
