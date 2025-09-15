import { db } from '../db';
import { techniciansTable } from '../db/schema';
import { type CreateTechnicianInput, type Technician } from '../schema';

export const createTechnician = async (input: CreateTechnicianInput): Promise<Technician> => {
  try {
    // Insert technician record
    const result = await db.insert(techniciansTable)
      .values({
        name: input.name,
        email: input.email,
        phone: input.phone,
        skills: input.skills, // JSONB array - no conversion needed
        hourly_rate: input.hourly_rate !== null ? input.hourly_rate.toString() : null, // Convert number to string for numeric column
        is_active: input.is_active
      })
      .returning()
      .execute();

    // Convert numeric fields back to numbers before returning
    const technician = result[0];
    return {
      ...technician,
      skills: technician.skills as Array<'hvac_installation' | 'electrical' | 'plumbing' | 'refrigeration' | 'heating' | 'ventilation'>, // Type assertion for skills
      hourly_rate: technician.hourly_rate !== null ? parseFloat(technician.hourly_rate) : null // Convert string back to number
    };
  } catch (error) {
    console.error('Technician creation failed:', error);
    throw error;
  }
};