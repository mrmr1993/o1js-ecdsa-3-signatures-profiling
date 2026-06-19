# ecdsa-profile

A small benchmark that measures the cost of verifying ECDSA-over-secp256k1 +
keccak signatures inside a single [o1js](https://github.com/o1-labs/o1js)
`ZkProgram` proof, comparing the **native** and **wasm** proving backends.

The circuit (`ecdsa.ts`) verifies **three** signatures in one proof. The driver
(`profile.ts`) times each stage — `analyzeMethods`, `compile`, `prove`, and
`verify` — and prints them to stdout.

## Requirements

- Node.js 22+
- Linux x64 (the native backend dependency is `@o1js/native-linux-x64`)

## Setup

```sh
npm install
```

## Running

The driver picks its backend from the `O1JS_BACKEND` environment variable
(`native` or `wasm`, defaulting to `wasm`). `node --expose-gc` is required so the
warmup phase can force a GC between the discarded warmup proof and the timed
proof.

Two convenience scripts are provided:

```sh
npm run profile:native   # O1JS_BACKEND=native
npm run profile:wasm     # O1JS_BACKEND=wasm
```

### Generating `run-native-3sig-warm.log`

This log is the native backend run with the warmup-then-timed proving sequence.
It was produced with:

```sh
npm run profile:native > run-native-3sig-warm.log
```

Equivalently, without the npm script:

```sh
O1JS_BACKEND=native node --expose-gc --import tsx profile.ts > run-native-3sig-warm.log
```

Expect the full run to take a few minutes — `compile` and each `prove` are tens
of seconds on their own.

## Checked-in logs

The `run-*.log` files are sample benchmark outputs kept for reference. The
`*-3sig*` logs match the circuit and driver currently in the repo; the others
were captured with earlier versions of the driver (a 2-signature circuit with
two sequential proves) and are kept only for historical comparison.

| Log | Backend | Notes |
| --- | --- | --- |
| `run-native-3sig-warm.log` | native | current circuit, warmup + timed prove |
| `run-native-3sig.log` | native | current circuit, single timed prove |
| `run-wasm-3sig.log` | wasm | current circuit |
| `run-native.log` | native | older 2-signature driver, two sequential proves |
| `run-wasm.log` | wasm | older 2-signature driver, two sequential proves |
| `run-native-2sig.log` | native | older 2-signature driver (captured proving error) |
