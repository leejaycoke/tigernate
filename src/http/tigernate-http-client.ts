import "reflect-metadata";
import { inject, injectAll, injectable } from "tsyringe";
import {
  TIGERNATE_HTTP_CLIENT_ADAPTER,
  TIGERNATE_HTTP_ERROR_LISTENER,
  TIGERNATE_HTTP_OPTIONS,
} from "../di/tokens.js";
import { notifyHttpErrorListeners, type HttpErrorListener } from "./error-listener.js";
import {
  HttpError,
  type HttpErrorDataDecoder,
  type HttpErrorDataDecoderContext,
} from "./http-error.js";
import type {
  HttpClient,
  HttpRequest,
  HttpRequestInterceptor,
  HttpResponse,
  HttpResponseInterceptor,
} from "./types.js";

export interface TigernateHttpClientOptions {
  requestInterceptor?: HttpRequestInterceptor;
  responseInterceptor?: HttpResponseInterceptor;
  errorDataDecoder?: HttpErrorDataDecoder;
}

@injectable()
export class TigernateHttpClient implements HttpClient {
  public constructor(
    @inject(TIGERNATE_HTTP_CLIENT_ADAPTER)
    private readonly adapter: HttpClient,
    @inject(TIGERNATE_HTTP_OPTIONS, { isOptional: true })
    private readonly options: TigernateHttpClientOptions = {},
    @injectAll(TIGERNATE_HTTP_ERROR_LISTENER, { isOptional: true })
    private readonly errorListeners: HttpErrorListener[] = [],
  ) {}

  public async request<TData = unknown, TBody = unknown>(
    request: HttpRequest<TBody>,
  ): Promise<HttpResponse<TData>> {
    const interceptedRequest =
      (await this.options.requestInterceptor?.(request)) ?? request;

    let response: HttpResponse<TData>;

    try {
      response = await this.adapter.request<TData, TBody>(interceptedRequest);
    } catch (cause) {
      throw await this.decodeError(interceptedRequest, cause);
    }

    if (response.status >= 400) {
      throw await this.decodeError(interceptedRequest, undefined, response);
    }

    const interceptedResponse = await this.options.responseInterceptor?.(
      response,
      interceptedRequest,
    );

    return (interceptedResponse ?? response) as HttpResponse<TData>;
  }

  private async decodeError<TBody>(
    request: HttpRequest<TBody>,
    cause: unknown,
    response?: HttpResponse,
  ): Promise<HttpError> {
    const sourceError = cause instanceof HttpError ? cause : undefined;
    const context: HttpErrorDataDecoderContext<TBody> = {
      request,
      response: response ?? sourceError?.response,
      cause: sourceError?.cause ?? cause,
    };
    let error = sourceError ?? new HttpError(context);

    if (this.options.errorDataDecoder) {
      const data = await this.options.errorDataDecoder(context);
      error = new HttpError({
        ...context,
        data,
        response: context.response
          ? {
              ...context.response,
              data,
            }
          : undefined,
      });
    }

    await notifyHttpErrorListeners(error, this.errorListeners);

    return error;
  }
}
