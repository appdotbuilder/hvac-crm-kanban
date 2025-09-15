import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { techniciansTable } from '../db/schema';
import { type CreateTechnicianInput } from '../schema';
import { getTechnicians } from '../handlers/get_technicians';

// Test technician data
const activeTechnician: CreateTechnicianInput = {
  name: 'John Smith',
  email: 'john.smith@example.com',
  phone: '555-0101',
  skills: ['hvac_installation', 'electrical'],
  hourly_rate: 65.50,
  is_active: true
};

const inactiveTechnician: CreateTechnicianInput = {
  name: 'Jane Doe',
  email: 'jane.doe@example.com',
  phone: '555-0102',
  skills: ['plumbing', 'heating'],
  hourly_rate: 55.75,
  is_active: false
};

const technicianWithoutRate: CreateTechnicianInput = {
  name: 'Bob Wilson',
  email: 'bob.wilson@example.com',
  phone: null,
  skills: ['refrigeration', 'ventilation'],
  hourly_rate: null,
  is_active: true
};

describe('getTechnicians', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return all active technicians', async () => {
    // Insert test technicians
    await db.insert(techniciansTable).values({
      name: activeTechnician.name,
      email: activeTechnician.email,
      phone: activeTechnician.phone,
      skills: activeTechnician.skills,
      hourly_rate: activeTechnician.hourly_rate?.toString(),
      is_active: activeTechnician.is_active
    }).execute();

    await db.insert(techniciansTable).values({
      name: inactiveTechnician.name,
      email: inactiveTechnician.email,
      phone: inactiveTechnician.phone,
      skills: inactiveTechnician.skills,
      hourly_rate: inactiveTechnician.hourly_rate?.toString(),
      is_active: inactiveTechnician.is_active
    }).execute();

    const result = await getTechnicians();

    expect(result).toHaveLength(1);
    expect(result[0].name).toEqual('John Smith');
    expect(result[0].email).toEqual('john.smith@example.com');
    expect(result[0].is_active).toBe(true);
    expect(result[0].hourly_rate).toEqual(65.50);
    expect(typeof result[0].hourly_rate).toBe('number');
  });

  it('should handle technicians with null hourly rates', async () => {
    // Insert technician with null hourly rate
    await db.insert(techniciansTable).values({
      name: technicianWithoutRate.name,
      email: technicianWithoutRate.email,
      phone: technicianWithoutRate.phone,
      skills: technicianWithoutRate.skills,
      hourly_rate: technicianWithoutRate.hourly_rate?.toString() ?? null,
      is_active: technicianWithoutRate.is_active
    }).execute();

    const result = await getTechnicians();

    expect(result).toHaveLength(1);
    expect(result[0].name).toEqual('Bob Wilson');
    expect(result[0].hourly_rate).toBeNull();
  });

  it('should return empty array when no active technicians exist', async () => {
    // Insert only inactive technician
    await db.insert(techniciansTable).values({
      name: inactiveTechnician.name,
      email: inactiveTechnician.email,
      phone: inactiveTechnician.phone,
      skills: inactiveTechnician.skills,
      hourly_rate: inactiveTechnician.hourly_rate?.toString(),
      is_active: inactiveTechnician.is_active
    }).execute();

    const result = await getTechnicians();

    expect(result).toHaveLength(0);
  });

  it('should return all active technicians with correct data types', async () => {
    // Insert multiple active technicians
    await db.insert(techniciansTable).values([
      {
        name: activeTechnician.name,
        email: activeTechnician.email,
        phone: activeTechnician.phone,
        skills: activeTechnician.skills,
        hourly_rate: activeTechnician.hourly_rate?.toString(),
        is_active: activeTechnician.is_active
      },
      {
        name: technicianWithoutRate.name,
        email: technicianWithoutRate.email,
        phone: technicianWithoutRate.phone,
        skills: technicianWithoutRate.skills,
        hourly_rate: technicianWithoutRate.hourly_rate?.toString() ?? null,
        is_active: technicianWithoutRate.is_active
      }
    ]).execute();

    const result = await getTechnicians();

    expect(result).toHaveLength(2);
    
    // Verify all technicians are active
    result.forEach(technician => {
      expect(technician.is_active).toBe(true);
      expect(technician.id).toBeDefined();
      expect(technician.created_at).toBeInstanceOf(Date);
      expect(technician.updated_at).toBeInstanceOf(Date);
      expect(Array.isArray(technician.skills)).toBe(true);
      expect(technician.skills.length).toBeGreaterThan(0);
    });

    // Verify numeric conversion
    const technicianWithRate = result.find(t => t.hourly_rate !== null);
    const technicianWithoutRateResult = result.find(t => t.hourly_rate === null);
    
    expect(technicianWithRate?.hourly_rate).toEqual(65.50);
    expect(typeof technicianWithRate?.hourly_rate).toBe('number');
    expect(technicianWithoutRateResult?.hourly_rate).toBeNull();
  });

  it('should handle skills array correctly', async () => {
    await db.insert(techniciansTable).values({
      name: activeTechnician.name,
      email: activeTechnician.email,
      phone: activeTechnician.phone,
      skills: activeTechnician.skills,
      hourly_rate: activeTechnician.hourly_rate?.toString(),
      is_active: activeTechnician.is_active
    }).execute();

    const result = await getTechnicians();

    expect(result).toHaveLength(1);
    expect(result[0].skills).toEqual(['hvac_installation', 'electrical']);
    expect(Array.isArray(result[0].skills)).toBe(true);
    expect(result[0].skills).toHaveLength(2);
  });
});