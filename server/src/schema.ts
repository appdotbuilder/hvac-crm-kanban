import { z } from 'zod';

// Enums for various status and types
export const jobStageSchema = z.enum([
  'new_inquiry',
  'offer_sent',
  'scheduled',
  'in_progress',
  'completed',
  'paid'
]);

export const jobTypeSchema = z.enum([
  'installation',
  'maintenance',
  'repair',
  'inspection',
  'consultation'
]);

export const communicationTypeSchema = z.enum([
  'email',
  'phone',
  'meeting',
  'note'
]);

export const documentTypeSchema = z.enum([
  'invoice',
  'report',
  'contract',
  'photo',
  'certificate',
  'other'
]);

export const technicianSkillSchema = z.enum([
  'hvac_installation',
  'electrical',
  'plumbing',
  'refrigeration',
  'heating',
  'ventilation'
]);

export const equipmentTypeSchema = z.enum([
  'air_conditioner',
  'furnace',
  'heat_pump',
  'ductwork',
  'thermostat',
  'air_handler',
  'boiler',
  'other'
]);

export const equipmentStatusSchema = z.enum([
  'active',
  'maintenance_due',
  'needs_repair',
  'retired'
]);

// Client schema
export const clientSchema = z.object({
  id: z.number(),
  name: z.string(),
  email: z.string().email().nullable(),
  phone: z.string().nullable(),
  address: z.string().nullable(),
  city: z.string().nullable(),
  state: z.string().nullable(),
  zip_code: z.string().nullable(),
  notes: z.string().nullable(),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date()
});

export type Client = z.infer<typeof clientSchema>;

// Job schema
export const jobSchema = z.object({
  id: z.number(),
  client_id: z.number(),
  title: z.string(),
  description: z.string().nullable(),
  job_type: jobTypeSchema,
  stage: jobStageSchema,
  estimated_cost: z.number().nullable(),
  actual_cost: z.number().nullable(),
  scheduled_date: z.coerce.date().nullable(),
  completed_date: z.coerce.date().nullable(),
  outlook_event_id: z.string().nullable(), // For Outlook Calendar integration
  priority: z.number().int().min(1).max(5).default(3),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date()
});

export type Job = z.infer<typeof jobSchema>;

// Technician schema
export const technicianSchema = z.object({
  id: z.number(),
  name: z.string(),
  email: z.string().email(),
  phone: z.string().nullable(),
  skills: z.array(technicianSkillSchema),
  hourly_rate: z.number().nullable(),
  is_active: z.boolean().default(true),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date()
});

export type Technician = z.infer<typeof technicianSchema>;

// Job assignment schema (many-to-many between jobs and technicians)
export const jobAssignmentSchema = z.object({
  id: z.number(),
  job_id: z.number(),
  technician_id: z.number(),
  assigned_date: z.coerce.date(),
  notes: z.string().nullable()
});

export type JobAssignment = z.infer<typeof jobAssignmentSchema>;

// Communication history schema
export const communicationSchema = z.object({
  id: z.number(),
  client_id: z.number(),
  job_id: z.number().nullable(),
  type: communicationTypeSchema,
  subject: z.string().nullable(),
  content: z.string(),
  contact_person: z.string().nullable(),
  created_at: z.coerce.date()
});

export type Communication = z.infer<typeof communicationSchema>;

// Document schema
export const documentSchema = z.object({
  id: z.number(),
  client_id: z.number(),
  job_id: z.number().nullable(),
  name: z.string(),
  type: documentTypeSchema,
  file_path: z.string(),
  file_size: z.number().int(),
  mime_type: z.string(),
  created_at: z.coerce.date()
});

export type Document = z.infer<typeof documentSchema>;

// Equipment schema
export const equipmentSchema = z.object({
  id: z.number(),
  client_id: z.number(),
  job_id: z.number().nullable(), // Job where equipment was installed
  name: z.string(),
  type: equipmentTypeSchema,
  brand: z.string().nullable(),
  model: z.string().nullable(),
  serial_number: z.string().nullable(),
  installation_date: z.coerce.date().nullable(),
  warranty_expiry: z.coerce.date().nullable(),
  status: equipmentStatusSchema.default('active'),
  location: z.string().nullable(), // Location within client's property
  notes: z.string().nullable(),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date()
});

export type Equipment = z.infer<typeof equipmentSchema>;

// Service report schema
export const serviceReportSchema = z.object({
  id: z.number(),
  job_id: z.number(),
  technician_id: z.number(),
  equipment_id: z.number().nullable(),
  checklist_completed: z.boolean().default(false),
  work_performed: z.string(),
  parts_used: z.string().nullable(),
  recommendations: z.string().nullable(),
  customer_signature: z.string().nullable(), // Base64 encoded signature
  photos: z.array(z.string()), // Array of file paths
  created_at: z.coerce.date()
});

export type ServiceReport = z.infer<typeof serviceReportSchema>;

// Offer/Quote schema
export const offerSchema = z.object({
  id: z.number(),
  job_id: z.number(),
  offer_number: z.string(), // Auto-generated unique offer number
  title: z.string(),
  description: z.string(),
  line_items: z.array(z.object({
    description: z.string(),
    quantity: z.number(),
    unit_price: z.number(),
    total: z.number()
  })),
  subtotal: z.number(),
  tax_rate: z.number().default(0),
  tax_amount: z.number(),
  total_amount: z.number(),
  valid_until: z.coerce.date(),
  status: z.enum(['draft', 'sent', 'accepted', 'rejected', 'expired']).default('draft'),
  sent_date: z.coerce.date().nullable(),
  accepted_date: z.coerce.date().nullable(),
  notes: z.string().nullable(),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date()
});

export type Offer = z.infer<typeof offerSchema>;

// Input schemas for creating records
export const createClientInputSchema = z.object({
  name: z.string().min(1),
  email: z.string().email().nullable(),
  phone: z.string().nullable(),
  address: z.string().nullable(),
  city: z.string().nullable(),
  state: z.string().nullable(),
  zip_code: z.string().nullable(),
  notes: z.string().nullable()
});

export type CreateClientInput = z.infer<typeof createClientInputSchema>;

export const createJobInputSchema = z.object({
  client_id: z.number(),
  title: z.string().min(1),
  description: z.string().nullable(),
  job_type: jobTypeSchema,
  stage: jobStageSchema.default('new_inquiry'),
  estimated_cost: z.number().positive().nullable(),
  scheduled_date: z.coerce.date().nullable(),
  priority: z.number().int().min(1).max(5).default(3)
});

export type CreateJobInput = z.infer<typeof createJobInputSchema>;

export const createTechnicianInputSchema = z.object({
  name: z.string().min(1),
  email: z.string().email(),
  phone: z.string().nullable(),
  skills: z.array(technicianSkillSchema),
  hourly_rate: z.number().positive().nullable(),
  is_active: z.boolean().default(true)
});

export type CreateTechnicianInput = z.infer<typeof createTechnicianInputSchema>;

export const createJobAssignmentInputSchema = z.object({
  job_id: z.number(),
  technician_id: z.number(),
  notes: z.string().nullable()
});

export type CreateJobAssignmentInput = z.infer<typeof createJobAssignmentInputSchema>;

export const createCommunicationInputSchema = z.object({
  client_id: z.number(),
  job_id: z.number().nullable(),
  type: communicationTypeSchema,
  subject: z.string().nullable(),
  content: z.string().min(1),
  contact_person: z.string().nullable()
});

export type CreateCommunicationInput = z.infer<typeof createCommunicationInputSchema>;

export const createEquipmentInputSchema = z.object({
  client_id: z.number(),
  job_id: z.number().nullable(),
  name: z.string().min(1),
  type: equipmentTypeSchema,
  brand: z.string().nullable(),
  model: z.string().nullable(),
  serial_number: z.string().nullable(),
  installation_date: z.coerce.date().nullable(),
  warranty_expiry: z.coerce.date().nullable(),
  location: z.string().nullable(),
  notes: z.string().nullable()
});

export type CreateEquipmentInput = z.infer<typeof createEquipmentInputSchema>;

export const createServiceReportInputSchema = z.object({
  job_id: z.number(),
  technician_id: z.number(),
  equipment_id: z.number().nullable(),
  work_performed: z.string().min(1),
  parts_used: z.string().nullable(),
  recommendations: z.string().nullable(),
  customer_signature: z.string().nullable(),
  photos: z.array(z.string()).default([])
});

export type CreateServiceReportInput = z.infer<typeof createServiceReportInputSchema>;

export const createOfferInputSchema = z.object({
  job_id: z.number(),
  title: z.string().min(1),
  description: z.string().min(1),
  line_items: z.array(z.object({
    description: z.string().min(1),
    quantity: z.number().positive(),
    unit_price: z.number().positive(),
    total: z.number().positive()
  })).min(1),
  subtotal: z.number().positive(),
  tax_rate: z.number().min(0).max(1).default(0),
  tax_amount: z.number().min(0),
  total_amount: z.number().positive(),
  valid_until: z.coerce.date(),
  notes: z.string().nullable()
});

export type CreateOfferInput = z.infer<typeof createOfferInputSchema>;

// Update schemas
export const updateJobStageInputSchema = z.object({
  id: z.number(),
  stage: jobStageSchema,
  completed_date: z.coerce.date().nullable().optional(),
  actual_cost: z.number().positive().nullable().optional()
});

export type UpdateJobStageInput = z.infer<typeof updateJobStageInputSchema>;

export const updateJobInputSchema = z.object({
  id: z.number(),
  title: z.string().min(1).optional(),
  description: z.string().nullable().optional(),
  job_type: jobTypeSchema.optional(),
  stage: jobStageSchema.optional(),
  estimated_cost: z.number().positive().nullable().optional(),
  actual_cost: z.number().positive().nullable().optional(),
  scheduled_date: z.coerce.date().nullable().optional(),
  completed_date: z.coerce.date().nullable().optional(),
  outlook_event_id: z.string().nullable().optional(),
  priority: z.number().int().min(1).max(5).optional()
});

export type UpdateJobInput = z.infer<typeof updateJobInputSchema>;

export const updateClientInputSchema = z.object({
  id: z.number(),
  name: z.string().min(1).optional(),
  email: z.string().email().nullable().optional(),
  phone: z.string().nullable().optional(),
  address: z.string().nullable().optional(),
  city: z.string().nullable().optional(),
  state: z.string().nullable().optional(),
  zip_code: z.string().nullable().optional(),
  notes: z.string().nullable().optional()
});

export type UpdateClientInput = z.infer<typeof updateClientInputSchema>;