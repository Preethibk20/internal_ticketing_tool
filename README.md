# Internal Ticketing Tool (DeskFlow)

A production-ready, full-stack internal helpdesk and support ticketing system designed to streamline ticket creation, intelligent routing, and agent collaboration. The tool uses Google Gemini AI models for automatic categorization, duplicate ticket prevention, and drafting smart responses.

---

## 🛠️ Technology Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | React (Vite), Tailwind CSS, TanStack Query (React Query v5), Recharts, React Router Dom |
| **Backend** | Node.js, Express, Server-Sent Events (SSE) for real-time notifications |
| **Database** | PostgreSQL (Neon serverless), Prisma ORM |
| **AI Integration** | Google Gemini API (`gemini-1.5-flash` & `text-embedding-004`) |

---

## 📋 Features

### 🧑‍💼 User Roles & Dashboards
*   **Employees**: Create support tickets (with automatic AI category suggestion), check ticket history, track status in real-time, view warning badges on potential duplicate resolved issues, and converse with agents.
*   **Agents**: Queue management tailored by department. Agents can claim/assign tickets, update status (`OPEN`, `IN_PROGRESS`, `RESOLVED`, `CLOSED`), converse publicly with employees, post private internal notes, and use the AI reply generator.
*   **Admins**: Access high-level analytics dashboards containing system load statistics, agent resolution speed metrics, department load metrics, and AI log performance details.

### 🧠 AI Capabilities
*   **Auto-Routing**: Automatically maps incoming support ticket text to the correct company department (IT, HR, Finance, Admin) using `gemini-3.5-flash`.
*   **Preventative Similarity Detection**: Uses `gemini-embedding-2` to embed ticket details. Before submitting a ticket, employees are warned in real time of similar resolved tickets matching their description, helping to reduce load on helpdesk agents.
*   **Smart Response Generator**: Leverages past resolutions for similar issues to generate high-quality draft responses for agents directly from the ticket view.

---

## 📐 Architecture & Flow

```mermaid
graph TD
    Client[React Frontend / Vite] -->|HTTPS Requests| Express[Express Server]
    Client -->|SSE Subscription| Notifications[SSE Controller]
    Express -->|Prisma Client| Prisma[Prisma ORM]
    Prisma -->|Query Data| DB[(Neon PostgreSQL)]
    Express -->|AI Prompts / Embeddings| Gemini[(Google Gemini API)]
```

---

## 🚀 Getting Started

### Prerequisites
- Node.js (v18+ recommended)
- PostgreSQL database (or Neon connection URL)
- Google Gemini API key

### 1. Clone & Set Up Environment Variables
Create a `.env` file in the **server** directory (and root directory if needed) based on [.env.example](file:///c:/Users/Preethi/OneDrive/Downloads/engineering/new%20project/Internal%20Ticketing%20Tool/.env.example):

```env
# Database Connection URL
DATABASE_URL="postgresql://username:password@host/database?sslmode=require"

# Google Gemini API Key
GEMINI_API_KEY="your_gemini_api_key"

# JWT Security Secrets
JWT_SECRET="your-32-character-secret"
JWT_REFRESH_SECRET="your-32-character-refresh-secret"

# Ports & Client URL
PORT=5000
CLIENT_URL="http://localhost:5173"
NODE_ENV="development"
```

### 2. Backend Setup
Navigate to the `server` directory, install dependencies, configure your database schema, and seed it with demo users:

```bash
cd server
npm install

# Push migration schema to your PostgreSQL DB
npx prisma migrate dev

# Seed database with initial agents, employees, admins, and departments
npm run db:seed
```

### 3. Frontend Setup
Navigate to the `client` directory and install dependencies:

```bash
cd ../client
npm install
```

---

## 🏃 Running the Application

### Start Backend Development Server (Port `5000`)
```bash
cd server
npm run dev
```

### Start Frontend Development Server (Port `5173`)
```bash
cd client
npm run dev
```

---

## 🤖 Gemini API Key Verification

To ensure that your configured Gemini API key is valid and working with the models used in the system, you can run the built-in integration script.

The project uses the standard Google Gemini models:
- **Text Generation**: `gemini-1.5-flash`
- **Embeddings**: `text-embedding-004`

### Run Verification Test
```bash
cd server
node test_gemini.js
```

**Successful Output:**
```text
=== Testing Gemini API Integration ===
1. Testing Text Generation (gemini-1.5-flash)...
   [SUCCESS] Response: An API (Application Programming Interface)...
2. Testing Embedding Generation (text-embedding-004)...
   [SUCCESS] Embedding generated. Vector length: 768, sample: [-0.021513985...]

>>> ALL GEMINI INTEGRATIONS ARE WORKING AS EXPECTED! <<<
```

---

## 🔒 Security Practices
*   **Token Security**: JWT Access tokens are saved in-memory within the React state context (never in vulnerable `localStorage`). Refresh tokens are securely exchanged via `httpOnly`, `secure`, `sameSite: strict` HTTP cookies.
*   **Request Validation**: Enforces request parsing using **Zod** models before queries are processed.
