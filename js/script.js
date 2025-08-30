// ATA STRUCTURES 
// Task Node
// Represents a single task in the LinkedList.
class TaskNode {
  constructor(id, desc, dueDate, urgency) {
    this.id = id;            // Unique identifier for the task
    this.desc = desc;        // Task description (string)
    this.dueDate = dueDate;  // Due date 
    this.urgency = urgency;  // "High" "Medium" "Low"
    this.next = null;        // Pointer to the next node in the LinkedList
  }
}

// Linked List 
// Singly linked list to store tasks. Useful for traversal and
// straightforward node removal by ID without reindexing arrays.
class LinkedList {
  constructor() {
    this.head = null; // Start of the list
  }

  // Append a node to the end of the list. 
  append(node) {
    if (!this.head) {
      this.head = node;
    } else {
      let current = this.head;
      while (current.next) current = current.next;
      current.next = node;
    }
  }

  // Remove the first node that matches the given ID.
  removeById(id) {
    if (!this.head) return null;

    // If the head is the one to remove
    if (this.head.id === id) {
      let temp = this.head;
      this.head = this.head.next;
      return temp;
    }

    // Find node whose next is the one to remove.
    let current = this.head;
    while (current.next && current.next.id !== id) {
      current = current.next;
    }

    if (current.next) {
      let temp = current.next;
      current.next = current.next.next;
      return temp;
    }
    return null;
  }

  // Find a node by ID. 
  findById(id) {
    let current = this.head;
    while (current) {
      if (current.id === id) return current;
      current = current.next;
    }
    return null;
  }
}

// Stack
// LIFO stack to hold tasks in creation order 
class Stack {
  constructor() {
    this.items = [];
  }
  // Push a new item on top.
  push(item) { this.items.push(item); }
  // Pop the top-most item. Returns undefined if empty.
  pop() { return this.items.pop(); }
  // Peek at the top-most item without removing it.
  peek() { return this.items[this.items.length - 1]; }
  // Check if the stack is empty.
  isEmpty() { return this.items.length === 0; }
}

// Priority Queue 
class PriorityQueue {
  constructor() {
    // Lower number could represent higher priority if needed later.
    this.priorities = { High: 1, Medium: 2, Low: 3 };
  }
  // Given "High" | "Medium" | "Low"
  getSection(urgency) {
    return document.getElementById(`${urgency.toLowerCase()}-tasks`);
  }
}

// GLOBALS 
// Central instances and state used across the app.
const linkedList = new LinkedList();  // In-memory store for tasks
const taskStack = new Stack();        // Creation history (not yet used elsewhere)
const restoreStack = new Stack();     // Records restored IDs (could be used for undo)
const pq = new PriorityQueue();       // Section lookups by urgency

let taskIdCounter = 0;   // Simple incremental ID generator
let currentTask = null;  

// ELEMENTS 
const openFormWindow = document.getElementById("open-form-window");
const openFinishedWindow = document.getElementById("open-finished-window");
const formWindow = document.getElementById("form-window");
const finishedWindow = document.getElementById("finished-window");
const closeFormWindow = document.getElementById("close-form-window");
const closeFinishedWindow = document.getElementById("close-finished-window");
const taskForm = document.getElementById("task-form");
const finishedTasksContainer = document.getElementById("finished-tasks");

const deleteConfirmWindow = document.getElementById("delete-confirm-window");
const confirmDeleteBtn = document.getElementById("confirm-delete-btn");
const cancelDeleteBtn = document.getElementById("cancel-delete-btn");

const detailsWindow = document.getElementById("details-window");
const closeDetailsWindow = document.getElementById("close-details-window");
const detailsDesc = document.getElementById("details-desc");
const detailsDate = document.getElementById("details-date");
const detailsUrgency = document.getElementById("details-urgency");
const deleteTaskBtn = document.getElementById("delete-task-btn");
const markFinishedBtn = document.getElementById("mark-finished-btn");
const restoreTaskBtn = document.getElementById("restore-task-btn");

// Restrict Date Selection
// Prevents selecting yesterday or earlier by setting today's date as the minimum.
const dueDateInput = document.getElementById("due-date");
// Build today's date in YYYY-MM-DD format (local time)
const now = new Date();
const yyyy = now.getFullYear();
const mm = String(now.getMonth() + 1).padStart(2, "0");
const dd = String(now.getDate()).padStart(2, "0");
const today = `${yyyy}-${mm}-${dd}`;
if (dueDateInput) {
  dueDateInput.setAttribute("min", today);
}

// Extra guard: function to check whether a date string is before today.
// This protects against attempts to bypass the `min` attribute.
function isDateBeforeToday(dateStr) {
  if (!dateStr) return false; // empty handled elsewhere if needed
  // Create date objects at midnight to compare only date portions.
  const selected = new Date(dateStr + "T00:00:00");
  const todayOnly = new Date(`${yyyy}-${mm}-${dd}T00:00:00`);
  return selected < todayOnly;
}

// WINDOWS 
// Open modals
openFormWindow.onclick = () => (formWindow.style.display = "block");
openFinishedWindow.onclick = () => (finishedWindow.style.display = "block");

// Close modals via close icons
closeFormWindow.onclick = () => (formWindow.style.display = "none");
closeFinishedWindow.onclick = () => (finishedWindow.style.display = "none");
closeDetailsWindow.onclick = () => (detailsWindow.style.display = "none");

// Click-outside-to-close behavior for all modals.
window.onclick = e => {
  if (e.target === formWindow) formWindow.style.display = "none";
  if (e.target === finishedWindow) finishedWindow.style.display = "none";
  if (e.target === detailsWindow) detailsWindow.style.display = "none";
  if (e.target === deleteConfirmWindow) deleteConfirmWindow.style.display = "none";
};

// RENDER TASK
// Create a visual "task card" for a TaskNode and append it to the given container.
function renderTask(node, container) {
  const taskCard = document.createElement("div");
  taskCard.classList.add("task-card");
  taskCard.dataset.id = node.id;          // Keep the ID on the element for quick retrieval
  taskCard.dataset.urgency = node.urgency; // Also store urgency for restore routing
  taskCard.textContent = `${node.desc} (Due: ${node.dueDate})`;

  // Clicking a task opens the details modal and toggles action buttons based on context.
  taskCard.addEventListener("click", () => {
    // Populate details pane
    detailsDesc.textContent = `Task: ${node.desc}`;
    detailsDate.textContent = `Due Date: ${node.dueDate}`;
    detailsUrgency.textContent = `Priority: ${node.urgency}`;

    // Track the currently selected object
    currentTask = taskCard;

    // If this card is already in the finished list, show Restore; otherwise show Finish.
    if (taskCard.parentElement.id === "finished-tasks") {
      markFinishedBtn.style.display = "none";
      restoreTaskBtn.style.display = "inline-block";
    } else {
      markFinishedBtn.style.display = "inline-block";
      restoreTaskBtn.style.display = "none";
    }

    detailsWindow.style.display = "block";
  });

  container.appendChild(taskCard);
}

// ADD TASK
// Handle form submission: create a TaskNode, store it, and render it in the proper section.
taskForm.addEventListener("submit", e => {
  e.preventDefault();

  // Extract form values
  const dueDate = document.getElementById("due-date").value;
  const desc = document.getElementById("task-desc").value;
  const urgency = document.getElementById("urgency").value; // "High" | "Medium" | "Low"

  // Validate date: prevent yesterday or earlier from being submitted (extra server-side/UI guard).
  if (isDateBeforeToday(dueDate)) {
    alert("Please choose today or a future date. Yesterday or earlier cannot be selected.");
    return;
  }

  // Create a new node with a unique ID
  const node = new TaskNode(++taskIdCounter, desc, dueDate, urgency);

  // Persist in structures
  linkedList.append(node); // Store in the LinkedList for lookup/removal
  taskStack.push(node);    // Track creation order (potential undo/history)

  // Render in the urgency section 
  const section = pq.getSection(urgency);
  renderTask(node, section);

  // Reset UI
  taskForm.reset();
  formWindow.style.display = "none";
});

//  COMPLETE TASK 
// Move the currently selected task card into the "finished" container and style it.
markFinishedBtn.onclick = () => {
  if (currentTask) {
    finishedTasksContainer.appendChild(currentTask);
    currentTask.classList.add("completed"); // CSS can gray it out / strike-through, etc.
    detailsWindow.style.display = "none";
    currentTask = null; // Clear selection
  }
};

// RESTORE TASK
// Move a completed task back to its urgency section. Also push its ID onto restoreStack.
restoreTaskBtn.onclick = () => {
  if (currentTask) {
    const urgency = currentTask.dataset.urgency;
    const section = pq.getSection(urgency);

    // Record the restore action (could be used for undo).
    restoreStack.push(currentTask.dataset.id);

    currentTask.classList.remove("completed");
    section.appendChild(currentTask);

    detailsWindow.style.display = "none";
    currentTask = null;
  }
};

// DELETE TASK
// Show the confirmation modal first.
deleteTaskBtn.onclick = () => {
  if (currentTask) {
    deleteConfirmWindow.style.display = "block";
  }
};

// Confirming deletion removes from BOTH the LinkedList (data) and the (view).
confirmDeleteBtn.onclick = () => {
  if (currentTask) {
    const id = parseInt(currentTask.dataset.id, 10);

    // Remove from in-memory list
    linkedList.removeById(id);

    // Remove the visual card
    currentTask.remove();
    currentTask = null;

    // Close related modals
    detailsWindow.style.display = "none";
    deleteConfirmWindow.style.display = "none";
  }
};

// Cancel the deletion and simply close the confirm modal.
cancelDeleteBtn.onclick = () => {
  deleteConfirmWindow.style.display = "none"; 
};
