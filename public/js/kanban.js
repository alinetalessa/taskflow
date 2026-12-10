
import { getTasks, updateTask } from "./api.js";

const columns = {
  pending: document.getElementById("kanban-pending"),
  in_progress: document.getElementById("kanban-in-progress"),
  completed: document.getElementById("kanban-completed")
};

const statusLabels = {
  pending: "Pendente",
  in_progress: "Em andamento",
  completed: "Concluída"
};

const priorityLabels = {
  1: "Muito baixa",
  2: "Baixa",
  3: "Média",
  4: "Alta",
  5: "Muito alta"
};

let allTasks = [];

function showToast(message, type = "success") {
  const container = document.getElementById("toast-container");

  if (!container) {
    console.log(message);
    return;
  }

  const toast = document.createElement("div");
  toast.className = `toast ${type}`;
  toast.textContent = message;
  container.appendChild(toast);

  setTimeout(() => toast.remove(), 4000);
}

function renderKanban(tasks) {
  Object.entries(columns).forEach(([status, column]) => {
    if (!column) return;

    column.replaceChildren();
    column.dataset.status = status;
  });

  tasks.forEach(task => {
    const status = task.status || "pending";
    const column = columns[status] || columns.pending;

    if (!column) return;

    const card = document.createElement("article");
    card.className = "kanban-card";
    card.draggable = true;
    card.dataset.id = task.id;

    const title = document.createElement("h4");
    title.textContent = task.title;

    const priority = document.createElement("span");

    const priorityClasses = {
    1: "priority-very-low",
    2: "priority-low",
    3: "priority-medium",
    4: "priority-high",
    5: "priority-very-high"
    };

priority.className = `priority-badge ${priorityClasses[Number(task.priority)] || "priority-medium"}`;

priority.textContent = `Prioridade: ${priorityLabels[Number(task.priority)] || task.priority}`;
    const category = document.createElement("p");
    category.textContent = `Categoria: ${task.category}`;

const date = document.createElement("p");
const dueDate = new Date(`${task.date}T00:00:00`);

if (Number.isNaN(dueDate.getTime())) {
  date.textContent = "Data não informada";
} else {
  const formattedDate = dueDate.toLocaleDateString("pt-BR");

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const isOverdue =
    dueDate < today && status !== "completed";

  date.textContent = isOverdue
    ? `Entrega: ${formattedDate} — ATRASADA`
    : `Entrega: ${formattedDate}`;

  if (isOverdue) {
    date.classList.add("task-overdue");
  }
}

    date.textContent = Number.isNaN(dueDate.getTime())
      ? "Data não informada"
      : `Entrega: ${dueDate.toLocaleDateString("pt-BR")}`;

    card.append(title, priority, category, date);
    column.appendChild(card);
  });
}

async function loadTasks() {
  try {
    allTasks = await getTasks();
    renderKanban(allTasks);
  } catch (error) {
    console.error("Erro ao carregar tarefas:", error);
    showToast("Não foi possível carregar as tarefas.", "error");
  }
}

function setupDragAndDrop() {
  let pointerY = 0;
  let scrollAnimation = null;

  function stopAutoScroll() {
    if (scrollAnimation) {
      cancelAnimationFrame(scrollAnimation);
      scrollAnimation = null;
    }
  }

  function autoScroll() {
    const edgeSize = 120;
    const speed = 12;

    if (pointerY < edgeSize) {
      window.scrollBy(0, -speed);
    } else if (pointerY > window.innerHeight - edgeSize) {
      window.scrollBy(0, speed);
    }

    scrollAnimation = requestAnimationFrame(autoScroll);
  }

  document.addEventListener("dragstart", event => {
    const card = event.target.closest(".kanban-card");
    if (!card) return;

    event.dataTransfer.setData("text/plain", card.dataset.id);
    event.dataTransfer.effectAllowed = "move";
  });

  document.addEventListener("dragover", event => {
    pointerY = event.clientY;

    if (!scrollAnimation) {
      scrollAnimation = requestAnimationFrame(autoScroll);
    }
  });

  document.addEventListener("dragend", stopAutoScroll);
  document.addEventListener("drop", stopAutoScroll);

  Object.values(columns).forEach(column => {
    if (!column) return;

    column.addEventListener("dragover", event => {
      event.preventDefault();
      event.dataTransfer.dropEffect = "move";
      column.closest(".kanban-column")?.classList.add("drag-over");
    });

    column.addEventListener("dragleave", event => {
      if (!column.contains(event.relatedTarget)) {
        column.closest(".kanban-column")?.classList.remove("drag-over");
      }
    });

    column.addEventListener("drop", async event => {
      event.preventDefault();
      column.closest(".kanban-column")?.classList.remove("drag-over");

      const taskId = event.dataTransfer.getData("text/plain");
      const newStatus = column.dataset.status;

      const task = allTasks.find(
        item => String(item.id) === taskId
      );

      if (!task || !newStatus || (task.status || "pending") === newStatus) {
        return;
      }

      try {
        await updateTask(task.id, {
          title: task.title,
          priority: task.priority,
          category: task.category,
          date: task.date,
          status: newStatus
        });

        await loadTasks();
        showToast(`Tarefa movida para "${statusLabels[newStatus]}"!`);
      } catch (error) {
        console.error("Erro ao mover tarefa:", error);
        showToast("Não foi possível mover a tarefa.", "error");
        await loadTasks();
      }
    });
  });
}

setupDragAndDrop();
loadTasks();
