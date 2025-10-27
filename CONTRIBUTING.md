# Contributing to ekom-cli

Thank you for your interest in contributing to ekom-cli! This document provides guidelines for contributing to the project.

## Getting Started

1. Fork the repository
2. Clone your fork: `git clone https://github.com/your-username/ekom-cli.git`
3. Install dependencies: `npm install`
4. Create a branch: `git checkout -b feature/your-feature-name`

## Development Setup

```bash
# Install dependencies
npm install

# Build the project
npm run build

# Set your API key
export ANTHROPIC_API_KEY="your-key-here"

# Run the CLI
node dist/index.js --help
```

## Project Structure

```
src/
├── index.ts              # CLI entry point
├── http.ts               # HTTP client
├── extract.ts            # HTML/JSON-LD extraction
├── anthro.ts             # Anthropic API client
├── prompts.ts            # Prompt builders
├── schemas.ts            # Zod validation schemas
├── utils/
│   └── output.ts         # Output file management
└── commands/
    ├── audit.ts          # Audit command
    ├── fix.ts            # Fix command
    └── simulate.ts       # Simulate command
```

## Making Changes

1. **Write clean code**
   - Follow TypeScript best practices
   - Use meaningful variable names
   - Add comments for complex logic

2. **Update tests**
   - Add tests for new features
   - Ensure existing tests pass

3. **Update documentation**
   - Update README.md if adding new features
   - Add JSDoc comments to functions
   - Update relevant .md files

4. **Build and test**
   ```bash
   npm run build
   node dist/index.js audit <test-url> --brand "Test"
   ```

## Commit Guidelines

We follow conventional commits:

- `feat:` New feature
- `fix:` Bug fix
- `docs:` Documentation changes
- `refactor:` Code refactoring
- `test:` Adding tests
- `chore:` Maintenance tasks

Example:
```
feat: add support for custom user agents

- Add --user-agent flag to all commands
- Update http.ts to use custom UA
- Add documentation to README
```

## Pull Request Process

1. Update the README.md with details of changes if needed
2. Update the version numbers following [SemVer](http://semver.org/)
3. The PR will be merged once you have sign-off from a maintainer

## Code Style

- Use TypeScript strict mode
- Use ESM modules
- Prefer `async/await` over callbacks
- Use meaningful variable names
- Keep functions small and focused
- Add error handling

## Testing

```bash
# Manual testing
npm run build
node dist/index.js audit "https://example.com/product" --brand "Test"

# Check for TypeScript errors
npx tsc --noEmit
```

## Areas for Contribution

- [ ] Add unit tests (Jest)
- [ ] Add integration tests
- [ ] Support more e-commerce platforms
- [ ] Add caching layer (Redis)
- [ ] Add rate limiting
- [ ] Improve error messages
- [ ] Add progress bars for bulk audits
- [ ] Add CSV export
- [ ] Add comparison reports
- [ ] Add visualization/charts

## Questions?

Open an issue or reach out to the maintainers.

## License

By contributing, you agree that your contributions will be licensed under the MIT License.
