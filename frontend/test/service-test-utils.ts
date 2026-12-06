import '@angular/compiler';
import { createEnvironmentInjector, Injector, runInInjectionContext } from '@angular/core';
import type { Provider, Type } from '@angular/core';

export function createService<T>(service: Type<T>, providers: Provider[] = []) {
  const injector = createEnvironmentInjector([service, ...providers], Injector.NULL);
  const instance = runInInjectionContext(injector, () => injector.get(service));
  return { instance, destroy: () => injector.destroy() };
}
