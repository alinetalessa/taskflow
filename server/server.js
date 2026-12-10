
const express = require("express");
const fs = require("node:fs/promises");
const path = require("node:path");
const crypto = require("node:crypto");

// 1. Inicialização
const app = express();
const PORT = 3000;

const ALLOWED_STATUSES = [
  "pending",
  "in_progress",
  "completed"
];

// 2. Caminhos dos arquivos
const DATA_FILE = path.join(__dirname, "data.json");
const PUBLIC_DIR = path.join(__dirname, "..", "public");

// 3. Middlewares
// 3. Middlewares

app.use(express.json());

// Rotas das páginas
app.get("/", (req, res) => {
  res.sendFile(path.join(PUBLIC_DIR, "index.html"));
});

app.get("/tasks", (req, res) => {
  res.sendFile(path.join(PUBLIC_DIR, "tasks.html"));
});

app.get("/new-task", (req, res) => {
  res.sendFile(path.join(PUBLIC_DIR, "new-task.html"));
});

app.get("/kanban", (req, res) => {
  res.sendFile(path.join(PUBLIC_DIR, "kanban.html"));
});

// Arquivos estáticos
app.use(express.static(PUBLIC_DIR));

// 4. Persistência dos dados
async function readRecords() {
  const content = await fs.readFile(DATA_FILE, "utf8");
  const records = JSON.parse(content);

  if (!Array.isArray(records)) {
    throw new Error("O arquivo data.json precisa conter um array.");
  }

  return records;
}

async function writeRecords(records) {
  const content = JSON.stringify(records, null, 2);

  await fs.writeFile(DATA_FILE, content, "utf8");
}

// 5. Validação dos registros

function validateRecord(body) {
  // 1. Verifica se o corpo recebido é um objeto válido
  if (
    body === null ||
    typeof body !== "object" ||
    Array.isArray(body)
  ) {
    return "Os dados enviados são inválidos.";
  }

  // 2. Extrai os campos
  const {
    title,
    priority,
    category,
    date,
    status = "pending"
  } = body;

  // 3. Valida o título
  if (typeof title !== "string" || !title.trim()) {
    return "O título é obrigatório.";
  }

  if (title.trim().length > 100) {
    return "O título deve ter no máximo 100 caracteres.";
  }

  // 4. Valida a prioridade
  if (
    !Number.isInteger(priority) ||
    priority < 1 ||
    priority > 5
  ) {
    return "A prioridade deve ser um número entre 1 e 5.";
  }

  // 5. Valida a categoria
  if (typeof category !== "string" || !category.trim()) {
    return "A categoria é obrigatória.";
  }

  if (category.trim().length > 50) {
    return "A categoria deve ter no máximo 50 caracteres.";
  }

  // 6. Valida a data
  if (
    typeof date !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    !Number.isFinite(Date.parse(`${date}T00:00:00Z`)) ||
    new Date(`${date}T00:00:00Z`).toISOString().slice(0, 10) !== date
  ) {
    return "Informe uma data válida no formato AAAA-MM-DD.";
  }

  // 7. Valida o status
  if (!ALLOWED_STATUSES.includes(status)) {
    return "Status inválido.";
  }

  return null;
}


// 7. GET - Listar registros
app.get("/records", async (req, res) => {
  const records = await readRecords();

  res.status(200).json(records);
});

// 8. POST - Criar registro
app.post("/records", async (req, res) => {
  const error = validateRecord(req.body);

  if (error) {
    return res.status(400).json({ error });
  }

  const records = await readRecords();

  const newRecord = {
        id: crypto.randomUUID(),
        title: req.body.title.trim(),
        priority: req.body.priority,
        category: req.body.category.trim(),
        date: req.body.date,
        status: req.body.status ?? "pending",
        createdAt: new Date().toISOString()
    };

  records.push(newRecord);
  await writeRecords(records);

  res.status(201).json(newRecord);
});

// 9. PUT - Atualizar registro
app.put("/records/:id", async (req, res) => {
  const error = validateRecord(req.body);

  if (error) {
    return res.status(400).json({
      error
    });
  }

  const records = await readRecords();

  const index = records.findIndex(
    record => record.id === req.params.id
  );

  if (index === -1) {
    return res.status(404).json({
      error: "Registro não encontrado."
    });
  }

    const updatedRecord = {
      id: records[index].id,
      title: req.body.title.trim(),
      priority: req.body.priority,
      category: req.body.category.trim(),
      date: req.body.date,
      status: req.body.status ?? "pending",
      createdAt: records[index].createdAt ?? new Date().toISOString()
    };

  records[index] = updatedRecord;

  await writeRecords(records);

  res.status(200).json(updatedRecord);
});

// 10. DELETE - Excluir registro
// 10. DELETE - Excluir registro
app.delete("/records/:id", async (req, res) => {
  try {
    const { id } = req.params;

    if (!id || !id.trim()) {
      return res.status(400).json({
        error: "ID da tarefa não informado."
      });
    }

    const records = await readRecords();

    const index = records.findIndex(
      record => record.id === id
    );

    if (index === -1) {
      return res.status(404).json({
        error: "Registro não encontrado."
      });
    }

    const [deletedRecord] = records.splice(index, 1);

    await writeRecords(records);

    return res.status(200).json({
      message: "Registro excluído com sucesso.",
      deletedRecord
    });

  } catch (error) {
    console.error("Erro ao excluir registro:", error);

    return res.status(500).json({
      error: "Não foi possível excluir a tarefa."
    });
  }
});
// 11. Tratamento centralizado de erros
app.use((err, req, res, next) => {
  console.error(err);

  if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
    return res.status(400).json({
      error: "O JSON enviado é inválido."
    });
  }

  res.status(500).json({
    error: "Erro interno do servidor."
  });
});


// 12. Inicialização do servidor
app.listen(PORT, () => {
  console.log(`Servidor rodando em http://localhost:${PORT}`);
});
