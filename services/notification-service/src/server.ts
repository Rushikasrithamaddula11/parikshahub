import 'dotenv/config';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { authContextMiddleware, createErrorHandler, notFoundHandler, requestIdMiddleware, requireRoles } from '@parikshahub/shared';
import { logger } from './service-logger';
import { verifyHmacCallback, verifySelection } from './delivery';

export function createApp() {
  const app = express();
  app.disable('x-powered-by'); app.use(helmet()); app.use(cors());
  app.use(express.json({ limit: '1mb', verify: (req, _res, buf) => { (req as express.Request & { rawBody?: string }).rawBody = buf.toString('utf8'); } }));
  app.use(requestIdMiddleware()); app.use(authContextMiddleware());
  app.get('/health', (_req, res) => res.json({ status: 'ok', service: 'notification-service', providers: { sms: process.env.SMS_PROVIDER ?? 'SIMULATOR', whatsapp: process.env.WHATSAPP_PROVIDER ?? 'SIMULATOR', email: process.env.EMAIL_PROVIDER ?? 'SIMULATOR' } }));
  app.get('/api/notifications', requireRoles('EXAM_ADMIN', 'SYSTEM'), (_req, res) => res.status(503).json({ error: { code: 'DATABASE_NOT_CONFIGURED', message: 'Configure notification-service DATABASE_URL and run its migration.' } }));
  app.get('/api/notifications/metrics', requireRoles('EXAM_ADMIN', 'SYSTEM'), (_req, res) => res.json({ providerMode: 'simulator', database: 'not-connected', note: 'Live metrics require DATABASE_URL.' }));
  app.post('/api/providers/:provider/callback', (req, res) => {
    const provider = req.params.provider.toLowerCase(); const secret = process.env[`${provider.toUpperCase()}_CALLBACK_SECRET`];
    if (!verifyHmacCallback((req as typeof req & { rawBody?: string }).rawBody ?? '', req.header('x-provider-signature'), secret)) return res.status(401).json({ error: { code: 'INVALID_CALLBACK_SIGNATURE' } });
    return res.status(202).json({ accepted: true, persisted: false, note: 'Callback authentication passed; DATABASE_URL is required for durable processing.' });
  });
  app.post('/api/selection-notifications/verify', (req, res) => {
    const { payload, signature, publicKey } = req.body ?? {};
    if (typeof payload !== 'string' || typeof signature !== 'string' || typeof publicKey !== 'string') return res.status(400).json({ error: { code: 'INVALID_INPUT' } });
    return res.json({ authentic: verifySelection(payload, signature, publicKey), checksum: require('node:crypto').createHash('sha256').update(payload).digest('hex') });
  });
  app.use(notFoundHandler()); app.use(createErrorHandler(logger)); return app;
}
if (require.main === module) { const port = Number(process.env.PORT ?? 3014); createApp().listen(port, () => logger.info('notification-service listening', { port })); }
