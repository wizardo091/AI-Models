import swaggerJsdoc from 'swagger-jsdoc';

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Paca Models API',
      version: '1.0.0',
      description: 'API documentation for Paca Models backend services',
      contact: {
        name: 'Paca Models Support',
        email: 'contact@alpacanetwork.ai',
      },
    },
    servers: [
      {
        url: process.env.NODE_ENV === 'production' 
          ? 'https://backend.alpacanetwork.ai' 
          : 'http://localhost:3001',
        description: process.env.NODE_ENV === 'production' ? 'Production server' : 'Development server',
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
    },
    security: [
      {
        bearerAuth: [],
      },
    ],
  },
  apis: [
    './src/routes/*.ts',
    './src/routes/**/*.ts',
    './src/controllers/*.ts',
    './src/controllers/**/*.ts',
    './dist/routes/*.js',
    './dist/routes/**/*.js',
    './dist/controllers/*.js',
    './dist/controllers/**/*.js',
  ],
};

export const specs = swaggerJsdoc(options);

// Debug logging
console.log('Swagger specs generated:', {
  paths: Object.keys((specs as any).paths || {}),
  definitions: Object.keys((specs as any).definitions || {}),
  components: Object.keys((specs as any).components || {}),
}); 