import { db } from '../db';
import { offersTable, jobsTable, clientsTable } from '../db/schema';
import { type Offer } from '../schema';
import { eq, desc } from 'drizzle-orm';

export async function getOffers(jobId?: number): Promise<Offer[]> {
  try {
    // Build query with proper conditional filtering
    const baseQuery = db.select({
      // Offer fields
      id: offersTable.id,
      job_id: offersTable.job_id,
      offer_number: offersTable.offer_number,
      title: offersTable.title,
      description: offersTable.description,
      line_items: offersTable.line_items,
      subtotal: offersTable.subtotal,
      tax_rate: offersTable.tax_rate,
      tax_amount: offersTable.tax_amount,
      total_amount: offersTable.total_amount,
      valid_until: offersTable.valid_until,
      status: offersTable.status,
      sent_date: offersTable.sent_date,
      accepted_date: offersTable.accepted_date,
      notes: offersTable.notes,
      created_at: offersTable.created_at,
      updated_at: offersTable.updated_at,
      // Include job and client details for offer management
      job_title: jobsTable.title,
      job_type: jobsTable.job_type,
      client_name: clientsTable.name,
      client_email: clientsTable.email
    })
    .from(offersTable)
    .innerJoin(jobsTable, eq(offersTable.job_id, jobsTable.id))
    .innerJoin(clientsTable, eq(jobsTable.client_id, clientsTable.id));

    // Apply conditional filtering and ordering
    const results = jobId !== undefined
      ? await baseQuery
          .where(eq(offersTable.job_id, jobId))
          .orderBy(desc(offersTable.created_at))
          .execute()
      : await baseQuery
          .orderBy(desc(offersTable.created_at))
          .execute();

    // Convert numeric fields and return proper Offer objects
    return results.map(result => ({
      id: result.id,
      job_id: result.job_id,
      offer_number: result.offer_number,
      title: result.title,
      description: result.description,
      line_items: result.line_items as Array<{
        description: string;
        quantity: number;
        unit_price: number;
        total: number;
      }>,
      subtotal: parseFloat(result.subtotal),
      tax_rate: parseFloat(result.tax_rate),
      tax_amount: parseFloat(result.tax_amount),
      total_amount: parseFloat(result.total_amount),
      valid_until: result.valid_until,
      status: result.status,
      sent_date: result.sent_date,
      accepted_date: result.accepted_date,
      notes: result.notes,
      created_at: result.created_at,
      updated_at: result.updated_at
    }));
  } catch (error) {
    console.error('Failed to fetch offers:', error);
    throw error;
  }
}