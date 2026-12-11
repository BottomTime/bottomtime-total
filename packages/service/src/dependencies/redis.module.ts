import { createKeyv } from '@keyv/redis';
import { CacheModuleOptions, CacheOptionsFactory } from '@nestjs/cache-manager';
import { Injectable, Logger, Module } from '@nestjs/common';

import { RedisClientType, createClient } from 'redis';

import { Config } from '../config';

export const RedisClient = Symbol('RedisClient');

const TenMinutesInMs = 1000 * 60 * 10;

@Injectable()
export class RedisCacheConfigService implements CacheOptionsFactory {
  createCacheOptions(): CacheModuleOptions {
    return {
      stores: [createKeyv(Config.redisUri)],
      ttl: TenMinutesInMs,
    };
  }
}

@Module({
  providers: [
    {
      provide: RedisClient,
      useFactory: async (): Promise<RedisClientType> => {
        const log = new Logger(RedisModule.name);
        log.debug('Creating new Redis client...');
        const client = await createClient({
          url: Config.redisUri,
        });
        await client.connect();
        return client as RedisClientType;
      },
    },
    RedisCacheConfigService,
  ],
  exports: [RedisClient, RedisCacheConfigService],
})
export class RedisModule {}
