import { db } from '../db';
import { jobsTable, clientsTable } from '../db/schema';
import { eq } from 'drizzle-orm';
import { type Job, jobStageSchema } from '../schema';

export async function getJobsByStage(stage: string): Promise<Job[]> {
  try {
    // Validate the stage parameter
    const validatedStage = jobStageSchema.parse(stage);

    // Query jobs with their associated client data
    const results = await db.select({
      id: jobsTable.id,
      client_id: jobsTable.client_id,
      title: jobsTable.title,
      description: jobsTable.description,
      job_type: jobsTable.job_type,
      stage: jobsTable.stage,
      estimated_cost: jobsTable.estimated_cost,
      actual_cost: jobsTable.actual_cost,
      scheduled_date: jobsTable.scheduled_date,
      completed_date: jobsTable.completed_date,
      outlook_event_id: jobsTable.outlook_event_id,
      priority: jobsTable.priority,
      created_at: jobsTable.created_at,
      updated_at: jobsTable.updated_at
    })
    .from(jobsTable)
    .innerJoin(clientsTable, eq(jobsTable.client_id, clientsTable.id))
    .where(eq(jobsTable.stage, validatedStage))
    .execute();

    // Convert numeric fields and return jobs
    return results.map(job => ({
      ...job,
      estimated_cost: job.estimated_cost ? parseFloat(job.estimated_cost) : null,
      actual_cost: job.actual_cost ? parseFloat(job.actual_cost) : null
    }));
  } catch (error) {
    console.error('Failed to fetch jobs by stage:', error);
    throw error;
  }
}