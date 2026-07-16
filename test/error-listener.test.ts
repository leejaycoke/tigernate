import type { AxiosInstance } from "axios";
import { AxiosError } from "axios";
import { afterEach, describe, expect, it, vi } from "vitest";
import { HttpError, type HttpErrorListener } from "../src/index.js";
import { AxiosHttpClient } from "../src/axios.js";
import { notifyHttpErrorListeners } from "../src/http/error-listener.js";

function createHttpError(status?: number): HttpError {
  return new HttpError({
    request: { method: "GET", path: "/users" },
    response:
      status === undefined
        ? undefined
        : { status, statusText: "Error", headers: {}, data: undefined },
  });
}

describe("notifyHttpErrorListeners", () => {
  it("notifies listeners matching a single status", async () => {
    const onError = vi.fn();
    const listener: HttpErrorListener = { status: 401, onError };

    await notifyHttpErrorListeners(createHttpError(401), [listener]);
    await notifyHttpErrorListeners(createHttpError(500), [listener]);

    expect(onError).toHaveBeenCalledTimes(1);
    expect(onError.mock.calls[0]?.[0]?.status).toBe(401);
  });

  it("notifies listeners matching a status array", async () => {
    const onError = vi.fn();
    const listener: HttpErrorListener = { status: [401, 403], onError };

    await notifyHttpErrorListeners(createHttpError(403), [listener]);
    await notifyHttpErrorListeners(createHttpError(404), [listener]);

    expect(onError).toHaveBeenCalledTimes(1);
  });

  it("notifies listeners without a status filter on every error", async () => {
    const onError = vi.fn();
    const listener: HttpErrorListener = { onError };

    await notifyHttpErrorListeners(createHttpError(500), [listener]);
    await notifyHttpErrorListeners(createHttpError(undefined), [listener]);

    expect(onError).toHaveBeenCalledTimes(2);
  });

  it("skips status listeners when the error has no response status", async () => {
    const onError = vi.fn();
    const listener: HttpErrorListener = { status: 401, onError };

    await notifyHttpErrorListeners(createHttpError(undefined), [listener]);

    expect(onError).not.toHaveBeenCalled();
  });

  it("keeps notifying remaining listeners when a listener throws", async () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    const onError = vi.fn();
    const throwingListener: HttpErrorListener = {
      onError: () => {
        throw new Error("listener failed");
      },
    };

    await expect(
      notifyHttpErrorListeners(createHttpError(500), [throwingListener, { onError }]),
    ).resolves.toBeUndefined();

    expect(onError).toHaveBeenCalledTimes(1);
    expect(consoleError).toHaveBeenCalled();
  });
});

describe("AxiosHttpClient error handling", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  function createFailingAxios(status: number): AxiosInstance {
    const error = new AxiosError("Request failed", "ERR_BAD_REQUEST");
    error.response = {
      status,
      statusText: "Unauthorized",
      headers: {},
      data: { message: "unauthorized" },
      config: {} as never,
    };

    return { request: vi.fn().mockRejectedValue(error) } as unknown as AxiosInstance;
  }

  it("wraps axios errors in HttpError and notifies listeners", async () => {
    const onError = vi.fn();
    const httpClient = new AxiosHttpClient(
      { axiosInstance: createFailingAxios(401) },
      [{ status: 401, onError }],
    );

    const thrown = await httpClient
      .request({ method: "GET", path: "/me" })
      .catch((error: unknown) => error);

    expect(thrown).toBeInstanceOf(HttpError);
    expect((thrown as HttpError).status).toBe(401);
    expect((thrown as HttpError).response?.data).toEqual({ message: "unauthorized" });
    expect(onError).toHaveBeenCalledTimes(1);
  });

  it("rethrows the original HttpError even when a listener throws", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const httpClient = new AxiosHttpClient(
      { axiosInstance: createFailingAxios(500) },
      [
        {
          onError: () => {
            throw new Error("listener failed");
          },
        },
      ],
    );

    const thrown = await httpClient
      .request({ method: "GET", path: "/me" })
      .catch((error: unknown) => error);

    expect(thrown).toBeInstanceOf(HttpError);
    expect((thrown as HttpError).status).toBe(500);
  });
});
