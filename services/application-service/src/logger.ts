import { createLogger } from '@parikshahub/shared';
import { serviceConfig } from './config';

export const logger = createLogger({
  service: serviceConfig.serviceName,
});
