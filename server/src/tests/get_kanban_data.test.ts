import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { clientsTable, jobsTable, techniciansTable, jobAssignmentsTable } from '../db/schema';
import { getKanbanData } from '../handlers/get_kanban_data';

describe('getKanbanData', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return kanban data with empty stages when no jobs exist', async () => {
    const result = await getKanbanData();

    expect(result.stages).toBeDefined();
    expect(Object.keys(result.stages)).toHaveLength(6);
    expect(result.stages['new_inquiry'].name).toEqual('New Inquiry');
    expect(result.stages['offer_sent'].name).toEqual('Offer Sent');
    expect(result.stages['scheduled'].name).toEqual('Scheduled');
    expect(result.stages['in_progress'].name).toEqual('In Progress');
    expect(result.stages['completed'].name).toEqual('Completed');
    expect(result.stages['paid'].name).toEqual('Paid');

    // All stages should be empty
    Object.values(result.stages).forEach(stage => {
      expect(stage.jobs).toHaveLength(0);
    });
  });

  it('should organize jobs by stage with client information', async () => {
    // Create test client
    const [client] = await db.insert(clientsTable)
      .values({
        name: 'Test Client',
        email: 'test@example.com',
        phone: '555-0123',
        address: '123 Test St'
      })
      .returning()
      .execute();

    // Create jobs in different stages
    const [job1, job2, job3] = await db.insert(jobsTable)
      .values([
        {
          client_id: client.id,
          title: 'HVAC Installation',
          job_type: 'installation',
          stage: 'new_inquiry',
          estimated_cost: '2500.00',
          priority: 4
        },
        {
          client_id: client.id,
          title: 'AC Repair',
          job_type: 'repair',
          stage: 'scheduled',
          estimated_cost: '150.00',
          priority: 2
        },
        {
          client_id: client.id,
          title: 'Maintenance Check',
          job_type: 'maintenance',
          stage: 'completed',
          actual_cost: '75.50',
          priority: 1
        }
      ])
      .returning()
      .execute();

    const result = await getKanbanData();

    // Check new_inquiry stage
    expect(result.stages['new_inquiry'].jobs).toHaveLength(1);
    const newInquiryJob = result.stages['new_inquiry'].jobs[0];
    expect(newInquiryJob.title).toEqual('HVAC Installation');
    expect(newInquiryJob.estimated_cost).toEqual(2500.00);
    expect(newInquiryJob.client.name).toEqual('Test Client');
    expect(newInquiryJob.assignedTechnicians).toHaveLength(0);

    // Check scheduled stage
    expect(result.stages['scheduled'].jobs).toHaveLength(1);
    const scheduledJob = result.stages['scheduled'].jobs[0];
    expect(scheduledJob.title).toEqual('AC Repair');
    expect(scheduledJob.estimated_cost).toEqual(150.00);

    // Check completed stage
    expect(result.stages['completed'].jobs).toHaveLength(1);
    const completedJob = result.stages['completed'].jobs[0];
    expect(completedJob.title).toEqual('Maintenance Check');
    expect(completedJob.actual_cost).toEqual(75.50);

    // Other stages should be empty
    expect(result.stages['offer_sent'].jobs).toHaveLength(0);
    expect(result.stages['in_progress'].jobs).toHaveLength(0);
    expect(result.stages['paid'].jobs).toHaveLength(0);
  });

  it('should include assigned technicians for jobs', async () => {
    // Create test client
    const [client] = await db.insert(clientsTable)
      .values({
        name: 'Test Client',
        email: 'test@example.com'
      })
      .returning()
      .execute();

    // Create test technicians
    const [tech1, tech2] = await db.insert(techniciansTable)
      .values([
        {
          name: 'John Smith',
          email: 'john@hvac.com',
          skills: ['hvac_installation', 'electrical'],
          hourly_rate: '75.00',
          is_active: true
        },
        {
          name: 'Jane Doe',
          email: 'jane@hvac.com',
          skills: ['maintenance', 'repair'],
          hourly_rate: '65.50',
          is_active: true
        }
      ])
      .returning()
      .execute();

    // Create test job
    const [job] = await db.insert(jobsTable)
      .values({
        client_id: client.id,
        title: 'Complex HVAC Job',
        job_type: 'installation',
        stage: 'in_progress',
        estimated_cost: '5000.00'
      })
      .returning()
      .execute();

    // Assign both technicians to the job
    await db.insert(jobAssignmentsTable)
      .values([
        {
          job_id: job.id,
          technician_id: tech1.id,
          notes: 'Lead technician'
        },
        {
          job_id: job.id,
          technician_id: tech2.id,
          notes: 'Assistant technician'
        }
      ])
      .execute();

    const result = await getKanbanData();

    // Check in_progress stage has the job with technicians
    expect(result.stages['in_progress'].jobs).toHaveLength(1);
    const inProgressJob = result.stages['in_progress'].jobs[0];
    
    expect(inProgressJob.title).toEqual('Complex HVAC Job');
    expect(inProgressJob.assignedTechnicians).toHaveLength(2);
    
    // Check technician details
    const techNames = inProgressJob.assignedTechnicians.map(t => t.name).sort();
    expect(techNames).toEqual(['Jane Doe', 'John Smith']);
    
    const johnTech = inProgressJob.assignedTechnicians.find(t => t.name === 'John Smith');
    expect(johnTech?.hourly_rate).toEqual(75.00);
    expect(johnTech?.skills).toEqual(['hvac_installation', 'electrical']);
    
    const janeTech = inProgressJob.assignedTechnicians.find(t => t.name === 'Jane Doe');
    expect(janeTech?.hourly_rate).toEqual(65.50);
  });

  it('should handle multiple clients and jobs correctly', async () => {
    // Create multiple clients
    const [client1, client2] = await db.insert(clientsTable)
      .values([
        {
          name: 'Client One',
          email: 'client1@example.com',
          city: 'Chicago'
        },
        {
          name: 'Client Two',
          email: 'client2@example.com',
          city: 'Milwaukee'
        }
      ])
      .returning()
      .execute();

    // Create jobs for different clients in same stage
    await db.insert(jobsTable)
      .values([
        {
          client_id: client1.id,
          title: 'Job for Client 1',
          job_type: 'maintenance',
          stage: 'offer_sent',
          estimated_cost: '200.00'
        },
        {
          client_id: client2.id,
          title: 'Job for Client 2',
          job_type: 'repair',
          stage: 'offer_sent',
          estimated_cost: '350.00'
        },
        {
          client_id: client1.id,
          title: 'Another job for Client 1',
          job_type: 'installation',
          stage: 'paid',
          actual_cost: '1500.00'
        }
      ])
      .execute();

    const result = await getKanbanData();

    // Check offer_sent stage has 2 jobs
    expect(result.stages['offer_sent'].jobs).toHaveLength(2);
    const offerSentJobs = result.stages['offer_sent'].jobs;
    
    const clientNames = offerSentJobs.map(job => job.client.name).sort();
    expect(clientNames).toEqual(['Client One', 'Client Two']);

    // Check paid stage has 1 job
    expect(result.stages['paid'].jobs).toHaveLength(1);
    const paidJob = result.stages['paid'].jobs[0];
    expect(paidJob.client.name).toEqual('Client One');
    expect(paidJob.actual_cost).toEqual(1500.00);
  });

  it('should handle jobs with null numeric fields correctly', async () => {
    // Create test client
    const [client] = await db.insert(clientsTable)
      .values({
        name: 'Test Client',
        email: 'test@example.com'
      })
      .returning()
      .execute();

    // Create job with null costs
    const [job] = await db.insert(jobsTable)
      .values({
        client_id: client.id,
        title: 'Job with null costs',
        job_type: 'consultation',
        stage: 'new_inquiry',
        estimated_cost: null,
        actual_cost: null
      })
      .returning()
      .execute();

    const result = await getKanbanData();

    expect(result.stages['new_inquiry'].jobs).toHaveLength(1);
    const job_result = result.stages['new_inquiry'].jobs[0];
    expect(job_result.estimated_cost).toBeNull();
    expect(job_result.actual_cost).toBeNull();
  });
});