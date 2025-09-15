import { db } from '../db';
import { jobsTable, clientsTable } from '../db/schema';
import { type CreateJobInput, type Job } from '../schema';
import { eq } from 'drizzle-orm';

export const createJob = async (input: CreateJobInput): Promise<Job> => {
  try {
    // Verify that the client exists
    const existingClient = await db.select()
      .from(clientsTable)
      .where(eq(clientsTable.id, input.client_id))
      .execute();

    if (existingClient.length === 0) {
      throw new Error(`Client with ID ${input.client_id} does not exist`);
    }

    // Insert job record
    const result = await db.insert(jobsTable)
      .values({
        client_id: input.client_id,
        title: input.title,
        description: input.description,
        job_type: input.job_type,
        stage: input.stage,
        estimated_cost: input.estimated_cost ? input.estimated_cost.toString() : null,
        scheduled_date: input.scheduled_date,
        priority: input.priority
      })
      .returning()
      .execute();

    // Convert numeric fields back to numbers before returning
    const job = result[0];
    return {
      ...job,
      estimated_cost: job.estimated_cost ? parseFloat(job.estimated_cost) : null,
      actual_cost: job.actual_cost ? parseFloat(job.actual_cost) : null
    };
  } catch (error) {
    console.error('Job creation failed:', error);
    throw error;
  }
};