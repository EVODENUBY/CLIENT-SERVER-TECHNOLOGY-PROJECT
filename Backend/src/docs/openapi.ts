import { env } from '../config/env';
import { extendedParameters, extendedPaths, extendedSchemas, extendedTags } from './extended';

const errorRef = { $ref: '#/components/schemas/ErrorEnvelope' };

function jsonContent(schema: unknown, example?: unknown) {
  return {
    'application/json': {
      schema,
      ...(example === undefined ? {} : { example })
    }
  };
}

function errorResponse(description: string) {
  return { description, content: jsonContent(errorRef) };
}

const security = [{ cookieAuth: [] }];
const adminOnly = 'Requires an authenticated ADMIN session.';
const requestIdHeader = {
  description: 'Correlation identifier added to every response.',
  schema: { type: 'string', pattern: '^[\\w-]{1,64}$' },
  example: 'req-9f8e7d6c'
};

export const openapiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'PWCS API',
    version: '1.0.0',
    description:
      'Public Waste Collection Scheduler REST API. Sign in with `POST /api/v1/auth/login` or `POST /api/v1/auth/google`; the session cookie is set automatically and used by all protected routes.',
    contact: { name: 'PWCS Platform' },
    license: { name: 'Proprietary' }
  },
  servers: [
    { url: 'https://client-server-technology-project.onrender.com', description: 'Production (Render)' },
    { url: `http://localhost:${env.PORT}`, description: 'Local development' }
  ],
  tags: [
    { name: 'System', description: 'Health and service information' },
    { name: 'API', description: 'Versioned API metadata' },
    { name: 'Docs', description: 'Interactive OpenAPI reference' },
    { name: 'Auth', description: 'Registration, sessions and current identity' },
    { name: 'Zones', description: 'Public zone discovery and administrator zone management' },
    { name: 'Trucks', description: 'Administrator truck registry' },
    ...extendedTags
  ],
  paths: {
    '/': {
      get: {
        tags: ['System'],
        summary: 'Welcome page',
        description: 'Small HTML landing page with a link to the interactive API reference.',
        responses: {
          200: { description: 'HTML welcome page', content: { 'text/html': { schema: { type: 'string' } } } }
        }
      }
    },
    '/health': {
      get: {
        tags: ['System'],
        summary: 'Service health',
        description: 'Reports process uptime and MongoDB connectivity. Returns 503 when the database is unavailable.',
        responses: {
          200: { description: 'Service is healthy', content: jsonContent({ $ref: '#/components/schemas/Health' }) },
          503: { description: 'Database unavailable', content: jsonContent({ $ref: '#/components/schemas/Health' }) }
        }
      }
    },
    '/api-docs': {
      get: {
        tags: ['Docs'],
        summary: 'Interactive API reference',
        description: 'Swagger UI rendered from the OpenAPI document.',
        responses: { 200: { description: 'Swagger UI HTML', content: { 'text/html': { schema: { type: 'string' } } } } }
      }
    },
    '/api-docs/openapi.json': {
      get: {
        tags: ['Docs'],
        summary: 'OpenAPI document',
        responses: { 200: { description: 'OpenAPI 3 document', content: jsonContent({ type: 'object' }) } }
      }
    },
    '/api/v1': {
      get: {
        tags: ['API'],
        summary: 'API metadata',
        description: 'Returns the mounted API name and version.',
        responses: {
          200: { description: 'API metadata', content: jsonContent({ $ref: '#/components/schemas/ApiMetadata' }) }
        }
      }
    },
    '/api/v1/auth/register': {
      post: {
        tags: ['Auth'],
        summary: 'Register a resident',
        description: 'Creates a RESIDENT account and pending zone assignment. No session cookie is set; sign in after registration. Administrator self-registration is rejected.',
        responses: {
          201: { description: 'Registered', content: jsonContent({ $ref: '#/components/schemas/AuthResponse' }) },
           400: errorResponse('Validation failed'),
           409: errorResponse('Email already registered'),
           429: errorResponse('Too many attempts')
         },
        requestBody: {
          required: true,
          content: jsonContent({ $ref: '#/components/schemas/RegisterRequest' })
        }
      }
    },
    '/api/v1/auth/google': {
      post: {
        tags: ['Auth'],
        summary: 'Sign in with Google',
        description: 'Verifies a Google Identity Services ID token, creates or links the resident account when needed, and sets an HTTP-only session cookie. Requires GOOGLE_CLIENT_ID on the server.',
        responses: {
          200: { description: 'Signed in', content: jsonContent({ $ref: '#/components/schemas/AuthResponse' }) },
          400: errorResponse('Validation failed'),
          401: errorResponse('Google credential is invalid or expired'),
          429: errorResponse('Too many attempts'),
          503: errorResponse('Google sign-in is not configured or unavailable')
        },
        requestBody: {
          required: true,
          content: jsonContent({ $ref: '#/components/schemas/GoogleLoginRequest' })
        }
      }
    },
    '/api/v1/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'Sign in',
        description: 'Sets an HTTP-only session cookie used by every protected endpoint.',
        responses: {
          200: { description: 'Signed in', content: jsonContent({ $ref: '#/components/schemas/AuthResponse' }) },
          400: errorResponse('Validation failed'),
          401: errorResponse('Invalid credentials'),
          429: errorResponse('Too many attempts')
        },
        requestBody: {
          required: true,
          content: jsonContent({ $ref: '#/components/schemas/LoginRequest' })
        }
      }
    },
    '/api/v1/auth/logout': {
      post: {
        tags: ['Auth'],
        summary: 'Sign out',
        description: 'Clears the session cookie.',
        responses: { 200: { description: 'Signed out', content: jsonContent({ type: 'object' }) } }
      }
    },
    '/api/v1/auth/me': {
      get: {
        tags: ['Auth'],
        summary: 'Current identity',
        security,
        responses: {
          200: { description: 'Current user', content: jsonContent({ $ref: '#/components/schemas/MeResponse' }) },
          401: errorResponse('Authentication required')
        }
      }
    },
    '/api/v1/zones': {
      get: {
        tags: ['Zones'],
        summary: 'List public zones',
        description: 'Returns active zones with a restricted public projection.',
        parameters: [
          { $ref: '#/components/parameters/Page' },
          { $ref: '#/components/parameters/Limit' },
          { $ref: '#/components/parameters/Search' },
          { $ref: '#/components/parameters/IsActive' }
        ],
        responses: {
          200: { description: 'Zone list', content: jsonContent({ $ref: '#/components/schemas/ZoneList' }) }
        }
      },
      post: {
        tags: ['Zones'],
        summary: 'Create a zone',
        description: adminOnly,
        security,
        responses: {
          201: { description: 'Zone created', content: jsonContent({ $ref: '#/components/schemas/ZoneEnvelope' }) },
          400: errorResponse('Validation failed'),
          401: errorResponse('Authentication required'),
          403: errorResponse('Administrator access required'),
          409: errorResponse('Zone name already exists')
        },
        requestBody: { required: true, content: jsonContent({ $ref: '#/components/schemas/ZoneInput' }) }
      }
    },
    '/api/v1/zones/admin/all': {
      get: {
        tags: ['Zones'],
        summary: 'List all zones',
        description: `Administrator view including inactive zones. ${adminOnly}`,
        security,
        parameters: [
          { $ref: '#/components/parameters/Page' },
          { $ref: '#/components/parameters/Limit' },
          { $ref: '#/components/parameters/Search' },
          { $ref: '#/components/parameters/IsActive' }
        ],
        responses: {
          200: { description: 'Zone list', content: jsonContent({ $ref: '#/components/schemas/ZoneList' }) },
          401: errorResponse('Authentication required'),
          403: errorResponse('Administrator access required')
        }
      }
    },
    '/api/v1/zones/admin/{id}': {
      get: {
        tags: ['Zones'],
        summary: 'Get any zone',
        description: adminOnly,
        security,
        parameters: [{ $ref: '#/components/parameters/Id' }],
        responses: {
          200: { description: 'Zone details', content: jsonContent({ $ref: '#/components/schemas/ZoneEnvelope' }) },
          401: errorResponse('Authentication required'),
          403: errorResponse('Administrator access required'),
          404: errorResponse('Zone not found')
        }
      }
    },
    '/api/v1/zones/{id}': {
      get: {
        tags: ['Zones'],
        summary: 'Get public zone',
        security: [],
        parameters: [{ $ref: '#/components/parameters/Id' }],
        responses: {
          200: { description: 'Public zone details', content: jsonContent({ $ref: '#/components/schemas/ZoneEnvelope' }) },
          404: errorResponse('Zone not found')
        }
      },
      patch: {
        tags: ['Zones'],
        summary: 'Update a zone',
        description: `${adminOnly} Supply one or more fields.`,
        security,
        parameters: [{ $ref: '#/components/parameters/Id' }],
        responses: {
          200: { description: 'Zone updated', content: jsonContent({ $ref: '#/components/schemas/ZoneEnvelope' }) },
          400: errorResponse('Validation failed'),
          401: errorResponse('Authentication required'),
          403: errorResponse('Administrator access required'),
          404: errorResponse('Zone not found'),
          409: errorResponse('Zone name already exists')
        },
        requestBody: { required: true, content: jsonContent({ $ref: '#/components/schemas/ZonePatchInput' }) }
      },
      delete: {
        tags: ['Zones'],
        summary: 'Deactivate a zone',
        description: `Soft deactivation preserves historical references. ${adminOnly}`,
        security,
        parameters: [{ $ref: '#/components/parameters/Id' }],
        responses: {
          204: { description: 'Zone deactivated' },
          401: errorResponse('Authentication required'),
          403: errorResponse('Administrator access required'),
          404: errorResponse('Zone not found')
        }
      }
    },
    '/api/v1/trucks': {
      get: {
        tags: ['Trucks'],
        summary: 'List trucks',
        description: adminOnly,
        security,
        parameters: [
          { $ref: '#/components/parameters/Page' },
          { $ref: '#/components/parameters/Limit' },
          { $ref: '#/components/parameters/Search' },
          { $ref: '#/components/parameters/TruckStatus' }
        ],
        responses: {
          200: { description: 'Truck list', content: jsonContent({ $ref: '#/components/schemas/TruckList' }) },
          401: errorResponse('Authentication required'),
          403: errorResponse('Administrator access required')
        }
      },
      post: {
        tags: ['Trucks'],
        summary: 'Register a truck',
        description: adminOnly,
        security,
        responses: {
          201: { description: 'Truck registered', content: jsonContent({ $ref: '#/components/schemas/TruckEnvelope' }) },
          400: errorResponse('Validation failed'),
          401: errorResponse('Authentication required'),
          403: errorResponse('Administrator access required'),
          409: errorResponse('Fleet code or registration number already exists')
        },
        requestBody: { required: true, content: jsonContent({ $ref: '#/components/schemas/TruckInput' }) }
      }
    },
    '/api/v1/trucks/{id}': {
      get: {
        tags: ['Trucks'],
        summary: 'Get truck details',
        description: adminOnly,
        security,
        parameters: [{ $ref: '#/components/parameters/Id' }],
        responses: {
          200: { description: 'Truck details', content: jsonContent({ $ref: '#/components/schemas/TruckEnvelope' }) },
          401: errorResponse('Authentication required'),
          403: errorResponse('Administrator access required'),
          404: errorResponse('Truck not found')
        }
      },
      patch: {
        tags: ['Trucks'],
        summary: 'Update a truck',
        description: `${adminOnly} Supply one or more fields.`,
        security,
        parameters: [{ $ref: '#/components/parameters/Id' }],
        responses: {
          200: { description: 'Truck updated', content: jsonContent({ $ref: '#/components/schemas/TruckEnvelope' }) },
          400: errorResponse('Validation failed'),
          401: errorResponse('Authentication required'),
          403: errorResponse('Administrator access required'),
          404: errorResponse('Truck not found'),
          409: errorResponse('Fleet code or registration number already exists')
        },
        requestBody: { required: true, content: jsonContent({ $ref: '#/components/schemas/TruckPatchInput' }) }
      },
      delete: {
        tags: ['Trucks'],
        summary: 'Deactivate a truck',
        description: `Sets the truck status to INACTIVE. ${adminOnly}`,
        security,
        parameters: [{ $ref: '#/components/parameters/Id' }],
        responses: {
          204: { description: 'Truck deactivated' },
          401: errorResponse('Authentication required'),
          403: errorResponse('Administrator access required'),
          404: errorResponse('Truck not found')
        }
      }
    },
    ...extendedPaths
  },
  components: {
    securitySchemes: {
      cookieAuth: {
        type: 'apiKey',
        in: 'cookie',
        name: env.COOKIE_NAME,
        description: 'Session cookie set by POST /api/v1/auth/login. Sign in before using protected routes.'
      }
    },
    parameters: {
      Id: {
        name: 'id',
        in: 'path',
        required: true,
        description: '24-character MongoDB ObjectId',
        schema: { type: 'string', pattern: '^[0-9a-fA-F]{24}$' },
        example: '507f1f77bcf86cd799439011'
      },
      Page: {
        name: 'page',
        in: 'query',
        required: false,
        schema: { type: 'integer', minimum: 1, default: 1 }
      },
      Limit: {
        name: 'limit',
        in: 'query',
        required: false,
        schema: { type: 'integer', minimum: 1, maximum: 100, default: 20 }
      },
      Search: {
        name: 'q',
        in: 'query',
        required: false,
        description: 'Case-insensitive partial match',
        schema: { type: 'string', maxLength: 100 }
      },
      IsActive: {
        name: 'isActive',
        in: 'query',
        required: false,
        schema: { type: 'string', enum: ['true', 'false'] }
      },
      TruckStatus: {
        name: 'status',
        in: 'query',
        required: false,
        schema: { type: 'string', enum: ['AVAILABLE', 'MAINTENANCE', 'INACTIVE'] }
      },
      ...extendedParameters
    },
    schemas: {
      Health: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: true },
          data: {
            type: 'object',
            properties: {
              status: { type: 'string', enum: ['ok', 'degraded'], example: 'ok' },
              uptime: { type: 'number', example: 12.34 },
              database: { type: 'string', enum: ['connected', 'disconnected'] },
              timestamp: { type: 'string', format: 'date-time' }
            }
          }
        }
      },
      ApiMetadata: {
        allOf: [
          { $ref: '#/components/schemas/SuccessEnvelope' },
          {
            type: 'object',
            properties: {
              data: {
                type: 'object',
                properties: {
                  name: { type: 'string', example: 'PWCS API' },
                  version: { type: 'string', example: 'v1' }
                }
              }
            }
          }
        ]
      },
      PaginationMeta: {
        type: 'object',
        properties: {
          page: { type: 'integer', example: 1 },
          limit: { type: 'integer', example: 20 },
          total: { type: 'integer', example: 42 },
          totalPages: { type: 'integer', example: 3 }
        }
      },
      SuccessEnvelope: {
        type: 'object',
        required: ['success'],
        properties: {
          success: { type: 'boolean', enum: [true] },
          message: { type: 'string' },
          data: {},
          meta: { $ref: '#/components/schemas/PaginationMeta' }
        }
      },
      ErrorEnvelope: {
        type: 'object',
        required: ['success', 'message', 'code'],
        properties: {
          success: { type: 'boolean', enum: [false] },
          message: { type: 'string', example: 'The selected truck is already allocated on this weekday.' },
          code: { type: 'string', example: 'TRUCK_SCHEDULE_CONFLICT' },
          details: {},
          requestId: { type: 'string', example: 'req-9f8e7d6c' }
        }
      },
      User: {
        type: 'object',
        properties: {
          id: { type: 'string', example: '507f1f77bcf86cd799439011' },
          authSubject: { type: 'string' },
          fullName: { type: 'string', example: 'evode muyisingize' },
          email: { type: 'string', format: 'email' },
          role: { type: 'string', enum: ['ADMIN', 'RESIDENT'] },
          accountStatus: { type: 'string', enum: ['ACTIVE', 'SUSPENDED'] },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' }
        }
      },
      Zone: {
        type: 'object',
        properties: {
          id: { type: 'string', example: '507f1f77bcf86cd799439011' },
          name: { type: 'string', example: 'Central Zone' },
          description: { type: 'string', nullable: true },
          addressLabel: { type: 'string', nullable: true },
          isActive: { type: 'boolean', example: true },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' }
        }
      },
      Truck: {
        type: 'object',
        properties: {
          id: { type: 'string', example: '507f1f77bcf86cd799439012' },
          fleetCode: { type: 'string', example: 'TRUCK-001' },
          registrationNumber: { type: 'string', example: 'REG-001' },
          displayName: { type: 'string', nullable: true },
          status: { type: 'string', enum: ['AVAILABLE', 'MAINTENANCE', 'INACTIVE'] },
          capacity: { type: 'integer', nullable: true },
          notes: { type: 'string', nullable: true },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' }
        }
      },
      RegisterRequest: {
        type: 'object',
        required: ['fullName', 'email', 'password'],
        properties: {
          fullName: { type: 'string', minLength: 2, maxLength: 100 },
          email: { type: 'string', format: 'email' },
          password: { type: 'string', format: 'password', minLength: 8, maxLength: 128 },
          zoneId: { type: 'string', pattern: '^[0-9a-fA-F]{24}$' }
        }
      },
      LoginRequest: {
        type: 'object',
        required: ['email', 'password'],
        properties: {
          email: { type: 'string', format: 'email' },
          password: { type: 'string', format: 'password' }
        }
      },
      GoogleLoginRequest: {
        type: 'object',
        required: ['credential'],
        properties: {
          credential: { type: 'string', minLength: 1, maxLength: 8192, description: 'Google Identity Services ID token credential.' }
        }
      },
      ZoneInput: {
        type: 'object',
        required: ['name'],
        properties: {
          name: { type: 'string', minLength: 2, maxLength: 120 },
          description: { type: 'string', maxLength: 500, nullable: true },
          addressLabel: { type: 'string', maxLength: 200, nullable: true }
        }
      },
      ZonePatchInput: {
        type: 'object',
        minProperties: 1,
        properties: {
          name: { type: 'string', minLength: 2, maxLength: 120 },
          description: { type: 'string', maxLength: 500, nullable: true },
          addressLabel: { type: 'string', maxLength: 200, nullable: true }
        }
      },
      TruckInput: {
        type: 'object',
        required: ['fleetCode', 'registrationNumber'],
        properties: {
          fleetCode: { type: 'string', minLength: 2, maxLength: 50 },
          registrationNumber: { type: 'string', minLength: 2, maxLength: 50 },
          displayName: { type: 'string', maxLength: 100, nullable: true },
          status: { type: 'string', enum: ['AVAILABLE', 'MAINTENANCE', 'INACTIVE'] },
          capacity: { type: 'integer', minimum: 1, nullable: true },
          notes: { type: 'string', maxLength: 500, nullable: true }
        }
      },
      TruckPatchInput: {
        type: 'object',
        minProperties: 1,
        properties: {
          fleetCode: { type: 'string', minLength: 2, maxLength: 50 },
          registrationNumber: { type: 'string', minLength: 2, maxLength: 50 },
          displayName: { type: 'string', maxLength: 100, nullable: true },
          status: { type: 'string', enum: ['AVAILABLE', 'MAINTENANCE', 'INACTIVE'] },
          capacity: { type: 'integer', minimum: 1, nullable: true },
          notes: { type: 'string', maxLength: 500, nullable: true }
        }
      },
      AuthResponse: {
        allOf: [
          { $ref: '#/components/schemas/SuccessEnvelope' },
          {
            type: 'object',
            properties: {
              data: {
                type: 'object',
                properties: {
                  user: { $ref: '#/components/schemas/User' }
                }
              }
            }
          }
        ]
      },
      MeResponse: {
        allOf: [
          { $ref: '#/components/schemas/SuccessEnvelope' },
          {
            type: 'object',
            properties: {
              data: {
                type: 'object',
                properties: {
                  user: { allOf: [{ $ref: '#/components/schemas/User' }], nullable: true }
                }
              }
            }
          }
        ]
      },
      ZoneEnvelope: {
        allOf: [
          { $ref: '#/components/schemas/SuccessEnvelope' },
          {
            type: 'object',
            properties: {
              data: { $ref: '#/components/schemas/Zone' }
            }
          }
        ]
      },
      ZoneList: {
        allOf: [
          { $ref: '#/components/schemas/SuccessEnvelope' },
          {
            type: 'object',
            properties: {
              data: { type: 'array', items: { $ref: '#/components/schemas/Zone' } }
            }
          }
        ]
      },
      TruckEnvelope: {
        allOf: [
          { $ref: '#/components/schemas/SuccessEnvelope' },
          {
            type: 'object',
            properties: {
              data: { $ref: '#/components/schemas/Truck' }
            }
          }
        ]
      },
      TruckList: {
        allOf: [
          { $ref: '#/components/schemas/SuccessEnvelope' },
          {
            type: 'object',
            properties: {
              data: { type: 'array', items: { $ref: '#/components/schemas/Truck' } }
            }
          }
        ]
      },
      ...extendedSchemas
    }
  }
};

type DocumentOperation = { responses?: Record<string, { headers?: Record<string, unknown> }> };

for (const pathItem of Object.values(openapiSpec.paths)) {
  for (const operation of Object.values(pathItem) as unknown as DocumentOperation[]) {
    if (!operation.responses) continue;
    for (const response of Object.values(operation.responses)) {
      response.headers = { ...(response.headers ?? {}), 'X-Request-Id': requestIdHeader };
    }
  }
}
