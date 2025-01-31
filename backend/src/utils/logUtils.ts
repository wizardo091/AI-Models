import logger from '../config/logger';

export interface ServiceLogContext {
  service: string;
  method: string;
  params?: Record<string, any>;
  userId?: string;
  duration?: number;
}

export const logServiceCall = (level: string, message: string, context: ServiceLogContext) => {
  const logMessage = {
    message,
    ...context,
    timestamp: new Date().toISOString()
  };

  switch (level) {
    case 'error':
      logger.error(message, logMessage);
      break;
    case 'warn':
      logger.warn(message, logMessage);
      break;
    case 'info':
      logger.info(message, logMessage);
      break;
    case 'debug':
      logger.debug(message, logMessage);
      break;
    default:
      logger.info(message, logMessage);
  }
};

export const createServiceLogger = (serviceName: string) => {
  return {
    error: (message: string, context: Omit<ServiceLogContext, 'service'>) => 
      logServiceCall('error', message, { ...context, service: serviceName }),
    warn: (message: string, context: Omit<ServiceLogContext, 'service'>) => 
      logServiceCall('warn', message, { ...context, service: serviceName }),
    info: (message: string, context: Omit<ServiceLogContext, 'service'>) => 
      logServiceCall('info', message, { ...context, service: serviceName }),
    debug: (message: string, context: Omit<ServiceLogContext, 'service'>) => 
      logServiceCall('debug', message, { ...context, service: serviceName })
  };
}; 