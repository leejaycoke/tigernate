import type { AxiosInstance } from "axios";
import { AxiosError } from "axios";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  HttpError,
  type HttpClient,
  type HttpErrorDataDecoderContext,
  type HttpErrorListener,
} from "../src/index.js";
import { notifyHttpErrorListeners } from "../src/http/error-listener.js";
import { AxiosHttpClient } from "../src/http/axios-http-client.js";
import { TigernateHttpClient } from "../src/http/tigernate-http-client.js";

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

describe("TigernateHttpClient error handling", () => {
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

  function createFailingAxiosWithoutResponse(): AxiosInstance {
    const error = new AxiosError("Network Error", "ERR_NETWORK");

    return { request: vi.fn().mockRejectedValue(error) } as unknown as AxiosInstance;
  }

  function createHttpClient(
    axiosInstance: AxiosInstance,
    options: ConstructorParameters<typeof TigernateHttpClient>[1] = {},
    listeners: HttpErrorListener[] = [],
  ): TigernateHttpClient {
    return new TigernateHttpClient(
      new AxiosHttpClient({ axiosInstance }),
      options,
      listeners,
    );
  }

  it("wraps axios errors in HttpError and notifies listeners", async () => {
    const onError = vi.fn();
    const httpClient = createHttpClient(
      createFailingAxios(401),
      {},
      [{ status: 401, onError }],
    );

    const thrown = await httpClient
      .request({ method: "GET", path: "/me" })
      .catch((error: unknown) => error);

    expect(thrown).toBeInstanceOf(HttpError);
    expect((thrown as HttpError).status).toBe(401);
    expect((thrown as HttpError).data).toEqual({ message: "unauthorized" });
    expect((thrown as HttpError).response?.data).toEqual({ message: "unauthorized" });
    expect(onError).toHaveBeenCalledTimes(1);
  });

  it("stores data returned by an async error data decoder", async () => {
    interface ApiErrorData {
      code: string;
      message: string;
      validation?: Record<string, string[]>;
    }

    class ApiError extends HttpError<ApiErrorData> {}

    const responseData = {
      code: "INVALID_INPUT",
      message: "입력값을 확인해주세요.",
      validation: { email: ["이미 사용 중인 이메일입니다."] },
    };
    const axiosError = new AxiosError("Request failed", "ERR_BAD_REQUEST");
    axiosError.response = {
      status: 422,
      statusText: "Unprocessable Entity",
      headers: {},
      data: responseData,
      config: {} as never,
    };
    const errorDataDecoder = vi.fn(
      async (
        context: HttpErrorDataDecoderContext<unknown, ApiErrorData>,
      ): Promise<ApiErrorData> => {
        const response = context.response?.data;

        return {
          code: response?.code ?? "UNKNOWN",
          message: response?.message ?? "요청 처리 중 오류가 발생했습니다.",
          validation: response?.validation,
        };
      },
    );
    let listenedError: ApiError | undefined;
    const listener: HttpErrorListener<ApiError> = {
      status: 422,
      onError: (error) => {
        listenedError = error;
      },
    };
    const httpClient = createHttpClient(
      {
        request: vi.fn().mockRejectedValue(axiosError),
      } as unknown as AxiosInstance,
      { errorDataDecoder },
      [listener],
    );

    const thrown = await httpClient
      .request({ method: "POST", path: "/users" })
      .catch((error: ApiError) => error);

    expect(thrown).toBeInstanceOf(HttpError);
    expect(thrown.name).toBe("HttpError");
    expect(thrown.message).toBe("HTTP request failed with status 422");
    expect(thrown.status).toBe(422);
    expect(thrown.data.code).toBe("INVALID_INPUT");
    expect(thrown.data.message).toBe("입력값을 확인해주세요.");
    expect(thrown.data.validation).toEqual({
      email: ["이미 사용 중인 이메일입니다."],
    });
    expect(thrown.response?.data).toEqual(responseData);
    expect(listenedError).toBe(thrown);
    expect(errorDataDecoder).toHaveBeenCalledWith(
      expect.objectContaining({
        request: { method: "POST", path: "/users" },
        cause: axiosError,
      }),
    );
  });

  it("decodes fallback data when the error has no response", async () => {
    interface ApiErrorData {
      code: string;
      message: string;
    }

    class ApiError extends HttpError<ApiErrorData> {}

    const errorDataDecoder = vi.fn((context: HttpErrorDataDecoderContext) => {
      expect(context.response).toBeUndefined();

      return {
        code: "NETWORK_ERROR",
        message: "서버에 연결할 수 없습니다.",
      };
    });
    const httpClient = createHttpClient(
      createFailingAxiosWithoutResponse(),
      { errorDataDecoder },
    );

    const thrown = await httpClient
      .request({ method: "GET", path: "/users" })
      .catch((error: ApiError) => error);

    expect(thrown).toBeInstanceOf(HttpError);
    expect(thrown.data.code).toBe("NETWORK_ERROR");
    expect(thrown.data.message).toBe("서버에 연결할 수 없습니다.");
    expect(thrown.response).toBeUndefined();
    expect(errorDataDecoder.mock.calls[0]?.[0]?.response).toBeUndefined();
  });

  it("rethrows the original HttpError even when a listener throws", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const httpClient = createHttpClient(
      createFailingAxios(500),
      {},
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

  it("decodes error data returned by a custom HTTP client", async () => {
    interface ApiErrorData {
      code: string;
      message: string;
    }

    class ApiError extends HttpError<ApiErrorData> {}

    const customHttpClient: HttpClient = {
      request: vi.fn().mockResolvedValue({
        status: 422,
        statusText: "Unprocessable Entity",
        headers: {},
        data: { message: "입력값을 확인해주세요." },
      }),
    };
    const errorDataDecoder = vi.fn(
      (context: HttpErrorDataDecoderContext<unknown, { message: string }>) => {
        const response = context.response?.data;

        return {
          code: "INVALID_INPUT",
          message: response?.message ?? "요청 처리 중 오류가 발생했습니다.",
        };
      },
    );
    const httpClient = new TigernateHttpClient(customHttpClient, {
      errorDataDecoder,
    });

    const thrown = await httpClient
      .request({ method: "POST", path: "/users" })
      .catch((error: ApiError) => error);

    expect(thrown).toBeInstanceOf(HttpError);
    expect(thrown.data).toEqual({
      code: "INVALID_INPUT",
      message: "입력값을 확인해주세요.",
    });
    expect(thrown.status).toBe(422);
    expect(errorDataDecoder).toHaveBeenCalledTimes(1);
  });
});
