import React from 'react';
import { PageHeader } from '../../components/ui';
import AttendanceMarkingPanel from '../../components/attendance/AttendanceMarkingPanel';

export default function TrainerMarkAttendance() {
  return (
    <div>
      <PageHeader
        title="Mark Daily Attendance"
        subtitle="Select an assigned batch and date — approved leave automatically displays as On Leave"
      />
      <AttendanceMarkingPanel rolePrefix="/trainer" />
    </div>
  );
}
