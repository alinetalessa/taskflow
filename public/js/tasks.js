
import {
  getTasks,
  createTask,
  updateTask,
  deleteTask
} from "./api.js";

// ========================================
// 1. ESTADO DA APLICAÇÃO
// ========================================

let allTasks = [];
let taskToDelete = null;
let previousFocus = null;
let previousEditFocus = null;

// Elementos dos modais
const deleteModal = document.getElementById("delete-modal");
const confirmDeleteButton = document.getElementById("confirm-delete");
const cancelDeleteButton = document.getElementById("cancel-delete");
const closeDeleteModalButton = document.getElementById("close-delete-modal");

const editModal = document.querySelector("#edit-modal");
const editForm = document.querySelector("#edit-form");

// Formulário de nova tarefa
const taskForm = document.querySelector("#task-form");


// ========================================
// 2. NOTIFICAÇÕES TOAST
// ========================================

function showToast(message, type = "success") {
  const container = document.getElementById("toast-container");

  if (!container) {
    console.error("Container de notificações não encontrado.");
    return;
  }

  const toast = document.createElement("div");
  toast.className = `toast ${type}`;

  const text = document.createElement("span");
  text.className = "toast-message";
  text.textContent = message;

  const closeButton = document.createElement("button");
  closeButton.className = "toast-close";
  closeButton.textContent = "×";
  closeButton.setAttribute("aria-label", "Fechar notificação");

  closeButton.addEventListener("click", () => {
    toast.remove();
  });

  toast.append(text, closeButton);
  container.appendChild(toast);

  setTimeout(() => {
    toast.remove();
  }, 4000);
}


// ========================================
// 3. CARREGAR TAREFAS
// ========================================

async function loadTasks() {
  try {
    allTasks = await getTasks();

    updateCategoryOptions();
    renderTasks(allTasks);
    renderKanban(allTasks);

  } catch (error) {
    console.error("Erro ao carregar tarefas:", error);

    document.querySelector("#task-list").textContent =
      "Não foi possível carregar as tarefas.";

    showToast(error.message, "error");
  }
}


// ========================================
// 4. FILTROS E ORDENAÇÃO
// ========================================

function applyFilters() {
  const searchValue = document
    .getElementById("search-task")
    .value
    .toLowerCase()
    .trim();

  const categoryValue =
    document.getElementById("filter-category").value;

  const priorityValue =
    document.getElementById("filter-priority").value;

  const statusValue =
    document.getElementById("filter-status").value;

  const sortValue =
    document.getElementById("sort-tasks").value;

  const filteredTasks = allTasks.filter(task => {
    const matchesSearch = (task.title || "")
      .toLowerCase()
      .includes(searchValue);

    const matchesCategory =
      categoryValue === "" ||
      task.category === categoryValue;

    const matchesPriority =
      priorityValue === "" ||
      Number(task.priority) === Number(priorityValue);

    const matchesStatus =
      statusValue === "" ||
      (task.status ?? "pending") === statusValue;

    return matchesSearch &&
      matchesCategory &&
      matchesPriority &&
      matchesStatus;
  });

  const sortedTasks = [...filteredTasks];

  if (sortValue === "date-asc") {
    sortedTasks.sort(
      (a, b) => new Date(a.date) - new Date(b.date)
    );
  }

  if (sortValue === "date-desc") {
    sortedTasks.sort(
      (a, b) => new Date(b.date) - new Date(a.date)
    );
  }

  if (sortValue === "priority-desc") {
    sortedTasks.sort(
      (a, b) => Number(b.priority) - Number(a.priority)
    );
  }

  if (sortValue === "priority-asc") {
    sortedTasks.sort(
      (a, b) => Number(a.priority) - Number(b.priority)
    );
  }

  if (sortValue === "created-desc") {
    sortedTasks.sort((a, b) => {
      const dateA = new Date(a.createdAt || 0);
      const dateB = new Date(b.createdAt || 0);

      return dateB - dateA;
    });
  }

  renderTasks(sortedTasks);
}


// Eventos dos filtros

document
  .getElementById("search-task")
  .addEventListener("input", applyFilters);

document
  .getElementById("filter-category")
  .addEventListener("change", applyFilters);

document
  .getElementById("filter-priority")
  .addEventListener("change", applyFilters);

document
  .getElementById("filter-status")
  .addEventListener("change", applyFilters);

document
  .getElementById("sort-tasks")
  .addEventListener("change", applyFilters);


// ========================================
// 5. ATUALIZAR CATEGORIAS
// ========================================

function updateCategoryOptions() {
  const categorySelect =
    document.getElementById("filter-category");

  const selectedCategory = categorySelect.value;

  const categories = [
    ...new Set(allTasks.map(task => task.category))
  ];

  categorySelect.innerHTML =
    '<option value="">Todas as categorias</option>';

  categories.sort().forEach(category => {
    const option = document.createElement("option");

    option.value = category;
    option.textContent = category;

    categorySelect.appendChild(option);
  });

  categorySelect.value =
    categories.includes(selectedCategory)
      ? selectedCategory
      : "";
}


// ========================================
// 6. RENDERIZAR LISTA DE TAREFAS
// ========================================

function renderTasks(tasks) {
  const taskList = document.querySelector("#task-list");

  // Indicadores da página de tarefas
  document.querySelector("#total-tasks").textContent =
    allTasks.length;

  document.querySelector("#high-priority").textContent =
    allTasks.filter(task => Number(task.priority) >= 4).length;

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const overdueTasks = allTasks.filter(task => {
    if (!task.date || task.status === "completed") {
      return false;
    }

    const taskDate = new Date(`${task.date}T00:00:00`);

    return !Number.isNaN(taskDate.getTime()) &&
      taskDate < today;
  });

  document.querySelector("#overdue-tasks").textContent =
    overdueTasks.length;

  taskList.replaceChildren();

  if (tasks.length === 0) {
    taskList.textContent =
      "Nenhuma tarefa encontrada com esses filtros.";
    return;
  }

  tasks.forEach(task => {
    const card = document.createElement("article");
    card.className = "task-card";

    const title = document.createElement("h3");
    title.textContent = task.title;

    const category = document.createElement("p");
    category.textContent = `Categoria: ${task.category}`;

    const priority = document.createElement("p");
    priority.textContent = `Prioridade: ${task.priority}/5`;

    const date = document.createElement("p");
    date.textContent = `Prazo: ${task.date}`;

    const statusLabels = {
      pending: "Pendente",
      in_progress: "Em andamento",
      completed: "Concluída"
    };

    const status = document.createElement("span");
    status.className =
      `status-badge ${task.status ?? "pending"}`;

    status.textContent =
      statusLabels[task.status] ?? "Pendente";

    const actions = document.createElement("div");
    actions.className = "task-actions";

    const editButton = document.createElement("button");
    editButton.textContent = "Editar";
    editButton.className = "edit-button";

    editButton.addEventListener("click", () => {
      openEditModal(task);
    });

    const deleteButton = document.createElement("button");
    deleteButton.textContent = "Excluir";
    deleteButton.className = "delete-button";

    deleteButton.addEventListener("click", () => {
      openDeleteModal(task);
    });

    actions.append(editButton, deleteButton);

    card.append(
      title,
      category,
      priority,
      date,
      status,
      actions
    );

    taskList.appendChild(card);
  });
}


// ========================================
// 7. RENDERIZAR QUADRO KANBAN
// ========================================

function renderKanban(tasks) {
  const pendingColumn =
    document.getElementById("kanban-pending");

  const inProgressColumn =
    document.getElementById("kanban-in-progress");

  const completedColumn =
    document.getElementById("kanban-completed");

  if (!pendingColumn || !inProgressColumn || !completedColumn) {
    console.error("Não foi possível encontrar as colunas do Kanban.");
    return;
  }

  pendingColumn.replaceChildren();
  inProgressColumn.replaceChildren();
  completedColumn.replaceChildren();

  const columns = {
    pending: pendingColumn,
    in_progress: inProgressColumn,
    completed: completedColumn
  };

  Object.entries(columns).forEach(([status, column]) => {
    column.dataset.status = status;
  });

  const priorityLabels = {
    1: "Muito baixa",
    2: "Baixa",
    3: "Média",
    4: "Alta",
    5: "Muito alta"
  };

  tasks.forEach(task => {
    const status = task.status || "pending";
    const column = columns[status] || pendingColumn;

    const card = document.createElement("article");
    card.classList.add("kanban-card");
    card.setAttribute("draggable", "true");
    card.dataset.id = task.id;

    const priority = Number(task.priority);

    const priorityClasses = {
      1: "priority-very-low",
      2: "priority-low",
      3: "priority-medium",
      4: "priority-high",
      5: "priority-very-high"
    };

    card.classList.add(
      priorityClasses[priority] || "priority-medium"
    );

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const formattedDueDate =
      new Date(`${task.date}T00:00:00`);

    const isOverdue =
      !Number.isNaN(formattedDueDate.getTime()) &&
      formattedDueDate < today &&
      status !== "completed";

    if (isOverdue) {
      card.classList.add("overdue-card");
    }

    const title = document.createElement("h4");
    title.textContent = task.title;

    const priorityBadge = document.createElement("span");
    priorityBadge.classList.add("priority-badge");

    priorityBadge.textContent =
      `Prioridade: ${priorityLabels[priority] || task.priority}`;

    const category = document.createElement("p");
    category.textContent = `Categoria: ${task.category}`;

    const date = document.createElement("p");

    date.textContent =
      Number.isNaN(formattedDueDate.getTime())
        ? "Data não informada"
        : `Entrega: ${formattedDueDate.toLocaleDateString("pt-BR")}`;

    if (isOverdue) {
      date.textContent += " — ATRASADA";
    }

    card.append(title, priorityBadge, category, date);

    column.appendChild(card);
  });
}


// ========================================
// 8. ARRASTAR E SOLTAR NO KANBAN
// ========================================

function setupKanbanDragAndDrop() {
  const columns = document.querySelectorAll(".kanban-tasks");

  document.addEventListener("dragstart", event => {
    const card = event.target.closest(".kanban-card");

    if (!card) return;

    event.dataTransfer.setData(
      "text/plain",
      card.dataset.id
    );

    event.dataTransfer.effectAllowed = "move";
  });

  columns.forEach(column => {
    column.addEventListener("dragover", event => {
      event.preventDefault();

      column
        .closest(".kanban-column")
        .classList.add("drag-over");
    });

    column.addEventListener("dragleave", event => {
      if (!column.contains(event.relatedTarget)) {
        column
          .closest(".kanban-column")
          .classList.remove("drag-over");
      }
    });

    column.addEventListener("drop", async event => {
      event.preventDefault();

      const columnContainer =
        column.closest(".kanban-column");

      columnContainer.classList.remove("drag-over");

      const taskId =
        event.dataTransfer.getData("text/plain");

      const newStatus = column.dataset.status;

      const task = allTasks.find(
        item => item.id === taskId
      );

      if (!task || !newStatus) return;
      if (task.status === newStatus) return;

      await updateTaskStatus(task, newStatus);
    });
  });
}


// ========================================
// 9. ATUALIZAR STATUS PELA API
// ========================================

async function updateTaskStatus(task, newStatus) {
  try {
    const updatedTask = {
      title: task.title,
      priority: task.priority,
      category: task.category,
      date: task.date,
      status: newStatus
    };

    await updateTask(task.id, updatedTask);

    // Uma atualização é suficiente
    await loadTasks();

    const statusLabels = {
      pending: "Pendente",
      in_progress: "Em andamento",
      completed: "Concluída"
    };

    showToast(
      `Tarefa movida para "${statusLabels[newStatus]}"!`,
      "success"
    );

  } catch (error) {
    console.error("Erro ao movimentar tarefa:", error);

    showToast(
      "Não foi possível mover a tarefa.",
      "error"
    );

    await loadTasks();
  }
}


// ========================================
// 10. MODAL DE EXCLUSÃO
// ========================================

function openDeleteModal(task) {
  taskToDelete = task;
  previousFocus = document.activeElement;

  document.getElementById(
    "delete-modal-description"
  ).textContent =
    `Tem certeza de que deseja excluir "${task.title}"? Essa ação não poderá ser desfeita.`;

  deleteModal.hidden = false;
  cancelDeleteButton.focus();
}

function closeDeleteModal() {
  deleteModal.hidden = true;
  taskToDelete = null;

  confirmDeleteButton.disabled = false;
  confirmDeleteButton.textContent = "Excluir tarefa";

  if (previousFocus) {
    previousFocus.focus();
  }
}

cancelDeleteButton.addEventListener(
  "click",
  closeDeleteModal
);

closeDeleteModalButton.addEventListener(
  "click",
  closeDeleteModal
);

deleteModal.addEventListener("click", event => {
  if (event.target === deleteModal) {
    closeDeleteModal();
  }
});

confirmDeleteButton.addEventListener("click", async () => {
  if (!taskToDelete || !taskToDelete.id) {
    showToast(
      "Nenhuma tarefa foi selecionada.",
      "error"
    );
    return;
  }

  const taskId = taskToDelete.id;

  confirmDeleteButton.disabled = true;
  confirmDeleteButton.textContent = "Excluindo...";

  try {
    await deleteTask(taskId);

    closeDeleteModal();

    await loadTasks();

    showToast(
      "Tarefa excluída com sucesso!",
      "success"
    );

  } catch (error) {
    confirmDeleteButton.disabled = false;
    confirmDeleteButton.textContent = "Excluir tarefa";

    showToast(
      error.message || "Não foi possível excluir a tarefa.",
      "error"
    );
  }
});


// ========================================
// 11. MODAL DE EDIÇÃO
// ========================================

function openEditModal(task) {
  previousEditFocus = document.activeElement;

  document.querySelector("#edit-id").value = task.id;
  document.querySelector("#edit-title").value = task.title;
  document.querySelector("#edit-priority").value = task.priority;
  document.querySelector("#edit-category").value = task.category;
  document.querySelector("#edit-date").value = task.date;
  document.querySelector("#edit-status").value =
    task.status ?? "pending";

  editModal.hidden = false;

  document.querySelector("#edit-title").focus();
}

function closeEditModal() {
  editModal.hidden = true;

  if (previousEditFocus) {
    previousEditFocus.focus();
  }
}

document.querySelector("#close-modal").addEventListener(
  "click",
  closeEditModal
);

document.querySelector("#cancel-edit").addEventListener(
  "click",
  closeEditModal
);


// Salvar alterações

editForm.addEventListener("submit", async event => {
  event.preventDefault();

  const id = document.querySelector("#edit-id").value;

  const updatedTask = {
    title: document.querySelector("#edit-title").value.trim(),
    priority: Number(
      document.querySelector("#edit-priority").value
    ),
    category: document.querySelector("#edit-category").value.trim(),
    date: document.querySelector("#edit-date").value,
    status: document.querySelector("#edit-status").value
  };

  try {
    await updateTask(id, updatedTask);

    closeEditModal();

    showToast(
      "Tarefa atualizada com sucesso!",
      "success"
    );

    await loadTasks();

  } catch (error) {
    showToast(error.message, "error");
  }
});


// ========================================
// 12. CRIAR NOVA TAREFA
// ========================================

taskForm.addEventListener("submit", async event => {
  event.preventDefault();

  const newTask = {
    title: document.querySelector("#title").value.trim(),
    priority: Number(
      document.querySelector("#priority").value
    ),
    category: document.querySelector("#category").value.trim(),
    date: document.querySelector("#date").value,
    status: document.querySelector("#task-status").value
  };

  const message = document.querySelector("#form-message");

  try {
    await createTask(newTask);

    taskForm.reset();

    await loadTasks();

    message.textContent = "";

    showToast(
      "Tarefa cadastrada com sucesso!",
      "success"
    );

  } catch (error) {
    showToast(error.message, "error");
  }
});


// ========================================
// 13. ACESSIBILIDADE DOS MODAIS
// ========================================

document.addEventListener("keydown", event => {
  const activeModal = !deleteModal.hidden
    ? deleteModal
    : !editModal.hidden
      ? editModal
      : null;

  if (!activeModal) return;

  if (event.key === "Escape") {
    event.preventDefault();

    if (activeModal === deleteModal) {
      closeDeleteModal();
    } else {
      closeEditModal();
    }

    return;
  }

  if (event.key === "Tab") {
    const focusableElements =
      activeModal.querySelectorAll(
        'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );

    const firstElement = focusableElements[0];
    const lastElement =
      focusableElements[focusableElements.length - 1];

    if (!firstElement || !lastElement) return;

    if (
      event.shiftKey &&
      document.activeElement === firstElement
    ) {
      event.preventDefault();
      lastElement.focus();

    } else if (
      !event.shiftKey &&
      document.activeElement === lastElement
    ) {
      event.preventDefault();
      firstElement.focus();
    }
  }
});


// ========================================
// 14. INICIALIZAÇÃO
// ========================================

loadTasks();
setupKanbanDragAndDrop();
