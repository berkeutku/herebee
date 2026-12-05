export type Schedule = {
  id: string;
  day_of_week: number;
  start_time: string;
  end_time: string;
};

export type Course = {
  id: string;
  name: string;
  instructor: string | null;
  classroom: string | null;
  course_type: "teorik" | "uygulama";
  absence_limit: number;
  schedules: Schedule[];
};

export type AttendanceStatus = "geldi" | "gelmedi";

export type Attendance = {
  id: string;
  course_id: string;
  schedule_id: string;
  lesson_date: string;
  status: AttendanceStatus;
  edited: boolean;
};