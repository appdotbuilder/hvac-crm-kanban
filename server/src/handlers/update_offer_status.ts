import { db } from '../db';
import { offersTable } from '../db/schema';
import { type Offer } from '../schema';
import { eq } from 'drizzle-orm';

export const updateOfferStatus = async (
  id: number, 
  status: 'draft' | 'sent' | 'accepted' | 'rejected' | 'expired'
): Promise<Offer> => {
  try {
    // Prepare update data with status-specific timestamps
    const updateData: any = {
      status,
      updated_at: new Date()
    };

    // Set sent_date when status changes to 'sent'
    if (status === 'sent') {
      updateData.sent_date = new Date();
    }

    // Set accepted_date when status changes to 'accepted'
    if (status === 'accepted') {
      updateData.accepted_date = new Date();
    }

    // Update the offer
    const result = await db.update(offersTable)
      .set(updateData)
      .where(eq(offersTable.id, id))
      .returning()
      .execute();

    if (result.length === 0) {
      throw new Error(`Offer with id ${id} not found`);
    }

    // Convert numeric fields back to numbers before returning
    const offer = result[0];
    return {
      ...offer,
      subtotal: parseFloat(offer.subtotal),
      tax_rate: parseFloat(offer.tax_rate),
      tax_amount: parseFloat(offer.tax_amount),
      total_amount: parseFloat(offer.total_amount)
    };
  } catch (error) {
    console.error('Offer status update failed:', error);
    throw error;
  }
};