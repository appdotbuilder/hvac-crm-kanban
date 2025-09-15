import { db } from '../db';
import { communicationsTable, clientsTable, jobsTable } from '../db/schema';
import { type Communication } from '../schema';
import { eq, and, desc, SQL } from 'drizzle-orm';

export async function getCommunications(clientId?: number, jobId?: number): Promise<Communication[]> {
  try {
    // Build the base query
    const baseQuery = db.select()
      .from(communicationsTable)
      .innerJoin(clientsTable, eq(communicationsTable.client_id, clientsTable.id));

    // Build conditions array
    const conditions: SQL<unknown>[] = [];

    if (clientId) {
      conditions.push(eq(communicationsTable.client_id, clientId));
    }

    if (jobId) {
      conditions.push(eq(communicationsTable.job_id, jobId));
      // If we're filtering by jobId, join with jobs table to ensure job exists
      const queryWithJob = baseQuery.innerJoin(jobsTable, eq(communicationsTable.job_id, jobsTable.id));
      
      // Apply conditions and order
      const finalQuery = conditions.length === 1 
        ? queryWithJob.where(conditions[0]).orderBy(desc(communicationsTable.created_at))
        : queryWithJob.where(and(...conditions)).orderBy(desc(communicationsTable.created_at));
      
      const results = await finalQuery.execute();
      
      return results.map(result => ({
        id: result.communications.id,
        client_id: result.communications.client_id,
        job_id: result.communications.job_id,
        type: result.communications.type,
        subject: result.communications.subject,
        content: result.communications.content,
        contact_person: result.communications.contact_person,
        created_at: result.communications.created_at
      }));
    }

    // If no jobId filter, just use the base query
    const finalQuery = conditions.length === 0 
      ? baseQuery.orderBy(desc(communicationsTable.created_at))
      : conditions.length === 1
        ? baseQuery.where(conditions[0]).orderBy(desc(communicationsTable.created_at))
        : baseQuery.where(and(...conditions)).orderBy(desc(communicationsTable.created_at));

    const results = await finalQuery.execute();

    // Extract communication data from joined results
    return results.map(result => ({
      id: result.communications.id,
      client_id: result.communications.client_id,
      job_id: result.communications.job_id,
      type: result.communications.type,
      subject: result.communications.subject,
      content: result.communications.content,
      contact_person: result.communications.contact_person,
      created_at: result.communications.created_at
    }));
  } catch (error) {
    console.error('Failed to get communications:', error);
    throw error;
  }
}