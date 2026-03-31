const STORAGE_KEY = "student_manager_v1";

function nowIso() {
  return new Date().toISOString();
}

function safeParse(json, fallback) {
  try {
    return JSON.parse(json);
  } catch {
    return fallback;
  }
}

function loadState() {
  const raw = localStorage.getItem(STORAGE_KEY);
  const state = safeParse(raw, { students: [] });
  if (!state || !Array.isArray(state.students)) return { students: [] };
  return state;
}

function saveState(state) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function normalize(s) {
  return String(s ?? "").trim();
}

function makeId() {
  // Not cryptographic; just stable enough for local CRUD.
  return `stu_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`;
}

/**
 * Student shape:
 * { id, fullName, studentNumber, email, course, yearLevel, phone, createdAt, updatedAt }
 */
export const studentStore = {
  getAll() {
    return loadState().students.slice();
  },

  getById(id) {
    const { students } = loadState();
    return students.find((s) => s.id === id) ?? null;
  },

  existsStudentNumber(studentNumber, exceptId = null) {
    const sn = normalize(studentNumber).toLowerCase();
    const { students } = loadState();
    return students.some((s) => normalize(s.studentNumber).toLowerCase() === sn && s.id !== exceptId);
  },

  add(input) {
    const state = loadState();
    const createdAt = nowIso();
    const student = {
      id: makeId(),
      fullName: normalize(input.fullName),
      studentNumber: normalize(input.studentNumber),
      email: normalize(input.email),
      course: normalize(input.course),
      yearLevel: normalize(input.yearLevel),
      phone: normalize(input.phone),
      createdAt,
      updatedAt: createdAt,
    };
    state.students.unshift(student);
    saveState(state);
    return student;
  },

  update(id, patch) {
    const state = loadState();
    const idx = state.students.findIndex((s) => s.id === id);
    if (idx === -1) return null;
    const updated = {
      ...state.students[idx],
      ...{
        fullName: patch.fullName !== undefined ? normalize(patch.fullName) : state.students[idx].fullName,
        studentNumber:
          patch.studentNumber !== undefined ? normalize(patch.studentNumber) : state.students[idx].studentNumber,
        email: patch.email !== undefined ? normalize(patch.email) : state.students[idx].email,
        course: patch.course !== undefined ? normalize(patch.course) : state.students[idx].course,
        yearLevel: patch.yearLevel !== undefined ? normalize(patch.yearLevel) : state.students[idx].yearLevel,
        phone: patch.phone !== undefined ? normalize(patch.phone) : state.students[idx].phone,
      },
      updatedAt: nowIso(),
    };
    state.students[idx] = updated;
    saveState(state);
    return updated;
  },

  remove(id) {
    const state = loadState();
    const before = state.students.length;
    state.students = state.students.filter((s) => s.id !== id);
    saveState(state);
    return state.students.length !== before;
  },

  clearAll() {
    saveState({ students: [] });
  },
};

