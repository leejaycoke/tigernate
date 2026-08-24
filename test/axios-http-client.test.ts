import type { AxiosInstance } from "axios";
import { describe, expect, it, vi } from "vitest";
import { AxiosHttpClient } from "../src/http/axios-http-client.js";

describe("AxiosHttpClient", () => {
  it("maps an HttpRequest to an axios request", async () => {
    const request = vi.fn().mockResolvedValue({
      status: 200,
      statusText: "OK",
      headers: {},
      data: { ok: true },
    });
    const httpClient = new AxiosHttpClient({
      axiosInstance: { request } as unknown as AxiosInstance,
    });

    await httpClient.request({
      method: "GET",
      path: "/users",
      headers: { Accept: "application/json" },
      timeout: 3000,
    });

    expect(request).toHaveBeenCalledWith({
      url: "/users",
      method: "GET",
      headers: {
        Accept: "application/json",
      },
      params: undefined,
      paramsSerializer: undefined,
      data: undefined,
      signal: undefined,
      timeout: 3000,
      responseType: undefined,
      validateStatus: expect.any(Function),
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

  it("maps an axios response to an HttpResponse", async () => {
    const request = vi.fn().mockResolvedValue({
      status: 200,
      statusText: "OK",
      headers: {},
      data: { result: { id: 1 } },
    });
    const httpClient = new AxiosHttpClient({
      axiosInstance: { request } as unknown as AxiosInstance,
    });

    const response = await httpClient.request({ method: "GET", path: "/users/1" });

    expect(response.data).toEqual({ result: { id: 1 } });
    expect(response.status).toBe(200);
  });
});
