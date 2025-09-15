import { db } from '../db';
import { jobsTable } from '../db/schema';
import { type Job } from '../schema';

export const getJobs = async (): Promise<Job[]> => {
  try {
    // Fetch all jobs from the database
    const results = await db.select()
      .from(jobsTable)
      .execute();

    // Convert numeric fields back to numbers before returning
    return results.map(job => ({
      ...job,
      estimated_cost: job.estimated_cost ? parseFloat(job.estimated_cost) : null,
      actual_cost: job.actual_cost ? parseFloat(job.actual_cost) : null
    }));
  } catch (error) {
    console.error('Jobs retrieval failed:', error);
    throw error;
  }
};