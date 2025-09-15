import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { techniciansTable } from '../db/schema';
import { type CreateTechnicianInput } from '../schema';
import { createTechnician } from '../handlers/create_technician';
import { eq } from 'drizzle-orm';

// Test input with all fields
const testInputComplete: CreateTechnicianInput = {
  name: 'John Smith',
  email: 'john.smith@hvactech.com',
  phone: '555-0123',
  skills: ['hvac_installation', 'electrical', 'refrigeration'],
  hourly_rate: 75.50,
  is_active: true
};

// Test input with minimal required fields
const testInputMinimal: CreateTechnicianInput = {
  name: 'Jane Doe',
  email: 'jane.doe@hvactech.com',
  phone: null,
  skills: ['heating', 'ventilation'],
  hourly_rate: null,
  is_active: true
};

describe('createTechnician', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should create a technician with all fields', async () => {
    const result = await createTechnician(testInputComplete);

    // Basic field validation
    expect(result.name).toEqual('John Smith');
    expect(result.email).toEqual('john.smith@hvactech.com');
    expect(result.phone).toEqual('555-0123');
    expect(result.skills).toEqual(['hvac_installation', 'electrical', 'refrigeration']);
    expect(result.hourly_rate).toEqual(75.50);
    expect(typeof result.hourly_rate).toEqual('number');
    expect(result.is_active).toEqual(true);
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should create a technician with minimal fields', async () => {
    const result = await createTechnician(testInputMinimal);

    // Basic field validation
    expect(result.name).toEqual('Jane Doe');
    expect(result.email).toEqual('jane.doe@hvactech.com');
    expect(result.phone).toBeNull();
    expect(result.skills).toEqual(['heating', 'ventilation']);
    expect(result.hourly_rate).toBeNull();
    expect(result.is_active).toEqual(true);
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should save technician to database', async () => {
    const result = await createTechnician(testInputComplete);

    // Query using proper drizzle syntax
    const technicians = await db.select()
      .from(techniciansTable)
      .where(eq(techniciansTable.id, result.id))
      .execute();

    expect(technicians).toHaveLength(1);
    const savedTechnician = technicians[0];
    expect(savedTechnician.name).toEqual('John Smith');
    expect(savedTechnician.email).toEqual('john.smith@hvactech.com');
    expect(savedTechnician.phone).toEqual('555-0123');
    expect(savedTechnician.skills).toEqual(['hvac_installation', 'electrical', 'refrigeration']);
    expect(parseFloat(savedTechnician.hourly_rate!)).toEqual(75.50); // Database stores as string
    expect(savedTechnician.is_active).toEqual(true);
    expect(savedTechnician.created_at).toBeInstanceOf(Date);
    expect(savedTechnician.updated_at).toBeInstanceOf(Date);
  });

  it('should handle different skill combinations', async () => {
    const testInput: CreateTechnicianInput = {
      name: 'Mike Wilson',
      email: 'mike.wilson@hvactech.com',
      phone: '555-0456',
      skills: ['plumbing', 'heating', 'ventilation', 'refrigeration'],
      hourly_rate: 80.25,
      is_active: true
    };

    const result = await createTechnician(testInput);

    expect(result.skills).toEqual(['plumbing', 'heating', 'ventilation', 'refrigeration']);
    expect(result.skills).toHaveLength(4);
    
    // Verify skills are properly stored as JSONB array
    const saved = await db.select()
      .from(techniciansTable)
      .where(eq(techniciansTable.id, result.id))
      .execute();
    
    expect(saved[0].skills).toEqual(['plumbing', 'heating', 'ventilation', 'refrigeration']);
  });

  it('should handle zero hourly rate', async () => {
    const testInput: CreateTechnicianInput = {
      name: 'Intern Tech',
      email: 'intern@hvactech.com',
      phone: null,
      skills: ['heating'],
      hourly_rate: 0,
      is_active: true
    };

    const result = await createTechnician(testInput);

    expect(result.hourly_rate).toEqual(0);
    expect(typeof result.hourly_rate).toEqual('number');

    // Verify in database
    const saved = await db.select()
      .from(techniciansTable)
      .where(eq(techniciansTable.id, result.id))
      .execute();
    
    expect(parseFloat(saved[0].hourly_rate!)).toEqual(0);
  });

  it('should handle inactive technician creation', async () => {
    const testInput: CreateTechnicianInput = {
      name: 'Former Tech',
      email: 'former@hvactech.com',
      phone: '555-0789',
      skills: ['hvac_installation'],
      hourly_rate: 65.00,
      is_active: false
    };

    const result = await createTechnician(testInput);

    expect(result.is_active).toEqual(false);
    
    // Verify in database
    const saved = await db.select()
      .from(techniciansTable)
      .where(eq(techniciansTable.id, result.id))
      .execute();
    
    expect(saved[0].is_active).toEqual(false);
  });

  it('should create multiple technicians with unique IDs', async () => {
    const tech1 = await createTechnician(testInputComplete);
    const tech2 = await createTechnician(testInputMinimal);

    expect(tech1.id).not.toEqual(tech2.id);
    expect(tech1.name).not.toEqual(tech2.name);
    expect(tech1.email).not.toEqual(tech2.email);

    // Verify both exist in database
    const allTechnicians = await db.select()
      .from(techniciansTable)
      .execute();

    expect(allTechnicians).toHaveLength(2);
    
    const ids = allTechnicians.map(t => t.id);
    expect(ids).toContain(tech1.id);
    expect(ids).toContain(tech2.id);
  });
});