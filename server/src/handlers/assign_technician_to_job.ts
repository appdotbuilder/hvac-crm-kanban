import { db } from '../db';
import { jobAssignmentsTable, jobsTable, techniciansTable } from '../db/schema';
import { type CreateJobAssignmentInput, type JobAssignment } from '../schema';
import { eq, and } from 'drizzle-orm';

export const assignTechnicianToJob = async (input: CreateJobAssignmentInput): Promise<JobAssignment> => {
  try {
    // Validate that job exists
    const jobExists = await db.select()
      .from(jobsTable)
      .where(eq(jobsTable.id, input.job_id))
      .execute();

    if (jobExists.length === 0) {
      throw new Error(`Job with ID ${input.job_id} not found`);
    }

    // Validate that technician exists and is active
    const technicianExists = await db.select()
      .from(techniciansTable)
      .where(
        and(
          eq(techniciansTable.id, input.technician_id),
          eq(techniciansTable.is_active, true)
        )
      )
      .execute();

    if (technicianExists.length === 0) {
      throw new Error(`Active technician with ID ${input.technician_id} not found`);
    }

    // Check if technician is already assigned to this job
    const existingAssignment = await db.select()
      .from(jobAssignmentsTable)
      .where(
        and(
          eq(jobAssignmentsTable.job_id, input.job_id),
          eq(jobAssignmentsTable.technician_id, input.technician_id)
        )
      )
      .execute();

    if (existingAssignment.length > 0) {
      throw new Error(`Technician ${input.technician_id} is already assigned to job ${input.job_id}`);
    }

    // Insert job assignment record
    const result = await db.insert(jobAssignmentsTable)
      .values({
        job_id: input.job_id,
        technician_id: input.technician_id,
        notes: input.notes
      })
      .returning()
      .execute();

    return result[0];
  } catch (error) {
    console.error('Job assignment failed:', error);
    throw error;
  }
};