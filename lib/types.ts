export type AttendanceStatus = "attended" | "missed" | "cancelled";

export type Slot = {
  id: string;
  course_id: string;
  weekday: number; // 1 = Pazartesi ... 7 = Pazar
  start_time: string; // "09:00:00"
  end_time: string;
  room: string | null;
};

export type Course = {
  id: string;
  name: string;
  code: string | null;
  color: string;
  absence_limit: number;
  created_at: string;
  term?: string | null; // "2026-2027-guz"
  hb_slots: Slot[];
};

export type Attendance = {
  id: string;
  course_id: string;
  slot_id: string | null;
  class_date: string; // "2026-12-08"
  status: AttendanceStatus;
};
