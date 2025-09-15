import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { clientsTable, jobsTable, offersTable } from '../db/schema';
import { getOffers } from '../handlers/get_offers';
import type { CreateClientInput, CreateJobInput, CreateOfferInput } from '../schema';

// Test data
const testClient: CreateClientInput = {
  name: 'Test Client',
  email: 'test@example.com',
  phone: '555-0123',
  address: '123 Test St',
  city: 'Test City',
  state: 'TS',
  zip_code: '12345',
  notes: 'Test client notes'
};

const testJob: CreateJobInput = {
  client_id: 1, // Will be set after client creation
  title: 'HVAC Installation',
  description: 'Install new HVAC system',
  job_type: 'installation',
  stage: 'new_inquiry',
  estimated_cost: 5000.00,
  scheduled_date: new Date('2024-02-15'),
  priority: 3
};

const testOffer: CreateOfferInput = {
  job_id: 1, // Will be set after job creation
  title: 'HVAC Installation Quote',
  description: 'Complete HVAC system installation with warranty',
  line_items: [
    {
      description: 'High-efficiency heat pump unit',
      quantity: 1,
      unit_price: 3500.00,
      total: 3500.00
    },
    {
      description: 'Installation labor',
      quantity: 8,
      unit_price: 125.00,
      total: 1000.00
    },
    {
      description: 'Ductwork modifications',
      quantity: 1,
      unit_price: 800.00,
      total: 800.00
    }
  ],
  subtotal: 5300.00,
  tax_rate: 0.08,
  tax_amount: 424.00,
  total_amount: 5724.00,
  valid_until: new Date('2024-03-15'),
  notes: 'Quote valid for 30 days'
};

describe('getOffers', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return all offers when no jobId filter is provided', async () => {
    // Create prerequisite data
    const clientResult = await db.insert(clientsTable)
      .values(testClient)
      .returning()
      .execute();
    
    const jobResult = await db.insert(jobsTable)
      .values({
        ...testJob,
        client_id: clientResult[0].id,
        estimated_cost: testJob.estimated_cost?.toString()
      })
      .returning()
      .execute();

    // Create offer
    await db.insert(offersTable)
      .values({
        ...testOffer,
        job_id: jobResult[0].id,
        offer_number: 'OFFER-2024-001',
        subtotal: testOffer.subtotal.toString(),
        tax_rate: testOffer.tax_rate.toString(),
        tax_amount: testOffer.tax_amount.toString(),
        total_amount: testOffer.total_amount.toString()
      })
      .execute();

    const offers = await getOffers();

    expect(offers).toHaveLength(1);
    expect(offers[0].title).toBe('HVAC Installation Quote');
    expect(offers[0].description).toBe('Complete HVAC system installation with warranty');
    expect(offers[0].offer_number).toBe('OFFER-2024-001');
    expect(offers[0].job_id).toBe(jobResult[0].id);
    expect(typeof offers[0].subtotal).toBe('number');
    expect(offers[0].subtotal).toBe(5300.00);
    expect(typeof offers[0].tax_rate).toBe('number');
    expect(offers[0].tax_rate).toBe(0.08);
    expect(typeof offers[0].total_amount).toBe('number');
    expect(offers[0].total_amount).toBe(5724.00);
    expect(offers[0].line_items).toHaveLength(3);
    expect(offers[0].line_items[0].description).toBe('High-efficiency heat pump unit');
    expect(offers[0].line_items[0].total).toBe(3500.00);
    expect(offers[0].status).toBe('draft');
    expect(offers[0].valid_until).toBeInstanceOf(Date);
    expect(offers[0].created_at).toBeInstanceOf(Date);
    expect(offers[0].updated_at).toBeInstanceOf(Date);
  });

  it('should filter offers by job_id when provided', async () => {
    // Create prerequisite data
    const clientResult = await db.insert(clientsTable)
      .values(testClient)
      .returning()
      .execute();
    
    // Create two jobs
    const job1Result = await db.insert(jobsTable)
      .values({
        ...testJob,
        client_id: clientResult[0].id,
        title: 'Job 1',
        estimated_cost: testJob.estimated_cost?.toString()
      })
      .returning()
      .execute();

    const job2Result = await db.insert(jobsTable)
      .values({
        ...testJob,
        client_id: clientResult[0].id,
        title: 'Job 2',
        estimated_cost: testJob.estimated_cost?.toString()
      })
      .returning()
      .execute();

    // Create offers for both jobs
    await db.insert(offersTable)
      .values({
        ...testOffer,
        job_id: job1Result[0].id,
        offer_number: 'OFFER-2024-001',
        title: 'Offer for Job 1',
        subtotal: testOffer.subtotal.toString(),
        tax_rate: testOffer.tax_rate.toString(),
        tax_amount: testOffer.tax_amount.toString(),
        total_amount: testOffer.total_amount.toString()
      })
      .execute();

    await db.insert(offersTable)
      .values({
        ...testOffer,
        job_id: job2Result[0].id,
        offer_number: 'OFFER-2024-002',
        title: 'Offer for Job 2',
        subtotal: testOffer.subtotal.toString(),
        tax_rate: testOffer.tax_rate.toString(),
        tax_amount: testOffer.tax_amount.toString(),
        total_amount: testOffer.total_amount.toString()
      })
      .execute();

    // Test filtering by job1
    const job1Offers = await getOffers(job1Result[0].id);
    expect(job1Offers).toHaveLength(1);
    expect(job1Offers[0].title).toBe('Offer for Job 1');
    expect(job1Offers[0].job_id).toBe(job1Result[0].id);

    // Test filtering by job2
    const job2Offers = await getOffers(job2Result[0].id);
    expect(job2Offers).toHaveLength(1);
    expect(job2Offers[0].title).toBe('Offer for Job 2');
    expect(job2Offers[0].job_id).toBe(job2Result[0].id);

    // Test getting all offers
    const allOffers = await getOffers();
    expect(allOffers).toHaveLength(2);
  });

  it('should return empty array when no offers exist', async () => {
    const offers = await getOffers();
    expect(offers).toHaveLength(0);
  });

  it('should return empty array when filtering by non-existent job_id', async () => {
    // Create prerequisite data
    const clientResult = await db.insert(clientsTable)
      .values(testClient)
      .returning()
      .execute();
    
    const jobResult = await db.insert(jobsTable)
      .values({
        ...testJob,
        client_id: clientResult[0].id,
        estimated_cost: testJob.estimated_cost?.toString()
      })
      .returning()
      .execute();

    // Create offer
    await db.insert(offersTable)
      .values({
        ...testOffer,
        job_id: jobResult[0].id,
        offer_number: 'OFFER-2024-001',
        subtotal: testOffer.subtotal.toString(),
        tax_rate: testOffer.tax_rate.toString(),
        tax_amount: testOffer.tax_amount.toString(),
        total_amount: testOffer.total_amount.toString()
      })
      .execute();

    // Filter by non-existent job_id
    const offers = await getOffers(99999);
    expect(offers).toHaveLength(0);
  });

  it('should handle offers with different statuses and dates', async () => {
    // Create prerequisite data
    const clientResult = await db.insert(clientsTable)
      .values(testClient)
      .returning()
      .execute();
    
    const jobResult = await db.insert(jobsTable)
      .values({
        ...testJob,
        client_id: clientResult[0].id,
        estimated_cost: testJob.estimated_cost?.toString()
      })
      .returning()
      .execute();

    const sentDate = new Date('2024-01-15');
    const acceptedDate = new Date('2024-01-20');

    // Create offer with sent status and dates
    await db.insert(offersTable)
      .values({
        ...testOffer,
        job_id: jobResult[0].id,
        offer_number: 'OFFER-2024-001',
        status: 'accepted',
        sent_date: sentDate,
        accepted_date: acceptedDate,
        subtotal: testOffer.subtotal.toString(),
        tax_rate: testOffer.tax_rate.toString(),
        tax_amount: testOffer.tax_amount.toString(),
        total_amount: testOffer.total_amount.toString()
      })
      .execute();

    const offers = await getOffers();

    expect(offers).toHaveLength(1);
    expect(offers[0].status).toBe('accepted');
    expect(offers[0].sent_date).toEqual(sentDate);
    expect(offers[0].accepted_date).toEqual(acceptedDate);
  });

  it('should handle offers with zero tax rate', async () => {
    // Create prerequisite data
    const clientResult = await db.insert(clientsTable)
      .values(testClient)
      .returning()
      .execute();
    
    const jobResult = await db.insert(jobsTable)
      .values({
        ...testJob,
        client_id: clientResult[0].id,
        estimated_cost: testJob.estimated_cost?.toString()
      })
      .returning()
      .execute();

    // Create offer with zero tax
    const zeroTaxOffer = {
      ...testOffer,
      job_id: jobResult[0].id,
      offer_number: 'OFFER-2024-001',
      tax_rate: 0,
      tax_amount: 0,
      total_amount: testOffer.subtotal
    };

    await db.insert(offersTable)
      .values({
        ...zeroTaxOffer,
        subtotal: zeroTaxOffer.subtotal.toString(),
        tax_rate: zeroTaxOffer.tax_rate.toString(),
        tax_amount: zeroTaxOffer.tax_amount.toString(),
        total_amount: zeroTaxOffer.total_amount.toString()
      })
      .execute();

    const offers = await getOffers();

    expect(offers).toHaveLength(1);
    expect(offers[0].tax_rate).toBe(0);
    expect(offers[0].tax_amount).toBe(0);
    expect(offers[0].total_amount).toBe(testOffer.subtotal);
  });

  it('should handle offers with nullable fields', async () => {
    // Create prerequisite data
    const clientResult = await db.insert(clientsTable)
      .values(testClient)
      .returning()
      .execute();
    
    const jobResult = await db.insert(jobsTable)
      .values({
        ...testJob,
        client_id: clientResult[0].id,
        estimated_cost: testJob.estimated_cost?.toString()
      })
      .returning()
      .execute();

    // Create offer with null values
    await db.insert(offersTable)
      .values({
        job_id: jobResult[0].id,
        offer_number: 'OFFER-2024-001',
        title: 'Basic Offer',
        description: 'Simple offer with minimal data',
        line_items: [{ description: 'Basic service', quantity: 1, unit_price: 100, total: 100 }],
        subtotal: '100.00',
        tax_rate: '0',
        tax_amount: '0',
        total_amount: '100.00',
        valid_until: new Date('2024-03-15'),
        status: 'draft',
        sent_date: null,
        accepted_date: null,
        notes: null
      })
      .execute();

    const offers = await getOffers();

    expect(offers).toHaveLength(1);
    expect(offers[0].sent_date).toBeNull();
    expect(offers[0].accepted_date).toBeNull();
    expect(offers[0].notes).toBeNull();
  });
});