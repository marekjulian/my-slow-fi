import { Global, Module } from '@nestjs/common';
import { parseEnv } from './env.schema.js';

export const APP_CONFIG = Symbol('APP_CONFIG');

@Global()
@Module({
  providers: [
    {
      provide: APP_CONFIG,
      useFactory: () => {
        const config = parseEnv(process.env);
        // A bad environment is a deployment bug: fail fast at startup.
        if (!config.ok) {
          throw new Error(
            `${config.error.message}: ${JSON.stringify(config.error.details, null, 2)}`,
          );
        }
        return config.value;
      },
    },
  ],
  exports: [APP_CONFIG],
})
export class ConfigModule {}
