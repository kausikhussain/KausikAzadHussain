import type { Project } from "../types";

/**
 * Victus: verifiable distributed training prototype (team fork).
 *
 * Verification notes: docs/verification/victus.md
 * Ground truth: kausikhussain/Victus, a fork of AdamSonja/Victus. AdamSonja created the
 * coordinator, PyTorch worker, Merkle/ZK circuit and contracts. Kausik's two commits
 * (fafb682, 28ff9c1) add the whole Next.js dashboard plus coordinator relays and
 * contract/script changes. Never present the training core as Kausik's solo work.
 *
 * Not in the code (never claim): FastAPI, Docker, Redis, GPU pooling, async scheduling,
 * heartbeat-based fault tolerance, throughput or accuracy numbers.
 */
export const victus: Project = {
  slug: "victus",
  title: "Victus",
  tagline: "Verifiable distributed training prototype: gradient averaging with ZK-gated rewards",
  summary:
    "A team prototype in which a Node.js Socket.IO coordinator averages gradients from three PyTorch workers in lockstep, and a Circom/Groth16 Merkle-inclusion proof gates ETH reward claims on a local Hardhat contract. Kausik built the real-time Next.js dashboard and the coordinator relays that feed it.",
  categories: ["ai", "systems", "realtime"],
  featured: true,
  order: 3,
  year: "2026",
  status: { label: "Prototype · team fork", tone: "prototype" },
  accent: "#4cc9ff",
  visual: "distributed-nodes",
  visualCaption:
    "Illustrative animation of the coordinator–worker loop: three workers send gradients, the coordinator averages them and broadcasts new weights. Not a capture of a real run and not real telemetry.",

  overview:
    "Victus asks a narrow question: if several machines train one model together, can contributors be paid only when they can prove they trained on the committed dataset? The answer here is a working prototype with three layers. A central coordinator runs synchronous data-parallel SGD over Socket.IO with three Python/PyTorch workers. A Poseidon Merkle tree commits to the MNIST training data, and a Circom circuit proves that a leaf belongs to that root. A Solidity contract on a local Hardhat chain releases ETH only after the Groth16 proof verifies. On top of this sits the part Kausik built: a Next.js 16 dashboard that shows nodes, training progress, proof state and rewards as events arrive.",
  problem:
    "Distributed training splits work across machines, but the person running the coordinator has no cheap way to check what a contributor actually trained on, and contributors have no guarantee they will be paid. Underneath that sits a systems problem: workers must stay in step, a single slow or dropped worker must not freeze the whole run, and nobody can debug a multi-process training loop by reading three terminal windows.",
  whyItMatters:
    "Paying for compute only makes sense when the work can be verified. Victus is a small, end-to-end way to study that loop: commit to data, train across processes, prove membership, settle on-chain. Keeping the model tiny (a single linear layer on MNIST) keeps attention on coordination, verification and observability rather than model quality.",
  objectives: [
    "Average gradients from several independent worker processes into one global model, step by step.",
    "Commit to the training data with a Merkle root that a zero-knowledge circuit can reason about.",
    "Release rewards on-chain only to registered workers who present a valid Groth16 inclusion proof.",
    "Make the whole run observable in one place: node status, loss, accuracy, proof and reward state, live.",
  ],
  solution:
    "The coordinator (Express + Socket.IO on port 3001) waits until exactly three workers have registered, splits the 60,000 MNIST training samples into contiguous 20,000-sample shards and broadcasts training_start. Each step, every worker computes gradients on a 64-sample batch from its shard and sends them as a flat array. The coordinator sums them per step_id, divides by the number actually received (all three, or fewer if a 5-second timeout fires), applies plain SGD with a learning rate of 0.01 and broadcasts the new weights. This repeats for 500 steps. Separately, a script hashes a shard into a depth-16 Poseidon Merkle tree, and TrainingReward.sol pays an equal share to a registered worker whose proof matches the stored root. Kausik's dashboard joins a dedicated Socket.IO room, keeps state in zustand stores and renders it with recharts and framer-motion. A /worker console connects a browser wallet with ethers v6 to call the contract directly.",
  role: {
    title: "Dashboard & integration engineer (team fork)",
    team:
      "Team project. Victus was created by AdamSonja (upstream AdamSonja/Victus, 4 commits), who wrote the coordinator, the PyTorch worker, the Merkle/ZK circuit and the contracts. Kausik's fork adds 2 commits (25 and 28 February 2026).",
    contributions: [
      "Built the entire frontend/ app, which does not exist upstream: a Next.js 16 / React 19 / TypeScript dashboard with Node Status, Dataset Commitment, Training Progress, Accuracy Graph, ZK Status, Transactions and Reward panels.",
      "Built the /worker console page with Wallet, Health, Reward, Dataset, Training, ZK, Blockchain and Logs panels, wired to a MetaMask or other injected wallet through ethers v6.",
      "Designed the client data layer: one socket.io-client connection fanned out into zustand stores (node, training, zk, reward, wallet, blockchain, worker), charts in recharts, motion in framer-motion and toasts in sonner.",
      "Extended the coordinator with frontend-facing relays: an identify_frontend handshake that moves dashboard sockets into a 'frontend' room, plus nodes_updated, training_update and proof_event relays (proof_generated, proof_verified, reward_released).",
      "Added a Next.js /api/proof route that serves the committed Groth16 proof.json and public.json to the browser for on-chain claims.",
      "Modified TrainingReward.sol, deploy.js and claim.js alongside the dashboard work, so the claim flow reports proof events to the coordinator and the dashboard can trigger claims and a coordinator-side reward split.",
    ],
  },
  stack: [
    { group: "Training workers", items: ["Python", "PyTorch (CPU)", "torchvision · MNIST", "python-socketio", "psutil", "numpy"] },
    { group: "Coordinator", items: ["Node.js", "Express 4", "Socket.IO 4", "In-memory state"] },
    {
      group: "Dashboard (Kausik)",
      items: [
        "Next.js 16 (App Router)",
        "React 19",
        "TypeScript",
        "Tailwind CSS v4",
        "socket.io-client",
        "zustand",
        "recharts",
        "framer-motion",
        "sonner",
        "ethers v6",
      ],
    },
    {
      group: "Verification & rewards",
      items: ["Circom", "circomlib Poseidon", "Groth16 verifier", "Solidity 0.8.28", "Hardhat (local network)"],
    },
  ],
  features: [
    {
      title: "Synchronous gradient averaging",
      detail:
        "Per step_id the coordinator sums flat gradient arrays from the workers, divides by the number received and applies SGD (lr 0.01) to a Float64Array of global weights, then broadcasts them. Workers exchange gradients, not models, so this is parameter-server-style synchronous SGD rather than federated averaging.",
      status: "implemented",
    },
    {
      title: "Registration barrier and data sharding",
      detail:
        "Training starts only once exactly three distinct workers have sent init. The 60,000 MNIST samples are split into contiguous shards by sorted worker name, and each worker wraps its batch index inside its own shard.",
      status: "implemented",
    },
    {
      title: "Step timeout and rejoin",
      detail:
        "A 5-second timer per step lets aggregation finish with fewer gradients when a worker drops. A worker that reconnects with the same id is sent its shard, training_start and the latest weights. There is no heartbeat check, shard reassignment or checkpointing.",
      status: "prototype",
    },
    {
      title: "MNIST logistic-regression workers",
      detail:
        "Each Python worker trains a single nn.Linear(784, 10) with cross-entropy on 64-sample batches, limits itself to about 80% of CPU threads, and reports test accuracy to the coordinator every 50 steps.",
      status: "implemented",
    },
    {
      title: "Live training dashboard",
      detail:
        "Kausik's Next.js overview page hydrates from GET /node/status, then follows nodes_updated and training_update events to render node cards, loss progress, an accuracy chart, proof status and rewards.",
      status: "implemented",
    },
    {
      title: "Worker console with wallet",
      detail:
        "The /worker page connects an injected wallet, claims a reward with the proof served by /api/proof, and can split 1.0 ETH across workers in proportion to their batch counts. Several of its health, block and gas readouts are hardcoded or randomised placeholders rather than measured values.",
      status: "prototype",
    },
    {
      title: "Poseidon Merkle commitment and inclusion circuit",
      detail:
        "build_poseidon_merkle.js hashes a shard's image and label bytes into a depth-16 Poseidon tree. merkle_inclusion.circom proves that a private leaf sits under a public root. The Groth16 artifacts and a sample proof are committed.",
      status: "implemented",
    },
    {
      title: "ZK-gated reward claims",
      detail:
        "TrainingReward.sol holds ETH for exactly three registered workers. claimReward checks that the proof's public input equals the stored Merkle root and that the Groth16 verifier accepts it, then pays an equal share once. It runs on a local Hardhat network only, with the root set in deploy.js.",
      status: "prototype",
    },
    {
      title: "Proof generation inside the app",
      detail:
        "No proof is generated live. /api/proof serves pre-generated proof.json and public.json, and the 'proof generated' event carries placeholder hash, timing and gas values.",
      status: "simulated",
    },
    {
      title: "Node CPU telemetry",
      detail: "The CPU usage shown for coordinator nodes is a random value between 20% and 60%, not a measurement.",
      status: "simulated",
    },
  ],
  architecture: {
    caption:
      "Three PyTorch workers send gradients to a Socket.IO coordinator, which averages them and broadcasts weights. The dashboard joins its own room for live state. A Poseidon Merkle root and Groth16 proof gate payouts from a local Hardhat contract.",
    groups: [
      { id: "workers", label: "Python workers" },
      { id: "coord", label: "Coordinator (Node.js)" },
      { id: "ui", label: "Dashboard (Kausik)" },
      { id: "zk", label: "ZK commitment" },
      { id: "chain", label: "Local chain" },
    ],
    nodes: [
      { id: "w1", label: "Worker 1", sub: "PyTorch · shard 1 of 3", group: "workers", x: 8, y: 16 },
      { id: "w2", label: "Worker 2", sub: "PyTorch · shard 2 of 3", group: "workers", x: 8, y: 40 },
      { id: "w3", label: "Worker 3", sub: "PyTorch · shard 3 of 3", group: "workers", x: 8, y: 64 },
      { id: "coord", label: "Coordinator", sub: "Express + Socket.IO :3001", group: "coord", x: 38, y: 52 },
      { id: "agg", label: "Step aggregator", sub: "sum → average → SGD · 5 s timeout", group: "coord", x: 38, y: 18 },
      { id: "dash", label: "Next.js dashboard", sub: "zustand · recharts · /worker", group: "ui", x: 68, y: 34 },
      { id: "proofapi", label: "/api/proof", sub: "serves committed proof.json", group: "ui", x: 68, y: 66 },
      { id: "merkle", label: "Poseidon Merkle root", sub: "depth 16 over MNIST shard", group: "zk", x: 24, y: 90 },
      { id: "circuit", label: "Groth16 inclusion proof", sub: "merkle_inclusion.circom", group: "zk", x: 50, y: 90 },
      { id: "contract", label: "TrainingReward.sol", sub: "verifyProof → pay share", group: "chain", x: 92, y: 52 },
    ],
    edges: [
      { from: "w1", to: "coord", label: "gradients", kind: "stream" },
      { from: "w2", to: "coord", label: "gradients", kind: "stream" },
      { from: "w3", to: "coord", label: "gradients", kind: "stream" },
      { from: "coord", to: "agg", label: "per step_id", kind: "control" },
      { from: "agg", to: "w1", label: "weights broadcast", kind: "stream" },
      { from: "coord", to: "dash", label: "nodes_updated · training_update", kind: "stream" },
      { from: "dash", to: "coord", label: "identify_frontend", kind: "control" },
      { from: "merkle", to: "circuit", label: "root + witness", kind: "data" },
      { from: "circuit", to: "proofapi", label: "proof.json · public.json", kind: "data" },
      { from: "proofapi", to: "dash", label: "proof", kind: "data" },
      { from: "dash", to: "contract", label: "claimReward (ethers v6)", kind: "data" },
      { from: "merkle", to: "contract", label: "merkleRoot at deploy", kind: "control" },
    ],
  },
  workflow: [
    {
      title: "Commit and deploy",
      detail:
        "build_poseidon_merkle.js hashes a shard of MNIST into a depth-16 Poseidon tree and writes the root and a witness input. deploy.js deploys the Groth16 verifier and TrainingReward with three worker addresses, the root and 1 ETH.",
    },
    {
      title: "Register and wait",
      detail:
        "Each worker connects and sends init with its flattened weights and worker id. The first init seeds the global weights. When the third distinct worker arrives, the coordinator assigns shards and broadcasts training_start.",
    },
    {
      title: "Compute one step",
      detail:
        "Workers request a batch index from a global counter, map it into their own shard, run a forward and backward pass on 64 samples, and send gradients with the step_id and loss.",
    },
    {
      title: "Average and broadcast",
      detail:
        "The coordinator closes the step when three gradients arrive or 5 seconds pass, averages over what it received, applies SGD and broadcasts the new weights. Workers load them and request the next batch, for 500 steps.",
    },
    {
      title: "Watch it live",
      detail:
        "The dashboard sends identify_frontend, joins the 'frontend' room and receives nodes_updated and training_update events, including the accuracy each worker reports every 50 steps.",
    },
    {
      title: "Prove and claim",
      detail:
        "A worker's wallet calls claimReward with the proof served by /api/proof. The contract checks the root and the Groth16 proof, then pays an equal share. claim.js relays proof events to the coordinator, which forwards them to the dashboard.",
    },
  ],
  decisions: [
    {
      title: "Average gradients centrally, in lockstep",
      context:
        "Three processes must end up with one model, and the coordinator should hold the single source of truth for the weights.",
      choice:
        "Workers send gradients, not models. The coordinator averages them per step_id, applies SGD itself and broadcasts the full weight vector back.",
      tradeoff:
        "Every worker always holds identical weights and the update rule stays easy to reason about. The cost is that the slowest worker sets the pace, and full weight and gradient vectors travel as JSON number arrays on every step, which only works because the model is tiny.",
    },
    {
      title: "A 5-second step timeout instead of waiting forever",
      context: "A synchronous barrier deadlocks the whole run if one worker crashes or stalls mid-step.",
      choice:
        "Each step starts a 5-second timer. If it fires, the coordinator averages whatever gradients arrived and moves on. A worker that rejoins with the same id is resynced with its shard and the latest weights.",
      tradeoff:
        "The run keeps moving, but a timed-out step is averaged over fewer samples, and nothing detects a dead worker beyond that timer. This is graceful degradation for a demo, not fault tolerance: there is no heartbeat check, shard reassignment or checkpoint.",
    },
    {
      title: "Separate dashboard sockets from worker sockets",
      context:
        "The dashboard connects to the same Socket.IO server as the workers. Without a distinction it could be counted as a worker and break the three-worker barrier.",
      choice:
        "Kausik added an identify_frontend handshake. The coordinator moves that socket into a 'frontend' room, removes any stale node entry for it and sends dashboard events only to that room.",
      tradeoff:
        "One server serves both training and observability with no extra infrastructure. But nothing is authenticated: any socket can identify as a frontend or emit proof events, so the dashboard trusts whatever the coordinator relays.",
    },
    {
      title: "Prove data membership, not the training itself",
      context: "Proving that a whole SGD run was executed correctly would be far beyond a prototype's budget.",
      choice:
        "The circuit proves only that a leaf belongs to the committed Poseidon Merkle root, and the contract pays a registered worker once that proof verifies against the stored root.",
      tradeoff:
        "The circuit stays small and the on-chain check is a single verifier call. It does not show that the worker actually computed the gradients it sent, so it gates rewards on dataset commitment rather than on verified work.",
    },
  ],
  challenges: [
    {
      problem:
        "Dashboard connections looked like workers to the coordinator, so opening the UI could disturb the worker count that gates training.",
      solution:
        "The identify_frontend event moves dashboard sockets into a dedicated room and deletes any node entry created for them, so only Python workers count toward the barrier.",
    },
    {
      problem:
        "Workers that disconnect mid-run lose their place, and a fresh init would normally look like a brand-new worker.",
      solution:
        "Workers are keyed by name ('Worker N'). A rejoin with the same id gets its original shard, a training_start and the current weights, while the node card flips from Offline back to Training.",
    },
    {
      problem:
        "A circuit cannot branch on whether the current hash is a left or right child when walking up the Merkle path.",
      solution:
        "The circuit computes delta = sibling − current and feeds current + bit·delta and sibling − bit·delta into Poseidon, with the bit constrained to 0 or 1. That is a branch-free conditional swap.",
    },
    {
      problem:
        "The dashboard needed to show proof and reward progress, but no proof is produced at runtime and the contract emits no events.",
      solution:
        "Kausik routed state through the coordinator: claim.js and the browser report proof_event messages, the coordinator relays them as proof_generated, proof_verified and reward_released, and /api/proof serves the committed proof files to the wallet flow. Some of the values shown along the way are placeholders, and this page labels them as simulated.",
    },
  ],
  snippets: [
    {
      title: "Lockstep aggregation with a step timeout",
      language: "javascript",
      source: "project/coordinator/server.js",
      code: `// Close a step when all workers report, or after 5 s with whatever arrived.
socket.on("gradients", (data) => {
  const sid = data.step_id;
  aggregators[sid] ??= {
    accum: new Float64Array(globalWeights.length),
    count: 0,
    timeout: setTimeout(() => finalizeStep(sid), 5000),
  };
  const agg = aggregators[sid];
  for (let i = 0; i < agg.accum.length; i++) agg.accum[i] += data.gradients[i];
  if (++agg.count >= EXPECTED_WORKERS) {
    clearTimeout(agg.timeout);
    finalizeStep(sid);
  }
});

function finalizeStep(sid) {
  const agg = aggregators[sid];
  for (let i = 0; i < globalWeights.length; i++) {
    globalWeights[i] -= LR * (agg.accum[i] / agg.count); // average over gradients received
  }
  if (++stepId >= MAX_STEPS) return io.emit("training_complete");
  io.emit("weights", { step_id: stepId, updated_weights: Array.from(globalWeights) });
  delete aggregators[sid];
}`,
    },
    {
      title: "Worker step: gradients on a 64-sample batch",
      language: "python",
      source: "project/worker/worker.py",
      code: `class LogisticNet(nn.Module):
    def __init__(self):
        super().__init__()
        self.fc = nn.Linear(28 * 28, 10)

    def forward(self, x):
        return self.fc(x.view(x.size(0), -1))

@sio.on("batch_assigned")
def on_batch(data):
    bidx = data["batch_index"]
    # Map the global batch counter into this worker's own shard (wraps around).
    start = shard_start + ((bidx * BATCH_SIZE) % local_size)
    images, labels = shard_batch(start, BATCH_SIZE)  # simplified helper
    if psutil.cpu_percent() > 80:
        time.sleep(0.01)  # crude CPU throttle
    model.zero_grad()
    loss = criterion(model(images), labels)
    loss.backward()
    sio.emit("gradients", {
        "step_id": current_step, "batch_index": bidx,
        "gradients": flatten_grads(model),
        "batch_size": BATCH_SIZE, "loss": loss.item(),
    })`,
    },
    {
      title: "Dashboard: one socket fanned out into stores",
      language: "typescript",
      source: "frontend/hooks/useSocketEvents.ts",
      code: `useEffect(() => {
  const onConnect = () => {
    useNodeStore.getState().setOnline(true);
    socket.emit("identify_frontend"); // join the "frontend" room, never counted as a worker
  };
  socket.on("connect", onConnect);
  socket.on("nodes_updated", (nodes) => useNodeStore.getState().setNodes(nodes));
  socket.on("training_update", (u) => {
    useNodeStore.getState().setStatus("Training");
    if (u.batch !== undefined && u.loss !== undefined) useTrainingStore.getState().updateProgress(u);
    if (u.accuracy !== undefined) useTrainingStore.getState().addAccuracyDataPoint(u);
  });
  socket.on("proof_verified", () => {
    useZkStore.getState().setStatus("Verified");
    useZkStore.getState().setContractVerified(true);
  });
  socket.on("reward_released", () => useRewardStore.getState().releaseReward());
  return () => {
    socket.off("connect", onConnect);
    ["nodes_updated", "training_update", "proof_verified", "reward_released"].forEach((e) => socket.off(e));
  };
}, []);`,
    },
    {
      title: "Branch-free left/right swap in the Merkle circuit",
      language: "circom",
      source: "circuits/merkle_inclusion.circom",
      code: `for (var i = 0; i < depth; i++) {
    // pathIndices[i] must be a bit: 0 = current is left, 1 = current is right
    pathIndices[i] * (1 - pathIndices[i]) === 0;

    delta[i] <== pathElements[i] - current[i];
    hashes[i] = Poseidon(2);
    hashes[i].inputs[0] <== current[i] + pathIndices[i] * delta[i];
    hashes[i].inputs[1] <== pathElements[i] - pathIndices[i] * delta[i];
    current[i + 1] <== hashes[i].out;
}
root === current[depth];

component main { public [root] } = MerkleInclusion(16);`,
    },
  ],
  results: [
    "Public fork with full source: github.com/kausikhussain/Victus.",
    "The Next.js dashboard, /worker console and /api/proof route arrive in Kausik's commits fafb682 (25 Feb 2026) and 28ff9c1 (28 Feb 2026). None of them exist in the upstream AdamSonja/Victus tree.",
    "No benchmark, throughput or accuracy figures are published for this prototype, so none are shown here.",
  ],
  lessons: [
    "A synchronous barrier is easy to write and hard to live with. Even a demo needs an explicit answer to 'what if a worker never replies', and in Victus that answer is a single 5-second timer.",
    "Observability is a protocol decision. Giving the dashboard its own room and event names was what made it safe to open the UI mid-run.",
    "Be exact about what a proof proves. Merkle inclusion shows data membership, not honest computation, and the UI and docs have to say so.",
    "Placeholder values in a dashboard spread quickly. Hardcoded gas, block numbers and CPU figures look like telemetry, so they need to be labelled, or better, replaced with measured values.",
  ],
  future: [
    "Next: heartbeat-based liveness using the lastSeen field the coordinator already records, with shard reassignment when a worker stays silent.",
    "Next: a variable worker count instead of the hardcoded three, in both the coordinator and the reward contract.",
    "Next: generate proofs at runtime and emit contract events, so the dashboard reads real transaction data instead of placeholders.",
    "Next: authenticate sockets so only registered workers can send gradients and only the claim flow can report proof events.",
    "Later: binary tensor transport instead of JSON arrays, so a model larger than logistic regression becomes practical.",
  ],
  links: [{ label: "Source on GitHub", href: "https://github.com/kausikhussain/Victus", kind: "github" }],
  kaiPrompts: [
    "What did Kausik build in Victus?",
    "How does the Victus coordinator average gradients across workers?",
    "What does the zero-knowledge proof in Victus actually prove?",
    "What happens when a Victus worker disconnects mid-training?",
  ],
  sources: [
    "https://github.com/kausikhussain/Victus",
    "https://api.github.com/repos/kausikhussain/Victus/contributors",
    "https://api.github.com/repos/kausikhussain/Victus/commits/fafb682",
    "https://api.github.com/repos/kausikhussain/Victus/commits/28ff9c1",
    "https://api.github.com/repos/AdamSonja/Victus",
    "https://raw.githubusercontent.com/kausikhussain/Victus/HEAD/project/coordinator/server.js",
    "https://raw.githubusercontent.com/kausikhussain/Victus/HEAD/project/worker/worker.py",
    "https://raw.githubusercontent.com/kausikhussain/Victus/HEAD/frontend/package.json",
    "https://raw.githubusercontent.com/kausikhussain/Victus/HEAD/frontend/hooks/useSocketEvents.ts",
    "https://raw.githubusercontent.com/kausikhussain/Victus/HEAD/frontend/hooks/useWorkerSocket.ts",
    "https://raw.githubusercontent.com/kausikhussain/Victus/HEAD/frontend/app/api/proof/route.ts",
    "https://raw.githubusercontent.com/kausikhussain/Victus/HEAD/frontend/lib/web3.ts",
    "https://raw.githubusercontent.com/kausikhussain/Victus/HEAD/blockchain-clean/contracts/TrainingReward.sol",
    "https://raw.githubusercontent.com/kausikhussain/Victus/HEAD/blockchain-clean/scripts/deploy.js",
    "https://raw.githubusercontent.com/kausikhussain/Victus/HEAD/blockchain-clean/hardhat.config.js",
    "https://raw.githubusercontent.com/kausikhussain/Victus/HEAD/circuits/merkle_inclusion.circom",
    "https://raw.githubusercontent.com/kausikhussain/Victus/HEAD/project/worker/build_poseidon_merkle.js",
  ],
};
