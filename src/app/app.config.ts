import { ApplicationConfig, provideZoneChangeDetection } from '@angular/core';
import { provideRouter, RouteReuseStrategy } from '@angular/router';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(routes),
    {
      provide: RouteReuseStrategy,
      useValue: {
        shouldDetach: () => false,
        store: () => {},
        shouldAttach: () => false,
        retrieve: () => null,
        shouldReuseRoute: () => false,
      },
    },
  ],
};
