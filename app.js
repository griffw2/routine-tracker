const STORAGE_KEY = "routineTrackerRoutines";

let routines =
  JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];

let lastCompletion = null;
let undoTimer = null;


/* ELEMENTS */

const homeView =
  document.getElementById("home-view");

const manageView =
  document.getElementById("manage-view");

const overdueList =
  document.getElementById("overdue-list");

const todayList =
  document.getElementById("today-list");

const upcomingList =
  document.getElementById("upcoming-list");

const manageList =
  document.getElementById("manage-list");

const overdueSection =
  document.getElementById("overdue-section");

const todaySection =
  document.getElementById("today-section");

const upcomingSection =
  document.getElementById("upcoming-section");

const nothingDue =
  document.getElementById("nothing-due");

const todayLabel =
  document.getElementById("today-label");


/* BUTTONS */

const addButton =
  document.getElementById("add-button");

const manageAddButton =
  document.getElementById("manage-add-button");

const manageButton =
  document.getElementById("manage-button");

const backButton =
  document.getElementById("back-button");


/* ROUTINE DIALOG */

const dialog =
  document.getElementById("routine-dialog");

const form =
  document.getElementById("routine-form");

const routineIdInput =
  document.getElementById("routine-id");

const routineNameInput =
  document.getElementById("routine-name");

const scheduleTypeInput =
  document.getElementById("schedule-type");

const intervalDaysInput =
  document.getElementById("interval-days");

const dueDateInput =
  document.getElementById("due-date");

const scheduleDescription =
  document.getElementById("schedule-description");

const dialogTitle =
  document.getElementById("dialog-title");

const cancelButton =
  document.getElementById("cancel-button");

const dialogClose =
  document.getElementById("dialog-close");


/* HISTORY */

const historyDialog =
  document.getElementById("history-dialog");

const historyClose =
  document.getElementById("history-close");

const historyTitle =
  document.getElementById("history-title");

const historySchedule =
  document.getElementById("history-schedule");

const historyContent =
  document.getElementById("history-content");


/* UNDO */

const undoBar =
  document.getElementById("undo-bar");

const undoMessage =
  document.getElementById("undo-message");

const undoButton =
  document.getElementById("undo-button");


/* EVENTS */

addButton.addEventListener(
  "click",
  openAddDialog
);

manageAddButton.addEventListener(
  "click",
  openAddDialog
);

manageButton.addEventListener(
  "click",
  showManage
);

backButton.addEventListener(
  "click",
  showHome
);

cancelButton.addEventListener(
  "click",
  () => dialog.close()
);

dialogClose.addEventListener(
  "click",
  () => dialog.close()
);

historyClose.addEventListener(
  "click",
  () => historyDialog.close()
);

scheduleTypeInput.addEventListener(
  "change",
  updateScheduleDescription
);

intervalDaysInput.addEventListener(
  "input",
  updateScheduleDescription
);

undoButton.addEventListener(
  "click",
  undoCompletion
);


/* SAVE ROUTINE */

form.addEventListener(
  "submit",
  event => {

    event.preventDefault();

    const id =
      routineIdInput.value ||
      crypto.randomUUID();

    const existing =
      routines.find(
        routine => routine.id === id
      );

    const routine = {

      id,

      name:
        routineNameInput
          .value
          .trim(),

      scheduleType:
        scheduleTypeInput.value,

      intervalDays:
        Number(intervalDaysInput.value),

      dueDate:
        dueDateInput.value,

      completionHistory:
        existing?.completionHistory || []

    };

    if (existing) {

      const index =
        routines.findIndex(
          routine =>
            routine.id === id
        );

      routines[index] =
        routine;

    } else {

      routines.push(routine);

    }

    save();

    dialog.close();

    render();
    renderManage();

  }
);


/* VIEWS */

function showHome() {

  manageView.classList.add("hidden");

  homeView.classList.remove("hidden");

  render();

}

function showManage() {

  homeView.classList.add("hidden");

  manageView.classList.remove("hidden");

  renderManage();

}


/* ADD */

function openAddDialog() {

  form.reset();

  dialogTitle.textContent =
    "Add Routine";

  routineIdInput.value = "";

  scheduleTypeInput.value =
    "after";

  intervalDaysInput.value =
    4;

  dueDateInput.value =
    getTodayString();

  updateScheduleDescription();

  dialog.showModal();

}


/* EDIT */

function editRoutine(id) {

  const routine =
    routines.find(
      routine =>
        routine.id === id
    );

  if (!routine) return;

  dialogTitle.textContent =
    "Edit Routine";

  routineIdInput.value =
    routine.id;

  routineNameInput.value =
    routine.name;

  scheduleTypeInput.value =
    routine.scheduleType;

  intervalDaysInput.value =
    routine.intervalDays;

  dueDateInput.value =
    routine.dueDate;

  updateScheduleDescription();

  dialog.showModal();

}


/* COMPLETE */

function completeRoutine(
  id,
  button
) {

  const routine =
    routines.find(
      routine =>
        routine.id === id
    );

  if (!routine) return;


  const today =
    getTodayString();


  const oldDueDate =
    routine.dueDate;

  const oldHistory =
    [...routine.completionHistory];


  button.classList.add(
    "checked"
  );


  const card =
    button.closest(
      ".routine-item"
    );


  setTimeout(() => {

    card.classList.add(
      "completing"
    );

  }, 120);


  setTimeout(() => {

    routine
      .completionHistory
      .push(today);


    if (
      routine.scheduleType ===
      "after"
    ) {

      /*
        Rolling schedule:

        Complete early, on time,
        or late.

        Next due date is always
        X days after completion.
      */

      routine.dueDate =
        addDays(
          today,
          routine.intervalDays
        );

    } else {

      /*
        Fixed schedule:

        The schedule stays anchored
        to the existing due dates.

        Completing it early still
        advances to the next scheduled
        occurrence.
      */

      let nextDate =
        routine.dueDate;

      do {

        nextDate =
          addDays(
            nextDate,
            routine.intervalDays
          );

      } while (
        compareDates(
          nextDate,
          today
        ) <= 0
      );


      routine.dueDate =
        nextDate;

    }


    lastCompletion = {

      routineId:
        routine.id,

      routineName:
        routine.name,

      previousDueDate:
        oldDueDate,

      previousHistory:
        oldHistory

    };


    save();

    showUndo(
      routine.name
    );

    render();

  }, 280);

}


/* UNDO */

function showUndo(name) {

  clearTimeout(
    undoTimer
  );


  undoMessage.textContent =
    `${name} completed`;


  undoBar.classList.remove(
    "hidden"
  );


  undoTimer =
    setTimeout(() => {

      undoBar.classList.add(
        "hidden"
      );

      lastCompletion = null;

    }, 6000);

}


function undoCompletion() {

  if (!lastCompletion) return;


  const routine =
    routines.find(
      routine =>
        routine.id ===
        lastCompletion.routineId
    );


  if (!routine) return;


  routine.dueDate =
    lastCompletion.previousDueDate;


  routine.completionHistory =
    lastCompletion.previousHistory;


  save();


  clearTimeout(
    undoTimer
  );


  undoBar.classList.add(
    "hidden"
  );


  lastCompletion = null;


  render();

}


/* DELETE */

function deleteRoutine(id) {

  const routine =
    routines.find(
      routine =>
        routine.id === id
    );


  if (!routine) return;


  const confirmed =
    confirm(
      `Delete "${routine.name}"?`
    );


  if (!confirmed) return;


  routines =
    routines.filter(
      routine =>
        routine.id !== id
    );


  save();

  renderManage();

}


/* HISTORY */

function openHistory(id) {

  const routine =
    routines.find(
      routine =>
        routine.id === id
    );


  if (!routine) return;


  historyTitle.textContent =
    routine.name;


  historySchedule.textContent =
    getScheduleText(
      routine
    );


  if (
    routine.completionHistory
      .length === 0
  ) {

    historyContent.innerHTML =
      `
        <p class="history-empty">
          No completions yet.
        </p>
      `;

  } else {

    const history =
      [...routine.completionHistory]
        .reverse();


    historyContent.innerHTML =
      history
        .map(date => `
          <div class="history-entry">

            <div
              class="history-entry-date"
            >
              ${fullDate(date)}
            </div>

          </div>
        `)
        .join("");

  }


  historyDialog.showModal();

}


/* RENDER HOME */

function render() {

  setTodayLabel();


  const today =
    getTodayString();


  const sorted =
    [...routines].sort(
      (a, b) =>
        a.dueDate.localeCompare(
          b.dueDate
        )
    );


  const overdue =
    sorted.filter(
      routine =>
        compareDates(
          routine.dueDate,
          today
        ) < 0
    );


  const dueToday =
    sorted.filter(
      routine =>
        routine.dueDate === today
    );


  const upcoming =
    sorted.filter(
      routine => {

        const difference =
          daysBetween(
            today,
            routine.dueDate
          );

        return (
          difference > 0 &&
          difference <= 7
        );

      }
    );


  overdueSection.classList.toggle(
    "hidden",
    overdue.length === 0
  );


  todaySection.classList.toggle(
    "hidden",
    dueToday.length === 0
  );


  upcomingSection.classList.toggle(
    "hidden",
    upcoming.length === 0
  );


  overdueList.innerHTML =
    overdue
      .map(
        routine =>
          routineHTML(
            routine,
            "overdue"
          )
      )
      .join("");


  todayList.innerHTML =
    dueToday
      .map(
        routine =>
          routineHTML(
            routine,
            "today"
          )
      )
      .join("");


  upcomingList.innerHTML =
    renderUpcoming(
      upcoming
    );


  const hasAnything =
    overdue.length ||
    dueToday.length ||
    upcoming.length;


  nothingDue.classList.toggle(
    "hidden",
    hasAnything
  );

}


/* ROUTINE ITEM */

function routineHTML(
  routine,
  status
) {

  let dateText = "";

  let extraClass = "";


  if (status === "overdue") {

    dateText =
      overdueText(
        routine.dueDate
      );

    extraClass =
      "overdue";

  }

  if (status === "today") {

    dateText =
      "Due today";

  }

  if (status === "upcoming") {

    dateText =
      `Due ${friendlyDate(
        routine.dueDate
      )}`;

  }


  return `
    <div
      class="
        routine-item
        ${extraClass}
      "
    >

      <button
        class="check-button"
        onclick="
          completeRoutine(
            '${routine.id}',
            this
          )
        "
        aria-label="
          Complete
          ${escapeHTML(
            routine.name
          )}
        "
      ></button>


      <div class="routine-info">

        <div class="routine-name">
          ${escapeHTML(
            routine.name
          )}
        </div>


        <div
          class="
            routine-date
            ${
              status === "overdue"
                ? "overdue-text"
                : ""
            }
          "
        >
          ${dateText}
        </div>

      </div>

    </div>
  `;

}


/* UPCOMING */

function renderUpcoming(
  upcoming
) {

  if (!upcoming.length) {
    return "";
  }


  const grouped = {};


  upcoming.forEach(
    routine => {

      if (
        !grouped[
          routine.dueDate
        ]
      ) {

        grouped[
          routine.dueDate
        ] = [];

      }


      grouped[
        routine.dueDate
      ].push(routine);

    }
  );


  return Object
    .entries(grouped)
    .map(
      ([date, items]) => `

        <div class="upcoming-day">

          <div
            class="upcoming-day-title"
          >
            ${upcomingDayLabel(
              date
            )}
          </div>


          ${items
            .map(
              routine =>
                routineHTML(
                  routine,
                  "upcoming"
                )
            )
            .join("")}

        </div>

      `
    )
    .join("");

}


/* MANAGE */

function renderManage() {

  const sorted =
    [...routines].sort(
      (a, b) =>
        a.name.localeCompare(
          b.name
        )
    );


  if (!sorted.length) {

    manageList.innerHTML =
      `
        <div class="nothing-due">

          <div class="done-icon">
            +
          </div>

          <h2>
            No routines yet
          </h2>

          <p>
            Add your first routine.
          </p>

        </div>
      `;

    return;

  }


  manageList.innerHTML =
    sorted
      .map(
        routine => `

          <div class="manage-card">

            <div
              class="manage-card-name"
            >
              ${escapeHTML(
                routine.name
              )}
            </div>


            <div
              class="manage-card-details"
            >
              ${getScheduleText(
                routine
              )}
            </div>


            <div
              class="manage-card-details"
            >
              Next:
              ${fullDate(
                routine.dueDate
              )}
            </div>


            <div class="manage-actions">

              <button
                class="manage-action"
                onclick="
                  editRoutine(
                    '${routine.id}'
                  )
                "
              >
                Edit
              </button>


              <button
                class="manage-action"
                onclick="
                  openHistory(
                    '${routine.id}'
                  )
                "
              >
                History
              </button>


              <button
                class="
                  manage-action
                  delete-action
                "
                onclick="
                  deleteRoutine(
                    '${routine.id}'
                  )
                "
              >
                Delete
              </button>

            </div>

          </div>

        `
      )
      .join("");

}


/* SCHEDULE DESCRIPTION */

function updateScheduleDescription() {

  const days =
    Number(
      intervalDaysInput.value
    ) || 1;


  if (
    scheduleTypeInput.value ===
    "after"
  ) {

    scheduleDescription.textContent =
      `When completed, this will be due again ${days} day${days === 1 ? "" : "s"} after the completion date.`;

  } else {

    scheduleDescription.textContent =
      `This stays on a fixed ${days}-day schedule. Completing it early does not change the normal schedule.`;

  }

}


function getScheduleText(
  routine
) {

  const days =
    routine.intervalDays;


  if (
    routine.scheduleType ===
    "after"
  ) {

    return (
      `Every ${days} day` +
      `${days === 1 ? "" : "s"} ` +
      `after completion`
    );

  }


  return (
    `Every ${days} day` +
    `${days === 1 ? "" : "s"}`
  );

}


/* DATE HELPERS */

function setTodayLabel() {

  todayLabel.textContent =
    new Date()
      .toLocaleDateString(
        undefined,
        {
          weekday: "long",
          month: "long",
          day: "numeric"
        }
      );

}


function overdueText(date) {

  const days =
    daysBetween(
      date,
      getTodayString()
    );


  if (days === 1) {
    return "Due yesterday";
  }


  return (
    `Due ${days} days ago`
  );

}


function friendlyDate(date) {

  const today =
    getTodayString();


  const days =
    daysBetween(
      today,
      date
    );


  if (days === 0) {
    return "today";
  }


  if (days === 1) {
    return "tomorrow";
  }


  return new Date(
    date + "T12:00:00"
  ).toLocaleDateString(
    undefined,
    {
      weekday: "short",
      month: "short",
      day: "numeric"
    }
  );

}


function upcomingDayLabel(date) {

  const today =
    getTodayString();


  const days =
    daysBetween(
      today,
      date
    );


  if (days === 1) {
    return "Tomorrow";
  }


  return new Date(
    date + "T12:00:00"
  ).toLocaleDateString(
    undefined,
    {
      weekday: "long",
      month: "short",
      day: "numeric"
    }
  );

}


function fullDate(date) {

  return new Date(
    date + "T12:00:00"
  ).toLocaleDateString(
    undefined,
    {
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric"
    }
  );

}


function addDays(
  date,
  days
) {

  const result =
    new Date(
      date + "T12:00:00"
    );


  result.setDate(
    result.getDate() +
    Number(days)
  );


  return formatDate(result);

}


function compareDates(a, b) {
  return a.localeCompare(b);
}


function daysBetween(
  start,
  end
) {

  const startDate =
    new Date(
      start + "T12:00:00"
    );


  const endDate =
    new Date(
      end + "T12:00:00"
    );


  return Math.round(
    (
      endDate -
      startDate
    ) / 86400000
  );

}


function getTodayString() {

  return formatDate(
    new Date()
  );

}


function formatDate(date) {

  const year =
    date.getFullYear();


  const month =
    String(
      date.getMonth() + 1
    ).padStart(
      2,
      "0"
    );


  const day =
    String(
      date.getDate()
    ).padStart(
      2,
      "0"
    );


  return (
    `${year}-${month}-${day}`
  );

}


/* STORAGE */

function save() {

  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(routines)
  );

}


/* SECURITY */

function escapeHTML(value) {

  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");

}


/* START */

render();