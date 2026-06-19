import { setBackend, getBackendPreference, initializeBindings, verify } from 'o1js';
import { Bytes32, Ecdsa, Secp256k1, keccakAndEcdsa3 } from './ecdsa.js';

const backend = (process.env.O1JS_BACKEND ?? 'wasm') as 'wasm' | 'native';
setBackend(backend);
await initializeBindings();
console.log(`=== backend: ${getBackendPreference()} ===`);

function nowMs() {
  return Number(process.hrtime.bigint()) / 1e6;
}

async function timed<T>(label: string, fn: () => Promise<T>): Promise<T> {
  const t0 = nowMs();
  const result = await fn();
  const elapsed = nowMs() - t0;
  console.log(`${label}: ${elapsed.toFixed(1)} ms`);
  return result;
}

function makeSig(text: string) {
  const sk = Secp256k1.Scalar.random();
  const pk = Secp256k1.generator.scale(sk);
  const msg = Bytes32.fromString(text);
  const sig = Ecdsa.sign(msg.toBytes(), sk.toBigInt());
  return { sk, pk, msg, sig };
}

const a = makeSig("what's up");
const b = makeSig('hello world, profiling ecdsa');
const c = makeSig('third sig for 3-sig circuit');

const args = [
  a.msg, b.msg, c.msg,
  a.sig, a.pk,
  b.sig, b.pk,
  c.sig, c.pk,
] as const;

const cs = await timed('analyzeMethods', () => keccakAndEcdsa3.analyzeMethods());
console.log('rows:', cs.verifyThreeEcdsa.rows, ' digest:', cs.verifyThreeEcdsa.digest);

const { verificationKey } = await timed('compile', async () => keccakAndEcdsa3.compile());

// Warmup: first prove pays one-time per-process setup costs. Discard the
// proof and force GC so the timed prove below isn't competing for memory.
{
  const { proof: _ } = await timed('prove (warmup)', () =>
    keccakAndEcdsa3.verifyThreeEcdsa(...args)
  );
}
if (typeof global.gc === 'function') global.gc();

const { proof } = await timed('prove (3 sigs, timed)', () =>
  keccakAndEcdsa3.verifyThreeEcdsa(...args)
);
proof.publicOutput.assertTrue('proof publicOutput should be true');

const ok = await timed('verify (standalone)', () => verify(proof, verificationKey));
const ok2 = await timed('verify (program)', () => keccakAndEcdsa3.verify(proof));
console.log(`verify ok=${ok} programVerifyOk=${ok2}`);

console.log(`=== done (${backend}) ===`);
