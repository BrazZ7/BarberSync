import { Router } from 'express';
import { z } from 'zod';
import { db } from '../lib/db.js';
import { conferirSenha, exigir, gerarToken, hashSenha, usuarioPublico } from '../lib/auth.js';

export const rotasAuth = Router();

const soDigitos = (s) => String(s || '').replace(/\D/g, '');

const cadastroSchema = z.object({
  nome: z.string().trim().min(2, 'Informe seu nome completo.'),
  telefone: z.string().trim().min(10, 'Telefone invalido.'),
  email: z.string().trim().email('E-mail invalido.').optional().or(z.literal('')),
  senha: z.string().min(4, 'A senha precisa ter ao menos 4 caracteres.')
});

rotasAuth.post('/cadastrar', (req, res) => {
  const dados = cadastroSchema.safeParse(req.body);
  if (!dados.success) return res.status(400).json({ erro: dados.error.issues[0].message });

  const telefone = soDigitos(dados.data.telefone);
  if (db.prepare('SELECT 1 FROM users WHERE telefone = ?').get(telefone)) {
    return res.status(409).json({ erro: 'Ja existe uma conta com este telefone. Tente entrar.' });
  }
  const email = dados.data.email || null;
  if (email && db.prepare('SELECT 1 FROM users WHERE email = ?').get(email)) {
    return res.status(409).json({ erro: 'Este e-mail ja esta em uso.' });
  }

  const info = db
    .prepare('INSERT INTO users (nome, email, telefone, senha_hash, papel) VALUES (?, ?, ?, ?, ?)')
    .run(dados.data.nome, email, telefone, hashSenha(dados.data.senha), 'CLIENTE');

  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(info.lastInsertRowid);
  res.status(201).json({ token: gerarToken(user), usuario: usuarioPublico(user) });
});

rotasAuth.post('/entrar', (req, res) => {
  const identificador = String(req.body?.identificador || '').trim();
  const senha = String(req.body?.senha || '');
  if (!identificador || !senha) return res.status(400).json({ erro: 'Informe telefone/e-mail e senha.' });

  const user =
    db.prepare('SELECT * FROM users WHERE telefone = ?').get(soDigitos(identificador)) ||
    db.prepare('SELECT * FROM users WHERE lower(email) = lower(?)').get(identificador);

  if (!user || !user.ativo || !conferirSenha(senha, user.senha_hash)) {
    return res.status(401).json({ erro: 'Telefone/e-mail ou senha incorretos.' });
  }
  res.json({ token: gerarToken(user), usuario: usuarioPublico(user) });
});

rotasAuth.get('/eu', exigir(), (req, res) => {
  res.json({ usuario: usuarioPublico(req.user) });
});

rotasAuth.put('/eu', exigir(), (req, res) => {
  const { nome, email, telefone, senha } = req.body || {};
  const atual = req.user;
  const novoTelefone = telefone ? soDigitos(telefone) : atual.telefone;

  if (novoTelefone !== atual.telefone && db.prepare('SELECT 1 FROM users WHERE telefone = ?').get(novoTelefone)) {
    return res.status(409).json({ erro: 'Telefone ja utilizado por outra conta.' });
  }
  db.prepare('UPDATE users SET nome = ?, email = ?, telefone = ?, senha_hash = ? WHERE id = ?').run(
    nome?.trim() || atual.nome,
    email?.trim() || atual.email,
    novoTelefone,
    senha ? hashSenha(senha) : atual.senha_hash,
    atual.id
  );
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(atual.id);
  res.json({ usuario: usuarioPublico(user) });
});
