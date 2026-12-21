import { ComponentPublicInstance } from "vue";

export interface APIErrorsExposed extends ComponentPublicInstance {
  show_errors_from_response(response: unknown): void;
  clear(): void;
  state: unknown;
  has_errors: boolean;
}
