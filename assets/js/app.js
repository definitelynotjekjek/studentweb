import { studentStore } from "./storage/studentStore.js";
import { $, el, setFieldError, setHidden, setMessage } from "./utils/dom.js";
import { safeText, compareText } from "./utils/format.js";
import { validateStudent } from "./utils/validators.js";

const ui = {
  form: $("#studentForm"),
  studentId: $("#studentId"),
  fullName: $("#fullName"),
  studentNumber: $("#studentNumber"),
  email: $("#email"),
  course: $("#course"),
  yearLevel: $("#yearLevel"),
  phone: $("#phone"),
  btnSubmit: $("#btnSubmit"),
  btnCancelEdit: $("#btnCancelEdit"),
  msg: $("#formMessage"),

  rows: $("#studentRows"),
  empty: $("#emptyState"),
  count: $("#studentCount"),
  search: $("#search"),
  sort: $("#sort"),

  btnClearAll: $("#btnClearAll"),

  confirmDialog: $("#confirmDialog"),
  confirmTitle: $("#confirmTitle"),
  confirmBody: $("#confirmBody"),
  confirmOk: $("#confirmOk"),
};

const state = {
  query: "",
  sort: "updatedAt_desc",
  editingId: null,
  pendingConfirm: null,
};

function getFormData() {
  return {
    fullName: ui.fullName.value,
    studentNumber: ui.studentNumber.value,
    email: ui.email.value,
    course: ui.course.value,
    yearLevel: ui.yearLevel.value,
    phone: ui.phone.value,
  };
}

function resetForm() {
  ui.form.reset();
  ui.studentId.value = "";
  state.editingId = null;
  ui.btnSubmit.textContent = "Add student";
  setHidden(ui.btnCancelEdit, true);
  clearFieldErrors();
  setMessage(ui.msg, { text: "", tone: "" });
}

function enterEditMode(student) {
  state.editingId = student.id;
  ui.studentId.value = student.id;
  ui.fullName.value = student.fullName ?? "";
  ui.studentNumber.value = student.studentNumber ?? "";
  ui.email.value = student.email ?? "";
  ui.course.value = student.course ?? "";
  ui.yearLevel.value = student.yearLevel ?? "";
  ui.phone.value = student.phone ?? "";
  ui.btnSubmit.textContent = "Save changes";
  setHidden(ui.btnCancelEdit, false);
  setMessage(ui.msg, { text: "Editing student. Make changes then click “Save changes”.", tone: "ok" });
  ui.fullName.focus();
}

function clearFieldErrors() {
  setFieldError(ui.fullName, "");
  setFieldError(ui.studentNumber, "");
  setFieldError(ui.email, "");
}

function showFieldErrors(errors) {
  setFieldError(ui.fullName, errors.fullName);
  setFieldError(ui.studentNumber, errors.studentNumber);
  setFieldError(ui.email, errors.email);
}

function matchesQuery(student, query) {
  if (!query) return true;
  const q = query.toLowerCase();
  const hay = [
    student.fullName,
    student.studentNumber,
    student.email,
    student.course,
    student.yearLevel,
    student.phone,
  ]
    .map((v) => String(v ?? "").toLowerCase())
    .join(" ");
  return hay.includes(q);
}

function sortStudents(list, sortKey) {
  const arr = list.slice();
  switch (sortKey) {
    case "fullName_asc":
      arr.sort((a, b) => compareText(a.fullName, b.fullName));
      break;
    case "studentNumber_asc":
      arr.sort((a, b) => compareText(a.studentNumber, b.studentNumber));
      break;
    case "course_asc":
      arr.sort((a, b) => compareText(a.course, b.course));
      break;
    case "updatedAt_desc":
    default:
      arr.sort((a, b) => String(b.updatedAt ?? "").localeCompare(String(a.updatedAt ?? "")));
      break;
  }
  return arr;
}

function render() {
  const all = studentStore.getAll();
  ui.count.textContent = String(all.length);

  const filtered = all.filter((s) => matchesQuery(s, state.query));
  const list = sortStudents(filtered, state.sort);

  ui.rows.replaceChildren(...list.map(renderRow));

  const showEmpty = all.length === 0;
  setHidden(ui.empty, !showEmpty);
}

function renderRow(student) {
  const year = student.yearLevel ? `${student.yearLevel}` : "";

  const row = el("tr", {}, [
    el("td", {}, [safeText(student.fullName)]),
    el("td", {}, [el("span", { class: "pill", title: "Student number" }, [safeText(student.studentNumber)])]),
    el("td", {}, [safeText(student.email)]),
    el("td", {}, [safeText(student.course)]),
    el("td", {}, [safeText(year)]),
    el("td", {}, [safeText(student.phone)]),
    el("td", { class: "actions-col" }, [
      el("div", { class: "row-actions" }, [
        el(
          "button",
          {
            type: "button",
            class: "btn btn-sm",
            dataset: { action: "edit", id: student.id },
            title: `Edit ${student.fullName}`,
          },
          ["Edit"]
        ),
        el(
          "button",
          {
            type: "button",
            class: "btn btn-danger btn-sm",
            dataset: { action: "delete", id: student.id },
            title: `Delete ${student.fullName}`,
          },
          ["Delete"]
        ),
      ]),
    ]),
  ]);

  return row;
}

function openConfirm({ title, body, okText = "OK", okTone = "danger" } = {}) {
  if (!ui.confirmDialog || typeof ui.confirmDialog.showModal !== "function") {
    // Fallback: browser confirm
    return Promise.resolve(window.confirm(`${title}\n\n${body}`));
  }

  ui.confirmTitle.textContent = title || "Confirm";
  ui.confirmBody.textContent = body || "Are you sure?";
  ui.confirmOk.textContent = okText;
  ui.confirmOk.classList.toggle("btn-danger", okTone === "danger");
  ui.confirmOk.classList.toggle("btn-primary", okTone === "primary");

  return new Promise((resolve) => {
    state.pendingConfirm = resolve;
    ui.confirmDialog.showModal();
    ui.confirmDialog.addEventListener(
      "close",
      () => {
        const resolver = state.pendingConfirm;
        state.pendingConfirm = null;
        resolver?.(ui.confirmDialog.returnValue === "ok");
      },
      { once: true }
    );
  });
}

async function onSubmit(e) {
  e.preventDefault();
  clearFieldErrors();
  setMessage(ui.msg, { text: "", tone: "" });

  const data = getFormData();
  const editingId = state.editingId;
  const { ok, errors } = validateStudent(data, {
    isStudentNumberTaken: (sn) => studentStore.existsStudentNumber(sn, editingId),
  });

  if (!ok) {
    showFieldErrors(errors);
    setMessage(ui.msg, { text: "Please fix the highlighted fields.", tone: "err" });
    return;
  }

  if (!editingId) {
    studentStore.add(data);
    setMessage(ui.msg, { text: "Student added.", tone: "ok" });
    ui.form.reset();
  } else {
    const updated = studentStore.update(editingId, data);
    if (!updated) {
      setMessage(ui.msg, { text: "That student no longer exists.", tone: "err" });
      resetForm();
      render();
      return;
    }
    setMessage(ui.msg, { text: "Changes saved.", tone: "ok" });
    resetForm();
  }

  render();
}

function onCancelEdit() {
  resetForm();
  render();
}

function onSearch() {
  state.query = ui.search.value.trim();
  render();
}

function onSort() {
  state.sort = ui.sort.value;
  render();
}

async function onTableClick(e) {
  const btn = e.target?.closest?.("button");
  if (!btn) return;
  const action = btn.dataset.action;
  const id = btn.dataset.id;
  if (!action || !id) return;

  const student = studentStore.getById(id);
  if (!student) {
    render();
    return;
  }

  if (action === "edit") {
    enterEditMode(student);
    return;
  }

  if (action === "delete") {
    const ok = await openConfirm({
      title: "Delete student?",
      body: `This will permanently delete “${student.fullName}”.`,
      okText: "Delete",
      okTone: "danger",
    });
    if (!ok) return;
    studentStore.remove(id);
    if (state.editingId === id) resetForm();
    render();
  }
}

async function clearAll() {
  const all = studentStore.getAll();
  if (all.length === 0) return;

  const ok = await openConfirm({
    title: "Clear all students?",
    body: `This will delete ${all.length} student${all.length === 1 ? "" : "s"} from this browser.`,
    okText: "Clear all",
    okTone: "danger",
  });
  if (!ok) return;

  studentStore.clearAll();
  resetForm();
  render();
}

function init() {
  ui.form.addEventListener("submit", onSubmit);
  ui.btnCancelEdit.addEventListener("click", onCancelEdit);
  ui.search.addEventListener("input", onSearch);
  ui.sort.addEventListener("change", onSort);
  ui.rows.addEventListener("click", onTableClick);

  ui.btnClearAll.addEventListener("click", clearAll);

  render();
}

init();

