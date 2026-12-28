import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  BookOpen,
  FileText,
  Download,
  Eye,
  Search,
  RefreshCw,
  X,
  CheckCircle2,
  XCircle,
  RotateCcw,
  Award,
  Flame,
  Filter,
  ExternalLink,
} from 'lucide-react';
import { useSiteContent } from '../context/SiteContentContext';
import { LOKSEWA_LEVELS, LOKSEWA_SUBJECTS, LoksewaPublicNote } from '../types/siteContent';
import { TiltCard } from '../components/MotionExtras';

interface QuizQuestion {
  id: number;
  subject: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

const LOKSEWA_QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 1,
    subject: 'Cyber Security',
    question: 'Which HTTP response header instructs browsers to communicate only over HTTPS?',
    options: [
      'X-Content-Type-Options',
      'Strict-Transport-Security',
      'X-Frame-Options',
      'Access-Control-Allow-Origin',
    ],
    correctIndex: 1,
    explanation:
      'Strict-Transport-Security (HSTS) enforces HTTPS connections and protects against protocol downgrade attacks.',
  },
  {
    id: 2,
    subject: 'Computer Science & IT',
    question: 'Which layer of the OSI model is responsible for logical addressing (IP) and routing?',
    options: ['Data Link Layer (Layer 2)', 'Network Layer (Layer 3)', 'Transport Layer (Layer 4)', 'Session Layer (Layer 5)'],
    correctIndex: 1,
    explanation: 'The Network Layer (Layer 3) handles IP addressing and packet routing across networks.',
  },
  {
    id: 3,
    subject: 'Cyber Security',
    question: 'What is the primary purpose of a DMARC DNS record?',
    options: [
      'Encrypt web traffic between client and server',
      'Speed up domain name resolution globally',
      'Prevent email domain spoofing by enforcing SPF and DKIM alignment',
      'Block distributed denial-of-service floods',
    ],
    correctIndex: 2,
    explanation:
      'DMARC builds on SPF and DKIM to instruct receiving mail servers how to handle unauthenticated emails sent from your domain.',
  },
  {
    id: 4,
    subject: 'Computer Science & IT',
    question: 'Which SQL command is used to permanently remove a table structure and its data from a database?',
    options: ['DELETE TABLE', 'REMOVE TABLE', 'DROP TABLE', 'TRUNCATE SCHEMA'],
    correctIndex: 2,
    explanation: 'DROP TABLE removes both the data and the table definition from the database schema.',
  },
  {
    id: 5,
    subject: 'Cyber Security',
    question: 'Which type of cryptography uses a pair of mathematically linked public and private keys?',
    options: ['Symmetric Encryption', 'Asymmetric Encryption', 'Cryptographic Hashing', 'Substitution Cipher'],
    correctIndex: 1,
    explanation: 'Asymmetric (public-key) cryptography uses a public key and a private key, as in RSA and ECC.',
  },
  {
    id: 6,
    subject: 'Computer Science & IT',
    question: 'What is the default port number for HTTPS?',
    options: ['80', '22', '443', '8080'],
    correctIndex: 2,
    explanation: 'HTTPS runs over TLS/SSL on TCP port 443 by default (HTTP uses port 80).',
  },
  {
    id: 7,
    subject: 'Nepal IT & Law',
    question: 'Which legislation governs electronic records, digital signatures, and cyber offenses in Nepal?',
    options: [
      'Electronic Transactions Act, 2063 (2008)',
      'Companies Act, 2063',
      'Telecommunications Act, 2053',
      'Right to Information Act, 2064',
    ],
    correctIndex: 0,
    explanation:
      'Nepal’s Electronic Transactions Act (ETA), 2063 legally recognizes electronic records/signatures and addresses cybercrimes.',
  },
  {
    id: 8,
    subject: 'Computer Science & IT',
    question: 'Which CPU scheduling algorithm can suffer from the convoy effect?',
    options: ['Round Robin (RR)', 'First-Come, First-Served (FCFS)', 'Shortest Remaining Time First', 'Multilevel Queue'],
    correctIndex: 1,
    explanation:
      'In FCFS, short processes stuck behind one long CPU-bound process create the convoy effect, increasing average waiting time.',
  },
  {
    id: 9,
    subject: 'Cyber Security',
    question: 'Which NIST/security principle states users should get only the minimum access needed for their role?',
    options: ['Defense in Depth', 'Security through Obscurity', 'Principle of Least Privilege', 'Zero-Knowledge Proof'],
    correctIndex: 2,
    explanation:
      'Least Privilege limits accounts and services to only the permissions required to perform authorized tasks.',
  },
  {
    id: 10,
    subject: 'Computer Science & IT',
    question: 'In database normalization, eliminating transitive dependency of non-key attributes achieves which normal form?',
    options: ['1NF', '2NF', '3NF', 'BCNF'],
    correctIndex: 2,
    explanation:
      'Third Normal Form (3NF) requires 2NF and removes transitive dependencies where non-key attributes depend on other non-key attributes.',
  },
];

function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}

export const LoksewaNotesPage: React.FC = () => {
  const { loksewaNotes, refreshLoksewaNotes } = useSiteContent();
  const [activeTab, setActiveTab] = useState<'notes' | 'quiz'>('notes');
  const [search, setSearch] = useState('');
  const [subject, setSubject] = useState('All');
  const [level, setLevel] = useState('All');
  const [language, setLanguage] = useState('All');
  const [refreshing, setRefreshing] = useState(false);
  const [previewNote, setPreviewNote] = useState<LoksewaPublicNote | null>(null);

  // Practice Quiz State
  const [quizIndex, setQuizIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [quizFinished, setQuizFinished] = useState(false);

  const publishedNotes = useMemo(
    () => loksewaNotes.filter((n) => n.published),
    [loksewaNotes],
  );

  const filteredNotes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return publishedNotes
      .filter((note) => {
        if (subject !== 'All' && note.subject !== subject) return false;
        if (level !== 'All' && note.level !== level) return false;
        if (language !== 'All' && note.language !== language) return false;
        if (q) {
          const hay = `${note.title} ${note.subject} ${note.level} ${note.description}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (a.featured !== b.featured) return a.featured ? -1 : 1;
        return (b.addedAt || '').localeCompare(a.addedAt || '');
      });
  }, [publishedNotes, search, subject, level, language]);

  const recordOpen = (noteId: string) => {
    fetch(`/api/loksewa/notes/${encodeURIComponent(noteId)}/open`, { method: 'POST' })
      .then(() => {
        window.setTimeout(() => refreshLoksewaNotes(false), 300);
      })
      .catch(() => {
        // Non-fatal counter update
      });
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await refreshLoksewaNotes(false);
    setRefreshing(false);
  };

  const currentQuestion = LOKSEWA_QUIZ_QUESTIONS[quizIndex];
  const progressPct = Math.round(((quizIndex + (selectedOption !== null ? 1 : 0)) / LOKSEWA_QUIZ_QUESTIONS.length) * 100);

  const handleSelectOption = (optionIndex: number) => {
    if (selectedOption !== null) return;
    setSelectedOption(optionIndex);
    if (optionIndex === currentQuestion.correctIndex) {
      setScore((s) => s + 1);
      setStreak((prev) => {
        const next = prev + 1;
        setBestStreak((b) => Math.max(b, next));
        return next;
      });
    } else {
      setStreak(0);
    }
  };

  const handleNextQuestion = () => {
    if (quizIndex + 1 >= LOKSEWA_QUIZ_QUESTIONS.length) {
      setQuizFinished(true);
    } else {
      setQuizIndex((i) => i + 1);
      setSelectedOption(null);
    }
  };

  const handleRestartQuiz = () => {
    setQuizIndex(0);
    setSelectedOption(null);
    setScore(0);
    setStreak(0);
    setBestStreak(0);
    setQuizFinished(false);
  };

  const totalOpens = publishedNotes.reduce((sum, n) => sum + (n.opens || 0), 0);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14 space-y-10">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="space-y-3 max-w-3xl">
          <p className="text-xs font-mono text-[#00D4FF]">Megha Kumari Gupta Cyber Security · Preparation Hub</p>
          <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight">
            Loksewa PDF Notes &amp; Practice Quiz
          </h1>
          <p className="text-base text-slate-300 leading-relaxed">
            Curated Loksewa Computer Operator, IT Officer, Nayab Subba, Kharidar, and Banking PDF notes via direct
            Google Drive links—open and read instantly with zero sign-up required.
          </p>
        </div>

        <div className="flex items-center gap-6 shrink-0 border-t lg:border-t-0 pt-4 lg:pt-0 border-white/10">
          <div>
            <p className="font-mono text-2xl font-bold text-white tabular-nums">{publishedNotes.length}</p>
            <p className="text-xs text-slate-400">Published PDFs</p>
          </div>
          <div>
            <p className="font-mono text-2xl font-bold text-[#00D4FF] tabular-nums">{totalOpens}</p>
            <p className="text-xs text-slate-400">Total Opens</p>
          </div>
          <div>
            <p className="font-mono text-2xl font-bold text-white tabular-nums">{LOKSEWA_QUIZ_QUESTIONS.length}</p>
            <p className="text-xs text-slate-400">Practice MCQs</p>
          </div>
        </div>
      </div>

      {/* Mode Switcher */}
      <div className="inline-flex p-1 rounded-xl bg-[#0B1426] border border-white/10">
        <button
          type="button"
          onClick={() => setActiveTab('notes')}
          className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold transition-colors ${
            activeTab === 'notes' ? 'bg-[#1677FF] text-white' : 'text-slate-300 hover:text-white'
          }`}
        >
          <FileText className="w-4 h-4" />
          PDF Notes Library ({publishedNotes.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('quiz')}
          className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold transition-colors ${
            activeTab === 'quiz' ? 'bg-[#1677FF] text-white' : 'text-slate-300 hover:text-white'
          }`}
        >
          <BookOpen className="w-4 h-4" />
          IT &amp; Cyber Practice Quiz
        </button>
      </div>

      {/* TAB 1: PDF NOTES LIBRARY */}
      {activeTab === 'notes' && (
        <div className="space-y-8">
          {/* Filters */}
          <div className="mkg-surface rounded-2xl p-5 space-y-4">
            <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-3.5" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search notes by topic, title, subject, or exam level..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-[#070B14] border border-white/15 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#00D4FF]"
                />
              </div>
              <button
                type="button"
                onClick={handleRefresh}
                disabled={refreshing}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-white/15 hover:border-[#00D4FF]/60 text-xs font-semibold text-white transition-colors whitespace-nowrap"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
                Refresh Notes
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="flex items-center gap-1.5 text-xs text-slate-400 mb-1">
                  <Filter className="w-3 h-3" /> Subject
                </label>
                <select
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#070B14] border border-white/15 text-xs sm:text-sm text-white"
                >
                  <option value="All">All Subjects</option>
                  {LOKSEWA_SUBJECTS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Exam Level</label>
                <select
                  value={level}
                  onChange={(e) => setLevel(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#070B14] border border-white/15 text-xs sm:text-sm text-white"
                >
                  <option value="All">All Levels</option>
                  {LOKSEWA_LEVELS.map((l) => (
                    <option key={l} value={l}>
                      {l}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Language</label>
                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#070B14] border border-white/15 text-xs sm:text-sm text-white"
                >
                  <option value="All">All Languages</option>
                  <option value="English">English</option>
                  <option value="Nepali">Nepali</option>
                  <option value="Bilingual">Bilingual</option>
                </select>
              </div>
            </div>
          </div>

          {/* Notes Grid or Honest Empty State */}
          {filteredNotes.length === 0 ? (
            <div className="mkg-surface rounded-2xl p-12 text-center space-y-4">
              <div className="w-12 h-12 rounded-xl bg-[#1677FF]/15 border border-[#1677FF]/40 flex items-center justify-center mx-auto">
                <FileText className="w-6 h-6 text-[#00D4FF]" />
              </div>
              <h2 className="font-display text-xl font-bold text-white">
                {publishedNotes.length === 0
                  ? 'No Loksewa PDF notes have been published yet'
                  : 'No notes match your current filter'}
              </h2>
              <p className="text-sm text-slate-400 max-w-lg mx-auto leading-relaxed">
                {publishedNotes.length === 0
                  ? 'Notes uploaded by the administrator appear here instantly for online preview and download. In the meantime, practice your exam readiness with the IT & Cyber Security MCQ Quiz.'
                  : 'Try clearing your search or switching Subject, Exam Level, or Language filters back to All.'}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                {publishedNotes.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearch('');
                      setSubject('All');
                      setLevel('All');
                      setLanguage('All');
                    }}
                    className="px-4 py-2 rounded-lg border border-white/15 text-xs font-semibold text-white hover:border-[#00D4FF]/60"
                  >
                    Clear Filters
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setActiveTab('quiz')}
                  className="px-5 py-2.5 rounded-lg bg-[#1677FF] hover:bg-[#1677FF]/90 text-xs font-semibold text-white"
                >
                  Start Practice Quiz
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredNotes.map((note) => (
                <TiltCard key={note.id} className="h-full">
                  <div className="mkg-surface-elevated rounded-2xl p-6 h-full flex flex-col justify-between space-y-5 hover:border-[#00D4FF]/50 transition-colors">
                    <div className="space-y-3">
                      <p className="text-xs font-mono text-[#00D4FF]">
                        {note.subject} · {note.level} · {note.language}
                      </p>
                      <h2 className="font-display text-lg font-bold text-white leading-snug">
                        {note.title}
                        {note.featured && (
                          <span className="ml-2 text-xs font-mono font-normal text-amber-300">★ Featured</span>
                        )}
                      </h2>
                      <p className="text-sm text-slate-300 leading-relaxed line-clamp-3">
                        {note.description || 'Loksewa exam preparation PDF note curated on MKG Cyber Security.'}
                      </p>
                    </div>

                    <div className="space-y-3 pt-4 border-t border-white/10">
                      <p className="text-xs text-slate-400 font-mono tabular-nums">
                        Google Drive PDF · {formatDate(note.addedAt)} · {note.opens || 0} opens
                      </p>
                      <div className="grid grid-cols-2 gap-2.5">
                        <button
                          type="button"
                          onClick={() => {
                            recordOpen(note.id);
                            setPreviewNote(note);
                          }}
                          className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#1677FF] hover:bg-[#1677FF]/90 text-xs font-semibold text-white transition-colors"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Open PDF
                        </button>
                        <a
                          href={note.downloadUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => recordOpen(note.id)}
                          className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-white/15 hover:border-[#00D4FF]/60 text-xs font-semibold text-white transition-colors"
                        >
                          <Download className="w-3.5 h-3.5 text-[#00D4FF]" />
                          Download
                        </a>
                      </div>
                      <a
                        href={note.driveUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => recordOpen(note.id)}
                        className="inline-flex items-center justify-center gap-1.5 w-full text-xs text-[#00D4FF] hover:text-white transition-colors pt-0.5"
                      >
                        <ExternalLink className="w-3 h-3" />
                        Open Directly in New Tab (No Sign-Up)
                      </a>
                    </div>
                  </div>
                </TiltCard>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: INTERACTIVE LOKSEWA IT & CYBER QUIZ */}
      {activeTab === 'quiz' && (
        <div className="max-w-3xl mx-auto">
          {quizFinished ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              className="mkg-surface-elevated rounded-2xl p-8 sm:p-10 text-center space-y-6"
            >
              <div className="w-16 h-16 rounded-2xl bg-[#1677FF]/20 border border-[#00D4FF]/40 flex items-center justify-center mx-auto">
                <Award className="w-8 h-8 text-[#00D4FF]" />
              </div>
              <div className="space-y-2">
                <p className="text-xs font-mono text-[#00D4FF]">Quiz Completed</p>
                <h2 className="font-display text-3xl font-bold text-white">
                  You scored {score} / {LOKSEWA_QUIZ_QUESTIONS.length}
                </h2>
                <p className="text-sm text-slate-300">
                  {score >= 8
                    ? 'Excellent command of Computer Science, Cybersecurity, and Nepal IT fundamentals.'
                    : score >= 5
                      ? 'Solid preparation baseline. Review the explanations to strengthen weak topics.'
                      : 'Keep practicing! Revisit networking, security headers, DBMS, and Nepal ETA 2063.'}
                </p>
              </div>
              <div className="flex items-center justify-center gap-8 py-4 border-y border-white/10">
                <div>
                  <p className="font-mono text-2xl font-bold text-[#00D4FF] tabular-nums">
                    {Math.round((score / LOKSEWA_QUIZ_QUESTIONS.length) * 100)}%
                  </p>
                  <p className="text-xs text-slate-400">Accuracy</p>
                </div>
                <div>
                  <p className="font-mono text-2xl font-bold text-amber-300 tabular-nums">{bestStreak}</p>
                  <p className="text-xs text-slate-400">Best Streak</p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleRestartQuiz}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#1677FF] hover:bg-[#1677FF]/90 text-sm font-semibold text-white"
              >
                <RotateCcw className="w-4 h-4" />
                Retake Practice Quiz
              </button>
            </motion.div>
          ) : (
            <div className="mkg-surface-elevated rounded-2xl p-6 sm:p-8 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <p className="text-xs font-mono text-[#00D4FF]">
                  Question {quizIndex + 1} of {LOKSEWA_QUIZ_QUESTIONS.length} · {currentQuestion.subject}
                </p>
                <div className="flex items-center gap-4 text-xs font-mono tabular-nums">
                  <span className="text-slate-300">Score: {score}</span>
                  <span className="inline-flex items-center gap-1 text-amber-300">
                    <Flame className="w-3.5 h-3.5" /> Streak: {streak}
                  </span>
                </div>
              </div>

              {/* Animated Progress Bar */}
              <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                <motion.div
                  className="h-full bg-gradient-to-r from-[#1677FF] to-[#00D4FF]"
                  initial={false}
                  animate={{ width: `${progressPct}%` }}
                  transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                />
              </div>

              <h2 className="font-display text-xl font-bold text-white leading-snug">
                {currentQuestion.question}
              </h2>

              <div className="space-y-3">
                {currentQuestion.options.map((opt, idx) => {
                  const isChosen = selectedOption === idx;
                  const isCorrect = idx === currentQuestion.correctIndex;
                  const answered = selectedOption !== null;

                  let classes = 'bg-[#070B14] border-white/15 hover:border-[#00D4FF]/60 text-slate-200';
                  if (answered) {
                    if (isCorrect) {
                      classes = 'bg-emerald-500/15 border-emerald-400/70 text-emerald-100';
                    } else if (isChosen && !isCorrect) {
                      classes = 'bg-rose-500/15 border-rose-400/70 text-rose-100';
                    } else {
                      classes = 'bg-[#070B14] border-white/10 text-slate-500';
                    }
                  }

                  return (
                    <button
                      key={opt}
                      type="button"
                      disabled={answered}
                      onClick={() => handleSelectOption(idx)}
                      className={`w-full text-left px-4 py-3.5 rounded-xl border text-sm font-medium transition-colors flex items-center justify-between gap-3 ${classes}`}
                    >
                      <span>{opt}</span>
                      {answered && isCorrect && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
                      {answered && isChosen && !isCorrect && <XCircle className="w-4 h-4 text-rose-400 shrink-0" />}
                    </button>
                  );
                })}
              </div>

              <AnimatePresence>
                {selectedOption !== null && (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className="p-4 rounded-xl bg-[#070B14] border border-white/10 space-y-3"
                  >
                    <p className="text-xs font-mono text-[#00D4FF]">Explanation</p>
                    <p className="text-sm text-slate-300 leading-relaxed">{currentQuestion.explanation}</p>
                    <div className="pt-1">
                      <button
                        type="button"
                        onClick={handleNextQuestion}
                        className="px-5 py-2.5 rounded-lg bg-[#1677FF] hover:bg-[#1677FF]/90 text-xs font-semibold text-white"
                      >
                        {quizIndex + 1 >= LOKSEWA_QUIZ_QUESTIONS.length ? 'View Final Score' : 'Next Question'}
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}
        </div>
      )}

      {/* Inline Google Drive PDF Preview Modal */}
      <AnimatePresence>
        {previewNote && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setPreviewNote(null)}
            className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-5xl h-[86vh] mkg-surface-elevated rounded-2xl overflow-hidden flex flex-col"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-white/10">
                <div className="min-w-0">
                  <p className="text-xs font-mono text-[#00D4FF] truncate">
                    {previewNote.subject} · {previewNote.level}
                  </p>
                  <h3 className="font-display text-base font-bold text-white truncate">{previewNote.title}</h3>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <a
                    href={previewNote.driveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-white/15 hover:border-[#00D4FF]/60 text-xs font-semibold text-white"
                  >
                    <ExternalLink className="w-3.5 h-3.5 text-[#00D4FF]" />
                    Open in New Tab
                  </a>
                  <a
                    href={previewNote.downloadUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1677FF] hover:bg-[#1677FF]/90 text-xs font-semibold text-white"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download PDF
                  </a>
                  <button
                    type="button"
                    onClick={() => setPreviewNote(null)}
                    aria-label="Close PDF preview"
                    className="p-2 rounded-lg border border-white/15 text-slate-300 hover:text-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <iframe
                src={previewNote.previewUrl}
                title={previewNote.title}
                allow="autoplay"
                className="flex-1 w-full bg-[#0B1426]"
              />
              <div className="px-5 py-2.5 border-t border-white/10 bg-[#070B14] text-xs text-slate-400 flex flex-wrap items-center justify-between gap-2">
                <span>Public Google Drive preview — no login or sign-up required.</span>
                <a
                  href={previewNote.driveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#00D4FF] hover:underline"
                >
                  Trouble viewing? Open directly on Google Drive
                </a>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
