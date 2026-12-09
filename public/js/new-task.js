
import { createTask } from "./api.js";

const taskForm = document.querySelector("#task-form");
const formMessage = document.querySelector("#form-message");

taskForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const newTask = {
    title: document.querySelector("#title").value.trim(),
    priority: Number(document.querySelector("#priority").value),
    category: document.querySelector("#category").value.trim(),
    date: document.querySelector("#date").value,
    status: document.querySelector("#task-status").value
  };

  try {
    await createTask(newTask);

    formMessage.textContent = "Tarefa cadastrada com sucesso!";
    taskForm.reset();

    setTimeout(() => {
      window.location.href = "/tasks";
    }, 1000);
  } catch (error) {
    formMessage.textContent = "Não foi possível cadastrar a tarefa.";
    console.error(error);
  }
});
