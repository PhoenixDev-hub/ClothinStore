import helmet from '@fastify/helmet';
import type { NestFastifyApplication } from '@nestjs/platform-fastify';

// A API só serve JSON em produção: nada de scripts, estilos, frames ou forms.
const API_CSP = {
  defaultSrc: ["'none'"],
  baseUri: ["'none'"],
  formAction: ["'none'"],
  frameAncestors: ["'none'"],
  objectSrc: ["'none'"],
};

// O Swagger UI só existe fora de produção e carrega tudo da própria origem.
const SWAGGER_CSP = {
  defaultSrc: ["'none'"],
  scriptSrc: ["'self'"],
  // Swagger UI usa style inline; scripts continuam sem 'unsafe-inline'.
  styleSrc: ["'self'", "'unsafe-inline'"],
  imgSrc: ["'self'", 'data:'],
  fontSrc: ["'self'", 'data:'],
  connectSrc: ["'self'"],
  baseUri: ["'self'"],
  formAction: ["'self'"],
  frameAncestors: ["'none'"],
  objectSrc: ["'none'"],
};

export async function registerSecurityHeaders(
  app: NestFastifyApplication,
  isProduction: boolean,
): Promise<void> {
  await app.register(helmet, {
    contentSecurityPolicy: {
      // Sem os defaults do Helmet (style-src https: 'unsafe-inline', etc.).
      useDefaults: false,
      directives: isProduction ? API_CSP : SWAGGER_CSP,
    },
  });
}
