import { db } from '../db';
import { offersTable } from '../db/schema';
import { type CreateOfferInput, type Offer } from '../schema';

export const createOffer = async (input: CreateOfferInput): Promise<Offer> => {
  try {
    // Generate unique offer number with timestamp
    const offerNumber = `OFF-${Date.now()}`;

    // Insert offer record
    const result = await db.insert(offersTable)
      .values({
        job_id: input.job_id,
        offer_number: offerNumber,
        title: input.title,
        description: input.description,
        line_items: input.line_items,
        subtotal: input.subtotal.toString(), // Convert number to string for numeric column
        tax_rate: input.tax_rate.toString(), // Convert number to string for numeric column
        tax_amount: input.tax_amount.toString(), // Convert number to string for numeric column
        total_amount: input.total_amount.toString(), // Convert number to string for numeric column
        valid_until: input.valid_until,
        notes: input.notes
      })
      .returning()
      .execute();

    // Convert numeric fields back to numbers before returning
    const offer = result[0];
    return {
      ...offer,
      subtotal: parseFloat(offer.subtotal), // Convert string back to number
      tax_rate: parseFloat(offer.tax_rate), // Convert string back to number
      tax_amount: parseFloat(offer.tax_amount), // Convert string back to number
      total_amount: parseFloat(offer.total_amount) // Convert string back to number
    };
  } catch (error) {
    console.error('Offer creation failed:', error);
    throw error;
  }
};