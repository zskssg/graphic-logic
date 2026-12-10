import { describe, it, expect } from 'vitest';
import { isTestEnvironment } from '../../../src/logic/process/platform-adapter';

describe('Platform Adapter', () => {
  it('should detect the Vitest environment', () => {
    expect(isTestEnvironment()).toBe(true);
  });
});
