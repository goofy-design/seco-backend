# Express TypeScript Authentication API with Supabase

A simple Node.js Express application with TypeScript that includes authentication functionality using Supabase as the database

## Features

- User registration and login
- JWT authentication
- Password reset functionality
- TypeScript support
- Supabase database integration

## Prerequisites

- Node.js (v14 or higher)
- npm or yarn
- Supabase account

## Setup

1. Clone the repository:

```bash
git clone <repository-url>
cd <repository-directory>
```

2. Install dependencies:

```bash
npm install
```

3. Create a `.env` file in the root directory with the following content:

```
PORT=3000
JWT_SECRET=your-super-secret-key-change-this
JWT_EXPIRES_IN=1d
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-specific-password

# Supabase credentials
SUPABASE_URL=https://your-project-id.supabase.co
SUPABASE_KEY=your-supabase-anon-key
```

4. Set up Supabase:

   - Create a new project in Supabase
   - Get your project URL and anon key from the project settings
   - Run the SQL migration script in `supabase/migrations/create_users_table.sql` in the Supabase SQL editor

5. Build the TypeScript code:

```bash
npm run build
```

6. Start the server:

```bash
npm start
```

For development with hot reloading:

```bash
npm run dev
```

## API Endpoints

### Authentication

- **Signup**: `POST /api/auth/signup`

  - Body: `{ "email": "user@example.com", "password": "password123" }`

- **Login**: `POST /api/auth/login`

  - Body: `{ "email": "user@example.com", "password": "password123" }`

- **Forgot Password**: `POST /api/auth/forgot-password`

  - Body: `{ "email": "user@example.com" }`

- **Reset Password**: `POST /api/auth/reset-password`

  - Body: `{ "token": "reset-token", "password": "new-password" }`

- **Get Profile** (Protected Route): `GET /api/auth/profile`
  - Header: `Authorization: Bearer your-jwt-token`

## Project Structure

```
├── src/
│   ├── config/
│   │   └── supabase.ts       # Supabase client configuration
│   │   └── supabase.ts       # Supabase client configuration
│   ├── controllers/
│   │   └── authController.ts # Authentication controller
│   ├── middleware/
│   │   └── auth.ts           # Authentication middleware
│   ├── models/
│   │   └── User.ts           # User model and database operations
│   ├── routes/
│   │   └── authRoutes.ts     # Authentication routes
│   └── index.ts              # Main application file
├── supabase/
│   └── migrations/
│       └── create_users_table.sql # SQL migration for users table
├── .env.example              # Example environment variables
├── package.json              # Project dependencies
├── tsconfig.json             # TypeScript configuration
└── README.md                 # Project documentation
```

## License.

MIT
