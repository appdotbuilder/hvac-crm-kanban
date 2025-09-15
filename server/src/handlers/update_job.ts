import { db } from '../db';
import { jobsTable } from '../db/schema';
import { type UpdateJobInput, type Job } from '../schema';
import { eq } from 'drizzle-orm';

export const updateJob = async (input: UpdateJobInput): Promise<Job> => {
  try {
    // Build the update object with only provided fields
    const updateData: Partial<typeof jobsTable.$inferInsert> = {};
    
    if (input.title !== undefined) updateData.title = input.title;
    if (input.description !== undefined) updateData.description = input.description;
    if (input.job_type !== undefined) updateData.job_type = input.job_type;
    if (input.stage !== undefined) updateData.stage = input.stage;
    if (input.estimated_cost !== undefined) {
      updateData.estimated_cost = input.estimated_cost ? input.estimated_cost.toString() : null;
    }
    if (input.actual_cost !== undefined) {
      updateData.actual_cost = input.actual_cost ? input.actual_cost.toString() : null;
    }
    if (input.scheduled_date !== undefined) updateData.scheduled_date = input.scheduled_date;
    if (input.completed_date !== undefined) updateData.completed_date = input.completed_date;
    if (input.outlook_event_id !== undefined) updateData.outlook_event_id = input.outlook_event_id;
    if (input.priority !== undefined) updateData.priority = input.priority;
    
    // Always update the updated_at timestamp
    updateData.updated_at = new Date();

    // Update the job record
    const result = await db.update(jobsTable)
      .set(updateData)
      .where(eq(jobsTable.id, input.id))
      .returning()
      .execute();

    if (result.length === 0) {
      throw new Error(`Job with id ${input.id} not found`);
    }

    // Convert numeric fields back to numbers before returning
    const job = result[0];
    return {
      ...job,
      estimated_cost: job.estimated_cost ? parseFloat(job.estimated_cost) : null,
      actual_cost: job.actual_cost ? parseFloat(job.actual_cost) : null
    };
  } catch (error) {
    console.error('Job update failed:', error);
    throw error;
  }
};