import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { clientsTable } from '../db/schema';
import { type CreateClientInput } from '../schema';
import { createClient } from '../handlers/create_client';
import { eq } from 'drizzle-orm';

// Test input with all fields
const fullTestInput: CreateClientInput = {
  name: 'ACME Corporation',
  email: 'contact@acme.com',
  phone: '555-0123',
  address: '123 Business St',
  city: 'Springfield',
  state: 'IL',
  zip_code: '62701',
  notes: 'Large commercial client with multiple locations'
};

// Test input with minimal required fields
const minimalTestInput: CreateClientInput = {
  name: 'Jane Doe',
  email: null,
  phone: null,
  address: null,
  city: null,
  state: null,
  zip_code: null,
  notes: null
};

describe('createClient', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should create a client with all fields', async () => {
    const result = await createClient(fullTestInput);

    // Verify all field values
    expect(result.name).toEqual('ACME Corporation');
    expect(result.email).toEqual('contact@acme.com');
    expect(result.phone).toEqual('555-0123');
    expect(result.address).toEqual('123 Business St');
    expect(result.city).toEqual('Springfield');
    expect(result.state).toEqual('IL');
    expect(result.zip_code).toEqual('62701');
    expect(result.notes).toEqual('Large commercial client with multiple locations');
    expect(result.id).toBeDefined();
    expect(result.id).toBeGreaterThan(0);
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should create a client with minimal fields', async () => {
    const result = await createClient(minimalTestInput);

    // Verify required fields
    expect(result.name).toEqual('Jane Doe');
    expect(result.id).toBeDefined();
    expect(result.id).toBeGreaterThan(0);
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);

    // Verify optional fields are null
    expect(result.email).toBeNull();
    expect(result.phone).toBeNull();
    expect(result.address).toBeNull();
    expect(result.city).toBeNull();
    expect(result.state).toBeNull();
    expect(result.zip_code).toBeNull();
    expect(result.notes).toBeNull();
  });

  it('should save client to database', async () => {
    const result = await createClient(fullTestInput);

    // Query the database directly to verify persistence
    const clients = await db.select()
      .from(clientsTable)
      .where(eq(clientsTable.id, result.id))
      .execute();

    expect(clients).toHaveLength(1);
    const savedClient = clients[0];
    
    expect(savedClient.name).toEqual('ACME Corporation');
    expect(savedClient.email).toEqual('contact@acme.com');
    expect(savedClient.phone).toEqual('555-0123');
    expect(savedClient.address).toEqual('123 Business St');
    expect(savedClient.city).toEqual('Springfield');
    expect(savedClient.state).toEqual('IL');
    expect(savedClient.zip_code).toEqual('62701');
    expect(savedClient.notes).toEqual('Large commercial client with multiple locations');
    expect(savedClient.created_at).toBeInstanceOf(Date);
    expect(savedClient.updated_at).toBeInstanceOf(Date);
  });

  it('should create multiple clients with unique IDs', async () => {
    const client1 = await createClient(fullTestInput);
    const client2 = await createClient(minimalTestInput);

    expect(client1.id).not.toEqual(client2.id);
    expect(client1.id).toBeGreaterThan(0);
    expect(client2.id).toBeGreaterThan(0);

    // Verify both are saved in database
    const allClients = await db.select()
      .from(clientsTable)
      .execute();

    expect(allClients).toHaveLength(2);
    const clientIds = allClients.map(c => c.id);
    expect(clientIds).toContain(client1.id);
    expect(clientIds).toContain(client2.id);
  });

  it('should handle client with valid email format', async () => {
    const validEmailInput: CreateClientInput = {
      name: 'Test User',
      email: 'test.user+hvac@example.co.uk',
      phone: null,
      address: null,
      city: null,
      state: null,
      zip_code: null,
      notes: null
    };

    const result = await createClient(validEmailInput);
    
    expect(result.name).toEqual('Test User');
    expect(result.email).toEqual('test.user+hvac@example.co.uk');
  });

  it('should set created_at and updated_at to current time', async () => {
    const startTime = new Date();
    const result = await createClient(minimalTestInput);
    const endTime = new Date();

    expect(result.created_at.getTime()).toBeGreaterThanOrEqual(startTime.getTime());
    expect(result.created_at.getTime()).toBeLessThanOrEqual(endTime.getTime());
    expect(result.updated_at.getTime()).toBeGreaterThanOrEqual(startTime.getTime());
    expect(result.updated_at.getTime()).toBeLessThanOrEqual(endTime.getTime());
  });
});