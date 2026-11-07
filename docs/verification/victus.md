# Verification: Victus (`src/content/projects/victus.ts`)

Repo: https://github.com/kausikhussain/Victus (fork of https://github.com/AdamSonja/Victus)
Research digest: `docs/research/verified-facts.json` (Victus entry), `docs/research/summary.txt`.
Raw files re-read for this page on 2026-11-07: `project/coordinator/server.js`, `project/worker/worker.py`,
`frontend/hooks/useSocketEvents.ts`, `circuits/merkle_inclusion.circom`, `blockchain-clean/contracts/TrainingReward.sol`.

Base for raw links below: `https://raw.githubusercontent.com/kausikhussain/Victus/HEAD/`

## Claims → evidence

| Claim on the page | Evidence |
| --- | --- |
| Team project; repo is a fork of AdamSonja/Victus | https://github.com/kausikhussain/Victus ("forked from AdamSonja/Victus"); https://api.github.com/repos/AdamSonja/Victus |
| AdamSonja 4 commits, kausikhussain 2 commits | https://api.github.com/repos/kausikhussain/Victus/contributors |
| AdamSonja wrote coordinator, worker, circuit, contracts | Upstream "Initial commit - Distributed AI + ZK + Blockchain" (https://api.github.com/repos/kausikhussain/Victus/commits?per_page=30) |
| Kausik's commits dated 25 Feb 2026 (fafb682) and 28 Feb 2026 (28ff9c1) | https://api.github.com/repos/kausikhussain/Victus/commits?per_page=30 |
| Kausik added the entire `frontend/` Next.js dashboard, absent upstream | https://api.github.com/repos/kausikhussain/Victus/commits/fafb682; upstream tree https://api.github.com/repos/AdamSonja/Victus/git/trees/HEAD?recursive=1 (no `frontend/`) |
| Kausik added `/worker` page and worker panels (Wallet, Health, Reward, Dataset, Training, ZK, Blockchain, Logs) | https://api.github.com/repos/kausikhussain/Victus/commits/28ff9c1; `frontend/app/worker/page.tsx` |
| Kausik added `/api/proof` route serving committed proof.json / public.json | fafb682; `frontend/app/api/proof/route.ts` |
| Kausik modified server.js (+124/-7), claim.js (+18), TrainingReward.sol (+24), deploy.js | fafb682, 28ff9c1 diffs (see owner-confirm: per-line attribution of server.js not inspected) |
| Dashboard stack: Next.js 16, React 19, TypeScript, Tailwind v4, socket.io-client, zustand, recharts, framer-motion, sonner, ethers v6 | `frontend/package.json` (next 16.1.6, react 19.2.3); `frontend/lib/web3.ts` |
| Dashboard emits `identify_frontend`; listens to nodes_updated, training_update, proof_generated, proof_verified, reward_released; zustand stores | `frontend/hooks/useSocketEvents.ts` |
| Dashboard hydrates from GET /node/status | `frontend/hooks/useSocketEvents.ts` (fetchInitialState); `project/coordinator/server.js` |
| Coordinator: Express 4 + Socket.IO 4 on port 3001, in-memory state | `project/coordinator/package.json`; `project/coordinator/server.js` |
| Exactly 3 workers (EXPECTED_WORKERS = 3) barrier before training_start | `project/coordinator/server.js` |
| 60,000 samples split into contiguous shards by sorted worker name (20,000 each) | `project/coordinator/server.js` (assignShards) |
| Per-step aggregation: sum, divide by count received, 5,000 ms timeout, SGD lr 0.01, broadcast `weights` | `project/coordinator/server.js` (gradients handler, finalizeStep) |
| MAX_STEPS = 500, then `training_complete` | `project/coordinator/server.js` |
| Gradients, not models, are exchanged (not federated averaging) | `project/worker/worker.py` (flatten_grads), server.js |
| Rejoin with same id resends shard, training_start, latest weights | `project/coordinator/server.js` (init handler) |
| No heartbeat check: `lastSeen`/`lastHeartbeat` recorded but never read | `project/coordinator/server.js` |
| Worker model: nn.Linear(784, 10), CrossEntropyLoss, batch 64, accuracy every 50 steps | `project/worker/worker.py` |
| CPU-only, ~80% thread limit, 10 ms sleep above 80% CPU | `project/worker/worker.py`; `project/README.md` |
| Poseidon Merkle tree depth 16 over a shard (default 0–20000) | `project/worker/build_poseidon_merkle.js` |
| Circuit: MerkleInclusion(16), public root, branch-free swap via delta | `circuits/merkle_inclusion.circom` |
| Groth16 artifacts and sample proof committed; no live proof generation | repo tree (.zkey/.ptau/.r1cs, proof.json/public.json); `frontend/app/api/proof/route.ts` |
| TrainingReward: 3 workers, equal share (msg.value / 3), root check + verifyProof, hasClaimed, transfer; distributeRewards; emergencyWithdraw; no events | `blockchain-clean/contracts/TrainingReward.sol` |
| deploy.js funds 1 ETH; root hardcoded | `blockchain-clean/scripts/deploy.js` |
| Local Hardhat network only | `blockchain-clean/hardhat.config.js` (no networks); `blockchain-clean/deployed.json` (deterministic local address) |
| /worker distributes 1.0 ETH proportional to batch counts | `frontend/lib/web3.ts` (distributeAllRewards) |
| Simulated: CPU usage random (20 + rand·40) | `project/coordinator/server.js` |
| Simulated/placeholder: proof hash/time/gas, block number, confirmations, gas used, health metric | `frontend/hooks/useWorkerSocket.ts`; `blockchain-clean/scripts/claim.js`; `frontend/lib/web3.ts` |
| No socket authentication; any socket can emit proof_event / gradients | `project/coordinator/server.js` (CORS '*', no auth) |
| No benchmark/throughput/accuracy numbers published | Whole repo (none found) |

## Deliberately NOT claimed (not in the code)

FastAPI, Docker, Redis, GPU pooling, async scheduling, heartbeat-based fault tolerance, checkpointing,
public testnet deployment ("Polygon Amoy" label in UI has no deployment evidence), any metric.
The `/worker` header text "Local GPU Compute Runtime" is not repeated: training is CPU-only.

## Snippets

All four snippets are simplified adaptations (not verbatim; the fetch tool limits quoting):
- Aggregation: `project/coordinator/server.js` (logic per gradients handler + finalizeStep).
- Worker step: `project/worker/worker.py` (`shard_batch` is a simplifying stand-in for the inline batch stacking).
- Dashboard: `frontend/hooks/useSocketEvents.ts` (store action argument shapes simplified).
- Circuit: `circuits/merkle_inclusion.circom`.

## Owner must confirm

1. The coordinator relays (`identify_frontend`, `nodes_updated`, `training_update`, `proof_event` relay) are attributed to Kausik because they arrived in fafb682 (+124/-7 to server.js) and match the dashboard's needs, but the server.js diff was not inspected line by line. Confirm these were your changes.
2. Confirm you made the TrainingReward.sol (+24), deploy.js and claim.js (+18) changes, and what they were (for example whether `distributeRewards` was your addition).
3. Confirm the team description: was AdamSonja the only other contributor, and is there a team or event name you want shown?
4. Year shown as 2026 (all commits Feb 2026). Confirm.
5. The page labels several dashboard readouts as placeholders or simulated (CPU usage, gas, block numbers, confirmations, proof timing). If any of these were later replaced by measured values in an unpublished branch, tell us and we will update the statuses.
