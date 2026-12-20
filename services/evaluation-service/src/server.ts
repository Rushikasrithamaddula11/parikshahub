import { createApp } from './app';
import { serviceConfig } from './config';
import { logger } from './logger';

const app = createApp();

const server = app.listen(serviceConfig.port, () => {
  logger.info('Service started', {
    port: serviceConfig.port,
    nodeEnv: serviceConfig.nodeEnv,
    phase: 'phase-1-foundation',
  });
});

function shutdown(signal: string): void {
  logger.info('Graceful shutdown initiated', { signal });
  server.close((err) => {
    if (err) {
      logger.error('Error while closing HTTP server', err);
      process.exit(1);
    }
    logger.info('HTTP server closed cleanly');
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
