# Core Module - Generic, Reusable Foundation

This directory contains **completely isolated, vendor-agnostic, reusable** core modules that can be used in any project with zero dependencies on project-specific code.

## Structure

```
src/core/
├── config/          # Configuration management (env-agnostic)
├── storage/         # Storage abstraction (vendor-agnostic)
├── types/           # Shared type definitions
├── validation/      # Reusable validation system
├── errors/          # Error handling system
├── di/              # Dependency injection container
└── README.md        # This file
```

## Modules

### 1. Config (`config/`)

**Vendor-agnostic configuration system**

- `config-manager.ts` - Generic config manager (works with any source)
- `app-config.ts` - Project-specific config schema (customize for your project)

**Usage:**
```typescript
import { createConfigManager } from './core/config/config-manager';

// Use environment variables
const config = createConfigManager({ prefix: 'MYAPP_' });

// Or use static config
const config = createConfigManager({
  staticConfig: { API_URL: 'https://api.example.com' }
});

const value = config.get('API_URL');
```

### 2. Storage (`storage/`)

**Vendor-agnostic storage abstraction**

- Supports: localStorage, sessionStorage, memory, custom implementations
- Same interface for all backends

**Usage:**
```typescript
import { createStorageAdapter } from './core/storage/storage-adapter';

const storage = createStorageAdapter('localStorage', 'myapp_');
storage.set('key', { data: 'value' });
const data = storage.get('key');
```

### 3. Types (`types/`)

**Shared type definitions**

- Generic interfaces: `Result`, `PaginatedResult`, `IRepository`, etc.
- No project-specific types

### 4. Validation (`validation/`)

**Reusable validation system**

- Generic validation rules
- Composable validators
- No project-specific rules

**Usage:**
```typescript
import { Validator, Validators } from './core/validation/validator';

const validator = new Validator<ContactForm>()
  .addRule('email', Validators.email())
  .addRule('name', Validators.required());

const result = validator.validate(formData);
```

### 5. Errors (`errors/`)

**Centralized error handling**

- Error codes enum
- Consistent error formatting
- User-friendly error messages

**Usage:**
```typescript
import { ErrorHandler, ErrorCode } from './core/errors/error-handler';

try {
  // ...
} catch (error) {
  const appError = ErrorHandler.fromError(error);
  const userMessage = ErrorHandler.handle(error);
}
```

### 6. Dependency Injection (`di/`)

**Simple DI container**

- Service registration
- Singleton support
- Type-safe service identifiers

**Usage:**
```typescript
import { container, ServiceIds } from './core/di/container';

// Register
container.register(ServiceIds.EmailService, () => new EmailService());

// Resolve
const emailService = container.resolve<EmailService>(ServiceIds.EmailService);
```

## Using in Other Projects

1. **Copy the `core/` directory** to your project
2. **Customize `app-config.ts`** with your configuration schema
3. **Use the modules** as needed - they're completely independent

## Benefits

- ✅ **Zero Dependencies** - No project-specific code
- ✅ **Vendor-Agnostic** - Works with any backend/storage/config source
- ✅ **Type-Safe** - Full TypeScript support
- ✅ **Testable** - Easy to mock and test
- ✅ **Reusable** - Copy to any project

## Principles

- **Isolation**: Each module is independent
- **Abstraction**: Interfaces, not implementations
- **Configuration**: Everything is configurable
- **Type Safety**: Full TypeScript support
- **No Side Effects**: Pure functions where possible



