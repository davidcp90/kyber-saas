Write a detailed Software Design Document (SDD) for the feature: "$ARGUMENTS".

Save it to `specs/$ARGUMENTS.sdd.md`.

Follow the exact structure of `specs/saas-template.sdd.md`. Be specific and actionable — a developer should be able to implement the feature from this spec alone without making any architectural decisions.

## Required Sections

### 1. Introduction
- **1.1 Purpose** — What problem this feature solves and why it belongs in this SaaS template.
- **1.2 Scope** — What is included and explicitly what is NOT included (to prevent scope creep).
- **1.3 Definitions** — Key terms or acronyms.

### 2. System Overview
- **2.1 Architecture** — How this feature fits into the existing 3-tier architecture. Include a Mermaid diagram showing data/request flow.
- **2.2 Tech Stack Additions** — Any new libraries or services required and why they were chosen over alternatives.

### 3. System Design
- **3.1 Data Design** — Complete Prisma model definitions with all fields, types, constraints, and relations. Show how they relate to existing models.
- **3.2 Interface Design (API)** — All NestJS endpoints with method, path, request body shape, response shape, auth requirement, and error cases.
- **3.3 UI/UX Design** — Page list, component breakdown, and how each component maps to the brutalist design system (reference the style guide in CLAUDE.md).
- **3.4 Component Architecture** — Directory layout of all new frontend files.

### 4. Security
- Auth requirements for each endpoint.
- Any data validation rules.
- Rate limiting or abuse prevention considerations.

### 5. Infrastructure
- New environment variables required (name, description, example value).
- External service dependencies.

### 6. Open Questions
- List any ambiguities that need product/stakeholder input before implementation begins.

After saving the spec, print a short summary of the key decisions made and flag any open questions that should be resolved before starting development.
