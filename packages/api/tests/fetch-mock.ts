import fetchMock from '@fetch-mock/jest';

import type { RouteMatcher, RouteResponse, UserRouteConfig } from 'fetch-mock';
import {
  Headers as UndiciHeaders,
  Request as UndiciRequest,
  Response as UndiciResponse,
  fetch as undiciFetch,
} from 'undici';

type LegacyCall = [RequestInfo | URL, RequestInit?];
type LegacyRouteConfig = Omit<UserRouteConfig, 'query'> & {
  query?: Record<string, unknown>;
};
type LegacyMethod = (
  matcher: RouteMatcher | LegacyRouteConfig,
  response?: RouteResponse,
) => ReturnType<typeof fetchMock.route>;
type Method = 'delete' | 'get' | 'head' | 'patch' | 'post' | 'put';

type LegacyFetchMock = Omit<typeof fetchMock, Method> & {
  [K in Method]: LegacyMethod;
} & {
  restore(): typeof fetchMock;
  done(): boolean;
  calls(): LegacyCall[];
};

const legacyFetchMock = fetchMock as LegacyFetchMock;
Object.assign(fetchMock.config, {
  fetch: undiciFetch,
  Headers: UndiciHeaders,
  Request: UndiciRequest,
  Response: UndiciResponse,
});
Object.assign(globalThis, {
  Headers: UndiciHeaders,
  Request: UndiciRequest,
  Response: UndiciResponse,
});

function isLegacyRouteConfig(
  matcher: RouteMatcher | LegacyRouteConfig,
): matcher is LegacyRouteConfig {
  return (
    typeof matcher === 'object' &&
    matcher !== null &&
    !(matcher instanceof RegExp) &&
    !(matcher instanceof URL) &&
    'url' in matcher
  );
}

function normalizeUrlMatcher(
  matcher: UserRouteConfig['url'],
): UserRouteConfig['url'] {
  if (typeof matcher !== 'string') return matcher;
  if (matcher.startsWith('begin:')) {
    return { begin: new URL(matcher.slice(6), 'http://localhost').toString() };
  }
  if (matcher.startsWith('end:')) return { end: matcher.slice(4) };
  if (matcher.startsWith('glob:')) return { glob: matcher.slice(5) };
  if (matcher.startsWith('express:')) return { express: matcher.slice(8) };
  return matcher;
}

function route(method: string): LegacyMethod {
  return (matcher, response) => {
    fetchMock.mockGlobal();
    let config: UserRouteConfig;
    if (isLegacyRouteConfig(matcher)) {
      const { query, url, ...rest } = matcher;
      config = {
        ...rest,
        url: normalizeUrlMatcher(url),
        ...(query
          ? {
              query: Object.fromEntries(
                Object.entries(query)
                  .filter(
                    (entry): entry is [string, string | number | boolean] =>
                      entry[1] !== undefined,
                  )
                  .map(([key, value]) => [key, String(value)]),
              ),
            }
          : {}),
      };
    } else if (typeof matcher === 'function') {
      config = { matcherFunction: matcher };
    } else {
      config = { url: normalizeUrlMatcher(matcher) };
    }

    return fetchMock.route({
      ...config,
      method,
      ...(response === undefined ? {} : { response }),
    });
  };
}

legacyFetchMock.delete = route('DELETE');
legacyFetchMock.get = route('GET');
legacyFetchMock.head = route('HEAD');
legacyFetchMock.patch = route('PATCH');
legacyFetchMock.post = route('POST');
legacyFetchMock.put = route('PUT');
legacyFetchMock.restore = () => fetchMock.mockRestore();
legacyFetchMock.done = () => fetchMock.callHistory.done();
legacyFetchMock.calls = () =>
  fetchMock.callHistory.calls().map(({ args }) => args as LegacyCall);

export default legacyFetchMock;
