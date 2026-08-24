import { describe, expect, it, vi } from "vitest";
import type { HttpClient } from "../src/index.js";
import { TigernateHttpClient } from "../src/http/tigernate-http-client.js";

describe("TigernateHttpClient", () => {
  it("applies common interceptors around a custom HTTP client", async () => {
    const request = vi.fn().mockResolvedValue({
      status: 200,
      statusText: "OK",
      headers: {},
      data: { result: { id: 1 } },
    });
    const customHttpClient: HttpClient = { request };
    const httpClient = new TigernateHttpClient(customHttpClient, {
      requestInterceptor: async (nextRequest) => ({
        ...nextRequest,
        headers: {
          ...nextRequest.headers,
          Authorization: "Bearer token",
        },
      }),
      responseInterceptor: (response) => ({
        ...response,
        data: (response.data as { result: unknown }).result,
      }),
    });

    const response = await httpClient.request({
      method: "GET",
      path: "/users/1",
    });

    expect(request).toHaveBeenCalledWith({
      method: "GET",
      path: "/users/1",
      headers: { Authorization: "Bearer token" },
    });
    expect(response.data).toEqual({ id: 1 });
  });

  it("does not decode an error thrown by a response interceptor", async () => {
    const interceptorError = new Error("invalid response envelope");
    const errorDataDecoder = vi.fn();
    const customHttpClient: HttpClient = {
      request: vi.fn().mockResolvedValue({
        status: 200,
        statusText: "OK",
        headers: {},
        data: {},
      }),
    };
    const httpClient = new TigernateHttpClient(customHttpClient, {
      responseInterceptor: () => {
        throw interceptorError;
      },
      errorDataDecoder,
    });

    const thrown = await httpClient
      .request({ method: "GET", path: "/users/1" })
      .catch((error: unknown) => error);

    expect(thrown).toBe(interceptorError);
    expect(errorDataDecoder).not.toHaveBeenCalled();
  });
});
