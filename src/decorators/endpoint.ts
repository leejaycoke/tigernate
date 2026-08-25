export function endpoint<T = void>(): Promise<T> {
  throw new Error(
    "Tigernate endpoint placeholder was executed. Make sure the method has an HTTP method decorator.",
  );
}
