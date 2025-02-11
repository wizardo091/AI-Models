import { log } from '../config/logger';

export interface ServiceLogContext {
  service: string;
  method: string;
  params?: Record<string, any>;
  userId?: string;
  duration?: number;
}

export const logServiceCall = (level: 'error' | 'warn' | 'info' | 'debug', message: string, context: ServiceLogContext) => {
  log(level, message, context);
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