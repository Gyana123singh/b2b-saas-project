import { TeacherAssignmentModel } from '../../database/models/teacher-assignment.model';
import { AttendanceRecordModel } from '../../database/models/attendance-record.model';
import { AssignmentModel } from '../../database/models/assignment.model';
import { LessonPlanModel } from '../../database/models/lesson-plan.model';
import { ValidationError, ForbiddenError, NotFoundError } from '../../common/errors/app-error';

export interface ITeacherContext {
  tenantId: string;
  userId: string;
  role: string;
}

export class TeacherService {
  /**
   * Get teacher's daily schedule & aggregated KPIs
   */
  static async getDashboard(ctx: ITeacherContext) {
    const today = new Date().toISOString().split('T')[0];

    // Query teacher's assigned classes
    const assignments = await TeacherAssignmentModel.find({
      tenantId: ctx.tenantId,
      teacherId: ctx.userId,
    });

    // If fresh demo tenant with no database records yet, return realistic seeded assignments
    const activeAssignments = assignments.length > 0 ? assignments : [
      {
        classId: 'cls-10-a',
        className: 'Grade 10',
        section: 'Section A',
        subjectId: 'sub-phy-10',
        subjectName: 'Advanced Physics & Mechanics',
        roomNumber: 'Room 302',
        isClassTeacher: true,
        totalStudents: 38,
        schedule: [
          { dayOfWeek: 'Monday', period: 'Period 1', startTime: '08:30', endTime: '09:15', room: 'Room 302' },
          { dayOfWeek: 'Monday', period: 'Period 4', startTime: '11:00', endTime: '11:45', room: 'Physics Lab 1' },
        ],
      },
      {
        classId: 'cls-8-b',
        className: 'Grade 8',
        section: 'Section B',
        subjectId: 'sub-sci-08',
        subjectName: 'General Science & Energy',
        roomNumber: 'Room 105',
        isClassTeacher: false,
        totalStudents: 34,
        schedule: [
          { dayOfWeek: 'Monday', period: 'Period 3', startTime: '10:00', endTime: '10:45', room: 'Room 105' },
        ],
      },
      {
        classId: 'cls-9-a',
        className: 'Grade 9',
        section: 'Section A',
        subjectId: 'sub-stem-09',
        subjectName: 'Robotics & STEM Mechanics',
        roomNumber: 'Maker Lab',
        isClassTeacher: false,
        totalStudents: 32,
        schedule: [
          { dayOfWeek: 'Monday', period: 'Period 6', startTime: '01:30', endTime: '02:15', room: 'Maker Lab' },
        ],
      },
    ];

    const totalAssignedClasses = activeAssignments.length;
    const totalAssignedStudents = activeAssignments.reduce((acc, a) => acc + (a.totalStudents || 35), 0);

    return {
      teacher: {
        id: ctx.userId,
        name: 'Dr. Marcus Sterling',
        department: 'Physics & Applied Sciences',
        designation: 'Senior Faculty & STEM Lead',
        academicSession: '2026-2027',
      },
      kpis: {
        todayClassesCount: 3,
        totalAssignedClasses,
        totalAssignedStudents,
        attendancePending: 2,
        attendanceCompleted: 1,
        assignmentsPendingReview: 14,
        upcomingExaminations: 2,
        syllabusCompletionPct: 68.4,
        studentAbsenceAlerts: 3,
      },
      todaySchedule: [
        {
          id: 'sched-1',
          period: 'Period 1',
          time: '08:30 - 09:15 AM',
          className: 'Grade 10 - Section A',
          subject: 'Advanced Physics & Mechanics',
          room: 'Room 302',
          topic: 'Newtonian Laws of Motion & Friction',
          attendanceMarked: true,
          status: 'COMPLETED',
        },
        {
          id: 'sched-2',
          period: 'Period 3',
          time: '10:00 - 10:45 AM',
          className: 'Grade 8 - Section B',
          subject: 'General Science & Energy',
          room: 'Room 105',
          topic: 'Thermal Convection & Heat Transfer',
          attendanceMarked: false,
          status: 'UPCOMING',
        },
        {
          id: 'sched-3',
          period: 'Period 6',
          time: '01:30 - 02:15 PM',
          className: 'Grade 9 - Section A',
          subject: 'Robotics & STEM Mechanics',
          room: 'Maker Lab',
          topic: 'Gear Ratios & Torque Calculation',
          attendanceMarked: false,
          status: 'UPCOMING',
        },
      ],
      studentAlerts: [
        { studentName: 'David Kim', class: 'Grade 10-A', type: 'ATTENDANCE', note: '3 consecutive unexplained absences' },
        { studentName: 'Elena Rostova', class: 'Grade 8-B', type: 'PERFORMANCE', note: 'Declined 15% in mid-term quiz' },
        { studentName: 'Harry Patel', class: 'Grade 10-A', type: 'MEDICAL', note: 'Asthma alert / authorized nurse inhaler' },
      ],
      academicCalendarEvents: [
        { date: `${today}`, title: 'STEM Department Review', type: 'MEETING' },
        { date: '2026-11-28', title: 'Grade 10 Physics Mid-Term Exam', type: 'EXAM' },
        { date: '2026-12-02', title: 'Parent-Teacher Conference (PTM)', type: 'PTM' },
      ],
    };
  }

  /**
   * Get teacher's assigned classes with roster & seating chart layout
   */
  static async getClasses(ctx: ITeacherContext) {
    return [
      {
        id: 'cls-10-a',
        name: 'Grade 10',
        section: 'Section A',
        subject: 'Advanced Physics',
        isClassTeacher: true,
        studentCount: 38,
        attendanceRate: 94.2,
        avgGrade: 'A- (86.4%)',
        room: 'Room 302',
        classTeacherName: 'Dr. Marcus Sterling (You)',
        syllabusProgress: 72,
        nextPeriod: 'Tomorrow, Period 1',
      },
      {
        id: 'cls-8-b',
        name: 'Grade 8',
        section: 'Section B',
        subject: 'General Science',
        isClassTeacher: false,
        studentCount: 34,
        attendanceRate: 91.8,
        avgGrade: 'B+ (81.2%)',
        room: 'Room 105',
        classTeacherName: 'Ms. Clara Oswald',
        syllabusProgress: 65,
        nextPeriod: 'Today, Period 3',
      },
      {
        id: 'cls-9-a',
        name: 'Grade 9',
        section: 'Section A',
        subject: 'Robotics & STEM Mechanics',
        isClassTeacher: false,
        studentCount: 32,
        attendanceRate: 96.5,
        avgGrade: 'A (92.0%)',
        room: 'Maker Lab',
        classTeacherName: 'Mr. Arthur Davies',
        syllabusProgress: 68,
        nextPeriod: 'Today, Period 6',
      },
    ];
  }

  /**
   * Submit and validate period attendance
   */
  static async submitAttendance(ctx: ITeacherContext, data: any) {
    const { classId, className, section, subjectId, date, period, students } = data;

    if (!classId || !date || !period || !Array.isArray(students)) {
      throw new ValidationError('Incomplete attendance payload: classId, date, period and students are required');
    }

    // Check if record already exists and is locked
    const existing = await AttendanceRecordModel.findOne({
      tenantId: ctx.tenantId,
      classId,
      date,
      period,
    });

    if (existing && existing.isLocked) {
      throw new ForbiddenError('Attendance record for this period is locked by administrative policy');
    }

    const presentCount = students.filter((s: any) => s.status === 'P').length;
    const absentCount = students.filter((s: any) => s.status === 'A').length;
    const lateCount = students.filter((s: any) => s.status === 'L').length;
    const excusedCount = students.filter((s: any) => s.status === 'E').length;

    const saved = await AttendanceRecordModel.findOneAndUpdate(
      { tenantId: ctx.tenantId, classId, date, period },
      {
        className: className || 'Grade 10',
        section: section || 'A',
        subjectId: subjectId || 'sub-phy',
        teacherId: ctx.userId,
        teacherName: 'Dr. Marcus Sterling',
        isLocked: false,
        totalPresent: presentCount,
        totalAbsent: absentCount,
        totalLate: lateCount,
        totalExcused: excusedCount,
        students,
        submittedAt: new Date(),
      },
      { upsert: true, new: true }
    );

    return {
      success: true,
      message: `Attendance marked successfully for ${classId} (${period})`,
      recordId: saved._id,
      summary: { presentCount, absentCount, lateCount, excusedCount },
    };
  }

  /**
   * Create or update Assignment
   */
  static async createAssignment(ctx: ITeacherContext, data: any) {
    const { title, description, classId, className, section, subjectId, subjectName, dueDate, maxMarks, rubric } = data;

    if (!title || !classId || !dueDate) {
      throw new ValidationError('Title, classId, and dueDate are mandatory for assignments');
    }

    const assignment = await AssignmentModel.create({
      tenantId: ctx.tenantId,
      teacherId: ctx.userId,
      teacherName: 'Dr. Marcus Sterling',
      classId,
      className: className || 'Grade 10',
      section: section || 'Section A',
      subjectId: subjectId || 'sub-phy-10',
      subjectName: subjectName || 'Advanced Physics',
      title,
      description,
      dueDate: new Date(dueDate),
      maxMarks: Number(maxMarks) || 20,
      rubric: rubric || [{ criterion: 'Conceptual Understanding', maxPoints: 10 }, { criterion: 'Mathematical Proof', maxPoints: 10 }],
      status: 'Published',
      submissionsCount: 0,
      gradedCount: 0,
      submissions: [],
    });

    return assignment;
  }

  /**
   * AI Teaching Assistant logic for automated drafts
   */
  static async generateWithAI(promptType: 'lesson_plan' | 'quiz' | 'feedback' | 'rubric', topic: string, grade: string) {
    if (promptType === 'lesson_plan') {
      return {
        topic: topic || 'Electromagnetic Induction & Faraday’s Law',
        grade: grade || 'Grade 10',
        duration: '45 Minutes',
        objectives: [
          'State Faraday’s law of induction and Lenz’s law',
          'Demonstrate magnetic flux change using a bar magnet and galvanometer coil',
          'Calculate induced electromotive force (EMF)',
        ],
        teachingPhases: [
          { phase: 'Hook / Warm-up (7 mins)', activity: 'Interactive demo: dropping a neodymium magnet through a copper tube' },
          { phase: 'Direct Instruction (18 mins)', activity: 'Derivation of ε = -N(dΦ/dt) and Lenz conservation of energy' },
          { phase: 'Collaborative Lab Practice (15 mins)', activity: 'Pairs test coil turns vs induced micro-amperes' },
          { phase: 'Exit Assessment (5 mins)', activity: '3-question digital formative check' },
        ],
        homework: 'Complete problems 1-4 on magnetic flux in Chapter 7 workbook',
      };
    }

    if (promptType === 'quiz') {
      return {
        topic,
        questions: [
          {
            id: 'q1',
            type: 'MCQ',
            question: 'According to Lenz’s Law, the direction of an induced current always:',
            options: ['A) Reinforces the magnetic change', 'B) Opposes the change producing it', 'C) Remains perpendicular to flux', 'D) Generates zero thermal resistance'],
            correctAnswer: 'B) Opposes the change producing it',
            explanation: 'Lenz’s law is a consequence of the law of conservation of energy.',
          },
          {
            id: 'q2',
            type: 'SHORT_ANSWER',
            question: 'What happens to the induced EMF if the rate of change of magnetic flux is tripled?',
            correctAnswer: 'The induced EMF also triples (directly proportional according to Faraday’s Law).',
          },
        ],
      };
    }

    return {
      status: 'generated',
      topic,
      content: 'AI assistance generated successfully and pending teacher verification.',
    };
  }
}
