import { applyProviderStatus, retryDelayMs, signSelection, verifySelection } from './delivery';
import { generateKeyPairSync } from 'node:crypto';

const keys = generateKeyPairSync('ed25519');
const signed = signSelection('phase-6-scenario-document', keys.privateKey.export({ type: 'pkcs8', format: 'pem' }).toString());
if (!verifySelection('phase-6-scenario-document', signed.signature, keys.publicKey.export({ type: 'spki', format: 'pem' }).toString())) throw new Error('valid signature did not verify');
if (verifySelection('tampered', signed.signature, keys.publicKey.export({ type: 'spki', format: 'pem' }).toString())) throw new Error('tampered signature verified');
if (applyProviderStatus('DELIVERED', 'FAILED') !== 'DELIVERED') throw new Error('out-of-order callback regressed delivery');
if (retryDelayMs(3, 100, 1000, () => 0.5) !== 300) throw new Error('retry jitter is incorrect');
console.log(JSON.stringify({ scenario: 'Phase 6 primitives', signature: 'passed', callbackOrdering: 'passed', retryBackoff: 'passed', providerIntegrations: 'simulator-only' }));
