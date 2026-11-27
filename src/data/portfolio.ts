export interface ProfileStat {
  readonly value: string;
  readonly label: string;
}

export interface Profile {
  readonly name: string;
  readonly handle: string;
  readonly role: string;
  readonly eyebrow: string;
  readonly lede: string;
  readonly university: string;
  readonly bioParagraphs: readonly [string, string];
  readonly location: string;
  readonly status: string;
  readonly email: string;
  readonly github: string;
  readonly stats: readonly ProfileStat[];
}

export interface SkillCategory {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly tags: readonly string[];
}

export interface Project {
  readonly id: string;
  readonly title: string;
  readonly year: string;
  readonly category: string;
  readonly summary: string;
  readonly repoUrl: string;
  readonly bullets: readonly string[];
  readonly snippet: string;
  readonly stack: readonly string[];
}

export type HotspotId = 'projects' | 'skills' | 'about' | 'contact';

export interface Hotspot {
  readonly id: HotspotId;
  readonly label: string;
  readonly shortcut: '1' | '2' | '3' | '4';
  readonly subtitle: string;
}

export const PROFILE: Profile = {
  name: 'Matthaios Bonis',
  handle: 'matt.bonis',
  role: 'Systems Programmer & Compiler Engineer',
  eyebrow: '// systems programming · compiler engineering',
  lede: 'I build the invisible foundations. My focus lives at the boundary between hardware and software — custom Linux schedulers, multi-threaded servers in C, type-checkers that walk ASTs, and full-stack systems where performance is a first-class concern, not an afterthought.',
  university: 'National and Kapodistrian University of Athens',
  bioParagraphs: [
    'Computer Science student at the National and Kapodistrian University of Athens (NKUA), focused on operating systems, compiler construction, and concurrent systems programming. I enjoy reading kernel source trees, tracing lock contention, and turning theoretical language semantics into fast, predictable code.',
    'From patching Linux 6.14 scheduler classes and writing POSIX-compliant multi-threaded daemons in C to building static analyzers and full-stack platforms, I approach every layer with a systems-level mindset: explicit memory ownership, clean abstractions, and measurable performance.',
  ],
  location: 'Greece · CET · open to remote',
  status: 'open to systems & compiler roles',
  email: 'bonismat20@gmail.com',
  github: 'https://github.com/Mantb',
  stats: [
    { value: '4', label: 'flagship projects shipped' },
    { value: '~24k', label: 'lines of code in featured work' },
    { value: 'C · C++ · Java', label: 'primary languages' },
    { value: 'linux 6.14', label: 'kernel tree patched' },
  ],
};

export const SKILLS: readonly SkillCategory[] = [
  {
    id: 'systems-kernel',
    title: 'Systems & Kernel',
    description:
      'Low-level OS internals, POSIX concurrency primitives, custom scheduling policies, and memory-safe systems code in C/C++.',
    tags: ['C', 'C++', 'Linux 6.14', 'POSIX Threads', 'sched_class', 'fork/exec', 'GDB'],
  },
  {
    id: 'compilers-tooling',
    title: 'Compilers & Tooling',
    description:
      'Lexical/syntax pipelines, multi-pass AST visitors, symbol tables, static type checking, vtable & offset layout generation.',
    tags: ['Java', 'AST Visitors', 'Type Checking', 'Symbol Tables', 'VTable Layout', 'Make / CMake'],
  },
  {
    id: 'fullstack-data',
    title: 'Full-Stack & Data',
    description:
      'Transactional backends, relational schema design, row-level locking, and responsive TypeScript web applications.',
    tags: ['TypeScript', 'Node.js', 'PostgreSQL', 'Row Locking', 'REST APIs', 'Three.js'],
  },
  {
    id: 'ml-research',
    title: 'ML & Research',
    description:
      'Matrix factorization recommenders from scratch and reproducible deep learning experiments with PyTorch.',
    tags: ['PyTorch', 'Python', 'CNN / FNN', 'Biased MF', 'NumPy', 'Kaggle T4x2'],
  },
];

export const PROJECTS: readonly Project[] = [
  {
    id: 'grr-scheduler',
    title: 'Custom Linux GRR Scheduler',
    year: '2024',
    category: 'Kernel · C',
    summary:
      'Custom Group Round-Robin scheduling class integrated into the Linux 6.14 kernel with SMP load balancing and heterogeneous core awareness.',
    repoUrl: 'https://github.com/Hadjitofis/Os_project1',
    bullets: [
      'Full RR pipeline across enqueue, dequeue, tick, and yield hooks',
      'balance_grr for cross-CPU runqueue rebalancing under contention',
      'grr_performance_mask targeting asymmetric performance cores',
      'double_lock_balance for deadlock-free runqueue migration',
    ],
    snippet: 'enqueue_task_grr',
    stack: ['C', 'Linux 6.14', 'sched_class', 'SMP'],
  },
  {
    id: 'minijava-checker',
    title: 'MiniJava Static Checker',
    year: '2024',
    category: 'Compilers · Java',
    summary:
      'Two-pass static semantic analyzer for MiniJava performing symbol resolution, inheritance validation, type checking, and memory offset layout.',
    repoUrl: 'https://github.com/Mantb/compilers-hw2',
    bullets: [
      'Symboltlb (Pass 1) collecting classes, fields, methods, and inheritance chains',
      'TypeCheckVisitor (Pass 2) enforcing static type rules and override signatures',
      'vtable build constructing virtual method dispatch tables per class',
      'offset layout computing deterministic field and method byte offsets',
    ],
    snippet: 'resolveMethod',
    stack: ['Java', 'AST', 'Type Checker', 'VTable'],
  },
  {
    id: 'jms-coord',
    title: 'jms_coord — Multi-Threaded Job Server',
    year: '2024',
    category: 'Systems · C',
    summary:
      'Concurrent job coordinator and worker pool in C using POSIX threads, named pipes, and process supervision for reliable command execution.',
    repoUrl: 'https://github.com/disyspro/hw2-Mantb',
    bullets: [
      'Monitor pattern synchronizing worker threads with mutexes and condvars',
      'fork / execvp spawning isolated child processes with status tracking',
      'read_line / write_all framing helpers handling partial I/O and EINTR',
      'graceful shutdown draining active queues and reaping child PIDs',
    ],
    snippet: 'pthread_mutex_lock(&queue_lock)',
    stack: ['C', 'pthreads', 'POSIX IPC', 'Sockets/FIFOs'],
  },
  {
    id: 'tedy-platform',
    title: 'Tedy — Event Platform w/ BMF Recommendations',
    year: '2025',
    category: 'Full-stack · TS',
    summary:
      'Full-stack event discovery and ticketing platform featuring a custom Biased Matrix Factorization recommender and transactional seat booking.',
    repoUrl: 'https://github.com/panteliskts/matbon_tedy',
    bullets: [
      'BMF from scratch trained with SGD on user-event interaction matrices',
      'signal blending combining explicit ratings, clicks, and recency decay',
      'booking safety FOR UPDATE preventing double-booking under concurrency',
      'popularity fallback serving cold-start users with trending local events',
    ],
    snippet: 'e = r_ui - (mu + b_u + b_i + p_u.dot(q_i))',
    stack: ['TypeScript', 'PostgreSQL', 'BMF', 'REST'],
  },
  {
    id: 'wikiart-dl',
    title: 'WikiArt Image Classification (FNN & CNN)',
    year: '2025',
    category: 'Deep Learning · PyTorch',
    summary:
      'Controlled empirical comparison of Feedforward and Convolutional Neural Networks on WikiArt style classification with reproducible training.',
    repoUrl: 'https://github.com/Mantb/dl-image-classification',
    bullets: [
      'FNN baseline F1 0.4943 establishing a dense-layer benchmark',
      'CNN §2.3 F1 0.5539 outperforming baseline via spatial feature extraction',
      'Optimizer sweep benchmarking AdamW, SGD+Momentum, and LR schedules',
      'seed=42 Kaggle T4x2 deterministic pipeline with logged metrics',
    ],
    snippet: 'class CNN(nn.Module)',
    stack: ['Python', 'PyTorch', 'CNN', 'Kaggle T4x2'],
  },
];

export const HOTSPOTS: readonly Hotspot[] = [
  {
    id: 'projects',
    label: 'Projects',
    shortcut: '1',
    subtitle: 'Kernel, compilers, systems & ML builds',
  },
  {
    id: 'skills',
    label: 'Skills',
    shortcut: '2',
    subtitle: 'Core stack, tooling & domains',
  },
  {
    id: 'about',
    label: 'About',
    shortcut: '3',
    subtitle: 'Background, NKUA & engineering ethos',
  },
  {
    id: 'contact',
    label: 'Contact',
    shortcut: '4',
    subtitle: 'Email, GitHub & availability',
  },
];
