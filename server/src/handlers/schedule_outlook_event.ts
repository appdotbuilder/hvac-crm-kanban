import { db } from '../db';
import { jobsTable } from '../db/schema';
import { eq } from 'drizzle-orm';

export interface OutlookEventInput {
  jobId: number;
  subject: string;
  start: Date;
  end: Date;
  location?: string;
  attendees?: string[];
  description?: string;
}

export interface OutlookEvent {
  id: string;
  subject: string;
  start: Date;
  end: Date;
  location?: string;
  attendees: string[];
  description?: string;
}

// Mock Microsoft Graph API client for demonstration
// In production, this would be replaced with actual Microsoft Graph SDK
class MockGraphAPIClient {
  private events: Map<string, OutlookEvent> = new Map();
  private nextId = 1;

  async createEvent(event: Omit<OutlookEvent, 'id'>): Promise<string> {
    const eventId = `outlook-event-${this.nextId++}`;
    const fullEvent: OutlookEvent = {
      ...event,
      id: eventId,
      attendees: event.attendees || []
    };
    
    this.events.set(eventId, fullEvent);
    
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 100));
    
    return eventId;
  }

  async updateEvent(eventId: string, updates: Partial<Omit<OutlookEvent, 'id'>>): Promise<void> {
    const existingEvent = this.events.get(eventId);
    if (!existingEvent) {
      throw new Error(`Event with ID ${eventId} not found`);
    }

    const updatedEvent: OutlookEvent = {
      ...existingEvent,
      ...updates
    };

    this.events.set(eventId, updatedEvent);
    
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 100));
  }

  async deleteEvent(eventId: string): Promise<void> {
    if (!this.events.has(eventId)) {
      throw new Error(`Event with ID ${eventId} not found`);
    }

    this.events.delete(eventId);
    
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 100));
  }

  async getEvent(eventId: string): Promise<OutlookEvent | null> {
    return this.events.get(eventId) || null;
  }
}

// Singleton instance for mock client
const graphClient = new MockGraphAPIClient();

export async function scheduleOutlookEvent(input: OutlookEventInput): Promise<string> {
  try {
    // Validate that the job exists
    const jobs = await db.select()
      .from(jobsTable)
      .where(eq(jobsTable.id, input.jobId))
      .execute();

    if (jobs.length === 0) {
      throw new Error(`Job with ID ${input.jobId} not found`);
    }

    const job = jobs[0];

    // Prepare event data for Microsoft Graph API
    const eventData = {
      subject: input.subject,
      start: input.start,
      end: input.end,
      location: input.location,
      attendees: input.attendees || [],
      description: input.description || `HVAC ${job.job_type} job: ${job.title}`
    };

    // Create event via Microsoft Graph API
    const eventId = await graphClient.createEvent(eventData);

    // Update job record with the Outlook event ID
    await db.update(jobsTable)
      .set({
        outlook_event_id: eventId,
        scheduled_date: input.start,
        updated_at: new Date()
      })
      .where(eq(jobsTable.id, input.jobId))
      .execute();

    return eventId;
  } catch (error) {
    console.error('Failed to schedule Outlook event:', error);
    throw error;
  }
}

export async function updateOutlookEvent(eventId: string, input: Partial<OutlookEventInput>): Promise<void> {
  try {
    // Prepare update data (exclude jobId from updates)
    const { jobId, ...updateData } = input;
    
    if (Object.keys(updateData).length === 0) {
      return; // No updates to make
    }

    // Update event via Microsoft Graph API
    await graphClient.updateEvent(eventId, updateData);

    // If jobId is provided and start date is updated, update the job record too
    if (jobId && updateData.start) {
      await db.update(jobsTable)
        .set({
          scheduled_date: updateData.start,
          updated_at: new Date()
        })
        .where(eq(jobsTable.id, jobId))
        .execute();
    }
  } catch (error) {
    console.error('Failed to update Outlook event:', error);
    throw error;
  }
}

export async function deleteOutlookEvent(eventId: string): Promise<void> {
  try {
    // Delete event via Microsoft Graph API
    await graphClient.deleteEvent(eventId);

    // Remove event ID from any associated job records
    await db.update(jobsTable)
      .set({
        outlook_event_id: null,
        updated_at: new Date()
      })
      .where(eq(jobsTable.outlook_event_id, eventId))
      .execute();
  } catch (error) {
    console.error('Failed to delete Outlook event:', error);
    throw error;
  }
}

// Helper function to get event details (useful for testing and debugging)
export async function getOutlookEvent(eventId: string): Promise<OutlookEvent | null> {
  try {
    return await graphClient.getEvent(eventId);
  } catch (error) {
    console.error('Failed to get Outlook event:', error);
    throw error;
  }
}