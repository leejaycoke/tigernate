# Tigernate

Tigernate는 Next.js, Vue 같은 JavaScript/TypeScript 애플리케이션에서 HTTP 통신을 Repository 패턴으로 다루기 위한 TypeScript 전용 라이브러리입니다.

## 설치

```bash
npm install tigernate tsyringe reflect-metadata
```

Tigernate는 내부 기본 HTTP 구현으로 Axios를 사용합니다. 사용처에서 Axios를 직접 설치하거나 import할 필요는 없습니다.

## 주요 기능

- `HttpClient` 인터페이스 기반 HTTP 어댑터
- 내부 기본 HTTP client로 Axios 사용
- `@Repository`, `@Get`, `@Post` 기반 OpenFeign 스타일 선언형 API
- `HttpRepository`의 기본 HTTP 요청/응답 처리
- `RestRepository`의 class-transformer 기반 요청/응답 객체 변환
- request/response interceptor
- `@Signal`을 통한 AbortSignal 기반 요청 취소
- HTTP 에러 data decoder를 통한 애플리케이션 에러 데이터 변환
- HTTP status별 에러 listener 등록
- `tsyringe` DI 컨테이너 등록 지원

## 빠른 사용 예제

```ts
import "reflect-metadata";
import { container } from "tsyringe";
import {
  Body,
  Get,
  PathVariable,
  Post,
  Repository,
  endpoint,
  registerTigernate,
} from "tigernate";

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
    return endpoint();
  }

  @Post({ path: "/users" })
  public addUser(@Body() user: User): Promise<void> {
    return endpoint();
  }
}

const userRepository = new UserRepository();
const user = await userRepository.getUser(1);
```

`endpoint()`는 선언형 method의 placeholder입니다. Tigernate의 method decorator가 런타임에 method 구현을 HTTP 요청으로 교체하므로 정상적인 호출에서는 실행되지 않습니다. HTTP method decorator가 적용되지 않았다면 설정 오류를 명확하게 알리기 위해 예외를 발생시킵니다.

명시한 반환 타입을 이용할 때는 `endpoint()`의 타입 인자가 문맥으로부터 추론됩니다. 반환 타입을 생략하려면 `endpoint<User>()`처럼 응답 타입을 직접 지정할 수도 있습니다.

```ts
@Get({ path: "/users/{id}" })
public getUser(@PathVariable("id") id: number) {
  return endpoint<User>();
}
```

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
  endpoint,
} from "tigernate";

@Repository({ path: "https://api.example.com" })
class UserRepository {
  @Get({ path: "/users", params: { active: true }, responseClass: User })
  public findAll(): Promise<User[]> {
    return endpoint();
  }

  @Get({ path: "/users/{userId}", responseClass: User })
  public get(@PathVariable("userId") userId: number): Promise<User> {
    return endpoint();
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
    return endpoint();
  }
}
```

`responseClass`를 지정하면 `class-transformer`의 `plainToInstance`로 응답을 class instance로 변환합니다. 배열 응답도 같은 방식으로 처리하므로 `@Get({ path: "/users", responseClass: User })`처럼 사용하면 됩니다. `responseClass`가 없으면 JSON 응답은 plain object/array 그대로 반환합니다. TypeScript의 method return type은 런타임에 사라지므로 변환이 필요하면 `responseClass`를 함께 넘겨야 합니다.

## HTTP Client 설정

Tigernate는 기본 HTTP client로 내부에서 Axios를 사용하지만 공개 API는 Axios에 의존하지 않습니다.

```ts
import "reflect-metadata";
import { container } from "tsyringe";
import { registerTigernate } from "tigernate";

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

`responseInterceptor`는 성공 응답에만 적용됩니다. HTTP 에러 응답을 애플리케이션 데이터로 변환하려면 아래 [HTTP 에러 Data Decoder](#http-에러-data-decoder)를 사용하세요.

## 요청 취소

`@Signal` 파라미터 decorator로 `AbortSignal`을 넘기면 요청 취소를 지원합니다.

```ts
import { Get, PathVariable, Repository, Signal, endpoint } from "tigernate";

@Repository()
class UserRepository {
  @Get({ path: "/users/{id}", responseClass: User })
  public getUser(
    @PathVariable("id") id: number,
    @Signal() signal?: AbortSignal,
  ): Promise<User> {
    return endpoint();
  }
}

const abortController = new AbortController();
const promise = new UserRepository().getUser(1, abortController.signal);
abortController.abort();
```

`RestRepository`/`HttpRepository`를 직접 사용할 때는 `RepositoryRequest.signal`로 전달하면 됩니다.

## HTTP 에러 Data Decoder

`errorDataDecoder`는 HTTP 요청 실패 응답을 애플리케이션에서 사용할 데이터로 변환합니다. 반환값은 `HttpError.data`에 저장됩니다. HTTP 응답이 있는 오류와 응답이 없는 네트워크 오류 모두 decoder에 전달됩니다.

```ts
import { container } from "tsyringe";
import {
  HttpError,
  type HttpErrorDataDecoderContext,
  registerTigernate,
} from "tigernate";

interface ApiErrorData {
  code: string;
  message: string;
  validation?: Record<string, string[]>;
}

class ApiError extends HttpError<ApiErrorData> {}

registerTigernate(container, {
  baseURL: "https://api.example.com",
  errorDataDecoder: async (
    context: HttpErrorDataDecoderContext<unknown, ApiErrorData>,
  ) => {
    const { response } = context;

    return {
      code: response?.data.code ?? "UNKNOWN",
      message:
        response?.data.message ??
        "요청 처리 중 오류가 발생했습니다.",
      validation: response?.data.validation ?? {},
    };
  },
});
```

`HttpErrorDataDecoderContext<TRequestBody, TResponseData>`의 첫 번째 제네릭은 요청 body, 두 번째 제네릭은 오류 응답 data 타입입니다. `context`에서는 `request`, `response`, `cause`를 필요한 경우에 사용할 수 있습니다. decoder가 반환한 데이터가 담긴 `HttpError`는 아래 listener에 먼저 전달된 후 동일한 인스턴스가 호출부로 throw됩니다.

```ts
userRepository.get().catch((error: ApiError) => {
  alert(error.data.message);
  console.log(error.data.code);
});
```

폼 검증 응답도 커스텀 에러에서 바로 사용할 수 있습니다.

```ts
userRepository.create(form).catch((error: ApiError) => {
  if (error.data.validation) {
    setFieldErrors(error.data.validation);
    return;
  }

  alert(error.data.message);
});
```

`errorDataDecoder`를 생략하면 원본 오류 응답 body가 `HttpError.data`에 저장됩니다. `.catch()`의 rejection 타입은 TypeScript가 자동으로 추론하지 않으므로, 위 예제의 `ApiError` 표기는 등록한 decoder가 모든 HTTP 실패에서 `ApiErrorData`를 반환한다는 애플리케이션 계약을 나타냅니다.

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

`HttpErrorListener<ApiError>`처럼 data 타입을 구체화한 에러 타입을 지정할 수도 있습니다. `status`에는 `401`처럼 단일 status나 `[401, 403]`처럼 배열을 지정할 수 있습니다. `status`를 생략하면 모든 HTTP 에러에서 실행됩니다. listener 실행 후에도 동일한 `HttpError`는 각 호출부로 다시 throw됩니다.

## 직접 HttpClient 구현

기본 Axios 구현 대신 fetch 같은 다른 도구를 사용하려면 `HttpClient`를 구현해서 `registerTigernate`의 `httpClient`로 전달합니다.

```ts
import {
  registerTigernate,
  type HttpClient,
  type HttpRequest,
  type HttpResponse,
} from "tigernate";
import { container } from "tsyringe";

class FetchHttpClient implements HttpClient {
  constructor(private readonly baseURL: string) {}

  async request<TData = unknown, TBody = unknown>(
    request: HttpRequest<TBody>,
  ): Promise<HttpResponse<TData>> {
    const url = new URL(request.path, this.baseURL);

    for (const [name, value] of Object.entries(request.params ?? {})) {
      const values = Array.isArray(value) ? value : [value];

      for (const item of values) {
        if (item !== undefined && item !== null) {
          url.searchParams.append(name, String(item));
        }
      }
    }

    const response = await fetch(url, {
      method: request.method,
      headers: request.headers,
      body: request.body === undefined ? undefined : JSON.stringify(request.body),
      signal: request.signal,
    });

    return {
      status: response.status,
      statusText: response.statusText,
      headers: Object.fromEntries(response.headers.entries()),
      data: (await response.json()) as TData,
      raw: response,
    };
  }
}

registerTigernate(container, {
  httpClient: new FetchHttpClient("https://api.example.com"),
});
```

커스텀 `HttpClient`를 사용해도 `requestInterceptor`, `responseInterceptor`, `errorDataDecoder`, HTTP 에러 listener는 동일하게 적용됩니다. HTTP 서버가 반환한 응답은 status가 400 이상이어도 `HttpResponse`로 반환하세요. Tigernate가 이를 에러로 변환하고 decoder와 listener를 실행합니다. 네트워크 연결 실패처럼 응답이 없는 경우에는 원래 오류를 throw하면 됩니다.

`registerHttpClient(container, httpClient)`는 공통 옵션 없이 custom client만 등록하는 축약 API로 계속 사용할 수 있습니다.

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
