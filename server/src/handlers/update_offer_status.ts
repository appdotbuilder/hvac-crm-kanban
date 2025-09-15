import { type Offer } from '../schema';

export async function updateOfferStatus(id: number, status: 'draft' | 'sent' | 'accepted' | 'rejected' | 'expired'): Promise<Offer> {
    // This is a placeholder declaration! Real code should be implemented here.
    // The goal of this handler is updating offer status and handling status change logic.
    // Should set sent_date when status changes to 'sent', accepted_date when 'accepted'.
    return Promise.resolve({
        id: id,
        job_id: 1,
        offer_number: 'OFF-' + id,
        title: 'Updated Offer',
        description: 'Offer description',
        line_items: [],
        subtotal: 0,
        tax_rate: 0,
        tax_amount: 0,
        total_amount: 0,
        valid_until: new Date(),
        status: status,
        sent_date: status === 'sent' ? new Date() : null,
        accepted_date: status === 'accepted' ? new Date() : null,
        notes: null,
        created_at: new Date(),
        updated_at: new Date()
    } as Offer);
}