import { initTRPC } from '@trpc/server';
import { createHTTPServer } from '@trpc/server/adapters/standalone';
import 'dotenv/config';
import cors from 'cors';
import superjson from 'superjson';
import { z } from 'zod';

// Import schemas
import {
  createClientInputSchema,
  updateClientInputSchema,
  createJobInputSchema,
  updateJobInputSchema,
  updateJobStageInputSchema,
  createTechnicianInputSchema,
  createJobAssignmentInputSchema,
  createCommunicationInputSchema,
  createEquipmentInputSchema,
  createServiceReportInputSchema,
  createOfferInputSchema,
  jobStageSchema
} from './schema';

// Import handlers
import { createClient } from './handlers/create_client';
import { getClients } from './handlers/get_clients';
import { getClientById } from './handlers/get_client_by_id';
import { updateClient } from './handlers/update_client';
import { createJob } from './handlers/create_job';
import { getJobs } from './handlers/get_jobs';
import { getJobsByStage } from './handlers/get_jobs_by_stage';
import { updateJobStage } from './handlers/update_job_stage';
import { updateJob } from './handlers/update_job';
import { createTechnician } from './handlers/create_technician';
import { getTechnicians } from './handlers/get_technicians';
import { assignTechnicianToJob } from './handlers/assign_technician_to_job';
import { getJobAssignments } from './handlers/get_job_assignments';
import { createCommunication } from './handlers/create_communication';
import { getCommunications } from './handlers/get_communications';
import { createEquipment } from './handlers/create_equipment';
import { getEquipment } from './handlers/get_equipment';
import { createServiceReport } from './handlers/create_service_report';
import { getServiceReports } from './handlers/get_service_reports';
import { createOffer } from './handlers/create_offer';
import { getOffers } from './handlers/get_offers';
import { updateOfferStatus } from './handlers/update_offer_status';
import { getKanbanData } from './handlers/get_kanban_data';
import { scheduleOutlookEvent, updateOutlookEvent, deleteOutlookEvent } from './handlers/schedule_outlook_event';
import { getDashboardStats } from './handlers/get_dashboard_stats';

const t = initTRPC.create({
  transformer: superjson,
});

const publicProcedure = t.procedure;
const router = t.router;

const appRouter = router({
  // Health check
  healthcheck: publicProcedure.query(() => {
    return { status: 'ok', timestamp: new Date().toISOString() };
  }),

  // Dashboard
  getDashboardStats: publicProcedure
    .query(() => getDashboardStats()),

  // Client management
  createClient: publicProcedure
    .input(createClientInputSchema)
    .mutation(({ input }) => createClient(input)),

  getClients: publicProcedure
    .query(() => getClients()),

  getClientById: publicProcedure
    .input(z.object({ id: z.number() }))
    .query(({ input }) => getClientById(input.id)),

  updateClient: publicProcedure
    .input(updateClientInputSchema)
    .mutation(({ input }) => updateClient(input)),

  // Job management
  createJob: publicProcedure
    .input(createJobInputSchema)
    .mutation(({ input }) => createJob(input)),

  getJobs: publicProcedure
    .query(() => getJobs()),

  getJobsByStage: publicProcedure
    .input(z.object({ stage: z.string() }))
    .query(({ input }) => getJobsByStage(input.stage)),

  updateJobStage: publicProcedure
    .input(updateJobStageInputSchema)
    .mutation(({ input }) => updateJobStage(input)),

  updateJob: publicProcedure
    .input(updateJobInputSchema)
    .mutation(({ input }) => updateJob(input)),

  // Kanban board
  getKanbanData: publicProcedure
    .query(() => getKanbanData()),

  // Technician management
  createTechnician: publicProcedure
    .input(createTechnicianInputSchema)
    .mutation(({ input }) => createTechnician(input)),

  getTechnicians: publicProcedure
    .query(() => getTechnicians()),

  assignTechnicianToJob: publicProcedure
    .input(createJobAssignmentInputSchema)
    .mutation(({ input }) => assignTechnicianToJob(input)),

  getJobAssignments: publicProcedure
    .input(z.object({ jobId: z.number().optional() }))
    .query(({ input }) => getJobAssignments(input.jobId)),

  // Communication history
  createCommunication: publicProcedure
    .input(createCommunicationInputSchema)
    .mutation(({ input }) => createCommunication(input)),

  getCommunications: publicProcedure
    .input(z.object({ 
      clientId: z.number().optional(),
      jobId: z.number().optional()
    }))
    .query(({ input }) => getCommunications(input.clientId, input.jobId)),

  // Equipment management
  createEquipment: publicProcedure
    .input(createEquipmentInputSchema)
    .mutation(({ input }) => createEquipment(input)),

  getEquipment: publicProcedure
    .input(z.object({ clientId: z.number().optional() }))
    .query(({ input }) => getEquipment(input.clientId)),

  // Service reports
  createServiceReport: publicProcedure
    .input(createServiceReportInputSchema)
    .mutation(({ input }) => createServiceReport(input)),

  getServiceReports: publicProcedure
    .input(z.object({ jobId: z.number().optional() }))
    .query(({ input }) => getServiceReports(input.jobId)),

  // Offers/Quotes
  createOffer: publicProcedure
    .input(createOfferInputSchema)
    .mutation(({ input }) => createOffer(input)),

  getOffers: publicProcedure
    .input(z.object({ jobId: z.number().optional() }))
    .query(({ input }) => getOffers(input.jobId)),

  updateOfferStatus: publicProcedure
    .input(z.object({
      id: z.number(),
      status: z.enum(['draft', 'sent', 'accepted', 'rejected', 'expired'])
    }))
    .mutation(({ input }) => updateOfferStatus(input.id, input.status)),

  // Outlook Calendar integration
  scheduleOutlookEvent: publicProcedure
    .input(z.object({
      jobId: z.number(),
      subject: z.string(),
      start: z.coerce.date(),
      end: z.coerce.date(),
      location: z.string().optional(),
      attendees: z.array(z.string()).optional(),
      description: z.string().optional()
    }))
    .mutation(({ input }) => scheduleOutlookEvent(input)),

  updateOutlookEvent: publicProcedure
    .input(z.object({
      eventId: z.string(),
      subject: z.string().optional(),
      start: z.coerce.date().optional(),
      end: z.coerce.date().optional(),
      location: z.string().optional(),
      attendees: z.array(z.string()).optional(),
      description: z.string().optional()
    }))
    .mutation(({ input }) => {
      const { eventId, ...updateData } = input;
      return updateOutlookEvent(eventId, updateData);
    }),

  deleteOutlookEvent: publicProcedure
    .input(z.object({ eventId: z.string() }))
    .mutation(({ input }) => deleteOutlookEvent(input.eventId)),
});

export type AppRouter = typeof appRouter;

async function start() {
  const port = process.env['SERVER_PORT'] || 2022;
  const server = createHTTPServer({
    middleware: (req, res, next) => {
      cors()(req, res, next);
    },
    router: appRouter,
    createContext() {
      return {};
    },
  });
  server.listen(port);
  console.log(`HVAC CRM TRPC server listening at port: ${port}`);
}

start();