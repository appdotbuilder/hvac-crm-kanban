import { z } from 'zod';
import { db } from '../db';
import { techniciansTable } from '../db/schema';
import { type Technician, technicianSkillSchema } from '../schema';
import { eq } from 'drizzle-orm';

type TechnicianSkill = z.infer<typeof technicianSkillSchema>;

export const getTechnicians = async (): Promise<Technician[]> => {
  try {
    const results = await db.select()
      .from(techniciansTable)
      .where(eq(techniciansTable.is_active, true))
      .execute();

    // Convert numeric fields back to numbers and ensure proper typing
    return results.map(technician => ({
      ...technician,
      skills: technician.skills as TechnicianSkill[],
      hourly_rate: technician.hourly_rate ? parseFloat(technician.hourly_rate) : null
    }));
  } catch (error) {
    console.error('Failed to fetch technicians:', error);
    throw error;
  }
};