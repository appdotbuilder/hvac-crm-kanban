import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { clientsTable, jobsTable } from '../db/schema';
import { type UpdateJobStageInput } from '../schema';
import { updateJobStage } from '../handlers/update_job_stage';
import { eq } from 'drizzle-orm';

describe('updateJobStage', () => {
  let testClientId: number;
  let testJobId: number;

  beforeEach(async () => {
    await createDB();

    // Create a test client first
    const clientResult = await db.insert(clientsTable)
      .values({
        name: 'Test Client',
        email: 'test@example.com',
        phone: '555-1234'
      })
      .returning()
      .execute();
    
    testClientId = clientResult[0].id;

    // Create a test job
    const jobResult = await db.insert(jobsTable)
      .values({
        client_id: testClientId,
        title: 'Test Job',
        description: 'A job for testing stage updates',
        job_type: 'installation',
        stage: 'new_inquiry',
        estimated_cost: '500.00',
        priority: 3
      })
      .returning()
      .execute();
    
    testJobId = jobResult[0].id;
  });

  afterEach(resetDB);

  it('should update job stage successfully', async () => {
    const input: UpdateJobStageInput = {
      id: testJobId,
      stage: 'scheduled'
    };

    const result = await updateJobStage(input);

    expect(result.id).toEqual(testJobId);
    expect(result.stage).toEqual('scheduled');
    expect(result.title).toEqual('Test Job');
    expect(result.client_id).toEqual(testClientId);
    expect(result.updated_at).toBeInstanceOf(Date);
    expect(typeof result.estimated_cost).toBe('number');
    expect(result.estimated_cost).toEqual(500);
  });

  it('should automatically set completed_date when moved to completed stage', async () => {
    const input: UpdateJobStageInput = {
      id: testJobId,
      stage: 'completed'
    };

    const result = await updateJobStage(input);

    expect(result.stage).toEqual('completed');
    expect(result.completed_date).toBeInstanceOf(Date);
    expect(result.completed_date).not.toBeNull();
    
    // Verify the date was set within the last few seconds
    const now = new Date();
    const timeDiff = now.getTime() - result.completed_date!.getTime();
    expect(timeDiff).toBeLessThan(5000); // Within 5 seconds
  });

  it('should use provided completed_date when specified', async () => {
    const customCompletedDate = new Date('2024-01-15T10:30:00Z');
    const input: UpdateJobStageInput = {
      id: testJobId,
      stage: 'completed',
      completed_date: customCompletedDate
    };

    const result = await updateJobStage(input);

    expect(result.stage).toEqual('completed');
    expect(result.completed_date).toEqual(customCompletedDate);
  });

  it('should update actual_cost when provided', async () => {
    const input: UpdateJobStageInput = {
      id: testJobId,
      stage: 'completed',
      actual_cost: 750.50
    };

    const result = await updateJobStage(input);

    expect(result.stage).toEqual('completed');
    expect(typeof result.actual_cost).toBe('number');
    expect(result.actual_cost).toEqual(750.50);
    expect(result.completed_date).toBeInstanceOf(Date);
  });

  it('should update both completed_date and actual_cost when both provided', async () => {
    const customCompletedDate = new Date('2024-01-20T15:45:00Z');
    const input: UpdateJobStageInput = {
      id: testJobId,
      stage: 'completed',
      completed_date: customCompletedDate,
      actual_cost: 625.75
    };

    const result = await updateJobStage(input);

    expect(result.stage).toEqual('completed');
    expect(result.completed_date).toEqual(customCompletedDate);
    expect(typeof result.actual_cost).toBe('number');
    expect(result.actual_cost).toEqual(625.75);
  });

  it('should set completed_date to null when explicitly provided', async () => {
    const input: UpdateJobStageInput = {
      id: testJobId,
      stage: 'in_progress',
      completed_date: null
    };

    const result = await updateJobStage(input);

    expect(result.stage).toEqual('in_progress');
    expect(result.completed_date).toBeNull();
  });

  it('should update job in database correctly', async () => {
    const input: UpdateJobStageInput = {
      id: testJobId,
      stage: 'paid',
      actual_cost: 600.00
    };

    await updateJobStage(input);

    // Verify the update persisted in database
    const jobs = await db.select()
      .from(jobsTable)
      .where(eq(jobsTable.id, testJobId))
      .execute();

    expect(jobs).toHaveLength(1);
    expect(jobs[0].stage).toEqual('paid');
    expect(parseFloat(jobs[0].actual_cost!)).toEqual(600.00);
    expect(jobs[0].updated_at).toBeInstanceOf(Date);
  });

  it('should throw error for non-existent job', async () => {
    const input: UpdateJobStageInput = {
      id: 99999, // Non-existent job ID
      stage: 'completed'
    };

    await expect(updateJobStage(input)).rejects.toThrow(/Job with id 99999 not found/i);
  });

  it('should handle all job stages correctly', async () => {
    const stages = ['new_inquiry', 'offer_sent', 'scheduled', 'in_progress', 'completed', 'paid'] as const;
    
    for (const stage of stages) {
      const input: UpdateJobStageInput = {
        id: testJobId,
        stage: stage
      };

      const result = await updateJobStage(input);
      expect(result.stage).toEqual(stage);
      
      // Only 'completed' stage should auto-set completed_date
      if (stage === 'completed') {
        expect(result.completed_date).toBeInstanceOf(Date);
      }
    }
  });

  it('should preserve existing job data when updating stage', async () => {
    const input: UpdateJobStageInput = {
      id: testJobId,
      stage: 'offer_sent'
    };

    const result = await updateJobStage(input);

    // Verify original data is preserved
    expect(result.title).toEqual('Test Job');
    expect(result.description).toEqual('A job for testing stage updates');
    expect(result.job_type).toEqual('installation');
    expect(result.client_id).toEqual(testClientId);
    expect(typeof result.estimated_cost).toBe('number');
    expect(result.estimated_cost).toEqual(500);
    expect(result.priority).toEqual(3);
    expect(result.created_at).toBeInstanceOf(Date);
    
    // Only stage and updated_at should change
    expect(result.stage).toEqual('offer_sent');
    expect(result.updated_at).toBeInstanceOf(Date);
  });
});