import { db } from '../db';
import { clientsTable } from '../db/schema';
import { type UpdateClientInput, type Client } from '../schema';
import { eq } from 'drizzle-orm';

export const updateClient = async (input: UpdateClientInput): Promise<Client> => {
  try {
    // First check if the client exists
    const existingClient = await db.select()
      .from(clientsTable)
      .where(eq(clientsTable.id, input.id))
      .execute();

    if (existingClient.length === 0) {
      throw new Error(`Client with id ${input.id} not found`);
    }

    // Build update object with only provided fields
    const updateData: any = {
      updated_at: new Date()
    };

    if (input.name !== undefined) {
      updateData.name = input.name;
    }
    if (input.email !== undefined) {
      updateData.email = input.email;
    }
    if (input.phone !== undefined) {
      updateData.phone = input.phone;
    }
    if (input.address !== undefined) {
      updateData.address = input.address;
    }
    if (input.city !== undefined) {
      updateData.city = input.city;
    }
    if (input.state !== undefined) {
      updateData.state = input.state;
    }
    if (input.zip_code !== undefined) {
      updateData.zip_code = input.zip_code;
    }
    if (input.notes !== undefined) {
      updateData.notes = input.notes;
    }

    // Update the client record
    const result = await db.update(clientsTable)
      .set(updateData)
      .where(eq(clientsTable.id, input.id))
      .returning()
      .execute();

    return result[0];
  } catch (error) {
    console.error('Client update failed:', error);
    throw error;
  }
};