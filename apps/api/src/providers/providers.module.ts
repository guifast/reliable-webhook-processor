import { Module } from '@nestjs/common';
import { DemoCommerceProvider } from './demo-commerce.provider';
import { GenericHmacProvider } from './generic-hmac.provider';
import { ProvidersService } from './providers.service';

@Module({
  providers: [ProvidersService, GenericHmacProvider, DemoCommerceProvider],
  exports: [ProvidersService, GenericHmacProvider, DemoCommerceProvider],
})
export class ProvidersModule {}
