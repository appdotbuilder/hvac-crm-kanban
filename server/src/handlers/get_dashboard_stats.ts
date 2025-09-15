import { db } from '../db';
import { 
  clientsTable, 
  jobsTable, 
  techniciansTable, 
  communicationsTable,
  jobAssignmentsTable 
} from '../db/schema';
import { count, eq, and, gte, lte, sql, isNull, isNotNull } from 'drizzle-orm';

export interface DashboardStats {
  totalClients: number;
  activeJobs: number;
  completedJobsThisMonth: number;
  revenueThisMonth: number;
  upcomingScheduledJobs: number;
  overdueJobs: number;
  technicianUtilization: Array<{
    technicianId: number;
    name: string;
    activeJobs: number;
    completedJobsThisMonth: number;
  }>;
  jobsByStage: Array<{
    stage: string;
    count: number;
  }>;
  recentCommunications: Array<{
    id: number;
    clientName: string;
    type: string;
    subject: string | null;
    createdAt: Date;
  }>;
}

export async function getDashboardStats(): Promise<DashboardStats> {
  try {
    // Calculate date ranges
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);

    // 1. Total clients
    const totalClientsResult = await db.select({ count: count() })
      .from(clientsTable)
      .execute();
    const totalClients = totalClientsResult[0].count;

    // 2. Active jobs (not completed or paid)
    const activeJobsResult = await db.select({ count: count() })
      .from(jobsTable)
      .where(sql`${jobsTable.stage} NOT IN ('completed', 'paid')`)
      .execute();
    const activeJobs = activeJobsResult[0].count;

    // 3. Completed jobs this month
    const completedJobsResult = await db.select({ count: count() })
      .from(jobsTable)
      .where(
        and(
          eq(jobsTable.stage, 'completed'),
          isNotNull(jobsTable.completed_date),
          gte(jobsTable.completed_date, startOfMonth),
          lte(jobsTable.completed_date, endOfMonth)
        )
      )
      .execute();
    const completedJobsThisMonth = completedJobsResult[0].count;

    // 4. Revenue this month (sum of actual_cost for completed jobs)
    const revenueResult = await db.select({
      revenue: sql<string>`COALESCE(SUM(${jobsTable.actual_cost}), 0)`
    })
      .from(jobsTable)
      .where(
        and(
          eq(jobsTable.stage, 'completed'),
          isNotNull(jobsTable.completed_date),
          isNotNull(jobsTable.actual_cost),
          gte(jobsTable.completed_date, startOfMonth),
          lte(jobsTable.completed_date, endOfMonth)
        )
      )
      .execute();
    const revenueThisMonth = parseFloat(revenueResult[0].revenue);

    // 5. Upcoming scheduled jobs (scheduled but not yet in progress)
    const upcomingJobsResult = await db.select({ count: count() })
      .from(jobsTable)
      .where(
        and(
          eq(jobsTable.stage, 'scheduled'),
          isNotNull(jobsTable.scheduled_date),
          gte(jobsTable.scheduled_date, now)
        )
      )
      .execute();
    const upcomingScheduledJobs = upcomingJobsResult[0].count;

    // 6. Overdue jobs (scheduled date passed but not completed)
    const overdueJobsResult = await db.select({ count: count() })
      .from(jobsTable)
      .where(
        and(
          sql`${jobsTable.stage} NOT IN ('completed', 'paid')`,
          isNotNull(jobsTable.scheduled_date),
          lte(jobsTable.scheduled_date, now)
        )
      )
      .execute();
    const overdueJobs = overdueJobsResult[0].count;

    // 7. Technician utilization
    const technicianUtilization = await db.select({
      technicianId: techniciansTable.id,
      name: techniciansTable.name,
      activeJobs: sql<number>`COUNT(CASE WHEN ${jobsTable.stage} NOT IN ('completed', 'paid') THEN 1 END)`,
      completedJobsThisMonth: sql<number>`COUNT(CASE WHEN ${jobsTable.stage} = 'completed' AND ${jobsTable.completed_date} >= ${startOfMonth} AND ${jobsTable.completed_date} <= ${endOfMonth} THEN 1 END)`
    })
      .from(techniciansTable)
      .leftJoin(jobAssignmentsTable, eq(techniciansTable.id, jobAssignmentsTable.technician_id))
      .leftJoin(jobsTable, eq(jobAssignmentsTable.job_id, jobsTable.id))
      .where(eq(techniciansTable.is_active, true))
      .groupBy(techniciansTable.id, techniciansTable.name)
      .execute();

    // 8. Jobs by stage
    const jobsByStage = await db.select({
      stage: jobsTable.stage,
      count: count()
    })
      .from(jobsTable)
      .groupBy(jobsTable.stage)
      .execute();

    // 9. Recent communications (last 10)
    const recentCommunicationsResult = await db.select({
      id: communicationsTable.id,
      clientName: clientsTable.name,
      type: communicationsTable.type,
      subject: communicationsTable.subject,
      createdAt: communicationsTable.created_at
    })
      .from(communicationsTable)
      .innerJoin(clientsTable, eq(communicationsTable.client_id, clientsTable.id))
      .orderBy(sql`${communicationsTable.created_at} DESC`)
      .limit(10)
      .execute();

    const recentCommunications = recentCommunicationsResult.map(comm => ({
      id: comm.id,
      clientName: comm.clientName,
      type: comm.type,
      subject: comm.subject,
      createdAt: comm.createdAt
    }));

    return {
      totalClients,
      activeJobs,
      completedJobsThisMonth,
      revenueThisMonth,
      upcomingScheduledJobs,
      overdueJobs,
      technicianUtilization: technicianUtilization.map(tech => ({
        technicianId: tech.technicianId,
        name: tech.name,
        activeJobs: Number(tech.activeJobs),
        completedJobsThisMonth: Number(tech.completedJobsThisMonth)
      })),
      jobsByStage: jobsByStage.map(stage => ({
        stage: stage.stage,
        count: stage.count
      })),
      recentCommunications
    };
  } catch (error) {
    console.error('Dashboard stats retrieval failed:', error);
    throw error;
  }
}