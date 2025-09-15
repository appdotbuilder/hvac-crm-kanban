import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { clientsTable } from '../db/schema';
import { type CreateClientInput } from '../schema';
import { getClientById } from '../handlers/get_client_by_id';

// Test data
const testClientInput: CreateClientInput = {
  name: 'John Smith',
  email: 'john.smith@email.com',
  phone: '555-123-4567',
  address: '123 Main St',
  city: 'Springfield',
  state: 'IL',
  zip_code: '62701',
  notes: 'Preferred customer'
};

describe('getClientById', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should fetch a client by ID', async () => {
    // Create test client
    const insertResult = await db.insert(clientsTable)
      .values(testClientInput)
      .returning()
      .execute();

    const createdClient = insertResult[0];

    // Fetch client by ID
    const result = await getClientById(createdClient.id);

    expect(result).not.toBeNull();
    expect(result!.id).toEqual(createdClient.id);
    expect(result!.name).toEqual('John Smith');
    expect(result!.email).toEqual('john.smith@email.com');
    expect(result!.phone).toEqual('555-123-4567');
    expect(result!.address).toEqual('123 Main St');
    expect(result!.city).toEqual('Springfield');
    expect(result!.state).toEqual('IL');
    expect(result!.zip_code).toEqual('62701');
    expect(result!.notes).toEqual('Preferred customer');
    expect(result!.created_at).toBeInstanceOf(Date);
    expect(result!.updated_at).toBeInstanceOf(Date);
  });

  it('should return null for non-existent client', async () => {
    const result = await getClientById(99999);
    expect(result).toBeNull();
  });

  it('should handle clients with minimal data', async () => {
    // Create client with only required fields
    const minimalClient: CreateClientInput = {
      name: 'Jane Doe',
      email: null,
      phone: null,
      address: null,
      city: null,
      state: null,
      zip_code: null,
      notes: null
    };

    const insertResult = await db.insert(clientsTable)
      .values(minimalClient)
      .returning()
      .execute();

    const createdClient = insertResult[0];

    // Fetch client by ID
    const result = await getClientById(createdClient.id);

    expect(result).not.toBeNull();
    expect(result!.id).toEqual(createdClient.id);
    expect(result!.name).toEqual('Jane Doe');
    expect(result!.email).toBeNull();
    expect(result!.phone).toBeNull();
    expect(result!.address).toBeNull();
    expect(result!.city).toBeNull();
    expect(result!.state).toBeNull();
    expect(result!.zip_code).toBeNull();
    expect(result!.notes).toBeNull();
    expect(result!.created_at).toBeInstanceOf(Date);
    expect(result!.updated_at).toBeInstanceOf(Date);
  });

  it('should fetch correct client when multiple exist', async () => {
    // Create multiple test clients
    const client1Input: CreateClientInput = {
      name: 'Alice Johnson',
      email: 'alice@email.com',
      phone: '555-111-1111',
      address: '100 First Ave',
      city: 'Chicago',
      state: 'IL',
      zip_code: '60601',
      notes: 'VIP client'
    };

    const client2Input: CreateClientInput = {
      name: 'Bob Wilson',
      email: 'bob@email.com',
      phone: '555-222-2222',
      address: '200 Second St',
      city: 'Milwaukee',
      state: 'WI',
      zip_code: '53201',
      notes: 'Regular customer'
    };

    const insertResult1 = await db.insert(clientsTable)
      .values(client1Input)
      .returning()
      .execute();

    const insertResult2 = await db.insert(clientsTable)
      .values(client2Input)
      .returning()
      .execute();

    const createdClient1 = insertResult1[0];
    const createdClient2 = insertResult2[0];

    // Fetch first client
    const result1 = await getClientById(createdClient1.id);
    expect(result1).not.toBeNull();
    expect(result1!.name).toEqual('Alice Johnson');
    expect(result1!.email).toEqual('alice@email.com');
    expect(result1!.city).toEqual('Chicago');

    // Fetch second client
    const result2 = await getClientById(createdClient2.id);
    expect(result2).not.toBeNull();
    expect(result2!.name).toEqual('Bob Wilson');
    expect(result2!.email).toEqual('bob@email.com');
    expect(result2!.city).toEqual('Milwaukee');
  });
});