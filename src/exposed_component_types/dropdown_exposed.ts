import { ComponentPublicInstance } from "vue";

export interface DropdownExposed extends ComponentPublicInstance {
  show(): void;
  hide(): void;
  state: { is_open: boolean };
}
