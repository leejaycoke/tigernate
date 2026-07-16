import type { AxiosInstance } from "axios";
import { describe, expect, it, vi } from "vitest";
import { AxiosHttpClient } from "../src/axios.js";

describe("AxiosHttpClient", () => {
  it("applies a request interceptor before sending the request", async () => {
    const request = vi.fn().mockResolvedValue({
      status: 200,
      statusText: "OK",
      headers: {},
      data: { ok: true },
    });
    const httpClient = new AxiosHttpClient({
      axiosInstance: { request } as unknown as AxiosInstance,
      requestInterceptor: async (nextRequest) => ({
        ...nextRequest,
        headers: {
          ...nextRequest.headers,
          Authorization: "Bearer token",
          "X-Request-Id": "req-1",
        },
        timeout: 3000,
      }),
    });

    await httpClient.request({
      method: "GET",
      path: "/users",
      headers: { Accept: "application/json" },
    });

    expect(request).toHaveBeenCalledWith({
      url: "/users",
      method: "GET",
      headers: {
        Accept: "application/json",
        Authorization: "Bearer token",
        "X-Request-Id": "req-1",
      },
      params: undefined,
      paramsSerializer: undefined,
      data: undefined,
      signal: undefined,
      timeout: 3000,
      responseType: undefined,
    });
  });

  it("applies query serialization options to axios params", async () => {
    const request = vi.fn().mockResolvedValue({
      status: 200,
      statusText: "OK",
      headers: {},
      data: { ok: true },
    });
    const httpClient = new AxiosHttpClient({
      axiosInstance: { request } as unknown as AxiosInstance,
      querySerialization: { arrayFormat: "brackets" },
    });

    await httpClient.request({
      method: "GET",
      path: "/users",
      params: { ids: [1, 2] },
    });

    const axiosRequest = request.mock.calls[0]?.[0];

    expect(axiosRequest.params).toEqual({ ids: [1, 2] });
    expect(axiosRequest.paramsSerializer.serialize(axiosRequest.params)).toBe(
      "ids%5B%5D=1&ids%5B%5D=2",
    );
  });

  it("applies a response interceptor after receiving the response", async () => {
    const request = vi.fn().mockResolvedValue({
      status: 200,
      statusText: "OK",
      headers: {},
      data: { result: { id: 1 } },
    });
    const httpClient = new AxiosHttpClient({
      axiosInstance: { request } as unknown as AxiosInstance,
      responseInterceptor: (response, originalRequest) => ({
        ...response,
        headers: { ...response.headers, "x-intercepted-path": originalRequest.path },
        data: (response.data as { result: unknown }).result,
      }),
    });

    const response = await httpClient.request({ method: "GET", path: "/users/1" });

    expect(response.data).toEqual({ id: 1 });
    expect(response.headers["x-intercepted-path"]).toBe("/users/1");
  });
});
