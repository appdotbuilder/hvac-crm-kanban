import { db } from '../db';
import { jobsTable, clientsTable, techniciansTable, jobAssignmentsTable } from '../db/schema';
import { type Job, type Client, type Technician, technicianSkillSchema } from '../schema';
import { eq } from 'drizzle-orm';

export interface KanbanData {
  stages: {
    [key: string]: {
      id: string;
      name: string;
      jobs: Array<Job & { 
        client: Client;
        assignedTechnicians: Technician[];
      }>;
    };
  };
}

export const getKanbanData = async (): Promise<KanbanData> => {
  try {
    // Fetch all jobs with their clients
    const jobsWithClients = await db.select()
      .from(jobsTable)
      .innerJoin(clientsTable, eq(jobsTable.client_id, clientsTable.id))
      .execute();

    // Fetch all job assignments with technicians
    const jobAssignmentsWithTechnicians = await db.select()
      .from(jobAssignmentsTable)
      .innerJoin(techniciansTable, eq(jobAssignmentsTable.technician_id, techniciansTable.id))
      .execute();

    // Create a map of job ID to assigned technicians
    const jobTechniciansMap = new Map<number, Technician[]>();
    
    jobAssignmentsWithTechnicians.forEach(result => {
      const jobId = result.job_assignments.job_id;
      const technician: Technician = {
        ...result.technicians,
        hourly_rate: result.technicians.hourly_rate ? parseFloat(result.technicians.hourly_rate) : null,
        skills: result.technicians.skills as Technician['skills']
      };

      if (!jobTechniciansMap.has(jobId)) {
        jobTechniciansMap.set(jobId, []);
      }
      jobTechniciansMap.get(jobId)!.push(technician);
    });

    // Initialize stages structure
    const stages: KanbanData['stages'] = {
      'new_inquiry': { id: 'new_inquiry', name: 'New Inquiry', jobs: [] },
      'offer_sent': { id: 'offer_sent', name: 'Offer Sent', jobs: [] },
      'scheduled': { id: 'scheduled', name: 'Scheduled', jobs: [] },
      'in_progress': { id: 'in_progress', name: 'In Progress', jobs: [] },
      'completed': { id: 'completed', name: 'Completed', jobs: [] },
      'paid': { id: 'paid', name: 'Paid', jobs: [] }
    };

    // Process jobs and group by stage
    jobsWithClients.forEach(result => {
      const job = {
        ...result.jobs,
        estimated_cost: result.jobs.estimated_cost ? parseFloat(result.jobs.estimated_cost) : null,
        actual_cost: result.jobs.actual_cost ? parseFloat(result.jobs.actual_cost) : null
      };

      const client = result.clients;
      const assignedTechnicians = jobTechniciansMap.get(job.id) || [];

      const jobWithDetails = {
        ...job,
        client,
        assignedTechnicians
      };

      // Add job to appropriate stage
      if (stages[job.stage]) {
        (stages[job.stage].jobs as any[]).push(jobWithDetails);
      }
    });

    return { stages };
  } catch (error) {
    console.error('Failed to fetch kanban data:', error);
    throw error;
  }
};