const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: "*" },
});

// Rota HTTP POST para receber dados da Maquete (C++) com Validação de Erros
app.post("/api/maquete", (req, res) => {
  try {
    const { hospital_id, pessoasAguardando, tempoEsperaMin } = req.body;

    // 1. Validação: Verifica se os campos obrigatórios foram enviados
    if (
      !hospital_id ||
      pessoasAguardando === undefined ||
      tempoEsperaMin === undefined
    ) {
      return res.status(400).json({
        sucesso: false,
        mensagem:
          "Dados inválidos. Certifique-se de enviar 'hospital_id', 'pessoasAguardando' e 'tempoEsperaMin'.",
      });
    }

    // 2. Validação de Tipo: Garante que os valores numéricos são válidos
    if (
      typeof pessoasAguardando !== "number" ||
      typeof tempoEsperaMin !== "number"
    ) {
      return res.status(400).json({
        sucesso: false,
        mensagem:
          "Os campos 'pessoasAguardando' e 'tempoEsperaMin' devem ser números.",
      });
    }

    console.log(
      `[C++ Maquete] Dados recebidos -> Hospital: ${hospital_id} | Fila: ${pessoasAguardando} | Espera: ${tempoEsperaMin}min`,
    );

    // 3. Emite evento em tempo real para os navegadores conectados via Socket.io
    io.emit("atualizacao-maquete", {
      hospital_id,
      pessoasAguardando,
      tempoEsperaMin,
    });

    return res.status(200).json({
      sucesso: true,
      status: "sucesso",
      mensagem: "Dados processados e transmitidos com sucesso!",
    });
  } catch (erro) {
    // Tratamento caso ocorra algum erro inesperado no servidor
    console.error("[Erro no Servidor /api/maquete]:", erro);
    return res.status(500).json({
      sucesso: false,
      mensagem: "Erro interno no servidor ao processar os dados da maquete.",
    });
  }
});

// Inicializando o servidor HTTP (utilizando a variável 'server' do http.createServer)
const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(
    `Servidor intermediário rodando profissionalmente na porta ${PORT}`,
  );
});
