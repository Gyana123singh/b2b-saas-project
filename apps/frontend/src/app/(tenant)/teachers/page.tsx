'use client';

import React from 'react';
import StaffFacultyCommandCenter from '@/components/staff/StaffFacultyCommandCenter';

export default function TeachersPage() {
  return (
    <StaffFacultyCommandCenter
      defaultCategory="TEACHING_FACULTY"
      pageTitle="Faculty & Teaching Staff Provisioning"
      pageSubtitle="Onboard professors, lecturers & mentors with full academic subjects, timetable limits, INR payroll & login credentials"
    />
  );
}
