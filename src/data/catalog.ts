export const ACADEMY_CATEGORIES = [
  'Cybersecurity Fundamentals',
  'Ethical Hacking Fundamentals',
  'Network Security',
  'Web Application Security',
  'Linux Fundamentals',
  'Cryptography',
  'Digital Forensics',
  'Cloud Security',
  'AI Security',
  'Information Security',
  'Data Privacy',
  'Security Awareness',
  'Malware Awareness and Prevention',
  'Incident Response Fundamentals',
] as const;

export type AcademyLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export interface LessonItem {
  id: string;
  title: string;
  duration: string;
  content: string;
  sandboxExercise: string;
}

export interface QuizQuestion {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface CourseItem {
  id: string;
  slug: string;
  title: string;
  category: (typeof ACADEMY_CATEGORIES)[number];
  level: AcademyLevel;
  instructorName: string;
  instructorTitle: string;
  duration: string;
  rating: number;
  reviewCount: number;
  description: string;
  lessons: LessonItem[];
  quiz: {
    id: string;
    title: string;
    passingScore: number;
    questions: QuizQuestion[];
  };
}

export const ACADEMY_COURSES: CourseItem[] = [
  {
    id: 'course_cyber_fundamentals',
    slug: 'cybersecurity-fundamentals-zero-trust',
    title: 'Cybersecurity Fundamentals & Digital Trust Architecture',
    category: 'Cybersecurity Fundamentals',
    level: 'Beginner',
    instructorName: 'Megha Kumari Gupta',
    instructorTitle: 'Founder & Principal Security Architect',
    duration: '4h 30m',
    rating: 4.9,
    reviewCount: 42,
    description:
      'Master the CIA triad, threat modeling, identity hygiene, multi-factor authentication, and foundational risk management for modern organizations.',
    lessons: [
      {
        id: 'les_cf_1',
        title: 'The CIA Triad, Threat Modeling & Attack Surfaces',
        duration: '35m',
        content:
          'Every defensive program begins with Confidentiality, Integrity, and Availability. Learn how to inventory assets, classify data sensitivity, and map entry points before applying controls.',
        sandboxExercise:
          'Authorized Sandbox Lab: Classify three sample web endpoints by data sensitivity and assign least-privilege access tiers.',
      },
      {
        id: 'les_cf_2',
        title: 'Identity Hygiene, Passkeys & Phishing-Resistant MFA',
        duration: '45m',
        content:
          'Understand why SMS one-time codes are vulnerable to SIM swapping and social engineering, and how FIDO2/WebAuthn hardware keys and passkeys establish cryptographic origin binding.',
        sandboxExercise:
          'Authorized Sandbox Lab: Audit a simulated employee authentication policy and upgrade weak password rules to NIST SP 800-63B alignment.',
      },
      {
        id: 'les_cf_3',
        title: 'Defense in Depth & Backup Resilience',
        duration: '40m',
        content:
          'Design layered safeguards across network, host, application, and immutable offline backups so a single misconfiguration never leads to total compromise.',
        sandboxExercise:
          'Authorized Sandbox Lab: Validate a 3-2-1-1-0 backup recovery plan against a simulated ransomware scenario.',
      },
    ],
    quiz: {
      id: 'quiz_cf_1',
      title: 'Cybersecurity Fundamentals Verification',
      passingScore: 70,
      questions: [
        {
          id: 'q1',
          prompt: 'Which security property ensures data has not been altered without authorization?',
          options: ['Availability', 'Integrity', 'Redundancy', 'Portability'],
          correctIndex: 1,
          explanation: 'Integrity guarantees accuracy and trustworthiness of data over its lifecycle.',
        },
        {
          id: 'q2',
          prompt: 'Which MFA method provides strong phishing resistance through origin binding?',
          options: ['SMS OTP', 'Security Questions', 'FIDO2 / WebAuthn Passkey', 'Email link'],
          correctIndex: 2,
          explanation: 'FIDO2/WebAuthn binds cryptographic assertions to the exact verified domain origin.',
        },
        {
          id: 'q3',
          prompt: 'What is the core objective of the principle of least privilege?',
          options: [
            'Granting admin access temporarily to all users',
            'Providing only the minimum permissions necessary to perform a task',
            'Disabling logging to improve server throughput',
            'Sharing one service account across departments',
          ],
          correctIndex: 1,
          explanation: 'Least privilege limits blast radius if an account or service is compromised.',
        },
      ],
    },
  },
  {
    id: 'course_web_app_sec',
    slug: 'web-application-security-owasp-defense',
    title: 'Web Application Security & Defensive HTTP Architecture',
    category: 'Web Application Security',
    level: 'Intermediate',
    instructorName: 'Megha Kumari Gupta',
    instructorTitle: 'Founder & Principal Security Architect',
    duration: '6h 15m',
    rating: 4.9,
    reviewCount: 31,
    description:
      'Build resilient web applications by mitigating OWASP Top 10 weaknesses, hardening HTTP security headers, enforcing parameterized queries, and securing session lifecycles.',
    lessons: [
      {
        id: 'les_was_1',
        title: 'Content Security Policy, HSTS & Browser Isolation',
        duration: '50m',
        content:
          'Configure strict Content-Security-Policy directives, HSTS preloading, X-Content-Type-Options: nosniff, and Referrer-Policy to eliminate entire classes of client-side injection.',
        sandboxExercise:
          'Authorized Sandbox Lab: Use the MKG Website Security Header Checker on our authorized sandbox endpoint to evaluate header posture.',
      },
      {
        id: 'les_was_2',
        title: 'Preventing Injection, SSRF & Broken Access Control',
        duration: '65m',
        content:
          'Learn how parameterized database queries, strict server-side ownership checks, and outbound URL/DNS validation prevent Server-Side Request Forgery and IDOR.',
        sandboxExercise:
          'Authorized Sandbox Lab: Review a sample Express API handler and identify missing server-side ownership checks.',
      },
    ],
    quiz: {
      id: 'quiz_was_1',
      title: 'Web Application Defense Assessment',
      passingScore: 70,
      questions: [
        {
          id: 'q1',
          prompt: 'Which HTTP response header restricts where browsers may load executable JavaScript from?',
          options: ['X-Powered-By', 'Content-Security-Policy', 'Cache-Control', 'ETag'],
          correctIndex: 1,
          explanation: 'Content-Security-Policy (CSP) defines approved script, style, and connect sources.',
        },
        {
          id: 'q2',
          prompt: 'Why must authorization checks always execute on the server rather than only hiding UI buttons?',
          options: [
            'UI buttons load slower on mobile devices',
            'Attackers can call API routes or database rules directly, bypassing client UI',
            'Browsers disable CSS visibility rules',
            'Server checks reduce image sizes',
          ],
          correctIndex: 1,
          explanation: 'Client UI is purely presentation; APIs and database security rules enforce true authorization.',
        },
      ],
    },
  },
  {
    id: 'course_network_security',
    slug: 'network-security-dns-tls-segmentation',
    title: 'Network Security, DNS Hardening & TLS Cryptography',
    category: 'Network Security',
    level: 'Intermediate',
    instructorName: 'Aarav Shrestha',
    instructorTitle: 'Lead Network Security Instructor',
    duration: '5h 20m',
    rating: 4.8,
    reviewCount: 27,
    description:
      'Analyze DNS records, SPF/DMARC email authentication, TLS certificate chains, firewall segmentation, and safe traffic inspection for defensive operations.',
    lessons: [
      {
        id: 'les_ns_1',
        title: 'DNS Architecture, DNSSEC, SPF & DMARC',
        duration: '55m',
        content:
          'Understand authoritative vs recursive resolvers, how TXT records establish SPF and DMARC anti-spoofing guarantees, and how to audit domain DNS hygiene.',
        sandboxExercise:
          'Authorized Sandbox Lab: Run a DNS Lookup in the MKG Security Tools Center and verify SPF/DMARC policy flags.',
      },
      {
        id: 'les_ns_2',
        title: 'TLS 1.3 Handshakes & Certificate Lifecycle',
        duration: '50m',
        content:
          'Examine X.509 certificate chains, Subject Alternative Names, forward secrecy, and automated renewal monitoring to avoid unexpected outages.',
        sandboxExercise:
          'Authorized Sandbox Lab: Inspect TLS cipher and validity dates for a verified public domain.',
      },
    ],
    quiz: {
      id: 'quiz_ns_1',
      title: 'Network & DNS Defense Quiz',
      passingScore: 70,
      questions: [
        {
          id: 'q1',
          prompt: 'Which DNS record specifies how receiving mail servers handle messages that fail SPF or DKIM alignment?',
          options: ['MX', 'CNAME', '_dmarc TXT', 'PTR'],
          correctIndex: 2,
          explanation: 'DMARC policies published at _dmarc.<domain> instruct receivers to monitor, quarantine, or reject spoofed mail.',
        },
        {
          id: 'q2',
          prompt: 'What does TLS forward secrecy ensure?',
          options: [
            'Old certificates never expire',
            'Compromise of a long-term private key does not decrypt past recorded sessions',
            'DNS queries bypass firewalls',
            'Passwords are stored in plaintext',
          ],
          correctIndex: 1,
          explanation: 'Ephemeral Diffie-Hellman key exchange generates unique session keys per connection.',
        },
      ],
    },
  },
  {
    id: 'course_ai_security',
    slug: 'ai-security-llm-prompt-governance',
    title: 'AI Security, Prompt Injection Defense & Model Governance',
    category: 'AI Security',
    level: 'Advanced',
    instructorName: 'Megha Kumari Gupta',
    instructorTitle: 'Founder & Principal Security Architect',
    duration: '5h 00m',
    rating: 4.9,
    reviewCount: 19,
    description:
      'Protect enterprise AI applications against prompt injection, sensitive data leakage, unsafe output handling, and unauthenticated model endpoints.',
    lessons: [
      {
        id: 'les_ai_1',
        title: 'Direct vs Indirect Prompt Injection & Tool Sandboxing',
        duration: '60m',
        content:
          'Explore OWASP Top 10 for LLM Applications, separating untrusted user context from system instructions and enforcing deterministic server-side tool authorization.',
        sandboxExercise:
          'Authorized Sandbox Lab: Design an input sanitization and rate-limiting gate for a server-side Gemini AI proxy.',
      },
    ],
    quiz: {
      id: 'quiz_ai_1',
      title: 'AI Security Governance Quiz',
      passingScore: 70,
      questions: [
        {
          id: 'q1',
          prompt: 'Where should LLM API keys and system instructions always reside in a production web app?',
          options: [
            'In browser localStorage',
            'In frontend React components',
            'On a secured backend server endpoint',
            'Inside HTML meta tags',
          ],
          correctIndex: 2,
          explanation: 'Server-side endpoints keep API keys private and enforce rate limits and policy controls.',
        },
      ],
    },
  },
  {
    id: 'course_ethical_hacking_defensive',
    slug: 'ethical-hacking-fundamentals-authorized-testing',
    title: 'Ethical Hacking Fundamentals & Authorized Security Testing',
    category: 'Ethical Hacking Fundamentals',
    level: 'Beginner',
    instructorName: 'Megha Kumari Gupta',
    instructorTitle: 'Founder & Principal Security Architect',
    duration: '6h 00m',
    rating: 4.8,
    reviewCount: 35,
    description:
      'Understand rules of engagement, legal authorization boundaries, reconnaissance hygiene, vulnerability verification, and responsible disclosure reporting.',
    lessons: [
      {
        id: 'les_eh_1',
        title: 'Rules of Engagement, Scope & Legal Authorization',
        duration: '45m',
        content:
          'Ethical security assessment requires explicit written authorization, strictly bounded target scopes, and non-destructive validation methods.',
        sandboxExercise:
          'Authorized Sandbox Lab: Draft a professional scope boundary and responsible disclosure report template.',
      },
    ],
    quiz: {
      id: 'quiz_eh_1',
      title: 'Ethical Security Testing Fundamentals',
      passingScore: 70,
      questions: [
        {
          id: 'q1',
          prompt: 'What is mandatory before running any active security assessment against an external system?',
          options: [
            'Social media announcement',
            'Explicit written authorization from the system owner',
            'Deleting browser cookies',
            'Using a public Wi-Fi network',
          ],
          correctIndex: 1,
          explanation: 'Written authorization and agreed scope separate ethical defense from unauthorized access.',
        },
      ],
    },
  },
  {
    id: 'course_linux_cryptography_ir',
    slug: 'incident-response-digital-forensics-linux',
    title: 'Incident Response, Linux Hardening & Digital Forensics',
    category: 'Incident Response Fundamentals',
    level: 'Intermediate',
    instructorName: 'Rohan Adhikari',
    instructorTitle: 'Senior Incident Response Specialist',
    duration: '5h 45m',
    rating: 4.9,
    reviewCount: 24,
    description:
      'Execute NIST incident response phases—preparation, detection, containment, eradication, and recovery—paired with Linux audit logging and SHA-256 evidence hashing.',
    lessons: [
      {
        id: 'les_ir_1',
        title: 'Evidence Integrity with SHA-256 & Triage Playbooks',
        duration: '50m',
        content:
          'Preserve chain of custody using cryptographic SHA-256 digests before inspecting logs or artifacts, and follow structured containment checklists.',
        sandboxExercise:
          'Authorized Sandbox Lab: Generate and verify SHA-256 integrity hashes using the MKG Hash Utility.',
      },
    ],
    quiz: {
      id: 'quiz_ir_1',
      title: 'Incident Response & Forensics Quiz',
      passingScore: 70,
      questions: [
        {
          id: 'q1',
          prompt: 'Why are cryptographic hashes like SHA-256 calculated immediately upon collecting forensic artifacts?',
          options: [
            'To compress file size by 50%',
            'To prove the evidence has not been modified since collection',
            'To encrypt the artifact with a password',
            'To speed up DNS lookups',
          ],
          correctIndex: 1,
          explanation: 'Any single-bit modification changes the SHA-256 digest, establishing tamper-evident integrity.',
        },
      ],
    },
  },
  {
    id: 'course_cloud_privacy_malware',
    slug: 'cloud-security-data-privacy-malware-prevention',
    title: 'Cloud Security, Data Privacy & Malware Prevention',
    category: 'Cloud Security',
    level: 'Intermediate',
    instructorName: 'Megha Kumari Gupta',
    instructorTitle: 'Founder & Principal Security Architect',
    duration: '4h 50m',
    rating: 4.8,
    reviewCount: 21,
    description:
      'Harden IAM policies, isolate PII in cloud databases, prevent credential phishing, and deploy proactive endpoint and browser privacy controls.',
    lessons: [
      {
        id: 'les_cp_1',
        title: 'Cloud IAM, PII Isolation & Least-Privilege Rules',
        duration: '55m',
        content:
          'Design zero-trust security rules for cloud storage and databases, separating public profile attributes from sensitive PII collections.',
        sandboxExercise:
          'Authorized Sandbox Lab: Evaluate a cloud access matrix and isolate PII fields from public read paths.',
      },
    ],
    quiz: {
      id: 'quiz_cp_1',
      title: 'Cloud & Data Privacy Quiz',
      passingScore: 70,
      questions: [
        {
          id: 'q1',
          prompt: 'How should sensitive PII such as email addresses and phone numbers be stored in multi-user cloud databases?',
          options: [
            'Inside publicly readable user profile lists',
            'In isolated owner-only or admin-restricted collections',
            'Inside URL query parameters',
            'Hardcoded in frontend TypeScript files',
          ],
          correctIndex: 1,
          explanation: 'Isolating PII to strict owner/admin paths prevents bulk scraping by authenticated peers.',
        },
      ],
    },
  },
];

export const BLOG_CATEGORIES = [
  'All',
  'Cybersecurity News',
  'Nepal Cybersecurity Updates',
  'AI Security',
  'Data Breaches',
  'Digital Privacy',
  'Vulnerability Research',
  'Security Tutorials',
  'Online Safety',
] as const;

export interface ArticleItem {
  id: string;
  slug: string;
  title: string;
  category: Exclude<(typeof BLOG_CATEGORIES)[number], 'All'>;
  authorName: string;
  publishedDate: string;
  readingTime: string;
  featured: boolean;
  isResearchReport?: boolean;
  summary: string;
  content: string;
}

export const INITIAL_ARTICLES: ArticleItem[] = [
  {
    id: 'art_nepal_digital_resilience_2026',
    slug: 'nepal-financial-sector-cyber-resilience-2026',
    title: 'Strengthening Nepal Financial & Public Digital Infrastructure Against Phishing',
    category: 'Nepal Cybersecurity Updates',
    authorName: 'Megha Kumari Gupta',
    publishedDate: 'December 2026',
    readingTime: '6 min read',
    featured: true,
    isResearchReport: true,
    summary:
      'An actionable defensive blueprint from Megha Kumari Gupta Cyber Security covering DMARC enforcement, passkey adoption, and rapid incident response for regional institutions.',
    content:
      'Digital banking, mobile wallets, and citizen portals across Nepal and South Asia have grown rapidly, making identity protection and domain authentication critical priorities.\n\nKey defensive priorities include:\n1. Enforcing DMARC (p=reject) alongside SPF and DKIM across institutional domains to stop lookalike email spoofing.\n2. Migrating high-risk administrative logins from SMS one-time passwords to phishing-resistant FIDO2/WebAuthn passkeys.\n3. Continuous monitoring of public TLS certificates and HTTP security headers (HSTS, CSP, X-Frame-Options) on customer-facing portals.\n4. Regular security awareness training tailored in local context so employees recognize urgent social-engineering lures before clicking.',
  },
  {
    id: 'art_ai_prompt_guardrails',
    slug: 'securing-enterprise-ai-assistants-server-boundaries',
    title: 'Securing Enterprise AI Assistants: Server Boundaries and Input Validation',
    category: 'AI Security',
    authorName: 'Megha Kumari Gupta',
    publishedDate: 'December 2026',
    readingTime: '5 min read',
    featured: true,
    isResearchReport: true,
    summary:
      'Architectural guidance on keeping AI model keys strictly server-side, enforcing rate limits, and preventing indirect prompt injection in production apps.',
    content:
      'Modern applications integrating generative AI require strict separation between client interfaces and model credentials.\n\nRecommended defensive controls:\n- Route every model invocation through authenticated backend API proxies rather than browser-side SDK calls.\n- Enforce per-IP and per-user rate limits with clear volumetric caps on prompt length.\n- Treat all model outputs as untrusted text: render markdown safely without raw HTML injection.',
  },
  {
    id: 'art_http_headers_guide',
    slug: 'practical-guide-http-security-headers-2026',
    title: 'Practical Guide to Hardening HTTP Security Headers on Modern Web Apps',
    category: 'Security Tutorials',
    authorName: 'Aarav Shrestha',
    publishedDate: 'November 2026',
    readingTime: '7 min read',
    featured: false,
    summary:
      'Step-by-step configuration examples for Strict-Transport-Security, Content-Security-Policy, and X-Content-Type-Options across Express, Nginx, and edge networks.',
    content:
      'HTTP response headers remain one of the highest-leverage defensive controls available to web engineering teams.\n\nStart with Strict-Transport-Security (max-age=31536000; includeSubDomains), pair it with X-Content-Type-Options: nosniff, X-Frame-Options: DENY, and iteratively tighten your Content-Security-Policy starting in Report-Only mode before enforcing.',
  },
  {
    id: 'art_data_breach_lessons',
    slug: 'analyzing-credential-stuffing-and-third-party-breaches',
    title: 'Preventing Credential Stuffing After Third-Party Data Breaches',
    category: 'Data Breaches',
    authorName: 'Rohan Adhikari',
    publishedDate: 'November 2026',
    readingTime: '5 min read',
    featured: false,
    isResearchReport: true,
    summary:
      'Why password reuse turns external breaches into immediate account takeovers, and how unique high-entropy credentials paired with MFA neutralize the threat.',
    content:
      'When an unrelated service suffers a database leak, automated credential-stuffing bots immediately test those exposed email-and-password pairs across banking, cloud, and email portals.\n\nOrganizations and individuals eliminate this risk by enforcing unique randomly generated passwords (14+ characters) per site, deploying passkeys/MFA, and monitoring active sessions.',
  },
  {
    id: 'art_online_safety_phishing',
    slug: 'recognizing-modern-phishing-and-homograph-links',
    title: 'Recognizing Modern Phishing Campaigns and Lookalike Domain Links',
    category: 'Online Safety',
    authorName: 'Megha Kumari Gupta',
    publishedDate: 'October 2026',
    readingTime: '4 min read',
    featured: false,
    summary:
      'Learn how to spot embedded credentials, Punycode lookalike domains, and urgent social-engineering triggers before entering your password.',
    content:
      'Phishing remains the leading initial access vector across both personal and corporate environments. Always inspect the exact hostname immediately before the first single slash, verify whether a link uses URL shorteners or unexpected subdomains, and navigate directly via bookmarks for banking or identity portals.',
  },
  {
    id: 'art_vulnerability_research_kev',
    slug: 'prioritizing-patching-with-cisa-kev-and-cvss',
    title: 'Beyond CVSS Scores: Prioritizing Remediation Using Active Exploitation Data',
    category: 'Vulnerability Research',
    authorName: 'Megha Kumari Gupta',
    publishedDate: 'October 2026',
    readingTime: '6 min read',
    featured: false,
    isResearchReport: true,
    summary:
      'How security teams combine NIST NVD severity metrics with CISA Known Exploited Vulnerabilities (KEV) data to focus patching on real-world risk.',
    content:
      'Not every High CVSS vulnerability is actively exploited in the wild, while some Medium-scored flaws are rapidly chained by threat actors. Pairing NIST NVD technical details with CISA KEV active-exploitation confirmation ensures engineering teams remediate exposed internet-facing services first.',
  },
];

export const FAQ_ITEMS = [
  {
    q: 'What is Megha Kumari Gupta Cyber Security (MKG Cyber Security)?',
    a: 'Megha Kumari Gupta Cyber Security is a defensive cybersecurity technology, threat intelligence, and digital awareness platform founded by Megha Kumari Gupta. Our mission is Intelligence. Protection. Digital Trust.',
  },
  {
    q: 'Are the MKG Security Tools safe and legal to use?',
    a: 'Yes. Every tool on MKG Cyber Security is strictly defensive and non-intrusive—checking password entropy locally in your browser, inspecting public HTTP security headers, resolving public DNS/RDAP records, and assessing defensive readiness on authorized assets.',
  },
  {
    q: 'How does MKG Cyber AI keep my questions and data secure?',
    a: 'MKG Cyber AI routes requests through our server-side API proxy with rate limiting and strict defensive guardrails. API keys remain exclusively on the server and are never exposed to the browser.',
  },
  {
    q: 'Can I download security assessment reports directly?',
    a: 'Yes. Both the Website Security Header Inspector and the Interactive Security Risk Assessment allow you to export formatted PDF reports branded with Megha Kumari Gupta Cyber Security.',
  },
  {
    q: 'How do I report a security vulnerability responsibly?',
    a: 'Please use our Responsible Disclosure page to submit non-destructive findings with scope details and reproduction steps. We review every report promptly and protect reporter confidentiality.',
  },
];
