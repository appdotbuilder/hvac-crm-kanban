import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { clientsTable, jobsTable, offersTable } from '../db/schema';
import { updateOfferStatus } from '../handlers/update_offer_status';
import { eq } from 'drizzle-orm';

describe('updateOfferStatus', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  let testClientId: number;
  let testJobId: number;
  let testOfferId: number;

  beforeEach(async () => {
    // Create prerequisite data
    const clientResult = await db.insert(clientsTable)
      .values({
        name: 'Test Client',
        email: 'client@test.com',
        phone: '555-0123'
      })
      .returning()
      .execute();
    testClientId = clientResult[0].id;

    const jobResult = await db.insert(jobsTable)
      .values({
        client_id: testClientId,
        title: 'Test Job',
        job_type: 'installation',
        stage: 'new_inquiry'
      })
      .returning()
      .execute();
    testJobId = jobResult[0].id;

    const offerResult = await db.insert(offersTable)
      .values({
        job_id: testJobId,
        offer_number: 'OFF-2024-001',
        title: 'Test Offer',
        description: 'Test offer description',
        line_items: [{
          description: 'Installation service',
          quantity: 1,
          unit_price: 1000,
          total: 1000
        }],
        subtotal: '1000.00',
        tax_rate: '0.0875',
        tax_amount: '87.50',
        total_amount: '1087.50',
        valid_until: new Date('2024-12-31'),
        status: 'draft'
      })
      .returning()
      .execute();
    testOfferId = offerResult[0].id;
  });

  it('should update offer status to sent with sent_date', async () => {
    const result = await updateOfferStatus(testOfferId, 'sent');

    // Verify return value
    expect(result.id).toEqual(testOfferId);
    expect(result.status).toEqual('sent');
    expect(result.sent_date).toBeInstanceOf(Date);
    expect(result.accepted_date).toBeNull();
    expect(result.updated_at).toBeInstanceOf(Date);

    // Verify database update
    const offers = await db.select()
      .from(offersTable)
      .where(eq(offersTable.id, testOfferId))
      .execute();

    expect(offers).toHaveLength(1);
    expect(offers[0].status).toEqual('sent');
    expect(offers[0].sent_date).toBeInstanceOf(Date);
    expect(offers[0].accepted_date).toBeNull();
  });

  it('should update offer status to accepted with accepted_date', async () => {
    const result = await updateOfferStatus(testOfferId, 'accepted');

    // Verify return value
    expect(result.id).toEqual(testOfferId);
    expect(result.status).toEqual('accepted');
    expect(result.accepted_date).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);

    // Verify database update
    const offers = await db.select()
      .from(offersTable)
      .where(eq(offersTable.id, testOfferId))
      .execute();

    expect(offers).toHaveLength(1);
    expect(offers[0].status).toEqual('accepted');
    expect(offers[0].accepted_date).toBeInstanceOf(Date);
  });

  it('should update offer status to rejected without special dates', async () => {
    const result = await updateOfferStatus(testOfferId, 'rejected');

    // Verify return value
    expect(result.id).toEqual(testOfferId);
    expect(result.status).toEqual('rejected');
    expect(result.updated_at).toBeInstanceOf(Date);

    // Verify database update
    const offers = await db.select()
      .from(offersTable)
      .where(eq(offersTable.id, testOfferId))
      .execute();

    expect(offers).toHaveLength(1);
    expect(offers[0].status).toEqual('rejected');
  });

  it('should update offer status to expired without special dates', async () => {
    const result = await updateOfferStatus(testOfferId, 'expired');

    // Verify return value
    expect(result.id).toEqual(testOfferId);
    expect(result.status).toEqual('expired');
    expect(result.updated_at).toBeInstanceOf(Date);

    // Verify database update
    const offers = await db.select()
      .from(offersTable)
      .where(eq(offersTable.id, testOfferId))
      .execute();

    expect(offers).toHaveLength(1);
    expect(offers[0].status).toEqual('expired');
  });

  it('should update offer status from sent back to draft', async () => {
    // First set to sent
    await updateOfferStatus(testOfferId, 'sent');
    
    // Then update back to draft
    const result = await updateOfferStatus(testOfferId, 'draft');

    // Verify return value
    expect(result.id).toEqual(testOfferId);
    expect(result.status).toEqual('draft');
    expect(result.updated_at).toBeInstanceOf(Date);

    // Verify database update
    const offers = await db.select()
      .from(offersTable)
      .where(eq(offersTable.id, testOfferId))
      .execute();

    expect(offers).toHaveLength(1);
    expect(offers[0].status).toEqual('draft');
    // sent_date should still be there from previous update
    expect(offers[0].sent_date).toBeInstanceOf(Date);
  });

  it('should preserve numeric field conversions', async () => {
    const result = await updateOfferStatus(testOfferId, 'sent');

    // Verify numeric fields are properly converted
    expect(typeof result.subtotal).toBe('number');
    expect(result.subtotal).toEqual(1000);
    expect(typeof result.tax_rate).toBe('number');
    expect(result.tax_rate).toEqual(0.0875);
    expect(typeof result.tax_amount).toBe('number');
    expect(result.tax_amount).toEqual(87.5);
    expect(typeof result.total_amount).toBe('number');
    expect(result.total_amount).toEqual(1087.5);
  });

  it('should preserve all offer data during status update', async () => {
    const result = await updateOfferStatus(testOfferId, 'accepted');

    // Verify all original data is preserved
    expect(result.job_id).toEqual(testJobId);
    expect(result.offer_number).toEqual('OFF-2024-001');
    expect(result.title).toEqual('Test Offer');
    expect(result.description).toEqual('Test offer description');
    expect(result.line_items).toHaveLength(1);
    expect(result.line_items[0].description).toEqual('Installation service');
    expect(result.line_items[0].quantity).toEqual(1);
    expect(result.line_items[0].unit_price).toEqual(1000);
    expect(result.line_items[0].total).toEqual(1000);
    expect(result.valid_until).toBeInstanceOf(Date);
  });

  it('should throw error for non-existent offer', async () => {
    const nonExistentId = 99999;
    
    await expect(updateOfferStatus(nonExistentId, 'sent'))
      .rejects
      .toThrow(/Offer with id 99999 not found/);
  });
});