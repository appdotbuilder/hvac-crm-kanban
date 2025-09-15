import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { jobsTable, clientsTable } from '../db/schema';
import { type CreateJobInput } from '../schema';
import { createJob } from '../handlers/create_job';
import { eq } from 'drizzle-orm';

describe('createJob', () => {
  let testClientId: number;

  beforeEach(async () => {
    await createDB();
    
    // Create a test client first
    const clientResult = await db.insert(clientsTable)
      .values({
        name: 'Test Client',
        email: 'test@example.com',
        phone: '555-0123',
        address: '123 Test St',
        city: 'Test City',
        state: 'TS',
        zip_code: '12345'
      })
      .returning()
      .execute();
    
    testClientId = clientResult[0].id;
  });

  afterEach(resetDB);

  it('should create a basic job with required fields', async () => {
    const input: CreateJobInput = {
      client_id: testClientId,
      title: 'AC Installation',
      description: 'Install new central air conditioning system',
      job_type: 'installation',
      stage: 'new_inquiry',
      estimated_cost: 5000.50,
      scheduled_date: null,
      priority: 3
    };

    const result = await createJob(input);

    // Verify all fields are set correctly
    expect(result.id).toBeDefined();
    expect(result.client_id).toEqual(testClientId);
    expect(result.title).toEqual('AC Installation');
    expect(result.description).toEqual('Install new central air conditioning system');
    expect(result.job_type).toEqual('installation');
    expect(result.stage).toEqual('new_inquiry');
    expect(result.estimated_cost).toEqual(5000.50);
    expect(typeof result.estimated_cost).toEqual('number');
    expect(result.actual_cost).toBeNull();
    expect(result.scheduled_date).toBeNull();
    expect(result.completed_date).toBeNull();
    expect(result.outlook_event_id).toBeNull();
    expect(result.priority).toEqual(3);
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should create a job with all optional fields', async () => {
    const scheduledDate = new Date('2024-06-15T10:00:00Z');
    const input: CreateJobInput = {
      client_id: testClientId,
      title: 'Furnace Repair',
      description: 'Fix broken heating element in furnace',
      job_type: 'repair',
      stage: 'scheduled',
      estimated_cost: 250.75,
      scheduled_date: scheduledDate,
      priority: 5
    };

    const result = await createJob(input);

    expect(result.title).toEqual('Furnace Repair');
    expect(result.description).toEqual('Fix broken heating element in furnace');
    expect(result.job_type).toEqual('repair');
    expect(result.stage).toEqual('scheduled');
    expect(result.estimated_cost).toEqual(250.75);
    expect(result.scheduled_date).toEqual(scheduledDate);
    expect(result.priority).toEqual(5);
  });

  it('should create a job with null estimated cost', async () => {
    const input: CreateJobInput = {
      client_id: testClientId,
      title: 'Consultation',
      description: 'Initial consultation for HVAC system',
      job_type: 'consultation',
      stage: 'new_inquiry',
      estimated_cost: null,
      scheduled_date: null,
      priority: 2
    };

    const result = await createJob(input);

    expect(result.estimated_cost).toBeNull();
    expect(result.title).toEqual('Consultation');
    expect(result.job_type).toEqual('consultation');
    expect(result.priority).toEqual(2);
  });

  it('should create a job with different job types', async () => {
    const jobTypes = ['installation', 'maintenance', 'repair', 'inspection', 'consultation'] as const;
    
    for (const jobType of jobTypes) {
      const input: CreateJobInput = {
        client_id: testClientId,
        title: `${jobType} job`,
        description: `Test ${jobType} job`,
        job_type: jobType,
        stage: 'new_inquiry',
        estimated_cost: 100.00,
        scheduled_date: null,
        priority: 3
      };

      const result = await createJob(input);
      expect(result.job_type).toEqual(jobType);
      expect(result.title).toEqual(`${jobType} job`);
    }
  });

  it('should create a job with different stages', async () => {
    const stages = ['new_inquiry', 'offer_sent', 'scheduled', 'in_progress', 'completed', 'paid'] as const;
    
    for (const stage of stages) {
      const input: CreateJobInput = {
        client_id: testClientId,
        title: `Job in ${stage} stage`,
        description: 'Test job',
        job_type: 'maintenance',
        stage: stage,
        estimated_cost: 150.00,
        scheduled_date: null,
        priority: 3
      };

      const result = await createJob(input);
      expect(result.stage).toEqual(stage);
    }
  });

  it('should create a job with different priority levels', async () => {
    const priorities = [1, 2, 3, 4, 5];
    
    for (const priority of priorities) {
      const input: CreateJobInput = {
        client_id: testClientId,
        title: `Priority ${priority} job`,
        description: 'Test job',
        job_type: 'repair',
        stage: 'new_inquiry',
        estimated_cost: 200.00,
        scheduled_date: null,
        priority: priority
      };

      const result = await createJob(input);
      expect(result.priority).toEqual(priority);
    }
  });

  it('should save job to database correctly', async () => {
    const input: CreateJobInput = {
      client_id: testClientId,
      title: 'Database Test Job',
      description: 'Test database persistence',
      job_type: 'installation',
      stage: 'new_inquiry',
      estimated_cost: 1234.56,
      scheduled_date: null,
      priority: 4
    };

    const result = await createJob(input);

    // Verify job was saved to database
    const jobs = await db.select()
      .from(jobsTable)
      .where(eq(jobsTable.id, result.id))
      .execute();

    expect(jobs).toHaveLength(1);
    const savedJob = jobs[0];
    expect(savedJob.client_id).toEqual(testClientId);
    expect(savedJob.title).toEqual('Database Test Job');
    expect(savedJob.description).toEqual('Test database persistence');
    expect(savedJob.job_type).toEqual('installation');
    expect(savedJob.stage).toEqual('new_inquiry');
    expect(parseFloat(savedJob.estimated_cost!)).toEqual(1234.56);
    expect(savedJob.priority).toEqual(4);
    expect(savedJob.created_at).toBeInstanceOf(Date);
    expect(savedJob.updated_at).toBeInstanceOf(Date);
  });

  it('should handle numeric precision correctly', async () => {
    const input: CreateJobInput = {
      client_id: testClientId,
      title: 'Precision Test',
      description: 'Test numeric precision',
      job_type: 'repair',
      stage: 'new_inquiry',
      estimated_cost: 999.99,
      scheduled_date: null,
      priority: 3
    };

    const result = await createJob(input);

    expect(result.estimated_cost).toEqual(999.99);
    expect(typeof result.estimated_cost).toEqual('number');

    // Verify precision in database
    const jobs = await db.select()
      .from(jobsTable)
      .where(eq(jobsTable.id, result.id))
      .execute();

    expect(parseFloat(jobs[0].estimated_cost!)).toEqual(999.99);
  });

  it('should reject job creation for non-existent client', async () => {
    const input: CreateJobInput = {
      client_id: 99999, // Non-existent client ID
      title: 'Invalid Client Job',
      description: 'This should fail',
      job_type: 'repair',
      stage: 'new_inquiry',
      estimated_cost: 100.00,
      scheduled_date: null,
      priority: 3
    };

    await expect(createJob(input)).rejects.toThrow(/Client with ID 99999 does not exist/i);
  });

  it('should handle scheduled dates correctly', async () => {
    const futureDate = new Date('2025-12-25T14:30:00Z');
    const input: CreateJobInput = {
      client_id: testClientId,
      title: 'Future Scheduled Job',
      description: 'Job scheduled for future',
      job_type: 'maintenance',
      stage: 'scheduled',
      estimated_cost: 300.00,
      scheduled_date: futureDate,
      priority: 2
    };

    const result = await createJob(input);

    expect(result.scheduled_date).toEqual(futureDate);
    expect(result.scheduled_date).toBeInstanceOf(Date);

    // Verify in database
    const jobs = await db.select()
      .from(jobsTable)
      .where(eq(jobsTable.id, result.id))
      .execute();

    expect(jobs[0].scheduled_date).toEqual(futureDate);
  });
});