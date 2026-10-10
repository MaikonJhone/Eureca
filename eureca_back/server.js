const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: "*" }
});

// Rota HTTP POST para receber dados da Maquete (C++)
app.post('/api/maquete', (req, res) => {
  const { hospital_id, pessoasAguardando, tempoEsperaMin } = req.body;

  console.log(`[C++ Maquete] Dados recebidos -> Hospital: ${hospital_id} | Fila: ${pessoasAguardando} | Espera: ${tempoEsperaMin}min`);

  // Emite evento em tempo real para os navegadores conectados
  io.emit('atualizacao-maquete', {
    hospital_id,
    pessoasAguardando,
    tempoEsperaMin
  });

  return res.status(200).json({ status: 'sucesso' });
});

server.listen(3000, () => {
  console.log('Servidor intermediário rodando na porta 3000');
});