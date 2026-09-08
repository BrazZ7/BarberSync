import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { identificar } from './lib/auth.js';
import { rotasAuth } from './routes/auth.js';
import { rotasServicos, CATEGORIAS_SERVICO } from './routes/servicos.js';
import { rotasProdutos, CATEGORIAS_PRODUTO } from './routes/produtos.js';
import { rotasBarbeiros } from './routes/barbeiros.js';
import { rotasAgendamentos, STATUS } from './routes/agendamentos.js';
import { rotasPedidos, PAGAMENTOS } from './routes/pedidos.js';
import { rotasConfig } from './routes/config.js';
import { rotasPainel } from './routes/painel.js';
import { rotasClientes } from './routes/clientes.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORTA = Number(process.env.PORT) || 4000;

app.use(cors());
app.use(express.json({ limit: '1mb' }));
app.use(identificar);

const api = express.Router();
api.get('/saude', (_req, res) => res.json({ ok: true, versao: '1.0.0' }));
api.get('/dominios', (_req, res) =>
  res.json({
    categorias_servico: CATEGORIAS_SERVICO,
    categorias_produto: CATEGORIAS_PRODUTO,
    status_agendamento: STATUS,
    pagamentos: PAGAMENTOS
  })
);
api.use('/auth', rotasAuth);
api.use('/servicos', rotasServicos);
api.use('/produtos', rotasProdutos);
api.use('/barbeiros', rotasBarbeiros);
api.use('/agendamentos', rotasAgendamentos);
api.use('/pedidos', rotasPedidos);
api.use('/config', rotasConfig);
api.use('/painel', rotasPainel);
api.use('/clientes', rotasClientes);
app.use('/api', api);

// Em producao o proprio servidor entrega o front-end ja compilado.
const dist = path.resolve(__dirname, '../../web/dist');
if (fs.existsSync(dist)) {
  app.use(express.static(dist));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(dist, 'index.html'));
  });
}

app.use('/api', (_req, res) => res.status(404).json({ erro: 'Rota nao encontrada.' }));

// Erros inesperados viram mensagem util em vez de stack trace no navegador.
app.use((err, _req, res, _next) => {
  console.error('[erro]', err);
  res.status(500).json({ erro: err?.message || 'Erro inesperado no servidor.' });
});

app.listen(PORTA, () => {
  console.log(`\n  BarberSync API rodando em http://localhost:${PORTA}/api\n`);
});
