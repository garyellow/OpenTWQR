import '@testing-library/jest-dom/vitest';

if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
  window.scrollTo = () => {};
}
