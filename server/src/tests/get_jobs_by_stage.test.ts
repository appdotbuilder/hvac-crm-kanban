import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { clientsTable, jobsTable } from '../db/schema';
import { getJobsByStage } from '../handlers/get_jobs_by_stage';
import { type CreateClientInput, type CreateJobInput } from '../schema';

describe('getJobsByStage', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  const testClient: CreateClientInput = {
    name: 'Test Client',
    email: 'test@example.com',
    phone: '555-0123',
    address: '123 Test St',
    city: 'Test City',
    state: 'TS',
    zip_code: '12345',
    notes: 'Test client'
  };

  const createTestClient = async (): Promise<number> => {
    const result = await db.insert(clientsTable)
      .values({
        ...testClient,
        created_at: new Date(),
        updated_at: new Date()
      })
      .returning()
      .execute();
    
    return result[0].id;
  };

  const createTestJob = async (clientId: number, jobData: Partial<CreateJobInput & { actual_cost?: number }> = {}): Promise<number> => {
    const defaultJob: CreateJobInput = {
      client_id: clientId,
      title: 'Test Job',
      description: 'A test job',
      job_type: 'installation',
      stage: 'new_inquiry',
      estimated_cost: 1500.50,
      scheduled_date: new Date(),
      priority: 3
    };

    const result = await db.insert(jobsTable)
      .values({
        ...defaultJob,
        ...jobData,
        estimated_cost: jobData.estimated_cost !== undefined ? 
          (jobData.estimated_cost ? jobData.estimated_cost.toString() : null) : 
          defaultJob.estimated_cost!.toString(),
        actual_cost: jobData.actual_cost ? jobData.actual_cost.toString() : null,
        created_at: new Date(),
        updated_at: new Date()
      })
      .returning()
      .execute();
    
    return result[0].id;
  };

  it('should return jobs filtered by stage', async () => {
    const clientId = await createTestClient();
    
    // Create jobs in different stages
    await createTestJob(clientId, { 
      stage: 'new_inquiry', 
      title: 'New Inquiry Job',
      estimated_cost: 1000.00
    });
    
    await createTestJob(clientId, { 
      stage: 'scheduled', 
      title: 'Scheduled Job',
      estimated_cost: 2000.50
    });
    
    await createTestJob(clientId, { 
      stage: 'new_inquiry', 
      title: 'Another New Job',
      estimated_cost: 1500.75
    });

    // Query for 'new_inquiry' stage
    const newInquiryJobs = await getJobsByStage('new_inquiry');

    expect(newInquiryJobs).toHaveLength(2);
    expect(newInquiryJobs[0].stage).toBe('new_inquiry');
    expect(newInquiryJobs[1].stage).toBe('new_inquiry');
    expect(newInquiryJobs.map(j => j.title)).toContain('New Inquiry Job');
    expect(newInquiryJobs.map(j => j.title)).toContain('Another New Job');
    
    // Verify numeric conversion
    expect(typeof newInquiryJobs[0].estimated_cost).toBe('number');
    expect(newInquiryJobs.find(j => j.title === 'New Inquiry Job')?.estimated_cost).toBe(1000.00);
    expect(newInquiryJobs.find(j => j.title === 'Another New Job')?.estimated_cost).toBe(1500.75);
  });

  it('should return different jobs for different stages', async () => {
    const clientId = await createTestClient();
    
    await createTestJob(clientId, { 
      stage: 'scheduled', 
      title: 'Scheduled Job',
      estimated_cost: 2500.00
    });
    
    await createTestJob(clientId, { 
      stage: 'completed', 
      title: 'Completed Job',
      actual_cost: 2750.25
    });

    const scheduledJobs = await getJobsByStage('scheduled');
    const completedJobs = await getJobsByStage('completed');

    expect(scheduledJobs).toHaveLength(1);
    expect(scheduledJobs[0].stage).toBe('scheduled');
    expect(scheduledJobs[0].title).toBe('Scheduled Job');
    expect(scheduledJobs[0].estimated_cost).toBe(2500.00);

    expect(completedJobs).toHaveLength(1);
    expect(completedJobs[0].stage).toBe('completed');
    expect(completedJobs[0].title).toBe('Completed Job');
    expect(typeof completedJobs[0].actual_cost).toBe('number');
    expect(completedJobs[0].actual_cost).toBe(2750.25);
  });

  it('should return empty array for stage with no jobs', async () => {
    const clientId = await createTestClient();
    
    // Create a job in a different stage
    await createTestJob(clientId, { stage: 'new_inquiry' });

    const paidJobs = await getJobsByStage('paid');

    expect(paidJobs).toHaveLength(0);
    expect(Array.isArray(paidJobs)).toBe(true);
  });

  it('should handle jobs with null numeric fields', async () => {
    const clientId = await createTestClient();
    
    // Create job with explicit null estimated_cost
    const result = await db.insert(jobsTable)
      .values({
        client_id: clientId,
        title: 'Job Without Costs',
        description: 'A job without cost estimates',
        job_type: 'installation',
        stage: 'in_progress',
        estimated_cost: null,
        actual_cost: null,
        scheduled_date: new Date(),
        priority: 3,
        created_at: new Date(),
        updated_at: new Date()
      })
      .returning()
      .execute();

    const jobs = await getJobsByStage('in_progress');

    expect(jobs).toHaveLength(1);
    expect(jobs[0].estimated_cost).toBeNull();
    expect(jobs[0].actual_cost).toBeNull();
  });

  it('should include all required job fields', async () => {
    const clientId = await createTestClient();
    const jobId = await createTestJob(clientId, { 
      stage: 'offer_sent',
      title: 'Complete Job Data',
      description: 'Full job description',
      job_type: 'maintenance',
      estimated_cost: 999.99,
      priority: 5
    });

    const jobs = await getJobsByStage('offer_sent');

    expect(jobs).toHaveLength(1);
    const job = jobs[0];
    
    expect(job.id).toBe(jobId);
    expect(job.client_id).toBe(clientId);
    expect(job.title).toBe('Complete Job Data');
    expect(job.description).toBe('Full job description');
    expect(job.job_type).toBe('maintenance');
    expect(job.stage).toBe('offer_sent');
    expect(job.estimated_cost).toBe(999.99);
    expect(job.priority).toBe(5);
    expect(job.created_at).toBeInstanceOf(Date);
    expect(job.updated_at).toBeInstanceOf(Date);
  });

  it('should throw error for invalid stage', async () => {
    await expect(getJobsByStage('invalid_stage')).rejects.toThrow();
  });

  it('should work with all valid job stages', async () => {
    const clientId = await createTestClient();
    
    const validStages = [
      'new_inquiry',
      'offer_sent', 
      'scheduled',
      'in_progress',
      'completed',
      'paid'
    ] as const;

    // Create one job for each stage
    for (let i = 0; i < validStages.length; i++) {
      const stage = validStages[i];
      await createTestJob(clientId, { 
        stage: stage,
        title: `Job ${stage}`,
        estimated_cost: (i + 1) * 100
      });
    }

    // Test each stage returns the correct job
    for (const stage of validStages) {
      const jobs = await getJobsByStage(stage);
      expect(jobs).toHaveLength(1);
      expect(jobs[0].stage).toBe(stage);
      expect(jobs[0].title).toBe(`Job ${stage}`);
    }
  });

  it('should handle multiple clients with jobs in same stage', async () => {
    // Create multiple clients
    const client1Id = await createTestClient();
    
    const client2Id = await db.insert(clientsTable)
      .values({
        name: 'Second Client',
        email: 'client2@example.com',
        phone: '555-0124',
        address: '456 Test Ave',
        city: 'Test City 2',
        state: 'TS',
        zip_code: '12346',
        notes: 'Second test client',
        created_at: new Date(),
        updated_at: new Date()
      })
      .returning()
      .execute()
      .then(result => result[0].id);

    // Create jobs for both clients in same stage
    await createTestJob(client1Id, { 
      stage: 'scheduled',
      title: 'Client 1 Job',
      estimated_cost: 1000
    });
    
    await createTestJob(client2Id, { 
      stage: 'scheduled',
      title: 'Client 2 Job', 
      estimated_cost: 2000
    });

    const scheduledJobs = await getJobsByStage('scheduled');

    expect(scheduledJobs).toHaveLength(2);
    expect(scheduledJobs.map(j => j.client_id)).toContain(client1Id);
    expect(scheduledJobs.map(j => j.client_id)).toContain(client2Id);
    expect(scheduledJobs.map(j => j.title)).toContain('Client 1 Job');
    expect(scheduledJobs.map(j => j.title)).toContain('Client 2 Job');
  });
});