
const API_URL = "/records";

// Busca todas as tarefas
export async function getTasks() {
  const response = await fetch(API_URL);

  if (!response.ok) {
    throw new Error("Não foi possível carregar as tarefas.");
  }

  return response.json();
}

// Cria uma nova tarefa
export async function createTask(task) {
  const response = await fetch(API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(task)
  });

  if (!response.ok) {
    throw new Error("Não foi possível criar a tarefa.");
  }

  return response.json();
}

// Atualiza uma tarefa existente
export async function updateTask(id, task) {
  const response = await fetch(`${API_URL}/${id}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(task)
  });

  if (!response.ok) {
    throw new Error("Não foi possível atualizar a tarefa.");
  }

  return response.json();
}

// Exclui uma tarefa
export async function deleteTask(id) {
  const response = await fetch(`${API_URL}/${id}`, {
    method: "DELETE"
  });

  if (!response.ok) {
    throw new Error("Não foi possível excluir a tarefa.");
  }

  return response.json();
}
