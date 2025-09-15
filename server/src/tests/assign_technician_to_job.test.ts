import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { clientsTable, jobsTable, techniciansTable, jobAssignmentsTable } from '../db/schema';
import { type CreateJobAssignmentInput } from '../schema';
import { assignTechnicianToJob } from '../handlers/assign_technician_to_job';
import { eq, and } from 'drizzle-orm';

describe('assignTechnicianToJob', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  let clientId: number;
  let jobId: number;
  let technicianId: number;

  beforeEach(async () => {
    // Create prerequisite client
    const clientResult = await db.insert(clientsTable)
      .values({
        name: 'Test Client',
        email: 'test@client.com',
        phone: '555-0123'
      })
      .returning()
      .execute();
    clientId = clientResult[0].id;

    // Create prerequisite job
    const jobResult = await db.insert(jobsTable)
      .values({
        client_id: clientId,
        title: 'HVAC Installation',
        job_type: 'installation',
        stage: 'scheduled',
        priority: 2
      })
      .returning()
      .execute();
    jobId = jobResult[0].id;

    // Create prerequisite technician
    const technicianResult = await db.insert(techniciansTable)
      .values({
        name: 'John Smith',
        email: 'john@hvac.com',
        phone: '555-0456',
        skills: ['hvac_installation', 'electrical'],
        hourly_rate: '75.00',
        is_active: true
      })
      .returning()
      .execute();
    technicianId = technicianResult[0].id;
  });

  it('should assign technician to job successfully', async () => {
    const input: CreateJobAssignmentInput = {
      job_id: jobId,
      technician_id: technicianId,
      notes: 'Primary technician for installation'
    };

    const result = await assignTechnicianToJob(input);

    // Validate returned assignment
    expect(result.id).toBeDefined();
    expect(result.job_id).toEqual(jobId);
    expect(result.technician_id).toEqual(technicianId);
    expect(result.notes).toEqual('Primary technician for installation');
    expect(result.assigned_date).toBeInstanceOf(Date);
  });

  it('should save assignment to database', async () => {
    const input: CreateJobAssignmentInput = {
      job_id: jobId,
      technician_id: technicianId,
      notes: 'Lead technician'
    };

    const result = await assignTechnicianToJob(input);

    // Verify record was saved to database
    const assignments = await db.select()
      .from(jobAssignmentsTable)
      .where(eq(jobAssignmentsTable.id, result.id))
      .execute();

    expect(assignments).toHaveLength(1);
    expect(assignments[0].job_id).toEqual(jobId);
    expect(assignments[0].technician_id).toEqual(technicianId);
    expect(assignments[0].notes).toEqual('Lead technician');
    expect(assignments[0].assigned_date).toBeInstanceOf(Date);
  });

  it('should handle assignment without notes', async () => {
    const input: CreateJobAssignmentInput = {
      job_id: jobId,
      technician_id: technicianId,
      notes: null
    };

    const result = await assignTechnicianToJob(input);

    expect(result.notes).toBeNull();
  });

  it('should throw error when job does not exist', async () => {
    const input: CreateJobAssignmentInput = {
      job_id: 999999, // Non-existent job ID
      technician_id: technicianId,
      notes: null
    };

    await expect(assignTechnicianToJob(input))
      .rejects.toThrow(/job with id 999999 not found/i);
  });

  it('should throw error when technician does not exist', async () => {
    const input: CreateJobAssignmentInput = {
      job_id: jobId,
      technician_id: 999999, // Non-existent technician ID
      notes: null
    };

    await expect(assignTechnicianToJob(input))
      .rejects.toThrow(/active technician with id 999999 not found/i);
  });

  it('should throw error when technician is inactive', async () => {
    // Create inactive technician
    const inactiveTechResult = await db.insert(techniciansTable)
      .values({
        name: 'Inactive Tech',
        email: 'inactive@hvac.com',
        phone: '555-0789',
        skills: ['heating'],
        is_active: false
      })
      .returning()
      .execute();

    const input: CreateJobAssignmentInput = {
      job_id: jobId,
      technician_id: inactiveTechResult[0].id,
      notes: null
    };

    await expect(assignTechnicianToJob(input))
      .rejects.toThrow(/active technician with id .+ not found/i);
  });

  it('should throw error when technician is already assigned to job', async () => {
    // First assignment
    const input: CreateJobAssignmentInput = {
      job_id: jobId,
      technician_id: technicianId,
      notes: 'First assignment'
    };

    await assignTechnicianToJob(input);

    // Attempt duplicate assignment
    const duplicateInput: CreateJobAssignmentInput = {
      job_id: jobId,
      technician_id: technicianId,
      notes: 'Duplicate assignment'
    };

    await expect(assignTechnicianToJob(duplicateInput))
      .rejects.toThrow(/technician .+ is already assigned to job/i);
  });

  it('should allow same technician to be assigned to different jobs', async () => {
    // Create second job
    const job2Result = await db.insert(jobsTable)
      .values({
        client_id: clientId,
        title: 'HVAC Maintenance',
        job_type: 'maintenance',
        stage: 'scheduled'
      })
      .returning()
      .execute();

    // Assign technician to first job
    await assignTechnicianToJob({
      job_id: jobId,
      technician_id: technicianId,
      notes: 'Installation job'
    });

    // Assign same technician to second job - should succeed
    const result = await assignTechnicianToJob({
      job_id: job2Result[0].id,
      technician_id: technicianId,
      notes: 'Maintenance job'
    });

    expect(result.job_id).toEqual(job2Result[0].id);
    expect(result.technician_id).toEqual(technicianId);
    expect(result.notes).toEqual('Maintenance job');
  });

  it('should allow different technicians to be assigned to same job', async () => {
    // Create second technician
    const tech2Result = await db.insert(techniciansTable)
      .values({
        name: 'Jane Doe',
        email: 'jane@hvac.com',
        skills: ['plumbing', 'heating'],
        is_active: true
      })
      .returning()
      .execute();

    // Assign first technician
    await assignTechnicianToJob({
      job_id: jobId,
      technician_id: technicianId,
      notes: 'Lead technician'
    });

    // Assign second technician - should succeed
    const result = await assignTechnicianToJob({
      job_id: jobId,
      technician_id: tech2Result[0].id,
      notes: 'Assistant technician'
    });

    expect(result.job_id).toEqual(jobId);
    expect(result.technician_id).toEqual(tech2Result[0].id);
    expect(result.notes).toEqual('Assistant technician');

    // Verify both assignments exist
    const assignments = await db.select()
      .from(jobAssignmentsTable)
      .where(eq(jobAssignmentsTable.job_id, jobId))
      .execute();

    expect(assignments).toHaveLength(2);
  });
});