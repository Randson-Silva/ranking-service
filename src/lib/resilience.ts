import {
  BrokenCircuitError,
  CircuitState,
  ConsecutiveBreaker,
  ExponentialBackoff,
  circuitBreaker,
  handleWhen,
  retry,
  wrap,
} from 'cockatiel';

// Não retentar quando o circuito já estiver aberto
const dbErrorPolicy = handleWhen((err) => !(err instanceof BrokenCircuitError));

export const retryPolicy = retry(dbErrorPolicy, {
  maxAttempts: 3,
  backoff: new ExponentialBackoff({
    initialDelay: 200,
    maxDelay: 2000,
  }),
});

export const circuitBreakerPolicy = circuitBreaker(dbErrorPolicy, {
  halfOpenAfter: 15_000,
  breaker: new ConsecutiveBreaker(3),
});

retryPolicy.onRetry((data) => {
  console.warn(
    `[Resilience][Retry] Tentativa ${data.attempt} falhou. Próxima tentativa em ${data.delay}ms.`
  );
});

circuitBreakerPolicy.onBreak(() => {
  console.error('[Resilience][CircuitBreaker] Circuito ABERTO após falhas consecutivas.');
});

circuitBreakerPolicy.onHalfOpen(() => {
  console.warn('[Resilience][CircuitBreaker] Circuito HALF-OPEN. Testando recuperação...');
});

circuitBreakerPolicy.onReset(() => {
  console.info('[Resilience][CircuitBreaker] Circuito FECHADO. Serviço normalizado.');
});

export const resilientPolicy = wrap(retryPolicy, circuitBreakerPolicy);

export function getCircuitStateName(): 'Closed' | 'Open' | 'HalfOpen' | 'Isolated' {
  switch (circuitBreakerPolicy.state) {
    case CircuitState.Closed:
      return 'Closed';
    case CircuitState.Open:
      return 'Open';
    case CircuitState.HalfOpen:
      return 'HalfOpen';
    case CircuitState.Isolated:
      return 'Isolated';
    default:
      return 'Closed';
  }
}

export function isCircuitOpenError(error: unknown): boolean {
  return error instanceof BrokenCircuitError;
}
