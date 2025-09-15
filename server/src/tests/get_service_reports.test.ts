import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { clientsTable, jobsTable, techniciansTable, equipmentTable, serviceReportsTable } from '../db/schema';
import { getServiceReports } from '../handlers/get_service_reports';
import { eq } from 'drizzle-orm';

describe('getServiceReports', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return empty array when no service reports exist', async () => {
    const result = await getServiceReports();
    expect(result).toEqual([]);
  });

  it('should return all service reports when no jobId filter is provided', async () => {
    // Create test data
    const [client] = await db.insert(clientsTable)
      .values({
        name: 'Test Client',
        email: 'client@test.com',
        phone: '555-0123'
      })
      .returning()
      .execute();

    const [job1] = await db.insert(jobsTable)
      .values({
        client_id: client.id,
        title: 'HVAC Installation',
        job_type: 'installation',
        stage: 'in_progress'
      })
      .returning()
      .execute();

    const [job2] = await db.insert(jobsTable)
      .values({
        client_id: client.id,
        title: 'Maintenance Check',
        job_type: 'maintenance',
        stage: 'completed'
      })
      .returning()
      .execute();

    const [technician] = await db.insert(techniciansTable)
      .values({
        name: 'John Smith',
        email: 'john@hvactech.com',
        phone: '555-0456',
        skills: ['hvac_installation', 'electrical'],
        hourly_rate: '75.00'
      })
      .returning()
      .execute();

    const [equipment] = await db.insert(equipmentTable)
      .values({
        client_id: client.id,
        job_id: job1.id,
        name: 'Central AC Unit',
        type: 'air_conditioner',
        brand: 'Carrier',
        model: 'XYZ-123'
      })
      .returning()
      .execute();

    // Create service reports
    await db.insert(serviceReportsTable)
      .values([
        {
          job_id: job1.id,
          technician_id: technician.id,
          equipment_id: equipment.id,
          work_performed: 'Installed new AC unit and tested system',
          parts_used: 'AC unit, copper tubing, electrical connections',
          recommendations: 'Schedule maintenance in 6 months',
          checklist_completed: true,
          photos: ['/uploads/photo1.jpg', '/uploads/photo2.jpg']
        },
        {
          job_id: job2.id,
          technician_id: technician.id,
          equipment_id: equipment.id,
          work_performed: 'Routine maintenance check',
          parts_used: 'Air filter',
          recommendations: 'Replace filter again in 3 months',
          checklist_completed: true,
          photos: ['/uploads/maintenance.jpg']
        }
      ])
      .execute();

    const results = await getServiceReports();

    expect(results).toHaveLength(2);
    expect(results[0].job_id).toEqual(job1.id);
    expect(results[0].technician_id).toEqual(technician.id);
    expect(results[0].equipment_id).toEqual(equipment.id);
    expect(results[0].work_performed).toEqual('Installed new AC unit and tested system');
    expect(results[0].parts_used).toEqual('AC unit, copper tubing, electrical connections');
    expect(results[0].recommendations).toEqual('Schedule maintenance in 6 months');
    expect(results[0].checklist_completed).toEqual(true);
    expect(results[0].photos).toEqual(['/uploads/photo1.jpg', '/uploads/photo2.jpg']);
    expect(results[0].created_at).toBeInstanceOf(Date);

    expect(results[1].job_id).toEqual(job2.id);
    expect(results[1].work_performed).toEqual('Routine maintenance check');
    expect(results[1].parts_used).toEqual('Air filter');
    expect(results[1].photos).toEqual(['/uploads/maintenance.jpg']);
  });

  it('should filter service reports by job_id when provided', async () => {
    // Create test data
    const [client] = await db.insert(clientsTable)
      .values({
        name: 'Test Client',
        email: 'client@test.com'
      })
      .returning()
      .execute();

    const [job1] = await db.insert(jobsTable)
      .values({
        client_id: client.id,
        title: 'Job 1',
        job_type: 'installation',
        stage: 'completed'
      })
      .returning()
      .execute();

    const [job2] = await db.insert(jobsTable)
      .values({
        client_id: client.id,
        title: 'Job 2',
        job_type: 'maintenance',
        stage: 'completed'
      })
      .returning()
      .execute();

    const [technician] = await db.insert(techniciansTable)
      .values({
        name: 'Jane Doe',
        email: 'jane@hvactech.com',
        skills: ['hvac_installation']
      })
      .returning()
      .execute();

    // Create service reports for both jobs
    await db.insert(serviceReportsTable)
      .values([
        {
          job_id: job1.id,
          technician_id: technician.id,
          work_performed: 'Work for job 1',
          checklist_completed: false,
          photos: []
        },
        {
          job_id: job2.id,
          technician_id: technician.id,
          work_performed: 'Work for job 2',
          checklist_completed: true,
          photos: []
        }
      ])
      .execute();

    // Test filtering by job1
    const job1Results = await getServiceReports(job1.id);
    expect(job1Results).toHaveLength(1);
    expect(job1Results[0].job_id).toEqual(job1.id);
    expect(job1Results[0].work_performed).toEqual('Work for job 1');
    expect(job1Results[0].checklist_completed).toEqual(false);

    // Test filtering by job2
    const job2Results = await getServiceReports(job2.id);
    expect(job2Results).toHaveLength(1);
    expect(job2Results[0].job_id).toEqual(job2.id);
    expect(job2Results[0].work_performed).toEqual('Work for job 2');
    expect(job2Results[0].checklist_completed).toEqual(true);
  });

  it('should return empty array when filtering by non-existent job_id', async () => {
    // Create some test data first
    const [client] = await db.insert(clientsTable)
      .values({
        name: 'Test Client',
        email: 'client@test.com'
      })
      .returning()
      .execute();

    const [job] = await db.insert(jobsTable)
      .values({
        client_id: client.id,
        title: 'Test Job',
        job_type: 'installation',
        stage: 'completed'
      })
      .returning()
      .execute();

    const [technician] = await db.insert(techniciansTable)
      .values({
        name: 'Test Tech',
        email: 'tech@test.com',
        skills: ['hvac_installation']
      })
      .returning()
      .execute();

    await db.insert(serviceReportsTable)
      .values({
        job_id: job.id,
        technician_id: technician.id,
        work_performed: 'Some work',
        checklist_completed: true,
        photos: []
      })
      .execute();

    // Query with non-existent job_id
    const results = await getServiceReports(99999);
    expect(results).toEqual([]);
  });

  it('should handle service reports without equipment (equipment_id is null)', async () => {
    // Create test data
    const [client] = await db.insert(clientsTable)
      .values({
        name: 'Test Client',
        email: 'client@test.com'
      })
      .returning()
      .execute();

    const [job] = await db.insert(jobsTable)
      .values({
        client_id: client.id,
        title: 'Consultation Job',
        job_type: 'consultation',
        stage: 'completed'
      })
      .returning()
      .execute();

    const [technician] = await db.insert(techniciansTable)
      .values({
        name: 'Consultant',
        email: 'consultant@hvac.com',
        skills: ['hvac_installation']
      })
      .returning()
      .execute();

    await db.insert(serviceReportsTable)
      .values({
        job_id: job.id,
        technician_id: technician.id,
        equipment_id: null, // No equipment associated
        work_performed: 'Provided consultation on system requirements',
        recommendations: 'Consider upgrading to more efficient system',
        checklist_completed: true,
        photos: []
      })
      .execute();

    const results = await getServiceReports();

    expect(results).toHaveLength(1);
    expect(results[0].equipment_id).toBeNull();
    expect(results[0].work_performed).toEqual('Provided consultation on system requirements');
    expect(results[0].recommendations).toEqual('Consider upgrading to more efficient system');
  });

  it('should save service reports to database correctly', async () => {
    // Create test data
    const [client] = await db.insert(clientsTable)
      .values({
        name: 'Database Test Client',
        email: 'db@test.com'
      })
      .returning()
      .execute();

    const [job] = await db.insert(jobsTable)
      .values({
        client_id: client.id,
        title: 'Database Test Job',
        job_type: 'repair',
        stage: 'completed'
      })
      .returning()
      .execute();

    const [technician] = await db.insert(techniciansTable)
      .values({
        name: 'DB Technician',
        email: 'dbtech@test.com',
        skills: ['electrical', 'heating']
      })
      .returning()
      .execute();

    const [serviceReport] = await db.insert(serviceReportsTable)
      .values({
        job_id: job.id,
        technician_id: technician.id,
        work_performed: 'Database test work',
        parts_used: 'Test parts',
        recommendations: 'Test recommendations',
        customer_signature: 'base64encodedstring',
        checklist_completed: true,
        photos: ['/test/photo1.jpg', '/test/photo2.jpg']
      })
      .returning()
      .execute();

    // Verify the service report was saved correctly
    const savedReports = await db.select()
      .from(serviceReportsTable)
      .where(eq(serviceReportsTable.id, serviceReport.id))
      .execute();

    expect(savedReports).toHaveLength(1);
    expect(savedReports[0].job_id).toEqual(job.id);
    expect(savedReports[0].technician_id).toEqual(technician.id);
    expect(savedReports[0].work_performed).toEqual('Database test work');
    expect(savedReports[0].parts_used).toEqual('Test parts');
    expect(savedReports[0].recommendations).toEqual('Test recommendations');
    expect(savedReports[0].customer_signature).toEqual('base64encodedstring');
    expect(savedReports[0].checklist_completed).toEqual(true);
    expect(savedReports[0].photos).toEqual(['/test/photo1.jpg', '/test/photo2.jpg']);
    expect(savedReports[0].created_at).toBeInstanceOf(Date);

    // Now test the handler returns the same data
    const handlerResults = await getServiceReports(job.id);
    expect(handlerResults).toHaveLength(1);
    expect(handlerResults[0].id).toEqual(serviceReport.id);
    expect(handlerResults[0].work_performed).toEqual('Database test work');
    expect(handlerResults[0].photos).toEqual(['/test/photo1.jpg', '/test/photo2.jpg']);
  });
});