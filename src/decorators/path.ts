export function joinPaths(basePath: string | undefined, path: string | undefined): string {
  if (!basePath) {
    return path ?? "";
  }

  if (!path) {
    return basePath;
  }

  if (/^https?:\/\//i.test(path)) {
    return path;
  }

  return `${basePath.replace(/\/+$/, "")}/${path.replace(/^\/+/, "")}`;
}

export function applyPathVariables(path: string, values: Record<string, unknown>): string {
  return path.replace(/\{([^}]+)\}/g, (match, key) => {
    const value = values[key];

    if (value === undefined || value === null) {
      throw new Error(`Missing path variable: ${key}`);
    }

    return encodeURIComponent(String(value));
  });
}
