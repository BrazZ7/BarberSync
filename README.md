# 💈 BarberSync

Sistema completo de gestão para barbearias. Duas experiências no mesmo app:

- **Cliente** — agenda o horário, escolhe o corte e o barbeiro, reserva uma cortesia
  para consumir na chegada e compra produtos de beleza. Tudo em poucos toques.
- **Barbearia** — controla agenda, serviços, preços, equipe, estoque, vendas e
  relatórios. Tudo personalizável, sem depender de programador.

---

## Começando

```bash
npm install      # instala as dependências
npm run seed     # cria o banco com dados de exemplo
npm run dev      # sobe API (:4000) e interface (:5173)
```

Abra <http://localhost:5173>.

Para rodar em modo produção (a API passa a servir a interface já compilada):

```bash
npm start        # compila o front e sobe tudo em http://localhost:4000
```

### Acessos de demonstração

| Perfil   | Telefone      | Senha         |
|----------|---------------|---------------|
| Dono     | 11999990000   | `admin123`    |
| Barbeiro | 11988880002   | `barbeiro123` |
| Cliente  | 11977770000   | `cliente123`  |

---

## O que o cliente faz

| Tela | O que resolve |
|------|---------------|
| **Início** | Cortes em destaque, equipe, vitrine da loja e horário de funcionamento. |
| **Agendar** | Assistente de 5 passos: serviço → profissional → data e hora → cortesia → confirmação. Só mostra horários realmente livres. |
| **Loja** | Pomadas, shampoos, perfumes e acessórios, com carrinho e retirada no balcão. |
| **Meus agendamentos** | Próximos horários, histórico, cancelamento e avaliação com estrelas. |
| **Perfil** | Dados pessoais e pontos de fidelidade. |

O rascunho do agendamento fica guardado: quem entra na conta no meio do caminho
volta exatamente para a tela de confirmação.

## O que a barbearia controla

| Tela | O que resolve |
|------|---------------|
| **Painel** | Faturamento do período, ticket médio, agenda do dia, ranking de serviços e produtos, comissão por barbeiro e alerta de estoque. |
| **Agenda** | Visão do dia por barbeiro, encaixe manual, início/conclusão do atendimento (que já lança no caixa) e bloqueio de horários para folgas e feriados. |
| **Serviços** | Cadastro de cortes com nome, descrição, categoria, duração, preço, ícone e destaque. |
| **Produtos** | Estoque com entrada/saída rastreada, custo, margem, estoque mínimo e marcação de item como cortesia. |
| **Vendas** | PDV de balcão, histórico de pedidos e controle de retirada. |
| **Barbeiros** | Equipe, serviços que cada um executa (com preço e duração próprios), expediente semanal e comissão. |
| **Clientes** | Histórico de visitas, quanto já gastou, pontos e anotações do barbeiro. |
| **Ajustes** | Identidade da barbearia, horário de funcionamento e as regras da agenda. |

### Regras que o dono define em Ajustes

- **Intervalo entre horários** — de quanto em quanto tempo a agenda abre uma vaga.
- **Folga entre cortes** — minutos de respiro entre um atendimento e o próximo.
- **Antecedência mínima** — impede agendamento em cima da hora.
- **Janela da agenda** — até quantos dias à frente o cliente pode marcar.
- **Cancelamento livre** — até quantas horas antes o cliente cancela sozinho.
- **Cortesias grátis** — quantos itens de preço zero cabem em cada atendimento.
- **Fidelidade** — quantos pontos cada real gasto rende.

---

## Como a agenda calcula os horários

O motor em [`server/src/lib/agenda.js`](server/src/lib/agenda.js) monta os horários
livres a partir do expediente do barbeiro no dia da semana (com queda para o horário
padrão da casa) e vai descontando, nesta ordem:

1. a pausa de almoço do dia;
2. os atendimentos já marcados;
3. folgas, feriados e bloqueios pontuais;
4. a folga técnica configurada entre um corte e outro;
5. a antecedência mínima, quando a data é hoje.

A duração usada é a do serviço — ou a duração própria daquele barbeiro, se ele tiver
uma. O horário é revalidado no momento de gravar, então duas pessoas não conseguem
fechar a mesma vaga.

## Cortesias

Qualquer produto pode virar cortesia (tela **Produtos**). Ao agendar, o cliente escolhe
o que quer tomar quando chegar: a bebida é **reservada no estoque na hora** e devolvida
automaticamente se o agendamento for cancelado. Itens com preço de cortesia zero são
grátis até o limite configurado; os demais entram na conta e são lançados junto com o
atendimento quando o barbeiro conclui o serviço.

## Serviços e valores de referência

A carga inicial traz 22 serviços com preços de referência do mercado brasileiro —
corte social, degradê (low/mid/high), undercut, navalhado, infantil, barba terapia,
combos, química (platinado, luzes, relaxamento), sobrancelha e limpeza de pele — além
de 26 produtos entre bebidas, pomadas, cremes, shampoos, perfumes e acessórios.

**Tudo é ponto de partida.** Nome, preço, duração, categoria e ícone são editáveis pela
interface, e cada barbeiro pode ter preço e duração próprios para o mesmo serviço.

---

## Arquitetura

```
server/                 API Express + SQLite (better-sqlite3)
  src/lib/db.js         schema, migrações e configurações da barbearia
  src/lib/agenda.js     motor de disponibilidade de horários
  src/lib/auth.js       autenticação JWT e controle de papéis
  src/lib/time.js       datas em horário local, sem armadilha de fuso
  src/routes/           auth, serviços, produtos, barbeiros, agendamentos,
                        pedidos, config, painel e clientes
  src/seed.js           carga inicial com dados de referência

web/                    React + TypeScript + Vite + Tailwind
  src/lib/              cliente HTTP, contextos de sessão e carrinho, tipos
  src/componentes/      kit de interface e os dois layouts (cliente e gestão)
  src/paginas/cliente/  Início, Agendar, Loja, Meus agendamentos, Perfil, Entrar
  src/paginas/gestao/   Painel, Agenda, Serviços, Produtos, Vendas, Barbeiros,
                        Clientes e Ajustes
```

O banco é um arquivo em `server/data/barbersync.db` — não há serviço externo para
configurar. Para começar do zero, apague o arquivo e rode `npm run seed`.

### Papéis de acesso

- **ADMIN** — acesso total, incluindo Ajustes e cadastro de barbeiros.
- **BARBEIRO** — agenda, serviços, produtos, vendas e clientes; edita o próprio perfil.
- **CLIENTE** — apenas a parte pública do app.

### API

Base `/api`. Principais rotas:

| Método | Rota | Para quê |
|--------|------|----------|
| `POST` | `/auth/entrar`, `/auth/cadastrar` | sessão do usuário |
| `GET` | `/servicos`, `/produtos`, `/barbeiros` | catálogo público |
| `GET` | `/agendamentos/disponibilidade` | horários livres de um dia |
| `GET` | `/agendamentos/calendario` | vagas por dia, para o calendário |
| `POST` | `/agendamentos` | criar agendamento (cliente ou balcão) |
| `PATCH` | `/agendamentos/:id/status` | iniciar, concluir, cancelar, marcar falta |
| `POST` | `/pedidos` | venda na loja ou no balcão |
| `POST` | `/produtos/:id/estoque` | entrada e saída de estoque |
| `GET` | `/painel/resumo` | indicadores da gestão |
| `PUT` | `/config`, `/config/expediente` | regras e horário de funcionamento |

Em produção defina `JWT_SECRET` (e, se quiser, `PORT` e `DB_FILE`).
