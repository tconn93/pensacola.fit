/**
 * Domain entity for User Profile (Hexagonal domain layer).
 * Re-exports canonical Profile type per ADR-005 (DRY, centralized validation contracts).
 * Immutable, type-safe for use cases and sagas.
 *
 * @see {@link ../../../../domain/types#Profile}
 */
export type { Profile as UserProfile } from '../../../../domain/types.js';
