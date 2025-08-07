# HR Management System

## Overview

This is a comprehensive HR Management System built with a modern full-stack architecture. The application provides complete employee lifecycle management including 201 files, time tracking (DTR), request forms, payroll processing, loan management, performance evaluations, contracts, and memos/advisories. It features a React frontend with shadcn/ui components and an Express.js backend with PostgreSQL database integration.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **UI Library**: shadcn/ui components built on Radix UI primitives
- **Styling**: Tailwind CSS with CSS variables for theming
- **State Management**: TanStack Query (React Query) for server state
- **Routing**: Wouter for client-side routing
- **Forms**: React Hook Form with Zod validation
- **Build Tool**: Vite with hot module replacement

### Backend Architecture
- **Runtime**: Node.js with Express.js framework
- **Language**: TypeScript with ES modules
- **Database ORM**: Drizzle ORM with PostgreSQL dialect
- **Authentication**: Replit OpenID Connect (OIDC) with session management
- **Session Storage**: PostgreSQL-backed sessions using connect-pg-simple
- **API Pattern**: RESTful endpoints with structured error handling

### Database Design
- **Database**: PostgreSQL with Neon serverless connection
- **Schema Management**: Drizzle Kit for migrations and schema definition
- **Key Entities**:
  - Users (OIDC authentication)
  - Employees (201 files with complete personal/professional data)
  - Time logs (DTR tracking)
  - Requests (leave, overtime, document requests)
  - Payroll records with deductions and benefits
  - Loans with payment tracking
  - Performance evaluations
  - Contracts and memos

### Authentication & Authorization
- **Provider**: Replit OIDC integration
- **Session Management**: Express sessions with PostgreSQL storage
- **Security**: HTTP-only cookies, CSRF protection, secure session configuration
- **User Flow**: Automatic redirect to landing page for unauthenticated users

### Key Design Patterns
- **Monorepo Structure**: Shared schema between client and server
- **Type Safety**: End-to-end TypeScript with Zod schema validation
- **Component Architecture**: Reusable UI components with consistent design system
- **Data Fetching**: Centralized API client with error handling and caching
- **Form Management**: Consistent form patterns with validation and submission handling

## External Dependencies

### Database & Infrastructure
- **Neon Database**: Serverless PostgreSQL hosting
- **WebSocket Support**: Custom WebSocket constructor for Neon connection

### Authentication
- **Replit OIDC**: Primary authentication provider
- **OpenID Client**: OIDC implementation for Passport.js strategy

### UI & Styling
- **Radix UI**: Headless component primitives for accessibility
- **Tailwind CSS**: Utility-first CSS framework
- **Lucide React**: Icon library for consistent iconography

### Development & Build Tools
- **Vite**: Frontend build tool with development server
- **ESBuild**: Backend bundling for production
- **TSX**: TypeScript execution for development
- **Replit Plugins**: Development environment integration

### State Management & Forms
- **TanStack Query**: Server state management and caching
- **React Hook Form**: Form state management
- **Zod**: Schema validation for forms and API data