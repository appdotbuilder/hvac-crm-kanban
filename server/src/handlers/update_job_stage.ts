import { db } from '../db';
import { jobsTable } from '../db/schema';
import { type UpdateJobStageInput, type Job } from '../schema';
import { eq } from 'drizzle-orm';

export const updateJobStage = async (input: UpdateJobStageInput): Promise<Job> => {
  try {
    // Prepare update data
    const updateData: any = {
      stage: input.stage,
      updated_at: new Date()
    };

    // If moving to completed stage and no completed_date provided, set it automatically
    if (input.stage === 'completed' && !input.completed_date) {
      updateData.completed_date = new Date();
    } else if (input.completed_date !== undefined) {
      updateData.completed_date = input.completed_date;
    }

    // Include actual_cost if provided
    if (input.actual_cost !== undefined) {
      updateData.actual_cost = input.actual_cost?.toString(); // Convert to string for numeric column
    }

    // Update the job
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
    console.error('Job stage update failed:', error);
    throw error;
  }
};