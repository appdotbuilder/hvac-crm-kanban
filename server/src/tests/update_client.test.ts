import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { clientsTable } from '../db/schema';
import { type UpdateClientInput, type CreateClientInput } from '../schema';
import { updateClient } from '../handlers/update_client';
import { eq } from 'drizzle-orm';

// Helper function to create a test client
const createTestClient = async (clientData: CreateClientInput) => {
  const result = await db.insert(clientsTable)
    .values({
      name: clientData.name,
      email: clientData.email,
      phone: clientData.phone,
      address: clientData.address,
      city: clientData.city,
      state: clientData.state,
      zip_code: clientData.zip_code,
      notes: clientData.notes
    })
    .returning()
    .execute();
  return result[0];
};

// Test data
const originalClientData: CreateClientInput = {
  name: 'John Smith',
  email: 'john.smith@example.com',
  phone: '555-123-4567',
  address: '123 Main St',
  city: 'Springfield',
  state: 'IL',
  zip_code: '62701',
  notes: 'Original customer notes'
};

describe('updateClient', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should update all client fields', async () => {
    // Create test client
    const client = await createTestClient(originalClientData);

    const updateInput: UpdateClientInput = {
      id: client.id,
      name: 'Jane Doe',
      email: 'jane.doe@example.com',
      phone: '555-987-6543',
      address: '456 Oak Ave',
      city: 'Chicago',
      state: 'IL',
      zip_code: '60601',
      notes: 'Updated customer notes'
    };

    const result = await updateClient(updateInput);

    // Verify all fields were updated
    expect(result.id).toEqual(client.id);
    expect(result.name).toEqual('Jane Doe');
    expect(result.email).toEqual('jane.doe@example.com');
    expect(result.phone).toEqual('555-987-6543');
    expect(result.address).toEqual('456 Oak Ave');
    expect(result.city).toEqual('Chicago');
    expect(result.state).toEqual('IL');
    expect(result.zip_code).toEqual('60601');
    expect(result.notes).toEqual('Updated customer notes');
    expect(result.created_at).toEqual(client.created_at);
    expect(result.updated_at).toBeInstanceOf(Date);
    expect(result.updated_at > client.updated_at).toBe(true);
  });

  it('should update only specified fields', async () => {
    // Create test client
    const client = await createTestClient(originalClientData);

    const updateInput: UpdateClientInput = {
      id: client.id,
      name: 'Updated Name Only',
      email: 'new.email@example.com'
    };

    const result = await updateClient(updateInput);

    // Verify only specified fields were updated
    expect(result.name).toEqual('Updated Name Only');
    expect(result.email).toEqual('new.email@example.com');
    // Other fields should remain unchanged
    expect(result.phone).toEqual(originalClientData.phone);
    expect(result.address).toEqual(originalClientData.address);
    expect(result.city).toEqual(originalClientData.city);
    expect(result.state).toEqual(originalClientData.state);
    expect(result.zip_code).toEqual(originalClientData.zip_code);
    expect(result.notes).toEqual(originalClientData.notes);
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should update client with null values', async () => {
    // Create test client
    const client = await createTestClient(originalClientData);

    const updateInput: UpdateClientInput = {
      id: client.id,
      email: null,
      phone: null,
      notes: null
    };

    const result = await updateClient(updateInput);

    // Verify fields were set to null
    expect(result.email).toBeNull();
    expect(result.phone).toBeNull();
    expect(result.notes).toBeNull();
    // Other fields should remain unchanged
    expect(result.name).toEqual(originalClientData.name);
    expect(result.address).toEqual(originalClientData.address);
    expect(result.city).toEqual(originalClientData.city);
    expect(result.state).toEqual(originalClientData.state);
    expect(result.zip_code).toEqual(originalClientData.zip_code);
  });

  it('should save changes to database', async () => {
    // Create test client
    const client = await createTestClient(originalClientData);

    const updateInput: UpdateClientInput = {
      id: client.id,
      name: 'Database Test Name',
      city: 'Database Test City'
    };

    await updateClient(updateInput);

    // Query database directly to verify changes
    const savedClient = await db.select()
      .from(clientsTable)
      .where(eq(clientsTable.id, client.id))
      .execute();

    expect(savedClient).toHaveLength(1);
    expect(savedClient[0].name).toEqual('Database Test Name');
    expect(savedClient[0].city).toEqual('Database Test City');
    expect(savedClient[0].phone).toEqual(originalClientData.phone); // Unchanged field
    expect(savedClient[0].updated_at).toBeInstanceOf(Date);
    expect(savedClient[0].updated_at > client.updated_at).toBe(true);
  });

  it('should throw error when client does not exist', async () => {
    const updateInput: UpdateClientInput = {
      id: 99999, // Non-existent ID
      name: 'Test Name'
    };

    await expect(updateClient(updateInput)).rejects.toThrow(/Client with id 99999 not found/i);
  });

  it('should handle empty update gracefully', async () => {
    // Create test client
    const client = await createTestClient(originalClientData);

    const updateInput: UpdateClientInput = {
      id: client.id
      // No fields to update except id
    };

    const result = await updateClient(updateInput);

    // Should return client with only updated_at changed
    expect(result.id).toEqual(client.id);
    expect(result.name).toEqual(originalClientData.name);
    expect(result.email).toEqual(originalClientData.email);
    expect(result.updated_at).toBeInstanceOf(Date);
    expect(result.updated_at > client.updated_at).toBe(true);
  });

  it('should update client with minimal data originally', async () => {
    // Create client with minimal data
    const minimalClient = await createTestClient({
      name: 'Minimal Client',
      email: null,
      phone: null,
      address: null,
      city: null,
      state: null,
      zip_code: null,
      notes: null
    });

    const updateInput: UpdateClientInput = {
      id: minimalClient.id,
      email: 'added.email@example.com',
      phone: '555-000-1111',
      address: 'Added Address',
      notes: 'Added some notes'
    };

    const result = await updateClient(updateInput);

    // Verify fields were added
    expect(result.name).toEqual('Minimal Client'); // Unchanged
    expect(result.email).toEqual('added.email@example.com');
    expect(result.phone).toEqual('555-000-1111');
    expect(result.address).toEqual('Added Address');
    expect(result.city).toBeNull(); // Still null
    expect(result.state).toBeNull(); // Still null
    expect(result.zip_code).toBeNull(); // Still null
    expect(result.notes).toEqual('Added some notes');
  });
});