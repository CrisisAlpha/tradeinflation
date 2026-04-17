export class ProviderUnavailableError extends Error {
  constructor(
    public readonly providerId: string,
    message: string,
  ) {
    super(`[${providerId}] ${message}`);
    this.name = "ProviderUnavailableError";
  }
}

export class ProviderResponseError extends Error {
  constructor(
    public readonly providerId: string,
    public readonly status: number,
    message: string,
  ) {
    super(`[${providerId}] HTTP ${status}: ${message}`);
    this.name = "ProviderResponseError";
  }
}

export class ProviderParseError extends Error {
  constructor(
    public readonly providerId: string,
    message: string,
  ) {
    super(`[${providerId}] parse error: ${message}`);
    this.name = "ProviderParseError";
  }
}
