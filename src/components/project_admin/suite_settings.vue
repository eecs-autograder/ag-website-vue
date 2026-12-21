<template>
  <!--
    This component provides a common abstraction for form segments
    that contain data common to all suites (AG test suite, mutation test suite, etc).
    This component does NOT support v-model. See below for usage.
    USAGE:
    <suite-settings :suite="my_suite"
                    :project="my_project"
                    :docker_images="my_docker_images"
                    @field_change="Object.assign(my_suite, $event)"></suite-settings>
  -->

  <div class="suite-settings">
    <div class="form-field-wrapper">
      <label class="label" for="suite-settings-name"> Suite name </label>
      <validated-input
        ref="suite_name"
        input_id="suite-settings-name"
        v-model="d_suite!.name"
        :aria_required="true"
        @update:modelValue="$emit('field_change', d_suite)"
        :validators="[is_not_empty]"
      >
      </validated-input>

      <div class="checkbox-input-container">
        <label class="checkbox-label">
          <input
            data-testid="synchronous_or_deferred"
            type="checkbox"
            class="checkbox"
            :checked="!d_suite!.deferred"
            @change="
              d_suite!.deferred = !($event.target as HTMLInputElement).checked;
              $emit('field_change', d_suite);
            "
          />
          Suite must finish before students can submit again
        </label>
      </div>
    </div>

    <fieldset class="fieldset">
      <legend class="legend"> Grading Environment </legend>

      <div class="form-field-wrapper">
        <label class="label" for="suite-sandbox-environment">
          Sandbox environment
        </label>

        <select-object
          input_id="suite-sandbox-environment"
          :items="docker_images"
          id_field="pk"
          v-model="d_suite!.sandbox_docker_image"
          @update:modelValue="$emit('field_change', d_suite)"
          ref="sandbox_docker_image"
        >
          <template v-slot:option-text="{ item }">
            {{ item.display_name }}
          </template>
        </select-object>
      </div>

      <div class="toggle-container form-field-wrapper">
        <toggle
          v-model="d_suite!.allow_network_access"
          @update:modelValue="$emit('field_change', d_suite)"
          ref="allow_network_access"
        >
          <template #on>
            <div> Allow network access </div>
          </template>
          <template #off>
            <div> Block network access </div>
          </template>
        </toggle>
      </div>

      <div class="checkbox-input-container">
        <label class="checkbox-label">
          <input
            data-testid="read_only_instructor_files"
            type="checkbox"
            class="checkbox"
            v-model="d_suite!.read_only_instructor_files"
            @change="$emit('field_change', d_suite)"
          />
          Instructor files are read-only
        </label>
      </div>
    </fieldset>

    <fieldset class="fieldset">
      <legend class="legend"> Instructor Files </legend>
      <div class="typeahead-search-bar">
        <dropdown-typeahead
          ref="instructor_files_typeahead"
          placeholder_text="Enter a filename"
          :choices="instructor_files_available"
          :filter_fn="instructor_file_filter_fn"
          @item_selected="add_instructor_file($event)"
        >
          <template #default="{ item }">
            <span class="typeahead-row">
              {{ item.name }}
            </span>
          </template>
        </dropdown-typeahead>
        <batch-select
          v-model="d_suite!.instructor_files_needed"
          :choices="project.instructor_files!"
          :are_items_equal="are_files_equal"
          :filter_fn="instructor_file_filter_fn"
          @update:modelValue="$emit('field_change', d_suite)"
          aria_label="Batch select instructor files needed"
          v-slot="{ item }"
        >
          {{ item.name }}
        </batch-select>
      </div>

      <div class="instructor-files">
        <div
          v-for="(file, index) of d_suite!.instructor_files_needed"
          :key="index"
          :class="['file', { 'odd-index': index % 2 !== 0 }]"
        >
          <span class="file-name"> {{ file.name }} </span>
          <button
            class="remove-file-icon-container unstyled-button"
            aria-label="Remove instructor file"
            @click="
              d_suite!.instructor_files_needed.splice(index, 1);
              $emit('field_change', d_suite);
            "
          >
            <span
              ><i class="fas fa-times remove-file" aria-hidden="true"></i
            ></span>
          </button>
        </div>
      </div>
    </fieldset>

    <fieldset class="fieldset">
      <legend class="legend"> Student Files </legend>
      <div class="typeahead-search-bar">
        <dropdown-typeahead
          ref="student_files_typeahead"
          placeholder_text="Enter a filename"
          :choices="expected_student_files_available"
          :filter_fn="expected_student_file_filter_fn"
          @item_selected="add_student_file($event)"
        >
          <template #default="{ item }">
            <span class="typeahead-row">
              {{ item.pattern }}
            </span>
          </template>
        </dropdown-typeahead>
        <batch-select
          v-model="d_suite!.student_files_needed"
          :choices="project.expected_student_files"
          :are_items_equal="are_files_equal"
          :filter_fn="expected_student_file_filter_fn"
          @update:modelValue="$emit('field_change', d_suite)"
          aria_label="Batch select student files needed"
          v-slot="{ item }"
        >
          {{ item.pattern }}
        </batch-select>
      </div>

      <div class="student-files">
        <div
          v-for="(file, index) of d_suite!.student_files_needed"
          :key="index"
          :class="['file', { 'odd-index': index % 2 !== 0 }]"
        >
          <span class="file-name"> {{ file.pattern }} </span>
          <button
            class="remove-file-icon-container unstyled-button"
            aria-label="Remove student file"
            @click="
              d_suite!.student_files_needed.splice(index, 1);
              $emit('field_change', d_suite);
            "
          >
            <span
              ><i class="fas fa-times remove-file" aria-hidden="true"></i
            ></span>
          </button>
        </div>
      </div>
    </fieldset>
  </div>
</template>

<script lang="ts">
import {
  ExpectedStudentFile,
  InstructorFile,
  Project,
  SandboxDockerImageData,
} from "ag-client-typescript";
import BatchSelect from "@/components/batch_select.vue";
import DropdownTypeahead from "@/components/dropdown_typeahead.vue";
import SelectObject from "@/components/select_object.vue";
import Toggle from "@/components/toggle.vue";
import Tooltip from "@/components/tooltip.vue";
import ValidatedInput from "@/components/validated_input.vue";
import { is_not_empty } from "@/validators";
import { deep_copy } from "@/utils";
import { PropType, Ref, ref, computed, watch, defineComponent } from "vue";

class Suite {
  name: string;
  sandbox_docker_image: SandboxDockerImageData;
  allow_network_access: boolean;
  deferred: boolean;
  instructor_files_needed: InstructorFile[];
  read_only_instructor_files: boolean;
  student_files_needed: ExpectedStudentFile[];
  constructor(args: Suite) {
    this.name = args.name;
    this.sandbox_docker_image = args.sandbox_docker_image;
    this.allow_network_access = args.allow_network_access;
    this.deferred = args.deferred;
    this.instructor_files_needed = args.instructor_files_needed;
    this.read_only_instructor_files = args.read_only_instructor_files;
    this.student_files_needed = args.student_files_needed;
  }
}

export default defineComponent({
  name: "SuiteSettings",
  components: {
    DropdownTypeahead,
    BatchSelect,
    SelectObject,
    Toggle,
    Tooltip,
    ValidatedInput,
  },
  props: {
    suite: {
      type: null as unknown as PropType<Suite>,
      required: true,
    },
    project: {
      type: Object as PropType<Project>,
      required: true,
    },
    docker_images: {
      type: null as unknown as PropType<SandboxDockerImageData[]>,
      required: true,
    },
  },
  emits: ["field_change"],
  setup(props, { emit }) {
    const d_suite = ref(null) as Ref<Suite | null>;

    const instructor_files_available = computed(() => {
      return props.project.instructor_files!.filter(
        (instructor_file: InstructorFile) => {
          return (
            d_suite.value!.instructor_files_needed.findIndex(
              (file: InstructorFile) => file.pk === instructor_file.pk,
            ) === -1
          );
        },
      );
    });

    const expected_student_files_available = computed(() => {
      return props.project.expected_student_files.filter(
        (expected_student_file: ExpectedStudentFile) => {
          return (
            d_suite.value!.student_files_needed.findIndex(
              (file: ExpectedStudentFile) =>
                file.pk === expected_student_file.pk,
            ) === -1
          );
        },
      );
    });

    const created = () => {
      d_suite.value = new Suite(props.suite);
    };

    const on_suite_changed = (new_value: Suite, old_value: Suite) => {
      d_suite.value = deep_copy(new_value, Suite);
    };

    const add_instructor_file = (instructor_file: InstructorFile) => {
      d_suite.value!.instructor_files_needed.push(instructor_file);
      emit("field_change", d_suite.value);
    };

    const add_student_file = (student_file: ExpectedStudentFile) => {
      d_suite.value!.student_files_needed.push(student_file);
      emit("field_change", d_suite.value);
    };

    const are_files_equal = (
      rhs: InstructorFile | ExpectedStudentFile,
      lhs: InstructorFile | ExpectedStudentFile,
    ) => {
      return lhs.pk === rhs.pk;
    };

    const instructor_file_filter_fn = (
      file: InstructorFile,
      filter_text: string,
    ) => {
      return file.name.toLowerCase().indexOf(filter_text.toLowerCase()) >= 0;
    };

    const expected_student_file_filter_fn = (
      file: ExpectedStudentFile,
      filter_text: string,
    ) => {
      return file.pattern.toLowerCase().indexOf(filter_text.toLowerCase()) >= 0;
    };

    created();

    watch(() => props.suite, on_suite_changed, {
      deep: true,
    });

    return {
      d_suite,
      is_not_empty,
      instructor_files_available,
      expected_student_files_available,
      on_suite_changed,
      add_instructor_file,
      add_student_file,
      are_files_equal,
      instructor_file_filter_fn,
      expected_student_file_filter_fn,
    };
  },
});
</script>

<style lang="scss" scoped>
@use "sass:color";
@use "@/styles/button_styles.scss" as *;
@use "@/styles/colors.scss" as *;
@use "@/styles/forms.scss" as *;

* {
  box-sizing: border-box;
  padding: 0;
}

.toggle-container {
  font-size: 0.875rem;
  margin: 1rem 0;
}

.instructor-files,
.student-files {
  margin: 0.625rem 0;
  border: 1px solid hsl(210, 20%, 90%);
  display: inline-block;
}

.file {
  padding: 0.25rem 0.375rem 0.25rem 0.625rem;
  display: flex;
  flex-direction: row;
  justify-content: space-between;
  align-items: center;
}

.file-name {
  color: color.adjust(black, $lightness: 40%);
  padding-right: 1.875rem;
}

.remove-file {
  color: hsl(220, 20%, 85%);
}

.remove-file-icon-container {
  padding: 0 0.25rem;
}

.remove-file-icon-container:hover,
.remove-file-icon-container:focus-visible {
  .remove-file {
    color: hsl(220, 20%, 55%);
  }
}

.odd-index {
  background-color: hsl(210, 20%, 96%);
}

.typeahead-search-bar {
  display: flex;

  .dropdown-typeahead-container {
    flex: 1;
  }
}
</style>
