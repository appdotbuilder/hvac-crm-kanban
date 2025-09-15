import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { serviceReportsTable, clientsTable, jobsTable, techniciansTable, equipmentTable } from '../db/schema';
import { type CreateServiceReportInput } from '../schema';
import { createServiceReport } from '../handlers/create_service_report';
import { eq } from 'drizzle-orm';

describe('createServiceReport', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  let clientId: number;
  let jobId: number;
  let technicianId: number;
  let equipmentId: number;

  beforeEach(async () => {
    // Create prerequisite data for all tests
    
    // Create a client
    const clientResult = await db.insert(clientsTable)
      .values({
        name: 'Test Client',
        email: 'client@test.com',
        phone: '555-0123',
        address: '123 Test St',
        city: 'Test City',
        state: 'TS',
        zip_code: '12345'
      })
      .returning()
      .execute();
    clientId = clientResult[0].id;

    // Create a job
    const jobResult = await db.insert(jobsTable)
      .values({
        client_id: clientId,
        title: 'Test Job',
        description: 'A test job for service report',
        job_type: 'maintenance',
        stage: 'in_progress',
        priority: 3
      })
      .returning()
      .execute();
    jobId = jobResult[0].id;

    // Create a technician
    const technicianResult = await db.insert(techniciansTable)
      .values({
        name: 'Test Technician',
        email: 'tech@test.com',
        phone: '555-0124',
        skills: ['hvac_installation', 'electrical'],
        hourly_rate: '75.00',
        is_active: true
      })
      .returning()
      .execute();
    technicianId = technicianResult[0].id;

    // Create equipment
    const equipmentResult = await db.insert(equipmentTable)
      .values({
        client_id: clientId,
        job_id: jobId,
        name: 'Test AC Unit',
        type: 'air_conditioner',
        brand: 'TestBrand',
        model: 'Model123',
        serial_number: 'SN123456789',
        status: 'active',
        location: 'Main Floor'
      })
      .returning()
      .execute();
    equipmentId = equipmentResult[0].id;
  });

  it('should create a service report with all required fields', async () => {
    const testInput: CreateServiceReportInput = {
      job_id: jobId,
      technician_id: technicianId,
      equipment_id: equipmentId,
      work_performed: 'Performed routine maintenance on AC unit',
      parts_used: 'Replaced air filter, cleaned coils',
      recommendations: 'Schedule next maintenance in 6 months',
      customer_signature: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==',
      photos: ['photo1.jpg', 'photo2.jpg']
    };

    const result = await createServiceReport(testInput);

    // Verify all fields are set correctly
    expect(result.id).toBeDefined();
    expect(result.job_id).toEqual(jobId);
    expect(result.technician_id).toEqual(technicianId);
    expect(result.equipment_id).toEqual(equipmentId);
    expect(result.checklist_completed).toEqual(false);
    expect(result.work_performed).toEqual('Performed routine maintenance on AC unit');
    expect(result.parts_used).toEqual('Replaced air filter, cleaned coils');
    expect(result.recommendations).toEqual('Schedule next maintenance in 6 months');
    expect(result.customer_signature).toEqual(testInput.customer_signature);
    expect(result.photos).toEqual(['photo1.jpg', 'photo2.jpg']);
    expect(result.created_at).toBeInstanceOf(Date);
  });

  it('should create a service report without optional fields', async () => {
    const testInput: CreateServiceReportInput = {
      job_id: jobId,
      technician_id: technicianId,
      equipment_id: null,
      work_performed: 'Basic inspection completed',
      parts_used: null,
      recommendations: null,
      customer_signature: null,
      photos: []
    };

    const result = await createServiceReport(testInput);

    expect(result.id).toBeDefined();
    expect(result.job_id).toEqual(jobId);
    expect(result.technician_id).toEqual(technicianId);
    expect(result.equipment_id).toBeNull();
    expect(result.work_performed).toEqual('Basic inspection completed');
    expect(result.parts_used).toBeNull();
    expect(result.recommendations).toBeNull();
    expect(result.customer_signature).toBeNull();
    expect(result.photos).toEqual([]);
    expect(result.checklist_completed).toEqual(false);
    expect(result.created_at).toBeInstanceOf(Date);
  });

  it('should save service report to database', async () => {
    const testInput: CreateServiceReportInput = {
      job_id: jobId,
      technician_id: technicianId,
      equipment_id: equipmentId,
      work_performed: 'Completed system diagnostics',
      parts_used: 'No parts needed',
      recommendations: 'System operating normally',
      customer_signature: null,
      photos: ['diagnostic_photo.jpg']
    };

    const result = await createServiceReport(testInput);

    // Verify it was saved to the database
    const savedReports = await db.select()
      .from(serviceReportsTable)
      .where(eq(serviceReportsTable.id, result.id))
      .execute();

    expect(savedReports).toHaveLength(1);
    const savedReport = savedReports[0];
    expect(savedReport.job_id).toEqual(jobId);
    expect(savedReport.technician_id).toEqual(technicianId);
    expect(savedReport.equipment_id).toEqual(equipmentId);
    expect(savedReport.work_performed).toEqual('Completed system diagnostics');
    expect(savedReport.parts_used).toEqual('No parts needed');
    expect(savedReport.recommendations).toEqual('System operating normally');
    expect(savedReport.photos).toEqual(['diagnostic_photo.jpg']);
    expect(savedReport.created_at).toBeInstanceOf(Date);
  });

  it('should handle photos array correctly', async () => {
    const testInput: CreateServiceReportInput = {
      job_id: jobId,
      technician_id: technicianId,
      equipment_id: equipmentId,
      work_performed: 'Repair completed with documentation',
      parts_used: null,
      recommendations: null,
      customer_signature: null,
      photos: ['before.jpg', 'during_repair.jpg', 'after.jpg', 'parts_replaced.jpg']
    };

    const result = await createServiceReport(testInput);

    expect(result.photos).toEqual(['before.jpg', 'during_repair.jpg', 'after.jpg', 'parts_replaced.jpg']);

    // Verify photos are stored correctly in database
    const savedReports = await db.select()
      .from(serviceReportsTable)
      .where(eq(serviceReportsTable.id, result.id))
      .execute();

    expect(savedReports[0].photos).toEqual(['before.jpg', 'during_repair.jpg', 'after.jpg', 'parts_replaced.jpg']);
  });

  it('should handle customer signature correctly', async () => {
    const signatureData = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAUAAAAFCAYAAACNbyblAAAAHElEQVQI12P4//8/w38GIAXDIBKE0DHxgljNBAAO9TXL0Y4OHwAAAABJRU5ErkJggg==';
    
    const testInput: CreateServiceReportInput = {
      job_id: jobId,
      technician_id: technicianId,
      equipment_id: null,
      work_performed: 'Service completed and signed off',
      parts_used: null,
      recommendations: null,
      customer_signature: signatureData,
      photos: []
    };

    const result = await createServiceReport(testInput);

    expect(result.customer_signature).toEqual(signatureData);

    // Verify signature is stored correctly in database
    const savedReports = await db.select()
      .from(serviceReportsTable)
      .where(eq(serviceReportsTable.id, result.id))
      .execute();

    expect(savedReports[0].customer_signature).toEqual(signatureData);
  });

  it('should throw error when job does not exist', async () => {
    const testInput: CreateServiceReportInput = {
      job_id: 99999, // Non-existent job ID
      technician_id: technicianId,
      equipment_id: null,
      work_performed: 'Test work',
      parts_used: null,
      recommendations: null,
      customer_signature: null,
      photos: []
    };

    await expect(createServiceReport(testInput)).rejects.toThrow(/job with id 99999 not found/i);
  });

  it('should throw error when technician does not exist', async () => {
    const testInput: CreateServiceReportInput = {
      job_id: jobId,
      technician_id: 99999, // Non-existent technician ID
      equipment_id: null,
      work_performed: 'Test work',
      parts_used: null,
      recommendations: null,
      customer_signature: null,
      photos: []
    };

    await expect(createServiceReport(testInput)).rejects.toThrow(/technician with id 99999 not found/i);
  });

  it('should throw error when equipment does not exist', async () => {
    const testInput: CreateServiceReportInput = {
      job_id: jobId,
      technician_id: technicianId,
      equipment_id: 99999, // Non-existent equipment ID
      work_performed: 'Test work',
      parts_used: null,
      recommendations: null,
      customer_signature: null,
      photos: []
    };

    await expect(createServiceReport(testInput)).rejects.toThrow(/equipment with id 99999 not found/i);
  });

  it('should create multiple service reports for the same job', async () => {
    const testInput1: CreateServiceReportInput = {
      job_id: jobId,
      technician_id: technicianId,
      equipment_id: equipmentId,
      work_performed: 'Initial assessment completed',
      parts_used: null,
      recommendations: 'Needs parts replacement',
      customer_signature: null,
      photos: ['assessment.jpg']
    };

    const testInput2: CreateServiceReportInput = {
      job_id: jobId,
      technician_id: technicianId,
      equipment_id: equipmentId,
      work_performed: 'Parts replaced and system tested',
      parts_used: 'Compressor, refrigerant',
      recommendations: 'System operational',
      customer_signature: 'data:image/png;base64,test_signature',
      photos: ['final_test.jpg']
    };

    const result1 = await createServiceReport(testInput1);
    const result2 = await createServiceReport(testInput2);

    expect(result1.id).toBeDefined();
    expect(result2.id).toBeDefined();
    expect(result1.id).not.toEqual(result2.id);

    // Verify both reports exist in database
    const allReports = await db.select()
      .from(serviceReportsTable)
      .where(eq(serviceReportsTable.job_id, jobId))
      .execute();

    expect(allReports).toHaveLength(2);
  });
});