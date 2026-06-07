# Q01 Frontend

Frontend em Next.js com Tailwind CSS para consumir o backend Java/Spring.

## Como rodar

```powershell
cd frontend
npm install
npm run dev
```

Crie um arquivo `.env.local` com:

```env
NEXT_PUBLIC_API_URL=http://localhost:8080
```

## Rotas principais

- `/login` autenticação
- `/dashboard` painel inicial
- `/modules` lista e CRUD de módulos
- `/contents` lista e CRUD de conteúdos
- `/exercises` lista e CRUD de exercícios
- `/me` dados individuais do usuário
- `/admin/profile` visualização de perfil para admin
