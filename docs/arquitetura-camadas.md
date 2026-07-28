# Arquitetura em camadas — Guia para o time

Este guia explica como o projeto está organizado, **como cada camada conversa com a outra** e **por que** fazemos assim — sem quebrar princípios do SOLID.

Usamos o endpoint `POST /users` (cadastro de usuário) como exemplo em todo o documento.

---

## Como ler este guia

Leia nesta ordem:

1. **Mapa mental** — visão geral em 2 minutos
2. **Fluxo passo a passo** — o que acontece quando alguém chama a API
3. **As camadas** — o que cada uma faz (e o que **não** faz)
4. **SOLID no projeto** — os princípios aplicados ao código real
5. **Função, classe ou interface?** — quando usar cada um
6. **Como as dependências são montadas** — quem instancia quem
7. **Repositório e banco de dados** — persistência real e testes
8. **Referência rápida** — tabelas e mapa de arquivos

---

## Mapa mental

Uma requisição HTTP passa por camadas. Cada uma tem **uma responsabilidade** e fala com a de baixo por um **contrato** (interface), não por implementação concreta.

```text
Cliente HTTP
    │
    ▼
┌─────────────────┐
│  App + Routes   │  Configura o servidor e mapeia URLs
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│   Controller    │  Valida HTTP e traduz respostas
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│   Use Case      │  Regras de negócio
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│   Repository    │  Persistência e acesso a dados
└────────┬────────┘
         │
         ▼
    PostgreSQL
```

### Quem conhece quem?

Esta tabela é a chave para entender o isolamento entre camadas:

| Camada | Conhece | Não conhece |
| ------ | ------- | ----------- |
| Controller | HTTP, Zod, factory, erros de domínio | Prisma, PostgreSQL, regras de negócio |
| Use Case | Interface `UsersRepository`, erros de domínio | HTTP, Prisma, PostgreSQL |
| Repository (Prisma) | Prisma Client, PostgreSQL | HTTP, Fastify |
| Factory | Classes concretas (`PrismaUsersRepository`) | — monta tudo na borda da app |

**Regra de ouro:** o use case é o centro. Ele só depende de **abstrações** (interface). Quem escolhe a implementação concreta (Prisma, In-Memory) fica **fora** dele.

---

## Fluxo passo a passo: `POST /users`

Quando alguém envia `{ name, email, password }` para `POST /users`:

| Passo | Onde | O que acontece |
| ----- | ---- | -------------- |
| 1 | `routes.ts` | Fastify encaminha para a função `register` |
| 2 | `register.ts` (controller) | Zod valida o body |
| 3 | `make-register-use-case.ts` (factory) | Monta `RegisterUseCase` + `PrismaUsersRepository` |
| 4 | `register.ts` (use case) | Faz hash da senha, verifica email duplicado, cria usuário |
| 5 | `prisma-users-repository.ts` | Traduz chamadas em SQL via Prisma |
| 6 | PostgreSQL | Dados persistidos |
| 7 | Controller | Retorna `201` (sucesso) ou `409` (email duplicado) |

```text
POST /users  { name, email, password }
       │
       ▼
┌──────────────────────────────────────────────┐
│  Controller (função register)              │
│  • Zod valida o body                         │
│  • makeRegisterUseCase()                     │
│  • .execute({ name, email, password })       │
└──────────────────────┬───────────────────────┘
                       │ dados tipados (sem HTTP)
                       ▼
┌──────────────────────────────────────────────┐
│  Use Case (classe RegisterUseCase)           │
│  • hash(password)                            │
│  • usersRepository.findByEmail(email)        │
│  • usersRepository.create({...})             │
└──────────────────────┬───────────────────────┘
                       │ interface UsersRepository
                       ▼
┌──────────────────────────────────────────────┐
│  Repository (classe PrismaUsersRepository)   │
│  • prisma.user.findUnique(...)               │
│  • prisma.user.create(...)                   │
└──────────────────────┬───────────────────────┘
                       ▼
                  PostgreSQL
```

---

## As camadas

### 1. App (`src/app.ts`)

Cria e configura o Fastify. Registra rotas e tratamento global de erros.

O app **não** conhece regras de negócio.

---

### 2. Routes (`src/http/routes.ts`)

Liga URL + método HTTP a um handler (controller).

```ts
export async function appRoutes(app: FastifyInstance) {
  app.post('/users', register)
}
```

**Forma:** função — sem estado, só registra endpoints.

---

### 3. Controller (`src/http/controllers/register.ts`)

Porta de entrada HTTP. Três trabalhos:

1. Validar formato dos dados (Zod)
2. Delegar para o use case
3. Traduzir resultado/erro em status HTTP

```ts
export async function register(request: FastifyRequest, reply: FastifyReply) {
  const { name, email, password } = registerSchemaBody.parse(request.body)

  try {
    const registerUseCase = makeRegisterUseCase()
    await registerUseCase.execute({ name, email, password })
  } catch (error) {
    if (error instanceof UserAlreadyExistsError) {
      return reply.status(409).send({ message: error.message })
    }
    return reply.status(500).send({ message: 'Internal server error' })
  }

  return reply.status(201).send()
}
```

| Faz | Não faz |
| --- | ------- |
| Valida body com Zod | Hash de senha |
| Chama o use case | Acessa o banco |
| Traduz erro → HTTP 409/500 | Verifica email duplicado |

**Forma:** função — o Fastify espera `(request, reply) => {}`, sem estado.

---

### 4. Use Case (`src/use-case/register.ts`)

Coração da aplicação. Contém a **regra de negócio** de cadastrar usuário.

```ts
export class RegisterUseCase {
  private usersRepository: UsersRepository

  constructor(usersRepository: UsersRepository) {
    this.usersRepository = usersRepository
  }

  async execute({ name, email, password }: RegisterUseCaseProps) {
    const password_hash = await hash(password, 6)

    const userWithSameEmail = await this.usersRepository.findByEmail(email)
    if (userWithSameEmail) {
      throw new UserAlreadyExistsError()
    }

    const user = await this.usersRepository.create({
      name,
      email,
      password_hash,
    })
    return { user }
  }
}
```

| Faz | Não faz |
| --- | ------- |
| Hash da senha | Conhecer HTTP |
| Verificar email duplicado | Importar Prisma |
| Criar usuário via repositório | Saber se dados vêm de POST ou de teste |

**Forma:** classe — guarda dependência injetada (`usersRepository`) e expõe `execute()`.

O use case importa apenas a **interface**:

```ts
import type { UsersRepository } from '@/repositories/users-repository.js'
```

Note o `import type` — ele nem gera código JavaScript. É só contrato.

---

### 5. Repository (`src/repositories/`)

Camada de **acesso a dados**. Abstrai como dados são salvos e consultados.

#### Interface — o contrato

```ts
// src/repositories/users-repository.ts
export interface UsersRepository {
  findByEmail(email: string): Promise<User | null>
  create(data: Prisma.UserCreateInput): Promise<User>
}
```

A interface diz **o quê** o use case pode pedir. Não diz **como** é feito.

#### Implementação Prisma — produção

```ts
// src/repositories/prisma/prisma-users-repository.ts
export class PrismaUsersRepository implements UsersRepository {
  async findByEmail(email: string) {
    return prisma.user.findUnique({ where: { email } })
  }

  async create(data: Prisma.UserCreateInput) {
    return prisma.user.create({ data })
  }
}
```

Quando o use case chama `create()`, o Prisma executa um `INSERT` no PostgreSQL. O use case não sabe disso.

O Prisma Client (`src/lib/prisma.ts`) conecta ao banco via `DATABASE_URL`. Só a camada de infra/repositório usa esse arquivo.

#### Implementação In-Memory — testes

```ts
// src/repositories/in-memory/in-memory-users-repository.ts
export class InMemoryUsersRepository implements UsersRepository {
  private users: User[] = []

  async findByEmail(email: string) {
    return this.users.find((u) => u.email === email) ?? null
  }

  async create(data: Prisma.UserCreateInput) {
    const user = { id: randomUUID(), ...data, created_at: new Date() }
    this.users.push(user)
    return user
  }
}
```

Mesma interface, destino diferente: array na RAM em vez de PostgreSQL. Usada **só em testes**.

---

### 6. Erros de domínio (`src/use-case/errors/`)

Erros de **negócio**, tipados, sem conceito HTTP.

```ts
export class UserAlreadyExistsError extends Error {
  constructor() {
    super('User already exists')
  }
}
```

**Fluxo:**

- Use case **lança** `UserAlreadyExistsError` (linguagem de negócio)
- Controller **captura** com `instanceof` e responde `409 Conflict`

O use case nunca retorna `reply.status(409)` — isso seria misturar HTTP com regra de negócio.

---

## SOLID no projeto

Cada princípio, com exemplo do `POST /users`:

### S — Single Responsibility (responsabilidade única)

Cada camada faz **uma coisa**:

| Camada | Responsabilidade |
| ------ | ---------------- |
| Controller | Traduzir HTTP ↔ aplicação |
| Use Case | Regra de negócio de cadastro |
| Repository | Persistir e buscar dados |
| Factory | Montar dependências |

Se o controller fizesse hash de senha **e** validasse HTTP **e** salvasse no banco, violaria o S.

### O — Open/Closed (aberto para extensão, fechado para modificação)

Para trocar PostgreSQL por outro banco, criamos **nova implementação** de `UsersRepository` — o `RegisterUseCase` **não muda**.

```text
UsersRepository (interface)
    ├── PrismaUsersRepository    ← produção
    └── InMemoryUsersRepository  ← testes
```

### L — Liskov Substitution (substituição de Liskov)

Qualquer implementação de `UsersRepository` pode ser injetada no use case. O `RegisterUseCase` funciona igual com Prisma ou In-Memory — desde que cumpra o contrato.

### I — Interface Segregation (segregação de interface)

A interface `UsersRepository` expõe só o que o use case precisa (`findByEmail`, `create`). Não forçamos o use case a depender de métodos que não usa.

### D — Dependency Inversion (inversão de dependência)

O princípio mais importante neste projeto.

**Sem inversão (errado):**

```ts
// use case acoplado ao Prisma — NÃO fazemos isso
class RegisterUseCase {
  async execute() {
    const repo = new PrismaUsersRepository() // depende de implementação concreta
  }
}
```

**Com inversão (como está hoje):**

```ts
// use case depende da abstração
class RegisterUseCase {
  constructor(private usersRepository: UsersRepository) {}
}
```

Quem conhece o Prisma é a **factory**, na borda da aplicação:

```ts
// src/use-case/factories/make-register-use-case.ts
export function makeRegisterUseCase() {
  const usersRepository = new PrismaUsersRepository()
  return new RegisterUseCase(usersRepository)
}
```

| Sem inversão | Com inversão |
| ------------ | ------------ |
| Use case importa Prisma | Use case importa interface |
| Difícil testar sem banco | Testes usam In-Memory |
| Trocar banco = mudar use case | Trocar banco = nova implementação do repo |

---

## Função, classe ou interface?

| Onde | Forma | Por quê |
| ---- | ----- | ------- |
| Controller (`register`) | **Função** | Handler HTTP sem estado; Fastify espera função |
| Routes (`appRoutes`) | **Função** | Só registra endpoints |
| Factory (`makeRegisterUseCase`) | **Função** | Monta e retorna objeto pronto |
| Use Case (`RegisterUseCase`) | **Classe** | Guarda dependência injetada + método `execute()` |
| Repository | **Classe** | Implementa interface; In-Memory guarda estado (`users[]`) |
| `UsersRepository` | **Interface** | Contrato entre camadas |
| `UserAlreadyExistsError` | **Classe** | Permite `instanceof` no controller |

### Regra prática

- **Função** → entrada/saída sem estado (HTTP, rotas, factories)
- **Classe** → objeto com dependências injetadas e comportamento
- **Interface** → contrato que conecta camadas sem acoplamento

### Por que repositório é classe e não função?

Tecnicamente poderia ser função factory que retorna um objeto. Usamos classe porque:

1. `InMemoryUsersRepository` **precisa** guardar estado (`private users: User[]`)
2. Mantém o mesmo padrão do use case (classe + construtor)
3. `implements UsersRepository` deixa o contrato explícito no código

---

## Como as dependências são montadas

Esta é a parte que mais confunde no início. Resumindo em uma frase:

> **Quem usa** depende de abstração. **Quem monta** escolhe a implementação concreta.**

### Cadeia de instanciação

```text
Controller
    └── chama makeRegisterUseCase()          ← factory (função)
            └── new PrismaUsersRepository()  ← implementação concreta
            └── new RegisterUseCase(repo)    ← recebe via construtor
```

### Por que o construtor?

O construtor recebe `UsersRepository` e guarda em `this.usersRepository`. Assim o `execute()` **usa** o repositório sem saber **qual** implementação está por trás.

Sem construtor, o use case faria `new PrismaUsersRepository()` internamente — acoplando regra de negócio ao banco.

### Onde cada um monta as peças

| Contexto | Quem monta | Repositório usado |
| -------- | ---------- | ----------------- |
| API (`POST /users`) | Factory `makeRegisterUseCase()` | `PrismaUsersRepository` → PostgreSQL |
| Teste (`register.spec.ts`) | O próprio teste no `beforeEach` | `InMemoryUsersRepository` → array na RAM |

```ts
// Produção — factory
const registerUseCase = makeRegisterUseCase()

// Teste — montagem manual
usersRepository = new InMemoryUsersRepository()
registerUseCase = new RegisterUseCase(usersRepository)
```

O `RegisterUseCase` é **o mesmo** nos dois casos. Só muda quem injeta o repositório.

---

## Repositório: banco real e testes

### Produção — dados no PostgreSQL

```text
RegisterUseCase.execute()
       │
       │  usersRepository.findByEmail(email)
       │  usersRepository.create({ name, email, password_hash })
       ▼
PrismaUsersRepository
       │
       │  prisma.user.findUnique(...)
       │  prisma.user.create(...)
       ▼
Prisma Client (src/lib/prisma.ts)
       │
       │  DATABASE_URL
       ▼
PostgreSQL
```

### Testes — dados na memória

Os testes em `register.spec.ts` validam **regra de negócio** sem banco nem HTTP:

```ts
describe('Register Use Case', () => {
  beforeEach(() => {
    usersRepository = new InMemoryUsersRepository()
    registerUseCase = new RegisterUseCase(usersRepository)
  })

  it('should hash user password upon registration', async () => {
    const { user } = await registerUseCase.execute({
      name: 'John Doe',
      email: 'john.doe@example.com',
      password: '123456',
    })
    expect(await compare('123456', user.password_hash)).toBe(true)
  })
})
```

**Por que não testar com PostgreSQL?**

- Precisaria de banco rodando
- Limpar dados entre testes
- Testes lentos e frágeis (falha de conexão ≠ falha de regra)

Testes de integração/e2e com banco real são outro tipo de teste. Os `.spec.ts` dos use cases focam em isolamento.

---

## Como os dados trafegam entre camadas (DTOs)

Não temos pasta `dto/`, mas o conceito existe — cada camada define o formato dos seus dados:

| Camada | Contrato de dados | Exemplo |
| ------ | ----------------- | ------- |
| Controller | Schema Zod | `{ name, email, password }` |
| Use Case | Interfaces `*Props` / `*Response` | `RegisterUseCaseProps` |
| Repository | Tipos Prisma + interface | `Prisma.UserCreateInput`, `User` |

O controller **traduz** HTTP → props do use case. O use case **traduz** regra de negócio → chamadas do repositório. Não existe um DTO único atravessando todas as camadas — isso quebraria o isolamento.

---

## Ordem para criar uma nova feature

De **dentro para fora** (domínio primeiro):

1. Interface do repositório
2. Use case (regra de negócio)
3. Implementação Prisma (persistência real)
4. Erros de domínio
5. Factory (`make-*-use-case.ts`)
6. Controller (validação HTTP)
7. Rota
8. Implementação In-Memory + testes

---

## Mapa de arquivos — `POST /users`

| Arquivo | Camada | Tipo |
| ------- | ------ | ---- |
| `src/app.ts` | App | Configuração do servidor |
| `src/http/routes.ts` | HTTP | Função de rotas |
| `src/http/controllers/register.ts` | HTTP | Função controller |
| `src/use-case/register.ts` | Domínio | Classe use case |
| `src/use-case/errors/user-already-exists-error.ts` | Domínio | Classe de erro |
| `src/use-case/factories/make-register-use-case.ts` | Composição | Factory |
| `src/repositories/users-repository.ts` | Dados | Interface |
| `src/repositories/prisma/prisma-users-repository.ts` | Dados | Classe (PostgreSQL) |
| `src/repositories/in-memory/in-memory-users-repository.ts` | Dados | Classe (testes) |
| `src/use-case/register.spec.ts` | Testes | Testes unitários |
| `src/lib/prisma.ts` | Infra | Cliente Prisma |

---

## Referência rápida

| Conceito | No register |
| -------- | ----------- |
| **Interface** | `UsersRepository` define `findByEmail` e `create` |
| **Injeção** | `RegisterUseCase` recebe repo no construtor |
| **Inversão de dependência** | Use case depende da interface, não do Prisma |
| **Composição** | Factory monta: `new RegisterUseCase(new PrismaUsersRepository())` |
| **Função** | Controllers, rotas, factories |
| **Classe** | Use cases, repositórios, erros de domínio |

O cadastro de usuário **não** é "um controller que salva no Prisma". É um pipeline:

- **HTTP** valida e responde
- **Use case** decide (regras de negócio)
- **Repository** persiste

Tudo conectado por interfaces e injeção de dependência.

---

## Próximos endpoints

O `AuthenticateUseCase` segue o **mesmo padrão**:

- Classe com construtor recebendo `UsersRepository`
- Método `execute()` com a regra de negócio
- Factory que monta as dependências
- Controller que traduz erros (`InvalidCredentialsError` → `401`)

Ao criar novos endpoints, replique essa estrutura.
