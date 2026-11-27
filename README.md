# EvalPro — Frontend (Angular 20)

Aplicación web frontend de **EvalPro**, una plataforma de gestión académica y aplicación de exámenes en línea con soporte multi-rol (**Administrador**, **Maestro** y **Alumno**), sistema anti-fraude en tiempo real, editor de código integrado, importación masiva de alumnos mediante PDFs y modo oscuro nativo.

---

## Tabla de contenidos

1. [Stack técnico](#stack-técnico)
2. [Prerrequisitos](#prerrequisitos)
3. [Clonación e instalación](#clonación-e-instalación)
4. [Configuración de entorno](#configuración-de-entorno)
5. [Ejecución en desarrollo y compilación](#ejecución-en-desarrollo-y-compilación)
6. [Scripts disponibles](#scripts-disponibles)
7. [Estructura del proyecto](#estructura-del-proyecto)
8. [Resolución de problemas comunes](#resolución-de-problemas-comunes)

---

## Stack técnico

Basado en las dependencias y configuración reales de `package.json`, `angular.json` y `tailwind.config.js`:

| Categoría | Tecnología / Paquete | Versión | Uso principal |
| :--- | :--- | :--- | :--- |
| **Framework** | Angular (`@angular/core`, `router`, `forms`, etc.) | `^20.3.0` | Standalone Components, Signals, control flow nativo (`@if`, `@for`) y detección de cambios *zoneless* (`provideZonelessChangeDetection`) |
| **CLI / Build** | `@angular/cli` / `@angular/build` (`application`) | `^20.3.15` | Compilación moderna con esbuild/Vite |
| **Lenguaje** | TypeScript | `~5.9.2` | Tipado estático estricto |
| **Programación reactiva** | RxJS | `~7.8.0` | Manejo de peticiones HTTP y flujos asíncronos |
| **Estilos y UI** | Tailwind CSS + DaisyUI + SCSS | `^3.4.17` / `^4.12.24` | Estilos utilitarios con `darkMode: 'class'` en toda la aplicación |
| **Iconografía** | `lucide-angular` | `^0.563.0` | Iconos SVG vectoriales |
| **Editor de código** | `monaco-editor` + `ngx-monaco-editor-v2` | `^0.52.2` / `^20.3.0` | Preguntas de programación dentro del visor de exámenes (assets servidos en `/assets/monaco/min`) |
| **Lectura de PDFs** | `pdfjs-dist` | `^3.11.174` | Procesamiento de listas PDF en cliente para importación masiva de alumnos (extracción de enlaces `mailto:`) |
| **Selectores de fecha** | `@danielmoncada/angular-datetime-picker`, `@ngxmc/datetime-picker`, `flatpickr` | `^20.0.1` / `^20.1.0` / `^4.6.13` | Programación de fechas y horarios de exámenes |
| **Sesión / Cookies** | `ngx-cookie-service` | `^20.1.1` | Gestión de cookies de autenticación junto con `authInterceptor` |
| **SSR (preparado)** | `@angular/ssr` + `@angular/platform-server` + `express` | `^20.3.15` / `^20.3.0` / `^5.1.0` | Archivos base de SSR (`src/server.ts`, `src/main.server.ts`) incluidos; ver nota en [Scripts disponibles](#scripts-disponibles) |
| **Pruebas unitarias** | Jasmine + Karma (`karma-chrome-launcher`, `karma-coverage`) | `~5.9.0` / `~6.4.0` | Ejecución de pruebas unitarias |

---

## Prerrequisitos

Antes de comenzar, asegúrate de contar con las siguientes herramientas instaladas:

- **Node.js**: versión `v20.19+` o **`v22 LTS` (recomendado)** — requerido por Angular 20.
- **npm**: versión `10+` (se instala junto con Node.js).
- **Angular CLI 20**: recomendado globalmente para ejecutar `ng` directamente (también puedes usar `npx ng` o los scripts de `npm`).
- **Git**: para clonar el repositorio.
- **Backend Django (EvalPro API)**: necesario en ejecución local (`http://127.0.0.1:8000`) para autenticación, materias, alumnos y exámenes reales. *(El examen demo en `/demo-exam` y la landing funcionan sin backend).*

### Instalar Angular CLI 20 (global)

#### Windows (PowerShell)

```powershell
npm install -g @angular/cli@20
```

#### Linux / macOS (Bash / Zsh)

```bash
npm install -g @angular/cli@20
```

### Verificar versiones instaladas

#### Windows (PowerShell)

```powershell
node -v; npm -v; ng version
```

#### Linux / macOS (Bash / Zsh)

```bash
node -v && npm -v && ng version
```

> Verifica que `node -v` muestre `v20.19.x` o superior (preferiblemente `v22.x.x`) y que Angular CLI corresponda a la rama `20.x`.

---

## Clonación e instalación

1. Clona el repositorio y entra al directorio del frontend (`EvalPro`):

#### Windows (PowerShell)

```powershell
git clone https://github.com/<usuario>/<repositorio>.git
cd <repositorio>/EvalPro
npm install
```

#### Linux / macOS (Bash / Zsh)

```bash
git clone https://github.com/<usuario>/<repositorio>.git
cd <repositorio>/EvalPro
npm install
```

> **Nota:** `npm install` también instala `monaco-editor` y `pdfjs-dist`. Angular copiará automáticamente los archivos estáticos de Monaco (`node_modules/monaco-editor/min`) hacia `/assets/monaco/min` al compilar o iniciar el servidor de desarrollo, según lo definido en `angular.json`.

---

## Configuración de entorno

La configuración de entorno del frontend vive en el directorio `src/environments/`. Actualmente el proyecto cuenta con un único archivo:

- **`src/environments/environments.ts`** *(nota el nombre en plural `environments.ts`, importado por todos los servicios)*

### Estructura actual de `src/environments/environments.ts`

```typescript
export const environment = {
  production: false,
  url_api: "http://127.0.0.1:8000"
};
```

### Detalle de propiedades

| Propiedad | Tipo | Valor local recomendado | Descripción |
| :--- | :--- | :--- | :--- |
| `production` | `boolean` | `false` | Indica si la aplicación corre en modo producción (`true`) o desarrollo (`false`). |
| `url_api` | `string` | `"http://127.0.0.1:8000"` | URL base del backend Django. **No incluyas barra diagonal (`/`) al final**, ya que los servicios concatenan rutas como `${environment.url_api}/login/`, `${environment.url_api}/exams/` o `${environment.url_api}/subjects/`. |

### Apuntar a otro entorno o despliegue en producción

Actualmente `angular.json` no tiene configurado `fileReplacements` en `configurations.production`. Para apuntar a un servidor distinto en producción tienes dos opciones:

1. **Opción rápida:** actualizar `url_api` y `production: true` en `src/environments/environments.ts` antes de ejecutar `ng build` (sin subir credenciales ni rutas privadas al repositorio).
2. **Opción recomendada para múltiples entornos:** crear `src/environments/environments.prod.ts` con la URL del backend de producción y agregar `fileReplacements` dentro de `projects.EvalPro.architect.build.configurations.production` en `angular.json`:

```json
"fileReplacements": [
  {
    "replace": "src/environments/environments.ts",
    "with": "src/environments/environments.prod.ts"
  }
]
```

> **Seguridad:** Nunca guardes secretos, tokens privados ni contraseñas en los archivos `src/environments/*`, ya que todo el código de Angular se empaqueta y queda visible en el navegador del cliente.

---

## Ejecución en desarrollo y compilación

### 1. Servidor de desarrollo

Asegúrate primero de que el **backend Django de EvalPro esté corriendo en `http://127.0.0.1:8000`**. Luego inicia el servidor de Angular desde la carpeta `EvalPro/`:

#### Windows (PowerShell)

```powershell
npm start
# o directamente con Angular CLI:
ng serve
```

#### Linux / macOS (Bash / Zsh)

```bash
npm start
# o directamente con Angular CLI:
ng serve
```

Abre tu navegador en:

- **Aplicación principal:** `http://localhost:4200/`
- **Landing page:** `http://localhost:4200/landing`
- **Examen demo público (sin autenticación):** `http://localhost:4200/demo-exam`

El servidor recargará automáticamente el navegador cada vez que guardes cambios en los archivos fuente.

Si deseas abrir el navegador automáticamente o usar otro puerto:

```bash
ng serve --open --port 4200
```

### 2. Compilación de producción (`build`)

#### Windows (PowerShell)

```powershell
npm run build
# o directamente:
ng build
```

#### Linux / macOS (Bash / Zsh)

```bash
npm run build
# o directamente:
ng build
```

De acuerdo con `angular.json`:
- La configuración por defecto de `ng build` es **`production`** (con *output hashing* y presupuestos de tamaño: bundle inicial máx. `500kB` warning / `1MB` error; estilos por componente máx. `4kB` warning / `8kB` error).
- El builder `@angular/build:application` genera los artefactos compilados en la carpeta **`dist/EvalPro/`** (archivos estáticos del cliente en **`dist/EvalPro/browser/`**).

---

## Scripts disponibles

Todos los scripts definidos en `package.json`:

| Script (`npm run ...`) | Comando subyacente | Descripción |
| :--- | :--- | :--- |
| `npm run ng` | `ng` | Acceso directo a la instancia local de Angular CLI instalada en `node_modules`. |
| `npm start` | `ng serve` | Levanta el servidor de desarrollo en `http://localhost:4200/` usando la configuración `development`. |
| `npm run build` | `ng build` | Compila la aplicación en modo `production` y genera los artefactos en `dist/EvalPro/`. |
| `npm run watch` | `ng build --watch --configuration development` | Compila en modo `development` y recompila automáticamente ante cambios en disco. |
| `npm test` | `ng test` | Ejecuta las pruebas unitarias con Karma y Jasmine. |
| `npm run serve:ssr:EvalPro` | `node dist/EvalPro/server/server.mjs` | Inicia el servidor Node/Express de SSR (puerto `4000` por defecto o variable `PORT`). *Requiere habilitar la salida `server`/`ssr` en `angular.json` antes de compilar, ya que actualmente el target `build` solo define `"browser": "src/main.ts"`.* |

---

## Estructura del proyecto

```text
EvalPro/
├── angular.json                   # Configuración de build, dev-server, assets de Monaco y tests
├── package.json                   # Dependencias y scripts npm
├── tailwind.config.js             # Configuración de Tailwind CSS (darkMode: 'class', DaisyUI)
├── public/                        # Recursos públicos estáticos (favicon, etc.)
└── src/
    ├── index.html                 # Documento HTML principal
    ├── main.ts                    # Bootstrap de la aplicación en navegador
    ├── main.server.ts             # Punto de entrada preparado para SSR
    ├── server.ts                  # Servidor Express preparado para Angular SSR
    ├── styles.scss                # Estilos globales y directivas Tailwind
    ├── environments/
    │   └── environments.ts        # Variables de entorno (production, url_api)
    └── app/
        ├── app.config.ts          # Providers globales (zoneless, HttpClient + authInterceptor, Router, Monaco)
        ├── app.routes.ts          # Rutas con lazy loading y guards por rol
        ├── core/                  # Servicios singleton, guards e interceptores
        │   ├── guards/            # role.guard.ts (control de acceso) y exam.guard.ts (salida de examen)
        │   ├── interceptors/      # auth.interceptor.ts (adjunta credenciales/token a peticiones HTTP)
        │   ├── models/            # Interfaces globales (usuario, modales)
        │   └── services/          # exam-security.service.ts, facade.service.ts, theme.service.ts
        ├── features/              # Módulos funcionales organizados por dominio
        │   ├── landing/           # Página pública de bienvenida (hero, navbar, features, footer)
        │   ├── auth/              # Login, registro (alumno/maestro) y verificación de correo
        │   └── dashboard/         # Layout principal y vistas por rol
        │       ├── pages/admin/         # Validación de maestros, gestión de materias y lista de usuarios
        │       ├── pages/teacher/       # Materias, resultados de exámenes y estadísticas docentes
        │       ├── pages/student/       # Clases inscritas y rendimiento académico
        │       └── pages/shared-pages/  # Visor de exámenes (exam-viewer), detalle de materia y ajustes
        └── shared/                # Componentes reutilizables, directivas, utilidades y datos demo
            ├── components/        # Modales (delete, loading, warning), paginación
            ├── constants/         # Catálogos académicos
            ├── data/              # demo-exam.data.ts (datos del examen demo público)
            ├── directives/        # only-letters, only-numbers
            ├── mappers/           # Transformadores de datos
            └── utils/             # Validadores y utilidades de formularios
```

### Notas técnicas importantes

- **Rutas y roles:** Definidos en `src/app/app.routes.ts` con carga perezosa (`loadComponent`):
  - Públicas: `/landing`, `/demo-exam`, `/auth/login`, `/auth/register`, `/auth/verify-email`.
  - Administrador (`/home/admin/*`): validación de maestros, gestión de materias, lista de usuarios y revisión de exámenes.
  - Maestro (`/home/teacher/*`): gestión de materias, estadísticas y calificación/resultados de exámenes.
  - Alumno (`/home/student/*`): clases inscritas, rendimiento y presentación de exámenes protegida por `ExamGuard`.
  - Compartidas (`/home/settings`, `/home/subject/:id`): accesibles para los tres roles autenticados.
- **Sistema anti-fraude (`exam-viewer` y `exam-security.service.ts`):** Monitoriza cambios de pestaña (`document:visibilitychange`) y pérdida de foco (`window:blur`), bloquea acciones no permitidas durante el examen y notifica incidencias al backend.
- **Importación masiva de alumnos:** En el detalle de materia (`students-tab`), el cliente procesa archivos PDF localmente usando `pdfjs-dist` para extraer correos electrónicos a partir de anotaciones `mailto:` sin enviar el PDF al servidor.
- **Modo oscuro (`ThemeService`):** Controlado mediante la clase `.dark` en el elemento raíz (`darkMode: 'class'` en `tailwind.config.js`). Todo componente nuevo o modificado debe incluir variantes `dark:`.

---

## Resolución de problemas comunes

### 1. Error de política de ejecución en Windows PowerShell al ejecutar `ng`

**Síntoma:** `ng : No se puede cargar el archivo ...\ng.ps1 porque la ejecución de scripts está deshabilitada en este sistema.`

**Solución:** Habilita scripts firmados localmente solo para tu usuario actual en PowerShell:

```powershell
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```

Alternativamente, ejecuta los comandos a través de npm (`npm start`, `npm run build`, `npm run ng -- version`).

---

### 2. Errores de CORS o conexión rechazada al backend (`ERR_CONNECTION_REFUSED`)

**Síntoma:** Las peticiones de login o carga de materias fallan en la consola del navegador con error de red o CORS.

**Verificaciones:**
1. Confirma que el servidor Django esté ejecutándose en `http://127.0.0.1:8000`.
2. Revisa `src/environments/environments.ts` y comprueba que `url_api` sea exactamente `"http://127.0.0.1:8000"` (sin `/` al final).
3. Asegúrate de que el backend Django tenga permitido el origen `http://localhost:4200` en su configuración de `django-cors-headers` (`CORS_ALLOWED_ORIGINS`).

---

### 3. Error por versión incompatible de Node.js

**Síntoma:** Angular CLI indica que la versión de Node.js no es soportada.

**Solución:** Instala o cambia a **Node.js v22 LTS** (o `v20.19+`) usando `nvm` (Linux/macOS) o `nvm-windows` / instalador oficial en Windows, luego reinstala dependencias si es necesario.

---

### 4. Problemas de caché de Angular o dependencias corruptas

**Síntoma:** Errores inesperados al compilar tras cambiar de rama o actualizar paquetes.

**Solución:** Limpia la caché de Angular y reinstala `node_modules`:

#### Windows (PowerShell)

```powershell
npx ng cache clean
Remove-Item -Recurse -Force .angular, node_modules
npm install
```

#### Linux / macOS (Bash / Zsh)

```bash
npx ng cache clean
rm -rf .angular node_modules
npm install
```

---

### 5. El editor de código (Monaco) no carga en preguntas de programación

**Síntoma:** El área del editor queda en blanco o muestra un 404 buscando `/assets/monaco/min/vs/loader.js`.

**Verificaciones:**
1. Asegúrate de haber ejecutado `npm install` correctamente para que exista `node_modules/monaco-editor/min`.
2. Comprueba que `angular.json` conserve la entrada de assets que mapea `node_modules/monaco-editor/min` a `/assets/monaco/min` y reinicia `ng serve`.
