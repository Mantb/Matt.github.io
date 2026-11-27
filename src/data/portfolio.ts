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

export type ProjectStatus = 'in-progress' | 'shipped';

export interface Project {
  readonly id: string;
  readonly title: string;
  readonly year: string;
  readonly category: string;
  readonly status?: ProjectStatus;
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
  role: 'Embedded Systems & Kernel Engineer',
  eyebrow: '// embedded systems · linux kernel · hardware-software integration',
  lede: 'I engineer at the hardware–software boundary — embedded Linux bring-up, custom Linux kernel schedulers, deterministic C/C++ daemons, and low-level systems where memory, timing, and predictability are first-class constraints.',
  university: 'National and Kapodistrian University of Athens',
  bioParagraphs: [
    'Computer Science student at the National and Kapodistrian University of Athens (NKUA), specializing in embedded systems, operating systems, and low-level systems programming. I enjoy working close to the metal — from peripheral buses and embedded Linux device interfaces to kernel scheduling internals and computer architecture.',
    'Whether patching Linux 6.14 scheduler classes, writing POSIX-compliant multi-threaded servers in C, or building Raspberry Pi hardware-interfacing nodes, I approach every layer with an embedded mindset: explicit memory ownership, minimal overhead, and deterministic execution.',
  ],
  location: 'Greece · CET · open to remote',
  status: 'open to embedded & systems roles',
  email: 'bonismat20@gmail.com',
  github: 'https://github.com/Mantb',
  stats: [
    { value: '4', label: 'featured systems builds' },
    { value: 'C · C++', label: 'primary systems languages' },
    { value: 'linux 6.14', label: 'kernel tree patched' },
    { value: 'RPi / ARM', label: 'active hardware target' },
  ],
};

export const SKILLS: readonly SkillCategory[] = [
  {
    id: 'embedded-hardware',
    title: 'Embedded Systems & Hardware',
    description:
      'Embedded Linux bring-up, Raspberry Pi / ARM targets, peripheral bus interfacing, and deterministic hardware–software integration.',
    tags: ['C', 'C++', 'Embedded Linux', 'Raspberry Pi / ARM', 'GPIO / I2C / SPI / UART', 'libgpiod / ioctl'],
  },
  {
    id: 'systems-kernel',
    title: 'Linux Kernel & Concurrency',
    description:
      'OS internals, custom scheduling policies, POSIX concurrency primitives, IPC, process supervision, and low-level debugging.',
    tags: ['Linux 6.14', 'sched_class', 'POSIX Threads', 'IPC / Sockets / FIFOs', 'GDB / Valgrind', 'Make / CMake'],
  },
  {
    id: 'architecture-compilers',
    title: 'Architecture & Compilers',
    description:
      'Computer architecture, ABI and memory offset layout, vtable dispatch, static semantic analysis, and cross-compilation toolchains.',
    tags: ['x86_64 / ARM64', 'Memory & VTable Layout', 'AST / Type Checking', 'Cross-Compilation', 'Java', 'Git'],
  },
  {
    id: 'scripting-backend',
    title: 'Tooling & Host Services',
    description:
      'Supporting automation, host-side telemetry APIs, and relational persistence for connected embedded nodes.',
    tags: ['Python', 'Linux CLI / systemd', 'TypeScript', 'PostgreSQL', 'REST APIs'],
  },
];

export const PROJECTS: readonly Project[] = [
  {
    id: 'rpi-embedded-node',
    title: 'Raspberry Pi Node — Embedded Linux & Hardware I/O',
    year: '2026 · Currently Building',
    category: 'Embedded Linux · C/C++ · In Progress',
    status: 'in-progress',
    summary:
      'Currently building a Raspberry Pi embedded Linux daemon in C/C++ for deterministic hardware interfacing, sensor telemetry, and peripheral bus control.',
    repoUrl: 'https://github.com/Mantb',
    bullets: [
      'Direct peripheral communication over I2C, SPI, and UART via Linux character devices (/dev/i2c-*, /dev/spidev*)',
      'Interrupt-driven GPIO event handling using libgpiod and the Linux GPIO character device v2 ABI',
      'Deterministic C/C++ sampling loop with a lock-free ring buffer for low-jitter telemetry',
      'Cross-compiled ARM64 build pipeline with systemd supervision and hardware watchdog recovery',
    ],
    snippet: 'ioctl(i2c_fd, I2C_RDWR, &msgset)',
    stack: ['C / C++', 'Embedded Linux', 'Raspberry Pi', 'I2C / SPI / GPIO', 'libgpiod'],
  },
  {
    id: 'grr-scheduler',
    title: 'Custom Linux GRR Scheduler',
    year: '2024',
    category: 'Kernel · C',
    status: 'shipped',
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
    id: 'jms-coord',
    title: 'jms_coord — Multi-Threaded Job Server',
    year: '2024',
    category: 'Systems · C',
    status: 'shipped',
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
    id: 'minijava-checker',
    title: 'MiniJava Static Checker',
    year: '2024',
    category: 'Compilers · Java',
    status: 'shipped',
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
];

export const HOTSPOTS: readonly Hotspot[] = [
  {
    id: 'projects',
    label: 'Projects',
    shortcut: '1',
    subtitle: 'Embedded Linux, kernel, systems & compilers',
  },
  {
    id: 'skills',
    label: 'Skills',
    shortcut: '2',
    subtitle: 'Embedded, kernel, architecture & tooling',
  },
  {
    id: 'about',
    label: 'About',
    shortcut: '3',
    subtitle: 'Background, NKUA & embedded focus',
  },
  {
    id: 'contact',
    label: 'Contact',
    shortcut: '4',
    subtitle: 'Email, GitHub & availability',
  },
];
