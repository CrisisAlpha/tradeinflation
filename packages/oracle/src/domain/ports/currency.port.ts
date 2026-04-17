export const CURRENCY_PORT = "CURRENCY_PORT";

export interface CurrencyPort {
  convert(value: number, from: string, to: string): Promise<number>;
}
