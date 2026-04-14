# Social Blueprint AI Worker Service Go Upgrade Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Upgrade social-blueprint-ai worker service from TypeScript to Go while preserving existing functionality and improving performance

**Architecture:** Keep existing file structure but rewrite worker/src/index.ts in Go, maintaining the same API interface and behavior

**Tech Stack:** Go 1.22+ (targeting WebAssembly for Cloudflare Workers), preserving existing TypeScript interface

---

## Task 1: Analyze Current Worker Service

**Files:**
- Read: `/home/deepak/Work/social-blueprint-ai/worker/src/index.ts`

- [ ] **Step 1: Document current functionality**
  - List all API endpoints and their HTTP methods
  - Identify middleware (authentication, rate limiting, CORS, logging)
  - Identify dependencies (D1 database, KV store, JWT handling, Gemini AI)
  - Note environment variables used
  - Document error handling patterns

- [ ] **Step 2: Identify upgrade goals**
  - Preserve exact same API endpoints and behavior
  - Improve performance through Go compilation
  - Maintain compatibility with existing frontend
  - Keep security features (JWT validation, rate limiting, password hashing)
  - Keep integrations (D1 database, KV caching, Gemini AI)

- [ ] **Step 3: Commit analysis**

## Task 2: Create Go Implementation Structure

**Files:**
- Create: `/home/deepak/Work/social-blueprint-ai/worker/src/index_go.go`
- Create: `/home/deepak/Work/social-blueprint-ai/worker/src/index_go_test.go`

- [ ] **Step 1: Set up Go file with package declaration**
  ```go
  package main
  
  // Worker service implementation in Go
  ```

- [ ] **Step 2: Define exported functions matching TypeScript interface**
  - All HTTP handler functions for each endpoint
  - Middleware functions (auth, rate limiting, etc.)
  - Helper functions (database operations, JWT validation, etc.)
  - AI service functions (Gemini integration)

- [ ] **Step 3: Define supporting types and constants**
  - HTTP status codes and response structures
  - JWT claims and token structures
  - Database models (User, Profile, Audit)
  - Gemini request/response structures
  - Middleware function signatures

- [ ] **Step 4: Commit structure**

## Task 3: Implement Core Functions

**Files:**
- Edit: `/home/deepak/Work/social-blueprint-ai/worker/src/index_go.go`

- [ ] **Step 1: Implement HTTP routing**
  - Create router with all existing endpoints
  - Preserve exact paths and HTTP methods
  - Match TypeScript handler behavior exactly

- [ ] **Step 2: Implement authentication middleware**
  - JWT validation using HMAC-SHA256 (matches existing implementation)
  - Verify token signature and expiration
  - Extract user info from valid tokens
  - Handle token expiration and invalid tokens
  - Public path exclusions for login/register/google callbacks

- [ ] **Step 3: Implement rate limiting middleware**
  - KV-based rate limiting with TTL
  - Different limits for auth endpoints (5 attempts/15 minutes)
  - Proper headers: X-RateLimit-Limit, X-RateLimit-Remaining, X-RateLimit-Reset

- [ ] **Step 4: Implement D1 database client**
  - Wrapper around Cloudflare D1 binding
  - User, Profile, Audit model structs
  - CRUD operations for each entity type
  - Proper SQL query generation and execution

- [ ] **Step 5: Implement Gemini AI integration**
  - Raw HTTP client to Gemini API (no SDK dependency)
  - Request/response mapping matching existing implementation
  - Proper error handling for API failures
  - Support for temperature and max output tokens configuration

- [ ] **Step 6: Implement helper functions**
  - Password hashing and verification (bcryptjs equivalent)
  - Input sanitization (HTML escaping, URL validation)
  - JWT signing and verification
  - Google OAuth URL generation and callback handling
  - Stripe checkout session creation

- [ ] **Step 7: Commit core implementation**

## Task 4: Test and Verify Compatibility

**Files:**
- Edit: `/home/deepak/Work/social-blueprint-ai/worker/src/index_go_test.go`

- [ ] **Step 1: Write unit tests for each function**
  - Test JWT signing and verification
  - Test password hashing and verification
  - Test input sanitization functions
  - Test rate limiting behavior
  - Test D1 database operations
  - Test Gemini API request formatting
  - Test Google OAuth flow functions

- [ ] **Step 2: Write integration tests for endpoints**
  - Test authentication flow (login, register, token validation)
  - Test protected endpoints require valid tokens
  - Test API endpoints return correct data structures
  - Test error handling and status codes
  - Test CORS headers are present
  - Test rate limiting applies correctly
  - Test Gemini AI integration returns expected responses
  - Test Stripe checkout session creation

- [ ] **Step 3: Run tests and fix issues**
  - Run: `go test ./...`
  - Address any test failures

- [ ] **Step 4: Commit test suite**

## Task 5: Update TypeScript to Use Go Implementation

**Files:**
- Edit: `/home/deepak/Work/social-blueprint-ai/worker/src/index.ts`

- [ ] **Step 1: Replace implementation with Go wrapper**
  - Keep same export structure and initialization
  - Delegate to Go implementation via WebAssembly bridge
  - Or replace directly with Go-compiled version if build system supports it

- [ ] **Step 2: Ensure backward compatibility**
  - All existing API endpoints work unchanged
  - All existing imports and usages should work unchanged
  - No breaking changes to API contract

- [ ] **Step 3: Commit TypeScript update**

## Task 6: Build and Deploy

**Files:**
- None (build process)

- [ ] **Step 1: Build Go service for WebAssembly**
  ```bash
  GOOS=wasip1 GOARCH=wasm go build -o worker.wasm ./index_go.go
  ```

- [ ] **Step 2: Verify build produces valid WASM**
  - Check file exists and is valid WASM binary
  - Confirm size is reasonable (<1MB typically)

- [ ] **Step 3: Commit build artifacts if needed**
  - Or configure build system to compile on deploy

- [ ] **Step 4: Final commit**

## Deployment Notes

Since this is an upgrade to an existing service:
1. The Go implementation should be drop-in compatible
2. The worker should initialize and handle requests identically
3. All existing API endpoints (`/api/v1/*`) should work unchanged
4. Environment variable requirements remain the same
5. Security features (JWT validation, rate limiting, password hashing) must work identically
6. Integrations (D1 database, KV caching, Gemini AI) must work identically

## Rollback Plan

If issues occur after deployment:
1. Revert index.ts to original TypeScript implementation
2. Remove Go build artifacts
3. Redeploy previous version

## Files to Modify
- `/home/deepak/Work/social-blueprint-ai/worker/src/index.ts` - Update to use Go implementation
- `/home/deepak/Work/social-blueprint-ai/worker/src/index_go.go` - New Go implementation
- `/home/deepak/Work/social-blueprint-ai/worker/src/index_go_test.go` - Tests for Go implementation
