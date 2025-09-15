import { db } from '../db';
import { serviceReportsTable, jobsTable, techniciansTable, equipmentTable } from '../db/schema';
import { type CreateServiceReportInput, type ServiceReport } from '../schema';
import { eq } from 'drizzle-orm';

export const createServiceReport = async (input: CreateServiceReportInput): Promise<ServiceReport> => {
  try {
    // Validate that the job exists
    const existingJob = await db.select()
      .from(jobsTable)
      .where(eq(jobsTable.id, input.job_id))
      .execute();

    if (existingJob.length === 0) {
      throw new Error(`Job with id ${input.job_id} not found`);
    }

    // Validate that the technician exists
    const existingTechnician = await db.select()
      .from(techniciansTable)
      .where(eq(techniciansTable.id, input.technician_id))
      .execute();

    if (existingTechnician.length === 0) {
      throw new Error(`Technician with id ${input.technician_id} not found`);
    }

    // Validate equipment if provided
    if (input.equipment_id) {
      const existingEquipment = await db.select()
        .from(equipmentTable)
        .where(eq(equipmentTable.id, input.equipment_id))
        .execute();

      if (existingEquipment.length === 0) {
        throw new Error(`Equipment with id ${input.equipment_id} not found`);
      }
    }

    // Insert service report record
    const result = await db.insert(serviceReportsTable)
      .values({
        job_id: input.job_id,
        technician_id: input.technician_id,
        equipment_id: input.equipment_id,
        checklist_completed: false, // Default value
        work_performed: input.work_performed,
        parts_used: input.parts_used,
        recommendations: input.recommendations,
        customer_signature: input.customer_signature,
        photos: input.photos
      })
      .returning()
      .execute();

    const serviceReport = result[0];
    return {
      ...serviceReport
    };
  } catch (error) {
    console.error('Service report creation failed:', error);
    throw error;
  }
};