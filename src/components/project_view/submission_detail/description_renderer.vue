<template>
  <div v-html="markdown_rendered" class="description-markdown"></div>
</template>

<script lang="ts">
import DOMPurify from "dompurify";
import showdown from "showdown";
import { computed, defineComponent } from "vue";

const converter = new showdown.Converter();

export default defineComponent({
  name: "DescriptionRenderer",
  props: {
    text: {
      type: String,
      required: true,
    },
  },
  setup(props) {
    const markdown_rendered = computed((): string => {
      return DOMPurify.sanitize(<string>converter.makeHtml(props.text));
    });

    return {
      markdown_rendered,
    };
  },
});
</script>

<style lang="scss" scoped>
@use "@/styles/colors.scss" as *;

.description-markdown {
  margin: 0.25rem 0;
  padding: 0.625rem 0.75rem;
  border: 1px solid $sky-blue;

  :first-child {
    // Override any margin/padding in the first and last elements in the markdown.
    margin-top: 0 !important;
    padding-top: 0 !important;
  }

  :last-child {
    // Override any margin/padding in the first and last elements in the markdown.
    margin-bottom: 0 !important;
    padding-bottom: 0 !important;
  }
}
</style>
