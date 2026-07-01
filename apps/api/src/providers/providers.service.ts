import { Inject, Injectable } from '@nestjs/common';
import { DemoCommerceProvider } from './demo-commerce.provider';
import { GenericHmacProvider } from './generic-hmac.provider';
import { WebhookProviderAdapter } from './provider.types';

@Injectable()
export class ProvidersService {
  private readonly providers: Map<string, WebhookProviderAdapter>;

  constructor(
    @Inject(GenericHmacProvider) generic: GenericHmacProvider,
    @Inject(DemoCommerceProvider) demoCommerce: DemoCommerceProvider,
  ) {
    const entries: Array<[string, WebhookProviderAdapter]> = [
      [generic.name, generic],
      [demoCommerce.name, demoCommerce],
    ];
    this.providers = new Map(entries);
  }

  resolve(name: string): WebhookProviderAdapter | null {
    return this.providers.get(name) ?? null;
  }
}
