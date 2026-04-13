# Social Blueprint AI Go Migration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Migrate Social Blueprint AI worker from TypeScript to Go for Cloudflare Workers WASM with improved performance

**Architecture:** Convert Hono TypeScript worker to Go using Hono Go. Maintain D1 database, KV caching, JWT auth, and Gemini AI integration.

**Tech Stack:** Go 1.22+, Hono Go, Cloudflare Workers WASM, D1, KV

---

## Task 1: Setup Go Project Structure

**Files:**
- Create: `/home/deepak/Work/social-blueprint-go/main.go`
- Create: `/home/deepak/Work/social-blueprint-go/go.mod`

- [ ] **Step 1: Initialize Go module**

```bash
mkdir -p /home/deepak/Work/social-blueprint-go
cd /home/deepak/Work/social-blueprint-go
go mod init github.com/sdachary/social-blueprint-go
```

- [ ] **Step 2: Basic main.go**

```go
package main

import (
	"fmt"
	"os"
)

func main() {
	port := os.Getenv("PORT", "8080")
	fmt.Printf("Social Blueprint AI Go on port %s\n", port)
}
```

- [ ] **Step 3: Commit**

---

## Task 2: Implement JWT Authentication

**Files:**
- Create: `/home/deepak/Work/social-blueprint-go/auth/jwt.go`

- [ ] **Step 1: Implement JWT with HMAC**

```go
// auth/jwt.go
package auth

import (
	"crypto/hmac"
	"crypto/sha256"
	"encoding/base64"
	"encoding/json"
	"errors"
	"strings"
	"time"
)

var (
	ErrInvalidToken = errors.New("invalid token")
	ErrExpiredToken = errors.New("token expired")
	ErrMissingSecret = errors.New("JWT_SECRET is required")
)

type Claims struct {
	UserID int    `json:"user_id"`
	Email  string `json:"email"`
	Exp   int64  `json:"exp"`
	Iat   int64  `json:"iat"`
}

func GenerateToken(secret string, userID int, email string) (string, error) {
	if secret == "" {
		return "", ErrMissingSecret
	}
	
	now := time.Now().Unix()
	claims := Claims{
		UserID: userID,
		Email:  email,
		Exp:    now + 86400,
		Iat:    now,
	}
	
	claimsJSON, err := json.Marshal(claims)
	if err != nil {
		return "", err
	}
	
	// Create signature
	h := hmac.New(sha256.New, []byte(secret))
	h.Write(claimsJSON)
	signature := base64.URLEncoding.EncodeToString(h.Sum(nil))
	
	// token = base64(claims) + "." + signature
	token := base64.URLEncoding.EncodeToString(claimsJSON) + "." + signature
	return token, nil
}

func VerifyToken(secret, token string) (*Claims, error) {
	if secret == "" {
		return nil, ErrMissingSecret
	}
	
	parts := strings.Split(token, ".")
	if len(parts) != 2 {
		return nil, ErrInvalidToken
	}
	
	claimsJSON, err := base64.URLEncoding.DecodeString(parts[0])
	if err != nil {
		return nil, ErrInvalidToken
	}
	
	// Verify signature
	h := hmac.New(sha256.New, []byte(secret))
	h.Write(claimsJSON)
	expectedSig := base64.URLEncoding.EncodeToString(h.Sum(nil))
	
	if parts[1] != expectedSig {
		return nil, ErrInvalidToken
	}
	
	var claims Claims
	if err := json.Unmarshal(claimsJSON, &claims); err != nil {
		return nil, ErrInvalidToken
	}
	
	if claims.Exp < time.Now().Unix() {
		return nil, ErrExpiredToken
	}
	
	return &claims, nil
}
```

- [ ] **Step 2: Write tests**

```go
func TestJWT(t *testing.T) {
	secret := "test-secret"
	
	token, err := GenerateToken(secret, 1, "test@example.com")
	if err != nil {
		t.Fatalf("Failed to generate token: %v", err)
	}
	
	claims, err := VerifyToken(secret, token)
	if err != nil {
		t.Fatalf("Failed to verify token: %v", err)
	}
	
	if claims.UserID != 1 {
		t.Errorf("Expected userID 1, got %d", claims.UserID)
	}
	
	// Test invalid secret
	_, err = VerifyToken("wrong-secret", token)
	if err != ErrInvalidToken {
		t.Error("Should reject wrong secret")
	}
}
```

- [ ] **Step 3: Commit**

---

## Task 3: Implement D1 Database

**Files:**
- Create: `/home/deepak/Work/social-blueprint-go/db/d1.go`

- [ ] **Step 1: Implement D1 client**

```go
// db/d1.go
package db

import (
	"context"
	"encoding/json"
	"fmt"
)

type D1Client struct {
	binding D1Database // Cloudflare D1 binding
}

type D1Database interface {
	Execute(ctx context.Context, query string, params ...interface{}) (D1Result, error)
}

type D1Result struct {
	Success bool `json:"success"`
	Changes int  `json:"changes"`
}

func NewD1Client(binding D1Database) *D1Client {
	return &D1Client{binding: binding}
}

type User struct {
	ID               int    `json:"id"`
	Email            string `json:"email"`
	PasswordHash     string `json:"password_hash"`
	GoogleID         string `json:"google_id"`
	SubscriptionPlan string `json:"subscription_plan"`
	CreatedAt        string `json:"created_at"`
}

func (d *D1Client) CreateUser(ctx context.Context, email, passwordHash string) (*User, error) {
	result, err := d.binding.Execute(ctx,
		"INSERT INTO users (email, password_hash, subscription_plan) VALUES (?, ?, 'free') RETURNING *",
		email, passwordHash,
	)
	if err != nil {
		return nil, err
	}
	
	if !result.Success {
		return nil, fmt.Errorf("failed to create user")
	}
	
	return &User{
		Email:            email,
		PasswordHash:     passwordHash,
		SubscriptionPlan: "free",
	}, nil
}

func (d *D1Client) GetUserByEmail(ctx context.Context, email string) (*User, error) {
	// D1 doesn't support SELECT in Execute, use raw query
	result, err := d.binding.Execute(ctx,
		"SELECT * FROM users WHERE email = ?",
		email,
	)
	if err != nil {
		return nil, err
	}
	
	// Parse result - D1 returns JSON
	var users []User
	if err := json.Unmarshal([]byte(resultString), &users); err != nil {
		return nil, err
	}
	
	if len(users) == 0 {
		return nil, nil
	}
	
	return &users[0], nil
}
```

- [ ] **Step 2: Commit**

---

## Task 4: Implement Gemini AI Integration

**Files:**
- Create: `/home/deepak/Work/social-blueprint-go/ai/gemini.go`

- [ ] **Step 1: Implement Gemini client**

```go
// ai/gemini.go
package ai

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"net/http"
)

type GeminiClient struct {
	apiKey string
	client *http.Client
}

type GeminiRequest struct {
	Contents []Content `json:"contents"`
	GenerationConfig GenerationConfig `json:"generationConfig"`
}

type Content struct {
	Role  string `json:"role"`
	Parts  []Part `json:"parts"`
}

type Part struct {
	Text string `json:"text"`
}

type GenerationConfig struct {
	Temperature     float64 `json:"temperature,omitempty"`
	MaxOutputTokens int     `json:"maxOutputTokens,omitempty"`
}

type GeminiResponse struct {
	Candidates []Candidate `json:"candidates"`
	UsageMetadata UsageMetadata `json:"usageMetadata"`
}

type Candidate struct {
	Content Content `json:"content"`
}

type UsageMetadata struct {
	TotalTokenCount int `json:"totalTokenCount"`
}

func NewGeminiClient(apiKey string) *GeminiClient {
	return &GeminiClient{
		apiKey: apiKey,
		client: &http.Client{},
	}
}

func (g *GeminiClient) GenerateContent(ctx context.Context, prompt string) (string, error) {
	url := fmt.Sprintf("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=%s", g.apiKey)
	
	req := GeminiRequest{
		Contents: []Content{
			{Role: "user", Parts: []Part{{Text: prompt}}},
		},
		GenerationConfig: GenerationConfig{
			Temperature:     0.7,
			MaxOutputTokens: 2048,
		},
	}
	
	body, err := json.Marshal(req)
	if err != nil {
		return "", err
	}
	
	httpReq, err := http.NewRequestWithContext(ctx, "POST", url, bytes.NewReader(body))
	if err != nil {
		return "", err
	}
	
	httpReq.Header.Set("Content-Type", "application/json")
	
	resp, err := g.client.Do(httpReq)
	if err != nil {
		return "", err
	}
	defer resp.Body.Close()
	
	var geminiResp GeminiResponse
	if err := json.NewDecoder(resp.Body).Decode(&geminiResp); err != nil {
		return "", err
	}
	
	if len(geminiResp.Candidates) == 0 {
		return "", fmt.Errorf("no response from Gemini")
	}
	
	return geminiResp.Candidates[0].Content.Parts[0].Text, nil
}
```

- [ ] **Step 2: Add retry logic**

```go
func (g *GeminiClient) GenerateWithRetry(ctx context.Context, prompt string, maxRetries int) (string, error) {
	var lastErr error
	for i := 0; i < maxRetries; i++ {
		result, err := g.GenerateContent(ctx, prompt)
		if err == nil {
			return result, nil
		}
		lastErr = err
		// Exponential backoff could be added here
	}
	return "", lastErr
}
```

- [ ] **Step 3: Commit**

---

## Task 5: Implement Rate Limiting

**Files:**
- Create: `/home/deepak/Work/social-blueprint-go/middleware/ratelimit.go`

- [ ] **Step 1: Implement KV-based rate limiting**

```go
// middleware/ratelimit.go
package middleware

import (
	"context"
	"fmt"
	"strconv"
	"time"
)

type RateLimiter struct {
	kv KVNamespace // Cloudflare KV binding
}

type KVNamespace interface {
	Get(ctx context.Context, key string) (string, error)
	Put(ctx context.Context, key string, value string, opts ...PutOption) error
}

type PutOption struct {
	ExpirationTtl int
}

func NewRateLimiter(kv KVNamespace) *RateLimiter {
	return &RateLimiter{kv: kv}
}

func (r *RateLimiter) Check(ctx context.Context, key string, limit int, windowSeconds int) error {
	countStr, err := r.kv.Get(ctx, key)
	if err == nil && countStr != "" {
		count, _ := strconv.Atoi(countStr)
		if count >= limit {
			return fmt.Errorf("rate limit exceeded")
		}
	}
	
	// Increment
	count := 1
	if countStr != "" {
		count, _ = strconv.Atoi(countStr)
		count++
	}
	
	err = r.kv.Put(ctx, key, strconv.Itoa(count), PutOption{
		ExpirationTtl: windowSeconds,
	})
	if err != nil {
		return err
	}
	
	return nil
}
```

- [ ] **Step 2: Commit**

---

## Task 6: Build and Deploy

**Files:**
- None (deployment)

- [ ] **Step 1: Build WASM**

Build for Cloudflare Workers WASI:

```bash
GOOS=wasip1 GOARCH=wasm go build -o social-blueprint.wasm .
```

**Note:** After build, commit and push to trigger Cloudflare auto-deployment.

- [ ] **Step 2: Commit and push to trigger deployment**

The repo is connected to Cloudflare - push will auto-deploy.

```bash
git add .
git commit -m "feat: add Go worker for Cloudflare Workers"
git push
```

- [ ] **Step 3: Commit**