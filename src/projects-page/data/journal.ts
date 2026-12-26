import DiscernMatchAdmin1 from '../../assets/works/DiscernMatchAdmin1.png';
import QIANets5 from '../../assets/works/QIANets5.jpg';
import Medvice1 from '../../assets/works/Medvice1.jpg';
import CIFAR10Project1 from '../../assets/works/CIFAR10Project1.jpg';
import LedgerAPI1 from '../../assets/works/LedgerAPI1.png';

export interface JournalEntry {
  slug: string;
  title: string;
  image: string;
  readTime: string;
  date: string;
  repo?: string;
  /** Paragraphs of body copy. Omitted entries fall back to a placeholder. */
  body?: string[];
}

export const JOURNAL_ENTRIES: JournalEntry[] = [
  {
    slug: 'building-a-concurrency-safe-banking-ledger-api',
    title: 'LedgerAPI: A Banking Ledger That Proves Its Own Correctness',
    image: LedgerAPI1,
    readTime: '2 min read',
    date: 'Aug 7, 2026',
    repo: 'https://github.com/edwardmagongo/LedgerAPI',
    body: [
      "LedgerAPI is a banking ledger REST API in Spring Boot — accounts, deposits, withdrawals, and account-to-account transfers. The CRUD isn't the point; the point is that concurrent transfers against the same account provably cannot corrupt a balance, backed by tests that were confirmed to fail when the safeguard is removed.",
      "The stack is Java 21, Spring Boot 3.5, Spring Data JPA, Spring Security with JWT, and PostgreSQL 16 with Flyway owning the schema — Hibernate runs with ddl-auto=validate and refuses to start if the entities and migrations disagree. Controllers stay thin and delegate to services; JPA entities never cross the controller boundary, every response is a DTO.",
      "Two transfers hitting the same account at once can both read the same balance, both compute the same subtraction, and both write the same result — one debit silently vanishes. LedgerAPI prevents that with optimistic locking: a @Version column on Account, plus a bounded retry loop with full-jitter backoff that lives outside the transaction boundary, in a separate bean from the single-attempt executor it retries. That structural split matters — get it wrong and either the lock failure surfaces too late to catch, or the retry silently bypasses Spring's transactional proxy entirely.",
      "149 automated tests back it up, including a dedicated concurrency suite that hammers a single account with real thread contention rather than mocked-away races — 20 threads transferring out of one account, 20 sources fanning into one destination, concurrent overdraft attempts where exactly the affordable number succeed. Every money-moving endpoint also accepts an idempotency key, fingerprinted and enforced by a database unique constraint, so a client that times out can retry safely without double-moving money.",
      "It's deployed for real: Terraform provisions ECS Fargate, RDS, and an ALB on AWS, and GitHub Actions tests, builds, and rolls out every push to main using OIDC federation — no long-lived AWS credentials in the repo.",
    ],
  },
  {
    slug: 'building-discern-match-inside-the-monorepo',
    title: 'Building Discern Match: Inside the Monorepo',
    image: DiscernMatchAdmin1,
    readTime: '2 min read',
    date: 'Jul 3, 2026',
    repo: 'https://github.com/edwardmagongo/Discern-Match',
    body: [
      "Discern·Match is a faith-centered introduction and community platform for Christian singles — three apps, one backend, no swipe, no feed, no streaks. Members onboard through a 15-step reflective process, then receive one curated introduction a week and join a four-week faith circle of 8–16 people, grouped by season and region.",
      'The repo is a pnpm workspace orchestrated by Turborepo. apps/web is Next.js 15.5 (App Router, React 19), static + ISR on Vercel. apps/mobile is React Native 0.81 on Expo SDK 54, shipped to iOS and Android through EAS. apps/admin is Next.js again, gated behind JWT auth and TOTP 2FA. Everything talks to services/backend — NestJS 11 on Express 5, Prisma over Postgres 16 with pgvector, Redis for queues and caching, Socket.io for realtime.',
      "The schema runs to 30 Prisma models. The interesting one is Reflection — each onboarding answer gets embedded through Voyage AI's voyage-4 into a 1024-dimension pgvector, which feeds directly into match scoring.",
      "Every Friday at 06:00 UTC, a scheduler enumerates eligible users and queues a curation job per person. Each candidate is scored against six weighted components — intention alignment, season compatibility, values overlap, faith practice, reflection resonance, lifestyle fit — and a short 'why these two' line gets generated through the Anthropic API. Nothing ships automatically, however high the score: everything at 0.5 and above enters a human matchmaker queue for approval, and anything lower is dropped. If the model call fails, a deterministic fallback scores on values overlap plus the mean cosine similarity of the pair's stored reflection embeddings.",
      "Faith circles get assembled Sunday nights by a small constraint solver — gender balance within one, 8 to 16 members, age spread under six years. Members can't message one-on-one until day 14 of the circle; the unlock is enforced server-side, not just hidden in the UI. Sabbath mode defers push notifications from Saturday sunset to Sunday sunset, computed per user's timezone.",
    ],
  },
  {
    slug: 'quantum-inspired-compression-what-neurips-taught-me',
    title: 'Quantum-Inspired Compression: What NeurIPS Taught Me',
    image: QIANets5,
    readTime: '1 min read',
    date: 'Jan 7, 2025',
    repo: 'https://github.com/edwardmagongo/Quantum-Inspired-Model-Compression',
    body: [
      'QIANets — Quantum-Integrated Adaptive Networks — is a model compression framework built with a team at Algoverse AI Research, applying quantum-inspired techniques to convolutional neural networks. The work was recognized at NeurIPS 2024’s ML and Compression workshop.',
      'The core idea borrows three techniques from quantum computing without needing actual quantum hardware: pruning based on quantum measurement principles, tensor decomposition to factorize large weight matrices, and annealing-based matrix factorization to optimize that factorization. All three run on ordinary hardware — quantum-inspired, not quantum.',
      'Tested on CIFAR-10 across GoogLeNet, ResNet-18, and DenseNet: GoogLeNet held 86% test accuracy after compression (down from a 94% baseline) at a 1.9x compression ratio. ResNet-18 came in at 87% accuracy against a 93% baseline, 1.6x compression. DenseNet held the most accuracy of the three — 88% against 94%, at 1.8x compression. Latency fell 13–36% depending on the model, and each compressed network retained 91–94% of its baseline accuracy.',
    ],
  },
  {
    slug: 'building-medvice-a-symptom-checker-api-in-flask',
    title: 'Building Medvice: A Symptom-Checker API in Flask',
    image: Medvice1,
    readTime: '1 min read',
    date: 'Oct 22, 2024',
    body: [
      "Medvice Enterprises B.V. builds an app that gives people accessible medical advice from healthcare experts — everything from stomach pain to slurred speech. Working on a four-person team (Harini S, JoonWon Lee, Tanay Patel, and me), the brief was a JSON parser for medical data: take raw input — symptoms, age, gender — and turn it into structured, validated JSON the rest of the system could use.",
      'The backend ran on Flask, containerized with Docker — a docker-compose.yml defining the web service, a Dockerfile handling the base image and dependencies. SQLite sat behind SQLAlchemy, with Flask-Migrate managing schema changes as the models evolved.',
      'Each medical entity — Disease, AgeDistribution, and the rest — became a SQLAlchemy model, wired together with relationships (a disease has many age distributions) and serialized to JSON through an as_dict property. The API itself was organized into Blueprints, one per resource, with standard CRUD routes over GET, POST, PUT, and DELETE — request.get_json() in, jsonify() out.',
      "The harder part was nested symptom data — characteristics like nature, location, intensity, character, and extent don't flatten into a single table row. A recursive helper walked that structure symptom by symptom, committing each piece through a database session with rollback on failure.",
    ],
  },
  {
    slug: 'training-a-cnn-on-cifar-10-end-to-end',
    title: 'Training a CNN on CIFAR-10, End to End',
    image: CIFAR10Project1,
    readTime: '1 min read',
    date: 'Sep 25, 2024',
    repo: 'https://github.com/edwardmagongo/Model-cifar10-image-classification-edwardmagongo',
    body: [
      "A single-file Keras CNN for CIFAR-10 — ten classes, 32×32 color images, the standard first benchmark for image classification. The point wasn't a novel architecture; it was getting every stage of the pipeline right: augmentation, regularization, scheduling, evaluation.",
      'Three convolutional blocks — 64, 128, then 256 filters, each block a pair of 3×3 convolutions followed by batch normalization, with dropout climbing from 0.3 to 0.5 as the network gets deeper. Global average pooling instead of a flatten layer feeds into a 512-unit dense layer before the 10-way softmax output.',
      "Data augmentation — rotation, width/height shift, horizontal flip, zoom — runs through Keras's ImageDataGenerator so the model never sees the exact same image twice. Training uses Adam, up to 50 epochs at a batch size of 64, with early stopping (patience 10, best weights restored) and a reduce-on-plateau schedule that halves the learning rate when validation loss stalls.",
      'Past the accuracy number, the script pulls out the actual misclassified images and plots them against their predicted labels — a faster way to see what the model is confusing than staring at a confusion matrix.',
    ],
  },
];
