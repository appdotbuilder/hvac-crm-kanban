import { db } from '../db';
import { communicationsTable } from '../db/schema';
import { type CreateCommunicationInput, type Communication } from '../schema';

export const createCommunication = async (input: CreateCommunicationInput): Promise<Communication> => {
  try {
    // Insert communication record
    const result = await db.insert(communicationsTable)
      .values({
        client_id: input.client_id,
        job_id: input.job_id,
        type: input.type,
        subject: input.subject,
        content: input.content,
        contact_person: input.contact_person
      })
      .returning()
      .execute();

    return result[0];
  } catch (error) {
    console.error('Communication creation failed:', error);
    throw error;
  }
};