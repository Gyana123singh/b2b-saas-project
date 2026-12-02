'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  BookOpen,
  Search,
  Plus,
  CheckCircle2,
  AlertCircle,
  Barcode,
  RotateCcw,
  Clock,
  User,
  Filter,
} from 'lucide-react';

interface BookRecord {
  id: string;
  isbn: string;
  title: string;
  author: string;
  category: string;
  copiesTotal: number;
  copiesAvailable: number;
  shelfLocation: string;
}

const INITIAL_BOOKS: BookRecord[] = [
  { id: 'b1', isbn: '978-0131103627', title: 'The C Programming Language (2nd Ed)', author: 'Brian Kernighan & Dennis Ritchie', category: 'Computer Science', copiesTotal: 8, copiesAvailable: 3, shelfLocation: 'CS-Shelf-04' },
  { id: 'b2', isbn: '978-0471198253', title: 'Principles of Physics (Halliday & Resnick)', author: 'David Halliday', category: 'Physics & STEM', copiesTotal: 12, copiesAvailable: 2, shelfLocation: 'PHY-Shelf-02' },
  { id: 'b3', isbn: '978-0321751041', title: 'Calculus: Early Transcendentals', author: 'James Stewart', category: 'Mathematics', copiesTotal: 10, copiesAvailable: 5, shelfLocation: 'MATH-Shelf-01' },
  { id: 'b4', isbn: '978-0061120084', title: 'To Kill a Mockingbird', author: 'Harper Lee', category: 'Literature', copiesTotal: 15, copiesAvailable: 7, shelfLocation: 'LIT-Shelf-08' },
];

interface IssuedBook {
  id: string;
  studentName: string;
  rollNo: string;
  bookTitle: string;
  issuedAt: string;
  dueDate: string;
  fineAmount: number;
  status: 'ACTIVE' | 'OVERDUE';
}

const INITIAL_ISSUED: IssuedBook[] = [
  { id: 'ib-1', studentName: 'Aria Montgomery', rollNo: '10-A-01', bookTitle: 'Principles of Physics', issuedAt: '2026-11-10', dueDate: '2026-11-24', fineAmount: 0, status: 'ACTIVE' },
  { id: 'ib-2', studentName: 'Benjamin Hayes', rollNo: '10-A-02', bookTitle: 'Calculus: Early Transcendentals', issuedAt: '2026-11-04', dueDate: '2026-11-18', fineAmount: 6, status: 'OVERDUE' },
];

export default function LibraryPage() {
  const [books, setBooks] = useState<BookRecord[]>(INITIAL_BOOKS);
  const [issuedList, setIssuedList] = useState<IssuedBook[]>(INITIAL_ISSUED);
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState<'catalog' | 'issued'>('catalog');
  const [actionSuccess, setActionSuccess] = useState(false);

  const handleReturnBook = (issuedId: string) => {
    setIssuedList((prev) => prev.filter((i) => i.id !== issuedId));
    setActionSuccess(true);
    setTimeout(() => setActionSuccess(false), 2500);
  };

  const filteredBooks = books.filter(
    (b) =>
      b.title.toLowerCase().includes(search.toLowerCase()) ||
      b.author.toLowerCase().includes(search.toLowerCase()) ||
      b.isbn.includes(search)
  );

  return (
    <div className="space-y-6">
      {/* HEADER */}
      <div className="bg-surface-card border border-line rounded-2xl p-6 shadow-card flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center space-x-3.5">
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-primary font-bold">
            <BookOpen className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h1 className="text-xl font-bold text-ink-primary">Library Management & Digital Repository</h1>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-50 text-primary border border-indigo-100">
                Beacon Library
              </span>
            </div>
            <p className="text-xs text-ink-secondary mt-0.5">
              ISBN catalogue, barcode scanner lending, book reservations, overdue fines & digital eBooks.
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          {actionSuccess && (
            <span className="text-xs text-emerald-600 font-semibold bg-emerald-50 px-3 py-1.5 rounded-xl">
              Book Return Processed!
            </span>
          )}
        </div>
      </div>

      {/* METRICS */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-surface-card border border-line p-4 rounded-2xl shadow-card">
          <span className="text-xs font-semibold text-ink-secondary uppercase">Total Titles</span>
          <div className="text-2xl font-bold text-ink-primary mt-1">4,280 Books</div>
          <span className="text-[11px] text-emerald-600 font-medium">92% In Circulation</span>
        </div>

        <div className="bg-surface-card border border-line p-4 rounded-2xl shadow-card">
          <span className="text-xs font-semibold text-ink-secondary uppercase">Active Borrowers</span>
          <div className="text-2xl font-bold text-primary mt-1">348 Students</div>
          <span className="text-[11px] text-ink-muted">Faculty & Students</span>
        </div>

        <div className="bg-surface-card border border-line p-4 rounded-2xl shadow-card">
          <span className="text-xs font-semibold text-ink-secondary uppercase">Overdue Books</span>
          <div className="text-2xl font-bold text-rose-600 mt-1">{issuedList.filter(i => i.status === 'OVERDUE').length} Books</div>
          <span className="text-[11px] text-rose-600 font-medium">Automated fine calculated</span>
        </div>

        <div className="bg-surface-card border border-line p-4 rounded-2xl shadow-card">
          <span className="text-xs font-semibold text-ink-secondary uppercase">Digital eBooks</span>
          <div className="text-2xl font-bold text-ink-primary mt-1">1,120 Titles</div>
          <span className="text-[11px] text-emerald-600 font-medium">Instant PDF Download</span>
        </div>
      </div>

      {/* TABS */}
      <div className="flex items-center space-x-2 border-b border-line pb-2">
        <button
          onClick={() => setActiveTab('catalog')}
          className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition ${
            activeTab === 'catalog' ? 'bg-primary text-white' : 'text-ink-secondary hover:text-ink-primary'
          }`}
        >
          Book Catalogue ({books.length})
        </button>
        <button
          onClick={() => setActiveTab('issued')}
          className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition ${
            activeTab === 'issued' ? 'bg-primary text-white' : 'text-ink-secondary hover:text-ink-primary'
          }`}
        >
          Issued Books & Overdues ({issuedList.length})
        </button>
      </div>

      {activeTab === 'catalog' && (
        <div className="bg-surface-card border border-line rounded-3xl overflow-hidden shadow-card">
          <div className="p-4 border-b border-line bg-surface-subtle flex items-center justify-between">
            <div className="relative flex-1 max-w-sm">
              <Search className="w-4 h-4 text-ink-muted absolute left-3 top-2.5" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search title, author, ISBN..."
                className="w-full pl-9 pr-4 py-2 bg-surface-card border border-line rounded-xl text-xs text-ink-primary focus:outline-none focus:border-primary"
              />
            </div>
          </div>

          <table className="w-full text-left border-collapse text-xs text-ink-secondary">
            <thead>
              <tr className="bg-surface-card border-b border-line uppercase font-mono text-ink-muted text-[11px]">
                <th className="py-3 px-6">Book Title & Author</th>
                <th className="py-3 px-4">ISBN</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4 font-mono">Availability</th>
                <th className="py-3 px-4">Shelf Location</th>
                <th className="py-3 px-6 text-right">Lending</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line font-sans">
              {filteredBooks.map((b) => (
                <tr key={b.id} className="hover:bg-surface-subtle transition">
                  <td className="py-4 px-6">
                    <div className="font-bold text-ink-primary">{b.title}</div>
                    <div className="text-[11px] text-ink-muted">{b.author}</div>
                  </td>
                  <td className="py-4 px-4 font-mono text-ink-primary">{b.isbn}</td>
                  <td className="py-4 px-4">{b.category}</td>
                  <td className="py-4 px-4 font-mono">
                    <span className="font-bold text-emerald-600">{b.copiesAvailable}</span> / {b.copiesTotal} Available
                  </td>
                  <td className="py-4 px-4 font-mono text-xs">{b.shelfLocation}</td>
                  <td className="py-4 px-6 text-right">
                    <button
                      onClick={() => alert(`Issuing book "${b.title}" to student...`)}
                      className="px-3 py-1.5 bg-primary hover:bg-primary-hover text-white text-xs font-semibold rounded-xl transition"
                    >
                      Issue Book
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === 'issued' && (
        <div className="bg-surface-card border border-line rounded-3xl overflow-hidden shadow-card">
          <table className="w-full text-left border-collapse text-xs text-ink-secondary">
            <thead>
              <tr className="bg-surface-card border-b border-line uppercase font-mono text-ink-muted text-[11px]">
                <th className="py-3 px-6">Student & Roll No</th>
                <th className="py-3 px-4">Book Title</th>
                <th className="py-3 px-4">Issued Date</th>
                <th className="py-3 px-4">Due Date</th>
                <th className="py-3 px-4">Fine Dues</th>
                <th className="py-3 px-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line font-sans">
              {issuedList.map((item) => (
                <tr key={item.id} className="hover:bg-surface-subtle transition">
                  <td className="py-4 px-6">
                    <div className="font-bold text-ink-primary">{item.studentName}</div>
                    <div className="text-[11px] font-mono text-ink-muted">{item.rollNo}</div>
                  </td>
                  <td className="py-4 px-4 font-semibold text-ink-primary">{item.bookTitle}</td>
                  <td className="py-4 px-4 font-mono">{item.issuedAt}</td>
                  <td className="py-4 px-4 font-mono">{item.dueDate}</td>
                  <td className="py-4 px-4 font-mono">
                    {item.fineAmount > 0 ? (
                      <span className="text-rose-600 font-bold">${item.fineAmount}.00 (Late)</span>
                    ) : (
                      <span className="text-emerald-600 font-bold">$0.00</span>
                    )}
                  </td>
                  <td className="py-4 px-6 text-right">
                    <button
                      onClick={() => handleReturnBook(item.id)}
                      className="px-3 py-1.5 bg-surface-subtle hover:bg-line border border-line rounded-xl font-semibold text-ink-primary text-xs transition"
                    >
                      Accept Return
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
