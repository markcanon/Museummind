import { Request, Response, NextFunction } from "express";

interface AuditLogEntry {
  timestamp: Date;
  method: string;
  path: string;
  tokenPrefix: string | null;
  projectId: number | null;
  ip: string;
  userAgent: string;
  statusCode: number;
  responseTime: number;
}

const recentLogs: AuditLogEntry[] = [];
const MAX_LOG_ENTRIES = 1000;

const tokenUsageStats = new Map<string, {
  requestCount: number;
  lastAccessed: Date;
  endpoints: Map<string, number>;
}>();

function getClientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string') {
    return forwarded.split(',')[0].trim();
  }
  return req.ip || req.socket.remoteAddress || 'unknown';
}

function getTokenPrefix(token: string | undefined): string | null {
  if (!token) return null;
  if (token.length <= 10) return token;
  return token.substring(0, 10) + '...';
}

export function auditLogger() {
  return (req: Request, res: Response, next: NextFunction) => {
    const startTime = Date.now();

    res.on('finish', () => {
      const token = req.query.token as string | undefined;
      const tokenPrefix = getTokenPrefix(token);
      
      const projectIdMatch = req.path.match(/\/projects\/(\d+)/);
      const projectId = projectIdMatch ? parseInt(projectIdMatch[1], 10) : null;

      const entry: AuditLogEntry = {
        timestamp: new Date(),
        method: req.method,
        path: req.path,
        tokenPrefix,
        projectId,
        ip: getClientIp(req),
        userAgent: req.headers['user-agent'] || 'unknown',
        statusCode: res.statusCode,
        responseTime: Date.now() - startTime,
      };

      recentLogs.push(entry);
      if (recentLogs.length > MAX_LOG_ENTRIES) {
        recentLogs.shift();
      }

      if (token) {
        const fullTokenPrefix = token.substring(0, 20);
        let stats = tokenUsageStats.get(fullTokenPrefix);
        
        if (!stats) {
          stats = {
            requestCount: 0,
            lastAccessed: new Date(),
            endpoints: new Map(),
          };
          tokenUsageStats.set(fullTokenPrefix, stats);
        }

        stats.requestCount++;
        stats.lastAccessed = new Date();
        
        const endpointKey = `${req.method} ${req.path.replace(/\/\d+/g, '/:id')}`;
        stats.endpoints.set(endpointKey, (stats.endpoints.get(endpointKey) || 0) + 1);
      }

      if (process.env.NODE_ENV !== 'production' && req.path.startsWith('/public')) {
        console.log(
          `[Audit] ${entry.method} ${entry.path} - ${entry.statusCode} (${entry.responseTime}ms) ` +
          `[token: ${entry.tokenPrefix || 'none'}] [ip: ${entry.ip}]`
        );
      }
    });

    next();
  };
}

export function getRecentAuditLogs(limit: number = 100): AuditLogEntry[] {
  return recentLogs.slice(-limit);
}

export function getTokenUsageStats(): Array<{
  tokenPrefix: string;
  requestCount: number;
  lastAccessed: Date;
  topEndpoints: Array<{ endpoint: string; count: number }>;
}> {
  const result: Array<{
    tokenPrefix: string;
    requestCount: number;
    lastAccessed: Date;
    topEndpoints: Array<{ endpoint: string; count: number }>;
  }> = [];

  const entries = Array.from(tokenUsageStats.entries());
  for (const [tokenPrefix, stats] of entries) {
    const topEndpoints = Array.from(stats.endpoints.entries())
      .map(([endpoint, count]) => ({ endpoint, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    result.push({
      tokenPrefix,
      requestCount: stats.requestCount,
      lastAccessed: stats.lastAccessed,
      topEndpoints,
    });
  }

  return result.sort((a, b) => b.requestCount - a.requestCount);
}

export function getPublicApiStats(): {
  totalRequests: number;
  uniqueTokens: number;
  endpointBreakdown: Record<string, number>;
  statusCodeBreakdown: Record<number, number>;
} {
  const endpointBreakdown: Record<string, number> = {};
  const statusCodeBreakdown: Record<number, number> = {};
  let totalRequests = 0;

  for (const log of recentLogs) {
    if (log.path.startsWith('/public') || log.path.includes('/embed')) {
      totalRequests++;
      
      const endpointKey = `${log.method} ${log.path.replace(/\/\d+/g, '/:id')}`;
      endpointBreakdown[endpointKey] = (endpointBreakdown[endpointKey] || 0) + 1;
      statusCodeBreakdown[log.statusCode] = (statusCodeBreakdown[log.statusCode] || 0) + 1;
    }
  }

  return {
    totalRequests,
    uniqueTokens: tokenUsageStats.size,
    endpointBreakdown,
    statusCodeBreakdown,
  };
}

setInterval(() => {
  const now = Date.now();
  const staleThreshold = 24 * 60 * 60 * 1000;
  
  const entries = Array.from(tokenUsageStats.entries());
  for (const [tokenPrefix, stats] of entries) {
    if (now - stats.lastAccessed.getTime() > staleThreshold) {
      tokenUsageStats.delete(tokenPrefix);
    }
  }
}, 60 * 60 * 1000);
