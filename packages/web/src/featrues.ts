import { Feature } from '@bottomtime/common';

import { User as ConfigCatUser, IConfigCatClient } from '@configcat/sdk';

import { InjectionKey, Reactive, inject, reactive } from 'vue';

import { useLogger } from './logger';
import { useCurrentUser } from './store';

const log = useLogger('features');

export const FeaturesServiceKey: InjectionKey<IConfigCatClient> =
  Symbol('FeaturesService');

export type FeatureValue = Reactive<{
  isLoading: boolean;
  value: boolean;
}>;

export function useFeatureToggle(feature: Feature<boolean>): FeatureValue {
  const instance = reactive<FeatureValue>({
    isLoading: true,
    value: feature.defaultValue,
  });

  const currentUser = useCurrentUser();
  const client = inject(FeaturesServiceKey);
  if (!client) {
    throw new Error(
      'FeaturesService has not been initialized. Did you remember to call `app.provide(key, client)`?',
    );
  }

  const user: ConfigCatUser | undefined = currentUser.user
    ? new ConfigCatUser(currentUser.user.id, currentUser.user.email)
    : undefined;

  const refresh = async () => {
    try {
      instance.value = await client.getValueAsync(
        feature.key,
        feature.defaultValue,
        user,
      );
    } catch (err) {
      log.error(err instanceof Error ? err : new Error(String(err)));
    } finally {
      instance.isLoading = false;
    }
  };

  void refresh();
  client.on('configChanged', refresh);

  return instance;
}
