import { db } from '../db';
import { equipmentTable } from '../db/schema';
import { type Equipment } from '../schema';
import { eq } from 'drizzle-orm';

export async function getEquipment(clientId?: number): Promise<Equipment[]> {
  try {
    // Build query step by step to avoid type issues
    const baseQuery = db.select().from(equipmentTable);
    
    const results = clientId !== undefined
      ? await baseQuery.where(eq(equipmentTable.client_id, clientId)).execute()
      : await baseQuery.execute();

    // Convert the results to match the Equipment schema
    return results.map(equipment => ({
      ...equipment,
      // Ensure dates are properly converted
      installation_date: equipment.installation_date,
      warranty_expiry: equipment.warranty_expiry,
      created_at: equipment.created_at,
      updated_at: equipment.updated_at
    }));
  } catch (error) {
    console.error('Equipment retrieval failed:', error);
    throw error;
  }
}