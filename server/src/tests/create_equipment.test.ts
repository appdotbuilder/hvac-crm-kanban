import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { equipmentTable, clientsTable, jobsTable } from '../db/schema';
import { type CreateEquipmentInput, type CreateClientInput, type CreateJobInput } from '../schema';
import { createEquipment } from '../handlers/create_equipment';
import { eq } from 'drizzle-orm';

describe('createEquipment', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  let testClient: { id: number };
  let testJob: { id: number };

  beforeEach(async () => {
    // Create test client
    const clientResult = await db.insert(clientsTable)
      .values({
        name: 'Test HVAC Client',
        email: 'client@test.com',
        phone: '555-0123',
        address: '123 Main St',
        city: 'Test City',
        state: 'CA',
        zip_code: '90210'
      })
      .returning()
      .execute();
    
    testClient = clientResult[0];

    // Create test job
    const jobResult = await db.insert(jobsTable)
      .values({
        client_id: testClient.id,
        title: 'HVAC Installation',
        description: 'Install new air conditioning system',
        job_type: 'installation',
        stage: 'in_progress'
      })
      .returning()
      .execute();
    
    testJob = jobResult[0];
  });

  const testInput: CreateEquipmentInput = {
    client_id: 1, // Will be overridden in tests
    job_id: 1, // Will be overridden in tests
    name: 'Central Air Unit',
    type: 'air_conditioner',
    brand: 'Carrier',
    model: 'CA-2000X',
    serial_number: 'SN123456789',
    installation_date: new Date('2024-01-15'),
    warranty_expiry: new Date('2027-01-15'),
    location: 'Main Floor',
    notes: 'High-efficiency unit with smart thermostat'
  };

  it('should create equipment with all fields', async () => {
    const input = {
      ...testInput,
      client_id: testClient.id,
      job_id: testJob.id
    };

    const result = await createEquipment(input);

    // Verify all fields are correct
    expect(result.id).toBeDefined();
    expect(result.client_id).toEqual(testClient.id);
    expect(result.job_id).toEqual(testJob.id);
    expect(result.name).toEqual('Central Air Unit');
    expect(result.type).toEqual('air_conditioner');
    expect(result.brand).toEqual('Carrier');
    expect(result.model).toEqual('CA-2000X');
    expect(result.serial_number).toEqual('SN123456789');
    expect(result.installation_date).toEqual(new Date('2024-01-15'));
    expect(result.warranty_expiry).toEqual(new Date('2027-01-15'));
    expect(result.status).toEqual('active');
    expect(result.location).toEqual('Main Floor');
    expect(result.notes).toEqual('High-efficiency unit with smart thermostat');
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should create equipment without job_id', async () => {
    const input = {
      ...testInput,
      client_id: testClient.id,
      job_id: null,
      name: 'Existing Furnace',
      type: 'furnace' as const
    };

    const result = await createEquipment(input);

    expect(result.id).toBeDefined();
    expect(result.client_id).toEqual(testClient.id);
    expect(result.job_id).toBeNull();
    expect(result.name).toEqual('Existing Furnace');
    expect(result.type).toEqual('furnace');
    expect(result.status).toEqual('active');
  });

  it('should create equipment with minimal required fields', async () => {
    const minimalInput: CreateEquipmentInput = {
      client_id: testClient.id,
      job_id: null,
      name: 'Basic Thermostat',
      type: 'thermostat',
      brand: null,
      model: null,
      serial_number: null,
      installation_date: null,
      warranty_expiry: null,
      location: null,
      notes: null
    };

    const result = await createEquipment(minimalInput);

    expect(result.id).toBeDefined();
    expect(result.client_id).toEqual(testClient.id);
    expect(result.job_id).toBeNull();
    expect(result.name).toEqual('Basic Thermostat');
    expect(result.type).toEqual('thermostat');
    expect(result.brand).toBeNull();
    expect(result.model).toBeNull();
    expect(result.serial_number).toBeNull();
    expect(result.installation_date).toBeNull();
    expect(result.warranty_expiry).toBeNull();
    expect(result.location).toBeNull();
    expect(result.notes).toBeNull();
    expect(result.status).toEqual('active');
  });

  it('should save equipment to database', async () => {
    const input = {
      ...testInput,
      client_id: testClient.id,
      job_id: testJob.id
    };

    const result = await createEquipment(input);

    // Query database to verify save
    const savedEquipment = await db.select()
      .from(equipmentTable)
      .where(eq(equipmentTable.id, result.id))
      .execute();

    expect(savedEquipment).toHaveLength(1);
    expect(savedEquipment[0].name).toEqual('Central Air Unit');
    expect(savedEquipment[0].client_id).toEqual(testClient.id);
    expect(savedEquipment[0].job_id).toEqual(testJob.id);
    expect(savedEquipment[0].type).toEqual('air_conditioner');
    expect(savedEquipment[0].brand).toEqual('Carrier');
    expect(savedEquipment[0].model).toEqual('CA-2000X');
    expect(savedEquipment[0].serial_number).toEqual('SN123456789');
    expect(savedEquipment[0].status).toEqual('active');
  });

  it('should handle different equipment types correctly', async () => {
    const equipmentTypes = [
      'air_conditioner',
      'furnace',
      'heat_pump',
      'ductwork',
      'thermostat',
      'air_handler',
      'boiler',
      'other'
    ] as const;

    for (const type of equipmentTypes) {
      const input: CreateEquipmentInput = {
        client_id: testClient.id,
        job_id: null,
        name: `Test ${type}`,
        type: type,
        brand: null,
        model: null,
        serial_number: null,
        installation_date: null,
        warranty_expiry: null,
        location: null,
        notes: null
      };

      const result = await createEquipment(input);
      expect(result.type).toEqual(type);
      expect(result.name).toEqual(`Test ${type}`);
    }
  });

  it('should throw error for non-existent client', async () => {
    const input = {
      ...testInput,
      client_id: 99999,
      job_id: null
    };

    await expect(createEquipment(input)).rejects.toThrow(/Client with id 99999 not found/i);
  });

  it('should throw error for non-existent job', async () => {
    const input = {
      ...testInput,
      client_id: testClient.id,
      job_id: 99999
    };

    await expect(createEquipment(input)).rejects.toThrow(/Job with id 99999 not found/i);
  });

  it('should throw error when job belongs to different client', async () => {
    // Create second client
    const secondClientResult = await db.insert(clientsTable)
      .values({
        name: 'Different Client',
        email: 'different@test.com',
        phone: '555-9999'
      })
      .returning()
      .execute();
    
    const secondClient = secondClientResult[0];

    const input = {
      ...testInput,
      client_id: secondClient.id,
      job_id: testJob.id // This job belongs to testClient, not secondClient
    };

    await expect(createEquipment(input)).rejects.toThrow(
      new RegExp(`Job ${testJob.id} does not belong to client ${secondClient.id}`, 'i')
    );
  });

  it('should handle date conversion correctly', async () => {
    const installDate = new Date('2024-06-15T10:30:00Z');
    const warrantyDate = new Date('2029-06-15T10:30:00Z');

    const input = {
      ...testInput,
      client_id: testClient.id,
      job_id: testJob.id,
      installation_date: installDate,
      warranty_expiry: warrantyDate
    };

    const result = await createEquipment(input);

    expect(result.installation_date).toBeInstanceOf(Date);
    expect(result.warranty_expiry).toBeInstanceOf(Date);
    expect(result.installation_date?.getTime()).toEqual(installDate.getTime());
    expect(result.warranty_expiry?.getTime()).toEqual(warrantyDate.getTime());
  });

  it('should create multiple equipment for same client', async () => {
    const equipmentList = [
      {
        ...testInput,
        client_id: testClient.id,
        job_id: testJob.id,
        name: 'Main AC Unit',
        type: 'air_conditioner' as const
      },
      {
        ...testInput,
        client_id: testClient.id,
        job_id: testJob.id,
        name: 'Backup Furnace',
        type: 'furnace' as const
      },
      {
        ...testInput,
        client_id: testClient.id,
        job_id: null,
        name: 'Smart Thermostat',
        type: 'thermostat' as const
      }
    ];

    const results = [];
    for (const equipment of equipmentList) {
      const result = await createEquipment(equipment);
      results.push(result);
    }

    expect(results).toHaveLength(3);
    
    // Verify all equipment created for the same client
    results.forEach(result => {
      expect(result.client_id).toEqual(testClient.id);
      expect(result.id).toBeDefined();
    });

    // Verify different names and types
    expect(results[0].name).toEqual('Main AC Unit');
    expect(results[0].type).toEqual('air_conditioner');
    expect(results[1].name).toEqual('Backup Furnace');
    expect(results[1].type).toEqual('furnace');
    expect(results[2].name).toEqual('Smart Thermostat');
    expect(results[2].type).toEqual('thermostat');
  });
});