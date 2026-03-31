function norm(s) {
  return String(s ?? "").trim();
}

export function validateStudent(input, { isStudentNumberTaken } = {}) {
  const errors = {};
  const fullName = norm(input.fullName);
  const studentNumber = norm(input.studentNumber);
  const email = norm(input.email);

  if (!fullName) errors.fullName = "Full name is required.";
  if (fullName && fullName.length < 2) errors.fullName = "Full name is too short.";

  if (!studentNumber) errors.studentNumber = "Student number is required.";
  if (studentNumber && !/^[a-zA-Z0-9_-]{4,30}$/.test(studentNumber)) {
    errors.studentNumber = "Use 4–30 characters: letters, numbers, '_' or '-'.";
  }
  if (!errors.studentNumber && typeof isStudentNumberTaken === "function" && isStudentNumberTaken(studentNumber)) {
    errors.studentNumber = "Student number already exists.";
  }

  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = "Enter a valid email address.";
  }

  return { ok: Object.keys(errors).length === 0, errors };
}

