export type { HttpErrorListener } from "./http/error-listener.js";
export {
  HttpError,
  type HttpErrorDataDecoder,
  type HttpErrorDataDecoderContext,
  type HttpErrorOptions,
} from "./http/http-error.js";
export type {
  HttpQueryArrayFormat,
  HttpQuerySerializationOptions,
} from "./http/query-serializer.js";
export type {
  HttpClient,
  HttpHeaders,
  HttpMethod,
  HttpQuery,
  HttpQueryValue,
  HttpRequest,
  HttpRequestInterceptor,
  HttpResponse,
  HttpResponseInterceptor,
  HttpResponseType,
} from "./http/types.js";
export { HttpRepository } from "./repository/http-repository.js";
export { RestRepository, type TransformTarget } from "./repository/rest-repository.js";
export type { RepositoryRequest } from "./repository/types.js";
export { Repository } from "./decorators/repository.js";
export { endpoint } from "./decorators/endpoint.js";
export { Body, Header, PathVariable, QueryParam, Signal } from "./decorators/parameters.js";
export { Delete, Get, Patch, Post, Put } from "./decorators/methods.js";
export type {
  HttpMethodMetadata,
  HttpMethodOptions,
  HttpRepositoryOptions,
  ParameterBinding,
  RepositoryOptions,
} from "./decorators/types.js";
export {
  TIGERNATE_HTTP_ERROR_LISTENER,
  TIGERNATE_HTTP_CLIENT,
} from "./di/tokens.js";
export { registerHttpClient, registerRepositories } from "./di/register.js";
export {
  registerTigernate,
  type RegisterTigernateOptions,
} from "./di/register-tigernate.js";
