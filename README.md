# Tigernate

Tigernate는 Next.js, Vue 같은 JavaScript/TypeScript 애플리케이션에서 HTTP 통신을 Repository 패턴으로 다루기 위한 TypeScript 전용 라이브러리입니다.

## 설치

```bash
npm install tigernate axios tsyringe reflect-metadata
```

`axios`는 optional peer dependency입니다. 기본 제공되는 `AxiosHttpClient`(`tigernate/axios`)를 쓸 때만 필요하고, 직접 `HttpClient`를 구현한다면 설치하지 않아도 됩니다.

## 주요 기능

- `HttpClient` 인터페이스 기반 HTTP 어댑터
- `AxiosHttpClient` 제공 (`tigernate/axios`)
- `@Repository`, `@Get`, `@Post` 기반 OpenFeign 스타일 선언형 API
- `HttpRepository`의 기본 HTTP 요청/응답 처리
- `RestRepository`의 class-transformer 기반 요청/응답 객체 변환
- request/response interceptor
- `@Signal`을 통한 AbortSignal 기반 요청 취소
- HTTP status별 에러 listener 등록
- `tsyringe` DI 컨테이너 등록 지원

## 빠른 사용 예제

```ts
import "reflect-metadata";
import { container } from "tsyringe";
import { Body, Get, PathVariable, Post, Repository } from "tigernate";
import { registerTigernate } from "tigernate/axios";

class User {
  id!: number;
  name!: string;
  age!: number;
}

registerTigernate(container, {
  baseURL: "https://api.example.com",
});

@Repository()
class UserRepository {
  @Get({ path: "/users/{id}", responseClass: User })
  public getUser(@PathVariable("id") id: number): Promise<User> {
    throw new Error("dummy");
  }

  @Post({ path: "/users" })
  public addUser(@Body() user: User): Promise<void> {
    throw new Error("dummy");
  }
}

const userRepository = new UserRepository();
const user = await userRepository.getUser(1);
```

dummy method body는 타입 체크를 위한 자리입니다. Tigernate의 method decorator가 런타임에 method 구현을 HTTP 요청으로 교체하므로 실제로 실행되지 않습니다.

## Decorator API

```ts
import {
  Body,
  Get,
  Header,
  PathVariable,
  Post,
  QueryParam,
  Repository,
} from "tigernate";

@Repository({ path: "https://api.example.com" })
class UserRepository {
  @Get({ path: "/users", params: { active: true }, responseClass: User })
  public findAll(): Promise<User[]> {
    throw new Error("dummy");
  }

  @Get({ path: "/users/{userId}", responseClass: User })
  public get(@PathVariable("userId") userId: number): Promise<User> {
    throw new Error("dummy");
  }

  @Post({
    path: "/users",
    headers: { Authorization: "Foo" },
    params: { source: "admin" },
  })
  public create(
    @QueryParam("debug") debug: boolean,
    @Header("X-Request-Id") requestId: string,
    @Body() user: User,
  ): Promise<void> {
    throw new Error("dummy");
  }
}
```

`responseClass`를 지정하면 `class-transformer`의 `plainToInstance`로 응답을 class instance로 변환합니다. 배열 응답도 같은 방식으로 처리하므로 `@Get({ path: "/users", responseClass: User })`처럼 사용하면 됩니다. `responseClass`가 없으면 JSON 응답은 plain object/array 그대로 반환합니다. TypeScript의 method return type은 런타임에 사라지므로 변환이 필요하면 `responseClass`를 함께 넘겨야 합니다.

## HTTP Client 설정

Tigernate는 기본 HTTP client로 Axios를 사용합니다. Axios 관련 API는 `tigernate/axios`에서 import합니다.

```ts
import "reflect-metadata";
import { container } from "tsyringe";
import { registerTigernate } from "tigernate/axios";

registerTigernate(container, {
  baseURL: "https://api.example.com",
  timeout: 5000,
});
```

배열 query parameter 직렬화 방식은 `querySerialization.arrayFormat`으로 설정할 수 있습니다. 기본값은 `repeat`입니다.

```ts
registerTigernate(container, {
  baseURL: "https://api.example.com",
  querySerialization: {
    arrayFormat: "repeat", // ids=1&ids=2
    // arrayFormat: "brackets", // ids[]=1&ids[]=2
    // arrayFormat: "comma", // ids=1,2
  },
});
```

## Interceptor

요청을 보내기 직전에 공통 헤더나 옵션을 바꾸려면 `requestInterceptor`를 사용합니다. 인터셉터가 반환한 `HttpRequest`가 실제 HTTP client로 전달됩니다.

```ts
registerTigernate(container, {
  baseURL: "https://api.example.com",
  requestInterceptor: async (request) => ({
    ...request,
    headers: {
      ...request.headers,
      Authorization: `Bearer ${await getAccessToken()}`,
      "X-Request-Id": crypto.randomUUID(),
    },
  }),
});
```

성공 응답을 호출부에 전달하기 전에 가공하려면 `responseInterceptor`를 사용합니다. 인터셉터가 반환한 `HttpResponse`가 최종 응답으로 사용됩니다. 응답 데이터가 envelope(`{ result: ... }`)로 감싸져 오는 API에서 유용합니다.

```ts
registerTigernate(container, {
  baseURL: "https://api.example.com",
  responseInterceptor: (response, request) => ({
    ...response,
    data: (response.data as { result: unknown }).result,
  }),
});
```

`responseInterceptor`는 성공 응답에만 적용됩니다. HTTP 에러에 대한 공통 처리는 아래 [HTTP 에러 Listener](#http-에러-listener)를 사용하세요.

## 요청 취소

`@Signal` 파라미터 decorator로 `AbortSignal`을 넘기면 요청 취소를 지원합니다.

```ts
import { Get, PathVariable, Repository, Signal } from "tigernate";

@Repository()
class UserRepository {
  @Get({ path: "/users/{id}", responseClass: User })
  public getUser(
    @PathVariable("id") id: number,
    @Signal() signal?: AbortSignal,
  ): Promise<User> {
    throw new Error("dummy");
  }
}

const abortController = new AbortController();
const promise = new UserRepository().getUser(1, abortController.signal);
abortController.abort();
```

`RestRepository`/`HttpRepository`를 직접 사용할 때는 `RepositoryRequest.signal`로 전달하면 됩니다.

## HTTP 에러 Listener

401, 403 같은 HTTP 에러가 발생했을 때 공통 액션을 실행하려면 `HttpErrorListener`를 구현하고 `TIGERNATE_HTTP_ERROR_LISTENER` 토큰으로 등록합니다.

```ts
import {
  TIGERNATE_HTTP_ERROR_LISTENER,
  type HttpErrorListener,
} from "tigernate";

class Status401Listener implements HttpErrorListener {
  readonly status = 401;

  onError(): void {
    window.location.href = "/login";
  }
}

container.registerSingleton(Status401Listener);
container.register(TIGERNATE_HTTP_ERROR_LISTENER, {
  useToken: Status401Listener,
});
```

`status`에는 `401`처럼 단일 status나 `[401, 403]`처럼 배열을 지정할 수 있습니다. `status`를 생략하면 모든 HTTP 에러에서 실행됩니다. listener 실행 후에도 원래 `HttpError`는 각 호출부로 다시 throw됩니다.

## 직접 HttpClient 구현

`HttpClient` 인터페이스를 구현하고 `registerHttpClient`로 등록하면 axios 없이 원하는 HTTP 도구를 사용할 수 있습니다.

```ts
import {
  registerHttpClient,
  type HttpClient,
  type HttpRequest,
  type HttpResponse,
} from "tigernate";
import { container } from "tsyringe";

class MyHttpClient implements HttpClient {
  async request<TData = unknown, TBody = unknown>(
    request: HttpRequest<TBody>,
  ): Promise<HttpResponse<TData>> {
    // 원하는 HTTP 도구로 구현
    throw new Error("not implemented");
  }
}

registerHttpClient(container, new MyHttpClient());
```

`requestInterceptor`, `responseInterceptor`, HTTP 에러 listener는 `AxiosHttpClient`의 기능입니다. 커스텀 `HttpClient`에서는 필요한 동작을 직접 구현하세요.

## TypeScript 설정

decorator API를 사용하려면 tigernate를 사용하는 애플리케이션의
`tsconfig.json`에 아래 옵션이 필요합니다.

```json
{
  "compilerOptions": {
    "experimentalDecorators": true,
    "emitDecoratorMetadata": true
  }
}
```

이 옵션이 없으면 TypeScript가 표준 decorator 모드로 해석합니다. 이 경우
`@Post` 같은 메서드 decorator는 2개 인자로 호출된다고 판단되어 TS1241이
발생하고, `@Body` 같은 파라미터 decorator는 사용할 수 없습니다.

### 빌드 도구 호환성

Tigernate(및 tsyringe)는 `emitDecoratorMetadata`로 생성되는 decorator metadata에
의존합니다. 빌드 도구가 이 metadata를 실제로 emit하는지 확인해야 합니다.

- **Next.js**: swc가 decorator metadata를 지원합니다. `tsconfig.json`에 위 옵션을
  켜면 동작합니다.
- **Vite (Vue 포함)**: Vite의 기본 트랜스파일러인 esbuild는
  `emitDecoratorMetadata`를 지원하지 않습니다. `unplugin-swc` 같은 swc 기반
  플러그인 또는 babel(`babel-plugin-transform-typescript-metadata`)을 함께
  사용해야 합니다.
- **tsc / ts-node / ts-jest**: 위 tsconfig 옵션만 켜면 동작합니다.

## 개발

```bash
npm install
npm test
npm run build
```
