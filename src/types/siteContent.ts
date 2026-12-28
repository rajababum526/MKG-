export interface SiteHeroStat {
  value: string;
  label: string;
  sublabel: string;
}

export interface SiteFaqItem {
  q: string;
  a: string;
}

export interface SiteCvEducation {
  degree: string;
  institution: string;
  grade: string;
  year: string;
}

export interface SiteCvExperience {
  role: string;
  organization: string;
}

export interface SiteCvTechSkill {
  category: string;
  items: string;
}

export interface SiteCustomArticle {
  id: string;
  slug: string;
  title: string;
  category: string;
  authorName: string;
  publishedDate: string;
  readingTime: string;
  featured: boolean;
  isResearchReport?: boolean;
  summary: string;
  content: string;
}

export interface SiteAnnouncement {
  enabled: boolean;
  text: string;
  linkLabel: string;
  linkPath: string;
}

export interface SiteHeroConfig {
  kicker: string;
  heading: string;
  subtitle: string;
  rotatingPhrases: string[];
  description: string;
  primaryCta: string;
  secondaryCta: string;
  tertiaryCta: string;
  founderBadge: string;
  founderBioShort: string;
  establishedLabel: string;
}

export interface SiteAboutConfig {
  kicker: string;
  heading: string;
  paragraph1: string;
  paragraph2: string;
}

export interface SiteNewsletterConfig {
  kicker: string;
  heading: string;
  subtitle: string;
  placeholder: string;
  buttonLabel: string;
}

export interface SiteFooterConfig {
  tagline: string;
  companyName: string;
  copyright: string;
}

export interface SiteCvConfig {
  fullName: string;
  shortLocation: string;
  phone: string;
  email: string;
  pdfUrl: string;
  careerObjective: string;
  education: SiteCvEducation[];
  certifications: string[];
  workExperience: SiteCvExperience[];
  technicalSkills: SiteCvTechSkill[];
  skillsAndAbilities: string[];
  scholarships: string[];
  extracurricularActivities: string[];
  personalDetails: {
    dateOfBirth: string;
    languagesKnown: string;
    contactAddress: string;
    fathersName: string;
    mothersName: string;
  };
  declaration: string;
}

export interface SiteContent {
  announcement: SiteAnnouncement;
  hero: SiteHeroConfig;
  stats: SiteHeroStat[];
  about: SiteAboutConfig;
  newsletter: SiteNewsletterConfig;
  footer: SiteFooterConfig;
  faqs: SiteFaqItem[];
  cv: SiteCvConfig;
  customArticles: SiteCustomArticle[];
  updatedAt: string;
}

export interface LoksewaNoteMeta {
  id: string;
  title: string;
  subject: string;
  level: string;
  language: 'Nepali' | 'English' | 'Bilingual';
  description: string;
  originalFileName: string;
  storedFileName: string;
  fileSizeBytes: number;
  downloads: number;
  featured: boolean;
  published: boolean;
  uploadedAt: string;
}

export type LoksewaPublicNote = Omit<LoksewaNoteMeta, 'storedFileName'> & {
  downloadUrl: string;
};

export const LOKSEWA_SUBJECTS = [
  'Computer Science & IT',
  'Cyber Security',
  'General Knowledge (GK)',
  'IQ & Logical Reasoning',
  'Nepal Constitution & Law',
  'Public Management',
  'Banking & Accounts',
  'Current Affairs',
  'Mathematics & Statistics',
  'Other',
] as const;

export const LOKSEWA_LEVELS = [
  'Computer Operator',
  'IT Officer',
  'Nayab Subba',
  'Kharidar',
  'Section Officer',
  'Banking / NRB / RBB',
  'Province Loksewa',
  'General Preparation',
] as const;

export const DEFAULT_SITE_CONTENT: SiteContent = {
  announcement: {
    enabled: false,
    text: 'New Loksewa IT & Cyber Security PDF notes are now available for download.',
    linkLabel: 'Open Loksewa Notes',
    linkPath: '/loksewa-notes',
  },
  hero: {
    kicker: 'Megha Kumari Gupta Cyber Security · Intelligence. Protection. Digital Trust.',
    heading: 'SECURE YOUR DIGITAL WORLD.',
    subtitle: 'Advanced Cybersecurity. Intelligent Protection. A Safer Digital Future.',
    rotatingPhrases: [
      'Web & TLS Header Hardening',
      'Live CISA KEV & NIST NVD Feeds',
      'Loksewa IT & Cyber PDF Notes',
      'Server-Secured MKG Cyber AI',
    ],
    description:
      'Founded by Megha Kumari Gupta, MKG Cyber Security delivers live HTTP header and TLS inspections, DNS/SPF/DMARC verification, CISA KEV and NIST NVD threat intelligence, cryptographic privacy tools, Loksewa study notes, and server-secured AI security guidance.',
    primaryCta: 'Explore Security Tools',
    secondaryCta: 'Ask MKG Cyber AI',
    tertiaryCta: 'Loksewa PDF Notes',
    founderBadge: 'Founder & Principal Security Architect',
    founderBioShort:
      'Committed to building accessible, evidence-based cybersecurity resilience—helping enterprises, developers, Loksewa aspirants, and citizens across Nepal and globally defend against digital threats.',
    establishedLabel: 'MKG Cyber Security · Est. 2026',
  },
  stats: [
    { value: '20+', label: 'Defensive Diagnostic Tools', sublabel: 'Browser & Server Verified' },
    { value: 'CISA + NVD', label: 'Live Threat Intelligence', sublabel: 'Public Advisory Feeds' },
    { value: 'PDF', label: 'Security & Loksewa Reports', sublabel: 'Instant Exports & Notes' },
    { value: '24/7', label: 'MKG Cyber AI Guidance', sublabel: 'Server-Secured Assistant' },
  ],
  about: {
    kicker: '02. About Megha Kumari Gupta Cyber Security',
    heading: 'Intelligence. Protection. Digital Trust.',
    paragraph1:
      'Megha Kumari Gupta Cyber Security (MKG Cyber Security) was established by Megha Kumari Gupta with a clear mandate: make reliable cybersecurity intelligence, web posture diagnostics, and defensive protection accessible to every builder, business, student, and citizen.',
    paragraph2:
      'Rather than relying on opaque scores or exaggerated claims, our platform centers on verifiable HTTP header inspections, TLS certificate checks, DNS/SPF/DMARC email authentication verification, cryptographic hashing, phishing awareness analysis, curated Loksewa PDF notes, and authoritative vulnerability advisories.',
  },
  newsletter: {
    kicker: '10. Security Advisories Newsletter',
    heading: 'Receive Defensive Briefings from MKG Cyber Security',
    subtitle:
      'Monthly vulnerability roundups, phishing awareness updates, and defensive architecture briefs.',
    placeholder: 'you@organization.com',
    buttonLabel: 'Subscribe',
  },
  footer: {
    tagline: 'Intelligence. Protection. Digital Trust.',
    companyName: 'MEGHA KUMARI GUPTA CYBER SECURITY',
    copyright: '© 2026 Megha Kumari Gupta Cyber Security. All Rights Reserved.',
  },
  faqs: [
    {
      q: 'What is Megha Kumari Gupta Cyber Security (MKG Cyber Security)?',
      a: 'Megha Kumari Gupta Cyber Security is a defensive cybersecurity technology, threat intelligence, and digital awareness platform founded by Megha Kumari Gupta. Our mission is Intelligence. Protection. Digital Trust.',
    },
    {
      q: 'Are the MKG Security Tools safe and legal to use?',
      a: 'Yes. Every tool on MKG Cyber Security is strictly defensive and non-intrusive—checking password entropy locally in your browser, inspecting public HTTP security headers, resolving public DNS/RDAP records, and assessing defensive readiness on authorized assets.',
    },
    {
      q: 'Where can I download Loksewa IT & Cyber Security PDF notes?',
      a: 'Visit the Loksewa Notes section from the top menu to browse, preview online, filter by subject or exam level, and download PDF study notes published directly by Megha Kumari Gupta.',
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
  ],
  cv: {
    fullName: 'Megha Kumari Gupta',
    shortLocation: 'Birgunj, Parsa-10, Nepal',
    phone: '+9779818390433',
    email: 'megha9818390433@gmail.com',
    pdfUrl: '/assets/aistudio/Megha_CV_fe0f55a4.pdf',
    careerObjective:
      'To work in a firm with a professional work driven environment where I can apply my knowledge and skills to do best of my ability which will enable me as a fresh graduate to grow while fulfilling organizational goals.',
    education: [
      {
        degree: 'Bachelor in Information Management (Tribhuwan University)',
        institution: 'Birgunj Public College, Birgunj',
        grade: 'SGPA: 3.65',
        year: '2024',
      },
      {
        degree: '12th Management (NEB)',
        institution: 'Birgunj Public College, Birgunj',
        grade: 'CGPA: 3.12',
        year: '2018',
      },
      {
        degree: '10th (SLC)',
        institution: "Little Angels' Secondary School, Birgunj",
        grade: 'GPA: 3.25',
        year: '2016',
      },
    ],
    certifications: [
      'Market Research on Soya Chunks conducted for Mohit Groups.',
      'Provided training to BPC students on Artificial Intelligence (AI).',
      'Provided training to Decimal Public College students on Cyber Security.',
      'Internship Certificate — Customer Service Department, Laxmi Sunrise Bank Limited.',
      'Certificate of Honour for Teamwork by BPC Grand Sports & Cultural Events.',
      'Certificate of Achievement (2nd Runner-Up) Carrom Board Competition, by BPC Grand Sports & Cultural Event.',
      'Academic Excellence Award by Birgunj Public College.',
      'Fundamentals of Digital Marketing — by Google Digital Unlocked.',
      'Participation Certificate for training organized by Birgunj Public College.',
    ],
    workExperience: [
      {
        role: 'Lecturer (Computer Science — Class 11, 12, BBA 1st Sem & BBA 5th Sem)',
        organization: 'Decimal Higher Secondary School, Birgunj',
      },
      {
        role: 'Lecturer (Computer Science — Class 11 & 12)',
        organization: 'Siddharth International College, Birgunj',
      },
      {
        role: 'Former Lecturer (Web, C Programming & E-Commerce — BIM 1st, 3rd & 7th Semester)',
        organization: 'Birgunj Public College, Panitanki',
      },
      {
        role: 'Project Supervisor & Evaluator (6th Semester Students)',
        organization:
          'Birgunj Public College, Panitanki — Managed project selection, supervised development, and evaluated project reports.',
      },
      {
        role: 'Internship Report Assessor (8th Semester Students)',
        organization:
          'Birgunj Public College, Panitanki — Assessed 8th semester internship reports to ensure compliance with institutional standards.',
      },
      {
        role: 'Former Lecturer (Computer Science — Class 12)',
        organization: 'Kadambari Higher Secondary School, Birgunj',
      },
      {
        role: 'Former Lecturer (Computer Section)',
        organization: 'Success Loksewa Institute, SP Office, Birgunj',
      },
      {
        role: 'Former Lecturer (Computer Section)',
        organization: 'Madhesh Loksewa Institute, Birgunj',
      },
      {
        role: 'Former Teacher (Computer & Account — Class 10)',
        organization: 'Miniland Secondary School, Panitanki',
      },
      {
        role: 'Intern (Customer Service Department)',
        organization: 'Laxmi Sunrise Bank Limited',
      },
      {
        role: 'Regional Lead (Province Level IT Training Lead)',
        organization: 'Girls In Tech Nepal',
      },
      {
        role: 'Executive Vice President (Campus Level IT Training Lead)',
        organization: 'BPC IT CLUB (Birgunj Public College)',
      },
    ],
    technicalSkills: [
      { category: 'Programming Languages', items: 'C, Java, PHP' },
      { category: 'Web Technologies', items: 'HTML, CSS, JavaScript, Web Programming' },
      { category: 'Database', items: 'MySQL' },
      { category: 'Accounting Software', items: 'ERP Systems' },
      { category: 'Operating Systems & Computer Skills', items: 'Windows, MS Office, Troubleshooting' },
      { category: 'Virtualization', items: 'VirtualBox' },
      { category: 'Cybersecurity Basics', items: 'Threat identification, cyber hygiene, secure browsing' },
      { category: 'Other Tools', items: 'Video Editing (Filmora, Canva)' },
    ],
    skillsAndAbilities: [
      'Strong verbal, written, and active listening communication skills.',
      'Effective team player — served as Regional Lead at Girls in Tech Nepal and Executive Vice President of BPC IT Club.',
      'Excellent time management and organization skills.',
      'Ability to work well under pressure demonstrated during internship at Laxmi Sunrise Bank Limited.',
      'Knowledge of Nepal Stock Market operations and trends.',
      'Strong problem-solving and analytical skills.',
      'Highly eager to learn new technologies and skills in the field of IT and cybersecurity.',
    ],
    scholarships: [
      'Awarded 3-month merit-based scholarship by Birgunj Public College for outstanding academic performance during 12th in Management studies.',
    ],
    extracurricularActivities: [
      'Skilled in prioritizing tasks and managing workload efficiently.',
      'Strong problem solving and managing workload efficiently.',
      'Capable of strategic thinking and long-term planning.',
      'Excellent at building and maintaining relationships.',
      'High attention to details in both academic and organizational tasks.',
      'Committed to continuous online learning and skill development.',
      'Experienced in organizing social and educational events.',
    ],
    personalDetails: {
      dateOfBirth: 'September 29, 2000',
      languagesKnown: 'English, Nepali, Hindi, Bhojpuri, Maithili',
      contactAddress: 'Ghadiarwa, Birgunj-10, Parsa, Madhesh, Nepal',
      fathersName: 'Birendra Kumar Gupta',
      mothersName: 'Anita Devi',
    },
    declaration:
      'I hereby declare that the information provided above is true and correct to the best of my knowledge and belief.',
  },
  customArticles: [],
  updatedAt: new Date(0).toISOString(),
};
