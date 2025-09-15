import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { jobsTable, clientsTable } from '../db/schema';
import { type UpdateJobInput, type CreateClientInput, type CreateJobInput } from '../schema';
import { updateJob } from '../handlers/update_job';
import { eq } from 'drizzle-orm';

// Helper function to create a test client
const createTestClient = async (): Promise<number> => {
  const clientInput: CreateClientInput = {
    name: 'Test Client',
    email: 'test@example.com',
    phone: '555-0123',
    address: '123 Test St',
    city: 'Test City',
    state: 'TS',
    zip_code: '12345',
    notes: 'Test client for job updates'
  };

  const result = await db.insert(clientsTable)
    .values(clientInput)
    .returning()
    .execute();

  return result[0].id;
};

// Helper function to create a test job
const createTestJob = async (clientId: number): Promise<number> => {
  const jobInput: CreateJobInput = {
    client_id: clientId,
    title: 'Original Job Title',
    description: 'Original description',
    job_type: 'installation',
    stage: 'new_inquiry',
    estimated_cost: 1000.50,
    scheduled_date: new Date('2024-01-15'),
    priority: 3
  };

  const result = await db.insert(jobsTable)
    .values({
      ...jobInput,
      estimated_cost: jobInput.estimated_cost?.toString()
    })
    .returning()
    .execute();

  return result[0].id;
};

describe('updateJob', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should update basic job fields', async () => {
    const clientId = await createTestClient();
    const jobId = await createTestJob(clientId);

    const updateInput: UpdateJobInput = {
      id: jobId,
      title: 'Updated Job Title',
      description: 'Updated description',
      job_type: 'repair',
      priority: 5
    };

    const result = await updateJob(updateInput);

    // Verify updated fields
    expect(result.id).toEqual(jobId);
    expect(result.title).toEqual('Updated Job Title');
    expect(result.description).toEqual('Updated description');
    expect(result.job_type).toEqual('repair');
    expect(result.priority).toEqual(5);
    
    // Verify unchanged fields remain the same
    expect(result.client_id).toEqual(clientId);
    expect(result.stage).toEqual('new_inquiry');
    expect(result.estimated_cost).toEqual(1000.50);
    
    // Verify timestamps
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should update job stage and completion details', async () => {
    const clientId = await createTestClient();
    const jobId = await createTestJob(clientId);
    const completionDate = new Date('2024-01-20');

    const updateInput: UpdateJobInput = {
      id: jobId,
      stage: 'completed',
      completed_date: completionDate,
      actual_cost: 1250.75
    };

    const result = await updateJob(updateInput);

    expect(result.stage).toEqual('completed');
    expect(result.completed_date).toEqual(completionDate);
    expect(result.actual_cost).toEqual(1250.75);
    expect(typeof result.actual_cost).toBe('number');
  });

  it('should update scheduling information', async () => {
    const clientId = await createTestClient();
    const jobId = await createTestJob(clientId);
    const newScheduledDate = new Date('2024-02-01');

    const updateInput: UpdateJobInput = {
      id: jobId,
      stage: 'scheduled',
      scheduled_date: newScheduledDate,
      outlook_event_id: 'outlook-event-123'
    };

    const result = await updateJob(updateInput);

    expect(result.stage).toEqual('scheduled');
    expect(result.scheduled_date).toEqual(newScheduledDate);
    expect(result.outlook_event_id).toEqual('outlook-event-123');
  });

  it('should handle numeric cost updates correctly', async () => {
    const clientId = await createTestClient();
    const jobId = await createTestJob(clientId);

    const updateInput: UpdateJobInput = {
      id: jobId,
      estimated_cost: 2500.99,
      actual_cost: 2750.50
    };

    const result = await updateJob(updateInput);

    expect(result.estimated_cost).toEqual(2500.99);
    expect(result.actual_cost).toEqual(2750.50);
    expect(typeof result.estimated_cost).toBe('number');
    expect(typeof result.actual_cost).toBe('number');
  });

  it('should handle null values correctly', async () => {
    const clientId = await createTestClient();
    const jobId = await createTestJob(clientId);

    const updateInput: UpdateJobInput = {
      id: jobId,
      description: null,
      scheduled_date: null,
      estimated_cost: null,
      outlook_event_id: null
    };

    const result = await updateJob(updateInput);

    expect(result.description).toBeNull();
    expect(result.scheduled_date).toBeNull();
    expect(result.estimated_cost).toBeNull();
    expect(result.outlook_event_id).toBeNull();
  });

  it('should update only provided fields and leave others unchanged', async () => {
    const clientId = await createTestClient();
    const jobId = await createTestJob(clientId);

    // Get original job data
    const originalJob = await db.select()
      .from(jobsTable)
      .where(eq(jobsTable.id, jobId))
      .execute();

    const updateInput: UpdateJobInput = {
      id: jobId,
      title: 'Partially Updated Title'
    };

    const result = await updateJob(updateInput);

    // Only title should change
    expect(result.title).toEqual('Partially Updated Title');
    
    // Other fields should remain unchanged
    expect(result.description).toEqual(originalJob[0].description);
    expect(result.job_type).toEqual(originalJob[0].job_type);
    expect(result.stage).toEqual(originalJob[0].stage);
    expect(result.priority).toEqual(originalJob[0].priority);
    expect(parseFloat(result.estimated_cost?.toString() || '0')).toEqual(parseFloat(originalJob[0].estimated_cost || '0'));
  });

  it('should save updates to database correctly', async () => {
    const clientId = await createTestClient();
    const jobId = await createTestJob(clientId);

    const updateInput: UpdateJobInput = {
      id: jobId,
      title: 'Database Update Test',
      stage: 'in_progress',
      estimated_cost: 1500.25
    };

    await updateJob(updateInput);

    // Query database directly to verify changes
    const updatedJob = await db.select()
      .from(jobsTable)
      .where(eq(jobsTable.id, jobId))
      .execute();

    expect(updatedJob).toHaveLength(1);
    expect(updatedJob[0].title).toEqual('Database Update Test');
    expect(updatedJob[0].stage).toEqual('in_progress');
    expect(parseFloat(updatedJob[0].estimated_cost || '0')).toEqual(1500.25);
    expect(updatedJob[0].updated_at).toBeInstanceOf(Date);
  });

  it('should throw error for non-existent job', async () => {
    const updateInput: UpdateJobInput = {
      id: 99999,
      title: 'Non-existent Job'
    };

    await expect(updateJob(updateInput)).rejects.toThrow(/Job with id 99999 not found/i);
  });

  it('should handle all job stages correctly', async () => {
    const clientId = await createTestClient();
    const jobId = await createTestJob(clientId);

    const stages = ['new_inquiry', 'offer_sent', 'scheduled', 'in_progress', 'completed', 'paid'] as const;

    for (const stage of stages) {
      const updateInput: UpdateJobInput = {
        id: jobId,
        stage: stage
      };

      const result = await updateJob(updateInput);
      expect(result.stage).toEqual(stage);
    }
  });

  it('should handle all job types correctly', async () => {
    const clientId = await createTestClient();
    const jobId = await createTestJob(clientId);

    const jobTypes = ['installation', 'maintenance', 'repair', 'inspection', 'consultation'] as const;

    for (const jobType of jobTypes) {
      const updateInput: UpdateJobInput = {
        id: jobId,
        job_type: jobType
      };

      const result = await updateJob(updateInput);
      expect(result.job_type).toEqual(jobType);
    }
  });

  it('should update priority within valid range', async () => {
    const clientId = await createTestClient();
    const jobId = await createTestJob(clientId);

    for (let priority = 1; priority <= 5; priority++) {
      const updateInput: UpdateJobInput = {
        id: jobId,
        priority: priority
      };

      const result = await updateJob(updateInput);
      expect(result.priority).toEqual(priority);
    }
  });
});