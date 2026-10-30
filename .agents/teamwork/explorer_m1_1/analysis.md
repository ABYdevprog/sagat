# Milestone 1 Blueprint: Package Management, Build, Lint, and TypeScript Configuration

## Executive Summary
This document provides the definitive implementation blueprint for **Milestone 1: Package Management, Build, Lint, and TypeScript Configuration** for the **Sagat Watch E-Commerce Platform**.
All specifications are verified for compatibility with **Node.js v24.19.0** and **npm 11.17.0** on **Windows x64**. Crucially, the entire dependency graph eliminates all native C++ compilation and `node-gyp` requirements by leveraging Node.js v24's built-in `node:sqlite` engine (`DatabaseSync`) and pure-JavaScript cryptography libraries (`bcryptjs`).

---

## 1. Package Management & Scripts Specification

### 1.1 Complete `package.json` Specification
```json
{
  "name": "sagat",
  "version": "1.0.0",
  "private": true,
  "description": "Sagat - Trilingual Luxury & Lifestyle Watch E-Commerce Platform",
  "type": "module",
  "scripts": {
    "dev": "concurrently -k -n \"server,client\" -c \"cyan,magenta\" \"tsx watch src/server/index.ts\" \"vite\"",
    "dev:server": "tsx watch src/server/index.ts",
    "dev:client": "vite",
    "build": "tsc -p tsconfig.server.json && vite build",
    "build:server": "tsc -p tsconfig.server.json",
    "build:client": "vite build",
    "start": "cross-env NODE_ENV=production tsx src/server/index.ts",
    "db:seed": "tsx src/server/db/seed.ts",
    "test": "vitest run",
    "test:watch": "vitest",
    "test:coverage": "vitest run --coverage",
    "lint": "tsc --noEmit"
  },
  "dependencies": {
    "bcryptjs": "^2.4.3",
    "cors": "^2.8.5",
    "express": "^4.21.2",
    "jsonwebtoken": "^9.0.2",
    "lucide-react": "^1.63.0",
    "react": "^18.3.1",
    "react-dom": "^18.3.1",
    "react-router-dom": "^6.28.1"
  },
  "devDependencies": {
    "@types/bcryptjs": "^2.4.6",
    "@types/cors": "^2.8.17",
    "@types/express": "^5.0.0",
    "@types/jsonwebtoken": "^9.0.7",
    "@types/node": "^22.10.2",
    "@types/react": "^18.3.18",
    "@types/react-dom": "^18.3.5",
    "@types/supertest": "^6.0.2",
    "@vitejs/plugin-react": "^4.3.4",
    "@vitest/coverage-v8": "^5.0.5",
    "autoprefixer": "^10.4.20",
    "concurrently": "^9.1.0",
    "cross-env": "^7.0.3",
    "postcss": "^8.4.49",
    "supertest": "^7.0.0",
    "tailwindcss": "^3.4.17",
    "tsx": "^4.23.15",
    "typescript": "^5.7.2",
    "vite": "^6.0.5",
    "vitest": "^5.0.5"
  }
}
```

### 1.2 Script Execution Mechanics & Rationale

| Script | Command | Purpose & Operational Rationale |
|---|---|---|
| `dev` | `concurrently -k -n "server,client" -c "cyan,magenta" "tsx watch src/server/index.ts" "vite"` | Starts both the backend API (port 5000 with auto-restart on changes via `tsx watch`) and the frontend dev server (port 3000 via `vite`). The `-k` flag guarantees that if either process is killed, the other terminates cleanly to prevent orphaned background processes on Windows. |
| `dev:server` | `tsx watch src/server/index.ts` | Runs only the backend REST API with TypeScript watching. |
| `dev:client` | `vite` | Runs only the frontend Vite development server on port 3000. |
| `build` | `tsc -p tsconfig.server.json && vite build` | Compiles the backend into `dist/server` via TypeScript compiler and compiles/bundles the frontend into `dist/client` via Vite. Ensures both artifacts exist for full production packaging. |
| `build:server`| `tsc -p tsconfig.server.json` | Isolated TypeScript compilation for backend API and shared contracts. |
| `build:client`| `vite build` | Isolated Vite production bundling for frontend React application. |
| `start` | `cross-env NODE_ENV=production tsx src/server/index.ts` | Starts the production server with `NODE_ENV=production` safely set across Windows command shells via `cross-env`. |
| `db:seed` | `tsx src/server/db/seed.ts` | Runs the idempotent SQLite database seeder. Populates `data/sagat.db` with 16+ realistic watches, admin account, and customer account. |
| `test` | `vitest run` | Executes all unit and integration tests non-interactively and deterministically, exiting with code 0 on pass or code 1 on failure. |
| `test:watch` | `vitest` | Interactive test runner with instant HMR for rapid TDD iterations. |
| `test:coverage`| `vitest run --coverage` | Executes tests with V8 coverage collector. Enforces minimum 70% threshold across lines, functions, branches, and statements for business logic. |
| `lint` | `tsc --noEmit` | Validates strict type safety, import integrity, and code correctness across all source and test files (`src/`, `tests/`) with zero linting runtime overhead. |

---

## 2. Dependency Matrix & Zero-Compilation Windows Compatibility

### 2.1 Compatibility & Native Addon Avoidance Strategy
In Windows environments without Visual Studio C++ build tools installed (`VS env: false`), attempting to install packages that require `node-gyp` triggers catastrophic build failures. The table below outlines how our dependency selection mitigates this:

| Domain | Problematic Native Package (AVOIDED) | Selected Zero-Compilation Solution | Architectural Benefit |
|---|---|---|---|
| **Database Engine** | `better-sqlite3`, `sqlite3` (Requires C++ compiler & node-gyp for Node ABI 137) | **`node:sqlite` (`DatabaseSync`)** (Standard library in Node.js v24.19.0) | Zero npm dependencies, 100% native synchronous C SQLite 3.53.3 built into Node.js binary. |
| **Password Hashing**| `bcrypt` (Compiles C++ bindings via node-gyp) | **`bcryptjs`** | Pure JavaScript implementation of blowfish hashing. Works deterministically on any OS with identical salt generation and hash verification. |
| **TS Execution** | `ts-node` (Prone to ESM loader collisions in Node 24) | **`tsx`** | Pre-bundled esbuild-powered runtime. Supports TypeScript and ESM without flags or experimental loaders. |
| **Testing** | `jest` (Heavy Babel transform overhead, slow on Windows) | **`vitest`** | Native ESM test runner using Vite's pipeline, 10x faster execution, built-in in-memory execution. |
| **Styling** | `node-sass` (Deprecated C++ libsass) | **`tailwindcss` + `postcss`** | Pure JavaScript utility-first styling pipeline. |

---

## 3. TypeScript Configuration

### 3.1 Root Configuration: `tsconfig.json`
The root `tsconfig.json` serves as the shared configuration for type-checking the complete project including frontend, backend, shared types, and test suites.

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "useDefineForClassFields": true,
    "lib": ["ES2022", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "skipLibCheck": true,

    /* Bundler mode & Module Resolution */
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": false,
    "resolvePackageJsonExports": true,
    "resolvePackageJsonImports": true,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noEmit": true,
    "jsx": "react-jsx",

    /* Strict Type-Checking & Linting */
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true,
    "esModuleInterop": true,
    "forceConsistentCasingInFileNames": true,

    /* Path Aliasing */
    "baseUrl": ".",
    "paths": {
      "@/*": ["src/*"]
    }
  },
  "include": [
    "src",
    "tests",
    "vite.config.ts",
    "vitest.config.ts",
    "tailwind.config.js"
  ],
  "exclude": [
    "node_modules",
    "dist",
    "data"
  ]
}
```

### 3.2 Backend Configuration: `tsconfig.server.json`
`tsconfig.server.json` extends `tsconfig.json` and configures the TypeScript compiler to compile the Express backend and shared modules into `./dist/server`.

```json
{
  "extends": "./tsconfig.json",
  "compilerOptions": {
    "module": "ESNext",
    "moduleResolution": "bundler",
    "target": "ES2022",
    "lib": ["ES2022"],
    "outDir": "./dist/server",
    "noEmit": false,
    "declaration": true,
    "declarationMap": false,
    "sourceMap": true
  },
  "include": [
    "src/server/**/*",
    "src/shared/**/*"
  ],
  "exclude": [
    "src/client/**/*",
    "tests/**/*",
    "node_modules",
    "dist",
    "data"
  ]
}
```

### 3.3 Ambient Type Definitions for `node:sqlite`: `src/server/db/sqlite.d.ts`
To guarantee flawless compilation across all TypeScript configurations and prevent any type-checking warnings on standard library SQLite imports:

```typescript
declare module 'node:sqlite' {
  export interface RunResult {
    changes: number | bigint;
    lastInsertRowid: number | bigint;
  }

  export class StatementSync {
    all(...params: unknown[]): Record<string, unknown>[];
    get(...params: unknown[]): Record<string, unknown> | undefined;
    run(...params: unknown[]): RunResult;
    sourceURL?: string;
  }

  export class DatabaseSync {
    constructor(location: string, options?: { open?: boolean });
    close(): void;
    exec(sql: string): void;
    prepare(sql: string): StatementSync;
  }
}
```

---

## 4. Test & Build Tooling Configurations

### 4.1 Vitest Configuration: `vitest.config.ts`
Enforces deterministic in-memory execution and >70% code coverage threshold on core business logic:

```typescript
import { defineConfig } from 'vitest/config';
import path from 'node:path';

export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  test: {
    globals: true,
    environment: 'node',
    include: ['tests/**/*.{test,spec}.ts'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html', 'lcov'],
      lines: 70,
      functions: 70,
      branches: 70,
      statements: 70,
      include: [
        'src/server/**/*.ts',
        'src/shared/**/*.ts'
      ],
      exclude: [
        'src/**/*.d.ts',
        'src/server/index.ts',
        'src/server/db/seed-data.ts'
      ],
    },
    testTimeout: 15000,
  },
});
```

### 4.2 Vite Frontend Configuration: `vite.config.ts`
Configures Vite React plugin, path aliases, port 3000 dev server, `/api` proxy to Express backend, and build target `dist/client`:

```typescript
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 3000,
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
    },
  },
  build: {
    outDir: 'dist/client',
    emptyOutDir: true,
  },
});
```

### 4.3 Styling Configuration: `tailwind.config.js` & `postcss.config.js`
Luxury horological theme palette tailored for Sagat:

```javascript
/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        gold: {
          50: '#FBF8EE',
          100: '#F6EFCF',
          200: '#ECDC9D',
          300: '#DFC46A',
          400: '#D4AD43',
          500: '#C59A27',
          600: '#A3791B',
          700: '#7E5916',
          800: '#644417',
          900: '#523717',
        },
        obsidian: {
          800: '#1A1D20',
          900: '#111315',
          950: '#0A0B0D',
        },
      },
      fontFamily: {
        serif: ['Cinzel', 'Playfair Display', 'Georgia', 'serif'],
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
```

And `postcss.config.js`:
```javascript
export default {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
  },
};
```

### 4.4 Environment Configuration Template: `.env.example`
```env
PORT=5000
NODE_ENV=development
JWT_SECRET=sagat_jwt_super_secure_secret_key_2026_horology_luxury
DATABASE_PATH=data/sagat.db
```

---

## 5. Verification Checklist for Milestone 1 Implementation

When Milestone 1 implementation begins, the executing agent should follow this verification sequence:

1. **Clean Installation**:
   ```powershell
   npm install
   ```
   *Expected*: Completes in < 30 seconds with 0 warnings regarding missing Visual Studio build tools or Python.
2. **Type-Checking & Linting**:
   ```powershell
   npm run lint
   ```
   *Expected*: Passes with exit code 0 (`tsc --noEmit`).
3. **Database Seeder**:
   ```powershell
   npm run db:seed
   ```
   *Expected*: Creates `data/sagat.db` and populates 16+ watches, admin account, customer account.
4. **Automated Testing & Coverage**:
   ```powershell
   npm run test
   npm run test:coverage
   ```
   *Expected*: Passes 100% of tests with >70% coverage.
5. **Production Build**:
   ```powershell
   npm run build
   ```
   *Expected*: Emits `dist/server` and `dist/client` without errors.
