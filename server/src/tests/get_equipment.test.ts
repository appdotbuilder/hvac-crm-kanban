import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { clientsTable, equipmentTable, jobsTable } from '../db/schema';
import { getEquipment } from '../handlers/get_equipment';

describe('getEquipment', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return empty array when no equipment exists', async () => {
    const result = await getEquipment();
    expect(result).toEqual([]);
  });

  it('should return all equipment when no client filter is provided', async () => {
    // Create test clients
    const [client1, client2] = await db.insert(clientsTable)
      .values([
        {
          name: 'Client One',
          email: 'client1@example.com',
          phone: '555-0001',
          address: '123 Main St',
          city: 'Springfield',
          state: 'IL',
          zip_code: '62701',
          notes: 'Test client 1'
        },
        {
          name: 'Client Two',
          email: 'client2@example.com',
          phone: '555-0002',
          address: '456 Oak Ave',
          city: 'Chicago',
          state: 'IL',
          zip_code: '60601',
          notes: 'Test client 2'
        }
      ])
      .returning()
      .execute();

    // Create test equipment for both clients
    const testEquipment = [
      {
        client_id: client1.id,
        name: 'Main AC Unit',
        type: 'air_conditioner' as const,
        brand: 'Carrier',
        model: 'XYZ-123',
        serial_number: 'SN001',
        installation_date: new Date('2023-01-15'),
        warranty_expiry: new Date('2025-01-15'),
        status: 'active' as const,
        location: 'Main floor',
        notes: 'Primary cooling system'
      },
      {
        client_id: client2.id,
        name: 'Furnace Unit',
        type: 'furnace' as const,
        brand: 'Trane',
        model: 'ABC-456',
        serial_number: 'SN002',
        installation_date: new Date('2022-11-01'),
        warranty_expiry: new Date('2024-11-01'),
        status: 'maintenance_due' as const,
        location: 'Basement',
        notes: 'Needs annual maintenance'
      },
      {
        client_id: client1.id,
        name: 'Thermostat',
        type: 'thermostat' as const,
        brand: 'Nest',
        model: 'Learning-3',
        serial_number: 'SN003',
        installation_date: new Date('2023-02-01'),
        warranty_expiry: new Date('2025-02-01'),
        status: 'active' as const,
        location: 'Living room',
        notes: 'Smart thermostat'
      }
    ];

    await db.insert(equipmentTable)
      .values(testEquipment)
      .execute();

    const result = await getEquipment();

    expect(result).toHaveLength(3);
    
    // Check that all equipment is returned
    const equipmentNames = result.map(eq => eq.name).sort();
    expect(equipmentNames).toEqual(['Furnace Unit', 'Main AC Unit', 'Thermostat']);

    // Verify equipment data integrity
    const mainAC = result.find(eq => eq.name === 'Main AC Unit');
    expect(mainAC).toBeDefined();
    expect(mainAC?.client_id).toEqual(client1.id);
    expect(mainAC?.type).toEqual('air_conditioner');
    expect(mainAC?.brand).toEqual('Carrier');
    expect(mainAC?.model).toEqual('XYZ-123');
    expect(mainAC?.serial_number).toEqual('SN001');
    expect(mainAC?.status).toEqual('active');
    expect(mainAC?.location).toEqual('Main floor');
    expect(mainAC?.installation_date).toBeInstanceOf(Date);
    expect(mainAC?.warranty_expiry).toBeInstanceOf(Date);
    expect(mainAC?.created_at).toBeInstanceOf(Date);
    expect(mainAC?.updated_at).toBeInstanceOf(Date);
  });

  it('should filter equipment by client_id when provided', async () => {
    // Create test clients
    const [client1, client2] = await db.insert(clientsTable)
      .values([
        {
          name: 'Client One',
          email: 'client1@example.com',
          phone: '555-0001',
          address: '123 Main St',
          city: 'Springfield',
          state: 'IL',
          zip_code: '62701',
          notes: 'Test client 1'
        },
        {
          name: 'Client Two',
          email: 'client2@example.com',
          phone: '555-0002',
          address: '456 Oak Ave',
          city: 'Chicago',
          state: 'IL',
          zip_code: '60601',
          notes: 'Test client 2'
        }
      ])
      .returning()
      .execute();

    // Create equipment for both clients
    await db.insert(equipmentTable)
      .values([
        {
          client_id: client1.id,
          name: 'Client 1 AC',
          type: 'air_conditioner' as const,
          brand: 'Carrier',
          model: 'XYZ-123',
          status: 'active' as const,
          location: 'Main floor'
        },
        {
          client_id: client2.id,
          name: 'Client 2 Furnace',
          type: 'furnace' as const,
          brand: 'Trane',
          model: 'ABC-456',
          status: 'active' as const,
          location: 'Basement'
        },
        {
          client_id: client1.id,
          name: 'Client 1 Thermostat',
          type: 'thermostat' as const,
          brand: 'Nest',
          model: 'Learning-3',
          status: 'active' as const,
          location: 'Living room'
        }
      ])
      .execute();

    // Test filtering by client1
    const client1Equipment = await getEquipment(client1.id);
    expect(client1Equipment).toHaveLength(2);
    
    const client1Names = client1Equipment.map(eq => eq.name).sort();
    expect(client1Names).toEqual(['Client 1 AC', 'Client 1 Thermostat']);
    
    // Verify all equipment belongs to client1
    client1Equipment.forEach(equipment => {
      expect(equipment.client_id).toEqual(client1.id);
    });

    // Test filtering by client2
    const client2Equipment = await getEquipment(client2.id);
    expect(client2Equipment).toHaveLength(1);
    expect(client2Equipment[0].name).toEqual('Client 2 Furnace');
    expect(client2Equipment[0].client_id).toEqual(client2.id);
  });

  it('should return empty array when filtering by non-existent client', async () => {
    // Create a client with equipment
    const [client] = await db.insert(clientsTable)
      .values({
        name: 'Test Client',
        email: 'test@example.com'
      })
      .returning()
      .execute();

    await db.insert(equipmentTable)
      .values({
        client_id: client.id,
        name: 'Test Equipment',
        type: 'air_conditioner' as const,
        status: 'active' as const
      })
      .execute();

    // Try to get equipment for non-existent client
    const result = await getEquipment(99999);
    expect(result).toEqual([]);
  });

  it('should handle equipment with job associations', async () => {
    // Create test data
    const [client] = await db.insert(clientsTable)
      .values({
        name: 'Test Client',
        email: 'test@example.com'
      })
      .returning()
      .execute();

    const [job] = await db.insert(jobsTable)
      .values({
        client_id: client.id,
        title: 'Installation Job',
        job_type: 'installation' as const,
        stage: 'completed' as const
      })
      .returning()
      .execute();

    // Create equipment linked to a job
    await db.insert(equipmentTable)
      .values({
        client_id: client.id,
        job_id: job.id,
        name: 'Installed AC',
        type: 'air_conditioner' as const,
        brand: 'Carrier',
        model: 'Premium-200',
        serial_number: 'SN123456',
        installation_date: new Date('2023-06-01'),
        warranty_expiry: new Date('2026-06-01'),
        status: 'active' as const,
        location: 'Main floor',
        notes: 'Installed during renovation'
      })
      .execute();

    const result = await getEquipment(client.id);
    
    expect(result).toHaveLength(1);
    expect(result[0].job_id).toEqual(job.id);
    expect(result[0].name).toEqual('Installed AC');
    expect(result[0].brand).toEqual('Carrier');
    expect(result[0].installation_date).toBeInstanceOf(Date);
    expect(result[0].warranty_expiry).toBeInstanceOf(Date);
  });

  it('should handle different equipment statuses and types', async () => {
    // Create test client
    const [client] = await db.insert(clientsTable)
      .values({
        name: 'Test Client',
        email: 'test@example.com'
      })
      .returning()
      .execute();

    // Create equipment with various statuses and types
    await db.insert(equipmentTable)
      .values([
        {
          client_id: client.id,
          name: 'Active Heat Pump',
          type: 'heat_pump' as const,
          status: 'active' as const,
          brand: 'Rheem'
        },
        {
          client_id: client.id,
          name: 'Maintenance Due Boiler',
          type: 'boiler' as const,
          status: 'maintenance_due' as const,
          brand: 'Burnham'
        },
        {
          client_id: client.id,
          name: 'Broken Ductwork',
          type: 'ductwork' as const,
          status: 'needs_repair' as const,
          notes: 'Leak detected in main branch'
        },
        {
          client_id: client.id,
          name: 'Retired Air Handler',
          type: 'air_handler' as const,
          status: 'retired' as const,
          notes: 'Replaced in 2023'
        }
      ])
      .execute();

    const result = await getEquipment(client.id);
    
    expect(result).toHaveLength(4);

    // Verify different statuses are handled correctly
    const statuses = result.map(eq => eq.status).sort();
    expect(statuses).toEqual(['active', 'maintenance_due', 'needs_repair', 'retired']);

    // Verify different types are handled correctly
    const types = result.map(eq => eq.type).sort();
    expect(types).toEqual(['air_handler', 'boiler', 'ductwork', 'heat_pump']);

    // Check specific equipment
    const maintenanceDue = result.find(eq => eq.status === 'maintenance_due');
    expect(maintenanceDue?.name).toEqual('Maintenance Due Boiler');
    expect(maintenanceDue?.type).toEqual('boiler');
    expect(maintenanceDue?.brand).toEqual('Burnham');

    const needsRepair = result.find(eq => eq.status === 'needs_repair');
    expect(needsRepair?.name).toEqual('Broken Ductwork');
    expect(needsRepair?.notes).toEqual('Leak detected in main branch');
  });
});