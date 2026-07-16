import { describe, expect, it } from "vitest";
import { RestRepository, type HttpClient, type HttpRequest, type HttpResponse } from "../src/index.js";

class User {
  id!: number;
  name!: string;
  age!: number;
}

class FakeHttpClient implements HttpClient {
  public requests: HttpRequest[] = [];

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

describe("RestRepository", () => {
  it("transforms response data to a class instance", async () => {
    const httpClient = new FakeHttpClient({ id: 1, name: "Kim", age: 32 });
    const repository = new RestRepository(httpClient);

    const user = await repository.get({ path: "/users/1" }, User);

    expect(user).toBeInstanceOf(User);
    expect(user).toEqual({ id: 1, name: "Kim", age: 32 });
  });

  it("transforms array response data with get", async () => {
    const httpClient = new FakeHttpClient([
      { id: 1, name: "Kim", age: 32 },
      { id: 2, name: "Lee", age: 28 },
    ]);
    const repository = new RestRepository(httpClient);

    const users = await repository.get<User[]>({ path: "/users" }, User);

    expect(users).toHaveLength(2);
    expect(users[0]).toBeInstanceOf(User);
    expect(users[1]).toBeInstanceOf(User);
  });

  it("serializes request body before sending it", async () => {
    const httpClient = new FakeHttpClient(undefined);
    const repository = new RestRepository(httpClient);
    const user = Object.assign(new User(), { id: 1, name: "Kim", age: 32 });

    await repository.post({ path: "/users", body: user });

    expect(httpClient.requests[0]).toMatchObject({
      method: "POST",
      path: "/users",
      body: {
        id: 1,
        name: "Kim",
        age: 32,
      },
    });
  });
});
