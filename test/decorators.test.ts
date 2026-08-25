import "reflect-metadata";
import { afterEach, describe, expect, it } from "vitest";
import { container } from "tsyringe";
import {
  Body,
  Get,
  Header,
  PathVariable,
  Post,
  QueryParam,
  Repository,
  Signal,
  TIGERNATE_HTTP_CLIENT,
  endpoint,
  registerHttpClient,
  registerTigernate,
  type HttpClient,
  type HttpRequest,
  type HttpResponse,
} from "../src/index.js";
import { TIGERNATE_HTTP_CLIENT_ADAPTER } from "../src/di/tokens.js";
import { AxiosHttpClient } from "../src/http/axios-http-client.js";
import { TigernateHttpClient } from "../src/http/tigernate-http-client.js";

class User {
  id!: number;
  name!: string;
}

class FakeHttpClient implements HttpClient {
  public readonly requests: HttpRequest[] = [];

  public constructor(private readonly responseData: unknown) {}

  public async request<TData = unknown, TBody = unknown>(
    request: HttpRequest<TBody>,
  ): Promise<HttpResponse<TData>> {
    this.requests.push(request);

    return {
      status: 200,
      statusText: "OK",
      headers: {},
      data: this.responseData as TData,
    };
  }
}

describe("HTTP decorators", () => {
  afterEach(() => {
    container.clearInstances();
    container.reset();
  });

  it("registers axios as the default HTTP client", () => {
    registerTigernate(container);

    expect(container.resolve(TIGERNATE_HTTP_CLIENT)).toBeInstanceOf(TigernateHttpClient);
    expect(container.resolve(TIGERNATE_HTTP_CLIENT_ADAPTER)).toBeInstanceOf(
      AxiosHttpClient,
    );
  });

  it("registers tigernate HTTP options without exposing axios options", () => {
    registerTigernate(container, {
      baseURL: "https://api.example.com",
      timeout: 5000,
    });

    expect(container.resolve(TIGERNATE_HTTP_CLIENT)).toBeInstanceOf(TigernateHttpClient);
    expect(container.resolve(TIGERNATE_HTTP_CLIENT_ADAPTER)).toBeInstanceOf(
      AxiosHttpClient,
    );
  });

  it("uses a custom HTTP client without exposing the default axios client", () => {
    const httpClient = new FakeHttpClient({ ok: true });

    registerTigernate(container, { httpClient });

    expect(container.resolve(TIGERNATE_HTTP_CLIENT)).toBeInstanceOf(TigernateHttpClient);
    expect(container.resolve(TIGERNATE_HTTP_CLIENT_ADAPTER)).toBe(httpClient);
  });

  it("throws a descriptive error when an endpoint placeholder is executed", () => {
    expect(() => endpoint()).toThrowError(
      "Tigernate endpoint placeholder was executed. Make sure the method has an HTTP method decorator.",
    );
  });

  it("maps a decorated method to an HTTP request", async () => {
    const httpClient = new FakeHttpClient([{ id: 1, name: "Kim" }]);
    registerHttpClient(container, httpClient);

    @Repository()
    class UserRepository {
      @Get({ path: "/users", params: { foo: "bar" }, responseClass: User })
      public findAll(): Promise<User[]> {
        return endpoint();
      }
    }

    const repository = new UserRepository();

    const users = await repository.findAll();

    expect(users[0]).toBeInstanceOf(User);
    expect(users).toEqual([{ id: 1, name: "Kim" }]);
    expect(httpClient.requests[0]).toMatchObject({
      method: "GET",
      path: "/users",
      params: { foo: "bar" },
    });
  });

  it("applies path variables", async () => {
    const httpClient = new FakeHttpClient({ id: 10, name: "Lee" });
    registerHttpClient(container, httpClient);

    @Repository()
    class UserRepository {
      @Get({ path: "/users/{userId}", responseClass: User })
      public get(@PathVariable("userId") userId: number): Promise<User> {
        return endpoint();
      }
    }

    const user = await new UserRepository().get(10);

    expect(user).toBeInstanceOf(User);
    expect(user).toEqual({ id: 10, name: "Lee" });
    expect(httpClient.requests[0]?.path).toBe("/users/10");
  });

  it("returns plain data when no response class is configured", async () => {
    const httpClient = new FakeHttpClient({ count: 3 });
    registerHttpClient(container, httpClient);

    @Repository()
    class UserRepository {
      @Get({ path: "/users/count" })
      public count() {
        return endpoint<{ count: number }>();
      }
    }

    const count = await new UserRepository().count();

    expect(count).toEqual({ count: 3 });
    expect(count).not.toBeInstanceOf(User);
  });

  it("merges repository and method options with parameter bindings", async () => {
    const httpClient = new FakeHttpClient(undefined);
    registerHttpClient(container, httpClient);

    @Repository({ path: "https://google.com", params: { source: "repo" } })
    class UserRepository {
      @Post({
        path: "/users",
        headers: { Authorization: "Foo" },
        params: { poo: "par" },
      })
      public create(
        @QueryParam("debug") debug: boolean,
        @Header("X-Request-Id") requestId: string,
        @Body user: User,
      ): Promise<void> {
        return endpoint();
      }
    }

    const user = Object.assign(new User(), { id: 1, name: "Kim" });

    await new UserRepository().create(true, "req-1", user);

    expect(httpClient.requests[0]).toMatchObject({
      method: "POST",
      path: "https://google.com/users",
      headers: {
        Authorization: "Foo",
        "X-Request-Id": "req-1",
      },
      params: {
        source: "repo",
        poo: "par",
        debug: true,
      },
      body: {
        id: 1,
        name: "Kim",
      },
    });
  });

  it("passes an abort signal bound with @Signal to the HTTP request", async () => {
    const httpClient = new FakeHttpClient(undefined);
    registerHttpClient(container, httpClient);

    @Repository()
    class UserRepository {
      @Get({ path: "/users/{id}" })
      public get(
        @PathVariable("id") id: number,
        @Signal() signal?: AbortSignal,
      ): Promise<unknown> {
        return endpoint();
      }
    }

    const abortController = new AbortController();

    await new UserRepository().get(1, abortController.signal);

    expect(httpClient.requests[0]?.signal).toBe(abortController.signal);
  });

  it("sends no signal when the @Signal parameter is omitted", async () => {
    const httpClient = new FakeHttpClient(undefined);
    registerHttpClient(container, httpClient);

    @Repository()
    class UserRepository {
      @Get({ path: "/users" })
      public findAll(@Signal() signal?: AbortSignal): Promise<unknown> {
        return endpoint();
      }
    }

    await new UserRepository().findAll();

    expect(httpClient.requests[0]?.signal).toBeUndefined();
  });
});
