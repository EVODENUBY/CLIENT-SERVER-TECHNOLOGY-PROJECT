const errorRef = { $ref: '#/components/schemas/ErrorEnvelope' };
const security = [{ cookieAuth: [] }];
const adminOnly = 'Requires an authenticated ADMIN session.';

function jsonContent(schema: unknown) {
  return { 'application/json': { schema } };
}

function errorResponse(description: string) {
  return { description, content: jsonContent(errorRef) };
}

function envelope(data: unknown, list = false) {
  return {
    allOf: [
      { $ref: '#/components/schemas/SuccessEnvelope' },
      {
        type: 'object',
        properties: {
          data: list ? { type: 'array', items: data } : data
        }
      }
    ]
  };
}

const idParam = { $ref: '#/components/parameters/Id' };
const pageParam = { $ref: '#/components/parameters/Page' };
const limitParam = { $ref: '#/components/parameters/Limit' };
const searchParam = { $ref: '#/components/parameters/Search' };

const protectedErrors = {
  401: errorResponse('Authentication required'),
  403: errorResponse('Administrator access required')
};

export const extendedTags = [
  { name: 'Public', description: 'Unauthenticated public website data' },
  { name: 'Schedules', description: 'Weekly collection allocation and publication' },
  { name: 'Residents', description: 'Resident profiles and zone verification' },
  { name: 'Pickups', description: 'Pickup occurrences and manual outcomes' },
  { name: 'Analytics', description: 'Operational metrics and missed-pickup reporting' },
  { name: 'Notifications', description: 'Real-time and inbox notifications' },
  { name: 'Audit', description: 'Administrative action history' }
];

export const extendedParameters = {
  ScheduleStatus: {
    name: 'status',
    in: 'query',
    required: false,
    schema: { type: 'string', enum: ['DRAFT', 'PUBLISHED', 'CANCELLED'] }
  },
  Weekday: {
    name: 'weekday',
    in: 'query',
    required: false,
    schema: {
      type: 'string',
      enum: ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY']
    }
  },
  VerificationStatus: {
    name: 'status',
    in: 'query',
    required: false,
    schema: { type: 'string', enum: ['PENDING', 'VERIFIED', 'REJECTED'] }
  },
  AccountStatus: {
    name: 'accountStatus',
    in: 'query',
    required: false,
    schema: { type: 'string', enum: ['ACTIVE', 'SUSPENDED'] }
  },
  PickupStatus: {
    name: 'status',
    in: 'query',
    required: false,
    schema: { type: 'string', enum: ['PENDING', 'COMPLETED', 'MISSED', 'CANCELLED'] }
  },
  ZoneId: {
    name: 'zoneId',
    in: 'query',
    required: false,
    schema: { type: 'string', pattern: '^[0-9a-fA-F]{24}$' }
  },
  TruckId: {
    name: 'truckId',
    in: 'query',
    required: false,
    schema: { type: 'string', pattern: '^[0-9a-fA-F]{24}$' }
  },
  ScheduleId: {
    name: 'scheduleId',
    in: 'query',
    required: false,
    schema: { type: 'string', pattern: '^[0-9a-fA-F]{24}$' }
  },
  From: {
    name: 'from',
    in: 'query',
    required: false,
    schema: { type: 'string', format: 'date-time' }
  },
  To: {
    name: 'to',
    in: 'query',
    required: false,
    schema: { type: 'string', format: 'date-time' }
  },
  Period: {
    name: 'period',
    in: 'query',
    required: false,
    schema: { type: 'string', enum: ['7d', '30d', '90d'], default: '30d' }
  },
  UnreadOnly: {
    name: 'unreadOnly',
    in: 'query',
    required: false,
    schema: { type: 'string', enum: ['true', 'false'] }
  },
  NotificationCategory: {
    name: 'category',
    in: 'query',
    required: false,
    schema: { type: 'string', enum: ['COLLECTIONS', 'FLEET', 'RESIDENTS', 'SYSTEM'] }
  },
  EntityType: {
    name: 'entityType',
    in: 'query',
    required: false,
    schema: { type: 'string', maxLength: 80 }
  }
};

const timeWindowProperties = {
  startTime: { type: 'string', pattern: '^([01]\\d|2[0-3]):[0-5]\\d$', example: '08:00', nullable: true },
  endTime: { type: 'string', pattern: '^([01]\\d|2[0-3]):[0-5]\\d$', example: '10:00', nullable: true }
};

const timeWindowInputProperties = {
  startTime: { type: 'string', pattern: '^([01]\\d|2[0-3]):[0-5]\\d$', example: '08:00' },
  endTime: { type: 'string', pattern: '^([01]\\d|2[0-3]):[0-5]\\d$', example: '10:00' }
};

const truckIdentityProperties = {
  truckCode: { type: 'string', nullable: true },
  truckRegistrationNumber: { type: 'string', nullable: true },
  truckName: { type: 'string' }
};

export const extendedSchemas = {
  PublicNextPickup: {
    type: 'object',
    properties: {
      zoneId: { type: 'string' },
      zoneName: { type: 'string' },
      nextPickupDate: { type: 'string', format: 'date-time' },
      weekday: { type: 'string' },
      ...timeWindowProperties,
      expectedDeadline: { type: 'string', format: 'date-time', nullable: true },
      ...truckIdentityProperties,
      scheduleId: { type: 'string', nullable: true },
      status: { type: 'string', enum: ['scheduled', 'today', 'ended', 'completed', 'missed', 'cancelled'] }
    }
  },
  PublicOverview: envelope({
    type: 'object',
    properties: {
      stats: {
        type: 'object',
        properties: {
          activeZones: { type: 'integer' },
          publishedSchedules: { type: 'integer' },
          activeTrucks: { type: 'integer' },
          scheduledPickups: { type: 'integer' },
          registeredResidents: { type: 'integer' }
        }
      },
      zones: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            name: { type: 'string' },
            description: { type: 'string', nullable: true },
            addressLabel: { type: 'string', nullable: true },
            isActive: { type: 'boolean' },
            createdAt: { type: 'string', format: 'date-time' },
            updatedAt: { type: 'string', format: 'date-time' },
            nextPickup: {
              allOf: [{ $ref: '#/components/schemas/PublicNextPickup' }],
              nullable: true
            }
          }
        }
      },
      nextPickup: {
        allOf: [{ $ref: '#/components/schemas/PublicNextPickup' }],
        nullable: true
      }
    }
  }),
  Schedule: {
    type: 'object',
    properties: {
      id: { type: 'string' },
      zoneId: { type: 'string' },
      zoneName: { type: 'string' },
      truckId: { type: 'string' },
      ...truckIdentityProperties,
      weekday: {
        type: 'string',
        enum: ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY']
      },
      ...timeWindowProperties,
      status: { type: 'string', enum: ['DRAFT', 'PUBLISHED', 'CANCELLED'] },
      createdBy: { type: 'string' },
      updatedBy: { type: 'string', nullable: true },
      createdAt: { type: 'string', format: 'date-time' },
      updatedAt: { type: 'string', format: 'date-time' }
    }
  },
  ScheduleInput: {
    type: 'object',
    required: ['zoneId', 'truckId', 'weekday', 'startTime', 'endTime'],
    properties: {
      zoneId: { type: 'string', pattern: '^[0-9a-fA-F]{24}$' },
      truckId: { type: 'string', pattern: '^[0-9a-fA-F]{24}$' },
      weekday: {
        type: 'string',
        enum: ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY']
      },
      ...timeWindowInputProperties
    }
  },
  SchedulePatchInput: {
    type: 'object',
    minProperties: 1,
    properties: {
      zoneId: { type: 'string', pattern: '^[0-9a-fA-F]{24}$' },
      truckId: { type: 'string', pattern: '^[0-9a-fA-F]{24}$' },
      weekday: {
        type: 'string',
        enum: ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY']
      },
      ...timeWindowInputProperties
    }
  },
  ScheduleEnvelope: envelope({ $ref: '#/components/schemas/Schedule' }),
  ScheduleList: envelope({ $ref: '#/components/schemas/Schedule' }, true),
  Resident: {
    type: 'object',
    properties: {
      id: { type: 'string' },
      userId: { type: 'string' },
      fullName: { type: 'string' },
      email: { type: 'string', format: 'email' },
      accountStatus: { type: 'string', enum: ['ACTIVE', 'SUSPENDED'] },
      district: { type: 'string', nullable: true },
      sector: { type: 'string', nullable: true },
      cell: { type: 'string', nullable: true },
      street: { type: 'string', nullable: true },
      landmark: { type: 'string', nullable: true },
      requestedZoneId: { type: 'string', nullable: true },
      requestedZoneName: { type: 'string', nullable: true },
      verifiedZoneId: { type: 'string', nullable: true },
      verifiedZoneName: { type: 'string', nullable: true },
      zoneName: { type: 'string' },
      verificationStatus: { type: 'string', enum: ['PENDING', 'VERIFIED', 'REJECTED'] },
      verificationNote: { type: 'string', nullable: true },
      verifiedBy: { type: 'string', nullable: true },
      verifiedAt: { type: 'string', format: 'date-time', nullable: true },
      joined: { type: 'string', format: 'date-time' },
      createdAt: { type: 'string', format: 'date-time' },
      updatedAt: { type: 'string', format: 'date-time' }
    }
  },
  ResidentEnvelope: envelope({ $ref: '#/components/schemas/Resident' }),
  ResidentList: envelope({ $ref: '#/components/schemas/Resident' }, true),
  OwnResidentPatchInput: {
    type: 'object',
    minProperties: 1,
    properties: {
      zoneId: { type: 'string', pattern: '^[0-9a-fA-F]{24}$', nullable: true },
      fullName: { type: 'string', minLength: 2, maxLength: 100 },
      email: { type: 'string', format: 'email' },
      district: { type: 'string', minLength: 1, maxLength: 100 },
      sector: { type: 'string', minLength: 1, maxLength: 100 },
      cell: { type: 'string', minLength: 1, maxLength: 100 },
      street: { type: 'string', minLength: 1, maxLength: 160 },
      landmark: { type: 'string', maxLength: 160, nullable: true }
    }
  },
  ResidentVerificationInput: {
    type: 'object',
    required: ['status'],
    properties: {
      status: { type: 'string', enum: ['VERIFIED', 'REJECTED'] },
      zoneId: { type: 'string', pattern: '^[0-9a-fA-F]{24}$' },
      note: { type: 'string', maxLength: 500, nullable: true }
    }
  },
  ResidentAccountStatusInput: {
    type: 'object',
    required: ['accountStatus'],
    properties: {
      accountStatus: { type: 'string', enum: ['ACTIVE', 'SUSPENDED'] }
    }
  },
  Pickup: {
    type: 'object',
    properties: {
      id: { type: 'string' },
      scheduleId: { type: 'string' },
      zoneId: { type: 'string' },
      zoneName: { type: 'string' },
      truckId: { type: 'string' },
      ...truckIdentityProperties,
      scheduledDate: { type: 'string', format: 'date-time' },
      ...timeWindowProperties,
      expectedDeadline: { type: 'string', format: 'date-time', nullable: true },
      weekday: { type: 'string', nullable: true },
      status: { type: 'string', enum: ['PENDING', 'COMPLETED', 'MISSED', 'CANCELLED'] },
      completedAt: { type: 'string', format: 'date-time', nullable: true },
      statusReason: { type: 'string', nullable: true },
      recordedBy: { type: 'string', nullable: true },
      createdAt: { type: 'string', format: 'date-time' },
      updatedAt: { type: 'string', format: 'date-time' }
    }
  },
  PickupEnvelope: envelope({ $ref: '#/components/schemas/Pickup' }),
  PickupList: envelope({ $ref: '#/components/schemas/Pickup' }, true),
  PickupStatusInput: {
    type: 'object',
    required: ['status'],
    properties: {
      status: { type: 'string', enum: ['PENDING', 'COMPLETED', 'MISSED', 'CANCELLED'] },
      reason: { type: 'string', maxLength: 500, nullable: true }
    }
  },
  PickupGenerationInput: {
    type: 'object',
    properties: {
      days: { type: 'integer', minimum: 1, maximum: 365 }
    }
  },
  PickupGenerationResult: envelope({
    type: 'object',
    properties: { generated: { type: 'integer', example: 24 } }
  }),
  AnalyticsSummary: envelope({
    type: 'object',
    properties: {
      range: {
        type: 'object',
        properties: {
          from: { type: 'string', format: 'date-time' },
          to: { type: 'string', format: 'date-time' }
        }
      },
      totals: {
        type: 'object',
        properties: {
          total: { type: 'integer' },
          completed: { type: 'integer' },
          missed: { type: 'integer' },
          pending: { type: 'integer' },
          cancelled: { type: 'integer' },
          missedRate: { type: 'number' },
          previousMissedRate: { type: 'number' },
          trend: { type: 'number' }
        }
      },
      chart: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            label: { type: 'string' },
            completed: { type: 'integer' },
            missed: { type: 'integer' },
            pending: { type: 'integer' }
          }
        }
      },
      zones: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            name: { type: 'string' },
            total: { type: 'integer' },
            completed: { type: 'integer' },
            missed: { type: 'integer' },
            pending: { type: 'integer' },
            rate: { type: 'number' },
            trend: { type: 'number' }
          }
        }
      }
    }
  }),
  MissedPickupsReport: envelope({
    type: 'object',
    properties: {
      range: { type: 'object' },
      totals: { type: 'object' },
      byZone: { type: 'array', items: { type: 'object' } },
      byDate: { type: 'array', items: { type: 'object' } }
    }
  }),
  NextPickup: envelope({
    type: 'object',
    properties: {
      zoneId: { type: 'string' },
      zoneName: { type: 'string' },
      nextPickupDate: { type: 'string', format: 'date-time' },
      weekday: { type: 'string' },
      ...timeWindowProperties,
      expectedDeadline: { type: 'string', format: 'date-time', nullable: true },
      ...truckIdentityProperties,
      scheduleId: { type: 'string', nullable: true },
      status: { type: 'string', enum: ['scheduled', 'today', 'ended', 'completed', 'missed', 'cancelled'] }
    }
  }),
  Notification: {
    type: 'object',
    properties: {
      id: { type: 'string' },
      userId: { type: 'string' },
      title: { type: 'string' },
      message: { type: 'string' },
      category: { type: 'string', enum: ['COLLECTIONS', 'FLEET', 'RESIDENTS', 'SYSTEM'] },
      read: { type: 'boolean' },
      readAt: { type: 'string', format: 'date-time', nullable: true },
      entityType: { type: 'string', nullable: true },
      entityId: { type: 'string', nullable: true },
      createdAt: { type: 'string', format: 'date-time' },
      updatedAt: { type: 'string', format: 'date-time' }
    }
  },
  NotificationEnvelope: envelope({ $ref: '#/components/schemas/Notification' }),
  NotificationList: envelope({ $ref: '#/components/schemas/Notification' }, true),
  AdminNotification: {
    allOf: [
      { $ref: '#/components/schemas/Notification' },
      {
        type: 'object',
        properties: {
          recipientName: { type: 'string' },
          recipientEmail: { type: 'string', format: 'email' },
          recipientRole: { type: 'string', enum: ['ADMIN', 'RESIDENT'], nullable: true }
        }
      }
    ]
  },
  AdminNotificationList: {
    allOf: [
      { $ref: '#/components/schemas/SuccessEnvelope' },
      {
        type: 'object',
        properties: {
          data: { type: 'array', items: { $ref: '#/components/schemas/AdminNotification' } },
          meta: {
            type: 'object',
            properties: {
              page: { type: 'integer' },
              limit: { type: 'integer' },
              total: { type: 'integer' },
              totalPages: { type: 'integer' },
              unread: { type: 'integer' }
            }
          }
        }
      }
    ]
  },
  NotificationInput: {
    type: 'object',
    required: ['title', 'message', 'category'],
    properties: {
      title: { type: 'string', minLength: 2, maxLength: 160 },
      message: { type: 'string', minLength: 2, maxLength: 1000 },
      category: { type: 'string', enum: ['COLLECTIONS', 'FLEET', 'RESIDENTS', 'SYSTEM'] },
      userId: { type: 'string', pattern: '^[0-9a-fA-F]{24}$' },
      role: { type: 'string', enum: ['ADMIN', 'RESIDENT'] },
      entityType: { type: 'string', maxLength: 80, nullable: true },
      entityId: { type: 'string', pattern: '^[0-9a-fA-F]{24}$', nullable: true }
    },
    description: 'Provide either userId or role.'
  },
  NotificationReadInput: {
    type: 'object',
    required: ['read'],
    properties: { read: { type: 'boolean' } }
  },
  NotificationMarkAllResult: envelope({
    type: 'object',
    properties: { updated: { type: 'integer' } }
  }),
  AuditLog: {
    type: 'object',
    properties: {
      id: { type: 'string' },
      actorUserId: { type: 'string' },
      actorName: { type: 'string' },
      actorEmail: { type: 'string', nullable: true },
      action: { type: 'string' },
      entityType: { type: 'string' },
      entityId: { type: 'string' },
      before: { type: 'object', nullable: true },
      after: { type: 'object', nullable: true },
      createdAt: { type: 'string', format: 'date-time' }
    }
  },
  AuditLogList: envelope({ $ref: '#/components/schemas/AuditLog' }, true)
};

function listParameters(refs: unknown[]) {
  return [searchParam, pageParam, limitParam, ...refs];
}

export const extendedPaths = {
  '/api/v1/public/overview': {
    get: {
      tags: ['Public'],
      summary: 'Get live public website overview',
      description: 'Returns live service counts, active zones, and the next published pickup for use by the public landing pages.',
      responses: {
        200: { description: 'Public overview', content: jsonContent({ $ref: '#/components/schemas/PublicOverview' }) }
      }
    }
  },
  '/api/v1/zones/{id}/next-pickup': {
    get: {
      tags: ['Zones'],
      summary: 'Get the next published pickup for a zone',
      description: 'Calculates the next upcoming published pickup using the configured application timezone.',
      parameters: [idParam],
      responses: {
        200: { description: 'Next pickup', content: jsonContent({ $ref: '#/components/schemas/NextPickup' }) },
        404: errorResponse('Zone or published pickup not found')
      }
    }
  },
  '/api/v1/schedules': {
    get: {
      tags: ['Schedules'],
      summary: 'List published schedules',
      parameters: listParameters([
        { $ref: '#/components/parameters/ZoneId' },
        { $ref: '#/components/parameters/TruckId' },
        { $ref: '#/components/parameters/ScheduleStatus' },
        { $ref: '#/components/parameters/Weekday' }
      ]),
      responses: {
        200: { description: 'Published schedules', content: jsonContent({ $ref: '#/components/schemas/ScheduleList' }) },
        400: errorResponse('Invalid query')
      }
    },
    post: {
      tags: ['Schedules'],
      summary: 'Create a collection schedule',
      description: `Creates a DRAFT schedule and prevents zone/truck weekday conflicts. ${adminOnly}`,
      security,
      requestBody: { required: true, content: jsonContent({ $ref: '#/components/schemas/ScheduleInput' }) },
      responses: {
        201: { description: 'Schedule created', content: jsonContent({ $ref: '#/components/schemas/ScheduleEnvelope' }) },
        400: errorResponse('Invalid zone, truck, or schedule data'),
        ...protectedErrors,
        409: errorResponse('Zone or truck is already allocated on this weekday')
      }
    }
  },
  '/api/v1/schedules/admin/all': {
    get: {
      tags: ['Schedules'],
      summary: 'List all schedules for administration',
      description: adminOnly,
      security,
      parameters: listParameters([
        { $ref: '#/components/parameters/ZoneId' },
        { $ref: '#/components/parameters/TruckId' },
        { $ref: '#/components/parameters/ScheduleStatus' },
        { $ref: '#/components/parameters/Weekday' }
      ]),
      responses: {
        200: { description: 'All schedules', content: jsonContent({ $ref: '#/components/schemas/ScheduleList' }) },
        ...protectedErrors
      }
    }
  },
  '/api/v1/schedules/{id}': {
    get: {
      tags: ['Schedules'],
      summary: 'Get a published schedule',
      parameters: [idParam],
      responses: {
        200: { description: 'Published schedule', content: jsonContent({ $ref: '#/components/schemas/ScheduleEnvelope' }) },
        404: errorResponse('Published schedule not found')
      }
    },
    patch: {
      tags: ['Schedules'],
      summary: 'Update a schedule',
      description: adminOnly,
      security,
      parameters: [idParam],
      requestBody: { required: true, content: jsonContent({ $ref: '#/components/schemas/SchedulePatchInput' }) },
      responses: {
        200: { description: 'Schedule updated', content: jsonContent({ $ref: '#/components/schemas/ScheduleEnvelope' }) },
        400: errorResponse('Invalid schedule data'),
        ...protectedErrors,
        404: errorResponse('Schedule not found'),
        409: errorResponse('Schedule conflict')
      }
    },
    delete: {
      tags: ['Schedules'],
      summary: 'Cancel a schedule',
      description: `Preserves history by setting status to CANCELLED. ${adminOnly}`,
      security,
      parameters: [idParam],
      responses: {
        204: { description: 'Schedule cancelled' },
        ...protectedErrors,
        404: errorResponse('Schedule not found')
      }
    }
  },
  '/api/v1/schedules/{id}/publish': {
    post: {
      tags: ['Schedules'],
      summary: 'Publish a schedule',
      description: `Publishes the schedule, generates pickup occurrences, and notifies verified zone residents. ${adminOnly}`,
      security,
      parameters: [idParam],
      responses: {
        200: { description: 'Schedule published', content: jsonContent({ $ref: '#/components/schemas/ScheduleEnvelope' }) },
        ...protectedErrors,
        404: errorResponse('Schedule not found'),
        409: errorResponse('Cancelled schedules cannot be published')
      }
    }
  },
  '/api/v1/residents/me': {
    get: {
      tags: ['Residents'],
      summary: 'Get own resident profile',
      security,
      responses: {
        200: { description: 'Resident profile', content: jsonContent({ $ref: '#/components/schemas/ResidentEnvelope' }) },
        401: errorResponse('Authentication required'),
        403: errorResponse('Resident access required'),
        404: errorResponse('Resident profile not found')
      }
    },
    patch: {
      tags: ['Residents'],
      summary: 'Update own resident profile',
      description: 'Changing the requested zone resets verification to PENDING and notifies administrators.',
      security,
      requestBody: { required: true, content: jsonContent({ $ref: '#/components/schemas/OwnResidentPatchInput' }) },
      responses: {
        200: { description: 'Profile updated', content: jsonContent({ $ref: '#/components/schemas/ResidentEnvelope' }) },
        400: errorResponse('Invalid profile data'),
        401: errorResponse('Authentication required'),
        403: errorResponse('Resident access required'),
        409: errorResponse('Email already in use')
      }
    }
  },
  '/api/v1/residents/me/pickups': {
    get: {
      tags: ['Residents'],
      summary: 'List pickups for the verified zone',
      description: 'Returns pickup occurrences linked to the resident’s verified zone. Unverified residents receive an empty list.',
      security,
      parameters: listParameters([
        { $ref: '#/components/parameters/PickupStatus' },
        { $ref: '#/components/parameters/From' },
        { $ref: '#/components/parameters/To' }
      ]),
      responses: {
        200: { description: 'Pickup occurrences', content: jsonContent({ $ref: '#/components/schemas/PickupList' }) },
        401: errorResponse('Authentication required'),
        403: errorResponse('Resident access required')
      }
    }
  },
  '/api/v1/admin/residents': {
    get: {
      tags: ['Residents'],
      summary: 'List and search residents',
      description: adminOnly,
      security,
      parameters: listParameters([
        { $ref: '#/components/parameters/VerificationStatus' },
        { $ref: '#/components/parameters/AccountStatus' },
        { $ref: '#/components/parameters/ZoneId' }
      ]),
      responses: {
        200: { description: 'Residents', content: jsonContent({ $ref: '#/components/schemas/ResidentList' }) },
        ...protectedErrors
      }
    }
  },
  '/api/v1/admin/residents/{id}': {
    get: {
      tags: ['Residents'],
      summary: 'Get resident details',
      description: adminOnly,
      security,
      parameters: [idParam],
      responses: {
        200: { description: 'Resident', content: jsonContent({ $ref: '#/components/schemas/ResidentEnvelope' }) },
        ...protectedErrors,
        404: errorResponse('Resident not found')
      }
    }
  },
  '/api/v1/admin/residents/{id}/verification': {
    patch: {
      tags: ['Residents'],
      summary: 'Verify or reject a resident zone',
      description: `Records the decision, actor, timestamp, and notifies the resident. ${adminOnly}`,
      security,
      parameters: [idParam],
      requestBody: { required: true, content: jsonContent({ $ref: '#/components/schemas/ResidentVerificationInput' }) },
      responses: {
        200: { description: 'Verification saved', content: jsonContent({ $ref: '#/components/schemas/ResidentEnvelope' }) },
        400: errorResponse('Invalid verification data'),
        ...protectedErrors,
        404: errorResponse('Resident not found')
      }
    }
  },
  '/api/v1/admin/residents/{id}/status': {
    patch: {
      tags: ['Residents'],
      summary: 'Suspend or restore a resident account',
      description: adminOnly,
      security,
      parameters: [idParam],
      requestBody: { required: true, content: jsonContent({ $ref: '#/components/schemas/ResidentAccountStatusInput' }) },
      responses: {
        200: { description: 'Account status updated', content: jsonContent({ $ref: '#/components/schemas/ResidentEnvelope' }) },
        ...protectedErrors,
        404: errorResponse('Resident not found')
      }
    }
  },
  '/api/v1/pickups': {
    get: {
      tags: ['Pickups'],
      summary: 'List pickup occurrences',
      description: `Evaluates overdue pickups before returning results. ${adminOnly}`,
      security,
      parameters: listParameters([
        { $ref: '#/components/parameters/PickupStatus' },
        { $ref: '#/components/parameters/ZoneId' },
        { $ref: '#/components/parameters/TruckId' },
        { $ref: '#/components/parameters/ScheduleId' },
        { $ref: '#/components/parameters/From' },
        { $ref: '#/components/parameters/To' }
      ]),
      responses: {
        200: { description: 'Pickup occurrences', content: jsonContent({ $ref: '#/components/schemas/PickupList' }) },
        ...protectedErrors
      }
    },
    post: {
      tags: ['Pickups'],
      summary: 'Schedule an exact pickup date',
      description: `Creates a dated pickup occurrence from a published schedule. The date must match the schedule weekday. ${adminOnly}`,
      security,
      requestBody: {
        required: true,
        content: jsonContent({
          type: 'object',
          required: ['scheduleId', 'scheduledDate'],
          properties: {
            scheduleId: { type: 'string', format: 'objectId' },
            scheduledDate: { type: 'string', format: 'date', example: '2026-11-23' }
          }
        })
      },
      responses: {
        200: { description: 'Pickup date scheduled', content: jsonContent({ $ref: '#/components/schemas/PickupEnvelope' }) },
        ...protectedErrors,
        409: errorResponse('A pickup is already scheduled for this date')
      }
    }
  },
  '/api/v1/pickups/generate': {
    post: {
      tags: ['Pickups'],
      summary: 'Generate pickup occurrences',
      description: `Materializes upcoming occurrences for all published schedules using idempotent upserts. ${adminOnly}`,
      security,
      requestBody: { required: false, content: jsonContent({ $ref: '#/components/schemas/PickupGenerationInput' }) },
      responses: {
        200: { description: 'Occurrences refreshed', content: jsonContent({ $ref: '#/components/schemas/PickupGenerationResult' }) },
        ...protectedErrors
      }
    }
  },
  '/api/v1/pickups/{id}': {
    get: {
      tags: ['Pickups'],
      summary: 'Get pickup details',
      description: adminOnly,
      security,
      parameters: [idParam],
      responses: {
        200: { description: 'Pickup', content: jsonContent({ $ref: '#/components/schemas/PickupEnvelope' }) },
        ...protectedErrors,
        404: errorResponse('Pickup not found')
      }
    }
  },
  '/api/v1/pickups/{id}/status': {
    patch: {
      tags: ['Pickups'],
      summary: 'Record a pickup outcome',
      description: `Updates status, audit history, and sends real-time notifications to administrators and verified zone residents. ${adminOnly}`,
      security,
      parameters: [idParam],
      requestBody: { required: true, content: jsonContent({ $ref: '#/components/schemas/PickupStatusInput' }) },
      responses: {
        200: { description: 'Pickup status updated', content: jsonContent({ $ref: '#/components/schemas/PickupEnvelope' }) },
        400: errorResponse('Invalid status'),
        ...protectedErrors,
        404: errorResponse('Pickup not found')
      }
    }
  },
  '/api/v1/analytics/summary': {
    get: {
      tags: ['Analytics'],
      summary: 'Operational dashboard summary',
      description: adminOnly,
      security,
      parameters: [
        { $ref: '#/components/parameters/Period' },
        { $ref: '#/components/parameters/From' },
        { $ref: '#/components/parameters/To' },
        { $ref: '#/components/parameters/ZoneId' }
      ],
      responses: {
        200: { description: 'Analytics summary', content: jsonContent({ $ref: '#/components/schemas/AnalyticsSummary' }) },
        400: errorResponse('Invalid date range'),
        ...protectedErrors
      }
    }
  },
  '/api/v1/analytics/missed-pickups': {
    get: {
      tags: ['Analytics'],
      summary: 'Missed-pickup report',
      description: adminOnly,
      security,
      parameters: [
        { $ref: '#/components/parameters/Period' },
        { $ref: '#/components/parameters/From' },
        { $ref: '#/components/parameters/To' },
        { $ref: '#/components/parameters/ZoneId' }
      ],
      responses: {
        200: { description: 'Missed-pickup report', content: jsonContent({ $ref: '#/components/schemas/MissedPickupsReport' }) },
        400: errorResponse('Invalid date range'),
        ...protectedErrors
      }
    }
  },
  '/api/v1/notifications/stream': {
    get: {
      tags: ['Notifications'],
      summary: 'Subscribe to real-time notifications',
      description: 'Server-sent events stream authenticated by the session cookie. Each event is named `notification`.',
      security,
      responses: {
        200: {
          description: 'Notification event stream',
          content: {
            'text/event-stream': {
              schema: { type: 'string', example: 'event: notification\ndata: {"id":"...","title":"Pickup completed"}\n\n' }
            }
          }
        },
        401: errorResponse('Authentication required')
      }
    }
  },
  '/api/v1/notifications': {
    get: {
      tags: ['Notifications'],
      summary: 'List notifications',
      security,
      parameters: listParameters([{ $ref: '#/components/parameters/UnreadOnly' }]),
      responses: {
        200: { description: 'Notifications', content: jsonContent({ $ref: '#/components/schemas/NotificationList' }) },
        401: errorResponse('Authentication required')
      }
    },
    post: {
      tags: ['Notifications'],
      summary: 'Send a notification to a user or role',
      description: adminOnly,
      security,
      requestBody: { required: true, content: jsonContent({ $ref: '#/components/schemas/NotificationInput' }) },
      responses: {
        201: { description: 'Notification sent', content: jsonContent({ $ref: '#/components/schemas/NotificationList' }) },
        400: errorResponse('Provide userId or role'),
        ...protectedErrors
      }
    }
  },
  '/api/v1/notifications/read-all': {
    patch: {
      tags: ['Notifications'],
      summary: 'Mark all notifications as read',
      security,
      responses: {
        200: { description: 'Notifications updated', content: jsonContent({ $ref: '#/components/schemas/NotificationMarkAllResult' }) },
        401: errorResponse('Authentication required')
      }
    }
  },
  '/api/v1/notifications/{id}': {
    patch: {
      tags: ['Notifications'],
      summary: 'Mark a notification read or unread',
      security,
      parameters: [idParam],
      requestBody: { required: true, content: jsonContent({ $ref: '#/components/schemas/NotificationReadInput' }) },
      responses: {
        200: { description: 'Notification updated', content: jsonContent({ $ref: '#/components/schemas/NotificationEnvelope' }) },
        401: errorResponse('Authentication required'),
        404: errorResponse('Notification not found')
      }
    },
    delete: {
      tags: ['Notifications'],
      summary: 'Delete a notification',
      security,
      parameters: [idParam],
      responses: {
        204: { description: 'Notification deleted' },
        401: errorResponse('Authentication required'),
        404: errorResponse('Notification not found')
      }
    }
  },
  '/api/v1/admin/notifications': {
    get: {
      tags: ['Notifications'],
      summary: 'List all notifications for administration',
      description: adminOnly,
      security,
      parameters: listParameters([
        searchParam,
        { $ref: '#/components/parameters/NotificationCategory' },
        { $ref: '#/components/parameters/UnreadOnly' }
      ]),
      responses: {
        200: { description: 'All notifications', content: jsonContent({ $ref: '#/components/schemas/AdminNotificationList' }) },
        ...protectedErrors
      }
    }
  },
  '/api/v1/admin/notifications/{id}': {
    patch: {
      tags: ['Notifications'],
      summary: 'Set read state for any notification',
      description: adminOnly,
      security,
      parameters: [idParam],
      requestBody: { required: true, content: jsonContent({ $ref: '#/components/schemas/NotificationReadInput' }) },
      responses: {
        200: { description: 'Notification updated', content: jsonContent({ $ref: '#/components/schemas/NotificationEnvelope' }) },
        ...protectedErrors,
        404: errorResponse('Notification not found')
      }
    },
    delete: {
      tags: ['Notifications'],
      summary: 'Delete any notification',
      description: adminOnly,
      security,
      parameters: [idParam],
      responses: {
        204: { description: 'Notification deleted' },
        ...protectedErrors,
        404: errorResponse('Notification not found')
      }
    }
  },
  '/api/v1/audit': {
    get: {
      tags: ['Audit'],
      summary: 'List administrative audit history',
      description: adminOnly,
      security,
      parameters: listParameters([
        { $ref: '#/components/parameters/From' },
        { $ref: '#/components/parameters/To' },
        { $ref: '#/components/parameters/EntityType' }
      ]),
      responses: {
        200: { description: 'Audit log', content: jsonContent({ $ref: '#/components/schemas/AuditLogList' }) },
        ...protectedErrors
      }
    }
  }
};
