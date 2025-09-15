import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { communicationsTable, clientsTable, jobsTable } from '../db/schema';
import { type CreateCommunicationInput } from '../schema';
import { createCommunication } from '../handlers/create_communication';
import { eq } from 'drizzle-orm';

// Test data
const testClientData = {
  name: 'Test Client',
  email: 'test@example.com',
  phone: '555-0123',
  address: '123 Main St',
  city: 'Test City',
  state: 'TS',
  zip_code: '12345',
  notes: 'Test client notes'
};

const testJobData = {
  title: 'Test Job',
  description: 'A test HVAC job',
  job_type: 'maintenance' as const,
  stage: 'scheduled' as const,
  estimated_cost: '500.00',
  priority: 3
};

const testCommunicationInput: CreateCommunicationInput = {
  client_id: 1, // Will be set after client creation
  job_id: 1, // Will be set after job creation
  type: 'email',
  subject: 'Test Communication Subject',
  content: 'This is a test communication content.',
  contact_person: 'John Smith'
};

describe('createCommunication', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should create a communication record', async () => {
    // Create prerequisite client
    const clientResult = await db.insert(clientsTable)
      .values(testClientData)
      .returning()
      .execute();
    const client = clientResult[0];

    // Create prerequisite job
    const jobResult = await db.insert(jobsTable)
      .values({
        ...testJobData,
        client_id: client.id
      })
      .returning()
      .execute();
    const job = jobResult[0];

    // Update input with real IDs
    const input = {
      ...testCommunicationInput,
      client_id: client.id,
      job_id: job.id
    };

    const result = await createCommunication(input);

    // Basic field validation
    expect(result.client_id).toEqual(client.id);
    expect(result.job_id).toEqual(job.id);
    expect(result.type).toEqual('email');
    expect(result.subject).toEqual('Test Communication Subject');
    expect(result.content).toEqual('This is a test communication content.');
    expect(result.contact_person).toEqual('John Smith');
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
  });

  it('should save communication to database', async () => {
    // Create prerequisite client
    const clientResult = await db.insert(clientsTable)
      .values(testClientData)
      .returning()
      .execute();
    const client = clientResult[0];

    // Update input with real client ID and null job_id
    const input = {
      ...testCommunicationInput,
      client_id: client.id,
      job_id: null
    };

    const result = await createCommunication(input);

    // Query database to verify record was saved
    const communications = await db.select()
      .from(communicationsTable)
      .where(eq(communicationsTable.id, result.id))
      .execute();

    expect(communications).toHaveLength(1);
    expect(communications[0].client_id).toEqual(client.id);
    expect(communications[0].job_id).toBeNull();
    expect(communications[0].type).toEqual('email');
    expect(communications[0].subject).toEqual('Test Communication Subject');
    expect(communications[0].content).toEqual('This is a test communication content.');
    expect(communications[0].contact_person).toEqual('John Smith');
    expect(communications[0].created_at).toBeInstanceOf(Date);
  });

  it('should create communication with different types', async () => {
    // Create prerequisite client
    const clientResult = await db.insert(clientsTable)
      .values(testClientData)
      .returning()
      .execute();
    const client = clientResult[0];

    const communicationTypes = ['email', 'phone', 'meeting', 'note'] as const;

    for (const type of communicationTypes) {
      const input: CreateCommunicationInput = {
        client_id: client.id,
        job_id: null,
        type: type,
        subject: `Test ${type} subject`,
        content: `Test ${type} content`,
        contact_person: 'Test Person'
      };

      const result = await createCommunication(input);

      expect(result.type).toEqual(type);
      expect(result.subject).toEqual(`Test ${type} subject`);
      expect(result.content).toEqual(`Test ${type} content`);
      expect(result.client_id).toEqual(client.id);
    }
  });

  it('should handle communication without job_id', async () => {
    // Create prerequisite client
    const clientResult = await db.insert(clientsTable)
      .values(testClientData)
      .returning()
      .execute();
    const client = clientResult[0];

    const input: CreateCommunicationInput = {
      client_id: client.id,
      job_id: null,
      type: 'note',
      subject: null,
      content: 'General client note without job association',
      contact_person: null
    };

    const result = await createCommunication(input);

    expect(result.client_id).toEqual(client.id);
    expect(result.job_id).toBeNull();
    expect(result.type).toEqual('note');
    expect(result.subject).toBeNull();
    expect(result.content).toEqual('General client note without job association');
    expect(result.contact_person).toBeNull();
  });

  it('should handle communication with minimal required fields', async () => {
    // Create prerequisite client
    const clientResult = await db.insert(clientsTable)
      .values(testClientData)
      .returning()
      .execute();
    const client = clientResult[0];

    const input: CreateCommunicationInput = {
      client_id: client.id,
      job_id: null,
      type: 'phone',
      subject: null,
      content: 'Brief phone call content',
      contact_person: null
    };

    const result = await createCommunication(input);

    expect(result.client_id).toEqual(client.id);
    expect(result.type).toEqual('phone');
    expect(result.content).toEqual('Brief phone call content');
    expect(result.subject).toBeNull();
    expect(result.contact_person).toBeNull();
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
  });

  it('should fail when client_id does not exist', async () => {
    const input: CreateCommunicationInput = {
      client_id: 999, // Non-existent client ID
      job_id: null,
      type: 'email',
      subject: 'Test Subject',
      content: 'Test content',
      contact_person: 'Test Person'
    };

    await expect(createCommunication(input)).rejects.toThrow(/violates foreign key constraint/i);
  });

  it('should fail when job_id does not exist', async () => {
    // Create prerequisite client
    const clientResult = await db.insert(clientsTable)
      .values(testClientData)
      .returning()
      .execute();
    const client = clientResult[0];

    const input: CreateCommunicationInput = {
      client_id: client.id,
      job_id: 999, // Non-existent job ID
      type: 'email',
      subject: 'Test Subject',
      content: 'Test content',
      contact_person: 'Test Person'
    };

    await expect(createCommunication(input)).rejects.toThrow(/violates foreign key constraint/i);
  });
});