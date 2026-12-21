// vue-tsc reads the real types of .vue files. This is only used by eslint, which can't.
declare module "*.vue" {
  import { DefineComponent } from "vue";

  const component: DefineComponent;
  export default component;
}
