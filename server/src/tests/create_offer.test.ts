import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { offersTable, clientsTable, jobsTable } from '../db/schema';
import { type CreateOfferInput } from '../schema';
import { createOffer } from '../handlers/create_offer';
import { eq } from 'drizzle-orm';

// Test data setup
const testClient = {
  name: 'HVAC Test Client',
  email: 'client@test.com',
  phone: '555-0123',
  address: '123 Test St',
  city: 'Test City',
  state: 'TS',
  zip_code: '12345'
};

const testJob = {
  client_id: 1, // Will be set after client creation
  title: 'HVAC Installation',
  description: 'Install new air conditioning system',
  job_type: 'installation' as const,
  stage: 'offer_sent' as const,
  estimated_cost: '5000.00', // Convert to string for numeric column
  priority: 3
};

const testOfferInput: CreateOfferInput = {
  job_id: 1, // Will be set after job creation
  title: 'HVAC System Installation Quote',
  description: 'Complete installation of new HVAC system including ductwork and thermostat',
  line_items: [
    {
      description: 'High-efficiency HVAC unit',
      quantity: 1,
      unit_price: 3500.00,
      total: 3500.00
    },
    {
      description: 'Ductwork installation',
      quantity: 100,
      unit_price: 15.00,
      total: 1500.00
    },
    {
      description: 'Smart thermostat',
      quantity: 1,
      unit_price: 250.00,
      total: 250.00
    },
    {
      description: 'Labor - installation',
      quantity: 16,
      unit_price: 75.00,
      total: 1200.00
    }
  ],
  subtotal: 6450.00,
  tax_rate: 0.08,
  tax_amount: 516.00,
  total_amount: 6966.00,
  valid_until: new Date('2024-12-31'),
  notes: 'Quote valid for 30 days. Payment terms: 50% deposit, 50% on completion.'
};

describe('createOffer', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  // Helper function to create prerequisite data
  async function createPrerequisiteData() {
    // Create client
    const clientResult = await db.insert(clientsTable)
      .values(testClient)
      .returning()
      .execute();

    // Create job
    const jobData = { ...testJob, client_id: clientResult[0].id };
    const jobResult = await db.insert(jobsTable)
      .values(jobData)
      .returning()
      .execute();

    return {
      client: clientResult[0],
      job: jobResult[0]
    };
  }

  it('should create an offer with all required fields', async () => {
    const { job } = await createPrerequisiteData();
    const input = { ...testOfferInput, job_id: job.id };

    const result = await createOffer(input);

    // Verify all basic fields
    expect(result.job_id).toEqual(job.id);
    expect(result.title).toEqual('HVAC System Installation Quote');
    expect(result.description).toEqual(input.description);
    expect(result.line_items).toEqual(input.line_items);
    expect(result.subtotal).toEqual(6450.00);
    expect(result.tax_rate).toEqual(0.08);
    expect(result.tax_amount).toEqual(516.00);
    expect(result.total_amount).toEqual(6966.00);
    expect(result.valid_until).toBeInstanceOf(Date);
    expect(result.status).toEqual('draft');
    expect(result.notes).toEqual(input.notes);
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);

    // Verify numeric types are correct
    expect(typeof result.subtotal).toBe('number');
    expect(typeof result.tax_rate).toBe('number');
    expect(typeof result.tax_amount).toBe('number');
    expect(typeof result.total_amount).toBe('number');
  });

  it('should generate unique offer number', async () => {
    const { job } = await createPrerequisiteData();
    const input = { ...testOfferInput, job_id: job.id };

    const result = await createOffer(input);

    expect(result.offer_number).toMatch(/^OFF-\d+$/);
    expect(result.offer_number.length).toBeGreaterThan(4);
  });

  it('should save offer to database correctly', async () => {
    const { job } = await createPrerequisiteData();
    const input = { ...testOfferInput, job_id: job.id };

    const result = await createOffer(input);

    // Query database to verify saved data
    const offers = await db.select()
      .from(offersTable)
      .where(eq(offersTable.id, result.id))
      .execute();

    expect(offers).toHaveLength(1);
    const savedOffer = offers[0];

    expect(savedOffer.job_id).toEqual(job.id);
    expect(savedOffer.title).toEqual(input.title);
    expect(savedOffer.description).toEqual(input.description);
    expect(savedOffer.line_items).toEqual(input.line_items);
    expect(parseFloat(savedOffer.subtotal)).toEqual(6450.00);
    expect(parseFloat(savedOffer.tax_rate)).toEqual(0.08);
    expect(parseFloat(savedOffer.tax_amount)).toEqual(516.00);
    expect(parseFloat(savedOffer.total_amount)).toEqual(6966.00);
    expect(savedOffer.status).toEqual('draft');
    expect(savedOffer.notes).toEqual(input.notes);
    expect(savedOffer.created_at).toBeInstanceOf(Date);
    expect(savedOffer.updated_at).toBeInstanceOf(Date);
  });

  it('should handle offers with zero tax rate', async () => {
    const { job } = await createPrerequisiteData();
    const input: CreateOfferInput = {
      ...testOfferInput,
      job_id: job.id,
      tax_rate: 0,
      tax_amount: 0,
      total_amount: 6450.00 // Same as subtotal when no tax
    };

    const result = await createOffer(input);

    expect(result.tax_rate).toEqual(0);
    expect(result.tax_amount).toEqual(0);
    expect(result.total_amount).toEqual(6450.00);
    expect(result.subtotal).toEqual(result.total_amount);
  });

  it('should handle offers with single line item', async () => {
    const { job } = await createPrerequisiteData();
    const singleLineItem = [
      {
        description: 'Emergency repair service',
        quantity: 1,
        unit_price: 500.00,
        total: 500.00
      }
    ];

    const input: CreateOfferInput = {
      job_id: job.id,
      title: 'Emergency Repair Quote',
      description: 'Quick repair service',
      line_items: singleLineItem,
      subtotal: 500.00,
      tax_rate: 0.08,
      tax_amount: 40.00,
      total_amount: 540.00,
      valid_until: new Date('2024-06-30'),
      notes: 'Emergency service available 24/7'
    };

    const result = await createOffer(input);

    expect(result.line_items).toHaveLength(1);
    expect(result.line_items[0]).toEqual(singleLineItem[0]);
    expect(result.subtotal).toEqual(500.00);
    expect(result.total_amount).toEqual(540.00);
  });

  it('should handle offers with multiple line items correctly', async () => {
    const { job } = await createPrerequisiteData();
    const input = { ...testOfferInput, job_id: job.id };

    const result = await createOffer(input);

    expect(result.line_items).toHaveLength(4);
    
    // Verify each line item
    expect(result.line_items[0].description).toEqual('High-efficiency HVAC unit');
    expect(result.line_items[0].quantity).toEqual(1);
    expect(result.line_items[0].unit_price).toEqual(3500.00);
    expect(result.line_items[0].total).toEqual(3500.00);

    expect(result.line_items[1].description).toEqual('Ductwork installation');
    expect(result.line_items[1].quantity).toEqual(100);
    expect(result.line_items[1].unit_price).toEqual(15.00);
    expect(result.line_items[1].total).toEqual(1500.00);

    // Calculate total from line items
    const calculatedSubtotal = result.line_items.reduce((sum, item) => sum + item.total, 0);
    expect(calculatedSubtotal).toEqual(result.subtotal);
  });

  it('should handle offers without notes', async () => {
    const { job } = await createPrerequisiteData();
    const input: CreateOfferInput = {
      ...testOfferInput,
      job_id: job.id,
      notes: null
    };

    const result = await createOffer(input);

    expect(result.notes).toBeNull();
  });

  it('should throw error when job_id does not exist', async () => {
    await createPrerequisiteData(); // Create data but use different job_id
    const input = { ...testOfferInput, job_id: 999 }; // Non-existent job

    await expect(createOffer(input)).rejects.toThrow(/violates foreign key constraint/i);
  });

  it('should create multiple offers for same job', async () => {
    const { job } = await createPrerequisiteData();
    const input1 = { ...testOfferInput, job_id: job.id, title: 'First Quote' };
    const input2 = { ...testOfferInput, job_id: job.id, title: 'Second Quote', subtotal: 7000.00, total_amount: 7560.00 };

    const result1 = await createOffer(input1);
    const result2 = await createOffer(input2);

    expect(result1.id).not.toEqual(result2.id);
    expect(result1.offer_number).not.toEqual(result2.offer_number);
    expect(result1.job_id).toEqual(result2.job_id);
    expect(result1.title).toEqual('First Quote');
    expect(result2.title).toEqual('Second Quote');
  });
});