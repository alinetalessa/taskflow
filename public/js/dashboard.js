
import { getTasks } from "./api.js";

async function loadDashboard() {
  try {
    const tasks = await getTasks();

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

  } catch (error) {
    console.error("Erro ao carregar o Dashboard:", error);

    document.querySelector("#total-tasks").textContent = "—";
    document.querySelector("#high-priority").textContent = "—";
    document.querySelector("#overdue-tasks").textContent = "—";
  }
}

loadDashboard();
