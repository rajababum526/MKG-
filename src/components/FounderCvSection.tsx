import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  GraduationCap,
  Briefcase,
  Award,
  Code2,
  UserCheck,
  Sparkles,
  FileDown,
  MapPin,
  Phone,
  Mail,
  BookOpen,
} from 'lucide-react';
import { useSiteContent } from '../context/SiteContentContext';

type CvFilter = 'all' | 'experience' | 'education' | 'skills' | 'certifications' | 'personal';

export const FounderCvSection: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { content } = useSiteContent();
  const FOUNDER_CV = content.cv;
  const [filter, setFilter] = useState<CvFilter>('all');

  const showSection = (key: Exclude<CvFilter, 'all'>) => filter === 'all' || filter === key;

  return (
    <div className="space-y-8">
      {/* Header & Official Contact Strip */}
      <div className="mkg-surface-elevated rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-6 border-b border-white/10">
          <div className="space-y-2">
            <p className="text-xs font-mono text-[#00D4FF]">Official Curriculum Vitae · Founder Profile</p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">{FOUNDER_CV.fullName}</h2>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs sm:text-sm text-slate-300 pt-1">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#00D4FF]" />
                {FOUNDER_CV.shortLocation}
              </span>
              <a
                href={`tel:${FOUNDER_CV.phone}`}
                className="inline-flex items-center gap-1.5 hover:text-[#00D4FF] transition-colors font-mono tabular-nums"
              >
                <Phone className="w-3.5 h-3.5 text-[#00D4FF]" />
                {FOUNDER_CV.phone}
              </a>
              <a
                href={`mailto:${FOUNDER_CV.email}`}
                className="inline-flex items-center gap-1.5 hover:text-[#00D4FF] transition-colors"
              >
                <Mail className="w-3.5 h-3.5 text-[#00D4FF]" />
                {FOUNDER_CV.email}
              </a>
            </div>
          </div>

          <a
            href={FOUNDER_CV.pdfUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#1677FF] hover:bg-[#1677FF]/90 text-xs sm:text-sm font-semibold text-white transition-colors whitespace-nowrap self-start lg:self-center"
          >
            <FileDown className="w-4 h-4" />
            View Official CV (PDF)
          </a>
        </div>

        {/* Career Objective */}
        <div className="space-y-1.5">
          <p className="text-xs font-mono text-[#00D4FF]">Career Objective</p>
          <p className="text-sm sm:text-base text-slate-200 leading-relaxed">{FOUNDER_CV.careerObjective}</p>
        </div>

        {/* Section Filter Controls */}
        <div className="flex flex-wrap gap-1.5 pt-2">
          {[
            { id: 'all', label: 'All CV Sections' },
            { id: 'experience', label: `Work Experience (${FOUNDER_CV.workExperience.length})` },
            { id: 'education', label: 'Education & Scholarships' },
            { id: 'skills', label: 'Technical & Core Skills' },
            { id: 'certifications', label: `Certifications (${FOUNDER_CV.certifications.length})` },
            { id: 'personal', label: 'Personal & Activities' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id as CvFilter)}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                filter === tab.id
                  ? 'bg-[#1677FF] text-white'
                  : 'bg-[#070B14] border border-white/10 text-slate-300 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Education & Scholarships */}
      {showSection('education') && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="grid grid-cols-1 lg:grid-cols-12 gap-6"
        >
          <div className="lg:col-span-8 mkg-surface rounded-2xl p-6 sm:p-7 space-y-5">
            <div className="flex items-center gap-2.5">
              <GraduationCap className="w-5 h-5 text-[#00D4FF]" />
              <h3 className="font-display text-xl font-bold">Education</h3>
            </div>
            <div className="divide-y divide-white/10">
              {FOUNDER_CV.education.map((edu) => (
                <div key={edu.degree} className="py-4 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <p className="font-display text-base font-semibold text-white">{edu.degree}</p>
                    <p className="text-sm text-slate-300 mt-0.5">{edu.institution}</p>
                  </div>
                  <div className="text-xs font-mono text-[#00D4FF] sm:text-right shrink-0 tabular-nums">
                    <p>{edu.grade}</p>
                    <p className="text-slate-400 mt-0.5">Year: {edu.year}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-4 mkg-surface rounded-2xl p-6 sm:p-7 space-y-4">
            <div className="flex items-center gap-2.5">
              <Sparkles className="w-5 h-5 text-[#1677FF]" />
              <h3 className="font-display text-xl font-bold">Scholarships</h3>
            </div>
            {FOUNDER_CV.scholarships.map((item) => (
              <p key={item} className="text-sm text-slate-300 leading-relaxed">
                {item}
              </p>
            ))}
          </div>
        </motion.div>
      )}

      {/* Work Experience */}
      {showSection('experience') && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="mkg-surface rounded-2xl p-6 sm:p-7 space-y-5"
        >
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <Briefcase className="w-5 h-5 text-[#00D4FF]" />
              <h3 className="font-display text-xl font-bold">Work Experience & Leadership</h3>
            </div>
            <span className="text-xs font-mono text-slate-400 tabular-nums">
              {FOUNDER_CV.workExperience.length} Roles
            </span>
          </div>
          <div className={`grid grid-cols-1 ${compact ? 'md:grid-cols-2' : 'md:grid-cols-2 lg:grid-cols-3'} gap-4`}>
            {FOUNDER_CV.workExperience.map((exp, idx) => (
              <div key={`${exp.role}-${idx}`} className="p-4 rounded-xl bg-[#070B14] border border-white/10 space-y-1.5">
                <p className="text-xs font-mono text-[#00D4FF] tabular-nums">
                  {String(idx + 1).padStart(2, '0')}
                </p>
                <p className="font-display text-sm font-semibold text-white leading-snug">{exp.role}</p>
                <p className="text-xs text-slate-400 leading-relaxed">{exp.organization}</p>
              </div>
            ))}
          </div>
        </motion.div>
      )}

      {/* Technical Skills + Core Skills & Abilities */}
      {showSection('skills') && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="grid grid-cols-1 lg:grid-cols-12 gap-6"
        >
          <div className="lg:col-span-6 mkg-surface rounded-2xl p-6 sm:p-7 space-y-5">
            <div className="flex items-center gap-2.5">
              <Code2 className="w-5 h-5 text-[#00D4FF]" />
              <h3 className="font-display text-xl font-bold">Technical Skills</h3>
            </div>
            <div className="divide-y divide-white/10">
              {FOUNDER_CV.technicalSkills.map((skill) => (
                <div key={skill.category} className="py-3 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 sm:gap-4">
                  <span className="text-xs font-semibold text-white shrink-0">{skill.category}</span>
                  <span className="text-xs sm:text-sm text-slate-300 sm:text-right">{skill.items}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-6 mkg-surface rounded-2xl p-6 sm:p-7 space-y-5">
            <div className="flex items-center gap-2.5">
              <BookOpen className="w-5 h-5 text-[#1677FF]" />
              <h3 className="font-display text-xl font-bold">Skills & Abilities</h3>
            </div>
            <ul className="space-y-2.5 text-sm text-slate-300 leading-relaxed list-disc pl-5">
              {FOUNDER_CV.skillsAndAbilities.map((ability) => (
                <li key={ability}>{ability}</li>
              ))}
            </ul>
          </div>
        </motion.div>
      )}

      {/* Certifications */}
      {showSection('certifications') && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="mkg-surface rounded-2xl p-6 sm:p-7 space-y-5"
        >
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <Award className="w-5 h-5 text-[#00D4FF]" />
              <h3 className="font-display text-xl font-bold">Certifications & Awards</h3>
            </div>
            <span className="text-xs font-mono text-slate-400 tabular-nums">
              {FOUNDER_CV.certifications.length} Items
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {FOUNDER_CV.certifications.map((cert) => (
              <div key={cert} className="p-4 rounded-xl bg-[#070B14] border border-white/10 text-xs sm:text-sm text-slate-200 leading-relaxed">
                {cert}
              </div>
            ))}
          </div>
        </motion.div>
      )}

      {/* Extracurricular Activities, Personal Details & Declaration */}
      {showSection('personal') && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="grid grid-cols-1 lg:grid-cols-12 gap-6"
        >
          <div className="lg:col-span-6 mkg-surface rounded-2xl p-6 sm:p-7 space-y-4">
            <h3 className="font-display text-xl font-bold">Extracurricular Activities & Strengths</h3>
            <ul className="space-y-2 text-sm text-slate-300 leading-relaxed list-disc pl-5">
              {FOUNDER_CV.extracurricularActivities.map((act, i) => (
                <li key={`${act}-${i}`}>{act}</li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-6 mkg-surface rounded-2xl p-6 sm:p-7 space-y-5 flex flex-col justify-between">
            <div className="space-y-4">
              <div className="flex items-center gap-2.5">
                <UserCheck className="w-5 h-5 text-[#00D4FF]" />
                <h3 className="font-display text-xl font-bold">Personal Details</h3>
              </div>
              <div className="divide-y divide-white/10 text-sm">
                <div className="py-2.5 flex justify-between gap-4">
                  <span className="text-slate-400">Date of Birth</span>
                  <span className="text-white font-medium">{FOUNDER_CV.personalDetails.dateOfBirth}</span>
                </div>
                <div className="py-2.5 flex justify-between gap-4">
                  <span className="text-slate-400">Languages Known</span>
                  <span className="text-white text-right">{FOUNDER_CV.personalDetails.languagesKnown}</span>
                </div>
                <div className="py-2.5 flex justify-between gap-4">
                  <span className="text-slate-400">Contact Address</span>
                  <span className="text-white text-right">{FOUNDER_CV.personalDetails.contactAddress}</span>
                </div>
                <div className="py-2.5 flex justify-between gap-4">
                  <span className="text-slate-400">Father&apos;s Name</span>
                  <span className="text-white">{FOUNDER_CV.personalDetails.fathersName}</span>
                </div>
                <div className="py-2.5 flex justify-between gap-4">
                  <span className="text-slate-400">Mother&apos;s Name</span>
                  <span className="text-white">{FOUNDER_CV.personalDetails.mothersName}</span>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-white/10 space-y-1">
              <p className="text-xs font-mono text-[#00D4FF]">Declaration</p>
              <p className="text-xs text-slate-300 leading-relaxed">{FOUNDER_CV.declaration}</p>
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );
};
