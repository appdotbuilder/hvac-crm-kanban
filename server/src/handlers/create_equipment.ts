import { db } from '../db';
import { equipmentTable, clientsTable, jobsTable } from '../db/schema';
import { type CreateEquipmentInput, type Equipment } from '../schema';
import { eq } from 'drizzle-orm';

export const createEquipment = async (input: CreateEquipmentInput): Promise<Equipment> => {
  try {
    // Verify client exists
    const client = await db.select()
      .from(clientsTable)
      .where(eq(clientsTable.id, input.client_id))
      .execute();

    if (!client.length) {
      throw new Error(`Client with id ${input.client_id} not found`);
    }

    // Verify job exists if job_id is provided
    if (input.job_id) {
      const job = await db.select()
        .from(jobsTable)
        .where(eq(jobsTable.id, input.job_id))
        .execute();

      if (!job.length) {
        throw new Error(`Job with id ${input.job_id} not found`);
      }

      // Verify the job belongs to the same client
      if (job[0].client_id !== input.client_id) {
        throw new Error(`Job ${input.job_id} does not belong to client ${input.client_id}`);
      }
    }

    // Insert equipment record
    const result = await db.insert(equipmentTable)
      .values({
        client_id: input.client_id,
        job_id: input.job_id,
        name: input.name,
        type: input.type,
        brand: input.brand,
        model: input.model,
        serial_number: input.serial_number,
        installation_date: input.installation_date,
        warranty_expiry: input.warranty_expiry,
        status: 'active', // Default from schema
        location: input.location,
        notes: input.notes
      })
      .returning()
      .execute();

    const equipment = result[0];
    return {
      ...equipment,
      // Convert dates to Date objects (they may come back as strings)
      installation_date: equipment.installation_date ? new Date(equipment.installation_date) : null,
      warranty_expiry: equipment.warranty_expiry ? new Date(equipment.warranty_expiry) : null,
      created_at: new Date(equipment.created_at),
      updated_at: new Date(equipment.updated_at)
    };
  } catch (error) {
    console.error('Equipment creation failed:', error);
    throw error;
  }
};