'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import {
  FileText,
  Sliders,
  Plus,
  Trash2,
  Copy,
  Eye,
  Download,
  Printer,
  Save,
  CheckCircle2,
  AlertTriangle,
  MoveUp,
  MoveDown,
  Layers,
  Sparkles,
  BookOpen,
  Award,
  Grid,
  Settings,
  ChevronDown,
  ChevronRight,
  ArrowRight,
  ArrowLeft,
  Search,
  Check,
  X,
  ShieldCheck,
  QrCode,
  Image as ImageIcon,
  Calculator,
  Calendar,
  Lock,
  Unlock,
  Users,
  Building2,
  Table,
  Edit3,
  RefreshCw,
  FileSpreadsheet,
  GraduationCap,
  Palette,
  Paintbrush,
  RotateCcw,
  Upload,
  FileUp,
  Stamp,
  PenLine,
} from 'lucide-react';
import { useAuthStore } from '@/store/auth-store';
import { UserRole } from '@businessos/shared';

// =========================================================================
// DATA MODELS & PRESETS
// =========================================================================
interface ICustomField {
  id: string;
  label: string;
  key: string;
  fieldType: 'TEXT' | 'NUMERIC' | 'DATE' | 'SELECT' | 'CALCULATED' | 'IMAGE' | 'QR';
  width: 'FULL' | 'HALF' | 'THIRD' | 'QUARTER';
  defaultValue?: string;
  formula?: string;
  required?: boolean;
  options?: string[];
  placeholder?: string;
}

interface ITableColumn {
  id: string;
  label: string;
  key: string;
  width?: string;
  maxMarks?: number;
  isCalculated?: boolean;
  isVisible: boolean;
}

interface ISection {
  id: string;
  title: string;
  type:
  | 'HEADER'
  | 'STUDENT_INFO'
  | 'SUBJECT_MARKS_TABLE'
  | 'CO_CURRICULAR'
  | 'SKILLS'
  | 'ATTENDANCE'
  | 'REMARKS'
  | 'SIGNATURES'
  | 'QR_VERIFICATION'
  | 'CUSTOM';
  order: number;
  isVisible: boolean;
  fields: ICustomField[];
  tableColumns?: ITableColumn[];
}

interface IColorPreset {
  id: string;
  name: string;
  category: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  tableHeaderBg: string;
  tableHeaderTextColor: string;
  borderColor: string;
  cardBg: string;
  borderStyle: 'SOLID' | 'DOUBLE' | 'MINIMAL' | 'ORNATE' | 'NONE';
  fontFamily: string;
  description: string;
}

const COLOR_THEME_PRESETS: IColorPreset[] = [
  {
    id: 'oxford-indigo',
    name: 'Royal Oxford Indigo',
    category: 'Secondary / Cambridge',
    primaryColor: '#4F46E5',
    secondaryColor: '#1E293B',
    accentColor: '#EEF2FF',
    tableHeaderBg: '#4F46E5',
    tableHeaderTextColor: '#FFFFFF',
    borderColor: '#4F46E5',
    cardBg: '#FFFFFF',
    borderStyle: 'SOLID',
    fontFamily: 'Inter',
    description: 'Crisp deep indigo with slate accents, ideal for CBSE, ICSE & Cambridge secondary transcripts.',
  },
  {
    id: 'cambridge-emerald',
    name: 'Cambridge Emerald',
    category: 'Foundational & Primary',
    primaryColor: '#059669',
    secondaryColor: '#064E3B',
    accentColor: '#ECFDF5',
    tableHeaderBg: '#059669',
    tableHeaderTextColor: '#FFFFFF',
    borderColor: '#059669',
    cardBg: '#FFFFFF',
    borderStyle: 'DOUBLE',
    fontFamily: 'Inter',
    description: 'Vibrant academic emerald green, NEP holistic progress cards and foundational learning.',
  },
  {
    id: 'harvard-crimson',
    name: 'Harvard Crimson & Burgundy',
    category: 'Ivy Honors & Classical',
    primaryColor: '#BE123C',
    secondaryColor: '#881337',
    accentColor: '#FFF1F2',
    tableHeaderBg: '#BE123C',
    tableHeaderTextColor: '#FFFFFF',
    borderColor: '#BE123C',
    cardBg: '#FFFFFF',
    borderStyle: 'SOLID',
    fontFamily: 'Merriweather',
    description: 'Prestigious deep crimson and wine palette for honors diplomas and classical academic marks.',
  },
  {
    id: 'sapphire-gold',
    name: 'Sapphire Navy & Gold Frame',
    category: 'Elite Preparatory',
    primaryColor: '#1D4ED8',
    secondaryColor: '#1E3A8A',
    accentColor: '#EFF6FF',
    tableHeaderBg: '#1E3A8A',
    tableHeaderTextColor: '#FFFFFF',
    borderColor: '#D97706',
    cardBg: '#FFFFFF',
    borderStyle: 'DOUBLE',
    fontFamily: 'Inter',
    description: 'Navy blue scholastic ledger framed with metallic amber gold, perfect for graduation certs.',
  },
  {
    id: 'imperial-amethyst',
    name: 'Imperial Amethyst & Violet',
    category: 'Arts & Multi-Disciplinary',
    primaryColor: '#7C3AED',
    secondaryColor: '#581C87',
    accentColor: '#FAF5FF',
    tableHeaderBg: '#7C3AED',
    tableHeaderTextColor: '#FFFFFF',
    borderColor: '#7C3AED',
    cardBg: '#FFFFFF',
    borderStyle: 'SOLID',
    fontFamily: 'Inter',
    description: 'Regal purple styling suited for fine arts, design faculties, and creative merit awards.',
  },
  {
    id: 'golden-amber',
    name: 'Golden Amber & Bronze Seal',
    category: 'Diploma & Convocation',
    primaryColor: '#D97706',
    secondaryColor: '#78350F',
    accentColor: '#FFFBEB',
    tableHeaderBg: '#D97706',
    tableHeaderTextColor: '#FFFFFF',
    borderColor: '#B45309',
    cardBg: '#FFFDF7',
    borderStyle: 'DOUBLE',
    fontFamily: 'Merriweather',
    description: 'Heritage golden parchment with rich bronze borders for annual award & graduation day.',
  },
  {
    id: 'executive-slate',
    name: 'Executive Slate & Charcoal',
    category: 'University STEM & OBE',
    primaryColor: '#334155',
    secondaryColor: '#0F172A',
    accentColor: '#F8FAFC',
    tableHeaderBg: '#1E293B',
    tableHeaderTextColor: '#FFFFFF',
    borderColor: '#334155',
    cardBg: '#FFFFFF',
    borderStyle: 'MINIMAL',
    fontFamily: 'Inter',
    description: 'Sleek, data-dense monochromatic aesthetic for engineering colleges and outcome-based transcripts.',
  },
  {
    id: 'maritime-teal',
    name: 'Maritime Oceanic Teal',
    category: 'Life Sciences & Research',
    primaryColor: '#0D9488',
    secondaryColor: '#134E4A',
    accentColor: '#F0FDFA',
    tableHeaderBg: '#0D9488',
    tableHeaderTextColor: '#FFFFFF',
    borderColor: '#0D9488',
    cardBg: '#FFFFFF',
    borderStyle: 'SOLID',
    fontFamily: 'Inter',
    description: 'Modern turquoise & dark teal palette for medical academies, allied sciences and polytechnics.',
  },
  {
    id: 'heritage-parchment',
    name: 'Heritage Parchment & Espresso',
    category: 'Traditional Board Marksheet',
    primaryColor: '#78350F',
    secondaryColor: '#451A03',
    accentColor: '#FEF3C7',
    tableHeaderBg: '#451A03',
    tableHeaderTextColor: '#FEF3C7',
    borderColor: '#78350F',
    cardBg: '#FAFAF9',
    borderStyle: 'ORNATE',
    fontFamily: 'Merriweather',
    description: 'Parchment background with antique espresso typography and ornate heritage border.',
  },
];

const SAMPLE_ASSETS = {
  watermark: "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 500 500' width='500' height='500'><circle cx='250' cy='250' r='230' fill='none' stroke='%234F46E5' stroke-width='4' stroke-dasharray='10 6'/><circle cx='250' cy='250' r='180' fill='none' stroke='%234F46E5' stroke-width='2'/><path d='M250,70 L280,180 L395,180 L302,248 L337,358 L250,290 L163,358 L198,248 L105,180 L220,180 Z' fill='none' stroke='%234F46E5' stroke-width='4'/><text x='250' y='420' font-family='sans-serif' font-size='22' font-weight='bold' fill='%234F46E5' text-anchor='middle' letter-spacing='6'>BEACON ACADEMY</text></svg>",
  logo: "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 120' width='120' height='120'><defs><linearGradient id='crestGrad' x1='0%25' y1='0%25' x2='100%25' y2='100%25'><stop offset='0%25' stop-color='%234F46E5'/><stop offset='100%25' stop-color='%231E1B4B'/></linearGradient></defs><path d='M60 5 L105 25 V65 C105 92 60 115 60 115 C60 115 15 92 15 65 V25 Z' fill='url(%23crestGrad)' stroke='%23D97706' stroke-width='3'/><path d='M60 30 L40 45 L60 60 L80 45 Z' fill='%23FDE047'/><path d='M45 55 V72 C45 76 60 85 60 85 C60 85 75 76 75 72 V55' fill='none' stroke='%23FFFFFF' stroke-width='3'/><circle cx='60' cy='45' r='3' fill='%231E1B4B'/></svg>",
  teacherSig: "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 240 80' width='240' height='80'><path d='M 20 60 Q 40 10 70 30 T 110 50 Q 130 15 150 40 T 190 35 Q 210 50 230 40 M 35 45 Q 120 40 215 50' fill='none' stroke='%231E3A8A' stroke-width='2.5' stroke-linecap='round'/></svg>",
  principalSig: "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 240 80' width='240' height='80'><path d='M 15 50 Q 30 15 60 25 T 100 65 Q 120 20 145 35 T 175 60 Q 200 15 225 30 M 10 65 Q 110 55 230 60' fill='none' stroke='%230F172A' stroke-width='2.5' stroke-linecap='round'/></svg>",
  seal: "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 160 160' width='160' height='160'><circle cx='80' cy='80' r='75' fill='none' stroke='%23BE123C' stroke-width='4' stroke-dasharray='4 2'/><circle cx='80' cy='80' r='68' fill='none' stroke='%23BE123C' stroke-width='2'/><circle cx='80' cy='80' r='52' fill='none' stroke='%23BE123C' stroke-width='1.5'/><text x='80' y='32' font-family='serif' font-size='9' font-weight='bold' fill='%23BE123C' text-anchor='middle' letter-spacing='1'>BEACON ACADEMY</text><text x='80' y='140' font-family='serif' font-size='8' font-weight='bold' fill='%23BE123C' text-anchor='middle' letter-spacing='1.5'>OFFICIAL ACCREDITATION</text><path d='M80,58 L85,73 L100,73 L88,82 L92,97 L80,88 L68,97 L72,82 L60,73 L75,73 Z' fill='%23BE123C'/></svg>",
};

interface IReportCardTemplate {
  id: string;
  name: string;
  description: string;
  category:
  | 'School Report Card'
  | 'Primary School Report Card'
  | 'Secondary School Report Card'
  | 'Higher Secondary Report Card'
  | 'College Semester Marksheet'
  | 'University Grade Card'
  | 'Coaching Institute Performance Card'
  | 'Custom Academic Report';
  pageSize: 'A4' | 'LETTER' | 'LEGAL';
  orientation: 'PORTRAIT' | 'LANDSCAPE';
  version: number;
  isPublished: boolean;
  theme: {
    primaryColor: string;
    secondaryColor: string;
    accentColor?: string;
    tableHeaderBg?: string;
    tableHeaderTextColor?: string;
    borderColor?: string;
    cardBg?: string;
    fontFamily: string;
    borderStyle: 'SOLID' | 'DOUBLE' | 'MINIMAL' | 'ORNATE' | 'NONE';
    showInstitutionLogo: boolean;
    showWatermark: boolean;
    backgroundImageUrl?: string;
    backgroundSize?: 'cover' | 'contain' | 'custom' | 'stretch';
    backgroundOpacity?: number;
    logoUrl?: string;
    logoSize?: 'sm' | 'md' | 'lg' | 'xl';
    logoPosition?: 'left' | 'center' | 'right';
    teacherSignatureUrl?: string;
    teacherSignatureName?: string;
    principalSignatureUrl?: string;
    principalSignatureName?: string;
    institutionSealUrl?: string;
  };
  sections: ISection[];
  gradingScale: Array<{
    minPct: number;
    maxPct: number;
    grade: string;
    gradePoint: number;
    remarks: string;
  }>;
}

const STARTER_TEMPLATES: IReportCardTemplate[] = [
  {
    id: 'tpl-sec-cbse',
    name: 'Secondary School Marksheet (CBSE / Cambridge Standard)',
    description: 'Complete secondary card with theory, practical, internal marks, grade points, co-curricular skills & QR verification.',
    category: 'Secondary School Report Card',
    pageSize: 'A4',
    orientation: 'PORTRAIT',
    version: 1,
    isPublished: true,
    theme: {
      primaryColor: '#4F46E5',
      secondaryColor: '#1E293B',
      accentColor: '#EEF2FF',
      tableHeaderBg: '#4F46E5',
      tableHeaderTextColor: '#FFFFFF',
      borderColor: '#4F46E5',
      cardBg: '#FFFFFF',
      fontFamily: 'Inter',
      borderStyle: 'SOLID',
      showInstitutionLogo: true,
      showWatermark: false,
    },
    sections: [
      {
        id: 'sec-header',
        title: 'Institution Header & Accreditation',
        type: 'HEADER',
        order: 1,
        isVisible: true,
        fields: [
          { id: 'f-inst-name', label: 'School Name', key: 'institutionName', fieldType: 'TEXT', width: 'FULL', defaultValue: 'BEACON ACADEMY INTERNATIONAL', required: true },
          { id: 'f-inst-sub', label: 'Motto & Board Affiliation', key: 'accreditation', fieldType: 'TEXT', width: 'FULL', defaultValue: 'Affiliated to CBSE & Cambridge Assessment International Education', required: true },
        ],
      },
      {
        id: 'sec-student',
        title: 'Student Profile & Enrollment Details',
        type: 'STUDENT_INFO',
        order: 2,
        isVisible: true,
        fields: [
          { id: 'f-name', label: 'Student Full Name', key: 'studentName', fieldType: 'TEXT', width: 'HALF', defaultValue: 'Aria Montgomery', required: true },
          { id: 'f-roll', label: 'Roll Number', key: 'rollNo', fieldType: 'TEXT', width: 'QUARTER', defaultValue: '10-A-01', required: true },
          { id: 'f-adm', label: 'Admission Number', key: 'admissionNo', fieldType: 'TEXT', width: 'QUARTER', defaultValue: 'BA-2022-849', required: true },
          { id: 'f-class', label: 'Grade & Section', key: 'classSection', fieldType: 'TEXT', width: 'HALF', defaultValue: 'Grade 10 - Section A', required: true },
          { id: 'f-session', label: 'Academic Session', key: 'academicSession', fieldType: 'TEXT', width: 'HALF', defaultValue: '2026-2027 • Term 2', required: true },
        ],
      },
      {
        id: 'sec-marks',
        title: 'Scholastic Academic Achievement',
        type: 'SUBJECT_MARKS_TABLE',
        order: 3,
        isVisible: true,
        fields: [],
        tableColumns: [
          { id: 'c1', label: 'Subject Code & Name', key: 'subjectName', width: '35%', isVisible: true },
          { id: 'c2', label: 'Theory (80)', key: 'theoryMarks', width: '13%', maxMarks: 80, isVisible: true },
          { id: 'c3', label: 'Practical (20)', key: 'practicalMarks', width: '13%', maxMarks: 20, isVisible: true },
          { id: 'c4', label: 'Internal (20)', key: 'internalMarks', width: '13%', maxMarks: 20, isVisible: true },
          { id: 'c5', label: 'Total (100)', key: 'totalMarks', width: '13%', maxMarks: 100, isCalculated: true, isVisible: true },
          { id: 'c6', label: 'Grade', key: 'grade', width: '13%', isCalculated: true, isVisible: true },
        ],
      },
      {
        id: 'sec-cocurricular',
        title: 'Co-Scholastic & Behavioral Skills (3-Point Scale)',
        type: 'CO_CURRICULAR',
        order: 4,
        isVisible: true,
        fields: [
          { id: 'f-discipline', label: 'Work Discipline & Conduct', key: 'discipline', fieldType: 'SELECT', width: 'THIRD', options: ['A (Outstanding)', 'B (Proficient)', 'C (Developing)'], defaultValue: 'A (Outstanding)', required: true },
          { id: 'f-sports', label: 'Physical Health & Sports', key: 'sports', fieldType: 'SELECT', width: 'THIRD', options: ['A (Outstanding)', 'B (Proficient)', 'C (Developing)'], defaultValue: 'A (Outstanding)', required: true },
          { id: 'f-creativity', label: 'Art, Innovation & STEM', key: 'creativity', fieldType: 'SELECT', width: 'THIRD', options: ['A (Outstanding)', 'B (Proficient)', 'C (Developing)'], defaultValue: 'A (Outstanding)', required: true },
        ],
      },
      {
        id: 'sec-remarks',
        title: 'Pastoral & Faculty Remarks',
        type: 'REMARKS',
        order: 5,
        isVisible: true,
        fields: [
          { id: 'f-rem-sub', label: 'Subject Teacher Remark', key: 'teacherRemarks', fieldType: 'TEXT', width: 'FULL', defaultValue: 'Demonstrates deep conceptual inquiry and disciplined scientific problem solving.' },
          { id: 'f-rem-prin', label: 'Principal Recommendation', key: 'principalRemarks', fieldType: 'TEXT', width: 'FULL', defaultValue: 'Promoted to Grade 11 with Academic Honors & STEM Distinction.' },
        ],
      },
      {
        id: 'sec-sigs',
        title: 'Institutional Signatures & Verification',
        type: 'SIGNATURES',
        order: 6,
        isVisible: true,
        fields: [
          { id: 'f-sig-ct', label: 'Class Teacher Signature', key: 'sigClassTeacher', fieldType: 'IMAGE', width: 'THIRD' },
          { id: 'f-sig-pr', label: 'Principal Signature & Seal', key: 'sigPrincipal', fieldType: 'IMAGE', width: 'THIRD' },
          { id: 'f-sig-par', label: 'Parent / Guardian Signature', key: 'sigParent', fieldType: 'TEXT', width: 'THIRD', defaultValue: '______________________' },
        ],
      },
    ],
    gradingScale: [
      { minPct: 90, maxPct: 100, grade: 'A+', gradePoint: 10, remarks: 'Outstanding' },
      { minPct: 80, maxPct: 89, grade: 'A', gradePoint: 9, remarks: 'Excellent' },
      { minPct: 70, maxPct: 79, grade: 'B+', gradePoint: 8, remarks: 'Very Good' },
      { minPct: 60, maxPct: 69, grade: 'B', gradePoint: 7, remarks: 'Good' },
      { minPct: 50, maxPct: 59, grade: 'C', gradePoint: 6, remarks: 'Satisfactory' },
      { minPct: 40, maxPct: 49, grade: 'D', gradePoint: 5, remarks: 'Passed' },
      { minPct: 0, maxPct: 39, grade: 'F', gradePoint: 0, remarks: 'Needs Improvement' },
    ],
  },
  {
    id: 'tpl-pri-hpc',
    name: 'Primary School Holistic Progress Card (NEP Aligned)',
    description: 'Competency-based 360-degree card highlighting foundational literacy, numeracy, emotional growth & creative activities.',
    category: 'Primary School Report Card',
    pageSize: 'A4',
    orientation: 'PORTRAIT',
    version: 1,
    isPublished: true,
    theme: {
      primaryColor: '#059669',
      secondaryColor: '#064E3B',
      accentColor: '#ECFDF5',
      tableHeaderBg: '#059669',
      tableHeaderTextColor: '#FFFFFF',
      borderColor: '#059669',
      cardBg: '#FFFFFF',
      fontFamily: 'Inter',
      borderStyle: 'DOUBLE',
      showInstitutionLogo: true,
      showWatermark: false,
    },
    sections: [
      {
        id: 'sec-pri-header',
        title: 'Beacon Junior Foundation Header',
        type: 'HEADER',
        order: 1,
        isVisible: true,
        fields: [{ id: 'p1', label: 'Junior School Title', key: 'schoolTitle', fieldType: 'TEXT', width: 'FULL', defaultValue: 'BEACON JUNIOR FOUNDATION', required: true }],
      },
      {
        id: 'sec-pri-skills',
        title: 'Foundational Learning Competencies',
        type: 'SKILLS',
        order: 2,
        isVisible: true,
        fields: [
          { id: 'f-reading', label: 'Reading & Phonetics', key: 'reading', fieldType: 'SELECT', width: 'HALF', options: ['Mastered', 'Developing', 'Needs Guidance'], defaultValue: 'Mastered', required: true },
          { id: 'f-numeracy', label: 'Numeracy & Shapes', key: 'numeracy', fieldType: 'SELECT', width: 'HALF', options: ['Mastered', 'Developing', 'Needs Guidance'], defaultValue: 'Mastered', required: true },
          { id: 'f-social', label: 'Empathy & Peer Play', key: 'social', fieldType: 'SELECT', width: 'HALF', options: ['Mastered', 'Developing', 'Needs Guidance'], defaultValue: 'Mastered', required: true },
          { id: 'f-art', label: 'Motor Skills & Art', key: 'art', fieldType: 'SELECT', width: 'HALF', options: ['Mastered', 'Developing', 'Needs Guidance'], defaultValue: 'Mastered', required: true },
        ],
      },
    ],
    gradingScale: [
      { minPct: 80, maxPct: 100, grade: 'Mastered', gradePoint: 3, remarks: 'Independent Learner' },
      { minPct: 50, maxPct: 79, grade: 'Developing', gradePoint: 2, remarks: 'Steady Progress' },
      { minPct: 0, maxPct: 49, grade: 'Emerging', gradePoint: 1, remarks: 'Additional Support' },
    ],
  },
  {
    id: 'tpl-col-obe',
    name: 'College & University Semester Grade Card (OBE / Credits)',
    description: 'Higher education marksheet with course codes, credits, internal assessments, semester GPA (SGPA) & cumulative CGPA.',
    category: 'College Semester Marksheet',
    pageSize: 'A4',
    orientation: 'LANDSCAPE',
    version: 1,
    isPublished: true,
    theme: {
      primaryColor: '#2563EB',
      secondaryColor: '#0F172A',
      accentColor: '#EFF6FF',
      tableHeaderBg: '#1E3A8A',
      tableHeaderTextColor: '#FFFFFF',
      borderColor: '#334155',
      cardBg: '#FFFFFF',
      fontFamily: 'Inter',
      borderStyle: 'MINIMAL',
      showInstitutionLogo: true,
      showWatermark: true,
    },
    sections: [
      {
        id: 'sec-univ-header',
        title: 'Faculty of Applied Sciences & Engineering',
        type: 'HEADER',
        order: 1,
        isVisible: true,
        fields: [{ id: 'u1', label: 'Faculty Heading', key: 'univHeader', fieldType: 'TEXT', width: 'FULL', defaultValue: 'BEACON UNIVERSITY OF TECHNOLOGY & APPLIED SCIENCES', required: true }],
      },
      {
        id: 'sec-univ-table',
        title: 'Semester Course & Credit Ledger',
        type: 'SUBJECT_MARKS_TABLE',
        order: 2,
        isVisible: true,
        fields: [],
        tableColumns: [
          { id: 'uc1', label: 'Course Code', key: 'subjectCode', width: '15%', isVisible: true },
          { id: 'uc2', label: 'Course Title', key: 'subjectName', width: '35%', isVisible: true },
          { id: 'uc3', label: 'Credits', key: 'credits', width: '10%', isVisible: true },
          { id: 'uc4', label: 'Internal (40)', key: 'internalMarks', width: '12%', maxMarks: 40, isVisible: true },
          { id: 'uc5', label: 'Semester End (60)', key: 'theoryMarks', width: '13%', maxMarks: 60, isVisible: true },
          { id: 'uc6', label: 'Grade Point', key: 'gradePoint', width: '15%', isCalculated: true, isVisible: true },
        ],
      },
    ],
    gradingScale: [
      { minPct: 90, maxPct: 100, grade: 'O', gradePoint: 10, remarks: 'Outstanding' },
      { minPct: 80, maxPct: 89, grade: 'A+', gradePoint: 9, remarks: 'Excellent' },
      { minPct: 70, maxPct: 79, grade: 'A', gradePoint: 8, remarks: 'Very Good' },
      { minPct: 60, maxPct: 69, grade: 'B+', gradePoint: 7, remarks: 'Good' },
      { minPct: 50, maxPct: 59, grade: 'B', gradePoint: 6, remarks: 'Above Average' },
      { minPct: 40, maxPct: 49, grade: 'P', gradePoint: 5, remarks: 'Pass' },
      { minPct: 0, maxPct: 39, grade: 'F', gradePoint: 0, remarks: 'Fail' },
    ],
  },
  {
    id: 'tpl-crim-ivy',
    name: 'Harvard Classical Honors Transcript & Marksheet',
    description: 'Ivy-league deep burgundy & crimson classical aesthetic with academic serif typography, ornate framing and distinction seals.',
    category: 'Higher Secondary Report Card',
    pageSize: 'A4',
    orientation: 'PORTRAIT',
    version: 1,
    isPublished: true,
    theme: {
      primaryColor: '#BE123C',
      secondaryColor: '#881337',
      accentColor: '#FFF1F2',
      tableHeaderBg: '#BE123C',
      tableHeaderTextColor: '#FFFFFF',
      borderColor: '#BE123C',
      cardBg: '#FFFFFF',
      fontFamily: 'Merriweather',
      borderStyle: 'SOLID',
      showInstitutionLogo: true,
      showWatermark: false,
    },
    sections: [
      {
        id: 'sec-ivy-header',
        title: 'Beacon Collegiate Institute Header',
        type: 'HEADER',
        order: 1,
        isVisible: true,
        fields: [
          { id: 'iv1', label: 'Collegiate Name', key: 'schoolTitle', fieldType: 'TEXT', width: 'FULL', defaultValue: 'BEACON COLLEGIATE INSTITUTE FOR ADVANCED STUDIES', required: true },
        ],
      },
    ],
    gradingScale: [
      { minPct: 90, maxPct: 100, grade: 'Summa Cum Laude', gradePoint: 4, remarks: 'Highest Honors' },
      { minPct: 80, maxPct: 89, grade: 'Magna Cum Laude', gradePoint: 3.8, remarks: 'High Honors' },
      { minPct: 70, maxPct: 79, grade: 'Cum Laude', gradePoint: 3.5, remarks: 'Honors' },
    ],
  },
  {
    id: 'tpl-amber-diploma',
    name: 'Heritage Golden Amber Convocation & Diploma Ledger',
    description: 'Golden ochre & bronze seal marksheet with parchment tone background and double gold border for annual convocation.',
    category: 'Custom Academic Report',
    pageSize: 'A4',
    orientation: 'PORTRAIT',
    version: 1,
    isPublished: true,
    theme: {
      primaryColor: '#D97706',
      secondaryColor: '#78350F',
      accentColor: '#FFFBEB',
      tableHeaderBg: '#D97706',
      tableHeaderTextColor: '#FFFFFF',
      borderColor: '#B45309',
      cardBg: '#FFFDF7',
      fontFamily: 'Merriweather',
      borderStyle: 'DOUBLE',
      showInstitutionLogo: true,
      showWatermark: true,
    },
    sections: [
      {
        id: 'sec-gold-header',
        title: 'Convocation Academy Header',
        type: 'HEADER',
        order: 1,
        isVisible: true,
        fields: [
          { id: 'g1', label: 'Academy Title', key: 'schoolTitle', fieldType: 'TEXT', width: 'FULL', defaultValue: 'BEACON ACADEMIC SENATE & CONVOCATION', required: true },
        ],
      },
    ],
    gradingScale: [
      { minPct: 85, maxPct: 100, grade: 'First Class with Distinction', gradePoint: 10, remarks: 'Distinction' },
      { minPct: 60, maxPct: 84, grade: 'First Class', gradePoint: 8, remarks: 'Merit' },
    ],
  },
];

const DEMO_STUDENT_MARKS = [
  { code: 'PHY-101', name: 'Advanced Physics & Mechanics', theory: 74, practical: 19, internal: 19, total: 93, grade: 'A+' },
  { code: 'MTH-102', name: 'Differential Calculus & Geometry', theory: 76, practical: 0, internal: 20, total: 96, grade: 'A+' },
  { code: 'CHM-103', name: 'Inorganic & Physical Chemistry', theory: 68, practical: 18, internal: 18, total: 86, grade: 'A' },
  { code: 'ENG-104', name: 'Academic English & Rhetoric', theory: 70, practical: 0, internal: 19, total: 89, grade: 'A' },
  { code: 'CS-105', name: 'Python Algorithms & Data Structures', theory: 78, practical: 20, internal: 20, total: 98, grade: 'A+' },
];

export default function ReportCardBuilderPage() {
  const { setUserRole } = useAuthStore();

  // Navigation tab
  const [activeTab, setActiveTab] = useState<
    'templates' | 'builder' | 'assignments' | 'marks' | 'wizard' | 'generated'
  >('builder');

  // Active template being edited in the canvas
  const [currentTemplate, setCurrentTemplate] = useState<IReportCardTemplate>(STARTER_TEMPLATES[0]);
  const [selectedSectionId, setSelectedSectionId] = useState<string>('sec-marks');
  const [saveSuccessToast, setSaveSuccessToast] = useState(false);

  // Color Theme & Asset Customization State
  const [showColorPanel, setShowColorPanel] = useState<boolean>(true);
  const [activeColorMode, setActiveColorMode] = useState<'presets' | 'custom' | 'assets'>('presets');

  // Handle generic file upload for background, logo, signatures, and seal
  const handleFileUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    themeKey: keyof IReportCardTemplate['theme']
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string;
      if (dataUrl) {
        handleUpdateTheme(themeKey, dataUrl);
      }
    };
    reader.readAsDataURL(file);
  };

  // Apply a curated color preset
  const handleApplyPreset = (preset: IColorPreset) => {
    setCurrentTemplate((prev) => ({
      ...prev,
      theme: {
        ...prev.theme,
        primaryColor: preset.primaryColor,
        secondaryColor: preset.secondaryColor,
        accentColor: preset.accentColor,
        tableHeaderBg: preset.tableHeaderBg,
        tableHeaderTextColor: preset.tableHeaderTextColor,
        borderColor: preset.borderColor,
        cardBg: preset.cardBg,
        borderStyle: preset.borderStyle,
        fontFamily: preset.fontFamily,
      },
    }));
  };

  // Update specific theme property
  const handleUpdateTheme = (key: keyof IReportCardTemplate['theme'], value: any) => {
    setCurrentTemplate((prev) => ({
      ...prev,
      theme: {
        ...prev.theme,
        [key]: value,
      },
    }));
  };

  // Class-wise Assignment Matrix
  const [classAssignments, setClassAssignments] = useState([
    { classId: 'cls-10-a', className: 'Grade 10 - Section A', exam: 'Term 2 Mid-Term', templateId: 'tpl-sec-cbse', templateName: 'Secondary School Marksheet (CBSE / Cambridge)' },
    { classId: 'cls-8-b', className: 'Grade 8 - Section B', exam: 'Term 2 Mid-Term', templateId: 'tpl-pri-hpc', templateName: 'Primary School Holistic Progress Card (NEP)' },
    { classId: 'cls-9-a', className: 'Grade 9 - Section A', exam: 'Term 2 Mid-Term', templateId: 'tpl-sec-cbse', templateName: 'Secondary School Marksheet (CBSE / Cambridge)' },
  ]);

  // Generation Wizard State
  const [wizardStudent, setWizardStudent] = useState('Aria Montgomery (10-A-01)');
  const [wizardGenerated, setWizardGenerated] = useState(false);

  // Active section selected in editor
  const activeSection = useMemo(() => {
    return currentTemplate.sections.find((s) => s.id === selectedSectionId) || currentTemplate.sections[0];
  }, [currentTemplate, selectedSectionId]);

  // Reorder sections
  const handleMoveSection = (sectionId: string, direction: 'UP' | 'DOWN') => {
    setCurrentTemplate((prev) => {
      const idx = prev.sections.findIndex((s) => s.id === sectionId);
      if (idx < 0) return prev;
      if (direction === 'UP' && idx === 0) return prev;
      if (direction === 'DOWN' && idx === prev.sections.length - 1) return prev;

      const targetIdx = direction === 'UP' ? idx - 1 : idx + 1;
      const newSections = [...prev.sections];
      const temp = newSections[idx];
      newSections[idx] = newSections[targetIdx];
      newSections[targetIdx] = temp;

      return {
        ...prev,
        sections: newSections.map((s, i) => ({ ...s, order: i + 1 })),
      };
    });
  };

  // Add new section
  const handleAddSection = () => {
    const newId = `sec-custom-${Date.now()}`;
    const newSection: ISection = {
      id: newId,
      title: 'Custom Evaluation Section',
      type: 'CUSTOM',
      order: currentTemplate.sections.length + 1,
      isVisible: true,
      fields: [
        {
          id: `f-${Date.now()}`,
          label: 'Special Faculty Observation',
          key: 'customNote',
          fieldType: 'TEXT',
          width: 'FULL',
          defaultValue: 'Outstanding initiative in peer mentoring and STEM project exhibitions.',
          required: false,
        },
      ],
    };

    setCurrentTemplate((prev) => ({
      ...prev,
      sections: [...prev.sections, newSection],
    }));
    setSelectedSectionId(newId);
  };

  // Delete section
  const handleDeleteSection = (sectionId: string) => {
    setCurrentTemplate((prev) => ({
      ...prev,
      sections: prev.sections.filter((s) => s.id !== sectionId),
    }));
  };

  // Add field to active section
  const handleAddFieldToActiveSection = () => {
    const newField: ICustomField = {
      id: `f-${Date.now()}`,
      label: 'New Assessment Metric',
      key: `custom_${Date.now()}`,
      fieldType: 'TEXT',
      width: 'HALF',
      defaultValue: 'Exemplary',
      required: false,
    };

    setCurrentTemplate((prev) => ({
      ...prev,
      sections: prev.sections.map((s) =>
        s.id === selectedSectionId ? { ...s, fields: [...s.fields, newField] } : s
      ),
    }));
  };

  // Save template draft
  const handleSaveTemplate = () => {
    setSaveSuccessToast(true);
    setTimeout(() => setSaveSuccessToast(false), 2500);
  };

  return (
    <div className="space-y-6 pb-20">
      {/* =========================================================================
          TOP COMMAND HEADER
         ========================================================================= */}
      <div className="bg-white border border-line rounded-3xl p-6 shadow-card space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center space-x-4">
            <div className="w-14 h-14 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-primary font-bold shadow-xs shrink-0">
              <FileSpreadsheet className="w-7 h-7" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-bold text-ink-primary">
                  Dynamic Academic Results & Report Card Builder
                </h1>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-bold bg-indigo-50 text-primary border border-indigo-100">
                  Visual Drag & Drop Designer
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  Custom Sections & Fields
                </span>
              </div>
              <p className="text-xs sm:text-sm text-ink-secondary mt-1">
                Customize every section, add custom criteria, assign different templates class-wise, enter marks, and generate professional PDF report cards.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/teacher-portal"
              className="px-3.5 py-2 rounded-xl bg-surface-subtle hover:bg-line-soft border border-line text-xs font-bold text-primary transition flex items-center gap-1.5 shadow-xs"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Teacher Portal</span>
            </Link>
            <button
              onClick={() => setUserRole(UserRole.TENANT_OWNER, 'Institution Owner / Trustee', 'EDU_OWNER')}
              className="px-3.5 py-2 rounded-xl bg-white hover:bg-surface-subtle border border-line text-xs font-bold text-ink-secondary transition flex items-center gap-1.5"
            >
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>Admin View</span>
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="pt-3 border-t border-line flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5 bg-surface-subtle p-1 rounded-2xl border border-line text-xs">
            {[
              { id: 'builder', label: '🎨 Visual Template Designer', icon: Sliders },
              { id: 'templates', label: '📚 Template Library', icon: BookOpen },
              { id: 'assignments', label: '🏫 Class-Wise Assignment', icon: Building2 },
              { id: 'marks', label: '📊 Spreadsheet Marks Entry', icon: Table },
              { id: 'wizard', label: '⚡ PDF Generation Wizard', icon: Sparkles },
              { id: 'generated', label: '📜 Generated Archive', icon: FileText },
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl font-bold transition ${isActive ? 'bg-primary text-white shadow-xs' : 'text-ink-secondary hover:text-ink-primary hover:bg-white'
                    }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          <div className="text-xs text-ink-muted hidden xl:flex items-center gap-2 font-mono">
            <span>Template: <strong>{currentTemplate.name}</strong></span>
            <span>•</span>
            <span>v{currentTemplate.version}</span>
          </div>
        </div>
      </div>

      {/* =========================================================================
          TAB 1: VISUAL CANVAS & REPORT CARD DESIGNER
         ========================================================================= */}
      {activeTab === 'builder' && (
        <div className="space-y-6">
          {/* Action Toolbar */}
          <div className="bg-surface-card border border-line rounded-2xl p-4 shadow-card flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-bold text-ink-primary">Paper Size:</span>
              <select
                value={currentTemplate.pageSize}
                onChange={(e) => setCurrentTemplate({ ...currentTemplate, pageSize: e.target.value as any })}
                className="px-2.5 py-1 rounded-lg border border-line bg-white font-bold text-ink-primary"
              >
                <option value="A4">A4 Standard</option>
                <option value="LETTER">Letter</option>
                <option value="LEGAL">Legal</option>
              </select>

              <span className="font-bold text-ink-primary ml-2">Orientation:</span>
              <button
                onClick={() => setCurrentTemplate({ ...currentTemplate, orientation: 'PORTRAIT' })}
                className={`px-3 py-1 rounded-lg font-bold ${currentTemplate.orientation === 'PORTRAIT' ? 'bg-primary text-white' : 'bg-surface-subtle text-ink-secondary'
                  }`}
              >
                Portrait
              </button>
              <button
                onClick={() => setCurrentTemplate({ ...currentTemplate, orientation: 'LANDSCAPE' })}
                className={`px-3 py-1 rounded-lg font-bold ${currentTemplate.orientation === 'LANDSCAPE' ? 'bg-primary text-white' : 'bg-surface-subtle text-ink-secondary'
                  }`}
              >
                Landscape
              </button>

              <span className="font-bold text-ink-primary ml-2">Border Style:</span>
              <select
                value={currentTemplate.theme.borderStyle}
                onChange={(e) =>
                  setCurrentTemplate({
                    ...currentTemplate,
                    theme: { ...currentTemplate.theme, borderStyle: e.target.value as any },
                  })
                }
                className="px-2.5 py-1 rounded-lg border border-line bg-white font-bold text-ink-primary"
              >
                <option value="SOLID">Solid Premium</option>
                <option value="DOUBLE">Classic Double</option>
                <option value="MINIMAL">Modern Minimal</option>
                <option value="ORNATE">Ornate Heritage</option>
                <option value="NONE">Border-Free</option>
              </select>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  setShowColorPanel(true);
                  setActiveColorMode('assets');
                }}
                className={`px-3.5 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-2 shadow-xs transition ${showColorPanel && activeColorMode === 'assets'
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                    : 'bg-white hover:bg-surface-subtle border-line text-ink-primary'
                  }`}
              >
                <Upload className="w-3.5 h-3.5 text-indigo-500" />
                <span>Background, Logo & Signatures</span>
                {(currentTemplate.theme.backgroundImageUrl || currentTemplate.theme.logoUrl || currentTemplate.theme.teacherSignatureUrl) && (
                  <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                )}
              </button>

              <button
                onClick={() => {
                  if (showColorPanel && activeColorMode !== 'assets') {
                    setShowColorPanel(false);
                  } else {
                    setShowColorPanel(true);
                    setActiveColorMode('presets');
                  }
                }}
                className={`px-3.5 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-2 shadow-xs transition ${showColorPanel && activeColorMode !== 'assets'
                    ? 'bg-primary text-white border-primary shadow-xs'
                    : 'bg-white hover:bg-surface-subtle border-line text-ink-primary'
                  }`}
              >
                <Palette className="w-3.5 h-3.5" />
                <span>Color Palette & Theme</span>
                <span
                  className="w-3 h-3 rounded-full border border-white/50 shrink-0 shadow-2xs"
                  style={{ backgroundColor: currentTemplate.theme.primaryColor }}
                />
              </button>
              <button
                onClick={handleAddSection}
                className="px-3.5 py-1.5 rounded-xl bg-surface-subtle hover:bg-line-soft border border-line text-xs font-bold text-primary flex items-center gap-1.5 shadow-xs"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Custom Section</span>
              </button>
              <button
                onClick={handleSaveTemplate}
                className="px-5 py-1.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold shadow-xs transition flex items-center gap-1.5"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Save Template</span>
              </button>
            </div>
          </div>

          {/* =========================================================================
              COLOR THEME & VISUAL STYLING CUSTOMIZER PANEL
             ========================================================================= */}
          {showColorPanel && (
            <div className="bg-surface-card border border-line rounded-3xl p-5 sm:p-6 shadow-card space-y-5 animate-in fade-in slide-in-from-top-2 duration-150">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-line">
                <div className="flex items-center gap-2.5">
                  <div
                    className="w-8 h-8 rounded-xl flex items-center justify-center text-white shadow-xs"
                    style={{ backgroundColor: currentTemplate.theme.primaryColor }}
                  >
                    <Palette className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-ink-primary flex items-center gap-2">
                      <span>Report Card Color Palette & Styling Customizer</span>
                      <span
                        className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold"
                        style={{
                          backgroundColor: currentTemplate.theme.accentColor || '#EEF2FF',
                          color: currentTemplate.theme.primaryColor,
                        }}
                      >
                        Live WYSIWYG
                      </span>
                    </h3>
                    <p className="text-xs text-ink-secondary">
                      Select a curated academic color theme preset or fine-tune individual brand, header, table, and border colors.
                    </p>
                  </div>
                </div>

                {/* Subtabs: Presets vs Custom Color Pickers vs Background & Assets */}
                <div className="flex items-center gap-1 bg-surface-subtle p-1 rounded-xl border border-line text-xs">
                  <button
                    onClick={() => setActiveColorMode('presets')}
                    className={`px-3 py-1 rounded-lg font-bold transition flex items-center gap-1.5 ${activeColorMode === 'presets'
                        ? 'bg-white text-primary shadow-xs'
                        : 'text-ink-secondary hover:text-ink-primary'
                      }`}
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Curated Presets (9)</span>
                  </button>
                  <button
                    onClick={() => setActiveColorMode('custom')}
                    className={`px-3 py-1 rounded-lg font-bold transition flex items-center gap-1.5 ${activeColorMode === 'custom'
                        ? 'bg-white text-primary shadow-xs'
                        : 'text-ink-secondary hover:text-ink-primary'
                    }`}
                  >
                    <Paintbrush className="w-3.5 h-3.5" />
                    <span>Colors & Fonts</span>
                  </button>
                  <button
                    onClick={() => setActiveColorMode('assets')}
                    className={`px-3 py-1 rounded-lg font-bold transition flex items-center gap-1.5 ${
                    activeColorMode === 'assets'
                      ? 'bg-white text-primary shadow-xs'
                      : 'text-ink-secondary hover:text-ink-primary'
                  }`}
                  >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Background, Logo & Signatures</span>
                  {(currentTemplate.theme.backgroundImageUrl || currentTemplate.theme.logoUrl || currentTemplate.theme.teacherSignatureUrl) && (
                    <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  )}
                </button>
              </div>
            </div>

              {/* MODE 1: CURATED COLOR PRESETS GRID */}
          {activeColorMode === 'presets' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs text-ink-muted">
                <span className="font-bold uppercase tracking-wider text-[10px]">
                  Click Any Theme To Apply Instantly To Report Card Sheet
                </span>
                <span className="text-[11px] font-mono">
                  Active Primary: <strong style={{ color: currentTemplate.theme.primaryColor }}>{currentTemplate.theme.primaryColor}</strong>
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3">
                {COLOR_THEME_PRESETS.map((preset) => {
                  const isSelected =
                    currentTemplate.theme.primaryColor.toLowerCase() === preset.primaryColor.toLowerCase();
                  return (
                    <button
                      key={preset.id}
                      onClick={() => handleApplyPreset(preset)}
                      className={`p-3.5 rounded-2xl border text-left transition relative group overflow-hidden ${isSelected
                          ? 'bg-surface-subtle ring-2 ring-primary border-transparent shadow-xs'
                          : 'bg-white border-line hover:border-primary/40 hover:shadow-xs'
                        }`}
                    >
                      {/* Active Checkmark Pill */}
                      {isSelected && (
                        <span
                          className="absolute top-2.5 right-2.5 w-5 h-5 rounded-full flex items-center justify-center text-white text-[10px] shadow-xs"
                          style={{ backgroundColor: preset.primaryColor }}
                        >
                          <Check className="w-3 h-3 stroke-[3]" />
                        </span>
                      )}

                      {/* 5-Color Swatch Preview Bar */}
                      <div className="flex items-center gap-1.5 mb-2.5">
                        <span
                          className="w-5 h-5 rounded-md border border-black/10 shadow-2xs"
                          style={{ backgroundColor: preset.primaryColor }}
                          title="Primary Brand Color"
                        />
                        <span
                          className="w-5 h-5 rounded-md border border-black/10 shadow-2xs"
                          style={{ backgroundColor: preset.secondaryColor }}
                          title="Secondary Heading Color"
                        />
                        <span
                          className="w-5 h-5 rounded-md border border-black/10 shadow-2xs"
                          style={{ backgroundColor: preset.tableHeaderBg }}
                          title="Table Header Color"
                        />
                        <span
                          className="w-5 h-5 rounded-md border border-black/10 shadow-2xs"
                          style={{ backgroundColor: preset.borderColor }}
                          title="Border Frame Color"
                        />
                        <span
                          className="w-5 h-5 rounded-md border border-black/10 shadow-2xs"
                          style={{ backgroundColor: preset.cardBg }}
                          title="Paper Tint"
                        />
                      </div>

                      <div className="font-bold text-xs text-ink-primary group-hover:text-primary transition truncate">
                        {preset.name}
                      </div>
                      <div className="text-[10px] text-ink-muted truncate mt-0.5">
                        {preset.category}
                      </div>
                      <div className="text-[11px] text-ink-secondary mt-1.5 line-clamp-2 leading-relaxed">
                        {preset.description}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* MODE 2: CUSTOM COLOR PICKERS & FINE-TUNING */}
          {activeColorMode === 'custom' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
                {/* Primary Color */}
                <div className="p-3.5 rounded-2xl border border-line bg-surface-subtle space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="font-bold text-ink-primary">Primary Brand Color</label>
                    <span className="w-3.5 h-3.5 rounded-full border border-black/10" style={{ backgroundColor: currentTemplate.theme.primaryColor }} />
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={currentTemplate.theme.primaryColor}
                      onChange={(e) => handleUpdateTheme('primaryColor', e.target.value)}
                      className="w-9 h-9 rounded-xl border border-line cursor-pointer bg-white p-0.5"
                    />
                    <input
                      type="text"
                      value={currentTemplate.theme.primaryColor}
                      onChange={(e) => handleUpdateTheme('primaryColor', e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-xl border border-line bg-white font-mono text-xs font-bold"
                      placeholder="#4F46E5"
                    />
                  </div>
                  <p className="text-[10px] text-ink-muted">Used for school emblem, badges, active grades & aggregate.</p>
                </div>

                {/* Secondary Color */}
                <div className="p-3.5 rounded-2xl border border-line bg-surface-subtle space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="font-bold text-ink-primary">Secondary / Headings</label>
                    <span className="w-3.5 h-3.5 rounded-full border border-black/10" style={{ backgroundColor: currentTemplate.theme.secondaryColor }} />
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={currentTemplate.theme.secondaryColor}
                      onChange={(e) => handleUpdateTheme('secondaryColor', e.target.value)}
                      className="w-9 h-9 rounded-xl border border-line cursor-pointer bg-white p-0.5"
                    />
                    <input
                      type="text"
                      value={currentTemplate.theme.secondaryColor}
                      onChange={(e) => handleUpdateTheme('secondaryColor', e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-xl border border-line bg-white font-mono text-xs font-bold"
                      placeholder="#1E293B"
                    />
                  </div>
                  <p className="text-[10px] text-ink-muted">Applied to school title, section titles and endorsement texts.</p>
                </div>

                {/* Table Header Background */}
                <div className="p-3.5 rounded-2xl border border-line bg-surface-subtle space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="font-bold text-ink-primary">Table Header Background</label>
                    <span className="w-3.5 h-3.5 rounded-full border border-black/10" style={{ backgroundColor: currentTemplate.theme.tableHeaderBg || currentTemplate.theme.primaryColor }} />
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={currentTemplate.theme.tableHeaderBg || currentTemplate.theme.primaryColor}
                      onChange={(e) => handleUpdateTheme('tableHeaderBg', e.target.value)}
                      className="w-9 h-9 rounded-xl border border-line cursor-pointer bg-white p-0.5"
                    />
                    <input
                      type="text"
                      value={currentTemplate.theme.tableHeaderBg || currentTemplate.theme.primaryColor}
                      onChange={(e) => handleUpdateTheme('tableHeaderBg', e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-xl border border-line bg-white font-mono text-xs font-bold"
                      placeholder="#4F46E5"
                    />
                  </div>
                  <p className="text-[10px] text-ink-muted">Marks ledger table column header fill color.</p>
                </div>

                {/* Paper Frame / Border Color */}
                <div className="p-3.5 rounded-2xl border border-line bg-surface-subtle space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="font-bold text-ink-primary">Frame / Border Color</label>
                    <span className="w-3.5 h-3.5 rounded-full border border-black/10" style={{ backgroundColor: currentTemplate.theme.borderColor || currentTemplate.theme.primaryColor }} />
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={currentTemplate.theme.borderColor || currentTemplate.theme.primaryColor}
                      onChange={(e) => handleUpdateTheme('borderColor', e.target.value)}
                      className="w-9 h-9 rounded-xl border border-line cursor-pointer bg-white p-0.5"
                    />
                    <input
                      type="text"
                      value={currentTemplate.theme.borderColor || currentTemplate.theme.primaryColor}
                      onChange={(e) => handleUpdateTheme('borderColor', e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-xl border border-line bg-white font-mono text-xs font-bold"
                      placeholder="#4F46E5"
                    />
                  </div>
                  <p className="text-[10px] text-ink-muted">Outer A4 margin line, certificate double border or gold foil.</p>
                </div>
              </div>

              {/* Secondary Styling Bar: Paper Tint, Typography, Watermark & Logo */}
              <div className="p-4 rounded-2xl border border-line bg-surface-subtle flex flex-wrap items-center justify-between gap-4 text-xs">
                {/* Paper Tint Selection */}
                <div className="flex items-center gap-2">
                  <span className="font-bold text-ink-primary">Paper Background Tint:</span>
                  {[
                    { label: 'Pure White', value: '#FFFFFF', preview: '#FFFFFF' },
                    { label: 'Warm Ivory', value: '#FFFDF8', preview: '#FFFDF8' },
                    { label: 'Heritage Parchment', value: '#FAFAF9', preview: '#FAFAF9' },
                    { label: 'Crisp Ice Blue', value: '#F8FAFC', preview: '#F8FAFC' },
                  ].map((tint) => (
                    <button
                      key={tint.value}
                      onClick={() => handleUpdateTheme('cardBg', tint.value)}
                      className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg border font-bold transition ${currentTemplate.theme.cardBg === tint.value
                          ? 'border-primary text-primary bg-white shadow-2xs'
                          : 'border-line text-ink-secondary bg-white hover:border-ink-muted'
                        }`}
                    >
                      <span
                        className="w-3 h-3 rounded-full border border-black/20"
                        style={{ backgroundColor: tint.preview }}
                      />
                      <span>{tint.label}</span>
                    </button>
                  ))}
                </div>

                {/* Typography Font Family */}
                <div className="flex items-center gap-2">
                  <span className="font-bold text-ink-primary">Typography:</span>
                  <select
                    value={currentTemplate.theme.fontFamily}
                    onChange={(e) => handleUpdateTheme('fontFamily', e.target.value)}
                    className="px-2.5 py-1 rounded-lg border border-line bg-white font-bold text-ink-primary"
                  >
                    <option value="Inter">Inter (Clean Modern Sans)</option>
                    <option value="Merriweather">Merriweather (Academic Serif)</option>
                    <option value="Playfair Display">Playfair (Classical Honors)</option>
                    <option value="JetBrains Mono">JetBrains Mono (Technical / OBE)</option>
                  </select>
                </div>

                {/* Logo & Watermark Toggles */}
                <div className="flex items-center gap-3">
                  <label className="flex items-center gap-1.5 cursor-pointer font-bold text-ink-primary">
                    <input
                      type="checkbox"
                      checked={currentTemplate.theme.showInstitutionLogo}
                      onChange={(e) => handleUpdateTheme('showInstitutionLogo', e.target.checked)}
                      className="rounded text-primary focus:ring-primary w-3.5 h-3.5"
                    />
                    <span>Crest Emblem</span>
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer font-bold text-ink-primary">
                    <input
                      type="checkbox"
                      checked={currentTemplate.theme.showWatermark}
                      onChange={(e) => handleUpdateTheme('showWatermark', e.target.checked)}
                      className="rounded text-primary focus:ring-primary w-3.5 h-3.5"
                    />
                    <span>Official Watermark</span>
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* MODE 3: BACKGROUND IMAGE, LOGO & SIGNATURES UPLOAD */}
          {activeColorMode === 'assets' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 text-xs">
                {/* SECTION 1: BACKGROUND WATERMARK & CERTIFICATE STATIONERY */}
                <div className="p-5 rounded-2xl border border-line bg-surface-subtle space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <ImageIcon className="w-4 h-4 text-primary" />
                      <h4 className="font-bold text-ink-primary text-sm">Background Watermark & Stationery</h4>
                    </div>
                    {currentTemplate.theme.backgroundImageUrl && (
                      <span className="text-[10px] font-bold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">
                        Active Image
                      </span>
                    )}
                  </div>

                  <p className="text-[11px] text-ink-secondary leading-relaxed">
                    Upload custom certificate background, heraldic watermark, or official institution stationery.
                  </p>

                  {/* Upload Button & Sample */}
                  <div className="space-y-2">
                    <label className="cursor-pointer px-4 py-2.5 rounded-xl bg-white border border-line hover:border-primary text-xs font-bold text-ink-primary flex items-center justify-center gap-2 shadow-2xs hover:shadow-xs transition w-full">
                      <Upload className="w-4 h-4 text-primary" />
                      <span>Upload Background Image (PNG/JPG)</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => handleFileUpload(e, 'backgroundImageUrl')}
                      />
                    </label>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleUpdateTheme('backgroundImageUrl', SAMPLE_ASSETS.watermark)}
                        className="px-3 py-1.5 rounded-xl bg-white hover:bg-surface-subtle border border-line text-[11px] font-bold text-primary flex-1 shadow-2xs"
                      >
                        Sample Watermark
                      </button>
                      {currentTemplate.theme.backgroundImageUrl && (
                        <button
                          onClick={() => handleUpdateTheme('backgroundImageUrl', '')}
                          className="px-3 py-1.5 rounded-xl bg-white hover:bg-red-50 border border-line text-[11px] font-bold text-red-600 shadow-2xs"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Sizing Mode Controls */}
                  <div className="space-y-2 pt-2 border-t border-line">
                    <label className="font-bold text-ink-primary block">Background Size & Fit:</label>
                    <div className="grid grid-cols-2 gap-1.5">
                      {[
                        { id: 'cover', label: 'Cover (Full Sheet)' },
                        { id: 'contain', label: 'Contain (Fit Inside)' },
                        { id: 'stretch', label: 'Stretch (100% 100%)' },
                        { id: 'custom', label: 'Centered Watermark' },
                      ].map((mode) => (
                        <button
                          key={mode.id}
                          onClick={() => handleUpdateTheme('backgroundSize', mode.id)}
                          className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-bold transition text-center ${(currentTemplate.theme.backgroundSize || 'cover') === mode.id
                              ? 'bg-primary text-white border-primary shadow-2xs'
                              : 'bg-white border-line text-ink-secondary hover:text-ink-primary'
                            }`}
                        >
                          {mode.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Opacity Slider */}
                  <div className="space-y-1.5 pt-2 border-t border-line">
                    <div className="flex items-center justify-between font-bold">
                      <label className="text-ink-primary">Background Opacity:</label>
                      <span className="font-mono text-primary">
                        {Math.round((currentTemplate.theme.backgroundOpacity ?? 0.08) * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min="5"
                      max="100"
                      step="5"
                      value={Math.round((currentTemplate.theme.backgroundOpacity ?? 0.08) * 100)}
                      onChange={(e) => handleUpdateTheme('backgroundOpacity', Number(e.target.value) / 100)}
                      className="w-full accent-primary cursor-pointer"
                    />
                    <div className="flex justify-between text-[10px] text-ink-muted">
                      <span>5% (Faint Watermark)</span>
                      <span>100% (Solid Stationery)</span>
                    </div>
                  </div>
                </div>

                {/* SECTION 2: INSTITUTION LOGO UPLOAD & POSITIONING */}
                <div className="p-5 rounded-2xl border border-line bg-surface-subtle space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <GraduationCap className="w-4 h-4 text-primary" />
                      <h4 className="font-bold text-ink-primary text-sm">Institution Crest & Logo</h4>
                    </div>
                    {currentTemplate.theme.logoUrl && (
                      <span className="text-[10px] font-bold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">
                        Custom Logo Active
                      </span>
                    )}
                  </div>

                  <p className="text-[11px] text-ink-secondary leading-relaxed">
                    Upload your official school / college emblem or crest to display in the header.
                  </p>

                  {/* Upload Button & Sample */}
                  <div className="space-y-2">
                    <label className="cursor-pointer px-4 py-2.5 rounded-xl bg-white border border-line hover:border-primary text-xs font-bold text-ink-primary flex items-center justify-center gap-2 shadow-2xs hover:shadow-xs transition w-full">
                      <Upload className="w-4 h-4 text-primary" />
                      <span>Upload Logo File (PNG/JPG/SVG)</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => handleFileUpload(e, 'logoUrl')}
                      />
                    </label>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleUpdateTheme('logoUrl', SAMPLE_ASSETS.logo)}
                        className="px-3 py-1.5 rounded-xl bg-white hover:bg-surface-subtle border border-line text-[11px] font-bold text-primary flex-1 shadow-2xs"
                      >
                        Sample Heraldic Crest
                      </button>
                      {currentTemplate.theme.logoUrl && (
                        <button
                          onClick={() => handleUpdateTheme('logoUrl', '')}
                          className="px-3 py-1.5 rounded-xl bg-white hover:bg-red-50 border border-line text-[11px] font-bold text-red-600 shadow-2xs"
                        >
                          Reset
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Logo Size Options */}
                  <div className="space-y-2 pt-2 border-t border-line">
                    <label className="font-bold text-ink-primary block">Logo Size:</label>
                    <div className="grid grid-cols-4 gap-1.5">
                      {[
                        { id: 'sm', label: 'Small (48px)' },
                        { id: 'md', label: 'Medium (64px)' },
                        { id: 'lg', label: 'Large (80px)' },
                        { id: 'xl', label: 'XL (96px)' },
                      ].map((sz) => (
                        <button
                          key={sz.id}
                          onClick={() => handleUpdateTheme('logoSize', sz.id)}
                          className={`px-2 py-1.5 rounded-lg border text-[11px] font-bold transition text-center ${(currentTemplate.theme.logoSize || 'md') === sz.id
                              ? 'bg-primary text-white border-primary shadow-2xs'
                              : 'bg-white border-line text-ink-secondary hover:text-ink-primary'
                            }`}
                        >
                          {sz.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Logo Placement */}
                  <div className="space-y-2 pt-2 border-t border-line">
                    <label className="font-bold text-ink-primary block">Header Alignment:</label>
                    <div className="grid grid-cols-3 gap-1.5">
                      {[
                        { id: 'center', label: 'Center Emblem' },
                        { id: 'left', label: 'Left Logo' },
                        { id: 'right', label: 'Right Logo' },
                      ].map((pos) => (
                        <button
                          key={pos.id}
                          onClick={() => handleUpdateTheme('logoPosition', pos.id)}
                          className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-bold transition text-center ${(currentTemplate.theme.logoPosition || 'center') === pos.id
                              ? 'bg-primary text-white border-primary shadow-2xs'
                              : 'bg-white border-line text-ink-secondary hover:text-ink-primary'
                            }`}
                        >
                          {pos.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* SECTION 3: SIGNATURES & OFFICIAL SEAL UPLOAD */}
                <div className="p-5 rounded-2xl border border-line bg-surface-subtle space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <PenLine className="w-4 h-4 text-primary" />
                      <h4 className="font-bold text-ink-primary text-sm">Signatures & Official Seal</h4>
                    </div>
                    <span className="text-[10px] font-mono text-ink-muted">Digital & Scan</span>
                  </div>

                  {/* Class Teacher Signature */}
                  <div className="p-3 rounded-xl border border-line bg-white space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="font-bold text-ink-primary text-xs">Class Teacher Signature</label>
                      {currentTemplate.theme.teacherSignatureUrl && (
                        <span className="text-[9px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded">
                          Uploaded
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <label className="cursor-pointer px-3 py-1.5 rounded-lg bg-surface-subtle hover:bg-line-soft border border-line text-xs font-bold text-primary flex items-center gap-1.5 shadow-2xs">
                        <Upload className="w-3.5 h-3.5" />
                        <span>Upload Signature</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => handleFileUpload(e, 'teacherSignatureUrl')}
                        />
                      </label>
                      <button
                        onClick={() => handleUpdateTheme('teacherSignatureUrl', SAMPLE_ASSETS.teacherSig)}
                        className="px-2.5 py-1.5 rounded-lg border border-line text-[11px] font-bold hover:bg-surface-subtle"
                      >
                        Sample
                      </button>
                      {currentTemplate.theme.teacherSignatureUrl && (
                        <button
                          onClick={() => handleUpdateTheme('teacherSignatureUrl', '')}
                          className="p-1.5 text-red-500 hover:text-red-700"
                          title="Remove signature"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Principal Signature */}
                  <div className="p-3 rounded-xl border border-line bg-white space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="font-bold text-ink-primary text-xs">Principal / Director Signature</label>
                      {currentTemplate.theme.principalSignatureUrl && (
                        <span className="text-[9px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded">
                          Uploaded
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <label className="cursor-pointer px-3 py-1.5 rounded-lg bg-surface-subtle hover:bg-line-soft border border-line text-xs font-bold text-primary flex items-center gap-1.5 shadow-2xs">
                        <Upload className="w-3.5 h-3.5" />
                        <span>Upload Signature</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => handleFileUpload(e, 'principalSignatureUrl')}
                        />
                      </label>
                      <button
                        onClick={() => handleUpdateTheme('principalSignatureUrl', SAMPLE_ASSETS.principalSig)}
                        className="px-2.5 py-1.5 rounded-lg border border-line text-[11px] font-bold hover:bg-surface-subtle"
                      >
                        Sample
                      </button>
                      {currentTemplate.theme.principalSignatureUrl && (
                        <button
                          onClick={() => handleUpdateTheme('principalSignatureUrl', '')}
                          className="p-1.5 text-red-500 hover:text-red-700"
                          title="Remove signature"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Official Institution Seal / Stamp */}
                  <div className="p-3 rounded-xl border border-line bg-white space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="font-bold text-ink-primary text-xs flex items-center gap-1">
                        <Stamp className="w-3.5 h-3.5 text-primary" />
                        <span>Official Rubber Stamp / Seal</span>
                      </label>
                      {currentTemplate.theme.institutionSealUrl && (
                        <span className="text-[9px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded">
                          Active
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <label className="cursor-pointer px-3 py-1.5 rounded-lg bg-surface-subtle hover:bg-line-soft border border-line text-xs font-bold text-primary flex items-center gap-1.5 shadow-2xs">
                        <Upload className="w-3.5 h-3.5" />
                        <span>Upload Stamp File</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => handleFileUpload(e, 'institutionSealUrl')}
                        />
                      </label>
                      <button
                        onClick={() => handleUpdateTheme('institutionSealUrl', SAMPLE_ASSETS.seal)}
                        className="px-2.5 py-1.5 rounded-lg border border-line text-[11px] font-bold hover:bg-surface-subtle"
                      >
                        Sample Seal
                      </button>
                      {currentTemplate.theme.institutionSealUrl && (
                        <button
                          onClick={() => handleUpdateTheme('institutionSealUrl', '')}
                          className="p-1.5 text-red-500 hover:text-red-700"
                          title="Remove seal"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {saveSuccessToast && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center justify-between animate-in fade-in">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>Report Card Template configuration saved successfully and versioned!</span>
          </div>
          <span className="text-[10px] font-mono text-emerald-700">v{currentTemplate.version} Active</span>
        </div>
      )}

      {/* Designer Main Grid: Sections Manager (Left) + Visual Report Card Canvas (Center/Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* LEFT: Sections Hierarchy & Reordering Panel (4 cols) */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-surface-card border border-line rounded-2xl p-5 shadow-card space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-line">
              <h3 className="text-xs font-bold text-ink-primary uppercase tracking-wider flex items-center gap-1.5">
                <Layers className="w-4 h-4 text-primary" />
                <span>Report Card Sections ({currentTemplate.sections.length})</span>
              </h3>
              <span className="text-[10px] text-ink-muted">Drag & Reorder</span>
            </div>

            <div className="space-y-2 max-h-[500px] overflow-y-auto pr-1">
              {currentTemplate.sections.map((section, idx) => {
                const isSelected = selectedSectionId === section.id;
                return (
                  <div
                    key={section.id}
                    onClick={() => setSelectedSectionId(section.id)}
                    className={`p-3 rounded-xl border transition cursor-pointer flex items-center justify-between gap-2 ${isSelected
                        ? 'bg-primary-soft/60 border-primary text-primary shadow-xs'
                        : 'bg-white border-line hover:border-primary/40 text-ink-primary'
                      }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="w-5 h-5 rounded-full bg-slate-100 text-slate-700 text-[10px] font-mono font-bold flex items-center justify-center shrink-0">
                          {idx + 1}
                        </span>
                        <span className="font-bold text-xs truncate">{section.title}</span>
                      </div>
                      <span className="text-[10px] text-ink-muted block ml-7">
                        {section.type} • {section.fields.length} Fields
                      </span>
                    </div>

                    <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                      <button
                        onClick={() => handleMoveSection(section.id, 'UP')}
                        disabled={idx === 0}
                        className="p-1 text-ink-muted hover:text-ink-primary disabled:opacity-30"
                        title="Move section up"
                      >
                        <MoveUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleMoveSection(section.id, 'DOWN')}
                        disabled={idx === currentTemplate.sections.length - 1}
                        className="p-1 text-ink-muted hover:text-ink-primary disabled:opacity-30"
                        title="Move section down"
                      >
                        <MoveDown className="w-3.5 h-3.5" />
                      </button>
                      {currentTemplate.sections.length > 2 && (
                        <button
                          onClick={() => handleDeleteSection(section.id)}
                          className="p-1 text-red-500 hover:text-red-700"
                          title="Delete section"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Field Inspector for Selected Section */}
          <div className="bg-surface-card border border-line rounded-2xl p-5 shadow-card space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-line">
              <h4 className="text-xs font-bold text-ink-primary uppercase tracking-wider flex items-center gap-1.5">
                <Edit3 className="w-4 h-4 text-primary" />
                <span>Section Inspector</span>
              </h4>
              <button
                onClick={handleAddFieldToActiveSection}
                className="text-xs text-primary font-bold hover:underline flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Field</span>
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-ink-primary block mb-1">Section Title</label>
                <input
                  type="text"
                  value={activeSection.title}
                  onChange={(e) => {
                    const newTitle = e.target.value;
                    setCurrentTemplate((prev) => ({
                      ...prev,
                      sections: prev.sections.map((s) =>
                        s.id === selectedSectionId ? { ...s, title: newTitle } : s
                      ),
                    }));
                  }}
                  className="w-full px-3 py-1.5 rounded-xl border border-line bg-white text-ink-primary font-bold"
                />
              </div>

              <div className="space-y-2">
                <span className="font-bold text-ink-muted uppercase text-[10px] block">
                  Configured Fields in this Section:
                </span>
                {activeSection.fields.map((field) => (
                  <div key={field.id} className="p-2.5 rounded-xl border border-line bg-surface-subtle space-y-1">
                    <div className="flex items-center justify-between font-bold text-ink-primary">
                      <span>{field.label}</span>
                      <span className="text-[9px] font-mono bg-white px-1.5 py-0.2 rounded border border-line">
                        {field.fieldType}
                      </span>
                    </div>
                    <input
                      type="text"
                      defaultValue={field.defaultValue || ''}
                      onChange={(e) => {
                        const val = e.target.value;
                        setCurrentTemplate((prev) => ({
                          ...prev,
                          sections: prev.sections.map((s) =>
                            s.id === selectedSectionId
                              ? {
                                ...s,
                                fields: s.fields.map((f) => (f.id === field.id ? { ...f, defaultValue: val } : f)),
                              }
                              : s
                          ),
                        }));
                      }}
                      placeholder="Default value / placeholder..."
                      className="w-full px-2 py-1 text-xs rounded border border-line bg-white"
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT: LIVE A4 REPORT CARD CANVERS & VISUAL PREVIEW (8 cols) */}
        <div className="lg:col-span-8 space-y-3">
          <div className="flex items-center justify-between text-xs text-ink-muted px-2">
            <span>WYSIWYG Live Printable Preview ({currentTemplate.pageSize} • {currentTemplate.orientation})</span>
            <span className="text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded-md">
              Matches Final PDF Render 1:1
            </span>
          </div>

          {/* The Realistic A4 Report Card Sheet */}
          <div
            className={`relative rounded-2xl shadow-xl p-8 sm:p-12 transition-all mx-auto overflow-hidden ${currentTemplate.theme.borderStyle === 'DOUBLE'
                ? 'border-4 border-double'
                : currentTemplate.theme.borderStyle === 'SOLID'
                  ? 'border-4'
                  : currentTemplate.theme.borderStyle === 'MINIMAL'
                    ? 'border'
                    : currentTemplate.theme.borderStyle === 'ORNATE'
                      ? 'border-8 border-double'
                      : 'border-0'
              }`}
            style={{
              maxWidth: currentTemplate.orientation === 'LANDSCAPE' ? '920px' : '740px',
              fontFamily: currentTemplate.theme.fontFamily || 'Inter',
              borderColor: currentTemplate.theme.borderColor || currentTemplate.theme.primaryColor,
              backgroundColor: currentTemplate.theme.cardBg || '#FFFFFF',
            }}
          >
            {/* Dynamic Uploaded Background / Watermark Layer */}
            {currentTemplate.theme.backgroundImageUrl && (
              <div
                className="absolute inset-0 pointer-events-none select-none z-0 transition-opacity rounded-2xl overflow-hidden"
                style={{
                  backgroundImage: `url(${currentTemplate.theme.backgroundImageUrl})`,
                  backgroundSize:
                    currentTemplate.theme.backgroundSize === 'stretch'
                      ? '100% 100%'
                      : currentTemplate.theme.backgroundSize === 'contain'
                        ? 'contain'
                        : currentTemplate.theme.backgroundSize === 'custom'
                          ? '48% auto'
                          : 'cover',
                  backgroundPosition: 'center',
                  backgroundRepeat: 'no-repeat',
                  opacity: currentTemplate.theme.backgroundOpacity ?? 0.08,
                }}
              />
            )}

            {/* Official Background Text Watermark if enabled */}
            {currentTemplate.theme.showWatermark && !currentTemplate.theme.backgroundImageUrl && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none select-none opacity-[0.04] rotate-[-25deg] z-0">
                <span className="text-5xl sm:text-7xl font-black uppercase tracking-widest text-slate-900 text-center leading-tight">
                  OFFICIAL ACADEMIC TRANSCRIPT • VERIFIED
                </span>
              </div>
            )}

            {/* 1. INSTITUTION HEADER */}
            <div
              className={`pb-6 space-y-1 relative z-10 ${currentTemplate.theme.logoPosition === 'left'
                  ? 'flex items-center gap-5 text-left'
                  : currentTemplate.theme.logoPosition === 'right'
                    ? 'flex items-center justify-between text-left flex-row-reverse'
                    : 'text-center'
                }`}
              style={{ borderBottom: `2px solid ${currentTemplate.theme.borderColor || currentTemplate.theme.primaryColor}` }}
            >
              {currentTemplate.theme.showInstitutionLogo && (
                <div
                  className={`flex items-center justify-center font-bold shadow-xs transition-all shrink-0 ${currentTemplate.theme.logoPosition === 'center' || !currentTemplate.theme.logoPosition ? 'mx-auto mb-2' : ''
                    }`}
                >
                  {currentTemplate.theme.logoUrl ? (
                    <img
                      src={currentTemplate.theme.logoUrl}
                      alt="School Logo"
                      className={`object-contain rounded-xl border p-1 bg-white/90 shadow-2xs ${currentTemplate.theme.logoSize === 'sm'
                          ? 'w-12 h-12'
                          : currentTemplate.theme.logoSize === 'lg'
                            ? 'w-20 h-20'
                            : currentTemplate.theme.logoSize === 'xl'
                              ? 'w-24 h-24'
                              : 'w-16 h-16'
                        }`}
                      style={{ borderColor: currentTemplate.theme.primaryColor + '40' }}
                    />
                  ) : (
                    <div
                      className={`rounded-2xl flex items-center justify-center font-bold transition-all ${currentTemplate.theme.logoSize === 'sm'
                          ? 'w-11 h-11'
                          : currentTemplate.theme.logoSize === 'lg'
                            ? 'w-18 h-18'
                            : currentTemplate.theme.logoSize === 'xl'
                              ? 'w-22 h-22'
                              : 'w-14 h-14'
                        }`}
                      style={{
                        backgroundColor: currentTemplate.theme.accentColor || '#EEF2FF',
                        border: `1.5px solid ${currentTemplate.theme.primaryColor}`,
                        color: currentTemplate.theme.primaryColor,
                      }}
                    >
                      <GraduationCap
                        className={
                          currentTemplate.theme.logoSize === 'sm'
                            ? 'w-6 h-6'
                            : currentTemplate.theme.logoSize === 'lg'
                              ? 'w-10 h-10'
                              : 'w-8 h-8'
                        }
                      />
                    </div>
                  )}
                </div>
              )}

              <div className="flex-1">
                <h1
                  className="text-xl sm:text-2xl font-black tracking-wide uppercase"
                  style={{ color: currentTemplate.theme.secondaryColor || '#0F172A' }}
                >
                  Beacon Academy International
                </h1>
                <p className="text-xs text-slate-600 font-medium">
                  Affiliated to CBSE & Cambridge Assessment International Education • School Code: 84920
                </p>
                <div
                  className="inline-block px-4 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider mt-2 transition-colors border"
                  style={{
                    backgroundColor: currentTemplate.theme.accentColor || '#EEF2FF',
                    color: currentTemplate.theme.primaryColor,
                    borderColor: currentTemplate.theme.primaryColor + '50',
                  }}
                >
                  Official Student Progress Report & Marksheet • Term 2 (2026-2027)
                </div>
              </div>
            </div>

            {/* 2. STUDENT INFORMATION GRID */}
            <div
              className="py-5 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs relative z-10"
              style={{ borderBottom: `1px solid ${currentTemplate.theme.primaryColor}30` }}
            >
              <div>
                <span className="text-slate-500 uppercase text-[10px] font-bold block">Student Name</span>
                <span className="font-bold text-slate-900 text-sm">Aria Montgomery</span>
              </div>
              <div>
                <span className="text-slate-500 uppercase text-[10px] font-bold block">Roll Number</span>
                <span className="font-bold text-slate-900 font-mono text-sm">10-A-01</span>
              </div>
              <div>
                <span className="text-slate-500 uppercase text-[10px] font-bold block">Admission No</span>
                <span className="font-bold text-slate-900 font-mono text-sm">BA-2022-849</span>
              </div>
              <div>
                <span className="text-slate-500 uppercase text-[10px] font-bold block">Class & Section</span>
                <span className="font-bold text-slate-900 text-sm">Grade 10 - Section A</span>
              </div>
            </div>

            {/* 3. DYNAMIC SUBJECT MARKS TABLE */}
            <div className="py-5 space-y-2 relative z-10">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span
                    className="w-2.5 h-4 rounded-xs"
                    style={{ backgroundColor: currentTemplate.theme.primaryColor }}
                  />
                  <h3
                    className="text-xs font-bold uppercase tracking-wider"
                    style={{ color: currentTemplate.theme.secondaryColor || '#0F172A' }}
                  >
                    I. Scholastic Academic Performance
                  </h3>
                </div>
                <span className="text-[10px] text-slate-500 font-mono">Grading Scale: 10-Point CGPA</span>
              </div>

              <table
                className="w-full text-xs text-left border-collapse overflow-hidden rounded-lg"
                style={{ border: `1.5px solid ${currentTemplate.theme.borderColor || currentTemplate.theme.primaryColor}` }}
              >
                <thead>
                  <tr
                    className="text-[10px] font-bold uppercase"
                    style={{
                      backgroundColor: currentTemplate.theme.tableHeaderBg || currentTemplate.theme.primaryColor,
                      color: currentTemplate.theme.tableHeaderTextColor || '#FFFFFF',
                    }}
                  >
                    <th className="p-2.5 border-r border-white/20">Subject Code & Name</th>
                    <th className="p-2.5 border-r border-white/20 text-center">Theory (80)</th>
                    <th className="p-2.5 border-r border-white/20 text-center">Practical (20)</th>
                    <th className="p-2.5 border-r border-white/20 text-center">Internal (20)</th>
                    <th className="p-2.5 border-r border-white/20 text-center">Total (100)</th>
                    <th className="p-2.5 text-center">Grade</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {DEMO_STUDENT_MARKS.map((m, idx) => (
                    <tr key={idx} className="hover:bg-slate-50/80 transition-colors">
                      <td className="p-2.5 border-r border-slate-200 font-medium text-slate-900">
                        <span
                          className="font-mono text-[10px] font-bold mr-1.5 px-1.5 py-0.5 rounded"
                          style={{
                            backgroundColor: currentTemplate.theme.accentColor || '#EEF2FF',
                            color: currentTemplate.theme.primaryColor,
                          }}
                        >
                          {m.code}
                        </span>
                        <span>{m.name}</span>
                      </td>
                      <td className="p-2.5 border-r border-slate-200 text-center font-mono">{m.theory}</td>
                      <td className="p-2.5 border-r border-slate-200 text-center font-mono">{m.practical}</td>
                      <td className="p-2.5 border-r border-slate-200 text-center font-mono">{m.internal}</td>
                      <td className="p-2.5 border-r border-slate-200 text-center font-mono font-bold text-slate-900">
                        {m.total}
                      </td>
                      <td
                        className="p-2.5 text-center font-bold"
                        style={{ color: currentTemplate.theme.primaryColor }}
                      >
                        {m.grade}
                      </td>
                    </tr>
                  ))}
                  {/* Total Aggregates Row */}
                  <tr
                    className="font-bold border-t-2"
                    style={{
                      backgroundColor: currentTemplate.theme.accentColor || '#EEF2FF',
                      borderColor: currentTemplate.theme.primaryColor,
                      color: currentTemplate.theme.secondaryColor || '#0F172A',
                    }}
                  >
                    <td className="p-2.5 border-r border-slate-300 uppercase">Grand Aggregate / Total</td>
                    <td className="p-2.5 border-r border-slate-300 text-center font-mono">366</td>
                    <td className="p-2.5 border-r border-slate-300 text-center font-mono">57</td>
                    <td className="p-2.5 border-r border-slate-300 text-center font-mono">96</td>
                    <td
                      className="p-2.5 border-r border-slate-300 text-center font-mono text-sm font-black"
                      style={{ color: currentTemplate.theme.primaryColor }}
                    >
                      465 / 500
                    </td>
                    <td className="p-2.5 text-center text-sm">
                      <span
                        className="px-2 py-0.5 rounded-full text-white font-black text-xs inline-block shadow-2xs"
                        style={{ backgroundColor: currentTemplate.theme.primaryColor }}
                      >
                        93.0% (A+)
                      </span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* 4. CO-SCHOLASTIC & ATTENDANCE SUMMARY */}
            <div
              className="py-4 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs relative z-10"
              style={{
                borderTop: `1px solid ${currentTemplate.theme.primaryColor}30`,
                borderBottom: `1px solid ${currentTemplate.theme.primaryColor}30`,
              }}
            >
              <div>
                <h4
                  className="text-[10px] font-bold uppercase tracking-wider mb-1.5"
                  style={{ color: currentTemplate.theme.secondaryColor || '#0F172A' }}
                >
                  II. Co-Curricular & Skills (3-Point Scale)
                </h4>
                <div className="space-y-1 text-slate-700">
                  <div className="flex justify-between p-1.5 rounded" style={{ backgroundColor: currentTemplate.theme.cardBg === '#FFFFFF' ? '#F8FAFC' : '#FFFFFF' }}>
                    <span>Work Discipline & Punctuality:</span>
                    <strong
                      className="font-mono text-xs px-2 py-0.5 rounded"
                      style={{
                        color: currentTemplate.theme.primaryColor,
                        backgroundColor: currentTemplate.theme.accentColor || '#EEF2FF',
                      }}
                    >
                      A (Outstanding)
                    </strong>
                  </div>
                  <div className="flex justify-between p-1.5 rounded" style={{ backgroundColor: currentTemplate.theme.cardBg === '#FFFFFF' ? '#F8FAFC' : '#FFFFFF' }}>
                    <span>Physical Health & Sports:</span>
                    <strong
                      className="font-mono text-xs px-2 py-0.5 rounded"
                      style={{
                        color: currentTemplate.theme.primaryColor,
                        backgroundColor: currentTemplate.theme.accentColor || '#EEF2FF',
                      }}
                    >
                      A (Outstanding)
                    </strong>
                  </div>
                  <div className="flex justify-between p-1.5 rounded" style={{ backgroundColor: currentTemplate.theme.cardBg === '#FFFFFF' ? '#F8FAFC' : '#FFFFFF' }}>
                    <span>Art, Innovation & STEM:</span>
                    <strong
                      className="font-mono text-xs px-2 py-0.5 rounded"
                      style={{
                        color: currentTemplate.theme.primaryColor,
                        backgroundColor: currentTemplate.theme.accentColor || '#EEF2FF',
                      }}
                    >
                      A+ (Exemplary)
                    </strong>
                  </div>
                </div>
              </div>

              <div>
                <h4
                  className="text-[10px] font-bold uppercase tracking-wider mb-1.5"
                  style={{ color: currentTemplate.theme.secondaryColor || '#0F172A' }}
                >
                  III. Attendance & Promotion Status
                </h4>
                <div className="space-y-1 text-slate-700">
                  <div className="flex justify-between p-1.5 rounded" style={{ backgroundColor: currentTemplate.theme.cardBg === '#FFFFFF' ? '#F8FAFC' : '#FFFFFF' }}>
                    <span>Days Attended / Working:</span>
                    <strong className="font-mono">108 / 110 Days (98.2%)</strong>
                  </div>
                  <div className="flex justify-between p-1.5 rounded" style={{ backgroundColor: currentTemplate.theme.cardBg === '#FFFFFF' ? '#F8FAFC' : '#FFFFFF' }}>
                    <span>Overall Rank in Section:</span>
                    <strong className="font-mono" style={{ color: currentTemplate.theme.primaryColor }}>
                      Rank 1 / 38
                    </strong>
                  </div>
                  <div
                    className="flex justify-between p-1.5 rounded font-bold border"
                    style={{
                      backgroundColor: currentTemplate.theme.accentColor || '#EEF2FF',
                      borderColor: currentTemplate.theme.primaryColor + '50',
                      color: currentTemplate.theme.secondaryColor || '#0F172A',
                    }}
                  >
                    <span>Result Promotion Status:</span>
                    <span style={{ color: currentTemplate.theme.primaryColor }}>Promoted with Honors</span>
                  </div>
                </div>
              </div>
            </div>

            {/* 5. TEACHER & PRINCIPAL REMARKS */}
            <div className="py-4 space-y-2 text-xs relative z-10">
              <div
                className="pl-3 py-0.5"
                style={{ borderLeft: `3px solid ${currentTemplate.theme.primaryColor}` }}
              >
                <span className="font-bold text-slate-800 uppercase text-[10px]">Subject Teacher Remarks:</span>
                <p className="text-slate-700 mt-0.5 italic">
                  &ldquo;Aria displays exceptional scientific maturity and analytical precision. Her project on Faraday induction was selected for state exhibition.&rdquo;
                </p>
              </div>
              <div
                className="pl-3 py-0.5"
                style={{ borderLeft: `3px solid ${currentTemplate.theme.secondaryColor || currentTemplate.theme.primaryColor}` }}
              >
                <span className="font-bold text-slate-800 uppercase text-[10px]">Principal Endorsement:</span>
                <p className="text-slate-700 mt-0.5 italic">
                  &ldquo;Promoted to Grade 11 with Academic Honors and STEM Distinction Award.&rdquo;
                </p>
              </div>
            </div>

            {/* 6. SIGNATURE BLOCK & OFFICIAL SEAL / QR VERIFICATION */}
            <div
              className="pt-8 flex items-center justify-between text-xs text-center relative z-10"
              style={{ borderTop: `2px solid ${currentTemplate.theme.borderColor || currentTemplate.theme.primaryColor}` }}
            >
              {/* Class Teacher Signature */}
              <div className="space-y-1 w-36">
                <div
                  className="h-12 flex items-end justify-center border-b pb-1"
                  style={{ borderColor: currentTemplate.theme.primaryColor + '50' }}
                >
                  {currentTemplate.theme.teacherSignatureUrl ? (
                    <img
                      src={currentTemplate.theme.teacherSignatureUrl}
                      alt="Teacher Signature"
                      className="h-10 max-w-[130px] object-contain drop-shadow-2xs"
                    />
                  ) : (
                    <span className="font-serif italic text-slate-600 text-sm">
                      {currentTemplate.theme.teacherSignatureName || 'Dr. M. Sterling'}
                    </span>
                  )}
                </div>
                <span className="text-[10px] text-slate-600 font-bold uppercase block">Class Teacher</span>
              </div>

              {/* Official Stamp / Seal & QR Verification */}
              <div className="space-y-1">
                {currentTemplate.theme.institutionSealUrl ? (
                  <div className="flex items-center gap-2">
                    <img
                      src={currentTemplate.theme.institutionSealUrl}
                      alt="Official Seal"
                      className="w-14 h-14 mx-auto object-contain rounded-full shadow-2xs"
                    />
                    <div
                      className="w-14 h-14 mx-auto rounded-lg flex items-center justify-center border shadow-2xs"
                      style={{
                        backgroundColor: currentTemplate.theme.accentColor || '#EEF2FF',
                        borderColor: currentTemplate.theme.primaryColor,
                        color: currentTemplate.theme.primaryColor,
                      }}
                    >
                      <QrCode className="w-9 h-9" />
                    </div>
                  </div>
                ) : (
                  <div
                    className="w-14 h-14 mx-auto rounded-lg flex items-center justify-center border shadow-2xs"
                    style={{
                      backgroundColor: currentTemplate.theme.accentColor || '#EEF2FF',
                      borderColor: currentTemplate.theme.primaryColor,
                      color: currentTemplate.theme.primaryColor,
                    }}
                  >
                    <QrCode className="w-10 h-10" />
                  </div>
                )}
                <span
                  className="text-[8px] font-mono font-bold block"
                  style={{ color: currentTemplate.theme.primaryColor }}
                >
                  BOS-VERIFY-8492
                </span>
              </div>

              {/* Principal Signature */}
              <div className="space-y-1 w-36">
                <div
                  className="h-12 flex items-end justify-center border-b pb-1"
                  style={{ borderColor: currentTemplate.theme.primaryColor + '50' }}
                >
                  {currentTemplate.theme.principalSignatureUrl ? (
                    <img
                      src={currentTemplate.theme.principalSignatureUrl}
                      alt="Principal Signature"
                      className="h-10 max-w-[130px] object-contain drop-shadow-2xs"
                    />
                  ) : (
                    <span className="font-serif italic text-slate-600 text-sm">
                      {currentTemplate.theme.principalSignatureName || 'Dr. Alistair Vance'}
                    </span>
                  )}
                </div>
                <span className="text-[10px] text-slate-600 font-bold uppercase block">Principal & Director</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

{/* =========================================================================
          TAB 2: TEMPLATE LIBRARY
         ========================================================================= */}
{
  activeTab === 'templates' && (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-ink-primary">Predefined & Custom Template Library</h2>
          <p className="text-xs text-ink-secondary mt-0.5">
            Clone, customize, or start from scratch across K-12, Higher Secondary, College & University
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {STARTER_TEMPLATES.map((tpl) => (
          <div key={tpl.id} className="p-6 rounded-3xl border border-line bg-surface-card shadow-card flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between">
                <span
                  className="text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase"
                  style={{
                    backgroundColor: tpl.theme.accentColor || '#EEF2FF',
                    color: tpl.theme.primaryColor,
                  }}
                >
                  {tpl.category}
                </span>
                <span className="text-[10px] font-mono text-ink-muted">v{tpl.version}</span>
              </div>
              <h3 className="font-bold text-ink-primary text-base mt-2.5">{tpl.name}</h3>
              <p className="text-xs text-ink-secondary mt-1 leading-relaxed">{tpl.description}</p>

              {/* 5-Color Theme Palette Preview Swatch */}
              <div className="mt-3.5 p-2 rounded-xl bg-surface-subtle border border-line flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <span
                    className="w-4 h-4 rounded-full border border-black/10 shadow-2xs"
                    style={{ backgroundColor: tpl.theme.primaryColor }}
                    title="Primary Color"
                  />
                  <span
                    className="w-4 h-4 rounded-full border border-black/10 shadow-2xs"
                    style={{ backgroundColor: tpl.theme.secondaryColor }}
                    title="Secondary Color"
                  />
                  <span
                    className="w-4 h-4 rounded-full border border-black/10 shadow-2xs"
                    style={{ backgroundColor: tpl.theme.tableHeaderBg || tpl.theme.primaryColor }}
                    title="Table Header"
                  />
                  <span
                    className="w-4 h-4 rounded-full border border-black/10 shadow-2xs"
                    style={{ backgroundColor: tpl.theme.borderColor || tpl.theme.primaryColor }}
                    title="Border Frame"
                  />
                  <span
                    className="w-4 h-4 rounded-full border border-black/10 shadow-2xs"
                    style={{ backgroundColor: tpl.theme.cardBg || '#FFFFFF' }}
                    title="Paper Tint"
                  />
                </div>
                <span className="text-[10px] font-mono font-bold text-ink-secondary">
                  {tpl.theme.fontFamily} • {tpl.theme.borderStyle}
                </span>
              </div>

              <div className="mt-4 pt-3 border-t border-line text-xs text-ink-muted space-y-1 font-mono">
                <div>Orientation: <strong>{tpl.orientation} ({tpl.pageSize})</strong></div>
                <div>Sections: <strong>{tpl.sections.length} Configured</strong></div>
              </div>
            </div>

            <div className="mt-6 pt-3 border-t border-line flex items-center justify-between">
              <button
                onClick={() => {
                  setCurrentTemplate(tpl);
                  setActiveTab('builder');
                }}
                className="px-4 py-2 rounded-xl bg-primary text-white text-xs font-bold shadow-xs hover:bg-primary-hover transition"
              >
                Open in Visual Canvas
              </button>
              <button
                onClick={() => {
                  setCurrentTemplate({
                    ...tpl,
                    id: `tpl-clone-${Date.now()}`,
                    name: `${tpl.name} (Cloned Custom)`,
                  });
                  setActiveTab('builder');
                }}
                className="p-2 text-ink-secondary hover:text-primary"
                title="Clone Template"
              >
                <Copy className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

{/* =========================================================================
          TAB 3: CLASS-WISE TEMPLATE ASSIGNMENT MATRIX
         ========================================================================= */}
{
  activeTab === 'assignments' && (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-ink-primary">Class-Wise Template Assignment Matrix</h2>
          <p className="text-xs text-ink-secondary mt-0.5">
            Assign different templates to different classes or sections (e.g. Primary vs Secondary vs College)
          </p>
        </div>
        <span className="text-xs font-bold text-primary bg-primary-soft px-3 py-1.5 rounded-xl">
          Academic Session 2026-2027
        </span>
      </div>

      <div className="bg-surface-card border border-line rounded-2xl shadow-card overflow-hidden">
        <table className="w-full text-xs text-left">
          <thead className="bg-surface-subtle border-b border-line text-[10px] font-bold text-ink-muted uppercase">
            <tr>
              <th className="p-3.5">Cohort / Class</th>
              <th className="p-3.5">Examination Term</th>
              <th className="p-3.5">Assigned Report Card Template</th>
              <th className="p-3.5 text-right">Assignment Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {classAssignments.map((row, idx) => (
              <tr key={idx} className="hover:bg-surface-subtle/50 transition">
                <td className="p-3.5 font-bold text-ink-primary text-sm">{row.className}</td>
                <td className="p-3.5 font-mono text-ink-secondary">{row.exam}</td>
                <td className="p-3.5">
                  <select
                    value={row.templateId}
                    onChange={(e) => {
                      const val = e.target.value;
                      const found = STARTER_TEMPLATES.find((t) => t.id === val);
                      setClassAssignments((prev) =>
                        prev.map((r, i) => (i === idx ? { ...r, templateId: val, templateName: found?.name || val } : r))
                      );
                    }}
                    className="px-3 py-1.5 rounded-xl border border-line bg-white font-bold text-xs text-ink-primary w-full max-w-sm"
                  >
                    {STARTER_TEMPLATES.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="p-3.5 text-right">
                  <button
                    onClick={() => {
                      const found = STARTER_TEMPLATES.find((t) => t.id === row.templateId) || STARTER_TEMPLATES[0];
                      setCurrentTemplate(found);
                      setActiveTab('builder');
                    }}
                    className="px-3 py-1.5 rounded-xl bg-surface-subtle hover:bg-primary-soft text-primary font-bold transition text-xs"
                  >
                    Customize Layout
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

{/* =========================================================================
          TAB 4: SPREADSHEET MARKS ENTRY
         ========================================================================= */}
{
  activeTab === 'marks' && (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-ink-primary">Spreadsheet-Style Marks Entry Workspace</h2>
          <p className="text-xs text-ink-secondary mt-0.5">
            Bulk spreadsheet grid: enter theory, practical & internal marks with real-time percentage & grade calculations
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button className="px-3.5 py-1.5 rounded-xl border border-line bg-white hover:bg-surface-subtle text-xs font-bold text-ink-secondary flex items-center gap-1">
            <Download className="w-3.5 h-3.5" />
            <span>Import CSV</span>
          </button>
          <button
            onClick={handleSaveTemplate}
            className="px-4 py-1.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold shadow-xs transition"
          >
            Save All Marks
          </button>
        </div>
      </div>

      <div className="bg-surface-card border border-line rounded-2xl shadow-card overflow-x-auto">
        <table className="w-full text-xs text-left">
          <thead className="bg-surface-subtle border-b border-line text-[10px] font-bold text-ink-muted uppercase">
            <tr>
              <th className="p-3.5">Roll No</th>
              <th className="p-3.5">Student Name</th>
              <th className="p-3.5 text-center">Theory (80)</th>
              <th className="p-3.5 text-center">Practical (20)</th>
              <th className="p-3.5 text-center">Internal (20)</th>
              <th className="p-3.5 text-center">Calculated Total</th>
              <th className="p-3.5 text-center">Grade</th>
              <th className="p-3.5">Teacher Remark</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {[
              { roll: '10-A-01', name: 'Aria Montgomery', th: 74, pr: 19, in: 19, tot: 93, gr: 'A+' },
              { roll: '10-A-02', name: 'Benjamin Hayes', th: 68, pr: 18, in: 18, tot: 86, gr: 'A' },
              { roll: '10-A-03', name: 'Chloe Vance', th: 70, pr: 19, in: 18, tot: 89, gr: 'A' },
              { roll: '10-A-04', name: 'David Kim', th: 55, pr: 16, in: 15, tot: 71, gr: 'B' },
              { roll: '10-A-05', name: 'Elena Rostova', th: 62, pr: 17, in: 16, tot: 79, gr: 'B+' },
              { roll: '10-A-06', name: 'Farhan Zaidi', th: 72, pr: 20, in: 19, tot: 92, gr: 'A+' },
              { roll: '10-A-07', name: 'Grace Hopper', th: 79, pr: 20, in: 20, tot: 99, gr: 'A+' },
              { roll: '10-A-08', name: 'Harry Patel', th: 58, pr: 16, in: 16, tot: 74, gr: 'B' },
            ].map((s, idx) => (
              <tr key={idx} className="hover:bg-surface-subtle/50 transition">
                <td className="p-3.5 font-mono font-bold text-ink-primary">{s.roll}</td>
                <td className="p-3.5 font-bold text-ink-primary">{s.name}</td>
                <td className="p-3.5 text-center">
                  <input
                    type="number"
                    defaultValue={s.th}
                    className="w-16 px-2 py-1 text-center font-mono font-bold border border-line rounded bg-white"
                  />
                </td>
                <td className="p-3.5 text-center">
                  <input
                    type="number"
                    defaultValue={s.pr}
                    className="w-16 px-2 py-1 text-center font-mono font-bold border border-line rounded bg-white"
                  />
                </td>
                <td className="p-3.5 text-center">
                  <input
                    type="number"
                    defaultValue={s.in}
                    className="w-16 px-2 py-1 text-center font-mono font-bold border border-line rounded bg-white"
                  />
                </td>
                <td className="p-3.5 text-center font-mono font-bold text-primary">{s.tot} / 100</td>
                <td className="p-3.5 text-center font-bold text-emerald-600">{s.gr}</td>
                <td className="p-3.5">
                  <input
                    type="text"
                    defaultValue="Consistently diligent problem solving."
                    className="w-full px-2 py-1 text-xs border border-line rounded bg-white"
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

{/* =========================================================================
          TAB 5: REPORT CARD GENERATION WIZARD
         ========================================================================= */}
{
  activeTab === 'wizard' && (
    <div className="space-y-6">
      <div className="bg-surface-card border border-line rounded-3xl p-6 shadow-card space-y-6">
        <div>
          <h2 className="text-lg font-bold text-ink-primary">Report Card PDF Generation Wizard</h2>
          <p className="text-xs text-ink-secondary mt-0.5">
            Multi-step generation: validate marks completeness, verify grading, and generate single or bulk cards
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="p-4 rounded-2xl border border-line bg-surface-subtle">
            <span className="text-ink-muted uppercase font-bold text-[10px] block">Step 1: Target Class</span>
            <span className="font-bold text-ink-primary text-sm mt-1 block">Grade 10 - Section A</span>
            <span className="text-emerald-700 font-semibold text-[11px] mt-0.5 block">✓ 38 / 38 Marks Complete</span>
          </div>

          <div className="p-4 rounded-2xl border border-line bg-surface-subtle">
            <span className="text-ink-muted uppercase font-bold text-[10px] block">Step 2: Template & Theme</span>
            <div className="flex items-center gap-2 mt-1">
              <span
                className="w-3.5 h-3.5 rounded-full border border-black/10 shrink-0"
                style={{ backgroundColor: currentTemplate.theme.primaryColor }}
              />
              <span className="font-bold text-sm truncate" style={{ color: currentTemplate.theme.primaryColor }}>
                {currentTemplate.name}
              </span>
            </div>
            <span className="text-ink-secondary text-[11px] mt-0.5 block">
              {currentTemplate.pageSize} {currentTemplate.orientation} • {currentTemplate.theme.borderStyle} Frame • {currentTemplate.theme.fontFamily}
            </span>
          </div>

          <div className="p-4 rounded-2xl border border-line bg-surface-subtle">
            <span className="text-ink-muted uppercase font-bold text-[10px] block">Step 3: Verification</span>
            <span className="font-bold text-slate-800 text-sm mt-1 block">QR Hash Generated</span>
            <span className="text-emerald-700 font-semibold text-[11px] mt-0.5 block">✓ Cryptographic Seal Ready</span>
          </div>
        </div>

        <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs">
            <span className="font-bold text-ink-primary">Generate For:</span>
            <select
              value={wizardStudent}
              onChange={(e) => setWizardStudent(e.target.value)}
              className="px-3 py-1.5 rounded-xl border border-line bg-white font-bold"
            >
              <option value="Aria Montgomery (10-A-01)">Aria Montgomery (10-A-01)</option>
              <option value="Benjamin Hayes (10-A-02)">Benjamin Hayes (10-A-02)</option>
              <option value="ALL">Entire Class Batch (38 Students)</option>
            </select>
          </div>

          <button
            onClick={() => setWizardGenerated(true)}
            className="px-6 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold shadow-xs transition flex items-center justify-center gap-2"
          >
            <Sparkles className="w-4 h-4" />
            <span>Generate Official Report Card PDF</span>
          </button>
        </div>

        {wizardGenerated && (
          <div className="p-5 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs space-y-3 animate-in fade-in">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-emerald-900 font-bold text-sm">
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                <span>Report Card Snapshot Generated & Published Successfully!</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => window.print()}
                  className="px-3 py-1.5 rounded-xl bg-white border border-emerald-300 font-bold text-emerald-800 flex items-center gap-1"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print Card</span>
                </button>
                <button
                  onClick={() => window.print()}
                  className="px-3 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold flex items-center gap-1"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download PDF</span>
                </button>
              </div>
            </div>
            <div className="text-emerald-800 text-[11px] font-mono">
              Snapshot Hash: BOS-SEC-84920-ARIA-202611 • Stored immutably. Future edits to templates will NOT alter this published record.
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

{/* =========================================================================
          TAB 6: GENERATED ARCHIVE & IMMUTABLE SNAPSHOTS
         ========================================================================= */}
{
  activeTab === 'generated' && (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-ink-primary">Generated Report Cards Archive</h2>
          <p className="text-xs text-ink-secondary mt-0.5">
            Immutable snapshots of published report cards with verification QR codes and download links
          </p>
        </div>
      </div>

      <div className="bg-surface-card border border-line rounded-2xl shadow-card overflow-hidden">
        <table className="w-full text-xs text-left">
          <thead className="bg-surface-subtle border-b border-line text-[10px] font-bold text-ink-muted uppercase">
            <tr>
              <th className="p-3.5">Roll No</th>
              <th className="p-3.5">Student Name</th>
              <th className="p-3.5">Class</th>
              <th className="p-3.5">Term</th>
              <th className="p-3.5">Overall Grade</th>
              <th className="p-3.5">Verification Seal</th>
              <th className="p-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {[
              { roll: '10-A-01', name: 'Aria Montgomery', class: 'Grade 10-A', term: 'Term 2', grade: '93.0% (A+)', hash: 'BOS-CERT-9A1F' },
              { roll: '10-A-02', name: 'Benjamin Hayes', class: 'Grade 10-A', term: 'Term 2', grade: '86.4% (A)', hash: 'BOS-CERT-8B2E' },
              { roll: '10-A-03', name: 'Chloe Vance', class: 'Grade 10-A', term: 'Term 2', grade: '89.2% (A)', hash: 'BOS-CERT-7C3D' },
            ].map((row, idx) => (
              <tr key={idx} className="hover:bg-surface-subtle/50 transition">
                <td className="p-3.5 font-mono font-bold text-ink-primary">{row.roll}</td>
                <td className="p-3.5 font-bold text-ink-primary">{row.name}</td>
                <td className="p-3.5 text-ink-secondary">{row.class}</td>
                <td className="p-3.5 text-ink-secondary">{row.term}</td>
                <td className="p-3.5 font-bold text-emerald-600">{row.grade}</td>
                <td className="p-3.5 font-mono text-primary font-bold">{row.hash}</td>
                <td className="p-3.5 text-right space-x-2">
                  <button
                    onClick={() => window.print()}
                    className="px-3 py-1 rounded-lg bg-surface-subtle hover:bg-primary text-primary hover:text-white font-bold transition text-xs"
                  >
                    Download PDF
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
    </div >
  );
}
