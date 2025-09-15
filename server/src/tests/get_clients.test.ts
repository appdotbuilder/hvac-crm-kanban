import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { clientsTable } from '../db/schema';
import { type CreateClientInput } from '../schema';
import { getClients } from '../handlers/get_clients';

describe('getClients', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return empty array when no clients exist', async () => {
    const result = await getClients();

    expect(result).toEqual([]);
    expect(result).toHaveLength(0);
  });

  it('should return all clients', async () => {
    // Create test clients
    const client1: CreateClientInput = {
      name: 'John Doe',
      email: 'john@example.com',
      phone: '555-0101',
      address: '123 Main St',
      city: 'Anytown',
      state: 'CA',
      zip_code: '12345',
      notes: 'Regular customer'
    };

    const client2: CreateClientInput = {
      name: 'Jane Smith',
      email: 'jane@example.com',
      phone: '555-0102',
      address: '456 Oak Ave',
      city: 'Springfield',
      state: 'IL',
      zip_code: '67890',
      notes: 'New customer'
    };

    // Insert test clients
    await db.insert(clientsTable).values([client1, client2]).execute();

    const result = await getClients();

    expect(result).toHaveLength(2);
    expect(result[0].name).toEqual('Jane Smith'); // Ordered alphabetically
    expect(result[1].name).toEqual('John Doe');
    
    // Verify all fields are present
    result.forEach(client => {
      expect(client.id).toBeDefined();
      expect(client.name).toBeDefined();
      expect(client.created_at).toBeInstanceOf(Date);
      expect(client.updated_at).toBeInstanceOf(Date);
    });
  });

  it('should return clients ordered by name alphabetically', async () => {
    // Create clients in reverse alphabetical order
    const clients: CreateClientInput[] = [
      {
        name: 'Zebra Company',
        email: 'zebra@example.com',
        phone: null,
        address: null,
        city: null,
        state: null,
        zip_code: null,
        notes: null
      },
      {
        name: 'Alpha Corporation',
        email: 'alpha@example.com',
        phone: null,
        address: null,
        city: null,
        state: null,
        zip_code: null,
        notes: null
      },
      {
        name: 'Beta Business',
        email: 'beta@example.com',
        phone: null,
        address: null,
        city: null,
        state: null,
        zip_code: null,
        notes: null
      }
    ];

    await db.insert(clientsTable).values(clients).execute();

    const result = await getClients();

    expect(result).toHaveLength(3);
    expect(result[0].name).toEqual('Alpha Corporation');
    expect(result[1].name).toEqual('Beta Business');
    expect(result[2].name).toEqual('Zebra Company');
  });

  it('should handle clients with minimal data', async () => {
    // Create client with only required fields
    const minimalClient: CreateClientInput = {
      name: 'Minimal Client',
      email: null,
      phone: null,
      address: null,
      city: null,
      state: null,
      zip_code: null,
      notes: null
    };

    await db.insert(clientsTable).values(minimalClient).execute();

    const result = await getClients();

    expect(result).toHaveLength(1);
    expect(result[0].name).toEqual('Minimal Client');
    expect(result[0].email).toBeNull();
    expect(result[0].phone).toBeNull();
    expect(result[0].address).toBeNull();
    expect(result[0].city).toBeNull();
    expect(result[0].state).toBeNull();
    expect(result[0].zip_code).toBeNull();
    expect(result[0].notes).toBeNull();
  });

  it('should handle clients with complete data', async () => {
    const completeClient: CreateClientInput = {
      name: 'Complete Client',
      email: 'complete@example.com',
      phone: '555-0199',
      address: '999 Complete St',
      city: 'Full City',
      state: 'NY',
      zip_code: '11111',
      notes: 'Client with all fields filled'
    };

    await db.insert(clientsTable).values(completeClient).execute();

    const result = await getClients();

    expect(result).toHaveLength(1);
    const client = result[0];
    expect(client.name).toEqual('Complete Client');
    expect(client.email).toEqual('complete@example.com');
    expect(client.phone).toEqual('555-0199');
    expect(client.address).toEqual('999 Complete St');
    expect(client.city).toEqual('Full City');
    expect(client.state).toEqual('NY');
    expect(client.zip_code).toEqual('11111');
    expect(client.notes).toEqual('Client with all fields filled');
    expect(client.id).toBeTypeOf('number');
    expect(client.created_at).toBeInstanceOf(Date);
    expect(client.updated_at).toBeInstanceOf(Date);
  });

  it('should return many clients efficiently', async () => {
    // Create multiple clients
    const clients: CreateClientInput[] = [];
    for (let i = 1; i <= 10; i++) {
      clients.push({
        name: `Client ${i.toString().padStart(2, '0')}`,
        email: `client${i}@example.com`,
        phone: `555-01${i.toString().padStart(2, '0')}`,
        address: `${i} Test St`,
        city: 'Test City',
        state: 'TX',
        zip_code: `1234${i}`,
        notes: `Test client number ${i}`
      });
    }

    await db.insert(clientsTable).values(clients).execute();

    const result = await getClients();

    expect(result).toHaveLength(10);
    // Verify alphabetical ordering
    for (let i = 0; i < 9; i++) {
      expect(result[i].name <= result[i + 1].name).toBe(true);
    }
    
    // Verify all have required fields
    result.forEach(client => {
      expect(client.id).toBeTypeOf('number');
      expect(client.name).toContain('Client');
      expect(client.created_at).toBeInstanceOf(Date);
      expect(client.updated_at).toBeInstanceOf(Date);
    });
  });
});