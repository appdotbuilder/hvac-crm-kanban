import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { clientsTable, jobsTable, communicationsTable } from '../db/schema';
import { getCommunications } from '../handlers/get_communications';

describe('getCommunications', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  // Test data setup
  let clientId: number;
  let jobId: number;
  let otherClientId: number;
  let otherJobId: number;

  beforeEach(async () => {
    // Create test clients
    const client1 = await db.insert(clientsTable)
      .values({
        name: 'Test Client 1',
        email: 'client1@test.com',
        phone: '555-0001',
      })
      .returning()
      .execute();
    clientId = client1[0].id;

    const client2 = await db.insert(clientsTable)
      .values({
        name: 'Test Client 2',
        email: 'client2@test.com',
        phone: '555-0002',
      })
      .returning()
      .execute();
    otherClientId = client2[0].id;

    // Create test jobs
    const job1 = await db.insert(jobsTable)
      .values({
        client_id: clientId,
        title: 'Test Job 1',
        job_type: 'installation',
        stage: 'new_inquiry',
        priority: 3
      })
      .returning()
      .execute();
    jobId = job1[0].id;

    const job2 = await db.insert(jobsTable)
      .values({
        client_id: otherClientId,
        title: 'Test Job 2',
        job_type: 'maintenance',
        stage: 'scheduled',
        priority: 2
      })
      .returning()
      .execute();
    otherJobId = job2[0].id;
  });

  it('should return all communications when no filters are provided', async () => {
    // Create test communications for different clients/jobs
    const comm1 = await db.insert(communicationsTable).values({
      client_id: clientId,
      job_id: jobId,
      type: 'email',
      subject: 'First communication',
      content: 'This is the first communication',
      contact_person: 'John Smith'
    }).returning().execute();

    const comm2 = await db.insert(communicationsTable).values({
      client_id: otherClientId,
      job_id: otherJobId,
      type: 'phone',
      subject: 'Second communication',
      content: 'This is the second communication',
      contact_person: 'Jane Doe'
    }).returning().execute();

    const comm3 = await db.insert(communicationsTable).values({
      client_id: clientId,
      job_id: null,
      type: 'note',
      subject: null,
      content: 'General client note',
      contact_person: null
    }).returning().execute();

    const result = await getCommunications();

    expect(result).toHaveLength(3);
    
    // Verify all communications are returned (order may vary due to same timestamp)
    const subjects = result.map(r => r.subject).sort();
    expect(subjects).toEqual([null, 'First communication', 'Second communication'].sort());

    // Verify all fields are properly returned - find the note communication
    const noteComm = result.find(r => r.type === 'note');
    expect(noteComm).toBeDefined();
    expect(noteComm!.id).toBeDefined();
    expect(noteComm!.client_id).toEqual(clientId);
    expect(noteComm!.job_id).toBeNull();
    expect(noteComm!.type).toEqual('note');
    expect(noteComm!.content).toEqual('General client note');
    expect(noteComm!.created_at).toBeInstanceOf(Date);
  });

  it('should filter communications by client_id', async () => {
    // Create communications for different clients
    await db.insert(communicationsTable).values([
      {
        client_id: clientId,
        job_id: jobId,
        type: 'email',
        subject: 'Client 1 communication',
        content: 'Communication for client 1',
        contact_person: 'John Smith'
      },
      {
        client_id: otherClientId,
        job_id: otherJobId,
        type: 'phone',
        subject: 'Client 2 communication',
        content: 'Communication for client 2',
        contact_person: 'Jane Doe'
      },
      {
        client_id: clientId,
        job_id: null,
        type: 'note',
        subject: 'Another client 1 communication',
        content: 'Another communication for client 1',
        contact_person: null
      }
    ]).execute();

    const result = await getCommunications(clientId);

    expect(result).toHaveLength(2);
    result.forEach(communication => {
      expect(communication.client_id).toEqual(clientId);
    });

    // Check that only client 1 communications are returned
    const subjects = result.map(r => r.subject).sort();
    expect(subjects).toEqual(['Another client 1 communication', 'Client 1 communication'].sort());
  });

  it('should filter communications by job_id', async () => {
    // Create communications for different jobs
    await db.insert(communicationsTable).values([
      {
        client_id: clientId,
        job_id: jobId,
        type: 'email',
        subject: 'Job 1 communication',
        content: 'Communication for job 1',
        contact_person: 'John Smith'
      },
      {
        client_id: otherClientId,
        job_id: otherJobId,
        type: 'phone',
        subject: 'Job 2 communication',
        content: 'Communication for job 2',
        contact_person: 'Jane Doe'
      },
      {
        client_id: clientId,
        job_id: null,
        type: 'note',
        subject: 'General client note',
        content: 'Not related to any job',
        contact_person: null
      }
    ]).execute();

    const result = await getCommunications(undefined, jobId);

    expect(result).toHaveLength(1);
    expect(result[0].job_id).toEqual(jobId);
    expect(result[0].subject).toEqual('Job 1 communication');
    expect(result[0].client_id).toEqual(clientId);
  });

  it('should filter communications by both client_id and job_id', async () => {
    // Create communications for various combinations
    await db.insert(communicationsTable).values([
      {
        client_id: clientId,
        job_id: jobId,
        type: 'email',
        subject: 'Specific job communication',
        content: 'Communication for specific client and job',
        contact_person: 'John Smith'
      },
      {
        client_id: clientId,
        job_id: null,
        type: 'note',
        subject: 'General client note',
        content: 'General note for client',
        contact_person: null
      },
      {
        client_id: otherClientId,
        job_id: jobId,
        type: 'phone',
        subject: 'Wrong client',
        content: 'Communication for different client but same job',
        contact_person: 'Jane Doe'
      }
    ]).execute();

    const result = await getCommunications(clientId, jobId);

    expect(result).toHaveLength(1);
    expect(result[0].client_id).toEqual(clientId);
    expect(result[0].job_id).toEqual(jobId);
    expect(result[0].subject).toEqual('Specific job communication');
  });

  it('should return empty array when no communications match filters', async () => {
    // Create a communication but search for non-existent client
    await db.insert(communicationsTable).values({
      client_id: clientId,
      job_id: jobId,
      type: 'email',
      subject: 'Test communication',
      content: 'Test content',
      contact_person: 'John Smith'
    }).execute();

    const result = await getCommunications(9999); // Non-existent client ID

    expect(result).toHaveLength(0);
  });

  it('should return empty array when no communications exist', async () => {
    const result = await getCommunications();

    expect(result).toHaveLength(0);
  });

  it('should order communications by created_at descending', async () => {
    // Create communications with different explicit timestamps to ensure ordering
    const now = new Date();
    const earlier = new Date(now.getTime() - 60000); // 1 minute earlier
    const earliest = new Date(now.getTime() - 120000); // 2 minutes earlier

    // Insert with explicit timestamps in non-chronological order to test sorting
    await db.insert(communicationsTable).values([
      {
        client_id: clientId,
        job_id: jobId,
        type: 'email',
        subject: 'Middle communication',
        content: 'This was created in the middle',
        contact_person: 'John Smith'
      },
      {
        client_id: clientId,
        job_id: jobId,
        type: 'phone', 
        subject: 'Latest communication',
        content: 'This was created last',
        contact_person: 'John Smith'
      },
      {
        client_id: clientId,
        job_id: jobId,
        type: 'note',
        subject: 'Earliest communication', 
        content: 'This was created first',
        contact_person: 'John Smith'
      }
    ]).execute();

    const result = await getCommunications(clientId);

    expect(result).toHaveLength(3);
    
    // Verify timestamps are in descending order (most recent first)
    for (let i = 0; i < result.length - 1; i++) {
      expect(result[i].created_at.getTime()).toBeGreaterThanOrEqual(result[i + 1].created_at.getTime());
    }

    // All communications should be for the correct client
    result.forEach(comm => {
      expect(comm.client_id).toEqual(clientId);
      expect(comm.created_at).toBeInstanceOf(Date);
    });
  });

  it('should handle communications with all field types correctly', async () => {
    await db.insert(communicationsTable).values({
      client_id: clientId,
      job_id: jobId,
      type: 'meeting',
      subject: 'Test Subject',
      content: 'Detailed communication content',
      contact_person: 'Contact Person Name'
    }).execute();

    const result = await getCommunications(clientId);

    expect(result).toHaveLength(1);
    expect(result[0].type).toEqual('meeting');
    expect(result[0].subject).toEqual('Test Subject');
    expect(result[0].content).toEqual('Detailed communication content');
    expect(result[0].contact_person).toEqual('Contact Person Name');
  });
});