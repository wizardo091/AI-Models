import { Request, Response, NextFunction } from "express";
import logger from "../config/logger";

/**
 * Middleware that adds debug headers to responses and logs request details
 * This is useful for diagnosing issues with query parameters and request handling
 */
export const debugHeaders = (req: Request, res: Response, next: NextFunction) => {
  // Capture the original URL and query parameters
  const originalUrl = req.originalUrl;
  const queryString = req.url.includes('?') ? req.url.split('?')[1] : '';
  const queryParams = new URLSearchParams(queryString);
  
  // Add debug headers
  res.setHeader('X-Debug-Original-Url', originalUrl);
  res.setHeader('X-Debug-Query-String', queryString);
  res.setHeader('X-Debug-Path', req.path);
  res.setHeader('X-Debug-Method', req.method);
  
  // Add individual query parameters as headers
  queryParams.forEach((value, key) => {
    res.setHeader(`X-Debug-Query-${key}`, value);
  });
  
  // Add debug information about request headers
  res.setHeader('X-Debug-Host', req.get('host') || 'unknown');
  res.setHeader('X-Debug-User-Agent', req.get('user-agent') || 'unknown');
  res.setHeader('X-Debug-Forwarded-For', req.get('x-forwarded-for') || 'unknown');
  res.setHeader('X-Debug-Real-IP', req.get('x-real-ip') || 'unknown');
  
  // Log detailed request information
  logger.info('Debug request information', {
    method: req.method,
    originalUrl,
    path: req.path,
    query: req.query,
    params: req.params,
    headers: {
      host: req.get('host'),
      userAgent: req.get('user-agent'),
      forwardedFor: req.get('x-forwarded-for'),
      realIp: req.get('x-real-ip'),
      cloudflareIp: req.get('cf-connecting-ip'),
      cfRay: req.get('cf-ray')
    },
    remoteAddress: req.ip,
    proxies: req.ips,
    protocol: req.protocol,
    secure: req.secure
  });
  
  // Continue to the next middleware
  next();
}; 