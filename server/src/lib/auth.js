import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { db } from './db.js';

const SEGREDO = process.env.JWT_SECRET || 'barbersync-dev-secret-troque-em-producao';
const EXPIRA = '30d';

export function hashSenha(senha) {
  return bcrypt.hashSync(senha, 10);
}

export function conferirSenha(senha, hash) {
  return bcrypt.compareSync(senha, hash);
}

export function gerarToken(user) {
  return jwt.sign({ id: user.id, papel: user.papel }, SEGREDO, { expiresIn: EXPIRA });
}

export function usuarioPublico(user) {
  if (!user) return null;
  const barbeiro = db.prepare('SELECT id, nome, cor, foto FROM barbeiros WHERE user_id = ?').get(user.id);
  return {
    id: user.id,
    nome: user.nome,
    email: user.email,
    telefone: user.telefone,
    papel: user.papel,
    pontos: user.pontos,
    barbeiro_id: barbeiro?.id ?? null
  };
}

/** Le o token (se houver) e anexa req.user. Nunca bloqueia. */
export function identificar(req, _res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (token) {
    try {
      const payload = jwt.verify(token, SEGREDO);
      req.user = db.prepare('SELECT * FROM users WHERE id = ? AND ativo = 1').get(payload.id) || null;
    } catch {
      req.user = null;
    }
  }
  next();
}

/** Exige login; opcionalmente exige um dos papeis informados. */
export function exigir(...papeis) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ erro: 'Faca login para continuar.' });
    if (papeis.length && !papeis.includes(req.user.papel)) {
      return res.status(403).json({ erro: 'Voce nao tem permissao para esta acao.' });
    }
    next();
  };
}

/** Atalho: ADMIN ou BARBEIRO (area de gestao). */
export const exigirGestao = exigir('ADMIN', 'BARBEIRO');
