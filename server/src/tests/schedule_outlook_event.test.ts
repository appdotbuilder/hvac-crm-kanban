import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { clientsTable, jobsTable } from '../db/schema';
import { eq } from 'drizzle-orm';
import { 
  scheduleOutlookEvent, 
  updateOutlookEvent, 
  deleteOutlookEvent, 
  getOutlookEvent,
  type OutlookEventInput 
} from '../handlers/schedule_outlook_event';

describe('scheduleOutlookEvent', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  let testClientId: number;
  let testJobId: number;

  beforeEach(async () => {
    // Create test client
    const clients = await db.insert(clientsTable)
      .values({
        name: 'Test Client',
        email: 'test@example.com',
        phone: '555-0123',
        address: '123 Test St'
      })
      .returning()
      .execute();
    testClientId = clients[0].id;

    // Create test job
    const jobs = await db.insert(jobsTable)
      .values({
        client_id: testClientId,
        title: 'HVAC Installation',
        description: 'Install new AC unit',
        job_type: 'installation',
        stage: 'scheduled',
        priority: 2
      })
      .returning()
      .execute();
    testJobId = jobs[0].id;
  });

  it('should schedule an Outlook event and update job record', async () => {
    const eventInput: OutlookEventInput = {
      jobId: testJobId,
      subject: 'HVAC Installation Appointment',
      start: new Date('2024-03-15T09:00:00Z'),
      end: new Date('2024-03-15T17:00:00Z'),
      location: '123 Test St',
      attendees: ['technician@company.com', 'client@example.com'],
      description: 'Installation of new AC unit'
    };

    const eventId = await scheduleOutlookEvent(eventInput);

    // Verify event ID is returned
    expect(eventId).toBeDefined();
    expect(typeof eventId).toBe('string');
    expect(eventId).toMatch(/^outlook-event-\d+$/);

    // Verify job record was updated
    const jobs = await db.select()
      .from(jobsTable)
      .where(eq(jobsTable.id, testJobId))
      .execute();

    expect(jobs).toHaveLength(1);
    expect(jobs[0].outlook_event_id).toBe(eventId);
    expect(jobs[0].scheduled_date).toEqual(eventInput.start);
    expect(jobs[0].updated_at).toBeInstanceOf(Date);

    // Verify event was created in mock API
    const createdEvent = await getOutlookEvent(eventId);
    expect(createdEvent).not.toBeNull();
    if (createdEvent) {
      expect(createdEvent.subject).toBe(eventInput.subject);
      expect(createdEvent.start).toEqual(eventInput.start);
      expect(createdEvent.end).toEqual(eventInput.end);
      expect(createdEvent.location).toBe(eventInput.location!);
      expect(createdEvent.attendees).toEqual(eventInput.attendees!);
      expect(createdEvent.description).toBe(eventInput.description!);
    }
  });

  it('should create event with minimal required fields', async () => {
    const eventInput: OutlookEventInput = {
      jobId: testJobId,
      subject: 'Simple Appointment',
      start: new Date('2024-03-20T10:00:00Z'),
      end: new Date('2024-03-20T12:00:00Z')
    };

    const eventId = await scheduleOutlookEvent(eventInput);

    expect(eventId).toBeDefined();
    
    const createdEvent = await getOutlookEvent(eventId);
    expect(createdEvent).not.toBeNull();
    if (createdEvent) {
      expect(createdEvent.subject).toBe('Simple Appointment');
      expect(createdEvent.attendees).toEqual([]);
      expect(createdEvent.description).toBe('HVAC installation job: HVAC Installation');
      expect(createdEvent.location).toBeUndefined();
    }
  });

  it('should throw error for non-existent job', async () => {
    const eventInput: OutlookEventInput = {
      jobId: 999999,
      subject: 'Invalid Job Appointment',
      start: new Date('2024-03-15T09:00:00Z'),
      end: new Date('2024-03-15T17:00:00Z')
    };

    expect(scheduleOutlookEvent(eventInput)).rejects.toThrow(/Job with ID 999999 not found/i);
  });

  it('should handle date validation correctly', async () => {
    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + 7);
    const endDate = new Date(futureDate);
    endDate.setHours(endDate.getHours() + 2);

    const eventInput: OutlookEventInput = {
      jobId: testJobId,
      subject: 'Future Appointment',
      start: futureDate,
      end: endDate,
      location: 'Customer Site'
    };

    const eventId = await scheduleOutlookEvent(eventInput);
    
    expect(eventId).toBeDefined();
    
    const createdEvent = await getOutlookEvent(eventId);
    expect(createdEvent).not.toBeNull();
    if (createdEvent) {
      expect(createdEvent.start).toEqual(futureDate);
      expect(createdEvent.end).toEqual(endDate);
    }
  });
});

describe('updateOutlookEvent', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  let testClientId: number;
  let testJobId: number;
  let testEventId: string;

  beforeEach(async () => {
    // Create test data
    const clients = await db.insert(clientsTable)
      .values({
        name: 'Update Test Client',
        email: 'update@example.com'
      })
      .returning()
      .execute();
    testClientId = clients[0].id;

    const jobs = await db.insert(jobsTable)
      .values({
        client_id: testClientId,
        title: 'Maintenance Job',
        job_type: 'maintenance',
        stage: 'scheduled'
      })
      .returning()
      .execute();
    testJobId = jobs[0].id;

    // Schedule initial event
    const eventInput: OutlookEventInput = {
      jobId: testJobId,
      subject: 'Initial Appointment',
      start: new Date('2024-03-15T09:00:00Z'),
      end: new Date('2024-03-15T17:00:00Z'),
      location: 'Original Location'
    };
    testEventId = await scheduleOutlookEvent(eventInput);
  });

  it('should update event subject and location', async () => {
    await updateOutlookEvent(testEventId, {
      subject: 'Updated Appointment Title',
      location: 'New Location Address'
    });

    const updatedEvent = await getOutlookEvent(testEventId);
    expect(updatedEvent).not.toBeNull();
    if (updatedEvent) {
      expect(updatedEvent.subject).toBe('Updated Appointment Title');
      expect(updatedEvent.location).toBe('New Location Address');
      expect(updatedEvent.start).toEqual(new Date('2024-03-15T09:00:00Z'));
      expect(updatedEvent.end).toEqual(new Date('2024-03-15T17:00:00Z'));
    }
  });

  it('should update event time and sync with job record', async () => {
    const newStartTime = new Date('2024-03-16T10:00:00Z');
    const newEndTime = new Date('2024-03-16T18:00:00Z');

    await updateOutlookEvent(testEventId, {
      jobId: testJobId,
      start: newStartTime,
      end: newEndTime
    });

    const updatedEvent = await getOutlookEvent(testEventId);
    expect(updatedEvent).not.toBeNull();
    if (updatedEvent) {
      expect(updatedEvent.start).toEqual(newStartTime);
      expect(updatedEvent.end).toEqual(newEndTime);
    }

    // Verify job record was updated
    const jobs = await db.select()
      .from(jobsTable)
      .where(eq(jobsTable.id, testJobId))
      .execute();

    expect(jobs[0].scheduled_date).toEqual(newStartTime);
  });

  it('should update attendees list', async () => {
    const newAttendees = ['tech1@company.com', 'tech2@company.com', 'supervisor@company.com'];

    await updateOutlookEvent(testEventId, {
      attendees: newAttendees
    });

    const updatedEvent = await getOutlookEvent(testEventId);
    expect(updatedEvent).not.toBeNull();
    if (updatedEvent) {
      expect(updatedEvent.attendees).toEqual(newAttendees);
    }
  });

  it('should handle empty updates gracefully', async () => {
    const originalEvent = await getOutlookEvent(testEventId);
    
    await updateOutlookEvent(testEventId, {});
    
    const unchangedEvent = await getOutlookEvent(testEventId);
    expect(unchangedEvent).toEqual(originalEvent);
  });

  it('should throw error for non-existent event', async () => {
    expect(updateOutlookEvent('non-existent-event', {
      subject: 'Updated Title'
    })).rejects.toThrow(/Event with ID non-existent-event not found/i);
  });
});

describe('deleteOutlookEvent', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  let testClientId: number;
  let testJobId: number;
  let testEventId: string;

  beforeEach(async () => {
    // Create test data
    const clients = await db.insert(clientsTable)
      .values({
        name: 'Delete Test Client',
        email: 'delete@example.com'
      })
      .returning()
      .execute();
    testClientId = clients[0].id;

    const jobs = await db.insert(jobsTable)
      .values({
        client_id: testClientId,
        title: 'Delete Test Job',
        job_type: 'repair',
        stage: 'scheduled'
      })
      .returning()
      .execute();
    testJobId = jobs[0].id;

    // Schedule event to delete
    const eventInput: OutlookEventInput = {
      jobId: testJobId,
      subject: 'Event to Delete',
      start: new Date('2024-03-15T09:00:00Z'),
      end: new Date('2024-03-15T17:00:00Z')
    };
    testEventId = await scheduleOutlookEvent(eventInput);
  });

  it('should delete event and clear job reference', async () => {
    // Verify event exists before deletion
    const eventBeforeDelete = await getOutlookEvent(testEventId);
    expect(eventBeforeDelete).toBeDefined();

    // Verify job has event ID
    let jobs = await db.select()
      .from(jobsTable)
      .where(eq(jobsTable.id, testJobId))
      .execute();
    expect(jobs[0].outlook_event_id).toBe(testEventId);

    // Delete the event
    await deleteOutlookEvent(testEventId);

    // Verify event was deleted
    const eventAfterDelete = await getOutlookEvent(testEventId);
    expect(eventAfterDelete).toBeNull();

    // Verify job record was updated
    jobs = await db.select()
      .from(jobsTable)
      .where(eq(jobsTable.id, testJobId))
      .execute();
    expect(jobs[0].outlook_event_id).toBeNull();
    expect(jobs[0].updated_at).toBeInstanceOf(Date);
  });

  it('should handle deletion of multiple jobs with same event ID', async () => {
    // Create another job with same event ID (edge case)
    const jobs2 = await db.insert(jobsTable)
      .values({
        client_id: testClientId,
        title: 'Second Job',
        job_type: 'inspection',
        stage: 'scheduled'
      })
      .returning()
      .execute();

    // Manually set same event ID for second job
    await db.update(jobsTable)
      .set({ outlook_event_id: testEventId })
      .where(eq(jobsTable.id, jobs2[0].id))
      .execute();

    await deleteOutlookEvent(testEventId);

    // Verify both job records were updated
    const allJobs = await db.select()
      .from(jobsTable)
      .where(eq(jobsTable.client_id, testClientId))
      .execute();

    allJobs.forEach(job => {
      expect(job.outlook_event_id).toBeNull();
    });
  });

  it('should throw error for non-existent event', async () => {
    expect(deleteOutlookEvent('non-existent-event')).rejects.toThrow(/Event with ID non-existent-event not found/i);
  });
});

describe('getOutlookEvent', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return null for non-existent event', async () => {
    const result = await getOutlookEvent('non-existent-event');
    expect(result).toBeNull();
  });

  it('should retrieve existing event details', async () => {
    // Create test job and event
    const clients = await db.insert(clientsTable)
      .values({ name: 'Get Test Client', email: 'get@example.com' })
      .returning()
      .execute();

    const jobs = await db.insert(jobsTable)
      .values({
        client_id: clients[0].id,
        title: 'Get Test Job',
        job_type: 'consultation',
        stage: 'scheduled'
      })
      .returning()
      .execute();

    const eventInput: OutlookEventInput = {
      jobId: jobs[0].id,
      subject: 'Consultation Appointment',
      start: new Date('2024-04-01T14:00:00Z'),
      end: new Date('2024-04-01T16:00:00Z'),
      location: 'Client Office',
      attendees: ['consultant@company.com'],
      description: 'HVAC consultation meeting'
    };

    const eventId = await scheduleOutlookEvent(eventInput);
    const retrievedEvent = await getOutlookEvent(eventId);

    expect(retrievedEvent).not.toBeNull();
    if (retrievedEvent) {
      expect(retrievedEvent.id).toBe(eventId);
      expect(retrievedEvent.subject).toBe('Consultation Appointment');
      expect(retrievedEvent.start).toEqual(new Date('2024-04-01T14:00:00Z'));
      expect(retrievedEvent.end).toEqual(new Date('2024-04-01T16:00:00Z'));
      expect(retrievedEvent.location).toBe('Client Office');
      expect(retrievedEvent.attendees).toEqual(['consultant@company.com']);
      expect(retrievedEvent.description).toBe('HVAC consultation meeting');
    }
  });
});