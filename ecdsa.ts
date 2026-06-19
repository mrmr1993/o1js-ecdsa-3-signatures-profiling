import { Bool, Bytes, Crypto, ZkProgram, createEcdsa, createForeignCurve } from 'o1js';

export { Bytes32, Ecdsa, Secp256k1, keccakAndEcdsa3 };

class Secp256k1 extends createForeignCurve(Crypto.CurveParams.Secp256k1) {}
class Ecdsa extends createEcdsa(Secp256k1) {}
class Bytes32 extends Bytes(32) {}

// Verify THREE ECDSA-over-secp256k1 + keccak signatures inside a single proof.
const keccakAndEcdsa3 = ZkProgram({
  name: 'ecdsa-3sig',
  publicInput: Bytes32,
  publicOutput: Bool,
  numChunks: 4,
  overrideWrapDomain: 2,

  methods: {
    verifyThreeEcdsa: {
      privateInputs: [
        Bytes32, Bytes32,
        Ecdsa, Secp256k1,
        Ecdsa, Secp256k1,
        Ecdsa, Secp256k1,
      ],
      async method(
        message1: Bytes32,
        message2: Bytes32,
        message3: Bytes32,
        signature1: Ecdsa,
        publicKey1: Secp256k1,
        signature2: Ecdsa,
        publicKey2: Secp256k1,
        signature3: Ecdsa,
        publicKey3: Secp256k1
      ) {
        const ok1 = signature1.verify(message1, publicKey1);
        const ok2 = signature2.verify(message2, publicKey2);
        const ok3 = signature3.verify(message3, publicKey3);
        return { publicOutput: ok1.and(ok2).and(ok3) };
      },
    },
  },
});
