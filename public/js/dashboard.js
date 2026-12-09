
import { getTasks } from "./api.js";

// ========================================
// 1. CARREGAR DASHBOARD
// ========================================

async function loadDashboard() {
  try {
    const tasks = await getTasks();

    // Indicadores
    document.querySelector("#total-tasks").textContent =
      tasks.length;

    const highPriorityTasks = tasks.filter(
      task => Number(task.priority) >= 4
    );

    document.querySelector("#high-priority").textContent =
      highPriorityTasks.length;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const overdueTasks = tasks.filter(task => {
      if (!task.date || task.status === "completed") {
        return false;
      }

      const taskDate = new Date(`${task.date}T00:00:00`);

      return !Number.isNaN(taskDate.getTime()) &&
        taskDate < today;
    });

    document.querySelector("#overdue-tasks").textContent =
      overdueTasks.length;

    // Quadro Kanban
    renderKanban(tasks);

  } catch (error) {
    console.error("Erro ao carregar o Dashboard:", error);

    document.querySelector("#total-tasks").textContent = "—";
    document.querySelector("#high-priority").textContent = "—";
    document.querySelector("#overdue-tasks").textContent = "—";
  }
}


// ========================================
// 2. RENDERIZAR QUADRO KANBAN
// ========================================

function renderKanban(tasks) {
  const columns = {
    pending: document.getElementById("kanban-pending"),
    in_progress: document.getElementById("kanban-in-progress"),
    completed: document.getElementById("kanban-completed")
  };

  if (Object.values(columns).some(column => !column)) {
    console.error("Colunas do Kanban não encontradas.");
    return;
  }

  // Limpar colunas
  Object.values(columns).forEach(column => {
    column.replaceChildren();
  });

  const priorityLabels = {
    1: "Muito baixa",
    2: "Baixa",
    3: "Média",
    4: "Alta",
    5: "Muito alta"
  };

  const priorityClasses = {
    1: "priority-very-low",
    2: "priority-low",
    3: "priority-medium",
    4: "priority-high",
    5: "priority-very-high"
  };

  tasks.forEach(task => {
    const status = task.status || "pending";
    const column = columns[status] || columns.pending;

    const card = document.createElement("article");
    card.className = "kanban-card";

    const priority = Number(task.priority);

    card.classList.add(
      priorityClasses[priority] || "priority-medium"
    );

    // Título
    const title = document.createElement("h4");
    title.textContent = task.title;

    // Prioridade
    const priorityBadge = document.createElement("span");
    priorityBadge.className = "priority-badge";
    priorityBadge.textContent =
      `Prioridade: ${priorityLabels[priority] || task.priority}`;

    // Categoria
    const category = document.createElement("p");
    category.textContent = `Categoria: ${task.category}`;

    // Data
    const date = document.createElement("p");

    const taskDate = task.date
      ? new Date(`${task.date}T00:00:00`)
      : null;

    if (taskDate && !Number.isNaN(taskDate.getTime())) {
      date.textContent =
        `Entrega: ${taskDate.toLocaleDateString("pt-BR")}`;
    } else {
      date.textContent = "Data não informada";
    }

    // Verificar atraso
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const isOverdue =
      taskDate &&
      !Number.isNaN(taskDate.getTime()) &&
      taskDate < today &&
      status !== "completed";

    if (isOverdue) {
      card.classList.add("overdue-card");
      date.textContent += " — ATRASADA";
    }

    card.append(title, priorityBadge, category, date);

    column.appendChild(card);
  });

  // Mensagem para colunas vazias
  Object.values(columns).forEach(column => {
    if (column.children.length === 0) {
      const emptyMessage = document.createElement("p");
      emptyMessage.textContent = "Nenhuma tarefa nesta coluna.";
      emptyMessage.className = "empty-kanban";
      column.appendChild(emptyMessage);
    }
  });
}


// ========================================
// 3. INICIALIZAÇÃO
// ========================================

loadDashboard();
