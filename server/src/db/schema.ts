import { 
  serial, 
  text, 
  pgTable, 
  timestamp, 
  numeric, 
  integer, 
  boolean, 
  pgEnum,
  jsonb,
  varchar
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

// Enums
export const jobStageEnum = pgEnum('job_stage', [
  'new_inquiry',
  'offer_sent',
  'scheduled',
  'in_progress',
  'completed',
  'paid'
]);

export const jobTypeEnum = pgEnum('job_type', [
  'installation',
  'maintenance',
  'repair',
  'inspection',
  'consultation'
]);

export const communicationTypeEnum = pgEnum('communication_type', [
  'email',
  'phone',
  'meeting',
  'note'
]);

export const documentTypeEnum = pgEnum('document_type', [
  'invoice',
  'report',
  'contract',
  'photo',
  'certificate',
  'other'
]);

export const technicianSkillEnum = pgEnum('technician_skill', [
  'hvac_installation',
  'electrical',
  'plumbing',
  'refrigeration',
  'heating',
  'ventilation'
]);

export const equipmentTypeEnum = pgEnum('equipment_type', [
  'air_conditioner',
  'furnace',
  'heat_pump',
  'ductwork',
  'thermostat',
  'air_handler',
  'boiler',
  'other'
]);

export const equipmentStatusEnum = pgEnum('equipment_status', [
  'active',
  'maintenance_due',
  'needs_repair',
  'retired'
]);

export const offerStatusEnum = pgEnum('offer_status', [
  'draft',
  'sent',
  'accepted',
  'rejected',
  'expired'
]);

// Tables
export const clientsTable = pgTable('clients', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email'),
  phone: text('phone'),
  address: text('address'),
  city: text('city'),
  state: text('state'),
  zip_code: text('zip_code'),
  notes: text('notes'),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull(),
});

export const jobsTable = pgTable('jobs', {
  id: serial('id').primaryKey(),
  client_id: integer('client_id').notNull().references(() => clientsTable.id),
  title: text('title').notNull(),
  description: text('description'),
  job_type: jobTypeEnum('job_type').notNull(),
  stage: jobStageEnum('stage').notNull().default('new_inquiry'),
  estimated_cost: numeric('estimated_cost', { precision: 10, scale: 2 }),
  actual_cost: numeric('actual_cost', { precision: 10, scale: 2 }),
  scheduled_date: timestamp('scheduled_date'),
  completed_date: timestamp('completed_date'),
  outlook_event_id: text('outlook_event_id'), // For Outlook Calendar integration
  priority: integer('priority').notNull().default(3),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull(),
});

export const techniciansTable = pgTable('technicians', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull(),
  phone: text('phone'),
  skills: jsonb('skills').$type<string[]>().notNull(), // Array of skills
  hourly_rate: numeric('hourly_rate', { precision: 8, scale: 2 }),
  is_active: boolean('is_active').notNull().default(true),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull(),
});

export const jobAssignmentsTable = pgTable('job_assignments', {
  id: serial('id').primaryKey(),
  job_id: integer('job_id').notNull().references(() => jobsTable.id),
  technician_id: integer('technician_id').notNull().references(() => techniciansTable.id),
  assigned_date: timestamp('assigned_date').defaultNow().notNull(),
  notes: text('notes'),
});

export const communicationsTable = pgTable('communications', {
  id: serial('id').primaryKey(),
  client_id: integer('client_id').notNull().references(() => clientsTable.id),
  job_id: integer('job_id').references(() => jobsTable.id),
  type: communicationTypeEnum('type').notNull(),
  subject: text('subject'),
  content: text('content').notNull(),
  contact_person: text('contact_person'),
  created_at: timestamp('created_at').defaultNow().notNull(),
});

export const documentsTable = pgTable('documents', {
  id: serial('id').primaryKey(),
  client_id: integer('client_id').notNull().references(() => clientsTable.id),
  job_id: integer('job_id').references(() => jobsTable.id),
  name: text('name').notNull(),
  type: documentTypeEnum('type').notNull(),
  file_path: text('file_path').notNull(),
  file_size: integer('file_size').notNull(),
  mime_type: text('mime_type').notNull(),
  created_at: timestamp('created_at').defaultNow().notNull(),
});

export const equipmentTable = pgTable('equipment', {
  id: serial('id').primaryKey(),
  client_id: integer('client_id').notNull().references(() => clientsTable.id),
  job_id: integer('job_id').references(() => jobsTable.id), // Job where equipment was installed
  name: text('name').notNull(),
  type: equipmentTypeEnum('type').notNull(),
  brand: text('brand'),
  model: text('model'),
  serial_number: text('serial_number'),
  installation_date: timestamp('installation_date'),
  warranty_expiry: timestamp('warranty_expiry'),
  status: equipmentStatusEnum('status').notNull().default('active'),
  location: text('location'), // Location within client's property
  notes: text('notes'),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull(),
});

export const serviceReportsTable = pgTable('service_reports', {
  id: serial('id').primaryKey(),
  job_id: integer('job_id').notNull().references(() => jobsTable.id),
  technician_id: integer('technician_id').notNull().references(() => techniciansTable.id),
  equipment_id: integer('equipment_id').references(() => equipmentTable.id),
  checklist_completed: boolean('checklist_completed').notNull().default(false),
  work_performed: text('work_performed').notNull(),
  parts_used: text('parts_used'),
  recommendations: text('recommendations'),
  customer_signature: text('customer_signature'), // Base64 encoded signature
  photos: jsonb('photos').$type<string[]>().notNull().default([]), // Array of file paths
  created_at: timestamp('created_at').defaultNow().notNull(),
});

export const offersTable = pgTable('offers', {
  id: serial('id').primaryKey(),
  job_id: integer('job_id').notNull().references(() => jobsTable.id),
  offer_number: varchar('offer_number', { length: 50 }).notNull(),
  title: text('title').notNull(),
  description: text('description').notNull(),
  line_items: jsonb('line_items').$type<Array<{
    description: string;
    quantity: number;
    unit_price: number;
    total: number;
  }>>().notNull(),
  subtotal: numeric('subtotal', { precision: 10, scale: 2 }).notNull(),
  tax_rate: numeric('tax_rate', { precision: 5, scale: 4 }).notNull().default('0'),
  tax_amount: numeric('tax_amount', { precision: 10, scale: 2 }).notNull(),
  total_amount: numeric('total_amount', { precision: 10, scale: 2 }).notNull(),
  valid_until: timestamp('valid_until').notNull(),
  status: offerStatusEnum('status').notNull().default('draft'),
  sent_date: timestamp('sent_date'),
  accepted_date: timestamp('accepted_date'),
  notes: text('notes'),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull(),
});

// Relations
export const clientsRelations = relations(clientsTable, ({ many }) => ({
  jobs: many(jobsTable),
  communications: many(communicationsTable),
  documents: many(documentsTable),
  equipment: many(equipmentTable),
}));

export const jobsRelations = relations(jobsTable, ({ one, many }) => ({
  client: one(clientsTable, {
    fields: [jobsTable.client_id],
    references: [clientsTable.id],
  }),
  assignments: many(jobAssignmentsTable),
  communications: many(communicationsTable),
  documents: many(documentsTable),
  equipment: many(equipmentTable),
  serviceReports: many(serviceReportsTable),
  offers: many(offersTable),
}));

export const techniciansRelations = relations(techniciansTable, ({ many }) => ({
  assignments: many(jobAssignmentsTable),
  serviceReports: many(serviceReportsTable),
}));

export const jobAssignmentsRelations = relations(jobAssignmentsTable, ({ one }) => ({
  job: one(jobsTable, {
    fields: [jobAssignmentsTable.job_id],
    references: [jobsTable.id],
  }),
  technician: one(techniciansTable, {
    fields: [jobAssignmentsTable.technician_id],
    references: [techniciansTable.id],
  }),
}));

export const communicationsRelations = relations(communicationsTable, ({ one }) => ({
  client: one(clientsTable, {
    fields: [communicationsTable.client_id],
    references: [clientsTable.id],
  }),
  job: one(jobsTable, {
    fields: [communicationsTable.job_id],
    references: [jobsTable.id],
  }),
}));

export const documentsRelations = relations(documentsTable, ({ one }) => ({
  client: one(clientsTable, {
    fields: [documentsTable.client_id],
    references: [clientsTable.id],
  }),
  job: one(jobsTable, {
    fields: [documentsTable.job_id],
    references: [jobsTable.id],
  }),
}));

export const equipmentRelations = relations(equipmentTable, ({ one, many }) => ({
  client: one(clientsTable, {
    fields: [equipmentTable.client_id],
    references: [clientsTable.id],
  }),
  job: one(jobsTable, {
    fields: [equipmentTable.job_id],
    references: [jobsTable.id],
  }),
  serviceReports: many(serviceReportsTable),
}));

export const serviceReportsRelations = relations(serviceReportsTable, ({ one }) => ({
  job: one(jobsTable, {
    fields: [serviceReportsTable.job_id],
    references: [jobsTable.id],
  }),
  technician: one(techniciansTable, {
    fields: [serviceReportsTable.technician_id],
    references: [techniciansTable.id],
  }),
  equipment: one(equipmentTable, {
    fields: [serviceReportsTable.equipment_id],
    references: [equipmentTable.id],
  }),
}));

export const offersRelations = relations(offersTable, ({ one }) => ({
  job: one(jobsTable, {
    fields: [offersTable.job_id],
    references: [jobsTable.id],
  }),
}));

// Export all tables for relation queries
export const tables = {
  clients: clientsTable,
  jobs: jobsTable,
  technicians: techniciansTable,
  jobAssignments: jobAssignmentsTable,
  communications: communicationsTable,
  documents: documentsTable,
  equipment: equipmentTable,
  serviceReports: serviceReportsTable,
  offers: offersTable,
};