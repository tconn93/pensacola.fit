/**
 * Custom business metrics for Pensacola.Fit.
 * Emitted via OpenTelemetry metrics SDK. Export to Grafana Cloud / Prometheus.
 *
 * Metrics tracked:
 *  - workout_plans_generated (counter): total AI-generated workout plans
 *  - meal_plans_generated (counter): total AI-generated meal plans
 *  - api_request_duration (histogram): endpoint-level latency
 *  - saga_throughput (counter): completed saga jobs
 *  - saga_failures (counter): failed saga jobs
 *  - active_users (up/down gauge): concurrent authenticated users
 */
import {
  metrics,
  Counter,
  Histogram,
  UpDownCounter,
  type Meter,
} from '@opentelemetry/api';

const METER_NAME = 'pensacola-fit';

let meter: Meter;

function getMeter(): Meter {
  if (!meter) {
    meter = metrics.getMeter(METER_NAME);
  }
  return meter;
}

// ─── Counters ────────────────────────────────────

/** Incremented each time an AI workout plan is generated successfully. */
let _workoutPlansGenerated: Counter;
export function workoutPlansGenerated(): Counter {
  if (!_workoutPlansGenerated) {
    _workoutPlansGenerated = getMeter().createCounter('workout_plans_generated', {
      description: 'Number of AI-generated workout plans',
    });
  }
  return _workoutPlansGenerated;
}

/** Incremented each time an AI meal plan is generated successfully. */
let _mealPlansGenerated: Counter;
export function mealPlansGenerated(): Counter {
  if (!_mealPlansGenerated) {
    _mealPlansGenerated = getMeter().createCounter('meal_plans_generated', {
      description: 'Number of AI-generated meal plans',
    });
  }
  return _mealPlansGenerated;
}

/** Incremented when a saga job completes successfully. */
let _sagaCompleted: Counter;
export function sagaCompleted(): Counter {
  if (!_sagaCompleted) {
    _sagaCompleted = getMeter().createCounter('saga_completed', {
      description: 'Number of saga jobs completed successfully',
    });
  }
  return _sagaCompleted;
}

/** Incremented when a saga job fails. */
let _sagaFailed: Counter;
export function sagaFailed(): Counter {
  if (!_sagaFailed) {
    _sagaFailed = getMeter().createCounter('saga_failed', {
      description: 'Number of saga jobs that failed',
    });
  }
  return _sagaFailed;
}

// ─── Histograms ──────────────────────────────────

/**
 * Record API request latency in milliseconds.
 * Labels: method, route, status_code
 */
let _apiRequestDuration: Histogram;
export function apiRequestDuration(): Histogram {
  if (!_apiRequestDuration) {
    _apiRequestDuration = getMeter().createHistogram('api_request_duration_ms', {
      description: 'API request duration in milliseconds',
      unit: 'ms',
    });
  }
  return _apiRequestDuration;
}

// ─── Gauges ──────────────────────────────────────

/** Track concurrent active users. Up on login, Down on logout/token expiry. */
let _activeUsers: UpDownCounter;
export function activeUsers(): UpDownCounter {
  if (!_activeUsers) {
    _activeUsers = getMeter().createUpDownCounter('active_users', {
      description: 'Number of concurrent authenticated users',
    });
  }
  return _activeUsers;
}

// ─── Middleware Helpers ──────────────────────────

/**
 * Express middleware: increments api_request_duration_ms histogram.
 * Add AFTER response is sent (or use response.on('finish')).
 */
export function recordApiLatency(route: string, method: string, statusCode: number, durationMs: number): void {
  apiRequestDuration().record(durationMs, {
    route,
    method,
    status_code: String(statusCode),
  });
}

/**
 * Helper: track workout plan generation.
 */
export function trackWorkoutGenerated(provider: string, model: string): void {
  workoutPlansGenerated().add(1, { provider, model });
}

/**
 * Helper: track meal plan generation.
 */
export function trackMealGenerated(provider: string, model: string): void {
  mealPlansGenerated().add(1, { provider, model });
}

/**
 * Helper: track saga completion/failure.
 */
export function trackSagaCompleted(sagaType: string): void {
  sagaCompleted().add(1, { saga_type: sagaType });
}

export function trackSagaFailed(sagaType: string, error: string): void {
  sagaFailed().add(1, { saga_type: sagaType, error: error.slice(0, 100) });
}

/**
 * Helper: track active user login/logout.
 */
export function trackUserLogin(): void {
  activeUsers().add(1);
}

export function trackUserLogout(): void {
  activeUsers().add(-1);
}
