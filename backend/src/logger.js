/**
 * Logger mínimo com timestamp ISO. Mantém a saída consistente
 * entre as camadas sem adicionar dependências.
 */
function timestamp() {
  return new Date().toISOString();
}

export const logger = {
  info: (...args) => console.log(`[${timestamp()}]`, ...args),
  warn: (...args) => console.warn(`[${timestamp()}]`, ...args),
  error: (...args) => console.error(`[${timestamp()}]`, ...args),
};
