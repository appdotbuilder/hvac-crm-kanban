import { db } from '../db';
import { clientsTable } from '../db/schema';
import { type Client } from '../schema';
import { asc } from 'drizzle-orm';

export const getClients = async (): Promise<Client[]> => {
  try {
    const results = await db.select()
      .from(clientsTable)
      .orderBy(asc(clientsTable.name))
      .execute();

    return results;
  } catch (error) {
    console.error('Get clients failed:', error);
    throw error;
  }
};