import { ComponentPublicInstance } from "vue";

export interface ValidatedTextInputExposed extends ComponentPublicInstance {
  focus(options?: { cursor_to_front?: boolean; select?: boolean }): void;
}
