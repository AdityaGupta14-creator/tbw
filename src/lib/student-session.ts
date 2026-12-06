import { useState, useEffect, useCallback } from "react";
import type { Profile } from "@/types/database";
import { verityApi } from "@/services/verity-api";

const SESSION_STORAGE_KEY = "verity_active_student_id";
const LOGGED_IN_KEY = "verity_student_logged_in";
const EVENT_NAME = "verity:student-session-changed";

const defaultStudentProfile: Profile = {
  id: "b0000000-0000-0000-0000-000000000002",
  full_name: "Aditya Gupta",
  email: "aditya.gupta@vit.edu.in",
  role: "student",
  roll_number: "25108B0071",
  institution_id: "a0000000-0000-0000-0000-000000000001",
  department_name: "Electronics and Computer Science Engineering",
  course_code: "EXCS-B",
  section: "B",
  batch: "Batch 3",
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
};

export function getStoredStudentId(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return localStorage.getItem(SESSION_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredStudentId(studentId: string | null, isLoggedIn: boolean = false) {
  if (typeof window === "undefined") return;
  try {
    if (studentId) {
      localStorage.setItem(SESSION_STORAGE_KEY, studentId);
      if (isLoggedIn) {
        localStorage.setItem(LOGGED_IN_KEY, "true");
      }
    } else {
      localStorage.removeItem(SESSION_STORAGE_KEY);
      localStorage.removeItem(LOGGED_IN_KEY);
    }
    window.dispatchEvent(new CustomEvent(EVENT_NAME, { detail: { studentId, isLoggedIn } }));
  } catch (err) {
    console.warn("Failed to set student session in localStorage:", err);
  }
}

export function useStudentSession() {
  const [currentStudent, setCurrentStudent] = useState<Profile>(defaultStudentProfile);
  const [allStudents, setAllStudents] = useState<Profile[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  const loadSession = useCallback(async () => {
    setIsLoading(true);
    try {
      const studentsList = await verityApi.students.list();
      setAllStudents(studentsList || []);

      const activeId = getStoredStudentId();
      let matchedStudent: Profile | undefined;

      if (activeId && studentsList) {
        matchedStudent = studentsList.find(
          (s) => s.id === activeId || s.roll_number?.toLowerCase() === activeId.toLowerCase()
        );
      }

      if (!matchedStudent && studentsList && studentsList.length > 0) {
        matchedStudent = studentsList[0];
      }

      const loggedInFlag = localStorage.getItem(LOGGED_IN_KEY) === "true";
      setIsLoggedIn(loggedInFlag);

      if (matchedStudent) {
        setCurrentStudent(matchedStudent);
      } else {
        setCurrentStudent(defaultStudentProfile);
      }
    } catch (err) {
      console.warn("Could not load student session:", err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSession();

    const handleEvent = () => {
      loadSession();
    };

    window.addEventListener(EVENT_NAME, handleEvent);
    window.addEventListener("storage", handleEvent);

    return () => {
      window.removeEventListener(EVENT_NAME, handleEvent);
      window.removeEventListener("storage", handleEvent);
    };
  }, [loadSession]);

  const switchStudent = (student: Profile | string) => {
    const studentId = typeof student === "string" ? student : student.id;
    setStoredStudentId(studentId, true);
    if (typeof student !== "string") {
      setCurrentStudent(student);
    } else {
      const found = allStudents.find((s) => s.id === studentId || s.roll_number === studentId);
      if (found) setCurrentStudent(found);
    }
  };

  const loginStudent = (name: string, rollNumber: string): boolean => {
    const found = allStudents.find(
      (s) => 
        s.full_name?.toLowerCase().trim() === name.toLowerCase().trim() && 
        s.roll_number?.toLowerCase().trim() === rollNumber.toLowerCase().trim()
    );
    if (found) {
      setStoredStudentId(found.id, true);
      setCurrentStudent(found);
      setIsLoggedIn(true);
      return true;
    }
    return false;
  };

  const logoutStudent = () => {
    setStoredStudentId(null);
    setIsLoggedIn(false);
    if (allStudents.length > 0) {
      setCurrentStudent(allStudents[0]!);
    }
  };

  return {
    currentStudent,
    allStudents,
    isLoading,
    isLoggedIn,
    loginStudent,
    switchStudent,
    logoutStudent,
    reloadStudents: loadSession,
  };
}
