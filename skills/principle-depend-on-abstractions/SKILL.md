---
name: principle-depend-on-abstractions
description: "Apply when wiring domain logic to I/O, persistence, clocks, or external services so core domain policies depend on narrow inward-facing ports rather than concrete infrastructure adapters."
disable-model-invocation: true
---

# Depend on Abstractions

## Rule

Invert infrastructure dependencies so core domain and application logic depend only on narrow, caller-owned domain ports, wired at the composition root:

1. **Inward Dependency Rule**: Domain ports use domain types only—never ORM sessions, SQL cursors, adapter aliases, or vendor exceptions.
2. **Explicit Constructor DI**: Wire required ports at startup and fail fast if missing; translate vendor errors into declared domain errors in adapters.
3. **Interface Segregation**: Keep ports narrow (1–3 cohesive methods) with explicit domain error sets.
4. **Anti-Over-Abstraction Seam**: Abstract only at external I/O, non-determinism, `>= 2` production implementations, or named inversion boundaries.

Re-read this full leaf `SKILL.md` before implementing or verifying.

## Engineering Rationale

- Inverting dependencies isolates domain invariants from framework churn and network/storage failures, enabling deterministic in-memory domain tests with fake clocks and ID ports.
- Eager startup validation at the composition root catches missing bindings before traffic arrives, whereas lazy resolution defers crashes to runtime requests.
- Translating vendor exceptions inside outer adapters prevents leaky abstractions and keeps domain error handling deterministic.
- Requiring an explicit I/O, non-determinism, policy-inversion, or `>= 2` production-implementation seam eliminates speculative "interface-itis" without sacrificing testability.

### Detailed Rules & Mechanisms

Invert infrastructure dependencies so core domain and application logic depend only on narrow, domain-owned port abstractions, while concrete adapters are wired at the composition root:
- **Inward Dependency Rule**: Unlike 3-tier horizontal layering where business logic depends directly on a concrete persistence layer, hexagonal ports and adapters require domain entities and application use cases to define narrow port interfaces in domain types (never leaking ORM sessions, SQL cursors, aliased/nested adapter types, or vendor exceptions in port signatures). Outer adapters implement caller-owned ports and delegate to database drivers, HTTP clients, message brokers, clocks, or external SDKs.
- **Explicit Constructor DI & Startup Fail-Fast**: Inject required ports explicitly through constructors or factories wired once at the composition root, failing fast at startup before readiness or request handling if any required port is missing; ban service locators, hidden module singletons, and direct built-in I/O/clock/RNG calls inside domain modules. Outer adapters MUST translate vendor/transport failures into the port's declared typed domain errors.
- **Interface Segregation on Ports**: Keep ports narrow and caller-owned (typically 1–3 cohesive methods) with explicitly declared domain error sets, avoiding fat repository mirrors that force adapters and test doubles into unused stubs.
- **Anti-Over-Abstraction Seam Precedence**: Require an interface ONLY at: (a) external I/O or non-determinism (clock, RNG, ID generation), (b) `>= 2` non-test-double production implementations, or (c) an explicit cross-module dependency-inversion boundary naming the protected consumer and direction. Do NOT create speculative 1:1 `IFoo` wrappers for pure deterministic helpers solely because a test fake or cross-module call exists.

### Multi-Stack Mechanism Matrix

| Stack | Domain Port Definition | Explicit Injection & Composition Root |
|---|---|---|
| Python 3.14+ | `typing.Protocol` in domain module using domain types | Constructor parameters wired & validated in app entrypoint |
| TypeScript / Node.js | Structural `interface` owned by domain/use-case module | Constructor or factory options wired eagerly at startup |
| Go | Small consumer-defined `interface` in caller package | Accept interfaces, return concrete structs; wire in `main` |
| PHP 8.3+ | Domain `interface` implemented by `final readonly class` adapter | Constructor promotion wired & eagerly resolved at bootstrap |
| Java 17+ / C# | Domain `interface` + `final`/`sealed` outer adapters | Explicit constructor DI wired & validated in composition root |

### Companion Skills

Companion skills: `principle-bound-indirection-and-state`, `principle-make-invalid-states-unrepresentable`, `principle-validate-once-at-ingress` (local); sibling M3 skills `oop-and-domain-modeling`, `clean-code-from-day-1`.

## Violation Smell

- Domain/use-case modules importing ORM/SQL/HTTP/SDK packages directly or transitively via shared/barrel re-exports, or calling built-in I/O (`open()`, `fs`, `time.Now()`, `os.Getenv`) inline.
- Global container / `ServiceLocator.get(...)` lookups, lazy first-request binding failures, or raw vendor exceptions escaping adapter boundaries.
- Speculative 1:1 interfaces (`IPriceCalculator` / `PriceCalculatorImpl`) wrapping pure deterministic calculation logic justified only by a single test double.
- 15-method repository interfaces where callers use one method and tests stub out the unused 14.

## Verification Criterion

- **Transitive Isolation & Built-in I/O Check**: Audit domain/application source paths for direct and transitive imports (including local re-exports) of adapter, ORM, SQL, HTTP, or vendor SDK modules, alias/nested adapter types in port signatures, and direct built-in I/O, clock, or RNG calls; count MUST equal `0` (verified with a negative fixture).
- **Startup Wiring & Adapter Error-Translation Tests**: Verify eager bootstrap/startup tests omit each required port binding in turn and fail before readiness/request handling; for each port's declared error taxonomy, run fault-injected adapter contract tests asserting callers receive typed domain port errors rather than raw driver exceptions.
- **ISP, Seam & Compaction Check**: Verify every new port has cohesive caller-scoped methods (`0` unused stubbed methods) backed by an I/O seam, non-determinism boundary, named cross-module inversion boundary, or `>= 2` non-test-double production implementations. Verify the first 900 body characters retain core rules and the full-skill re-read directive.
