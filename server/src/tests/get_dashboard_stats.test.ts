import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { 
  clientsTable, 
  jobsTable, 
  techniciansTable, 
  communicationsTable,
  jobAssignmentsTable 
} from '../db/schema';
import { getDashboardStats } from '../handlers/get_dashboard_stats';

describe('getDashboardStats', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return empty stats when no data exists', async () => {
    const stats = await getDashboardStats();

    expect(stats.totalClients).toEqual(0);
    expect(stats.activeJobs).toEqual(0);
    expect(stats.completedJobsThisMonth).toEqual(0);
    expect(stats.revenueThisMonth).toEqual(0);
    expect(stats.upcomingScheduledJobs).toEqual(0);
    expect(stats.overdueJobs).toEqual(0);
    expect(stats.technicianUtilization).toEqual([]);
    expect(stats.jobsByStage).toEqual([]);
    expect(stats.recentCommunications).toEqual([]);
  });

  it('should calculate basic statistics correctly', async () => {
    // Create test clients
    const clients = await db.insert(clientsTable)
      .values([
        {
          name: 'Client One',
          email: 'client1@test.com',
          phone: '555-0001'
        },
        {
          name: 'Client Two',
          email: 'client2@test.com',
          phone: '555-0002'
        }
      ])
      .returning()
      .execute();

    // Create test jobs with different stages
    const today = new Date();
    const thisMonth = new Date(today.getFullYear(), today.getMonth(), 15);
    const futureDate = new Date(today);
    futureDate.setDate(today.getDate() + 5);
    
    await db.insert(jobsTable)
      .values([
        {
          client_id: clients[0].id,
          title: 'Active Job 1',
          job_type: 'installation',
          stage: 'in_progress'
        },
        {
          client_id: clients[0].id,
          title: 'Active Job 2',
          job_type: 'maintenance',
          stage: 'scheduled'
        },
        {
          client_id: clients[1].id,
          title: 'Completed Job',
          job_type: 'repair',
          stage: 'completed',
          completed_date: thisMonth,
          actual_cost: '1500.00'
        },
        {
          client_id: clients[1].id,
          title: 'Upcoming Job',
          job_type: 'inspection',
          stage: 'scheduled',
          scheduled_date: futureDate
        }
      ])
      .returning()
      .execute();

    const stats = await getDashboardStats();

    expect(stats.totalClients).toEqual(2);
    expect(stats.activeJobs).toEqual(3); // in_progress + scheduled jobs
    expect(stats.completedJobsThisMonth).toEqual(1);
    expect(stats.revenueThisMonth).toEqual(1500);
    expect(stats.upcomingScheduledJobs).toEqual(1);
    expect(stats.jobsByStage).toHaveLength(3);
    
    // Check jobs by stage contains expected stages
    const stageMap = new Map(stats.jobsByStage.map(s => [s.stage, s.count]));
    expect(stageMap.get('in_progress')).toEqual(1);
    expect(stageMap.get('scheduled')).toEqual(2);
    expect(stageMap.get('completed')).toEqual(1);
  });

  it('should calculate overdue jobs correctly', async () => {
    // Create client
    const client = await db.insert(clientsTable)
      .values({
        name: 'Test Client',
        email: 'test@client.com'
      })
      .returning()
      .execute();

    // Create overdue job (scheduled in the past but not completed)
    const pastDate = new Date();
    pastDate.setDate(pastDate.getDate() - 5);

    await db.insert(jobsTable)
      .values([
        {
          client_id: client[0].id,
          title: 'Overdue Job',
          job_type: 'maintenance',
          stage: 'scheduled',
          scheduled_date: pastDate
        },
        {
          client_id: client[0].id,
          title: 'Not Overdue - Completed',
          job_type: 'repair',
          stage: 'completed',
          scheduled_date: pastDate
        }
      ])
      .returning()
      .execute();

    const stats = await getDashboardStats();

    expect(stats.overdueJobs).toEqual(1);
  });

  it('should calculate technician utilization correctly', async () => {
    // Create client
    const client = await db.insert(clientsTable)
      .values({
        name: 'Test Client',
        email: 'test@client.com'
      })
      .returning()
      .execute();

    // Create technician
    const technician = await db.insert(techniciansTable)
      .values({
        name: 'John Technician',
        email: 'john@tech.com',
        skills: ['hvac_installation', 'electrical'],
        is_active: true
      })
      .returning()
      .execute();

    // Create jobs
    const thisMonth = new Date();
    const jobs = await db.insert(jobsTable)
      .values([
        {
          client_id: client[0].id,
          title: 'Active Job',
          job_type: 'installation',
          stage: 'in_progress'
        },
        {
          client_id: client[0].id,
          title: 'Completed Job This Month',
          job_type: 'maintenance',
          stage: 'completed',
          completed_date: thisMonth
        }
      ])
      .returning()
      .execute();

    // Assign jobs to technician
    await db.insert(jobAssignmentsTable)
      .values([
        {
          job_id: jobs[0].id,
          technician_id: technician[0].id
        },
        {
          job_id: jobs[1].id,
          technician_id: technician[0].id
        }
      ])
      .execute();

    const stats = await getDashboardStats();

    expect(stats.technicianUtilization).toHaveLength(1);
    expect(stats.technicianUtilization[0].technicianId).toEqual(technician[0].id);
    expect(stats.technicianUtilization[0].name).toEqual('John Technician');
    expect(stats.technicianUtilization[0].activeJobs).toEqual(1);
    expect(stats.technicianUtilization[0].completedJobsThisMonth).toEqual(1);
  });

  it('should return recent communications correctly', async () => {
    // Create client
    const client = await db.insert(clientsTable)
      .values({
        name: 'Communication Client',
        email: 'comm@client.com'
      })
      .returning()
      .execute();

    // Create communications - insert email first, then phone to ensure phone is more recent
    await db.insert(communicationsTable)
      .values({
        client_id: client[0].id,
        type: 'email',
        subject: 'Test Email',
        content: 'Test email content',
        contact_person: 'John Doe'
      })
      .execute();

    // Wait a bit to ensure different timestamps
    await new Promise(resolve => setTimeout(resolve, 10));

    await db.insert(communicationsTable)
      .values({
        client_id: client[0].id,
        type: 'phone',
        content: 'Phone call notes',
        contact_person: 'Jane Smith'
      })
      .execute();

    const stats = await getDashboardStats();

    expect(stats.recentCommunications).toHaveLength(2);
    expect(stats.recentCommunications[0].clientName).toEqual('Communication Client');
    expect(stats.recentCommunications[0].type).toEqual('phone'); // Most recent first
    expect(stats.recentCommunications[0].subject).toBeNull();
    expect(stats.recentCommunications[1].type).toEqual('email');
    expect(stats.recentCommunications[1].subject).toEqual('Test Email');
  });

  it('should handle revenue calculation with multiple completed jobs', async () => {
    // Create client
    const client = await db.insert(clientsTable)
      .values({
        name: 'Revenue Client',
        email: 'revenue@client.com'
      })
      .returning()
      .execute();

    // Create completed jobs this month with revenue
    const thisMonth = new Date();
    await db.insert(jobsTable)
      .values([
        {
          client_id: client[0].id,
          title: 'Job 1',
          job_type: 'installation',
          stage: 'completed',
          completed_date: thisMonth,
          actual_cost: '1000.50'
        },
        {
          client_id: client[0].id,
          title: 'Job 2',
          job_type: 'maintenance',
          stage: 'completed',
          completed_date: thisMonth,
          actual_cost: '750.25'
        },
        {
          client_id: client[0].id,
          title: 'Job 3 - No Cost',
          job_type: 'inspection',
          stage: 'completed',
          completed_date: thisMonth
          // actual_cost is null
        }
      ])
      .execute();

    const stats = await getDashboardStats();

    expect(stats.completedJobsThisMonth).toEqual(3);
    expect(stats.revenueThisMonth).toEqual(1750.75); // Only jobs with actual_cost
  });

  it('should exclude inactive technicians from utilization', async () => {
    // Create active and inactive technicians
    await db.insert(techniciansTable)
      .values([
        {
          name: 'Active Tech',
          email: 'active@tech.com',
          skills: ['hvac_installation'],
          is_active: true
        },
        {
          name: 'Inactive Tech',
          email: 'inactive@tech.com',
          skills: ['electrical'],
          is_active: false
        }
      ])
      .execute();

    const stats = await getDashboardStats();

    expect(stats.technicianUtilization).toHaveLength(1);
    expect(stats.technicianUtilization[0].name).toEqual('Active Tech');
  });
});