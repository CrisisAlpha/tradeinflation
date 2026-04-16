# ADR-001: Hexagonal Architecture

## Status
Accepted

## Context
Core inflation-hedge logic must remain stable despite frequent provider/API changes.

## Decision
Adopt hexagonal architecture with explicit ports/adapters. Domain logic depends only on interfaces.

## Consequences
- Easier provider swaps (LLM, vision, market data).
- Better testability with adapter contract tests.
- Slight upfront complexity in interface design.

