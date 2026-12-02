import { createRequire } from 'node:module';
import { afterEach, expect, it, vi } from 'vitest';
import { simulationOssReference } from '@/features/simulations/evidence-reference';
import { authorizeSimulationOssDownload, authorizeSimulationOssUpload } from '@/features/ilab/adapters/oss-object-store';

const require = createRequire(import.meta.url);

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

it('OSS 轮转后用同一份新凭据生成表单字段、签名和下载地址', async () => {
  vi.stubEnv('SIMULATION_EVIDENCE_OSS_BUCKET', 'evidence-signature-fixture');
  vi.stubEnv('SIMULATION_EVIDENCE_OSS_REGION', 'oss-cn-hangzhou');
  vi.stubEnv('SIMULATION_EVIDENCE_OSS_RAM_ROLE', 'fixture-role');
  const first = { accessKeyId: 'mock-access-key-a', accessKeySecret: 'mock-secret-a', securityToken: 'mock-token-a' };
  const second = { accessKeyId: 'mock-access-key-b', accessKeySecret: 'mock-secret-b', securityToken: 'mock-token-b' };
  const Credential = require('@alicloud/credentials').default;
  let current = first;
  vi.spyOn(Credential.prototype, 'getCredential').mockImplementation(async () => current);
  const Oss = require('ali-oss');
  const checksum = 'a'.repeat(64);
  const descriptorHash = 'b'.repeat(64);
  const reference = simulationOssReference('b30567d8-08b1-4b0b-83d0-a7f27a1e5424', 'chunk', 1, checksum, 65536);
  for (const credential of [first, second]) {
    current = credential;
    const { fields } = await authorizeSimulationOssUpload(reference, 65536, descriptorHash);
    const policy = JSON.parse(Buffer.from(fields.policy, 'base64').toString());
    expect(policy.conditions).toContainEqual(['content-length-range', 65536, 65536]);
    expect(fields['x-oss-credential']).toContain(credential.accessKeyId);
    expect(fields['x-oss-security-token']).toBe(credential.securityToken);
    const when = fields['x-oss-date'].replace(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z$/, '$1-$2-$3T$4:$5:$6Z');
    const verifier = new Oss({ ...credential, stsToken: credential.securityToken,
      region: 'oss-cn-hangzhou', bucket: 'evidence-signature-fixture' });
    expect(fields['x-oss-signature']).toBe(verifier.signPostObjectPolicyV4(policy, new Date(when)));
    const download = new URL((await authorizeSimulationOssDownload(reference)).url);
    expect(download.searchParams.get('x-oss-credential')).toContain(credential.accessKeyId);
    expect(download.searchParams.get('x-oss-security-token')).toBe(credential.securityToken);
  }
});
