import { db } from '../db';
import { serviceReportsTable, techniciansTable, equipmentTable } from '../db/schema';
import { type ServiceReport } from '../schema';
import { eq } from 'drizzle-orm';

export async function getServiceReports(jobId?: number): Promise<ServiceReport[]> {
  try {
    // Build base query with joins
    const baseQuery = db.select({
      // Service report fields
      id: serviceReportsTable.id,
      job_id: serviceReportsTable.job_id,
      technician_id: serviceReportsTable.technician_id,
      equipment_id: serviceReportsTable.equipment_id,
      checklist_completed: serviceReportsTable.checklist_completed,
      work_performed: serviceReportsTable.work_performed,
      parts_used: serviceReportsTable.parts_used,
      recommendations: serviceReportsTable.recommendations,
      customer_signature: serviceReportsTable.customer_signature,
      photos: serviceReportsTable.photos,
      created_at: serviceReportsTable.created_at,
    })
    .from(serviceReportsTable)
    .innerJoin(techniciansTable, eq(serviceReportsTable.technician_id, techniciansTable.id))
    .leftJoin(equipmentTable, eq(serviceReportsTable.equipment_id, equipmentTable.id));

    // Apply job filter if provided
    const query = jobId !== undefined 
      ? baseQuery.where(eq(serviceReportsTable.job_id, jobId))
      : baseQuery;

    const results = await query.execute();

    // Transform results to match ServiceReport schema
    return results.map(result => ({
      id: result.id,
      job_id: result.job_id,
      technician_id: result.technician_id,
      equipment_id: result.equipment_id,
      checklist_completed: result.checklist_completed,
      work_performed: result.work_performed,
      parts_used: result.parts_used,
      recommendations: result.recommendations,
      customer_signature: result.customer_signature,
      photos: result.photos,
      created_at: result.created_at
    }));
  } catch (error) {
    console.error('Failed to get service reports:', error);
    throw error;
  }
}