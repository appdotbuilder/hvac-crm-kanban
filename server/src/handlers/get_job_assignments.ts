import { db } from '../db';
import { jobAssignmentsTable, techniciansTable, jobsTable } from '../db/schema';
import { type JobAssignment } from '../schema';
import { eq } from 'drizzle-orm';

export async function getJobAssignments(jobId?: number): Promise<JobAssignment[]> {
  try {
    // Build base query with joins to get technician and job details
    const baseQuery = db.select({
      id: jobAssignmentsTable.id,
      job_id: jobAssignmentsTable.job_id,
      technician_id: jobAssignmentsTable.technician_id,
      assigned_date: jobAssignmentsTable.assigned_date,
      notes: jobAssignmentsTable.notes
    })
    .from(jobAssignmentsTable)
    .innerJoin(techniciansTable, eq(jobAssignmentsTable.technician_id, techniciansTable.id))
    .innerJoin(jobsTable, eq(jobAssignmentsTable.job_id, jobsTable.id));

    // Apply optional job filter
    const query = jobId !== undefined
      ? baseQuery.where(eq(jobAssignmentsTable.job_id, jobId))
      : baseQuery;

    const results = await query.execute();

    // Transform results back to JobAssignment format
    return results.map(result => ({
      id: result.id,
      job_id: result.job_id,
      technician_id: result.technician_id,
      assigned_date: result.assigned_date,
      notes: result.notes
    }));
  } catch (error) {
    console.error('Failed to fetch job assignments:', error);
    throw error;
  }
}