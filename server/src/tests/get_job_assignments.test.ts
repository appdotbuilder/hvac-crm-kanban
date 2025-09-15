import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { clientsTable, jobsTable, techniciansTable, jobAssignmentsTable } from '../db/schema';
import { getJobAssignments } from '../handlers/get_job_assignments';
import { eq } from 'drizzle-orm';

describe('getJobAssignments', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return empty array when no job assignments exist', async () => {
    const result = await getJobAssignments();
    expect(result).toEqual([]);
  });

  it('should return all job assignments when no jobId filter is provided', async () => {
    // Create test client
    const [client] = await db.insert(clientsTable)
      .values({
        name: 'Test Client',
        email: 'test@example.com',
        phone: '123-456-7890'
      })
      .returning()
      .execute();

    // Create test jobs
    const [job1, job2] = await db.insert(jobsTable)
      .values([
        {
          client_id: client.id,
          title: 'HVAC Installation',
          job_type: 'installation',
          stage: 'scheduled'
        },
        {
          client_id: client.id,
          title: 'Maintenance Check',
          job_type: 'maintenance',
          stage: 'new_inquiry'
        }
      ])
      .returning()
      .execute();

    // Create test technicians
    const [tech1, tech2] = await db.insert(techniciansTable)
      .values([
        {
          name: 'John Smith',
          email: 'john@example.com',
          skills: ['hvac_installation', 'electrical'],
          hourly_rate: '45.00'
        },
        {
          name: 'Jane Doe',
          email: 'jane@example.com',
          skills: ['maintenance', 'repair'],
          hourly_rate: '40.00'
        }
      ])
      .returning()
      .execute();

    // Create job assignments
    await db.insert(jobAssignmentsTable)
      .values([
        {
          job_id: job1.id,
          technician_id: tech1.id,
          notes: 'Primary installer'
        },
        {
          job_id: job2.id,
          technician_id: tech2.id,
          notes: 'Maintenance specialist'
        },
        {
          job_id: job1.id,
          technician_id: tech2.id,
          notes: 'Assistant'
        }
      ])
      .execute();

    const result = await getJobAssignments();

    expect(result).toHaveLength(3);
    expect(result[0]).toMatchObject({
      job_id: job1.id,
      technician_id: tech1.id,
      notes: 'Primary installer'
    });
    expect(result[0].id).toBeDefined();
    expect(result[0].assigned_date).toBeInstanceOf(Date);
  });

  it('should filter job assignments by jobId when provided', async () => {
    // Create test client
    const [client] = await db.insert(clientsTable)
      .values({
        name: 'Test Client',
        email: 'test@example.com'
      })
      .returning()
      .execute();

    // Create test jobs
    const [job1, job2] = await db.insert(jobsTable)
      .values([
        {
          client_id: client.id,
          title: 'HVAC Installation',
          job_type: 'installation',
          stage: 'scheduled'
        },
        {
          client_id: client.id,
          title: 'Maintenance Check',
          job_type: 'maintenance',
          stage: 'new_inquiry'
        }
      ])
      .returning()
      .execute();

    // Create test technician
    const [technician] = await db.insert(techniciansTable)
      .values({
        name: 'John Smith',
        email: 'john@example.com',
        skills: ['hvac_installation', 'electrical']
      })
      .returning()
      .execute();

    // Create job assignments for both jobs
    await db.insert(jobAssignmentsTable)
      .values([
        {
          job_id: job1.id,
          technician_id: technician.id,
          notes: 'Job 1 assignment'
        },
        {
          job_id: job2.id,
          technician_id: technician.id,
          notes: 'Job 2 assignment'
        }
      ])
      .execute();

    // Filter by job1
    const result = await getJobAssignments(job1.id);

    expect(result).toHaveLength(1);
    expect(result[0].job_id).toEqual(job1.id);
    expect(result[0].technician_id).toEqual(technician.id);
    expect(result[0].notes).toEqual('Job 1 assignment');
  });

  it('should return empty array when filtering by non-existent jobId', async () => {
    const result = await getJobAssignments(999);
    expect(result).toEqual([]);
  });

  it('should handle multiple assignments for the same job', async () => {
    // Create test client
    const [client] = await db.insert(clientsTable)
      .values({
        name: 'Test Client',
        email: 'test@example.com'
      })
      .returning()
      .execute();

    // Create test job
    const [job] = await db.insert(jobsTable)
      .values({
        client_id: client.id,
        title: 'Complex Installation',
        job_type: 'installation',
        stage: 'scheduled'
      })
      .returning()
      .execute();

    // Create multiple technicians
    const [tech1, tech2, tech3] = await db.insert(techniciansTable)
      .values([
        {
          name: 'Lead Technician',
          email: 'lead@example.com',
          skills: ['hvac_installation'],
          hourly_rate: '50.00'
        },
        {
          name: 'Assistant 1',
          email: 'assist1@example.com',
          skills: ['electrical'],
          hourly_rate: '35.00'
        },
        {
          name: 'Assistant 2',
          email: 'assist2@example.com',
          skills: ['plumbing'],
          hourly_rate: '35.00'
        }
      ])
      .returning()
      .execute();

    // Assign multiple technicians to the same job
    await db.insert(jobAssignmentsTable)
      .values([
        {
          job_id: job.id,
          technician_id: tech1.id,
          notes: 'Lead installer'
        },
        {
          job_id: job.id,
          technician_id: tech2.id,
          notes: 'Electrical work'
        },
        {
          job_id: job.id,
          technician_id: tech3.id,
          notes: 'Plumbing connections'
        }
      ])
      .execute();

    const result = await getJobAssignments(job.id);

    expect(result).toHaveLength(3);
    
    // Verify all assignments are for the same job
    result.forEach(assignment => {
      expect(assignment.job_id).toEqual(job.id);
      expect(assignment.id).toBeDefined();
      expect(assignment.assigned_date).toBeInstanceOf(Date);
    });

    // Verify different technicians are assigned
    const technicianIds = result.map(r => r.technician_id);
    expect(technicianIds).toContain(tech1.id);
    expect(technicianIds).toContain(tech2.id);
    expect(technicianIds).toContain(tech3.id);
  });

  it('should handle assignments with null notes', async () => {
    // Create test client
    const [client] = await db.insert(clientsTable)
      .values({
        name: 'Test Client',
        email: 'test@example.com'
      })
      .returning()
      .execute();

    // Create test job
    const [job] = await db.insert(jobsTable)
      .values({
        client_id: client.id,
        title: 'Simple Job',
        job_type: 'maintenance',
        stage: 'scheduled'
      })
      .returning()
      .execute();

    // Create test technician
    const [technician] = await db.insert(techniciansTable)
      .values({
        name: 'John Smith',
        email: 'john@example.com',
        skills: ['maintenance']
      })
      .returning()
      .execute();

    // Create assignment with no notes
    await db.insert(jobAssignmentsTable)
      .values({
        job_id: job.id,
        technician_id: technician.id,
        notes: null
      })
      .execute();

    const result = await getJobAssignments(job.id);

    expect(result).toHaveLength(1);
    expect(result[0].notes).toBeNull();
    expect(result[0].job_id).toEqual(job.id);
    expect(result[0].technician_id).toEqual(technician.id);
  });

  it('should verify database persistence of job assignments', async () => {
    // Create test client
    const [client] = await db.insert(clientsTable)
      .values({
        name: 'Test Client',
        email: 'test@example.com'
      })
      .returning()
      .execute();

    // Create test job
    const [job] = await db.insert(jobsTable)
      .values({
        client_id: client.id,
        title: 'Test Job',
        job_type: 'repair',
        stage: 'new_inquiry'
      })
      .returning()
      .execute();

    // Create test technician
    const [technician] = await db.insert(techniciansTable)
      .values({
        name: 'Jane Doe',
        email: 'jane@example.com',
        skills: ['repair']
      })
      .returning()
      .execute();

    // Create assignment
    const [assignment] = await db.insert(jobAssignmentsTable)
      .values({
        job_id: job.id,
        technician_id: technician.id,
        notes: 'Test assignment'
      })
      .returning()
      .execute();

    // Fetch via handler
    const handlerResult = await getJobAssignments(job.id);
    
    // Verify directly from database
    const dbResult = await db.select()
      .from(jobAssignmentsTable)
      .where(eq(jobAssignmentsTable.id, assignment.id))
      .execute();

    expect(handlerResult).toHaveLength(1);
    expect(dbResult).toHaveLength(1);
    expect(handlerResult[0].id).toEqual(dbResult[0].id);
    expect(handlerResult[0].job_id).toEqual(dbResult[0].job_id);
    expect(handlerResult[0].technician_id).toEqual(dbResult[0].technician_id);
    expect(handlerResult[0].notes).toEqual(dbResult[0].notes);
  });
});