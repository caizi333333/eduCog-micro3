// Setup jest-dom matchers
require('@testing-library/jest-dom');

// Mock fetch for API tests
global.fetch = jest.fn();

// Mock window.location for JSDOM - only if not already defined
const mockLocation = {
  href: 'http://localhost:3000',
  origin: 'http://localhost:3000',
  protocol: 'http:',
  host: 'localhost:3000',
  hostname: 'localhost',
  port: '3000',
  pathname: '/',
  search: '',
  hash: '',
  assign: jest.fn(),
  replace: jest.fn(),
  reload: jest.fn(),
  toString: () => 'http://localhost:3000'
};

// Only define location if it doesn't exist or can be configured
try {
  if (typeof global.location === 'undefined') {
    Object.defineProperty(global, 'location', {
      value: mockLocation,
      writable: true,
      configurable: true
    });
  }
} catch (e) {
  // Ignore if location is already defined and can't be overridden
}

// Also mock window.location if window exists and configurable
if (typeof window !== 'undefined') {
  try {
    if (!window.location || Object.getOwnPropertyDescriptor(window, 'location')?.configurable) {
      Object.defineProperty(window, 'location', {
        value: mockLocation,
        writable: true,
        configurable: true
      });
    }
  } catch (e) {
    // Ignore if window.location is already defined and can't be overridden
  }
}

// Mock Request and Response for Next.js API tests
global.Request = jest.fn().mockImplementation((url, options) => ({
  url,
  method: options?.method || 'GET',
  headers: {
    get: jest.fn().mockImplementation((key) => {
      const headers = options?.headers || {};
      return headers[key.toLowerCase()] || headers[key] || null;
    }),
    ...new Map(Object.entries(options?.headers || {}))
  },
  json: jest.fn().mockResolvedValue(options?.body ? JSON.parse(options.body) : {}),
}));

global.Response = jest.fn().mockImplementation((body, options) => ({
  status: options?.status || 200,
  json: jest.fn().mockResolvedValue(body ? JSON.parse(body) : {}),
}));

// Global test helper to create properly mocked functions
global.createJestMockFunction = (returnValue) => {
  const mockFn = jest.fn();
  if (returnValue !== undefined) {
    mockFn.mockResolvedValue(returnValue);
  }
  // Add common mock methods
  mockFn.mockResolvedValue = jest.fn().mockReturnValue(mockFn);
  mockFn.mockRejectedValue = jest.fn().mockReturnValue(mockFn);
  mockFn.mockImplementation = jest.fn().mockReturnValue(mockFn);
  mockFn.mockReturnValue = jest.fn().mockReturnValue(mockFn);
  return mockFn;
};

// Mock NextResponse and NextRequest
const mockNextResponse = {
  json: jest.fn().mockImplementation((data, options) => ({
    status: options?.status || 200,
    json: jest.fn().mockResolvedValue(data),
    data,
  })),
};

const mockNextRequest = jest.fn().mockImplementation((url, options) => ({
  url,
  method: options?.method || 'GET',
  headers: {
    get: jest.fn().mockImplementation((key) => {
      const headers = options?.headers || {};
      return headers[key.toLowerCase()] || headers[key] || null;
    }),
    ...new Map(Object.entries(options?.headers || {}))
  },
  text: jest.fn().mockImplementation(() => {
    return Promise.resolve(options?.body || '');
  }),
  json: jest.fn().mockImplementation(() => {
    if (!options?.body) return Promise.resolve({});
    if (typeof options.body === 'string') {
      try {
        return Promise.resolve(JSON.parse(options.body));
      } catch (error) {
        return Promise.reject(new SyntaxError('Unexpected token'));
      }
    }
    return Promise.resolve(options.body);
  }),
}));

jest.mock('next/server', () => ({
  NextResponse: mockNextResponse,
  NextRequest: mockNextRequest,
}));

// Suppress console warnings and errors during tests
global.console = {
  ...console,
  warn: jest.fn(),
  error: jest.fn(),
};

// Global Prisma mock helper
global.createPrismaMock = () => {
  const createEntityMock = () => ({
    findUnique: jest.fn(),
    findMany: jest.fn(),
    findFirst: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    upsert: jest.fn(),
    count: jest.fn(),
    aggregate: jest.fn(),
    deleteMany: jest.fn(),
    updateMany: jest.fn(),
    createMany: jest.fn(),
  });

  return {
    user: createEntityMock(),
    userProgress: createEntityMock(),
    learningPath: createEntityMock(),
    userActivity: createEntityMock(),
    achievement: createEntityMock(),
    userAchievement: createEntityMock(),
    experiment: createEntityMock(),
    learningProgress: createEntityMock(),
    quizAttempt: createEntityMock(),
    $transaction: jest.fn(),
    $connect: jest.fn(),
    $disconnect: jest.fn(),
  };
};