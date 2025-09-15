import { db } from '../db';
import { clientsTable } from '../db/schema';
import { type CreateClientInput, type Client } from '../schema';

export const createClient = async (input: CreateClientInput): Promise<Client> => {
  try {
    // Insert client record
    const result = await db.insert(clientsTable)
      .values({
        name: input.name,
        email: input.email,
        phone: input.phone,
        address: input.address,
        city: input.city,
        state: input.state,
        zip_code: input.zip_code,
        notes: input.notes
      })
      .returning()
      .execute();

    // Return the created client
    const client = result[0];
    return client;
  } catch (error) {
    console.error('Client creation failed:', error);
    throw error;
  }
};