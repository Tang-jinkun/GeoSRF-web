# GeoSRF-web 工程化设计与编写指南

## 1. 架构概述

本项目基于 Next.js 16 App Router 架构，采用全栈开发模式。

- **前端框架**: Next.js 16 (React 19)
- **UI 组件库**: shadcn/ui (Tailwind CSS)
- **身份验证**: NextAuth.js v5 (Auth.js)
- **数据交互**: Server Actions (主要) + Route Handlers (API 兼容)
- **状态管理**: React Context / Hooks (客户端) + Server Component (服务端)

### 核心模块重构：个人中心 (User/Profile)

原“用户模块”重构为“个人中心”，聚焦于当前登录用户的自我管理：
1.  **身份认证**: 登录/登出。
2.  **安全设置**: 修改密码。
3.  **核心记忆管理**: 管理用户/Agent 的长期记忆（Knowledge, Rule, Experience）。

## 2. 目录结构规范

```
app/
├── (auth)/             # 认证相关路由组（不影响 URL 路径）
│   └── login/          # 登录页
├── api/                # 后端 API 路由（用于外部集成）
├── user/               # 个人中心页面
├── actions/            # Server Actions (业务逻辑核心)
│   ├── auth.ts         # 登录、注册 action
│   └── user.ts         # 个人信息、记忆管理 action
├── lib/                # 工具库
│   ├── auth.ts         # NextAuth 配置
│   ├── db.ts           # 数据库访问层 (Mock/Prisma)
│   └── utils.ts        # 通用工具
├── components/         # 组件
│   ├── auth/           # 认证相关组件 (LoginForm)
│   └── user/           # 用户相关组件 (ProfileForm, MemoryCard)
└── middleware.ts       # 路由守卫
```

## 3. 认证与路由守卫设计

### 3.1 认证方案
使用 **NextAuth.js v5**。
- **Provider**: Credentials (目前使用用户名/密码，可扩展 OAuth)。
- **Session**: JWT Strategy。

### 3.2 路由守卫 (Middleware)
`middleware.ts` 负责全局路由拦截：
- **Public Routes**: `/login`, `/api/auth/*`
- **Protected Routes**: `/user`, `/dashboard`, `/scene`, ...
- **逻辑**: 未登录访问受保护路由 -> 重定向至 `/login`。

## 4. 数据交互规范 (Server Actions)

优先使用 Server Actions 处理表单提交和数据变更，以获得最佳的类型安全和渐进式增强体验。

**示例模式**:

```typescript
// actions/user.ts
'use server'

import { z } from 'zod'
import { auth } from '@/auth'

const schema = z.object({
  content: z.string().min(1)
})

export async function addMemory(formData: FormData) {
  // 1. 验证 Session
  const session = await auth()
  if (!session) throw new Error('Unauthorized')

  // 2. 验证数据
  const parsed = schema.safeParse({
    content: formData.get('content')
  })

  // 3. 数据库操作
  await db.memory.create(...)

  // 4. 刷新缓存
  revalidatePath('/user')
}
```

## 5. 个人中心功能设计

### 5.1 修改密码
- 输入：旧密码、新密码、确认新密码。
- 校验：Zod Schema 校验。
- 反馈：Toast 提示成功/失败。

### 5.2 长期记忆管理 (Core Memory)
- **数据结构**:
  ```json
  {
    "id": "uuid",
    "type": "knowledge | rule | experience",
    "content": "string",
    "createdAt": "timestamp"
  }
  ```
- **交互**: 卡片列表展示，支持新增和删除。

## 6. 后续开发指南

1.  **新增功能**: 优先在 `components` 下创建业务组件，在 `actions` 下创建服务端逻辑。
2.  **样式**: 坚持使用 Tailwind CSS 和 shadcn/ui 组件。
3.  **类型安全**: 严格使用 TypeScript 接口定义数据模型。
4.  **Mock 数据**: 在 `lib/db.ts` 中集中管理 Mock 数据，未来可无缝替换为 Prisma/TypeORM。
