import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { clientsTable, jobsTable } from '../db/schema';
import { type CreateClientInput, type CreateJobInput } from '../schema';
import { getJobs } from '../handlers/get_jobs';

// Test data
const testClient: CreateClientInput = {
  name: 'Test Client',
  email: 'test@example.com',
  phone: '555-0123',
  address: '123 Test St',
  city: 'Test City',
  state: 'TS',
  zip_code: '12345',
  notes: 'Test client notes'
};

const testJob1: CreateJobInput = {
  client_id: 1, // Will be set after client creation
  title: 'HVAC Installation',
  description: 'Install new air conditioning unit',
  job_type: 'installation',
  stage: 'new_inquiry',
  estimated_cost: 2500.50,
  scheduled_date: new Date('2024-02-15'),
  priority: 4
};

const testJob2: CreateJobInput = {
  client_id: 1, // Will be set after client creation
  title: 'Heating Repair',
  description: 'Fix broken furnace',
  job_type: 'repair',
  stage: 'in_progress',
  estimated_cost: 750.25,
  scheduled_date: new Date('2024-02-10'),
  priority: 2
};

describe('getJobs', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return empty array when no jobs exist', async () => {
    const result = await getJobs();

    expect(result).toEqual([]);
    expect(Array.isArray(result)).toBe(true);
  });

  it('should fetch all jobs from database', async () => {
    // Create prerequisite client
    const clientResult = await db.insert(clientsTable)
      .values({
        name: testClient.name,
        email: testClient.email,
        phone: testClient.phone,
        address: testClient.address,
        city: testClient.city,
        state: testClient.state,
        zip_code: testClient.zip_code,
        notes: testClient.notes
      })
      .returning()
      .execute();

    const clientId = clientResult[0].id;

    // Create test jobs
    await db.insert(jobsTable)
      .values([
        {
          ...testJob1,
          client_id: clientId,
          estimated_cost: testJob1.estimated_cost?.toString(),
          scheduled_date: testJob1.scheduled_date
        },
        {
          ...testJob2,
          client_id: clientId,
          estimated_cost: testJob2.estimated_cost?.toString(),
          scheduled_date: testJob2.scheduled_date
        }
      ])
      .execute();

    const result = await getJobs();

    expect(result).toHaveLength(2);
    
    // Verify first job
    const job1 = result.find(j => j.title === 'HVAC Installation');
    expect(job1).toBeDefined();
    expect(job1!.client_id).toEqual(clientId);
    expect(job1!.title).toEqual('HVAC Installation');
    expect(job1!.description).toEqual('Install new air conditioning unit');
    expect(job1!.job_type).toEqual('installation');
    expect(job1!.stage).toEqual('new_inquiry');
    expect(job1!.estimated_cost).toEqual(2500.50);
    expect(typeof job1!.estimated_cost).toBe('number');
    expect(job1!.actual_cost).toBeNull();
    expect(job1!.priority).toEqual(4);
    expect(job1!.id).toBeDefined();
    expect(job1!.created_at).toBeInstanceOf(Date);
    expect(job1!.updated_at).toBeInstanceOf(Date);

    // Verify second job
    const job2 = result.find(j => j.title === 'Heating Repair');
    expect(job2).toBeDefined();
    expect(job2!.client_id).toEqual(clientId);
    expect(job2!.title).toEqual('Heating Repair');
    expect(job2!.job_type).toEqual('repair');
    expect(job2!.stage).toEqual('in_progress');
    expect(job2!.estimated_cost).toEqual(750.25);
    expect(typeof job2!.estimated_cost).toBe('number');
    expect(job2!.priority).toEqual(2);
  });

  it('should handle jobs with null numeric values', async () => {
    // Create prerequisite client
    const clientResult = await db.insert(clientsTable)
      .values({
        name: testClient.name,
        email: testClient.email
      })
      .returning()
      .execute();

    const clientId = clientResult[0].id;

    // Create job with null estimated_cost and actual_cost
    await db.insert(jobsTable)
      .values({
        client_id: clientId,
        title: 'Consultation Job',
        job_type: 'consultation',
        stage: 'new_inquiry',
        estimated_cost: null,
        actual_cost: null,
        priority: 3
      })
      .execute();

    const result = await getJobs();

    expect(result).toHaveLength(1);
    expect(result[0].estimated_cost).toBeNull();
    expect(result[0].actual_cost).toBeNull();
    expect(result[0].title).toEqual('Consultation Job');
  });

  it('should handle jobs with actual_cost values', async () => {
    // Create prerequisite client
    const clientResult = await db.insert(clientsTable)
      .values({
        name: testClient.name,
        email: testClient.email
      })
      .returning()
      .execute();

    const clientId = clientResult[0].id;

    // Create job with both estimated and actual cost
    await db.insert(jobsTable)
      .values({
        client_id: clientId,
        title: 'Completed Job',
        job_type: 'maintenance',
        stage: 'completed',
        estimated_cost: '1000.00',
        actual_cost: '1250.75',
        priority: 3
      })
      .execute();

    const result = await getJobs();

    expect(result).toHaveLength(1);
    expect(result[0].estimated_cost).toEqual(1000.00);
    expect(typeof result[0].estimated_cost).toBe('number');
    expect(result[0].actual_cost).toEqual(1250.75);
    expect(typeof result[0].actual_cost).toBe('number');
    expect(result[0].stage).toEqual('completed');
  });

  it('should handle jobs across different stages for Kanban board', async () => {
    // Create prerequisite client
    const clientResult = await db.insert(clientsTable)
      .values({
        name: testClient.name,
        email: testClient.email
      })
      .returning()
      .execute();

    const clientId = clientResult[0].id;

    // Create jobs in different stages
    const jobStages: Array<'new_inquiry' | 'offer_sent' | 'scheduled' | 'in_progress' | 'completed' | 'paid'> = 
      ['new_inquiry', 'offer_sent', 'scheduled', 'in_progress', 'completed', 'paid'];
    const jobData = jobStages.map((stage, index) => ({
      client_id: clientId,
      title: `Job ${index + 1}`,
      job_type: 'maintenance' as const,
      stage: stage,
      estimated_cost: ((index + 1) * 100).toString(),
      priority: 3
    }));

    await db.insert(jobsTable)
      .values(jobData)
      .execute();

    const result = await getJobs();

    expect(result).toHaveLength(6);
    
    // Verify all stages are represented
    const resultStages = result.map(job => job.stage).sort();
    const expectedStages = [...jobStages].sort();
    expect(resultStages).toEqual(expectedStages);

    // Verify numeric conversion
    result.forEach((job, index) => {
      expect(typeof job.estimated_cost).toBe('number');
      expect(job.estimated_cost).toEqual((index + 1) * 100);
    });
  });
});